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
