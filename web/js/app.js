// Sentetik Veri Atölyesi arayüzü. Ayarlar formdan bir "tarif" nesnesine çevrilir; üretim Worker'da yapılır.
// Ekrana yazılan her değer esc() ile kaçışlanır.
import { t as tt, turAdi } from './i18n.js';
import { SENARYOLAR, tarifDuzelt } from './uret.js';
import { TURLER } from './kirlet.js';
import { DIYALEKTLER } from './disa.js';

const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch { /* yok */ } } };
const qs = new URLSearchParams(location.search).get('lang');
const S = { lang: qs === 'en' || qs === 'tr' ? qs : (store.get('sva.lang') || 'tr'), senaryo: 'eticaret', boyut: 'kucuk', ozel: null, mevsim: 1, kir: 'hafif', turler: new Set(TURLER), dil: 'tr', bicim: new Set(['csv', 'xlsx', 'sql']), diy: new Set(['tsql']), ozet: null, tab: 'onizleme', tablo: null, surum: 'temiz', anFiltre: '', req: 0, ayar: {} };
const L = (k, p) => tt(S.lang, k, p);
const sayi = (n, d = 0) => Number(n).toLocaleString(S.lang === 'en' ? 'en-US' : 'tr-TR', { maximumFractionDigits: d });

// --- form ---
function seg(el, items, cur, name) {
  el.innerHTML = items.map(([v, label]) => `<button type="button" role="radio" class="segb" aria-checked="${String(v) === String(cur)}" data-${name}="${esc(v)}">${label}</button>`).join('');
}
function cizForm() {
  document.documentElement.lang = S.lang;
  for (const el of document.querySelectorAll('[data-i18n]')) el.textContent = L(el.dataset.i18n);
  document.title = `${L('brand')} · ${S.lang === 'tr' ? 'Türkiye\'ye uygun, tutarlı sentetik veri setleri' : 'Consistent synthetic datasets for Turkey'}`;
  const tn = SENARYOLAR[S.senaryo].tanim;
  $('senaryolar').innerHTML = Object.values(SENARYOLAR).map(({ tanim: x }) => `<button type="button" role="radio" class="kart" aria-checked="${x.id === S.senaryo}" data-senaryo="${esc(x.id)}"><b>${esc(x.ad[S.lang])}</b><span>${esc(x.ozet[S.lang])}</span></button>`).join('');
  seg($('boyut'), ['kucuk', 'orta', 'buyuk', 'ozel'].map(b => [b, b === 'ozel' ? esc(L('boyut.ozel')) : `${esc(L('boyut.' + b))}<small>${sayi(tn.boyut[b])} ${esc(tn.ana[S.lang])}</small>`]), S.boyut, 'boyut');
  $('ozelKutu').hidden = S.boyut !== 'ozel'; $('ozelEtiket').textContent = tn.ana[S.lang];
  if (S.boyut === 'ozel' && !$('ozelSayi').value) $('ozelSayi').value = tn.boyut.kucuk;
  seg($('mevsim'), [0, 1, 1.5].map(m => [m, esc(L('mevsim.' + m))]), S.mevsim, 'mevsim');
  seg($('kirlilik'), ['yok', 'hafif', 'orta', 'agir'].map(k => [k, esc(L('kir.' + k))]), S.kir, 'kir');
  $('turKutu').hidden = S.kir === 'yok';
  $('turler').innerHTML = TURLER.map(x => `<label><input type="checkbox" data-tur="${x}"${S.turler.has(x) ? ' checked' : ''}> ${esc(turAdi(x, S.lang))}</label>`).join('');
  seg($('dil'), ['tr', 'en'].map(d => [d, esc(L('dil.' + d))]), S.dil, 'dil');
  $('bicimler').innerHTML = [['csv', 'CSV'], ['xlsx', 'Excel'], ['sql', 'SQL'], ['json', 'JSON']].map(([v, l]) => `<label><input type="checkbox" data-bicim="${v}"${S.bicim.has(v) ? ' checked' : ''}> ${l}</label>`).join('');
  $('diyalektler').hidden = !S.bicim.has('sql');
  $('diyalektler').innerHTML = `<span class="muted fs13">${esc(L('ay.diyalekt'))}:</span> ` + DIYALEKTLER.map(d => `<label><input type="checkbox" data-diy="${d}"${S.diy.has(d) ? ' checked' : ''}> ${esc(L('d.' + d))}</label>`).join('');
  $('ozelAyar').innerHTML = tn.ayarlar.map(a => `<label><span>${esc(a[S.lang])}</span><span class="birim"><input type="number" data-ayar="${esc(a.id)}" min="${a.min}" max="${a.max}" step="${a.tur === 'tl' ? 1000 : 1}" value="${esc(S.ayar[a.id] ?? a.varsayilan)}" inputmode="decimal"><i>${a.tur === 'yuzde' ? '%' : a.tur === 'binde' ? '‰' : a.tur === 'tl' ? 'TL' : ''}</i></span></label>`).join('');
  if (!$('bas').value) { $('bas').value = tn.donem[0]; $('bit').value = tn.donem[1]; }
  if (!$('tohum').value) $('tohum').value = 2026;
  $('langSwitch').setAttribute('lang', S.lang === 'tr' ? 'en' : 'tr');
}
function tarif() {
  const ayar = {}; for (const el of document.querySelectorAll('[data-ayar]')) ayar[el.dataset.ayar] = el.value;
  return tarifDuzelt({ senaryo: S.senaryo, boyut: S.boyut === 'ozel' ? Math.max(10, +$('ozelSayi').value || 0) : S.boyut, bas: $('bas').value, bit: $('bit').value, tohum: +$('tohum').value, mevsim: S.mevsim, ayar, kirlilik: { duzey: S.kir, turler: [...S.turler] }, dil: S.dil });
}
function tarifUygula(t0) {
  const t = tarifDuzelt(t0);
  S.senaryo = t.senaryo; S.boyut = typeof t.boyut === 'number' ? 'ozel' : t.boyut; S.mevsim = t.mevsim; S.kir = t.kirlilik.duzey; S.dil = t.dil; S.ayar = t.ayar;
  S.turler = new Set(t.kirlilik.turler || TURLER);
  $('ozelSayi').value = typeof t.boyut === 'number' ? t.boyut : '';
  $('bas').value = t.bas; $('bit').value = t.bit; $('tohum').value = t.tohum;
  cizForm();
}

// --- üretim ---
const worker = new Worker('js/worker.js', { type: 'module' });
worker.onmessage = (ev) => {
  const m = ev.data; if (m.id !== S.req) return;
  if (m.tur === 'ilerleme') { $('dolu').style.width = Math.round(m.p * 100) + '%'; $('uretBtn').textContent = L('busy', { p: Math.round(m.p * 100) }); return; }
  if (m.tur === 'sonuc') { bitti(); const kaydir = S.kullanici; S.ozet = m.ozet; S.tablo = m.ozet.tablolar[S.senaryo === 'ik' ? 2 : S.senaryo === 'depo' ? 3 : 3].ad; S.surum = 'temiz'; cizSonuc(); if (kaydir && matchMedia('(max-width: 960px)').matches) $('sonuc').scrollIntoView({ block: 'start' }); return; }
  if (m.tur === 'zip') { const blob = new Blob([m.bytes], { type: 'application/zip' }); const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = m.ad; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 3000); $('indirBtn').disabled = false; $('indirMsg').textContent = L('indirildi', { ad: m.ad, boyut: boyutYaz(m.bytes.byteLength) }); return; }
  if (m.tur === 'hata') { bitti(); $('indirBtn').disabled = false; hata(m.code === 'donem' ? L('err.donem') : m.code === 'donemYil' ? L('err.donemYil') : m.code === 'tooLarge' ? L('err.tooLarge') : m.message); }
};
const boyutYaz = b => b > 1048576 ? sayi(b / 1048576, 1) + ' MB' : sayi(Math.max(1, b / 1024)) + ' KB';
function hata(msg) { $('hata').textContent = msg; $('hata').hidden = false; }
function bitti() { $('uretBtn').disabled = false; $('uretBtn').textContent = L('btn.uret'); $('ilerleme').hidden = true; }
function uret() {
  $('hata').hidden = true;
  const t = tarif();
  if (t.bas > t.bit) { hata(L('err.donem')); return; }
  S.req++; $('uretBtn').disabled = true; $('ilerleme').hidden = false; $('dolu').style.width = '0%';
  worker.postMessage({ tur: 'uret', id: S.req, tarif: t });
}

// --- sonuç ---
function cizSonuc() {
  const o = S.ozet; $('sonuc').hidden = false;
  $('ozetBaslik').textContent = L('sum.ok', { tablo: o.tablolar.length, satir: sayi(o.toplam) });
  const ihlal = o.kontrol.filter(k => k.ihlal).length;
  $('ozetMetin').textContent = [ihlal ? L('sum.ihlal', { n: ihlal }) : L('sum.temiz'), o.kirli ? L('sum.kirli', { n: sayi(o.kirli.toplam) }) : ''].filter(Boolean).join(' ');
  $('ozetSure').textContent = `${o.tanim.ad[S.lang]} · ${o.tarif.bas} → ${o.tarif.bit} · ${L('sum.sure', { ms: sayi(o.sure), tohum: o.tarif.tohum })}`;
  $('indirMsg').textContent = '';
  $('sonucaGit').hidden = false; $('sonucaGit').textContent = L('sonucaGit', { ozet: L('sum.ok', { tablo: o.tablolar.length, satir: sayi(o.toplam) }) });
  cizTabs(); cizPanel();
}
const TABS = ['onizleme', 'iliski', 'egilim', 'dogrulama', 'anahtar', 'sozluk'];
function cizTabs() { $('tabs').innerHTML = TABS.map(k => `<button type="button" role="tab" class="tab" id="tab-${k}" aria-selected="${S.tab === k}" tabindex="${S.tab === k ? 0 : -1}" aria-controls="panel" data-tab="${k}">${esc(L('tab.' + k))}${k === 'anahtar' && S.ozet.kirli ? ` <b>${sayi(S.ozet.kirli.toplam)}</b>` : ''}</button>`).join(''); $('panel').setAttribute('aria-labelledby', 'tab-' + S.tab); }
function cizPanel() {
  const p = $('panel');
  p.innerHTML = S.tab === 'onizleme' ? onizleme() : S.tab === 'iliski' ? iliski() : S.tab === 'egilim' ? egilim() : S.tab === 'dogrulama' ? dogrulama() : S.tab === 'anahtar' ? anahtar() : sozluk();
}
const sAd = c => S.dil === 'en' ? c.en || c.ad : c.ad;
const tAd = t => S.dil === 'en' ? t.en : t.ad;
function hucre(v, tur) { if (v == null) return '<i class="nul">NULL</i>'; if (typeof v === 'number') return esc(tur === 'dec' ? v.toLocaleString(S.lang === 'en' ? 'en-US' : 'tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : String(v)); const s = String(v); return s === '' ? '<i class="nul">""</i>' : esc(s).replace(/^ +| +$/g, m => '<span class="sp">' + '·'.repeat(m.length) + '</span>'); }
function onizleme() {
  const o = S.ozet; const t = o.tablolar.find(x => x.ad === S.tablo) || o.tablolar[0];
  const kirli = S.surum === 'kirli' && o.kirli;
  const rows = kirli ? t.kirliOn : t.on, n = kirli ? t.kirliN : t.n;
  const isaret = new Map(); if (kirli) for (const h of (o.kirli.hucre[t.ad] || [])) isaret.set(h.r + ':' + h.c, h);
  let h = `<div class="arac"><label>${esc(L('on.tablo'))} <select id="tabloSec">${o.tablolar.map(x => `<option value="${esc(x.ad)}"${x.ad === t.ad ? ' selected' : ''}>${esc(tAd(x))} (${sayi(x.n)})</option>`).join('')}</select></label>`;
  if (o.kirli) h += `<div class="seg" role="radiogroup"><button type="button" role="radio" class="segb" aria-checked="${!kirli}" data-surum="temiz">${esc(L('on.temiz'))}</button><button type="button" role="radio" class="segb" aria-checked="${!!kirli}" data-surum="kirli">${esc(L('on.kirli'))}</button></div>`;
  h += `</div><p class="muted fs13 m0">${esc(t.aciklama)} · ${esc(L('on.ilk', { n: Math.min(100, rows.length), t: sayi(n) }))}${kirli ? ' · ' + esc(L('on.kirliIpucu')) : ''}</p>`;
  h += `<div class="tablo" tabindex="0"><table><thead><tr><th>#</th>${t.sutunlar.map(c => `<th title="${esc(c.tur)}">${esc(sAd(c))}${c.pk ? ' <i>PK</i>' : c.fk ? ' <i>FK</i>' : ''}</th>`).join('')}</tr></thead><tbody>`;
  rows.forEach((r, ri) => {
    const satirIsaret = isaret.get(ri + ':-1');
    h += `<tr${satirIsaret ? ` class="kopya" title="${esc(turAdi(satirIsaret.tur, S.lang) + ' · ' + satirIsaret.not)}"` : ''}><td class="no">${ri + 2}</td>${r.map((v, ci) => { const m = isaret.get(ri + ':' + ci); return `<td${m ? ` class="kir" title="${esc(turAdi(m.tur, S.lang))} · ${esc(L('an.temiz'))}: ${esc(m.temiz == null ? 'NULL' : m.temiz)}"` : ''}${typeof v === 'number' ? ' class="say"' : ''}>${hucre(v, t.sutunlar[ci].tur)}</td>`; }).join('')}</tr>`;
  });
  return h + '</tbody></table></div>';
}
function iliski() {
  // basit katmanlı ilişki diyagramı: yabancı anahtarı olmayan tablolar solda
  const ts = S.ozet.tablolar; const derin = new Map();
  const d = t => { if (derin.has(t.ad)) return derin.get(t.ad); derin.set(t.ad, 0); const fks = t.sutunlar.filter(c => c.fk && c.fk.split('.')[0] !== t.ad).map(c => ts.find(x => x.ad === c.fk.split('.')[0])).filter(Boolean); const v = fks.length ? Math.max(...fks.map(d)) + 1 : 0; derin.set(t.ad, v); return v; };
  ts.forEach(d);
  const kat = []; ts.forEach(t => { const k = derin.get(t.ad); (kat[k] = kat[k] || []).push(t); });
  const W = 210, RH = 17, HH = 28, GX = 70, GY = 24, P = 12;
  const kutu = new Map(); let H = 0;
  kat.forEach((list, k) => { let y = P; list.forEach(t => { const h = HH + t.sutunlar.length * RH + 6; kutu.set(t.ad, { x: P + k * (W + GX), y, h }); y += h + GY; }); H = Math.max(H, y); });
  const Wt = P * 2 + kat.length * W + (kat.length - 1) * GX;
  let s = `<svg class="er" viewBox="0 0 ${Wt} ${H}" width="${Wt}" height="${H}" role="img" aria-label="${esc(L('tab.iliski'))}"><defs><marker id="ok" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,1 L9,5 L0,9 z" class="okb"/></marker></defs>`;
  for (const t of ts) t.sutunlar.forEach((c, ci) => {
    if (!c.fk) return; const [ft, fc] = c.fk.split('.'); const A = kutu.get(t.ad), B = kutu.get(ft); if (!A || !B) return;
    const F = ts.find(x => x.ad === ft); const fi = F.sutunlar.findIndex(x => x.ad === fc);
    const y1 = A.y + HH + ci * RH + RH / 2, y2 = B.y + HH + fi * RH + RH / 2;
    if (ft === t.ad) { s += `<path class="fk" d="M${A.x + W},${y1} C${A.x + W + 40},${y1} ${A.x + W + 40},${y2} ${A.x + W},${y2}" marker-end="url(#ok)"/>`; return; }
    const x1 = A.x, x2 = B.x + W; s += `<path class="fk" d="M${x1},${y1} C${x1 - 35},${y1} ${x2 + 35},${y2} ${x2},${y2}" marker-end="url(#ok)"/>`;
  });
  for (const t of ts) {
    const b = kutu.get(t.ad);
    s += `<g class="erk"><rect x="${b.x}" y="${b.y}" width="${W}" height="${b.h}" rx="5"/><rect class="erb" x="${b.x}" y="${b.y}" width="${W}" height="${HH - 4}" rx="5"/><text class="ert" x="${b.x + 10}" y="${b.y + 17}">${esc(tAd(t))} · ${sayi(t.n)}</text>`;
    t.sutunlar.forEach((c, ci) => { s += `<text class="${c.pk ? 'pk' : c.fk ? 'fkt' : ''}" x="${b.x + 10}" y="${b.y + HH + ci * RH + 12}">${c.pk ? '🔑 ' : c.fk ? '↗ ' : ''}${esc(sAd(c))}</text><text class="tur" x="${b.x + W - 8}" y="${b.y + HH + ci * RH + 12}" text-anchor="end">${esc(c.tur)}</text>`; });
    s += '</g>';
  }
  return `<div class="erbox">${s}</svg></div>`;
}
function egilim() {
  const e = S.ozet.egilim.seri; if (!e.length) return '';
  const W = 760, H = 260, P = { l: 52, r: 12, t: 16, b: 42 };
  const max = Math.max(...e.map(x => x[1])) * 1.08;
  const x = i => P.l + (e.length === 1 ? 0 : i * (W - P.l - P.r) / (e.length - 1)), y = v => H - P.b - v / max * (H - P.t - P.b);
  let s = `<svg class="eg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(L('eg.baslik', { olcu: '' }))}">`;
  for (let k = 0; k <= 4; k++) { const v = max * k / 4; s += `<line class="izg" x1="${P.l}" x2="${W - P.r}" y1="${y(v)}" y2="${y(v)}"/><text class="eks" x="${P.l - 6}" y="${y(v) + 4}" text-anchor="end">${sayi(v)}</text>`; }
  s += `<polyline class="cizgi" points="${e.map((p, i) => `${x(i).toFixed(1)},${y(p[1]).toFixed(1)}`).join(' ')}"/>`;
  e.forEach((p, i) => { s += `<circle class="nk" cx="${x(i)}" cy="${y(p[1])}" r="3"><title>${esc(p[0])}: ${sayi(p[1])}</title></circle>`; if (e.length <= 14 || i % Math.ceil(e.length / 12) === 0) s += `<text class="eks" x="${x(i)}" y="${H - P.b + 16}" text-anchor="middle">${esc(p[0])}</text>`; });
  const olcu = { eticaret: { tr: 'sipariş sayısı', en: 'orders' }, depo: { tr: 'toplama satırı', en: 'pick lines' }, ik: { tr: 'izin başlangıcı', en: 'leave starts' } }[S.ozet.tarif.senaryo][S.lang];
  return `<h3 class="fs16">${esc(L('eg.baslik', { olcu }))}</h3><div class="egbox">${s}</svg></div><p class="muted fs13">${esc(L('eg.not'))}</p>`;
}
function dogrulama() {
  const o = S.ozet; const fmt = (h, v) => v == null ? '—' : h.tur === 'oran' ? (S.lang === 'tr' ? '%' + sayi(v * 100, 2) : sayi(v * 100, 2) + '%') : sayi(v, 2);
  let h = `<p class="muted fs13 m0">${esc(L('dg.acik'))}</p><div class="tablo dar"><table><thead><tr><th>${esc(L('dg.olcu'))}</th><th>${esc(L('dg.hedef'))}</th><th>${esc(L('dg.gercek'))}</th><th></th></tr></thead><tbody>`;
  for (const x of o.hedefler) {
    const ok = x.hedef == null || Math.abs(x.gercek - x.hedef) <= Math.abs(x.hedef) * (x.tol || 0.1);
    h += `<tr><td>${esc(x.ad[S.lang])}${x.not ? `<div class="muted fs125">${esc(x.not[S.lang])}</div>` : ''}</td><td class="say">${fmt(x, x.hedef)}</td><td class="say">${fmt(x, x.gercek)}</td><td>${x.hedef == null ? '' : `<span class="durum ${ok ? 'ok' : 'bak'}">${esc(L(ok ? 'dg.tamam' : 'dg.bak'))}</span>`}</td></tr>`;
  }
  h += `</tbody></table></div><div class="tablo dar"><table><thead><tr><th>${esc(L('dg.kontrol'))}</th><th>${esc(L('dg.ihlal'))}</th></tr></thead><tbody>`;
  for (const k of o.kontrol) h += `<tr><td>${esc(k.ad[S.lang])}</td><td class="say"><span class="durum ${k.ihlal ? 'bak' : 'ok'}">${sayi(k.ihlal)}</span></td></tr>`;
  return h + '</tbody></table></div>';
}
function anahtar() {
  const o = S.ozet; if (!o.kirli) return `<p class="muted">${esc(L('an.yok'))}</p>`;
  const ozet = Object.entries(o.kirli.ozet).filter(([, v]) => v);
  let h = `<p class="m0">${esc(L('an.kullan'))}</p><div class="chips">${ozet.map(([k, v]) => `<button type="button" class="chip${S.anFiltre === k ? ' on' : ''}" data-anfiltre="${k}">${esc(turAdi(k, S.lang))} <b>${sayi(v)}</b></button>`).join('')}${S.anFiltre ? `<button type="button" class="chip" data-anfiltre="">${esc(L('an.hepsi'))}</button>` : ''}</div>`;
  const list = o.kirli.anahtar.filter(a => !S.anFiltre || a.tur === S.anFiltre).slice(0, 200);
  h += `<p class="muted fs13 m0">${esc(L('an.ilk', { n: list.length, t: sayi(S.anFiltre ? o.kirli.ozet[S.anFiltre] : o.kirli.toplam) }))}</p>`;
  h += `<div class="tablo" tabindex="0"><table><thead><tr><th>${esc(L('an.satir'))}</th><th>${esc(L('an.tablo'))}</th><th>PK</th><th>${esc(L('an.sutun'))}</th><th>${esc(L('an.filtre'))}</th><th>${esc(L('an.temiz'))}</th><th>${esc(L('an.kirli'))}</th><th>${esc(L('an.not'))}</th></tr></thead><tbody>`;
  for (const a of list) h += `<tr><td class="say">${a.satir}</td><td>${esc(a.tablo)}</td><td class="say">${esc(a.pk)}</td><td>${esc(a.sutun || '—')}</td><td>${esc(turAdi(a.tur, S.lang))}</td><td>${a.sutun ? hucre(a.temiz) : ''}</td><td class="kir">${a.sutun ? hucre(a.kirli) : ''}</td><td class="muted">${esc(a.not)}</td></tr>`;
  return h + '</tbody></table></div>';
}
function sozluk() { return `<pre class="md">${esc(S.ozet.sozluk)}</pre>`; }

// --- olaylar ---
document.addEventListener('click', (ev) => {
  const el = ev.target.closest('[data-senaryo],[data-boyut],[data-mevsim],[data-kir],[data-dil],[data-tab],[data-surum],[data-anfiltre]');
  if (!el) return;
  const d = el.dataset;
  if (d.senaryo) { if (S.senaryo !== d.senaryo) { S.senaryo = d.senaryo; S.ayar = {}; const tn = SENARYOLAR[S.senaryo].tanim; $('bas').value = tn.donem[0]; $('bit').value = tn.donem[1]; } cizForm(); return; }
  if (d.boyut) { S.boyut = d.boyut; cizForm(); if (d.boyut === 'ozel') $('ozelSayi').focus(); return; }
  if (d.mevsim) { S.mevsim = +d.mevsim; cizForm(); return; }
  if (d.kir) { S.kir = d.kir; cizForm(); return; }
  if (d.dil) { S.dil = d.dil; cizForm(); if (S.ozet) cizPanel(); return; }
  if (d.tab) { S.tab = d.tab; cizTabs(); cizPanel(); $('tab-' + S.tab).focus(); return; }
  if (d.surum) { S.surum = d.surum; cizPanel(); return; }
  if (d.anfiltre !== undefined) { S.anFiltre = d.anfiltre; cizPanel(); return; }
});
document.addEventListener('change', (ev) => {
  const e = ev.target;
  if (e.id === 'tabloSec') { S.tablo = e.value; cizPanel(); $('tabloSec').focus(); }
  if (e.dataset.tur) { e.checked ? S.turler.add(e.dataset.tur) : S.turler.delete(e.dataset.tur); }
  if (e.dataset.bicim) { e.checked ? S.bicim.add(e.dataset.bicim) : S.bicim.delete(e.dataset.bicim); $('diyalektler').hidden = !S.bicim.has('sql'); }
  if (e.dataset.diy) { e.checked ? S.diy.add(e.dataset.diy) : S.diy.delete(e.dataset.diy); }
  if (e.dataset.ayar) S.ayar[e.dataset.ayar] = e.value;
});
document.addEventListener('keydown', (ev) => {
  const t = ev.target; if (!t.getAttribute) return;
  if (t.getAttribute('role') === 'tab' && (ev.key === 'ArrowRight' || ev.key === 'ArrowLeft')) { const i = TABS.indexOf(S.tab); S.tab = TABS[(i + (ev.key === 'ArrowRight' ? 1 : TABS.length - 1)) % TABS.length]; cizTabs(); cizPanel(); $('tab-' + S.tab).focus(); }
});
$('ayar').addEventListener('submit', ev => { ev.preventDefault(); S.kullanici = true; uret(); });
$('zar').addEventListener('click', () => { const b = new Uint32Array(1); crypto.getRandomValues(b); $('tohum').value = b[0] % 1000000; });
$('indirBtn').addEventListener('click', () => { if (!S.ozet) return; $('indirBtn').disabled = true; $('indirMsg').textContent = L('paketleniyor'); worker.postMessage({ tur: 'indir', id: S.req, secenek: { bicimler: [...S.bicim], diyalektler: [...S.diy], dil: S.dil } }); });
$('tarifKaydet').addEventListener('click', () => { const t = tarif(); const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify({ ...t, bicimler: [...S.bicim], diyalektler: [...S.diy] }, null, 2)], { type: 'application/json' })); a.download = `tarif-${t.senaryo}-${t.tohum}.json`; document.body.appendChild(a); a.click(); a.remove(); });
$('tarifYukle').addEventListener('click', () => $('tarifDosya').click());
$('tarifDosya').addEventListener('change', async ev => {
  const f = ev.target.files[0]; ev.target.value = ''; if (!f) return;
  try { if (f.size > 100000) throw 0; const j = JSON.parse(await f.text()); if (Array.isArray(j.bicimler)) S.bicim = new Set(j.bicimler.filter(x => ['csv', 'xlsx', 'sql', 'json'].includes(x))); if (Array.isArray(j.diyalektler)) S.diy = new Set(j.diyalektler.filter(x => DIYALEKTLER.includes(x))); tarifUygula(j); uret(); }
  catch { hata(L('err.tarif')); }
});
$('langSwitch').addEventListener('click', () => {
  S.lang = S.lang === 'tr' ? 'en' : 'tr'; store.set('sva.lang', S.lang);
  const u = new URL(location.href); u.searchParams.set('lang', S.lang); history.replaceState(null, '', u);
  cizForm(); if (S.ozet) { cizSonuc(); }
});

cizForm();
$('ayar').classList.add('hazir');
uret();
