// Uluslararası bölge takvimi: ülkelerin ulusal resmî tatilleri ve şirket geneli talep çarpanı.
// Gün numaraları takvim.js ile aynıdır (1970-01-01 = 0, UTC). Paskalya'ya bağlı tatiller hesaplanır (anonim Gregoryen
// algoritması); bölgesel tatiller (eyalet, özerk bölge) ve hafta sonuna denk gelen tatilin ertesi güne kaydırılması
// modellenmez. ABD'de kargo firmalarının çalışmadığı altı ana gün alınır.
import { gun, haftaGunu, yil, ay, ayGunu } from './takvim.js';

// Paskalya pazarı (Gregoryen)
export function paskalya(y) {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const ayN = Math.floor((h + l - 7 * m + 114) / 31), gunN = ((h + l - 7 * m + 114) % 31) + 1;
  return gun(`${y}-${String(ayN).padStart(2, '0')}-${String(gunN).padStart(2, '0')}`);
}
// Ayın n'inci haftanın günü (hg: 0 Pazartesi … 6 Pazar); n = -1 son
function nInci(y, a, hg, n) {
  if (n > 0) { const ilk = gun(`${y}-${String(a).padStart(2, '0')}-01`); return ilk + ((hg - haftaGunu(ilk) + 7) % 7) + (n - 1) * 7; }
  const son = gun(`${a === 12 ? y + 1 : y}-${String(a === 12 ? 1 : a + 1).padStart(2, '0')}-01`) - 1; return son - ((haftaGunu(son) - hg + 7) % 7);
}
const sabit = (y, md) => gun(`${y}-${md}`);
// Ülke → yıl → tatil günleri (Set)
const TATIL_KURAL = {
  US: y => [sabit(y, '01-01'), nInci(y, 5, 0, -1), sabit(y, '07-04'), nInci(y, 9, 0, 1), nInci(y, 11, 3, 4), sabit(y, '12-25')],
  GB: y => { const p = paskalya(y); return [sabit(y, '01-01'), p - 2, p + 1, nInci(y, 5, 0, 1), nInci(y, 5, 0, -1), nInci(y, 8, 0, -1), sabit(y, '12-25'), sabit(y, '12-26')]; },
  DE: y => { const p = paskalya(y); return [sabit(y, '01-01'), p - 2, p + 1, sabit(y, '05-01'), p + 39, p + 50, sabit(y, '10-03'), sabit(y, '12-25'), sabit(y, '12-26')]; },
  FR: y => { const p = paskalya(y); return [sabit(y, '01-01'), p + 1, sabit(y, '05-01'), sabit(y, '05-08'), p + 39, p + 50, sabit(y, '07-14'), sabit(y, '08-15'), sabit(y, '11-01'), sabit(y, '11-11'), sabit(y, '12-25')]; },
  ES: y => { const p = paskalya(y); return [sabit(y, '01-01'), sabit(y, '01-06'), p - 2, sabit(y, '05-01'), sabit(y, '08-15'), sabit(y, '10-12'), sabit(y, '11-01'), sabit(y, '12-06'), sabit(y, '12-08'), sabit(y, '12-25')]; },
  // Kral Günü 27 Nisan; pazara denk gelirse 26 Nisan
  NL: y => { const p = paskalya(y), kral = sabit(y, '04-27'); return [sabit(y, '01-01'), p + 1, haftaGunu(kral) === 6 ? kral - 1 : kral, p + 39, p + 50, sabit(y, '12-25'), sabit(y, '12-26')]; }
};
const tatilCache = new Map();
export function tatilMi(ulke, g) {
  const y = yil(g), k = ulke + y;
  let s = tatilCache.get(k); if (!s) { s = new Set(TATIL_KURAL[ulke](y)); tatilCache.set(k, s); }
  return s.has(g);
}
// g'den sonraki n'inci teslim günü: pazar ve ülkenin resmî tatili sayılmaz, cumartesi sayılır (Türkiye bölgesiyle aynı kural)
export function isGunuEkleIntl(ulke, g, n) {
  let x = g, k = 0;
  while (k < n) { x++; if (haftaGunu(x) !== 6 && !tatilMi(ulke, x)) k++; }
  return x;
}
// Kargoya çıkış yapılmayan gün: pazar ya da resmî tatil
export const cikisYok = (ulke, g) => haftaGunu(g) === 6 || tatilMi(ulke, g);

// Şirket geneli talep çarpanı (gerekçe veri sözlüğünde): ay, haftanın günü, Black Friday ve Cyber Week, Noel öncesi,
// Noel ve yılbaşı düşüşü, yıl sonu ve Ocak indirimleri, okula dönüş. Ülkenin resmî tatili ayrıca o günün ülke payını düşürür.
export const MEVSIM_INTL = {
  ay: [0.88, 0.85, 0.95, 0.97, 1.0, 0.97, 0.95, 0.98, 1.02, 1.03, 1.3, 1.3],
  haftaGunu: [1.05, 1.0, 1.0, 0.98, 0.95, 0.9, 1.08],
  ayNeden: { tr: 'Şubat durgun; Kasım Black Friday ayı; Aralık Noel alışverişi; Noel ve yılbaşı günleri düşük, ardından yıl sonu ve Ocak indirimleri', en: 'February is quiet; November is the Black Friday month; December has Christmas shopping; Christmas and New Year\'s Day are low, followed by year-end and January sales' },
  blackFriday: 3.5, cyberHafta: 1.6, noelOncesi: 1.2, noelArifesi: 0.6, noel: 0.35, noelErtesi: 0.9, yilSonu: 1.15, yilbasi: 0.6, ocakIndirim: 1.1, okul: 1.1, tatilPay: 0.75
};
const talepCache = new Map();
export function gunBilgisiIntl(g) {
  let b = talepCache.get(g); if (b) return b;
  const y = yil(g), a = ay(g), d = ayGunu(g), hg = haftaGunu(g);
  const kasim1 = gun(`${y}-11-01`), ilkPer = kasim1 + ((3 - haftaGunu(kasim1) + 7) % 7), bf = ilkPer + 21 + 1;
  b = { g, y, ay: a, hg, blackFriday: g === bf, cyberHafta: g !== bf && g >= bf - 3 && g <= bf + 3,
    noelOncesi: a === 12 && d <= 20, noelArifesi: a === 12 && d === 24, noel: a === 12 && d === 25, noelErtesi: a === 12 && d === 26, yilSonu: a === 12 && d >= 27,
    yilbasi: a === 1 && d === 1, ocakIndirim: a === 1 && d >= 2 && d <= 10, okul: (a === 8 && d >= 15) || (a === 9 && d <= 10) };
  talepCache.set(g, b); return b;
}
export function talepIntl(g, guc = 1) {
  const b = gunBilgisiIntl(g), M = MEVSIM_INTL;
  let f = M.ay[b.ay - 1] * M.haftaGunu[b.hg];
  if (b.blackFriday) f *= M.blackFriday; else if (b.cyberHafta) f *= M.cyberHafta;
  if (b.noelOncesi) f *= M.noelOncesi; if (b.noelArifesi) f *= M.noelArifesi; if (b.noel) f *= M.noel; if (b.noelErtesi) f *= M.noelErtesi; if (b.yilSonu) f *= M.yilSonu;
  if (b.yilbasi) f *= M.yilbasi; if (b.ocakIndirim) f *= M.ocakIndirim; if (b.okul) f *= M.okul;
  return Math.max(0.05, 1 + guc * (f - 1));
}

// İş günü (İK: izin ve devamsızlık): pazartesi-cuma ve ülkenin ulusal resmî tatili değil. 0.5.0.
export const calismaGunuMu = (ulke, g) => haftaGunu(g) < 5 && !tatilMi(ulke, g);
// a..b arasındaki iş günü sayısı (iki uç dahil)
export function calismaGunuSay(ulke, a, b) { let n = 0; for (let g = a; g <= b; g++) if (calismaGunuMu(ulke, g)) n++; return n; }
// g'den sonraki n'inci iş günü (g iş günüyse n gün izin g + calismaGunuEkle(ulke, g, n - 1) ile biter)
export function calismaGunuEkle(ulke, g, n) { let x = g, k = 0; while (k < n) { x++; if (calismaGunuMu(ulke, x)) k++; } return x; }
// Bir yılda hafta içine düşen ulusal resmî tatil sayısı
export function tatilSay(ulke, y) { let n = 0; for (let g = Date.UTC(y, 0, 1) / 86400000, son = Date.UTC(y, 11, 31) / 86400000; g <= son; g++) if (haftaGunu(g) < 5 && tatilMi(ulke, g)) n++; return n; }
