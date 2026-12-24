// İddia = kod: README'deki (ve sitenin okuyacağı) sayılar koddan gelir; biri değişip öteki unutulursa CI kırmızı olur.
// Kaynak: tur 2 (19 Aralık 2026), site kartı İK için "6 tablo" diyordu, uygulama 7 üretiyordu.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SENARYOLAR, tanimAl, bolgeDestekli } from '../web/js/uret.js';
import { DICT } from '../web/js/i18n.js';
import { TURLER, TURLER_INTL } from '../web/js/kirlet.js';
import { DIYALEKTLER } from '../web/js/disa.js';
import { MIN_YIL, MAX_YIL } from '../web/js/takvim.js';

const R = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const readme = R('README.md');
const n = (s, b) => tanimAl(s, b).tablolar().length;
// README boyut yazımı: en küçüğü binden büyükse "5 bin / 50 bin / 150 bin", değilse "150 / 1.000 / 5.000"
const boyutYazi = b => [b.kucuk, b.orta, b.buyuk].map(v => b.kucuk >= 1000 ? v / 1000 + ' bin' : v.toLocaleString('tr-TR')).join(' / ');

test('senaryo ve tablo sayıları (TR ve EN satırı, senaryo tablosu)', () => {
  assert.deepEqual(Object.keys(SENARYOLAR), ['eticaret', 'depo', 'ik']);
  assert.match(readme, /\*\*3 scenarios\*\*/);
  assert.ok(readme.includes(`**Tablo sayısı:** e-ticaret ${n('eticaret', 'tr')}, depo operasyonu ${n('depo', 'tr')}, İK ${n('ik', 'tr')}; International'da e-ticaret ${n('eticaret', 'intl')}, depo ${n('depo', 'intl')}, İK ${n('ik', 'intl')}`), 'TR tablo sayısı satırı');
  assert.ok(readme.includes(`**Table count:** e-commerce ${n('eticaret', 'tr')}, warehouse operations ${n('depo', 'tr')}, HR ${n('ik', 'tr')}; International e-commerce ${n('eticaret', 'intl')}, warehouse ${n('depo', 'intl')}, HR ${n('ik', 'intl')}`), 'EN tablo sayısı satırı');
  // Senaryo tablosundaki tablo adları ve boyutlar koddakiyle aynı
  for (const [sen, ad] of [['eticaret', 'E-ticaret'], ['depo', 'Depo operasyonu'], ['ik', 'İnsan kaynakları']]) {
    const satir = readme.split('\n').find(l => l.startsWith(`| ${ad} |`)); assert.ok(satir, ad);
    const [, , tablolar, boyut] = satir.split('|').map(x => x.trim());
    assert.deepEqual(tablolar.split(', '), tanimAl(sen, 'tr').tablolar().map(t => t.ad), ad + ' tabloları');
    const b = tanimAl(sen, 'tr').boyut;
    assert.ok(boyut.startsWith(boyutYazi(b)), `${ad} boyutları: ${boyut} (kod: ${boyutYazi(b)})`);
  }
});

test('hata türü, diyalekt, bayram yılları, MCP araç sayısı', () => {
  assert.equal(TURLER.length, 12); assert.equal(TURLER_INTL.length, 13);
  assert.match(readme, new RegExp(`${TURLER.length}-${TURLER_INTL.length} error types`));
  assert.match(readme, new RegExp(`Kirli sürüm ve cevap anahtarı:\\*\\* ${TURLER.length} hata türü`));
  assert.match(readme, new RegExp(`International kirli sürüm \\(${TURLER_INTL.length} tür`));
  assert.match(readme, new RegExp(`Dirty copy with answer key:\\*\\* ${TURLER.length} error types`));
  assert.equal(DIYALEKTLER.length, 6); assert.match(readme, /six dialects/);
  const yil = `${MIN_YIL}-${MAX_YIL}`;
  assert.ok(readme.includes(`Ramazan ve Kurban Bayramı (${yil})`) && readme.includes(`Ramadan and Sacrifice holidays (${yil})`), 'README bayram yılları ' + yil);
  assert.ok(R('docs/MCP.md').includes(`YYYY-AA-GG, ${yil}`), 'docs/MCP.md bayram yılları');
  const html = R('web/index.html');
  assert.equal((html.match(new RegExp(`min="${MIN_YIL}-01-01" max="${MAX_YIL}-12-31"`, 'g')) || []).length, 2, 'tarih alanları');
  const server = R('mcp/server.mjs');
  assert.equal((server.match(/server\.registerTool\('/g) || []).length, 4);
  assert.ok(server.includes(`(${yil})`), 'MCP tarif açıklaması');
  assert.match(R('docs/PROJE.md'), /\| `mcp\/server\.mjs` \| 4 araç/);
});

// SNT-03 (24 Aralık 2026): uluslararası veri 0.5.0'da üç senaryoya yayıldı, giriş metni "e-ticarette istersen" demeye devam etti;
// README "65 test" diyordu, 77 vardı. Test sayısı artık yazılmaz (her değişiklikte eskir), kapsam cümlesi koddan denetlenir.
test('SNT-03: giriş metni ve README, International olan bütün senaryoları anlatır; README test sayısı yazmaz', () => {
  assert.deepEqual(Object.keys(SENARYOLAR).filter(s => bolgeDestekli(s)), Object.keys(SENARYOLAR), 'bir senaryodan International çıkarsa giriş metni de değişmeli');
  const html = R('web/index.html');
  assert.equal(html.match(/<p class="lead"[^>]*>([^<]*)</)[1], DICT.tr.lead, 'HTML ile katalog aynı');
  assert.doesNotMatch(html, /uluslararası \(e-ticaret\)/, 'paylaşım açıklaması');
  for (const [ad, m] of [['giriş TR', DICT.tr.lead], ['giriş EN', DICT.en.lead]]) {
    assert.doesNotMatch(m, /e-ticarette istersen|\(e-commerce\)/, ad + ' kapsamı e-ticaretle sınırlıyor');
    assert.match(m, /altı ülke|six countries/, ad);
  }
  const en = readme.split('\n## English\n')[1].trim().split('\n')[0];
  assert.match(en, /International/, 'README İngilizce ilk cümle'); assert.doesNotMatch(en, /Turkey-specific/);
  assert.match(readme.split('\n').find(l => l.startsWith("Türkiye'ye uygun")), /altı ülke/, 'README Türkçe ilk cümle');
  assert.doesNotMatch(readme, /\b\d+ tests?\b/, 'README test sayısı yazmaz');
});
