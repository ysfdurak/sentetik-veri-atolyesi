# Sürüm notları

## Yayınlanmadı

- **SQLite betiği yabancı anahtar denetimi açıkken de yüklenir.** Orta ve büyük İK verisinde yönetici sonraki parçada kaldığı için `PRAGMA foreign_keys = ON` ile yükleme yarıda kalıyordu. Satırlar değişmedi.
- **Depo senaryosunda özel boyut döneme göre en az satır ister** (gün başına 3). 10-50 satır istenince ana tablo boş ya da yarım çıkıyor, doluluk "%NaN" yazıyordu.
- **MCP:** önizlemede yanlış yazılan tablo adı sessizce ana tabloyu göstermez, geçerli adları söyler. Aynı klasöre aynı anda gelen çağrılardan yalnız biri yazar.
- **English.** The SQLite script now loads with foreign keys on; the warehouse scenario asks for at least 3 rows per day; the MCP preview rejects an unknown table name and parallel calls no longer share one folder.

## 0.8.0 · 24 Aralık 2026 (depo verisi sahaya yaklaştı)

**Aynı tohum bu sürümde depo senaryosunda farklı görev satırları verir** (iki bölgede de). Kadro (`depo`, `personel`, `verim_hedefi`), e-ticaret verisi ve 2027'den önce başlayan İK verisi değişmez.

- **Mola görünüyor.** Her toplayıcı vardiyada bir kez 30 dakika yemek, iki kez 10-15 dakika çay molası yapar. Toplayıcılar üç gruba bölünüp yarımşar saat arayla yemeğe çıkar; saatlik grafikte öğle düşüşü görülür.
- **Ürün kodu geldi.** `toplama_gorevi` tablosunun son sütunu `urun_kodu` (`pick_task.sku`). Her depoda 1.200 ürün var, ürün hep aynı raftadır, en çok satan %20 satırların yaklaşık dörtte üçünü alır. ABC, raf yerleşimi ve yürüme alıştırması yapılabilir.
- **Rota gerçekçi.** Bir siparişin satırları koridor sırasında toplanır, sipariş içinde geri dönülmez. Doğrulama ekranına iki kontrol eklendi.
- **Düzeltme:** sabah vardiyasında bazı toplayıcılar 16.00'dan sonra da toplama yapıyordu; artık vardiya bitince görev başlamıyor.
- **2027 asgari ücreti** (brüt 42.966 TL, ÇSGB cetveli) eklendi: 2027'de başlayan İK verisinin varsayılan ücreti buna göre bulunur.
- **English.** The same seed gives different pick lines in the warehouse scenario (both regions). Pickers now take a 30-minute meal break and two tea breaks in staggered groups; `pick_task` has a new last column `sku` with a fixed bin per warehouse and a few fast movers; the lines of an order are picked in aisle order. No task starts after the shift ends. The 2027 Turkish minimum wage is included. Staff, e-commerce data and HR data starting before 2027 are unchanged.

## 0.7.2 · 24 Aralık 2026 (metin)

- **Giriş metni güncel.** Uluslararası veri 0.5.0'dan beri üç senaryoda da var; giriş cümlesi hâlâ yalnız e-ticarette olduğunu söylüyordu. README'nin İngilizce bölümü de "Turkey-specific" diye başlıyordu.
- Üretilen veri değişmez.
- **English.** The introduction now says that all three scenarios come in a Türkiye and an International version. Generated data is unchanged.

## 0.7.1 · 23 Aralık 2026 (büyük İK verisi)

- **Büyük İK verisi hızlandı.** 33.000 kişilik (en büyük) İK verisi 85 saniye sürüyordu, şimdi yaklaşık 8 saniye.
- **Ekip büyüklükleri gerçeğe çekildi.** Herkes departmandaki ilk uygun yöneticiye bağlanıyordu: 2.000 kişilik veride bir kişinin 200'den fazla doğrudan bağlısı oluyordu. Artık bir yöneticiye 15 kişi bağlanınca sıradaki yönetici alıyor, büyük departmanda yönetici sayısı da artıyor. Aynı tohumla 100 kişiye kadar veri değişmez; daha büyük İK verisinde yönetici alanı ve departman kadrosu değişir.
- **English.** The largest HR dataset (33,000 people) now takes about 8 seconds instead of 85. Direct reports are spread over managers (about 15 each) instead of all going to the first one. With the same seed, HR data above 100 people changes.

## 0.7.0 · 22 Aralık 2026 (resmî ölçülerle ayar)

- **Kargo süresi gerçeğe çekildi.** Ortalama teslim 73 saat çıkıyordu; Ticaret Bakanlığı'nın 2025 ortalaması 42,2 saat. Şimdi yaklaşık 46 saat. Aynı tohumla e-ticaret (Türkiye) verisinde teslim zamanı ve ona bağlı alanlar (iade tarihi, kapıda ödeme zamanı) değişir; siparişler aynı kalır.
- **İK ücretleri gerçeğe çekildi.** Varsayılan taban ücret 30.000 TL'ydi; 2023'te en düşük ücretli bile ülke ortalamasından fazla kazanıyordu. Varsayılan artık dönemin başladığı yılın asgari ücretine göre bulunur (2023 için 16.000 TL). Ücreti kendin yazdıysan ya da kayıtlı tarif dosyan varsa hiçbir şey değişmez.
- **English.** Turkish defaults now match official figures: delivery averages about 46 hours (it was 73) and base salaries follow the minimum wage of the year the period starts. Saved recipes with an explicit salary give the same data as before.

## 0.6.2 · 22 Aralık 2026 (kurum paketi)

- **Kurum paketi: nginx örneği düzeldi.** Örnek ayarla kurulunca tarayıcı uygulamayı açmak yerine dosyayı indiriyordu. Önceki paketi nginx'e kuranlar `types {` satırının üstüne `include /etc/nginx/mime.types;` ekleyerek de düzeltebilir.

## 0.6.1 · 20 Aralık 2026

- **MCP: her parametrenin açıklaması ve araçlar arası yönlendirme.** Açıklamasız kalan ortak parametreler açıklandı; her araç ne zaman, hangisinden önce ya da yerine kullanılacağını söylüyor. Yapay zekâ doğru aracı daha az denemeyle seçer.
- **English.** Every MCP parameter now has a description, and each tool says when to use it and which tool comes before or instead of it.

## 0.6.0 · 19 Aralık 2026

- **MCP araç açıklamaları İngilizce.** Yapay zekâ aracı açıklamaya bakarak seçer; dizinlerde (Glama) İngilizce kullanan da ne yaptığını görür. Araç adları ve yanıt dili (`dil`) değişmedi.
- **English.** MCP tool and parameter descriptions are now in English; tool names and the answer language are unchanged.

Üretilen veri değişmez (aynı tohum aynı bayt).

Kararlar (19 Aralık 2026):
- **Bayram tarihleri 2028-2030 eklendi** (Diyanet Vakit Hesaplama dinî günler listesi): dönem artık 2020-2030. 2030'da Ramazan iki kez başlar; ikincinin bayramı 2031'de olduğu için tabloda yok.
- **Senaryoda olmayan ayar kimliği** (yazım hatası `iade_orani`, ya da Türkiye ayarı International'da) üretimi durdurmaz ama artık söylenir: MCP yanıtının başında "Uyarı: … yok sayıldı, varsayılan kullanıldı", web'de tarif dosyası yüklenince form altında aynı ileti. Tarif bölgeler arası taşınabilir kalır.
- **İddia = kod testi** (`tests/iddia.test.mjs`): README'deki senaryo, tablo, hata türü, diyalekt, MCP araç sayıları ve bayram yılları her PR'da koddan denetlenir.
- **English.** Holiday dates for 2028-2030 added (period now 2020-2030); an unknown setting id is still ignored but now reported (MCP and recipe upload); README numbers are checked against the code.

Ön test (18 Aralık 2026), yalnız tarif doğrulaması:
- **Tarif dosyasında düz metin kirlilik (`"kirlilik": "agir"`, MCP'deki gibi) ya da bilinmeyen sütun dili sessizce "hafif" / Türkçe olmuyor;** "Tarif yüklenmedi" iletisi doğru biçimi söyler (`{ "duzey": "agir" }`). İndirilen `tarif.json` zaten doğru biçimde, etkilenmez.
- **Senaryo adı `"toString"`, `"constructor"` gibi bir ad olan tarif sayfayı sessizce durdurmuyor,** "Bilinmeyen senaryo" der.
- **İçi `null` ya da dizi olan tarif dosyası** sayfayı durdurmuyor, "Tarif dosyasının biçimi tanınmadı" der (hoyrat testi buldu).
- Veri sözlüğünde (README ve "Veri sözlüğü" sekmesi) boş olabilen sütunun türü `int (null)` yerine `int (boş olabilir)` / `int (nullable)` yazılır.
- **Hoyrat kullanıcı testi eklendi** (`tests/ekran/hoyrat.py`, `hoyrat.json`, haftalık `.github/workflows/hoyrat.yml`): her ekranda absürt yazı, bozuk/dev/sahte tarif dosyası, art arda basma, tohumlu rastgele hareket.
- Testler: `tests/on-test-18-ara.test.mjs`, `tests/arayuz_test.py` (Ön test maddeleri).

## 0.5.1 · 15 Aralık 2026 (Türkiye depo: personel tarihleri düzeltmesi)

**Aynı tohum bu sürümde depo senaryosunda N personel satırında farklı tarih verir:** varsayılan tohumla Küçük'te 2, Orta'da 1, Büyük'te 2 satır (tohuma göre değişir; taranan 45 tohum × boyut bileşiminde 0-4); başka hiçbir tablo, sütun ya da satır değişmez. Değişen yalnız `personel.ise_giris` ve `personel.isten_cikis` (temiz ve kirli kopyada aynı satırlar); satır sayıları, görevler, hatalar, hedefler ve cevap anahtarı 0.5.0 ile bayt bayt aynı (testte 0.5.0 koduyla alınmış "bu iki sütun hariç" anlık görüntüsüyle denetlenir). E-ticaret, İK ve International bölgesi değişmedi. `tarif.json` içindeki `surum` alanı 0.5.1.

**Neden:** 0.5.0'da kapalı depo HDK'nin (2024-12-31'de kapandı) eski personelinin işe giriş tarihi dönem başına kadar çekiliyordu; bir kısmı kapanıştan sonraya düşüyor, kapanış günü ayrıldığı için ayrılış tarihi işe girişten önce çıkıyordu (varsayılan Küçük'te 34 personelden 2'si). Ayrıca devir sırasında henüz işe başlamamış biri ayrılırsa ayrılış tarihi işe girişten önce yazılıyordu (varsayılan Büyük'te 1 Tuzla satırı).

- **Kural:** dönemden önce kapanmış depoda işe giriş kapanıştan önce, ayrılış kapanış günü. Kapanıştan sonraya düşen giriş, rastgele sayı akışı değişmesin diye ek çekiliş yapmadan kapanıştan en az 30 gün önceye katlanır; geçerli tarihler olduğu gibi kalır. İşe başlamadan ayrılanın ayrılışı işe giriş günüdür (hiç görev almaz). Dönem kapanışı kapsıyorsa kapanış günü ve sonrasına alım yapılmaz. International'daki kural aynıdır; "işe başlamadan ayrılan" koruması oraya da eklendi (International verisi değişmedi).
- **Doğrulama:** Türkiye depo için iki yeni kontrol satırı: "Personelin ayrılışı işe girişinden önce" ve "Kapalı depoya kapanış günü ya da sonrasında işe giriş, kapanıştan sonra ayrılış"; ikisi de 0 olmalı.
- **Testler:** `tests/hdk-personel.test.mjs` (bağımsız tarih denetimi, kapanışı kapsayan dönem, kontrolün hatalı veriyi yakalaması, değişikliğin sınırı); `uluslararasi.test.mjs`'teki dört depo anlık görüntüsü bilinçli olarak yenilendi.

**English.** The same seed gives different dates in N staff rows of the Türkiye warehouse scenario: with the default seed 2 rows in Small, 1 in Medium, 2 in Large (depends on the seed; 0-4 across 45 seed × size combinations checked); nothing else changes. Only `staff.hired_on` and `staff.left_on` differ (same rows in the clean and dirty copies); row counts, tasks, errors, targets and the answer key are byte-identical to 0.5.0 (checked in the tests against a 0.5.0 snapshot that leaves out these two columns). E-commerce, HR and the International region are unchanged. `surum` in `recipe.json` is 0.5.1. **Why:** in 0.5.0 some former staff of the closed HDK warehouse (closed 2024-12-31) were hired after it closed and therefore left before they were hired (2 of 34 staff in the default Small set), and a new hire who quit before starting got a leaving date before the hiring date (1 Tuzla row in the default Large set). Hire dates of a closed warehouse now fall before its closing (folded back without extra random draws, so the rest of the data stays the same), someone who quits before starting leaves on the hiring day, and no one is hired on or after the closing day. Two new validation rows check this and must be 0.

## 0.5.0 · 15 Aralık 2026 (International depo ve İK)

**Türkiye bölgesi değişmedi:** aynı tohumla 0.3.0/0.4.0 ile bayt bayt aynı veri (anlık görüntü testi). `tarif.json` içindeki `surum` alanı 0.5.0. International'da bölge seçimi artık üç senaryoda açık; 0.4.0'da `bolge: "intl"` taşıyan depo/İK tarifi Türkiye verisi veriyordu, artık International verir.

- **International depo:** kurgusal Brightfield Home & Living'in beş aktif deposu: ABD'de iki (EDI Edison, ONT Ontario), Birleşik Krallık'ta MKY, Almanya'da BHF, Hollanda'da AB merkezi TLB (Hollanda, Fransa ve İspanya siparişleri); SCS 2024 sonunda kapandı (`aktif` = 0). Yeni tablolar `ulke` (country) ve `vardiya_tanimi` (shift_pattern); `depo` tablosunda `ulke_kodu`, `sehir`, `saat_dilimi`. Türkiye'deki **vardiya hacme bağlı** kuralı (%38 eşik) ve **kadro doluluğu hedefi** (%55-85) aynı fonksiyonla uygulanır; varsayılanla Küçük %62-69, Orta %64-70, Büyük ~%67. Zamanlar deponun yerel saatidir; vardiya saatleri ülkeye göre (Hollanda 07/15/23, diğerleri 06/14/22; gece vardiyası gece yarısını geçer, `personel_vardiya` vardiyanın başladığı gündür). Ülkenin ulusal resmî tatilinde depo kapalı, Almanya'da pazar da (Arbeitszeitgesetz §9). Görev durumu kod olarak kalır: `COMPLETED`, `SHORT`, `CANCELLED` (anlamı sözlükte); sipariş numarası e-ticaretle aynı biçim (`US-2026-0000001`); lokasyon `A12-R34-L2`.
- **Neden beş depo:** her ülkeye bir depo (yedi) denendi; İspanya ve Hollanda'ya günde ~150-200 satır düştüğü için tek toplayıcı yarı boş kalıyor, doluluk %55'e iniyordu (bir tohumda %55,2). Fransa ve İspanya siparişleri Hollanda'daki AB merkezinden çıkar. E-ticaret International bu ağla uyumlu hâle getirildi: kargoya veriliş günü çıkış deposunun ülkesinin takvimine göre (FR, ES → NL); teslim süresi yine teslim ülkesinde sayılır.
- **International İK:** Türk İş Kanunu kuralları **uygulanmaz** (sözlükte yazılı). Yeni tablolar `ulke`, `doviz_kuru` ve `izin_kurali` (leave_policy: yasal asgari, resmî tatil dahil mi, kullanılabilir gün, hak türü, dayanak). Yıllık izin (5 günlük haftada iş günü): Almanya 20 (Bundesurlaubsgesetz §3), Fransa 25 (Code du travail L3141-3), Birleşik Krallık 28 = 8 resmî tatil + 20 kullanılabilir (Working Time Regulations 1998), Hollanda 20 (BW 7:634), İspanya 22 (Estatuto de los Trabajadores md. 38: 30 takvim günü), ABD yasal asgari yok → **şirket politikası** 15. İzin yılı takvim yılı, yıl içinde giren ya da ayrılana orantılı; iş günü hafta sonu ve ülkenin resmî tatili düşülerek. Ücret yıllık brüt ve yerel parada (temsilî ülke tabanları), `pozisyon_bant` pozisyon × ülke × yıl, her Ocak şirket geneli zam (yeni ayar, varsayılan %3,5; Türkiye'nin TL taban ayarı yok), `brut_ucret_usd` = ücret × ücret tarihinin (`ucret_tarihi`: dönem sonu ya da ayrılış) ayındaki kur. Çalışanlar altı ülkede; depo ve lojistik depo şehirlerinde, merkez işlevleri New York, Londra ve Amsterdam'da.
- **Kirli sürüm:** International'ın 13 hata türü depo ve İK'ya uyarlandı (aksan, şehir varyantı, yerel gün/ay sırası, ondalık, para birimi, yetim kayıt dahil); cevap anahtarı anahtar uygulanınca temiz sürüme döner. **Düzeltme:** ondalık virgül/nokta hatası artık yalnız para sütunlarında yapılır (0.4.0'da e-ticarette indirim oranı "0,15 EUR", hacimsel ağırlık "12,50 USD" yazılabiliyordu). Depo kodu yetim kaydı International'da Türkiye'yi andırmayan kodlarla.
- **Ekran:** kısa dönemde günlük eğilim notu International'da "bayram" yerine "resmî tatil" der (0.4.0'da e-ticarette de "bayram" yazıyordu); depo ve İK International için ayrı eğilim notları; ayar adımı ondalıklı zam için 0,1.
- **MCP:** `bolge: "intl"` üç senaryoda; `senaryolari_listele` üç International tanımı listeler.
- **Bulunan, düzeltilmeyen (Türkiye bölgesi):** kapalı depo HDK'nin eski personelinin bir kısmının işe girişi kapanıştan sonra (`isten_cikis < ise_giris`; varsayılan Küçük'te 34 kişiden 2'si). Düzeltmek Türkiye verisini değiştirir; 0.5.1'de düzeltildi.

**English.** The International data region now covers all three scenarios. Warehouse: five active warehouses (two in the US, one each in the UK and Germany, the EU hub in the Netherlands that also picks French and Spanish orders) and one closed in 2024; the Türkiye shift-opening rule and the 55-85% staff utilisation target apply unchanged; local time, per-country shift hours (`shift_pattern`), closed on the country's public holidays and on Sundays in Germany; status codes `COMPLETED`, `SHORT`, `CANCELLED`. HR: Turkish Labour Law rules do not apply; annual leave follows each country's statutory minimum stored with its legal basis in `leave_policy` (DE 20, FR 25, UK 28 incl. 8 bank holidays, NL 20, ES 22 working days; US no statutory minimum, company policy 15), pro rata per calendar year; annual gross salaries in local currency with yearly bands per position × country × year, a company-wide January raise (3.5% by default) and a USD column. The dirty copy's International error types are adapted to both scenarios; decimal errors now only hit money columns. E-commerce ship dates follow the shipping warehouse's country (France and Spain ship from the Netherlands). The Türkiye region gives exactly the same data for the same seed.

## 0.4.0 · 15 Aralık 2026 (veri bölgesi: International e-ticaret)

**Türkiye bölgesi değişmedi:** aynı tohumla 0.3.0 ile bayt bayt aynı veri (temiz, kirli, cevap anahtarı, CSV, JSON, SQL; testte anlık görüntüyle denetlenir). Bölgesi olmayan eski tarifler Türkiye sayılır. `tarif.json` ve veri sözlüğüne "Veri bölgesi" satırı eklendi; `surum` alanı 0.4.0.

- **Veri bölgesi ayarı:** formda "Veri bölgesi: Türkiye / International"; tarif dosyasına (`bolge`), MCP'ye (`bolge: "intl"`) ve dışa aktarıma girer. Türkçe arayüzün varsayılanı Türkiye, İngilizce arayüzün varsayılanı International (İngilizce sütun adlarıyla); kullanıcı seçtiyse dil düğmesi değiştirmez.
- **International e-ticaret:** kurgusal Brightfield Home & Living; ABD, Birleşik Krallık, Almanya, Fransa, İspanya, Hollanda. Yeni tablolar `ulke` (country: para birimi, yerel tarih ve sayı biçimi, iade süresi) ve `doviz_kuru` (exchange_rate: aylık sabit kur, kurgusal). Her işlem kaydında ülke ve para birimi; yerel tutar + USD sütunu (yerel × siparişin ayının kuru, sente yuvarlanır). Ad ve soyad ülkenin dilindeki ayrı havuzlardan, şehirler gerçek, tatiller ülkeye göre, kargo yurt içi, iade süresi AB/BK 14 gün, ABD 30 gün. Sabit listeler İngilizce. Ulusal kimlik numarası üretilmez; müşteri numarası şirketin numarasıdır.
- **International kirli sürüm:** aksanlı harf bozulması, şehir adı varyantı, gün/ay sırası karışması (MM/DD ↔ DD/MM, ABD'de 12 saat), ondalık virgül/nokta karışması, para birimi karışması; Türkiye'ye özgü türler (bozuk Türkçe karakter, il yazımı, Türkçe tarih ve sayı biçimi) yok. Cevap anahtarının notu kullanılan biçimi ve ülkeyi yazar.
- **Kalan:** depo ve İK için International (bölge seçimi bu senaryolarda kapalı; DURUM.md).
- Excel'de kur sütunu dört ondalık biçimle; SQL'de `DECIMAL(12,4)`.

**English.** New data region setting. International (e-commerce only for now) generates a dataset for a fictional company selling in six countries: country and currency on every transaction row, local amounts plus a USD reporting column computed from a fixed monthly exchange rate table, country-specific names, cities, holidays, shipping and return windows, English fixed values, and dirty-copy errors adapted to it (accent damage, city name variants, mixed day/month order, mixed decimal comma/point, mixed currencies). The Türkiye region produces exactly the same data as 0.3.0 for the same seed.

## 0.3.0 · 14 Aralık 2026 (çok gözlü taramadan kalan maddeler)

Aynı tohum 0.2.0'dan farklı veri verir (ad havuzu, ürün adı ve desisi, müşteri doğum yılı, İK yaş ve yönetici ataması, depo adet dağılımı, sipariş numarası, vardiya planı ve Küçük boyutun hacmi, kirli sürümde yetim anahtarlar); `tarif.json` içindeki `surum` alanı bunu gösterir. 0.2.0 sitede birkaç saat yayında kaldığı için aynı sürüm numarasıyla farklı veri verilmesin diye sürüm yükseltildi.

> **Kırıcı değişiklik (İngilizce paket dosya adları).** Sütun adları İngilizce seçildiğinde dosya ve klasör adları da İngilizce: `synthetic-ecommerce-2026.zip`, `recipe.json`, `clean/`, `dirty/`, `error_key.csv`, `ecommerce.xlsx` / `warehouse.xlsx` / `hr.xlsx`, `*_raw.sql` (tablolar `*_raw`). Türkçe paket değişmedi. "Tarif yükle" her iki adla kaydedilmiş tarifi okur.
>
> **Breaking change (English package file names).** With English column names, file and folder names are English too: `synthetic-ecommerce-2026.zip`, `recipe.json`, `clean/`, `dirty/`, `error_key.csv`, `ecommerce.xlsx` / `warehouse.xlsx` / `hr.xlsx`, `*_raw.sql` (tables `*_raw`). The Turkish package is unchanged.

### Karar 1 (14 Aralık): vardiya hacme bağlı, Küçük depo 2×

- **Vardiya hacme göre açılır.** Sabah her zaman açık. Bir depo-vardiyanın ortalama günlük hacmi bir toplayıcının vardiyalık kapasitesinin (saatlik verim × 7,5 net saat) %38'inin altındaysa o vardiya açılmaz; hacmi aynı deponun açık vardiyalarına payları oranında kayar. Açılmayan vardiyanın `verim_hedefi` satırı, kadrosu ve `personel_vardiya` kaydı yok; kadro açık vardiyaların hacminden çıkar. Varsayılan ayarla Küçük ve Orta'da Tuzla ve Gebze iki vardiya (sabah, akşam), Sincan ve Kemalpaşa yalnız sabah; Büyük'te Tuzla üç, diğerleri iki vardiya. Eskiden her depoda üç vardiya ve her vardiyada en az bir toplayıcı vardı; Kemalpaşa gece vardiyasına günde 41 satır düşüyordu.
- **Küçük depo 40.000 → 80.000 toplama satırı** (dönem 1 ay kalır; günde ~2.580 satır, Orta'nın ~2.720'sinin altında). Orta ve Büyük değişmedi; tarayıcı sınırı (1 milyon toplama satırı) ve MCP sınırı aynı.
- **Kadro doluluğu hedefli.** Doğrulama'da "Kadro doluluğu" artık oran: vardiyaya çağrılan toplayıcıların net saatinde yapılan satır, tam dolu bir toplayıcıya (verimin %85'i, yapılan satırların vardiya karmasıyla ağırlıklı) göre. Hedef %70, aralık %55-85. Varsayılan ayarla Küçük %64, Orta %63, Büyük %66; sapma uyarısı çıkmaz. Eskiden Küçük'te %20'ydi. Saatlik toplama hedefi de sabit vardiya payları yerine yapılan satırların vardiya karmasıyla ağırlıklandırılır.
- **Eşik neden %38 (karardaki %50 yerine).** Gebze (hacim payı %22) ile Sincan (%20) çok yakın: Küçük'te Gebze'nin akşamına ~248, Sincan'ınkine ~226 satır/gün düşer. %50 eşik (319 satır) Gebze'yi de tek vardiyaya indiriyordu; Gebze'yi iki vardiyada tutmak için ya Küçük ~2,7 kat büyümeliydi (Orta'dan daha yoğun olurdu) ya da eşik inmeliydi. 2 kat korundu, eşik %38 seçildi.
- Sözlükte vardiya açma kuralı yazılı (gerçekçilik kuralları; `verim_hedefi.vardiya`, `personel.vardiya` açıklamaları). Sorgu Haritası örnek sorgusu yine 4 aktif depo döndürür.

### Çok gözlü taramadan kalan maddeler

- **Veri gerçekçiliği.** Ad havuzu 135 kadın, 130 erkek adı ve 202 soyad: aynı ad soyadı taşıyan müşteri payı %64'ten ~%13'e indi (S60). Ürün adı katalogda benzersiz (S61); desi ürün türüne göre, ör. halı 10-30, bornoz 2-4 (S62); müşteri kayıt olduğunda en az 18 yaşında (S63); "Ölçü/beden uymadı" ile "Ölçü uymadı" tek neden oldu (S24).
- **İK.** Ayrılan yöneticinin ekibi her durumda yeniden atanır; aktif çalışan ayrılmış kişiye bağlı kalmaz (S25). Aktif çalışan dönem sonunda 65 yaşını geçmez (S26). Üç yeni kontrol: İK'da "Aktif çalışanın yöneticisi ayrılmış", e-ticarette "Müşteri kayıt olduğunda 18 yaşından küçük" ve "Aynı ürün adı birden çok üründe".
- **Depo.** Toplama adedi 2-12 arasında azalarak dağılır (2 adet en sık; eskiden düzdü) ve görev süresi kalibrasyonu bu dağılımdan hesaplanır (S64). Sipariş numarası e-ticaretle aynı biçimde: `SP2026-0000001` (S65); senaryolar ayrı üretildiği için numaralar birbirine bağlanmaz (sözlükte yazılı). Sorgu Haritası örnek sorgusu yine 4 aktif depo döndürür.
- **Kirli sürüm.** Yetim kayıt anahtarı hedef tablodaki en büyük anahtarın biraz üstü (ör. 2.639 müşteride 2.682), depo kodunda gerçek koda benzeyen bir kod; eskiden 9 haneli sayıydı ve uzunluğundan fark ediliyordu (S54).
- **Veri sözlüğü.** Her sütunun iki dilde açıklaması var: birim, alabileceği değerler ve anlamları (eskiden 65 sütunun 58'i boştu) (S45).
- **Ekran.** Onay kutuları 18 px, satırları en az 32 px, telefonda 44 px (S48). İlişki şemasında "Sığdır" düğmesi; şema kutudan genişse ipucu çıkar, kutu klavyeyle kaydırılır (S50). Zip hazırlanırken yüzde görünür (S66). Ayarlar bu tarayıcıda saklanır, sayfa yenilenince geri gelir; "Varsayılanlara dön" düğmesi var; saklanan ayar bozuksa sayfa varsayılanla açılır ve bunu söyler (S67).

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
