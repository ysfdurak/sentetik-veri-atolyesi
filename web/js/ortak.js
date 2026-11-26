// Senaryoların ortak yardımcıları: tablo tanımı, ad üretimi, gün dağıtımı.
import { Weighted } from './rng.js';
import { KADIN, ERKEK, SOYAD, E_POSTA_ALANI, ILLER } from './sozluk.js';
import { gunBilgisi } from './takvim.js';

// Sütun tanımı kısa yazımı: s('siparis_id', 'int', { pk: true, en: 'order_id', aciklama: '...' })
export const s = (ad, tur, o = {}) => ({ ad, tur, bos: false, ...o });
export function tablo(ad, en, aciklama, sutunlar) { return { ad, en, aciklama, sutunlar, satirlar: [] }; }

const kadin = new Weighted(KADIN.map(x => x[0]), KADIN.map(x => x[1]));
const erkek = new Weighted(ERKEK.map(x => x[0]), ERKEK.map(x => x[1]));
const soyad = new Weighted(SOYAD.map(x => x[0]), SOYAD.map(x => x[1]));
export const il = new Weighted(ILLER, ILLER.map(x => x[2]));
export function kisi(rng, kadinOrani = 0.5) {
  const cins = rng.chance(kadinOrani) ? 'K' : 'E';
  return { cins, ad: (cins === 'K' ? kadin : erkek).pick(rng), soyad: soyad.pick(rng) };
}
// Türkçe harfleri e-posta için sadeleştir
const TR = { 'ç': 'c', 'ğ': 'g', 'ı': 'i', 'İ': 'i', 'ö': 'o', 'ş': 's', 'ü': 'u', 'Ç': 'c', 'Ğ': 'g', 'Ö': 'o', 'Ş': 's', 'Ü': 'u', 'â': 'a', 'Â': 'a' };
export const sade = s => s.replace(/[çğıİöşüÇĞÖŞÜâÂ]/g, c => TR[c]).toLowerCase().replace(/[^a-z0-9]/g, '');
export function ePostaUretici() {
  const say = new Map();
  return (rng, ad, soyad) => {
    const kok = `${sade(ad)}.${sade(soyad)}`;
    const n = (say.get(kok) || 0) + 1; say.set(kok, n);
    return `${kok}${n > 1 ? n : ''}@${E_POSTA_ALANI[Math.abs(n * 7 + kok.length) % E_POSTA_ALANI.length]}`;
  };
}

// N kaydı günlere ağırlığa göre dağıt (beklenen değerin tam kısmı + kesir olasılığı)
export function gunlereDagit(rng, bas, bit, N, agirlik) {
  const w = []; let W = 0;
  for (let g = bas; g <= bit; g++) { const x = agirlik(g); w.push(x); W += x; }
  const out = new Int32Array(w.length);
  for (let i = 0; i < w.length; i++) { const e = N * w[i] / W; out[i] = Math.floor(e) + (rng.next() < e - Math.floor(e) ? 1 : 0); }
  return out;
}
// Fiyatı perakende biçimine yuvarla: 1.234,56 → 1.229,90 (…9,90)
export function perakende(tl) {
  if (tl < 50) return Math.max(9.9, Math.round(tl) - 0.1);
  const adim = tl < 1000 ? 10 : tl < 10000 ? 50 : 100;
  return Math.max(adim - 0.1, Math.round(tl / adim) * adim - 0.1);
}
export const r2 = x => Math.round(x * 100) / 100;
export { gunBilgisi };
