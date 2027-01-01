// Sentetik Veri Atölyesi çekirdek testleri: tekrar üretilebilirlik, bütünlük (50 tohum), gerçekçilik,
// kirli sürüm ve cevap anahtarı, dışa aktarım (CSV, Excel, SQL'in gerçekten çalışması), gizlilik ve hız.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { uret } from '../web/js/uret.js';
import { anahtarUygula, mojibake } from '../web/js/kirlet.js';
import { csv, csvHucre, xlsx, sql, DIYALEKTLER } from '../web/js/disa.js';
import { gun, gunBilgisi, isGunuSay, ayAnahtari } from '../web/js/takvim.js';
import { ILLER } from '../web/js/sozluk.js';

const req = createRequire(new URL('../mcp/package.json', import.meta.url));
const JSZip = req('jszip');
const ozet = r => createHash('sha256').update(JSON.stringify(r.tablolar.map(t => t.satirlar))).digest('hex');
const tab = (r, ad) => r.tablolar.find(t => t.ad === ad);
const KUCUK = { eticaret: 1500, depo: 8000, ik: 80 };

test('tekrar üretilebilirlik: aynı tarif aynı veriyi, farklı tohum farklı veriyi verir', () => {
  for (const senaryo of ['eticaret', 'depo', 'ik']) {
    const a = uret({ senaryo, boyut: KUCUK[senaryo], tohum: 7, kirlilik: { duzey: 'orta' } });
    const b = uret({ senaryo, boyut: KUCUK[senaryo], tohum: 7, kirlilik: { duzey: 'orta' } });
    assert.equal(ozet(a), ozet(b), senaryo);
    assert.equal(JSON.stringify(a.kirli.anahtar), JSON.stringify(b.kirli.anahtar), senaryo + ' anahtar');
    assert.notEqual(ozet(uret({ senaryo, boyut: KUCUK[senaryo], tohum: 8 })), ozet(a), senaryo + ' tohum');
  }
  // alt tohum: iade oranını değiştirmek müşteri ve ürün tablolarını değiştirmez
  const x = uret({ senaryo: 'eticaret', boyut: 1500, tohum: 3, ayar: { iade: 7 } }), y = uret({ senaryo: 'eticaret', boyut: 1500, tohum: 3, ayar: { iade: 20 } });
  assert.deepEqual(tab(x, 'musteri').satirlar, tab(y, 'musteri').satirlar);
  assert.deepEqual(tab(x, 'urun').satirlar, tab(y, 'urun').satirlar);
  assert.ok(tab(y, 'iade').satirlar.length > tab(x, 'iade').satirlar.length * 2);
});

test('bütünlük: üç senaryo × 50 tohum, temiz sürümde hiçbir kontrol ihlali yok', () => {
  for (const senaryo of ['eticaret', 'depo', 'ik']) for (let tohum = 1; tohum <= 50; tohum++) {
    const r = uret({ senaryo, boyut: KUCUK[senaryo], tohum, kirlilik: { duzey: 'yok' } });
    const ih = r.kontrol.filter(k => k.ihlal);
    assert.equal(ih.length, 0, `${senaryo} tohum ${tohum}: ${ih.map(k => k.ad.tr + '=' + k.ihlal).join(', ')}`);
    assert.ok(r.kontrol.length >= 8);
  }
});

test('gerçekçilik: hedefler toleransta; Kasım zirvesi, Ocak düşüşü; bayram günleri düşük', () => {
  for (const senaryo of ['eticaret', 'depo', 'ik']) {
    const r = uret({ senaryo, boyut: 'kucuk' });
    for (const h of r.hedefler) if (h.hedef != null) assert.ok(Math.abs(h.gercek - h.hedef) <= Math.abs(h.hedef) * h.tol, `${senaryo}: ${h.ad.tr} hedef ${h.hedef} gerçek ${h.gercek}`);
  }
  const r = uret({ senaryo: 'eticaret', boyut: 'orta', ayar: { buyume: 0 } });
  const ay = new Map(), gunluk = new Map();
  for (const s of tab(r, 'siparis').satirlar) { const g = gun(s[3].slice(0, 10)); const k = ayAnahtari(g); ay.set(k, (ay.get(k) || 0) + 1); gunluk.set(g, (gunluk.get(g) || 0) + 1); }
  const ort = [...ay.values()].reduce((a, b) => a + b, 0) / ay.size;
  assert.ok(ay.get('2025-11') > ort * 1.2, 'Kasım zirvesi');
  assert.ok(ay.get('2025-01') < ort && ay.get('2026-01') < ort, 'Ocak düşüşü');
  const ortGun = (f) => { const v = [...gunluk.entries()].filter(([g]) => f(gunBilgisi(g))).map(x => x[1]); return v.reduce((a, b) => a + b, 0) / v.length; };
  assert.ok(ortGun(b => b.bayram) < ortGun(b => b.bayramOncesi) * 0.75, 'bayram günleri bayram öncesinden düşük');
  assert.ok(ortGun(b => b.efsaneCuma) > ortGun(b => b.ay === 11 && !b.efsaneCuma && !b.efsaneHafta) * 2, 'Efsane Cuma');
  // il payı nüfusla orantılı (İstanbul ≈ %18,3)
  const ist = tab(r, 'musteri').satirlar.filter(x => x[6] === 'İstanbul').length / tab(r, 'musteri').satirlar.length;
  assert.ok(Math.abs(ist - 15655924 / ILLER.reduce((a, x) => a + x[2], 0)) < 0.015);
});

test('takvim: Efsane Cuma, bayram ve iş günü hesabı', () => {
  assert.equal(gunBilgisi(gun('2025-11-28')).efsaneCuma, true);
  assert.equal(gunBilgisi(gun('2026-11-27')).efsaneCuma, true);
  assert.equal(gunBilgisi(gun('2026-03-20')).bayram, 'ramazan');
  assert.equal(gunBilgisi(gun('2026-05-30')).bayram, 'kurban');
  assert.equal(gunBilgisi(gun('2026-05-31')).bayram, null);
  assert.equal(isGunuSay(gun('2026-03-16'), gun('2026-03-27')), 9, 'Ramazan Bayramı cuması düşülür');
  assert.equal(isGunuSay(gun('2025-10-27'), gun('2025-10-31')), 4, '29 Ekim düşülür');
  assert.throws(() => uret({ senaryo: 'ik', bas: '2019-01-01', bit: '2020-12-31' }), e => e.code === 'donemYil');
  assert.equal(uret({ senaryo: 'ik', boyut: 50, bas: '2025-13-45' }).tarif.bas, '2023-01-01', 'geçersiz tarih varsayılana düşer');
  assert.equal(uret({ senaryo: 'ik', boyut: 50, bas: '2025-02-30' }).tarif.bas, '2023-01-01');
});

test('kirli sürüm: her hata anahtarda; anahtar uygulanınca veri temiz sürüme birebir döner', () => {
  for (const senaryo of ['eticaret', 'depo', 'ik']) for (const duzey of ['hafif', 'orta', 'agir']) {
    const r = uret({ senaryo, boyut: KUCUK[senaryo], tohum: 11, kirlilik: { duzey } });
    assert.ok(r.kirli.toplam > 0);
    for (const a of r.kirli.anahtar.slice(0, 3000)) {
      if (!a.sutun) continue;
      const t = r.kirli.tablolar.find(x => x.ad === a.tablo), ci = t.sutunlar.findIndex(c => c.ad === a.sutun);
      assert.deepEqual(t.satirlar[a.satir - 2][ci], a.kirli, `${senaryo} ${a.tur} satır ${a.satir}`);
      assert.notDeepEqual(a.temiz, a.kirli);
    }
    const geri = anahtarUygula(r.kirli.tablolar, r.kirli.anahtar);
    geri.forEach((t, i) => assert.deepEqual(t.satirlar, r.tablolar[i].satirlar, `${senaryo}/${duzey}/${t.ad}`));
  }
  // yalnız seçilen türler
  const r = uret({ senaryo: 'eticaret', boyut: 1500, kirlilik: { duzey: 'orta', turler: ['karakter', 'yetim'] } });
  assert.deepEqual(Object.entries(r.kirli.ozet).filter(([, v]) => v).map(x => x[0]).sort(), ['karakter', 'yetim']);
  assert.equal(mojibake('Gümüşhane'), 'GÃ¼mÃ¼ÅŸhane');
});

test('CSV: Türkçe Excel biçimi, tırnaklama, formül koruması', () => {
  const r = uret({ senaryo: 'eticaret', boyut: 1500, kirlilik: { duzey: 'agir' } });
  const c = csv(r.kirli.tablolar.find(t => t.ad === 'musteri'));
  assert.ok(c.startsWith('﻿musteri_id;ad;soyad'));
  assert.equal(csvHucre('=HYPERLINK("x")', ';'), `"'=HYPERLINK(""x"")"`);
  assert.equal(csvHucre('@SUM(1)', ';'), "'@SUM(1)");
  assert.equal(csvHucre('-1.234,50', ';'), '-1.234,50', 'negatif sayı metni korunur');
  assert.equal(csvHucre('-', ';'), '-');
  assert.equal(csvHucre(' Ankara', ';'), '" Ankara"', 'baştaki boşluk tırnakla korunur');
  assert.equal(csvHucre(1234.5, ';', 'virgul'), '1234,5');
  // satır sayısı: başlık + satırlar (tırnak içinde satır sonu yok)
  assert.equal(c.trim().split('\r\n').length, r.kirli.tablolar.find(t => t.ad === 'musteri').satirlar.length + 1);
});

test('Excel: metinler satır içi metin, tarihler tarih hücresi, formül yok', async () => {
  const r = uret({ senaryo: 'ik', boyut: 80, kirlilik: { duzey: 'agir' } });
  const bytes = await xlsx(JSZip, r.kirli.tablolar);
  const z = await JSZip.loadAsync(bytes);
  const x = await z.file(`xl/worksheets/sheet${r.kirli.tablolar.findIndex(t => t.ad === 'personel') + 1}.xml`).async('string');
  assert.ok(!/<f>/.test(x), 'formül hücresi yok');
  assert.match(x, /t="inlineStr"><is><t xml:space="preserve">S00001</);
  assert.match(x, / s="2"><v>\d+<\/v>/, 'tarih hücresi');
  assert.match(await z.file('xl/workbook.xml').async('string'), /name="personel"/);
});

test('SQL: SQLite betiği gerçekten çalışır, yabancı anahtarlar tutar; altı diyalekt üretilir', async () => {
  const { DatabaseSync } = await import('node:sqlite');
  for (const senaryo of ['eticaret', 'depo', 'ik']) {
    const r = uret({ senaryo, boyut: KUCUK[senaryo], kirlilik: { duzey: 'orta' } });
    const db = new DatabaseSync(':memory:'); db.exec('PRAGMA foreign_keys = ON');
    db.exec(sql(r.tablolar, 'sqlite'));
    for (const t of r.tablolar) assert.equal(db.prepare(`SELECT COUNT(*) n FROM ${t.ad}`).get().n, t.satirlar.length, `${senaryo}.${t.ad}`);
    assert.equal(db.prepare('PRAGMA foreign_key_check').all().length, 0);
    const ham = new DatabaseSync(':memory:'); ham.exec(sql(r.kirli.tablolar, 'sqlite', { ham: true }));
    for (const t of r.kirli.tablolar) assert.equal(ham.prepare(`SELECT COUNT(*) n FROM ${t.ad}_ham`).get().n, t.satirlar.length);
    for (const d of DIYALEKTLER) { const s = sql(r.tablolar, d); assert.ok(s.length > 1000); if (d === 'tsql') assert.match(s, /N'/); if (d === 'oracle') assert.match(s, /INSERT ALL/); }
  }
  // 500 satırlık parçayı aşan boyut: yönetici sonraki parçada kalabilir (1 Ocak 2027)
  for (const bolge of ['tr', 'intl']) for (const dil of ['tr', 'en']) {
    const r = uret({ senaryo: 'ik', bolge, boyut: 'orta', kirlilik: { duzey: 'yok' } }), p = r.tablolar.find(t => t.ad === 'personel'), db = new DatabaseSync(':memory:');
    db.exec('PRAGMA foreign_keys = ON'); db.exec(sql(r.tablolar, 'sqlite', { dil }));
    const ic = new DatabaseSync(':memory:'); ic.exec('PRAGMA foreign_keys = ON; BEGIN;'); ic.exec(sql(r.tablolar, 'sqlite', { dil })); ic.exec('COMMIT;');   // açık işlemin içinde de yüklenir
    assert.equal(ic.prepare(`SELECT COUNT(*) n FROM ${dil === 'en' ? p.en : p.ad}`).get().n, p.satirlar.length);
    assert.ok(p.satirlar.length > 500); assert.equal(db.prepare(`SELECT COUNT(*) n FROM ${dil === 'en' ? p.en : p.ad}`).get().n, p.satirlar.length, bolge);
  }
  // depo verisinde örnek rapor (Sorgu Haritası örneğinin SQLite karşılığı) sonuç döndürür
  const r = uret({ senaryo: 'depo', boyut: 'kucuk', kirlilik: { duzey: 'yok' } });
  const db = new DatabaseSync(':memory:'); db.exec(sql(r.tablolar, 'sqlite'));
  const sonuc = db.prepare(`WITH toplama AS (SELECT t.depo_kodu, t.vardiya, date(t.bitis_zamani) gun, COUNT(*) satir, SUM((julianday(t.bitis_zamani) - julianday(t.baslangic_zamani)) * 24) saat
      FROM toplama_gorevi t WHERE strftime('%Y', t.bitis_zamani) = '2026' AND t.durum = 'TAMAMLANDI' GROUP BY 1, 2, 3)
    SELECT d.depo_adi, AVG(tp.satir / tp.saat) verim, MAX(h.saatlik_hedef) hedef FROM toplama tp JOIN depo d ON d.depo_kodu = tp.depo_kodu
    JOIN verim_hedefi h ON h.depo_kodu = tp.depo_kodu AND h.vardiya = tp.vardiya WHERE d.aktif = 1 GROUP BY 1`).all();
  assert.equal(sonuc.length, 4, 'dört aktif depo');
  for (const x of sonuc) assert.ok(x.verim > 40 && x.verim < 160, `${x.depo_adi} verim ${x.verim}`);
});

test('gizlilik: kimlik ve telefon yok, e-postalar .test alan adında', () => {
  const r = uret({ senaryo: 'eticaret', boyut: 'kucuk', kirlilik: { duzey: 'yok' } });
  for (const t of r.tablolar) for (const c of t.sutunlar) assert.ok(!/tc|kimlik|telefon|tel_|iban|kart_no/i.test(c.ad), c.ad);
  const m = tab(r, 'musteri'); const ei = m.sutunlar.findIndex(c => c.ad === 'e_posta');
  for (const x of m.satirlar) assert.match(x[ei], /^[a-z0-9.]+@[a-z]+\.test$/);
  assert.equal(new Set(m.satirlar.map(x => x[ei])).size, m.satirlar.length, 'e-postalar benzersiz');
});

test('hız: 100 bin siparişlik e-ticaret seti 10 saniyenin altında', () => {
  const t0 = performance.now(); const r = uret({ senaryo: 'eticaret', boyut: 100000, kirlilik: { duzey: 'hafif' } }); const ms = performance.now() - t0;
  assert.ok(r.toplam > 350000, `${r.toplam} satır`);
  assert.ok(ms < 10000, `${Math.round(ms)} ms`);
});
