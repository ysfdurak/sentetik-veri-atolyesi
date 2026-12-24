// SNT-01 / SNT-02 (24 Aralık 2026): depo verisinde mola görünür, ürünün yeri sabittir, sipariş koridor sırasında toplanır.
// Ölçüler üretilen satırlardan bağımsız hesaplanır (üreticinin kendi kontrolüne bakılmaz).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { uret } from '../web/js/uret.js';

const oku = (bolge, tohum = 42) => {
  const r = uret({ senaryo: 'depo', bolge, boyut: 'kucuk', tohum, kirlilik: { duzey: 'yok' } });
  const T = r.tablolar.find(t => t.ad === 'toplama_gorevi'), i = Object.fromEntries(T.sutunlar.map((c, k) => [c.ad, k]));
  return { r, satirlar: T.satirlar, i };
};
const sn = z => Date.parse(z.replace(' ', 'T') + 'Z') / 1000;

for (const bolge of ['tr', 'intl']) for (const tohum of [42, 7]) {
  const { r, satirlar, i } = oku(bolge, tohum);
  test(`mola (${bolge}, tohum ${tohum}): kişi-günlerin çoğunda yemek boşluğu, vardiya ortasında düşüş`, () => {
    // kişi + vardiya: görev arası boşluklar (gece vardiyası gece yarısını geçebilir; 8 saatten uzun ara yeni vardiyadır)
    const kisi = new Map();
    for (const x of satirlar) { const k = x[i.personel_id]; if (!kisi.has(k)) kisi.set(k, []); kisi.get(k).push(x); }
    let vardiya = 0, yemekli = 0, cayli = 0;
    for (const l of kisi.values()) {
      let uzun = 0, orta = 0, adet = 0;
      const kapat = () => { if (adet > 200) { vardiya++; if (uzun) yemekli++; if (orta + uzun >= 3) cayli++; } uzun = orta = adet = 0; };
      for (let j = 0; j < l.length; j++) {
        const ara = j ? sn(l[j][i.baslangic_zamani]) - sn(l[j - 1][i.bitis_zamani] || l[j - 1][i.baslangic_zamani]) : 0;
        if (ara > 4 * 3600) kapat();
        else if (ara >= 30 * 60) uzun++; else if (ara >= 10 * 60) orta++;
        adet++;
      }
      kapat();
    }
    assert.ok(vardiya > 50, `ölçülen vardiya ${vardiya}`);
    assert.ok(yemekli / vardiya > 0.95, `yemek molası görünen vardiya payı ${(yemekli / vardiya).toFixed(2)}`);
    assert.ok(cayli / vardiya > 0.9, `iki çay molası da görünen vardiya payı ${(cayli / vardiya).toFixed(2)}`);
    if (bolge === 'tr') { // sabah vardiyası 08-16: yemek 11:30-13:00 arası
      const saat = new Map();
      for (const x of satirlar) if (x[i.vardiya] === 'Sabah') { const h = +x[i.baslangic_zamani].slice(11, 13); saat.set(h, (saat.get(h) || 0) + 1); }
      assert.equal([...saat].filter(([h]) => h < 8 || h > 15).length, 0, 'vardiya bittikten sonra başlayan görev');
      assert.ok(saat.get(12) < saat.get(10) * 0.8, `12:00 ${saat.get(12)}, 10:00 ${saat.get(10)}`);
    }
  });
  test(`rota ve ürün (${bolge}, tohum ${tohum}): geri dönüş yok, ürünün yeri sabit, az ürün çok satır`, () => {
    let geri = 0, ayni = 0; const yer = new Map(), satis = new Map(), sipUrun = new Set();
    for (let j = 0; j < satirlar.length; j++) {
      const x = satirlar[j], u = x[i.urun_kodu];
      assert.match(u, /^[A-Z]{3}-\d{4}$/);
      const y = `${x[i.depo_kodu]}|${u}`; if (yer.has(y)) assert.equal(yer.get(y), x[i.lokasyon], y); yer.set(y, x[i.lokasyon]);
      const s = `${x[i.siparis_no]}|${u}`; assert.ok(!sipUrun.has(s), `aynı ürün siparişte iki kez: ${s}`); sipUrun.add(s);
      satis.set(u, (satis.get(u) || 0) + 1);
      if (j && satirlar[j - 1][i.siparis_no] === x[i.siparis_no]) { ayni++; if (x[i.lokasyon].slice(0, 6) < satirlar[j - 1][i.lokasyon].slice(0, 6)) geri++; }
    }
    assert.ok(ayni > 10000); assert.equal(geri, 0);
    const v = [...satis.values()].sort((a, b) => b - a), top = v.reduce((a, b) => a + b, 0);
    const ilk20 = v.slice(0, Math.round(1200 * 0.2)).reduce((a, b) => a + b, 0) / top;
    assert.ok(ilk20 > 0.7 && ilk20 < 0.88, `ilk %20 ürünün satır payı ${ilk20.toFixed(2)}`);
    assert.ok(v[0] / top < 0.04, `en çok satan ürünün payı ${(v[0] / top).toFixed(3)}`);
    assert.equal(r.kontrol.filter(k => k.ihlal).length, 0);
  });
}
