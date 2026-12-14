// MCP protokol testi: sunucuyu başlatır, dört aracı çağırır; izinli klasör ve üzerine yazmama korumaları.
// Web ile MCP'nin aynı tarifle bayt bayt aynı CSV'yi ürettiği de burada doğrulanır.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, readdir } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
import { uret } from '../web/js/uret.js';
import { csv } from '../web/js/disa.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const req = createRequire(path.join(here, '../mcp/package.json'));
const { Client } = await import(pathToFileURL(req.resolve('@modelcontextprotocol/client')).href);
const { StdioClientTransport } = await import(pathToFileURL(req.resolve('@modelcontextprotocol/client/stdio')).href);

test('MCP: listele, önizle, üret, sözlük; korumalar; web ile aynı çıktı', async () => {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'sentetik-'));
  const client = new Client({ name: 'test', version: '1.0.0' });
  await client.connect(new StdioClientTransport({ command: process.execPath, args: [path.join(here, '../mcp/server.mjs'), dir] }));
  const call = async (name, args) => { const r = await client.callTool({ name, arguments: args }); return { text: r.content[0].text, err: !!r.isError }; };
  try {
    assert.deepEqual((await client.listTools()).tools.map(x => x.name).sort(), ['senaryolari_listele', 'veri_onizle', 'veri_sozlugu', 'veri_uret']);
    const l = await call('senaryolari_listele', {});
    assert.match(l.text, /## eticaret: E-ticaret/); assert.match(l.text, /ayar\.iade: İade oranı/); assert.match(l.text, /yetim \(Yetim kayıt\)/);
    const o = await call('veri_onizle', { senaryo: 'depo', boyut: 3000, tohum: 5, tablo: 'toplama_gorevi', satir: 3 });
    assert.match(o.text, /Bütünlük kontrollerinin hepsi geçti/); assert.match(o.text, /\| gorev_id \| depo_kodu/);
    const hedef = path.join(dir, 'eticaret_set');
    const u = await call('veri_uret', { senaryo: 'eticaret', boyut: 800, tohum: 42, kirlilik: 'orta', hedef, bicimler: ['csv', 'sql'], diyalektler: ['postgres', 'sqlite'] });
    assert.match(u.text, /Kaydedildi/);
    assert.deepEqual((await readdir(hedef)).sort(), ['README.md', 'kirli', 'tarif.json', 'temiz']);
    assert.deepEqual((await readdir(path.join(hedef, 'temiz', 'sql'))).sort(), ['eticaret_postgres.sql', 'eticaret_sqlite.sql']);
    assert.match(await readFile(path.join(hedef, 'kirli', 'hata_anahtari.csv'), 'utf8'), /^﻿satir_no;tablo;birincil_anahtar/);
    // web ile aynı tarif → aynı CSV baytları
    const tarif = JSON.parse(await readFile(path.join(hedef, 'tarif.json'), 'utf8'));
    const web = uret(tarif);
    assert.equal(await readFile(path.join(hedef, 'temiz', 'csv', 'siparis.csv'), 'utf8'), csv(web.tablolar.find(t => t.ad === 'siparis')));
    // üzerine yazma yok, izinli klasör dışı yok, dönem sınırı
    const again = await call('veri_uret', { senaryo: 'eticaret', boyut: 800, hedef });
    assert.ok(again.err && /üzerine yazılmaz/.test(again.text));
    const disari = await call('veri_uret', { senaryo: 'ik', boyut: 50, hedef: path.join(os.tmpdir(), 'baska-' + Date.now()) });
    assert.ok(disari.err && /İzinli klasörlerin dışına/.test(disari.text));
    const yil = await call('veri_onizle', { senaryo: 'ik', boyut: 50, bas: '2018-01-01', bit: '2019-01-01' });
    assert.ok(yil.err && /2020-2027/.test(yil.text));
    // S33: en kısa dönem; S15: depoda boyuta bağlı varsayılan dönem
    const kisa = await call('veri_onizle', { senaryo: 'eticaret', boyut: 50, bas: '2026-01-01', bit: '2026-01-10' });
    assert.ok(kisa.err && /çok kısa/.test(kisa.text) && /2026-01-31/.test(kisa.text), kisa.text);
    assert.match(l.text, /kucuk 2026-10-01 → 2026-10-31, orta 2026-08-01 → 2026-10-31, buyuk 2026-05-01 → 2026-10-31/);
    assert.match(l.text, /En kısa dönem: 3 ay/);
    // S41: İngilizce pakette dosya ve klasör adları İngilizce
    const hedefEn = path.join(dir, 'depo_en');
    assert.match((await call('veri_uret', { senaryo: 'depo', boyut: 2000, tohum: 3, kirlilik: 'hafif', dil: 'en', hedef: hedefEn, bicimler: ['csv', 'sql'] })).text, /Saved/);
    assert.deepEqual((await readdir(hedefEn)).sort(), ['README.md', 'clean', 'dirty', 'recipe.json']);
    assert.deepEqual((await readdir(path.join(hedefEn, 'dirty', 'sql'))).sort(), ['warehouse_tsql_raw.sql']);
    assert.ok((await readdir(path.join(hedefEn, 'dirty'))).includes('error_key.csv'));
    const s = await call('veri_sozlugu', { senaryo: 'ik', boyut: 50, dil: 'en' });
    assert.match(s.text, /# Synthetic Data Workshop: Human resources/); assert.match(s.text, /Labour|İş Kanunu|md\. 53/);
  } finally { await client.close(); }
});
