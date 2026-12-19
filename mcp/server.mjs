#!/usr/bin/env node
// Sentetik Veri Atölyesi MCP sunucusu (stdio, yerel). Web ile aynı çekirdeği kullanır; ağa çıkmaz.
// Kullanım: node server.mjs <izinli klasör> [...]   (klasör verilmezse dosya erişimi kapalı)
// Tek yazan araç veri_uret'tir: izinli klasörün altında YENİ bir klasör açar, var olan klasöre yazmaz.
import os from 'node:os';
import path from 'node:path';
import { promises as fs } from 'node:fs';
import { McpServer } from '@modelcontextprotocol/server';
import { StdioServerTransport } from '@modelcontextprotocol/server/stdio';
import { z } from 'zod';
import JSZip from 'jszip';
import { uret, SENARYOLAR, SINIR, tarifDuzelt, tarifSorunlari, tarifUyarilari, hedefSayi, tanimAl, bolgeDestekli } from '../web/js/uret.js';
import { dosyalar, sozlukMd } from '../web/js/paket.js';
import { TUM_TURLER, TURLER, TURLER_INTL } from '../web/js/kirlet.js';
import { DIYALEKTLER } from '../web/js/disa.js';
import { turAdi } from '../web/js/i18n.js';

const ROOTS = (process.argv.slice(2).filter(a => !a.startsWith('--')).length ? process.argv.slice(2).filter(a => !a.startsWith('--')) : []).map(r => path.resolve(r));
const KLASORSUZ = 'Dosya erişimi kapalı: sunucu izinli klasör verilmeden başlatıldı. MCP ayarında komutun sonuna klasörü ekleyin (node mcp/server.mjs <klasör>). / File access is off: start the server with an allowed folder.';
if (!ROOTS.length) console.error(KLASORSUZ);
const inside = real => { if (!ROOTS.length) throw new Error(KLASORSUZ); return ROOTS.some(r => real === r || real.startsWith(r.endsWith(path.sep) ? r : r + path.sep)); };
async function yeniKlasor(p) {
  const abs = path.resolve(p); let ust;
  try { ust = await fs.realpath(path.dirname(abs)); } catch { throw new Error(`Üst klasör yok / parent folder not found: ${path.dirname(abs)}`); }
  if (!inside(ust)) throw new Error(`İzinli klasörlerin dışına yazılmaz / outside allowed folders: ${abs}. İzinli / allowed: ${ROOTS.join(', ')}`);
  try { await fs.access(abs); throw new Error(`Hedef zaten var, üzerine yazılmaz / target exists: ${abs}`); } catch (e) { if (e.code !== 'ENOENT') throw e; }
  return abs;
}
const text = s => ({ content: [{ type: 'text', text: s }] });
const TARIF = {
  senaryo: z.enum(['eticaret', 'depo', 'ik']).describe('eticaret, depo (depo operasyonu) ya da ik (insan kaynakları)'),
  bolge: z.enum(['tr', 'intl']).optional().describe('Veri bölgesi / data region: tr Türkiye (varsayılan), intl International (altı ülkede kurgusal şirket, yerel para + USD, İngilizce değerler; eticaret, depo ve ik)'),
  boyut: z.union([z.enum(['kucuk', 'orta', 'buyuk']), z.number().int().min(10)]).optional().describe('kucuk/orta/buyuk ya da ana tablo satır sayısı (sipariş, toplama satırı, dönem başı çalışan)'),
  bas: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().describe('Dönem başlangıcı YYYY-AA-GG (2020-2030)'),
  bit: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().describe('Dönem bitişi YYYY-AA-GG'),
  tohum: z.number().int().min(0).optional().describe('Aynı tohum aynı veriyi verir; varsayılan 2026'),
  mevsim: z.union([z.literal(0), z.literal(1), z.literal(1.5)]).optional().describe('Mevsimsellik: 0 yok, 1 normal, 1.5 güçlü'),
  ayar: z.record(z.string(), z.number()).optional().describe('Senaryo ayarları (senaryolari_listele çıktısındaki kimliklerle), ör. { "iade": 10 }'),
  kirlilik: z.enum(['yok', 'hafif', 'orta', 'agir']).optional().describe('Kirli sürüm düzeyi; varsayılan hafif'),
  hata_turleri: z.array(z.enum(TUM_TURLER)).optional().describe('Yalnız bu hata türleri (boşsa bölgenin hepsi); türler bölgeye göredir, senaryolari_listele'),
  dil: z.enum(['tr', 'en']).optional().describe('Sütun adları ve belge dili')
};
const tarifHam = a => ({ senaryo: a.senaryo, bolge: a.bolge, boyut: a.boyut, bas: a.bas, bit: a.bit, tohum: a.tohum, mevsim: a.mevsim, ayar: a.ayar, kirlilik: { duzey: a.kirlilik, turler: a.hata_turleri && a.hata_turleri.length ? a.hata_turleri : undefined }, dil: a.dil });
const tarifOf = a => tarifDuzelt(tarifHam(a));
// Aralık dışı ayar, sınırı aşan boyut ya da geçersiz tarih sessizce düzeltilmez: araç hatayla döner
function sorunYaz(p) {
  if (p.kod === 'ayar') return `ayar.${p.ayar}: ${p.min}–${p.max}`;
  if (p.kod === 'boyutMax') return `boyut ≤ ${p.max}`;
  if (p.kod === 'boyutMin') return 'boyut ≥ 10';
  if (p.kod === 'bolgeSenaryo') return `bolge intl bu senaryoda yok / no intl region for this scenario (${p.senaryo})`;
  if (p.kod === 'donemKisa') return `dönem çok kısa / period too short: ${p.enKisa.ay ? p.enKisa.ay + ' ay / month(s)' : p.enKisa.gun + ' gün / days'} en az / at least; bit ≥ ${p.enAz}`;
  return p.alan ? `${p.kod} (${p.alan})` : p.kod;
}
// binde (toplama hata oranı): 0,004 "0.00" yazılıyordu, model hedefi 0 sanıyordu (MCP turu 4c); web'deki fmtH ile aynı birim
const fmt = (h, v) => v == null ? '—' : h.tur === 'oran' ? (v * 100).toFixed(2) + '%' : h.tur === 'binde' ? (v * 1000).toFixed(2) + ' ‰' : (+v).toFixed(h.tur === 'sayi' && Number.isInteger(v) ? 0 : 2);
function uretGuvenli(a) {
  const sorun = tarifSorunlari(tarifHam(a), { sinir: SINIR.mcp }).filter(p => p.kod !== 'donem' && p.kod !== 'donemYil');
  if (sorun.length) throw new Error(`Geçersiz tarif / invalid recipe: ${sorun.map(sorunYaz).join('; ')}`);
  // uret düzeltilmiş tarifi alır: bilinmeyen ayar uyarısı ham tariften hesaplanır
  try { return { ...uret(tarifOf(a), { sinir: SINIR.mcp }), uyarilar: tarifUyarilari(tarifHam(a)) }; }
  catch (e) {
    if (e.code === 'donemYil') throw new Error('Bayram tarihleri yalnız 2020-2030 için tanımlı / holiday dates only for 2020-2030.');
    if (e.code === 'donem') throw new Error('Başlangıç bitişten sonra / start after end.');
    if (e.code === 'donemKisa') throw new Error('Dönem bu senaryo için çok kısa / period too short for this scenario.');
    if (e.code === 'tooLarge') throw new Error(`Çok büyük (en çok ${SINIR.mcp} satır) / too large.`);
    throw e;
  }
}
function ozetMetin(r, lang) {
  const o = [];
  for (const u of r.uyarilar || []) if (u.kod === 'ayarYok') o.push(lang === 'en'
    ? `> Warning: settings not in this scenario${u.bolge === 'intl' ? ' (International)' : ''} were ignored and defaults used: ${u.ayarlar.join(', ')}. See senaryolari_listele for the setting ids.`
    : `> Uyarı: bu senaryoda${u.bolge === 'intl' ? ' (International)' : ''} olmayan ayarlar yok sayıldı, varsayılan kullanıldı: ${u.ayarlar.join(', ')}. Ayar kimlikleri için senaryolari_listele.`, '');
  o.push(`## ${r.tanim.ad[lang]}${r.tarif.bolge === 'intl' ? ' · International' : ''} · ${r.tarif.bas} → ${r.tarif.bit} · ${lang === 'en' ? 'seed' : 'tohum'} ${r.tarif.tohum}`, '');
  o.push(`${r.tablolar.length} ${lang === 'en' ? 'tables' : 'tablo'}, ${r.toplam} ${lang === 'en' ? 'rows' : 'satır'} (${r.sure} ms).`);
  for (const t of r.tablolar) o.push(`- ${lang === 'en' ? t.en : t.ad}: ${t.satirlar.length}`);
  o.push('', `### ${lang === 'en' ? 'Validation' : 'Doğrulama'}`);
  for (const h of r.hedefler) o.push(`- ${h.ad[lang]}: ${lang === 'en' ? 'target' : 'hedef'} ${fmt(h, h.hedef)} · ${lang === 'en' ? 'actual' : 'gerçekleşen'} ${fmt(h, h.gercek)}`);
  const ih = r.kontrol.filter(k => k.ihlal);
  o.push(ih.length ? ih.map(k => `- ! ${k.ad[lang]}: ${k.ihlal}`).join('\n') : `- ${lang === 'en' ? 'All integrity checks passed' : 'Bütünlük kontrollerinin hepsi geçti'} (${r.kontrol.length})`);
  if (r.kirli) { o.push('', `### ${lang === 'en' ? 'Dirty copy' : 'Kirli sürüm'}: ${r.kirli.toplam}`); for (const [k, v] of Object.entries(r.kirli.ozet)) if (v) o.push(`- ${turAdi(k, lang)}: ${v}`); }
  return o.join('\n');
}

const server = new McpServer({ name: 'sentetik-veri-atolyesi', version: '0.5.1' }, {
  instructions: 'Sentetik Veri Atölyesi, Türkiye\'ye uygun ve tabloları birbiriyle tutarlı sentetik veri setleri üretir (e-ticaret, depo operasyonu, İK); bolge: "intl" ile altı ülkede satış yapan kurgusal bir şirketin uluslararası verisini üretir (yerel para birimi + USD, yerel saat ve vardiya, ülkeye göre tatil ve yıllık izin kuralı, İngilizce değerler; üç senaryoda da); isteğe bağlı olarak bilerek kirletilmiş sürüm ve cevap anahtarı da üretir. Aynı tohum aynı veriyi verir. Akış: senaryolari_listele ile senaryo ve ayarları gör; veri_onizle ile tabloları, doğrulamayı ve ilk satırları kontrol et; kullanıcı isterse veri_uret ile izinli klasörde yeni bir klasöre CSV/Excel/SQL/JSON yaz. Veriyi kendin uydurma: sayıları ve satırları bu araçlardan al. Verinin sentetik olduğunu ve gerçek kişi içermediğini belirt.'
});

server.registerTool('senaryolari_listele', {
  title: 'Senaryoları listele',
  description: 'Üç senaryonun tabloları, boyut seçenekleri, varsayılan dönemi ve ayarları (kimlik, varsayılan, aralık); hata türleri ve SQL diyalektleri.',
  inputSchema: z.object({ dil: z.enum(['tr', 'en']).optional() }),
  annotations: { readOnlyHint: true, openWorldHint: false }
}, async a => {
  const lang = a.dil || 'tr'; const o = [];
  for (const { tanim: x0 } of Object.values(SENARYOLAR)) for (const bolge of bolgeDestekli(x0.id) ? ['tr', 'intl'] : ['tr']) {
    const x = tanimAl(x0.id, bolge);
    o.push(`## ${x.id}${bolge === 'intl' ? ' (bolge: intl)' : ''}: ${x.ad[lang]}${bolge === 'intl' ? ' · International' : ''}`, x.ozet[lang], `- ${lang === 'en' ? 'Region' : 'Bölge'}: ${bolge}${!bolgeDestekli(x0.id) ? (lang === 'en' ? ' (intl not available yet)' : ' (intl henüz yok)') : ''}`, `- ${lang === 'en' ? 'Tables' : 'Tablolar'}: ${x.tablolar().map(t => lang === 'en' ? t.en : t.ad).join(', ')}`,
      `- ${lang === 'en' ? 'Size' : 'Boyut'} (${x.ana[lang]}): kucuk ${x.boyut.kucuk}, orta ${x.boyut.orta}, buyuk ${x.boyut.buyuk}`, `- ${lang === 'en' ? 'Default period' : 'Varsayılan dönem'}: ${x.donemBoyut ? Object.entries(x.donemBoyut).map(([b, d]) => `${b} ${d.join(' → ')}`).join(', ') : x.donem.join(' → ')}`,
      `- ${lang === 'en' ? 'Shortest period' : 'En kısa dönem'}: ${x.enKisa.ay ? x.enKisa.ay + (lang === 'en' ? ' month(s)' : ' ay') : x.enKisa.gun + (lang === 'en' ? ' days' : ' gün')}`,
      ...x.ayarlar.map(s => `- ayar.${s.id}: ${s[lang]} (${s.varsayilan}; ${s.min}–${s.max})`), '');
  }
  o.push(`${lang === 'en' ? 'Error types' : 'Hata türleri'} (tr): ${TURLER.map(t => `${t} (${turAdi(t, lang)})`).join(', ')}`, `${lang === 'en' ? 'Error types' : 'Hata türleri'} (intl): ${TURLER_INTL.map(t => `${t} (${turAdi(t, lang)})`).join(', ')}`, `SQL: ${DIYALEKTLER.join(', ')}`);
  return text(o.join('\n'));
});

server.registerTool('veri_onizle', {
  title: 'Veriyi önizle',
  description: 'Tarifle veriyi bellekte üretir (dosya yazmaz): tablo satır sayıları, hedef/gerçekleşen doğrulama, bütünlük kontrolleri, kirlilik özeti ve istenen tablonun ilk satırları.',
  inputSchema: z.object({ ...TARIF, tablo: z.string().optional().describe('İlk satırları gösterilecek tablo'), satir: z.number().int().min(1).max(50).optional().describe('Kaç satır (varsayılan 10)'), kirli_goster: z.boolean().optional().describe('Kirli sürümün satırlarını göster') }),
  annotations: { readOnlyHint: true, openWorldHint: false }
}, async a => {
  const lang = a.dil || 'tr'; const r = uretGuvenli(a);
  let o = ozetMetin(r, lang);
  const tl = a.kirli_goster && r.kirli ? r.kirli.tablolar : r.tablolar;
  const t = tl.find(x => x.ad === a.tablo || x.en === a.tablo) || tl.find(x => x.ad === SENARYOLAR[r.tarif.senaryo].tanim.ana.tablo);
  const n = a.satir || 10;
  o += `\n\n### ${lang === 'en' ? t.en : t.ad} (${lang === 'en' ? 'first' : 'ilk'} ${n})\n\n| ${t.sutunlar.map(c => lang === 'en' ? c.en || c.ad : c.ad).join(' | ')} |\n|${t.sutunlar.map(() => '---').join('|')}|\n` + t.satirlar.slice(0, n).map(row => `| ${row.map(v => v == null ? 'NULL' : String(v).replace(/\|/g, '\\|')).join(' | ')} |`).join('\n');
  return text(o);
});

server.registerTool('veri_uret', {
  title: 'Veriyi üret ve kaydet',
  description: 'Veriyi üretip izinli klasör altında YENİ bir klasöre yazar: README.md (veri sözlüğü), tarif.json, temiz/ ve (kirlilik varsa) kirli/ altında CSV, Excel, SQL (seçilen diyalektler), JSON ve hata_anahtari.csv; dil "en" ise adlar da İngilizce: recipe.json, clean/, dirty/, error_key.csv, *_raw.sql. Var olan klasörün üzerine yazmaz.',
  inputSchema: z.object({ ...TARIF, hedef: z.string().describe('Oluşturulacak yeni klasörün yolu'), bicimler: z.array(z.enum(['csv', 'xlsx', 'sql', 'json'])).optional().describe('Varsayılan csv, xlsx, sql'), diyalektler: z.array(z.enum(DIYALEKTLER)).optional().describe('SQL diyalektleri; varsayılan tsql') }),
  annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false }
}, async a => {
  const lang = a.dil || 'tr'; const hedef = await yeniKlasor(a.hedef); const r = uretGuvenli(a);
  const fl = await dosyalar(r, { bicimler: a.bicimler, diyalektler: a.diyalektler }, JSZip);
  const kok = fl[0].yol.split('/')[0];
  let bayt = 0;
  for (const f of fl) {
    const p = path.join(hedef, f.yol.slice(kok.length + 1));
    if (!p.startsWith(hedef + path.sep)) throw new Error('yol');
    await fs.mkdir(path.dirname(p), { recursive: true });
    await fs.writeFile(p, f.icerik); bayt += typeof f.icerik === 'string' ? Buffer.byteLength(f.icerik) : f.icerik.byteLength;
  }
  return text(`${lang === 'en' ? 'Saved' : 'Kaydedildi'}: ${hedef} (${fl.length} ${lang === 'en' ? 'files' : 'dosya'}, ${(bayt / 1048576).toFixed(1)} MB)\n\n${ozetMetin(r, lang)}`);
});

server.registerTool('veri_sozlugu', {
  title: 'Veri sözlüğü',
  description: 'Tarifin veri sözlüğü (Markdown): tablolar, sütunlar, anahtarlar, gerçekçilik kuralları ve doğrulama. Bellekte üretir, dosya yazmaz.',
  inputSchema: z.object({ ...TARIF }),
  annotations: { readOnlyHint: true, openWorldHint: false }
}, async a => { const r = uretGuvenli(a); return text(sozlukMd(r, { bic: null, diy: [], dil: r.tarif.dil })); });

void hedefSayi;
await server.connect(new StdioServerTransport());
