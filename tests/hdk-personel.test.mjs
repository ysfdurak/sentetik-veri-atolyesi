// 0.5.1: Türkiye bölgesi depo personel tarihleri. Kapalı depo HDK'nin (testin kendi bilgisi: 2024-12-31'de kapandı)
// eski personelinin işe girişi kapanıştan önce, ayrılışı işe girişten sonra ve en geç kapanış günü olmalı. 0.5.0'da
// varsayılan Küçük'te 34 personelden 2'sinin işe girişi kapanıştan sonraydı (isten_cikis < ise_giris). Beklenen değerler
// üreticiden bağımsız denetlenir; düzeltmenin yalnız personel.ise_giris / isten_cikis sütunlarını değiştirdiği, 0.5.0
// koduyla alınmış "bu iki sütun ve yeni kontrol satırları hariç" anlık görüntüsüyle gösterilir.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { uret } from '../web/js/uret.js';
import { kontroller } from '../web/js/senaryolar/depo.js';

const HDK_KAPANIS = '2024-12-31';
const tab = (r, ad) => r.tablolar.find(t => t.ad === ad);
const sut = (t, ad) => { const i = t.sutunlar.findIndex(c => c.ad === ad); assert.ok(i >= 0, `${t.ad}.${ad} yok`); return i; };
const YENI_KONTROL = ['Personelin ayrılışı işe girişinden önce', 'Kapalı depoya kapanış günü ya da sonrasında işe giriş, kapanıştan sonra ayrılış'];

const personelDenetle = (r, etiket) => {
  const P = tab(r, 'personel'), d = sut(P, 'depo_kodu'), gi = sut(P, 'ise_giris'), ci = sut(P, 'isten_cikis');
  for (const x of P.satirlar) {
    if (x[ci]) assert.ok(x[ci] >= x[gi], `${etiket}: ${x[1]} ayrılış ${x[ci]} < işe giriş ${x[gi]}`);
    if (x[d] === 'HDK') {
      assert.ok(x[gi] < HDK_KAPANIS, `${etiket}: ${x[1]} HDK'ye kapanıştan sonra işe girmiş (${x[gi]})`);
      if (x[ci]) assert.ok(x[ci] <= HDK_KAPANIS, `${etiket}: ${x[1]} HDK'den kapanıştan sonra ayrılmış (${x[ci]})`);
    }
  }
  for (const ad of YENI_KONTROL) {
    const k = r.kontrol.find(x => x.ad.tr === ad);
    assert.ok(k, `${etiket}: "${ad}" kontrolü yok`);
    assert.equal(k.ihlal, 0, `${etiket}: ${ad}`);
  }
  return P;
};

test('HDK personeli: işe giriş kapanıştan önce, ayrılış kapanış günü; kontrol satırları 0 (varsayılan boyutlar ve birkaç tohum)', () => {
  for (const boyut of ['kucuk', 'orta', 'buyuk']) {
    const r = uret({ senaryo: 'depo', boyut, kirlilik: { duzey: 'yok' } });
    const P = personelDenetle(r, `${boyut} varsayılan`);
    const d = sut(P, 'depo_kodu'), ci = sut(P, 'isten_cikis');
    const hdk = P.satirlar.filter(x => x[d] === 'HDK');
    assert.ok(hdk.length >= 3, `${boyut}: HDK eski kadrosu var`);
    assert.ok(hdk.every(x => x[ci] === HDK_KAPANIS), `${boyut}: HDK personeli kapanış günü ayrılır`);
    if (boyut === 'kucuk') assert.equal(P.satirlar.length, 34, 'satır sayısı 0.5.0 ile aynı');
  }
  // 0.5.0'da hatanın görüldüğü tohumlar (Küçük 1, 4, 7, 9, 12) ve Büyük 7'deki "işe başlamadan ayrılan" TZL satırı
  for (const tohum of [1, 4, 7, 9, 12]) personelDenetle(uret({ senaryo: 'depo', boyut: 'kucuk', tohum, kirlilik: { duzey: 'yok' } }), `kucuk ${tohum}`);
  personelDenetle(uret({ senaryo: 'depo', boyut: 'orta', tohum: 11, kirlilik: { duzey: 'yok' } }), 'orta 11');
});

test('dönem HDK kapanışını kapsıyorsa kapanıştan sonra alım yok, herkes en geç kapanış günü ayrılır', () => {
  for (const tohum of [3, 7, 19]) {
    const r = uret({ senaryo: 'depo', boyut: 20000, tohum, bas: '2024-10-01', bit: '2025-03-31', kirlilik: { duzey: 'yok' } });
    const P = personelDenetle(r, `kapanışı kapsayan dönem, tohum ${tohum}`);
    const d = sut(P, 'depo_kodu'), ci = sut(P, 'isten_cikis');
    assert.ok(P.satirlar.filter(x => x[d] === 'HDK').every(x => x[ci] && x[ci] <= HDK_KAPANIS), 'HDK personeli kapanışta ayrılmış');
  }
});

test('kontrol hatalı veriyi yakalar (0.5.0 hatasının iki biçimi)', () => {
  const r = uret({ senaryo: 'depo', boyut: 'kucuk', kirlilik: { duzey: 'yok' } });
  const T = Object.fromEntries(r.tablolar.map(t => [t.ad, { ...t, satirlar: t.satirlar.map(x => x.slice()) }]));
  const P = T.personel, d = sut(P, 'depo_kodu'), gi = sut(P, 'ise_giris');
  P.satirlar.find(x => x[d] === 'HDK')[gi] = '2025-09-23'; // 0.5.0'da D00028'in işe girişi
  P.satirlar.find(x => x[d] === 'TZL' && x[sut(P, 'isten_cikis')] === null)[sut(P, 'isten_cikis')] = '2000-01-01';
  const k = Object.fromEntries(kontroller(T).map(x => [x.ad.tr, x.ihlal]));
  assert.equal(k[YENI_KONTROL[0]], 2, 'iki satırda ayrılış işe girişten önce');
  assert.equal(k[YENI_KONTROL[1]], 1, 'bir satırda kapalı depoya kapanıştan sonra giriş');
});

// Depo görev üretimi 0.8.0'da bilinçli değişti (mola, ürün kodu, koridor sırası). Görev üretiminden bağımsız tablolar (depo,
// personel, verim_hedefi) aynı tohumla 0.7.2 ile aynı kalmalı: değişiklik kadroya ve onun rastgele sayı akışına dokunmaz.
// Değerler 0.7.2 koduyla alındı. (0.8.0'a kadar burada 0.5.0 koduyla alınmış, görevleri de kapsayan bir anlık görüntü vardı.)
const kadroOzeti = r => createHash('sha256').update(JSON.stringify(['depo', 'personel', 'verim_hedefi'].map(ad => tab(r, ad).satirlar))).digest('hex').slice(0, 16);
const KADRO_072 = { '8000|1': '87d34b173d51fec2', '8000|2026': 'ccac288543a9cd1d', 'kucuk|2026': 'e4e162ae5ad3a849', 'buyuk|2026': 'd1179b17a0b57557' };
test('mola ve rota değişikliği kadroyu değiştirmez (depo, personel, verim_hedefi 0.7.2 ile aynı)', () => {
  for (const [k, beklenen] of Object.entries(KADRO_072)) {
    const [b, t] = k.split('|');
    assert.equal(kadroOzeti(uret({ senaryo: 'depo', boyut: /^\d+$/.test(b) ? +b : b, tohum: +t, kirlilik: { duzey: 'yok' } })), beklenen, k);
  }
});
