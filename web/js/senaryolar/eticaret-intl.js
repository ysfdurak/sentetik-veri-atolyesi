// E-ticaret senaryosu, International bölgesi: Brightfield Home & Living (kurgusal) altı ülkede çevrim içi mağaza işletir.
// Türkiye bölgesindeki eticaret.js ile aynı iş mantığı (sipariş → satır → ödeme → gönderi → iade), ama:
// - her işlem kaydında ülke (ulke_kodu) ve yerel para birimi (para_birimi) vardır; USD sütunları aylık sabit kurla hesaplanır,
// - adlar, şehirler, tatiller, kargo süreleri, ödeme yöntemleri ve iade süresi ülkeye göredir,
// - sabit listeler (durum, kanal, ödeme, iade nedeni) İngilizcedir; Türkiye'ye özgü hiçbir değer (il, TL, bayram) yoktur.
// Türkiye bölgesinin üretimine dokunmaz: ayrı modül, ayrı rastgele akış (uret.js'te 'eticaret:intl' alt tohumu).
import { Weighted, GrowingWeighted, zipfWeights } from '../rng.js';
import { URUN_DESI, KATEGORILER } from '../sozluk.js';
import { ULKELER, ULKE, SEHIRLER, AD_HAVUZU, ULKE_DIL, siraAgirlik, E_POSTA_ALANI_INTL, KATEGORILER_INTL, SERI_INTL, RENK_INTL, CIKIS_ULKE, KARGO_INTL, ODEME_INTL, ODEME_AGIRLIK, IADE_NEDEN_INTL, KARGO_UCRET, aylikKur, SIRKET } from '../sozluk-intl.js';
import { iso, isoZaman, yil, ayAnahtari } from '../takvim.js';
import { talepIntl, tatilMi, isGunuEkleIntl, cikisYok, MEVSIM_INTL } from '../takvim-intl.js';
import { ETICARET_INTL, aciklamaEkle } from './aciklama.js';
import { s, tablo, gunlereDagit } from '../ortak.js';

const U = { fk: 'ulke.ulke_kodu', en: 'country_code' };
export const tanim = {
  id: 'eticaret',
  bolge: 'intl',
  ad: { tr: 'E-ticaret', en: 'E-commerce' },
  ozet: { tr: 'Ülke, kur, müşteri, ürün, sipariş, satır, ödeme, gönderi ve iade', en: 'Countries, exchange rates, customers, products, orders, lines, payments, shipments and returns' },
  ana: { tablo: 'siparis', tr: 'sipariş', en: 'orders' },
  boyut: { kucuk: 5000, orta: 50000, buyuk: 150000 },
  satirOrani: 5.5,
  donem: ['2025-01-01', '2026-10-31'],
  enKisa: { ay: 1 },
  ayarlar: [
    { id: 'iade', tur: 'yuzde', varsayilan: 7, min: 0, max: 30, tr: 'İade oranı (satır)', en: 'Return rate (lines)' },
    { id: 'iptal', tur: 'yuzde', varsayilan: 3, min: 0, max: 15, tr: 'İptal oranı', en: 'Cancellation rate' },
    { id: 'enflasyon', tur: 'yuzde', varsayilan: 3, min: 0, max: 80, tr: 'Yıllık fiyat artışı', en: 'Yearly price increase' },
    { id: 'buyume', tur: 'yuzde', varsayilan: 20, min: -30, max: 100, tr: 'Yıllık sipariş büyümesi', en: 'Yearly order growth' }
  ],
  tablolar: () => aciklamaEkle([
    tablo('ulke', 'country', { tr: 'Şirketin satış yaptığı ülkeler; para birimi ve yerel tarih/sayı biçimi', en: 'Countries the company sells in; currency and local date/number format' }, [s('ulke_kodu', 'text', { pk: true, en: 'country_code' }), s('ulke_adi', 'text', { en: 'country_name' }), s('para_birimi', 'text', { en: 'currency_code' }), s('yerel_ayar', 'text', { en: 'locale' }), s('tarih_bicimi', 'text', { en: 'date_format' }), s('ondalik_ayirici', 'text', { en: 'decimal_separator' }), s('binlik_ayirici', 'text', { en: 'thousands_separator' }), s('iade_suresi_gun', 'int', { en: 'return_window_days' })]),
    tablo('doviz_kuru', 'exchange_rate', { tr: 'Aylık sabit kurlar (1 birim = kaç USD); USD sütunları bu tablodan hesaplanır', en: 'Fixed monthly rates (1 unit = how many USD); USD columns are computed from this table' }, [s('kur_id', 'int', { pk: true, en: 'rate_id' }), s('kur_ayi', 'text', { en: 'rate_month' }), s('para_birimi', 'text', { en: 'currency_code' }), s('usd_kuru', 'kur', { en: 'usd_per_unit' })]),
    tablo('kategori', 'category', { tr: 'Ürün kategorileri', en: 'Product categories' }, [s('kategori_id', 'int', { pk: true, en: 'category_id' }), s('kategori_adi', 'text', { en: 'category_name' }), s('kategori_kodu', 'text', { en: 'category_code' })]),
    tablo('urun', 'product', { tr: 'Ortak ürün kataloğu (bütün ülkelerde aynı); liste fiyatı dönem başındaki USD fiyatıdır', en: 'Shared product catalogue (the same in every country); list price is the USD price at the start of the period' }, [s('urun_id', 'int', { pk: true, en: 'product_id' }), s('urun_kodu', 'text', { en: 'sku' }), s('urun_adi', 'text', { en: 'product_name' }), s('kategori_id', 'int', { fk: 'kategori.kategori_id', en: 'category_id' }), s('liste_fiyati_usd', 'dec', { en: 'list_price_usd' }), s('maliyet_usd', 'dec', { en: 'unit_cost_usd' }), s('hacimsel_agirlik_kg', 'dec', { en: 'volumetric_weight_kg' }), s('eklenme_tarihi', 'date', { en: 'added_on' })]),
    tablo('musteri', 'customer', { tr: 'Kayıtlı müşteriler; bir kısmı hiç sipariş vermemiştir', en: 'Registered customers; some have never ordered' }, [s('musteri_id', 'int', { pk: true, en: 'customer_id' }), s('musteri_no', 'text', { en: 'customer_no' }), s('ad', 'text', { en: 'first_name' }), s('soyad', 'text', { en: 'last_name' }), s('cinsiyet', 'text', { en: 'gender' }), s('dogum_yili', 'int', { en: 'birth_year' }), s('e_posta', 'text', { en: 'email', aciklama: { tr: 'Yalnız .test alan adları (gerçek adres değildir)', en: '.test domains only (not real addresses)' } }), s('ulke_kodu', 'text', U), s('sehir', 'text', { en: 'city' }), s('kayit_tarihi', 'date', { en: 'registered_on' }), s('kayit_kanali', 'text', { en: 'signup_channel' })]),
    tablo('siparis', 'orders', { tr: 'Siparişler; toplam = ara toplam − indirim + kargo (yerel para birimi); toplam_tutar_usd = toplam × ayın kuru', en: 'Orders; total = subtotal − discount + shipping (local currency); total_usd = total × the month\'s rate' }, [s('siparis_id', 'int', { pk: true, en: 'order_id' }), s('siparis_no', 'text', { en: 'order_no' }), s('musteri_id', 'int', { fk: 'musteri.musteri_id', en: 'customer_id' }), s('ulke_kodu', 'text', U), s('siparis_zamani', 'datetime', { en: 'ordered_at' }), s('kanal', 'text', { en: 'channel' }), s('para_birimi', 'text', { en: 'currency_code' }), s('ara_toplam', 'dec', { en: 'subtotal' }), s('indirim_tutari', 'dec', { en: 'coupon_discount' }), s('kargo_ucreti', 'dec', { en: 'shipping_fee' }), s('toplam_tutar', 'dec', { en: 'total' }), s('toplam_tutar_usd', 'dec', { en: 'total_usd' }), s('durum', 'text', { en: 'status' })]),
    tablo('siparis_satiri', 'order_line', { tr: 'Sipariş satırları; satır tutarı = adet × birim fiyat × (1 − indirim oranı)', en: 'Order lines; line total = quantity × unit price × (1 − discount rate)' }, [s('satir_id', 'int', { pk: true, en: 'line_id' }), s('siparis_id', 'int', { fk: 'siparis.siparis_id', en: 'order_id' }), s('urun_id', 'int', { fk: 'urun.urun_id', en: 'product_id' }), s('ulke_kodu', 'text', U), s('adet', 'int', { en: 'quantity' }), s('para_birimi', 'text', { en: 'currency_code' }), s('birim_fiyat', 'dec', { en: 'unit_price' }), s('indirim_orani', 'dec', { en: 'discount_rate' }), s('satir_tutari', 'dec', { en: 'line_total' }), s('satir_tutari_usd', 'dec', { en: 'line_total_usd' })]),
    tablo('odeme', 'payment', { tr: 'Ödemeler; iade edilen siparişin ödemesi iade edildi ya da kısmen iade edildi durumundadır', en: 'Payments; payments of returned orders are refunded or partly refunded' }, [s('odeme_id', 'int', { pk: true, en: 'payment_id' }), s('siparis_id', 'int', { fk: 'siparis.siparis_id', en: 'order_id' }), s('ulke_kodu', 'text', U), s('odeme_yontemi', 'text', { en: 'method' }), s('taksit_sayisi', 'int', { bos: true, en: 'installments' }), s('para_birimi', 'text', { en: 'currency_code' }), s('tutar', 'dec', { en: 'amount' }), s('tutar_usd', 'dec', { en: 'amount_usd' }), s('odeme_zamani', 'datetime', { en: 'paid_at' }), s('durum', 'text', { en: 'status' })]),
    tablo('gonderi', 'shipment', { tr: 'Kargo gönderileri; ABD, Birleşik Krallık, Almanya ve Hollanda\'da yurt içi depodan, Fransa ve İspanya\'ya Hollanda\'daki AB merkezinden; iptal edilen siparişin gönderisi yoktur', en: 'Shipments; from a domestic warehouse in the US, the UK, Germany and the Netherlands, from the EU hub in the Netherlands to France and Spain; cancelled orders have no shipment' }, [s('gonderi_id', 'int', { pk: true, en: 'shipment_id' }), s('siparis_id', 'int', { fk: 'siparis.siparis_id', en: 'order_id' }), s('ulke_kodu', 'text', U), s('kargo_firmasi', 'text', { en: 'carrier' }), s('takip_no', 'text', { en: 'tracking_no' }), s('teslim_sehri', 'text', { en: 'destination_city' }), s('kargoya_verilis', 'datetime', { en: 'shipped_at' }), s('teslim_zamani', 'datetime', { bos: true, en: 'delivered_at', sonra: 'kargoya_verilis' }), s('durum', 'text', { en: 'status' })]),
    tablo('iade', 'return_request', { tr: 'İade talepleri; teslimden sonra ülkenin iade süresi içinde (AB ve Birleşik Krallık 14 gün, ABD 30 gün)', en: 'Return requests; within the country\'s return window after delivery (EU and UK 14 days, US 30 days)' }, [s('iade_id', 'int', { pk: true, en: 'return_id' }), s('siparis_id', 'int', { fk: 'siparis.siparis_id', en: 'order_id' }), s('satir_id', 'int', { fk: 'siparis_satiri.satir_id', en: 'line_id' }), s('urun_id', 'int', { fk: 'urun.urun_id', en: 'product_id' }), s('ulke_kodu', 'text', U), s('iade_adedi', 'int', { en: 'quantity' }), s('talep_tarihi', 'date', { en: 'requested_on' }), s('neden', 'text', { en: 'reason' }), s('sonuc', 'text', { en: 'outcome' }), s('para_birimi', 'text', { en: 'currency_code' }), s('iade_tutari', 'dec', { en: 'refund_amount' }), s('iade_tutari_usd', 'dec', { en: 'refund_amount_usd' })])
  ], ETICARET_INTL),
  gerekce: {
    tr: [
      `${SIRKET} kurgusal bir şirkettir: ABD, Birleşik Krallık, Almanya, Fransa, İspanya ve Hollanda'da çevrim içi mağaza işletir; depoları ABD'de iki, Birleşik Krallık ve Almanya'da birer, Hollanda'da AB merkezidir (Fransa ve İspanya siparişleri buradan çıkar; depo senaryosuyla aynı ağ). Müşteri payları ABD %40, Birleşik Krallık %18, Almanya %16, Fransa %12, İspanya %8, Hollanda %6.`,
      'Adlar ülkenin dilindeki sık ad ve soyadlardan AYRI havuzlardan seçilir; şehirler ülkenin büyük şehirleridir, nüfusa göre ağırlıklıdır. Ulusal kimlik, vergi ya da sosyal güvenlik numarası üretilmez; müşteri numarası şirketin kendi numarasıdır.',
      'Fiyatlar ülkenin para biriminde (USD, GBP, EUR) ve yerel perakende biçimindedir (…,99). Euro bölgesindeki dört ülke aynı fiyat listesini kullanır. AB ve Birleşik Krallık\'ta fiyatlara KDV dahildir, ABD\'de satış vergisi dahil değildir; vergi ayrı sütun olarak tutulmaz.',
      'Raporlama para birimi USD\'dir: her USD sütunu = yerel tutar × siparişin ayının kuru (doviz_kuru tablosu), sente yuvarlanır. Kurlar her ay için tek ve sabittir; resmî kur değildir. İade tutarının USD karşılığı da siparişin ayının kuruyla hesaplanır. Yuvarlama yüzünden satırların USD toplamı siparişin USD toplamından birkaç sent farklı olabilir.',
      'Günlük sipariş sayısı şirket geneli takvim çarpanıyla dağılır: Kasım (Black Friday, Cyber Week), Aralık (Noel öncesi) yüksek; Noel, yılbaşı ve Şubat düşük. Bir ülkenin resmî tatilinde o ülkenin o günkü payı düşer.',
      'Zamanlar ülkenin yerel saatidir. Kargoya veriliş günü siparişin çıktığı deponun ülkesinin takvimine göredir (Fransa ve İspanya için Hollanda); teslim süresi teslim ülkesinde iş günü olarak eklenir: pazar ve ülkenin ulusal resmî tatili sayılmaz (bölgesel tatiller modellenmez).',
      'İade talebi teslimden sonra ülkenin iade süresi içindedir: AB ve Birleşik Krallık\'ta mesafeli satışta 14 günlük cayma süresi, ABD\'de şirket politikası olarak 30 gün. Oran kategoriye göre değişir (ev tekstilinde yüksek).',
      'Ürün seçimi kategori içinde Zipf dağılımıyla yapılır; liste fiyatı çeyrek başlarında yıllık fiyat artışı oranında yükselir; kampanya günlerinde satır indirimi daha sık ve derindir.'
    ],
    en: [
      `${SIRKET} is a fictional company: it runs online stores in the United States, the United Kingdom, Germany, France, Spain and the Netherlands; its warehouses are two in the US, one each in the UK and Germany, and the EU hub in the Netherlands (orders for France and Spain ship from there; the same network as the warehouse scenario). Customer shares: US 40%, UK 18%, Germany 16%, France 12%, Spain 8%, Netherlands 6%.`,
      'Names are picked from SEPARATE pools of common first and last names in the country\'s language; cities are the country\'s large cities, weighted by population. No national ID, tax or social security numbers are generated; the customer number is the company\'s own number.',
      'Prices are in the country\'s currency (USD, GBP, EUR) and use local retail endings (…99). The four euro-area countries share one price list. In the EU and the UK prices include VAT; in the US they exclude sales tax; tax is not stored as a separate column.',
      'The reporting currency is USD: every USD column = local amount × the rate of the order\'s month (exchange_rate table), rounded to the cent. There is one fixed rate per month; the rates are illustrative, not official. Refunds are converted at the rate of the order\'s month too. Because of rounding, the USD sum of the lines can differ from the order\'s USD total by a few cents.',
      'Daily orders follow a company-wide calendar multiplier: November (Black Friday, Cyber Week) and December (before Christmas) are high; Christmas, New Year\'s Day and February are low. On a country\'s public holiday that country\'s share of the day drops.',
      'Times are the country\'s local time. The ship date follows the calendar of the country of the shipping warehouse (the Netherlands for France and Spain); delivery time is added in working days in the delivery country: Sundays and the country\'s national public holidays do not count (regional holidays are not modelled).',
      'Returns are requested within the country\'s return window after delivery: the 14-day withdrawal period for distance sales in the EU and the UK, and a 30-day company policy in the US. The rate depends on the category (higher for home textiles).',
      'Products are chosen within a category with a Zipf distribution; list prices rise at the start of each quarter by the yearly price increase; line discounts are more frequent and deeper on campaign days.'
    ]
  },
  uret
};

const SAAT = [3, 2, 1, 1, 1, 2, 4, 7, 10, 12, 14, 15, 17, 16, 14, 13, 13, 14, 16, 19, 22, 23, 18, 9];
const saat = new Weighted(SAAT.map((_, i) => i), SAAT);
const kargoW = new Weighted(KARGO_INTL, KARGO_INTL.map(x => x[1]));
const odemeW = Object.fromEntries(ULKELER.map(u => [u.kod, new Weighted(ODEME_INTL, ODEME_AGIRLIK[u.kod])]));
const iadeW = {}; for (const [k, v] of Object.entries(IADE_NEDEN_INTL)) iadeW[k] = new Weighted(v.map(x => x[0]), v.map(x => x[1]));
const sehirW = Object.fromEntries(ULKELER.map(u => [u.kod, new Weighted(SEHIRLER[u.kod].map(x => x[0]), SEHIRLER[u.kod].map(x => x[1]))]));
const adW = Object.fromEntries(Object.entries(AD_HAVUZU).map(([d, h]) => [d, Object.fromEntries(Object.entries(h).map(([k, l]) => [k, new Weighted(l, siraAgirlik(l.length))]))]));
const ulkeW = new Weighted(ULKELER.map(u => u.kod), ULKELER.map(u => u.pay));

// Perakende fiyat (USD, GBP, EUR): 19,99 · 44,99 · 449,99 · 1.299
export function perakendeIntl(x) {
  if (x < 20) return Math.max(4.99, Math.round(x) - 0.01);
  if (x < 200) return Math.round(x / 5) * 5 - 0.01;
  if (x < 2000) return Math.round(x / 10) * 10 - 0.01;
  return Math.round(x / 50) * 50 - 1;
}
// Aksanları sadeleştirip e-posta yerel kısmı: "Müller" → "muller", "de Jong" → "dejong", "Weiß" → "weiss"
export const sadeIntl = s => s.replace(/ß/g, 'ss').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
const cent = x => Math.round(x * 100);
const para = c => Math.round(c) / 100;
// USD karşılığı (sent): yerel sent × ayın kuru, yarım sent yukarı yuvarlanır
export const usdSent = (yerelSent, pb, yilAy) => pb === 'USD' ? yerelSent : Math.round(yerelSent * aylikKur(pb, yilAy));

function uret(ctx) {
  const { rng, bas, bit, N, ayar, mevsim, ilerleme } = ctx;
  const T = Object.fromEntries(tanim.tablolar().map(t => [t.ad, t]));
  const enf = ayar.enflasyon / 100, buy = ayar.buyume / 100;
  const r = { urun: rng.alt('urun'), mus: rng.alt('musteri'), sip: rng.alt('siparis'), sat: rng.alt('satir'), ode: rng.alt('odeme'), gon: rng.alt('gonderi'), iad: rng.alt('iade') };

  for (const u of ULKELER) T.ulke.satirlar.push([u.kod, u.ad, u.para, u.yerel, u.tarih === 'MDY' ? `MM${u.ayr}DD${u.ayr}YYYY` : `DD${u.ayr}MM${u.ayr}YYYY`, u.ondalik, u.binlik === ' ' ? 'space' : u.binlik, u.iadeGun]);
  // kur tablosu: dönemin her ayı × her para birimi (USD dahil, 1.0000; birleştirmede satır eksik kalmasın)
  let kid = 0;
  for (let a = ayAnahtari(bas); a <= ayAnahtari(bit); a = sonrakiAy(a)) for (const pb of ['USD', 'EUR', 'GBP']) T.doviz_kuru.satirlar.push([++kid, a, pb, aylikKur(pb, a)]);

  KATEGORILER_INTL.forEach((k, i) => T.kategori.satirlar.push([i + 1, k.ad, k.kod]));
  const P = Math.max(60, Math.min(1500, Math.round(N / 80)));
  const katW = new Weighted(KATEGORILER_INTL.map((_, i) => i), KATEGORILER_INTL.map(k => k.pay));
  const urunler = [], katUrun = KATEGORILER_INTL.map(() => []), adlar = new Set();
  const benzersiz = (kok, renk) => {
    const adaylar = [renk ? `${kok} - ${renk}` : kok, ...RENK_INTL.map(x => `${kok} - ${x}`)];
    let ad = adaylar.find(x => !adlar.has(x));
    for (let n = 2; !ad; n++) if (!adlar.has(`${adaylar[0]} (${n})`)) ad = `${adaylar[0]} (${n})`;
    adlar.add(ad); return ad;
  };
  const sayac = KATEGORILER_INTL.map(() => 0);
  for (let i = 0; i < P; i++) {
    const ki = i < KATEGORILER_INTL.length ? i : katW.index(r.urun), k = KATEGORILER_INTL[ki];
    const ti = r.urun.int(0, k.urunler.length - 1), tur = k.urunler[ti];
    const ad = benzersiz(`${r.urun.pick(SERI_INTL)} ${tur}`, r.urun.chance(0.7) ? r.urun.pick(RENK_INTL) : null);
    const fiyat = perakendeIntl(r.urun.lognormal(k.fiyat, k.sigma));
    const eklenme = r.urun.chance(0.75) ? bas - r.urun.int(30, 900) : r.urun.int(bas, bit - 30);
    // hacim Türkiye kataloğundaki aynı ürün türünün desi aralığından: kg = desi × 3000 / 5000 (uluslararası bölen 5000)
    const [d0, d1] = URUN_DESI[KATEGORILER[ki].urunler[ti]], kg = Math.round(r.urun.int(d0, d1) * 0.6 * 10) / 10;
    const u = { id: i + 1, ki, fiyat, eklenme };
    urunler.push(u); katUrun[ki].push(u);
    T.urun.satirlar.push([u.id, `${k.kod}-${String(++sayac[ki]).padStart(4, '0')}`, ad, ki + 1, fiyat, Math.round(fiyat * r.urun.float(0.42, 0.65) * 100) / 100, kg, iso(eklenme)]);
  }
  const katSecici = katUrun.map(list => { r.urun.shuffle(list); return new Weighted(list, zipfWeights(list.length, 1.05)); });
  // fiyat listesi: dönem başı ayın kuruyla yerel paraya çevrilir, perakende yuvarlanır; çeyrek başlarında fiyat artışı
  const basAy = ayAnahtari(bas);
  const fiyatAn = (u, g, pb) => perakendeIntl(u.fiyat / aylikKur(pb, basAy) * Math.pow(1 + enf, Math.floor((g - bas) / 91.3) / 4));

  const gunluk = gunlereDagit(r.sip, bas, bit, N, g => talepIntl(g, mevsim) * Math.pow(1 + buy, (g - bas) / 365));
  const havuz = new GrowingWeighted(Math.ceil(N * 0.65) + 16), musteriler = [];
  const epostaSay = new Map();
  const eposta = (ad, soyad) => { const kok = `${sadeIntl(ad)}.${sadeIntl(soyad)}`, n = (epostaSay.get(kok) || 0) + 1; epostaSay.set(kok, n); return `${kok}${n > 1 ? n : ''}@${E_POSTA_ALANI_INTL[Math.abs(n * 7 + kok.length) % E_POSTA_ALANI_INTL.length]}`; };
  // gün içinde resmî tatili olan ülkenin yeni müşteri payı düşer
  const ulkeSec = g => { let top = 0; const w = ULKELER.map(u => { const x = u.pay * (tatilMi(u.kod, g) ? MEVSIM_INTL.tatilPay : 1); top += x; return x; }); let x = r.mus.next() * top; for (let i = 0; i < w.length; i++) { x -= w[i]; if (x < 0) return ULKELER[i].kod; } return ULKELER.at(-1).kod; };
  const yeniMusteri = (g, kanal, kesin, ulke) => {
    const uk = ulke || ulkeSec(g), dil = adW[ULKE_DIL[uk]], cins = r.mus.chance(0.58) ? 'F' : 'M';
    const ad = (cins === 'F' ? dil.kadin : dil.erkek).pick(r.mus), soyad = dil.soyad.pick(r.mus), sehir = sehirW[uk].pick(r.mus);
    const kayit = kesin || r.mus.chance(0.6) ? g : g - r.mus.int(1, 400);
    const m = { id: musteriler.length + 1, ulke: uk, sehir, kayit };
    musteriler.push(m);
    T.musteri.satirlar.push([m.id, `C${String(m.id).padStart(8, '0')}`, ad, soyad, cins, yil(kayit) - Math.max(19, Math.min(75, Math.round(r.mus.normal(38, 11)))), eposta(ad, soyad), uk, sehir, iso(kayit), kanal]);
    havuz.add(r.mus.lognormal(1, 0.8));
    return m;
  };
  const taban = Math.round(N * 0.12);
  for (let i = 0; i < taban; i++) yeniMusteri(bas - r.mus.int(1, 730), r.mus.chance(0.5) ? 'Mobile app' : 'Web', true, ulkeW.pick(r.mus));
  const sat = T.siparis_satiri.satirlar, sip = T.siparis.satirlar;
  let sipId = 0, satId = 0, odeId = 0, gonId = 0, iadId = 0, iadeSatir = 0, teslimSatir = 0;
  const iadeOlcek = ayar.iade / 7, toplamGun = bit - bas + 1;
  for (let di = 0; di < gunluk.length; di++) {
    const g = bas + di, yilAy = ayAnahtari(g);
    const mobilPay = 0.55 + 0.15 * di / toplamGun;
    const saatler = Array.from({ length: gunluk[di] }, () => saat.pick(r.sip) * 3600 + r.sip.int(0, 3599)).sort((x, y) => x - y);
    const kamp = kampanya(g);
    for (let n = 0; n < gunluk[di]; n++) {
      const kanal = r.sip.chance(mobilPay) ? 'Mobile app' : 'Web';
      const m = (havuz.n === 0 || r.sip.chance(0.33)) ? yeniMusteri(g, kanal) : musteriler[havuz.index(r.sip)];
      const U0 = ULKE[m.ulke], pb = U0.para, sn = saatler[n], id = ++sipId;
      const kalem = Math.min(5, r.sat.geometric(0.58)), secilen = new Set();
      let ara = 0; const satirlar = [];
      for (let k = 0; k < kalem; k++) {
        let u = null;
        for (let t = 0; t < 6 && !u; t++) { const c = katSecici[katW.index(r.sat)].pick(r.sat); if (c.eklenme <= g && !secilen.has(c.id)) u = c; }
        if (!u) continue;
        secilen.add(u.id);
        const mob = KATEGORILER_INTL[u.ki].kod === 'FUR';
        const adet = mob ? (r.sat.chance(0.9) ? 1 : 2) : (r.sat.chance(0.85) ? 1 : r.sat.chance(0.75) ? 2 : r.sat.int(3, 4));
        let ind = 0;
        if (kamp === 'bf') ind = r.sat.chance(0.8) ? r.sat.pick([0.2, 0.25, 0.3, 0.4]) : 0;
        else if (kamp === 'cyber' || kamp === 'indirim') ind = r.sat.chance(0.6) ? r.sat.pick([0.1, 0.15, 0.2, 0.25]) : 0;
        else if (kamp === 'noel') ind = r.sat.chance(0.4) ? r.sat.pick([0.1, 0.15]) : 0;
        else ind = r.sat.chance(0.15) ? r.sat.pick([0.05, 0.1, 0.15]) : 0;
        const fiyat = fiyatAn(u, g, pb), tutarK = Math.round(adet * cent(fiyat) * (1 - ind));
        const sid = ++satId; satirlar.push({ sid, u, adet, tutarK });
        sat.push([sid, id, u.id, m.ulke, adet, pb, fiyat, ind, para(tutarK), para(usdSent(tutarK, pb, yilAy))]);
        ara += tutarK;
      }
      if (!satirlar.length) { sipId--; continue; }
      const enfK = Math.pow(1 + enf, (g - bas) / 365), KU = KARGO_UCRET[pb];
      const kuponK = r.sip.chance(0.08) ? Math.min(Math.round(ara * 0.1), cent(Math.round(KU.kupon * enfK))) : 0;
      const kargoK = ara >= cent(KU.esik * enfK) ? 0 : cent(Math.max(KU.ucret, Math.round(KU.ucret * enfK) - 0.01));
      const toplamK = ara - kuponK + kargoK;
      const yontem = odemeW[m.ulke].pick(r.ode);
      const iptal = r.sip.chance(ayar.iptal / 100);
      let durum = iptal ? 'Cancelled' : 'Delivered';
      let teslim = null, cikis = null;
      if (!iptal) {
        const ek = sn < 14 * 3600 ? (r.gon.chance(0.55) ? 0 : 1) : r.gon.chance(0.8) ? 1 : 2;
        // kargoya veriliş günü siparişin çıktığı deponun ülkesine göre (Fransa ve İspanya siparişleri Hollanda'daki AB merkezinden; 0.5.0)
        const cu = CIKIS_ULKE[m.ulke];
        let cg = g; if (ek > 0 || cikisYok(cu, g)) cg = isGunuEkleIntl(cu, g, Math.max(1, ek));
        const csn = cg === g ? Math.max(sn + 3600, 15 * 3600) + r.gon.int(0, 3 * 3600) : r.gon.int(9 * 3600, 18 * 3600);
        cikis = { g: cg, sn: Math.min(csn, 86399) };
        const [a, z] = U0.kargo, tg = isGunuEkleIntl(m.ulke, cg, r.gon.int(a, z));
        teslim = { g: tg, sn: r.gon.int(9 * 3600, 19 * 3600) };
        if (cikis.g > bit) { durum = 'Processing'; cikis = null; teslim = null; }
        else if (teslim.g > bit) { durum = 'In transit'; teslim = null; }
      }
      const satirNo = sip.length;
      sip.push([id, `${m.ulke}-${yil(g)}-${String(id).padStart(7, '0')}`, m.id, m.ulke, isoZaman(g, sn), kanal, pb, para(ara), para(kuponK), para(kargoK), para(toplamK), para(usdSent(toplamK, pb, yilAy)), durum]);
      // ödeme: sipariş anında alınır (havale 10 dk-2 saat sonra); sonra öde 3 ya da 4 taksit
      const taksit = yontem === 'Pay later' ? r.ode.pick([3, 4]) : null;
      const oz = yontem === 'Bank transfer' ? Math.min(86399, sn + r.ode.int(600, 7200)) : Math.min(86399, sn + r.ode.int(5, 120));
      const odemeSatiri = [++odeId, id, m.ulke, yontem, taksit, pb, para(toplamK), para(usdSent(toplamK, pb, yilAy)), isoZaman(g, oz), iptal ? 'Refunded' : 'Paid'];
      T.odeme.satirlar.push(odemeSatiri);
      if (cikis) {
        const [kf, , on] = kargoW.pick(r.gon);
        T.gonderi.satirlar.push([++gonId, id, m.ulke, kf, `${on}${String(r.gon.int(1e9, 9.99e9))}`, m.sehir, isoZaman(cikis.g, cikis.sn), teslim ? isoZaman(teslim.g, teslim.sn) : null, teslim ? 'Delivered' : 'In transit']);
      }
      if (teslim) {
        let iadeAdet = 0, satirAdet = 0;
        for (const x of satirlar) {
          teslimSatir++; satirAdet += x.adet;
          const kat = KATEGORILER_INTL[x.u.ki];
          if (!r.iad.chance(Math.min(0.9, kat.iade * iadeOlcek))) continue;
          const tg = teslim.g + r.iad.int(1, U0.iadeGun);
          if (tg > bit) continue;
          const adet = x.adet === 1 ? 1 : r.iad.int(1, x.adet);
          const red = r.iad.chance(0.08);
          const neden = (iadeW[kat.ad] || iadeW._).pick(r.iad);
          const tutK = red ? 0 : Math.round(x.tutarK * adet / x.adet);
          T.iade.satirlar.push([++iadId, id, x.sid, x.u.id, m.ulke, adet, iso(tg), neden, red ? 'Rejected' : 'Approved', pb, para(tutK), para(usdSent(tutK, pb, yilAy))]);
          iadeSatir++;
          if (!red) iadeAdet += adet;
        }
        if (iadeAdet) {
          const tam = iadeAdet === satirAdet;
          sip[satirNo][12] = tam ? 'Returned' : 'Partially returned';
          odemeSatiri[9] = tam ? 'Refunded' : 'Partially refunded';
        }
      }
    }
    if (ilerleme && di % 30 === 0) ilerleme(di / gunluk.length);
  }
  const ek = Math.round(musteriler.length * 0.15);
  for (let i = 0; i < ek; i++) { const g = r.mus.int(bas, bit); yeniMusteri(g, r.mus.chance(0.6) ? 'Mobile app' : 'Web'); }
  const hedefler = [
    { ad: { tr: 'Sipariş sayısı', en: 'Orders' }, hedef: N, gercek: sip.length, tur: 'sayi', tol: 0.05 },
    { ad: { tr: 'İade oranı (teslim edilen satır)', en: 'Return rate (delivered lines)' }, hedef: ayar.iade / 100, gercek: teslimSatir ? iadeSatir / teslimSatir : 0, tur: 'oran', tol: 0.15, not: { tr: 'Dönem sonuna yakın teslimlerin bir kısmı iade süresi dolmadan bittiği için biraz düşük çıkabilir', en: 'Slightly lower because some late deliveries have not reached the end of the return window' } },
    { ad: { tr: 'İptal oranı', en: 'Cancellation rate' }, hedef: ayar.iptal / 100, gercek: sip.filter(x => x[12] === 'Cancelled').length / Math.max(1, sip.length), tur: 'oran', tol: 0.15 },
    { ad: { tr: 'ABD müşteri payı', en: 'Share of customers in the US' }, hedef: 0.4, gercek: T.musteri.satirlar.filter(x => x[7] === 'US').length / Math.max(1, T.musteri.satirlar.length), tur: 'oran', tol: 0.1, not: { tr: 'Hedef: kurgusal şirketin ülke dağılımı', en: 'Target: the fictional company\'s country mix' } }
  ];
  return { tablolar: Object.values(T), hedefler };
}
function sonrakiAy(a) { const y = +a.slice(0, 4), m = +a.slice(5, 7); return m === 12 ? `${y + 1}-01` : `${y}-${String(m + 1).padStart(2, '0')}`; }
// Kampanya günü (satır indirimi): Black Friday, Cyber Week, Noel öncesi, yıl sonu ve Ocak indirimleri
function kampanya(g) {
  const d = iso(g), md = d.slice(5);
  const y = +d.slice(0, 4), k1 = Date.UTC(y, 10, 1) / 86400000, hg = (new Date(k1 * 86400000).getUTCDay() + 6) % 7, bf = k1 + ((3 - hg + 7) % 7) + 22;
  if (g === bf) return 'bf';
  if (Math.abs(g - bf) <= 3) return 'cyber';
  if ((md >= '12-27') || (md >= '01-02' && md <= '01-10')) return 'indirim';
  if (md >= '12-01' && md <= '12-20') return 'noel';
  return null;
}

// Senaryoya özgü bütünlük kontrolleri (temiz veride hepsi 0 olmalı). Sütunlar adla bulunur.
export function kontroller(T) {
  const c = (t, ad) => T[t].sutunlar.findIndex(x => x.ad === ad);
  const by = (t, k = 0) => new Map(T[t].satirlar.map(r => [r[k], r]));
  const sip = by('siparis'), mus = by('musteri'), urun = by('urun'), satB = by('siparis_satiri');
  const S = { zaman: c('siparis', 'siparis_zamani'), musteri: c('siparis', 'musteri_id'), ulke: c('siparis', 'ulke_kodu'), pb: c('siparis', 'para_birimi'), ara: c('siparis', 'ara_toplam'), ind: c('siparis', 'indirim_tutari'), kargo: c('siparis', 'kargo_ucreti'), top: c('siparis', 'toplam_tutar'), usd: c('siparis', 'toplam_tutar_usd'), durum: c('siparis', 'durum') };
  const M = { dogum: c('musteri', 'dogum_yili'), ulke: c('musteri', 'ulke_kodu'), sehir: c('musteri', 'sehir'), kayit: c('musteri', 'kayit_tarihi') };
  const kur = new Map(T.doviz_kuru.satirlar.map(r => [r[1] + '|' + r[2], r[3]]));
  const ulkePara = new Map(T.ulke.satirlar.map(r => [r[0], r[2]]));
  const iadeGun = new Map(T.ulke.satirlar.map(r => [r[0], r[7]]));
  const out = [];
  const say = (ad, f) => { let n = 0; f(() => n++); out.push({ ad, ihlal: n }); };
  say({ tr: 'Müşteri kaydı siparişten sonra', en: 'Customer registered after order' }, inc => { for (const r of T.siparis.satirlar) { const m = mus.get(r[S.musteri]); if (m && m[M.kayit] > r[S.zaman].slice(0, 10)) inc(); } });
  say({ tr: 'Müşteri kayıt olduğunda 18 yaşından küçük', en: 'Customer under 18 at registration' }, inc => { for (const r of T.musteri.satirlar) if (Number(r[M.kayit].slice(0, 4)) - r[M.dogum] < 19) inc(); });
  say({ tr: 'Aynı ürün adı birden çok üründe', en: 'Same product name on several products' }, inc => { const g = new Set(); for (const r of T.urun.satirlar) { if (g.has(r[2])) inc(); g.add(r[2]); } });
  say({ tr: 'Ürün satışa çıkmadan satılmış', en: 'Product sold before being added' }, inc => { for (const r of T.siparis_satiri.satirlar) { const s = sip.get(r[1]), u = urun.get(r[2]); if (s && u && u[7] > s[S.zaman].slice(0, 10)) inc(); } });
  say({ tr: 'Sipariş toplamı satırlarla tutmuyor', en: 'Order total does not match lines' }, inc => {
    const top = new Map(), ti = c('siparis_satiri', 'satir_tutari'); for (const r of T.siparis_satiri.satirlar) top.set(r[1], (top.get(r[1]) || 0) + cent(r[ti]));
    for (const r of T.siparis.satirlar) { if (top.get(r[0]) !== cent(r[S.ara])) inc(); if (cent(r[S.ara]) - cent(r[S.ind]) + cent(r[S.kargo]) !== cent(r[S.top])) inc(); }
  });
  say({ tr: 'Kayıt ülkesi siparişin ülkesiyle tutmuyor (müşteri, satır, ödeme, gönderi, iade)', en: 'Country does not match the order\'s country (customer, line, payment, shipment, return)' }, inc => {
    for (const r of T.siparis.satirlar) { const m = mus.get(r[S.musteri]); if (m && m[M.ulke] !== r[S.ulke]) inc(); }
    for (const t of ['siparis_satiri', 'odeme', 'gonderi', 'iade']) { const ui = c(t, 'ulke_kodu'), si = c(t, 'siparis_id'); for (const r of T[t].satirlar) { const s = sip.get(r[si]); if (s && s[S.ulke] !== r[ui]) inc(); } }
  });
  say({ tr: 'Para birimi ülkenin para birimi değil', en: 'Currency is not the country\'s currency' }, inc => {
    for (const t of ['siparis', 'siparis_satiri', 'odeme', 'iade']) { const ui = c(t, 'ulke_kodu'), pi = c(t, 'para_birimi'); for (const r of T[t].satirlar) if (ulkePara.get(r[ui]) !== r[pi]) inc(); }
  });
  say({ tr: 'USD tutarı yerel tutar × ayın kuruyla tutmuyor', en: 'USD amount does not match local amount × the month\'s rate' }, inc => {
    const kontrol = (t, yerel, usd, ayOf) => { const pi = c(t, 'para_birimi'), yi = c(t, yerel), ui = c(t, usd); for (const r of T[t].satirlar) { const k = kur.get(ayOf(r) + '|' + r[pi]); if (k == null || Math.round(cent(r[yi]) * k) !== cent(r[ui])) inc(); } };
    const sipAy = (si) => r => { const s = sip.get(r[si]); return s ? s[S.zaman].slice(0, 7) : ''; };
    kontrol('siparis', 'toplam_tutar', 'toplam_tutar_usd', r => r[S.zaman].slice(0, 7));
    kontrol('siparis_satiri', 'satir_tutari', 'satir_tutari_usd', sipAy(1));
    kontrol('odeme', 'tutar', 'tutar_usd', sipAy(1));
    kontrol('iade', 'iade_tutari', 'iade_tutari_usd', sipAy(1));
  });
  say({ tr: 'Teslim şehri müşterinin şehri değil', en: 'Destination city is not the customer\'s city' }, inc => { const si = c('gonderi', 'teslim_sehri'); for (const r of T.gonderi.satirlar) { const s = sip.get(r[1]), m = s && mus.get(s[S.musteri]); if (m && m[M.sehir] !== r[si]) inc(); } });
  say({ tr: 'Kargo siparişten önce ya da teslim kargodan önce', en: 'Shipped before order or delivered before shipped' }, inc => { const a = c('gonderi', 'kargoya_verilis'), b = c('gonderi', 'teslim_zamani'); for (const r of T.gonderi.satirlar) { const s = sip.get(r[1]); if (s && r[a] < s[S.zaman]) inc(); if (r[b] && r[b] < r[a]) inc(); } });
  say({ tr: 'İade teslimden önce ya da ülkenin iade süresinden sonra', en: 'Return before delivery or after the country\'s return window' }, inc => {
    const b = c('gonderi', 'teslim_zamani'), tes = new Map(T.gonderi.satirlar.map(r => [r[1], r[b]])), ti = c('iade', 'talep_tarihi'), ui = c('iade', 'ulke_kodu');
    for (const r of T.iade.satirlar) { const t = tes.get(r[1]); if (!t) { inc(); continue; } const d = (Date.parse(r[ti]) - Date.parse(t.slice(0, 10))) / 86400000; if (d < 1 || d > (iadeGun.get(r[ui]) || 14)) inc(); }
  });
  say({ tr: 'İade adedi satılan adedi aşıyor', en: 'Returned quantity exceeds sold quantity' }, inc => { const ai = c('iade', 'iade_adedi'), sa = c('siparis_satiri', 'adet'); for (const r of T.iade.satirlar) { const s = satB.get(r[2]); if (!s || r[ai] > s[sa] || s[2] !== r[3] || s[1] !== r[1]) inc(); } });
  say({ tr: 'Ödeme tutarı sipariş toplamından farklı', en: 'Payment amount differs from order total' }, inc => { const ti = c('odeme', 'tutar'); for (const r of T.odeme.satirlar) { const s = sip.get(r[1]); if (s && cent(r[ti]) !== cent(s[S.top])) inc(); } });
  say({ tr: 'Ödeme durumu sipariş durumuyla tutmuyor (iptal ve iade)', en: 'Payment status does not match order status (cancellation and return)' }, inc => {
    const bek = { Cancelled: 'Refunded', Returned: 'Refunded', 'Partially returned': 'Partially refunded' }, di = c('odeme', 'durum');
    for (const r of T.odeme.satirlar) { const s = sip.get(r[1]); if (!s) continue; const b = bek[s[S.durum]]; if (b ? r[di] !== b : (r[di] === 'Refunded' || r[di] === 'Partially refunded')) inc(); }
  });
  return out;
}
