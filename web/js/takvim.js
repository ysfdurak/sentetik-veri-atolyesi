// Takvim: günler UTC gün numarasıyla tutulur (1970-01-01 = 0). Saat dilimi kayması olmaz.
// Bayram tarihleri Diyanet dinî günler takviminden (bayramın 1. günü; arefe yarım gün, tatil sayılmaz).
// 2028-2030: Diyanet Vakit Hesaplama "Dini günler listesi" (19 Aralık 2026'da okundu).
// Desteklenen dönem 2020-01-01 … 2030-12-31; dışındaki yıllar için bayram tarihi bilinmediğinden üretim reddedilir.

export const MIN_YIL = 2020, MAX_YIL = 2030;
const D = 86400000;
export const gun = iso => Math.floor(Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10)) / D);
export const iso = g => new Date(g * D).toISOString().slice(0, 10);
export const isoZaman = (g, sn) => { const d = new Date(g * D + sn * 1000); return d.toISOString().slice(0, 19).replace('T', ' '); };
export const haftaGunu = g => (new Date(g * D).getUTCDay() + 6) % 7; // 0 = Pazartesi … 6 = Pazar
export const ay = g => new Date(g * D).getUTCMonth() + 1;
export const yil = g => new Date(g * D).getUTCFullYear();
export const ayGunu = g => new Date(g * D).getUTCDate();
export const ayAnahtari = g => iso(g).slice(0, 7);

export const BAYRAM = {
  ramazan: { 2020: '2020-05-24', 2021: '2021-05-13', 2022: '2022-05-02', 2023: '2023-04-21', 2024: '2024-04-10', 2025: '2025-03-30', 2026: '2026-03-20', 2027: '2027-03-09', 2028: '2028-02-26', 2029: '2029-02-14', 2030: '2030-02-04' },
  kurban: { 2020: '2020-07-31', 2021: '2021-07-20', 2022: '2022-07-09', 2023: '2023-06-28', 2024: '2024-06-16', 2025: '2025-06-06', 2026: '2026-05-27', 2027: '2027-05-16', 2028: '2028-05-05', 2029: '2029-04-24', 2030: '2030-04-13' }
};
const SABIT_TATIL = ['01-01', '04-23', '05-01', '05-19', '07-15', '08-30', '10-29'];

// Bir günün takvim bilgisi (önbellekli)
const cache = new Map();
export function gunBilgisi(g) {
  let b = cache.get(g); if (b) return b;
  const y = yil(g), md = iso(g).slice(5);
  const r = BAYRAM.ramazan[y] ? gun(BAYRAM.ramazan[y]) : null, k = BAYRAM.kurban[y] ? gun(BAYRAM.kurban[y]) : null;
  const bayram = (r != null && g >= r && g < r + 3) ? 'ramazan' : (k != null && g >= k && g < k + 4) ? 'kurban' : null;
  const bayramOncesi = (r != null && g >= r - 7 && g < r) || (k != null && g >= k - 7 && g < k);
  const resmi = SABIT_TATIL.includes(md);
  const hg = haftaGunu(g);
  // Efsane Cuma (Black Friday): Kasım'ın 4. perşembesinden sonraki cuma
  const kasim1 = gun(`${y}-11-01`), ilkPer = kasim1 + ((3 - haftaGunu(kasim1) + 7) % 7), bf = ilkPer + 21 + 1;
  b = { g, y, ay: ay(g), hg, hs: hg >= 5, bayram, bayramOncesi, resmi, tatil: !!bayram || resmi, isGunu: hg < 5 && !bayram && !resmi, efsaneCuma: g === bf, efsaneHafta: Math.abs(g - bf) <= 3 && g !== bf, onbirOnbir: md === '11-11', yilbasi: md >= '12-15', okul: md >= '09-01' && md <= '09-14' };
  cache.set(g, b); return b;
}

// Gerekçe tablosu: her çarpanın nedeni veri sözlüğüne yazılır
export const MEVSIM = {
  ay: [0.82, 0.85, 0.95, 0.98, 1.0, 1.0, 0.95, 0.97, 1.05, 1.02, 1.35, 1.2],
  ayNeden: { tr: 'Ocak-Şubat yılbaşı sonrası durgunluk; Kasım indirim ayı; Aralık yılbaşı alışverişi', en: 'January-February post-New-Year slowdown; November is the discount month; December New Year shopping' },
  haftaGunu: [1.05, 1.0, 1.0, 0.98, 0.95, 0.92, 1.1],
  haftaNeden: 'Hafta sonu cumartesi düşük, pazar akşamı ve pazartesi yüksek (çevrim içi alışveriş deseni)',
  efsaneCuma: 3.5, efsaneHafta: 1.6, onbirOnbir: 1.8, yilbasi: 1.25, bayramOncesi: 1.25, bayram: 0.75, resmi: 0.9, okul: 1.1
};

// E-ticaret talep çarpanı; guc 0 = düz, 1 = normal, 1.5 = güçlü
export function talep(g, guc = 1) {
  const b = gunBilgisi(g);
  let f = MEVSIM.ay[b.ay - 1] * MEVSIM.haftaGunu[b.hg];
  if (b.efsaneCuma) f *= MEVSIM.efsaneCuma; else if (b.efsaneHafta) f *= MEVSIM.efsaneHafta;
  if (b.onbirOnbir) f *= MEVSIM.onbirOnbir;
  if (b.yilbasi) f *= MEVSIM.yilbasi;
  if (b.bayramOncesi) f *= MEVSIM.bayramOncesi;
  if (b.bayram) f *= MEVSIM.bayram; else if (b.resmi) f *= MEVSIM.resmi;
  if (b.okul) f *= MEVSIM.okul;
  return Math.max(0.05, 1 + guc * (f - 1));
}

// İki gün arasındaki iş günü sayısı (bitiş dahil)
export function isGunuSay(a, b) { let n = 0; for (let g = a; g <= b; g++) if (gunBilgisi(g).isGunu) n++; return n; }
// g'den sonraki n'inci iş günü (kargo, izin bitişi için)
export function isGunuEkle(g, n, cumartesiDahil = false) {
  let x = g, k = 0;
  while (k < n) { x++; const b = gunBilgisi(x); if (!b.tatil && (b.hg < 5 || (cumartesiDahil && b.hg === 5))) k++; }
  return x;
}
export function donemKontrol(bas, bit) {
  const a = gun(bas), b = gun(bit);
  if (!(a <= b)) throw Object.assign(new Error('donem'), { code: 'donem' });
  if (yil(a) < MIN_YIL || yil(b) > MAX_YIL) throw Object.assign(new Error('donemYil'), { code: 'donemYil' });
  return [a, b];
}
