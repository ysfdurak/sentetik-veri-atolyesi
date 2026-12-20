// İngilizce açılışta HTML'deki Türkçe metin önce boyanıp sonra uzayarak altındakini itmesin (açılış kayması, ekran testi
// kayma: telefonda CLS 0,23). Bu eşzamanlı betik yalnız İngilizcede sayfayı gizler; js/dil-uygula.js (yalnız i18n.js'i
// bekler) sabit metni çevirip açar, app.js'in bütün modülleri inmeden. Dil kararı app.js'teki S.lang ile aynı.
(() => {
  let d = new URLSearchParams(location.search).get('lang');
  if (d !== 'en' && d !== 'tr') { try { d = localStorage.getItem('sva.lang'); } catch { d = null; } }
  if (d !== 'en') return;
  const h = document.documentElement;
  h.classList.add('dil-bekle');
  setTimeout(() => h.classList.remove('dil-bekle'), 5000);   // modül yüklenemezse sayfa gizli kalmasın
})();
