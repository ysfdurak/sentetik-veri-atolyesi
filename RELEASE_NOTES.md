# Sürüm notları

## 0.2.0 · 14 Aralık 2026 (çok gözlü tarama düzeltmeleri)

Aynı tohum bu sürümde önceki sürümden farklı veri verir (depo siparişleri ve varsayılan dönemi, İK izinleri, ücretleri ve yeni bant tablosu, kirli sürüm değişti); `tarif.json` içindeki `surum` alanı bunu gösterir. 0.1.1'in verisini birebir isteyen için `v0.1.1` etiketi duruyor.

> **Kırıcı değişiklik (İngilizce sütun adları).** İngilizce pakette ayrılmış sözcük olan dört ad değişti: tablo `return` → `return_request`, tablo `leave` → `leave_request`, `attendance_issue.date` → `attendance_issue.issue_date`, `position.level` → `position.job_level`. 0.1.x İngilizce paketine yazılmış sorgu, Power BI modeli ya da betik bu adlarla güncellenmeli. Türkçe adlar değişmedi.
>
> **Breaking change (English column names).** Four names that are reserved words were renamed: table `return` → `return_request`, table `leave` → `leave_request`, `attendance_issue.date` → `issue_date`, `position.level` → `job_level`. Queries, Power BI models or scripts written against the 0.1.x English package need these names. Turkish names are unchanged.

### Kullanıcı kararları (14 Aralık)

- **Depo dönemi boyuta bağlı (S15/S16).** Küçük 1 ay, Orta 3 ay, Büyük 6 ay (günde ~1.300-5.000 satır); satır sayıları ve tarayıcı sınırı aynı. Kadro en yoğun günün hacminden çıkar. Doğrulama'da yeni "Kadro doluluğu (satır / toplayıcı-saat)" ölçüsü. Dönem başından önce işe giren toplayıcı artık "yeni başlayan" sayılmıyor (kısa dönemde hız ve hata oranı bu yüzden sapıyordu). Ekranda boyut seçilince tarih, kullanıcı değiştirmediyse, yeni varsayılana geçer. Kısa dönemde (≤ 92 gün) eğilim günlük çizilir.
- **Yıllık ücret bandı (S13).** İK'ya `pozisyon_bant` (pozisyon, yıl, alt, üst) tablosu; sözlükte, ilişki şemasında, SQL/CSV/Excel/JSON'da. Bant dışı oranı varsayılan ayarlarla %5-10. Dönem ortasında başlayan dönemde, dönem başından önceki Ocak zammı artık ikinci kez uygulanmıyor.
- **En kısa dönem (S33).** E-ticaret 1 ay, depo 1 hafta, İK 3 ay; daha kısa dönem üretilmez, ileti en erken bitiş tarihini söyler (web, tarif yükleme, MCP).
- **Gelecek tarih (S58).** Serbest; formda ve README'de "dönem sonu = verinin çekildiği gün" açıklaması.
- **Yıllık izin (S12).** Hizmet yılına göre kalır (İş Kanunu md. 53).
- **Ağır kirlilikte 200.000 sınırı (S22).** Beklenen hata sayısı sınırı aşıyorsa oranlar her tabloda aynı katsayıyla ölçeklenir; sözlük ve özet katsayıyı yazar.
- **Küçük iyileştirmeler.** Anahtarda her hata türünün açıklaması var (S43); kirli Excel'in son sayfası cevap anahtarı (S55); eğilim ekseninde yuvarlak değerler (S52) ve değerler tablo olarak (S69); tohum ve kirlilik oranı için satır içi açıklama (S73); telefonda sekmelerin devamı işaretli (S49); üretim sürerken form kapalı (S74).

### Çok gözlü tarama düzeltmeleri

- **Eski sonuç.** Ayarlar sonuçtan sonra değişince sonuç "eski" diye işaretlenir, zip indirilemez; üretim hatasında eski sonuç ekrandan kalkar.
- **Doğrulama.** Aralık dışı oran, 10'dan küçük ya da tarayıcı sınırını aşan özel boyut, geçersiz tohum, boş tarih, seçilmemiş hata türü ve biçim sessizce düzeltilmez: alan işaretlenir, neden yazılır. Geçersiz tarif dosyası yüklenmez. Tohum 0 artık tohum 1 ile aynı veriyi vermez. MCP de aralık dışı ayarı hatayla döndürür.
- **Form.** İç kaydırma kalktı; düğmeler, ilerleme ve hata iletisi ekranın altına yapışan çubukta.
- **İngilizce paket.** Cevap anahtarı (`error_key.csv`) İngilizce başlık, tablo ve sütun adlarıyla veriye bağlanır; sözlükte yabancı anahtarlar, açıklamalar, gerçekçilik kuralları ve kontrol adları İngilizce; SQL açıklamaları İngilizce. Ayrılmış sözcük olan adlar değişti (yukarıdaki kırıcı değişiklik notu).
- **Kirli sürüm.** "Metin olarak sayı" CSV'de her zaman temiz değerden farklı; "büyük-küçük harf" Türkçe harfi düşürmez; 0 aykırı değer yapılmaz; boş hücre anahtarda boş yazılır ve "NULL" metninden ayrılır; 200.000 sınırına gelince kopya satır anahtarsız eklenmez.
- **İK.** Bir kişinin izinleri çakışmaz, onaylı izinde devamsızlık yok, dönem başında yarısı geçmiş hizmet yılının izni orantılı; dönem içinde işe girenin ücreti o güne kadarki zamlarla; iki yeni bütünlük kontrolü.
- **Depo.** Bir siparişin satırları tek toplayıcıda ve arka arkaya; kapalı depoya (HDK) verim hedefi yazılmaz; hata oranı binde (‰) gösterilir.
- **E-ticaret.** İade edilen siparişin ödemesi "İade edildi" / "Kısmen iade edildi"; yeni kontrol.
- **Ekran.** Doğrulamada tolerans sütunu ve özetten "hedef toleransın dışında" uyarısı; cevap anahtarı süzgeci her türde dolu; kirli hücrenin temiz değeri tıklama, dokunma, klavye ve ekran okuyucuyla; radyo gruplarında ok tuşları ve ad; süzgeçte `aria-pressed`; "Tarifi kaydet" onayı; tarif.json biçimleri de taşır; sözlükte iç kodlar yerine okunur adlar.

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
