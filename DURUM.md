# Durum

Bu tablo projenin şu anki gerçek durumudur; ayrıntı `docs/` altındaki proje rehberindedir.
Her sürümde ya da doğrulamada güncellenir; `tools/durum-kontrol.mjs` CI'da tutarlılığını denetler (şablon: ysfdurak.com/sablonlar/durum).

| Alan | Değer |
|---|---|
| **Sürüm** | 0.4.0 |
| **Son doğrulama** | 2026-12-15 · 0.4.0 veri bölgesi: International e-ticaret tamam; Türkiye bölgesi 0.3.0 anlık görüntüsüyle bayt bayt aynı (16 tarif); 53 test + arayüz testi (International bloğu dahil), SQLite yükleme ve kurla USD SQL'de doğrulandı · önceki: 2026-12-14 · karar 1 uygulandı: depoda vardiya hacme bağlı (eşik %38), Küçük 80.000 satır; kadro doluluğu hedefli (%55-85), varsayılanla Küçük %64, Orta %63, Büyük %66; 45 test + arayüz testi, güvenlik taraması temiz, paketteki SQLite dosyasında Sorgu Haritası örneği 4 aktif depo, vardiya karşılaştırması Tuzla/Gebze'de iki vardiya · önceki: 2026-12-14 · çok gözlü taramadan kalan maddeler (S24-S26, S41, S45, S48, S50, S54, S60-S67) düzeltildi; 42 test + arayüz testi, güvenlik taraması temiz, inen paketler açılıp SQLite'ta Sorgu Haritası örneği denendi · önceki: 2026-12-14 · kullanıcı kararları uygulandı (depo dönemi boyuta bağlı ve kadro doluluğu, `pozisyon_bant`, en kısa dönem, 200.000 sınırında eşit ölçekleme, görünüm iyileştirmeleri); 32 test + arayüz testi (56 kontrol), güvenlik taraması temiz · önceki: 2026-12-14 · çok gözlü tarama düzeltmeleri (eski sonuç, tarif doğrulaması, İngilizce paket, İK/depo/e-ticaret veri tutarlılığı); 28 test + arayüz testi · önceki: 2026-12-08 · kaydırılan tablolar klavyeyle odaklanabiliyor, başlık bağlantıları telefonda 44 px; ortak ajan (gezgin, telefon, erişilebilirlik) 0 bulgu; 11 test · önceki: 2026-12-01 · GitHub proje denetim kaydı (GH-001…038) gözden geçirmesi, CI yeşil |
| **Test** | `npm test` |
| **Demo** | https://sentetik.ysfdurak.com/ |
| **Yayın** | Cloudflare Workers (statik varlık, `cf-derleme.yml`) |
| **Bilinen sınır** | Veri sentetiktir; gerçek dağılımları temsil iddiası yok. Depoda Küçük ve Orta boyutta gece vardiyası açılmaz (hacim yetmez); gece karşılaştırması Büyük'te yapılır. Çok küçük özel boyutta kadro doluluğu hedefin altında kalır (açık vardiyada en az bir toplayıcı). Türkiye bölgesinde İngilizce sütun adlarında veri değerleri Türkçe kalır (International'da değerler İngilizce). International kurları kurgusaldır; bölgesel tatiller ve tatil kaydırması modellenmez; International yalnız e-ticarette. |
| **Sonraki adım** | **Kalan (0.4.0):** International depo (ülke depoları, vardiya, tatil) ve International İK (ülkeye göre izin hakkı ve ücret kuralları; Türk İş Kanunu kuralları uygulanmaz, sözlükte yazılacak); bu iki senaryoda bölge seçimi kapalı. 0.4.0 yayını. Açık ürün kararları: S27 depo durum kodları (Sorgu Haritası ile birlikte), S37 Türkiye bölgesinde İngilizce veri değerleri. |

Commit bilgisi bilerek bu tabloda yok: belge kendi commit'ini yazamaz; doğrulanan commit, CI çalıştırmasının özetinde görünür.
