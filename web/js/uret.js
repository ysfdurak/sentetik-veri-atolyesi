// Sentetik Veri Atölyesi çekirdeği: tarif → tablolar (temiz + isteğe bağlı kirli) + doğrulama.
// Web (Worker) ve MCP aynı uret() fonksiyonunu kullanır.
import { Rng } from './rng.js';
import { donemKontrol } from './takvim.js';
import * as eticaret from './senaryolar/eticaret.js';
import * as depo from './senaryolar/depo.js';
import * as ik from './senaryolar/ik.js';
import { kirlet } from './kirlet.js';

export const SENARYOLAR = { eticaret, depo, ik };
export const SURUM = '0.1.0';
export const SINIR = { tarayici: 1_200_000, mcp: 5_000_000 };

// Eksik alanları varsayılanla doldurur ve sınırları uygular
// YYYY-AA-GG ve takvimde gerçekten olan bir gün (2025-02-30 gibi değerler varsayılana düşer)
const gecerliTarih = v => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && (d => !isNaN(d) && d.toISOString().slice(0, 10) === v)(new Date(v + 'T00:00:00Z'));
export function tarifDuzelt(t = {}) {
  const sen = SENARYOLAR[t.senaryo] ? t.senaryo : 'eticaret';
  const tn = SENARYOLAR[sen].tanim;
  const boyut = typeof t.boyut === 'number' ? t.boyut : (tn.boyut[t.boyut] ? t.boyut : 'kucuk');
  const ayar = {};
  for (const a of tn.ayarlar) { const v = t.ayar && t.ayar[a.id]; ayar[a.id] = Number.isFinite(+v) && v !== '' && v != null ? Math.min(a.max, Math.max(a.min, +v)) : a.varsayilan; }
  const kir = t.kirlilik || {};
  return {
    surum: SURUM, senaryo: sen, boyut,
    bas: gecerliTarih(t.bas) ? t.bas : tn.donem[0], bit: gecerliTarih(t.bit) ? t.bit : tn.donem[1],
    tohum: Number.isFinite(+t.tohum) ? (Math.abs(Math.floor(+t.tohum)) % 2147483647) : 2026,
    mevsim: [0, 1, 1.5].includes(+t.mevsim) ? +t.mevsim : 1,
    ayar,
    kirlilik: { duzey: ['yok', 'hafif', 'orta', 'agir'].includes(kir.duzey) ? kir.duzey : 'hafif', turler: Array.isArray(kir.turler) ? kir.turler.slice(0, 20) : null },
    dil: t.dil === 'en' ? 'en' : 'tr'
  };
}
export function hedefSayi(t) { const tn = SENARYOLAR[t.senaryo].tanim; return typeof t.boyut === 'number' ? Math.max(10, Math.floor(t.boyut)) : tn.boyut[t.boyut]; }

export function uret(tarifGirdi, { ilerleme, sinir = SINIR.tarayici } = {}) {
  const t0 = Date.now();
  const tarif = tarifDuzelt(tarifGirdi);
  const S = SENARYOLAR[tarif.senaryo];
  const [bas, bit] = donemKontrol(tarif.bas, tarif.bit);
  const N = hedefSayi(tarif);
  if (N > S.tanim.sinirAna && S.tanim.sinirAna) throw Object.assign(new Error('tooLarge'), { code: 'tooLarge' });
  const rng = new Rng(tarif.tohum).alt(tarif.senaryo);
  const sonuc = S.tanim.uret({ rng, bas, bit, N, ayar: tarif.ayar, mevsim: tarif.mevsim, ilerleme: ilerleme && (p => ilerleme(p * 0.85)) });
  const toplam = sonuc.tablolar.reduce((a, x) => a + x.satirlar.length, 0);
  if (toplam > sinir) throw Object.assign(new Error('tooLarge'), { code: 'tooLarge', toplam });
  const kontrol = [...genelKontroller(sonuc.tablolar), ...S.kontroller(Object.fromEntries(sonuc.tablolar.map(x => [x.ad, x])))];
  let kirli = null;
  if (tarif.kirlilik.duzey !== 'yok') kirli = kirlet(sonuc.tablolar, tarif.kirlilik, new Rng(tarif.tohum).alt('kirlet:' + tarif.senaryo));
  if (ilerleme) ilerleme(1);
  return { tarif, tanim: { id: S.tanim.id, ad: S.tanim.ad, gerekce: S.tanim.gerekce, ana: S.tanim.ana }, tablolar: sonuc.tablolar, hedefler: sonuc.hedefler, kontrol, kirli, toplam, sure: Date.now() - t0 };
}

// Birincil anahtar benzersiz, yabancı anahtar geçerli, boş olmayacak alan dolu
export function genelKontroller(tablolar) {
  const T = Object.fromEntries(tablolar.map(x => [x.ad, x]));
  const out = [];
  for (const t of tablolar) {
    t.sutunlar.forEach((c, i) => {
      if (c.pk) { const seen = new Set(); let n = 0; for (const r of t.satirlar) { const k = r[i]; if (seen.has(k)) n++; seen.add(k); } out.push({ ad: { tr: `${t.ad}: birincil anahtar benzersiz`, en: `${t.ad}: unique primary key` }, ihlal: n, genel: true }); }
      if (c.fk) {
        const [ft, fc] = c.fk.split('.'), F = T[ft]; if (!F) return;
        const fi = F.sutunlar.findIndex(x => x.ad === fc), keys = new Set(F.satirlar.map(r => r[fi]));
        let n = 0; for (const r of t.satirlar) if (r[i] != null && !keys.has(r[i])) n++;
        out.push({ ad: { tr: `${t.ad}.${c.ad} → ${c.fk}: yetim kayıt yok`, en: `${t.ad}.${c.ad} → ${c.fk}: no orphans` }, ihlal: n, genel: true });
      }
      if (!c.bos) { let n = 0; for (const r of t.satirlar) if (r[i] == null || r[i] === '') n++; if (n) out.push({ ad: { tr: `${t.ad}.${c.ad}: boş değer yok`, en: `${t.ad}.${c.ad}: no empty values` }, ihlal: n, genel: true }); }
    });
  }
  return out;
}
