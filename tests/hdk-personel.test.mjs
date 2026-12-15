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

// 0.5.0 koduyla alınan anlık görüntü: personel tablosunun ise_giris ve isten_cikis sütunları (temiz ve kirli) ve 0.5.1'de
// eklenen kontrol satırları dışarıda bırakılınca veri aynı kalmalı. Böylece düzeltme başka hiçbir tabloya, sütuna ya da
// rastgele sayı akışına dokunmamış olur.
const ESKI_KONTROL = new Set(['Görev bitişi başlangıçtan önce', 'Görev, personelin işe girişinden önce ya da çıkışından sonra', 'Görev, personelin kendi deposu ve vardiyası dışında', 'Hata kaydı görevden önce', 'Bir siparişin satırları birden çok toplayıcıda ya da depoda', 'Görev günü personel_vardiya kaydı yok']);
const HARIC_050 = { '8000|1|tr': 'e799396faea5e9de', '8000|1|en': 'e799396faea5e9de', '8000|2026|tr': '6b15dcfa0978f776', '8000|2026|en': '6b15dcfa0978f776', 'kucuk|2026|tr': 'ebf1dcacf36a6228', 'buyuk|2026|tr': '94b8d15ecca6a5c4' };
test('düzeltme yalnız personel.ise_giris / isten_cikis sütunlarını değiştirir (öbür her şey 0.5.0 ile bayt bayt aynı)', () => {
  for (const [k, beklenen] of Object.entries(HARIC_050)) {
    const [b, t, dil] = k.split('|');
    const r = uret({ senaryo: 'depo', boyut: /^\d+$/.test(b) ? +b : b, tohum: +t, kirlilik: { duzey: 'orta' }, dil });
    const kes = (x, rows) => x.ad === 'personel' ? rows.map(s => s.slice(0, 7)) : rows; // 7 = ise_giris'ten önceki sütunlar
    assert.equal(sut(tab(r, 'personel'), 'ise_giris'), 7);
    const p = [JSON.stringify(r.tablolar.map(x => [x.ad, x.sutunlar.map(c => c.ad), kes(x, x.satirlar)])), JSON.stringify(r.kirli.tablolar.map(x => kes(x, x.satirlar))),
      JSON.stringify(r.kirli.anahtar), JSON.stringify(r.kirli.ozet), JSON.stringify(r.hedefler), JSON.stringify(r.kontrol.filter(x => ESKI_KONTROL.has(x.ad.tr)).map(x => [x.ad, x.ihlal]))];
    assert.equal(createHash('sha256').update(p.join('\u0000')).digest('hex').slice(0, 16), beklenen, k);
  }
});
