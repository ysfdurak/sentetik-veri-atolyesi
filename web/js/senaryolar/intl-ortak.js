// International bölgesinin depo ve İK senaryolarında ortak parçalar (0.5.0): ülke tablosu, kur tablosu, ülkenin dilinde ad.
// E-ticaret (eticaret-intl.js) kendi ülke tablosunu taşır (iade süresi sütunu ek); bu dosya ona dokunmaz, aynı değerleri üretir.
import { Weighted } from '../rng.js';
import { ULKELER, AD_HAVUZU, ULKE_DIL, siraAgirlik, aylikKur } from '../sozluk-intl.js';
import { ayAnahtari } from '../takvim.js';
import { s, tablo } from '../ortak.js';

export const ULKE_FK = { fk: 'ulke.ulke_kodu', en: 'country_code' };
export const ulkeTablo = (aciklama) => tablo('ulke', 'country', aciklama, [s('ulke_kodu', 'text', { pk: true, en: 'country_code' }), s('ulke_adi', 'text', { en: 'country_name' }), s('para_birimi', 'text', { en: 'currency_code' }), s('yerel_ayar', 'text', { en: 'locale' }), s('tarih_bicimi', 'text', { en: 'date_format' }), s('ondalik_ayirici', 'text', { en: 'decimal_separator' }), s('binlik_ayirici', 'text', { en: 'thousands_separator' })]);
// e-ticaretteki ülke satırının ilk yedi sütunuyla aynı biçim
export const ulkeDoldur = T => { for (const u of ULKELER) T.ulke.satirlar.push([u.kod, u.ad, u.para, u.yerel, u.tarih === 'MDY' ? `MM${u.ayr}DD${u.ayr}YYYY` : `DD${u.ayr}MM${u.ayr}YYYY`, u.ondalik, u.binlik === ' ' ? 'space' : u.binlik]); };
export const kurTablo = () => tablo('doviz_kuru', 'exchange_rate', { tr: 'Aylık sabit kurlar (1 birim = kaç USD); USD sütunları bu tablodan hesaplanır', en: 'Fixed monthly rates (1 unit = how many USD); USD columns are computed from this table' }, [s('kur_id', 'int', { pk: true, en: 'rate_id' }), s('kur_ayi', 'text', { en: 'rate_month' }), s('para_birimi', 'text', { en: 'currency_code' }), s('usd_kuru', 'kur', { en: 'usd_per_unit' })]);
export const sonrakiAy = a => { const y = +a.slice(0, 4), m = +a.slice(5, 7); return m === 12 ? `${y + 1}-01` : `${y}-${String(m + 1).padStart(2, '0')}`; };
// dönemin her ayı × her para birimi (USD dahil, 1.0000), e-ticaretle aynı
export const kurDoldur = (T, bas, bit) => { let kid = 0; for (let a = ayAnahtari(bas); a <= ayAnahtari(bit); a = sonrakiAy(a)) for (const pb of ['USD', 'EUR', 'GBP']) T.doviz_kuru.satirlar.push([++kid, a, pb, aylikKur(pb, a)]); };
// USD karşılığı: yerel tutar (sente çevrilir) × ayın kuru, sente yuvarlanır (e-ticaretteki usdSent ile aynı kural)
export const usdKarsilik = (yerel, pb, yilAy) => pb === 'USD' ? yerel : Math.round(Math.round(yerel * 100) * aylikKur(pb, yilAy)) / 100;

// Ülkenin dilindeki ad ve soyad (ayrı havuzlardan); cinsiyet F/M
const adW = Object.fromEntries(Object.entries(AD_HAVUZU).map(([d, h]) => [d, Object.fromEntries(Object.entries(h).map(([k, l]) => [k, new Weighted(l, siraAgirlik(l.length))]))]));
export function kisiIntl(rng, ulke, kadinOrani = 0.5) {
  const dil = adW[ULKE_DIL[ulke]], cins = rng.chance(kadinOrani) ? 'F' : 'M';
  return { cins, ad: (cins === 'F' ? dil.kadin : dil.erkek).pick(rng), soyad: dil.soyad.pick(rng) };
}
