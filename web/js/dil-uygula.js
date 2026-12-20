// İngilizce açılışta sabit metni (data-i18n) app.js'ten önce çevirir ve sayfayı açar; açıklama js/dil-erken.js'te.
import { t } from './i18n.js';

const h = document.documentElement;
if (h.classList.contains('dil-bekle')) {
  h.lang = 'en';
  for (const el of document.querySelectorAll('[data-i18n]')) el.textContent = t('en', el.dataset.i18n);
  h.classList.remove('dil-bekle');
}
