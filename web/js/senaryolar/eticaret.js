// E-ticaret senaryosu: Yıldız Ev & Yaşam çevrim içi mağazası.
// Üretim sırası ilişki sırasıdır: kategori → ürün → (gün gün) sipariş ve müşteri → satır → ödeme → gönderi → iade.
// Böylece her yabancı anahtar üretildiği anda geçerlidir ve tarih sırası kurulurken korunur.
import { Weighted, GrowingWeighted, zipfWeights, kurus, tl } from '../rng.js';
import { KATEGORILER, SERI, RENK, KARGO, ODEME, IADE_NEDEN, KARGO_GUN, URUN_DESI } from '../sozluk.js';
import { gunBilgisi, talep, iso, isoZaman, isGunuEkle, yil } from '../takvim.js';
import { ETICARET, aciklamaEkle } from './aciklama.js';
import { s, tablo, kisi, il, ePostaUretici, gunlereDagit, perakende } from '../ortak.js';

export const tanim = {
  id: 'eticaret',
  ad: { tr: 'E-ticaret', en: 'E-commerce' },
  ozet: { tr: 'Müşteri, ürün, sipariş, satır, ödeme, gönderi ve iade', en: 'Customers, products, orders, lines, payments, shipments and returns' },
  ana: { tablo: 'siparis', tr: 'sipariş', en: 'orders' },
  boyut: { kucuk: 5000, orta: 50000, buyuk: 150000 },
  satirOrani: 5.5, // sipariş başına ortalama toplam satır (bütün tablolar); tarayıcı sınırı bundan hesaplanır
  donem: ['2025-01-01', '2026-10-31'],
  enKisa: { ay: 1 }, // teslim ve 14 günlük iade süresi (S33)
  ayarlar: [
    { id: 'iade', tur: 'yuzde', varsayilan: 7, min: 0, max: 30, tr: 'İade oranı (satır)', en: 'Return rate (lines)' },
    { id: 'iptal', tur: 'yuzde', varsayilan: 3, min: 0, max: 15, tr: 'İptal oranı', en: 'Cancellation rate' },
    { id: 'enflasyon', tur: 'yuzde', varsayilan: 30, min: 0, max: 80, tr: 'Yıllık fiyat artışı', en: 'Yearly price increase' },
    { id: 'buyume', tur: 'yuzde', varsayilan: 20, min: -30, max: 100, tr: 'Yıllık sipariş büyümesi', en: 'Yearly order growth' }
  ],
  tablolar: () => aciklamaEkle([
    tablo('kategori', 'category', { tr: 'Ürün kategorileri', en: 'Product categories' }, [s('kategori_id', 'int', { pk: true, en: 'category_id' }), s('kategori_adi', 'text', { en: 'category_name' }), s('kategori_kodu', 'text', { en: 'category_code' })]),
    tablo('urun', 'product', { tr: 'Ürün kataloğu; liste fiyatı dönem başındaki fiyattır', en: 'Product catalogue; list price is the price at the start of the period' }, [s('urun_id', 'int', { pk: true, en: 'product_id' }), s('urun_kodu', 'text', { en: 'sku' }), s('urun_adi', 'text', { en: 'product_name' }), s('kategori_id', 'int', { fk: 'kategori.kategori_id', en: 'category_id' }), s('liste_fiyati', 'dec', { en: 'list_price', aciklama: { tr: 'Dönem başı liste fiyatı (TL, KDV dahil)', en: 'List price at the start of the period (TRY, VAT included)' } }), s('maliyet', 'dec', { en: 'unit_cost' }), s('desi', 'int', { en: 'volumetric_weight' }), s('eklenme_tarihi', 'date', { en: 'added_on' })]),
    tablo('musteri', 'customer', { tr: 'Kayıtlı müşteriler; bir kısmı hiç sipariş vermemiştir', en: 'Registered customers; some have never ordered' }, [s('musteri_id', 'int', { pk: true, en: 'customer_id' }), s('ad', 'text', { en: 'first_name' }), s('soyad', 'text', { en: 'last_name' }), s('cinsiyet', 'text', { en: 'gender' }), s('dogum_yili', 'int', { en: 'birth_year' }), s('e_posta', 'text', { en: 'email', aciklama: { tr: 'Yalnız .test alan adları (gerçek adres değildir)', en: '.test domains only (not real addresses)' } }), s('il', 'text', { en: 'province' }), s('kayit_tarihi', 'date', { en: 'registered_on' }), s('kayit_kanali', 'text', { en: 'signup_channel' })]),
    tablo('siparis', 'orders', { tr: 'Siparişler; toplam = ara toplam − indirim + kargo', en: 'Orders; total = subtotal − discount + shipping' }, [s('siparis_id', 'int', { pk: true, en: 'order_id' }), s('siparis_no', 'text', { en: 'order_no' }), s('musteri_id', 'int', { fk: 'musteri.musteri_id', en: 'customer_id' }), s('siparis_zamani', 'datetime', { en: 'ordered_at' }), s('kanal', 'text', { en: 'channel' }), s('ara_toplam', 'dec', { en: 'subtotal' }), s('indirim_tutari', 'dec', { en: 'coupon_discount' }), s('kargo_ucreti', 'dec', { en: 'shipping_fee' }), s('toplam_tutar', 'dec', { en: 'total' }), s('durum', 'text', { en: 'status' })]),
    tablo('siparis_satiri', 'order_line', { tr: 'Sipariş satırları; satır tutarı = adet × birim fiyat × (1 − indirim oranı)', en: 'Order lines; line total = quantity × unit price × (1 − discount rate)' }, [s('satir_id', 'int', { pk: true, en: 'line_id' }), s('siparis_id', 'int', { fk: 'siparis.siparis_id', en: 'order_id' }), s('urun_id', 'int', { fk: 'urun.urun_id', en: 'product_id' }), s('adet', 'int', { en: 'quantity' }), s('birim_fiyat', 'dec', { en: 'unit_price' }), s('indirim_orani', 'dec', { en: 'discount_rate' }), s('satir_tutari', 'dec', { en: 'line_total' })]),
    tablo('odeme', 'payment', { tr: 'Ödemeler; kapıda ödemede ödeme zamanı teslim anıdır; iade edilen siparişin ödemesi iade edildi ya da kısmen iade edildi durumundadır', en: 'Payments; for cash on delivery the payment time is the delivery time; payments of returned orders are refunded or partly refunded' }, [s('odeme_id', 'int', { pk: true, en: 'payment_id' }), s('siparis_id', 'int', { fk: 'siparis.siparis_id', en: 'order_id' }), s('odeme_yontemi', 'text', { en: 'method' }), s('taksit_sayisi', 'int', { bos: true, en: 'installments' }), s('tutar', 'dec', { en: 'amount' }), s('odeme_zamani', 'datetime', { bos: true, en: 'paid_at' }), s('durum', 'text', { en: 'status' })]),
    tablo('gonderi', 'shipment', { tr: 'Kargo gönderileri; iptal edilen siparişin gönderisi yoktur', en: 'Shipments; cancelled orders have no shipment' }, [s('gonderi_id', 'int', { pk: true, en: 'shipment_id' }), s('siparis_id', 'int', { fk: 'siparis.siparis_id', en: 'order_id' }), s('kargo_firmasi', 'text', { en: 'carrier' }), s('takip_no', 'text', { en: 'tracking_no' }), s('teslim_ili', 'text', { en: 'destination_province' }), s('kargoya_verilis', 'datetime', { en: 'shipped_at' }), s('teslim_zamani', 'datetime', { bos: true, en: 'delivered_at', sonra: 'kargoya_verilis' }), s('durum', 'text', { en: 'status' })]),
    tablo('iade', 'return_request', { tr: 'İade talepleri; teslimden sonraki 14 gün içinde', en: 'Return requests; within 14 days after delivery' }, [s('iade_id', 'int', { pk: true, en: 'return_id' }), s('siparis_id', 'int', { fk: 'siparis.siparis_id', en: 'order_id' }), s('satir_id', 'int', { fk: 'siparis_satiri.satir_id', en: 'line_id' }), s('urun_id', 'int', { fk: 'urun.urun_id', en: 'product_id' }), s('iade_adedi', 'int', { en: 'quantity' }), s('talep_tarihi', 'date', { en: 'requested_on' }), s('neden', 'text', { en: 'reason' }), s('sonuc', 'text', { en: 'outcome' }), s('iade_tutari', 'dec', { en: 'refund_amount' })])
  ], ETICARET),
  gerekce: {
    tr: [
      'Günlük sipariş sayısı takvim çarpanıyla dağılır: Kasım (Efsane Cuma), Aralık (yılbaşı), bayram öncesi yüksek; bayram günleri ve Ocak düşük.',
      'Müşterilerin her birinin bir "alışveriş eğilimi" vardır (log-normal); bu yüzden çoğu müşteri 1-2 kez, az sayıda sadık müşteri çok kez alır.',
      'Ürün seçimi kategori içinde Zipf dağılımıyla yapılır: az sayıda ürün çok satar.',
      'Liste fiyatı çeyrek başlarında yıllık fiyat artışı oranında yükselir; kampanya günlerinde satır indirimi daha sık ve derindir.',
      'Kargo süresi teslim ilinin bölgesine göre iş günü olarak eklenir; pazar, resmî tatil ve bayram günleri sayılmaz.',
      'İade talebi teslimden sonraki 1-14 gün içindedir (mesafeli satışta cayma süresi); oran kategoriye göre değişir (ev tekstilinde yüksek). Bütün satırları onaylanan iadeyle dönen siparişin ödemesi "İade edildi", bir kısmı dönenin ödemesi "Kısmen iade edildi" olur.'
    ],
    en: [
      'Daily orders follow a calendar multiplier: November (Black Friday), December (New Year) and the days before religious holidays are high; holiday days and January are low.',
      'Each customer has a "shopping propensity" (log-normal), so most customers buy once or twice and a few loyal customers buy many times.',
      'Products are chosen within a category with a Zipf distribution: a few products sell a lot.',
      'List prices rise at the start of each quarter by the yearly price increase; line discounts are more frequent and deeper on campaign days.',
      'Shipping time is added in working days by the region of the destination province; Sundays, public holidays and religious holidays do not count.',
      'Returns are requested 1-14 days after delivery (the distance-selling withdrawal period); the rate depends on the category (higher for home textiles). If every line of an order is returned and approved, its payment becomes "İade edildi" (refunded); if only some are, "Kısmen iade edildi" (partly refunded).'
    ]
  },
  uret
};

const SAAT = [3, 2, 1, 1, 1, 2, 4, 7, 10, 12, 14, 15, 17, 16, 14, 13, 13, 14, 16, 19, 22, 23, 18, 9];
const saat = new Weighted(SAAT.map((_, i) => i), SAAT);
const kargoW = new Weighted(KARGO.map(x => x[0]), KARGO.map(x => x[1]));
const odemeW = new Weighted(ODEME.map(x => x[0]), ODEME.map(x => x[1]));
const iadeW = {}; for (const [k, v] of Object.entries(IADE_NEDEN)) iadeW[k] = new Weighted(v.map(x => x[0]), v.map(x => x[1]));

function uret(ctx) {
  const { rng, bas, bit, N, ayar, mevsim, ilerleme } = ctx;
  const T = Object.fromEntries(tanim.tablolar().map(t => [t.ad, t]));
  const enf = ayar.enflasyon / 100, buy = ayar.buyume / 100;
  const r = { kat: rng.alt('kategori'), urun: rng.alt('urun'), mus: rng.alt('musteri'), sip: rng.alt('siparis'), sat: rng.alt('satir'), ode: rng.alt('odeme'), gon: rng.alt('gonderi'), iad: rng.alt('iade') };

  // kategori
  KATEGORILER.forEach((k, i) => T.kategori.satirlar.push([i + 1, k.ad, k.kod]));
  // ürünler: kategori payına göre; ürün eklenme tarihi: %75'i dönemden önce
  const P = Math.max(60, Math.min(1500, Math.round(N / 80)));
  const katW = new Weighted(KATEGORILER.map((_, i) => i), KATEGORILER.map(k => k.pay));
  const urunler = []; const katUrun = KATEGORILER.map(() => []);
  // S61: ürün adı katalogda benzersizdir (eskiden "Yaren Mum Seti" iki farklı fiyatla iki kez çıkıyordu). Ad çakışırsa
  // rastgele sayı çekmeden sıradaki rengi ekler; böylece diğer ürünlerin değerleri kaymaz.
  const adlar = new Set();
  const benzersiz = (kok, renk) => {
    const adaylar = [renk ? `${kok} - ${renk}` : kok, ...RENK.map(x => `${kok} - ${x}`)];
    let ad = adaylar.find(x => !adlar.has(x));
    for (let n = 2; !ad; n++) if (!adlar.has(`${adaylar[0]} (${n})`)) ad = `${adaylar[0]} (${n})`;
    adlar.add(ad); return ad;
  };
  const sayac = KATEGORILER.map(() => 0);
  for (let i = 0; i < P; i++) {
    const ki = i < KATEGORILER.length ? i : katW.index(r.urun), k = KATEGORILER[ki];
    const tur = r.urun.pick(k.urunler), ad = benzersiz(`${r.urun.pick(SERI)} ${tur}`, r.urun.chance(0.7) ? r.urun.pick(RENK) : null);
    const fiyat = perakende(r.urun.lognormal(k.fiyat, k.sigma));
    const eklenme = r.urun.chance(0.75) ? bas - r.urun.int(30, 900) : r.urun.int(bas, bit - 30);
    const u = { id: i + 1, ki, fiyat, eklenme, desi: r.urun.int(...URUN_DESI[tur]) };
    urunler.push(u); katUrun[ki].push(u);
    T.urun.satirlar.push([u.id, `${k.kod}-${String(++sayac[ki]).padStart(4, '0')}`, ad, ki + 1, fiyat, Math.round(fiyat * r.urun.float(0.42, 0.65) * 100) / 100, u.desi, iso(eklenme)]);
  }
  // kategori içi popülerlik (Zipf, rastgele sırayla)
  const katSecici = katUrun.map(list => { r.urun.shuffle(list); return new Weighted(list, zipfWeights(list.length, 1.05)); });
  const fiyatAn = (u, g) => perakende(u.fiyat * Math.pow(1 + enf, Math.floor((g - bas) / 91.3) / 4));

  // siparişler gün gün; müşteri: yeni ya da önceden kayıtlı (eğilime göre)
  const gunluk = gunlereDagit(r.sip, bas, bit, N, g => talep(g, mevsim) * Math.pow(1 + buy, (g - bas) / 365));
  const havuz = new GrowingWeighted(Math.ceil(N * 0.65) + 16), musteriler = [];
  const eposta = ePostaUretici();
  const yeniMusteri = (g, kanal, kesin) => {
    const p = kisi(r.mus, 0.58), ilx = il.pick(r.mus);
    const kayit = kesin || r.mus.chance(0.6) ? g : g - r.mus.int(1, 400);
    const m = { id: musteriler.length + 1, il: ilx, kayit };
    musteriler.push(m);
    // S63: yaş kayıt yılına göre (eskiden sipariş yılına göreydi; 400 güne kadar önce kayıt olan 16-17 yaşında görünüyordu).
    // Yalnız doğum yılı tutulduğu için kayıt yılı − doğum yılı en az 19: doğum günü kayıttan sonra gelse de 18 yaş dolmuştur.
    T.musteri.satirlar.push([m.id, p.ad, p.soyad, p.cins, yil(kayit) - Math.max(19, Math.min(75, Math.round(r.mus.normal(38, 11)))), eposta(r.mus, p.ad, p.soyad), ilx[1], iso(kayit), kanal]);
    havuz.add(r.mus.lognormal(1, 0.8));
    return m;
  };
  // mağaza dönem başında zaten çalışıyor: dönemden önceki iki yılda kayıt olmuş bir müşteri tabanıyla başla
  // (yoksa ilk günlerin siparişleri birkaç müşteriye yığılır)
  const taban = Math.round(N * 0.12);
  for (let i = 0; i < taban; i++) yeniMusteri(bas - r.mus.int(1, 730), r.mus.chance(0.5) ? 'Mobil uygulama' : 'Web', true);
  const sat = T.siparis_satiri.satirlar, sip = T.siparis.satirlar;
  let sipId = 0, satId = 0, odeId = 0, gonId = 0, iadId = 0, iadeSatir = 0, teslimSatir = 0;
  const iadeOlcek = ayar.iade / 7;
  const toplamGun = bit - bas + 1;
  for (let di = 0; di < gunluk.length; di++) {
    const g = bas + di, b = gunBilgisi(g);
    const mobilPay = 0.55 + 0.15 * di / toplamGun;
    // gün içindeki sipariş saatleri önce üretilip sıralanır: sipariş numarası zamanla artar
    const saatler = Array.from({ length: gunluk[di] }, () => saat.pick(r.sip) * 3600 + r.sip.int(0, 3599)).sort((x, y) => x - y);
    for (let n = 0; n < gunluk[di]; n++) {
      const kanal = r.sip.chance(mobilPay) ? 'Mobil uygulama' : 'Web';
      const m = (havuz.n === 0 || r.sip.chance(0.33)) ? yeniMusteri(g, kanal) : musteriler[havuz.index(r.sip)];
      const sn = saatler[n];
      const id = ++sipId;
      // satırlar
      const kalem = Math.min(5, r.sat.geometric(0.58)), secilen = new Set();
      let ara = 0; const satirlar = [];
      for (let k = 0; k < kalem; k++) {
        let u = null;
        for (let t = 0; t < 6 && !u; t++) { const c = katSecici[katW.index(r.sat)].pick(r.sat); if (c.eklenme <= g && !secilen.has(c.id)) u = c; }
        if (!u) continue;
        secilen.add(u.id);
        const mob = KATEGORILER[u.ki].kod === 'MOB';
        const adet = mob ? (r.sat.chance(0.9) ? 1 : 2) : (r.sat.chance(0.85) ? 1 : r.sat.chance(0.75) ? 2 : r.sat.int(3, 4));
        let ind = 0;
        if (b.efsaneCuma) ind = r.sat.chance(0.8) ? r.sat.pick([0.2, 0.25, 0.3, 0.4]) : 0;
        else if (b.efsaneHafta || b.onbirOnbir) ind = r.sat.chance(0.6) ? r.sat.pick([0.1, 0.15, 0.2, 0.25]) : 0;
        else if (b.yilbasi) ind = r.sat.chance(0.4) ? r.sat.pick([0.1, 0.15]) : 0;
        else ind = r.sat.chance(0.15) ? r.sat.pick([0.05, 0.1, 0.15]) : 0;
        const fiyat = fiyatAn(u, g), tutarK = Math.round(adet * kurus(fiyat) * (1 - ind));
        const sid = ++satId; satirlar.push({ sid, u, adet, tutarK });
        sat.push([sid, id, u.id, adet, fiyat, ind, tl(tutarK)]);
        ara += tutarK;
      }
      if (!satirlar.length) { sipId--; continue; }
      const enfK = Math.pow(1 + enf, (g - bas) / 365);
      const kuponK = r.sip.chance(0.08) ? Math.min(Math.round(ara * 0.1), kurus(Math.round(250 * enfK))) : 0;
      const kargoK = ara >= kurus(500 * enfK) ? 0 : kurus(perakende(49.9 * enfK));
      const toplamK = ara - kuponK + kargoK;
      const yontem = odemeW.pick(r.ode);
      const iptal = r.sip.chance(ayar.iptal / 100);
      let durum = iptal ? 'İptal edildi' : 'Teslim edildi';
      let teslim = null, cikis = null;
      if (!iptal) {
        // kargoya veriliş: 14:00'ten önceki sipariş aynı gün çıkabilir; pazar ve tatilde çıkış yok
        const ek = sn < 14 * 3600 ? (r.gon.chance(0.55) ? 0 : 1) : r.gon.chance(0.8) ? 1 : 2;
        let cg = g; if (ek > 0 || gunBilgisi(g).tatil || gunBilgisi(g).hg === 6) cg = isGunuEkle(g, Math.max(1, ek), true);
        const csn = cg === g ? Math.max(sn + 3600, 15 * 3600) + r.gon.int(0, 3 * 3600) : r.gon.int(9 * 3600, 18 * 3600);
        cikis = { g: cg, sn: Math.min(csn, 86399) };
        const [a, z] = KARGO_GUN[m.il[3]], tg = isGunuEkle(cg, r.gon.int(a, z), true);
        teslim = { g: tg, sn: r.gon.int(9 * 3600, 19 * 3600) };
        if (cikis.g > bit) { durum = 'Hazırlanıyor'; cikis = null; teslim = null; }
        else if (teslim.g > bit) { durum = 'Kargoda'; teslim = null; }
      }
      const satirNo = sip.length;
      sip.push([id, `SP${yil(g)}-${String(id).padStart(7, '0')}`, m.id, isoZaman(g, sn), kanal, tl(ara), tl(kuponK), tl(kargoK), tl(toplamK), durum]);
      // ödeme
      let odemeSatiri = null;
      if (!(iptal && yontem === 'Kapıda ödeme')) {
        const kart = yontem === 'Kredi kartı';
        const taksit = kart ? (toplamK >= kurus(1500 * enfK) ? r.ode.pick([1, 1, 1, 3, 3, 6, 6, 9]) : 1) : null;
        let oz = isoZaman(g, Math.min(86399, sn + r.ode.int(5, 120))), od = iptal ? 'İade edildi' : 'Onaylandı';
        if (yontem === 'Kapıda ödeme') { oz = teslim ? isoZaman(teslim.g, teslim.sn) : null; od = teslim ? 'Onaylandı' : 'Bekliyor'; }
        if (yontem === 'Havale/EFT' && !iptal) oz = isoZaman(g, Math.min(86399, sn + r.ode.int(600, 7200)));
        odemeSatiri = [++odeId, id, yontem, taksit, tl(toplamK), oz, od];
        T.odeme.satirlar.push(odemeSatiri);
      }
      // gönderi
      if (cikis) {
        T.gonderi.satirlar.push([++gonId, id, kargoW.pick(r.gon), `TK${String(r.gon.int(1e9, 9.99e9))}`, m.il[1], isoZaman(cikis.g, cikis.sn), teslim ? isoZaman(teslim.g, teslim.sn) : null, teslim ? 'Teslim edildi' : 'Yolda']);
      }
      // iade: teslim edilmiş satırlarda, 14 gün içinde ve dönem bitmeden
      if (teslim) {
        let iadeAdet = 0, satirAdet = 0;
        for (const x of satirlar) {
          teslimSatir++; satirAdet += x.adet;
          const kat = KATEGORILER[x.u.ki];
          if (!r.iad.chance(Math.min(0.9, kat.iade * iadeOlcek))) continue;
          const tg = teslim.g + r.iad.int(1, 14);
          if (tg > bit) continue;
          const adet = x.adet === 1 ? 1 : r.iad.int(1, x.adet);
          const red = r.iad.chance(0.08);
          const neden = (iadeW[kat.ad] || iadeW._).pick(r.iad);
          T.iade.satirlar.push([++iadId, id, x.sid, x.u.id, adet, iso(tg), neden, red ? 'Reddedildi' : 'Onaylandı', red ? 0 : tl(Math.round(x.tutarK * adet / x.adet))]);
          iadeSatir++;
          if (!red) iadeAdet += adet;
        }
        if (iadeAdet) {
          const tam = iadeAdet === satirAdet;
          sip[satirNo][9] = tam ? 'İade edildi' : 'Kısmen iade edildi';
          // para iadesi ödemeye de yansır (eskiden ödeme "Onaylandı" kalıyordu)
          if (odemeSatiri) odemeSatiri[6] = tam ? 'İade edildi' : 'Kısmen iade edildi';
        }
      }
    }
    if (ilerleme && di % 30 === 0) ilerleme(di / gunluk.length);
  }
  // hiç sipariş vermemiş kayıtlı müşteriler (%15)
  const ek = Math.round(musteriler.length * 0.15);
  for (let i = 0; i < ek; i++) { const g = r.mus.int(bas, bit); yeniMusteri(g, r.mus.chance(0.6) ? 'Mobil uygulama' : 'Web'); }
  const hedefler = [
    { ad: { tr: 'Sipariş sayısı', en: 'Orders' }, hedef: N, gercek: sip.length, tur: 'sayi', tol: 0.05 },
    { ad: { tr: 'İade oranı (teslim edilen satır)', en: 'Return rate (delivered lines)' }, hedef: ayar.iade / 100, gercek: teslimSatir ? iadeSatir / teslimSatir : 0, tur: 'oran', tol: 0.15, not: { tr: 'Dönem sonuna yakın teslimlerin bir kısmı 14 günlük süre dolmadan bittiği için biraz düşük çıkabilir', en: 'Slightly lower because some late deliveries have not reached the 14-day window' } },
    { ad: { tr: 'İptal oranı', en: 'Cancellation rate' }, hedef: ayar.iptal / 100, gercek: sip.filter(x => x[9] === 'İptal edildi').length / Math.max(1, sip.length), tur: 'oran', tol: 0.15 },
    { ad: { tr: 'İstanbul müşteri payı', en: 'Share of customers in Istanbul' }, hedef: 0.1834, gercek: T.musteri.satirlar.filter(x => x[6] === 'İstanbul').length / Math.max(1, T.musteri.satirlar.length), tur: 'oran', tol: 0.1, not: { tr: 'Hedef: TÜİK 2023 nüfus payı', en: 'Target: TurkStat 2023 population share' } }
  ];
  return { tablolar: Object.values(T), hedefler };
}

// Senaryoya özgü bütünlük kontrolleri (temiz veride hepsi 0 olmalı)
export function kontroller(T) {
  const by = (t, k = 0) => new Map(T[t].satirlar.map(r => [r[k], r]));
  const sip = by('siparis'), mus = by('musteri'), urun = by('urun');
  const out = [];
  const say = (ad, f) => { let n = 0; f(() => n++); out.push({ ad, ihlal: n }); };
  say({ tr: 'Müşteri kaydı siparişten sonra', en: 'Customer registered after order' }, inc => { for (const r of T.siparis.satirlar) { const m = mus.get(r[2]); if (m && m[7] > r[3].slice(0, 10)) inc(); } });
  say({ tr: 'Müşteri kayıt olduğunda 18 yaşından küçük', en: 'Customer under 18 at registration' }, inc => { for (const r of T.musteri.satirlar) if (Number(r[7].slice(0, 4)) - r[4] < 19) inc(); });
  say({ tr: 'Aynı ürün adı birden çok üründe', en: 'Same product name on several products' }, inc => { const g = new Set(); for (const r of T.urun.satirlar) { if (g.has(r[2])) inc(); g.add(r[2]); } });
  say({ tr: 'Ürün satışa çıkmadan satılmış', en: 'Product sold before being added' }, inc => { for (const r of T.siparis_satiri.satirlar) { const s = sip.get(r[1]), u = urun.get(r[2]); if (s && u && u[7] > s[3].slice(0, 10)) inc(); } });
  say({ tr: 'Sipariş toplamı satırlarla tutmuyor', en: 'Order total does not match lines' }, inc => {
    const top = new Map(); for (const r of T.siparis_satiri.satirlar) top.set(r[1], (top.get(r[1]) || 0) + Math.round(r[6] * 100));
    for (const r of T.siparis.satirlar) { if (top.get(r[0]) !== Math.round(r[5] * 100)) inc(); if (Math.round(r[5] * 100) - Math.round(r[6] * 100) + Math.round(r[7] * 100) !== Math.round(r[8] * 100)) inc(); }
  });
  say({ tr: 'Kargo siparişten önce ya da teslim kargodan önce', en: 'Shipped before order or delivered before shipped' }, inc => { for (const r of T.gonderi.satirlar) { const s = sip.get(r[1]); if (s && r[5] < s[3]) inc(); if (r[6] && r[6] < r[5]) inc(); } });
  say({ tr: 'İade teslimden önce ya da 14 günden sonra', en: 'Return before delivery or after 14 days' }, inc => {
    const tes = new Map(T.gonderi.satirlar.map(r => [r[1], r[6]]));
    for (const r of T.iade.satirlar) { const t = tes.get(r[1]); if (!t) { inc(); continue; } const d = (Date.parse(r[5]) - Date.parse(t.slice(0, 10))) / 86400000; if (d < 1 || d > 14) inc(); }
  });
  say({ tr: 'İade adedi satılan adedi aşıyor', en: 'Returned quantity exceeds sold quantity' }, inc => { const sat = by('siparis_satiri'); for (const r of T.iade.satirlar) { const s = sat.get(r[2]); if (!s || r[4] > s[3] || s[2] !== r[3] || s[1] !== r[1]) inc(); } });
  say({ tr: 'Ödeme tutarı sipariş toplamından farklı', en: 'Payment amount differs from order total' }, inc => { for (const r of T.odeme.satirlar) { const s = sip.get(r[1]); if (s && Math.round(r[4] * 100) !== Math.round(s[8] * 100)) inc(); } });
  // İptal ya da iade edilen siparişin ödemesi iade edilmiş olmalı; iade olmayan siparişin ödemesi iade sayılmamalı
  say({ tr: 'Ödeme durumu sipariş durumuyla tutmuyor (iptal ve iade)', en: 'Payment status does not match order status (cancellation and return)' }, inc => {
    const bek = { 'İptal edildi': 'İade edildi', 'İade edildi': 'İade edildi', 'Kısmen iade edildi': 'Kısmen iade edildi' };
    for (const r of T.odeme.satirlar) { const s = sip.get(r[1]); if (!s) continue; const b = bek[s[9]]; if (b ? r[6] !== b : (r[6] === 'İade edildi' || r[6] === 'Kısmen iade edildi')) inc(); }
  });
  return out;
}
