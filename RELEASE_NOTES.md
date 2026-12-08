# Sürüm notları

## 0.1.1 · 8 Aralık 2026 (ortak arayüz)

- **Klavye.** Yana kayan önizleme tabloları klavyeyle odaklanıp kaydırılabiliyor (axe: scrollable-region-focusable).
- **Dokunma alanı.** Başlık bağlantıları telefonda 44 px.

## 0.1.0 · Kasım 2026 (ilk sürüm)

- Üç senaryo: e-ticaret (8 tablo), depo operasyonu (6 tablo), İK (6 tablo); küçük/orta/büyük ve özel boyut.
- Türkiye takvimi: Ramazan ve Kurban Bayramı 2020-2027, resmî tatiller, Efsane Cuma, 11.11, yılbaşı, okul dönemi; mevsimsellik (yok/normal/güçlü).
- İllere TÜİK 2023 nüfusuyla dağılım, bölgeye göre kargo süresi, İş Kanunu md. 53'e göre izin hakkı, enflasyonla artan ...9,90 fiyatlar.
- Hedef/gerçekleşen doğrulaması ve bütünlük kontrolleri (birincil anahtar, yabancı anahtar, boş olmamalı, senaryoya özgü kurallar).
- Kirli sürüm: 12 hata türü, üç düzey; cevap anahtarı uygulanınca temiz sürüme birebir dönüş.
- Dışa aktarım: CSV (Türkçe Excel biçimi, formül koruması), Excel (bağımlılıksız yazıcı), SQL (6 diyalekt, yabancı anahtarlar, kirli sürüm için `_ham` tablolar), JSON, veri sözlüğü, tarif.json; tek zip.
- Arayüz: önizleme (kirli hücreler işaretli), ilişki şeması, aylık eğilim, doğrulama, cevap anahtarı, sözlük; tarif kaydet/yükle; TR/EN, koyu tema, Web Worker.
- MCP: `senaryolari_listele`, `veri_onizle`, `veri_uret`, `veri_sozlugu`.
- Testler: tekrar üretilebilirlik, 3 senaryo × 50 tohumda bütünlük, gerçekçilik hedefleri, takvim, anahtarla geri dönüş, CSV/Excel biçimi, SQL'in SQLite'ta çalışması ve yabancı anahtar denetimi, gizlilik, 100 bin sipariş < 10 sn, MCP korumaları.
