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

// Katı girdi: tanınmayan alan sessizce atılmaz, geçerli alanlarla birlikte söylenir. Yanlış yazılan ayar yok sayılınca
// araç başka bir işi yapıp başarılı görünüyordu (MCP turu, 24 Aralık 2026; ilk kez Teşvik'te görüldü, TSV-01).
const kati = (sekil) => z.strictObject(sekil, { error: (i) => (i.code === 'unrecognized_keys' ? `Tanınmayan alan / unknown field: ${i.keys.join(', ')}. Geçerli alanlar / valid fields: ${Object.keys(sekil).join(', ') || '-'}` : undefined) });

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
// Klasörü sunucu kendisi açar: aynı hedefe aynı anda gelen iki çağrıdan yalnız biri açabilir, öteki "zaten var" alır
// (denetimle yazma arasında üretim sürüyordu, 20 çağrının 20'si "Kaydedildi" diyordu).
async function klasorAc(abs) { try { await fs.mkdir(abs); } catch (e) { throw e.code === 'EEXIST' ? new Error(`Hedef zaten var, üzerine yazılmaz / target exists: ${abs}`) : e; } }
const text = s => ({ content: [{ type: 'text', text: s }] });
const TARIF = {
  senaryo: z.enum(['eticaret', 'depo', 'ik']).describe('eticaret (e-commerce), depo (warehouse operations) or ik (human resources)'),
  bolge: z.enum(['tr', 'intl']).optional().describe('Data region / veri bölgesi: tr Türkiye (default), intl International (fictional company in six countries, local currency + USD, English values; eticaret, depo and ik)'),
  boyut: z.union([z.enum(['kucuk', 'orta', 'buyuk']), z.number().int().min(10)]).optional().describe('kucuk/orta/buyuk (small/medium/large) or the row count of the main table (orders, pick lines, headcount at period start); for depo at least 3 rows per day of the period'),
  bas: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().describe('Period start YYYY-MM-DD (2020-2030)'),
  bit: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().describe('Period end YYYY-MM-DD'),
  tohum: z.number().int().min(0).optional().describe('The same seed gives the same data; 2026 by default'),
  mevsim: z.union([z.literal(0), z.literal(1), z.literal(1.5)]).optional().describe('Seasonality: 0 none, 1 normal, 1.5 strong'),
  ayar: z.record(z.string(), z.number()).optional().describe('Scenario settings (with the ids from senaryolari_listele), e.g. { "iade": 10 }'),
  kirlilik: z.enum(['yok', 'hafif', 'orta', 'agir']).optional().describe('Dirty version level; hafif (light) by default'),
  hata_turleri: z.array(z.enum(TUM_TURLER)).optional().describe('Only these error types (all of the region when empty); types depend on the region, see senaryolari_listele'),
  dil: z.enum(['tr', 'en']).optional().describe('Language of column names and documentation')
};
const tarifHam = a => ({ senaryo: a.senaryo, bolge: a.bolge, boyut: a.boyut, bas: a.bas, bit: a.bit, tohum: a.tohum, mevsim: a.mevsim, ayar: a.ayar, kirlilik: { duzey: a.kirlilik, turler: a.hata_turleri && a.hata_turleri.length ? a.hata_turleri : undefined }, dil: a.dil });
const tarifOf = a => tarifDuzelt(tarifHam(a));
// Aralık dışı ayar, sınırı aşan boyut ya da geçersiz tarih sessizce düzeltilmez: araç hatayla döner
function sorunYaz(p) {
  if (p.kod === 'ayar') return `ayar.${p.ayar}: ${p.min}–${p.max}`;
  if (p.kod === 'boyutMax') return `boyut ≤ ${p.max}`;
  if (p.kod === 'boyutMin') return 'boyut ≥ 10';
  if (p.kod === 'boyutMinDonem') return `boyut ≥ ${p.min} (${p.gun} günlük dönem / ${p.gun}-day period)`;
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

const server = new McpServer({ name: 'sentetik-veri-atolyesi', version: '0.8.0' }, {
  instructions: 'Sentetik Veri Atölyesi, Türkiye\'ye uygun ve tabloları birbiriyle tutarlı sentetik veri setleri üretir (e-ticaret, depo operasyonu, İK); bolge: "intl" ile altı ülkede satış yapan kurgusal bir şirketin uluslararası verisini üretir (yerel para birimi + USD, yerel saat ve vardiya, ülkeye göre tatil ve yıllık izin kuralı, İngilizce değerler; üç senaryoda da); isteğe bağlı olarak bilerek kirletilmiş sürüm ve cevap anahtarı da üretir. Aynı tohum aynı veriyi verir. Akış: senaryolari_listele ile senaryo ve ayarları gör; veri_onizle ile tabloları, doğrulamayı ve ilk satırları kontrol et; kullanıcı isterse veri_uret ile izinli klasörde yeni bir klasöre CSV/Excel/SQL/JSON yaz. Veriyi kendin uydurma: sayıları ve satırları bu araçlardan al. Verinin sentetik olduğunu ve gerçek kişi içermediğini belirt.'
});

server.registerTool('senaryolari_listele', {
  title: 'List scenarios',
  description: 'Lists what can be generated: the three scenarios (eticaret, depo, ik) with their tables, size options, default period and scenario settings (id, default, allowed range), plus the error types of the dirty version and the SQL dialects. Read only, no input needed. Call it first to find valid values for senaryo, ayar and hata_turleri before veri_onizle or veri_uret.',
  inputSchema: kati({ dil: z.enum(['tr', 'en']).optional().describe('Language of the returned labels and descriptions: tr Turkish (default) or en English') }),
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
  title: 'Preview data',
  description: 'Generates the data from the recipe in memory and writes no file: row counts per table, target vs actual check, integrity checks (keys, dates, totals), dirt summary and the first rows of the requested table. Read only; the same recipe and seed give the same data. Use it to check a recipe with the user before veri_uret writes the files.',
  inputSchema: kati({ ...TARIF, tablo: z.string().optional().describe('Table whose first rows are shown'), satir: z.number().int().min(1).max(50).optional().describe('How many rows (default 10)'), kirli_goster: z.boolean().optional().describe('Show rows of the dirty version') }),
  annotations: { readOnlyHint: true, openWorldHint: false }
}, async a => {
  const lang = a.dil || 'tr'; const r = uretGuvenli(a);
  let o = ozetMetin(r, lang);
  const tl = a.kirli_goster && r.kirli ? r.kirli.tablolar : r.tablolar;
  const secili = a.tablo && tl.find(x => x.ad === a.tablo || x.en === a.tablo);
  if (a.tablo && !secili) throw new Error(`Tablo bulunamadı / table not found: ${a.tablo}. Geçerli adlar / valid names: ${tl.map(x => lang === 'en' ? x.en : x.ad).join(', ')}`);
  const t = secili || tl.find(x => x.ad === SENARYOLAR[r.tarif.senaryo].tanim.ana.tablo);
  const n = a.satir || 10;
  o += `\n\n### ${lang === 'en' ? t.en : t.ad} (${lang === 'en' ? 'first' : 'ilk'} ${n})\n\n| ${t.sutunlar.map(c => lang === 'en' ? c.en || c.ad : c.ad).join(' | ')} |\n|${t.sutunlar.map(() => '---').join('|')}|\n` + t.satirlar.slice(0, n).map(row => `| ${row.map(v => v == null ? 'NULL' : String(v).replace(/\|/g, '\\|')).join(' | ')} |`).join('\n');
  return text(o);
});

server.registerTool('veri_uret', {
  title: 'Generate and save data',
  description: 'Writes the dataset to disk. Generates the data and writes it to a NEW folder under the allowed folder: README.md (data dictionary), tarif.json, and under temiz/ and (if dirt is on) kirli/ CSV, Excel, SQL (chosen dialects), JSON and hata_anahtari.csv; when dil is "en" the names are English too: recipe.json, clean/, dirty/, error_key.csv, *_raw.sql. Never overwrites an existing folder. Check the recipe with veri_onizle first.',
  inputSchema: kati({ ...TARIF, hedef: z.string().describe('Path of the new folder to create'), bicimler: z.array(z.enum(['csv', 'xlsx', 'sql', 'json'])).optional().describe('csv, xlsx, sql by default'), diyalektler: z.array(z.enum(DIYALEKTLER)).optional().describe('SQL dialects; tsql by default') }),
  annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false }
}, async a => {
  const lang = a.dil || 'tr'; const hedef = await yeniKlasor(a.hedef); const r = uretGuvenli(a);
  const fl = await dosyalar(r, { bicimler: a.bicimler, diyalektler: a.diyalektler }, JSZip);
  const kok = fl[0].yol.split('/')[0];
  await klasorAc(hedef);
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
  title: 'Data dictionary',
  description: 'Returns the data dictionary of a recipe as Markdown: tables, columns with types and meaning, keys and relations, realism rules and checks. Generated in memory; writes no file. Use it to explain the dataset; veri_uret also writes the same dictionary as README.md.',
  inputSchema: kati({ ...TARIF }),
  annotations: { readOnlyHint: true, openWorldHint: false }
}, async a => { const r = uretGuvenli(a); return text(sozlukMd(r, { bic: null, diy: [], dil: r.tarif.dil })); });

void hedefSayi;
await server.connect(new StdioServerTransport());
