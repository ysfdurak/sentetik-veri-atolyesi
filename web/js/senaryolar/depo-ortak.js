// Depo senaryosunun iki bölgede (Türkiye ve International) ortak kuralları: ürün yerleşimi, sipariş rotası, mola (0.8.0, SNT-01/02).
import { Weighted } from '../rng.js';

export const URUN_SAYISI = 1200;          // depodaki ürün çeşidi (kategori payına göre bölünür)
export const RAF_DUZENI = { koridor: 40, raf: 60, kat: 5 };

/** Ürünlerin sipariş ağırlığı: az sayıda ürün çok satır alır (en çok satan %20 ≈ satırların dörtte üçü), en çok satan ürün bile
 *  bütün satırların küçük bir parçasıdır. Düz Zipf'te ilk ürün satırların %14'ünü alıyordu; +5 kaydırma bunu yumuşatır. */
const agirlik = n => Array.from({ length: n }, (_, i) => 1 / Math.pow(i + 1 + 5, 1.35));

/**
 * Ürün listesi ve her deponun raf yerleşimi. Ürün bir depoda hep aynı lokasyondadır; iki ürün aynı lokasyonu paylaşmaz.
 * Yerleşim hareket hızına bakmaz (raf yerleşimi alıştırması için).
 * Dönüş: { sec(rng) → ürün, adres(depoKodu, ürün) → [koridor, raf, kat] }
 */
export function urunYerlesimi(rng, depolar, kategoriler) {
  const urunler = [], katUrun = new Map();
  for (const k of kategoriler) {
    const n = Math.max(20, Math.round(URUN_SAYISI * k.pay)), w = agirlik(n), sira = rng.shuffle(Array.from({ length: n }, (_, i) => i + 1));
    // kod sırası popülerlik sırası değildir: en çok satanın kodu 0001 olursa ABC alıştırmasının cevabı kodda görünür
    katUrun.set(k.ad, new Weighted(sira.map(no => { const u = { no: urunler.length, kod: `${k.kod}-${String(no).padStart(4, '0')}`, kategori: k.ad }; urunler.push(u); return u; }), w));
  }
  const { koridor, raf, kat } = RAF_DUZENI, yer = {};
  for (const d of depolar) {
    const goz = rng.shuffle(Array.from({ length: koridor * raf * kat }, (_, i) => i));
    yer[d.kod] = urunler.map((_, i) => { const g = goz[i]; return [1 + Math.floor(g / (raf * kat)), 1 + Math.floor(g / kat) % raf, 1 + g % kat]; });
  }
  return { urunler, sec: (r, kategori) => katUrun.get(kategori).pick(r), adres: (depo, u) => yer[depo][u.no] };
}

/** Bir siparişin satırları: aynı ürün iki kez gelmez, satırlar koridor (sonra raf) sırasında toplanır. */
export function siparisUrunleri(r, yerlesim, depo, katW, n) {
  const sec = [], var_ = new Set();
  for (let j = 0; j < n; j++) {
    let u = yerlesim.sec(r, katW.pick(r));
    for (let k = 0; k < 20 && var_.has(u.no); k++) u = yerlesim.sec(r, katW.pick(r));
    var_.add(u.no); sec.push({ u, a: yerlesim.adres(depo, u) });
  }
  return sec.sort((x, y) => x.a[0] - y.a[0] || x.a[1] - y.a[1] || x.a[2] - y.a[2]);
}

export const YEMEK_DK = 30;
const DK = 60;
/**
 * Bir kişinin o günkü molaları: iki çay (10-15 dk) ve bir yemek (30 dk). Kişiler üç gruba bölünür; gruplar yarımşar saat arayla
 * çıkar, depo hiç boşalmaz. Yemek net 7,5 saatin dışındadır, çay içindedir. `an`: vardiya başından saniye; mola eldeki sipariş
 * bitince başlar.
 */
export function molalar(r) {
  const kay = r.int(0, 2) * 30 * DK, oyna = () => r.int(-5, 5) * DK;
  return [
    { an: 105 * DK + kay / 2 + oyna(), sn: r.int(10, 15) * DK, tur: 'cay' },
    { an: 210 * DK + kay + oyna(), sn: YEMEK_DK * DK, tur: 'yemek' },
    { an: 360 * DK + kay / 2 + oyna(), sn: r.int(10, 15) * DK, tur: 'cay' }
  ];
}
export const cayToplam = m => m.reduce((a, x) => a + (x.tur === 'cay' ? x.sn : 0), 0);

export const GEREKCE_ORTAK = {
  tr: [
    `Her toplayıcı vardiyada bir kez ${YEMEK_DK} dakika yemek molasına, iki kez 10-15 dakika çay molasına çıkar. Toplayıcılar üç gruba bölünür, yemek grupları yarımşar saat arayla çıkar; herkes elindeki siparişi bitirip gider. Yemek saatlerinde ve çay saatlerinde toplama bu yüzden düşer.`,
    `Her depoda ${URUN_SAYISI.toLocaleString('tr-TR')} ürün çeşidi vardır; ürün bir depoda hep aynı raf adresindedir. En çok satan ürünlerin %20'si satırların yaklaşık dörtte üçünü alır. Yerleşim hareket hızına bakmaz: çok satan ürünler depoya dağılmıştır (ABC ve raf yerleşimi alıştırması).`,
    'Toplayıcı bir siparişin satırlarını koridor sırasında toplar, sipariş içinde geri dönmez.'
  ],
  en: [
    `Each picker takes one ${YEMEK_DK}-minute meal break and two 10-15 minute tea breaks per shift. Pickers are split into three groups and the meal groups leave half an hour apart; everyone finishes the order in hand first. Picking therefore drops at meal and tea times.`,
    `Every warehouse stocks ${URUN_SAYISI.toLocaleString('en-US')} products; a product always sits in the same bin of a warehouse. The best-selling 20% of products take about three quarters of the lines. Slotting ignores velocity: fast movers are scattered across the warehouse (an ABC and slotting exercise).`,
    'A picker collects the lines of an order in aisle order and does not turn back within an order.'
  ]
};

/** Doğrulama ekranındaki iki satır (iki bölgede aynı): lokasyon ve rota. */
export function yerlesimKontrol(say, tablo) {
  const i = Object.fromEntries(tablo.sutunlar.map((c, k) => [c.ad, k]));
  say({ tr: 'Bir ürün aynı depoda birden çok lokasyonda', en: 'A product in more than one bin of the same warehouse' }, inc => {
    const yer = new Map();
    for (const r of tablo.satirlar) { const k = r[i.depo_kodu] + '|' + r[i.urun_kodu], y = yer.get(k); if (y === undefined) yer.set(k, r[i.lokasyon]); else if (y !== r[i.lokasyon]) inc(); }
  });
  say({ tr: 'Sipariş içinde önceki koridora geri dönüş', en: 'Turning back to an earlier aisle within an order' }, inc => {
    let sip = null, kor = '';
    for (const r of tablo.satirlar) { const k = r[i.lokasyon].slice(0, 3); if (r[i.siparis_no] === sip && k < kor) inc(); sip = r[i.siparis_no]; kor = k; }
  });
}

/** Yoğun günde satırlar arası yürüme kısalır ki iş vardiyaya sığsın (sn: molalar ve toplama süresi düşüldükten sonra kalan). */
export function yurumeSigdir(yurume, sn) {
  const top = yurume.reduce((a, b) => a + b, 0), oran = top ? Math.max(0, sn) * 0.9 / top : 1;
  return oran >= 1 ? yurume : yurume.map(x => Math.floor(x * oran));
}
