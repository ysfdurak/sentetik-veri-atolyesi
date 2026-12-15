// International depo ve İK (0.5.0). Beklenen değerler testte ÜRETİCİDEN BAĞIMSIZ hesaplanır: tatil günleri (Paskalya tarihleri
// elle yazılı), vardiya saatleri, izin kuralı tablosu, iş günü sayımı, kur çarpımı ve kadro doluluğu bu dosyanın kendi bilgisidir;
// üretici yalnız veriyi verir. Türkiye bölgesinin bayt bayt aynı kaldığı uluslararasi.test.mjs'deki anlık görüntüyle denetlenir.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { uret } from '../web/js/uret.js';
import { anahtarUygula } from '../web/js/kirlet.js';
import { csv, sql, json, xlsx } from '../web/js/disa.js';
import { dosyalar, sozlukMd } from '../web/js/paket.js';
import { ILLER } from '../web/js/sozluk.js';
import { kontroller as depoKontrol } from '../web/js/senaryolar/depo-intl.js';
import { kontroller as ikKontrol } from '../web/js/senaryolar/ik-intl.js';

const req = createRequire(new URL('../mcp/package.json', import.meta.url));
const JSZip = req('jszip');
const tab = (r, ad) => r.tablolar.find(t => t.ad === ad);
const sut = (t, ad) => { const i = t.sutunlar.findIndex(c => c.ad === ad); assert.ok(i >= 0, `${t.ad}.${ad} yok`); return i; };
const kol = (r, tb, c) => { const t = tab(r, tb), i = sut(t, c); return t.satirlar.map(x => x[i]); };

// --- testin kendi bilgisi ---
const PARA = { US: 'USD', GB: 'GBP', DE: 'EUR', FR: 'EUR', ES: 'EUR', NL: 'EUR' };
const TR_HARF = /[ğĞıİşŞ]/;
const iller = new Set(ILLER.flatMap(x => [x[1], x[1].normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ı/g, 'i').replace(/İ/g, 'I')]).map(x => x.toLowerCase()));
// Paskalya pazarı (elle; kaynak: herhangi bir Paskalya tablosu)
const PASKALYA = { 2023: '2023-04-09', 2024: '2024-03-31', 2025: '2025-04-20', 2026: '2026-04-05', 2027: '2027-03-28' };
const G = s => Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10)) / 864e5;
const S = g => new Date(g * 864e5).toISOString().slice(0, 10);
const hg = g => (new Date(g * 864e5).getUTCDay() + 6) % 7; // 0 pazartesi … 6 pazar
const nInci = (y, a, gunNo, n) => { // gunNo: 0 pazartesi; n = -1 son
  if (n > 0) { const ilk = G(`${y}-${String(a).padStart(2, '0')}-01`); return ilk + ((gunNo - hg(ilk) + 7) % 7) + (n - 1) * 7; }
  const son = G(`${a === 12 ? y + 1 : y}-${String(a === 12 ? 1 : a + 1).padStart(2, '0')}-01`) - 1; return son - ((hg(son) - gunNo + 7) % 7);
};
function tatiller(u, y) {
  const p = G(PASKALYA[y]), f = md => G(`${y}-${md}`);
  const l = {
    US: [f('01-01'), nInci(y, 5, 0, -1), f('07-04'), nInci(y, 9, 0, 1), nInci(y, 11, 3, 4), f('12-25')],
    GB: [f('01-01'), p - 2, p + 1, nInci(y, 5, 0, 1), nInci(y, 5, 0, -1), nInci(y, 8, 0, -1), f('12-25'), f('12-26')],
    DE: [f('01-01'), p - 2, p + 1, f('05-01'), p + 39, p + 50, f('10-03'), f('12-25'), f('12-26')],
    FR: [f('01-01'), p + 1, f('05-01'), f('05-08'), p + 39, p + 50, f('07-14'), f('08-15'), f('11-01'), f('11-11'), f('12-25')],
    ES: [f('01-01'), f('01-06'), p - 2, f('05-01'), f('08-15'), f('10-12'), f('11-01'), f('12-06'), f('12-08'), f('12-25')],
    NL: [f('01-01'), p + 1, hg(f('04-27')) === 6 ? f('04-26') : f('04-27'), p + 39, p + 50, f('12-25'), f('12-26')]
  }[u];
  return new Set(l);
}
const TATIL = new Map();
const tatil = (u, g) => { const y = new Date(g * 864e5).getUTCFullYear(), k = u + y; if (!TATIL.has(k)) TATIL.set(k, tatiller(u, y)); return TATIL.get(k).has(g); };
// bilinen birkaç tarih (Paskalya'dan bağımsız da doğrulansın)
test('test takvimi: bilinen 2026 tatilleri', () => {
  for (const [u, d] of [['US', '2026-11-26'], ['US', '2026-09-07'], ['US', '2026-05-25'], ['GB', '2026-08-31'], ['GB', '2026-04-03'], ['DE', '2026-05-14'], ['DE', '2026-10-03'], ['NL', '2026-04-27'], ['FR', '2026-07-14']]) assert.ok(tatil(u, G(d)), `${u} ${d}`);
  assert.ok(!tatil('US', G('2026-11-27')) && !tatil('DE', G('2026-10-02')));
});
const isGunu = (u, g) => hg(g) < 5 && !tatil(u, g);
const isGunuSay = (u, a, b) => { let n = 0; for (let g = a; g <= b; g++) if (isGunu(u, g)) n++; return n; };
// vardiya başlangıç saatleri (yerel): Hollanda 7/15/23, diğerleri 6/14/22
const VSAAT = { US: [6, 14, 22], GB: [6, 14, 22], DE: [6, 14, 22], NL: [7, 15, 23] };
const VARDIYA = ['Morning', 'Evening', 'Night'];
// yıllık izin kuralı: [yasal asgari iş günü (ABD yok), resmî tatil dahil mi, kullanılabilir iş günü]
const IZIN = { DE: [20, 0, 20], FR: [25, 0, 25], GB: [28, 1, 20], NL: [20, 0, 20], ES: [22, 0, 22], US: [null, 0, 15] };
const GB_RESMI_TATIL = 8; // İngiltere ve Galler bank holidays

const depoUret = (o = {}) => uret({ senaryo: 'depo', bolge: 'intl', kirlilik: { duzey: 'yok' }, ...o });
const ikUret = (o = {}) => uret({ senaryo: 'ik', bolge: 'intl', kirlilik: { duzey: 'yok' }, ...o });

function turkceYok(r) {
  for (const t of [...r.tablolar, ...(r.kirli ? r.kirli.tablolar : [])]) for (const row of t.satirlar) for (const v of row) {
    if (typeof v !== 'string') continue;
    assert.doesNotMatch(v, TR_HARF, `${t.ad}: ${v}`);
    assert.ok(!iller.has(v.trim().toLowerCase()), `${t.ad}: Türk il adı ${v}`);
    assert.doesNotMatch(v, /\bTL\b|₺|\bTRY\b/, `${t.ad}: ${v}`);
  }
}
const icinde = (kume, izin, ad) => { for (const v of kume) assert.ok(izin.includes(v), `${ad}: ${v}`); };

test('International depo: Türkçeye özgü harf, Türk il adı ve TL yok (temiz ve ağır kirli); sabit listeler İngilizce kod', () => {
  for (const tohum of [1, 2026]) {
    const r = depoUret({ boyut: 20000, tohum, kirlilik: { duzey: 'agir' } });
    turkceYok(r);
    icinde(new Set(kol(r, 'toplama_gorevi', 'durum')), ['COMPLETED', 'SHORT', 'CANCELLED'], 'durum');
    assert.deepEqual(new Set(kol(r, 'toplama_gorevi', 'durum')), new Set(['COMPLETED', 'SHORT', 'CANCELLED']), 'üç durum kodu da görünür');
    for (const [tb, c] of [['toplama_gorevi', 'vardiya'], ['personel', 'vardiya'], ['personel_vardiya', 'vardiya'], ['verim_hedefi', 'vardiya'], ['vardiya_tanimi', 'vardiya']]) icinde(new Set(kol(r, tb, c)), VARDIYA, `${tb}.${c}`);
    icinde(new Set(kol(r, 'personel', 'rol')), ['Picker', 'Shift supervisor'], 'rol');
    icinde(new Set(kol(r, 'toplama_hatasi', 'hata_turu')), ['Wrong item', 'Short pick', 'Over pick', 'Damaged item', 'Picked from wrong location'], 'hata_turu');
    icinde(new Set(kol(r, 'toplama_hatasi', 'tespit_yeri')), ['Packing check', 'Customer complaint'], 'tespit_yeri');
    icinde(new Set(kol(r, 'toplama_gorevi', 'urun_kategorisi')), ['Furniture', 'Home Textiles', 'Kitchen', 'Lighting', 'Decor', 'Bathroom'], 'kategori');
    for (const v of kol(r, 'toplama_gorevi', 'lokasyon')) assert.match(v, /^A\d{2}-R\d{2}-L[1-5]$/);
    // ulusal kimlik ya da telefon sütunu yok
    for (const t of r.tablolar) for (const c of t.sutunlar) assert.doesNotMatch(c.ad + ' ' + (c.en || ''), /(^|[_ ])(tc|tckn|kimlik|telefon|phone|ssn|national|iban|tax|passport)([_ ]|$)/i, c.ad);
  }
});

test('International depo: sipariş numarası e-ticaretle aynı biçim; ülke deponun ülkesi; yerel vardiya saatleri', () => {
  const r = depoUret({ boyut: 'kucuk', tohum: 4 });
  const D = tab(r, 'depo'), ulke = new Map(D.satirlar.map(x => [x[0], x[sut(D, 'ulke_kodu')]]));
  const T = tab(r, 'toplama_gorevi'), i = { d: sut(T, 'depo_kodu'), u: sut(T, 'ulke_kodu'), v: sut(T, 'vardiya'), s: sut(T, 'siparis_no'), b: sut(T, 'baslangic_zamani'), p: sut(T, 'personel_id') };
  // e-ticaret International sipariş numarası biçimi
  const e = uret({ senaryo: 'eticaret', bolge: 'intl', boyut: 300, tohum: 4, kirlilik: { duzey: 'yok' } });
  const BICIM = /^(US|GB|DE|FR|ES|NL)-\d{4}-\d{7}$/;
  for (const x of kol(e, 'siparis', 'siparis_no')) assert.match(x, BICIM);
  for (const x of T.satirlar) {
    assert.match(x[i.s], BICIM); assert.equal(x[i.s].slice(0, 2), x[i.u]); assert.equal(x[i.s].slice(3, 7), x[i.b].slice(0, 4));
    assert.equal(x[i.u], ulke.get(x[i.d]));
    // görevin saati vardiyanın yerel penceresinde (başlangıçtan 8 saat içinde, gece vardiyası gece yarısını geçer)
    const vi = VARDIYA.indexOf(x[i.v]), bas = VSAAT[x[i.u]][vi], sa = +x[i.b].slice(11, 13);
    const fark = (sa - bas + 24) % 24; assert.ok(fark < 8, `${x[i.d]} ${x[i.v]} ${x[i.b]}`);
  }
  const V = tab(r, 'vardiya_tanimi');
  for (const x of V.satirlar) { const u = ulke.get(x[1]), vi = VARDIYA.indexOf(x[2]); assert.equal(x[3], `${String(VSAAT[u][vi]).padStart(2, '0')}:00`); assert.equal(x[4], `${String((VSAAT[u][vi] + 8) % 24).padStart(2, '0')}:00`); assert.equal(x[5], 30); }
  // personel kendi deposunun ülkesinde
  const P = tab(r, 'personel');
  for (const x of P.satirlar) assert.equal(x[sut(P, 'ulke_kodu')], ulke.get(x[sut(P, 'depo_kodu')]));
  // her aktif depoda sabah vardiyası açık, kapalı depoda (aktif = 0) görev yok; bütün ülkeler (FR, ES dahil) depo tablosunda değil
  const aktif = D.satirlar.filter(x => x[sut(D, 'aktif')] === 1).map(x => x[0]);
  for (const k of aktif) assert.ok(V.satirlar.some(x => x[1] === k && x[2] === 'Morning'), k);
  assert.ok(!T.satirlar.some(x => !aktif.includes(x[i.d])));
  assert.deepEqual(new Set(D.satirlar.map(x => x[sut(D, 'ulke_kodu')])), new Set(['US', 'GB', 'DE', 'NL']));
});

test('International depo: kadro doluluğu %55-85 (veriden bağımsız hesap); vardiya hacme bağlı; bütünlük kontrolleri 0', () => {
  const VERIM = { Morning: 1, Evening: 0.97, Night: 0.9 };
  for (const [boyut, tohumlar] of [['kucuk', [1, 2, 3, 2026]], ['orta', [5]], ['buyuk', [7]]]) for (const tohum of tohumlar) {
    const r = depoUret({ boyut, tohum });
    const P = tab(r, 'personel'), rol = new Map(P.satirlar.map(x => [x[0], x[sut(P, 'rol')]]));
    const cagri = tab(r, 'personel_vardiya').satirlar.filter(x => rol.get(x[4]) === 'Picker').length;
    const T = tab(r, 'toplama_gorevi'), yapilan = T.satirlar.filter(x => x[sut(T, 'durum')] !== 'CANCELLED');
    const verim = 85 * yapilan.reduce((a, x) => a + VERIM[x[sut(T, 'vardiya')]], 0) / yapilan.length;
    const doluluk = yapilan.length / (cagri * 7.5) / (verim * 0.85);
    assert.ok(doluluk >= 0.55 && doluluk <= 0.85, `${boyut}/${tohum}: doluluk ${doluluk}`);
    const h = r.hedefler.find(x => x.ad.tr === 'Kadro doluluğu'); assert.ok(Math.abs(h.gercek - doluluk) < 0.01, `üretici ${h.gercek}, test ${doluluk}`);
    for (const x of r.hedefler) if (x.hedef != null) assert.ok(Math.abs(x.gercek - x.hedef) <= Math.abs(x.hedef) * x.tol, `${boyut}/${tohum} ${x.ad.tr}: ${x.hedef} / ${x.gercek}`);
    const ih = r.kontrol.filter(k => k.ihlal); assert.equal(ih.length, 0, ih.map(k => (k.ad.tr || k.ad) + '=' + k.ihlal).join(', '));
    // açılmayan vardiyada görev, hedef ve kadro yok; açık her vardiyanın hedefi var
    const V = new Set(tab(r, 'vardiya_tanimi').satirlar.map(x => x[1] + '|' + x[2])), H = new Set(tab(r, 'verim_hedefi').satirlar.map(x => x[1] + '|' + x[2]));
    assert.deepEqual(V, H);
    for (const x of T.satirlar) assert.ok(V.has(x[1] + '|' + x[sut(T, 'vardiya')]));
    if (boyut === 'kucuk') assert.ok(!T.satirlar.some(x => x[sut(T, 'vardiya')] === 'Night'), 'Küçük boyutta gece vardiyası açılmaz (Türkiye kuralı)');
  }
});

test('International depo: ülkenin resmî tatilinde ve Almanya\'da pazar depo kapalı; tatil olmayan günde çalışır', () => {
  const r = depoUret({ boyut: 120000, bas: '2026-01-01', bit: '2026-12-31', tohum: 9 });
  const D = tab(r, 'depo'), ulke = new Map(D.satirlar.map(x => [x[0], x[sut(D, 'ulke_kodu')]]));
  const T = tab(r, 'toplama_gorevi'), iv = sut(T, 'vardiya'), ib = sut(T, 'baslangic_zamani');
  // görevin iş günü: gece vardiyasında gece yarısından sonra önceki gün
  const isG = x => { const g = G(x[ib].slice(0, 10)); return x[iv] === 'Night' && +x[ib].slice(11, 13) < 12 ? g - 1 : g; };
  const gunler = new Map();
  for (const x of T.satirlar) { const u = ulke.get(x[1]), g = isG(x); assert.ok(!tatil(u, g), `${x[1]} tatilde görev ${S(g)}`); if (u === 'DE') assert.notEqual(hg(g), 6, `BHF pazar ${S(g)}`); gunler.set(x[1] + S(g), 1); }
  for (const x of tab(r, 'personel_vardiya').satirlar) { const u = ulke.get(x[2]); assert.ok(!tatil(u, G(x[1])), `vardiya kaydı tatilde ${x[1]}`); }
  for (const [k, d] of [['EDI', '2026-11-27'], ['BHF', '2026-10-02'], ['MKY', '2026-09-01'], ['TLB', '2026-04-28'], ['EDI', '2026-11-29']]) assert.ok(gunler.has(k + d), `${k} ${d} çalışmalı`);
  for (const [k, d] of [['EDI', '2026-11-26'], ['ONT', '2026-07-04'], ['MKY', '2026-08-31'], ['BHF', '2026-05-14'], ['TLB', '2026-04-27'], ['BHF', '2026-11-29']]) assert.ok(!gunler.has(k + d), `${k} ${d} kapalı olmalı`);
  assert.equal(r.kontrol.filter(k => k.ihlal).length, 0);
});

test('International İK: Türkçeye özgü harf, Türk il adı ve TL yok; sabit listeler İngilizce; Türk İş Kanunu değerleri yok', () => {
  for (const tohum of [1, 2026]) {
    const r = ikUret({ boyut: 300, tohum, kirlilik: { duzey: 'agir' } });
    turkceYok(r);
    icinde(new Set(kol(r, 'izin', 'izin_turu')), ['Annual leave', 'Sick leave', 'Compassionate leave', 'Unpaid leave'], 'izin_turu');
    icinde(new Set(kol(r, 'izin', 'onay_durumu')), ['Approved', 'Rejected'], 'onay');
    icinde(new Set(kol(r, 'devamsizlik', 'tur')), ['Late arrival', 'Unexcused absence'], 'devamsizlik');
    icinde(new Set(kol(r, 'personel', 'ayrilis_nedeni').filter(Boolean)), ['Resignation', 'Dismissal', 'Retirement', 'Left during probation', 'End of contract'], 'ayrilis');
    icinde(new Set(kol(r, 'personel', 'cinsiyet')), ['F', 'M'], 'cinsiyet');
    assert.equal(new Set(kol(r, 'personel', 'ulke_kodu')).size, 6, 'altı ülkede çalışan');
    for (const t of r.tablolar) for (const c of t.sutunlar) assert.doesNotMatch(c.ad + ' ' + (c.en || ''), /(^|[_ ])(tc|tckn|kimlik|telefon|phone|ssn|national_id|iban|tax_id|passport)([_ ]|$)/i, c.ad);
    // emeklilik 60 ve üstü; dönem sonunda en çok 67 yaş
    const P = tab(r, 'personel');
    for (const x of P.satirlar) {
      const son = x[sut(P, 'isten_ayrilis')] || r.tarif.bit, yas = (G(son) - G(x[sut(P, 'dogum_tarihi')])) / 365.25;
      assert.ok(yas < 68, `yaş ${yas}`);
      if (x[sut(P, 'ayrilis_nedeni')] === 'Retirement') assert.ok(yas >= 60, `emeklilik ${yas}`);
    }
  }
});

test('International İK: izin kuralı tablosu ülke kuralına uyar; kullanım hakkı aşmaz; iş günü ülkenin takvimiyle; çakışma yok', () => {
  for (const tohum of [1, 2, 3]) {
    const r = ikUret({ boyut: 400, tohum });
    const K = tab(r, 'izin_kurali'), hak = new Map();
    assert.equal(K.satirlar.length, 6);
    for (const x of K.satirlar) {
      const [yasal, dahil, kul] = IZIN[x[0]];
      assert.equal(x[sut(K, 'yasal_asgari_is_gunu')], yasal, x[0]); assert.equal(x[sut(K, 'resmi_tatil_dahil')], dahil, x[0]); assert.equal(x[sut(K, 'sirket_hakki_is_gunu')], kul, x[0]);
      assert.equal(x[sut(K, 'hak_turu')], yasal == null ? 'Company policy' : 'Statutory minimum');
      if (yasal != null) assert.ok(kul + (dahil ? GB_RESMI_TATIL : 0) >= yasal, `${x[0]}: şirket hakkı yasal asgarinin altında`);
      hak.set(x[0], kul);
    }
    const P = tab(r, 'personel'), per = new Map(P.satirlar.map(x => [x[0], x]));
    const I = tab(r, 'izin'), ix = { p: sut(I, 'personel_id'), u: sut(I, 'ulke_kodu'), t: sut(I, 'izin_turu'), a: sut(I, 'baslangic'), b: sut(I, 'bitis'), n: sut(I, 'is_gunu'), o: sut(I, 'onay_durumu') };
    const kullan = new Map(), kisi = new Map();
    for (const x of I.satirlar) {
      const p = per.get(x[ix.p]), u = p[sut(P, 'ulke_kodu')];
      assert.equal(x[ix.u], u);
      assert.equal(x[ix.n], isGunuSay(u, G(x[ix.a]), G(x[ix.b])), `iş günü ${u} ${x[ix.a]}→${x[ix.b]}`);
      assert.ok(isGunu(u, G(x[ix.a])) && isGunu(u, G(x[ix.b])), `izin iş günüyle başlar ve biter ${u} ${x[ix.a]} ${x[ix.b]}`);
      assert.ok(x[ix.a] >= p[sut(P, 'ise_giris')] && (!p[sut(P, 'isten_ayrilis')] || x[ix.b] <= p[sut(P, 'isten_ayrilis')]));
      if (!kisi.has(x[ix.p])) kisi.set(x[ix.p], []); kisi.get(x[ix.p]).push([x[ix.a], x[ix.b], x[ix.o]]);
      if (x[ix.t] === 'Annual leave' && x[ix.o] === 'Approved') { assert.equal(x[ix.a].slice(0, 4), x[ix.b].slice(0, 4), 'yıllık izin takvim yılında'); const k = x[ix.p] + '|' + x[ix.a].slice(0, 4); kullan.set(k, (kullan.get(k) || 0) + x[ix.n]); }
    }
    let tamYil = 0;
    for (const [k, v] of kullan) {
      const [pid, y] = k.split('|'), p = per.get(+pid), u = p[sut(P, 'ulke_kodu')];
      const a = Math.max(G(`${y}-01-01`), G(p[sut(P, 'ise_giris')])), b = Math.min(G(`${y}-12-31`), p[sut(P, 'isten_ayrilis')] ? G(p[sut(P, 'isten_ayrilis')]) : G(`${y}-12-31`));
      const gunSay = (+y % 4 === 0) ? 366 : 365, h = Math.round(hak.get(u) * (b - a + 1) / gunSay);
      assert.ok(v <= h, `${pid} ${y} ${u}: ${v} > ${h}`);
      if (b - a + 1 === gunSay && y < r.tarif.bit.slice(0, 4) && v >= 0.75 * hak.get(u) - 1) tamYil++;
    }
    assert.ok(tamYil > 50, 'tam yıl çalışanlar hakkının çoğunu kullanır');
    // US çalışanı tam yılda 15'ten, GB 20'den fazla kullanmaz; DE ve NL'de 20 kullanan var (yasal asgari kullanılır)
    for (const list of kisi.values()) { const s = list.slice().sort((a, b) => a[0] < b[0] ? -1 : 1); for (let i = 1; i < s.length; i++) assert.ok(s[i][0] > s[i - 1][1], `çakışma ${s[i - 1]} ${s[i]}`); }
    // onaylı izin gününde ve iş günü olmayan günde devamsızlık yok
    const DV = tab(r, 'devamsizlik');
    for (const x of DV.satirlar) {
      const u = per.get(x[1])[sut(P, 'ulke_kodu')], d = x[sut(DV, 'tarih')];
      assert.equal(x[sut(DV, 'ulke_kodu')], u); assert.ok(isGunu(u, G(d)), `devamsızlık iş günü değil ${u} ${d}`);
      assert.ok(!(kisi.get(x[1]) || []).some(z => z[2] === 'Approved' && d >= z[0] && d <= z[1]), 'onaylı izinde devamsızlık');
    }
    const ih = r.kontrol.filter(k => k.ihlal); assert.equal(ih.length, 0, ih.map(k => (k.ad.tr || k.ad) + '=' + k.ihlal).join(', '));
    for (const h of r.hedefler) if (h.hedef != null) assert.ok(Math.abs(h.gercek - h.hedef) <= Math.abs(h.hedef) * h.tol, `${h.ad.tr}: ${h.hedef} / ${h.gercek}`);
  }
});

test('International İK: ücret yerel para biriminde; USD = yıllık brüt × ücret tarihinin ayındaki kur; yıllık bant tablosu', () => {
  for (const tohum of [1, 2026]) {
    const r = ikUret({ boyut: 500, tohum });
    const K = tab(r, 'doviz_kuru'), kur = new Map(K.satirlar.map(x => [x[1] + '|' + x[2], x[3]]));
    // kur tablosu dönemin her ayı × üç para birimi
    let ay = 0; for (let y = 2023, m = 1; `${y}-${String(m).padStart(2, '0')}` <= r.tarif.bit.slice(0, 7); m === 12 ? (y++, m = 1) : m++) { ay++; for (const pb of ['USD', 'EUR', 'GBP']) assert.ok(kur.has(`${y}-${String(m).padStart(2, '0')}|${pb}`)); }
    assert.equal(K.satirlar.length, ay * 3);
    for (const x of K.satirlar) { if (x[2] === 'USD') assert.equal(x[3], 1); if (x[2] === 'EUR') assert.ok(x[3] > 1 && x[3] < 1.2); if (x[2] === 'GBP') assert.ok(x[3] > 1.15 && x[3] < 1.4); }
    const P = tab(r, 'personel'), c = n => sut(P, n);
    const B = tab(r, 'pozisyon_bant'), bant = new Map(B.satirlar.map(x => [`${x[sut(B, 'pozisyon_id')]}|${x[sut(B, 'ulke_kodu')]}|${x[sut(B, 'yil')]}`, x]));
    let disarda = 0;
    for (const x of P.satirlar) {
      const u = x[c('ulke_kodu')], pb = x[c('para_birimi')];
      assert.equal(pb, PARA[u]);
      const tarih = x[c('ucret_tarihi')]; assert.equal(tarih, x[c('isten_ayrilis')] || r.tarif.bit);
      const k = kur.get(tarih.slice(0, 7) + '|' + pb); assert.ok(k != null);
      assert.equal(x[c('brut_ucret_usd')], Math.round(Math.round(x[c('brut_ucret')] * 100) * k) / 100, `${x[0]}: ${x[c('brut_ucret')]} ${pb} × ${k}`);
      const b = bant.get(`${x[c('pozisyon_id')]}|${u}|${tarih.slice(0, 4)}`); assert.ok(b, `bant yok ${x[c('pozisyon_id')]} ${u}`);
      assert.equal(b[sut(B, 'para_birimi')], pb);
      if (x[c('brut_ucret')] < b[sut(B, 'ucret_alt')] || x[c('brut_ucret')] > b[sut(B, 'ucret_ust')]) disarda++;
    }
    assert.ok(disarda / P.satirlar.length < 0.3, `bant dışı ${disarda}`);
    // bantlar her Ocak %3,5 artar (onluğa yuvarlama payıyla); para birimi ülkenin
    for (const x of B.satirlar) {
      assert.equal(x[sut(B, 'para_birimi')], PARA[x[sut(B, 'ulke_kodu')]]);
      const once = bant.get(`${x[sut(B, 'pozisyon_id')]}|${x[sut(B, 'ulke_kodu')]}|${x[sut(B, 'yil')] - 1}`);
      if (once) assert.ok(Math.abs(x[sut(B, 'ucret_alt')] / once[sut(B, 'ucret_alt')] - 1.035) < 0.002, `${x} / ${once}`);
    }
    // ülkeler arası oran: aynı pozisyonda ABD bandı İspanya bandından yüksek (USD karşılığıyla)
    const pz = B.satirlar.find(x => x[sut(B, 'ulke_kodu')] === 'ES')[sut(B, 'pozisyon_id')];
    const usd = u => { const x = bant.get(`${pz}|${u}|2023`); return x[sut(B, 'ucret_alt')] * kur.get('2023-01|' + PARA[u]); };
    assert.ok(usd('US') > usd('ES'));
  }
});

test('International depo ve İK: bütünlük kontrolleri bozulan veriyi yakalar', () => {
  const kopya = r => Object.fromEntries(r.tablolar.map(t => [t.ad, { ...t, satirlar: t.satirlar.map(x => x.slice()) }]));
  const d = depoUret({ boyut: 3000, tohum: 2 }), T = kopya(d);
  const tg = T.toplama_gorevi, ib = sut(tg, 'baslangic_zamani');
  tg.satirlar[0][ib] = '2026-12-25 10:00:00'; tg.satirlar[1][sut(tg, 'ulke_kodu')] = tg.satirlar[1][sut(tg, 'ulke_kodu')] === 'NL' ? 'GB' : 'NL';
  T.personel.satirlar[0][sut(T.personel, 'isten_cikis')] = '2000-01-01';
  const k = Object.fromEntries(depoKontrol(T).map(x => [x.ad.en, x.ihlal]));
  assert.ok(k['Task while the warehouse is closed (before opening, public holiday, Sunday in Germany)'] >= 1, JSON.stringify(k));
  assert.ok(k['Country of the task or staff is not the warehouse\'s country'] >= 1);
  assert.ok(k['Staff left before being hired'] >= 1);
  const i = ikUret({ boyut: 120, tohum: 2 }), U = kopya(i);
  const P = U.personel; P.satirlar[0][sut(P, 'brut_ucret_usd')] += 0.01; P.satirlar[1][sut(P, 'para_birimi')] = P.satirlar[1][sut(P, 'para_birimi')] === 'EUR' ? 'GBP' : 'EUR';
  const I = U.izin, yil = I.satirlar.find(x => x[sut(I, 'izin_turu')] === 'Annual leave' && x[sut(I, 'onay_durumu')] === 'Approved');
  yil[sut(I, 'is_gunu')] += 60; yil[sut(I, 'bitis')] = yil[sut(I, 'baslangic')].slice(0, 4) + '-12-31';
  const ik = Object.fromEntries(ikKontrol(U).map(x => [x.ad.en, x.ihlal]));
  assert.ok(ik['USD salary does not match local salary × the month\'s rate'] >= 1);
  assert.ok(ik['Currency is not the country\'s currency'] >= 1);
  assert.ok(ik['Annual leave used exceeds the country\'s entitlement (calendar year)'] >= 1);
  assert.ok(ik['Leave working days do not match the country\'s calendar'] >= 1);
});

// Kirli tarih metnini cevap anahtarının notundaki kalıpla ayrıştır (bağımsız ayrıştırıcı)
function tarihCoz(s, kalip) {
  const ayr = kalip[1], sira = kalip.split(ayr), [tarih, ...saat] = s.split(' '), p = tarih.split(ayr);
  assert.equal(p.length, 3, s);
  const o = Object.fromEntries(sira.map((k, i) => [k, p[i]]));
  let iso = `${o.Y}-${o.M.padStart(2, '0')}-${o.D.padStart(2, '0')}`;
  if (saat.length) { let [h, mm] = saat[0].split(':').map(Number); if (saat[1] === 'PM' && h !== 12) h += 12; if (saat[1] === 'AM' && h === 12) h = 0; iso += ` ${String(h).padStart(2, '0')}:${String(mm).padStart(2, '0')}`; }
  return iso;
}
test('International depo ve İK kirli sürüm: cevap anahtarı doğru; anahtar uygulanınca veri temiz sürüme döner; para sütunu dışında ondalık hatası yok', () => {
  const PARA_SUTUN = { ik: ['brut_ucret', 'brut_ucret_usd', 'ucret_alt', 'ucret_ust', 'usd_kuru'], depo: [] };
  // e-ticaret (0.5.0 düzeltmesi): ondalık hatası yalnız para sütunlarında; indirim oranı ve kg'a para birimi eklenmez
  const e = uret({ senaryo: 'eticaret', bolge: 'intl', boyut: 3000, tohum: 11, kirlilik: { duzey: 'agir' } });
  const eOnd = e.kirli.anahtar.filter(a => a.tur === 'ondalik');
  assert.ok(eOnd.length > 0);
  for (const a of eOnd) assert.ok(!['indirim_orani', 'hacimsel_agirlik_kg'].includes(a.sutun) && (/_usd$|tutar|fiyat|ucret|kuru|toplam/.test(a.sutun)), `${a.tablo}.${a.sutun}: ${a.kirli}`);
  const YEREL = { US: 'M/D/Y', GB: 'D/M/Y', DE: 'D.M.Y', FR: 'D/M/Y', ES: 'D/M/Y', NL: 'D-M-Y' };
  for (const senaryo of ['depo', 'ik']) for (const duzey of ['orta', 'agir']) for (const tohum of [3, 2026]) {
    const r = uret({ senaryo, bolge: 'intl', boyut: senaryo === 'depo' ? 15000 : 500, tohum, kirlilik: { duzey } });
    const geri = anahtarUygula(r.kirli.tablolar, r.kirli.anahtar);
    geri.forEach((t, i) => assert.deepEqual(t.satirlar, r.tablolar[i].satirlar, `${senaryo}/${duzey}/${t.ad}`));
    const sehirler = new Set([...(senaryo === 'depo' ? kol(r, 'depo', 'sehir') : kol(r, 'personel', 'calisma_sehri'))]);
    const say = {};
    for (const a of r.kirli.anahtar) {
      say[a.tur] = (say[a.tur] || 0) + 1;
      if (!a.sutun) continue;
      const t = r.kirli.tablolar.find(x => x.ad === a.tablo);
      assert.deepEqual(t.satirlar[a.satir - 2][sut(t, a.sutun)], a.kirli);
      const temizT = tab(r, a.tablo), temizSatir = temizT.satirlar.find(x => x[temizT.sutunlar.findIndex(c => c.pk)] === a.pk);
      const ulke = temizT.sutunlar.some(c => c.ad === 'ulke_kodu') && temizSatir ? temizSatir[sut(temizT, 'ulke_kodu')] : null;
      if (a.tur === 'tarihGunAy') {
        assert.equal(tarihCoz(a.kirli, a.nk.b), a.temiz.slice(0, a.kirli.includes(':') ? 16 : 10), `${a.kirli} ${a.nk.b}`);
        assert.equal(a.nk.ulke, ulke);
        if (a.nk.kod === 'tarihGunAyYerel') assert.equal(a.nk.b, YEREL[ulke]);
      }
      if (a.tur === 'ondalik') {
        assert.ok(PARA_SUTUN[senaryo].includes(a.sutun), `para sütunu değil: ${a.tablo}.${a.sutun}`);
        assert.doesNotMatch(a.kirli, /^-?\d+([.,]\d+)?$/);
        const govde = a.kirli.replace(/ (USD|GBP|EUR)$/, ''), ond = a.nk.a === 'virgul' ? ',' : '.';
        assert.equal(Number(govde.split(ond).map((p, i) => i === 0 ? p.replace(/[^\d-]/g, '') : p).join('.')), a.temiz, a.kirli);
      }
      if (a.tur === 'paraBirimi') { if (ulke) assert.equal(a.temiz, PARA[ulke]); assert.ok(['USD', 'GBP', 'EUR', '$', '£', '€'].includes(a.kirli) && a.kirli !== a.temiz); }
      if (a.tur === 'sehirYazim') { assert.notEqual(a.kirli, a.temiz); assert.ok(!sehirler.has(a.kirli), a.kirli); }
      if (a.tur === 'aksan') { assert.match(a.temiz, /[^\x00-\x7F]/); assert.match(a.kirli, /Ã|\?/); }
      if (a.tur === 'yetim' && typeof a.kirli === 'string' && a.kirli.length === 3) assert.ok(!['BRS', 'ADN', 'KYS', 'ANT', 'ESK', 'TRB', 'SMS', 'MRS'].includes(a.kirli), `Türkiye'ye benzeyen depo kodu ${a.kirli}`);
      assert.ok(a.not && !/^not\./.test(a.not), `${a.tur} notu: ${a.not}`);
    }
    if (duzey === 'agir') {
      const bek = senaryo === 'depo' ? ['tarihGunAy', 'yetim', 'eksik', 'aykiri', 'bosluk', 'buyukKucuk', 'tarihMantik', 'yinelenen'] : ['aksan', 'sehirYazim', 'tarihGunAy', 'ondalik', 'paraBirimi', 'yetim', 'eksik', 'aykiri'];
      for (const tur of bek) assert.ok(say[tur] > 0, `${senaryo}: ${tur} yok`);
    }
    for (const tur of ['karakter', 'ilYazim', 'tarihBicimi', 'sayiMetin']) assert.ok(!say[tur], `Türkiye türü ${tur}`);
  }
});

test('International depo ve İK: SQL SQLite\'a yüklenir, yabancı anahtarlar tutar; İK\'da kur birleştirmesi USD ücreti verir', async () => {
  const { DatabaseSync } = await import('node:sqlite');
  for (const senaryo of ['depo', 'ik']) for (const dil of ['tr', 'en']) {
    const r = uret({ senaryo, bolge: 'intl', boyut: senaryo === 'depo' ? 8000 : 150, tohum: 5, kirlilik: { duzey: 'orta' }, dil });
    const db = new DatabaseSync(':memory:'); db.exec('PRAGMA foreign_keys = ON');
    db.exec(sql(r.tablolar, 'sqlite', { dil }));
    const ad = t => dil === 'en' ? t.en : t.ad;
    for (const t of r.tablolar) assert.equal(db.prepare(`SELECT COUNT(*) n FROM ${ad(t)}`).get().n, t.satirlar.length, `${senaryo} ${ad(t)}`);
    assert.equal(db.prepare('PRAGMA foreign_key_check').all().length, 0);
    const ham = new DatabaseSync(':memory:'); ham.exec(sql(r.kirli.tablolar, 'sqlite', { dil, ham: true }));
    for (const t of r.kirli.tablolar) assert.equal(ham.prepare(`SELECT COUNT(*) n FROM ${ad(t)}${dil === 'en' ? '_raw' : '_ham'}`).get().n, t.satirlar.length);
    if (senaryo === 'ik' && dil === 'en') {
      const fark = db.prepare(`SELECT COUNT(*) n FROM employee e JOIN exchange_rate x ON x.rate_month = substr(e.salary_as_of, 1, 7) AND x.currency_code = e.currency_code
        WHERE abs(round(e.annual_gross_salary * x.usd_per_unit, 2) - e.annual_gross_salary_usd) > 0.011`).get().n;
      assert.equal(fark, 0, 'SQL\'de kurla yeniden hesaplanan USD ücret');
      const yasal = db.prepare("SELECT country_code, statutory_minimum_days, bookable_days FROM leave_policy ORDER BY country_code").all().map(x => [x.country_code, x.statutory_minimum_days, x.bookable_days]);
      assert.deepEqual(yasal, Object.entries(IZIN).sort().map(([u, v]) => [u, v[0], v[2]]));
    }
    if (senaryo === 'depo' && dil === 'en') {
      const kapali = db.prepare("SELECT COUNT(*) n FROM pick_task t JOIN warehouse w ON w.warehouse_code = t.warehouse_code WHERE w.is_active = 0").get().n;
      assert.equal(kapali, 0, 'kapalı depoda görev yok');
    }
  }
});

test('International depo ve İK paketi: kök klasör -intl, tarifte bölge, sözlük Türkiye kaynağına atıf yapmaz ve izin kuralını anlatır; aynı tohum aynı veri', async () => {
  for (const senaryo of ['depo', 'ik']) {
    const r = uret({ senaryo, bolge: 'intl', boyut: senaryo === 'depo' ? 3000 : 80, tohum: 2026, kirlilik: { duzey: 'hafif' }, dil: 'en' });
    const f = await dosyalar(r, { bicimler: ['csv', 'xlsx', 'json'] }, JSZip);
    const kok = senaryo === 'depo' ? 'synthetic-warehouse-intl-2026' : 'synthetic-hr-intl-2026';
    assert.ok(f.every(x => x.yol.startsWith(kok + '/')), f[0].yol);
    assert.equal(JSON.parse(f.find(x => x.yol.endsWith('recipe.json')).icerik).bolge, 'intl');
    assert.ok(f.some(x => x.yol === `${kok}/clean/csv/country.csv`));
    for (const lang of ['tr', 'en']) {
      const md = sozlukMd(r, { bic: null, diy: [], dil: 'en', lang });
      assert.match(md, /Brightfield Home & Living/);
      assert.match(md, /\| (Veri bölgesi|Data region) \| International \|/);
      assert.doesNotMatch(md, /TÜİK|TurkStat|Diyanet|bayram|Ramadan|Yıldız Ev|T\.C\.|TZL|Tuzla/i);
      if (senaryo === 'ik') { assert.match(md, lang === 'tr' ? /Türk İş Kanunu kuralları uygulanmaz/ : /Turkish Labour Law rules do not apply/); assert.match(md, /Bundesurlaubsgesetz/); assert.match(md, /Working Time Regulations 1998/); assert.match(md, /(şirket politikası|company policy)/i); }
      if (senaryo === 'depo') assert.match(md, /Arbeitszeitgesetz/);
    }
    if (senaryo === 'ik') { const z = await JSZip.loadAsync(await xlsx(JSZip, r.tablolar, 'en')); assert.match(await z.file('xl/styles.xml').async('string'), /formatCode="0\.0000"/); }
    const ozet = x => createHash('sha256').update(x.tablolar.map(t => csv(t, { ayirici: ',', ondalik: 'nokta', dil: 'en' }) + json(t, 'en')).join('\u0000') + JSON.stringify(x.kirli.anahtar)).digest('hex');
    assert.equal(ozet(r), ozet(uret({ senaryo, bolge: 'intl', boyut: senaryo === 'depo' ? 3000 : 80, tohum: 2026, kirlilik: { duzey: 'hafif' }, dil: 'en' })), 'aynı tohum aynı veri');
  }
});
