// Üretim ve paketleme Web Worker'da yapılır: sayfa donmaz, büyük veri ana iş parçacığına kopyalanmaz.
// Ana sayfaya yalnız özet, önizleme (ilk 100 satır), doğrulama ve eğilim gönderilir; zip istenince burada kurulur.
import '../vendor/jszip.min.js';
import { uret } from './uret.js';
import { zip, sozlukMd, sonucBaslik } from './paket.js';
import { ayAnahtari, gun } from './takvim.js';

const JSZip = self.JSZip;
let son = null;
const ON = 100;
const EGILIM = { eticaret: ['siparis', 'siparis_zamani'], depo: ['toplama_gorevi', 'baslangic_zamani'], ik: ['izin', 'baslangic'] };

function ozet(r) {
  const kirliHucre = {};
  if (r.kirli) for (const a of r.kirli.anahtar) {
    if (a.satir > ON + 1) continue;
    const t = r.kirli.tablolar.find(x => x.ad === a.tablo);
    (kirliHucre[a.tablo] = kirliHucre[a.tablo] || []).push({ r: a.satir - 2, c: a.sutun ? t.sutunlar.findIndex(x => x.ad === a.sutun) : -1, tur: a.tur, temiz: a.temiz, not: a.not });
  }
  const [et, ec] = EGILIM[r.tarif.senaryo]; const T = r.tablolar.find(x => x.ad === et); const ci = T.sutunlar.findIndex(x => x.ad === ec);
  const ay = new Map(); for (const row of T.satirlar) { const v = row[ci]; if (!v) continue; const k = ayAnahtari(gun(v.slice(0, 10))); ay.set(k, (ay.get(k) || 0) + 1); }
  return {
    tarif: r.tarif, tanim: r.tanim, toplam: r.toplam, sure: r.sure, hedefler: r.hedefler, kontrol: r.kontrol, baslik: sonucBaslik(r, r.tarif.dil),
    tablolar: r.tablolar.map((t, i) => ({ ad: t.ad, en: t.en, aciklama: t.aciklama, sutunlar: t.sutunlar, n: t.satirlar.length, on: t.satirlar.slice(0, ON), kirliN: r.kirli ? r.kirli.tablolar[i].satirlar.length : null, kirliOn: r.kirli ? r.kirli.tablolar[i].satirlar.slice(0, ON) : null })),
    kirli: r.kirli ? { toplam: r.kirli.toplam, ozet: r.kirli.ozet, anahtar: r.kirli.anahtar.slice(0, 500), hucre: kirliHucre, sinirda: r.kirli.sinirda } : null,
    egilim: { tablo: et, seri: [...ay.entries()].sort((a, b) => a[0] < b[0] ? -1 : 1) },
    sozluk: sozlukMd(r, { bic: null, diy: [], dil: r.tarif.dil })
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
      const bytes = await zip({ ...son, tarif: { ...son.tarif, dil } }, m.secenek, JSZip);
      self.postMessage({ tur: 'zip', id: m.id, bytes, ad: `sentetik-${son.tarif.senaryo}-${son.tarif.tohum}.zip` }, [bytes.buffer]);
    }
  } catch (e) {
    self.postMessage({ tur: 'hata', id: m.id, code: (e && e.code) || 'internal', message: String(e && e.message || e) });
  }
};
