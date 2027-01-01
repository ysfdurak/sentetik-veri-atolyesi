// Veri bölgesi (0.4.0): Türkiye bölgesi aynı tohumla değişmeden aynı veriyi verir; International e-ticaret verisi
// Türkiye'ye bağlı değildir, para dönüşümü tutarlıdır, kirli verinin cevap anahtarı doğrudur, SQL SQLite'a yüklenir.
// Beklenen değerler testte üreticiden bağımsız hesaplanır (ülke → para birimi ve tarih biçimi, kur çarpımı, tarih ve sayı
// ayrıştırma); üretici yalnız veriyi verir.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { uret, tarifSorunlari, tarifDuzelt } from '../web/js/uret.js';
import { anahtarUygula } from '../web/js/kirlet.js';
import { csv, sql, json, anahtarCsv, xlsx } from '../web/js/disa.js';
import { dosyalar, sozlukMd } from '../web/js/paket.js';
import { ILLER } from '../web/js/sozluk.js';
import { kontroller } from '../web/js/senaryolar/eticaret-intl.js';

const req = createRequire(new URL('../mcp/package.json', import.meta.url));
const JSZip = req('jszip');
const tab = (r, ad) => r.tablolar.find(t => t.ad === ad);
const sut = (t, ad) => t.sutunlar.findIndex(c => c.ad === ad);
const INTL = { senaryo: 'eticaret', bolge: 'intl' };
// testin kendi bilgisi (üreticiden bağımsız)
const PARA = { US: 'USD', GB: 'GBP', DE: 'EUR', FR: 'EUR', ES: 'EUR', NL: 'EUR' };
const YEREL = { US: 'M/D/Y', GB: 'D/M/Y', DE: 'D.M.Y', FR: 'D/M/Y', ES: 'D/M/Y', NL: 'D-M-Y' };
const TR_HARF = /[ğĞıİşŞ]/; // Türkçeye özgü harfler (ç, ö, ü Almanca ve Fransızcada da var)

// --- Türkiye bölgesi: 0.3.0 ile aynı veri (anlık görüntü 0.3.0 kodundan, değişiklikten önce alındı) ---
// 0.5.1: depo anlık görüntüleri bilinçli olarak güncellendi (HDK personel tarihi düzeltmesi ve iki yeni kontrol satırı).
// Değişikliğin yalnız personel.ise_giris / isten_cikis ile sınırlı kaldığı tests/hdk-personel.test.mjs'te 0.5.0 koduyla
// alınmış "bu sütunlar hariç" anlık görüntüsüyle denetlenir. Eski değerler: 38030dde41cbafdc, 781006e3cd2965d4,
// 05e2283d7156aa43, d9b06d29f8de1975.
// 0.7.0: e-ticaret anlık görüntüleri bilinçli olarak yenilendi (kargo süresi resmî ortalamaya çekildi: 73 → 46 saat). Eski değerler git geçmişinde.
// 0.8.0: depo anlık görüntüleri bilinçli olarak yenilendi (mola, urun_kodu, koridor sırası); kadronun değişmediği hdk-personel.test.mjs'te.
// 1 Ocak 2027: SQLite betiği ertelenmiş anahtar ve SAVEPOINT/RELEASE ile yazılıyor; satırlar değişmedi, yalnız bu ek geri alınıp karşılaştırılır.
const ertelemesiz = s => s.replaceAll(' DEFERRABLE INITIALLY DEFERRED', '').replace('\nSAVEPOINT veri;\n\n', '\n').replace(/RELEASE veri;\n$/, '');
const ONCE = {
  'eticaret|1500|1|tr': 'c011be4275025f01', 'eticaret|1500|1|en': '76fa3301109e7bff', 'eticaret|1500|2026|tr': 'ed6237611b3dabea', 'eticaret|1500|2026|en': '723801e2b9a03d6c',
  'eticaret|kucuk|1|tr': 'af68979aae682b84', 'eticaret|kucuk|1|en': '1ccb7b9d86edb4af', 'eticaret|kucuk|2026|tr': 'ed284c74fc32f4f1', 'eticaret|kucuk|2026|en': '95f6596b94226bc8',
  'depo|8000|1|tr': 'e125a83aaaabd11d', 'depo|8000|1|en': '0665c637a11cad4b', 'depo|8000|2026|tr': '7cc4c725ba49ddec', 'depo|8000|2026|en': 'af114371ce7d935e',
  'ik|120|1|tr': '608b8169c5835c7f', 'ik|120|1|en': 'c45088e2455d4e30', 'ik|120|2026|tr': '1d226a83a4865d3d', 'ik|120|2026|en': '25ad2960f00821fa'
};
test('Türkiye bölgesi: aynı tohumla 0.3.0 ile bayt bayt aynı veri (temiz, kirli, anahtar, CSV, JSON, SQL; depo 0.8.0 anlık görüntüsü); bölge verilmezse Türkiye', () => {
  for (const [k, beklenen] of Object.entries(ONCE)) {
    const [senaryo, b, t, dil] = k.split('|'), boyut = /^\d+$/.test(b) ? +b : b, tohum = +t;
    for (const bolge of [undefined, 'tr']) {
      // 0.7.0: İK'da yalnız taban ücretin varsayılanı değişti; eski varsayılan (30.000) açık yazılınca veri aynı kalır
      const r = uret({ senaryo, boyut, tohum, kirlilik: { duzey: 'orta' }, dil, bolge, ...(senaryo === 'ik' ? { ayar: { taban: 30000 } } : {}) });
      assert.equal(r.tarif.bolge, 'tr');
      const p = [JSON.stringify(r.tablolar.map(x => [x.ad, x.en, x.sutunlar.map(c => [c.ad, c.en, c.tur]), x.satirlar])),
        JSON.stringify(r.kirli.tablolar.map(x => x.satirlar)), JSON.stringify(r.kirli.anahtar), JSON.stringify(r.kirli.ozet),
        JSON.stringify(r.hedefler), JSON.stringify(r.kontrol.map(x => [x.ad, x.ihlal]))];
      const opt = { ayirici: dil === 'en' ? ',' : ';', ondalik: dil === 'en' ? 'nokta' : 'virgul', dil };
      for (const x of [...r.tablolar, ...r.kirli.tablolar]) p.push(csv(x, opt), json(x, dil));
      for (const d of ['sqlite', 'tsql']) p.push(ertelemesiz(sql(r.tablolar, d, { dil })), sql(r.kirli.tablolar, d, { dil, ham: true }));
      p.push(anahtarCsv(r.kirli, opt));
      assert.equal(createHash('sha256').update(p.join('\u0000')).digest('hex').slice(0, 16), beklenen, `${k} bölge ${bolge}`);
    }
  }
});

test('tarif: bölge doğrulaması; International üç senaryoda (0.5.0); bölgenin hata türleri', () => {
  const kod = t => tarifSorunlari(t).map(p => p.kod);
  assert.deepEqual(kod({ ...INTL }), []);
  assert.deepEqual(kod({ senaryo: 'depo', bolge: 'intl' }), []);
  assert.deepEqual(kod({ senaryo: 'ik', bolge: 'intl' }), []);
  assert.deepEqual(kod({ senaryo: 'ik', bolge: 'intl', ayar: { taban: 30000 } }), [], 'Türkiye ayarı International İK\'da yok sayılır (tanımsız ayar)');
  assert.deepEqual(kod({ senaryo: 'eticaret', bolge: 'mars' }), ['bolge']);
  assert.deepEqual(kod({ ...INTL, kirlilik: { duzey: 'orta', turler: ['ilYazim'] } }), ['tur'], 'Türkiye türü International\'da yok');
  assert.deepEqual(kod({ senaryo: 'eticaret', kirlilik: { duzey: 'orta', turler: ['paraBirimi'] } }), ['tur']);
  assert.equal(tarifDuzelt({ senaryo: 'eticaret' }).bolge, 'tr');
  assert.equal(tarifDuzelt({ senaryo: 'depo', bolge: 'intl' }).bolge, 'intl');
  assert.equal(tarifDuzelt({ senaryo: 'ik', bolge: 'intl' }).bolge, 'intl');
  assert.equal(tarifDuzelt({ senaryo: 'ik', bolge: 'intl' }).ayar.zam, 3.5, 'International İK zammı şirket politikası %3,5');
  assert.equal(tarifDuzelt({ senaryo: 'ik' }).ayar.zam, 35, 'Türkiye İK zammı değişmedi');
  // varsayılan fiyat artışı bölgeye göre (Türkiye %30, International %3)
  assert.equal(tarifDuzelt({ senaryo: 'eticaret' }).ayar.enflasyon, 30);
  assert.equal(tarifDuzelt(INTL).ayar.enflasyon, 3);
});

const intlUret = (tohum, duzey = 'yok', boyut = 3000, dil = 'tr') => uret({ ...INTL, boyut, tohum, kirlilik: { duzey }, dil });

test('International: Türkçeye özgü harf, Türk il adı, TL ve Türkçe sabit değer yok (temiz ve kirli, bütün hücreler)', () => {
  const iller = new Set(ILLER.flatMap(x => [x[1], x[1].normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ı/g, 'i').replace(/İ/g, 'I')]).map(x => x.toLowerCase()));
  for (const tohum of [1, 7, 2026]) {
    const r = intlUret(tohum, 'agir');
    for (const t of [...r.tablolar, ...r.kirli.tablolar]) for (const row of t.satirlar) for (const v of row) {
      if (typeof v !== 'string') continue;
      assert.doesNotMatch(v, TR_HARF, `${t.ad}: ${v}`);
      assert.ok(!iller.has(v.trim().toLowerCase()), `${t.ad}: Türk il adı ${v}`);
      assert.doesNotMatch(v, /\bTL\b|₺|TRY/, `${t.ad}: ${v}`);
    }
    // sabit listeler İngilizce (bağımsız beklenen kümeler)
    const deger = (tb, c) => new Set(tab(r, tb).satirlar.map(x => x[sut(tab(r, tb), c)]));
    const icinde = (k, izin) => { for (const v of k) assert.ok(izin.includes(v), v); };
    icinde(deger('siparis', 'durum'), ['Delivered', 'In transit', 'Processing', 'Cancelled', 'Returned', 'Partially returned']);
    icinde(deger('siparis', 'kanal'), ['Mobile app', 'Web']);
    icinde(deger('odeme', 'odeme_yontemi'), ['Credit card', 'Debit card', 'Digital wallet', 'Bank transfer', 'Pay later']);
    icinde(deger('odeme', 'durum'), ['Paid', 'Refunded', 'Partially refunded']);
    icinde(deger('gonderi', 'durum'), ['Delivered', 'In transit']);
    icinde(deger('iade', 'neden'), ['Wrong size', 'Colour not as expected', 'Did not meet expectations', 'Arrived damaged', 'Wrong item sent', 'Changed my mind']);
    icinde(deger('iade', 'sonuc'), ['Approved', 'Rejected']);
    icinde(deger('musteri', 'cinsiyet'), ['F', 'M']);
    icinde(deger('musteri', 'ulke_kodu'), Object.keys(PARA));
    // aksanlı veri gerçekten var (aksan hatası anlamlı olsun) ve her ülkeden müşteri var
    assert.ok([...deger('musteri', 'soyad')].some(v => /[^\x00-\x7F]/.test(v)));
    assert.equal(deger('musteri', 'ulke_kodu').size, 6);
    // ulusal kimlik ya da telefon sütunu yok; e-posta .test
    for (const t of r.tablolar) for (const c of t.sutunlar) assert.doesNotMatch(c.ad + ' ' + (c.en || ''), /(^|[_ ])(tc|tckn|kimlik|telefon|phone|ssn|national|iban|tax|passport)([_ ]|$)/i, c.ad);
    const m = tab(r, 'musteri'); for (const x of m.satirlar) assert.match(x[sut(m, 'e_posta')], /^[a-z0-9.]+@[a-z]+\.test$/);
  }
});

test('International: para birimi ülkeye uygun; USD = yerel × ayın kuru (sente yuvarlanır); kur tablosu eksiksiz', () => {
  for (const tohum of [1, 2026]) {
    const r = intlUret(tohum, 'yok', 4000);
    const K = tab(r, 'doviz_kuru'), kur = new Map(K.satirlar.map(x => [x[1] + '|' + x[2], x[3]]));
    for (const x of K.satirlar) {
      if (x[2] === 'USD') assert.equal(x[3], 1);
      if (x[2] === 'EUR') assert.ok(x[3] > 1 && x[3] < 1.2, x);
      if (x[2] === 'GBP') assert.ok(x[3] > 1.15 && x[3] < 1.4, x);
      assert.equal(Math.round(x[3] * 10000) / 10000, x[3], 'dört ondalık');
    }
    const U = tab(r, 'ulke');
    for (const x of U.satirlar) assert.equal(x[sut(U, 'para_birimi')], PARA[x[0]]);
    const S = tab(r, 'siparis'), sip = new Map(S.satirlar.map(x => [x[0], x]));
    const ay = id => sip.get(id)[sut(S, 'siparis_zamani')].slice(0, 7);
    let n = 0;
    const denetle = (tb, yerel, usd, ayOf) => {
      const t = tab(r, tb);
      for (const x of t.satirlar) {
        const pb = x[sut(t, 'para_birimi')], u = x[sut(t, 'ulke_kodu')];
        assert.equal(pb, PARA[u], `${tb}: ${u} ${pb}`);
        const k = kur.get(ayOf(x) + '|' + pb); assert.ok(k != null, `${tb}: kur yok ${ayOf(x)} ${pb}`);
        const bek = Math.round(Math.round(x[sut(t, yerel)] * 100) * k) / 100;
        assert.equal(x[sut(t, usd)], bek, `${tb} ${x[0]}: ${x[sut(t, yerel)]} ${pb} × ${k}`);
        n++;
      }
    };
    denetle('siparis', 'toplam_tutar', 'toplam_tutar_usd', x => x[sut(S, 'siparis_zamani')].slice(0, 7));
    denetle('siparis_satiri', 'satir_tutari', 'satir_tutari_usd', x => ay(x[1]));
    denetle('odeme', 'tutar', 'tutar_usd', x => ay(x[1]));
    denetle('iade', 'iade_tutari', 'iade_tutari_usd', x => ay(x[1]));
    assert.ok(n > 10000);
    // her ülke siparişi kendi ülkesinin müşterisine ve şehrine
    const M = tab(r, 'musteri'), mus = new Map(M.satirlar.map(x => [x[0], x]));
    for (const x of S.satirlar) assert.equal(mus.get(x[sut(S, 'musteri_id')])[sut(M, 'ulke_kodu')], x[sut(S, 'ulke_kodu')]);
    const G = tab(r, 'gonderi');
    for (const x of G.satirlar) assert.equal(x[sut(G, 'teslim_sehri')], mus.get(sip.get(x[1])[sut(S, 'musteri_id')])[sut(M, 'sehir')]);
  }
});

test('International: bütünlük kontrolleri temiz veride 0, bozuk veride yakalar; hedefler toleransta; ad tekrarı az', () => {
  for (let tohum = 1; tohum <= 12; tohum++) {
    const r = intlUret(tohum, 'yok', 1500);
    const ih = r.kontrol.filter(k => k.ihlal);
    assert.equal(ih.length, 0, `tohum ${tohum}: ${ih.map(k => (k.ad.tr || k.ad) + '=' + k.ihlal).join(', ')}`);
  }
  const r = uret({ ...INTL, boyut: 'kucuk', kirlilik: { duzey: 'yok' } });
  for (const h of r.hedefler) assert.ok(Math.abs(h.gercek - h.hedef) <= Math.abs(h.hedef) * h.tol, `${h.ad.tr}: ${h.hedef} / ${h.gercek}`);
  const m = tab(r, 'musteri'), say = new Map();
  for (const x of m.satirlar) { const k = x[2] + ' ' + x[3]; say.set(k, (say.get(k) || 0) + 1); }
  assert.ok(m.satirlar.filter(x => say.get(x[2] + ' ' + x[3]) > 1).length / m.satirlar.length < 0.25, 'ad soyad tekrarı');
  // kontroller elle bozulan veriyi bulur
  const T = Object.fromEntries(r.tablolar.map(t => [t.ad, { ...t, satirlar: t.satirlar.map(x => x.slice()) }]));
  const S = T.siparis; S.satirlar[0][sut(S, 'toplam_tutar_usd')] += 0.01; S.satirlar[1][sut(S, 'para_birimi')] = S.satirlar[1][sut(S, 'para_birimi')] === 'EUR' ? 'GBP' : 'EUR';
  const k = Object.fromEntries(kontroller(T).map(x => [x.ad.en, x.ihlal]));
  assert.ok(k['USD amount does not match local amount × the month\'s rate'] >= 1);
  assert.ok(k['Currency is not the country\'s currency'] >= 1);
});

// Kirli tarih metnini cevap anahtarının notundaki kalıpla ayrıştır (bağımsız ayrıştırıcı)
function tarihCoz(s, kalip) {
  const ayr = kalip[1], sira = kalip.split(ayr);
  const [tarih, ...saat] = s.split(' ');
  const p = tarih.split(ayr); assert.equal(p.length, 3, s);
  const o = Object.fromEntries(sira.map((k, i) => [k, p[i]]));
  let iso = `${o.Y}-${o.M.padStart(2, '0')}-${o.D.padStart(2, '0')}`;
  if (saat.length) {
    let [h, mm] = saat[0].split(':').map(Number);
    if (saat[1] === 'PM' && h !== 12) h += 12; if (saat[1] === 'AM' && h === 12) h = 0;
    iso += ` ${String(h).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
  }
  return iso;
}
test('International kirli sürüm: yeni türlerin cevap anahtarı doğru; anahtar uygulanınca veri temiz sürüme döner', () => {
  const sehirler = new Set();
  for (const duzey of ['orta', 'agir']) for (const tohum of [3, 2026]) {
    const r = intlUret(tohum, duzey, 2500);
    if (!sehirler.size) for (const x of tab(r, 'musteri').satirlar) sehirler.add(x[sut(tab(r, 'musteri'), 'sehir')]);
    const geri = anahtarUygula(r.kirli.tablolar, r.kirli.anahtar);
    geri.forEach((t, i) => assert.deepEqual(t.satirlar, r.tablolar[i].satirlar, `${duzey}/${t.ad}`));
    const say = {};
    for (const a of r.kirli.anahtar) {
      say[a.tur] = (say[a.tur] || 0) + 1;
      if (!a.sutun) continue;
      const t = r.kirli.tablolar.find(x => x.ad === a.tablo), row = t.satirlar[a.satir - 2];
      assert.deepEqual(row[sut(t, a.sutun)], a.kirli, 'anahtar kirli hücreyi gösterir');
      const temizT = tab(r, a.tablo), temizSatir = temizT.satirlar.find(x => x[temizT.sutunlar.findIndex(c => c.pk)] === a.pk);
      const ulke = sut(t, 'ulke_kodu') >= 0 && temizSatir ? temizSatir[sut(t, 'ulke_kodu')] : null; // satırın temiz ülkesi
      if (a.tur === 'tarihGunAy') {
        const kalip = a.nk.b;
        assert.equal(tarihCoz(a.kirli, kalip), a.temiz.slice(0, a.kirli.includes(':') ? 16 : 10), `${a.kirli} ${kalip}`);
        const yerel = YEREL[a.nk.ulke];
        assert.equal(a.nk.ulke, ulke);
        if (a.nk.kod === 'tarihGunAyYerel') assert.equal(kalip, yerel);
        else assert.notEqual(kalip.replace(/[^DMY]/g, ''), yerel.replace(/[^DMY]/g, ''), 'karışık: gün/ay sırası ülkeninkinin tersi');
      }
      if (a.tur === 'ondalik') {
        assert.doesNotMatch(a.kirli, /^-?\d+([.,]\d+)?$/, 'hiçbir CSV geleneğinde düz sayı değil');
        const govde = a.kirli.replace(/ (USD|GBP|EUR)$/, ''), ond = a.nk.a === 'virgul' ? ',' : '.';
        const sayi = Number(govde.split(ond).map((p, i) => i === 0 ? p.replace(/[^\d-]/g, '') : p).join('.'));
        assert.equal(sayi, a.temiz, a.kirli);
      }
      if (a.tur === 'paraBirimi') {
        if (ulke) assert.equal(a.temiz, PARA[ulke]); else assert.ok(['USD', 'GBP', 'EUR'].includes(a.temiz)); // kur tablosunda ülke yok
        assert.ok(['USD', 'GBP', 'EUR', '$', '£', '€'].includes(a.kirli) && a.kirli !== a.temiz, a.kirli);
      }
      if (a.tur === 'sehirYazim') { assert.notEqual(a.kirli, a.temiz); assert.ok(!sehirler.has(a.kirli), `varyant başka bir şehir: ${a.kirli}`); }
      if (a.tur === 'aksan') { assert.match(a.temiz, /[^\x00-\x7F]/); assert.match(a.kirli, /Ã|\?/); }
      assert.ok(a.not && !/^not\./.test(a.not), `${a.tur} notu: ${a.not}`);
    }
    if (duzey === 'agir') for (const tur of ['aksan', 'sehirYazim', 'tarihGunAy', 'ondalik', 'paraBirimi', 'yetim', 'eksik']) assert.ok(say[tur] > 0, `${tur} yok`);
    for (const tur of ['karakter', 'ilYazim', 'tarihBicimi', 'sayiMetin']) assert.ok(!say[tur], `Türkiye türü ${tur}`);
  }
});

test('International SQL: SQLite betiği yüklenir, yabancı anahtarlar tutar, kur birleştirmesi USD toplamını verir', async () => {
  const { DatabaseSync } = await import('node:sqlite');
  for (const dil of ['tr', 'en']) {
    const r = intlUret(5, 'orta', 2000, dil);
    const db = new DatabaseSync(':memory:'); db.exec('PRAGMA foreign_keys = ON');
    db.exec(sql(r.tablolar, 'sqlite', { dil }));
    const ad = t => dil === 'en' ? t.en : t.ad;
    for (const t of r.tablolar) assert.equal(db.prepare(`SELECT COUNT(*) n FROM ${ad(t)}`).get().n, t.satirlar.length);
    assert.equal(db.prepare('PRAGMA foreign_key_check').all().length, 0);
    const ham = new DatabaseSync(':memory:'); ham.exec(sql(r.kirli.tablolar, 'sqlite', { dil, ham: true }));
    for (const t of r.kirli.tablolar) assert.equal(ham.prepare(`SELECT COUNT(*) n FROM ${ad(t)}${dil === 'en' ? '_raw' : '_ham'}`).get().n, t.satirlar.length);
    if (dil === 'en') {
      const fark = db.prepare(`SELECT COUNT(*) n FROM orders o JOIN exchange_rate x ON x.rate_month = substr(o.ordered_at, 1, 7) AND x.currency_code = o.currency_code
        WHERE abs(round(o.total * x.usd_per_unit, 2) - o.total_usd) > 0.011`).get().n;
      assert.equal(fark, 0, 'SQL\'de kurla yeniden hesaplanan USD tutar');
    }
    for (const d of ['tsql', 'postgres', 'mysql', 'oracle', 'bigquery']) assert.match(sql(r.tablolar, d, { dil }), /12,4\)|NUMERIC/);
  }
});

test('International paket: kök klasör -intl, kur tablosu, sözlük Türkiye\'ye atıf yapmaz, Excel kur biçimi', async () => {
  const r = uret({ ...INTL, boyut: 800, tohum: 2026, kirlilik: { duzey: 'hafif' }, dil: 'en' });
  const f = await dosyalar(r, { bicimler: ['csv', 'xlsx'] }, JSZip);
  const yollar = f.map(x => x.yol);
  assert.ok(yollar.every(y => y.startsWith('synthetic-ecommerce-intl-2026/')), yollar[0]);
  for (const y of ['clean/csv/exchange_rate.csv', 'clean/csv/country.csv', 'dirty/error_key.csv', 'recipe.json']) assert.ok(yollar.includes('synthetic-ecommerce-intl-2026/' + y), y);
  assert.equal(JSON.parse(f.find(x => x.yol.endsWith('recipe.json')).icerik).bolge, 'intl');
  for (const lang of ['tr', 'en']) {
    const md = sozlukMd(r, { bic: null, diy: [], dil: 'en', lang });
    assert.match(md, /Brightfield Home & Living/);
    assert.match(md, /\| (Veri bölgesi|Data region) \| International \|/);
    assert.doesNotMatch(md, /TÜİK|TurkStat|Diyanet|bayram|Ramadan|Yıldız Ev|T\.C\./i);
  }
  const z = await JSZip.loadAsync(await xlsx(JSZip, r.tablolar, 'en'));
  assert.match(await z.file('xl/styles.xml').async('string'), /formatCode="0\.0000"/);
  const kurSayfa = await z.file(`xl/worksheets/sheet${r.tablolar.findIndex(t => t.ad === 'doviz_kuru') + 1}.xml`).async('string');
  assert.match(kurSayfa, / s="5"><v>1\.\d+<\/v>/);
  // Türkiye kitabının biçim dosyası değişmedi (kur biçimi eklenmez)
  const tr = uret({ senaryo: 'eticaret', boyut: 300, kirlilik: { duzey: 'yok' } });
  assert.doesNotMatch(await (await JSZip.loadAsync(await xlsx(JSZip, tr.tablolar))).file('xl/styles.xml').async('string'), /0\.0000/);
});
