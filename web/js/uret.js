// Sentetik Veri Atölyesi çekirdeği: tarif → tablolar (temiz + isteğe bağlı kirli) + doğrulama.
// Web (Worker) ve MCP aynı uret() fonksiyonunu kullanır.
import { Rng } from './rng.js';
import { donemKontrol, MIN_YIL, MAX_YIL } from './takvim.js';
import * as eticaret from './senaryolar/eticaret.js';
import * as depo from './senaryolar/depo.js';
import * as ik from './senaryolar/ik.js';
import * as eticaretIntl from './senaryolar/eticaret-intl.js';
import * as depoIntl from './senaryolar/depo-intl.js';
import * as ikIntl from './senaryolar/ik-intl.js';
import { kirlet, bolgeTurleri } from './kirlet.js';

export const SENARYOLAR = { eticaret, depo, ik };
// Veri bölgesi: 'tr' Türkiye (varsayılan; eski tarifler bu bölgeyle aynı veriyi verir), 'intl' International.
// International yalnız burada modülü olan senaryolarda açıktır (0.5.0: üç senaryonun üçünde).
export const BOLGELER = ['tr', 'intl'];
export const INTL = { eticaret: eticaretIntl, depo: depoIntl, ik: ikIntl };
// Ad nesnenin kendi alanı olmalı: "toString", "constructor" gibi adlar Object.prototype'tan işlev döndürüp çökertiyordu (ön test, 18 Aralık 2026)
const senaryoVar = sen => typeof sen === 'string' && Object.hasOwn(SENARYOLAR, sen);
export const bolgeDestekli = sen => typeof sen === 'string' && Object.hasOwn(INTL, sen);
export const senaryoModul = (sen, bolge) => (bolge === 'intl' && bolgeDestekli(sen) && INTL[sen]) || (senaryoVar(sen) && SENARYOLAR[sen]) || SENARYOLAR.eticaret;
export const tanimAl = (sen, bolge) => senaryoModul(sen, bolge).tanim;
export const SURUM = '0.8.0';
export const SINIR = { tarayici: 1_200_000, mcp: 5_000_000 };
export const TOHUM_UST = 2147483646;
const DUZEYLER = ['yok', 'hafif', 'orta', 'agir'];

// Ana tablonun (sipariş, toplama satırı, çalışan) üst sınırı: satır sınırı / ana birim başına ortalama satır.
// Üretimden ÖNCE denetlenir; yoksa 10 milyonluk istek sekmeyi dakikalarca kilitleyip çökertiyordu.
export function anaSinir(senaryo, sinir = SINIR.tarayici) {
  const tn = SENARYOLAR[senaryo].tanim;
  return Math.floor(sinir / tn.satirOrani / 1000) * 1000;
}

// Varsayılan dönem: senaryonun dönemi; depo senaryosunda boyuta bağlı (S15/S16: Küçük 1 ay, Orta 3 ay, Büyük 6 ay).
// Özel boyut, hacmi ona en yakın hazır boyutun dönemini alır (tanımın üstündeyse en büyüğünü).
export function varsayilanDonem(senaryo, boyut) {
  const tn = (senaryoVar(senaryo) ? SENARYOLAR[senaryo] : SENARYOLAR.eticaret).tanim, db = tn.donemBoyut;
  if (!db) return tn.donem;
  if (db[boyut]) return db[boyut];
  const n = Number(boyut);
  if (!Number.isFinite(n)) return tn.donem;
  const sira = Object.keys(tn.boyut).sort((a, b) => tn.boyut[a] - tn.boyut[b]);
  return db[sira.find(k => n <= tn.boyut[k]) || sira.at(-1)];
}
// En kısa dönem (S33): e-ticaret 1 ay (teslim + 14 günlük iade), depo 1 hafta, İK 3 ay. bitis >= bas + süre - 1 gün.
// "1 ay": 2026-02-01 → 2026-02-28 yeter; ay sonu taşarsa ayın son gününe kısılır (01-31 + 1 ay = 02-28).
export function enKisaBitis(senaryo, bas) {
  const k = (senaryoVar(senaryo) ? SENARYOLAR[senaryo] : SENARYOLAR.eticaret).tanim.enKisa; if (!k) return bas;
  const d = new Date(bas + 'T00:00:00Z');
  if (k.ay) { const y = d.getUTCFullYear(), m = d.getUTCMonth() + k.ay, gun = d.getUTCDate(); const son = new Date(Date.UTC(y, m + 1, 0)).getUTCDate(); d.setUTCDate(1); d.setUTCMonth(m); d.setUTCDate(Math.min(gun, son)); }
  if (k.gun) d.setUTCDate(d.getUTCDate() + k.gun);
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
}

// Eksik alanları varsayılanla doldurur ve sınırları uygular
// YYYY-AA-GG ve takvimde gerçekten olan bir gün (2025-02-30 gibi değerler varsayılana düşer)
const gecerliTarih = v => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && (d => !isNaN(d) && d.toISOString().slice(0, 10) === v)(new Date(v + 'T00:00:00Z'));
/** Ayarın varsayılanı: İK (Türkiye) taban ücreti dönemin başladığı yılın asgari ücretine göre, ötekiler sabit. */
export const ayarVarsayilan = (a, sen, bolge, bas, zam) => (a.id === 'taban' && sen === 'ik' && bolge !== 'intl' ? ik.varsayilanTaban(bas, Number.isFinite(+zam) && zam !== '' && zam != null ? +zam : 35) : a.varsayilan);
export function tarifDuzelt(t = {}) {
  const sen = senaryoVar(t.senaryo) ? t.senaryo : 'eticaret';
  const bolge = t.bolge === 'intl' && bolgeDestekli(sen) ? 'intl' : 'tr';
  const tn = tanimAl(sen, bolge);
  const boyut = typeof t.boyut === 'number' ? t.boyut : (tn.boyut[t.boyut] ? t.boyut : 'kucuk');
  const ayar = {}, bas0 = gecerliTarih(t.bas) ? t.bas : varsayilanDonem(sen, boyut)[0];
  for (const a of tn.ayarlar) { const v = t.ayar && t.ayar[a.id]; ayar[a.id] = Number.isFinite(+v) && v !== '' && v != null ? Math.min(a.max, Math.max(a.min, +v)) : ayarVarsayilan(a, sen, bolge, bas0, t.ayar && t.ayar.zam); }
  const kir = t.kirlilik || {};
  return {
    surum: SURUM, senaryo: sen, boyut,
    bas: gecerliTarih(t.bas) ? t.bas : varsayilanDonem(sen, boyut)[0], bit: gecerliTarih(t.bit) ? t.bit : varsayilanDonem(sen, boyut)[1],
    tohum: Number.isFinite(+t.tohum) ? (Math.abs(Math.floor(+t.tohum)) % 2147483647) : 2026,
    mevsim: [0, 1, 1.5].includes(+t.mevsim) ? +t.mevsim : 1,
    ayar,
    kirlilik: { duzey: DUZEYLER.includes(kir.duzey) ? kir.duzey : 'hafif', turler: Array.isArray(kir.turler) ? kir.turler.slice(0, 20) : null },
    dil: t.dil === 'en' ? 'en' : 'tr',
    bolge
  };
}

// Tarifteki geçersiz değerleri listeler (tarifDuzelt bunları sessizce düzeltir; arayüz ve tarif yükleme önce bunu sorar).
// Alan verilmemişse (undefined/null) varsayılan kullanılır ve sorun sayılmaz; boş metin ise sorundur.
// Dönen her sorun { kod, alan?, deger?, ... }; metne arayüz çevirir (i18n 'v.<kod>').
const bosMu = v => v === undefined || v === null;
const tamSayi = v => { if (typeof v === 'string' && v.trim() === '') return NaN; const n = Number(v); return Number.isInteger(n) ? n : NaN; };
export function tarifSorunlari(t = {}, { sinir = SINIR.tarayici } = {}) {
  const out = [];
  if (!t || typeof t !== 'object' || Array.isArray(t)) return [{ kod: 'bicim' }];
  if (!bosMu(t.senaryo) && !senaryoVar(t.senaryo)) { out.push({ kod: 'senaryo', deger: String(t.senaryo).slice(0, 40) }); return out; }
  const sen = senaryoVar(t.senaryo) ? t.senaryo : 'eticaret';
  if (!bosMu(t.bolge) && !BOLGELER.includes(t.bolge)) out.push({ kod: 'bolge', alan: 'bolge', deger: String(t.bolge).slice(0, 20) });
  else if (t.bolge === 'intl' && !bolgeDestekli(sen)) out.push({ kod: 'bolgeSenaryo', alan: 'bolge', senaryo: sen });
  const bolge = t.bolge === 'intl' && bolgeDestekli(sen) ? 'intl' : 'tr', tn = tanimAl(sen, bolge);
  if (!bosMu(t.boyut)) {
    if (typeof t.boyut === 'string' && tn.boyut[t.boyut]) { /* hazır boyut */ }
    else {
      const n = tamSayi(t.boyut), max = anaSinir(sen, sinir);
      if (!Number.isFinite(n) || n < 10) out.push({ kod: 'boyutMin', alan: 'boyut' });
      else if (n > max) out.push({ kod: 'boyutMax', alan: 'boyut', max });
    }
  }
  const tarih = {}, vd = varsayilanDonem(sen, bosMu(t.boyut) ? 'kucuk' : t.boyut);
  for (const k of ['bas', 'bit']) {
    if (bosMu(t[k])) { tarih[k] = vd[k === 'bas' ? 0 : 1]; continue; }
    if (!gecerliTarih(t[k])) out.push({ kod: 'tarih', alan: k }); else tarih[k] = t[k];
  }
  if (tarih.bas && tarih.bit) {
    if (tarih.bas > tarih.bit) out.push({ kod: 'donem', alan: 'bas' });
    else if (+tarih.bas.slice(0, 4) < MIN_YIL || +tarih.bit.slice(0, 4) > MAX_YIL) out.push({ kod: 'donemYil', alan: +tarih.bas.slice(0, 4) < MIN_YIL ? 'bas' : 'bit' });
    else if (tarih.bit < enKisaBitis(sen, tarih.bas)) out.push({ kod: 'donemKisa', alan: 'bit', senaryo: sen, enKisa: tn.enKisa, enAz: enKisaBitis(sen, tarih.bas) });
    else if (tn.gunlukEnAz && !bosMu(t.boyut) && !tn.boyut[t.boyut] && !out.some(p => p.alan === 'boyut')) {
      const gun = Math.round((Date.parse(tarih.bit) - Date.parse(tarih.bas)) / 864e5) + 1, min = tn.gunlukEnAz * gun;
      if (tamSayi(t.boyut) < min) out.push({ kod: 'boyutMinDonem', alan: 'boyut', min, gun });
    }
  }
  if (!bosMu(t.tohum)) { const n = tamSayi(t.tohum); if (!Number.isFinite(n) || n < 0 || n > TOHUM_UST) out.push({ kod: 'tohum', alan: 'tohum' }); }
  if (!bosMu(t.mevsim) && ![0, 1, 1.5].includes(Number(t.mevsim))) out.push({ kod: 'mevsim', alan: 'mevsim' });
  if (t.ayar && typeof t.ayar === 'object') for (const a of tn.ayarlar) {
    const v = t.ayar[a.id]; if (bosMu(v)) continue;
    const n = typeof v === 'string' && v.trim() === '' ? NaN : Number(v);
    if (!Number.isFinite(n) || n < a.min || n > a.max) out.push({ kod: 'ayar', alan: 'ayar.' + a.id, ayar: a.id, min: a.min, max: a.max });
  }
  if (!bosMu(t.dil) && !['tr', 'en'].includes(t.dil)) out.push({ kod: 'dil', alan: 'dil', deger: String(t.dil).slice(0, 20) });
  const kir = t.kirlilik;
  // MCP'deki gibi düz metin ("agir") ya da dizi verilen düzey sessizce "hafif"e dönüyordu: tarif dosyasında { duzey, turler } beklenir
  if (!bosMu(kir) && (typeof kir !== 'object' || Array.isArray(kir))) out.push({ kod: 'kirlilikBicim', alan: 'kirlilik', deger: String(kir).slice(0, 20) });
  if (kir && typeof kir === 'object' && !Array.isArray(kir)) {
    if (!bosMu(kir.duzey) && !DUZEYLER.includes(kir.duzey)) out.push({ kod: 'kirlilik', alan: 'kirlilik' });
    if (Array.isArray(kir.turler)) {
      const liste = bolgeTurleri(bolge), bilinmeyen = kir.turler.filter(x => !liste.includes(x));
      if (bilinmeyen.length) out.push({ kod: 'tur', alan: 'turler', deger: bilinmeyen.slice(0, 3).join(', ').slice(0, 60) });
      else if (!kir.turler.length && (kir.duzey || 'hafif') !== 'yok') out.push({ kod: 'turBos', alan: 'turler' });
    }
  }
  return out;
}
// Tarifte olup bu senaryoda (ve bölgede) bulunmayan ayar kimlikleri: üretim varsayılanla yapılır ama söylenir
// (19 Aralık 2026 kararı: yazım hatası `iade_orani` sessizce %7 ile üretiliyordu). Tarif bölgeler arası taşınabilir kalır.
export function tarifUyarilari(t) {
  if (!t || typeof t !== 'object' || Array.isArray(t) || !t.ayar || typeof t.ayar !== 'object' || Array.isArray(t.ayar)) return [];
  const sen = senaryoVar(t.senaryo) ? t.senaryo : 'eticaret';
  const bolge = t.bolge === 'intl' && bolgeDestekli(sen) ? 'intl' : 'tr';
  const ids = new Set(tanimAl(sen, bolge).ayarlar.map(a => a.id));
  const yok = Object.keys(t.ayar).filter(k => !ids.has(k));
  return yok.length ? [{ kod: 'ayarYok', ayarlar: yok.slice(0, 10).map(k => k.slice(0, 40)), senaryo: sen, bolge }] : [];
}
export function hedefSayi(t) { const tn = SENARYOLAR[t.senaryo].tanim; return typeof t.boyut === 'number' ? Math.max(10, Math.floor(t.boyut)) : tn.boyut[t.boyut]; }

export function uret(tarifGirdi, { ilerleme, sinir = SINIR.tarayici } = {}) {
  const t0 = Date.now();
  const tarif = tarifDuzelt(tarifGirdi);
  const S = senaryoModul(tarif.senaryo, tarif.bolge), intl = tarif.bolge === 'intl';
  const [bas, bit] = donemKontrol(tarif.bas, tarif.bit);
  if (tarif.bit < enKisaBitis(tarif.senaryo, tarif.bas)) throw Object.assign(new Error('donemKisa'), { code: 'donemKisa' });
  const N = hedefSayi(tarif);
  const max = anaSinir(tarif.senaryo, sinir);
  if (N > max) throw Object.assign(new Error('tooLarge'), { code: 'tooLarge', max });
  // International ayrı rastgele akış kullanır; Türkiye bölgesinin akışı (ve verisi) değişmez
  const rng = new Rng(tarif.tohum).alt(intl ? tarif.senaryo + ':intl' : tarif.senaryo);
  const sonuc = S.tanim.uret({ rng, bas, bit, N, ayar: tarif.ayar, mevsim: tarif.mevsim, ilerleme: ilerleme && (p => ilerleme(p * 0.85)) });
  const toplam = sonuc.tablolar.reduce((a, x) => a + x.satirlar.length, 0);
  if (toplam > sinir) throw Object.assign(new Error('tooLarge'), { code: 'tooLarge', toplam, max });
  const kontrol = [...genelKontroller(sonuc.tablolar), ...S.kontroller(Object.fromEntries(sonuc.tablolar.map(x => [x.ad, x])))];
  let kirli = null;
  if (tarif.kirlilik.duzey !== 'yok') kirli = kirlet(sonuc.tablolar, intl ? { ...tarif.kirlilik, bolge: 'intl' } : tarif.kirlilik, new Rng(tarif.tohum).alt('kirlet:' + tarif.senaryo + (intl ? ':intl' : '')));
  if (ilerleme) ilerleme(1);
  return { tarif, uyarilar: tarifUyarilari(tarifGirdi), tanim: { id: S.tanim.id, ad: S.tanim.ad, gerekce: S.tanim.gerekce, ana: S.tanim.ana, bolge: tarif.bolge }, tablolar: sonuc.tablolar, hedefler: sonuc.hedefler, kontrol, kirli, toplam, sure: Date.now() - t0 };
}

// Birincil anahtar benzersiz, yabancı anahtar geçerli, boş olmayacak alan dolu.
// Kontrol adında tablo ve sütun adı geçer: sablon ile ekranda ve sözlükte seçilen sütun dilinde yazılır (i18n kontrolAdi).
export function genelKontroller(tablolar) {
  const T = Object.fromEntries(tablolar.map(x => [x.ad, x]));
  const out = [];
  for (const t of tablolar) {
    t.sutunlar.forEach((c, i) => {
      if (c.pk) { const seen = new Set(); let n = 0; for (const r of t.satirlar) { const k = r[i]; if (seen.has(k)) n++; seen.add(k); } out.push({ ad: { tr: `${t.ad}: birincil anahtar benzersiz`, en: `${t.en}: unique primary key` }, sablon: { kod: 'pk', tablo: t.ad }, ihlal: n, genel: true }); }
      if (c.fk) {
        const [ft, fc] = c.fk.split('.'), F = T[ft]; if (!F) return;
        const fi = F.sutunlar.findIndex(x => x.ad === fc), keys = new Set(F.satirlar.map(r => r[fi]));
        let n = 0; for (const r of t.satirlar) if (r[i] != null && !keys.has(r[i])) n++;
        out.push({ ad: { tr: `${t.ad}.${c.ad} → ${c.fk}: yetim kayıt yok`, en: `${t.en}.${c.en || c.ad} → ${F.en}.${F.sutunlar[fi].en || fc}: no orphans` }, sablon: { kod: 'fk', tablo: t.ad, sutun: c.ad, ftablo: ft, fsutun: fc }, ihlal: n, genel: true });
      }
      if (!c.bos) { let n = 0; for (const r of t.satirlar) if (r[i] == null || r[i] === '') n++; if (n) out.push({ ad: { tr: `${t.ad}.${c.ad}: boş değer yok`, en: `${t.en}.${c.en || c.ad}: no empty values` }, sablon: { kod: 'bos', tablo: t.ad, sutun: c.ad }, ihlal: n, genel: true }); }
    });
  }
  return out;
}
