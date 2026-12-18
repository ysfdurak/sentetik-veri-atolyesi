// Zip paketi ve veri sözlüğü (README.md). Web ve MCP aynı içeriği üretir; MCP zip yerine klasöre yazar.
import { csv, xlsx, xlsxUygun, sql, json, anahtarCsv, anahtarTablo, adCevir, DIYALEKTLER } from './disa.js';
import { MEVSIM, BAYRAM } from './takvim.js';
import { tanimAl } from './uret.js';
import { MEVSIM_INTL } from './takvim-intl.js';
import { t as tt, turAdi, metin, kontrolAdi } from './i18n.js';

export const BICIMLER = ['csv', 'xlsx', 'sql', 'json'];
// S41: İngilizce pakette dosya ve klasör adları da İngilizcedir (eskiden tarif.json, eticaret.xlsx, *_ham.sql, sentetik-*.zip kalıyordu).
// Yüklemede ad önemli değil: "Tarif yükle" ve MCP her iki adla kaydedilmiş tarifi okur.
const SENARYO_DOSYA = { eticaret: 'ecommerce', depo: 'warehouse', ik: 'hr' };
export const dosyaAdlari = (senaryo, dil) => dil === 'en'
  ? { kok: 'synthetic', senaryo: SENARYO_DOSYA[senaryo] || senaryo, tarif: 'recipe.json', temiz: 'clean', kirli: 'dirty', ham: '_raw', anahtar: 'error_key.csv' }
  : { kok: 'sentetik', senaryo, tarif: 'tarif.json', temiz: 'temiz', kirli: 'kirli', ham: '_ham', anahtar: 'hata_anahtari.csv' };
// International paketinin kök klasörü "-intl" taşır (Türkiye paketlerinin adı değişmez)
export const paketAdi = (tarif, dil = tarif.dil) => { const a = dosyaAdlari(tarif.senaryo, dil); return `${a.kok}-${a.senaryo}${tarif.bolge === 'intl' ? '-intl' : ''}-${tarif.tohum}`; };

// Dosya listesi: [{ yol, icerik (string | Uint8Array) }]. xlsx için JSZip gerekir.
export async function dosyalar(sonuc, secenek, JSZip, ilerleme = null) {
  const { tarif } = sonuc; const dil = tarif.dil;
  const L = (k, p) => tt(dil, k, p);
  const bic = new Set((secenek.bicimler && secenek.bicimler.length ? secenek.bicimler : ['csv', 'xlsx', 'sql']).filter(b => BICIMLER.includes(b)));
  const diy = (secenek.diyalektler && secenek.diyalektler.length ? secenek.diyalektler : ['tsql']).filter(d => DIYALEKTLER.includes(d));
  const csvOpt = { ayirici: dil === 'en' ? ',' : ';', ondalik: dil === 'en' ? 'nokta' : 'virgul', dil };
  const A = dosyaAdlari(tarif.senaryo, dil), kok = paketAdi(tarif, dil);
  const out = [];
  // S66: her dosyadan sonra ilerleme (zip kurulurken ekranda yüzde görünsün; eskiden yalnız "Paketleniyor…" yazıyordu)
  const surumSay = sonuc.kirli ? 2 : 1, tabloSay = sonuc.tablolar.length;
  const toplam = 2 + surumSay * ((bic.has('csv') ? tabloSay : 0) + (bic.has('json') ? tabloSay : 0) + (bic.has('sql') ? diy.length : 0) + (bic.has('xlsx') ? 1 : 0)) + (sonuc.kirli ? 1 : 0);
  const ekle = f => { out.push(f); if (ilerleme) ilerleme(Math.min(1, out.length / toplam)); };
  const baslik = `${L('brand')} ${sonucBaslik(sonuc, dil)}`;
  const notlar = [];
  ekle({ yol: `${kok}/README.md`, icerik: sozlukMd(sonuc, { bic, diy, dil, notlar }) });
  // tarif.json "Tarifi kaydet" ile aynı alanları taşır: yüklenince biçim ve diyalekt seçimi de geri gelir
  ekle({ yol: `${kok}/${A.tarif}`, icerik: JSON.stringify({ ...tarif, bicimler: [...bic], diyalektler: diy }, null, 2) + '\n' });
  const surumler = [['temiz', sonuc.tablolar, false]];
  if (sonuc.kirli) surumler.push(['kirli', sonuc.kirli.tablolar, true]);
  for (const [klasor, tablolar, ham] of surumler) {
    const kl = klasor === 'temiz' ? A.temiz : A.kirli;
    const tad = t => dil === 'en' ? t.en : t.ad;
    if (bic.has('csv')) for (const t of tablolar) ekle({ yol: `${kok}/${kl}/csv/${tad(t)}.csv`, icerik: csv(t, csvOpt) });
    if (bic.has('json')) for (const t of tablolar) ekle({ yol: `${kok}/${kl}/json/${tad(t)}.json`, icerik: json(t, dil) });
    if (bic.has('sql')) for (const d of diy) ekle({ yol: `${kok}/${kl}/sql/${A.senaryo}_${d}${ham ? A.ham : ''}.sql`, icerik: sql(tablolar, d, { dil, ham, baslik }) });
    if (bic.has('xlsx')) {
      // S55: kirli Excel'in son sayfası cevap anahtarıdır; yalnız Excel seçen de anahtarı alır
      const sayfalar = ham ? [...tablolar, anahtarTablo(sonuc.kirli, dil)] : tablolar;
      if (xlsxUygun(sayfalar) && JSZip) ekle({ yol: `${kok}/${kl}/${A.senaryo}${ham ? '_' + kl : ''}.xlsx`, icerik: await xlsx(JSZip, sayfalar, dil) });
      else if (!notlar.includes(L('pk.xlsxBuyuk'))) notlar.push(L('pk.xlsxBuyuk'));
    }
  }
  if (sonuc.kirli) ekle({ yol: `${kok}/${A.kirli}/${A.anahtar}`, icerik: anahtarCsv(sonuc.kirli, csvOpt) });
  if (notlar.length) out[0].icerik = sozlukMd(sonuc, { bic, diy, dil, notlar });
  return out;
}
// ilerleme(p): 0-1; dosyaların hazırlanması ilk %60, sıkıştırma son %40
export async function zip(sonuc, secenek, JSZip, ilerleme = null) {
  const z = new JSZip();
  for (const f of await dosyalar(sonuc, secenek, JSZip, ilerleme && (p => ilerleme(0.6 * p)))) z.file(f.yol, f.icerik);
  return z.generateAsync({ type: 'uint8array', compression: 'DEFLATE', compressionOptions: { level: 6 } }, ilerleme && (m => ilerleme(0.6 + 0.4 * m.percent / 100)));
}
export function sonucBaslik(sonuc, dil) {
  const { tarif, tanim } = sonuc;
  return `${tanim.ad[dil]} · ${tarif.bas} → ${tarif.bit} · ${dil === 'en' ? 'seed' : 'tohum'} ${tarif.tohum}`;
}

const md = s => String(s ?? '').replace(/\|/g, '\\|').replace(/</g, '&lt;');
// Veri sözlüğü. dil: sütun ve tablo adlarının dili (paketteki dosyalarla aynı); lang: anlatımın dili (varsayılan dil).
// Arayüzdeki "Veri sözlüğü" sekmesi anlatımı arayüz diliyle, adları seçilen sütun diliyle gösterir.
export function sozlukMd(sonuc, { bic, diy, dil, lang = dil, notlar = [] }) {
  const L = (k, p) => tt(lang, k, p);
  const { tarif, tanim, tablolar, hedefler, kontrol, kirli } = sonuc;
  const tn = tanimAl(tarif.senaryo, tarif.bolge), intl = tarif.bolge === 'intl';
  const n = adCevir(tablolar, dil);
  const sayiYaz = x => Number(x).toLocaleString(lang === 'en' ? 'en-US' : 'tr-TR', { maximumFractionDigits: 2 });
  const A = [];
  A.push(`# ${L('brand')}: ${md(tanim.ad[lang])}`, '', `_${L('pk.uretildi', { surum: tarif.surum })}_`, '');
  A.push(L(intl ? 'pk.sentetikIntl' : 'pk.sentetik'), '');
  const boyutYaz = typeof tarif.boyut === 'number' ? `${L('boyut.ozel')}: ${sayiYaz(tarif.boyut)}` : L('boyut.' + tarif.boyut);
  const ayarYaz = (a, v) => a.tur === 'yuzde' ? yuzde(v / 100, lang) : a.tur === 'binde' ? `${sayiYaz(v)} ‰` : a.tur === 'tl' ? `${sayiYaz(v)} TL` : sayiYaz(v);
  A.push(`## ${L('pk.tarif')}`, '', `| | |`, `|---|---|`,
    `| ${L('ay.senaryo')} | ${md(tanim.ad[lang])} |`, `| ${L('ay.bolge')} | ${L('bolge.' + (tarif.bolge || 'tr'))} |`, `| ${L('ay.donem')} | ${tarif.bas} → ${tarif.bit} |`, `| ${L('ay.tohum')} | ${tarif.tohum} |`,
    `| ${L('ay.boyut')} | ${md(boyutYaz)} |`, `| ${L('ay.mevsim')} | ${L('mevsim.' + tarif.mevsim)} |`,
    ...Object.entries(tarif.ayar).map(([k, v]) => { const a = tn && tn.ayarlar.find(x => x.id === k); return `| ${md(a ? a[lang] : k)} | ${a ? ayarYaz(a, v) : v} |`; }),
    `| ${L('ay.kirlilik')} | ${L('kir.' + tarif.kirlilik.duzey)} |`, '');
  A.push(L('pk.tekrar'), '');
  A.push(`## ${L('pk.dosyalar')}`, '');
  const kl = dil === 'en' ? ['clean', 'dirty'] : ['temiz', 'kirli'];
  A.push(`- \`${kl[0]}/\`: ${L('pk.temizAcik')}`);
  if (kirli) A.push(`- \`${kl[1]}/\`: ${L('pk.kirliAcik')}`, `- \`${kl[1]}/${dil === 'en' ? 'error_key' : 'hata_anahtari'}.csv\`: ${L('pk.anahtarAcik')}`);
  if (bic && bic.has('sql')) A.push(`- SQL: ${diy.join(', ')}. ${L('pk.sqlAcik')}`);
  A.push(`- ${L(dil === 'en' ? 'pk.csvAcikEn' : 'pk.csvAcik')}`);
  for (const x of notlar) A.push(`- ⚠ ${x}`);
  A.push('');
  A.push(`## ${L('pk.tablolar')}`, '');
  for (const t of tablolar) {
    A.push(`### ${md(n(t.ad))} (${sayiYaz(t.satirlar.length)} ${L('pk.satir')})`, '', md(metin(t.aciklama, lang)), '');
    A.push(`| ${L('pk.sutun')} | ${L('pk.tur')} | ${L('pk.anahtar')} | ${L('pk.aciklama')} |`, '|---|---|---|---|');
    for (const c of t.sutunlar) {
      const fk = c.fk ? (([ft, fc]) => `FK → ${md(n(ft))}.${md(n(ft, fc))}`)(c.fk.split('.')) : '';
      A.push(`| ${md(n(t.ad, c.ad))} | ${c.tur}${c.bos ? (lang === 'en' ? ' (nullable)' : ' (boş olabilir)') : ''} | ${c.pk ? 'PK' : ''}${fk} | ${md(metin(c.aciklama, lang))}${c.sonra ? ` ${L('pk.sonra', { c: n(t.ad, c.sonra) })}` : ''} |`);
    }
    A.push('');
  }
  if (intl) {
    const sen = tarif.senaryo, ek = sen === 'ik' ? [L('pk.takvimIntlIk'), L('pk.sehirIntl')] : sen === 'depo' ? [L('pk.takvimIntlDepo'), `${md(metin(MEVSIM_INTL.ayNeden, lang))}.`, L('pk.sehirIntl')] : [L('pk.takvimIntl'), `${md(metin(MEVSIM_INTL.ayNeden, lang))}.`, L('pk.nufusIntl')];
    A.push(`## ${L('pk.gercekcilik')}`, '', ...metin(tanim.gerekce, lang).map(g => `- ${md(g)}`), ...ek.map(x => `- ${x}`), '');
  }
  else A.push(`## ${L('pk.gercekcilik')}`, '', ...metin(tanim.gerekce, lang).map(g => `- ${md(g)}`), `- ${L('pk.takvim', { y1: Object.keys(BAYRAM.ramazan)[0], y2: Object.keys(BAYRAM.ramazan).at(-1) })}`, `- ${md(metin(MEVSIM.ayNeden, lang))}.`, `- ${L('pk.nufus', { k: L('pk.nufusKaynak') })}`, '');
  A.push(`## ${L('pk.dogrulama')}`, '', `| ${L('dg.olcu')} | ${L('dg.hedef')} | ${L('dg.tolerans')} | ${L('dg.gercek')} |`, '|---|---|---|---|');
  for (const h of hedefler) A.push(`| ${md(h.ad[lang])} | ${h.hedef == null ? '—' : fmtH(h, h.hedef, lang)} | ${h.hedef == null ? '—' : '±' + yuzde(h.tol, lang)} | ${fmtH(h, h.gercek, lang)} |`);
  A.push('', `| ${L('dg.kontrol')} | ${L('dg.ihlal')} |`, '|---|---|');
  for (const k of kontrol) A.push(`| ${md(kontrolAdi(k, lang, n))} | ${k.ihlal} |`);
  A.push('');
  if (kirli) {
    A.push(`## ${L('pk.kirlilik')}`, '', L('pk.kirlilikAcik'), '', `| ${L('pk.tur')} | ${L('pk.adet')} |`, '|---|---|');
    for (const [k, v] of Object.entries(kirli.ozet)) if (v) A.push(`| ${md(turAdi(k, lang))} | ${v} |`);
    if (kirli.olcek && kirli.olcek < 1) A.push('', `⚠ ${L('pk.olcek', { n: sayiYaz(kirli.sinir), k: kirli.olcek.toLocaleString(lang === 'en' ? 'en-US' : 'tr-TR', { maximumSignificantDigits: 3 }) })}`);
    if (kirli.sinirda) A.push('', `⚠ ${L('pk.sinirda', { n: sayiYaz(kirli.sinir || kirli.toplam) })}`);
    A.push('', L('pk.anahtarKullan', { temiz: dil === 'en' ? 'clean_value' : 'temiz_deger', sutun: dil === 'en' ? 'column' : 'sutun' }), '');
  }
  A.push(`## ${L('pk.lisans')}`, '', L('pk.lisansAcik'), '');
  return A.join('\n');
}
// Yüzde Türkçede başta (%7), İngilizcede sonda (7%)
export const yuzde = (v, lang) => { const x = (v * 100).toLocaleString(lang === 'en' ? 'en-US' : 'tr-TR', { maximumFractionDigits: 2 }); return lang === 'en' ? x + '%' : '%' + x; };
export function fmtH(h, v, dil) {
  if (v == null) return '—';
  if (h.tur === 'oran') return yuzde(v, dil);
  if (h.tur === 'binde') return (v * 1000).toLocaleString(dil === 'en' ? 'en-US' : 'tr-TR', { maximumFractionDigits: 2 }) + ' ‰';
  return Number(v).toLocaleString(dil === 'en' ? 'en-US' : 'tr-TR', { maximumFractionDigits: 2 });
}
