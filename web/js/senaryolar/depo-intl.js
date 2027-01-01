// Depo operasyonu senaryosu, International bölgesi (0.5.0): Brightfield Home & Living (kurgusal) depolarında toplama satırları.
// Türkiye bölgesindeki depo.js ile aynı iş mantığı (vardiya hacme bağlı, kadro hacimden, öğrenme eğrisi, sipariş satırları tek
// toplayıcıda), ama:
// - beş aktif depo (ABD'de iki, Birleşik Krallık, Almanya, Hollanda'da AB merkezi) ve bir kapalı depo; hacim payı e-ticaretteki
//   ülke payıdır (TLB Hollanda, Fransa ve İspanya siparişlerini toplar),
// - zamanlar deponun yerel saatidir; vardiya saatleri ülkeye göredir (gece vardiyası gece yarısını geçer),
// - deponun ülkesinin ulusal resmî tatilinde depo kapalıdır; Almanya'da pazar da kapalıdır (yasal pazar kuralı),
// - sabit listeler İngilizcedir; görev durumu kod olarak kalır (COMPLETED, SHORT, CANCELLED), anlamı sözlüktedir.
// Türkiye bölgesinin üretimine dokunmaz: ayrı modül, ayrı rastgele akış (uret.js'te 'depo:intl' alt tohumu).
import { Weighted } from '../rng.js';
import { iso, isoZaman, gun, haftaGunu } from '../takvim.js';
import { talepIntl, tatilMi } from '../takvim-intl.js';
import { DEPOLAR_INTL, VARDIYALAR_INTL, VARDIYA_SAAT, PAZAR_KAPALI, GOREV_DURUM, HATA_TURU_INTL, TESPIT_INTL, ROL_INTL, KATEGORILER_INTL, SIRKET } from '../sozluk-intl.js';
import { DEPO_INTL, aciklamaEkle } from './aciklama.js';
import { s, tablo, gunlereDagit } from '../ortak.js';
import { urunYerlesimi, siparisUrunleri, molalar, cayToplam, yurumeSigdir, yerlesimKontrol, YEMEK_DK, GEREKCE_ORTAK } from './depo-ortak.js';
import { vardiyaPlani, VARDIYA_ESIK, NET_SAAT, DOLULUK } from './depo.js';
import { ULKE_FK, ulkeTablo, ulkeDoldur, kisiIntl } from './intl-ortak.js';

const D_FK = { fk: 'depo.depo_kodu', en: 'warehouse_code' };
export const tanim = {
  id: 'depo',
  bolge: 'intl',
  ad: { tr: 'Depo operasyonu', en: 'Warehouse operations' },
  ozet: { tr: 'Ülke, depo, vardiya düzeni, personel, vardiya ataması, toplama görevi, toplama hatası ve verim hedefi', en: 'Countries, warehouses, shift patterns, staff, shift assignments, pick tasks, pick errors and productivity targets' },
  ana: { tablo: 'toplama_gorevi', tr: 'toplama satırı', en: 'pick lines' },
  // boyut, dönem ve en kısa dönem Türkiye bölgesiyle aynı (uret.js hedef sayıyı ve varsayılan dönemi senaryodan okur)
  boyut: { kucuk: 80000, orta: 250000, buyuk: 900000 },
  satirOrani: 1.2,
  donem: ['2026-10-01', '2026-10-31'],
  donemBoyut: { kucuk: ['2026-10-01', '2026-10-31'], orta: ['2026-08-01', '2026-10-31'], buyuk: ['2026-05-01', '2026-10-31'] },
  enKisa: { gun: 7 },
  gunlukEnAz: 3, // depo.js'teki kural
  ayarlar: [
    { id: 'verim', tur: 'sayi', varsayilan: 85, min: 30, max: 200, tr: 'Saatlik toplama, sabah vardiyası deneyimli personel (satır/saat)', en: 'Picks per hour, experienced staff on the morning shift' },
    { id: 'hata', tur: 'binde', varsayilan: 4, min: 0, max: 50, tr: 'Toplama hata oranı (binde)', en: 'Pick error rate (per mille)' },
    { id: 'devir', tur: 'yuzde', varsayilan: 30, min: 0, max: 100, tr: 'Yıllık personel devir oranı', en: 'Yearly staff turnover' }
  ],
  tablolar: () => aciklamaEkle([
    ulkeTablo({ tr: 'Depoların ülkeleri; yerel tarih ve sayı biçimi', en: 'Countries of the warehouses; local date and number format' }),
    tablo('depo', 'warehouse', { tr: 'Depolar; SCS 2024 sonunda kapandı (aktif = 0)', en: 'Warehouses; SCS closed at the end of 2024 (is_active = 0)' }, [s('depo_kodu', 'text', { pk: true, en: 'warehouse_code' }), s('depo_adi', 'text', { en: 'warehouse_name' }), s('ulke_kodu', 'text', ULKE_FK), s('sehir', 'text', { en: 'city' }), s('saat_dilimi', 'text', { en: 'time_zone' }), s('alan_m2', 'int', { en: 'area_m2' }), s('acilis_tarihi', 'date', { en: 'opened_on' }), s('aktif', 'bool', { en: 'is_active' })]),
    tablo('vardiya_tanimi', 'shift_pattern', { tr: 'Açık depolarda açılan vardiyaların yerel saatleri', en: 'Local hours of the shifts that open in each open warehouse' }, [s('vardiya_tanim_id', 'int', { pk: true, en: 'shift_pattern_id' }), s('depo_kodu', 'text', D_FK), s('vardiya', 'text', { en: 'shift' }), s('baslangic_saati', 'text', { en: 'starts_at' }), s('bitis_saati', 'text', { en: 'ends_at' }), s('mola_dakika', 'int', { en: 'break_minutes' })]),
    tablo('personel', 'staff', { tr: 'Depo personeli; toplayıcılar ve vardiya amirleri', en: 'Warehouse staff; pickers and shift supervisors' }, [s('personel_id', 'int', { pk: true, en: 'staff_id' }), s('sicil_no', 'text', { en: 'employee_no' }), s('ad', 'text', { en: 'first_name' }), s('soyad', 'text', { en: 'last_name' }), s('depo_kodu', 'text', D_FK), s('ulke_kodu', 'text', ULKE_FK), s('vardiya', 'text', { en: 'shift' }), s('rol', 'text', { en: 'role' }), s('ise_giris', 'date', { en: 'hired_on' }), s('isten_cikis', 'date', { bos: true, en: 'left_on', sonra: 'ise_giris' })]),
    tablo('personel_vardiya', 'shift_assignment', { tr: 'Kimin hangi iş günü hangi vardiyada çalıştığı; gece vardiyasının iş günü başladığı gündür', en: 'Who worked which shift on which work day; a night shift belongs to the day it starts' }, [s('atama_id', 'int', { pk: true, en: 'assignment_id' }), s('tarih', 'date', { en: 'work_date' }), s('depo_kodu', 'text', D_FK), s('vardiya', 'text', { en: 'shift' }), s('personel_id', 'int', { fk: 'personel.personel_id', en: 'staff_id' })]),
    tablo('toplama_gorevi', 'pick_task', { tr: 'Toplama satırları; bir siparişin satırlarını aynı toplayıcı arka arkaya toplar; iptal edilen görevin bitiş zamanı yoktur; zamanlar deponun yerel saati', en: 'Pick lines; one picker picks all lines of an order back to back; cancelled tasks have no finish time; times are the warehouse\'s local time' }, [s('gorev_id', 'int', { pk: true, en: 'task_id' }), s('depo_kodu', 'text', D_FK), s('ulke_kodu', 'text', ULKE_FK), s('vardiya', 'text', { en: 'shift' }), s('personel_id', 'int', { fk: 'personel.personel_id', en: 'staff_id' }), s('siparis_no', 'text', { en: 'order_no' }), s('urun_kategorisi', 'text', { en: 'product_category' }), s('lokasyon', 'text', { en: 'location' }), s('adet', 'int', { en: 'quantity' }), s('baslangic_zamani', 'datetime', { en: 'started_at' }), s('bitis_zamani', 'datetime', { bos: true, en: 'finished_at', sonra: 'baslangic_zamani' }), s('durum', 'text', { en: 'status' }), s('urun_kodu', 'text', { en: 'sku' })]),
    tablo('toplama_hatasi', 'pick_error', { tr: 'Paketleme kontrolünde ya da müşteri şikâyetiyle tespit edilen toplama hataları', en: 'Pick errors found at packing check or through a customer complaint' }, [s('hata_id', 'int', { pk: true, en: 'error_id' }), s('gorev_id', 'int', { fk: 'toplama_gorevi.gorev_id', en: 'task_id' }), s('depo_kodu', 'text', D_FK), s('ulke_kodu', 'text', ULKE_FK), s('personel_id', 'int', { fk: 'personel.personel_id', en: 'staff_id' }), s('kayit_zamani', 'datetime', { en: 'recorded_at' }), s('hata_turu', 'text', { en: 'error_type' }), s('tespit_yeri', 'text', { en: 'detected_at' })]),
    tablo('verim_hedefi', 'productivity_target', { tr: 'Açık depolarda depo ve vardiya başına saatlik toplama hedefi (satır/saat)', en: 'Hourly pick target per open warehouse and shift (lines per hour)' }, [s('hedef_id', 'int', { pk: true, en: 'target_id' }), s('depo_kodu', 'text', D_FK), s('vardiya', 'text', { en: 'shift' }), s('saatlik_hedef', 'int', { en: 'picks_per_hour' }), s('gecerlilik_baslangic', 'date', { en: 'valid_from' })])
  ], DEPO_INTL),
  gerekce: {
    tr: [
      `${SIRKET} kurgusal bir şirkettir. Beş aktif deposu vardır: ABD'de iki (EDI Edison doğu kıyısı, ONT Ontario batı kıyısı), Birleşik Krallık'ta MKY, Almanya'da BHF ve Hollanda'da AB merkezi TLB (Hollanda, Fransa ve İspanya siparişleri). Hacim payları e-ticaretteki ülke payıdır: EDI %24, ONT %16, MKY %18, BHF %16, TLB %26 (NL %6 + FR %12 + ES %8). Fransa ve İspanya'ya ayrı depo açılmadı: o hacimle tek toplayıcı yarı boş kalırdı. SCS (Secaucus) 2024 sonunda kapandı (aktif = 0; o tarihe kadar hacmin ~%10'u).`,
      'Günlük toplama hacmi bir gün önceki şirket geneli e-ticaret talebini izler (Kasım Black Friday, Aralık Noel öncesi zirve). Deponun ülkesinin ulusal resmî tatilinde depo kapalıdır (şirket politikası; bölgesel tatiller modellenmez). Almanya\'da pazar ve resmî tatilde çalıştırma yasağı (Arbeitszeitgesetz §9) yüzünden BHF pazar günü kapalıdır; diğerlerinde pazar hacmi yarıdır. Kapalı günün hacmi başka depoya kaymaz.',
      'Zamanlar deponun yerel saatidir (saat_dilimi sütunu). Vardiya 8 saat, 30 dakika moladır (net 7,5 saat). Başlangıç saatleri şirketin ülkeye göre vardiya düzenidir: Hollanda 07-15 / 15-23 / 23-07, diğerleri 06-14 / 14-22 / 22-06 (vardiya_tanimi tablosu). Gece vardiyası gece yarısını geçer: gece yarısından sonraki görevin tarihi ertesi gündür, personel_vardiya kaydı vardiyanın başladığı gündür.',
      'Vardiya payları: sabah %45, akşam %35, gece %20; gece vardiyasında hız %10 düşüktür. Vardiya hacme göre açılır (Türkiye bölgesiyle aynı kural): sabah her zaman açıktır; bir depo-vardiyanın açık günlerdeki ortalama hacmi bir toplayıcının vardiyalık kapasitesinin (saatlik verim × 7,5 net saat) %38\'inin altındaysa o vardiya açılmaz, hacmi aynı deponun açık vardiyalarına kayar. Açılmayan vardiyanın verim hedefi, vardiya düzeni, kadrosu ve personel_vardiya kaydı yoktur.',
      'Her toplayıcının bir hız çarpanı vardır (log-normal, ortanca 1). Yeni başlayan ilk 20 iş gününde %70 hızla başlar ve doğrusal olarak alışır. Görev süresi: 3600 / (saatlik verim × kişi çarpanı) saniye ortancalı log-normal; fazladan her adet için 4 saniye eklenir.',
      'Bir siparişin satırları aynı toplayıcıya düşer ve arka arkaya toplanır. Sipariş numarası e-ticaretle aynı biçimdedir (ülke + yıl + sıra, US-2026-0000001); senaryolar ayrı üretildiği için numaralar birbirine bağlanmaz.',
      'Kadro, açık vardiyalar için deponun en yoğun gününün hacminden hesaplanır; her gün yalnız hacme yetecek kadar toplayıcı vardiyaya çağrılır. Doğrulama\'daki "Kadro doluluğu" hedef aralığı %55-85\'tir.',
      'Toplama hatası olasılığı yeni başlayanlarda 2,5 kat, gece vardiyasında 1,3 kattır. Hataların %80\'i paketleme kontrolünde, %20\'si müşteri şikâyetiyle bulunur. Personel devir oranı kadar kişi yıl içinde ayrılır ve yerine yenisi alınır; kapanan depo personeli kapanış günü ayrılır.',
      'Adlar deponun ülkesinin dilindeki sık ad ve soyadlardan ayrı havuzlardan seçilir; sicil numarası şirketin kendi numarasıdır, ulusal kimlik ya da sosyal güvenlik numarası yoktur.',
      ...GEREKCE_ORTAK.tr
    ],
    en: [
      `${SIRKET} is a fictional company. It runs five active warehouses: two in the US (EDI Edison on the east coast, ONT Ontario on the west coast), MKY in the United Kingdom, BHF in Germany and the EU hub TLB in the Netherlands (orders from the Netherlands, France and Spain). Volume shares follow the e-commerce country shares: EDI 24%, ONT 16%, MKY 18%, BHF 16%, TLB 26% (NL 6% + FR 12% + ES 8%). France and Spain have no warehouse of their own: with that volume a single picker would be half idle. SCS (Secaucus) closed at the end of 2024 (is_active = 0; until then about 10% of the volume).`,
      'Daily pick volume follows the previous day\'s company-wide e-commerce demand (Black Friday in November, the pre-Christmas peak in December). On a national public holiday of the warehouse\'s country the warehouse is closed (company policy; regional holidays are not modelled). Because of the ban on Sunday and public holiday work in Germany (Arbeitszeitgesetz s. 9), BHF is closed on Sundays; elsewhere Sunday volume is halved. The volume of a closed day does not move to another warehouse.',
      'Times are the warehouse\'s local time (time_zone column). A shift is 8 hours with a 30-minute break (7.5 net hours). Start times follow the company\'s shift pattern per country: the Netherlands 07-15 / 15-23 / 23-07, the others 06-14 / 14-22 / 22-06 (shift_pattern table). The night shift crosses midnight: tasks after midnight are dated the next day, while the shift_assignment row is on the day the shift starts.',
      'Shift shares: morning 45%, evening 35%, night 20%; the night shift is 10% slower. Shifts open by volume (the same rule as the Türkiye region): the morning shift is always open; if the average volume of a warehouse shift on open days is below 38% of one picker\'s shift capacity (hourly rate × 7.5 net hours), that shift does not open and its volume moves to the open shifts of the same warehouse. A shift that does not open has no productivity target, no shift pattern row, no staff and no shift assignments.',
      'Each picker has a speed multiplier (log-normal, median 1). A new starter begins at 70% speed for the first 20 working days and catches up linearly. Task time: log-normal with median 3600 / (hourly rate × picker multiplier) seconds; 4 seconds are added for each extra unit.',
      'All lines of an order go to the same picker and are picked back to back. Order numbers use the e-commerce format (country + year + sequence, US-2026-0000001); the scenarios are generated separately, so the numbers do not link.',
      'Staffing for the open shifts is sized from the warehouse\'s busiest day; each day only as many pickers as the volume needs are called in. The target range of "Staff utilisation" under Validation is 55-85%.',
      'The probability of a pick error is 2.5 times higher for new starters and 1.3 times higher on the night shift. 80% of errors are found at the packing check, 20% through a customer complaint. As many staff as the turnover rate leave during the year and are replaced; staff of the closed warehouse leave on the closing day.',
      'Names are picked from separate pools of common first and last names in the language of the warehouse\'s country; the employee number is the company\'s own number, there are no national ID or social security numbers.',
      ...GEREKCE_ORTAK.en
    ]
  },
  uret
};

const VAR_PAY = [0.45, 0.35, 0.2];
const MOLA_DK = YEMEK_DK;
const HATA_TURU = new Weighted(HATA_TURU_INTL.map(x => x[0]), HATA_TURU_INTL.map(x => x[1]));
const katW = new Weighted(KATEGORILER_INTL.map(k => k.ad), KATEGORILER_INTL.map(k => k.pay));
// Toplama adedi Türkiye bölgesiyle aynı dağılım (S64): %70 tek adet, kuyruk geometrik, en çok 12
const ADET_TEK = 0.7, ADET_P = 0.4, ADET_MAX = 12;
const adetCek = r => r.chance(ADET_TEK) ? 1 : Math.min(ADET_MAX, 1 + r.geometric(ADET_P));
const ADET_EK_SN = (() => { let e = 0, kalan = 1; for (let k = 1; k < ADET_MAX - 1; k++) { const p = kalan * ADET_P; e += p * k; kalan -= p; } e += kalan * (ADET_MAX - 1); return (1 - ADET_TEK) * e * 4; })();
// Kapalı depo (SCS) açık olduğu dönemde hacmin bu payını alır
const ESKI_PAY = 0.1;
const payOf = d => d.pay || ESKI_PAY;
const saat = h => `${String(h % 24).padStart(2, '0')}:00`;
// Depo o gün açık mı ve hacim çarpanı: kuruluş/kapanış, ülkenin resmî tatili (kapalı), pazar (DE, FR kapalı; diğerleri yarı)
export function depoCarpan(d, g) {
  if (g < gun(d.acilis) || (d.kapanis && g > gun(d.kapanis))) return 0;
  if (tatilMi(d.ulke, g)) return 0;
  if (haftaGunu(g) === 6) return PAZAR_KAPALI[d.ulke] ? 0 : 0.5;
  return 1;
}
// Görevin iş günü: gece vardiyasında gece yarısından sonraki görev önceki güne aittir
export const isGunuOf = (vardiya, zaman) => vardiya === VARDIYALAR_INTL[2].kod && +zaman.slice(11, 13) < 12 ? iso(gun(zaman.slice(0, 10)) - 1) : zaman.slice(0, 10);

function uret(ctx) {
  const { rng, bas, bit, N, ayar, mevsim, ilerleme } = ctx;
  const T = Object.fromEntries(tanim.tablolar().map(t => [t.ad, t]));
  const r = { per: rng.alt('personel'), mol: rng.alt('mola'), gor: rng.alt('gorev'), hat: rng.alt('hata'), gun: rng.alt('gun') };
  ulkeDoldur(T);
  for (const d of DEPOLAR_INTL) T.depo.satirlar.push([d.kod, d.ad, d.ulke, d.sehir, d.tz, d.alan, d.acilis, d.aktif]);
  // günlük hacim: bir gün önceki talep × o gün açık depoların payları (kapalı depo hacmi kaybolur, başka depoya kaymaz)
  const gunAg = g => DEPOLAR_INTL.reduce((a, d) => a + payOf(d) * depoCarpan(d, g), 0);
  const gunluk = gunlereDagit(r.gun, bas, bit, N, g => talepIntl(g - 1, mevsim) * gunAg(g));
  // her depo için günlük beklenen hacim, açık günlerdeki ortalaması ve en yoğun günü
  const donemDepo = DEPOLAR_INTL.filter(d => gun(d.acilis) <= bit && (!d.kapanis || gun(d.kapanis) >= bas));
  const dHacim = {};
  for (const d of donemDepo) {
    let top = 0, acikGun = 0, max = 0;
    for (let di = 0; di < gunluk.length; di++) { const g = bas + di, w = gunAg(g); if (!w) continue; const c = depoCarpan(d, g); if (!c) continue; const x = gunluk[di] * payOf(d) * c / w; top += x; acikGun++; if (x > max) max = x; }
    dHacim[d.kod] = { ort: acikGun ? top / acikGun : 0, max };
  }
  // vardiya planı: Türkiye bölgesiyle aynı kural (vardiyaPlani). Pay yerine deponun açık günlerdeki ortalama hacmi verilir.
  const plan = vardiyaPlani(donemDepo.map(d => ({ kod: d.kod, pay: Math.max(1e-9, dHacim[d.kod].ort) })), donemDepo.reduce((a, d) => a + Math.max(1e-9, dHacim[d.kod].ort), 0), ayar.verim);
  let hid = 0, vtid = 0; const VAR = VARDIYALAR_INTL;
  for (const d of DEPOLAR_INTL.filter(x => plan[x.kod])) VAR.forEach((v, vi) => {
    if (!plan[d.kod][vi]) return;
    const bh = VARDIYA_SAAT[d.ulke][vi];
    T.vardiya_tanimi.satirlar.push([++vtid, d.kod, v.kod, saat(bh), saat(bh + 8), MOLA_DK]);
    // gece düşük; 2021 ve sonrasında açılan depolar (yeni raf düzeni) biraz yüksek
    const h = Math.round(ayar.verim * [1.0, 0.97, 0.9][vi] * (d.acilis >= '2021-01-01' ? 1.05 : 1) / 5) * 5;
    T.verim_hedefi.satirlar.push([++hid, d.kod, v.kod, h, iso(Math.max(bas, gun(d.acilis)))]);
  });
  const per = T.personel.satirlar; let pid = 0;
  const havuz = {};
  const kapasite = ayar.verim * 7 * 0.85;
  const yeniPersonel = (d, v, giris, rol = ROL_INTL.toplayici) => {
    const p = kisiIntl(r.per, d.ulke, 0.35), id = ++pid;
    const o = { id, d, v, giris, cikis: null, hiz: rol === ROL_INTL.toplayici ? r.per.lognormal(1, 0.15) : 0, rol, iGun: giris < bas ? Math.round((bas - giris) * 5 / 7) : 0 };
    per.push([id, `W${String(id).padStart(5, '0')}`, p.ad, p.soyad, d.kod, d.ulke, v.kod, rol, iso(giris), null]);
    return o;
  };
  // işe giriş: dönem başından önce (depo açıldıktan sonra); dönem içinde açılan depoda açılıştan 1-30 gün önce
  const girisCek = d => { const ac = gun(d.acilis); if (ac >= bas) return ac - r.per.int(1, 30); const ilk = Math.max(ac, bas - 2000); return ilk + r.per.int(0, Math.max(0, bas - 1 - ilk)); };
  for (const d of DEPOLAR_INTL) VAR.forEach((v, vi) => {
    if (plan[d.kod]) {
      const vPay = plan[d.kod][vi]; if (!vPay) return;
      const ihtiyac = Math.max(1, Math.ceil(dHacim[d.kod].max * vPay / kapasite * 1.4));
      const list = []; for (let i = 0; i < ihtiyac + 1; i++) list.push(yeniPersonel(d, v, girisCek(d)));
      havuz[d.kod + vi] = { list, amir: yeniPersonel(d, v, girisCek(d), ROL_INTL.amir) };
    } else if (d.kapanis && gun(d.kapanis) < bas) {
      // dönemden önce kapanmış depo: eski kadro üç vardiyayla, kapanıştan önce işe girmiş, kapanış günü ayrılmış
      const kap = gun(d.kapanis), ilk = Math.max(gun(d.acilis), kap - 2000), n = [3, 2, 1][vi];
      const list = []; for (let i = 0; i < n; i++) list.push(yeniPersonel(d, v, ilk + r.per.int(0, Math.max(0, kap - 30 - ilk))));
      havuz[d.kod + vi] = { list, amir: yeniPersonel(d, v, ilk + r.per.int(0, Math.max(0, kap - 30 - ilk)), ROL_INTL.amir) };
    }
  });
  const yerlesim = urunYerlesimi(rng.alt('urun'), DEPOLAR_INTL, KATEGORILER_INTL);
  const gor = T.toplama_gorevi.satirlar, pv = T.personel_vardiya.satirlar, hat = T.toplama_hatasi.satirlar;
  let gid = 0, aid = 0, hid2 = 0, sipNo = 0, topSaat = 0;
  const devirGunluk = ayar.devir / 100 / 365;
  const isoBit = iso(bit);
  for (let di = 0; di < gunluk.length; di++) {
    const g = bas + di, w = gunAg(g);
    for (const d of donemDepo) {
      const c = depoCarpan(d, g); if (!c || !w) continue;
      const kapanis = d.kapanis ? gun(d.kapanis) : Infinity;
      VAR.forEach((v, vi) => {
        if (!plan[d.kod][vi]) return;
        const H = havuz[d.kod + vi];
        // devir: ayrılan yerine yeni alım (birkaç gün sonra başlar); depo kapanacaksa kapanıştan sonra alım yapılmaz.
        // 0.5.1: henüz işe başlamamış kişi ayrılırsa ayrılışı işe giriş günüdür (Türkiye'yle aynı; ayrılış girişten önce yazılmaz)
        for (const p of H.list) if (!p.cikis && r.per.chance(devirGunluk)) { p.cikis = Math.max(g, p.giris); per[p.id - 1][9] = iso(p.cikis); const gy = g + r.per.int(3, 15); if (gy <= kapanis) H.list.push(yeniPersonel(d, v, gy)); }
        let n = Math.round(gunluk[di] * payOf(d) * c / w * plan[d.kod][vi]);
        if (!n) return;
        const calisan = H.list.filter(p => (!p.cikis || p.cikis > g) && p.giris <= g);
        if (!calisan.length) return;
        const vBas = VARDIYA_SAAT[d.ulke][vi] * 3600, vSure = 8 * 3600 - MOLA_DK * 60;
        const hizOf = p => ayar.verim * p.hiz * VAR[vi].verim * (p.iGun < 20 ? 0.7 + 0.3 * p.iGun / 20 : 1);
        const kapOf = p => Math.max(1, Math.floor(vSure * 0.9 / ((3600 / ayar.verim) * (ayar.verim / hizOf(p)) + 1)));
        const sira = r.gor.shuffle(calisan.slice()), bugun = []; let kap = 0;
        for (const p of sira) { if (kap >= n) break; bugun.push(p); kap += kapOf(p); }
        if (kap < n) n = kap;
        for (const p of [H.amir, ...bugun]) pv.push([++aid, iso(g), d.kod, v.kod, p.id]);
        topSaat += bugun.length * vSure / 3600;
        let kalan = n, kalanKap = kap;
        bugun.forEach(p => {
          const kp = kapOf(p), pay = Math.min(kalan, Math.round(kalan * kp / Math.max(1, kalanKap)));
          kalan -= pay; kalanKap -= kp;
          const hiz = hizOf(p); p.iGun++;
          const sureler = []; let top = 0;
          const ortanca = Math.max(6, (3600 / ayar.verim - ADET_EK_SN) / 1.063) * (ayar.verim / hiz);
          for (let j = 0; j < pay; j++) { const adet = adetCek(r.gor); const sn = Math.max(6, Math.round(r.gor.lognormal(ortanca, 0.35) + (adet - 1) * 4)); sureler.push([sn, adet]); top += sn; }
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
            if (t >= vBas + 8 * 3600) break; // vardiya bittikten sonra görev başlamaz (süreler beklenenden uzun sürdüyse kalan satır yapılmaz)
            if (g === bit && t + sn >= 86400) break; // dönemin son günü gece yarısını geçen görev dönem dışında kalır
            const id = ++gid, iptal = r.gor.chance(0.012), eksik = !iptal && r.gor.chance(0.005);
            const { u, a } = sip[j - sipBas], lok = `A${String(a[0]).padStart(2, '0')}-R${String(a[1]).padStart(2, '0')}-L${a[2]}`;
            if (yeniSip[j]) sipNo++;
            const bz = isoZaman(g, t);
            gor.push([id, d.kod, d.ulke, v.kod, p.id, `${d.ulke}-${bz.slice(0, 4)}-${String(sipNo).padStart(7, '0')}`, u.kategori, lok, adet, bz, iptal ? null : isoZaman(g, t + sn), iptal ? GOREV_DURUM.iptal : eksik ? GOREV_DURUM.eksik : GOREV_DURUM.tamam, u.kod]);
            if (!iptal) {
              const pHata = ayar.hata / 1000 * (p.iGun <= 20 ? 2.5 : 1) * (vi === 2 ? 1.3 : 1);
              if (r.hat.chance(pHata)) {
                const sikayet = r.hat.chance(0.2);
                const kz = sikayet ? isoZaman(g + r.hat.int(2, 10), r.hat.int(9 * 3600, 18 * 3600)) : isoZaman(g, t + sn + r.hat.int(300, 5400));
                if (kz.slice(0, 10) <= isoBit) hat.push([++hid2, id, d.kod, d.ulke, p.id, kz, HATA_TURU.pick(r.hat), sikayet ? TESPIT_INTL.sikayet : TESPIT_INTL.paket]);
              }
            }
            t += sn;
          }
        });
      });
    }
    if (ilerleme && di % 30 === 0) ilerleme(di / gunluk.length);
  }
  // kapanan depo personeli kapanış günü ayrılır (kapanış dönem içindeyse ya da dönemden önceyse)
  for (const d of DEPOLAR_INTL.filter(x => x.kapanis && gun(x.kapanis) <= bit)) VAR.forEach((_, vi) => { const H = havuz[d.kod + vi]; if (H) for (const p of [...H.list, H.amir]) if (!p.cikis || p.cikis > gun(d.kapanis)) { p.cikis = gun(d.kapanis); per[p.id - 1][9] = d.kapanis; } });
  const tamam = gor.filter(x => x[11] !== GOREV_DURUM.iptal);
  const vSay = [0, 0, 0]; for (const x of tamam) vSay[VAR.findIndex(v => v.kod === x[3])]++;
  const agirlikliVerim = ayar.verim * vSay.reduce((a, n, i) => a + n * VAR[i].verim, 0) / Math.max(1, tamam.length);
  const satirSaat = tamam.length / Math.max(1, topSaat), tamDolu = agirlikliVerim * 0.85, doluluk = satirSaat / tamDolu;
  const yz = (x, dil) => !Number.isFinite(x) ? '—' : dil === 'en' ? `${Math.round(x * 100)}%` : `%${Math.round(x * 100)}`;
  const acikVardiya = Object.entries(plan).filter(([, p]) => p.some(Boolean)).map(([k, p]) => `${k} ${p.filter(Boolean).length}`).join(', ');
  const alt = DOLULUK.hedef * (1 - DOLULUK.tol), ust = DOLULUK.hedef * (1 + DOLULUK.tol);
  const hedefler = [
    { ad: { tr: 'Toplama satırı sayısı', en: 'Pick lines' }, hedef: N, gercek: gor.length, tur: 'sayi', tol: 0.05 },
    { ad: { tr: 'Saatlik toplama (yapılan satır / görev süresi)', en: 'Picks per busy hour' }, hedef: Math.round(agirlikliVerim * 10) / 10, gercek: tamam.length / Math.max(1, tamam.reduce((a, x) => a + (Date.parse(x[10].replace(' ', 'T') + 'Z') - Date.parse(x[9].replace(' ', 'T') + 'Z')) / 3600000, 0)), tur: 'sayi', tol: 0.15, not: { tr: 'Hedef, ayardaki verimin yapılan satırların vardiya karmasıyla ağırlıklandırılmış hâlidir; öğrenme dönemindeki personel ortalamayı biraz aşağı çeker', en: 'Target is the setting weighted by the shift mix of picked lines; staff in their learning period pull the average slightly lower' } },
    { ad: { tr: 'Kadro doluluğu', en: 'Staff utilisation' }, hedef: DOLULUK.hedef, gercek: tamam.length ? doluluk : null, tur: 'oran', tol: DOLULUK.tol, not: {
      tr: `Hedef aralığı ${yz(alt, 'tr')}–${Math.round(ust * 100)}. Vardiyaya çağrılan toplayıcıların net ${NET_SAAT.toLocaleString('tr-TR')} saatinde ${satirSaat.toLocaleString('tr-TR', { maximumFractionDigits: 1 })} satır/saat; tam dolu bir toplayıcı ≈ ${tamDolu.toLocaleString('tr-TR', { maximumFractionDigits: 1 })} satır/saat (hedefin %85'i), yani doluluk ${yz(doluluk, 'tr')}. Vardiya hacme göre açılır (sabah her zaman; açık günlerdeki hacmi bir toplayıcının vardiyalık kapasitesinin ${yz(VARDIYA_ESIK, 'tr')}'inin altındaki vardiya açılmaz). Açık vardiya sayısı: ${acikVardiya}.${doluluk < alt ? ' Küçük depolarda hacim bir toplayıcıyı doldurmaya yetmiyor (açık her vardiyada en az bir toplayıcı çalışır).' : ''}`,
      en: `Target range ${Math.round(alt * 100)}–${yz(ust, 'en')}. Pickers called to a shift did ${satirSaat.toLocaleString('en-US', { maximumFractionDigits: 1 })} lines per net hour (${NET_SAAT} h); a fully loaded picker ≈ ${tamDolu.toLocaleString('en-US', { maximumFractionDigits: 1 })} lines/hour (85% of target), so utilisation is ${yz(doluluk, 'en')}. Shifts open by volume (morning always; a shift whose volume on open days is below ${yz(VARDIYA_ESIK, 'en')} of one picker's shift capacity does not open). Open shifts: ${acikVardiya}.${doluluk < alt ? ' In the small warehouses the volume is too small to keep one picker busy (every open shift has at least one picker).' : ''}`
    } },
    { ad: { tr: 'Toplama hata oranı', en: 'Pick error rate' }, hedef: ayar.hata / 1000, gercek: hat.length / Math.max(1, tamam.length), tur: 'binde', tol: 0.35, not: { tr: 'Yeni başlayan ve gece çarpanları oranı hedefin üstüne çıkarır', en: 'New-starter and night multipliers push the rate above target' } }
  ];
  return { tablolar: Object.values(T), hedefler };
}

// Senaryoya özgü bütünlük kontrolleri (temiz veride hepsi 0 olmalı). Sütunlar adla bulunur.
export function kontroller(T) {
  const c = (t, ad) => T[t].sutunlar.findIndex(x => x.ad === ad);
  const G = { depo: c('toplama_gorevi', 'depo_kodu'), ulke: c('toplama_gorevi', 'ulke_kodu'), vardiya: c('toplama_gorevi', 'vardiya'), per: c('toplama_gorevi', 'personel_id'), sip: c('toplama_gorevi', 'siparis_no'), bas: c('toplama_gorevi', 'baslangic_zamani'), bit: c('toplama_gorevi', 'bitis_zamani') };
  const P = { depo: c('personel', 'depo_kodu'), ulke: c('personel', 'ulke_kodu'), vardiya: c('personel', 'vardiya'), giris: c('personel', 'ise_giris'), cikis: c('personel', 'isten_cikis') };
  const H = { gorev: c('toplama_hatasi', 'gorev_id'), per: c('toplama_hatasi', 'personel_id'), zaman: c('toplama_hatasi', 'kayit_zamani') };
  const depo = new Map(T.depo.satirlar.map(r => [r[0], r])), dUlke = c('depo', 'ulke_kodu'), dAcilis = c('depo', 'acilis_tarihi');
  const per = new Map(T.personel.satirlar.map(r => [r[0], r]));
  const gor = new Map(T.toplama_gorevi.satirlar.map(r => [r[0], r]));
  const out = []; const say = (ad, f) => { let n = 0; f(() => n++); out.push({ ad, ihlal: n }); };
  say({ tr: 'Görev bitişi başlangıçtan önce', en: 'Task finished before it started' }, inc => { for (const r of T.toplama_gorevi.satirlar) if (r[G.bit] && r[G.bit] < r[G.bas]) inc(); });
  say({ tr: 'Personelin ayrılışı işe girişinden önce', en: 'Staff left before being hired' }, inc => { for (const r of T.personel.satirlar) if (r[P.cikis] && r[P.cikis] < r[P.giris]) inc(); });
  say({ tr: 'Görev, personelin işe girişinden önce ya da çıkışından sonra', en: 'Task outside staff employment dates' }, inc => { for (const r of T.toplama_gorevi.satirlar) { const p = per.get(r[G.per]); const d = isGunuOf(r[G.vardiya], r[G.bas]); if (!p || d < p[P.giris] || (p[P.cikis] && d > p[P.cikis])) inc(); } });
  say({ tr: 'Görev, personelin kendi deposu ve vardiyası dışında', en: 'Task outside the staff member\'s warehouse or shift' }, inc => { for (const r of T.toplama_gorevi.satirlar) { const p = per.get(r[G.per]); if (!p || p[P.depo] !== r[G.depo] || p[P.vardiya] !== r[G.vardiya]) inc(); } });
  say({ tr: 'Görevin ya da personelin ülkesi deponun ülkesi değil', en: 'Country of the task or staff is not the warehouse\'s country' }, inc => {
    for (const r of T.toplama_gorevi.satirlar) { const d = depo.get(r[G.depo]); if (!d || d[dUlke] !== r[G.ulke]) inc(); }
    for (const r of T.personel.satirlar) { const d = depo.get(r[P.depo]); if (!d || d[dUlke] !== r[P.ulke]) inc(); }
  });
  say({ tr: 'Hata kaydı görevden önce', en: 'Error recorded before the task' }, inc => { for (const r of T.toplama_hatasi.satirlar) { const g = gor.get(r[H.gorev]); if (!g || !g[G.bit] || r[H.zaman] < g[G.bit] || g[G.per] !== r[H.per]) inc(); } });
  say({ tr: 'Bir siparişin satırları birden çok toplayıcıda ya da depoda', en: 'Lines of one order split across pickers or warehouses' }, inc => {
    const m = new Map(); for (const r of T.toplama_gorevi.satirlar) { const k = r[G.depo] + '|' + r[G.per]; const o = m.get(r[G.sip]); if (o === undefined) m.set(r[G.sip], k); else if (o !== k && o !== null) { m.set(r[G.sip], null); inc(); } }
  });
  say({ tr: 'Görevin iş günü personel_vardiya kaydı yok', en: 'No shift assignment on the task\'s work day' }, inc => {
    const k = new Set(T.personel_vardiya.satirlar.map(r => r[1] + '|' + r[4]));
    for (const r of T.toplama_gorevi.satirlar) if (!k.has(isGunuOf(r[G.vardiya], r[G.bas]) + '|' + r[G.per])) inc();
  });
  say({ tr: 'Depo kapalıyken görev (açılıştan önce, resmî tatil, Almanya\'da pazar)', en: 'Task while the warehouse is closed (before opening, public holiday, Sunday in Germany)' }, inc => {
    for (const r of T.toplama_gorevi.satirlar) {
      const d = depo.get(r[G.depo]); if (!d) { inc(); continue; }
      const ig = isGunuOf(r[G.vardiya], r[G.bas]), g = gun(ig), u = d[dUlke];
      if (ig < d[dAcilis] || tatilMi(u, g) || (PAZAR_KAPALI[u] && haftaGunu(g) === 6)) inc();
    }
  });
  // 0.8.0 (SNT-02): ürünün yeri sabit, sipariş rotası koridor sırasında
  yerlesimKontrol(say, T.toplama_gorevi);
  return out;
}
