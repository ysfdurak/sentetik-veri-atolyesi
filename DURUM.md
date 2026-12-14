# Durum

Bu tablo projenin şu anki gerçek durumudur; ayrıntı `docs/` altındaki proje rehberindedir.
Her sürümde ya da doğrulamada güncellenir; `tools/durum-kontrol.mjs` CI'da tutarlılığını denetler (şablon: ysfdurak.com/sablonlar/durum).

| Alan | Değer |
|---|---|
| **Sürüm** | 0.2.0 |
| **Son doğrulama** | 2026-12-14 · çok gözlü tarama düzeltmeleri (eski sonuç, tarif doğrulaması, İngilizce paket, İK/depo/e-ticaret veri tutarlılığı); 28 test + arayüz testi, güvenlik taraması temiz · önceki: 2026-12-08 · kaydırılan tablolar klavyeyle odaklanabiliyor, başlık bağlantıları telefonda 44 px; ortak ajan (gezgin, telefon, erişilebilirlik) 0 bulgu; 11 test · önceki: 2026-12-01 · GitHub proje denetim kaydı (GH-001…038) gözden geçirmesi, CI yeşil |
| **Test** | `npm test` |
| **Demo** | https://sentetik.ysfdurak.com/ |
| **Yayın** | Cloudflare Workers (statik varlık, `cf-derleme.yml`) |
| **Bilinen sınır** | Veri sentetiktir; gerçek dağılımları temsil iddiası yok. |
| **Sonraki adım** | Belirli bir iş yok; haftalık güncellik taramasında gözden geçirilir. |

Commit bilgisi bilerek bu tabloda yok: belge kendi commit'ini yazamaz; doğrulanan commit, CI çalıştırmasının özetinde görünür.
