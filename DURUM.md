# Durum

Bu tablo projenin şu anki gerçek durumudur; ayrıntı `docs/` altındaki proje rehberindedir.
Her sürümde ya da doğrulamada güncellenir; `tools/durum-kontrol.mjs` CI'da tutarlılığını denetler (şablon: ysfdurak.com/sablonlar/durum).

| Alan | Değer |
|---|---|
| **Sürüm** | 0.2.0 |
| **Son doğrulama** | 2026-12-14 · kullanıcı kararları uygulandı (depo dönemi boyuta bağlı ve kadro doluluğu, `pozisyon_bant`, en kısa dönem, 200.000 sınırında eşit ölçekleme, görünüm iyileştirmeleri); 32 test + arayüz testi (56 kontrol), güvenlik taraması temiz · önceki: 2026-12-14 · çok gözlü tarama düzeltmeleri (eski sonuç, tarif doğrulaması, İngilizce paket, İK/depo/e-ticaret veri tutarlılığı); 28 test + arayüz testi · önceki: 2026-12-08 · kaydırılan tablolar klavyeyle odaklanabiliyor, başlık bağlantıları telefonda 44 px; ortak ajan (gezgin, telefon, erişilebilirlik) 0 bulgu; 11 test · önceki: 2026-12-01 · GitHub proje denetim kaydı (GH-001…038) gözden geçirmesi, CI yeşil |
| **Test** | `npm test` |
| **Demo** | https://sentetik.ysfdurak.com/ |
| **Yayın** | Cloudflare Workers (statik varlık, `cf-derleme.yml`) |
| **Bilinen sınır** | Veri sentetiktir; gerçek dağılımları temsil iddiası yok. Depo Küçük boyutta kadro doluluğu ~%20 (her depo ve vardiyada en az bir toplayıcı); vardiya sayısını hacme bağlamak ayrı bir karar. |
| **Sonraki adım** | PR #8 birleşince 0.2.0 yayını; açık ürün kararları: S24, S25, S26, S27 (Sorgu Haritası ile birlikte), S37, S41, S45, S60-S65. |

Commit bilgisi bilerek bu tabloda yok: belge kendi commit'ini yazamaz; doğrulanan commit, CI çalıştırmasının özetinde görünür.
