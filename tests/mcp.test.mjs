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
    // MCP turu 4c: binde hedef "0.00" yazılmasın (varsayılan 4 ‰)
    assert.match(o.text, /Toplama hata oranı: hedef 4\.00 ‰ · gerçekleşen \d+\.\d\d ‰/);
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
    // yanlış yazılan tablo adı sessizce ana tabloya dönmez (1 Ocak 2027)
    const yanlis = await call('veri_onizle', { senaryo: 'ik', boyut: 20, tablo: 'personal' });
    assert.ok(yanlis.err && /Tablo bulunamadı.*personal.*personel/.test(yanlis.text), yanlis.text);
    for (const x of [{ tablo: 'employee', dil: 'en' }, { tablo: 'personel' }, {}]) { const y = await call('veri_onizle', { senaryo: 'ik', boyut: 20, ...x }); assert.ok(!y.err, y.text); }
    // depo: döneme göre en az satır
    const az = await call('veri_onizle', { senaryo: 'depo', boyut: 20 }); assert.ok(az.err && /boyut ≥ 93 \(31 günlük/.test(az.text), az.text);
    // aynı hedefe eş zamanlı çağrılardan yalnız biri yazar
    const ayni = path.join(dir, 'ayni'), es = await Promise.all(Array.from({ length: 8 }, (_, tohum) => call('veri_uret', { senaryo: 'ik', boyut: 20, tohum, hedef: ayni, bicimler: ['csv'] })));
    assert.equal(es.filter(x => !x.err).length, 1); assert.ok(es.filter(x => x.err).every(x => /Hedef zaten var/.test(x.text)));
    assert.ok(es.find(x => !x.err).text.includes(`tohum ${JSON.parse(await readFile(path.join(ayni, 'tarif.json'), 'utf8')).tohum}`));
    // üzerine yazma yok, izinli klasör dışı yok, dönem sınırı
    const again = await call('veri_uret', { senaryo: 'eticaret', boyut: 800, hedef });
    assert.ok(again.err && /üzerine yazılmaz/.test(again.text));
    const disari = await call('veri_uret', { senaryo: 'ik', boyut: 50, hedef: path.join(os.tmpdir(), 'baska-' + Date.now()) });
    assert.ok(disari.err && /İzinli klasörlerin dışına/.test(disari.text));
    const yil = await call('veri_onizle', { senaryo: 'ik', boyut: 50, bas: '2018-01-01', bit: '2019-01-01' });
    assert.ok(yil.err && /2020-2030/.test(yil.text));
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
    // 0.4.0: veri bölgesi; 0.5.0: International üç senaryoda
    for (const sen of ['eticaret', 'depo', 'ik']) assert.match(l.text, new RegExp(`## ${sen} \\(bolge: intl\\): .* · International`));
    assert.doesNotMatch(l.text, /intl henüz yok/); assert.match(l.text, /ayar\.zam: .*\(3\.5; 0–20\)/);
    const io = await call('veri_onizle', { senaryo: 'eticaret', bolge: 'intl', boyut: 400, tohum: 2, dil: 'en', tablo: 'orders', satir: 2 });
    assert.ok(!io.err, io.text); assert.match(io.text, /International/); assert.match(io.text, /\| order_id \| order_no \| customer_id \| country_code/); assert.match(io.text, /All integrity checks passed/);
    const id = await call('veri_onizle', { senaryo: 'depo', bolge: 'intl', boyut: 2000, dil: 'en', tablo: 'pick_task', satir: 2 });
    assert.ok(!id.err, id.text); assert.match(id.text, /International/); assert.match(id.text, /\| task_id \| warehouse_code \| country_code/); assert.match(id.text, /All integrity checks passed/);
    const ik = await call('veri_onizle', { senaryo: 'ik', bolge: 'intl', boyut: 60, dil: 'en', tablo: 'leave_policy', satir: 6 });
    assert.ok(!ik.err, ik.text); assert.match(ik.text, /Bundesurlaubsgesetz/); assert.match(ik.text, /All integrity checks passed/);
    const hedefIk = path.join(dir, 'intl-ik');
    assert.match((await call('veri_uret', { senaryo: 'ik', bolge: 'intl', boyut: 40, tohum: 3, kirlilik: 'orta', dil: 'en', hedef: hedefIk, bicimler: ['csv', 'sql', 'json'] })).text, /Saved/);
    assert.equal(JSON.parse(await readFile(path.join(hedefIk, 'recipe.json'), 'utf8')).senaryo, 'ik');
    assert.match(await readFile(path.join(hedefIk, 'clean', 'csv', 'leave_policy.csv'), 'utf8'), /Working Time Regulations 1998/);
    const hedefIntl = path.join(dir, 'intl');
    assert.match((await call('veri_uret', { senaryo: 'eticaret', bolge: 'intl', boyut: 300, tohum: 4, kirlilik: 'hafif', hata_turleri: ['paraBirimi', 'ondalik'], dil: 'en', hedef: hedefIntl, bicimler: ['csv'] })).text, /Saved/);
    assert.equal(JSON.parse(await readFile(path.join(hedefIntl, 'recipe.json'), 'utf8')).bolge, 'intl');
    assert.ok((await readdir(path.join(hedefIntl, 'clean', 'csv'))).includes('exchange_rate.csv'));
    const s = await call('veri_sozlugu', { senaryo: 'ik', boyut: 50, dil: 'en' });
    assert.match(s.text, /# Synthetic Data Workshop: Human resources/); assert.match(s.text, /Labour|İş Kanunu|md\. 53/);
  } finally { await client.close(); }
});

// Yanlış yazılan alan sessizce yok sayılırsa araç başka bir işi yapıp başarılı görünür (MCP turu, 24 Aralık 2026).
test('MCP: her araç tanınmayan alanı reddeder ve geçerli alanları söyler', async () => {
  const client = new Client({ name: 'test', version: '1.0.0' });
  await client.connect(new StdioClientTransport({ command: process.execPath, args: [path.join(here, '../mcp/server.mjs'), os.tmpdir()] }));
  try {
    for (const { name } of (await client.listTools()).tools) {
      const r = await client.callTool({ name, arguments: { boyle_bir_alan_yok: 1 } });
      assert.ok(r.isError && /boyle_bir_alan_yok/.test(r.content[0].text) && /Geçerli alanlar/.test(r.content[0].text), name + ': ' + r.content[0].text.slice(0, 200));
    }
  } finally { await client.close(); }
});
