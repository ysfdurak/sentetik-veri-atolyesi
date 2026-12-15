// Kirli sürüm ve cevap anahtarı. Temiz tablolar değişmez; kopyası üzerinde hata eklenir.
// Her hata anahtara bir satır olarak yazılır: kirli dosyadaki satır numarası, birincil anahtar, sütun,
// hata türü, temiz değer, kirli değer. Bir hücreye en çok bir hata eklenir; bu sayede anahtar uygulanınca
// (hücre temiz değere döner, kopya satırlar silinir) veri birebir temiz sürüme döner. Bu bir testle doğrulanır.

import { notYaz } from './i18n.js';
import { ULKE, SEHIR_VARYANT, SEMBOL, PARA_BIRIMLERI, YETIM_DEPO_INTL } from './sozluk-intl.js';

// Türkiye bölgesinin hata türleri (sıra rastgele akışı belirler; değiştirilmez)
export const TURLER = ['yinelenen', 'yakinKopya', 'bosluk', 'buyukKucuk', 'karakter', 'ilYazim', 'tarihBicimi', 'sayiMetin', 'eksik', 'aykiri', 'yetim', 'tarihMantik'];
// International: Türkçe karakter ve il yerine aksanlı harf ve şehir varyantı; tarih ve sayı ülkenin yerel biçiminde
// (gün/ay sırası ve ondalık ayırıcı karışır); para birimi karışması
export const TURLER_INTL = ['yinelenen', 'yakinKopya', 'bosluk', 'buyukKucuk', 'aksan', 'sehirYazim', 'tarihGunAy', 'ondalik', 'paraBirimi', 'eksik', 'aykiri', 'yetim', 'tarihMantik'];
export const TUM_TURLER = [...new Set([...TURLER, ...TURLER_INTL])];
export const bolgeTurleri = bolge => bolge === 'intl' ? TURLER_INTL : TURLER;
export const ORAN = { hafif: 0.003, orta: 0.01, agir: 0.03 };
export const SATIR_ORAN = { hafif: 0.002, orta: 0.006, agir: 0.015 };
export const ANAHTAR_SINIR = 200000;

// UTF-8 baytlarını Windows-1252 gibi okumak: "ü" → "Ã¼", "ş" → "ÅŸ"
const CP1252 = { 0x80: '€', 0x82: '‚', 0x83: 'ƒ', 0x84: '„', 0x85: '…', 0x86: '†', 0x87: '‡', 0x88: 'ˆ', 0x89: '‰', 0x8A: 'Š', 0x8B: '‹', 0x8C: 'Œ', 0x8E: 'Ž', 0x91: '‘', 0x92: '’', 0x93: '“', 0x94: '”', 0x95: '•', 0x96: '–', 0x97: '—', 0x98: '˜', 0x99: '™', 0x9A: 'š', 0x9B: '›', 0x9C: 'œ', 0x9E: 'ž', 0x9F: 'Ÿ' };
const enc = new TextEncoder();
export function mojibake(s) { let o = ''; for (const b of enc.encode(s)) o += b < 0x80 ? String.fromCharCode(b) : (CP1252[b] || String.fromCharCode(b)); return o; }
const ASCII = { 'ç': 'c', 'ğ': 'g', 'ı': 'i', 'ö': 'o', 'ş': 's', 'ü': 'u', 'Ç': 'C', 'Ğ': 'G', 'İ': 'I', 'Ö': 'O', 'Ş': 'S', 'Ü': 'U', 'â': 'a', 'Â': 'A' };
const asciile = s => s.replace(/[çğıöşüÇĞİÖŞÜâÂ]/g, c => ASCII[c]);
const AYLAR = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
const TR_UST = s => s.replace(/i/g, 'İ').replace(/ı/g, 'I').toUpperCase();
const TR_ALT = s => s.replace(/I/g, 'ı').replace(/İ/g, 'i').toLowerCase();
const IL_SUTUN = /(^il$|_ili$|^calisma_ili$)/;
// Metin yabancı anahtarda (depo_kodu) yetim kayıt için gerçek koda benzeyen ama tabloda olmayan kodlar
const YETIM_KOD = ['BRS', 'ADN', 'KYS', 'ANT', 'ESK', 'TRB', 'SMS', 'MRS'];

const SEHIR_SUTUN = /(^sehir$|_sehri$)/;
const YETIM_ULKE = ['IT', 'BE', 'AT', 'PT', 'IE', 'SE', 'DK', 'PL'];
function uygun(tur, c, t) {
  if (c.pk) return false;
  switch (tur) {
    case 'aksan': return c.tur === 'text' && !c.fk && !/e_posta|_no$|_kodu$|para_birimi/.test(c.ad);
    case 'sehirYazim': return c.tur === 'text' && SEHIR_SUTUN.test(c.ad);
    case 'tarihGunAy': return (c.tur === 'date' || c.tur === 'datetime') && !c.sonra && t.sutunlar.some(x => x.ad === 'ulke_kodu'); // yerel biçim satırın ülkesinden
    // yalnız para sütunları (para birimli tabloda tutar ya da _usd) ve kur: oran, puan ve kg gibi birimsiz sayılara para birimi
    // eklenmesin (0.5.0; eskiden "0,15 EUR" indirim oranı, "12,50 USD" kg yazılabiliyordu)
    case 'ondalik': return c.tur === 'kur' || (c.tur === 'dec' && !/oran/.test(c.ad) && (/_usd$/.test(c.ad) || t.sutunlar.some(x => x.ad === 'para_birimi')));
    case 'paraBirimi': return c.tur === 'text' && c.ad === 'para_birimi' && t.ad !== 'ulke';
    case 'bosluk': case 'buyukKucuk': return c.tur === 'text' && !c.fk && !/(_no|_kodu|^lokasyon$|^sicil_no$)$/.test(c.ad);
    case 'karakter': return c.tur === 'text' && !c.fk && !/e_posta|_no$|_kodu$/.test(c.ad);
    case 'ilYazim': return c.tur === 'text' && IL_SUTUN.test(c.ad);
    case 'tarihBicimi': return (c.tur === 'date' || c.tur === 'datetime') && !c.sonra;
    case 'sayiMetin': return c.tur === 'dec';
    case 'eksik': return !c.fk && c.tur !== 'bool';
    case 'aykiri': return (c.tur === 'int' && /adet|adedi|dakika|desi|alan_m2/.test(c.ad)) || (c.tur === 'dec' && /fiyat|tutar|ucret|maliyet|puan/.test(c.ad));
    case 'yetim': return !!c.fk && c.fk.split('.')[0] !== t.ad;
    case 'tarihMantik': return !!c.sonra;
    default: return false;
  }
}

// Anahtar sınırına (ANAHTAR_SINIR) ulaşılınca yeni hata eklenmez: kirli veride anahtarda olmayan hata kalmaz.
// sinirda = true olursa arayüz ve README bunu söyler (Ağır düzey büyük veride tam uygulanamaz).
export function kirlet(tablolar, ayar, rng, { sinir = ANAHTAR_SINIR, olcekle = true } = {}) {
  const LISTE = bolgeTurleri(ayar.bolge), intl = ayar.bolge === 'intl';
  const turler = new Set((ayar.turler && ayar.turler.length ? ayar.turler : LISTE).filter(x => LISTE.includes(x)));
  let oran = ORAN[ayar.duzey] || ORAN.hafif, sOran = SATIR_ORAN[ayar.duzey] || SATIR_ORAN.hafif;
  // S22: beklenen hata sayısı sınırı aşıyorsa oranlar her tabloda AYNI katsayıyla düşürülür; yoksa sınır ilk tablolarda
  // dolar ve son tablolar hiç kirlenmezdi. Beklenen sayı üst tahmindir (boş hücre ve Türkçe harfsiz metin atlanır);
  // %5 pay rastgele dalgalanmaya karşı. Katsayı sözlüğe ve özete yazılır.
  const beklenen = beklenenHata(tablolar, turler, oran, sOran);
  const olcek = olcekle && beklenen > sinir ? Number((sinir / beklenen * 0.95).toPrecision(3)) : 1;
  oran *= olcek; sOran *= olcek;
  const anahtar = [], ozet = Object.fromEntries(LISTE.map(t => [t, 0]));
  const T = Object.fromEntries(tablolar.map(t => [t.ad, t]));
  const kirli = [];
  let doldu = false;
  // S54: yetim kaydın anahtarı inandırıcıdır: hedef tablodaki en büyük anahtarın biraz üstü (silinmiş ya da henüz aktarılmamış
  // kayıt gibi). Eskiden 9 haneli rastgele sayıydı (900000000+); uzunluğundan fark ediliyor, JOIN alıştırması işlemiyordu.
  // Hedef tablonun kirli sürümü (yakın kopyaların yeni anahtarları dahil) önce işlendiği için o kümede olmayan değer seçilir.
  const yetimKume = new Map();
  const yetimDeger = (ft, fc, v, r) => {
    const k = ft + '.' + fc;
    if (!yetimKume.has(k)) {
      const F = kirli.find(x => x.ad === ft) || T[ft]; const fi = F.sutunlar.findIndex(x => x.ad === fc);
      const kume = new Set(F.satirlar.map(x => x[fi])); let max = 0; for (const x of kume) if (typeof x === 'number' && x > max) max = x;
      yetimKume.set(k, { kume, max });
    }
    const { kume, max } = yetimKume.get(k);
    if (typeof v === 'number') { let x = max + r.int(1, Math.max(5, Math.round(max * 0.02))); while (kume.has(x)) x++; return x; }
    const adaylar = (String(v).length === 2 ? YETIM_ULKE : intl ? YETIM_DEPO_INTL : YETIM_KOD).filter(x => !kume.has(x));
    return adaylar.length ? r.pick(adaylar) : `X${r.int(100, 999)}`;
  };
  for (const t of tablolar) {
    const r = rng.alt(t.ad);
    // satır nesneleri: { v: değerler, kopya: null | {tur, asil} }
    const satirlar = t.satirlar.map(v => ({ v: v.slice(), kopya: null }));
    const pkI = t.sutunlar.findIndex(c => c.pk);
    // International: satırın ülkesi (yerel tarih ve sayı biçimi) ve para birimi; temiz satırdan okunur (aynı satırın ülke
    // hücresi daha önce kirletilmiş olabilir)
    const ulI = t.sutunlar.findIndex(c => c.ad === 'ulke_kodu'), pbI = t.sutunlar.findIndex(c => c.ad === 'para_birimi');
    const UST = intl ? (x => x.toUpperCase()) : TR_UST, ALT = intl ? (x => x.toLowerCase()) : TR_ALT;
    const ekle = (so, ci, tur, kirliDeger, nt) => {
      if (anahtar.length >= sinir) { doldu = true; return false; }
      anahtar.push({ tablo: t.ad, so, pk: pkI >= 0 ? so.v[pkI] : null, sutun: t.sutunlar[ci].ad, ci, tur, temiz: so.v[ci], kirli: kirliDeger, not: nt ? notYaz(nt) : '', nk: nt || null });
      so.v[ci] = kirliDeger; ozet[tur]++; return true;
    };
    const kilitli = new Map();
    const al = (ri, ci) => { const k = ri * 1000 + ci; if (kilitli.has(k)) return false; kilitli.set(k, 1); return true; };
    const n = satirlar.length; if (!n) { kirli.push({ ...t, satirlar: [] }); continue; }
    const kac = () => Math.max(0, Math.round(n * oran * r.float(0.7, 1.3)));
    t.sutunlar.forEach((c, ci) => {
      for (const tur of turler) {
        if (tur === 'yinelenen' || tur === 'yakinKopya' || !uygun(tur, c, t)) continue;
        const m = Math.min(n, kac() || (r.chance(oran * n) ? 1 : 0));
        for (let j = 0; j < m; j++) {
          const ri = r.int(0, n - 1), so = satirlar[ri], v = so.v[ci];
          if (v == null || v === '') continue;
          if (tur === 'tarihMantik') {
            const oi = t.sutunlar.findIndex(x => x.ad === c.sonra); const ov = so.v[oi];
            if (ov == null || !al(ri, ci) || !al(ri, oi)) continue;
            const d = new Date(String(ov).replace(' ', 'T') + 'Z'); d.setUTCDate(d.getUTCDate() - r.int(1, 10));
            const yeni = c.tur === 'datetime' ? d.toISOString().slice(0, 19).replace('T', ' ') : d.toISOString().slice(0, 10);
            ekle(so, ci, tur, yeni, { kod: 'tarihMantik', tablo: t.ad, a: c.ad, b: c.sonra }); continue;
          }
          if (!al(ri, ci)) continue;
          let yeni = null, not = null;
          switch (tur) {
            case 'bosluk': yeni = r.pick([' ' + v, v + ' ', '  ' + v + ' ', v.replace(' ', '  ')]); if (yeni === v) yeni = v + ' '; break;
            // yalnız harf büyüklüğü değişir; Türkçe harfi düşürmek ayrı bir hatadır (bozuk karakter / il yazımı)
            case 'buyukKucuk': yeni = r.pick([UST, ALT, UST])(v); if (yeni === v) yeni = ALT(v) === v ? UST(v) : ALT(v); break;
            case 'aksan': if (!/[^\x00-\x7F]/.test(v)) { kilitli.delete(ri * 1000 + ci); continue; } yeni = r.chance(0.7) ? mojibake(v) : v.replace(/[^\x00-\x7F]/g, '?'); break;
            case 'sehirYazim': yeni = sehirVaryant(v, r); break;
            case 'tarihGunAy': { const u = ULKE[ulI >= 0 ? t.satirlar[ri][ulI] : null]; const o = tarihYerel(v, c.tur, r, u); yeni = o.v; not = { kod: o.yerel ? 'tarihGunAyYerel' : 'tarihGunAyKarisik', b: o.b, ulke: u ? u.kod : '' }; break; }
            case 'ondalik': { const u = ULKE[ulI >= 0 ? t.satirlar[ri][ulI] : null]; const pb = /_usd$/.test(c.ad) || !u ? 'USD' : (pbI >= 0 ? t.satirlar[ri][pbI] : u.para); const o = sayiYerel(v, r, u, pb, c.tur === 'kur' ? 4 : 2); yeni = o.v; not = { kod: 'ondalik', a: o.a }; break; }
            case 'paraBirimi': { if (!PARA_BIRIMLERI.includes(v)) { kilitli.delete(ri * 1000 + ci); continue; } const sembol = r.chance(0.3); yeni = sembol ? SEMBOL[v] : r.pick(PARA_BIRIMLERI.filter(x => x !== v)); not = { kod: sembol ? 'paraBirimiSembol' : 'paraBirimiKod', ulke: ulI >= 0 ? t.satirlar[ri][ulI] : '', dogru: v }; break; }
            case 'karakter': if (!/[çğıöşüÇĞİÖŞÜ]/.test(v)) { kilitli.delete(ri * 1000 + ci); continue; } yeni = mojibake(v); break;
            case 'ilYazim': { const a = asciile(v); yeni = a !== v && r.chance(0.6) ? a : v.length > 4 ? v.slice(0, 2) + v.slice(3) : v + 'n'; break; }
            case 'tarihBicimi': yeni = tarihBicim(v, c.tur, r); break;
            case 'sayiMetin': yeni = sayiBicim(v, r); break;
            case 'eksik': yeni = r.pick(intl ? [null, '', '-', 'none', 'NULL', 'N/A'] : [null, '', '-', 'yok', 'NULL', 'N/A']); not = yeni == null ? { kod: 'eksikNull' } : yeni === '' ? { kod: 'eksikBos' } : { kod: 'eksikMetin', v: yeni }; break;
            case 'aykiri':
              // 0 indirimden 0,01'e ya da 0 adetten 9999'a geçiş aykırı değil, sıradan bir değer gibi görünür
              if (v === 0) { kilitli.delete(ri * 1000 + ci); continue; }
              if (c.tur === 'int') { yeni = r.pick([9999, 0, -v || -1, v * 100]); }
              else { yeni = r.pick([-v, Math.round(v * 100 * 100) / 100, 0.01]); }
              if (yeni === v) yeni = 9999;
              break;
            case 'yetim': { const [ft, fc] = c.fk.split('.'); yeni = yetimDeger(ft, fc, v, r); not = { kod: 'yetim', tablo: ft, sutun: fc }; break; }
          }
          if (yeni === v) { kilitli.delete(ri * 1000 + ci); continue; }
          // S43: her hata türünün anahtarda açıklayıcı bir notu olur (eskiden yalnız eksik, yetim ve kopyada vardı)
          if (!ekle(so, ci, tur, yeni, not || { kod: tur })) break;
        }
      }
    });
    // satır düzeyi: tam kopya ve yakın kopya (yeni birincil anahtarla, metin biraz farklı)
    const eklenen = [];
    // kopya satır da anahtara bir kayıt yazar; anahtar dolduysa kopya eklenmez (eklenip anahtara yazılmazsa
    // "anahtar uygulanınca veri temiz sürüme döner" sözü bozulur)
    const yer = () => anahtar.length + eklenen.length < sinir || ((doldu = true), false);
    if (turler.has('yinelenen')) { const m = Math.round(n * sOran * r.float(0.7, 1.3)); for (let j = 0; j < m; j++) { const as = satirlar[r.int(0, n - 1)]; if (!yer()) break; const kopya = { v: as.v.slice(), kopya: { tur: 'yinelenen', asil: as } }; eklenen.push(kopya); } }
    const yakinUygun = pkI >= 0 && t.sutunlar[pkI].tur === 'int' && t.sutunlar.some(c => c.tur === 'text' && !c.fk && !c.pk);
    if (turler.has('yakinKopya') && yakinUygun) {
      let maxPk = 0; for (const so of satirlar) if (so.v[pkI] > maxPk) maxPk = so.v[pkI];
      const ti = t.sutunlar.findIndex(c => c.tur === 'text' && !c.fk && !c.pk && !/_no$|_kodu$/.test(c.ad));
      const m = Math.round(n * sOran * 0.5 * r.float(0.7, 1.3));
      for (let j = 0; j < m; j++) {
        const as = satirlar[r.int(0, n - 1)]; if (!yer()) break; const v = as.v.slice(); v[pkI] = ++maxPk;
        if (ti >= 0 && typeof v[ti] === 'string') v[ti] = r.chance(0.5) ? UST(v[ti]) : v[ti] + ' ';
        eklenen.push({ v, kopya: { tur: 'yakinKopya', asil: as } });
      }
    }
    // kopyaları rastgele yerlere yerleştir
    const son = satirlar.slice();
    for (const k of eklenen) son.splice(r.int(0, son.length), 0, k);
    const sira = new Map(son.map((so, i) => [so, i + 2])); // 1. satır başlık
    for (const so of eklenen) {
      ozet[so.kopya.tur]++;
      const nt = { kod: 'kopya', n: sira.get(so.kopya.asil) };
      anahtar.push({ tablo: t.ad, so, pk: pkI >= 0 ? so.v[pkI] : null, sutun: null, ci: -1, tur: so.kopya.tur, temiz: null, kirli: null, not: notYaz(nt), nk: nt });
    }
    for (const a of anahtar) if (a.tablo === t.ad) a.satir = sira.get(a.so);
    kirli.push({ ...t, satirlar: son.map(so => so.v), _nesne: son });
  }
  const sonAnahtar = anahtar.map(a => ({ satir: a.satir, tablo: a.tablo, pk: a.pk, sutun: a.sutun, tur: a.tur, temiz: a.temiz, kirli: a.kirli, not: a.not, nk: a.nk }));
  for (const k of kirli) delete k._nesne;
  return { tablolar: kirli, anahtar: sonAnahtar, ozet, toplam: sonAnahtar.length, sinirda: doldu, sinir, olcek, beklenen: Math.round(beklenen) };
}

// Ölçeklemesiz beklenen hata sayısı: hücre hataları (uygun sütun × tür × satır × oran) + kopya satırlar
export function beklenenHata(tablolar, turler, oran, sOran) {
  let top = 0;
  for (const t of tablolar) {
    const n = t.satirlar.length; if (!n) continue;
    for (const c of t.sutunlar) for (const tur of turler) if (tur !== 'yinelenen' && tur !== 'yakinKopya' && uygun(tur, c, t)) top += Math.min(n, n * oran);
    const pkI = t.sutunlar.findIndex(c => c.pk);
    if (turler.has('yinelenen')) top += n * sOran;
    if (turler.has('yakinKopya') && pkI >= 0 && t.sutunlar[pkI].tur === 'int' && t.sutunlar.some(c => c.tur === 'text' && !c.fk && !c.pk)) top += n * sOran * 0.5;
  }
  return top;
}


// Şehir adının gerçek hayattaki yazım varyantı (İngilizce ad, aksansız yazım, kısaltma); yoksa aksan düşer ya da bir harf eksik
function sehirVaryant(v, r) {
  const liste = SEHIR_VARYANT[v];
  if (liste && r.chance(0.7)) return r.pick(liste);
  const sade = v.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  if (sade !== v) return sade;
  return v.length > 4 ? v.slice(0, 2) + v.slice(3) : v + 'e';
}
// Tarih ülkenin yerel biçiminde (%60) ya da gün/ay sırası ters (%40, "karışık"): ABD satırında GG/AA, Avrupa satırında AA/GG.
// b: 'D.M.Y' gibi kalıp (gün, ay, yıl ve ayırıcı). Ülkesi bilinmeyen satırda iki sıradan biri, "/" ile.
export function tarihYerel(v, tur, r, u) {
  const y = v.slice(0, 4), a = v.slice(5, 7), g = v.slice(8, 10);
  const yerel = !!u && r.chance(0.6);
  const ayr = yerel ? u.ayr : '/';
  const mdy = u ? (yerel ? u.tarih === 'MDY' : u.tarih !== 'MDY') : r.chance(0.5);
  let t = mdy ? `${a}${ayr}${g}${ayr}${y}` : `${g}${ayr}${a}${ayr}${y}`;
  if (tur === 'datetime') {
    const sa = +v.slice(11, 13), dk = v.slice(14, 16);
    t += u && u.saat12 && yerel ? ` ${(sa % 12) || 12}:${dk} ${sa < 12 ? 'AM' : 'PM'}` : ` ${v.slice(11, 16)}`;
  }
  return { v: t, yerel, b: (mdy ? ['M', 'D', 'Y'] : ['D', 'M', 'Y']).join(ayr) };
}
// Sayı metin olarak, ülkenin yerel ayırıcılarıyla (%70) ya da öbür gelenekle (%30, "karışık"). İki ondalık (kurda dört) her zaman yazılır.
// Hiçbir CSV geleneğinde düz sayı gibi okunmamalı: binlik ayırıcı yoksa para birimi kodu eklenir ("12,50 EUR", "12.50 USD").
export function sayiYerel(v, r, u, pb, ond = 2) {
  const virgulYerel = !!u && u.ondalik === ',';
  const virgul = r.chance(0.7) ? virgulYerel : !virgulYerel;
  const binlik = virgul ? (u && u.binlik === ' ' ? ' ' : '.') : ',';
  const [tam, kes] = Math.abs(v).toFixed(ond).split('.'), isa = v < 0 ? '-' : '';
  let yeni = `${isa}${tam.replace(/\B(?=(\d{3})+(?!\d))/g, binlik)}${virgul ? ',' : '.'}${kes}`;
  if (DUZ_SAYI.test(yeni)) yeni += ' ' + pb;
  return { v: yeni, a: virgul ? 'virgul' : 'nokta' };
}

function tarihBicim(v, tur, r) {
  const y = v.slice(0, 4), a = v.slice(5, 7), g = v.slice(8, 10), sa = tur === 'datetime' ? v.slice(11, 16) : '';
  const f = r.int(0, 3);
  const t = f === 0 ? `${g}.${a}.${y}` : f === 1 ? `${a}/${g}/${y}` : f === 2 ? `${g}/${a}/${y}` : `${+g} ${AYLAR[+a - 1]} ${y}`;
  return sa ? `${t} ${sa}` : t;
}
// Metin olarak sayı: kirli metin hiçbir dil kuralında düz sayı gibi okunmamalı (binlik ayırıcı, para birimi ya da
// boşlukla gruplama taşır). Yoksa "1604,45" ya da "729,90" Türkçe CSV'de sıradan bir sayıdır ve bulunacak hata kalmaz.
export function sayiBicim(v, r) {
  const f = r.int(0, 3), [tam, kes = '00'] = Math.abs(v).toFixed(2).split('.'), isa = v < 0 ? '-' : '';
  const grup = (s, sep) => s.replace(/\B(?=(\d{3})+(?!\d))/g, sep);
  const yeni = f === 0 ? `${isa}${grup(tam, '.')},${kes}` : f === 1 ? `${isa}${grup(tam, ',')}.${kes}` : f === 2 ? `${isa}₺${grup(tam, '.')},${kes}` : `${isa}${grup(tam, ' ')},${kes.replace(/0$/, '')}`;
  return DUZ_SAYI.test(yeni) ? `${yeni} TL` : yeni;
}
export const DUZ_SAYI = /^-?\d+([.,]\d+)?$/;

// Anahtarı kirli veriye uygula: hücreleri temiz değere döndür, kopya satırları sil (testte kullanılır)
export function anahtarUygula(kirliTablolar, anahtar) {
  const out = [];
  for (const t of kirliTablolar) {
    const rows = t.satirlar.map(v => v.slice());
    const sil = new Set();
    for (const a of anahtar) {
      if (a.tablo !== t.ad) continue;
      const i = a.satir - 2;
      if (a.sutun == null) { sil.add(i); continue; }
      const ci = t.sutunlar.findIndex(c => c.ad === a.sutun); rows[i][ci] = a.temiz;
    }
    out.push({ ...t, satirlar: rows.filter((_, i) => !sil.has(i)) });
  }
  return out;
}
