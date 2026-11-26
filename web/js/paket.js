// Zip paketi ve veri sözlüğü (README.md). Web ve MCP aynı içeriği üretir; MCP zip yerine klasöre yazar.
import { csv, xlsx, xlsxUygun, sql, json, anahtarCsv, DIYALEKTLER } from './disa.js';
import { MEVSIM, BAYRAM } from './takvim.js';
import { NUFUS_KAYNAK } from './sozluk.js';
import { t as tt, turAdi } from './i18n.js';

export const BICIMLER = ['csv', 'xlsx', 'sql', 'json'];

// Dosya listesi: [{ yol, icerik (string | Uint8Array) }]. xlsx için JSZip gerekir.
export async function dosyalar(sonuc, secenek, JSZip) {
  const { tarif } = sonuc; const dil = tarif.dil;
  const L = (k, p) => tt(dil, k, p);
  const bic = new Set((secenek.bicimler && secenek.bicimler.length ? secenek.bicimler : ['csv', 'xlsx', 'sql']).filter(b => BICIMLER.includes(b)));
  const diy = (secenek.diyalektler && secenek.diyalektler.length ? secenek.diyalektler : ['tsql']).filter(d => DIYALEKTLER.includes(d));
  const csvOpt = { ayirici: dil === 'en' ? ',' : ';', ondalik: dil === 'en' ? 'nokta' : 'virgul', dil };
  const kok = `sentetik-${tarif.senaryo}-${tarif.tohum}`;
  const out = [];
  const baslik = `${L('brand')} ${sonucBaslik(sonuc, dil)}`;
  const notlar = [];
  out.push({ yol: `${kok}/README.md`, icerik: sozlukMd(sonuc, { bic, diy, dil, notlar }) });
  out.push({ yol: `${kok}/tarif.json`, icerik: JSON.stringify(tarif, null, 2) + '\n' });
  const surumler = [['temiz', sonuc.tablolar, false]];
  if (sonuc.kirli) surumler.push(['kirli', sonuc.kirli.tablolar, true]);
  for (const [klasor, tablolar, ham] of surumler) {
    const kl = dil === 'en' ? (klasor === 'temiz' ? 'clean' : 'dirty') : klasor;
    const tad = t => dil === 'en' ? t.en : t.ad;
    if (bic.has('csv')) for (const t of tablolar) out.push({ yol: `${kok}/${kl}/csv/${tad(t)}.csv`, icerik: csv(t, csvOpt) });
    if (bic.has('json')) for (const t of tablolar) out.push({ yol: `${kok}/${kl}/json/${tad(t)}.json`, icerik: json(t, dil) });
    if (bic.has('sql')) for (const d of diy) out.push({ yol: `${kok}/${kl}/sql/${tarif.senaryo}_${d}${ham ? '_ham' : ''}.sql`, icerik: sql(tablolar, d, { dil, ham, baslik }) });
    if (bic.has('xlsx')) {
      if (xlsxUygun(tablolar) && JSZip) out.push({ yol: `${kok}/${kl}/${tarif.senaryo}${ham ? '_' + kl : ''}.xlsx`, icerik: await xlsx(JSZip, tablolar, dil) });
      else notlar.push(L('pk.xlsxBuyuk'));
    }
  }
  if (sonuc.kirli) out.push({ yol: `${kok}/${dil === 'en' ? 'dirty' : 'kirli'}/${dil === 'en' ? 'error_key' : 'hata_anahtari'}.csv`, icerik: anahtarCsv(sonuc.kirli, { tur: x => turAdi(x, dil) }, csvOpt) });
  if (notlar.length) out[0].icerik = sozlukMd(sonuc, { bic, diy, dil, notlar });
  return out;
}
export async function zip(sonuc, secenek, JSZip) {
  const z = new JSZip();
  for (const f of await dosyalar(sonuc, secenek, JSZip)) z.file(f.yol, f.icerik);
  return z.generateAsync({ type: 'uint8array', compression: 'DEFLATE', compressionOptions: { level: 6 } });
}
export function sonucBaslik(sonuc, dil) {
  const { tarif, tanim } = sonuc;
  return `${tanim.ad[dil]} · ${tarif.bas} → ${tarif.bit} · ${dil === 'en' ? 'seed' : 'tohum'} ${tarif.tohum}`;
}

const md = s => String(s ?? '').replace(/\|/g, '\\|').replace(/</g, '&lt;');
export function sozlukMd(sonuc, { bic, diy, dil, notlar = [] }) {
  const L = (k, p) => tt(dil, k, p);
  const { tarif, tanim, tablolar, hedefler, kontrol, kirli } = sonuc;
  const A = [];
  A.push(`# ${L('brand')}: ${md(tanim.ad[dil])}`, '', `_${L('pk.uretildi', { surum: tarif.surum })}_`, '');
  A.push(L('pk.sentetik'), '');
  A.push(`## ${L('pk.tarif')}`, '', `| | |`, `|---|---|`,
    `| ${L('ay.senaryo')} | ${md(tanim.ad[dil])} |`, `| ${L('ay.donem')} | ${tarif.bas} → ${tarif.bit} |`, `| ${L('ay.tohum')} | ${tarif.tohum} |`,
    `| ${L('ay.boyut')} | ${md(tarif.boyut)} |`, `| ${L('ay.mevsim')} | ${tarif.mevsim} |`,
    ...Object.entries(tarif.ayar).map(([k, v]) => `| ${md(k)} | ${v} |`),
    `| ${L('ay.kirlilik')} | ${md(tarif.kirlilik.duzey)} |`, '');
  A.push(L('pk.tekrar'), '');
  A.push(`## ${L('pk.dosyalar')}`, '');
  const kl = dil === 'en' ? ['clean', 'dirty'] : ['temiz', 'kirli'];
  A.push(`- \`${kl[0]}/\`: ${L('pk.temizAcik')}`);
  if (kirli) A.push(`- \`${kl[1]}/\`: ${L('pk.kirliAcik')}`, `- \`${kl[1]}/${dil === 'en' ? 'error_key' : 'hata_anahtari'}.csv\`: ${L('pk.anahtarAcik')}`);
  if (bic && bic.has('sql')) A.push(`- SQL: ${diy.join(', ')}. ${L('pk.sqlAcik')}`);
  A.push(`- ${L('pk.csvAcik')}`);
  for (const n of notlar) A.push(`- ⚠ ${n}`);
  A.push('');
  A.push(`## ${L('pk.tablolar')}`, '');
  for (const t of tablolar) {
    A.push(`### ${md(dil === 'en' ? t.en : t.ad)} (${t.satirlar.length.toLocaleString(dil === 'en' ? 'en-US' : 'tr-TR')} ${L('pk.satir')})`, '', md(t.aciklama), '');
    A.push(`| ${L('pk.sutun')} | ${L('pk.tur')} | ${L('pk.anahtar')} | ${L('pk.aciklama')} |`, '|---|---|---|---|');
    for (const c of t.sutunlar) A.push(`| ${md(dil === 'en' ? c.en || c.ad : c.ad)} | ${c.tur}${c.bos ? ' (null)' : ''} | ${c.pk ? 'PK' : ''}${c.fk ? 'FK → ' + md(c.fk) : ''} | ${md(c.aciklama || '')}${c.sonra ? ` ${L('pk.sonra', { c: c.sonra })}` : ''} |`);
    A.push('');
  }
  A.push(`## ${L('pk.gercekcilik')}`, '', ...tanim.gerekce.map(g => `- ${md(g)}`), `- ${L('pk.takvim', { y1: Object.keys(BAYRAM.ramazan)[0], y2: Object.keys(BAYRAM.ramazan).at(-1) })}`, `- ${md(MEVSIM.ayNeden)}.`, `- ${L('pk.nufus', { k: NUFUS_KAYNAK })}`, '');
  A.push(`## ${L('pk.dogrulama')}`, '', `| ${L('dg.olcu')} | ${L('dg.hedef')} | ${L('dg.gercek')} |`, '|---|---|---|');
  for (const h of hedefler) A.push(`| ${md(h.ad[dil])} | ${h.hedef == null ? '—' : fmtH(h, h.hedef, dil)} | ${fmtH(h, h.gercek, dil)} |`);
  A.push('', `| ${L('dg.kontrol')} | ${L('dg.ihlal')} |`, '|---|---|');
  for (const k of kontrol) A.push(`| ${md(k.ad[dil])} | ${k.ihlal} |`);
  A.push('');
  if (kirli) {
    A.push(`## ${L('pk.kirlilik')}`, '', L('pk.kirlilikAcik'), '', `| ${L('pk.tur')} | ${L('pk.adet')} |`, '|---|---|');
    for (const [k, v] of Object.entries(kirli.ozet)) if (v) A.push(`| ${md(turAdi(k, dil))} | ${v} |`);
    A.push('', L('pk.anahtarKullan'), '');
  }
  A.push(`## ${L('pk.lisans')}`, '', L('pk.lisansAcik'), '');
  return A.join('\n');
}
function fmtH(h, v, dil) {
  if (v == null) return '—';
  if (h.tur === 'oran') return (v * 100).toLocaleString(dil === 'en' ? 'en-US' : 'tr-TR', { maximumFractionDigits: 2 }) + '%';
  return Number(v).toLocaleString(dil === 'en' ? 'en-US' : 'tr-TR', { maximumFractionDigits: 2 });
}
