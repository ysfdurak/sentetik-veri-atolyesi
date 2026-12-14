# Sentetik Veri Atölyesi

Türkiye'ye uygun, tabloları birbiriyle tutarlı sentetik veri setleri üretir: **e-ticaret**, **depo operasyonu** ya da **İK**. İstenirse yanına bilerek kirletilmiş bir sürüm ve hangi hücrede hangi hatanın olduğunu söyleyen **cevap anahtarı** da gelir. Her şey tarayıcıda üretilir; aynı tohum her zaman aynı veriyi verir.

**Canlı:** https://sentetik.ysfdurak.com **[alan adı bağlanınca]**

Kimin için: Power BI, SQL ya da Python öğrenen ve gerçek şirket verisi kullanamayan kişi; eğitim hazırlayan; portföy projesi için gerçekçi veri arayan; veri temizleme alıştırması yaptırmak isteyen ekip lideri.

## Ne üretir

| Senaryo | Tablolar | Küçük / orta / büyük |
|---|---|---|
| E-ticaret | kategori, urun, musteri, siparis, siparis_satiri, odeme, gonderi, iade | 5 bin / 50 bin / 150 bin sipariş |
| Depo operasyonu | depo, personel, personel_vardiya, toplama_gorevi, toplama_hatasi, verim_hedefi | 80 bin / 250 bin / 900 bin toplama satırı (varsayılan dönem 1 / 3 / 6 ay) |
| İnsan kaynakları | departman, pozisyon, pozisyon_bant, personel, izin, devamsizlik, performans | 150 / 1.000 / 5.000 çalışan |

- **Tutarlı:** her yabancı anahtar karşılığını bulur; teslim kargodan, kargo siparişten sonradır; iade teslimden sonra ve teslim edilen siparişe yapılır. Üretimden sonra bütünlük kontrolleri çalışır ve ekranda gösterilir.
- **Türkiye'ye uygun:** müşteriler illere TÜİK 2023 nüfusuyla dağılır; Ramazan ve Kurban Bayramı (2020-2027), resmî tatiller, Efsane Cuma, 11.11, yılbaşı ve okul dönemi talebi etkiler; kargo süresi bölgeye göre değişir; yıllık izin hakkı İş Kanunu md. 53'e göre hesaplanır; fiyatlar ...9,90 biçimindedir ve enflasyonla artar.
- **Ayarlanabilir:** dönem, mevsimsellik ve senaryo ayarları (iade, iptal, fiyat artışı, büyüme; verim, hata oranı, personel devri; işten ayrılma, taban maaş, zam). Ekrandaki "Doğrulama" sekmesi hedef ile gerçekleşeni yan yana koyar; depoda "Kadro doluluğu" vardiyaya çağrılan toplayıcıların tam dolu bir toplayıcıya göre ne kadar çalıştığını gösterir (hedef aralığı %55-85).
- **Dönem:** en kısa dönem senaryoya göredir: e-ticaret 1 ay (teslim ve 14 günlük iade süresi sığsın), depo 1 hafta, İK 3 ay. Depoda varsayılan dönem boyuta bağlıdır (Küçük 1 ay, Orta 3 ay, Büyük 6 ay); böylece günlük hacim gerçekçidir (günde ~2.600-5.000 satır) ve kadro hacimden çıkar. **Vardiya hacme göre açılır:** sabah her zaman açık; bir depo-vardiyanın ortalama günlük hacmi bir toplayıcının vardiyalık kapasitesinin (saatlik verim × 7,5 net saat) %38'inin altındaysa o vardiya açılmaz, hacmi aynı deponun açık vardiyalarına kayar; açılmayan vardiyanın verim hedefi ve kadrosu yoktur. Varsayılan ayarla Küçük ve Orta'da Tuzla ve Gebze iki vardiya, Sincan ve Kemalpaşa tek vardiya; Büyük'te Tuzla üç, diğerleri iki vardiya çalışır. Gece vardiyası karşılaştırması için Büyük boyutu seç. **Dönem sonu, verinin çekildiği gündür:** sipariş, teslim, iade ve izin durumları bu güne göre kurulur. Bitiş gelecekte olabilir (en çok 2027-12-31); o zaman veri o gün çekilmiş gibidir, yani gelecekteki siparişler de "Teslim edildi" görünebilir.
- **Ücret bantları (İK):** `pozisyon` tablosundaki bant dönem başı değeridir; `pozisyon_bant` her yılın bandını tutar (her Ocak zammıyla güncellenir). "Bant dışı çalışan" sorgusu ücretin yılındaki bantla yazılır (`pozisyon_id` ve `yil` ile JOIN); varsayılan ayarlarla çalışanların %5-10'u bant dışındadır.
- **Kirli sürüm ve cevap anahtarı:** 12 hata türü (yinelenen kayıt, yakın kopya, boşluk, büyük-küçük harf, bozuk Türkçe karakter, il yazımı, tarih biçimi, metin olarak sayı, eksik değer, aykırı değer, yetim kayıt, tarih mantığı). Anahtarda her hatanın satırı, sütunu, temiz ve kirli değeri ve açıklaması vardır; anahtar uygulanınca veri temiz sürüme birebir döner. Kirli Excel dosyasının son sayfası da cevap anahtarıdır. Anahtar en çok 200.000 hata tutar: büyük veride beklenen hata sayısı bunu aşıyorsa oranlar her tabloda aynı katsayıyla düşürülür (hatalar ilk tablolarda yığılmaz) ve katsayı veri sözlüğüne yazılır.
- **Doğrulama:** geçersiz ayar (aralık dışı oran, 10'dan küçük ya da tarayıcı sınırını aşan boyut, geçersiz tohum ya da tarih, seçilmemiş hata türü) sessizce düzeltilmez; alan işaretlenir ve neden yazılır. Ayarlar sonuçtan sonra değişirse sonuç "eski" diye işaretlenir ve yeniden üretilmeden indirilmez.
- **Dışa aktarım:** tek zip içinde CSV (Türkçe Excel için `;` ve UTF-8 BOM), Excel (her tablo bir sayfa), SQL (SQL Server, PostgreSQL, MySQL, Oracle, BigQuery, SQLite; tablo oluşturma + veri + yabancı anahtarlar), JSON, veri sözlüğü (README.md) ve `tarif.json`. Sütun adları Türkçe ya da İngilizce; İngilizce pakette cevap anahtarı, veri sözlüğü, SQL açıklamaları ve dosya adları da İngilizcedir (`recipe.json`, `clean/`, `dirty/`, `error_key.csv`, `ecommerce.xlsx`, `*_raw.sql`, `synthetic-*.zip`); veri değerleri (durum, kanal, il) Türkçe kalır. İngilizce tablo adları hiçbir diyalektte ayrılmış sözcük değildir (`return_request`, `leave_request`, `issue_date`, `job_level`).
- **Gizlilik:** veri tarayıcıda üretilir, sunucuya gitmez; ölçüm yok. Gerçek kişi yoktur: ad ve soyadlar sık kullanılan adlardan rastgele birleştirilir, e-postalar `.test` alan adındadır, kimlik numarası, telefon ve kart numarası üretilmez.

## Klasör yapısı

```
web/                 statik site (Cloudflare Workers ile yayınlanır)
  js/rng.js          tohumlu rastgele sayı, ağırlıklı seçim, dağılımlar
  js/takvim.js       bayram, tatil, Efsane Cuma, mevsimsellik, iş günü
  js/sozluk.js       iller ve nüfus, adlar, kategoriler, depolar, vardiyalar
  js/senaryolar/     eticaret.js, depo.js, ik.js
  js/uret.js         tarif → tablolar + doğrulama
  js/kirlet.js       kirli sürüm + cevap anahtarı
  js/disa.js         CSV, Excel (bağımlılıksız), SQL, JSON
  js/paket.js        zip içeriği ve veri sözlüğü
  js/worker.js       üretim Web Worker'da (sayfa donmaz)
mcp/server.mjs       aynı çekirdek üzerinde yerel MCP sunucusu
tests/               çekirdek ve MCP testleri
docs/                MCP kurulumu, proje rehberi
```

## Geliştirme

```bash
cd mcp && npm install
npm test             # 28 test: 150 üretimde bütünlük, SQL'in SQLite'ta çalışması, tarif doğrulaması, çeviri kataloğu, MCP
python3 ../tests/arayuz_test.py   # arayüz (Playwright, Chromium): eski sonuç uyarısı, doğrulama iletileri, cevap anahtarı, İngilizce
npm run web          # http://localhost:8080
```

Claude ile kullanım için: [docs/MCP.md](docs/MCP.md).

## Güvenlik ve gizlilik

CSP `default-src 'self'` (dış kaynak yok, yazı tipleri depoda), güvenlik başlıkları `web/_headers` içinde. Kayıttan gelen her değer ekrana kaçışlanarak yazılır; tarif dosyası yüklenirken boyutu ve alanları denetlenir. CSV'de `=`, `+`, `@` ile başlayan hücreler formül olarak çalışmasın diye başına `'` eklenir; Excel dosyasında formül hücresi yoktur. MCP sunucusu yalnız izin verilen klasörün altına, yeni bir klasöre yazar.

## Lisans

Bu proje [PolyForm Shield 1.0.0](LICENSE.md) lisansıyla yayınlanır. Kaynak kodu açıktır, ancak resmi anlamda bir "açık kaynak" lisansı değildir. Üretilen veri setleri ve veri sözlüğü de aynı lisansla kullanılır.

- **Serbest:** Kişiler, okullar ve şirketler kendi işlerinde ücretsiz kullanabilir, değiştirebilir ve kendi bilgisayarlarına ya da sunucularına kurabilir. Ürettiğiniz veriyi eğitimde, derste ve portföyünüzde kullanabilirsiniz. İzin almak gerekmez.
- **Yazılı izin gerekir:** Yazılımı satmak, adını değiştirip ürün gibi sunmak ya da bununla (ücretsiz olsa bile) rakip bir ürün veya hizmet sunmak.
- **Garanti yok:** Yazılım olduğu gibi sunulur. Bağlayıcı olan İngilizce lisans metnidir.
- Yazı tipleri (Bricolage Grotesque, IBM Plex) kendi lisanslarıyla `web/fonts/` içindedir (SIL OFL). JSZip `web/vendor/` içindedir (MIT).

**Kurum içinde kullanım:** Tarayıcı sürümü sunucu gerektirmez; `web/` klasörünü kurumunuzun iç ağındaki herhangi bir web sunucusunda (IIS, nginx, Apache) yayınlamanız yeterlidir. Veri kullanıcının tarayıcısında üretilir. MCP sunucusu her kullanıcının kendi bilgisayarında çalışır ve ağa çıkmaz.

Kurumunuzda kullanıyorsanız haber verirseniz sevinirim: kurulumda yardımcı olabilir, kurumunuza özel senaryoları birlikte değerlendirebiliriz. İletişim: iletisim@ysfdurak.com

---

## English

Synthetic Data Workshop generates relationally consistent, Turkey-specific synthetic datasets for **e-commerce**, **warehouse operations** or **HR**. Optionally it adds a deliberately dirtied copy and an **answer key** that lists every injected error by row and column. Everything is generated in your browser; the same seed always gives the same data.

**Live:** https://sentetik.ysfdurak.com/?lang=en

- **Consistent:** every foreign key resolves, delivery follows shipping, returns follow delivery. Integrity checks run after generation and are shown on screen.
- **Realistic for Turkey:** customers spread over provinces by 2023 population; Ramadan and Sacrifice holidays (2020-2027), public holidays, Black Friday, 11.11, New Year and school terms shape demand; shipping time depends on region; annual leave follows Labour Law art. 53; prices end in ...9.90 and rise with inflation.
- **Adjustable:** period, seasonality and scenario settings; the Validation tab shows target vs actual (for the warehouse also staff utilisation in lines per picker-hour).
- **Period:** the shortest period depends on the scenario: e-commerce 1 month, warehouse 1 week, HR 3 months. The warehouse default period depends on the size (Small 1 month, Medium 3 months, Large 6 months). **The end date is the day the data was extracted:** order, delivery, return and leave statuses are set as of that day; a future end date is allowed and the data then looks as if extracted on that day.
- **Salary bands (HR):** `position_band` keeps the band of every year; compare a salary with the band of its own year (JOIN on `position_id` and `year`).
- **Dirty copy with answer key:** 12 error types, each with a note; applying the key restores the clean data exactly. The dirty Excel file has the key as its last sheet. Above 200,000 expected errors the rates are scaled by the same factor in every table, and the factor is written to the data dictionary.
- **Export:** one zip with CSV, Excel, SQL for six dialects (with foreign keys), JSON, a data dictionary and a recipe file. Column names in Turkish or English; with English column names the file names, error key, dictionary and SQL comments are English too (`recipe.json`, `clean/`, `dirty/`, `error_key.csv`), while data values (status, channel, province) stay Turkish.
- **Privacy:** no server, no analytics, no real people (`.test` e-mail domain, no ID, phone or card numbers).
- The same core runs as a local MCP server for Claude: [docs/MCP.md](docs/MCP.md).

### Licence

Released under [PolyForm Shield 1.0.0](LICENSE.md). The source is available, but this is not an OSI "open source" licence. Generated datasets and the data dictionary are covered by the same licence.

- **Free:** individuals, schools and companies may use it in their own work, change it and run it on their own computers or servers; you may use generated data in training, teaching and your portfolio. No permission needed.
- **Needs written permission:** selling it, rebranding it as a product, or providing a product or service that competes with it (even free of charge).
- **No warranty:** provided as is. The English licence text is binding.

**Running it inside your organisation:** the browser version needs no server; publish the `web/` folder on any internal web server (IIS, nginx, Apache). Data is generated in the user's browser. The MCP server runs on each user's own computer and makes no network calls.

If your organisation uses it, I would be glad to hear from you: I can help with setup and discuss scenarios for your needs. Contact: contact@ysfdurak.com

## Kurumda kurulum

Tarayıcıda çalışır; kurum ağındaki herhangi bir web sunucusuna (IIS, nginx) kopyalanması yeter, sunucu programı ya da
veritabanı gerekmez. Kurum paketinde kullanım ölçümü yoktur. Adımlar ve BT için "veri nerede, dışarıya ne gider"
tablosu: [KURULUM.md](KURULUM.md) · paketler: [Sürümler](https://github.com/ysfdurak/sentetik-veri-atolyesi/releases).
Kurumunuzda kullanıyorsanız haber verirseniz sevinirim: iletisim@ysfdurak.com

**Organisation install:** runs in the browser; copy the release package to any internal web server. See
[KURULUM.md](KURULUM.md) (English summary at the end).
