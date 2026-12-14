// Sentetik Veri Atölyesi: arayüz ve paket metinleri (TR/EN).
const D = {
  tr: {
    brand: 'Sentetik Veri Atölyesi',
    lead: 'Türkiye\'ye uygun, tabloları birbiriyle tutarlı sentetik veri setleri üret: e-ticaret, depo operasyonu ya da İK. İstersen yanına bilerek kirletilmiş bir sürüm ve hangi hücrede hangi hatanın olduğunu söyleyen cevap anahtarı da gelir. Her şey tarayıcında üretilir; aynı tohum her zaman aynı veriyi verir.',
    'ay.senaryo': 'Senaryo', 'ay.boyut': 'Boyut', 'ay.donem': 'Dönem', 'ay.bas': 'Başlangıç', 'ay.bit': 'Bitiş', 'ay.tohum': 'Tohum', 'ay.yeniTohum': 'Yeni tohum', 'ay.mevsim': 'Mevsimsellik',
    'ay.kirlilik': 'Kirli sürüm', 'ay.turler': 'Hata türleri', 'ay.dil': 'Sütun adları', 'ay.bicim': 'Biçimler', 'ay.diyalekt': 'SQL diyalekti', 'ay.ozel': 'Senaryo ayarları', 'ay.ozelSayi': 'Özel',
    'boyut.kucuk': 'Küçük', 'boyut.orta': 'Orta', 'boyut.buyuk': 'Büyük', 'boyut.ozel': 'Özel',
    'mevsim.0': 'Yok', 'mevsim.1': 'Normal', 'mevsim.1.5': 'Güçlü',
    'kir.yok': 'Yok', 'kir.hafif': 'Hafif', 'kir.orta': 'Orta', 'kir.agir': 'Ağır',
    'dil.tr': 'Türkçe', 'dil.en': 'İngilizce',
    'd.tsql': 'SQL Server', 'd.postgres': 'PostgreSQL', 'd.mysql': 'MySQL', 'd.oracle': 'Oracle', 'd.bigquery': 'BigQuery', 'd.sqlite': 'SQLite',
    'btn.uret': 'Veriyi üret', 'btn.indir': 'Zip olarak indir', 'btn.tarifKaydet': 'Tarifi kaydet', 'btn.tarifYukle': 'Tarif yükle', 'btn.iptal': 'Vazgeç',
    'sum.ok': '{tablo} tablo, {satir} satır üretildi.', 'sum.kirli': 'Kirli sürümde {n} hata var; hepsi cevap anahtarında.', 'sum.temiz': 'Bütünlük kontrollerinin hepsi geçti.', 'sum.ihlal': '{n} bütünlük kontrolü geçmedi.',
    'sum.sure': '{ms} ms · tohum {tohum}', 'busy': 'Üretiliyor… %{p}', 'paketleniyor': 'Paketleniyor…', 'paketleniyorP': 'Paketleniyor… %{p}', 'btn.varsayilan': 'Varsayılanlara dön', 'ayarGeri': 'Son ayarların geri yüklendi.', 'ayarGeriYok': 'Kaydedilen ayarlar okunamadı; varsayılan ayarlarla açıldı.', 'er.sigdir': 'Sığdır', 'er.ipucu': 'Şema kutudan geniş: yana kaydır ya da Sığdır\'a bas.', 'er.kutu': 'İlişki şeması', 'indirildi': 'İndirildi: {ad} ({boyut})',
    'tab.onizleme': 'Önizleme', 'tab.iliski': 'İlişkiler', 'tab.egilim': 'Eğilim', 'tab.dogrulama': 'Doğrulama', 'tab.anahtar': 'Cevap anahtarı', 'tab.sozluk': 'Veri sözlüğü',
    'on.tablo': 'Tablo', 'on.temiz': 'Temiz', 'on.kirli': 'Kirli', 'on.ilk': 'İlk {n} satır · toplam {t}', 'on.kirliIpucu': 'Sarı hücreler kirletildi; temiz değeri görmek için hücreye tıkla ya da Tab ile üzerine gel.',
    'eg.baslik': 'Aylık {olcu}', 'eg.not': 'Çizgi, takvim çarpanlarının etkisini gösterir: Kasım-Aralık zirvesi, Ocak düşüşü, bayram haftaları.',
    'dg.olcu': 'Ölçü', 'dg.hedef': 'Hedef', 'dg.gercek': 'Gerçekleşen', 'dg.kontrol': 'Bütünlük kontrolü', 'dg.ihlal': 'İhlal', 'dg.tamam': 'tutuyor', 'dg.bak': 'sapma', 'dg.acik': 'Temiz sürümde yapılan kontroller. Kirli sürüm bilerek bu kuralları bozar.',
    'an.filtre': 'Hata türü', 'an.hepsi': 'Hepsi', 'an.satir': 'Satır', 'an.tablo': 'Tablo', 'an.sutun': 'Sütun', 'an.temiz': 'Temiz değer', 'an.kirli': 'Kirli değer', 'an.not': 'Not', 'an.ilk': 'İlk {n} kayıt gösteriliyor · toplam {t}', 'an.yok': 'Kirli sürüm üretilmedi. "Kirli sürüm" ayarını Hafif, Orta ya da Ağır yap.',
    'an.kullan': 'Alıştırma: kirli CSV\'yi temizle, sonra cevap anahtarıyla karşılaştır. Anahtardaki her hücre temiz değerine döndüğünde ve kopya satırlar silindiğinde veri temiz sürümle birebir aynı olur.',
    'err.donem': 'Başlangıç bitişten sonra olamaz.', 'err.donemYil': 'Bayram tarihleri yalnız 2020-2027 için tanımlı; dönem bu aralıkta olmalı.', 'err.tooLarge': 'Bu ayarlarla tarayıcı sınırı aşılıyor (en çok 1,2 milyon satır). Boyutu küçült ya da MCP sunucusunu kullan.', 'err.tarif': 'Tarif dosyası okunamadı.',
    'foot.gizlilik': 'Gizlilik: veri tarayıcında üretilir, hiçbir yere gönderilmez; çerez ve analitik yok. Adlar sık kullanılan adlardan rastgele birleştirilir; gerçek bir kişiyle eşleşme tesadüftür. T.C. kimlik ve telefon numarası üretilmez, e-postalar yalnız .test alan adındadır.',
    'foot.mcp': 'Claude ile kullan (MCP)', sonucaGit: 'Örnek hazır: {ozet} Sonuca git ↓', 'foot.kaynak': 'Kaynak kod', lang: 'English',
    'pk.uretildi': 'Sentetik Veri Atölyesi {surum} ile üretildi.',
    'pk.sentetik': 'Bu veri tamamen sentetiktir; gerçek kişi, müşteri ya da şirket kaydı içermez. Adlar sık kullanılan ad ve soyadlardan rastgele birleştirilir; gerçek bir kişiyle eşleşmesi tesadüftür. T.C. kimlik ve telefon numarası yoktur; e-postalar .test alan adındadır (gerçek adres değildir). Şirket (Yıldız Ev & Yaşam), kargo firmaları ve depolar kurgusaldır.',
    'pk.tarif': 'Tarif', 'pk.tekrar': 'Aynı tarif ve tohumla aynı veri bayt bayt yeniden üretilir: `tarif.json` dosyasını Sentetik Veri Atölyesi\'ne yükle.',
    'pk.dosyalar': 'Dosyalar', 'pk.temizAcik': 'temiz sürüm; bütün anahtarlar ve tarih sıraları tutarlı', 'pk.kirliAcik': 'bilerek kirletilmiş sürüm (yinelenen kayıt, bozuk karakter, karışık biçim, eksik ve aykırı değer, yetim kayıt…)', 'pk.anahtarAcik': 'her hatanın satır numarası, sütunu, temiz ve kirli değeri',
    'pk.sqlAcik': 'Temiz betik tabloları anahtar kısıtlarıyla kurar; kirli betik "_ham" tablolara her sütunu metin olarak yükler (gerçek hayattaki aktarım tablosu gibi).',
    'pk.csvAcik': 'CSV: UTF-8 (BOM), noktalı virgül ayraç, ondalık virgül; Türkçe Excel\'de çift tıklayınca doğru sütunlara bölünür. Tarihler YYYY-AA-GG.',
    'pk.xlsxBuyuk': 'Excel dosyası üretilmedi: satır ya da hücre sayısı Excel sınırını aşıyor. CSV ya da SQL kullan.',
    'pk.tablolar': 'Tablolar', 'pk.satir': 'satır', 'pk.sutun': 'Sütun', 'pk.tur': 'Tür', 'pk.anahtar': 'Anahtar', 'pk.aciklama': 'Açıklama', 'pk.sonra': '(her zaman {c} ile aynı ya da sonra)', 'pk.adet': 'Adet',
    'pk.gercekcilik': 'Gerçekçilik kuralları', 'pk.takvim': 'Ramazan ve Kurban bayramı tarihleri {y1}-{y2} için Diyanet takviminden; resmî tatiller (1 Ocak, 23 Nisan, 1 Mayıs, 19 Mayıs, 15 Temmuz, 30 Ağustos, 29 Ekim) iş günü sayılmaz.', 'pk.nufus': 'Müşteri ve çalışan illeri nüfusa göre ağırlıklandırılır ({k}).',
    'pk.dogrulama': 'Doğrulama', 'pk.kirlilik': 'Kirli sürüm', 'pk.kirlilikAcik': 'Temiz sürümdeki hücrelerin bir kısmına tek bir hata eklendi; satır düzeyinde kopyalar araya karıştırıldı.', 'pk.anahtarKullan': 'Anahtarı uygulamak: her satırdaki hücreyi `{temiz}` değerine döndür; `{sutun}` boş olan satırlar (tam ya da yakın kopya) silinir. Sonuç temiz sürümle birebir aynıdır.',
    'pk.lisans': 'Lisans', 'pk.lisansAcik': 'Üretilen veri, üreten kişiye aittir; dilediğin gibi kullanabilirsin. Aracın kendisi PolyForm Shield 1.0.0 lisanslıdır.',
    'pk.csvAcikEn': 'CSV: UTF-8 (BOM), virgül ayraç, ondalık nokta. Tarihler YYYY-AA-GG.', 'pk.nufusKaynak': 'TÜİK ADNKS 2023 il nüfusları',
    'pk.sinirda': 'Hata sayısı {n} sınırında durdu: seçilen düzey bu boyutta tamamen uygulanmadı ve hatalar ilk tablolarda yoğun. Bütün hatalar yine anahtardadır.',
    'v.bicim': 'Tarif dosyasının biçimi tanınmadı.', 'v.senaryo': 'Bilinmeyen senaryo: {deger}.', 'v.boyutMin': 'Özel boyut en az 10 olan bir tam sayı olmalı ({ana}).',
    'v.boyutMax': 'Özel boyut tarayıcıda en çok {max} olabilir ({ana}). Daha büyük veri için MCP sunucusunu kullan.', 'v.tarih': '{alan} geçerli bir tarih olmalı.',
    'v.tohum': 'Tohum 0 ile 2.147.483.646 arasında bir tam sayı olmalı.', 'v.mevsim': 'Mevsimsellik Yok, Normal ya da Güçlü (0, 1, 1,5) olmalı.', 'v.ayar': '{ad}: {min} ile {max} arasında bir sayı gir.',
    'v.kirlilik': 'Kirli sürüm düzeyi Yok, Hafif, Orta ya da Ağır olmalı.', 'v.tur': 'Bilinmeyen hata türü: {deger}.', 'v.turBos': 'En az bir hata türü seç ya da Kirli sürüm ayarını Yok yap.',
    'v.bicimBos': 'İndirmek için en az bir biçim seç (CSV, Excel, SQL ya da JSON).', 'v.diyBos': 'SQL için en az bir diyalekt seç ya da SQL işaretini kaldır.', 'err.tarifSorun': 'Tarif yüklenmedi: {liste}',
    'bayat': 'Ayarlar değişti: aşağıdaki sonuç önceki ayarlarla üretildi. İndirmek için yeniden üret.', 'btn.yeniden': 'Yeniden üret', 'tarifKaydedildi': 'Tarif kaydedildi: {ad}',
    'sum.sapma1': 'Bir hedef toleransın dışında (Doğrulama sekmesi).', 'sum.sapmaN': '{n} hedef toleransın dışında (Doğrulama sekmesi).', 'sum.sinirda': 'Hata sayısı {n} sınırında durdu; seçilen düzey bu boyutta tamamen uygulanmadı.',
    'dg.tolerans': 'Tolerans', 'on.satirNo': 'Satır', 'on.satirNoAcik': 'CSV dosyasındaki satır numarası (1. satır başlık)', 'on.surum': 'Sürüm',
    'on.kirliBilgi': 'Satır {satir} · {sutun} · {tur} · Temiz değer: {temiz}', 'on.kopyaBilgi': 'Satır {satir} · {tur} · {not}', 'on.temizDeger': 'temiz değer',
    'eg.not.depo': 'Çizgi, toplama hacminin bir gün önceki e-ticaret talebini izlediğini gösterir: Kasım-Aralık zirvesi, Ocak düşüşü, bayram günleri düşük.', 'eg.not.ik': 'İzin başlangıçları yaz aylarında ve bayram öncesinde yoğunlaşır; dönem başındaki ve sonundaki aylar daha düşük olabilir.', 'eg.notDuz': 'Mevsimsellik kapalı: çizgi yalnız büyümeyi ve rastgele dalgalanmayı gösterir.',
    'sql.diyalekt': 'Diyalekt: {d}', 'sql.ham': 'kirli (ham) sürüm: tüm sütunlar metin, anahtar kısıtı yok', 'sql.bigquery': 'Tablolar varsayılan veri kümesine oluşturulur (bq --dataset_id ya da sorgu ayarlarından seçin).', 'sql.satir': '{n} satır', 'sql.fk': 'Yabancı anahtarlar veri yüklendikten sonra eklenir (kendine başvuran tablolar için)',
    'kt.pk': '{tablo}: birincil anahtar benzersiz', 'kt.fk': '{tablo}.{sutun} → {ftablo}.{fsutun}: yetim kayıt yok', 'kt.bos': '{tablo}.{sutun}: boş değer yok',
    'not.eksikNull': 'Boş hücre (SQL ve JSON\'da NULL)', 'not.eksikBos': 'Boş metin (JSON\'da "")', 'not.eksikMetin': 'Eksik değer yerine "{v}" yazılmış', 'not.yetim': '{tablo}.{sutun} içinde yok', 'not.tarihMantik': '{a} < {b}', 'not.kopya': 'asıl satır {n}',
    'v.donemKisa.eticaret': 'E-ticaret için dönem en az 1 ay olmalı (teslim ve 14 günlük iade süresi sığsın); bitiş en erken {enAz}.', 'v.donemKisa.depo': 'Depo için dönem en az 1 hafta olmalı (haftanın her günü görünsün); bitiş en erken {enAz}.', 'v.donemKisa.ik': 'İK için dönem en az 3 ay olmalı (izin, devamsızlık ve devir oranı anlamlı olsun); bitiş en erken {enAz}.',
    'err.donemKisa': 'Dönem bu senaryo için çok kısa.', 'ay.bitIpucu': 'Bitiş, verinin çekildiği gün sayılır: sipariş, teslim ve iade durumları bu güne göre kurulur. Gelecek bir tarih seçilebilir; veri o gün çekilmiş gibi olur.',
    'ay.tohumIpucu': 'Aynı tohum ve aynı ayarlar her zaman aynı veriyi verir; başka bir örnek için tohumu değiştir.', 'ay.kirIpucu': 'Her uygun sütun ve hata türü için satırların yaklaşık {h} (Hafif), {o} (Orta) ya da {a} (Ağır) kadarı bozulur; ayrıca satırların {kh} / {ko} / {ka} kadarı kopya olarak eklenir.',
    'ay.donemDepo': 'Depoda varsayılan dönem boyuta bağlıdır: Küçük 1 ay, Orta 3 ay, Büyük 6 ay.',
    'eg.baslikGun': 'Günlük {olcu}', 'eg.notGun': 'Dönem kısa olduğu için çizgi günlüktür: aylık mevsimsellik yerine haftanın günü, pazar ve bayram etkisi görünür.', 'eg.tablo': 'Değerleri tablo olarak göster', 'eg.donem': 'Dönem',
    'pk.olcek': 'Beklenen hata sayısı {n} sınırını aştığı için oranlar her tabloda aynı katsayıyla ölçeklendi (katsayı {k}); hatalar tablolara seçilen düzeydeki gibi orantılı dağılır.', 'sum.olcek': 'Hata oranları {n} sınırına sığsın diye her tabloda aynı katsayıyla ({k}) ölçeklendi.',
    'not.bosluk': 'Başta, sonda ya da arada fazladan boşluk', 'not.buyukKucuk': 'Yalnız harf büyüklüğü değişti', 'not.karakter': 'UTF-8 metin Windows-1252 gibi okunmuş', 'not.ilYazim': 'Türkçe harf düşmüş ya da bir harf eksik/fazla', 'not.tarihBicimi': 'YYYY-AA-GG yerine başka biçim', 'not.sayiMetin': 'Sayı, ayırıcı ya da para birimiyle metin olarak yazılmış', 'not.aykiri': 'Olağan aralığın çok dışında'
  },
  en: {
    brand: 'Synthetic Data Workshop',
    lead: 'Generate synthetic datasets for Turkey whose tables are consistent with each other: e-commerce, warehouse operations or HR. Optionally add a deliberately dirty copy and an answer key that tells which error sits in which cell. Everything is generated in your browser; the same seed always gives the same data.',
    'ay.senaryo': 'Scenario', 'ay.boyut': 'Size', 'ay.donem': 'Period', 'ay.bas': 'Start', 'ay.bit': 'End', 'ay.tohum': 'Seed', 'ay.yeniTohum': 'New seed', 'ay.mevsim': 'Seasonality',
    'ay.kirlilik': 'Dirty copy', 'ay.turler': 'Error types', 'ay.dil': 'Column names', 'ay.bicim': 'Formats', 'ay.diyalekt': 'SQL dialect', 'ay.ozel': 'Scenario settings', 'ay.ozelSayi': 'Custom',
    'boyut.kucuk': 'Small', 'boyut.orta': 'Medium', 'boyut.buyuk': 'Large', 'boyut.ozel': 'Custom',
    'mevsim.0': 'None', 'mevsim.1': 'Normal', 'mevsim.1.5': 'Strong',
    'kir.yok': 'None', 'kir.hafif': 'Light', 'kir.orta': 'Medium', 'kir.agir': 'Heavy',
    'dil.tr': 'Turkish', 'dil.en': 'English',
    'd.tsql': 'SQL Server', 'd.postgres': 'PostgreSQL', 'd.mysql': 'MySQL', 'd.oracle': 'Oracle', 'd.bigquery': 'BigQuery', 'd.sqlite': 'SQLite',
    'btn.uret': 'Generate data', 'btn.indir': 'Download as zip', 'btn.tarifKaydet': 'Save recipe', 'btn.tarifYukle': 'Load recipe', 'btn.iptal': 'Cancel',
    'sum.ok': '{tablo} tables, {satir} rows generated.', 'sum.kirli': 'The dirty copy has {n} errors, all listed in the answer key.', 'sum.temiz': 'All integrity checks passed.', 'sum.ihlal': '{n} integrity checks failed.',
    'sum.sure': '{ms} ms · seed {tohum}', 'busy': 'Generating… {p}%', 'paketleniyor': 'Packing…', 'paketleniyorP': 'Packing… {p}%', 'btn.varsayilan': 'Reset to defaults', 'ayarGeri': 'Your last settings were restored.', 'ayarGeriYok': 'The saved settings could not be read; opened with the default settings.', 'er.sigdir': 'Fit to width', 'er.ipucu': 'The diagram is wider than the box: scroll sideways or press Fit to width.', 'er.kutu': 'Relationship diagram', 'indirildi': 'Downloaded: {ad} ({boyut})',
    'tab.onizleme': 'Preview', 'tab.iliski': 'Relationships', 'tab.egilim': 'Trend', 'tab.dogrulama': 'Validation', 'tab.anahtar': 'Answer key', 'tab.sozluk': 'Data dictionary',
    'on.tablo': 'Table', 'on.temiz': 'Clean', 'on.kirli': 'Dirty', 'on.ilk': 'First {n} rows · total {t}', 'on.kirliIpucu': 'Yellow cells were made dirty; click a cell or move to it with Tab to see the clean value.',
    'eg.baslik': 'Monthly {olcu}', 'eg.not': 'The line shows the calendar multipliers: November-December peak, January dip, holiday weeks.',
    'dg.olcu': 'Measure', 'dg.hedef': 'Target', 'dg.gercek': 'Actual', 'dg.kontrol': 'Integrity check', 'dg.ihlal': 'Violations', 'dg.tamam': 'on target', 'dg.bak': 'off target', 'dg.acik': 'Checks run on the clean copy. The dirty copy breaks these rules on purpose.',
    'an.filtre': 'Error type', 'an.hepsi': 'All', 'an.satir': 'Row', 'an.tablo': 'Table', 'an.sutun': 'Column', 'an.temiz': 'Clean value', 'an.kirli': 'Dirty value', 'an.not': 'Note', 'an.ilk': 'Showing the first {n} entries · total {t}', 'an.yok': 'No dirty copy was generated. Set "Dirty copy" to Light, Medium or Heavy.',
    'an.kullan': 'Exercise: clean the dirty CSV, then compare with the answer key. When every cell in the key is back to its clean value and copies are removed, the data equals the clean copy exactly.',
    'err.donem': 'Start cannot be after end.', 'err.donemYil': 'Holiday dates are defined for 2020-2027 only; keep the period in that range.', 'err.tooLarge': 'These settings exceed the browser limit (1.2 million rows). Reduce the size or use the MCP server.', 'err.tarif': 'The recipe file could not be read.',
    'foot.gizlilik': 'Privacy: data is generated in your browser and sent nowhere; no cookies or analytics. Names are random combinations of common names; any match with a real person is coincidental. No national ID or phone numbers; emails use the .test domain only.',
    'foot.mcp': 'Use with Claude (MCP)', sonucaGit: 'Sample ready: {ozet} Go to results ↓', 'foot.kaynak': 'Source code', lang: 'Türkçe',
    'pk.uretildi': 'Generated by Synthetic Data Workshop {surum}.',
    'pk.sentetik': 'This data is fully synthetic and contains no real person, customer or company records. Names are random combinations of common Turkish names; any match with a real person is coincidental. There are no national ID or phone numbers; emails use the .test domain (not real addresses). The company (Yıldız Ev & Yaşam), carriers and warehouses are fictional.',
    'pk.tarif': 'Recipe', 'pk.tekrar': 'The same recipe and seed regenerate the same data byte for byte: load `tarif.json` into the Synthetic Data Workshop.',
    'pk.dosyalar': 'Files', 'pk.temizAcik': 'clean copy; all keys and date orders are consistent', 'pk.kirliAcik': 'deliberately dirty copy (duplicates, broken characters, mixed formats, missing and outlier values, orphans…)', 'pk.anahtarAcik': 'row number, column, clean and dirty value of every error',
    'pk.sqlAcik': 'The clean script creates tables with key constraints; the dirty script loads "_raw" (staging) tables with every column as text.',
    'pk.csvAcik': 'CSV: UTF-8 (BOM), semicolon separator, decimal comma; opens in the right columns in Turkish Excel. Dates are YYYY-MM-DD.',
    'pk.xlsxBuyuk': 'No Excel file: the row or cell count exceeds the Excel limit. Use CSV or SQL.',
    'pk.tablolar': 'Tables', 'pk.satir': 'rows', 'pk.sutun': 'Column', 'pk.tur': 'Type', 'pk.anahtar': 'Key', 'pk.aciklama': 'Description', 'pk.sonra': '(always equal to or after {c})', 'pk.adet': 'Count',
    'pk.gercekcilik': 'Realism rules', 'pk.takvim': 'Ramadan and Sacrifice holiday dates for {y1}-{y2} come from the Diyanet calendar; public holidays (1 Jan, 23 Apr, 1 May, 19 May, 15 Jul, 30 Aug, 29 Oct) are not working days.', 'pk.nufus': 'Customer and employee provinces are weighted by population ({k}).',
    'pk.dogrulama': 'Validation', 'pk.kirlilik': 'Dirty copy', 'pk.kirlilikAcik': 'A single error was added to some cells of the clean copy; row-level copies were mixed in.', 'pk.anahtarKullan': 'Applying the key: set each listed cell back to `{temiz}`; rows with an empty `{sutun}` (exact or near copies) are removed. The result equals the clean copy exactly.',
    'pk.lisans': 'Licence', 'pk.lisansAcik': 'Generated data belongs to whoever generates it; use it as you like. The tool itself is licensed under PolyForm Shield 1.0.0.',
    'pk.csvAcikEn': 'CSV: UTF-8 (BOM), comma separator, decimal point. Dates are YYYY-MM-DD.', 'pk.nufusKaynak': 'TurkStat ABPRS 2023 provincial populations',
    'pk.sinirda': 'The error count stopped at the {n} limit: the chosen level was not fully applied at this size and errors are concentrated in the first tables. Every error is still in the key.',
    'v.bicim': 'The recipe file format was not recognised.', 'v.senaryo': 'Unknown scenario: {deger}.', 'v.boyutMin': 'Custom size must be a whole number of at least 10 ({ana}).',
    'v.boyutMax': 'Custom size can be at most {max} in the browser ({ana}). Use the MCP server for larger data.', 'v.tarih': '{alan} must be a valid date.',
    'v.tohum': 'Seed must be a whole number from 0 to 2,147,483,646.', 'v.mevsim': 'Seasonality must be None, Normal or Strong (0, 1, 1.5).', 'v.ayar': '{ad}: enter a number from {min} to {max}.',
    'v.kirlilik': 'Dirty copy level must be None, Light, Medium or Heavy.', 'v.tur': 'Unknown error type: {deger}.', 'v.turBos': 'Select at least one error type or set Dirty copy to None.',
    'v.bicimBos': 'Select at least one format to download (CSV, Excel, SQL or JSON).', 'v.diyBos': 'Select at least one SQL dialect or untick SQL.', 'err.tarifSorun': 'The recipe was not loaded: {liste}',
    'bayat': 'Settings changed: the result below was generated with the previous settings. Generate again to download.', 'btn.yeniden': 'Generate again', 'tarifKaydedildi': 'Recipe saved: {ad}',
    'sum.sapma1': 'One target is outside tolerance (Validation tab).', 'sum.sapmaN': '{n} targets are outside tolerance (Validation tab).', 'sum.sinirda': 'The error count stopped at the {n} limit; the chosen level was not fully applied at this size.',
    'dg.tolerans': 'Tolerance', 'on.satirNo': 'Row', 'on.satirNoAcik': 'Line number in the CSV file (line 1 is the header)', 'on.surum': 'Copy',
    'on.kirliBilgi': 'Row {satir} · {sutun} · {tur} · Clean value: {temiz}', 'on.kopyaBilgi': 'Row {satir} · {tur} · {not}', 'on.temizDeger': 'clean value',
    'eg.not.depo': 'The line shows pick volume following the previous day\'s e-commerce demand: November-December peak, January dip, low holiday days.', 'eg.not.ik': 'Leave starts cluster in summer and before religious holidays; the first and last months of the period can be lower.', 'eg.notDuz': 'Seasonality is off: the line shows only growth and random variation.',
    'sql.diyalekt': 'Dialect: {d}', 'sql.ham': 'dirty (staging) copy: every column is text, no key constraints', 'sql.bigquery': 'Tables are created in the default dataset (choose it with bq --dataset_id or in the query settings).', 'sql.satir': '{n} rows', 'sql.fk': 'Foreign keys are added after the data is loaded (for self-referencing tables)',
    'kt.pk': '{tablo}: unique primary key', 'kt.fk': '{tablo}.{sutun} → {ftablo}.{fsutun}: no orphans', 'kt.bos': '{tablo}.{sutun}: no empty values',
    'not.eksikNull': 'Empty cell (NULL in SQL and JSON)', 'not.eksikBos': 'Empty string ("" in JSON)', 'not.eksikMetin': 'Missing value written as "{v}"', 'not.yetim': 'not found in {tablo}.{sutun}', 'not.tarihMantik': '{a} < {b}', 'not.kopya': 'original row {n}',
    'v.donemKisa.eticaret': 'For e-commerce the period must be at least 1 month (to fit delivery and the 14-day return window); earliest end {enAz}.', 'v.donemKisa.depo': 'For the warehouse the period must be at least 1 week (so every weekday appears); earliest end {enAz}.', 'v.donemKisa.ik': 'For HR the period must be at least 3 months (so leave, absence and turnover mean something); earliest end {enAz}.',
    'err.donemKisa': 'The period is too short for this scenario.', 'ay.bitIpucu': 'The end date counts as the day the data was extracted: order, delivery and return statuses are set as of that day. A future date is allowed; the data then looks as if extracted on that day.',
    'ay.tohumIpucu': 'The same seed and settings always give the same data; change the seed for another sample.', 'ay.kirIpucu': 'For each suitable column and error type about {h} (Light), {o} (Medium) or {a} (Heavy) of the rows are broken; in addition {kh} / {ko} / {ka} of the rows are added as copies.',
    'ay.donemDepo': 'For the warehouse the default period depends on the size: Small 1 month, Medium 3 months, Large 6 months.',
    'eg.baslikGun': 'Daily {olcu}', 'eg.notGun': 'The period is short, so the line is daily: instead of monthly seasonality it shows the day of the week, Sundays and holidays.', 'eg.tablo': 'Show the values as a table', 'eg.donem': 'Period',
    'pk.olcek': 'The expected error count exceeded the {n} limit, so the rates were scaled by the same factor in every table (factor {k}); errors are spread over the tables as at the chosen level.', 'sum.olcek': 'Error rates were scaled by the same factor ({k}) in every table to fit the {n} limit.',
    'not.bosluk': 'Extra whitespace at the start, end or inside', 'not.buyukKucuk': 'Only the letter case changed', 'not.karakter': 'UTF-8 text read as Windows-1252', 'not.ilYazim': 'Turkish letter dropped or a letter missing/extra', 'not.tarihBicimi': 'Another format instead of YYYY-MM-DD', 'not.sayiMetin': 'Number written as text with separators or a currency sign', 'not.aykiri': 'Far outside the usual range'
  }
};
const TUR = {
  tr: { yinelenen: 'Yinelenen kayıt', yakinKopya: 'Yakın kopya', bosluk: 'Fazladan boşluk', buyukKucuk: 'Büyük-küçük harf', karakter: 'Bozuk Türkçe karakter', ilYazim: 'İl adı yazım hatası', tarihBicimi: 'Karışık tarih biçimi', sayiMetin: 'Metin olarak sayı', eksik: 'Eksik değer', aykiri: 'Aykırı değer', yetim: 'Yetim kayıt', tarihMantik: 'Tarih sırası hatası' },
  en: { yinelenen: 'Exact duplicate', yakinKopya: 'Near duplicate', bosluk: 'Extra whitespace', buyukKucuk: 'Inconsistent case', karakter: 'Broken Turkish characters', ilYazim: 'Misspelled province', tarihBicimi: 'Mixed date format', sayiMetin: 'Number stored as text', eksik: 'Missing value', aykiri: 'Outlier', yetim: 'Orphan record', tarihMantik: 'Date order error' }
};
// Metin alanı tek dilli (string) ya da { tr, en } olabilir
export const metin = (x, lang = 'tr') => x == null ? '' : typeof x === 'string' || Array.isArray(x) ? x : (x[lang] ?? x.tr);
// Cevap anahtarındaki not (kirlet.js yapısal yazar: { kod, ... }); ad(tablo, sutun?) adları seçilen dile çevirir
export function notYaz(nk, lang = 'tr', ad = (tb, c) => c ?? tb) {
  if (!nk) return '';
  const p = nk.kod === 'yetim' ? { tablo: ad(nk.tablo), sutun: ad(nk.tablo, nk.sutun) } : nk.kod === 'tarihMantik' ? { a: ad(nk.tablo, nk.a), b: ad(nk.tablo, nk.b) } : nk;
  return t(lang, 'not.' + nk.kod, p);
}
// Bütünlük kontrolünün adı: genel kontroller (anahtar, yetim, boş) tablo ve sütun adını seçilen sütun dilinde yazar
export function kontrolAdi(k, lang = 'tr', ad = (tb, c) => c ?? tb) {
  const s = k.sablon; if (!s) return k.ad[lang] ?? k.ad.tr;
  return t(lang, 'kt.' + s.kod, { tablo: ad(s.tablo), sutun: s.sutun && ad(s.tablo, s.sutun), ftablo: s.ftablo && ad(s.ftablo), fsutun: s.fsutun && ad(s.ftablo, s.fsutun) });
}
export function t(lang, key, p = {}) { const s = (D[lang] && D[lang][key]) ?? D.tr[key] ?? key; return s.replace(/\{(\w+)\}/g, (_, k) => p[k] ?? ''); }
export const turAdi = (k, lang = 'tr') => (TUR[lang] || TUR.tr)[k] || k;
export { D as DICT, TUR as TUR_ADLARI };
