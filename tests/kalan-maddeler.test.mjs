// Çok gözlü taramadan kalan maddeler (14 Aralık 2026, ikinci düzeltme PR'ı): S24, S25, S26, S41, S45, S54, S60-S65.
// Beklenen değerler testte üreticiden bağımsız hesaplanır (yaş, ad tekrarı, desi tablosu, sipariş numarası kalıbı).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { uret, SENARYOLAR } from '../web/js/uret.js';
import { dosyalar } from '../web/js/paket.js';
import { URUN_DESI, KATEGORILER, KADIN, ERKEK, SOYAD } from '../web/js/sozluk.js';

const req = createRequire(new URL('../mcp/package.json', import.meta.url));
const JSZip = req('jszip');
const tab = (r, ad) => r.tablolar.find(t => t.ad === ad);
const sut = (t, ad) => t.sutunlar.findIndex(c => c.ad === ad);
const gunNo = s => Math.floor(Date.parse(s.slice(0, 10) + 'T00:00:00Z') / 86400000);
const TOHUM = [1, 7, 2026, 31337, 0];

test('S24: iade nedenlerinde örtüşen "Ölçü/beden" yok; ev ürünü kataloğunda "beden" geçmez', () => {
  for (const tohum of TOHUM) {
    const r = uret({ senaryo: 'eticaret', boyut: 3000, tohum, kirlilik: { duzey: 'yok' } });
    const t = tab(r, 'iade'), ni = sut(t, 'neden');
    const nedenler = new Set(t.satirlar.map(x => x[ni]));
    assert.ok(nedenler.has('Ölçü uymadı'), tohum);
    for (const n of nedenler) assert.doesNotMatch(n, /beden/i, n);
  }
});

test('S25/S26: aktif çalışanın yöneticisi ayrılmış değil; dönem sonunda aktif çalışan 65 yaşını geçmez', () => {
  for (const tohum of TOHUM) for (const boyut of [150, 1000]) {
    const r = uret({ senaryo: 'ik', boyut, tohum, kirlilik: { duzey: 'yok' } });
    const p = tab(r, 'personel'), bit = gunNo(r.tarif.bit);
    const ayrildi = new Map(p.satirlar.map(x => [x[0], x[7]]));
    for (const x of p.satirlar) {
      if (x[7]) continue;
      if (x[11] != null) assert.equal(ayrildi.get(x[11]), null, `tohum ${tohum}: ${x[0]} → ayrılmış yönetici ${x[11]}`);
      const yas = (bit - gunNo(x[5])) / 365.25;
      assert.ok(yas < 65, `tohum ${tohum}: personel ${x[0]} ${yas.toFixed(1)} yaşında`);
    }
    const k = r.kontrol.find(c => c.ad.tr === 'Aktif çalışanın yöneticisi ayrılmış');
    assert.ok(k && k.ihlal === 0);
  }
});

test('S25: kontrol bozuk veriyi yakalar (ayrılmış yöneticiye bağlı aktif çalışan)', async () => {
  const { kontroller } = await import('../web/js/senaryolar/ik.js');
  const r = uret({ senaryo: 'ik', boyut: 150, tohum: 3, kirlilik: { duzey: 'yok' } });
  const T = Object.fromEntries(r.tablolar.map(t => [t.ad, { ...t, satirlar: t.satirlar.map(x => x.slice()) }]));
  const ayrilan = T.personel.satirlar.find(x => x[7]), aktif = T.personel.satirlar.find(x => !x[7] && x[0] !== ayrilan[0]);
  aktif[11] = ayrilan[0];
  assert.equal(kontroller(T).find(c => c.ad.tr === 'Aktif çalışanın yöneticisi ayrılmış').ihlal, 1);
});

test('S60: ad havuzu geniş; Küçük e-ticarette müşterilerin en çok %25\'i başka biriyle aynı ad soyadı taşır', () => {
  assert.ok(KADIN.length >= 120 && ERKEK.length >= 120 && SOYAD.length >= 200);
  for (const liste of [KADIN, ERKEK, SOYAD]) assert.equal(new Set(liste.map(x => x[0])).size, liste.length, 'havuzda tekrar');
  for (const tohum of TOHUM) {
    const m = tab(uret({ senaryo: 'eticaret', boyut: 'kucuk', tohum, kirlilik: { duzey: 'yok' } }), 'musteri');
    const say = new Map(); for (const x of m.satirlar) { const k = x[1] + ' ' + x[2]; say.set(k, (say.get(k) || 0) + 1); }
    const ortak = m.satirlar.filter(x => say.get(x[1] + ' ' + x[2]) > 1).length / m.satirlar.length;
    assert.ok(ortak < 0.25, `tohum ${tohum}: %${(ortak * 100).toFixed(1)}`);
  }
});

test('S61/S62/S63: ürün adı benzersiz; desi ürün türünün aralığında; kayıtta 18 yaş', () => {
  const turler = KATEGORILER.flatMap(k => k.urunler);
  for (const tur of turler) assert.ok(URUN_DESI[tur], `${tur} desisi yok`);
  // ürün türü addan bağımsız bulunur: en uzun eşleşen tür adı (ör. "Sandalye (2'li)")
  const turBul = ad => turler.filter(t => ad.includes(' ' + t)).sort((a, b) => b.length - a.length)[0];
  for (const tohum of TOHUM) for (const boyut of [5000, 50000]) {
    const r = uret({ senaryo: 'eticaret', boyut, tohum, kirlilik: { duzey: 'yok' } });
    const u = tab(r, 'urun'), ai = sut(u, 'urun_adi'), di = sut(u, 'desi');
    assert.equal(new Set(u.satirlar.map(x => x[ai])).size, u.satirlar.length, `tohum ${tohum}: ürün adı tekrarı`);
    for (const x of u.satirlar) { const [a, b] = URUN_DESI[turBul(x[ai])]; assert.ok(x[di] >= a && x[di] <= b, `${x[ai]} desi ${x[di]}`); }
    const m = tab(r, 'musteri'), yi = sut(m, 'dogum_yili'), ki = sut(m, 'kayit_tarihi');
    for (const x of m.satirlar) assert.ok(Number(x[ki].slice(0, 4)) - x[yi] >= 19, `müşteri ${x[0]}: ${x[yi]} doğumlu, ${x[ki]} kayıt`);
    assert.deepEqual(r.kontrol.filter(k => k.ihlal).map(k => k.ad.tr), []);
  }
});

test('S64: toplama adedi 2-12 arasında azalarak dağılır; saatlik toplama hedefin toleransında', () => {
  for (const tohum of [1, 2026]) {
    const r = uret({ senaryo: 'depo', boyut: 'kucuk', tohum, kirlilik: { duzey: 'yok' } });
    const g = tab(r, 'toplama_gorevi'), ai = sut(g, 'adet');
    const say = new Array(13).fill(0); for (const x of g.satirlar) say[x[ai]]++;
    const tek = say[1] / g.satirlar.length;
    assert.ok(tek > 0.66 && tek < 0.74, `tek adet %${(tek * 100).toFixed(1)}`);
    for (let a = 2; a < 11; a++) assert.ok(say[a] > say[a + 1], `adet ${a}: ${say[a]} ≤ adet ${a + 1}: ${say[a + 1]}`);
    assert.ok(say[2] > 4 * say[6], 'kuyruk düz değil');
    assert.ok(Math.max(...g.satirlar.map(x => x[ai])) <= 12);
    const h = r.hedefler.find(x => x.ad.tr.startsWith('Saatlik toplama'));
    assert.ok(Math.abs(h.gercek - h.hedef) <= h.hedef * h.tol, `${h.gercek} / ${h.hedef}`);
  }
});

test('S65: sipariş numarası iki senaryoda aynı biçimde (SP + yıl + 7 hane); yıl görevin yılı', () => {
  const kalip = /^SP(\d{4})-\d{7}$/;
  const e = tab(uret({ senaryo: 'eticaret', boyut: 800, tohum: 4, kirlilik: { duzey: 'yok' } }), 'siparis');
  for (const x of e.satirlar) assert.match(x[1], kalip);
  const g = tab(uret({ senaryo: 'depo', boyut: 3000, tohum: 4, bas: '2025-12-20', bit: '2026-01-10', kirlilik: { duzey: 'yok' } }), 'toplama_gorevi');
  const si = sut(g, 'siparis_no'), bi = sut(g, 'baslangic_zamani');
  for (const x of g.satirlar) { const m = x[si].match(kalip); assert.ok(m, x[si]); assert.equal(m[1], x[bi].slice(0, 4)); }
  assert.ok(new Set(g.satirlar.map(x => x[si].slice(2, 6))).size === 2, 'yıl dönümü iki yıl');
});

test('S54: yetim kaydın anahtarı inandırıcı (hedef tablodaki en büyük anahtarın biraz üstü) ve gerçekten yetim', () => {
  for (const senaryo of ['eticaret', 'depo', 'ik']) {
    const r = uret({ senaryo, boyut: senaryo === 'ik' ? 300 : 4000, tohum: 9, kirlilik: { duzey: 'agir', turler: ['yetim', 'yakinKopya'] } });
    const yetim = r.kirli.anahtar.filter(a => a.tur === 'yetim');
    assert.ok(yetim.length > 5, senaryo);
    for (const a of yetim) {
      const t = tab(r, a.tablo), c = t.sutunlar.find(x => x.ad === a.sutun), [ft, fc] = c.fk.split('.');
      const F = r.kirli.tablolar.find(x => x.ad === ft), fi = F.sutunlar.findIndex(x => x.ad === fc);
      const kume = new Set(F.satirlar.map(x => x[fi]));
      assert.ok(!kume.has(a.kirli), `${a.tablo}.${a.sutun} ${a.kirli} hedefte var`);
      if (typeof a.temiz === 'number') {
        const max = Math.max(...[...kume].filter(x => typeof x === 'number'));
        assert.ok(a.kirli > max && a.kirli <= max + Math.max(5, Math.round(max * 0.02)) + 5, `${a.tablo}.${a.sutun}: ${a.kirli} (en büyük ${max})`);
        assert.equal(String(a.kirli).length <= String(max).length + 1, true);
      } else assert.match(a.kirli, /^[A-Z]{3}$/);
    }
  }
});

test('S45: her sütunun Türkçe ve İngilizce açıklaması var', () => {
  for (const { tanim } of Object.values(SENARYOLAR)) for (const t of tanim.tablolar()) for (const c of t.sutunlar) {
    assert.ok(c.aciklama && c.aciklama.tr && c.aciklama.en, `${tanim.id}.${t.ad}.${c.ad}`);
    // İngilizcede Türkçe veri değerleri çift tırnak içinde
    assert.doesNotMatch(c.aciklama.en.replace(/"[^"]*"/g, ''), /[çğıöşüÇĞİÖŞÜ]/, `${t.ad}.${c.ad}: ${c.aciklama.en}`);
  }
});

test('S41: İngilizce pakette dosya adları İngilizce, Türkçe pakette değişmedi', async () => {
  for (const [senaryo, en] of [['eticaret', 'ecommerce'], ['depo', 'warehouse'], ['ik', 'hr']]) {
    const r = uret({ senaryo, boyut: senaryo === 'ik' ? 60 : 1500, tohum: 3, kirlilik: { duzey: 'hafif' } });
    const ad = async dil => (await dosyalar({ ...r, tarif: { ...r.tarif, dil } }, { bicimler: ['csv', 'xlsx', 'sql'], diyalektler: ['tsql'] }, JSZip)).map(f => f.yol);
    const ing = await ad('en'), tr = await ad('tr');
    for (const y of [`synthetic-${en}-3/recipe.json`, `synthetic-${en}-3/clean/${en}.xlsx`, `synthetic-${en}-3/dirty/${en}_dirty.xlsx`, `synthetic-${en}-3/clean/sql/${en}_tsql.sql`, `synthetic-${en}-3/dirty/sql/${en}_tsql_raw.sql`, `synthetic-${en}-3/dirty/error_key.csv`]) assert.ok(ing.includes(y), y);
    for (const y of ing) assert.doesNotMatch(y, /tarif|temiz|kirli|_ham|sentetik|hata_anahtari/, y);
    for (const y of [`sentetik-${senaryo}-3/tarif.json`, `sentetik-${senaryo}-3/temiz/${senaryo}.xlsx`, `sentetik-${senaryo}-3/kirli/sql/${senaryo}_tsql_ham.sql`, `sentetik-${senaryo}-3/kirli/hata_anahtari.csv`]) assert.ok(tr.includes(y), y);
  }
});

// --- Karar 1 (14 Aralık 2026): vardiya hacme bağlı, Küçük 2× ---
// Beklenenler üreticiden bağımsız: eşik, verim ve vardiya payları burada sabit yazılır; hacim üretilen veriden sayılır.
const KURAL = { esik: 0.38, verim: 85, netSaat: 7.5, pay: { Sabah: 0.45, 'Akşam': 0.35, Gece: 0.2 }, carpan: { Sabah: 1, 'Akşam': 0.97, Gece: 0.9 } };
const vardiyaSorgu = `SELECT d.depo_kodu, t.vardiya, COUNT(*) satir, ROUND(COUNT(*) / SUM((julianday(t.bitis_zamani) - julianday(t.baslangic_zamani)) * 24), 1) verim, MAX(h.saatlik_hedef) hedef
  FROM toplama_gorevi t JOIN depo d ON d.depo_kodu = t.depo_kodu JOIN verim_hedefi h ON h.depo_kodu = t.depo_kodu AND h.vardiya = t.vardiya
  WHERE t.durum = 'TAMAMLANDI' AND d.aktif = 1 GROUP BY 1, 2 ORDER BY 1, 2`;
function depoOlc(r) {
  const T = Object.fromEntries(r.tablolar.map(t => [t.ad, t]));
  const gunSay = gunNo(r.tarif.bit) - gunNo(r.tarif.bas) + 1;
  const acik = {}, hacim = {};
  for (const g of T.toplama_gorevi.satirlar) { (acik[g[1]] ||= new Set()).add(g[2]); hacim[g[1]] = (hacim[g[1]] || 0) + 1 / gunSay; }
  const rol = new Map(T.personel.satirlar.map(p => [p[0], p[6]]));
  const cagri = T.personel_vardiya.satirlar.filter(v => rol.get(v[4]) === 'Toplayıcı').length;
  const tg = T.toplama_gorevi.satirlar.filter(g => g[10] !== 'IPTAL');
  const tamDolu = KURAL.verim * tg.reduce((a, g) => a + KURAL.carpan[g[2]], 0) / tg.length * 0.85;
  return { T, acik, hacim, doluluk: tg.length / (cagri * KURAL.netSaat) / tamDolu };
}

test('Karar 1: Küçük 80.000 satır; vardiya açma kuralı veride tutar; Tuzla ve Gebze iki, küçük depolar tek vardiya', () => {
  const sinir = KURAL.esik * KURAL.verim * KURAL.netSaat;
  for (const [tohum, mevsim] of [[2026, 1], [1, 1], [7, 0], [31337, 1.5]]) {
    const r = uret({ senaryo: 'depo', boyut: 'kucuk', tohum, mevsim, kirlilik: { duzey: 'yok' } });
    assert.ok(Math.abs(r.tablolar.find(t => t.ad === 'toplama_gorevi').satirlar.length - 80000) < 80000 * 0.05);
    const { T, acik, hacim } = depoOlc(r);
    const ad = Object.fromEntries(Object.entries(acik).map(([k, v]) => [k, [...v].sort()]));
    assert.deepEqual(ad, { TZL: ['Akşam', 'Sabah'], GBZ: ['Akşam', 'Sabah'], SNC: ['Sabah'], KML: ['Sabah'] }, `tohum ${tohum}`);
    for (const [d, S] of Object.entries(acik)) {
      assert.ok(S.has('Sabah'), `${d}: sabah her zaman açık`);
      const top = [...S].reduce((a, v) => a + KURAL.pay[v], 0);
      // açık vardiyanın hacmi eşiğin üstünde; açılmayan vardiya eklenseydi hacmi eşiğin altında kalırdı
      for (const v of S) if (v !== 'Sabah') assert.ok(hacim[d] * KURAL.pay[v] / top >= sinir, `${d} ${v} açık ama hacmi ${(hacim[d] * KURAL.pay[v] / top).toFixed(0)} < ${sinir}`);
      for (const v of Object.keys(KURAL.pay)) if (!S.has(v)) assert.ok(hacim[d] * KURAL.pay[v] / (top + KURAL.pay[v]) < sinir, `${d} ${v} açılmalıydı`);
    }
    // açılmayan vardiyanın hedefi, kadrosu ve vardiya ataması yok
    const anahtar = new Set(Object.entries(acik).flatMap(([d, S]) => [...S].map(v => d + '|' + v)));
    assert.deepEqual(T.verim_hedefi.satirlar.map(h => h[1] + '|' + h[2]).sort(), [...anahtar].sort());
    for (const p of T.personel.satirlar) if (p[4] !== 'HDK') assert.ok(anahtar.has(p[4] + '|' + p[5]), `personel ${p[0]} ${p[4]} ${p[5]}`);
    for (const v of T.personel_vardiya.satirlar) assert.ok(anahtar.has(v[2] + '|' + v[3]));
    assert.deepEqual(r.kontrol.filter(k => k.ihlal).map(k => k.ad.tr), []);
  }
});

test('Karar 1: kadro doluluğu Küçük\'te %60-70; her boyutta hedef aralığında (%55-85), varsayılanda sapma uyarısı yok', () => {
  const kucuk = [];
  for (const tohum of [2026, 1, 2, 3, 7, 42]) {
    const r = uret({ senaryo: 'depo', boyut: 'kucuk', tohum, kirlilik: { duzey: 'yok' } });
    const { doluluk } = depoOlc(r);
    const h = r.hedefler.find(x => x.ad.tr === 'Kadro doluluğu');
    assert.ok(Math.abs(h.gercek - doluluk) < 1e-9, 'Doğrulama satırı bağımsız hesapla aynı');
    assert.ok(Math.abs(h.hedef * (1 - h.tol) - 0.55) < 1e-9 && Math.abs(h.hedef * (1 + h.tol) - 0.85) < 1e-9, 'hedef aralığı %55-85');
    assert.ok(doluluk >= 0.55 && doluluk <= 0.85, `tohum ${tohum}: %${(doluluk * 100).toFixed(1)}`);
    kucuk.push(doluluk);
    if (tohum === 2026) {
      assert.ok(doluluk >= 0.6 && doluluk <= 0.7, `varsayılan Küçük: %${(doluluk * 100).toFixed(1)}`);
      for (const x of r.hedefler) if (x.hedef != null) assert.ok(Math.abs(x.gercek - x.hedef) <= Math.abs(x.hedef) * x.tol, `${x.ad.tr}: ${x.gercek} / ${x.hedef}`);
    }
  }
  const ort = kucuk.reduce((a, b) => a + b) / kucuk.length;
  assert.ok(ort >= 0.6 && ort <= 0.7, `Küçük ortalama %${(ort * 100).toFixed(1)}`);
  for (const boyut of ['orta', 'buyuk']) {
    const r = uret({ senaryo: 'depo', boyut, kirlilik: { duzey: 'yok' } });
    const { doluluk, acik } = depoOlc(r);
    assert.ok(doluluk >= 0.55 && doluluk <= 0.85, `${boyut}: %${(doluluk * 100).toFixed(1)}`);
    for (const x of r.hedefler) if (x.hedef != null) assert.ok(Math.abs(x.gercek - x.hedef) <= Math.abs(x.hedef) * x.tol, `${boyut} ${x.ad.tr}: ${x.gercek} / ${x.hedef}`);
    if (boyut === 'buyuk') assert.equal(acik.TZL.size, 3, 'Büyük\'te Tuzla üç vardiya (gece karşılaştırması yapılabilir)');
  }
});

test('Karar 1: paketteki SQLite betiğinde Sorgu Haritası örneği 4 aktif depo, vardiya karşılaştırması Tuzla/Gebze\'de iki vardiya', async () => {
  const { DatabaseSync } = await import('node:sqlite');
  const r = uret({ senaryo: 'depo', boyut: 'kucuk', kirlilik: { duzey: 'yok' } });
  const fl = await dosyalar(r, { bicimler: ['sql'], diyalektler: ['sqlite'] }, JSZip);
  const f = fl.find(x => /temiz\/sql\/depo_sqlite\.sql$/.test(x.yol));
  assert.ok(f, fl.map(x => x.yol).join(', '));
  const db = new DatabaseSync(':memory:'); db.exec('PRAGMA foreign_keys = ON'); db.exec(typeof f.icerik === 'string' ? f.icerik : new TextDecoder().decode(f.icerik));
  const ornek = db.prepare(`WITH toplama AS (SELECT t.depo_kodu, t.vardiya, date(t.bitis_zamani) gun, COUNT(*) satir, SUM((julianday(t.bitis_zamani) - julianday(t.baslangic_zamani)) * 24) saat
      FROM toplama_gorevi t WHERE strftime('%Y', t.bitis_zamani) = '2026' AND t.durum = 'TAMAMLANDI' GROUP BY 1, 2, 3)
    SELECT d.depo_adi, AVG(tp.satir / tp.saat) verim, MAX(h.saatlik_hedef) hedef FROM toplama tp JOIN depo d ON d.depo_kodu = tp.depo_kodu
    JOIN verim_hedefi h ON h.depo_kodu = tp.depo_kodu AND h.vardiya = tp.vardiya WHERE d.aktif = 1 GROUP BY 1`).all();
  assert.equal(ornek.length, 4, 'dört aktif depo');
  const v = db.prepare(vardiyaSorgu).all(), say = {};
  for (const x of v) { say[x.depo_kodu] = (say[x.depo_kodu] || 0) + 1; assert.ok(x.verim > 0.8 * x.hedef && x.verim < 1.2 * x.hedef, `${x.depo_kodu} ${x.vardiya}: ${x.verim} / ${x.hedef}`); }
  assert.deepEqual(say, { GBZ: 2, KML: 1, SNC: 1, TZL: 2 });
});
