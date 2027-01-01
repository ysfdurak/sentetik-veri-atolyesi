// Çok gözlü taramada (Aralık 2026) bulunan veri ve paket hatalarının geri gelmediğini denetler.
// Kümeler: S05/S06 (İngilizce anahtar ve sözlük adları), S10/S11/S12/S14 (İK), S20/S21/S22/S44/S72 (kirli sürüm),
// S23 (iade ödemesi), S28 (sipariş toplama), S29-S34/S56/S57 (tarif doğrulama), S31 (tohum 0), S36/S38/S39 (İngilizce paket).
// Beklenen değerler testte üreticiden bağımsız hesaplanır (izin hakkı, ücret alt sınırı, CSV yazımı, ayrılmış sözcükler).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { uret, tarifSorunlari, tarifDuzelt, anaSinir, SINIR, SENARYOLAR } from '../web/js/uret.js';
import { kirlet, anahtarUygula, sayiBicim } from '../web/js/kirlet.js';
import { csv, sql } from '../web/js/disa.js';
import { dosyalar, sozlukMd } from '../web/js/paket.js';
import { Rng } from '../web/js/rng.js';
import { kontroller as ikKontroller } from '../web/js/senaryolar/ik.js';

const req = createRequire(new URL('../mcp/package.json', import.meta.url));
const JSZip = req('jszip');
const tab = (r, ad) => r.tablolar.find(t => t.ad === ad);
const gunNo = s => Math.floor(Date.parse(s.slice(0, 10) + 'T00:00:00Z') / 86400000);

// RFC 4180 CSV okuyucu (BOM, tırnak, iki karakterli satır sonu); ayırıcı parametre
function csvOku(s, ayr) {
  s = s.replace(/^﻿/, '');
  const out = []; let row = [], f = '', q = false;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (q) { if (c === '"') { if (s[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; continue; }
    if (c === '"') q = true; else if (c === ayr) { row.push(f); f = ''; } else if (c === '\r') { /* \n bekler */ } else if (c === '\n') { row.push(f); out.push(row); row = []; f = ''; } else f += c;
  }
  if (f || row.length) { row.push(f); out.push(row); }
  return out;
}

test('S05/S44: cevap anahtarı veri dosyalarıyla aynı dilde; her kirli hücre CSV\'de anahtardaki değerle bulunur', async () => {
  for (const dil of ['tr', 'en']) for (const senaryo of ['eticaret', 'ik']) {
    const r = uret({ senaryo, boyut: senaryo === 'ik' ? 80 : 1500, tohum: 9, kirlilik: { duzey: 'agir' }, dil });
    const fl = await dosyalar(r, { bicimler: ['csv'] }, JSZip);
    const ayr = dil === 'en' ? ',' : ';';
    const dosya = new Map(fl.map(f => [f.yol.split('/').slice(1).join('/'), f.icerik]));
    const anahtarYol = dil === 'en' ? 'dirty/error_key.csv' : 'kirli/hata_anahtari.csv';
    const [bas, ...satirlar] = csvOku(dosya.get(anahtarYol), ayr);
    assert.deepEqual(bas, dil === 'en' ? ['row_no', 'table', 'primary_key', 'column', 'error_type', 'clean_value', 'dirty_value', 'note'] : ['satir_no', 'tablo', 'birincil_anahtar', 'sutun', 'hata_turu', 'temiz_deger', 'kirli_deger', 'aciklama']);
    const veri = new Map();
    let hucre = 0, bosNull = 0, metinNull = 0;
    for (const [no, tablo, , sutun, , , kirli, not] of satirlar) {
      const yol = `${dil === 'en' ? 'dirty' : 'kirli'}/csv/${tablo}.csv`;
      assert.ok(dosya.has(yol), `${dil}: anahtardaki tablo dosyası yok: ${tablo}`);
      if (!veri.has(yol)) veri.set(yol, csvOku(dosya.get(yol), ayr));
      if (!sutun) continue;
      const v = veri.get(yol), ci = v[0].indexOf(sutun);
      assert.ok(ci >= 0, `${dil}: ${tablo} içinde sütun yok: ${sutun}`);
      // sayı hücresi CSV'de ondalık ayırıcıyla yazılır; anahtardaki kirli değer de aynı yazımla gelir
      assert.equal(v[+no - 1][ci], kirli, `${dil} ${tablo}.${sutun} satır ${no}`);
      hucre++;
      // S44: NULL ile "NULL" metni ayrılır: boş hücre boş yazılır, açıklama ikisini farklı adlandırır
      if (kirli === '' && /NULL/.test(not)) bosNull++;
      if (kirli === 'NULL') { metinNull++; assert.match(not, /"NULL"/); }
    }
    assert.ok(hucre > 100 && bosNull > 0 && metinNull > 0, `${dil}/${senaryo}: ${hucre} hücre, ${bosNull} boş NULL, ${metinNull} "NULL" metni`);
  }
});

test('S06/S36: İngilizce sözlükte yabancı anahtarlar İngilizce adlara gider; anlatım İngilizce', () => {
  for (const senaryo of ['eticaret', 'depo', 'ik']) {
    const r = uret({ senaryo, boyut: senaryo === 'ik' ? 60 : 1500, tohum: 3, kirlilik: { duzey: 'orta' }, dil: 'en' });
    const md = sozlukMd(r, { bic: new Set(['csv', 'sql']), diy: ['tsql'], dil: 'en' });
    const en = new Map(r.tablolar.map(t => [t.en, new Set(t.sutunlar.map(c => c.en || c.ad))]));
    const fk = [...md.matchAll(/FK → ([\w]+)\.([\w]+)/g)];
    assert.ok(fk.length >= 3, senaryo);
    for (const [, t, c] of fk) assert.ok(en.has(t) && en.get(t).has(c), `${senaryo}: FK → ${t}.${c} İngilizce pakette yok`);
    // bütünlük kontrolü adları da İngilizce tablo adlarıyla ("kategori: unique primary key" değil)
    for (const t of r.tablolar) if (t.ad !== t.en) assert.doesNotMatch(md, new RegExp(`(^|[| ])${t.ad}[.:]`, 'm'), `${senaryo}: Türkçe tablo adı ${t.ad}`);
    // Türkçe kalan anlatım yok: özel adlar ve tırnak içindeki veri değerleri dışında Türkçe harf yok
    const temiz = md.replace(/Yıldız Ev & Yaşam|Türkiye/g, '').replace(/"[^"\n]*"/g, '');
    const kalan = temiz.split('\n').filter(l => /[çğıöşüÇĞİÖŞÜ]/.test(l));
    assert.deepEqual(kalan, [], senaryo);
    // tarif tablosunda iç kodlar (kucuk, agir, iade) değil okunur adlar (S40)
    assert.doesNotMatch(md, /\| (kucuk|orta|buyuk|hafif|agir|iade|iptal|enflasyon|buyume|verim|hata|devir|taban|zam) \|/);
    if (senaryo === 'eticaret') assert.match(md, /\| Return rate \(lines\) \| 7% \|\n\| Cancellation rate \| 3% \|/);
    if (senaryo === 'ik') assert.match(md, /\| Base gross salary at start \(illustrative\) \| 16,000 TL \|/);
  }
});

test('S38/S39: İngilizce SQL\'de Türkçe açıklama yok; tablo ve sütun adı hiçbir diyalektte ayrılmış sözcük değil', () => {
  // Ayrılmış sözcükler (tırnaksız tablo/sütun adı olamaz), diyalekt belgelerinden: SQL Server, MySQL 8, PostgreSQL, Oracle, BigQuery
  const AYRILMIS = new Set(`add all alter and any as asc authorization backup begin between break browse bulk by cascade case check checkpoint close clustered
    coalesce collate column commit compute constraint contains continue convert create cross current cursor database dbcc deallocate declare default delete deny
    desc disk distinct distributed double drop dump else end errlvl escape except exec execute exists exit external fetch file fillfactor for foreign freetext
    from full function goto grant group having holdlock identity if in index inner insert intersect into is join key kill left like lineno load merge national
    nocheck nonclustered not null nullif of off offsets on open option or order outer over percent pivot plan precision primary print proc procedure public
    raiserror read readtext reconfigure references replication restore restrict return revert revoke right rollback rowcount rowguidcol rule save schema
    select session_user set setuser shutdown some statistics system_user table tablesample textsize then to top tran transaction trigger truncate union unique
    unpivot update updatetext use user values varying view waitfor when where while with writetext
    accessible analyze before both call change char character condition current_date current_time current_timestamp current_user databases day_hour
    day_microsecond day_minute day_second dec decimal delayed describe deterministic distinctrow div dual each elseif enclosed escaped explain false float
    force fulltext generated groups high_priority hour_minute hour_second ignore infile inout insensitive int integer interval iterate keys leading leave limit
    linear lines localtime lock long loop low_priority match minute_second mod modifies natural no_write_to_binlog numeric optimize optionally out outfile
    partition range rank reads real regexp release rename repeat replace require resignal rlike row rows schemas second_microsecond sensitive separator show
    signal smallint spatial specific sql sqlexception sqlstate sqlwarning ssl starting stored straight_join terminated tinyint trailing true undo unlock
    unsigned usage using utc_date utc_time utc_timestamp varbinary varchar virtual window xor year_month zerofill
    analyse array asymmetric cast do fetch initially lateral localtimestamp only placing returning similar symmetric variadic verbose
    access audit cluster comment compress connect date exclusive identified immediate increment initial level maxextents minus mlslabel mode modify noaudit
    nocompress nowait number offline online pctfree prior privileges raw resource rowid rownum share size start successful synonym sysdate uid validate
    varchar2 whenever
    assert_rows_modified at contains cube define enum exclude extract following grouping hash lookup new no nulls preceding proto qualify recursive respects
    rollup struct treat unbounded unnest within`.split(/\s+/).filter(Boolean));
  for (const senaryo of ['eticaret', 'depo', 'ik']) {
    const r = uret({ senaryo, boyut: senaryo === 'ik' ? 40 : 600, tohum: 4, kirlilik: { duzey: 'yok' } });
    for (const t of r.tablolar) for (const ad of [t.ad, t.en, ...t.sutunlar.flatMap(c => [c.ad, c.en || c.ad])]) assert.ok(!AYRILMIS.has(ad.toLowerCase()), `${senaryo}: "${ad}" ayrılmış sözcük`);
  }
});

test('S38: İngilizce SQL açıklamaları İngilizce', async () => {
  const r = uret({ senaryo: 'ik', boyut: 40, tohum: 2, kirlilik: { duzey: 'hafif' }, dil: 'en' });
  const fl = await dosyalar(r, { bicimler: ['sql'], diyalektler: ['postgres', 'bigquery'] }, JSZip);
  for (const f of fl.filter(x => x.yol.endsWith('.sql'))) {
    const yorum = f.icerik.split('\n').filter(l => l.startsWith('--')).join('\n');
    assert.doesNotMatch(yorum.replace(/Yıldız Ev & Yaşam|İnsan kaynakları/g, ''), /[çğıöşüÇĞİÖŞÜ]|satır|Diyalekt|Yabancı/, f.yol);
  }
});

test('S10/S11/S12: İK izinleri çakışmaz, onaylı izin gününde devamsızlık yok, hizmet yılı hakkı aşılmaz', () => {
  // İş Kanunu md. 53 (bağımsız hesap): 1-5 yıl 14, 5-15 yıl 20, 15+ yıl 26 iş günü; 50 yaş ve üstü en az 20.
  // Hizmet yılı işe girişten itibaren 365 günlük dilimdir (üreticiyle aynı sözleşme).
  const hak = (kidem, yas) => { const h = kidem >= 15 ? 26 : kidem >= 5 ? 20 : 14; return yas >= 50 ? Math.max(20, h) : h; };
  for (let tohum = 1; tohum <= 12; tohum++) {
    const r = uret({ senaryo: 'ik', boyut: 120, tohum, kirlilik: { duzey: 'yok' } });
    const per = new Map(tab(r, 'personel').satirlar.map(x => [x[0], x]));
    const izin = tab(r, 'izin').satirlar, kisi = new Map();
    for (const z of izin) { if (!kisi.has(z[1])) kisi.set(z[1], []); kisi.get(z[1]).push(z); }
    for (const [pid, list] of kisi) {
      const gunler = new Set();
      for (const z of list) for (let g = gunNo(z[3]); g <= gunNo(z[4]); g++) { assert.ok(!gunler.has(g), `tohum ${tohum}: personel ${pid} izinleri ${z[3]} günü çakışıyor`); gunler.add(g); }
      const kullanim = new Map();
      for (const z of list) if (z[2] === 'Yıllık izin' && z[6] === 'Onaylandı') { const k = Math.floor((gunNo(z[3]) - gunNo(per.get(pid)[6])) / 365); kullanim.set(k, (kullanim.get(k) || 0) + z[5]); }
      for (const [k, v] of kullanim) { const yd = gunNo(per.get(pid)[6]) + k * 365, yas = (yd - gunNo(per.get(pid)[5])) / 365.25; assert.ok(k >= 1 && v <= hak(k, yas), `tohum ${tohum}: personel ${pid} hizmet yılı ${k}: ${v} gün > hak ${hak(k, yas)}`); }
    }
    for (const d of tab(r, 'devamsizlik').satirlar) for (const z of kisi.get(d[1]) || []) if (z[6] === 'Onaylandı') assert.ok(!(d[2] >= z[3] && d[2] <= z[4]), `tohum ${tohum}: devamsızlık ${d[0]} onaylı izinde (${z[3]}–${z[4]})`);
    // senaryonun kendi kontrolleri de bunu görür (Doğrulama "hepsi geçti" demeden önce)
    const adlar = r.kontrol.map(k => k.ad.tr);
    assert.ok(adlar.includes('Aynı kişinin izinleri çakışıyor') && adlar.includes('Onaylı izin gününde geç gelme ya da devamsızlık'));
  }
  // kontrol tam kopyayı ve izindeki devamsızlığı gerçekten yakalar (bilerek bozulmuş veriyle)
  const r = uret({ senaryo: 'ik', boyut: 60, tohum: 5, kirlilik: { duzey: 'yok' } });
  const T = Object.fromEntries(r.tablolar.map(t => [t.ad, { ...t, satirlar: t.satirlar.map(x => x.slice()) }]));
  const z = T.izin.satirlar.find(x => x[6] === 'Onaylandı');
  T.izin.satirlar.push([T.izin.satirlar.length + 1, ...z.slice(1)]);
  T.devamsizlik.satirlar.push([T.devamsizlik.satirlar.length + 1, z[1], z[3], 'Geç gelme', 10]);
  const ihlal = Object.fromEntries(ikKontroller(T).map(k => [k.ad.tr, k.ihlal]));
  assert.ok(ihlal['Aynı kişinin izinleri çakışıyor'] >= 1 && ihlal['Onaylı izin gününde geç gelme ya da devamsızlık'] >= 1, JSON.stringify(ihlal));
});

test('S14: dönem içinde işe girenin ücreti, bandın işe giriş tarihine kadarki zamlarla güncellenmiş alt sınırının altında değil', () => {
  for (const [taban, zam] of [[30000, 35], [20000, 50], [40000, 0]]) {
    const r = uret({ senaryo: 'ik', boyut: 200, tohum: 2026, kirlilik: { duzey: 'yok' }, ayar: { taban, zam } });
    const poz = new Map(tab(r, 'pozisyon').satirlar.map(x => [x[0], x]));
    const bas = r.tarif.bas, bit = r.tarif.bit;
    let girenSay = 0;
    for (const p of tab(r, 'personel').satirlar) {
      const son = p[7] || bit;
      // Ocak 1'ler: işe girişe kadar (dönem içinde) tam zam; işe girişten sonra en az %85'i (üreticinin alt sınırı)
      let alt = poz.get(p[10])[4];
      for (let y = +bas.slice(0, 4); y <= +son.slice(0, 4); y++) {
        const o1 = `${y}-01-01`;
        if (o1 < bas || o1 > son) continue;
        alt *= o1 <= p[6] ? 1 + zam / 100 : o1 > p[6] ? 1 + 0.85 * zam / 100 : 1;
      }
      if (p[6] > bas) girenSay++;
      assert.ok(p[14] >= Math.floor(alt / 10) * 10 - 10, `taban ${taban} zam ${zam}: personel ${p[0]} (giriş ${p[6]}) ücret ${p[14]} < ${Math.round(alt)}`);
    }
    assert.ok(girenSay > 10);
  }
});

test('S20/S21/S72: metin olarak sayı CSV\'de temizden farklı; büyük-küçük harf hatası harfleri korur; 0 aykırı sayılmaz', () => {
  const trCsv = v => String(v).replace('.', ','), enCsv = v => String(v);
  // doğrudan: daha önce temizle aynı çıkan değerler
  const rng = new Rng(1);
  // düz sayı: yalnız rakam ve en çok bir ondalık ayırıcı (her iki dilde de sıradan sayı okunur: 729,90 ya da 729.90)
  const duz = /^-?\d+([.,]\d+)?$/;
  for (const v of [1604.45, 729.9, 479.9, 0, 12, 999.99, -5.5, 1234567.8]) for (let i = 0; i < 40; i++) { const k = sayiBicim(v, rng); assert.doesNotMatch(k, duz, `${v} → ${k}`); assert.notEqual(k, trCsv(v)); assert.notEqual(k, enCsv(v)); }
  const tr = s => s.replace(/I/g, 'ı').replace(/İ/g, 'i').toLowerCase();
  for (const senaryo of ['eticaret', 'depo', 'ik']) for (let tohum = 1; tohum <= 6; tohum++) {
    const r = uret({ senaryo, boyut: senaryo === 'ik' ? 80 : 2000, tohum, kirlilik: { duzey: 'agir' } });
    for (const a of r.kirli.anahtar) {
      if (a.tur === 'sayiMetin') assert.doesNotMatch(a.kirli, duz, `${a.temiz} → ${a.kirli}`);
      if (a.tur === 'buyukKucuk') assert.equal(tr(a.kirli), tr(a.temiz), `${a.temiz} → ${a.kirli}`);
      if (a.tur === 'aykiri') assert.notEqual(a.temiz, 0, `${a.tablo}.${a.sutun}`);
    }
  }
});

test('S22: beklenen hata sınırı aşıyorsa oranlar her tabloda aynı katsayıyla ölçeklenir; hatalar ilk tablolarda yığılmaz', () => {
  const r = uret({ senaryo: 'eticaret', boyut: 1500, tohum: 5, kirlilik: { duzey: 'yok' } });
  const dagilim = k => { const m = {}; for (const a of k.anahtar) m[a.tablo] = (m[a.tablo] || 0) + 1; return m; };
  const tam = kirlet(r.tablolar, { duzey: 'agir' }, new Rng(5).alt('kirlet'));
  assert.equal(tam.olcek, 1, 'sınırın altında ölçekleme yok');
  const tamD = dagilim(tam);
  for (const sinir of [400, 2000]) {
    const k = kirlet(r.tablolar, { duzey: 'agir' }, new Rng(5).alt('kirlet'), { sinir });
    assert.ok(k.toplam <= sinir && k.olcek < 1 && k.olcek > 0, `sınır ${sinir}: ${k.toplam}, katsayı ${k.olcek}`);
    assert.ok(k.toplam >= sinir * 0.5, `sınır ${sinir}: ölçek fazla küçük, ${k.toplam} hata`);
    // bağımsız ölçüt: her tablonun hata payı ölçeklemesiz sürümdeki payına yakın; son tablolar da kirlenir
    const d = dagilim(k);
    for (const t of r.tablolar) {
      const pTam = (tamD[t.ad] || 0) / tam.toplam, p = (d[t.ad] || 0) / k.toplam;
      if (pTam >= 0.05) assert.ok(Math.abs(p - pTam) < Math.max(0.06, pTam * 0.5), `sınır ${sinir}: ${t.ad} payı ${p.toFixed(3)} (ölçeklemesiz ${pTam.toFixed(3)})`);
    }
    const son = r.tablolar.filter(t => (tamD[t.ad] || 0) / tam.toplam >= 0.05).at(-1);
    assert.ok(d[son.ad] > 0, `sınır ${sinir}: son tablo (${son.ad}) kirlenmedi`);
    assert.equal(Object.values(k.ozet).reduce((a, b) => a + b, 0), k.toplam, 'özet anahtardaki kadar');
    anahtarUygula(k.tablolar, k.anahtar).forEach((t, i) => assert.deepEqual(t.satirlar, r.tablolar[i].satirlar, `sınır ${sinir}: ${t.ad}`));
    assert.match(sozlukMd({ ...r, tarif: { ...r.tarif, kirlilik: { duzey: 'agir' } }, kirli: k }, { dil: 'tr' }), new RegExp(`katsayı ${String(k.olcek).replace('.', ',')}`), 'sözlük katsayıyı yazar');
  }
  // ölçekleme kapalıyken de sınır korunur: anahtarsız hata kalmaz ve bu işaretlenir
  for (const sinir of [50, 400]) {
    const k = kirlet(r.tablolar, { duzey: 'agir' }, new Rng(5).alt('kirlet'), { sinir, olcekle: false });
    assert.ok(k.toplam <= sinir && k.sinirda, `sınır ${sinir}: ${k.toplam}`);
    anahtarUygula(k.tablolar, k.anahtar).forEach((t, i) => assert.deepEqual(t.satirlar, r.tablolar[i].satirlar, `sınır ${sinir}: ${t.ad}`));
  }
  assert.equal(kirlet(r.tablolar, { duzey: 'hafif' }, new Rng(5).alt('kirlet')).sinirda, false);
});

test('S23: tamamen iade edilen siparişin ödemesi iade edildi, kısmen iade edilenin kısmen; iade olmayan ödeme iade sayılmaz', () => {
  for (let tohum = 1; tohum <= 5; tohum++) {
    const r = uret({ senaryo: 'eticaret', boyut: 3000, tohum, kirlilik: { duzey: 'yok' }, ayar: { iade: 20 } });
    const sip = new Map(tab(r, 'siparis').satirlar.map(x => [x[0], x[9]]));
    const say = new Map();
    for (const o of tab(r, 'odeme').satirlar) { const k = sip.get(o[1]) + ' → ' + o[6]; say.set(k, (say.get(k) || 0) + 1); }
    for (const [k, n] of say) {
      const [s, o] = k.split(' → ');
      if (s === 'İade edildi' || s === 'İptal edildi') assert.equal(o, 'İade edildi', `${k}: ${n}`);
      else if (s === 'Kısmen iade edildi') assert.equal(o, 'Kısmen iade edildi', `${k}: ${n}`);
      else assert.ok(o !== 'İade edildi' && o !== 'Kısmen iade edildi', `${k}: ${n}`);
    }
    assert.ok(say.get('İade edildi → İade edildi') > 0);
  }
});

test('S28/S17: bir siparişin satırları tek toplayıcıda, tek depoda ve arka arkaya; kapalı depoya hedef yok', () => {
  for (let tohum = 1; tohum <= 4; tohum++) {
    const r = uret({ senaryo: 'depo', boyut: 20000, tohum, kirlilik: { duzey: 'yok' } });
    const sip = new Map();
    for (const g of tab(r, 'toplama_gorevi').satirlar) { const s = sip.get(g[4]) || { k: new Set(), bas: g[8], son: g[9] || g[8] }; s.k.add(g[1] + '|' + g[3]); if (g[8] < s.bas) s.bas = g[8]; if ((g[9] || g[8]) > s.son) s.son = g[9] || g[8]; sip.set(g[4], s); }
    let enUzun = 0;
    for (const [no, s] of sip) { assert.equal(s.k.size, 1, `${no}: ${[...s.k]}`); enUzun = Math.max(enUzun, (Date.parse(s.son.replace(' ', 'T') + 'Z') - Date.parse(s.bas.replace(' ', 'T') + 'Z')) / 60000); }
    // en çok 5 adetli bir satırın ~2 dk'sı ve satır arası 40 sn: 20 satırlık sipariş bile bir saati geçmez
    assert.ok(enUzun < 60, `en uzun sipariş ${enUzun.toFixed(1)} dk`);
    assert.deepEqual(tab(r, 'verim_hedefi').satirlar.filter(x => x[1] === 'HDK'), []);
  }
});

test('S29-S35/S56/S57: tarif doğrulaması geçersiz değeri bildirir, sessizce düzeltmez', () => {
  const kod = t => tarifSorunlari(t).map(p => p.kod);
  assert.deepEqual(kod({}), [], 'boş tarif varsayılanlarla geçerli');
  assert.deepEqual(kod({ senaryo: 'eticaret', boyut: 'kucuk', bas: '2025-01-01', bit: '2026-10-31', tohum: 2026, mevsim: 1, ayar: { iade: '7', iptal: 3 }, kirlilik: { duzey: 'hafif', turler: ['eksik'] } }), []);
  assert.deepEqual(kod({ senaryo: 'uzay' }), ['senaryo']);
  for (const v of [5, 0, -100, '', '1.5', 'abc']) assert.deepEqual(kod({ senaryo: 'eticaret', boyut: v }), ['boyutMin'], `boyut ${v}`);
  // Depo: satır sayısı dönemin günlerine göre yetmeli; 10-50 satırda ana tablo boş ya da yarım çıkıyordu (1 Ocak 2027)
  for (const bolge of ['tr', 'intl']) {
    assert.deepEqual(tarifSorunlari({ senaryo: 'depo', bolge, boyut: 92 }), [{ kod: 'boyutMinDonem', alan: 'boyut', min: 93, gun: 31 }]);
    assert.deepEqual(kod({ senaryo: 'depo', bolge, boyut: '93' }), []); assert.deepEqual(kod({ senaryo: 'depo', bolge, boyut: 30, bas: '2026-03-02', bit: '2026-03-08' }), []);
    assert.deepEqual(kod({ senaryo: 'depo', bolge, boyut: 1000, bas: '2026-01-01', bit: '2026-12-31' }), ['boyutMinDonem']);
    for (const b of ['kucuk', 'buyuk']) assert.deepEqual(kod({ senaryo: 'depo', bolge, boyut: b }), []);
    for (const tohum of [1, 2026, 77]) { const r = uret({ senaryo: 'depo', bolge, boyut: 93, tohum, kirlilik: { duzey: 'yok' } }), n = r.tablolar.find(t => t.ad === 'toplama_gorevi').satirlar.length; assert.ok(n > 80 && n < 110, `${bolge} ${tohum}: ${n}`); }
    const bos = uret({ senaryo: 'depo', bolge, boyut: 10, tohum: 1, kirlilik: { duzey: 'yok' } }); assert.doesNotMatch(JSON.stringify(bos.hedefler), /NaN|Infinity/);
  }
  const max = anaSinir('eticaret');
  assert.ok(max >= 150000 && max * 5.5 <= SINIR.tarayici, `tarayıcı üst sınırı ${max}`);
  assert.deepEqual(kod({ senaryo: 'eticaret', boyut: 10000000 }), ['boyutMax']);
  assert.deepEqual(kod({ senaryo: 'eticaret', boyut: max }), []);
  assert.throws(() => uret({ senaryo: 'eticaret', boyut: 10000000 }), e => e.code === 'tooLarge', 'üretimden önce reddedilir');
  for (const v of [-1, 1.5, '', 'abc', 99999999999]) assert.deepEqual(kod({ tohum: v }), ['tohum'], `tohum ${v}`);
  assert.deepEqual(kod({ tohum: 0 }), []);
  for (const v of [999, -5, '', 'x']) assert.deepEqual(kod({ senaryo: 'eticaret', ayar: { iade: v } }), ['ayar'], `iade ${v}`);
  assert.deepEqual(kod({ senaryo: 'eticaret', ayar: { iptal: 100 } }), ['ayar']);
  assert.deepEqual(kod({ bas: '' }), ['tarih'], 'boş başlangıç');
  assert.deepEqual(kod({ bas: '2025-02-30' }), ['tarih']);
  assert.deepEqual(kod({ bas: '2019-01-01', bit: '2020-01-01' }), ['donemYil']);
  assert.deepEqual(kod({ bas: '2026-01-01', bit: '2025-01-01' }), ['donem']);
  assert.deepEqual(kod({ mevsim: 2 }), ['mevsim']);
  assert.deepEqual(kod({ kirlilik: { duzey: 'cok' } }), ['kirlilik']);
  assert.deepEqual(kod({ kirlilik: { duzey: 'orta', turler: [] } }), ['turBos']);
  assert.deepEqual(kod({ kirlilik: { duzey: 'yok', turler: [] } }), []);
  assert.deepEqual(kod({ kirlilik: { duzey: 'orta', turler: ['eksik', 'uydurma'] } }), ['tur']);
  assert.deepEqual(kod('metin'), ['bicim']);
});

test('S31: tohum 0 ile 1 farklı veri verir', () => {
  const h = r => createHash('sha256').update(JSON.stringify(r.tablolar.map(t => t.satirlar))).digest('hex');
  for (const senaryo of ['eticaret', 'ik']) assert.notEqual(h(uret({ senaryo, boyut: senaryo === 'ik' ? 30 : 300, tohum: 0 })), h(uret({ senaryo, boyut: senaryo === 'ik' ? 30 : 300, tohum: 1 })), senaryo);
});

test('S09/S18/S19/S70: tarif.json biçimleri taşır; her hedefin toleransı var; binde ve yüzde yazımı', async () => {
  const r = uret({ senaryo: 'depo', boyut: 3000, tohum: 1, kirlilik: { duzey: 'yok' } });
  const fl = await dosyalar(r, { bicimler: ['csv', 'json'], diyalektler: [] }, JSZip);
  const t = JSON.parse(fl.find(f => f.yol.endsWith('tarif.json')).icerik);
  assert.deepEqual(t.bicimler, ['csv', 'json']);
  for (const s of ['eticaret', 'depo', 'ik']) for (const h of uret({ senaryo: s, boyut: s === 'ik' ? 30 : 600 }).hedefler) if (h.hedef != null) assert.ok(h.tol > 0 && h.tol < 1, `${s}: ${h.ad.tr}`);
  const md = fl[0].icerik;
  assert.match(md, /\| Toplama hata oranı \| 4 ‰ \| ±%35 \|/);
  const e = sozlukMd(uret({ senaryo: 'eticaret', boyut: 600 }), { dil: 'tr' });
  assert.match(e, /\| İade oranı \(teslim edilen satır\) \| %7 \|/);
  assert.match(sozlukMd(uret({ senaryo: 'eticaret', boyut: 600, dil: 'en' }), { dil: 'en' }), /\| Return rate \(delivered lines\) \| 7% \|/);
});

test('csv okuyucu yardımcı kendini doğrular', () => {
  const t = { sutunlar: [{ ad: 'a' }, { ad: 'b' }], satirlar: [['x;y', 'he said "hi"'], [null, ' baş']] };
  assert.deepEqual(csvOku(csv(t), ';'), [['a', 'b'], ['x;y', 'he said "hi"'], ['', ' baş']]);
});

// --- Kullanıcı kararları (14 Aralık 2026): S15/S16, S13, S33, S43, S55 ---

test('S15/S16: depoda dönem boyuta bağlı; kadro doluluğu ölçüsü veriden bağımsız hesapla tutar', () => {
  const tn = SENARYOLAR.depo.tanim;
  // karar 1 (14 Ara): Küçük 40.000 → 80.000; Orta ve Büyük değişmedi
  assert.deepEqual([tn.boyut.kucuk, tn.boyut.orta, tn.boyut.buyuk], [80000, 250000, 900000]);
  assert.equal(anaSinir('depo'), 1000000, 'tarayıcı sınırı değişmedi');
  const ay = t => { const [a, b] = [t.bas, t.bit].map(gunNo); return Math.round((b - a + 1) / 30.4); };
  assert.equal(ay(tarifDuzelt({ senaryo: 'depo', boyut: 'kucuk' })), 1);
  assert.equal(ay(tarifDuzelt({ senaryo: 'depo', boyut: 'orta' })), 3);
  assert.equal(ay(tarifDuzelt({ senaryo: 'depo', boyut: 'buyuk' })), 6);
  assert.equal(ay(tarifDuzelt({ senaryo: 'depo', boyut: 3000 })), 1, 'özel boyut en yakın hazır boyutun dönemini alır');
  assert.equal(ay(tarifDuzelt({ senaryo: 'depo', boyut: 600000 })), 6);
  assert.deepEqual(tarifSorunlari({ senaryo: 'depo', boyut: 'buyuk' }), [], 'varsayılan dönem geçerli');
  assert.equal(tarifDuzelt({ senaryo: 'eticaret', boyut: 'buyuk' }).bas, '2025-01-01', 'diğer senaryolar etkilenmez');
  const r = uret({ senaryo: 'depo', boyut: 'kucuk', tohum: 3, kirlilik: { duzey: 'yok' } });
  const T = Object.fromEntries(r.tablolar.map(t => [t.ad, t]));
  // bağımsız: tamamlanan satır / (vardiyaya yazılan toplayıcı × net 7,5 saat)
  const rol = new Map(T.personel.satirlar.map(p => [p[0], p[6]]));
  const toplayiciVardiya = T.personel_vardiya.satirlar.filter(v => rol.get(v[4]) === 'Toplayıcı').length;
  const tamam = T.toplama_gorevi.satirlar.filter(g => g[10] !== 'IPTAL').length;
  const h = r.hedefler.find(x => x.ad.tr.startsWith('Kadro doluluğu'));
  assert.ok(h && h.tur === 'oran' && h.hedef != null, 'Doğrulama\'da kadro doluluğu hedefli');
  // tam dolu toplayıcı = ayardaki verim × yapılan satırların vardiya karmasıyla ağırlıklı vardiya çarpanı × %85
  const carpan = { Sabah: 1, 'Akşam': 0.97, Gece: 0.9 }, tg = T.toplama_gorevi.satirlar.filter(g => g[10] !== 'IPTAL');
  const tamDolu = 85 * tg.reduce((a, g) => a + carpan[g[2]], 0) / tg.length * 0.85;
  const beklenen = tamam / (toplayiciVardiya * 7.5) / tamDolu;
  assert.ok(Math.abs(h.gercek - beklenen) < 1e-9, `${h.gercek} ≠ ${beklenen}`);
  assert.match(h.not.tr, /doluluk %\d+/);
  // eski varsayılanda (22 ay) toplayıcı-vardiya başına 4-5 satır düşüyordu; şimdi en az ~80
  assert.ok(tamam / toplayiciVardiya > 80, `toplayıcı-vardiya başına ${(tamam / toplayiciVardiya).toFixed(1)} satır`);
  for (const x of r.hedefler) if (x.hedef != null) assert.ok(Math.abs(x.gercek - x.hedef) <= Math.abs(x.hedef) * x.tol, `${x.ad.tr}: ${x.gercek} / ${x.hedef}`);
});

test('S13: pozisyon_bant yıllık bantları tutar; bant dışı oranı o yılın bandıyla gerçekçi; SQL, CSV ve Excel\'de var', async () => {
  for (const [ayar, enAz, enCok] of [[{}, 0.01, 0.2], [{ zam: 0 }, 0, 0], [{ zam: 60 }, 0.01, 0.25]]) {
    const r = uret({ senaryo: 'ik', boyut: 300, tohum: 7, kirlilik: { duzey: 'yok' }, ayar });
    const T = Object.fromEntries(r.tablolar.map(t => [t.ad, t]));
    const zam = (ayar.zam ?? 35) / 100, bas = r.tarif.bas, bit = r.tarif.bit;
    const yillar = []; for (let y = +bas.slice(0, 4); y <= +bit.slice(0, 4); y++) yillar.push(y);
    assert.equal(T.pozisyon_bant.satirlar.length, T.pozisyon.satirlar.length * yillar.length);
    // bağımsız: dönem başı bandı × dönem içindeki (o yıla kadarki) Ocak zamları
    const poz = new Map(T.pozisyon.satirlar.map(p => [p[0], p]));
    for (const [, pid, y, alt, ust] of T.pozisyon_bant.satirlar) {
      let c = 1; for (let k = +bas.slice(0, 4); k <= y; k++) if (`${k}-01-01` >= bas) c *= 1 + zam;
      assert.ok(Math.abs(alt - poz.get(pid)[4] * c) <= 5 && Math.abs(ust - poz.get(pid)[5] * c) <= 5, `poz ${pid} ${y}: ${alt}-${ust}`);
    }
    const bant = new Map(T.pozisyon_bant.satirlar.map(b => [b[1] + '|' + b[2], b]));
    let dis = 0;
    for (const p of T.personel.satirlar) { const b = bant.get(p[10] + '|' + (p[7] || bit).slice(0, 4)); assert.ok(b, `personel ${p[0]} için bant yok`); if (p[14] < b[3] || p[14] > b[4]) dis++; }
    const oran = dis / T.personel.satirlar.length;
    assert.ok(oran >= enAz && oran <= enCok, `zam ${zam}: bant dışı %${(oran * 100).toFixed(1)}`);
  }
  // SQL'de yıla göre JOIN gerçekten çalışır; dışa aktarımlarda tablo var
  const { DatabaseSync } = await import('node:sqlite');
  const r = uret({ senaryo: 'ik', boyut: 120, tohum: 2, kirlilik: { duzey: 'hafif' } });
  const db = new DatabaseSync(':memory:'); db.exec('PRAGMA foreign_keys = ON'); db.exec(sql(r.tablolar, 'sqlite'));
  const q = db.prepare(`SELECT COUNT(*) n, SUM(CASE WHEN p.brut_ucret < b.ucret_alt OR p.brut_ucret > b.ucret_ust THEN 1 ELSE 0 END) dis
    FROM personel p JOIN pozisyon_bant b ON b.pozisyon_id = p.pozisyon_id AND b.yil = CAST(substr(COALESCE(p.isten_ayrilis, '${r.tarif.bit}'), 1, 4) AS INTEGER)`).get();
  assert.equal(q.n, tab(r, 'personel').satirlar.length, 'her çalışanın o yıla ait bandı var');
  assert.ok(q.dis > 0 && q.dis < q.n * 0.2, `bant dışı ${q.dis}/${q.n}`);
  assert.equal(db.prepare('PRAGMA foreign_key_check').all().length, 0);
  const fl = await dosyalar({ ...r, tarif: { ...r.tarif, dil: 'en' } }, { bicimler: ['csv', 'xlsx', 'sql'], diyalektler: ['tsql'] }, JSZip);
  const ad = new Set(fl.map(f => f.yol.split('/').slice(1).join('/')));
  assert.ok(ad.has('clean/csv/position_band.csv') && ad.has('dirty/csv/position_band.csv'), [...ad].join(', '));
  assert.match(fl.find(f => f.yol.endsWith('clean/sql/hr_tsql.sql')).icerik, /CREATE TABLE position_band \(/);
  const wb = await JSZip.loadAsync(fl.find(f => f.yol.endsWith('clean/hr.xlsx')).icerik);
  assert.match(await wb.file('xl/workbook.xml').async('string'), /name="position_band"/);
  const md = sozlukMd(r, { dil: 'tr' });
  assert.match(md, /### pozisyon_bant \(/); assert.match(md, /FK → pozisyon\.pozisyon_id/);
});

test('S33: en kısa dönem senaryoya göre zorunlu (e-ticaret 1 ay, depo 1 hafta, İK 3 ay)', () => {
  const kod = t => tarifSorunlari(t).map(p => p.kod);
  for (const [senaryo, bas, kisa, yeter] of [['eticaret', '2026-02-01', '2026-02-27', '2026-02-28'], ['eticaret', '2026-03-15', '2026-04-13', '2026-04-14'], ['depo', '2026-10-01', '2026-10-06', '2026-10-07'], ['ik', '2026-01-01', '2026-03-30', '2026-03-31']]) {
    const p = tarifSorunlari({ senaryo, bas, bit: kisa });
    assert.deepEqual(p.map(x => x.kod), ['donemKisa'], `${senaryo} ${bas} → ${kisa}`);
    assert.equal(p[0].enAz, yeter); assert.equal(p[0].alan, 'bit');
    assert.deepEqual(kod({ senaryo, bas, bit: yeter }), [], `${senaryo} ${bas} → ${yeter}`);
    assert.throws(() => uret({ senaryo, bas, bit: kisa, boyut: 50 }), e => e.code === 'donemKisa', 'üretim de reddeder');
  }
  assert.deepEqual(kod({ senaryo: 'eticaret', bas: '2026-01-01', bit: '2026-01-01' }), ['donemKisa'], 'tek gün');
});

test('S43/S55: anahtardaki her hatanın notu var; kirli Excel\'in son sayfası cevap anahtarı', async () => {
  const r = uret({ senaryo: 'eticaret', boyut: 1500, tohum: 6, kirlilik: { duzey: 'orta' } });
  const bos = r.kirli.anahtar.filter(a => !a.not);
  assert.deepEqual(bos.map(a => a.tur).slice(0, 5), [], 'notsuz hata türü');
  for (const dil of ['tr', 'en']) {
    const fl = await dosyalar({ ...r, tarif: { ...r.tarif, dil } }, { bicimler: ['xlsx'] }, JSZip);
    const kirliX = fl.find(f => /\/(kirli\/eticaret_kirli|dirty\/ecommerce_dirty)\.xlsx$/.test(f.yol));
    const wb = await JSZip.loadAsync(kirliX.icerik);
    const sayfalar = [...(await wb.file('xl/workbook.xml').async('string')).matchAll(/name="([^"]+)"/g)].map(m => m[1]);
    assert.equal(sayfalar.at(-1), dil === 'en' ? 'error_key' : 'hata_anahtari');
    const x = await wb.file(`xl/worksheets/sheet${sayfalar.length}.xml`).async('string');
    assert.equal((x.match(/<row /g) || []).length, r.kirli.anahtar.length + 1, 'her hata bir satır');
    const temiz = fl.find(f => /\/(temiz\/eticaret|clean\/ecommerce)\.xlsx$/.test(f.yol));
    assert.doesNotMatch(await (await JSZip.loadAsync(temiz.icerik)).file('xl/workbook.xml').async('string'), /hata_anahtari|error_key/);
  }
});
