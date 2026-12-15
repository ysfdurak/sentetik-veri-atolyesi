// İK senaryosu, International bölgesi (0.5.0): Brightfield Home & Living (kurgusal) çalışanları altı ülkede.
// Türkiye bölgesindeki ik.js ile aynı iş mantığı (departman, seviye, devir, yönetici ataması, izin, devamsızlık, performans), ama:
// - Türk İş Kanunu kuralları UYGULANMAZ (md. 53 kıdeme göre 14/20/26 gün, 50 yaş kuralı, hizmet yılı yok).
// - Yıllık izin ülkenin kuralına göre: yasal asgari (DE 20, FR 25, GB 28 = 8 resmî tatil + 20, NL 20, ES 22 iş günü), ABD'de
//   yasal asgari yok, şirket politikası 15 iş günü. Ayrıntı ve dayanak sozluk-intl.js IZIN_KURALI ve izin_kurali tablosunda.
//   İzin yılı takvim yılıdır; yıl içinde giren ya da ayrılan için çalıştığı günlerle orantılıdır.
// - Ücret yıllık brüt, yerel para biriminde (temsilî); yıllık bantlar ülke × pozisyon × yıl; USD karşılığı aylık sabit kurla.
// - İş günü: pazartesi-cuma, ülkenin ulusal resmî tatili sayılmaz.
// Türkiye bölgesinin üretimine dokunmaz: ayrı modül, ayrı rastgele akış (uret.js'te 'ik:intl' alt tohumu).
import { Weighted } from '../rng.js';
import { iso, gun, yil, ay, ayGunu, ayAnahtari } from '../takvim.js';
import { calismaGunuMu, calismaGunuSay, calismaGunuEkle } from '../takvim-intl.js';
import { ULKE, ULKELER, DEPT_INTL, SEVIYE_INTL, UNVAN_DEPO_INTL, ULKE_PAY_DEPO, ULKE_PAY_SATIS, ULKE_PAY_MERKEZ, OFIS_SEHRI, IZIN_KURALI, UCRET_TABAN, AYRILIS_INTL, EGITIM_INTL, IZIN_TUR_INTL, ONAY_INTL, DEVAMSIZLIK_INTL, DEPOLAR_INTL, SIRKET } from '../sozluk-intl.js';
import { IK_INTL, aciklamaEkle } from './aciklama.js';
import { s, tablo } from '../ortak.js';
import { ULKE_FK, ulkeTablo, ulkeDoldur, kurTablo, kurDoldur, usdKarsilik, kisiIntl } from './intl-ortak.js';

const P_FK = { fk: 'personel.personel_id', en: 'employee_id' };
export const tanim = {
  id: 'ik',
  bolge: 'intl',
  ad: { tr: 'İnsan kaynakları', en: 'Human resources' },
  ozet: { tr: 'Ülke, kur, izin kuralı, departman, pozisyon, ücret bandı, çalışan, izin, devamsızlık ve performans', en: 'Countries, exchange rates, leave policies, departments, positions, salary bands, employees, leave, absence and performance' },
  ana: { tablo: 'personel', tr: 'çalışan (dönem başı)', en: 'employees (at start)' },
  // boyut, dönem ve en kısa dönem Türkiye bölgesiyle aynı
  boyut: { kucuk: 150, orta: 1000, buyuk: 5000 },
  satirOrani: 36,
  donem: ['2023-01-01', '2026-10-31'],
  enKisa: { ay: 3 },
  ayarlar: [
    { id: 'devir', tur: 'yuzde', varsayilan: 18, min: 0, max: 80, tr: 'Yıllık çalışan devir oranı', en: 'Yearly employee turnover' },
    // Şirket politikası: her Ocak bütün ülkelerde aynı ortalama zam oranı (kişisel zam bunun %30-170'i, performansa bağlı değil)
    { id: 'zam', tur: 'yuzde', varsayilan: 3.5, min: 0, max: 20, adim: 0.1, tr: 'Ocak ayı yıllık zam (bütün ülkeler, şirket politikası)', en: 'Yearly raise in January (all countries, company policy)' }
  ],
  tablolar: () => aciklamaEkle([
    ulkeTablo({ tr: 'Çalışanların ülkeleri; para birimi ve yerel tarih/sayı biçimi', en: 'Countries of the employees; currency and local date/number format' }),
    kurTablo(),
    tablo('izin_kurali', 'leave_policy', { tr: 'Ülkeye göre yıllık izin kuralı: yasal asgari (5 günlük haftada iş günü), şirketin verdiği kullanılabilir izin ve dayanağı', en: 'Annual leave rule per country: statutory minimum (working days on a five-day week), bookable leave the company gives and its basis' }, [s('ulke_kodu', 'text', { pk: true, fk: 'ulke.ulke_kodu', en: 'country_code' }), s('yasal_asgari_is_gunu', 'int', { bos: true, en: 'statutory_minimum_days' }), s('resmi_tatil_dahil', 'bool', { en: 'includes_public_holidays' }), s('sirket_hakki_is_gunu', 'int', { en: 'bookable_days' }), s('hak_turu', 'text', { en: 'basis_type' }), s('dayanak', 'text', { en: 'legal_basis' })]),
    tablo('departman', 'department', { tr: 'Departmanlar', en: 'Departments' }, [s('departman_id', 'int', { pk: true, en: 'department_id' }), s('departman_adi', 'text', { en: 'department_name' }), s('maliyet_merkezi', 'text', { en: 'cost_center' })]),
    tablo('pozisyon', 'position', { tr: 'Pozisyonlar; ücret bandı ülkeye göre pozisyon_bant tablosunda', en: 'Positions; salary bands per country are in position_band' }, [s('pozisyon_id', 'int', { pk: true, en: 'position_id' }), s('departman_id', 'int', { fk: 'departman.departman_id', en: 'department_id' }), s('unvan', 'text', { en: 'title' }), s('seviye', 'int', { en: 'job_level' })]),
    tablo('pozisyon_bant', 'position_band', { tr: 'Yıllık ücret bantları (yıllık brüt, yerel para birimi), pozisyon × ülke × yıl; her Ocak zammıyla güncellenir. Ücret kendi yılının ve ülkesinin bandıyla karşılaştırılır (pozisyon_id, ulke_kodu ve yil ile JOIN)', en: 'Yearly salary bands (annual gross, local currency) per position × country × year, raised every January. Compare a salary with the band of its own year and country (JOIN on position_id, country_code and year)' }, [s('bant_id', 'int', { pk: true, en: 'band_id' }), s('pozisyon_id', 'int', { fk: 'pozisyon.pozisyon_id', en: 'position_id' }), s('ulke_kodu', 'text', ULKE_FK), s('yil', 'int', { en: 'year' }), s('para_birimi', 'text', { en: 'currency_code' }), s('ucret_alt', 'dec', { en: 'band_min' }), s('ucret_ust', 'dec', { en: 'band_max' })]),
    tablo('personel', 'employee', { tr: 'Çalışanlar; ayrılanların ayrılış tarihi ve nedeni dolu; ücret yıllık brüt, yerel para biriminde', en: 'Employees; leavers have a leaving date and reason; salary is annual gross in local currency' }, [s('personel_id', 'int', { pk: true, en: 'employee_id' }), s('sicil_no', 'text', { en: 'employee_no' }), s('ad', 'text', { en: 'first_name' }), s('soyad', 'text', { en: 'last_name' }), s('cinsiyet', 'text', { en: 'gender' }), s('dogum_tarihi', 'date', { en: 'birth_date' }), s('ise_giris', 'date', { en: 'hired_on' }), s('isten_ayrilis', 'date', { bos: true, en: 'left_on', sonra: 'ise_giris' }), s('ayrilis_nedeni', 'text', { bos: true, en: 'leave_reason' }), s('departman_id', 'int', { fk: 'departman.departman_id', en: 'department_id' }), s('pozisyon_id', 'int', { fk: 'pozisyon.pozisyon_id', en: 'position_id' }), s('yonetici_id', 'int', { bos: true, fk: 'personel.personel_id', en: 'manager_id' }), s('ulke_kodu', 'text', ULKE_FK), s('calisma_sehri', 'text', { en: 'work_city' }), s('egitim_durumu', 'text', { en: 'education' }), s('para_birimi', 'text', { en: 'currency_code' }), s('brut_ucret', 'dec', { en: 'annual_gross_salary' }), s('ucret_tarihi', 'date', { en: 'salary_as_of' }), s('brut_ucret_usd', 'dec', { en: 'annual_gross_salary_usd' })]),
    tablo('izin', 'leave_request', { tr: 'İzinler; iş günü sayısı hafta sonu ve ülkenin resmî tatili düşülerek hesaplanır; bir kişinin izinleri çakışmaz', en: 'Leave; working days exclude weekends and the country\'s public holidays; one person\'s leaves never overlap' }, [s('izin_id', 'int', { pk: true, en: 'leave_id' }), s('personel_id', 'int', P_FK), s('ulke_kodu', 'text', ULKE_FK), s('izin_turu', 'text', { en: 'leave_type' }), s('baslangic', 'date', { en: 'start_date' }), s('bitis', 'date', { en: 'end_date', sonra: 'baslangic' }), s('is_gunu', 'int', { en: 'working_days' }), s('onay_durumu', 'text', { en: 'approval' })]),
    tablo('devamsizlik', 'attendance_issue', { tr: 'Geç gelme ve mazeretsiz devamsızlık kayıtları (onaylı izin günlerinde yok)', en: 'Late arrival and unexcused absence records (none on approved leave days)' }, [s('kayit_id', 'int', { pk: true, en: 'record_id' }), s('personel_id', 'int', P_FK), s('ulke_kodu', 'text', ULKE_FK), s('tarih', 'date', { en: 'issue_date' }), s('tur', 'text', { en: 'type' }), s('sure_dakika', 'int', { en: 'minutes' })]),
    tablo('performans', 'performance_review', { tr: 'Yıllık performans değerlendirmesi (o yıl en az 6 ay çalışanlar)', en: 'Yearly performance review (for people who worked at least 6 months that year)' }, [s('degerlendirme_id', 'int', { pk: true, en: 'review_id' }), s('personel_id', 'int', P_FK), s('donem', 'int', { en: 'year' }), s('puan', 'dec', { en: 'score' }), s('hedef_gerceklesme', 'int', { en: 'goal_attainment_pct' }), s('degerlendiren_id', 'int', { bos: true, fk: 'personel.personel_id', en: 'reviewer_id' })])
  ], IK_INTL),
  gerekce: {
    tr: [
      `${SIRKET} kurgusal bir şirkettir; çalışanları ABD, Birleşik Krallık, Almanya, Fransa, İspanya ve Hollanda'dadır. Depo ve lojistik çalışanları depo senaryosundaki depoların şehirlerinde, satış ve müşteri hizmetleri ülkenin ofis şehrinde (ülke payı e-ticaretteki satış payı), merkez işlevleri (finans, İK, BT, satın alma, pazarlama) New York, Londra ve Amsterdam'da (AB merkezi).`,
      'Türk İş Kanunu kuralları uygulanmaz (kıdeme göre 14/20/26 gün, 50 yaş üstü 20 gün, hizmet yılına göre hak doğması yok). Yıllık izin ülkenin kuralına göredir; yasal asgari 5 günlük çalışma haftasında iş günüdür: Almanya 20 (Bundesurlaubsgesetz §3: 6 günlük haftada 24 gün), Fransa 25 (Code du travail L3141-3: ayda 2,5 gün = yılda 30 jours ouvrables), Hollanda 20 (Burgerlijk Wetboek 7:634: haftalık sürenin 4 katı), İspanya 22 (Estatuto de los Trabajadores md. 38: 30 takvim günü), Birleşik Krallık 28 (Working Time Regulations 1998: 5,6 hafta, üst sınır 28; resmî tatiller buna sayılabilir). ABD federal yasasında ücretli yıllık izin zorunluluğu yoktur; 15 iş günü şirket politikasıdır (eyalet kuralları modellenmez).',
      'Birleşik Krallık\'ta şirket 8 resmî tatili (İngiltere ve Galler) 28 güne sayar: kullanılabilir yıllık izin 20 iş günüdür; izin_kurali tablosunda resmi_tatil_dahil = 1. Diğer ülkelerde resmî tatiller izne eklenir, izinden düşmez. Şirket yasal asgarinin üstüne çıkmaz (ABD hariç); kıdeme göre artış yoktur.',
      'İzin yılı takvim yılıdır. Yıl içinde işe giren ya da ayrılan kişinin hakkı o yıl çalıştığı günlerle orantılıdır (yuvarlanır); dönemin başındaki ya da sonundaki yarım yılda kullanılan izin de görünen kısımla orantılıdır. Devreden izin ve hastalık izninin ülkeye göre ücret kuralları modellenmez. Kullanım çoğunlukla yaz aylarında ve Noel haftasındadır.',
      'İzin ve devamsızlık günleri iş günüdür: hafta sonu ve ülkenin ulusal resmî tatili sayılmaz (bölgesel tatiller ve hafta sonuna denk gelen tatilin kaydırılması modellenmez). Bir kişinin izinleri çakışmaz; onaylı izin gününde geç gelme ya da devamsızlık kaydı olmaz.',
      'Ücret yıllık brüt ve yerel para birimindedir (USD, GBP, EUR); temsilîdir, gerçek piyasa verisi değildir. Ülke tabanları (1. seviye, dönem başı): ABD 50.000 USD, Birleşik Krallık 36.000 GBP, Almanya 44.000 EUR, Fransa 32.000 EUR, İspanya 26.000 EUR, Hollanda 44.000 EUR; seviye çarpanları 1; 1,35; 1,8; 2,6; 4; bant tabanın %85-120\'si. Asgari ücret verisi kaynak olarak kullanılmadı; en düşük bant bilinçli olarak yüksek tutuldu.',
      'Her Ocak bütün ülkelerde aynı ortalama zam oranı uygulanır (şirket politikası, varsayılan %3,5); pozisyon_bant her yılın bandını tutar. Kişisel zam ortalama zammın %30-170\'i arasında dağıldığı için çalışanların bir kısmı o yılın bandının dışında kalır. USD karşılığı = yıllık brüt × ücret tarihinin ayındaki kur (doviz_kuru, kurgusal), sente yuvarlanır; ücret tarihi dönem sonu ya da ayrılış günüdür.',
      'Devir oranı departmana göre değişir: depo ve müşteri hizmetlerinde ortalamanın 1,6 katı, diğerlerinde 0,7 katı. Ayrılanın yerine 2-6 hafta içinde aynı ülkede yeni kişi alınır. Emeklilik 60 yaş ve üstünde, deneme süresinde ayrılış ilk 90 günde; çalışan dönem sonunda en çok 67 yaşındadır.',
      'Adlar ülkenin dilindeki sık ad ve soyadlardan ayrı havuzlardan seçilir; sicil numarası şirketin kendi numarasıdır, ulusal kimlik, vergi ya da sosyal güvenlik numarası yoktur. Performans puanı 1-5 arası, ortalama 3,4 civarında normal dağılır.'
    ],
    en: [
      `${SIRKET} is a fictional company with employees in the US, the United Kingdom, Germany, France, Spain and the Netherlands. Warehouse and logistics staff work in the cities of the warehouses of the warehouse scenario, sales and customer service in the country's office city (country shares follow the sales shares), and head-office functions (finance, HR, IT, procurement, marketing) in New York, London and Amsterdam (EU head office).`,
      'Turkish Labour Law rules do not apply (no 14/20/26 days by seniority, no 20-day minimum over age 50, no entitlement by service year). Annual leave follows the country\'s rule; the statutory minimum is expressed in working days on a five-day week: Germany 20 (Bundesurlaubsgesetz s. 3: 24 days on a six-day week), France 25 (Code du travail L3141-3: 2.5 days a month = 30 jours ouvrables a year), the Netherlands 20 (Burgerlijk Wetboek 7:634: four times the weekly working time), Spain 22 (Estatuto de los Trabajadores art. 38: 30 calendar days), the United Kingdom 28 (Working Time Regulations 1998: 5.6 weeks, capped at 28; bank holidays may count). US federal law does not require paid annual leave; 15 working days is a company policy (state rules are not modelled).',
      'In the United Kingdom the company counts the 8 bank holidays (England and Wales) toward the 28 days: bookable annual leave is 20 working days; includes_public_holidays = 1 in leave_policy. In the other countries public holidays come on top of leave and are not deducted from it. The company does not go above the statutory minimum (except in the US); there is no increase by seniority.',
      'The leave year is the calendar year. Someone hired or leaving during a year gets leave in proportion to the days worked that year (rounded); leave taken in the half-years at the start or end of the period is proportional to the visible part too. Carry-over and country-specific sick pay rules are not modelled. Most leave is taken in summer and in the Christmas week.',
      'Leave and absence days are working days: weekends and the country\'s national public holidays do not count (regional holidays and moving a holiday that falls on a weekend are not modelled). One person\'s leaves never overlap, and there is no late arrival or absence record on an approved leave day.',
      'Salaries are annual gross in local currency (USD, GBP, EUR); they are illustrative, not market data. Country bases (level 1, start of the period): US 50,000 USD, UK 36,000 GBP, Germany 44,000 EUR, France 32,000 EUR, Spain 26,000 EUR, the Netherlands 44,000 EUR; level multipliers 1; 1.35; 1.8; 2.6; 4; the band is 85-120% of the base. No minimum wage data was used as a source; the lowest band was deliberately kept high.',
      'Every January the same average raise is applied in every country (company policy, 3.5% by default); position_band keeps the band of every year. Personal raises spread between 30% and 170% of the average raise, so some employees end up outside that year\'s band. The USD amount = annual gross × the rate of the month of the salary date (exchange_rate, illustrative), rounded to the cent; the salary date is the end of the period or the leaving date.',
      'Turnover depends on the department: 1.6 times the average in warehouse and customer service, 0.7 times elsewhere. Leavers are replaced in the same country within 2-6 weeks. Retirement happens at 60 or over, leaving during probation in the first 90 days; employees are at most 67 at the end of the period.',
      'Names are picked from separate pools of common first and last names in the country\'s language; the employee number is the company\'s own number, there are no national ID, tax or social security numbers. Performance scores range from 1 to 5 and are normally distributed around 3.4.'
    ]
  },
  uret
};

const CARPAN = [1, 1.35, 1.8, 2.6, 4];
const DEPT_NORM = DEPT_INTL.reduce((a, d) => a + d[2] * d[3], 0) / DEPT_INTL.reduce((a, d) => a + d[2], 0);
const EGITIM = new Weighted(EGITIM_INTL.map(x => x[0]), EGITIM_INTL.map(x => x[1]));
const AYRILIS = new Weighted(AYRILIS_INTL.map(x => x[0]), AYRILIS_INTL.map(x => x[1]));
const DIGER_IZIN = new Weighted(IZIN_TUR_INTL.diger.map(x => x[0]), IZIN_TUR_INTL.diger.map(x => x[1]));
const DEPO_DEPT = new Set(['Warehouse Operations', 'Logistics']), MERKEZ = new Set(['Finance', 'Human Resources', 'IT', 'Procurement', 'Marketing']);
// departmanın ülke ağırlıkları
const deptUlke = ad => MERKEZ.has(ad) ? ULKE_PAY_MERKEZ : DEPO_DEPT.has(ad) ? ULKE_PAY_DEPO : ULKE_PAY_SATIS;
const deptUlkeW = DEPT_INTL.map(([ad]) => { const m = deptUlke(ad); return new Weighted(Object.keys(m), Object.values(m)); });
// ülkedeki aktif depo şehirleri (depo hacim payıyla)
const depoSehirW = Object.fromEntries(ULKELER.filter(u => DEPOLAR_INTL.some(d => d.ulke === u.kod && d.pay > 0)).map(u => { const l = DEPOLAR_INTL.filter(d => d.ulke === u.kod && d.pay > 0); return [u.kod, new Weighted(l.map(d => d.sehir), l.map(d => d.pay))]; }));
const yilGun = y => (y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0)) ? 366 : 365;
// Yıllık izin hakkı (iş günü): ülke kuralı × o takvim yılında çalışılan günlerin payı, yuvarlanır. Kontrolde de aynı formül.
export function yillikHak(ulke, y, giris, cikis) {
  const yb = gun(`${y}-01-01`), ys = gun(`${y}-12-31`), a = Math.max(yb, giris), b = Math.min(ys, cikis == null ? ys : cikis);
  if (b < a) return 0;
  return Math.round(IZIN_KURALI[ulke].hak * (b - a + 1) / yilGun(y));
}

function uret(ctx) {
  const { rng, bas, bit, N, ayar, ilerleme } = ctx;
  const T = Object.fromEntries(tanim.tablolar().map(t => [t.ad, t]));
  const r = { yap: rng.alt('yapi'), per: rng.alt('personel'), izn: rng.alt('izin'), dev: rng.alt('devamsizlik'), prf: rng.alt('performans') };
  ulkeDoldur(T); kurDoldur(T, bas, bit);
  for (const u of ULKELER) { const k = IZIN_KURALI[u.kod]; T.izin_kurali.satirlar.push([u.kod, k.yasal, k.resmiDahil, k.hak, k.tur, k.dayanak]); }
  const poz = [];
  DEPT_INTL.forEach(([ad, cc], di) => {
    T.departman.satirlar.push([di + 1, ad, cc]);
    for (const [sv, un] of SEVIYE_INTL) {
      const unvan = ad === 'Warehouse Operations' ? UNVAN_DEPO_INTL[sv] : sv >= 4 ? `${un} - ${ad}` : `${un} (${ad})`;
      const p = { id: poz.length + 1, di, sv, bant: {} };
      // ülke bandı (dönem başı): taban × seviye çarpanı × departman çarpanı; alt %85, üst %120
      for (const u of Object.keys(deptUlke(ad))) {
        const ort = UCRET_TABAN[u] * CARPAN[sv - 1] * (ad === 'IT' ? 1.25 : ad === 'Warehouse Operations' && sv === 1 ? 0.85 : 1);
        p.bant[u] = { alt: Math.round(ort * 0.85), ust: Math.round(ort * 1.2) };
      }
      poz.push(p); T.pozisyon.satirlar.push([p.id, di + 1, unvan, sv]);
    }
  });
  // yıllık bantlar: dönem başı bandı × o yıla kadarki (dönem içindeki) Ocak zamları
  const zamCarpani = g => { let c = 1; for (let y = yil(bas); y <= yil(g); y++) { const o1 = gun(`${y}-01-01`); if (o1 >= bas && o1 <= g) c *= 1 + ayar.zam / 100; } return c; };
  let bid = 0;
  for (const p of poz) for (const u of Object.keys(p.bant)) for (let y = yil(bas); y <= yil(bit); y++) {
    const c = zamCarpani(Math.min(bit, gun(`${y}-12-31`)));
    T.pozisyon_bant.satirlar.push([++bid, p.id, u, y, ULKE[u].para, Math.round(p.bant[u].alt * c / 10) * 10, Math.round(p.bant[u].ust * c / 10) * 10]);
  }
  const deptW = new Weighted(DEPT_INTL.map((_, i) => i), DEPT_INTL.map(d => d[2]));
  const sevW = new Weighted(SEVIYE_INTL.map(x => x[0]), SEVIYE_INTL.map(x => x[2]));
  const per = T.personel.satirlar; const kisiler = [];
  const yeni = (di, sv, giris, ulke) => {
    const dad = DEPT_INTL[di][0], u = ulke || deptUlkeW[di].pick(r.per);
    const p = kisiIntl(r.per, u, dad === 'Warehouse Operations' ? 0.3 : 0.5);
    // dönem sonunda (ya da işe girişte, hangisi sonraysa) 67 yaşını geçmez
    const yasTavan = Math.floor((67 * 365.25 - Math.max(0, bit - giris) - 365) / 365);
    const yas = Math.max(19, Math.min(64, yasTavan, Math.round(r.per.normal(sv >= 4 ? 44 : 34, 9))));
    const dogum = giris - Math.round(yas * 365.25) - r.per.int(0, 364);
    const pz = poz.find(x => x.di === di && x.sv === sv), b = pz.bant[u];
    const o = { id: kisiler.length + 1, di, sv, giris, cikis: null, dogum, poz: pz, ulke: u, ucret: r.per.float(b.alt, b.ust) * zamCarpani(giris), yon: null };
    kisiler.push(o);
    const sehir = DEPO_DEPT.has(dad) ? depoSehirW[u].pick(r.per) : OFIS_SEHRI[u];
    per.push([o.id, `E${String(o.id).padStart(6, '0')}`, p.ad, p.soyad, p.cins, iso(dogum), iso(giris), null, null, di + 1, pz.id, null, u, sehir, sv >= 3 ? (r.per.chance(0.65) ? 'Bachelor\'s degree' : 'Master\'s degree') : EGITIM.pick(r.per), ULKE[u].para, 0, null, 0]);
    return o;
  };
  DEPT_INTL.forEach((_, di) => { yeni(di, 5, bas - r.per.int(800, 5000)); yeni(di, 4, bas - r.per.int(400, 4000)); });
  while (kisiler.length < N) { const di = deptW.index(r.per), sv = Math.min(3, sevW.pick(r.per)); yeni(di, sv, bas - Math.round(r.per.exp(1400)) - 1); }
  const yoneticiAta = o => { const ust = kisiler.filter(x => x.di === o.di && x.sv > o.sv && x !== o && !x.cikis && x.giris <= o.giris + 400).sort((a, b) => a.sv - b.sv); o.yon = ust.length ? (ust.find(x => x.sv === Math.min(5, o.sv + 1)) || ust[0]).id : null; per[o.id - 1][11] = o.yon; };
  kisiler.forEach(yoneticiAta);
  const ort = ayar.devir / 100 / 365;
  for (let g = bas; g <= bit; g++) {
    const aktif = kisiler.filter(x => !x.cikis && x.giris <= g);
    for (const o of aktif) {
      const p = ort * DEPT_INTL[o.di][3] / DEPT_NORM * (o.sv >= 4 ? 0.5 : 1) * (g - o.giris < 120 ? 1.5 : 1);
      if (r.per.chance(p)) {
        o.cikis = g; const yas = (g - o.dogum) / 365.25;
        let neden = AYRILIS.pick(r.per); if (neden === 'Retirement' && yas < 60) neden = 'Resignation'; if (neden === 'Left during probation' && g - o.giris > 90) neden = 'Resignation';
        per[o.id - 1][7] = iso(g); per[o.id - 1][8] = neden;
        const gy = g + r.per.int(14, 42);
        const n = gy <= bit ? yeni(o.di, o.sv, gy, o.ulke) : null;
        if (n) yoneticiAta(n);
        for (const x of kisiler) if (x.yon === o.id && !x.cikis) { x.yon = null; yoneticiAta(x); if (x.yon == null && n && n.sv > x.sv) { x.yon = n.id; per[x.id - 1][11] = n.id; } }
      }
    }
    if (ilerleme && (g - bas) % 60 === 0) ilerleme((g - bas) / (bit - bas + 1) * 0.5);
  }
  // ücret: her Ocak kişisel zam (ortalama zammın %30-170'i); kişinin son ücreti (dönem sonu ya da ayrılış), USD karşılığı
  for (const o of kisiler) {
    const son = o.cikis || bit; let u = o.ucret;
    for (let y = Math.max(yil(o.giris) + 1, yil(bas)); y <= yil(son); y++) { const o1 = gun(`${y}-01-01`); if (o1 > o.giris && o1 >= bas) u *= 1 + ayar.zam / 100 * (0.3 + 1.4 * r.per.next()); }
    const ucret = Math.round(u / 10) * 10, pb = ULKE[o.ulke].para, row = per[o.id - 1];
    row[16] = ucret; row[17] = iso(son); row[18] = usdKarsilik(ucret, pb, ayAnahtari(son));
  }
  let izId = 0, dvId = 0, pfId = 0;
  for (const o of kisiler) {
    const son = o.cikis || bit, u = o.ulke, dolu = new Set(), izinli = new Set();
    const bos = (a, b) => { for (let g = a; g <= b; g++) if (dolu.has(g)) return false; return true; };
    const isle = (a, b, onay) => { for (let g = a; g <= b; g++) { dolu.add(g); if (onay) izinli.add(g); } };
    // yıllık izin: takvim yılı başına, ülke kuralındaki hakkın görünen kısmı kadar (yazın ve Noel haftasında yoğun)
    for (let y = Math.max(yil(o.giris), yil(bas)); y <= yil(son); y++) {
      const vs = Math.max(gun(`${y}-01-01`), o.giris, bas), ve = Math.min(gun(`${y}-12-31`), son);
      if (ve < vs) continue;
      let kalan = Math.round(IZIN_KURALI[u].hak * r.izn.float(0.75, 1) * (ve - vs + 1) / yilGun(y));
      // güvenlik: görünen kısım hiçbir zaman yıllık hakkı aşmaz (formül zaten sağlar; kontrol aynı formülü kullanır)
      kalan = Math.min(kalan, yillikHak(u, y, o.giris, o.cikis));
      let parca = 0;
      while (kalan > 0 && parca < 4) {
        const n = parca === 3 ? kalan : Math.min(kalan, r.izn.pick([2, 3, 5, 5, 7, 10]));
        let basG = null, bitG = null;
        for (let t = 0; t < 8; t++) {
          const aday = r.izn.int(vs, ve);
          if (!calismaGunuMu(u, aday)) continue;
          const a = ay(aday), d = ayGunu(aday);
          if ((a >= 6 && a <= 8) || (a === 12 && d >= 18) || t > 3) {
            const bg = calismaGunuEkle(u, aday, n - 1);
            if (bg <= ve && bos(aday, bg)) { basG = aday; bitG = bg; break; }
          }
        }
        if (basG == null) break;
        const onay = r.izn.chance(0.97);
        T.izin.satirlar.push([++izId, o.id, u, IZIN_TUR_INTL.yillik, iso(basG), iso(bitG), calismaGunuSay(u, basG, bitG), onay ? ONAY_INTL.evet : ONAY_INTL.hayir]);
        isle(basG, bitG, onay);
        kalan -= n; parca++;
      }
    }
    const aySay = Math.max(0, (Math.min(son, bit) - Math.max(o.giris, bas)) / 30.4);
    const adet = r.izn.poisson(aySay * 0.17);
    for (let k = 0; k < adet; k++) {
      const basG = r.izn.int(Math.max(o.giris, bas), Math.min(son, bit)); if (!calismaGunuMu(u, basG)) continue;
      const tur = DIGER_IZIN.pick(r.izn), n = tur === 'Sick leave' ? r.izn.pick([1, 1, 2, 3, 5]) : tur === 'Compassionate leave' ? r.izn.pick([1, 1, 3]) : r.izn.int(5, 20);
      const bitG = calismaGunuEkle(u, basG, n - 1); if (bitG > Math.min(son, bit) || !bos(basG, bitG)) continue;
      T.izin.satirlar.push([++izId, o.id, u, tur, iso(basG), iso(bitG), calismaGunuSay(u, basG, bitG), ONAY_INTL.evet]);
      isle(basG, bitG, true);
    }
    const sik = DEPT_INTL[o.di][3] > 1 ? 0.6 : 0.3;
    const dv = r.dev.poisson(aySay * sik);
    for (let k = 0; k < dv; k++) {
      const g = r.dev.int(Math.max(o.giris, bas), Math.min(son, bit)); if (!calismaGunuMu(u, g) || izinli.has(g)) continue;
      const mazeretsiz = r.dev.chance(0.06);
      T.devamsizlik.satirlar.push([++dvId, o.id, u, iso(g), mazeretsiz ? DEVAMSIZLIK_INTL.yok : DEVAMSIZLIK_INTL.gec, mazeretsiz ? 480 : r.dev.pick([5, 10, 15, 20, 30, 45, 60])]);
    }
    for (let y = yil(bas); y <= yil(bit); y++) {
      const ys = gun(`${y}-12-31`);
      if (ys > bit || o.giris > ys - 182 || (o.cikis && o.cikis < ys)) continue;
      const puan = Math.max(1, Math.min(5, Math.round(r.prf.normal(3.4, 0.6) * 10) / 10));
      const hedef = Math.max(30, Math.min(140, Math.round(52 + 13 * puan + r.prf.normal(0, 6))));
      T.performans.satirlar.push([++pfId, o.id, y, puan, hedef, o.yon]);
    }
    if (ilerleme && o.id % 200 === 0) ilerleme(0.5 + 0.5 * o.id / kisiler.length);
  }
  T.izin.satirlar.sort((a, b) => a[1] - b[1] || (a[4] < b[4] ? -1 : 1)); T.izin.satirlar.forEach((x, i) => x[0] = i + 1);
  T.devamsizlik.satirlar.sort((a, b) => a[1] - b[1] || (a[3] < b[3] ? -1 : 1)); T.devamsizlik.satirlar.forEach((x, i) => x[0] = i + 1);
  const yillik = T.izin.satirlar.filter(x => x[3] === IZIN_TUR_INTL.yillik);
  const donemYil = (bit - bas + 1) / 365.25;
  const ayrilan = per.filter(x => x[7]).length;
  const hedefler = [
    { ad: { tr: 'Dönem başı çalışan sayısı', en: 'Employees at start' }, hedef: N, gercek: kisiler.filter(x => x.giris < bas).length, tur: 'sayi', tol: 0.02 },
    { ad: { tr: 'Yıllık devir oranı', en: 'Yearly turnover' }, hedef: ayar.devir / 100, gercek: ayrilan / Math.max(1, N) / donemYil, tur: 'oran', tol: 0.25, not: { tr: 'Yeni başlayanların ilk 4 ayda ayrılma olasılığı daha yüksek olduğu için oran hedefin biraz üstünde çıkabilir', en: 'New starters are more likely to leave in their first 4 months, so the rate can be slightly above target' } },
    { ad: { tr: 'Ortalama performans puanı', en: 'Average performance score' }, hedef: 3.4, gercek: T.performans.satirlar.reduce((a, x) => a + x[3], 0) / Math.max(1, T.performans.satirlar.length), tur: 'sayi', tol: 0.05 },
    { ad: { tr: 'Yıllık izin kaydı sayısı', en: 'Annual leave records' }, hedef: null, gercek: yillik.length, tur: 'bilgi' }
  ];
  return { tablolar: Object.values(T), hedefler };
}

// Senaryoya özgü bütünlük kontrolleri (temiz veride hepsi 0 olmalı). Sütunlar adla bulunur; izin hakkı izin_kurali tablosundan.
export function kontroller(T) {
  const c = (t, ad) => T[t].sutunlar.findIndex(x => x.ad === ad);
  const P = { giris: c('personel', 'ise_giris'), cikis: c('personel', 'isten_ayrilis'), yon: c('personel', 'yonetici_id'), ulke: c('personel', 'ulke_kodu'), pb: c('personel', 'para_birimi'), ucret: c('personel', 'brut_ucret'), tarih: c('personel', 'ucret_tarihi'), usd: c('personel', 'brut_ucret_usd') };
  const I = { per: c('izin', 'personel_id'), ulke: c('izin', 'ulke_kodu'), tur: c('izin', 'izin_turu'), bas: c('izin', 'baslangic'), bit: c('izin', 'bitis'), gun: c('izin', 'is_gunu'), onay: c('izin', 'onay_durumu') };
  const DV = { per: c('devamsizlik', 'personel_id'), ulke: c('devamsizlik', 'ulke_kodu'), tarih: c('devamsizlik', 'tarih') };
  const per = new Map(T.personel.satirlar.map(r => [r[0], r]));
  const kur = new Map(T.doviz_kuru.satirlar.map(r => [r[1] + '|' + r[2], r[3]]));
  const ulkePara = new Map(T.ulke.satirlar.map(r => [r[0], r[2]]));
  const hak = new Map(T.izin_kurali.satirlar.map(r => [r[0], r[c('izin_kurali', 'sirket_hakki_is_gunu')]]));
  const icinde = (pid, d1, d2) => { const p = per.get(pid); return p && d1 >= p[P.giris] && (!p[P.cikis] || d2 <= p[P.cikis]); };
  const out = []; const say = (ad, f) => { let n = 0; f(() => n++); out.push({ ad, ihlal: n }); };
  say({ tr: 'İzin, işe girişten önce ya da ayrılıştan sonra', en: 'Leave outside employment dates' }, inc => { for (const r of T.izin.satirlar) if (!icinde(r[I.per], r[I.bas], r[I.bit]) || r[I.bit] < r[I.bas]) inc(); });
  say({ tr: 'İzin iş günü sayısı ülkenin takvimiyle tutmuyor', en: 'Leave working days do not match the country\'s calendar' }, inc => { for (const r of T.izin.satirlar) if (calismaGunuSay(r[I.ulke], gun(r[I.bas]), gun(r[I.bit])) !== r[I.gun]) inc(); });
  say({ tr: 'İzin ya da devamsızlık hafta sonunda ya da ülkenin resmî tatilinde başlıyor', en: 'Leave or absence starts on a weekend or the country\'s public holiday' }, inc => {
    for (const r of T.izin.satirlar) if (!calismaGunuMu(r[I.ulke], gun(r[I.bas]))) inc();
    for (const r of T.devamsizlik.satirlar) if (!calismaGunuMu(r[DV.ulke], gun(r[DV.tarih]))) inc();
  });
  say({ tr: 'İzin ya da devamsızlığın ülkesi çalışanın ülkesi değil', en: 'Country of the leave or absence is not the employee\'s country' }, inc => {
    for (const r of T.izin.satirlar) { const p = per.get(r[I.per]); if (!p || p[P.ulke] !== r[I.ulke]) inc(); }
    for (const r of T.devamsizlik.satirlar) { const p = per.get(r[DV.per]); if (!p || p[P.ulke] !== r[DV.ulke]) inc(); }
  });
  say({ tr: 'Yıllık izin kullanımı ülke kuralındaki hakkı aşıyor (takvim yılı)', en: 'Annual leave used exceeds the country\'s entitlement (calendar year)' }, inc => {
    const m = new Map();
    for (const r of T.izin.satirlar) if (r[I.tur] === IZIN_TUR_INTL.yillik && r[I.onay] === ONAY_INTL.evet) { if (r[I.bas].slice(0, 4) !== r[I.bit].slice(0, 4)) { inc(); continue; } const k = r[I.per] + '|' + r[I.bas].slice(0, 4); m.set(k, (m.get(k) || 0) + r[I.gun]); }
    for (const [k, v] of m) {
      const [pid, y] = k.split('|').map(Number), p = per.get(pid), h = hak.get(p[P.ulke]);
      const yb = gun(`${y}-01-01`), ys = gun(`${y}-12-31`), a = Math.max(yb, gun(p[P.giris])), b = Math.min(ys, p[P.cikis] ? gun(p[P.cikis]) : ys);
      if (h == null || v > Math.round(h * (b - a + 1) / yilGun(y))) inc();
    }
  });
  say({ tr: 'Ayrılış tarihi işe girişten önce', en: 'Left before hired' }, inc => { for (const r of T.personel.satirlar) if (r[P.cikis] && r[P.cikis] < r[P.giris]) inc(); });
  say({ tr: 'Aktif çalışanın yöneticisi ayrılmış', en: 'Active employee reports to a manager who has left' }, inc => { for (const r of T.personel.satirlar) { const y = r[P.yon] != null && per.get(r[P.yon]); if (!r[P.cikis] && y && y[P.cikis]) inc(); } });
  say({ tr: 'Kişi kendisinin yöneticisi', en: 'Employee is their own manager' }, inc => { for (const r of T.personel.satirlar) if (r[P.yon] === r[0]) inc(); });
  say({ tr: 'Devamsızlık çalışma dönemi dışında', en: 'Attendance issue outside employment' }, inc => { for (const r of T.devamsizlik.satirlar) if (!icinde(r[DV.per], r[DV.tarih], r[DV.tarih])) inc(); });
  const kisiIzin = new Map(); for (const r of T.izin.satirlar) { if (!kisiIzin.has(r[I.per])) kisiIzin.set(r[I.per], []); kisiIzin.get(r[I.per]).push(r); }
  say({ tr: 'Aynı kişinin izinleri çakışıyor', en: 'Leaves of the same person overlap' }, inc => {
    for (const list of kisiIzin.values()) { const s2 = list.slice().sort((a, b) => a[I.bas] < b[I.bas] ? -1 : a[I.bas] > b[I.bas] ? 1 : 0); for (let i = 1; i < s2.length; i++) if (s2[i][I.bas] <= s2[i - 1][I.bit]) inc(); }
  });
  say({ tr: 'Onaylı izin gününde geç gelme ya da devamsızlık', en: 'Late arrival or absence on an approved leave day' }, inc => {
    for (const r of T.devamsizlik.satirlar) for (const z of kisiIzin.get(r[DV.per]) || []) if (z[I.onay] === ONAY_INTL.evet && r[DV.tarih] >= z[I.bas] && r[DV.tarih] <= z[I.bit]) { inc(); break; }
  });
  say({ tr: 'Para birimi ülkenin para birimi değil', en: 'Currency is not the country\'s currency' }, inc => {
    for (const r of T.personel.satirlar) if (ulkePara.get(r[P.ulke]) !== r[P.pb]) inc();
    const B = T.pozisyon_bant, bu = c('pozisyon_bant', 'ulke_kodu'), bp = c('pozisyon_bant', 'para_birimi');
    for (const r of B.satirlar) if (ulkePara.get(r[bu]) !== r[bp]) inc();
  });
  say({ tr: 'Ücretin USD karşılığı ayın kuruyla tutmuyor', en: 'USD salary does not match local salary × the month\'s rate' }, inc => {
    for (const r of T.personel.satirlar) { const k = kur.get(String(r[P.tarih]).slice(0, 7) + '|' + r[P.pb]); if (k == null || Math.abs(Math.round(Math.round(r[P.ucret] * 100) * k) / 100 - r[P.usd]) > 0.001) inc(); }
  });
  return out;
}
