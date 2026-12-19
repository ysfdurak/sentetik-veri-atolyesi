// 19 Aralık 2026 kullanıcı kararları: bilinmeyen ayar uyarısı; 2028-2030 bayram tarihleri.
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import os from 'node:os';
import { mkdtemp } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
import { uret, tarifSorunlari, tarifUyarilari } from '../web/js/uret.js';
import { gun, gunBilgisi, donemKontrol, MAX_YIL, BAYRAM } from '../web/js/takvim.js';

test('bilinmeyen ayar: üretim yapılır, uyarı döner, değer varsayılandır', () => {
  const t = { senaryo: 'eticaret', boyut: 200, tohum: 3, ayar: { iade_orani: 10, iade: 12 } };
  assert.deepEqual(tarifSorunlari(t), [], 'reddedilmez');
  assert.deepEqual(tarifUyarilari(t), [{ kod: 'ayarYok', ayarlar: ['iade_orani'], senaryo: 'eticaret', bolge: 'tr' }]);
  const r = uret(t);
  assert.deepEqual(r.uyarilar, tarifUyarilari(t));
  assert.equal(r.tarif.ayar.iade, 12); assert.ok(!('iade_orani' in r.tarif.ayar));
  // Türkiye ayarı International İK'da: tarif taşınabilir kalır, ama söylenir
  const i = { senaryo: 'ik', bolge: 'intl', boyut: 50, ayar: { taban: 30000 } };
  assert.deepEqual(tarifSorunlari(i), []);
  assert.deepEqual(tarifUyarilari(i).map(u => u.ayarlar), [['taban']]);
  // bilinen ayarda ya da ayarsız tarifte uyarı yok
  assert.deepEqual(tarifUyarilari({ senaryo: 'depo', ayar: { verim: 90 } }), []);
  assert.deepEqual(tarifUyarilari({ senaryo: 'depo' }), []);
  assert.deepEqual(tarifUyarilari(null), []);
  // "toString" gibi nesne anahtarları da bilinmeyen sayılır (Object.hasOwn)
  assert.deepEqual(tarifUyarilari({ senaryo: 'depo', ayar: JSON.parse('{"__proto__": 1, "toString": 2}') })[0].ayarlar.sort(), ['__proto__', 'toString']);
});

test('MCP: bilinmeyen ayar uyarısı yanıtta, üretim yapılır', async () => {
  const here = path.dirname(fileURLToPath(import.meta.url));
  const req = createRequire(path.join(here, '../mcp/package.json'));
  const { Client } = await import(pathToFileURL(req.resolve('@modelcontextprotocol/client')).href);
  const { StdioClientTransport } = await import(pathToFileURL(req.resolve('@modelcontextprotocol/client/stdio')).href);
  const dir = await mkdtemp(path.join(os.tmpdir(), 'sentetik-uyari-'));
  const client = new Client({ name: 'test', version: '1.0.0' });
  await client.connect(new StdioClientTransport({ command: process.execPath, args: [path.join(here, '../mcp/server.mjs'), dir] }));
  try {
    const r = await client.callTool({ name: 'veri_onizle', arguments: { senaryo: 'eticaret', boyut: 200, ayar: { iade_orani: 10 } } });
    assert.ok(!r.isError, r.content[0].text);
    assert.match(r.content[0].text, /iade_orani/); assert.match(r.content[0].text, /varsayılan/);
    const e = await client.callTool({ name: 'veri_onizle', arguments: { senaryo: 'eticaret', boyut: 200, ayar: { iade_orani: 10 }, dil: 'en' } });
    assert.match(e.content[0].text, /not in this scenario/);
    const y = await client.callTool({ name: 'veri_onizle', arguments: { senaryo: 'eticaret', boyut: 200 } });
    assert.doesNotMatch(y.content[0].text, /varsayılan kullanıldı/);
  } finally { await client.close(); }
});

test('bayram tarihleri 2028-2030 (Diyanet dinî günler listesi)', () => {
  assert.equal(MAX_YIL, 2030);
  assert.deepEqual([2028, 2029, 2030].map(y => [BAYRAM.ramazan[y], BAYRAM.kurban[y]]),
    [['2028-02-26', '2028-05-05'], ['2029-02-14', '2029-04-24'], ['2030-02-04', '2030-04-13']]);
  const b = iso => gunBilgisi(gun(iso)).bayram;
  assert.equal(b('2028-02-28'), 'ramazan'); assert.equal(b('2028-02-29'), null);
  assert.equal(b('2030-04-16'), 'kurban'); assert.equal(b('2030-04-17'), null);
  assert.ok(gunBilgisi(gun('2029-04-20')).bayramOncesi);
  assert.doesNotThrow(() => donemKontrol('2028-01-01', '2030-12-31'));
  assert.throws(() => donemKontrol('2030-06-01', '2031-01-31'), e => e.code === 'donemYil');
  assert.equal(uret({ senaryo: 'eticaret', boyut: 300, bas: '2029-01-01', bit: '2029-03-31', tohum: 1 }).tarif.bit, '2029-03-31');
});
