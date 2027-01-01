// Sentetik Veri Atölyesi arayüzü. Ayarlar formdan bir "tarif" nesnesine çevrilir; üretim Worker'da yapılır.
// Ekrana yazılan her değer esc() ile kaçışlanır.
import { t as tt, turAdi, metin, notYaz, kontrolAdi } from './i18n.js';
import { SENARYOLAR, tarifDuzelt, tarifSorunlari, tarifUyarilari, varsayilanDonem, tanimAl, bolgeDestekli, ayarVarsayilan } from './uret.js';
import { TUM_TURLER, bolgeTurleri, ORAN, SATIR_ORAN } from './kirlet.js';
import { DIYALEKTLER, adCevir } from './disa.js';
import { fmtH, yuzde, dosyaAdlari } from './paket.js';
import { sayiAlaniKoru } from './ortak-arayuz.js';

const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch { /* yok */ } }, sil(k) { try { localStorage.removeItem(k); } catch { /* yok */ } } };
const qs = new URLSearchParams(location.search).get('lang');
const S = { lang: qs === 'en' || qs === 'tr' ? qs : (store.get('sva.lang') || 'tr'), senaryo: 'eticaret', boyut: 'kucuk', ozel: null, mevsim: 1, kir: 'hafif', turler: new Set(TUM_TURLER), dil: 'tr', bolge: 'tr', bolgeElle: false, dilElle: false, bicim: new Set(['csv', 'xlsx', 'sql']), diy: new Set(['tsql']), ozet: null, tab: 'onizleme', tablo: null, surum: 'temiz', anFiltre: '', req: 0, ayar: {}, bayat: false, paket: false };
const L = (k, p) => tt(S.lang, k, p);
// Veri bölgesi ve sütun dili varsayılanı arayüz dilini izler (İngilizce → International, İngilizce sütunlar); kullanıcı elle
// seçtiyse ya da ayarlar geri yüklendiyse dil düğmesi bunları değiştirmez. Bölge yalnız destekli senaryoda etkindir.
const dilVarsayilan = () => { if (!S.bolgeElle) S.bolge = S.lang === 'en' ? 'intl' : 'tr'; if (!S.dilElle) S.dil = S.lang === 'en' ? 'en' : 'tr'; };
dilVarsayilan();
const bolgeEtkin = () => bolgeDestekli(S.senaryo) ? S.bolge : 'tr';
const sayi = (n, d = 0) => Number(n).toLocaleString(S.lang === 'en' ? 'en-US' : 'tr-TR', { maximumFractionDigits: d });

// --- form ---
// Radyo grupları: seçili olan tek sekme durağı, ok tuşlarıyla gezilir (aşağıdaki keydown)
function seg(el, items, cur, name) {
  el.innerHTML = items.map(([v, label]) => { const on = String(v) === String(cur); return `<button type="button" role="radio" class="segb" aria-checked="${on}" tabindex="${on ? 0 : -1}" data-${name}="${esc(v)}">${label}</button>`; }).join('');
}
function cizForm() {
  document.documentElement.lang = S.lang;
  for (const el of document.querySelectorAll('[data-i18n]')) el.textContent = L(el.dataset.i18n);
  for (const el of document.querySelectorAll('[data-i18n-attr]')) for (const cift of el.dataset.i18nAttr.split(',')) { const [ad, k] = cift.split(':'); el.setAttribute(ad, L(k)); }
  document.title = `${L('brand')} · ${S.lang === 'tr' ? 'Türkiye\'ye uygun ya da uluslararası, tutarlı sentetik veri setleri' : 'Consistent synthetic datasets for Türkiye or an international company'}`;
  const bolge = bolgeEtkin(), tn = tanimAl(S.senaryo, bolge), destek = bolgeDestekli(S.senaryo);
  // bölge seçimi yalnız International'ı tamamlanmış senaryoda açık (diğerlerinde International düğmesi kapalı ve nedeni yazılı)
  $('bolge').innerHTML = ['tr', 'intl'].map(b => { const on = b === bolge, kapali = b === 'intl' && !destek; return `<button type="button" role="radio" class="segb" aria-checked="${on}" tabindex="${on ? 0 : -1}" data-bolge="${b}"${kapali ? ' disabled aria-describedby="bolgeYok"' : ''}>${esc(L('bolge.' + b))}</button>`; }).join('');
  $('bolgeIpucu').hidden = !destek; $('bolgeYok').hidden = destek;
  $('senaryolar').innerHTML = Object.values(SENARYOLAR).map(({ tanim: x }) => `<button type="button" role="radio" class="kart" aria-checked="${x.id === S.senaryo}" tabindex="${x.id === S.senaryo ? 0 : -1}" data-senaryo="${esc(x.id)}"><b>${esc(x.ad[S.lang])}</b><span>${esc(x.ozet[S.lang])}</span></button>`).join('');
  seg($('boyut'), ['kucuk', 'orta', 'buyuk', 'ozel'].map(b => [b, b === 'ozel' ? esc(L('boyut.ozel')) : `${esc(L('boyut.' + b))}<small>${sayi(tn.boyut[b])} ${esc(tn.ana[S.lang])}</small>`]), S.boyut, 'boyut');
  $('ozelKutu').hidden = S.boyut !== 'ozel'; $('ozelEtiket').textContent = tn.ana[S.lang]; $('ozelSayi').max = String(anaMax());
  if (S.boyut === 'ozel' && !$('ozelSayi').value) $('ozelSayi').value = tn.boyut.kucuk;
  seg($('mevsim'), [0, 1, 1.5].map(m => [m, esc(L('mevsim.' + m))]), S.mevsim, 'mevsim');
  seg($('kirlilik'), ['yok', 'hafif', 'orta', 'agir'].map(k => [k, esc(L('kir.' + k))]), S.kir, 'kir');
  $('turKutu').hidden = S.kir === 'yok';
  const yz = v => yuzde(v, S.lang);
  $('kirIpucu').textContent = L('ay.kirIpucu', { h: yz(ORAN.hafif), o: yz(ORAN.orta), a: yz(ORAN.agir), kh: yz(SATIR_ORAN.hafif), ko: yz(SATIR_ORAN.orta), ka: yz(SATIR_ORAN.agir) });
  $('kirIpucu').hidden = S.kir === 'yok';
  $('turler').innerHTML = bolgeTurleri(bolge).map(x => `<label><input type="checkbox" data-tur="${x}"${S.turler.has(x) ? ' checked' : ''}> ${esc(turAdi(x, S.lang))}</label>`).join('');
  seg($('dil'), ['tr', 'en'].map(d => [d, esc(L('dil.' + d))]), S.dil, 'dil');
  $('bicimler').innerHTML = [['csv', 'CSV'], ['xlsx', 'Excel'], ['sql', 'SQL'], ['json', 'JSON']].map(([v, l]) => `<label><input type="checkbox" data-bicim="${v}"${S.bicim.has(v) ? ' checked' : ''}> ${l}</label>`).join('');
  $('diyalektler').hidden = !S.bicim.has('sql');
  $('diyalektler').innerHTML = `<span class="muted fs13">${esc(L('ay.diyalekt'))}:</span> ` + DIYALEKTLER.map(d => `<label><input type="checkbox" data-diy="${d}"${S.diy.has(d) ? ' checked' : ''}> ${esc(L('d.' + d))}</label>`).join('');
  $('ozelAyar').innerHTML = tn.ayarlar.map(a => `<label><span>${esc(a[S.lang])}</span><span class="birim"><input type="number" data-ayar="${esc(a.id)}" min="${a.min}" max="${a.max}" step="${a.adim || (a.tur === 'tl' ? 1000 : 1)}" value="${esc(S.ayar[a.id] ?? varsayilan(a))}" inputmode="decimal"><i>${a.tur === 'yuzde' ? '%' : a.tur === 'binde' ? '‰' : a.tur === 'tl' ? 'TL' : ''}</i></span></label>`).join('');
  if (!$('bas').value) donemYaz();
  $('donemNot').hidden = !tn.donemBoyut;
  if (!$('tohum').value) $('tohum').value = 2026;
  $('langSwitch').setAttribute('lang', S.lang === 'tr' ? 'en' : 'tr');
  bayatKontrol(); ayarKaydet();
}
// S67: form ayarları bu tarayıcıda saklanır; sayfa yenilenince geri gelir (sunucuya gitmez). Saklanan ayar bozulmuşsa ya da
// bu sürümde geçersizse sayfa varsayılanlarla açılır ve bunu söyler (hata defteri: hatırlanan bozuk ayar açılışı kilitlememeli).
const AYAR_KAYIT = 'sva.ayar';
let geriYuklendi = false;
function ayarKaydet() { if (geriYuklendi) store.set(AYAR_KAYIT, JSON.stringify({ h: formHam(), bicim: [...S.bicim], diy: [...S.diy] })); }
function ayarGeriYukle() {
  const ham = store.get(AYAR_KAYIT); let msg = '';
  if (ham) {
    try {
      const { h, bicim, diy } = JSON.parse(ham);
      if (!h || typeof h !== 'object' || tarifSorunlari(h).length) throw new Error('gecersiz');
      if (Array.isArray(bicim)) S.bicim = new Set(bicim.filter(x => ['csv', 'xlsx', 'sql', 'json'].includes(x)));
      if (Array.isArray(diy)) S.diy = new Set(diy.filter(x => DIYALEKTLER.includes(x)));
      const ozel = !['kucuk', 'orta', 'buyuk'].includes(h.boyut);
      tarifUygula({ ...h, boyut: ozel ? Number(h.boyut) : h.boyut, tohum: Number(h.tohum) });
      // tarihler o senaryo ve boyutun varsayılanındaysa boyut değişince yine güncellensin
      const v = varsayilanDonem(S.senaryo, ozel ? h.boyut : S.boyut); if ($('bas').value === v[0] && $('bit').value === v[1]) sonVarsayilan = v;
      msg = L('ayarGeri');
    } catch { store.sil(AYAR_KAYIT); msg = L('ayarGeriYok'); }
  }
  geriYuklendi = true; return msg;
}
// Varsayılan dönemi forma yazar (depoda boyuta bağlı). zorla = false ise yalnız tarihler hâlâ önceki varsayılandaysa
// (kullanıcı kendi tarihini yazdıysa ezilmez).
let sonVarsayilan = null;
// Taban ücretin varsayılanı dönem başına bağlı: tarih değişince, kullanıcı ücrete kendisi yazmadıysa güncellenir
let sonTaban = null;
const varsayilan = a => { const v = ayarVarsayilan(a, S.senaryo, bolgeEtkin(), $('bas').value || varsayilanDonem(S.senaryo, S.boyut)[0]); if (a.id === 'taban') sonTaban = String(v); return v; };
function tabanGuncelle() { const el = document.querySelector('[data-ayar="taban"]'); if (!el || sonTaban == null || el.value !== sonTaban || !/^\d{4}-\d{2}-\d{2}$/.test($('bas').value)) return; const a = tanimAl(S.senaryo, bolgeEtkin()).ayarlar.find(x => x.id === 'taban'); if (a) el.value = varsayilan(a); }
function donemYaz(zorla = true) {
  const v = varsayilanDonem(S.senaryo, S.boyut === 'ozel' ? $('ozelSayi').value : S.boyut);
  if (!zorla && !(sonVarsayilan && $('bas').value === sonVarsayilan[0] && $('bit').value === sonVarsayilan[1])) return;
  $('bas').value = v[0]; $('bit').value = v[1]; sonVarsayilan = v;
}
const anaMax = () => { const tn = SENARYOLAR[S.senaryo].tanim; return Math.floor(1_200_000 / tn.satirOrani / 1000) * 1000; };
// Formun ham değerleri (yazıldığı gibi): doğrulama bunlara bakar, üretim tarifDuzelt'ten geçmiş hâlini kullanır
function formHam() {
  const ayar = {}; for (const el of document.querySelectorAll('[data-ayar]')) ayar[el.dataset.ayar] = el.value;
  const bolge = bolgeEtkin(), liste = bolgeTurleri(bolge);
  return { senaryo: S.senaryo, bolge, boyut: S.boyut === 'ozel' ? $('ozelSayi').value : S.boyut, bas: $('bas').value, bit: $('bit').value, tohum: $('tohum').value, mevsim: S.mevsim, ayar, kirlilik: { duzey: S.kir, turler: liste.filter(x => S.turler.has(x)) }, dil: S.dil };
}
function tarif(h = formHam()) { return tarifDuzelt({ ...h, boyut: S.boyut === 'ozel' ? Number(h.boyut) : h.boyut, tohum: Number(h.tohum) }); }
// Sorunu ekrandaki alanın adıyla anlatır
function sorunMetni(p, senaryo = S.senaryo) {
  const tn = tanimAl(senaryo, bolgeEtkin());
  if (p.kod === 'donem' || p.kod === 'donemYil') return L('err.' + p.kod);
  if (p.kod === 'donemKisa') return L('v.donemKisa.' + p.senaryo, { enAz: p.enAz });
  if (p.kod === 'tarih') return L('v.tarih', { alan: L(p.alan === 'bas' ? 'ay.bas' : 'ay.bit') });
  if (p.kod === 'ayar') { const a = tn.ayarlar.find(x => x.id === p.ayar); return L('v.ayar', { ad: a ? a[S.lang] : p.ayar, min: sayi(p.min), max: sayi(p.max) }); }
  return L('v.' + p.kod, { deger: p.deger, min: sayi(p.min), gun: sayi(p.gun), max: sayi(p.max), ana: tn.ana[S.lang] });
}
const ALAN = { boyut: 'ozelSayi', bas: 'bas', bit: 'bit', tohum: 'tohum' };
function alanIsaretle(sorunlar) {
  for (const el of document.querySelectorAll('#ayar [aria-invalid]')) el.removeAttribute('aria-invalid');
  for (const p of sorunlar) { const el = p.alan && (p.alan.startsWith('ayar.') ? document.querySelector(`[data-ayar="${p.alan.slice(5)}"]`) : $(ALAN[p.alan] || '')); if (el) el.setAttribute('aria-invalid', 'true'); }
}
// Sonuç, formdaki ayarlarla üretilmediyse "eski"dir: indirme kapanır, üstte uyarı çıkar (sütun dili ve biçimler indirmede
// uygulandığı için bayatlatmaz)
const tarifImza = t => JSON.stringify([t.senaryo, t.bolge, t.boyut, t.bas, t.bit, t.tohum, t.mevsim, t.ayar, t.kirlilik.duzey, t.kirlilik.duzey === 'yok' ? null : [...(t.kirlilik.turler || bolgeTurleri(t.bolge))].sort()]);
function bayatKontrol() {
  if (!S.ozet) return;
  const h = formHam();
  S.bayat = tarifSorunlari(h).length > 0 || tarifImza(tarif(h)) !== tarifImza(S.ozet.tarif);
  $('bayat').hidden = !S.bayat; $('sonuc').classList.toggle('eski', S.bayat);
  $('indirBtn').disabled = S.bayat || S.paket;
}
function tarifUygula(t0) {
  const t = tarifDuzelt(t0);
  S.senaryo = t.senaryo; S.boyut = typeof t.boyut === 'number' ? 'ozel' : t.boyut; S.mevsim = t.mevsim; S.kir = t.kirlilik.duzey; S.dil = t.dil; S.ayar = t.ayar;
  // tarifte bölge yoksa (0.4.0 öncesi) Türkiye: eski tarif aynı veriyi verir
  S.bolge = t.bolge; S.bolgeElle = true; S.dilElle = true;
  S.turler = new Set(t.kirlilik.turler || TUM_TURLER);
  $('ozelSayi').value = typeof t.boyut === 'number' ? t.boyut : '';
  $('bas').value = t.bas; $('bit').value = t.bit; $('tohum').value = t.tohum; sonVarsayilan = null;
  cizForm();
}

// --- üretim ---
const worker = new Worker('js/worker.js', { type: 'module' });
worker.onmessage = (ev) => {
  const m = ev.data; if (m.id !== S.req) return;
  if (m.tur === 'ilerleme') { $('dolu').style.width = Math.round(m.p * 100) + '%'; $('uretBtn').textContent = L('busy', { p: Math.round(m.p * 100) }); return; }
  if (m.tur === 'sonuc') { bitti(); S.paket = false; const kaydir = S.kullanici; S.ozet = m.ozet; S.tablo = (m.ozet.tablolar.find(t => t.ad === m.ozet.tanim.ana.tablo) || m.ozet.tablolar[0]).ad; S.surum = 'temiz'; S.anFiltre = ''; cizSonuc(); bayatKontrol(); if (kaydir && matchMedia('(max-width: 960px)').matches) $('sonuc').scrollIntoView({ block: 'start' }); return; }
  // S66: paketleme yüzdesi; durum satırı ekran okuyucuya da okunduğu için yalnız her %10'da bir güncellenir
  if (m.tur === 'paketIlerleme') { const k = Math.floor(m.p / 10); if (S.paket && k !== S.paketAdim) { S.paketAdim = k; $('indirMsg').textContent = L('paketleniyorP', { p: k * 10 }); } return; }
  if (m.tur === 'zip') { const blob = new Blob([m.bytes], { type: 'application/zip' }); const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = m.ad; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 3000); S.paket = false; bayatKontrol(); $('indirBtn').disabled = S.bayat; $('indirMsg').textContent = L('indirildi', { ad: m.ad, boyut: boyutYaz(m.bytes.byteLength) }); return; }
  if (m.tur === 'hata') {
    // Üretim düştüyse Worker'daki önceki sonuç silinmiştir: ekranda eski, ilgisiz sonuç ve indirme düğmesi bırakılmaz
    bitti(); S.paket = false;
    if (m.code !== 'yok') { S.ozet = null; $('sonuc').hidden = true; $('sonucaGit').hidden = true; }
    hata(['donem', 'donemYil', 'donemKisa', 'tooLarge'].includes(m.code) ? L('err.' + m.code) : m.message);
  }
};
const boyutYaz = b => b > 1048576 ? sayi(b / 1048576, 1) + ' MB' : sayi(Math.max(1, b / 1024)) + ' KB';
function hata(msg) { $('hata').textContent = msg; $('hata').hidden = false; $('formMsg').textContent = ''; $('hata').scrollIntoView({ block: 'nearest' }); }
// S74: üretim sürerken form denetimleri kapalı (sonuç hangi ayarla üretildi belirsizleşmesin); düğmeler eylem çubuğunda
function formKilit(k) { for (const f of document.querySelectorAll('#ayar fieldset')) f.disabled = k; }
function bitti() { formKilit(false); $('uretBtn').disabled = false; $('uretBtn').textContent = L('btn.uret'); $('ilerleme').hidden = true; }
function uret() {
  $('hata').hidden = true;
  const h = formHam(), sorun = tarifSorunlari(h);
  alanIsaretle(sorun);
  if (sorun.length) { hata(sorun.map(p => sorunMetni(p)).join(' ')); bayatKontrol(); return; }
  const t = tarif(h);
  // üretim sürerken Worker'daki önceki sonuç silinmiştir: eski zip indirilmesin
  S.req++; formKilit(true); $('uretBtn').disabled = true; $('indirBtn').disabled = true; $('ilerleme').hidden = false; $('dolu').style.width = '0%';
  worker.postMessage({ tur: 'uret', id: S.req, tarif: t });
}

// --- sonuç ---
function cizSonuc() {
  const o = S.ozet; $('sonuc').hidden = false;
  $('ozetBaslik').textContent = L('sum.ok', { tablo: o.tablolar.length, satir: sayi(o.toplam) });
  const ihlal = o.kontrol.filter(k => k.ihlal).length, sapma = o.hedefler.filter(x => !hedefTutuyor(x)).length;
  $('ozetMetin').textContent = [ihlal ? L('sum.ihlal', { n: ihlal }) : L('sum.temiz'), sapma ? L(sapma === 1 ? 'sum.sapma1' : 'sum.sapmaN', { n: sapma }) : '', o.kirli ? L('sum.kirli', { n: sayi(o.kirli.toplam) }) : '', o.kirli && o.kirli.olcek < 1 ? L('sum.olcek', { n: sayi(o.kirli.sinir), k: o.kirli.olcek.toLocaleString(S.lang === 'en' ? 'en-US' : 'tr-TR', { maximumSignificantDigits: 3 }) }) : '', o.kirli && o.kirli.sinirda ? L('sum.sinirda', { n: sayi(o.kirli.sinir) }) : ''].filter(Boolean).join(' ');
  $('ozetSure').textContent = `${o.tanim.ad[S.lang]}${o.tarif.bolge === 'intl' ? ' · ' + L('bolge.intl') : ''} · ${o.tarif.bas} → ${o.tarif.bit} · ${L('sum.sure', { ms: sayi(o.sure), tohum: o.tarif.tohum })}`;
  $('indirMsg').textContent = ''; $('indirMsg').classList.remove('uyari');
  $('sonucaGit').hidden = false; $('sonucaGit').textContent = L('sonucaGit', { ozet: L('sum.ok', { tablo: o.tablolar.length, satir: sayi(o.toplam) }) });
  cizTabs(); cizPanel();
}
const TABS = ['onizleme', 'iliski', 'egilim', 'dogrulama', 'anahtar', 'sozluk'];
// S49: sekme şeridi sağa taşıyorsa (telefon) kenar solar; sona kaydırılınca kalkar
function tabDevam() { const e = $('tabs'); e.classList.toggle('devam', e.scrollLeft + e.clientWidth < e.scrollWidth - 2); }
function cizTabs() { $('tabs').innerHTML = TABS.map(k => `<button type="button" role="tab" class="tab" id="tab-${k}" aria-selected="${S.tab === k}" tabindex="${S.tab === k ? 0 : -1}" aria-controls="panel" data-tab="${k}">${esc(L('tab.' + k))}${k === 'anahtar' && S.ozet.kirli ? ` <b>${sayi(S.ozet.kirli.toplam)}</b>` : ''}</button>`).join(''); $('panel').setAttribute('aria-labelledby', 'tab-' + S.tab); const sec = $('tab-' + S.tab), tb = $('tabs');
  // Seçili sekme şeritte görünsün; yalnız şerit yana kaydırılır. scrollIntoView sayfayı da dikey kaydırıyordu: telefonda açılıştaki
  // örnek üretim bitince sayfa sonuca atlıyordu (Aralık 2026, ekran testi kayma: CLS 0,26)
  if (sec && tb.scrollWidth > tb.clientWidth) { const r = sec.getBoundingClientRect(), k = tb.getBoundingClientRect(); if (r.left < k.left) tb.scrollLeft -= k.left - r.left; else if (r.right > k.right) tb.scrollLeft += r.right - k.right; }
  tabDevam(); }
function cizPanel() {
  const p = $('panel');
  p.innerHTML = S.tab === 'onizleme' ? onizleme() : S.tab === 'iliski' ? iliski() : S.tab === 'egilim' ? egilim() : S.tab === 'dogrulama' ? dogrulama() : S.tab === 'anahtar' ? anahtar() : sozluk();
  if (S.tab === 'iliski') erDurum();
}
const sAd = c => S.dil === 'en' ? c.en || c.ad : c.ad;
const tAd = t => S.dil === 'en' ? t.en : t.ad;
const hedefTutuyor = x => x.hedef == null || Math.abs(x.gercek - x.hedef) <= Math.abs(x.hedef) * x.tol;
const ondalik = (v, tur) => typeof v === 'number' && tur === 'dec' ? v.toLocaleString(S.lang === 'en' ? 'en-US' : 'tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : String(v);
function hucre(v, tur) { if (v == null) return '<i class="nul">NULL</i>'; if (typeof v === 'number') return esc(tur === 'dec' ? v.toLocaleString(S.lang === 'en' ? 'en-US' : 'tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : String(v)); const s = String(v); return s === '' ? '<i class="nul">""</i>' : esc(s).replace(/^ +| +$/g, m => '<span class="sp">' + '·'.repeat(m.length) + '</span>'); }
function onizleme() {
  const o = S.ozet; const t = o.tablolar.find(x => x.ad === S.tablo) || o.tablolar[0];
  const kirli = S.surum === 'kirli' && o.kirli;
  const rows = kirli ? t.kirliOn : t.on, n = kirli ? t.kirliN : t.n;
  const isaret = new Map(); if (kirli) for (const h of (o.kirli.hucre[t.ad] || [])) isaret.set(h.r + ':' + h.c, h);
  // seçim listesindeki satır sayısı gösterilen sürümün sayısıdır (kirli sürümde kopyalar dahil)
  let h = `<div class="arac"><label>${esc(L('on.tablo'))} <select id="tabloSec">${o.tablolar.map(x => `<option value="${esc(x.ad)}"${x.ad === t.ad ? ' selected' : ''}>${esc(tAd(x))} (${sayi(kirli ? x.kirliN : x.n)})</option>`).join('')}</select></label>`;
  if (o.kirli) h += `<div class="seg" role="radiogroup" aria-label="${esc(L('on.surum'))}"><button type="button" role="radio" class="segb" aria-checked="${!kirli}" tabindex="${kirli ? -1 : 0}" data-surum="temiz">${esc(L('on.temiz'))}</button><button type="button" role="radio" class="segb" aria-checked="${!!kirli}" tabindex="${kirli ? 0 : -1}" data-surum="kirli">${esc(L('on.kirli'))}</button></div>`;
  h += `</div><p class="muted fs13 m0">${esc(metin(t.aciklama, S.lang))} · ${esc(L('on.ilk', { n: Math.min(100, rows.length), t: sayi(n) }))}${kirli ? ' · ' + esc(L('on.kirliIpucu')) : ''}</p>`;
  h += `<div class="tablo" tabindex="0"><table><thead><tr><th title="${esc(L('on.satirNoAcik'))}">${esc(L('on.satirNo'))}</th>${t.sutunlar.map(c => `<th title="${esc(c.tur)}">${esc(sAd(c))}${c.pk ? ' <i>PK</i>' : c.fk ? ' <i>FK</i>' : ''}</th>`).join('')}</tr></thead><tbody>`;
  // Kirli hücre ve kopya satır bir düğmedir: fareyle, dokunarak, klavyeyle (Tab) ve ekran okuyucuyla temiz değere ulaşılır
  rows.forEach((r, ri) => {
    const satirIsaret = isaret.get(ri + ':-1');
    const no = satirIsaret ? `<button type="button" class="kirb" data-kir="${ri}:-1">${ri + 2}<span class="sr"> · ${esc(turAdi(satirIsaret.tur, S.lang))}</span></button>` : ri + 2;
    h += `<tr${satirIsaret ? ' class="kopya"' : ''}><td class="no">${no}</td>${r.map((v, ci) => { const m = isaret.get(ri + ':' + ci); const tur = t.sutunlar[ci].tur; if (!m) return `<td${typeof v === 'number' ? ' class="say"' : ''}>${hucre(v, tur)}</td>`; return `<td class="kir${typeof v === 'number' ? ' say' : ''}"><button type="button" class="kirb" data-kir="${ri}:${ci}">${hucre(v, tur)}<span class="sr"> · ${esc(turAdi(m.tur, S.lang))} · ${esc(L('on.temizDeger'))}: ${esc(m.temiz == null ? 'NULL' : ondalik(m.temiz, tur))}</span></button></td>`; }).join('')}</tr>`;
  });
  return h + `</tbody></table></div>${kirli ? '<p class="kirBilgi fs13 m0" id="kirBilgi" aria-live="polite"></p>' : ''}`;
}
function kirBilgi(el) {
  const o = S.ozet, t = o.tablolar.find(x => x.ad === S.tablo) || o.tablolar[0];
  const [ri, ci] = el.dataset.kir.split(':').map(Number);
  const m = (o.kirli.hucre[t.ad] || []).find(x => x.r === ri && x.c === ci); if (!m || !$('kirBilgi')) return;
  const n = adCevir(o.tablolar, S.dil);
  $('kirBilgi').textContent = ci < 0 ? L('on.kopyaBilgi', { satir: ri + 2, tur: turAdi(m.tur, S.lang), not: m.nk ? notYaz(m.nk, S.lang, n) : m.not })
    : L('on.kirliBilgi', { satir: ri + 2, sutun: sAd(t.sutunlar[ci]), tur: turAdi(m.tur, S.lang), temiz: m.temiz == null ? 'NULL' : ondalik(m.temiz, t.sutunlar[ci].tur) });
  for (const b of document.querySelectorAll('.kirb[aria-current]')) b.removeAttribute('aria-current');
  el.setAttribute('aria-current', 'true');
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
  // S50: şema kutudan genişse kırpılmış görünüyordu. Sığdır düğmesi şemayı kutu genişliğine küçültür; kapalıyken yana kaydırılır
  // (klavyeyle de: kutu odaklanabilir) ve ipucu görünür. Varsayılan: küçültme okunur kalıyorsa (≥ %60) sığdır.
  return `<div class="arac"><button type="button" class="btn" id="erSigdir" aria-pressed="false">${esc(L('er.sigdir'))}</button><span class="muted fs13" id="erIpucu" hidden>${esc(L('er.ipucu'))}</span></div><div class="erbox" id="erbox" tabindex="0" role="region" aria-label="${esc(L('er.kutu'))}" data-w="${Wt}">${s}</svg></div>`;
}
function erDurum() {
  const box = $('erbox'); if (!box) return;
  const W = +box.dataset.w, oran = box.clientWidth / W;
  if (S.erSigdir == null) S.erSigdir = oran >= 0.6 && oran < 1;
  const sig = S.erSigdir && oran < 1;
  box.classList.toggle('sigdir', sig); $('erSigdir').setAttribute('aria-pressed', String(sig)); $('erSigdir').hidden = oran >= 1;
  $('erIpucu').hidden = sig || box.scrollWidth <= box.clientWidth + 1;
}
// S52: eksen değerleri yuvarlak (1, 2, 2,5, 5 × 10^n adımlar)
function guzelAdim(max, n = 4) {
  const ham = max / n, us = Math.pow(10, Math.floor(Math.log10(ham || 1))), k = ham / us;
  return (k <= 1 ? 1 : k <= 2 ? 2 : k <= 2.5 ? 2.5 : k <= 5 ? 5 : 10) * us;
}
function egilim() {
  const eg = S.ozet.egilim, e = eg.seri; if (!e.length) return '';
  const W = 760, H = 260, P = { l: 56, r: 12, t: 16, b: 42 };
  const adim = guzelAdim(Math.max(1, ...e.map(x => x[1]))), max = Math.ceil(Math.max(1, ...e.map(x => x[1])) / adim) * adim;
  const x = i => P.l + (e.length === 1 ? 0 : i * (W - P.l - P.r) / (e.length - 1)), y = v => H - P.b - v / max * (H - P.t - P.b);
  const olcu = { eticaret: { tr: 'sipariş sayısı', en: 'orders' }, depo: { tr: 'toplama satırı', en: 'pick lines' }, ik: { tr: 'izin başlangıcı', en: 'leave starts' } }[S.ozet.tarif.senaryo][S.lang];
  const baslik = L(eg.gunluk ? 'eg.baslikGun' : 'eg.baslik', { olcu });
  // günlük seride etiket AA-GG, aylıkta YYYY-AA
  const etiket = k => eg.gunluk ? k.slice(5) : k;
  let s = `<svg class="eg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(baslik)}">`;
  for (let v = 0; v <= max + adim / 2; v += adim) s += `<line class="izg" x1="${P.l}" x2="${W - P.r}" y1="${y(v)}" y2="${y(v)}"/><text class="eks" x="${P.l - 6}" y="${y(v) + 4}" text-anchor="end">${sayi(v, adim < 1 ? 1 : 0)}</text>`;
  s += `<polyline class="cizgi" points="${e.map((p, i) => `${x(i).toFixed(1)},${y(p[1]).toFixed(1)}`).join(' ')}"/>`;
  const sik = Math.ceil(e.length / 12);
  e.forEach((p, i) => { s += `<circle class="nk" cx="${x(i)}" cy="${y(p[1])}" r="${eg.gunluk && e.length > 40 ? 2 : 3}"><title>${esc(p[0])}: ${sayi(p[1])}</title></circle>`; if (e.length <= 14 || i % sik === 0) s += `<text class="eks" x="${x(i)}" y="${H - P.b + 16}" text-anchor="middle">${esc(etiket(p[0]))}</text>`; });
  const sen = S.ozet.tarif.senaryo, not = eg.gunluk ? (S.ozet.tarif.bolge === 'intl' ? 'eg.notGun.intl' : 'eg.notGun') : sen !== 'ik' && S.ozet.tarif.mevsim === 0 ? 'eg.notDuz' : sen === 'eticaret' ? (S.ozet.tarif.bolge === 'intl' ? 'eg.not.intl' : 'eg.not') : 'eg.not.' + sen + (S.ozet.tarif.bolge === 'intl' ? '.intl' : '');
  // S69: grafiğin değerleri klavye ve ekran okuyucu için tablo olarak da var
  const tablo = `<details class="egtablo"><summary>${esc(L('eg.tablo'))}</summary><div class="tablo dar" tabindex="0"><table><thead><tr><th>${esc(L('eg.donem'))}</th><th>${esc(olcu)}</th></tr></thead><tbody>${e.map(p => `<tr><td>${esc(p[0])}</td><td class="say">${sayi(p[1])}</td></tr>`).join('')}</tbody></table></div></details>`;
  return `<h3 class="fs16">${esc(baslik)}</h3><div class="egbox">${s}</svg></div><p class="muted fs13">${esc(L(not))}</p>${tablo}`;
}
function dogrulama() {
  // hedef, tolerans ve gerçekleşen aynı biçimde (oran %, binde ‰); "tutuyor" yalnız toleransın içinde
  const o = S.ozet; const fmt = (h, v) => fmtH(h, v, S.lang);
  let h = `<p class="muted fs13 m0">${esc(L('dg.acik'))}</p><div class="tablo dar"><table><thead><tr><th>${esc(L('dg.olcu'))}</th><th>${esc(L('dg.hedef'))}</th><th>${esc(L('dg.tolerans'))}</th><th>${esc(L('dg.gercek'))}</th><th></th></tr></thead><tbody>`;
  for (const x of o.hedefler) {
    const ok = hedefTutuyor(x);
    h += `<tr><td>${esc(x.ad[S.lang])}${x.not ? `<div class="muted fs125">${esc(x.not[S.lang])}</div>` : ''}</td><td class="say">${fmt(x, x.hedef)}</td><td class="say">${x.hedef == null ? '—' : '±' + yuzde(x.tol, S.lang)}</td><td class="say">${fmt(x, x.gercek)}</td><td>${x.hedef == null ? '' : `<span class="durum ${ok ? 'ok' : 'bak'}">${esc(L(ok ? 'dg.tamam' : 'dg.bak'))}</span>`}</td></tr>`;
  }
  h += `</tbody></table></div><div class="tablo dar"><table><thead><tr><th>${esc(L('dg.kontrol'))}</th><th>${esc(L('dg.ihlal'))}</th></tr></thead><tbody>`;
  const ad = adCevir(o.tablolar, S.dil);
  for (const k of o.kontrol) h += `<tr><td>${esc(kontrolAdi(k, S.lang, ad))}</td><td class="say"><span class="durum ${k.ihlal ? 'bak' : 'ok'}">${sayi(k.ihlal)}</span></td></tr>`;
  return h + '</tbody></table></div>';
}
function anahtar() {
  const o = S.ozet; if (!o.kirli) return `<p class="muted">${esc(L('an.yok'))}</p>`;
  const ozet = Object.entries(o.kirli.ozet).filter(([, v]) => v);
  let h = `<p class="m0">${esc(L('an.kullan'))}</p><div class="chips">${ozet.map(([k, v]) => `<button type="button" class="chip${S.anFiltre === k ? ' on' : ''}" aria-pressed="${S.anFiltre === k}" data-anfiltre="${k}">${esc(turAdi(k, S.lang))} <b>${sayi(v)}</b></button>`).join('')}${S.anFiltre ? `<button type="button" class="chip" data-anfiltre="">${esc(L('an.hepsi'))}</button>` : ''}</div>`;
  // süzgeç, Worker'ın her tür için ayrıca gönderdiği ilk 200 kayıttan çalışır (eskiden yalnız ilk 500 kayıtta arıyordu)
  const list = (S.anFiltre ? (o.kirli.anahtarTur && o.kirli.anahtarTur[S.anFiltre]) || [] : o.kirli.anahtar).slice(0, 200);
  const n = adCevir(o.tablolar, S.dil), tur = (tb, c) => { const t = o.tablolar.find(x => x.ad === tb); const s = t && t.sutunlar.find(x => x.ad === c); return s ? s.tur : null; };
  h += `<p class="muted fs13 m0">${esc(L('an.ilk', { n: list.length, t: sayi(S.anFiltre ? o.kirli.ozet[S.anFiltre] : o.kirli.toplam) }))}</p>`;
  h += `<div class="tablo" tabindex="0"><table><thead><tr><th>${esc(L('an.satir'))}</th><th>${esc(L('an.tablo'))}</th><th>PK</th><th>${esc(L('an.sutun'))}</th><th>${esc(L('an.filtre'))}</th><th>${esc(L('an.temiz'))}</th><th>${esc(L('an.kirli'))}</th><th>${esc(L('an.not'))}</th></tr></thead><tbody>`;
  for (const a of list) h += `<tr><td class="say">${a.satir}</td><td>${esc(n(a.tablo))}</td><td class="say">${esc(a.pk)}</td><td>${esc(a.sutun ? n(a.tablo, a.sutun) : '—')}</td><td>${esc(turAdi(a.tur, S.lang))}</td><td>${a.sutun ? hucre(a.temiz, tur(a.tablo, a.sutun)) : ''}</td><td class="kir">${a.sutun ? hucre(a.kirli) : ''}</td><td class="muted">${esc(a.nk ? notYaz(a.nk, S.lang, n) : a.not)}</td></tr>`;
  return h + '</tbody></table></div>';
}
function sozluk() { return `<pre class="md">${esc(S.ozet.sozluk[S.lang + '|' + S.dil])}</pre>`; }

// --- olaylar ---
// Tur 2: sayfa tekerlekle kaydırılırken odaktaki sayı alanı (iade %, enflasyon…) fark edilmeden değişiyordu (7 → 6); üretilen veri başka ayarla çıkardı
sayiAlaniKoru();
document.addEventListener('click', (ev) => {
  const kb = ev.target.closest('.kirb'); if (kb) { kirBilgi(kb); return; }
  if (ev.target.closest('#yenidenBtn')) { S.kullanici = true; uret(); return; }
  if (ev.target.closest('#erSigdir')) { S.erSigdir = $('erSigdir').getAttribute('aria-pressed') !== 'true'; erDurum(); return; }
  const el = ev.target.closest('[data-senaryo],[data-bolge],[data-boyut],[data-mevsim],[data-kir],[data-dil],[data-tab],[data-surum],[data-anfiltre]');
  if (!el) return;
  const d = el.dataset;
  if (d.senaryo) { if (S.senaryo !== d.senaryo) { S.senaryo = d.senaryo; S.ayar = {}; donemYaz(); } cizForm(); return; }
  if (d.boyut) { S.boyut = d.boyut; if (d.boyut === 'ozel' && !$('ozelSayi').value) $('ozelSayi').value = SENARYOLAR[S.senaryo].tanim.boyut.kucuk; donemYaz(false); cizForm(); if (d.boyut === 'ozel') $('ozelSayi').focus(); return; }
  if (d.bolge) { if (el.disabled) return; if (S.bolge !== d.bolge || bolgeEtkin() !== d.bolge) { S.bolge = d.bolge; S.ayar = {}; } S.bolgeElle = true; cizForm(); return; }
  if (d.mevsim) { S.mevsim = +d.mevsim; cizForm(); return; }
  if (d.kir) { S.kir = d.kir; cizForm(); return; }
  if (d.dil) { S.dil = d.dil; S.dilElle = true; cizForm(); if (S.ozet) cizPanel(); return; }
  if (d.tab) { S.tab = d.tab; cizTabs(); cizPanel(); $('tab-' + S.tab).focus(); return; }
  if (d.surum) { S.surum = d.surum; cizPanel(); return; }
  if (d.anfiltre !== undefined) { S.anFiltre = d.anfiltre; cizPanel(); return; }
});
document.addEventListener('change', (ev) => {
  const e = ev.target;
  if (e.id === 'tabloSec') { S.tablo = e.value; cizPanel(); $('tabloSec').focus(); }
  if (e.dataset.tur) { e.checked ? S.turler.add(e.dataset.tur) : S.turler.delete(e.dataset.tur); }
  if (e.closest && e.closest('#ayar')) bayatKontrol();
  if (e.dataset.bicim) { e.checked ? S.bicim.add(e.dataset.bicim) : S.bicim.delete(e.dataset.bicim); $('diyalektler').hidden = !S.bicim.has('sql'); }
  if (e.dataset.diy) { e.checked ? S.diy.add(e.dataset.diy) : S.diy.delete(e.dataset.diy); }
  if (e.dataset.ayar) S.ayar[e.dataset.ayar] = e.value;
  if (e.id === 'ozelSayi') { donemYaz(false); bayatKontrol(); }
  if (e.closest && e.closest('#ayar')) ayarKaydet();
});
document.addEventListener('focusin', (ev) => { const kb = ev.target.closest && ev.target.closest('.kirb'); if (kb) kirBilgi(kb); });
document.addEventListener('input', (ev) => { if (ev.target.closest && ev.target.closest('#ayar')) { ev.target.removeAttribute('aria-invalid'); if (ev.target.id === 'bas') tabanGuncelle(); bayatKontrol(); ayarKaydet(); } });
const OKLAR = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };
document.addEventListener('keydown', (ev) => {
  const t = ev.target; if (!t.getAttribute) return;
  if (t.getAttribute('role') === 'radio' && OKLAR[ev.key]) {
    const grup = [...t.parentElement.querySelectorAll('[role=radio]')], i = grup.indexOf(t), y = grup[(i + OKLAR[ev.key] + grup.length) % grup.length];
    const [k, v] = Object.entries(y.dataset)[0]; ev.preventDefault(); y.click();
    const sec = document.querySelector(`[data-${k.replace(/[A-Z]/g, c => '-' + c.toLowerCase())}="${CSS.escape(v)}"]`); if (sec) sec.focus();
    return;
  }
  if (t.getAttribute('role') === 'tab' && (ev.key === 'ArrowRight' || ev.key === 'ArrowLeft')) { const i = TABS.indexOf(S.tab); S.tab = TABS[(i + (ev.key === 'ArrowRight' ? 1 : TABS.length - 1)) % TABS.length]; cizTabs(); cizPanel(); $('tab-' + S.tab).focus(); }
});
$('ayar').addEventListener('submit', ev => { ev.preventDefault(); S.kullanici = true; uret(); });
$('zar').addEventListener('click', () => { const b = new Uint32Array(1); crypto.getRandomValues(b); $('tohum').value = b[0] % 1000000; });
$('indirBtn').addEventListener('click', () => {
  if (!S.ozet || S.bayat) return;
  // biçim ya da diyalekt seçilmediyse sessizce varsayılan paket inmez
  const yok = !S.bicim.size ? 'v.bicimBos' : S.bicim.has('sql') && !S.diy.size ? 'v.diyBos' : null;
  $('indirMsg').classList.toggle('uyari', !!yok);
  if (yok) { $('indirMsg').textContent = L(yok); return; }
  S.paket = true; S.paketAdim = -1; $('indirBtn').disabled = true; $('indirMsg').textContent = L('paketleniyor'); worker.postMessage({ tur: 'indir', id: S.req, secenek: { bicimler: [...S.bicim], diyalektler: [...S.diy], dil: S.dil } });
});
$('tarifKaydet').addEventListener('click', () => {
  const h = formHam(), sorun = tarifSorunlari(h); alanIsaretle(sorun);
  if (sorun.length) { hata(sorun.map(p => sorunMetni(p)).join(' ')); return; }
  const t = tarif(h), A = dosyaAdlari(t.senaryo, S.lang), ad = `${A.tarif.replace('.json', '')}-${A.senaryo}-${t.tohum}.json`; const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify({ ...t, bicimler: [...S.bicim], diyalektler: [...S.diy] }, null, 2)], { type: 'application/json' })); a.download = ad; document.body.appendChild(a); a.click(); a.remove();
  $('hata').hidden = true; $('formMsg').textContent = L('tarifKaydedildi', { ad });
});
$('tarifYukle').addEventListener('click', () => $('tarifDosya').click());
$('varsayilanBtn').addEventListener('click', () => { store.sil(AYAR_KAYIT); geriYuklendi = false; location.reload(); });
$('tarifDosya').addEventListener('change', async ev => {
  const f = ev.target.files[0]; ev.target.value = ''; if (!f) return;
  let j;
  try { if (f.size > 100000) throw 0; j = JSON.parse(await f.text()); } catch { hata(L('err.tarif')); return; }
  // geçersiz tarif sessizce düzeltilip üretilmez: sorunlar listelenir, form değişmez
  const sorun = tarifSorunlari(j);
  // "null" da geçerli JSON'dur: j.senaryo okunurken sayfa duruyordu, ileti çıkmıyordu (hoyrat, 18 Aralık 2026)
  if (sorun.length) { hata(L('err.tarifSorun', { liste: sorun.map(p => sorunMetni(p, j?.senaryo)).join(' ') })); return; }
  if (Array.isArray(j.bicimler)) S.bicim = new Set(j.bicimler.filter(x => ['csv', 'xlsx', 'sql', 'json'].includes(x))); if (Array.isArray(j.diyalektler)) S.diy = new Set(j.diyalektler.filter(x => DIYALEKTLER.includes(x)));
  tarifUygula(j); S.kullanici = true; uret();
  // bilinmeyen ayar sessizce yok sayılmaz: üretim yapılır, hangi ayarın varsayılana düştüğü söylenir (19 Aralık 2026)
  const uy = tarifUyarilari(j); if (uy.length) $('formMsg').textContent = L('tarifAyarYok', { liste: uy[0].ayarlar.join(', ') });
});
$('langSwitch').addEventListener('click', () => {
  S.lang = S.lang === 'tr' ? 'en' : 'tr'; store.set('sva.lang', S.lang);
  const u = new URL(location.href); u.searchParams.set('lang', S.lang); history.replaceState(null, '', u);
  // bölge ve sütun dili elle seçilmediyse yeni dilin varsayılanına geçer; sonuç bu yüzden eskidiyse yeniden üretilir
  const once = bolgeEtkin(); dilVarsayilan(); if (bolgeEtkin() !== once) S.ayar = {};
  cizForm(); if (S.ozet) { cizSonuc(); bayatKontrol(); if (S.bayat && bolgeEtkin() !== once) uret(); }
});

$('tabs').addEventListener('scroll', tabDevam, { passive: true });
addEventListener('resize', () => { if (S.ozet) { tabDevam(); if (S.tab === 'iliski') erDurum(); } });
const geriMsg = ayarGeriYukle();
cizForm();
if (geriMsg) $('formMsg').textContent = geriMsg;
$('ayar').classList.add('hazir');
uret();
