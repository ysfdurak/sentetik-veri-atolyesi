// Büyük İK verisi: süre kişi sayısıyla doğru orantılı artmalı, kimsenin yüzlerce doğrudan bağlısı olmamalı (23 Aralık 2026).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { uret } from '../web/js/uret.js';

for (const bolge of ['tr', 'intl']) test(`İK 20 bin kişi (${bolge}): süre, ekip büyüklüğü, yönetici bağları`, () => {
  const t0 = performance.now(), r = uret({ senaryo: 'ik', boyut: 20000, tohum: 11, bolge }), sure = performance.now() - t0;
  assert.ok(sure < 25000, `${Math.round(sure)} ms (yerelde ~5 sn; eskiden ~40 sn)`);
  const p = r.tablolar.find(t => t.ad === 'personel'), kol = f => p.sutunlar.findIndex(f);
  const yon = kol(c => c.ad.startsWith('yonetici')), cik = kol(c => /^(isten_)?cikis|^ayrilis/.test(c.ad)), dep = kol(c => c.ad.startsWith('departman'));
  assert.ok(yon > 0 && cik > 0 && dep > 0);
  const kisi = new Map(p.satirlar.map(s => [s[0], s])), ekip = new Map();
  for (const s of p.satirlar) if (s[yon] && !s[cik]) {
    const y = kisi.get(s[yon]);
    assert.ok(y && !y[cik], `çalışan ${s[0]} ayrılmış ya da olmayan yöneticiye bağlı`);
    assert.equal(y[dep], s[dep], 'yönetici aynı departmandan');
    ekip.set(s[yon], (ekip.get(s[yon]) || 0) + 1);
  }
  const sirali = [...ekip.values()].sort((a, b) => a - b);
  assert.ok(sirali.at(-1) <= 150, `en kalabalık ekip ${sirali.at(-1)} (eskiden binlerce)`);
  assert.ok(sirali[Math.floor(sirali.length * 0.95)] <= 20, 'yöneticilerin %95\'inin ekibi en çok 20 kişi');
});
