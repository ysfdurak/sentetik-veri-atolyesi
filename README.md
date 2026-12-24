# Sentetik Veri Atölyesi · Synthetic Data Workshop

**Realistic, consistent synthetic business data for practice, training and demos.** E-commerce, warehouse operations or HR tables whose keys all resolve, shaped by Turkish holidays, regions and labour law, or an **International** dataset (all three scenarios) for a fictional company in six countries, with local currencies, a USD reporting column and an exchange rate table, local shifts and public holidays in the warehouse, and each country's annual leave rule in HR. Optionally a deliberately dirtied copy with an answer key for every error. Generated in your browser; the same seed always gives the same data.

[![Live demo](https://img.shields.io/badge/live%20demo-try%20it-0f766e)](https://sentetik.ysfdurak.com/?lang=en)
[![MCP server](https://img.shields.io/badge/MCP-server-6b46c1)](docs/MCP.md)
[![Tests](https://github.com/ysfdurak/sentetik-veri-atolyesi/actions/workflows/test.yml/badge.svg)](https://github.com/ysfdurak/sentetik-veri-atolyesi/actions/workflows/test.yml)
[![License](https://img.shields.io/badge/license-Apache--2.0-blue)](LICENSE)

[![Synthetic Data Workshop MCP server – quality and maintenance score on Glama](https://glama.ai/mcp/servers/ysfdurak/sentetik-veri-atolyesi/badges/card.svg)](https://glama.ai/mcp/servers/ysfdurak/sentetik-veri-atolyesi)

![Synthetic Data Workshop: generate, preview, relationships and answer key](docs/media/demo.webp)

| Tables and their relationships | Dirty copy with an answer key |
|---|---|
| ![Relationships](docs/media/relations.webp) | ![Answer key](docs/media/answer-key.webp) |

**3 scenarios** · Türkiye or International data · 12-13 error types with an answer key · CSV, Excel, JSON and SQL for six dialects · data dictionary · Turkish or English column names · MCP

**→ [Full description in English](#english)** · Türkçe açıklama aşağıda.

---


Türkiye'ye uygun ya da altı ülkede çalışan uluslararası bir şirkete göre, tabloları birbiriyle tutarlı sentetik veri setleri üretir: **e-ticaret**, **depo operasyonu** ya da **İK**. İki veri bölgesi de üç senaryoda vardır. İstenirse yanına bilerek kirletilmiş bir sürüm ve hangi hücrede hangi hatanın olduğunu söyleyen **cevap anahtarı** da gelir. Her şey tarayıcıda üretilir; aynı tohum her zaman aynı veriyi verir.

**Canlı:** https://sentetik.ysfdurak.com · [English](#english)

Kimin için: Power BI, SQL ya da Python öğrenen ve gerçek şirket verisi kullanamayan kişi; eğitim hazırlayan; portföy projesi için gerçekçi veri arayan; veri temizleme alıştırması yaptırmak isteyen ekip lideri.

## Ne üretir

**Veri bölgesi (0.4.0; 0.5.0'dan beri üç senaryoda):** Türkiye (varsayılan) ya da **International**. Türkiye bölgesi aynı tohumla 0.3.0 ile bayt bayt aynı veriyi verir (istisnalar: 0.5.1'de depo senaryosunda birkaç personel satırının tarihi, 0.7.0'da e-ticaretin kargo süresi ve İK'nın varsayılan taban ücreti düzeltildi; sürüm notlarında); bölgesi olmayan eski tarifler Türkiye sayılır. Türkçe arayüzün varsayılanı Türkiye, İngilizce arayüzünki International'dır.

- **International e-ticaret:** kurgusal Brightfield Home & Living ABD, Birleşik Krallık, Almanya, Fransa, İspanya ve Hollanda'da satış yapar (müşteri payları %40 / 18 / 16 / 12 / 8 / 6). Her işlem kaydında `ulke_kodu` (country_code) ve `para_birimi` (currency_code) vardır; tutarlar yerel paradadır (USD, GBP, EUR) ve yanında raporlama para birimi USD sütunu durur (`toplam_tutar_usd` = toplam × siparişin ayının kuru, sente yuvarlanır). Kurlar `doviz_kuru` (exchange_rate) tablosunda, her ay için tek ve sabittir; kurgusaldır, resmî kur değildir. `ulke` (country) tablosu ülkenin yerel tarih ve sayı biçimini tutar (ABD MM/DD/YYYY, Almanya DD.MM.YYYY, ondalık virgül/nokta).
- **Ülkeye göre:** adlar ülkenin dilindeki sık ad ve soyadlardan ayrı havuzlardan, şehirler gerçek büyük şehirlerden (nüfusa göre ağırlıklı); ulusal resmî tatiller (Paskalya hesaplanır), yurt içi kargo süresi, ödeme yöntemi ağırlıkları ve iade süresi (AB ve Birleşik Krallık 14 gün, ABD 30 gün). Black Friday, Cyber Week, Noel ve Ocak indirimleri talebi etkiler. Sabit listeler İngilizcedir (`Delivered`, `Mobile app`, `Credit card`, `Wrong size`). Ulusal kimlik, vergi ya da telefon numarası üretilmez; müşteri numarası şirketin kendi numarasıdır (`C00000001`).
- **International depo (0.5.0):** beş aktif depo: ABD'de iki (EDI Edison doğu, ONT Ontario batı), Birleşik Krallık'ta MKY, Almanya'da BHF, Hollanda'da AB merkezi TLB (Hollanda, Fransa ve İspanya siparişleri); SCS 2024 sonunda kapandı (`aktif` = 0, Türkiye'deki HDK gibi). Hacim payları e-ticaretteki ülke payıdır (%24 / 16 / 18 / 16 / 26). Türkiye'deki **vardiya hacme bağlı** kuralı (%38 eşik) ve **kadro doluluğu hedefi (%55-85)** aynen uygulanır; varsayılanla Küçük %62-69. Zamanlar deponun yerel saatidir (`saat_dilimi`); vardiya saatleri ülkeye göre `vardiya_tanimi` (shift_pattern) tablosunda (Hollanda 07-15-23, diğerleri 06-14-22; gece vardiyası gece yarısını geçer). Ülkenin ulusal resmî tatilinde depo kapalı, Almanya'da pazar da (Arbeitszeitgesetz §9). Görev durumu kod olarak kalır (`COMPLETED`, `SHORT`, `CANCELLED`), anlamı sözlükte; sipariş numarası e-ticaretle aynı biçimde (`US-2026-0000001`). Ayrı küçük Fransa ve İspanya depoları kurulmadı: o hacimle tek toplayıcı yarı boş kalır ve doluluk hedefi tutmazdı.
- **International İK (0.5.0):** Türk İş Kanunu kuralları **uygulanmaz** (sözlükte yazılı). Yıllık izin ülkenin kuralına göre, `izin_kurali` (leave_policy) tablosunda dayanağıyla: Almanya 20 iş günü (Bundesurlaubsgesetz §3), Fransa 25 (Code du travail L3141-3: 30 jours ouvrables), Birleşik Krallık 28 (5,6 hafta; şirket 8 resmî tatili sayar, kullanılabilir 20), Hollanda 20 (BW 7:634), İspanya 22 (30 takvim günü), ABD yasal asgari yok → **şirket politikası** 15. İzin yılı takvim yılı, yıl içinde giren ya da ayrılana orantılı. Ücret yıllık brüt ve yerel parada (temsilî), `pozisyon_bant` pozisyon × ülke × yıl; her Ocak şirket geneli zam (varsayılan %3,5); `brut_ucret_usd` = ücret × ücret tarihinin ayındaki kur. Çalışanlar altı ülkede (depo çalışanları depo şehirlerinde).
- **International kirli sürüm (13 tür, üç senaryoda):** Türkiye'ye özgü türler (bozuk Türkçe karakter, il yazımı) yerine aksanlı harf bozulması (é, ü, ß → `Ã©`, `?`), şehir adı varyantları (München / Munich / Muenchen, Den Haag / The Hague), gün/ay sırası karışması (ülkenin yerel biçimi ya da tersi: 03/08/2025), ondalık virgül/nokta karışması (1.234,56 / 1,234.56) ve para birimi karışması (GBP siparişte EUR ya da £). Cevap anahtarı bunları satır, sütun, kullanılan biçim ve ülkeyle listeler. Ondalık hatası yalnız para sütunlarında yapılır (0.5.0; oran, puan ve kg'a para kodu eklenmez).

**Tablo sayısı:** e-ticaret 8, depo operasyonu 6, İK 7; International'da e-ticaret 10, depo 8, İK 10 (bu satır ve aşağıdaki sayılar `tests/iddia.test.mjs` ile koddan denetlenir).

| Senaryo | Tablolar | Küçük / orta / büyük |
|---|---|---|
| E-ticaret | kategori, urun, musteri, siparis, siparis_satiri, odeme, gonderi, iade | 5 bin / 50 bin / 150 bin sipariş |
| Depo operasyonu | depo, personel, personel_vardiya, toplama_gorevi, toplama_hatasi, verim_hedefi | 80 bin / 250 bin / 900 bin toplama satırı (varsayılan dönem 1 / 3 / 6 ay) |
| İnsan kaynakları | departman, pozisyon, pozisyon_bant, personel, izin, devamsizlik, performans | 150 / 1.000 / 5.000 çalışan |

- **Tutarlı:** her yabancı anahtar karşılığını bulur; teslim kargodan, kargo siparişten sonradır; iade teslimden sonra ve teslim edilen siparişe yapılır. Üretimden sonra bütünlük kontrolleri çalışır ve ekranda gösterilir.
- **Türkiye'ye uygun:** müşteriler illere TÜİK 2023 nüfusuyla dağılır; Ramazan ve Kurban Bayramı (2020-2030), resmî tatiller, Efsane Cuma, 11.11, yılbaşı ve okul dönemi talebi etkiler; kargo süresi bölgeye göre değişir; yıllık izin hakkı İş Kanunu md. 53'e göre hesaplanır; fiyatlar ...9,90 biçimindedir ve enflasyonla artar.
- **Ayarlanabilir:** dönem, mevsimsellik ve senaryo ayarları (iade, iptal, fiyat artışı, büyüme; verim, hata oranı, personel devri; işten ayrılma, taban maaş, zam). Ekrandaki "Doğrulama" sekmesi hedef ile gerçekleşeni yan yana koyar; depoda "Kadro doluluğu" vardiyaya çağrılan toplayıcıların tam dolu bir toplayıcıya göre ne kadar çalıştığını gösterir (hedef aralığı %55-85).
- **Dönem:** en kısa dönem senaryoya göredir: e-ticaret 1 ay (teslim ve 14 günlük iade süresi sığsın), depo 1 hafta, İK 3 ay. Depoda varsayılan dönem boyuta bağlıdır (Küçük 1 ay, Orta 3 ay, Büyük 6 ay); böylece günlük hacim gerçekçidir (günde ~2.600-5.000 satır) ve kadro hacimden çıkar. **Vardiya hacme göre açılır:** sabah her zaman açık; bir depo-vardiyanın ortalama günlük hacmi bir toplayıcının vardiyalık kapasitesinin (saatlik verim × 7,5 net saat) %38'inin altındaysa o vardiya açılmaz, hacmi aynı deponun açık vardiyalarına kayar; açılmayan vardiyanın verim hedefi ve kadrosu yoktur. Varsayılan ayarla Küçük ve Orta'da Tuzla ve Gebze iki vardiya, Sincan ve Kemalpaşa tek vardiya; Büyük'te Tuzla üç, diğerleri iki vardiya çalışır. Gece vardiyası karşılaştırması için Büyük boyutu seç. **Dönem sonu, verinin çekildiği gündür:** sipariş, teslim, iade ve izin durumları bu güne göre kurulur. Bitiş gelecekte olabilir (en çok 2027-12-31); o zaman veri o gün çekilmiş gibidir, yani gelecekteki siparişler de "Teslim edildi" görünebilir.
- **Ücret bantları (İK):** `pozisyon` tablosundaki bant dönem başı değeridir; `pozisyon_bant` her yılın bandını tutar (her Ocak zammıyla güncellenir). "Bant dışı çalışan" sorgusu ücretin yılındaki bantla yazılır (`pozisyon_id` ve `yil` ile JOIN); varsayılan ayarlarla çalışanların %5-10'u bant dışındadır.
- **Kirli sürüm ve cevap anahtarı:** 12 hata türü (yinelenen kayıt, yakın kopya, boşluk, büyük-küçük harf, bozuk Türkçe karakter, il yazımı, tarih biçimi, metin olarak sayı, eksik değer, aykırı değer, yetim kayıt, tarih mantığı). Anahtarda her hatanın satırı, sütunu, temiz ve kirli değeri ve açıklaması vardır; anahtar uygulanınca veri temiz sürüme birebir döner. Kirli Excel dosyasının son sayfası da cevap anahtarıdır. Anahtar en çok 200.000 hata tutar: büyük veride beklenen hata sayısı bunu aşıyorsa oranlar her tabloda aynı katsayıyla düşürülür (hatalar ilk tablolarda yığılmaz) ve katsayı veri sözlüğüne yazılır.
- **Doğrulama:** geçersiz ayar (aralık dışı oran, 10'dan küçük ya da tarayıcı sınırını aşan boyut, geçersiz tohum ya da tarih, seçilmemiş hata türü) sessizce düzeltilmez; alan işaretlenir ve neden yazılır. Ayarlar sonuçtan sonra değişirse sonuç "eski" diye işaretlenir ve yeniden üretilmeden indirilmez.
- **Dışa aktarım:** tek zip içinde CSV (Türkçe Excel için `;` ve UTF-8 BOM), Excel (her tablo bir sayfa), SQL (SQL Server, PostgreSQL, MySQL, Oracle, BigQuery, SQLite; tablo oluşturma + veri + yabancı anahtarlar), JSON, veri sözlüğü (README.md) ve `tarif.json`. Sütun adları Türkçe ya da İngilizce; İngilizce pakette cevap anahtarı, veri sözlüğü, SQL açıklamaları ve dosya adları da İngilizcedir (`recipe.json`, `clean/`, `dirty/`, `error_key.csv`, `ecommerce.xlsx`, `*_raw.sql`, `synthetic-*.zip`); veri değerleri (durum, kanal, il) Türkçe kalır. İngilizce tablo adları hiçbir diyalektte ayrılmış sözcük değildir (`return_request`, `leave_request`, `issue_date`, `job_level`).
- **Paket adı:** International paketin kök klasörü `-intl` taşır (`synthetic-ecommerce-intl-2026`, `sentetik-eticaret-intl-2026`); `tarif.json` / `recipe.json` içinde `bolge` alanı vardır.
- **Gizlilik:** veri tarayıcıda üretilir, sunucuya gitmez; ölçüm yok. Gerçek kişi yoktur: ad ve soyadlar sık kullanılan adlardan rastgele birleştirilir, e-postalar `.test` alan adındadır, kimlik numarası, telefon ve kart numarası üretilmez.

## Klasör yapısı

```
web/                 statik site (Cloudflare Workers ile yayınlanır)
  js/rng.js          tohumlu rastgele sayı, ağırlıklı seçim, dağılımlar
  js/takvim.js       bayram, tatil, Efsane Cuma, mevsimsellik, iş günü
  js/sozluk.js       iller ve nüfus, adlar, kategoriler, depolar, vardiyalar
  js/takvim-intl.js  International: ülke tatilleri (Paskalya hesaplanır), talep çarpanı, iş günü
  js/sozluk-intl.js  International: ülkeler, kur, şehirler, adlar, depolar, vardiya saatleri, izin kuralları, ücret tabanları
  js/senaryolar/     eticaret.js, depo.js, ik.js (Türkiye); eticaret-intl.js, depo-intl.js, ik-intl.js, intl-ortak.js (International)
  js/uret.js         tarif → tablolar + doğrulama
  js/kirlet.js       kirli sürüm + cevap anahtarı
  js/disa.js         CSV, Excel (bağımlılıksız), SQL, JSON
  js/paket.js        zip içeriği ve veri sözlüğü
  js/worker.js       üretim Web Worker'da (sayfa donmaz)
mcp/server.mjs       aynı çekirdek üzerinde yerel MCP sunucusu
tests/               çekirdek ve MCP testleri
docs/                MCP kurulumu, proje dokümanı (PROJE.md)
```

## Geliştirme

```bash
cd mcp && npm install
npm test             # 150 üretimde bütünlük, Türkiye bölgesinin değişmediği, International para dönüşümü, depo tatili ve doluluğu, ülke izin kuralları, SQL'in SQLite'ta çalışması, tarif doğrulaması, çeviri kataloğu, MCP
python3 ../tests/arayuz_test.py   # arayüz (Playwright, Chromium): eski sonuç uyarısı, doğrulama iletileri, cevap anahtarı, İngilizce
npm run web          # http://localhost:8080
```

Claude ile kullanım için: [docs/MCP.md](docs/MCP.md).

## Güvenlik ve gizlilik

CSP `default-src 'self'` (dış kaynak yok, yazı tipleri depoda), güvenlik başlıkları `web/_headers` içinde. Kayıttan gelen her değer ekrana kaçışlanarak yazılır; tarif dosyası yüklenirken boyutu ve alanları denetlenir. CSV'de `=`, `+`, `@` ile başlayan hücreler formül olarak çalışmasın diye başına `'` eklenir; Excel dosyasında formül hücresi yoktur. MCP sunucusu yalnız izin verilen klasörün altına, yeni bir klasöre yazar.

## Lisans

Bu proje [Apache License 2.0](LICENSE) ile yayınlanır: açık kaynaktır.

- **Serbest:** Kişiler, okullar ve şirketler ücretsiz kullanabilir, değiştirebilir, dağıtabilir ve kendi ürünlerinde kullanabilir. İzin almak gerekmez.
- **Şartlar:** Dağıtılan kopyalarda lisans metni ve [NOTICE](NOTICE) dosyası korunur; değiştirilen dosyalarda değişiklik belirtilir. Lisans "Sentetik Veri Atölyesi" adını ve logosunu kullanma hakkı vermez.
- **Garanti yok:** Yazılım olduğu gibi sunulur. Bağlayıcı olan İngilizce lisans metnidir.
- 14 Aralık 2026'dan önce yayımlanan kod ve paketler PolyForm Shield 1.0.0 ile yayınlanmıştı ve o lisansla kalır; bu tarihten itibaren yayımlanan her şey Apache-2.0'dır.
- Yazı tipleri (Bricolage Grotesque, IBM Plex) kendi lisanslarıyla `web/fonts/` içindedir (SIL OFL). JSZip `web/vendor/` içindedir (MIT).

**Kurum içinde kullanım:** Tarayıcı sürümü sunucu gerektirmez; `web/` klasörünü kurumunuzun iç ağındaki herhangi bir web sunucusunda (IIS, nginx, Apache) yayınlamanız yeterlidir. Veri kullanıcının tarayıcısında üretilir. MCP sunucusu her kullanıcının kendi bilgisayarında çalışır ve ağa çıkmaz.

Kurumunuzda kullanıyorsanız haber verirseniz sevinirim: kurulumda yardımcı olabilir, kurumunuza özel senaryoları birlikte değerlendirebiliriz. İletişim: iletisim@ysfdurak.com

Kullanıyorsanız iki dakikalık [kullanım notu](https://github.com/ysfdurak/sentetik-veri-atolyesi/issues/new?template=1-kullanim.yml) bırakmanız neyin geliştirileceğini belirliyor.

---

## English

Synthetic Data Workshop generates relationally consistent synthetic datasets for **e-commerce**, **warehouse operations** or **HR**, either **International** (a fictional company in six countries, local currencies and USD) or specific to Türkiye. Optionally it adds a deliberately dirtied copy and an **answer key** that lists every injected error by row and column. Everything is generated in your browser; the same seed always gives the same data.

**Live:** https://sentetik.ysfdurak.com/?lang=en

- **Table count:** e-commerce 8, warehouse operations 6, HR 7; International e-commerce 10, warehouse 8, HR 10 (checked against the code by `tests/iddia.test.mjs`).
- **Consistent:** every foreign key resolves, delivery follows shipping, returns follow delivery. Integrity checks run after generation and are shown on screen.
- **Realistic for Turkey:** customers spread over provinces by 2023 population; Ramadan and Sacrifice holidays (2020-2030), public holidays, Black Friday, 11.11, New Year and school terms shape demand; shipping time depends on region; annual leave follows Labour Law art. 53; prices end in ...9.90 and rise with inflation.
- **Adjustable:** period, seasonality and scenario settings; the Validation tab shows target vs actual (for the warehouse also staff utilisation in lines per picker-hour).
- **Period:** the shortest period depends on the scenario: e-commerce 1 month, warehouse 1 week, HR 3 months. The warehouse default period depends on the size (Small 1 month, Medium 3 months, Large 6 months). **The end date is the day the data was extracted:** order, delivery, return and leave statuses are set as of that day; a future end date is allowed and the data then looks as if extracted on that day.
- **Salary bands (HR):** `position_band` keeps the band of every year; compare a salary with the band of its own year (JOIN on `position_id` and `year`).
- **Dirty copy with answer key:** 12 error types, each with a note; applying the key restores the clean data exactly. The dirty Excel file has the key as its last sheet. Above 200,000 expected errors the rates are scaled by the same factor in every table, and the factor is written to the data dictionary.
- **Export:** one zip with CSV, Excel, SQL for six dialects (with foreign keys), JSON, a data dictionary and a recipe file. Column names in Turkish or English; with English column names the file names, error key, dictionary and SQL comments are English too (`recipe.json`, `clean/`, `dirty/`, `error_key.csv`), while data values (status, channel, province) stay Turkish.
- **Data region (0.4.0; all three scenarios since 0.5.0):** Türkiye (default in the Turkish UI) or **International** (default in the English UI). International e-commerce: the fictional Brightfield Home & Living sells in the US, UK, Germany, France, Spain and the Netherlands; every transaction row has `country_code` and `currency_code`, amounts are in local currency (USD, GBP, EUR) with a USD reporting column (local × the rate of the order's month, rounded to the cent) and an `exchange_rate` table (one illustrative, fixed rate per month). Names come from separate first/last name pools per language, cities are real large cities, holidays, shipping times, payment mix and return windows (EU/UK 14 days, US 30 days) depend on the country, and fixed lists are English. No national ID, tax or phone numbers. The dirty copy uses accent damage (é, ü, ß), city name variants (Munich/München), mixed day/month order (MM/DD vs DD/MM), mixed decimal comma/point and mixed currencies instead of the Turkey-specific error types; the answer key lists them. The Türkiye region gives exactly the same data as 0.3.0 for the same seed (one exception: 0.5.1 fixed the dates of a few staff rows in the warehouse scenario, see the release notes).
- **International warehouse (0.5.0):** five active warehouses (two in the US, one each in the UK and Germany, and the EU hub in the Netherlands that also picks French and Spanish orders) plus one closed in 2024. The Türkiye rules apply unchanged: shifts open by volume (38% threshold) and the staff utilisation target is 55-85%. Times are the warehouse's local time (`time_zone`), shift hours per country are in `shift_pattern` (Netherlands 07/15/23, others 06/14/22; the night shift crosses midnight), warehouses are closed on their country's public holidays and in Germany on Sundays (Arbeitszeitgesetz s. 9). Task status stays a code (`COMPLETED`, `SHORT`, `CANCELLED`) explained in the dictionary; order numbers match e-commerce (`US-2026-0000001`).
- **International HR (0.5.0):** Turkish Labour Law rules do not apply. Annual leave follows each country's rule, stored with its legal basis in `leave_policy`: Germany 20 working days (Bundesurlaubsgesetz s. 3), France 25 (Code du travail L3141-3), UK 28 (5.6 weeks; the company counts the 8 bank holidays, 20 bookable), Netherlands 20 (BW 7:634), Spain 22 (30 calendar days), US no statutory minimum, **company policy** 15. The leave year is the calendar year, pro rata for joiners and leavers. Salaries are annual gross in local currency (illustrative) with yearly bands per position × country × year, a company-wide January raise (3.5% by default) and a USD column at the rate of the salary date's month.
- **Privacy:** no server, no analytics, no real people (`.test` e-mail domain, no ID, phone or card numbers).
- The same core runs as a local MCP server for Claude: [docs/MCP.md](docs/MCP.md).

### Licence

Released under the [Apache License 2.0](LICENSE): open source.

- **Free:** individuals, schools and companies may use it, change it, redistribute it and build it into their own products. No permission needed.
- **Conditions:** keep the licence text and the [NOTICE](NOTICE) file in copies you distribute and mark files you change. The licence does not grant use of the "Sentetik Veri Atölyesi" name or logo.
- **No warranty:** provided as is.
- Code and packages published before 14 December 2026 were released under PolyForm Shield 1.0.0 and stay under that licence; everything published from that date on is Apache-2.0.

**Running it inside your organisation:** the browser version needs no server; publish the `web/` folder on any internal web server (IIS, nginx, Apache). Data is generated in the user's browser. The MCP server runs on each user's own computer and makes no network calls.

If your organisation uses it, I would be glad to hear from you: I can help with setup and discuss scenarios for your needs. Contact: contact@ysfdurak.com

Using it? A two-minute [usage note](https://github.com/ysfdurak/sentetik-veri-atolyesi/issues/new?template=1-kullanim.yml) decides what gets improved next.

## Kurumda kurulum

Tarayıcıda çalışır; kurum ağındaki herhangi bir web sunucusuna (IIS, nginx) kopyalanması yeter, sunucu programı ya da
veritabanı gerekmez. Kurum paketinde kullanım ölçümü yoktur. Adımlar ve BT için "veri nerede, dışarıya ne gider"
tablosu: [KURULUM.md](KURULUM.md) · paketler: [Sürümler](https://github.com/ysfdurak/sentetik-veri-atolyesi/releases).
Kurumunuzda kullanıyorsanız haber verirseniz sevinirim: iletisim@ysfdurak.com

**Organisation install:** runs in the browser; copy the release package to any internal web server. See
[KURULUM.md](KURULUM.md) (English summary at the end).
