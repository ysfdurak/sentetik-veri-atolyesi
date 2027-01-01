// Çeviri kataloğu denetimi (anahtar tabanlı, web/js/i18n.js): TR ve EN aynı anahtarlar, aynı yer tutucular,
// İngilizcede Türkçe harf yok; HTML'deki ve koddaki her anahtar katalogda. Eksik İngilizce anahtar sessizce Türkçeye düşerdi.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { DICT, TUR_ADLARI } from '../web/js/i18n.js';

const holders = s => [...s.matchAll(/\{(\w+)\}/g)].map(m => m[1]).sort().join(',');

test('i18n: TR ve EN aynı anahtarları ve yer tutucuları taşır', () => {
  assert.deepEqual(Object.keys(DICT.en).filter(k => !(k in DICT.tr)), [], 'İngilizcede fazladan anahtar');
  assert.deepEqual(Object.keys(DICT.tr).filter(k => !(k in DICT.en)), [], 'İngilizcede eksik anahtar');
  for (const k of Object.keys(DICT.tr)) assert.equal(holders(DICT.en[k]), holders(DICT.tr[k]), k);
  assert.deepEqual(Object.keys(TUR_ADLARI.en).sort(), Object.keys(TUR_ADLARI.tr).sort());
});

test('i18n: İngilizce metinde Türkçe harf yok (dil düğmesi ve kurgusal şirket adı dışında)', () => {
  const izin = /Türkçe|Türkiye|Yıldız Ev & Yaşam/g; // Türkiye: ülkenin resmî İngilizce adı (veri bölgesi)
  for (const [k, v] of [...Object.entries(DICT.en), ...Object.entries(TUR_ADLARI.en)]) assert.doesNotMatch(v.replace(izin, ''), /[çğıöşüÇĞİÖŞÜ]/, `${k}: ${v}`);
});

test('i18n: HTML ve koddaki her anahtar katalogda', async () => {
  const kok = new URL('../web/', import.meta.url);
  const html = await readFile(new URL('index.html', kok), 'utf8');
  const anahtar = new Set([...html.matchAll(/data-i18n="([^"]+)"/g)].map(m => m[1]));
  for (const f of (await readdir(new URL('js/', kok))).filter(x => x.endsWith('.js'))) {
    const s = await readFile(new URL('js/' + f, kok), 'utf8');
    for (const m of s.matchAll(/\bL\('([\w.]+)'[,)]/g)) anahtar.add(m[1]);
  }
  // birleştirilerek kurulan anahtarlar: tarif doğrulamasının kodları ('v.' + kod), boyut, düzey, mevsim, sekme, eğilim notu
  for (const k of ['bicim', 'senaryo', 'boyutMin', 'boyutMinDonem', 'boyutMax', 'tarih', 'tohum', 'mevsim', 'ayar', 'kirlilik', 'tur', 'turBos', 'bicimBos', 'diyBos']) anahtar.add('v.' + k);
  for (const k of ['kucuk', 'orta', 'buyuk', 'ozel']) anahtar.add('boyut.' + k);
  for (const k of ['yok', 'hafif', 'orta', 'agir']) anahtar.add('kir.' + k);
  for (const k of ['0', '1', '1.5']) anahtar.add('mevsim.' + k);
  for (const k of ['onizleme', 'iliski', 'egilim', 'dogrulama', 'anahtar', 'sozluk']) anahtar.add('tab.' + k);
  for (const k of ['eg.not.depo', 'eg.not.ik', 'err.donem', 'err.donemYil', 'err.donemKisa', 'err.tooLarge', 'sum.sapma1', 'sum.sapmaN', 'eg.baslikGun', 'eg.notGun']) anahtar.add(k);
  for (const k of ['eticaret', 'depo', 'ik']) anahtar.add('v.donemKisa.' + k);
  for (const k of ['eksikNull', 'eksikBos', 'eksikMetin', 'yetim', 'tarihMantik', 'kopya', 'bosluk', 'buyukKucuk', 'karakter', 'ilYazim', 'tarihBicimi', 'sayiMetin', 'aykiri']) anahtar.add('not.' + k);
  assert.ok(anahtar.size > 60);
  for (const k of anahtar) assert.ok(k in DICT.tr && k in DICT.en, `katalogda yok: ${k}`);
});
