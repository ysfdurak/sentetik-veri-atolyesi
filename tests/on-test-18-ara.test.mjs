// Ön test (18 Aralık 2026): tarif dosyasındaki geçersiz değerler sessizce düzeltilmez, garip senaryo adı sayfayı çökertmez.
import test from 'node:test';
import assert from 'node:assert/strict';
import { tarifSorunlari, tarifDuzelt, tanimAl, varsayilanDonem, uret } from '../web/js/uret.js';
import { t } from '../web/js/i18n.js';

test('Object.prototype adlı senaryo ("toString", "constructor") çökertmez, "bilinmeyen senaryo" der', () => {
  for (const ad of ['toString', 'constructor', 'hasOwnProperty', '__proto__']) {
    assert.deepEqual(tarifSorunlari({ senaryo: ad }).map(p => p.kod), ['senaryo'], ad);
    assert.equal(tarifDuzelt({ senaryo: ad }).senaryo, 'eticaret', ad);
    assert.ok(tanimAl(ad, 'tr').ana, ad);
    assert.equal(varsayilanDonem(ad, 'kucuk').length, 2, ad);
  }
});

test('düz metin kirlilik ("agir") ve bilinmeyen dil sessizce "hafif"/"tr" olmaz, sorun olarak döner', () => {
  assert.deepEqual(tarifSorunlari({ senaryo: 'depo', kirlilik: 'agir' }).map(p => p.kod), ['kirlilikBicim']);
  assert.deepEqual(tarifSorunlari({ senaryo: 'depo', kirlilik: ['agir'] }).map(p => p.kod), ['kirlilikBicim']);
  assert.deepEqual(tarifSorunlari({ senaryo: 'depo', dil: '<img src=x>' }).map(p => p.kod), ['dil']);
  // geçerli biçimler değişmedi
  assert.deepEqual(tarifSorunlari({ senaryo: 'depo', kirlilik: { duzey: 'agir' }, dil: 'en' }), []);
  assert.deepEqual(tarifSorunlari({ senaryo: 'depo', kirlilik: null, dil: null }), []);
  // indirilen tarif.json kendisi geçerli kalır
  const r = uret({ senaryo: 'depo', boyut: 'kucuk', tohum: 5, kirlilik: { duzey: 'orta' } });
  assert.deepEqual(tarifSorunlari(JSON.parse(JSON.stringify(r.tarif))), []);
});

test('yeni sorun kodlarının iki dilde metni var', () => {
  for (const dil of ['tr', 'en']) for (const k of ['v.dil', 'v.kirlilikBicim']) assert.notEqual(t(dil, k, { deger: 'x' }), k, `${dil} ${k}`);
  assert.notEqual(t('tr', 'v.dil'), t('en', 'v.dil'));
});
