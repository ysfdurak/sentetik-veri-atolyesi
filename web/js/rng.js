// Tohumlu rastgele sayı üreteci ve dağılımlar. Math.random hiç kullanılmaz:
// aynı tohum her zaman aynı veriyi verir. Her tabloya kendi alt tohumu verilir (altTohum),
// böylece bir tablonun ayarı değişince diğer tabloların değerleri kaymaz.

// FNV-1a: metinden 32 bitlik sayı (alt tohum türetmek için)
export function hash32(s) {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return h >>> 0;
}

export class Rng {
  // Tohum 0 da kendi verisini verir (eskiden 0, 1'e çevriliyordu: iki tohum aynı veriyi veriyordu)
  constructor(seed) { this.s = seed >>> 0; this._g = null; }
  // mulberry32: hızlı, 2^32 dönemli, istatistiksel olarak bu iş için yeterli
  next() { let t = (this.s = (this.s + 0x6D2B79F5) | 0); t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
  alt(ad) { return new Rng(hash32(String(this.s) + ':' + ad)); }
  int(a, b) { return a + Math.floor(this.next() * (b - a + 1)); }
  float(a, b) { return a + this.next() * (b - a); }
  chance(p) { return this.next() < p; }
  pick(arr) { return arr[Math.floor(this.next() * arr.length)]; }
  // Box-Muller (ikinci değer saklanır)
  normal(mu = 0, sd = 1) {
    if (this._g != null) { const g = this._g; this._g = null; return mu + sd * g; }
    let u = 0; while (u === 0) u = this.next();
    const v = this.next(), r = Math.sqrt(-2 * Math.log(u));
    this._g = r * Math.sin(2 * Math.PI * v);
    return mu + sd * r * Math.cos(2 * Math.PI * v);
  }
  // ortanca (median) ve sigma ile log-normal: fiyat, süre gibi sağa çarpık değerler
  lognormal(median, sigma) { return median * Math.exp(this.normal(0, sigma)); }
  exp(mean) { let u = 0; while (u === 0) u = this.next(); return -mean * Math.log(u); }
  // 1'den başlayan geometrik: sepet büyüklüğü gibi
  geometric(p) { let k = 1; while (this.next() > p && k < 1000) k++; return k; }
  poisson(l) { if (l > 30) return Math.max(0, Math.round(this.normal(l, Math.sqrt(l)))); const L = Math.exp(-l); let k = 0, p = 1; do { k++; p *= this.next(); } while (p > L); return k - 1; }
  shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(this.next() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
}

// Ağırlıklı seçim: birikimli ağırlıklarla ikili arama (O(log n))
export class Weighted {
  constructor(items, weights) {
    this.items = items; this.cum = new Float64Array(items.length); let s = 0;
    for (let i = 0; i < items.length; i++) { s += weights[i]; this.cum[i] = s; }
    this.total = s;
  }
  index(rng) { const x = rng.next() * this.total; let lo = 0, hi = this.cum.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (this.cum[m] > x) hi = m; else lo = m + 1; } return lo; }
  pick(rng) { return this.items[this.index(rng)]; }
}

// Zipf: az sayıda çok seçilen, uzun kuyruk (ürün popülerliği)
export function zipfWeights(n, s = 1.05) { const w = new Float64Array(n); for (let i = 0; i < n; i++) w[i] = 1 / Math.pow(i + 1, s); return w; }

// Büyüyen kümeden ağırlıklı seçim (Fenwick ağacı): sipariş verirken o güne kadar kayıtlı müşteriler arasından
export class GrowingWeighted {
  constructor(cap) { this.t = new Float64Array(cap + 1); this.n = 0; this.total = 0; this.cap = cap; }
  add(w) { if (this.n >= this.cap) this.grow(); let i = ++this.n; this.total += w; for (; i <= this.cap; i += i & -i) this.t[i] += w; return this.n - 1; }
  grow() { const old = this.t, n = this.n; this.cap *= 2; this.t = new Float64Array(this.cap + 1); this.n = 0; this.total = 0; const w = new Float64Array(n); for (let i = 1; i <= n; i++) { let v = 0, j = i; v = this.prefix(old, i) - this.prefix(old, i - 1); w[i - 1] = v; } for (const v of w) this.add(v); }
  prefix(t, i) { let s = 0; for (; i > 0; i -= i & -i) s += t[i]; return s; }
  index(rng) {
    let x = rng.next() * this.total, pos = 0, step = 1;
    while (step * 2 <= this.cap) step *= 2;
    for (; step > 0; step >>= 1) { const nx = pos + step; if (nx <= this.cap && this.t[nx] <= x) { pos = nx; x -= this.t[nx]; } }
    return Math.min(pos, this.n - 1);
  }
}

// Kuruş hassasiyetinde para: hesaplar tam sayı kuruşla yapılır, sonuç 2 ondalıkla yazılır
export const kurus = tl => Math.round(tl * 100);
export const tl = k => Math.round(k) / 100;
