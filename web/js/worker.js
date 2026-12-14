// Üretim ve paketleme Web Worker'da yapılır: sayfa donmaz, büyük veri ana iş parçacığına kopyalanmaz.
// Ana sayfaya yalnız özet, önizleme (ilk 100 satır), doğrulama ve eğilim gönderilir; zip istenince burada kurulur.
import '../vendor/jszip.min.js';
import { uret } from './uret.js';
import { zip, sozlukMd, sonucBaslik, paketAdi } from './paket.js';
import { ayAnahtari, gun, iso } from './takvim.js';

const JSZip = self.JSZip;
let son = null;
const ON = 100;
const AN = 200; // ekrandaki cevap anahtarı: ilk 200 kayıt ve her hata türünün ilk 200 kaydı (süzgeç bütün türlerde dolu gelsin)
const EGILIM = { eticaret: ['siparis', 'siparis_zamani'], depo: ['toplama_gorevi', 'baslangic_zamani'], ik: ['izin', 'baslangic'] };

function ozet(r) {
  const kirliHucre = {};
  if (r.kirli) for (const a of r.kirli.anahtar) {
    if (a.satir > ON + 1) continue;
    const t = r.kirli.tablolar.find(x => x.ad === a.tablo);
    (kirliHucre[a.tablo] = kirliHucre[a.tablo] || []).push({ r: a.satir - 2, c: a.sutun ? t.sutunlar.findIndex(x => x.ad === a.sutun) : -1, tur: a.tur, temiz: a.temiz, not: a.not, nk: a.nk });
  }
  const anahtarTur = {};
  if (r.kirli) for (const a of r.kirli.anahtar) { const l = anahtarTur[a.tur] || (anahtarTur[a.tur] = []); if (l.length < AN) l.push(a); }
  const [et, ec] = EGILIM[r.tarif.senaryo]; const T = r.tablolar.find(x => x.ad === et); const ci = T.sutunlar.findIndex(x => x.ad === ec);
  // 92 günden kısa dönemde (depo Küçük/Orta) aylık çizgi bir iki noktaya düşer: seri günlüktür, boş günler 0 yazılır
  const b0 = gun(r.tarif.bas), b1 = gun(r.tarif.bit), gunluk = b1 - b0 + 1 <= 92;
  const ay = new Map(); if (gunluk) for (let g = b0; g <= b1; g++) ay.set(iso(g), 0);
  for (const row of T.satirlar) { const v = row[ci]; if (!v) continue; const k = gunluk ? v.slice(0, 10) : ayAnahtari(gun(v.slice(0, 10))); if (gunluk && !ay.has(k)) continue; ay.set(k, (ay.get(k) || 0) + 1); }
  return {
    tarif: r.tarif, tanim: r.tanim, toplam: r.toplam, sure: r.sure, hedefler: r.hedefler, kontrol: r.kontrol, baslik: sonucBaslik(r, r.tarif.dil),
    tablolar: r.tablolar.map((t, i) => ({ ad: t.ad, en: t.en, aciklama: t.aciklama, sutunlar: t.sutunlar, n: t.satirlar.length, on: t.satirlar.slice(0, ON), kirliN: r.kirli ? r.kirli.tablolar[i].satirlar.length : null, kirliOn: r.kirli ? r.kirli.tablolar[i].satirlar.slice(0, ON) : null })),
    kirli: r.kirli ? { toplam: r.kirli.toplam, ozet: r.kirli.ozet, anahtar: r.kirli.anahtar.slice(0, AN), anahtarTur, hucre: kirliHucre, sinirda: r.kirli.sinirda, sinir: r.kirli.sinir } : null,
    egilim: { tablo: et, gunluk, seri: [...ay.entries()].sort((a, b) => a[0] < b[0] ? -1 : 1) },
    // sözlük sekmesi: anlatım arayüz dilinde, adlar seçilen sütun dilinde (dört birleşim önceden hazırlanır)
    sozluk: Object.fromEntries(['tr', 'en'].flatMap(lang => ['tr', 'en'].map(dil => [lang + '|' + dil, sozlukMd(r, { bic: null, diy: [], dil, lang })])))
  };
}

self.onmessage = async (ev) => {
  const m = ev.data;
  try {
    if (m.tur === 'uret') {
      son = null;
      const r = uret(m.tarif, { ilerleme: p => self.postMessage({ tur: 'ilerleme', id: m.id, p }) });
      son = r;
      self.postMessage({ tur: 'sonuc', id: m.id, ozet: ozet(r) });
    } else if (m.tur === 'indir') {
      if (!son) throw Object.assign(new Error('yok'), { code: 'yok' });
      const dil = m.secenek && (m.secenek.dil === 'en' || m.secenek.dil === 'tr') ? m.secenek.dil : son.tarif.dil;
      // yüzde tam sayı değiştikçe gönderilir (ana sayfaya ileti yağmuru olmasın)
      let sonP = -1;
      const bytes = await zip({ ...son, tarif: { ...son.tarif, dil } }, m.secenek, JSZip, p => { const y = Math.floor(p * 100); if (y !== sonP) { sonP = y; self.postMessage({ tur: 'paketIlerleme', id: m.id, p: y }); } });
      self.postMessage({ tur: 'zip', id: m.id, bytes, ad: `${paketAdi(son.tarif, dil)}.zip` }, [bytes.buffer]);
    }
  } catch (e) {
    self.postMessage({ tur: 'hata', id: m.id, code: (e && e.code) || 'internal', max: e && e.max, message: String(e && e.message || e) });
  }
};
