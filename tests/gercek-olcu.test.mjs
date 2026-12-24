// 22 Aralık 2026: varsayılan ayarlarla üretilen veri, bizim hedeflerimizle değil resmî ve bağımsız ölçülerle karşılaştırılır.
// Kaynaklar: Ticaret Bakanlığı e-Ticaretin Görünümü 2025 (teslim süresi), Asgari Ücret Tespit Komisyonu kararları, TÜİK Kazanç Yapısı 2023,
// WERC DC Measures 2025 (toplama hızı ve doğruluğu), UCI Online Retail (müşteri ve ürün yoğunlaşması).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { uret, tarifDuzelt } from '../web/js/uret.js';
import { ASGARI_BRUT } from '../web/js/sozluk.js';
import { varsayilanTaban } from '../web/js/senaryolar/ik.js';
const tab = (r, ad) => { const t = r.tablolar.find(x => x.ad === ad); return t.satirlar.map(s => Object.fromEntries(t.sutunlar.map((c, i) => [c.ad, s[i]]))); };
const saat = (a, b) => (Date.parse(b.replace(' ', 'T') + 'Z') - Date.parse(a.replace(' ', 'T') + 'Z')) / 36e5;
const ustPay = (m, q) => { const v = [...m.values()].sort((a, b) => b - a), t = v.reduce((a, b) => a + b, 0); return v.slice(0, Math.floor(v.length * q)).reduce((a, b) => a + b, 0) / t; };

test('e-ticaret: ortalama teslim süresi resmî ortalamaya (42-46 saat) yakın; müşteri ve ürün cirosu yoğun', () => {
  const r = uret({ senaryo: 'eticaret', boyut: 'kucuk', kirlilik: { duzey: 'yok' } });
  const h = tab(r, 'gonderi').filter(g => g.teslim_zamani).map(g => saat(g.kargoya_verilis, g.teslim_zamani)), ort = h.reduce((a, b) => a + b, 0) / h.length;
  assert.ok(ort > 38 && ort < 52, 'ortalama teslim ' + ort.toFixed(1) + ' saat');
  const m = new Map(), u = new Map();
  for (const s of tab(r, 'siparis')) m.set(s.musteri_id, (m.get(s.musteri_id) || 0) + s.toplam_tutar);
  for (const s of tab(r, 'siparis_satiri')) u.set(s.urun_id, (u.get(s.urun_id) || 0) + s.satir_tutari);
  assert.ok(ustPay(m, 0.2) > 0.5 && ustPay(m, 0.2) < 0.85); assert.ok(ustPay(u, 0.2) > 0.5 && ustPay(u, 0.2) < 0.9);
});

test('İK: hiçbir yılın bandı o yılın asgari ücretinin altında değil; 2023 ortalaması TÜİK ortalamasının makul katı', () => {
  for (const [bas, bit] of [['2023-01-01', '2026-10-31'], ['2024-01-01', '2025-12-31'], ['2025-03-01', '2026-06-30'], ['2026-01-01', '2026-12-31'], ['2027-01-01', '2027-12-31'], ['2026-06-01', '2027-12-31']]) {
    const r = uret({ senaryo: 'ik', boyut: 300, bas, bit, kirlilik: { duzey: 'yok' } });
    const enAz = new Map(); for (const b of tab(r, 'pozisyon_bant')) enAz.set(b.yil, Math.min(enAz.get(b.yil) ?? Infinity, b.ucret_alt));
    for (const [y, v] of enAz) assert.ok(v >= ASGARI_BRUT[y] && v < ASGARI_BRUT[y] * 1.6, `${bas}: ${y} bandı ${v}, asgari ${ASGARI_BRUT[y]}`);
  }
  const r = uret({ senaryo: 'ik', boyut: 'orta', bas: '2023-01-01', bit: '2023-12-31', kirlilik: { duzey: 'yok' } });
  const v = tab(r, 'personel').filter(p => !p.isten_ayrilis).map(p => p.brut_ucret), ort = v.reduce((a, b) => a + b, 0) / v.length;
  assert.ok(ort > 23789 && ort < 23789 * 1.6, 'ortalama brüt ' + Math.round(ort)); // orta boy şirket, küçük işletmeleri de sayan ülke ortalamasının üstünde
  assert.equal(tarifDuzelt({ senaryo: 'ik', ayar: { taban: 45000 } }).ayar.taban, 45000, 'kullanıcının yazdığı ücret değişmez');
});

test('İK: yeni yılın asgari ücreti tabloya yazılınca varsayılan taban onu kullanır (2027: brüt 42.966 TL, ÇSGB cetveli)', () => {
  assert.equal(ASGARI_BRUT[2027], 42966);
  const son = Math.max(...Object.keys(ASGARI_BRUT).map(Number));
  assert.ok(varsayilanTaban('2027-02-01') > varsayilanTaban('2026-02-01') * 1.25, 'dönem 2027\'de başlarsa 2026 ücreti kullanılmaz');
  assert.equal(varsayilanTaban('2030-02-01'), varsayilanTaban(`${son}-02-01`), 'tabloda olmayan yıl son yılı kullanır');
});

test('depo: toplama hızı ve hata oranı sektör ölçülerinin içinde (en iyiler: saatte 70 satır, %0,32 hata)', () => {
  const r = uret({ senaryo: 'depo', boyut: 'kucuk', kirlilik: { duzey: 'yok' } }), g = tab(r, 'toplama_gorevi'), k = new Map();
  for (const x of g) { const a = x.personel_id + '|' + x.baslangic_zamani.slice(0, 10), bit = x.bitis_zamani || x.baslangic_zamani, y = k.get(a) || [0, x.baslangic_zamani, bit]; y[0]++; // iptal görevin bitişi boş
    if (x.baslangic_zamani < y[1]) y[1] = x.baslangic_zamani; if (bit > y[2]) y[2] = bit; k.set(a, y); }
  const hiz = [...k.values()].map(y => [y[0], saat(y[1], y[2])]).filter(y => y[1] > 3).map(y => y[0] / y[1]), ort = hiz.reduce((a, b) => a + b, 0) / hiz.length;
  assert.ok(ort > 25 && ort < 70, 'saatte ' + ort.toFixed(1)); const hata = tab(r, 'toplama_hatasi').length / g.length; assert.ok(hata > 0.0015 && hata < 0.01, 'hata ' + hata);
});
