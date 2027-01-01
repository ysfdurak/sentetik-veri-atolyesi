// Depo operasyonu senaryosu: Yıldız Ev & Yaşam depolarında toplama (picking) satırları.
// Sütunlar Sorgu Haritası'nın örnek sorgusuyla aynıdır (toplama_gorevi, toplama_hatasi, verim_hedefi,
// depo, personel_vardiya); o sorgu bu veride gerçek sonuç döndürür.
// Bir görev = bir toplama satırı (bir lokasyondan bir ürün). Görevler kişinin vardiyasında sırayla yapılır;
// süreler kişinin hızına, vardiyaya ve kıdemine (öğrenme eğrisi) bağlıdır.
import { Weighted } from '../rng.js';
import { DEPOLAR, VARDIYALAR, KATEGORILER } from '../sozluk.js';
import { gunBilgisi, talep, iso, isoZaman, gun } from '../takvim.js';
import { DEPO, aciklamaEkle } from './aciklama.js';
import { s, tablo, kisi, gunlereDagit } from '../ortak.js';
import { urunYerlesimi, siparisUrunleri, molalar, cayToplam, yurumeSigdir, yerlesimKontrol, GEREKCE_ORTAK } from './depo-ortak.js';

export const tanim = {
  id: 'depo',
  ad: { tr: 'Depo operasyonu', en: 'Warehouse operations' },
  ozet: { tr: 'Depo, personel, vardiya, toplama görevi, toplama hatası ve verim hedefi', en: 'Warehouses, staff, shifts, pick tasks, pick errors and productivity targets' },
  ana: { tablo: 'toplama_gorevi', tr: 'toplama satırı', en: 'pick lines' },
  boyut: { kucuk: 80000, orta: 250000, buyuk: 900000 },
  satirOrani: 1.2, // toplama satırı başına ortalama toplam satır (vardiya ataması dahil)
  // Dönem boyuta bağlıdır (S15/S16): günlük hacim gerçekçi olur (günde ~2.600-5.000 satır) ve kadro hacimden çıkar.
  // 22 ayda 40.000 satır toplayıcı başına günde 4-5 satır demekti. Karar 1 (14 Ara): Küçük 40.000 → 80.000 (1 ay kalır);
  // Küçük'ün günlük hacmi yine Orta'nınkinin altında (~2.580 / ~2.720).
  donem: ['2026-10-01', '2026-10-31'],
  donemBoyut: { kucuk: ['2026-10-01', '2026-10-31'], orta: ['2026-08-01', '2026-10-31'], buyuk: ['2026-05-01', '2026-10-31'] },
  enKisa: { gun: 7 },
  gunlukEnAz: 3, // özel boyutta gün başına satır: altında satırlar depo ve vardiyalara bölününce sıfıra yuvarlanıyor, tablo boş ya da yarım çıkıyordu
  ayarlar: [
    { id: 'verim', tur: 'sayi', varsayilan: 85, min: 30, max: 200, tr: 'Saatlik toplama, sabah vardiyası deneyimli personel (satır/saat)', en: 'Picks per hour, experienced staff on the morning shift' },
    { id: 'hata', tur: 'binde', varsayilan: 4, min: 0, max: 50, tr: 'Toplama hata oranı (binde)', en: 'Pick error rate (per mille)' },
    { id: 'devir', tur: 'yuzde', varsayilan: 30, min: 0, max: 100, tr: 'Yıllık personel devir oranı', en: 'Yearly staff turnover' }
  ],
  tablolar: () => aciklamaEkle([
    tablo('depo', 'warehouse', { tr: 'Depolar; HDK 2024 sonunda kapandı (aktif = 0)', en: 'Warehouses; HDK closed at the end of 2024 (is_active = 0)' }, [s('depo_kodu', 'text', { pk: true, en: 'warehouse_code' }), s('depo_adi', 'text', { en: 'warehouse_name' }), s('il', 'text', { en: 'province' }), s('alan_m2', 'int', { en: 'area_m2' }), s('acilis_tarihi', 'date', { en: 'opened_on' }), s('aktif', 'bool', { en: 'is_active' })]),
    tablo('personel', 'staff', { tr: 'Depo personeli; toplayıcılar ve vardiya amirleri', en: 'Warehouse staff; pickers and shift supervisors' }, [s('personel_id', 'int', { pk: true, en: 'staff_id' }), s('sicil_no', 'text', { en: 'employee_no' }), s('ad', 'text', { en: 'first_name' }), s('soyad', 'text', { en: 'last_name' }), s('depo_kodu', 'text', { fk: 'depo.depo_kodu', en: 'warehouse_code' }), s('vardiya', 'text', { en: 'shift' }), s('rol', 'text', { en: 'role' }), s('ise_giris', 'date', { en: 'hired_on' }), s('isten_cikis', 'date', { bos: true, en: 'left_on', sonra: 'ise_giris' })]),
    tablo('personel_vardiya', 'shift_assignment', { tr: 'Kimin hangi gün hangi vardiyada çalıştığı (gün başına çok satır)', en: 'Who worked which shift on which day (several rows per day)' }, [s('atama_id', 'int', { pk: true, en: 'assignment_id' }), s('tarih', 'date', { en: 'work_date' }), s('depo_kodu', 'text', { fk: 'depo.depo_kodu', en: 'warehouse_code' }), s('vardiya', 'text', { en: 'shift' }), s('personel_id', 'int', { fk: 'personel.personel_id', en: 'staff_id' })]),
    tablo('toplama_gorevi', 'pick_task', { tr: 'Toplama satırları; bir siparişin satırlarını aynı toplayıcı arka arkaya toplar; iptal edilen görevin bitiş zamanı yoktur', en: 'Pick lines; one picker picks all lines of an order back to back; cancelled tasks have no finish time' }, [s('gorev_id', 'int', { pk: true, en: 'task_id' }), s('depo_kodu', 'text', { fk: 'depo.depo_kodu', en: 'warehouse_code' }), s('vardiya', 'text', { en: 'shift' }), s('personel_id', 'int', { fk: 'personel.personel_id', en: 'staff_id' }), s('siparis_no', 'text', { en: 'order_no' }), s('urun_kategorisi', 'text', { en: 'product_category' }), s('lokasyon', 'text', { en: 'location' }), s('adet', 'int', { en: 'quantity' }), s('baslangic_zamani', 'datetime', { en: 'started_at' }), s('bitis_zamani', 'datetime', { bos: true, en: 'finished_at', sonra: 'baslangic_zamani' }), s('durum', 'text', { en: 'status' }), s('urun_kodu', 'text', { en: 'sku' })]),
    tablo('toplama_hatasi', 'pick_error', { tr: 'Paketleme kontrolünde ya da müşteri şikâyetiyle tespit edilen toplama hataları', en: 'Pick errors found at packing check or through a customer complaint' }, [s('hata_id', 'int', { pk: true, en: 'error_id' }), s('gorev_id', 'int', { fk: 'toplama_gorevi.gorev_id', en: 'task_id' }), s('depo_kodu', 'text', { fk: 'depo.depo_kodu', en: 'warehouse_code' }), s('personel_id', 'int', { fk: 'personel.personel_id', en: 'staff_id' }), s('kayit_zamani', 'datetime', { en: 'recorded_at' }), s('hata_turu', 'text', { en: 'error_type' }), s('tespit_yeri', 'text', { en: 'detected_at' })]),
    tablo('verim_hedefi', 'productivity_target', { tr: 'Açık depolarda depo ve vardiya başına saatlik toplama hedefi (satır/saat)', en: 'Hourly pick target per open warehouse and shift (lines per hour)' }, [s('hedef_id', 'int', { pk: true, en: 'target_id' }), s('depo_kodu', 'text', { fk: 'depo.depo_kodu', en: 'warehouse_code' }), s('vardiya', 'text', { en: 'shift' }), s('saatlik_hedef', 'int', { en: 'picks_per_hour' }), s('gecerlilik_baslangic', 'date', { en: 'valid_from' })])
  ], DEPO),
  gerekce: {
    tr: [
      'Günlük toplama hacmi bir gün önceki e-ticaret talebini izler; pazar günü hacim yarıya, bayramın ilk günü üçte birine düşer.',
      'Vardiya payları: sabah %45, akşam %35, gece %20. Gece vardiyasında hız %10 düşüktür.',
      'Vardiya hacme göre açılır: sabah her zaman açıktır. Bir depo-vardiyaya düşen ortalama günlük hacim bir toplayıcının vardiyalık kapasitesinin (saatlik verim × 7,5 net saat) %38\'inin altındaysa o vardiya açılmaz; hacmi aynı deponun açık vardiyalarına payları oranında kayar ve hesap yeniden yapılır (önce en düşük hacimli vardiya kapanır). Açılmayan vardiyanın verim hedefi, kadrosu ve personel_vardiya kaydı yoktur. Varsayılan verimle Küçük ve Orta\'da Tuzla (TZL) ve Gebze (GBZ) iki vardiya (sabah, akşam), Sincan (SNC) ve Kemalpaşa (KML) yalnız sabah; Büyük\'te Tuzla üç, diğerleri iki vardiya çalışır.',
      'Her toplayıcının bir hız çarpanı vardır (log-normal, ortanca 1). Yeni başlayan ilk 20 iş gününde %70 hızla başlar ve doğrusal olarak alışır.',
      'Bir siparişin satırları aynı toplayıcıya düşer ve arka arkaya toplanır; boş zaman siparişlerin arasına girer.',
      ...GEREKCE_ORTAK.tr,
      'Dönem boyuta bağlıdır: Küçük 1 ay, Orta 3 ay, Büyük 6 ay (günde ~2.600-5.000 satır). Kadro, açık vardiyalar için en yoğun günün hacminden hesaplanır; her gün yalnız hacme yetecek kadar toplayıcı vardiyaya çağrılır. Doğrulama\'daki "Kadro doluluğu" çağrılan toplayıcıların tam dolu bir toplayıcıya (hedefin %85\'i) göre ne kadar çalıştığını gösterir; hedef aralığı %55-85.',
      'Görev süresi: 3600 / (saatlik verim × kişi çarpanı) saniye ortancalı log-normal; fazladan her adet için 4 saniye eklenir.',
      'Toplama hatası olasılığı yeni başlayanlarda 2,5 kat, gece vardiyasında 1,3 kattır. Hataların %80\'i paketleme kontrolünde, %20\'si müşteri şikâyetiyle bulunur.',
      'Personel devir oranı kadar kişi yıl içinde ayrılır ve yerine yenisi alınır; bu yüzden veride her zaman öğrenme dönemindeki kişiler vardır.'
    ],
    en: [
      'Daily pick volume follows the previous day\'s e-commerce demand; it halves on Sundays and drops to a third on the first day of religious holidays.',
      'Shift shares: morning 45%, evening 35%, night 20%. The night shift is 10% slower.',
      'Shifts open by volume: the morning shift is always open. If the average daily volume of a warehouse shift is below 38% of one picker\'s shift capacity (hourly rate × 7.5 net hours), that shift does not open; its volume moves to the open shifts of the same warehouse in proportion to their shares and the check is repeated (the lowest-volume shift closes first). A shift that does not open has no productivity target, no staff and no shift assignments. With the default rate, TZL and GBZ run two shifts (morning, evening) in Small and Medium, SNC and KML only the morning; in Large, TZL runs three shifts and the others two.',
      'Each picker has a speed multiplier (log-normal, median 1). A new starter begins at 70% speed for the first 20 working days and catches up linearly.',
      'All lines of an order go to the same picker and are picked back to back; idle time falls between orders.',
      ...GEREKCE_ORTAK.en,
      'The period depends on the size: Small 1 month, Medium 3 months, Large 6 months (about 2,600-5,000 lines a day). Staffing for the open shifts is sized from the busiest day; each day only as many pickers as the volume needs are called in. "Staff utilisation" under Validation shows how busy the called pickers are compared with a fully loaded picker (85% of target); the target range is 55-85%.',
      'Task time: log-normal with median 3600 / (hourly rate × picker multiplier) seconds; 4 seconds are added for each extra unit.',
      'The probability of a pick error is 2.5 times higher for new starters and 1.3 times higher on the night shift. 80% of errors are found at the packing check, 20% through a customer complaint.',
      'As many staff as the turnover rate leave during the year and are replaced, so the data always contains people in their learning period.'
    ]
  },
  uret
};

const VAR_PAY = [0.45, 0.35, 0.2];
const HATA_TURU = new Weighted(['Yanlış ürün', 'Eksik adet', 'Fazla adet', 'Hasarlı ürün', 'Yanlış lokasyondan alım'], [0.35, 0.3, 0.1, 0.1, 0.15]);
const katW = new Weighted(KATEGORILER.map(k => k.ad), KATEGORILER.map(k => k.pay));
// S64: toplama adedi. Satırların %70'i tek adet; birden çok adetli satırlar azalarak dağılır (2 adet en sık, 12 en çok).
// Eskiden 2-12 arası düz dağılıyordu (12 adet, 2 adet kadar sıktı). ADET_P geometrik kuyruğun parametresidir.
const ADET_TEK = 0.7, ADET_P = 0.4, ADET_MAX = 12;
const adetCek = r => r.chance(ADET_TEK) ? 1 : Math.min(ADET_MAX, 1 + r.geometric(ADET_P));
// Fazla adet süresinin beklenen değeri (sn): satır başına ortalama (adet − 1) × 4 sn. Görev süresinin ortancası bununla kalibre edilir.
const ADET_EK_SN = (() => { let e = 0, kalan = 1; for (let k = 1; k < ADET_MAX - 1; k++) { const p = kalan * ADET_P; e += p * k; kalan -= p; } e += kalan * (ADET_MAX - 1); return (1 - ADET_TEK) * e * 4; })();

// Vardiya açma kuralı (karar 1, 14 Ara). Bir toplayıcının vardiyalık kapasitesi = saatlik verim × 7,5 net saat.
// Bir depo-vardiyaya düşen ortalama günlük hacim bunun VARDIYA_ESIK katının altındaysa vardiya açılmaz.
export const VARDIYA_ESIK = 0.38, NET_SAAT = 7.5;
// Doğrulama'daki kadro doluluğu hedefi: %70 ± göreli %21,4 → %55-85
export const DOLULUK = { hedef: 0.7, tol: 0.15 / 0.7 };
// depolar: dönemde açık depolar; ortGunluk: dönemin ortalama günlük toplama satırı. Dönüş: { depoKodu: [sabah, akşam, gece] }
// payları (toplamı 1; kapalı vardiya 0). Sabah her zaman açık; en düşük hacimli vardiya kapanır, hacmi kalanlara kayar.
export function vardiyaPlani(depolar, ortGunluk, verim, esik = VARDIYA_ESIK) {
  const W = depolar.reduce((a, d) => a + (d.pay || 0.17), 0), sinir = esik * verim * NET_SAAT, plan = {};
  for (const d of depolar) {
    const hacim = ortGunluk * (d.pay || 0.17) / W, acik = [0, 1, 2];
    const paylar = () => { const t = acik.reduce((a, i) => a + VAR_PAY[i], 0); return [0, 1, 2].map(i => acik.includes(i) ? VAR_PAY[i] / t : 0); };
    for (;;) {
      const p = paylar(), zayif = acik.filter(i => i > 0 && hacim * p[i] < sinir).sort((a, b) => p[a] - p[b])[0];
      if (zayif === undefined) break;
      acik.splice(acik.indexOf(zayif), 1);
    }
    plan[d.kod] = paylar();
  }
  return plan;
}

function uret(ctx) {
  const { rng, bas, bit, N, ayar, mevsim, ilerleme } = ctx;
  const T = Object.fromEntries(tanim.tablolar().map(t => [t.ad, t]));
  const r = { per: rng.alt('personel'), mol: rng.alt('mola'), gor: rng.alt('gorev'), hat: rng.alt('hata'), gun: rng.alt('gun') };
  // depolar
  for (const d of DEPOLAR) T.depo.satirlar.push([d.kod, d.ad, d.il, d.alan, d.acilis, d.aktif]);
  const acik = (d, g) => g >= gun(d.acilis) && (!d.kapanis || g <= gun(d.kapanis));
  // günlük hacim: bir gün önceki talebe göre; pazar yarı, bayramın 1. günü üçte bir
  const gunluk = gunlereDagit(r.gun, bas, bit, N, g => {
    const b = gunBilgisi(g); let f = talep(g - 1, mevsim);
    if (b.hg === 6) f *= 0.5; if (b.bayram) f *= 0.5; if (b.resmi) f *= 0.7;
    return f;
  });
  // vardiya planı (karar 1, 14 Ara): vardiya hacme göre açılır. Dönemde açık depolar arasında ortalama günlük hacim
  // depo payına bölünür; sabah her zaman açık. Akşam ve gece açık vardiyaların payıyla (VAR_PAY) paylaştırılır; günlük
  // hacmi bir toplayıcının vardiyalık kapasitesinin (verim × 7,5 net saat) VARDIYA_ESIK katının altında kalan vardiya
  // kapanır, hacmi aynı deponun açık vardiyalarına kayar ve hesap yeniden yapılır (önce en zayıf vardiya kapanır).
  const donemAcik = DEPOLAR.filter(d => gun(d.acilis) <= bit && (!d.kapanis || gun(d.kapanis) >= bas));
  const plan = vardiyaPlani(donemAcik, gunluk.reduce((a, x) => a + x, 0) / gunluk.length, ayar.verim);
  // hedefler (depo × açık vardiya); gece biraz düşük, yeni depolar biraz yüksek (yeni raf düzeni).
  // Kapanmış depoya (HDK) ve açılmayan vardiyaya hedef yazılmaz.
  let hid = 0; const hedef = {};
  for (const d of DEPOLAR.filter(x => plan[x.kod])) VARDIYALAR.forEach((v, vi) => {
    if (!plan[d.kod][vi]) return;
    const h = Math.round(ayar.verim * [1.0, 0.97, 0.9][vi] * (d.kod === 'KML' || d.kod === 'GBZ' ? 1.05 : 1) / 5) * 5;
    hedef[d.kod + v.kod] = h; T.verim_hedefi.satirlar.push([++hid, d.kod, v.kod, h, iso(bas)]);
  });
  // personel havuzları: depo × vardiya; ihtiyaç = günlük satır / (verim × 7 saat × 0,85 doluluk)
  const per = T.personel.satirlar; let pid = 0;
  const havuz = {};
  const kapasite = ayar.verim * 7 * 0.85;
  const yeniPersonel = (d, v, giris, rol = 'Toplayıcı') => {
    const p = kisi(r.per, 0.35), id = ++pid;
    // iGun: çalışılan iş günü (öğrenme eğrisi ve yeni başlayan hata çarpanı buna bakar). Dönem başından önce işe girenin
    // o güne kadarki iş günleri sayılır; yoksa kısa dönemde (1 ay) dönem başı kadrosunun hepsi "yeni başlayan" görünürdü.
    const o = { id, d, v, giris, cikis: null, hiz: rol === 'Toplayıcı' ? r.per.lognormal(1, 0.15) : 0, rol, iGun: giris < bas ? Math.round((bas - giris) * 5 / 7) : 0 };
    per.push([id, `D${String(id).padStart(5, '0')}`, p.ad, p.soyad, d.kod, v.kod, rol, iso(giris), null]);
    return o;
  };
  const maxGunluk = Math.max(...gunluk);
  // kadro hacimden çıkar: dönemde açık depoda yalnız açık vardiyalara toplayıcı ve amir alınır. Dönemden önce kapanmış
  // depo (HDK) eski kadrosunu üç vardiyayla taşır (kapanışta ayrılmış personel; "kapalı depoyu filtrele" alıştırması).
  for (const d of DEPOLAR) VARDIYALAR.forEach((v, vi) => {
    const pay = d.pay || (DEPOLAR.find(x => x.kod === 'TZL').pay * 0.4);
    const vPay = plan[d.kod] ? plan[d.kod][vi] : VAR_PAY[vi];
    if (!vPay) return;
    const ihtiyac = Math.max(1, Math.ceil(maxGunluk * pay * vPay / kapasite * 1.4));
    const list = []; const ilk = Math.max(gun(d.acilis), bas - 2000);
    // 0.5.1: dönemden önce kapanmış depoda (HDK) işe giriş kapanıştan önce olmalı. 0.5.0'a kadar giriş dönem başına
    // kadar çekiliyordu; kapanıştan sonraya düşen (kapanış günü ayrılınca isten_cikis < ise_giris) giriş, rastgele sayı
    // akışı değişmesin diye ek çekiliş yapmadan [ilk, kapanış - 30] aralığına katlanır. Geçerli girişler ve öbür bütün
    // satırlar aynı kalır (International'da aynı kural: depo-intl.js).
    const kap = d.kapanis && gun(d.kapanis) < bas ? gun(d.kapanis) : Infinity;
    const girisDuzelt = x => x < kap ? x : ilk + (x - kap) % Math.max(1, kap - 30 - ilk + 1);
    for (let i = 0; i < ihtiyac + 1; i++) list.push(yeniPersonel(d, v, girisDuzelt(Math.min(bas - 1, ilk + r.per.int(0, Math.max(1, bas - 1 - ilk))))));
    havuz[d.kod + v.kod] = { list, amir: yeniPersonel(d, v, girisDuzelt(Math.min(bas - 1, ilk)), 'Vardiya amiri') };
  });
  const yerlesim = urunYerlesimi(rng.alt('urun'), DEPOLAR, KATEGORILER);
  // HDK kapanınca personelin işten çıkışı
  const gor = T.toplama_gorevi.satirlar, pv = T.personel_vardiya.satirlar, hat = T.toplama_hatasi.satirlar;
  let gid = 0, aid = 0, hid2 = 0, sipNo = 0, topSaat = 0;
  const devirGunluk = ayar.devir / 100 / 365;
  for (let di = 0; di < gunluk.length; di++) {
    const g = bas + di, b = gunBilgisi(g);
    const aciklar = DEPOLAR.filter(d => acik(d, g) && d.pay > 0 || (d.kod === 'HDK' && acik(d, g)));
    const toplamPay = aciklar.reduce((a, d) => a + (d.pay || 0.17), 0);
    for (const d of aciklar) VARDIYALAR.forEach((v, vi) => {
      if (!plan[d.kod][vi]) return; // açılmayan vardiya: kadrosu yok, hacmi açık vardiyalarda
      const H = havuz[d.kod + v.kod];
      // devir: ayrılan yerine yeni alım (ayrılış bugün, yeni kişi birkaç gün sonra başlar). 0.5.1: henüz işe başlamamış
      // kişi ayrılırsa ayrılışı işe giriş günüdür (işe başlamadan vazgeçti; hiç görev almaz), ayrılış girişten önce
      // yazılmaz. Depo dönem içinde kapanıyorsa kapanıştan sonra alım yapılmaz (International'daki kural).
      const kapanis = d.kapanis ? gun(d.kapanis) : Infinity;
      for (const p of H.list) if (!p.cikis && r.per.chance(devirGunluk)) { p.cikis = Math.max(g, p.giris); per[p.id - 1][8] = iso(p.cikis); const gy = g + r.per.int(3, 15); if (gy < kapanis) H.list.push(yeniPersonel(d, v, gy)); }
      let n = Math.round(gunluk[di] * (d.pay || 0.17) / toplamPay * plan[d.kod][vi]);
      if (!n) return;
      const calisan = H.list.filter(p => !p.cikis || p.cikis > g).filter(p => p.giris <= g);
      if (!calisan.length) return;
      // kişi kapasitesi: vardiyaya sığacak beklenen görev sayısı (hız, vardiya ve öğrenme eğrisine göre)
      const vBas = v.bas, vSure = 8 * 3600 - 1800; // 30 dk yemek molası (net 7,5 saat; çay molaları bunun içinde)
      const hizOf = p => ayar.verim * p.hiz * VARDIYALAR[vi].verim * (p.iGun < 20 ? 0.7 + 0.3 * p.iGun / 20 : 1);
      const kapOf = p => Math.max(1, Math.floor(vSure * 0.9 / ((3600 / ayar.verim) * (ayar.verim / hizOf(p)) + 1)));
      const sira = r.gor.shuffle(calisan.slice()), bugun = []; let kap = 0;
      for (const p of sira) { if (kap >= n) break; bugun.push(p); kap += kapOf(p); }
      if (kap < n) n = kap; // havuz yetmiyorsa hacim kapasiteye iner (fazla mesai yok)
      for (const p of [H.amir, ...bugun]) pv.push([++aid, iso(g), d.kod, v.kod, p.id]);
      topSaat += bugun.length * vSure / 3600; // toplayıcı-saat: vardiyaya çağrılan toplayıcının net vardiya süresi
      let kalan = n, kalanKap = kap;
      bugun.forEach(p => {
        const kp = kapOf(p), pay = Math.min(kalan, Math.round(kalan * kp / Math.max(1, kalanKap)));
        kalan -= pay; kalanKap -= kp;
        const hiz = hizOf(p); p.iGun++;
        const sureler = []; let top = 0;
        // ortanca süre: hedef verimde ortalama satır süresi (3600/verim) tutsun diye log-normal ortalama farkı (×1,063)
        // ve fazla adet süresi (ADET_EK_SN, ~3 sn) düşülür; kişi, vardiya ve öğrenme çarpanları bunun üstüne gelir
        const ortanca = Math.max(6, (3600 / ayar.verim - ADET_EK_SN) / 1.063) * (ayar.verim / hiz);
        for (let j = 0; j < pay; j++) { const adet = adetCek(r.gor); const sn = Math.max(6, Math.round(r.gor.lognormal(ortanca, 0.35) + (adet - 1) * 4)); sureler.push([sn, adet]); top += sn; }
        // satırlar siparişlere bölünür (ortalama ~2,9 satır); bir siparişin satırları aynı toplayıcıda ve arka arkaya.
        // Sipariş içinde satırlar arası yürüme 5-40 sn; kalan boş zaman yalnız siparişlerin arasına (ve vardiya sonuna)
        // rastgele paylaştırılır, toplam vardiya süresini aşmaz.
        const yeniSip = sureler.map((_, j) => j === 0 || r.gor.chance(0.35));
        const mola = molalar(r.mol), yurume = yurumeSigdir(sureler.map((_, j) => yeniSip[j] ? 0 : r.gor.int(5, 40)), vSure - cayToplam(mola) - top);
        const bos = Math.max(0, vSure - cayToplam(mola) - top - yurume.reduce((x, y) => x + y, 0)), ag = sureler.map((_, j) => yeniSip[j] ? r.gor.exp(1) : 0); ag.push(r.gor.exp(1));
        const agT = ag.reduce((x, y) => x + y, 0);
        let t = vBas, sip = null, sipBas = 0;
        for (let j = 0; j < sureler.length; j++) {
          const [sn, adet] = sureler[j];
          t += Math.round(bos * ag[j] / agT) + yurume[j];
          if (yeniSip[j]) {
            while (mola.length && t - vBas >= mola[0].an) t += mola.shift().sn; // eldeki sipariş bitti, molaya çıkar
            let son = j + 1; while (son < sureler.length && !yeniSip[son]) son++;
            sip = siparisUrunleri(r.gor, yerlesim, d.kod, katW, son - j); sipBas = j;
          }
          if (t >= vBas + 8 * 3600) break; // vardiya bittikten sonra görev başlamaz
          if (vi === 1 && t + sn > 86399) break; // akşam vardiyası gece yarısını geçmez
          const id = ++gid, iptal = r.gor.chance(0.012), eksik = !iptal && r.gor.chance(0.005);
          const { u, a } = sip[j - sipBas], lok = `K${String(a[0]).padStart(2, '0')}-R${String(a[1]).padStart(2, '0')}-S${a[2]}`;
          if (yeniSip[j]) sipNo++;
          // S65: sipariş numarası e-ticaret senaryosuyla aynı biçimde (SP2026-0000001). Senaryolar ayrı üretilir; numaralar
          // birbirine bağlanmaz (sözlükte yazılı).
          gor.push([id, d.kod, v.kod, p.id, `SP${iso(g).slice(0, 4)}-${String(sipNo).padStart(7, '0')}`, u.kategori, lok, adet, isoZaman(g, t), iptal ? null : isoZaman(g, t + sn), iptal ? 'IPTAL' : eksik ? 'EKSIK' : 'TAMAMLANDI', u.kod]);
          if (!iptal) {
            const pHata = ayar.hata / 1000 * (p.iGun <= 20 ? 2.5 : 1) * (vi === 2 ? 1.3 : 1);
            if (r.hat.chance(pHata)) {
              const sikayet = r.hat.chance(0.2);
              const kz = sikayet ? isoZaman(g + r.hat.int(2, 10), r.hat.int(9 * 3600, 18 * 3600)) : isoZaman(g, Math.min(86399, t + sn + r.hat.int(300, 5400)));
              if (kz.slice(0, 10) <= iso(bit)) hat.push([++hid2, id, d.kod, p.id, kz, HATA_TURU.pick(r.hat), sikayet ? 'Müşteri şikâyeti' : 'Paketleme kontrolü']);
            }
          }
          t += sn;
        }
      });
    });
    if (ilerleme && di % 30 === 0) ilerleme(di / gunluk.length);
  }
  // kapanan depo personeli kapanış günü ayrılır
  for (const d of DEPOLAR.filter(x => x.kapanis)) VARDIYALAR.forEach(v => { const H = havuz[d.kod + v.kod]; if (H) for (const p of [...H.list, H.amir]) if (!p.cikis && gun(d.kapanis) <= bit) { p.cikis = gun(d.kapanis); per[p.id - 1][8] = d.kapanis; } });
  const tamam = gor.filter(x => x[10] !== 'IPTAL');
  // vardiya karması: vardiya açma kuralı payları değiştirdiği için hedef sabit paylarla (VAR_PAY) değil, yapılan satırların
  // vardiyalara gerçek dağılımıyla ağırlıklandırılır
  const vSay = [0, 0, 0]; for (const x of tamam) vSay[VARDIYALAR.findIndex(v => v.kod === x[2])]++;
  const agirlikliVerim = ayar.verim * vSay.reduce((a, n, i) => a + n * VARDIYALAR[i].verim, 0) / Math.max(1, tamam.length);
  // kadro doluluğu (S16, karar 1): yapılan satır / toplayıcı-saat, tam dolu toplayıcıya (hedefin %85'i) oranla
  const satirSaat = tamam.length / Math.max(1, topSaat), tamDolu = agirlikliVerim * 0.85, doluluk = satirSaat / tamDolu;
  const yuzdeYaz = (x, dil) => !Number.isFinite(x) ? '—' : dil === 'en' ? `${Math.round(x * 100)}%` : `%${Math.round(x * 100)}`;
  const acikVardiya = Object.entries(plan).filter(([, p]) => p.some(Boolean)).map(([k, p]) => `${k} ${p.filter(Boolean).length}`).join(', ');
  const hedefler = [
    { ad: { tr: 'Toplama satırı sayısı', en: 'Pick lines' }, hedef: N, gercek: gor.length, tur: 'sayi', tol: 0.05 },
    { ad: { tr: 'Saatlik toplama (yapılan satır / görev süresi)', en: 'Picks per busy hour' }, hedef: Math.round(agirlikliVerim * 10) / 10, gercek: tamam.length / Math.max(1, tamam.reduce((a, x) => a + (Date.parse(x[9].replace(' ', 'T') + 'Z') - Date.parse(x[8].replace(' ', 'T') + 'Z')) / 3600000, 0)), tur: 'sayi', tol: 0.15, not: { tr: 'Hedef, ayardaki verimin yapılan satırların vardiya karmasıyla ağırlıklandırılmış hâlidir; öğrenme dönemindeki personel ortalamayı biraz daha aşağı çeker', en: 'Target is the setting weighted by the shift mix of picked lines; staff in their learning period pull the average slightly lower' } },
    { ad: { tr: 'Kadro doluluğu', en: 'Staff utilisation' }, hedef: DOLULUK.hedef, gercek: tamam.length ? doluluk : null, tur: 'oran', tol: DOLULUK.tol, not: {
      tr: `Hedef aralığı ${yuzdeYaz(DOLULUK.hedef * (1 - DOLULUK.tol), 'tr')}–${Math.round(DOLULUK.hedef * (1 + DOLULUK.tol) * 100)}. Vardiyaya çağrılan toplayıcıların net 7,5 saatinde ${satirSaat.toLocaleString('tr-TR', { maximumFractionDigits: 1 })} satır/saat; tam dolu bir toplayıcı ≈ ${tamDolu.toLocaleString('tr-TR', { maximumFractionDigits: 1 })} satır/saat (hedefin %85'i), yani doluluk ${yuzdeYaz(doluluk, 'tr')}. Vardiya hacme göre açılır (sabah her zaman; günlük hacmi bir toplayıcının vardiyalık kapasitesinin ${yuzdeYaz(VARDIYA_ESIK, 'tr')}'inin altındaki vardiya açılmaz). Açık vardiya sayısı: ${acikVardiya}.${doluluk < DOLULUK.hedef * (1 - DOLULUK.tol) ? ' Hacim bu boyutta ve dönemde bir toplayıcıyı doldurmaya yetmiyor (açık her vardiyada en az bir toplayıcı çalışır).' : ''}`,
      en: `Target range ${yuzdeYaz(DOLULUK.hedef * (1 - DOLULUK.tol), 'en').replace('%', '')}–${yuzdeYaz(DOLULUK.hedef * (1 + DOLULUK.tol), 'en')}. Pickers called to a shift did ${satirSaat.toLocaleString('en-US', { maximumFractionDigits: 1 })} lines per net hour (7.5 h); a fully loaded picker ≈ ${tamDolu.toLocaleString('en-US', { maximumFractionDigits: 1 })} lines/hour (85% of target), so utilisation is ${yuzdeYaz(doluluk, 'en')}. Shifts open by volume (morning always; a shift whose daily volume is below ${yuzdeYaz(VARDIYA_ESIK, 'en')} of one picker's shift capacity does not open). Open shifts: ${acikVardiya}.${doluluk < DOLULUK.hedef * (1 - DOLULUK.tol) ? ' At this size and period the volume is too small to keep one picker busy (every open shift has at least one picker).' : ''}`
    } },
    { ad: { tr: 'Toplama hata oranı', en: 'Pick error rate' }, hedef: ayar.hata / 1000, gercek: hat.length / Math.max(1, tamam.length), tur: 'binde', tol: 0.35, not: { tr: 'Yeni başlayan ve gece çarpanları oranı hedefin üstüne çıkarır', en: 'New-starter and night multipliers push the rate above target' } }
  ];
  return { tablolar: Object.values(T), hedefler };
}

export function kontroller(T) {
  const out = []; const say = (ad, f) => { let n = 0; f(() => n++); out.push({ ad, ihlal: n }); };
  const per = new Map(T.personel.satirlar.map(r => [r[0], r]));
  const gor = new Map(T.toplama_gorevi.satirlar.map(r => [r[0], r]));
  say({ tr: 'Görev bitişi başlangıçtan önce', en: 'Task finished before it started' }, inc => { for (const r of T.toplama_gorevi.satirlar) if (r[9] && r[9] < r[8]) inc(); });
  // 0.5.1: personel tarihleri (International'daki kontrolün Türkiye karşılığı; kapanış tarihi depo tablosunda yok, sözlükten)
  say({ tr: 'Personelin ayrılışı işe girişinden önce', en: 'Staff left before being hired' }, inc => { for (const r of T.personel.satirlar) if (r[8] && r[8] < r[7]) inc(); });
  const kapanis = new Map(DEPOLAR.filter(d => d.kapanis).map(d => [d.kod, d.kapanis]));
  say({ tr: 'Kapalı depoya kapanış günü ya da sonrasında işe giriş, kapanıştan sonra ayrılış', en: 'Hired by a closed warehouse on or after its closing day, or left after it' }, inc => { for (const r of T.personel.satirlar) { const k = kapanis.get(r[4]); if (k && (r[7] >= k || (r[8] && r[8] > k))) inc(); } });
  say({ tr: 'Görev, personelin işe girişinden önce ya da çıkışından sonra', en: 'Task outside staff employment dates' }, inc => { for (const r of T.toplama_gorevi.satirlar) { const p = per.get(r[3]); const d = r[8].slice(0, 10); if (!p || d < p[7] || (p[8] && d > p[8])) inc(); } });
  say({ tr: 'Görev, personelin kendi deposu ve vardiyası dışında', en: 'Task outside the staff member\'s warehouse or shift' }, inc => { for (const r of T.toplama_gorevi.satirlar) { const p = per.get(r[3]); if (!p || p[4] !== r[1] || p[5] !== r[2]) inc(); } });
  say({ tr: 'Hata kaydı görevden önce', en: 'Error recorded before the task' }, inc => { for (const r of T.toplama_hatasi.satirlar) { const g = gor.get(r[1]); if (!g || !g[9] || r[4] < g[9] || g[3] !== r[3]) inc(); } });
  say({ tr: 'Bir siparişin satırları birden çok toplayıcıda ya da depoda', en: 'Lines of one order split across pickers or warehouses' }, inc => {
    const m = new Map(); for (const r of T.toplama_gorevi.satirlar) { const k = r[1] + '|' + r[3]; const o = m.get(r[4]); if (o === undefined) m.set(r[4], k); else if (o !== k && o !== null) { m.set(r[4], null); inc(); } }
  });
  say({ tr: 'Görev günü personel_vardiya kaydı yok', en: 'No shift assignment on task day' }, inc => {
    const k = new Set(T.personel_vardiya.satirlar.map(r => r[1] + '|' + r[4]));
    for (const r of T.toplama_gorevi.satirlar) if (!k.has(r[8].slice(0, 10) + '|' + r[3])) inc();
  });
  // 0.8.0 (SNT-02): ürünün yeri sabit, sipariş rotası koridor sırasında
  yerlesimKontrol(say, T.toplama_gorevi);
  return out;
}
