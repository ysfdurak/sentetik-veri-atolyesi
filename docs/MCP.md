# Sentetik Veri Atölyesi MCP sunucusu

Claude Desktop'a (ya da MCP destekleyen başka bir istemciye) eklendiğinde Claude, "bana 2025 için 20 bin siparişlik, iade oranı %10 olan bir e-ticaret seti hazırla, kirli sürümüyle birlikte" dediğinde veriyi **kendisi uydurmaz**, bu araçla üretir ve klasörüne yazar.

- **Yerel.** stdio ile çalışır, ağ portu açmaz, internete çıkmaz. VPS gerekmez.
- **Sınırlı yazma.** Yalnızca başlatırken verdiğin klasörlerin altına, **yeni** bir klasör açarak yazar; var olan klasörün üzerine yazmaz.
- **Web ile aynı veri.** `web/js/` altındaki çekirdeği doğrudan kullanır; aynı tarif web'de ve MCP'de bayt bayt aynı CSV'yi verir (testle doğrulanır).
- **Daha büyük sınır.** Tarayıcıda en çok 1,2 milyon satır, MCP'de 5 milyon satır.

## Kurulum

Gerekenler: [Node.js](https://nodejs.org) 20 veya üstü.

```bash
git clone https://github.com/ysfdurak/sentetik-veri-atolyesi
cd sentetik-veri-atolyesi/mcp
npm install
npm test        # isteğe bağlı
```

`claude_desktop_config.json` dosyasına ekle (yolları kendine göre değiştir):

```json
{
  "mcpServers": {
    "sentetik-veri": {
      "command": "node",
      "args": ["C:\\Kullanicilar\\yusuf\\sentetik-veri-atolyesi\\mcp\\server.mjs", "C:\\Kullanicilar\\yusuf\\Belgeler\\Veri"]
    }
  }
}
```

İlk argümandan sonrakiler **izinli klasörlerdir**. Hiç vermezsen dosya erişimi kapalıdır: dosya okuyan ve yazan araçlar "Dosya erişimi kapalı" hatası verir (19 Aralık 2026; önceden ev klasörünün tamamı izinliydi).

## Araçlar

| Araç | Ne yapar | Yazar mı? |
|---|---|---|
| `senaryolari_listele` | Senaryolar, tablolar, boyutlar, varsayılan dönem (depoda boyuta göre), en kısa dönem, ayarlar (kimlik, varsayılan, aralık), hata türleri, SQL diyalektleri | Hayır |
| `veri_onizle` | Bellekte üretir: tablo satır sayıları, hedef/gerçekleşen, bütünlük kontrolleri, kirlilik özeti, istenen tablonun ilk satırları (`tablo`, `satir`) | Hayır |
| `veri_uret` | `hedef` klasörüne README.md, tarif.json, `temiz/` ve `kirli/` altında seçilen biçimler (`bicimler`: csv, xlsx, sql, json; `diyalektler`) ve `hata_anahtari.csv` (`dil: "en"` ise `recipe.json`, `clean/`, `dirty/`, `error_key.csv`, `*_raw.sql`) | Yalnızca yeni klasör |
| `veri_sozlugu` | Veri sözlüğü (Markdown): tablolar, sütunlar, anahtarlar, gerçekçilik kuralları | Hayır |

Ortak tarif alanları: `senaryo` (`eticaret`, `depo`, `ik`), `boyut` (`kucuk`/`orta`/`buyuk` ya da sayı), `bas`/`bit` (YYYY-AA-GG, 2020-2030), `tohum`, `mevsim` (0, 1, 1.5), `ayar` (ör. `{ "iade": 10 }`), `kirlilik` (`yok`, `hafif`, `orta`, `agir`), `hata_turleri`, `dil` (`tr`/`en`, sütun adları ve belge dili), `bolge` (`tr` Türkiye, varsayılan; `intl` International: altı ülkede kurgusal şirket, yerel para + USD, İngilizce değerler; 0.5.0'dan beri üç senaryoda: depoda yerel saat, vardiya ve ülke tatili, İK'da ülkenin yıllık izin kuralı ve yerel parada yıllık ücret). Hata türleri bölgeye göredir (`senaryolari_listele`).


## Örnek sorular

- "Hangi senaryolar var, depo senaryosunda neleri ayarlayabilirim?"
- "Büyük boyutta 2026 depo verisini önizle (Tuzla'da gece vardiyası açık), toplama_gorevi'nden 5 satır göster."
- "Veri klasörüne İK seti üret: 500 çalışan, işten ayrılma %25, kirli sürüm ağır, PostgreSQL ve Excel."
- "Bu setin veri sözlüğünü İngilizce ver."
- "International e-ticaret verisi üret (bolge: intl), İngilizce sütun adları, kirli sürümde yalnız para birimi ve ondalık karışması."
- "International İK verisi (bolge: intl) önizle: izin_kurali tablosunu ve Almanya'daki çalışanların yıllık izin kullanımını göster."

## English (short)

A local stdio MCP server on the same core as the web app. Install with `cd mcp && npm install`, then add `node <repo>/mcp/server.mjs <allowed folder> [...]` to `claude_desktop_config.json`. Tools: `senaryolari_listele` (scenarios and settings), `veri_onizle` (generate in memory: counts, validation, first rows), `veri_uret` (write a NEW folder with CSV/Excel/SQL/JSON, answer key and data dictionary; never overwrites) and `veri_sozlugu` (data dictionary). Pass `dil: "en"` for English column names and texts, and `bolge: "intl"` for the International dataset (all three scenarios since 0.5.0): six countries, local currencies with USD columns and an exchange rate table, English values; local time, shifts and public holidays in the warehouse; each country's annual leave rule in HR.
