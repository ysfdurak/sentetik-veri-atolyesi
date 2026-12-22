// İK senaryosu: Yıldız Ev & Yaşam çalışanları, izinler, devamsızlık ve yıllık performans.
// Yıllık izin hakkı İş Kanunu 53. maddeye göre: 1-5 yıl 14, 5-15 yıl 20, 15 yıl ve üstü 26 iş günü;
// 18 yaş altı ve 50 yaş üstü için en az 20 gün. İzin günleri hafta sonu, resmî tatil ve bayram sayılmadan hesaplanır.
// Ücretler temsilîdir: gerçek piyasa verisi değildir, yalnız seviyeler arası oranı göstermek içindir.
import { Weighted } from '../rng.js';
import { gunBilgisi, iso, gun, yil, isGunuSay, isGunuEkle } from '../takvim.js';
import { IK, aciklamaEkle } from './aciklama.js';
import { s, tablo, kisi } from '../ortak.js';
import { ASGARI_BRUT } from '../sozluk.js';

/**
 * Taban ücretin varsayılanı dönemin başladığı yıla bağlıdır: en alt pozisyonun bandı o yılın brüt asgari ücretinin yaklaşık %16 üstünde başlar.
 * Eskiden her dönemde 30.000 TL'ydi; 2023'te en düşük ücretli bile TÜİK'in ortalama brüt ücretinden (23.789 TL, Kasım 2023) fazla kazanıyordu.
 */
export function varsayilanTaban(bas, zam = 35) {
  const y = Math.min(2026, Math.max(2020, +String(bas).slice(0, 4) || 2023)), ocak = /-01-01$/.test(bas) ? 1 + zam / 100 : 1;
  return Math.max(5000, Math.round(ASGARI_BRUT[y] * 1.16 / (0.85 * 0.85 * ocak) / 500) * 500);
}

export const tanim = {
  id: 'ik',
  ad: { tr: 'İnsan kaynakları', en: 'Human resources' },
  ozet: { tr: 'Departman, pozisyon, personel, izin, devamsızlık ve performans', en: 'Departments, positions, employees, leave, absence and performance' },
  ana: { tablo: 'personel', tr: 'çalışan (dönem başı)', en: 'employees (at start)' },
  boyut: { kucuk: 150, orta: 1000, buyuk: 5000 },
  satirOrani: 36, // dönem başı çalışan başına ortalama toplam satır (izin, devamsızlık, performans dahil)
  donem: ['2023-01-01', '2026-10-31'],
  enKisa: { ay: 3 }, // izin, devamsızlık ve devir oranı kısa dönemde anlamsız (S33)
  ayarlar: [
    { id: 'devir', tur: 'yuzde', varsayilan: 18, min: 0, max: 80, tr: 'Yıllık çalışan devir oranı', en: 'Yearly employee turnover' },
    { id: 'taban', tur: 'tl', varsayilan: 16000, min: 5000, max: 500000, tr: 'Dönem başı taban brüt ücret (temsilî)', en: 'Base gross salary at start (illustrative)' },
    { id: 'zam', tur: 'yuzde', varsayilan: 35, min: 0, max: 100, tr: 'Ocak ayı yıllık zam', en: 'Yearly raise in January' }
  ],
  tablolar: () => aciklamaEkle([
    tablo('departman', 'department', { tr: 'Departmanlar', en: 'Departments' }, [s('departman_id', 'int', { pk: true, en: 'department_id' }), s('departman_adi', 'text', { en: 'department_name' }), s('maliyet_merkezi', 'text', { en: 'cost_center' })]),
    tablo('pozisyon', 'position', { tr: 'Pozisyonlar ve temsilî ücret bantları (dönem başı brüt TL)', en: 'Positions and illustrative salary bands (gross TRY at the start of the period)' }, [s('pozisyon_id', 'int', { pk: true, en: 'position_id' }), s('departman_id', 'int', { fk: 'departman.departman_id', en: 'department_id' }), s('unvan', 'text', { en: 'title' }), s('seviye', 'int', { en: 'job_level' }), s('ucret_alt', 'dec', { en: 'band_min', aciklama: { tr: 'Bandın alt sınırı, dönem içindeki ilk Ocak zammından önce (brüt TL); her yılın bandı pozisyon_bant tablosunda', en: 'Band minimum before the first January raise of the period (gross TRY); the band of each year is in position_band' } }), s('ucret_ust', 'dec', { en: 'band_max', aciklama: { tr: 'Bandın üst sınırı, dönem içindeki ilk Ocak zammından önce (brüt TL)', en: 'Band maximum before the first January raise of the period (gross TRY)' } })]),
    tablo('pozisyon_bant', 'position_band', { tr: 'Pozisyonların yıllık ücret bantları (brüt TL); her Ocak zammıyla güncellenir. Bant dışı ücret, ücretin yılındaki bantla karşılaştırılır (pozisyon_id ve yil ile JOIN)', en: 'Yearly salary bands per position (gross TRY), updated with each January raise. Compare a salary with the band of its own year (JOIN on position_id and year)' }, [s('bant_id', 'int', { pk: true, en: 'band_id' }), s('pozisyon_id', 'int', { fk: 'pozisyon.pozisyon_id', en: 'position_id' }), s('yil', 'int', { en: 'year' }), s('ucret_alt', 'dec', { en: 'band_min', aciklama: { tr: 'O yılın bant alt sınırı (brüt TL)', en: 'Band minimum for that year (gross TRY)' } }), s('ucret_ust', 'dec', { en: 'band_max', aciklama: { tr: 'O yılın bant üst sınırı (brüt TL)', en: 'Band maximum for that year (gross TRY)' } })]),
    tablo('personel', 'employee', { tr: 'Çalışanlar; ayrılanların ayrılış tarihi ve nedeni dolu', en: 'Employees; leavers have a leaving date and reason' }, [s('personel_id', 'int', { pk: true, en: 'employee_id' }), s('sicil_no', 'text', { en: 'employee_no' }), s('ad', 'text', { en: 'first_name' }), s('soyad', 'text', { en: 'last_name' }), s('cinsiyet', 'text', { en: 'gender' }), s('dogum_tarihi', 'date', { en: 'birth_date' }), s('ise_giris', 'date', { en: 'hired_on' }), s('isten_ayrilis', 'date', { bos: true, en: 'left_on', sonra: 'ise_giris' }), s('ayrilis_nedeni', 'text', { bos: true, en: 'leave_reason' }), s('departman_id', 'int', { fk: 'departman.departman_id', en: 'department_id' }), s('pozisyon_id', 'int', { fk: 'pozisyon.pozisyon_id', en: 'position_id' }), s('yonetici_id', 'int', { bos: true, fk: 'personel.personel_id', en: 'manager_id' }), s('calisma_ili', 'text', { en: 'work_province' }), s('egitim_durumu', 'text', { en: 'education' }), s('brut_ucret', 'dec', { en: 'gross_salary', aciklama: { tr: 'Dönem sonundaki (ya da ayrılıştaki) temsilî brüt ücret; o yılın bandıyla (pozisyon_bant) karşılaştırılır', en: 'Illustrative gross salary at the end of the period (or when leaving); compare it with that year\'s band (position_band)' } })]),
    tablo('izin', 'leave_request', { tr: 'İzinler; iş günü sayısı hafta sonu, resmî tatil ve bayram düşülerek hesaplanır; bir kişinin izinleri çakışmaz', en: 'Leave; working days exclude weekends, public holidays and religious holidays; one person\'s leaves never overlap' }, [s('izin_id', 'int', { pk: true, en: 'leave_id' }), s('personel_id', 'int', { fk: 'personel.personel_id', en: 'employee_id' }), s('izin_turu', 'text', { en: 'leave_type' }), s('baslangic', 'date', { en: 'start_date' }), s('bitis', 'date', { en: 'end_date', sonra: 'baslangic' }), s('is_gunu', 'int', { en: 'working_days' }), s('onay_durumu', 'text', { en: 'approval' })]),
    tablo('devamsizlik', 'attendance_issue', { tr: 'Geç gelme ve mazeretsiz devamsızlık kayıtları (onaylı izin günlerinde yok)', en: 'Late arrival and unexcused absence records (none on approved leave days)' }, [s('kayit_id', 'int', { pk: true, en: 'record_id' }), s('personel_id', 'int', { fk: 'personel.personel_id', en: 'employee_id' }), s('tarih', 'date', { en: 'issue_date' }), s('tur', 'text', { en: 'type' }), s('sure_dakika', 'int', { en: 'minutes' })]),
    tablo('performans', 'performance_review', { tr: 'Yıllık performans değerlendirmesi (o yıl en az 6 ay çalışanlar)', en: 'Yearly performance review (for people who worked at least 6 months that year)' }, [s('degerlendirme_id', 'int', { pk: true, en: 'review_id' }), s('personel_id', 'int', { fk: 'personel.personel_id', en: 'employee_id' }), s('donem', 'int', { en: 'year' }), s('puan', 'dec', { en: 'score' }), s('hedef_gerceklesme', 'int', { en: 'goal_attainment_pct' }), s('degerlendiren_id', 'int', { bos: true, fk: 'personel.personel_id', en: 'reviewer_id' })])
  ], IK),
  gerekce: {
    tr: [
      'Yıllık izin hakkı kıdeme göre 14/20/26 iş günüdür (İş Kanunu md. 53); 50 yaş üstü en az 20 gün. Hak her hizmet yılında, işe giriş yıl dönümünde doğar; kullanım çoğunlukla yaz aylarında ve bayram köprülerindedir. Hizmet yılı takvim yılıyla örtüşmediği için bir takvim yılında iki hizmet yılının izni görülebilir; dönem başında yarısı geçmiş hizmet yılının ve dönem sonunda kesilen yılın izni kalan süreyle orantılıdır.',
      'İzin günleri hafta sonu, resmî tatil ve bayram günleri düşülerek iş günü olarak sayılır. Bir kişinin izinleri çakışmaz; onaylı izin gününde geç gelme ya da devamsızlık kaydı olmaz.',
      'Devir oranı departmana göre değişir: depo ve müşteri hizmetlerinde ortalamanın 1,6 katı, diğerlerinde 0,7 katı. Ayrılanın yerine birkaç hafta içinde yeni kişi alınır.',
      'Ücret bantları temsilîdir (seviye çarpanları 1; 1,35; 1,8; 2,6; 4). Pozisyon tablosundaki bant dönem başı değeridir; pozisyon_bant her yılın bandını tutar (her Ocak yıllık zamla güncellenir). Dönem içinde işe girenin başlangıç ücreti o yılın bandından gelir. Kişisel zamlar ortalama zam etrafında ±%15 dağıldığı için çalışanların bir kısmı (varsayılan ayarlarla %5-10) o yılın bandının dışında kalır.',
      'Performans puanı 1-5 arası, ortalama 3,4 civarında normal dağılır; hedef gerçekleşme puanla ilişkilidir.'
    ],
    en: [
      'Annual leave entitlement is 14/20/26 working days by seniority (Labour Law art. 53); at least 20 days over age 50. It accrues every service year on the hiring anniversary; most leave is taken in summer and around religious holidays. Because service years do not match calendar years, one calendar year can contain leave from two service years; the service year already running at the start of the period and the year cut by the end of the period get leave in proportion to the remaining time.',
      'Leave days are counted as working days, excluding weekends, public holidays and religious holidays. One person\'s leaves never overlap, and there is no late arrival or absence record on an approved leave day.',
      'Turnover depends on the department: 1.6 times the average in warehouse and customer service, 0.7 times elsewhere. Leavers are replaced within a few weeks.',
      'Salary bands are illustrative (level multipliers 1; 1.35; 1.8; 2.6; 4). The band in the position table holds for the start of the period; position_band keeps the band of every year (raised each January). People hired during the period start from that year\'s band. Personal raises spread ±15% around the average raise, so some employees (5-10% with the default settings) end up outside that year\'s band.',
      'Performance scores range from 1 to 5 and are normally distributed around 3.4; goal attainment correlates with the score.'
    ]
  },
  uret
};

const DEPT = [
  ['Depo Operasyonu', 'MM-100', 0.34, 1.6], ['Lojistik', 'MM-110', 0.1, 1.0], ['Satış', 'MM-200', 0.14, 1.0], ['Müşteri Hizmetleri', 'MM-210', 0.14, 1.6],
  ['Finans', 'MM-300', 0.06, 0.7], ['İnsan Kaynakları', 'MM-310', 0.04, 0.7], ['Bilgi Teknolojileri', 'MM-320', 0.08, 0.7], ['Satın Alma', 'MM-330', 0.05, 0.7], ['Pazarlama', 'MM-400', 0.05, 0.7]
];
const SEVIYE = [[1, 'Uzman Yardımcısı', 0.42], [2, 'Uzman', 0.33], [3, 'Kıdemli Uzman', 0.15], [4, 'Yönetici', 0.08], [5, 'Direktör', 0.02]];
const CARPAN = [1, 1.35, 1.8, 2.6, 4];
// departman devir çarpanlarının ağırlıklı ortalaması 1 olsun diye bölünür
const DEPT_NORM = DEPT.reduce((a, d) => a + d[2] * d[3], 0) / DEPT.reduce((a, d) => a + d[2], 0);
const UNVAN_DEPO = { 1: 'Depo Personeli', 2: 'Depo Sorumlusu', 3: 'Vardiya Amiri', 4: 'Depo Müdürü', 5: 'Operasyon Direktörü' };
const EGITIM = new Weighted(['İlköğretim', 'Lise', 'Ön lisans', 'Lisans', 'Yüksek lisans'], [0.12, 0.38, 0.17, 0.28, 0.05]);
const AYRILIS = new Weighted(['İstifa', 'İşveren feshi', 'Emeklilik', 'Deneme süresinde ayrılış', 'Sözleşme sonu'], [0.62, 0.15, 0.06, 0.12, 0.05]);
const CALISMA_ILI = { 'Depo Operasyonu': ['İstanbul', 'Kocaeli', 'Ankara', 'İzmir'], 'Lojistik': ['İstanbul', 'Kocaeli', 'Ankara', 'İzmir'] };

function izinHakki(kidemYil, yas) { const h = kidemYil >= 15 ? 26 : kidemYil >= 5 ? 20 : 14; return yas >= 50 ? Math.max(20, h) : h; }

function uret(ctx) {
  const { rng, bas, bit, N, ayar, ilerleme } = ctx;
  const T = Object.fromEntries(tanim.tablolar().map(t => [t.ad, t]));
  const r = { yap: rng.alt('yapi'), per: rng.alt('personel'), izn: rng.alt('izin'), dev: rng.alt('devamsizlik'), prf: rng.alt('performans') };
  // departman ve pozisyonlar
  const poz = [];
  DEPT.forEach(([ad, mm], di) => {
    T.departman.satirlar.push([di + 1, ad, mm]);
    for (const [sv, un] of SEVIYE) {
      const unvan = ad === 'Depo Operasyonu' ? UNVAN_DEPO[sv] : `${un}${sv >= 4 ? '' : ' (' + ad + ')'}`;
      const ort = ayar.taban * CARPAN[sv - 1] * (ad === 'Bilgi Teknolojileri' ? 1.25 : ad === 'Depo Operasyonu' && sv === 1 ? 0.85 : 1);
      const p = { id: poz.length + 1, di, sv, alt: Math.round(ort * 0.85), ust: Math.round(ort * 1.2) };
      poz.push(p); T.pozisyon.satirlar.push([p.id, di + 1, unvan + (sv >= 4 && ad !== 'Depo Operasyonu' ? ` - ${ad}` : ''), sv, p.alt, p.ust]);
    }
  });
  // yıllık bantlar: dönem başı bandı × o yıla kadarki (dönem içindeki) Ocak zamları; işe giriş ücretiyle aynı kural
  const zamCarpani = g => { let c = 1; for (let y = yil(bas); y <= yil(g); y++) { const o1 = gun(`${y}-01-01`); if (o1 >= bas && o1 <= g) c *= 1 + ayar.zam / 100; } return c; };
  let bid = 0;
  for (const p of poz) for (let y = yil(bas); y <= yil(bit); y++) {
    const c = zamCarpani(Math.min(bit, gun(`${y}-12-31`)));
    T.pozisyon_bant.satirlar.push([++bid, p.id, y, Math.round(p.alt * c / 10) * 10, Math.round(p.ust * c / 10) * 10]);
  }
  const deptW = new Weighted(DEPT.map((_, i) => i), DEPT.map(d => d[2]));
  const sevW = new Weighted(SEVIYE.map(x => x[0]), SEVIYE.map(x => x[2]));
  const per = T.personel.satirlar; const kisiler = [];
  const zamOrani = ayar.zam / 100;
  const yeni = (di, sv, giris) => {
    const p = kisi(r.per, DEPT[di][0] === 'Depo Operasyonu' ? 0.2 : 0.5);
    // S26: dönem sonunda (ya da işe girişte, hangisi sonraysa) 65 yaşını geçmez. Eskiden işe girişteki yaş 62 ile sınırlıydı ama
    // uzun kıdemli kişi dönem sonunda 70'i geçiyordu. Sınır rastgele çekimden sonra uygulanır: diğer değerler kaymaz.
    const yasTavan = Math.floor((65 * 365.25 - Math.max(0, bit - giris) - 365) / 365);
    const yas = Math.max(19, Math.min(62, yasTavan, Math.round(r.per.normal(sv >= 4 ? 43 : 33, 8))));
    const dogum = giris - yas * 365 - r.per.int(0, 364);
    const pz = poz.find(x => x.di === di && x.sv === sv);
    // dönem içinde işe giren, bandın işe giriş gününe kadarki Ocak zamlarıyla güncellenmiş hâlinden başlar
    // (eskiden dönem başı bandından başlıyordu: 2026'da işe giren 2023 ücretini alıyor, taban ücretin altında kalıyordu)
    const bantZam = zamCarpani(giris);
    const o = { id: kisiler.length + 1, di, sv, giris, cikis: null, dogum, poz: pz, ucret: r.per.float(pz.alt, pz.ust) * bantZam, yon: null };
    kisiler.push(o);
    const iller = CALISMA_ILI[DEPT[di][0]] || ['İstanbul'];
    per.push([o.id, `S${String(o.id).padStart(5, '0')}`, p.ad, p.soyad, p.cins, iso(dogum), iso(giris), null, null, di + 1, pz.id, null, r.per.pick(iller), sv >= 3 ? (r.per.chance(0.7) ? 'Lisans' : 'Yüksek lisans') : EGITIM.pick(r.per), 0]);
    return o;
  };
  // dönem başındaki kadro: her departmanda en az bir yönetici (4) ve bir direktör (5) olur
  DEPT.forEach((_, di) => { yeni(di, 5, bas - r.per.int(800, 5000)); yeni(di, 4, bas - r.per.int(400, 4000)); });
  while (kisiler.length < N) { const di = deptW.index(r.per), sv = Math.min(3, sevW.pick(r.per)); yeni(di, sv, bas - Math.round(r.per.exp(1400)) - 1); }
  // yönetici ataması: departmandaki üst seviyeye
  const yoneticiAta = (o) => { const ust = kisiler.filter(x => x.di === o.di && x.sv > o.sv && x !== o && (!x.cikis) && x.giris <= o.giris + 400).sort((a, b) => a.sv - b.sv); o.yon = ust.length ? (ust.find(x => x.sv === Math.min(5, o.sv + 1)) || ust[0]).id : null; per[o.id - 1][11] = o.yon; };
  kisiler.forEach(yoneticiAta);
  // devir: günlük olasılıkla ayrılış, yerine 2-6 hafta sonra yeni alım (aynı departman ve seviye)
  const ort = ayar.devir / 100 / 365;
  for (let g = bas; g <= bit; g++) {
    const aktif = kisiler.filter(x => !x.cikis && x.giris <= g);
    for (const o of aktif) {
      const p = ort * DEPT[o.di][3] / DEPT_NORM * (o.sv >= 4 ? 0.5 : 1) * (g - o.giris < 120 ? 1.5 : 1);
      if (r.per.chance(p)) {
        o.cikis = g; const yas = (g - o.dogum) / 365.25;
        let neden = AYRILIS.pick(r.per); if (neden === 'Emeklilik' && yas < 50) neden = 'İstifa'; if (neden === 'Deneme süresinde ayrılış' && g - o.giris > 60) neden = 'İstifa';
        per[o.id - 1][7] = iso(g); per[o.id - 1][8] = neden;
        const gy = g + r.per.int(14, 42);
        // S25: ayrılanın ekibi her durumda yeniden atanır. Eskiden yalnız yerine gelen kişi dönem içinde başlıyorsa atanıyordu;
        // dönemin son haftalarında ayrılan yöneticinin ekibi ayrılmış kişiye bağlı kalıyordu.
        const n = gy <= bit ? yeni(o.di, o.sv, gy) : null;
        if (n) yoneticiAta(n);
        for (const x of kisiler) if (x.yon === o.id && !x.cikis) { x.yon = null; yoneticiAta(x); if (x.yon == null && n && n.sv > x.sv) { x.yon = n.id; per[x.id - 1][11] = n.id; } }
      }
    }
    if (ilerleme && (g - bas) % 60 === 0) ilerleme((g - bas) / (bit - bas + 1) * 0.5);
  }
  // ücret: her Ocak zam; kişinin son ücreti (dönem sonu ya da ayrılış)
  for (const o of kisiler) {
    const son = o.cikis || bit; let u = o.ucret;
    // dönem başından önceki Ocak zammı zaten dönem başı ücretinde (bantla aynı kural: Ocak 1 >= dönem başı)
    for (let y = Math.max(yil(o.giris) + 1, yil(bas)); y <= yil(son); y++) { const o1 = gun(`${y}-01-01`); if (o1 > o.giris && o1 >= bas) u *= 1 + zamOrani * (0.85 + 0.3 * r.per.next()); }
    per[o.id - 1][14] = Math.round(u / 10) * 10;
  }
  // izinler: her izin yılı (işe giriş yıl dönümünden) hak; yazın ve bayram köprülerinde yoğun
  let izId = 0, dvId = 0, pfId = 0;
  const izinTur = new Weighted(['Raporlu', 'Mazeret izni', 'Ücretsiz izin'], [0.7, 0.25, 0.05]);
  for (const o of kisiler) {
    const son = o.cikis || bit;
    // dolu: kişinin bütün izin günleri (çakışma olmasın); izinli: onaylı izin günleri (devamsızlık yazılmaz)
    const dolu = new Set(), izinli = new Set();
    const bos = (a, b) => { for (let g = a; g <= b; g++) if (dolu.has(g)) return false; return true; };
    const isle = (a, b, onay) => { for (let g = a; g <= b; g++) { dolu.add(g); if (onay) izinli.add(g); } };
    // yıllık izin
    for (let yd = o.giris + 365; yd <= son; yd += 365) {
      const kidem = Math.floor((yd - o.giris) / 365), yas = (yd - o.dogum) / 365.25, hak = izinHakki(kidem, yas);
      const yilSon = Math.min(son, yd + 364); if (yilSon < bas) continue;
      // hizmet yılının veride görünen kısmıyla orantılı (dönem başında yarısı geçmiş yıl, ayrılış ya da dönem sonu)
      const pay = (yilSon - Math.max(yd, bas) + 1) / 365;
      let kalan = Math.round(hak * r.izn.float(0.65, 1) * Math.min(1, pay)); let parca = 0;
      while (kalan > 0 && parca < 4) {
        const n = parca === 3 ? kalan : Math.min(kalan, r.izn.pick([2, 3, 5, 5, 7, 10]));
        // yaz aylarına ve bayram öncesine ağırlık
        let basG = null, bitG = null;
        for (let t = 0; t < 8; t++) {
          const aday = r.izn.int(Math.max(yd, bas), yilSon);
          const b = gunBilgisi(aday);
          if (!b.isGunu) continue;
          if ((b.ay >= 6 && b.ay <= 8) || b.bayramOncesi || t > 3) {
            const bg = isGunuEkle(aday, n - 1);
            if (bg <= yilSon && bos(aday, bg)) { basG = aday; bitG = bg; break; }
          }
        }
        if (basG == null) break;
        const onay = r.izn.chance(0.97);
        T.izin.satirlar.push([++izId, o.id, 'Yıllık izin', iso(basG), iso(bitG), isGunuSay(basG, bitG), onay ? 'Onaylandı' : 'Reddedildi']);
        isle(basG, bitG, onay);
        kalan -= n; parca++;
      }
    }
    // diğer izinler (raporlu, mazeret): kişi başına yılda ~2
    const aySay = Math.max(0, (Math.min(son, bit) - Math.max(o.giris, bas)) / 30.4);
    const adet = r.izn.poisson(aySay * 0.17);
    for (let k = 0; k < adet; k++) {
      const basG = r.izn.int(Math.max(o.giris, bas), Math.min(son, bit)); if (!gunBilgisi(basG).isGunu) continue;
      const tur = izinTur.pick(r.izn), n = tur === 'Raporlu' ? r.izn.pick([1, 1, 2, 3, 5]) : tur === 'Mazeret izni' ? r.izn.pick([1, 1, 3]) : r.izn.int(5, 20);
      const bitG = isGunuEkle(basG, n - 1); if (bitG > Math.min(son, bit) || !bos(basG, bitG)) continue;
      T.izin.satirlar.push([++izId, o.id, tur, iso(basG), iso(bitG), isGunuSay(basG, bitG), 'Onaylandı']);
      isle(basG, bitG, true);
    }
    // devamsızlık: depo ve müşteri hizmetlerinde daha sık geç gelme
    const sik = DEPT[o.di][3] > 1 ? 0.6 : 0.3;
    const dv = r.dev.poisson(aySay * sik);
    for (let k = 0; k < dv; k++) {
      const g = r.dev.int(Math.max(o.giris, bas), Math.min(son, bit)); if (!gunBilgisi(g).isGunu || izinli.has(g)) continue;
      const mazeretsiz = r.dev.chance(0.06);
      T.devamsizlik.satirlar.push([++dvId, o.id, iso(g), mazeretsiz ? 'Mazeretsiz devamsızlık' : 'Geç gelme', mazeretsiz ? 480 : r.dev.pick([5, 10, 15, 20, 30, 45, 60])]);
    }
    // performans: dönem içindeki her yıl sonu, o yıl en az 6 ay çalışana
    for (let y = yil(bas); y <= yil(bit); y++) {
      const yb = gun(`${y}-01-01`), ys = gun(`${y}-12-31`);
      if (ys > bit || o.giris > ys - 182 || (o.cikis && o.cikis < ys)) continue;
      const puan = Math.max(1, Math.min(5, Math.round(r.prf.normal(3.4, 0.6) * 10) / 10));
      const hedef = Math.max(30, Math.min(140, Math.round(52 + 13 * puan + r.prf.normal(0, 6))));
      T.performans.satirlar.push([++pfId, o.id, y, puan, hedef, o.yon]);
      void yb;
    }
    if (ilerleme && o.id % 200 === 0) ilerleme(0.5 + 0.5 * o.id / kisiler.length);
  }
  T.izin.satirlar.sort((a, b) => a[1] - b[1] || (a[3] < b[3] ? -1 : 1)); T.izin.satirlar.forEach((x, i) => x[0] = i + 1);
  T.devamsizlik.satirlar.sort((a, b) => a[1] - b[1] || (a[2] < b[2] ? -1 : 1)); T.devamsizlik.satirlar.forEach((x, i) => x[0] = i + 1);
  const yillik = T.izin.satirlar.filter(x => x[2] === 'Yıllık izin');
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

export function kontroller(T) {
  const out = []; const say = (ad, f) => { let n = 0; f(() => n++); out.push({ ad, ihlal: n }); };
  const per = new Map(T.personel.satirlar.map(r => [r[0], r]));
  const icinde = (pid, d1, d2) => { const p = per.get(pid); return p && d1 >= p[6] && (!p[7] || d2 <= p[7]); };
  say({ tr: 'İzin, işe girişten önce ya da ayrılıştan sonra', en: 'Leave outside employment dates' }, inc => { for (const r of T.izin.satirlar) if (!icinde(r[1], r[3], r[4]) || r[4] < r[3]) inc(); });
  say({ tr: 'İzin iş günü sayısı takvimle tutmuyor', en: 'Leave working days do not match the calendar' }, inc => { for (const r of T.izin.satirlar) if (isGunuSay(gun(r[3]), gun(r[4])) !== r[5]) inc(); });
  say({ tr: 'Yıllık izin kullanımı hizmet yılındaki hakkı aşıyor', en: 'Annual leave used exceeds the service-year entitlement' }, inc => {
    const m = new Map();
    for (const r of T.izin.satirlar) if (r[2] === 'Yıllık izin' && r[6] === 'Onaylandı') { const p = per.get(r[1]); const k = Math.floor((gun(r[3]) - gun(p[6])) / 365); const key = r[1] + '|' + k; m.set(key, (m.get(key) || 0) + r[5]); }
    for (const [key, v] of m) { const [pid, k] = key.split('|').map(Number); const p = per.get(pid); const yd = gun(p[6]) + (k) * 365; const yas = (yd - gun(p[5])) / 365.25; if (v > izinHakki(Math.max(1, k), yas)) inc(); }
  });
  say({ tr: 'Ayrılış tarihi işe girişten önce', en: 'Left before hired' }, inc => { for (const r of T.personel.satirlar) if (r[7] && r[7] < r[6]) inc(); });
  say({ tr: 'Aktif çalışanın yöneticisi ayrılmış', en: 'Active employee reports to a manager who has left' }, inc => { for (const r of T.personel.satirlar) { const y = r[11] != null && per.get(r[11]); if (!r[7] && y && y[7]) inc(); } });
  say({ tr: 'Kişi kendisinin yöneticisi', en: 'Employee is their own manager' }, inc => { for (const r of T.personel.satirlar) if (r[11] === r[0]) inc(); });
  say({ tr: 'Devamsızlık çalışma dönemi dışında', en: 'Attendance issue outside employment' }, inc => { for (const r of T.devamsizlik.satirlar) if (!icinde(r[1], r[2], r[2])) inc(); });
  // Aynı kişinin iki izni aynı güne düşmez (tam kopya da çakışmadır)
  const kisiIzin = new Map(); for (const r of T.izin.satirlar) { if (!kisiIzin.has(r[1])) kisiIzin.set(r[1], []); kisiIzin.get(r[1]).push(r); }
  say({ tr: 'Aynı kişinin izinleri çakışıyor', en: 'Leaves of the same person overlap' }, inc => {
    for (const list of kisiIzin.values()) { const s = list.slice().sort((a, b) => a[3] < b[3] ? -1 : a[3] > b[3] ? 1 : 0); for (let i = 1; i < s.length; i++) if (s[i][3] <= s[i - 1][4]) inc(); }
  });
  say({ tr: 'Onaylı izin gününde geç gelme ya da devamsızlık', en: 'Late arrival or absence on an approved leave day' }, inc => {
    for (const r of T.devamsizlik.satirlar) for (const z of kisiIzin.get(r[1]) || []) if (z[6] === 'Onaylandı' && r[2] >= z[3] && r[2] <= z[4]) { inc(); break; }
  });
  return out;
}
