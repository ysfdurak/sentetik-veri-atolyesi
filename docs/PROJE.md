# Sentetik Veri Atölyesi · Proje dokümanı

Bu belge, projeyi anlatabilmen ve sorulara cevap verebilmen için yazıldı. Kod okumadan da takip edilebilir; kod parçaları "nerede ve neden böyle" sorusunu yanıtlamak için var. Kod değişince belge de aynı değişiklikte güncellenir. Ortak altyapı (GitHub, Cloudflare, lisans, güvenlik temeli) için ysfdurak.com deposundaki belgelere bak.

**Nasıl okunur:** 15 dakikan varsa 1, 2 ve 10. Bir saatin varsa 3, 4.1, 4.4 ve 7'yi ekle. 4.3 (senaryo kuralları) derin okuma içindir.

## 1. Bir bakışta

| | |
|---|---|
| Ne | Türkiye'ye ya da altı ülkede çalışan uluslararası bir şirkete göre, tabloları birbiriyle tutarlı sentetik veri seti üreten tarayıcı aracı + yerel MCP sunucusu; isteğe bağlı kirli sürüm ve cevap anahtarı |
| Kimin için | Power BI / SQL / Python öğrenen ve şirket verisi kullanamayan kişi, eğitim hazırlayan, portföy için veri arayan, ekibine veri temizleme alıştırması yaptırmak isteyen lider |
| Canlı | https://sentetik.ysfdurak.com |
| Depo | github.com/ysfdurak/sentetik-veri-atolyesi · Apache-2.0 |
| Durum | 0.8.0 (24 Aralık 2026); güncel durum `DURUM.md`'de. Sunucu, API ve hesap yok |
| Kapsam | 3 senaryo × 2 veri bölgesi (Türkiye, International); 12–13 hata türü; CSV, Excel, JSON ve 6 SQL diyalekti; 4 MCP aracı |
| Bağlantılar | Sorgu Haritası'nın örnek sorgusu depo senaryosunun tablolarıyla birebir çalışır; Kesit SQL / Kesit Power BI alıştırmaları için veri kaynağı olabilir |

## 2. Sorun ve kararlar

Sorun: Öğrenme ve portföy projelerinde ya gerçek şirket verisi kullanılıyor (KVKK ve gizlilik riski) ya da Kaggle'dan alınan, Türkiye'yle ilgisi olmayan, tek tablolu veya kusursuz temiz veri. Gerçek hayattaki iki zor şey eksik kalıyor: **tablolar arası ilişki** (sipariş → satır → ödeme → kargo → iade) ve **kirli veri** (yinelenen müşteri, "istanbul " ile "İSTANBUL", bozuk Türkçe karakter). Rastgele üretilmiş veri de işe yaramaz: grafikte düz bir çizgi çıkar, bayramda satış düşmez, Kasım'da zirve olmaz.

| Karar | Neden | Elenen |
|---|---|---|
| Tohumlu rastgelelik, tablo başına alt tohum | Aynı tohum aynı veriyi verir: eğitimde herkes aynı sayıyı bulur, hata tekrar üretilebilir. Alt tohum sayesinde iade oranını değiştirmek müşteri tablosunu değiştirmez | `Math.random()` (tekrar üretilemez); tek akış (bir ayar tüm tabloları kaydırır) |
| Önce kurallar, sonra sayılar | Her tablo bir "hikâyeden" üretilir: müşteri gelir, sipariş verir, kargo bölgeye göre gecikir, teslimden sonra iade olur. Tutarlılık sonradan düzeltilmez, baştan doğar | Tabloları bağımsız üretip sonra bağlamak (tarih mantığı tutmaz) |
| Hedef/gerçekleşen ekranda | "İade oranı %7" denince veride gerçekten %7 çıkmalı. Doğrulama sekmesi kullanıcıya veriye güvenme nedenini verir | Yalnız ayarı göstermek |
| Kirli sürüm temiz sürümden türetilir + anahtar | Alıştırmanın cevabı olur; anahtar uygulanınca temiz sürüme birebir dönülür (test edilir). Öğretmen "kaç hatayı buldun?" diye ölçebilir | Doğrudan kirli üretmek (cevap yok) |
| Excel yazıcısı bağımlılıksız | Excel dosyası aslında XML dosyalarından oluşan bir zip; küçük bir yazıcı yeter. Büyük kütüphane (SheetJS) hem boyut hem lisans yükü | SheetJS, ExcelJS |
| Üretim Web Worker'da | 250 bin satır ~1,5 sn; ana iş parçacığında sayfa donardı. İlerleme çubuğu bu sayede çalışır | Ana iş parçacığı |
| Ölçüm yok | "Veri cihazdan çıkmaz" sözü; kapsam.json'da `soz` altında | Ortak ölçüm |
| Gerçekçilik dış kaynakla ölçülür (0.7.0) | Hedefi de biz yazınca "hedef tuttu" kanıt sayılmaz; kargo süresi 73 saat çıkıyordu, resmî ortalama 42,2 saat | Yalnız kendi hedefiyle karşılaştırmak |
| Gerçek kişi yok | Ad + soyad rastgele birleşir, e-posta `.test` alan adında (RFC 2606, hiçbir zaman gerçek olamaz), TC/telefon/kart üretilmez | "Gerçekçi" TC kimlik numarası (geçerli algoritmayla gerçek bir kişiye denk gelebilir) |

## 3. Mimari ve veri akışı

```mermaid
flowchart LR
  T[Tarif<br/>senaryo, boyut, dönem, tohum] --> U[uret.js<br/>tarifi denetler]
  U --> S[senaryolar<br/>temiz tablolar]
  S --> D[Doğrulama<br/>hedef ve gerçekleşen]
  D --> K[kirlet.js<br/>kirli sürüm ve cevap anahtarı]
  K --> P[paket.js<br/>zip: CSV, Excel, SQL, JSON, sözlük]
  U -.aynı çekirdek.- M[MCP: Claude]
```

Ayrıntılı hâli:

```
tarif (senaryo, boyut, dönem, tohum, ayarlar, kirlilik)
   │  uret.js: tarifDuzelt → aralık dışı değerleri sınırlar, geçersiz tarihi varsayılana çeker
   ▼
senaryolar/<senaryo>.js ──► tablolar (temiz)          rng.js: Rng(tohum).alt('musteri') …
   │   kullanır: takvim.js (talep çarpanı), sozluk.js (il, ad, kategori), ortak.js
   ▼
uret.js: genelKontroller (PK benzersiz, FK, boş olmamalı) + senaryo.kontroller + hedefler
   ▼
kirlet.js ──► kirli tablolar + cevap anahtarı (satır, sütun, tür, temiz, kirli)
   ▼
disa.js / paket.js ──► CSV · Excel · SQL (6 diyalekt) · JSON · README (sözlük) · tarif.json → zip
```

Web'de bu zincir `worker.js` içinde çalışır; arayüz (`app.js`) yalnız özeti (ilk 100 satır, aylık seri, doğrulama) alır. MCP'de `server.mjs` aynı modülleri doğrudan içe aktarır. **Tek çekirdek, iki kapı.**

### Veri modeli

Aracın kendi veritabanı yoktur. Ürettiği şey bir veri modelidir; Türkiye bölgesinde tablolar şöyle bağlanır:

```mermaid
erDiagram
  musteri ||--o{ siparis : verir
  siparis ||--|{ siparis_satiri : içerir
  kategori ||--o{ urun : gruplar
  urun ||--o{ siparis_satiri : satılır
  siparis ||--o{ odeme : ödenir
  siparis ||--o{ gonderi : taşınır
  siparis_satiri ||--o{ iade : "iade edilir"
```

| Senaryo | Türkiye | International | International'da eklenen |
|---|---|---|---|
| E-ticaret | 8 tablo | 10 tablo | ülke ve aylık döviz kuru |
| Depo | 6 tablo | 8 tablo | ülke ve vardiya tanımı |
| İK | 7 tablo | 10 tablo | ülke, izin kuralı ve kur |

**Neden ayrı tablolar?** Tek büyük tabloda müşterinin ili her siparişte tekrar yazılırdı; biri düzeltilince ötekiler eski kalırdı. Öğrenen kişinin asıl alıştırması da bu tabloları doğru sütundan bağlamaktır.

## 4. İçeride gerçekte ne oluyor

### 4.1 Tohumlu rastgelelik (`rng.js`)

**Neden var:** Eğitimde herkes aynı cevabı bulmalı, hata yeniden üretilebilmeli. **Kavram:** Tohum, rastgele sayı listesinin başlangıç sayfasıdır; aynı sayfadan başlayan herkes aynı sayıları okur.

```js
alt(ad) { return new Rng(hash32(String(this.s) + ':' + ad)); }
chance(p) { return this.next() < p; }
```

Birinci satır her tabloya kendi listesini açar: tohum ve tablo adından yeni bir başlangıç üretir. İkincisi "bu olay oldu mu?" diye sorar. **Yanlış yol** `Math.random()` kullanmaktı: iki kişi aynı ayarla farklı veri alırdı. Tek liste kullanmak da yanlıştı: iade oranını değiştirince müşteri adları bile değişirdi.
`mulberry32` 32 bitlik bir sayıdan her çağrıda yeni bir sayı üreten küçük bir fonksiyondur. `rng.alt('siparis')`, ana tohum ile tablo adını FNV-1a karma fonksiyonuyla birleştirip **ayrı bir akış** açar. Sonuç: iade ayarı yalnız iade akışını etkiler. Testte bu doğrulanır: iade %7 ve %20 iken `musteri` ve `urun` tabloları birebir aynı.

Dağılımlar ve neden:
- **Lognormal** (fiyat, müşteri sipariş eğilimi): değerler pozitif, çoğu ortanca civarında, az sayıda çok yüksek. Gerçek sepet tutarı ve "çok alışveriş yapan az müşteri" böyledir. Normal dağılım negatif fiyat üretebilirdi.
- **Zipf** (ürün popülerliği): birkaç ürün satışın büyük kısmını yapar (80/20).
- **Ağırlıklı seçim**: birikimli ağırlık + ikili arama. Müşteri tabanı dönem içinde büyüdüğü için `GrowingWeighted` bir **Fenwick ağacı** kullanır: yeni müşteri eklemek ve seçmek log(n) sürer. Düz dizi her eklemede baştan toplanırdı (50 bin siparişte fark saniyeler).

### 4.2 Takvim (`takvim.js`)
Günler 1970'ten beri gün sayısı olarak tutulur (saat dilimi ve yaz saati hatası olmaz). `talep(g, guc)` bir gün için çarpan döndürür: ay mevsimi × hafta günü × bayram (bayram günü düşük, öncesi yüksek) × Efsane Cuma (Kasım'ın 4. perşembesinden sonraki cuma) × 11.11 × yılbaşı. Bayram tarihleri Diyanet takviminden 2020-2030 için tablodadır; bu yüzden dönem bu yıllarla sınırlı (dışarısı açık hata verir, sessizce yanlış veri üretmez).

Sipariş sayısı günlere `gunlereDagit` ile dağıtılır: her güne beklenen pay `N × ağırlık / toplam`; ondalık kısım rastgele yuvarlanır. Toplam N'e çok yakın kalır ve küçük günler sıfıra düşmez.

### 4.3 Senaryolar
- **Ortak (0.3.0):** ad havuzu 135 kadın, 130 erkek adı ve 202 soyad (eskiden 35 + 35 + 50; müşterilerin %64'ü başka bir müşteriyle aynı ad soyadı taşıyordu, şimdi ~%13; yakın kopya alıştırması bu yüzden belirsizdi). Sütun açıklamaları `senaryolar/aciklama.js`'de, iki dilde; tanımdaki açıklama önceliklidir.
- **E-ticaret:** dönem başında N × 0,12 kayıtlı müşteri vardır (yoksa ilk ay herkes "yeni müşteri" olur ve ilk müşteriler onlarca sipariş toplar: bu hata gerçekten yaşandı). Sipariş başına yeni müşteri olasılığı 0,33. Kargo süresi bölgeye göre, iade teslimden sonra ve kategoriye özgü oranla. Fiyat yıllık enflasyonla artar, `...9,90`'a yuvarlanır. Ürün adı katalogda benzersizdir (çakışınca rastgele sayı çekmeden sıradaki renk eklenir; diğer ürünlerin değerleri kaymaz); desi ürün türünden gelir (`URUN_DESI`). Müşterinin yaşı kayıt yılına göre: kayıt yılı − doğum yılı ≥ 19.
- **Depo:** depo kodları ve sütunlar Sorgu Haritası örnek sorgusuyla aynı. Vardiya verimi sabah 1,0 / akşam 0,97 / gece 0,9; görev süresinin ortancası hedef verime göre **kalibre edilir**: `(3600/verim − ADET_EK_SN) / 1,063 × verim / hız`; `ADET_EK_SN` fazla adet süresinin beklenen değeridir (~3 sn) ve adet dağılımından hesaplanır, elle yazılmaz: adet dağılımı değişince (0.3.0'da 2-12 düz dağılım azalan kuyruğa döndü) kalibrasyon kendiliğinden uyar. Bu formül bulunmadan verim 85 hedefine karşı 64 çıkıyordu; nedeni görevler arası boşluklar ve lognormalin ortalamasının ortancadan büyük olması. HDK deposu 2024 sonunda kapanmıştır (`aktif = 0`): "kapalı depoyu filtrelemeyi unutma" alıştırması. **Dönem boyuta bağlıdır** (Küçük 1 ay, Orta 3 ay, Büyük 6 ay; `tanim.donemBoyut`, `varsayilanDonem()`): eskiden 40.000 satır 22 aya yayılıyor, toplayıcı başına günde 4-5 satır düşüyordu ve "saatlik toplama" yalnız görev süresine baktığı için bunu görmüyordu. Doğrulama'daki **kadro doluluğu** (tamamlanan satır / vardiyaya çağrılan toplayıcı × net 7,5 saat) bu sapmayı görünür kılar. Kısa dönem başka bir hatayı da açtı: dönem başı kadrosunun öğrenme sayacı sıfırdan başladığı için 1 aylık veride herkes "yeni başlayan" görünüyor, hız %20 düşük ve hata oranı 2,5 kat çıkıyordu; sayaç artık işe girişten dönem başına kadarki iş günüyle başlar. **Vardiya hacme bağlı (karar 1, 14 Ara; `vardiyaPlani()`):** her depo ve vardiyada en az bir toplayıcı olduğu için Küçük'te doluluk %20'ydi (41 satırlık gece vardiyası). Şimdi sabah her zaman açık; bir depo-vardiyanın ortalama günlük hacmi `VARDIYA_ESIK` (%38) × verim × 7,5 saatin altındaysa o vardiya açılmaz, hacmi açık vardiyalara payları oranında kayar ve en zayıf vardiyadan başlayarak yeniden hesaplanır. Açılmayan vardiyanın `verim_hedefi` satırı, kadrosu ve `personel_vardiya` kaydı yoktur. Küçük 40.000 → 80.000 satır (dönem 1 ay; günlük hacim yine Orta'nın altında). Eşik neden %38: Gebze (pay 0,22) ile Sincan (0,20) birbirine çok yakın; Küçük'te Gebze'nin akşamı ~248, Sincan'ınki ~226 satır/gün olur, %50 eşik (319) ikisini de kapatıyordu. Doluluk artık hedefli (%70, aralık %55-85; tam dolu = verimin vardiya karmasıyla ağırlıklı %85'i): Küçük ~%64, Orta ~%63, Büyük ~%66. Çok küçük özel boyutta (ör. 3.000 satır) doluluk düşük çıkar ve Doğrulama bunu söyler: hacim bir toplayıcıyı doldurmaz.
- **Depoda mola, ürün ve rota (0.8.0, `senaryolar/depo-ortak.js`, iki bölgede ortak):** *Eskiden* 30 dakika mola yalnız hesaptan düşülüyordu, saatlere yazılmıyordu; öğlen toplama hiç düşmüyordu. Şimdi `molalar()` her kişiye bir yemek ve iki çay molası verir; kişiler üç gruba bölünür, eldeki sipariş bitince mola başlar. Ürün `urunYerlesimi()` ile bir kez kurulur: 1.200 ürün, her depoda sabit ve tek raf adresi, kaydırılmış Zipf ağırlığı (en çok satan %20 ≈ satırların dörtte üçü; düz Zipf'te tek ürün satırların %14'ünü alırdı). `siparisUrunleri()` satırları koridora göre sıralar. Yerleşim bilerek hareket hızına bakmaz: "çok satanı öne al" alıştırmasının cevabı veride hazır durmasın. Yoğun günde `yurumeSigdir()` satır arası yürümeyi kısaltır; yoksa iş vardiya bitimini aşıyordu (0.7.2'de sabah vardiyasının Büyük'te %13'ü 16.00'dan sonraya taşıyordu).
- **İK:** yönetici kendine bağlı yabancı anahtar (`yonetici_id → personel`). İşten ayrılma ilk 4 ayda 1,5 kat (gerçekte yeni gelen daha çok ayrılır; bu yüzden gerçekleşen oran hedefin biraz üstünde olabilir, ekranda not olarak yazar). İzin hakkı İş Kanunu md. 53: 1-5 yıl 14, 5-15 yıl 20, 15+ yıl 26 gün; 50 yaş ve üstü en az 20 (hizmet yılına göre; takvim yılı politikası bilinçli olarak eklenmedi). **Yıllık bant tablosu** `pozisyon_bant` (pozisyon, yıl, alt, üst): bant her Ocak zammıyla güncellenir, işe giriş ücreti ve kişisel zamlar aynı kuralı kullanır (`zamCarpani`). Böylece "bant dışı çalışan" sorgusu ücretin yılındaki bantla JOIN'lenir; eskiden dönem başı bandıyla karşılaştırınca 257 kişiden 217'si bant dışı görünüyordu, şimdi %5-10. Yönetici ayrılınca ekibi her durumda yeniden atanır (eskiden yalnız yerine gelen dönem içinde başlarsa; dönemin son haftalarında ayrılan yöneticinin ekibi ona bağlı kalıyordu). Aktif çalışan dönem sonunda 65 yaşını geçmez: yaş sınırı rastgele çekimden sonra uygulanır, diğer değerler kaymaz.

### 4.3.1 Veri bölgesi: International (0.4.0)
Kullanıcı kararı: Türkçe ve İngilizce sürüm ayrı; İngilizce sürüm Türkiye'ye bağlı olmayan bir veri seti üretir, Türkçe sürüm hiç değişmez.
- **Nasıl ayrıldı:** International ayrı bir modüldür (`senaryolar/eticaret-intl.js`, `sozluk-intl.js`, `takvim-intl.js`). `uret.js` bölgeye göre modülü seçer (`senaryoModul`, `tanimAl`) ve International'a **ayrı alt tohum** verir (`'eticaret:intl'`, `'kirlet:eticaret:intl'`). Bu yüzden Türkiye bölgesinin rastgele akışı tek bir sayı bile kaymaz; `tests/uluslararasi.test.mjs` 0.3.0 kodundan alınmış anlık görüntüyle (16 tarif × temiz, kirli, anahtar, CSV, JSON, SQL) bunu denetler. **Neden ayrı modül, ortak koda "if" değil:** e-ticaret kodunda sütun sırası sabit indekslerle kullanılıyor (`r[7]`); yeni sütun (ülke, para birimi) eklemek Türkiye verisini değiştirirdi.
- **Para:** ürünün liste fiyatı USD'dir; ülke fiyatı dönem başı ayın kuruyla yerel paraya çevrilip perakende yuvarlanır (…,99; euro bölgesi tek fiyat listesi). USD sütunları `yerel sent × ayın kuru` ile hesaplanır (`usdSent`). Kurlar `aylikKur` ile rastgelesiz bir salınımdan gelir: aynı ay her tarifte aynı kur. **Bilinçli seçim:** iade de siparişin ayının kuruyla çevrilir (gerçekte iade günü kuru kullanılabilir; tek kural alıştırmayı sade tutar).
- **Takvim:** ülkelerin ulusal tatilleri; Paskalya Gregoryen algoritmayla hesaplanır, "ayın son pazartesisi" gibi kurallar `nInci`. Bölgesel tatil ve hafta sonuna denk gelen tatilin kaydırılması yok (**şöyle daha iyi olur:** ABD ve Birleşik Krallık'ta "observed" günleri eklemek).
- **Kirli türler:** `TURLER_INTL` (13). Satırın ülkesi **temiz satırdan** okunur: aynı satırın `ulke_kodu` hücresi daha önce yetim kayıtla bozulmuş olabilir (testte yakalanan hata). Ondalık hatası hiçbir CSV geleneğinde düz sayı gibi okunmaz (binlik ayırıcı yoksa para kodu eklenir); kurda dört ondalık korunur.
- **Arayüz:** "Veri bölgesi" seçimi; destekli olmayan senaryoda International düğmesi kapalı ve nedeni yazılı. Varsayılan arayüz dilini izler (İngilizce → International ve İngilizce sütunlar); elle seçildiyse ya da ayarlar geri yüklendiyse dil düğmesi değiştirmez.

### 4.3.2 International depo ve İK (0.5.0)
Aynı yöntem: ayrı modül (`senaryolar/depo-intl.js`, `ik-intl.js`, ortak parçalar `intl-ortak.js`), ayrı alt tohum (`'depo:intl'`, `'ik:intl'`); Türkiye anlık görüntü testi değişmeden geçer.
- **Depo ağı, karar ve neden:** beş aktif depo (EDI, ONT: ABD doğu ve batı; MKY: Birleşik Krallık; BHF: Almanya; TLB: Hollanda'da AB merkezi, Fransa ve İspanya siparişleri de) + kapalı SCS (HDK'nin karşılığı). İlk tasarım her ülkeye bir depo (yedi depo) idi; ölçünce kadro doluluğu %55-61'de kaldı (tohum 3'te %55,2): İspanya (%8) ve Hollanda (%6) depolarına günde ~150-200 satır düşüyor, tek toplayıcı yarı boş kalıyordu. Türkiye'deki doluluk hedefi "aynen" uygulanacağı için ağ küçültüldü; her depoya en az %16 düşer (Türkiye'de de en küçük pay %16). Doluluk şimdi Küçük %62-69, Orta %64-70. **Bu yapı uygun değil, şöyle uygulanır:** küçük ülkeye ayrı depo eklenecekse vardiya kuralına "yarım vardiya (4 saat)" seçeneği de eklenmeli; yoksa doğrulama uyarı verir. E-ticaret International'da kargoya veriliş günü artık çıkış deposunun ülkesine göre (`CIKIS_ULKE`: FR, ES → NL); metinler aynı ağı anlatır.
- **Vardiya ve yerel saat:** vardiya kuralı Türkiye'deki `vardiyaPlani()` ile aynı fonksiyon; depoya pay yerine açık günlerdeki ortalama hacmi verilir (Almanya'da pazar kapalı olduğu için açık gün hacmi daha yüksek). Saatler ülkeye göre (`VARDIYA_SAAT`; NL 07/15/23, diğerleri 06/14/22), `vardiya_tanimi` tablosunda. Gece vardiyası gece yarısını geçer: görev tarihi ertesi gün, `personel_vardiya` başladığı gün; kontrollerde "iş günü" `isGunuOf()` ile bulunur. Vardiya bittikten sonra görev başlamaz.
- **Tatil:** depo, ülkesinin ulusal resmî tatilinde kapalıdır (hacim kaybolur, başka depoya kaymaz); Almanya'da pazar da (ArbZG §9). Bilinen sınır: ABD'de 4 Temmuz cumartesiye denk gelince cuma "observed" günü modellenmez.
- **İK izin kuralı:** `IZIN_KURALI` (sozluk-intl.js) ve `izin_kurali` tablosu: yasal asgari 5 günlük haftada iş günü ve dayanağı. ABD'de yasal asgari yok → 15 gün **şirket politikası** (veride `Company policy`). Birleşik Krallık 28 günün 8'i resmî tatil (şirket sayar) → kullanılabilir 20. Kıdem artışı yok; izin yılı takvim yılı, orantılı (`yillikHak()`; kontrol ve test aynı formülü bağımsız yazar). Türk İş Kanunu kuralları (md. 53, 50 yaş) bu modülde hiç yok.
- **Ücret:** yıllık brüt, yerel para, temsilî; ülke tabanı × seviye çarpanı (Türkiye ile aynı). Bant pozisyon × ülke × yıl. Zam şirket politikası (%3,5); kişisel zam ortalamanın %30-170'i (Türkiye'deki ±%15 dağılım %3,5'luk zamda kimseyi bant dışına çıkarmazdı). Asgari ücret verisi kaynak olarak kullanılmadı; en düşük bant bilinçli olarak yüksek tutuldu (**burada bir test daha yapalım:** kurumda kullanılacaksa güncel asgari ücretlerle karşılaştırma).
- **Kirli sürüm:** aynı 13 tür. Ondalık hatası artık yalnız para sütunlarında (0.4.0'da e-ticarette indirim oranı "0,15 EUR", kg "12,50 USD" yazılabiliyordu). Depo kodu yetim kaydı International'da Türkiye'yi andırmayan kodlarla (`YETIM_DEPO_INTL`).

### 4.4 Kirli sürüm (`kirlet.js`)
Temiz tabloların kopyasında seçilen hücreler bozulur ve her biri anahtara yazılır: `satir` (dosyadaki satır no: başlık 1. satır olduğu için dizi indeksi + 2), tablo, birincil anahtar, sütun, tür, temiz ve kirli değer. Yinelenen satırlar ve yetim kayıtlar satır ekler, anahtarda satır olarak durur. `anahtarUygula` anahtarı tersten uygular; testte 3 senaryo × 3 düzeyde veri temiz sürüme **birebir** döner. Anahtar en çok 200.000 kayıt tutar: `beklenenHata()` üretimden önce beklenen sayıyı hesaplar, sınırı aşıyorsa bütün oranlar **aynı katsayıyla** düşürülür (yoksa sınır ilk tablolarda dolar, son tablolar hiç kirlenmezdi); katsayı sözlüğe yazılır. Yetim kayıt anahtarı hedef tablodaki en büyük anahtarın biraz üstüdür (silinmiş ya da henüz aktarılmamış kayıt gibi; eskiden 9 haneli rastgele sayıydı ve uzunluğundan fark ediliyordu); hedef tablonun kirli sürümündeki değerlerle çakışmaz. Bozuk karakter (`Gümüşhane → GÃ¼mÃ¼ÅŸhane`) gerçek hayattaki UTF-8'in cp1252 diye okunması hatasının aynısıdır.

### 4.5 Dışa aktarım (`disa.js`)
- **CSV:** `;` ayraç, ondalık virgül, UTF-8 BOM: Türkçe Excel çift tıklamayla doğru açar. `=`, `@`, sekme ile ya da arkasından sayı gelmeyen `+`/`-` ile başlayan hücreye `'` eklenir (CSV formül enjeksiyonu); `-1.234,50` gibi sayı metinleri dokunulmadan kalır.
- **Excel:** metinler `inlineStr` (paylaşılan metin tablosu gerekmez, tek geçişte yazılır), tarihler seri sayı + tarih biçimi (Excel'de gerçek tarih olur, filtrelenir). Formül hücresi yazılmaz. Satır sınırı (1.048.576) aşılacaksa Excel seçeneği kapanır.
- **SQL:** önce tablolar, sonra veri, **en sonda** `ALTER TABLE … FOREIGN KEY`: ekleme sırası önemsiz olur, yükleme hızlanır. Diyalekt farkları: T-SQL `N'…'`, Oracle `INSERT ALL … SELECT FROM dual` ve `COMMIT`; SQLite `ALTER TABLE … ADD CONSTRAINT` desteklemediği için FK tablo tanımının içinde yazılır; BigQuery yabancı anahtarı zorlamadığı için hiç yazılmaz (ilişki sözlükte anlatılır). Kirli sürüm `_ham` tablolara her şey metin olarak yüklenir: kirli veri tipli sütuna sığmaz, temizlik SQL'de yapılır.

## 5. Kod turu

| Dosya | Ne yapar | Dikkat |
|---|---|---|
| `web/js/uret.js` | Tarifi düzeltir, senaryoyu çalıştırır, kontrolleri ve hedefleri toplar, satır sınırını uygular | `SINIR.tarayici` 1,2 M, `SINIR.mcp` 5 M satır |
| `web/js/senaryolar/*.js` | `tanim` (tablolar, ayarlar, boyutlar, dönem) + `uret` + `kontroller` | Yeni senaryo eklemek = bu üçünü yazmak |
| `web/js/kirlet.js` | 12 hata türü, `ORAN` (hafif ‰3, orta %1, ağır %3) | Her tür `uygulanabilir` sütunları kendi seçer |
| `web/js/disa.js` | CSV / Excel / SQL / JSON | Dışa aktarım çekirdekte; web ve MCP aynı baytı üretir |
| `web/js/worker.js` | `uret` ve `indir` mesajları | JSZip worker içinde yan etkili modül olarak yüklenir |
| `web/js/app.js` | Form, sekmeler, ER şeması ve eğilim SVG'si | Kayıttan gelen her değer `esc()` ile yazılır |
| `mcp/server.mjs` | 4 araç, `ROOTS` dışına yazmaz, var olanın üzerine yazmaz | `yeniKlasor()` gerçek yolu (`realpath`) denetler: sembolik bağlantıyla dışarı çıkılamaz |

## 6. Sunucu ve yayın

Sunucu yok. `wrangler.jsonc` ile `web/` klasörü Cloudflare Workers statik varlık olarak `sentetik.ysfdurak.com`'a yayınlanır; başlıklar `web/_headers`'tan gelir, `.assetsignore` test ve kaynak dosyaları dışarıda bırakır. VPS gerekmez: kalıcı veri, giriş ya da sürekli çalışan iş yok.

## 7. Testler

`cd mcp && npm test` → 84 test (24 Aralık 2026 sayımı, 13 dosya). Dolu bir makinede birkaç dakika sürebilir ve hız testi (10 sn sınırı) kırmızı çıkabilir; CI'da tekrar bak. Arayüz: `python3 tests/arayuz_test.py` (Playwright, Chromium; CI'da ayrı iş).

| Test | Ne kanıtlar |
|---|---|
| Tekrar üretilebilirlik | Aynı tarif = aynı SHA-256; farklı tohum farklı; ayar alt tohumu korur |
| Veri bölgesi (`uluslararasi.test.mjs`) | Türkiye bölgesi 0.3.0 anlık görüntüsüyle aynı; International'da Türkçeye özgü harf (ğ ı İ ş), il adı, TL yok; USD = yerel × ayın kuru testte yeniden hesaplanır; yeni kirli türler bağımsız ayrıştırıcıyla temiz değere döner; SQL SQLite'a yüklenir ve kurla USD SQL'de de tutar |
| International depo ve İK (`uluslararasi-depo-ik.test.mjs`) | Tatil günleri testte elle (Paskalya tarihleri yazılı) hesaplanır: tatilde ve Almanya'da pazar görev yok; görev saatleri ülkenin vardiya penceresinde; doluluk veriden bağımsız hesaplanıp %55-85'te (6 üretim); izin kuralı tablosu ülke kuralına eşit, kullanım orantılı hakkı aşmaz, iş günü sayısı ülkenin takvimiyle, çakışma yok; USD ücret kurla yeniden hesaplanır; kirli anahtar bağımsız ayrıştırıcıyla temiz değere döner; SQL SQLite'a yüklenir |
| 3 senaryo × 50 tohum | Hiçbir kontrolde ihlal yok (150 üretim) |
| Gerçekçilik | Hedefler toleransta, Kasım > ortalama×1,2, Ocak < ortalama, bayram < bayram öncesi×0,75, Efsane Cuma > Kasım günü×2, İstanbul payı nüfusa ±1,5 puan |
| Takvim | Efsane Cuma 2025/2026, bayram günleri, 29 Ekim ve bayram iş gününden düşülür, 2019 reddedilir, geçersiz tarih varsayılana düşer |
| Kirli sürüm | Anahtardaki her değer dosyada gerçekten var; anahtar uygulanınca temiz sürüm (9 durum) |
| CSV / Excel | BOM, formül koruması, formül hücresi yok, tarih hücresi |
| SQL | SQLite'ta gerçekten çalışır, `PRAGMA foreign_key_check` boş, `_ham` yüklenir, 6 diyalekt üretilir; Sorgu Haritası örnek raporu 4 aktif depo döndürür; paketteki SQLite dosyasında vardiya karşılaştırması Küçük'te Tuzla ve Gebze için iki vardiya gösterir |
| Gizlilik | TC/telefon/IBAN sütunu yok, e-postalar `.test` ve benzersiz |
| Hız | 100 bin sipariş (~360 bin satır) < 10 sn |
| MCP | 4 araç, web ile bayt bayt aynı CSV, üzerine yazmama, izinli klasör dışı, dönem sınırı, en kısa dönem, depoda boyuta göre dönem |
| Tarama bulguları (`tarama-bulgulari.test.mjs`) | Çok gözlü taramanın (Aralık 2026) veri hataları: İngilizce anahtar veriye bağlanır, izin çakışmaz, izinde devamsızlık yok, hizmet yılı hakkı aşılmaz (hak bağımsız hesaplanır), dönem içi işe girenin ücreti, metin olarak sayı CSV'de temizden farklı, anahtar sınırında anahtarsız hata yok, iade ödemesi, sipariş tek toplayıcıda, tarif doğrulaması, tohum 0, ayrılmış sözcük listesi; kullanıcı kararları: depo dönemi ve kadro doluluğu (bağımsız hesap), `pozisyon_bant` (bant değeri ve bant dışı oranı bağımsız, SQLite'ta yıla göre JOIN), en kısa dönem, sınırda eşit ölçekleme (tablo payları), anahtar notları, Excel'de anahtar sayfası |
| Kalan maddeler (`kalan-maddeler.test.mjs`) | İade nedenleri örtüşmez; ayrılmış yöneticiye bağlı aktif çalışan ve 65 yaş üstü aktif çalışan yok (kontrol bozuk veriyle de denenir); ad tekrarı %25 altında; ürün adı benzersiz, desi türün aralığında (tür addan bağımsız bulunur), kayıtta 18 yaş; adet kuyruğu azalan ve verim toleransta; sipariş numarası iki senaryoda aynı kalıpta; yetim anahtar hedefte yok ve en büyük anahtarın hemen üstünde; her sütunun iki dilde açıklaması; İngilizce dosya adları |
| Çeviri (`i18n.test.mjs`) | TR/EN anahtar ve yer tutucu eşitliği, İngilizcede Türkçe harf yok, HTML ve koddaki her anahtar katalogda |
| Arayüz (`arayuz_test.py`) | Eski sonuç uyarısı ve indirme kilidi, hata iletisi ekranda, form iç kaydırmasız, doğrulama iletileri, tarif yükleme, anahtar süzgeci, kirli hücre klavyeyle, radyo grubunda ok tuşu, İngilizce sözlük/anahtar/SQL ve dosya adları; onay kutusu boyu (masaüstü 32, telefon 44 px), ilişki şemasında Sığdır ve ipucu, paketleme yüzdesi, ayarların yenilemede kalması ve bozuk kayıtla açılış; inen zip'ler açılıp okunur |

Elle (bu oturumda): PostgreSQL 16'da betik yüklendi ve Sorgu Haritası örnek sorgusu çalıştı; LibreOffice Excel dosyalarını açtı; 390 ve 1350 px'te taşma yok, konsol hatası yok, koyu tema.

**Örneklem testi (her sürümde):**

| Adım | Beklenen |
|---|---|
| Sayfayı aç | Örnek e-ticaret seti kendiliğinden üretilir, "Bütünlük kontrollerinin hepsi geçti" |
| İK seç, Ağır kirlilik, Üret | Cevap anahtarı sekmesinde satır no ile hatalar |
| Zip indir, `temiz/csv/siparis.csv`'yi Excel'de aç | Türkçe karakterler doğru, tarihler sütun olarak |
| Başlangıç 2019-01-01 | Açık hata iletisi, üretim yok |
| Canlıda `curl -I` | `content-security-policy` ve `strict-transport-security` başlıkları |

**Burada bir test daha yapalım:** Gerçek Microsoft Excel'de (Windows) `.xlsx` ve CSV açılışı denenmedi; LibreOffice ile denendi. Windows'ta bir kez aç ve tarih sütunlarının tarih olarak geldiğini gör.

### Ölçülmüş sayılar

| Ne | Sonuç | Kaynak |
|---|---|---|
| Bütünlük | 3 senaryo × 50 tohum, 150 üretimde ihlal yok | `tests/core.test.mjs` |
| En büyük İK verisi (33.000 kişi) | 85 sn → yaklaşık 8 sn | 0.7.1 |
| Ortalama teslim süresi | 73 saat → 46 saat; resmî ortalama 42,2 | bölüm 13, 0.7.0 |
| Varsayılan e-ticaret seti | 26.538 satır, 1.325 hata; açılışta 1,6 sn (dolu makinede) | yerel deneme, 24 Aralık 2026 |

### Şunu değiştirmek istersem

| İstek | Dokunulacak yer (sırayla) |
|---|---|
| Yeni kargo firması, ad, kategori | `sozluk.js`; aynı tohumla veri değişir, sürüm notuna yaz |
| Yeni sütun | `senaryolar/<senaryo>.js` → `aciklama.js` (iki dilde) → README tablo satırı → `npm test` |
| Yeni hata türü | `kirlet.js` → `i18n.js` tür adı → `iddia.test.mjs` sayısı |
| Bayram ya da asgari ücret yılı | `takvim.js`; `sozluk.js` → `ASGARI_BRUT` |
| Yeni senaryo | `senaryolar/` altında `tanim`, `uret`, `kontroller`; sonra `uret.js` → `SENARYOLAR` |
| Yeni sürüm | `uret.js` → `SURUM`, `mcp/` package dosyaları, `server.mjs`, `DURUM.md`, `RELEASE_NOTES.md` |

### Sorun giderme

| Belirti | Olası neden | Ne yap |
|---|---|---|
| İndirme düğmesi kapalı, sonuç "eski" | Ayar değişti, veri yeniden üretilmedi | "Veriyi üret" |
| Excel seçeneği kapalı | Bir tablo 1.048.576 satırı geçiyor | CSV ya da SQL seç |
| "Dönem" hatası | 2020–2030 dışı ya da senaryo için çok kısa | İletide yazan en kısa dönemi kullan |
| Aynı tohum farklı veri verdi | Arada sürüm değişti | Sürüm notlarına bak; tarif dosyasını sürümle birlikte sakla |
| MCP dosya yazmıyor | Klasör izni verilmedi | [MCP.md](MCP.md), izinli klasör |

## 8. Kullanıcı gözüyle

| Rol | Bulgu | Karar |
|---|---|---|
| İlk kez gelen (telefon) | Form uzun; "Veriyi üret"e basınca sonuç ~1.600 px aşağıda kalıyor, bir şey olmadı sanılıyor | Üretimden sonra telefonda sonuca kaydırılır; başlığın altına "Örnek hazır: … Sonuca git ↓" bağlantısı |
| Tasarımcı (telefon) | Doğrulama tablosunda Hedef ve İhlal sütunları ekran dışında | Ad sütunu kırılır, sayılar ve durum etiketi tek satırda görünür |
| Yönetici / eğitmen | "Veriye neden güveneyim?" | Doğrulama sekmesi: hedef / gerçekleşen / durum ve 20+ bütünlük kontrolü |
| Alan uzmanı (depo şefi) | Verim 85 hedefinin tanımı belirsiz; gece vardiyası aynı verimde olamaz | Hedef "sabah vardiyası deneyimli personel" olarak tanımlandı; akşam %97, gece %90; deneyim eğrisi |
| Alan uzmanı (İK) | Yıllık izin her çalışana aynı gün sayısı olamaz | İş Kanunu md. 53'e göre kıdem ve yaş |
| Alan uzmanı (e-ticaret) | İlk aylarda bir müşteri onlarca sipariş veriyordu | Dönem öncesi kayıtlı müşteri tabanı |
| İngilizce kullanıcı | Yüzde "%19.83" yazıyordu | EN'de "19.83%" |

Ders: bu bulguların hiçbirini otomatik test bulmadı; testler "veri tutarlı mı" diye sorar, "bu sahada böyle olur mu" ve "telefonda sonucu görebiliyor muyum" diye sormaz.

## 9. Bilinen sınırlar ve sonraki adımlar

- Dönem 2020-2030 (bayram tablosu, Diyanet dinî günler listesi). 2031 için Diyanet tarihleri eklenmeli; 2030'da Ramazan iki kez başlar (Ocak ve 26 Aralık), ikincinin bayramı 2031'dedir.
- En kısa dönem: e-ticaret 1 ay, depo 1 hafta, İK 3 ay (`tanim.enKisa`, `tarifSorunlari` → `donemKisa`). Dönem sonu "verinin çekildiği gün"dür; gelecek tarih serbest. **Şöyle daha iyi olur:** eğitimde gerçekçilik istenirse ayrı "veri tarihi" alanı (seçenek C): dönem gelecekte olabilir, veri tarihinden sonraki siparişler "Hazırlanıyor".
- Konum il düzeyinde; **ilçe yok** (kapsam belgesinde il+ilçe yazıyordu, düzeltildi). İlçe eklemek için TÜİK ilçe nüfusu gerekir. **Şöyle daha iyi olur:** önce yalnız büyük 5 ilin ilçeleri.
- Tarayıcıda 1,2 milyon satır sınırı (bellek); daha büyüğü MCP ile.
- Senaryolar birbirinden bağımsız üretilir: sipariş numarası e-ticaret ve depoda aynı biçimde (Türkiye SP2026-0000001, International US-2026-0000001) ama aynı numara iki senaryoda aynı siparişi göstermez.
- Veri değerleri (durum, kanal, il) İngilizce sütun adlarında da Türkçe kalır; çevrilip çevrilmeyeceği ürün kararı bekliyor. Depo görev durumları ASCII büyük harftir (TAMAMLANDI); Sorgu Haritası örnek sorgusu buna bağlı.
- **International (0.5.0) üç senaryoda.** Sınırlar: bölgesel tatiller, hafta sonuna denk gelen tatilin kaydırılması ("observed"), devreden izin, eyalet izin kuralları ve ülkeye göre hastalık izni ücreti modellenmez; kurlar ve ücretler kurgusaldır.
- **HDK personel tarihleri (0.5.0'da bulundu, 0.5.1'de düzeltildi):** kapalı depo HDK'nin eski personelinin işe girişi dönem başına kadar çekildiği için bir kısmı kapanıştan (2024-12-31) sonraya düşüyordu (varsayılan Küçük'te 34 kişiden 2'si, `isten_cikis < ise_giris`); devirde işe başlamadan ayrılanın ayrılışı da girişten önce yazılıyordu (Büyük'te 1 Tuzla satırı). **Hangi karar neye yol açtı:** düzeltme ek rastgele çekiliş yapmaz; kapanıştan sonraya düşen giriş `girisDuzelt` ile [ilk, kapanış − 30] aralığına katlanır. Böylece rastgele sayı akışı ve geri kalan bütün veri aynı kalır, aynı tohum yalnız bozuk satırlarda farklı tarih verir. Yeniden çekmek (International'daki gibi aralığı baştan doğru kurmak) HDK'nin bütün satırlarını ve sonraki kişilerin adlarını değiştirirdi. **Koruma:** Türkiye depo kontrollerinde "Personelin ayrılışı işe girişinden önce" ve "Kapalı depoya kapanış günü ya da sonrasında işe giriş" satırları; `tests/hdk-personel.test.mjs` değişikliğin yalnız iki sütunla sınırlı kaldığını 0.5.0 anlık görüntüsüyle denetler.
- Ayarlar yalnız bu tarayıcıda (localStorage) saklanır; başka cihaza tarif dosyasıyla taşınır.
- Senaryo eklemek kolay ama elle; "kendi şemanı tanımla" yok (bilinçli: tutarlılık kuralları senaryoya özgü).
- Sonraki: Kesit SQL'e "bu setle çalış" bağlantısı, Power BI şablonu (.pbit) ile birlikte paket.

## 10. Mülakat soruları

**Neden gerçek veriyi maskelemek yerine sıfırdan üretiyorsun?** Maskeleme gerçek dağılımı ve bazen gerçek kişiyi taşır (nadir bir il + yaş + meslek kişiyi tanıtabilir). Üretilen veride gerçek kişi yoktur, istenen özellik (iade oranı, mevsim) ayarlanabilir ve tohumla herkes aynı veriyi alır.

**Aynı tohum neden aynı veriyi veriyor; bir ayarı değiştirince neden her şey değişmiyor?** Rastgelelik tohumdan türetilen deterministik bir dizi. Her tablo ana tohum + tablo adının karmasından kendi alt akışını alır; iade ayarı yalnız iade akışının çağrı sayısını değiştirir.

**Verinin gerçekçi olduğunu nasıl kanıtlıyorsun?** Hedef/gerçekleşen tablosu ve testler: hedef oranlar toleransta, Kasım zirvesi, bayram düşüşü, il payı nüfusla orantılı. Bütünlük için 150 farklı üretimde sıfır ihlal.

**Kirli sürümün cevap anahtarı doğru mu, nasıl bilirsin?** Anahtardaki her kirli değer dosyada aynen var (test) ve anahtar tersten uygulanınca veri temiz sürüme birebir dönüyor (test). Anahtar eksik olsaydı geri dönüş tutmazdı.

**Excel dosyasını kütüphanesiz nasıl yazdın?** .xlsx bir zip; içinde çalışma kitabı, sayfalar ve stil XML'leri var. Metni hücre içinde (`inlineStr`), tarihi seri sayı + tarih biçimiyle yazdım. Böylece paylaşılan metin tablosu gerekmedi ve tek geçişte yazıldı.

**SQL betiğinde yabancı anahtarlar neden en sonda?** Tablo oluşturma sırasında FK olsaydı veri ekleme sırası tam doğru olmalıydı (kendine bağlı `yonetici_id` bunu zorlaştırır). Sonda eklenince sıra önemsiz olur ve veritabanı tüm veriyi bir kez denetler.

**CSV formül enjeksiyonu nedir?** `=HYPERLINK(...)` ile başlayan bir hücre Excel'de formül olarak çalışır. Kullanıcıdan ya da kirli veriden gelen metin başına `'` eklenerek düz metne çevrilir; negatif sayı metni (`-1.234,50`) bozulmasın diye ayrı kural var.

**Depoda verim neden ilk denemede 64 çıktı?** Görev süresi lognormal; ortalaması ortancadan büyük. Ayrıca görevler arasında boşluk var. Hedef verimi ortancaya koymak yetmedi; boşluk ve dağılım etkisini hesaba katan bir kalibrasyon formülü yazdım ve testle hedefin toleransında kaldığını doğruladım.

**Neden sunucu yok?** Kalıcı veri, giriş, paylaşım yok; üretim tarayıcıda 1-2 sn. Sunucu hem maliyet hem "veri nereye gidiyor" sorusu getirirdi. Büyük üretim ihtiyacı MCP ile kullanıcının kendi bilgisayarında karşılanıyor.

**"Kodu yapay zekâ yazdıysa sen ne yaptın?"** Kararları verdim: Türkçe ve İngilizce sürümün ayrı veri üretmesi, Türkiye verisinin aynı kalması bunlardan biri ve kaydı var. Üretilen veriye "bu depoda böyle olur mu?" diye bakmak da kodun yapamadığı kısım.

**"Zayıf yanı ne?"** Kendi tablo yapını tanımlayamıyorsun; üç hazır senaryo var. Tutarlılık kuralları senaryoya özgü olduğu için bunu bilerek açmadık.

**"Bugün baştan yapsan?"** Dış ölçülerle karşılaştırmayı ilk sürüme koyardım. Kargo süresi ve ücretler 0.7.0'a kadar gerçekten uzaktı, çünkü yalnız kendi hedefimize bakıyorduk.

## 11. Kendini test et

<details><summary>1. Tarayıcıda 250 bin satır üretilirken sayfa neden donmaz?</summary>Üretim Web Worker'da çalışır; ana iş parçacığı yalnız ilerleme mesajlarını ve özeti alır.</details>
<details><summary>2. Anahtardaki <code>satir</code> neden dizi indeksinden 2 fazla?</summary>Dosyada 1. satır başlık; satır numaraları 1'den başlar. İndeks 0 → dosya satırı 2.</details>
<details><summary>3. Kirli sürüm SQL'de neden <code>_ham</code> tablolara gider?</summary>Kirli değerler (metin olarak sayı, farklı tarih biçimi) tipli sütuna yüklenemez; her şey metin olarak yüklenir, temizlik SQL'de yapılır.</details>
<details><summary>4. 2019 dönemi neden reddediliyor?</summary>Bayram tarihleri 2020-2030 için tanımlı; dışarısında sessizce yanlış (bayramsız) veri üretmek yerine açık hata verilir.</details>
<details><summary>5. MCP sunucusu sembolik bağlantıyla izinli klasör dışına yazabilir mi?</summary>Hayır; hedefin üst klasörü <code>realpath</code> ile çözülür ve izinli köklerle karşılaştırılır.</details>

## 12. Elle yapılacak alıştırma

**Değişiklik:** `web/js/sozluk.js` içinde `KARGO` listesine yeni bir (kurgusal) kargo firması ekle ve ağırlığını ver. Sonra `cd mcp && npm test` çalıştır: tekrar üretilebilirlik testi yine geçmeli, ama gonderi tablosunun içeriği değişmiş olmalı (neden müşteri tablosu değişmedi? → alt tohum).

**5 dakikalık demo akışı:**
1. Sayfa açılır açılmaz örnek set: "26 bin satır, bütünlük kontrolleri geçti."
2. Eğilim sekmesi: Kasım zirvesi, bayram düşüşleri: "Rastgele değil, Türkiye takvimi."
3. Kirlilik Ağır → Önizleme'de kirli hücreler işaretli → Cevap anahtarı: "Alıştırmanın cevabı hazır."
4. Zip indir, SQL'i aç: tablo + veri + yabancı anahtar.
5. MCP: Claude'a "depo verisi üret" de, klasörde aynı yapı.

**Bozarak öğren (yerel kopyada):** `rng.js` içindeki `alt(ad)` satırını `return this;` yap, `npm test` çalıştır. "tekrar üretilebilirlik" testi kızarır: artık bir tablonun ayarı ötekileri kaydırıyor. Geri al.

### Kavram sözlüğü

| Terim | Sade anlamı |
|---|---|
| Sentetik veri | Kurala göre üretilmiş, gerçek kişiye ait olmayan veri |
| Tohum | Rastgele üretimin başlangıç numarası; aynısı aynı veriyi verir |
| Birincil anahtar | Satırın sicil numarası |
| Yabancı anahtar | Başka tablodaki satırı gösteren numara; karşılığı yoksa "yetim" kayıttır |
| Cevap anahtarı | Kirli dosyada hangi hücrenin bozulduğunu yazan liste |
| Lognormal, Zipf | Çoğu küçük, azı çok büyük olan dağılımlar; sepet tutarı ve ürün satışı böyledir |
| Tarif | Ayarların dosyası; aynı veriyi yeniden üretmeye yeter |
| Diyalekt | SQL'in SQL Server, Oracle gibi farklı yazımları |

## 13. Değişiklik günlüğü

- **2026-12-24 · 0.8.0:** Depo verisinde mola (yemek 30 dk, iki çay), `urun_kodu`, ürün başına sabit raf adresi ve koridor sırasında toplama (SNT-01, SNT-02); ortak kural `depo-ortak.js`. Yan bulgu: sabah vardiyası 16.00'dan sonraya taşıyordu, düzeldi. 2027 asgari ücreti tabloda; varsayılan taban artık tablodaki son yılı kendisi bulur.
- **2026-12-24 · 0.7.2:** Giriş metni ve README üç senaryodaki uluslararası veriyi anlatıyor; kapsam cümlesi testle koda bağlandı. Belge `PROJE_REHBERI.md` adından `PROJE.md`'ye geçti; veri modeli, ölçülen sayılar, değişiklik haritası, sorun giderme ve sözlük eklendi.
- **2026-12-23 · 0.7.1:** En büyük İK verisi 85 sn yerine yaklaşık 8 sn; ekipler yaklaşık 15 kişi.
- **2026-12-22 · 0.7.0:** Kargo süresi ve İK ücretleri resmî ölçülere çekildi (aşağıda).
- **2026-12-19 · 0.6.0:** Dönem 2030'a uzadı (2028–2030 bayram tarihleri); bilinmeyen ayar uyarı olarak söylenir.

- **22 Aralık 2026 · ortak çatı:** Ortak arayüz parçası bağlandı: odaktaki sayı alanı fare tekerleğiyle değişmez.

- **2026-12-15 · 0.5.1:** Türkiye depo personel tarihleri: kapalı HDK'ye kapanıştan sonra işe giriş ve ayrılış < işe giriş düzeltildi (yalnız ilgili satırlarda `ise_giris`/`isten_cikis` değişir), iki yeni kontrol satırı, işe başlamadan ayrılan koruması International'a da eklendi (International verisi değişmedi).
- **2026-12-15 · 0.5.0:** International depo (beş depo + kapalı depo, yerel saat ve vardiya, ülke tatili, Almanya'da pazar kapalı, İngilizce durum kodları) ve International İK (ülkeye göre yıllık izin kuralı ve dayanağı, yerel parada yıllık ücret bandı, şirket geneli zam, USD karşılığı). Bölge seçimi üç senaryoda açık. E-ticaret International'da çıkış deposu ülkesi ve ondalık hatası yalnız para sütunlarında. Türkiye bölgesi bayt bayt aynı.
- **2026-12-15 · 0.4.0:** Veri bölgesi: International e-ticaret (altı ülke, yerel para + USD ve kur tablosu, ülkeye göre ad/şehir/tatil/kargo/iade, İngilizce sabit listeler, 5 yeni kirli tür). Türkiye bölgesi aynı tohumla 0.3.0 ile bayt bayt aynı. Depo ve İK için International kalan iş.

- **2026-12-14 · 0.3.0:** Çok gözlü taramadan kalan maddeler: ad havuzu, benzersiz ürün adı, türe göre desi, kayıtta 18 yaş, iade nedenleri, ayrılan yöneticinin ekibi, 65 yaş sınırı, azalan adet dağılımı, ortak sipariş numarası biçimi, inandırıcı yetim anahtar, her sütuna açıklama, İngilizce dosya adları, onay kutusu boyu, ilişki şemasında Sığdır, paketleme yüzdesi, ayarların hatırlanması.
- **2026-12-14 · 0.2.0:** Çok gözlü tarama düzeltmeleri ve kullanıcı kararları (ayrıntı RELEASE_NOTES.md).
- **2026-11-26 · 0.1.0:** İlk sürüm. Kullanıcı gözüyle inceleme sonrası: telefonda sonuca kaydırma ve "Sonuca git" bağlantısı, doğrulama tablosunun telefona sığması, EN yüzde biçimi, geçersiz tarihlerin varsayılana düşmesi, iki öznitelik kaçışı (güvenlik taraması).

### En büyük veride ne oluyordu? (0.7.1, 23 Aralık 2026)
Her senaryo en büyük boyutuyla üretildi (1 milyonun üstünde satır): yetim yabancı anahtar yok, cevap anahtarı kirli veriyi temizine birebir çeviriyor. İK'da ise iki sorun çıktı. Yönetici ataması her kişi için bütün çalışanları tarıyordu; kişi sayısı iki katına çıkınca süre dört katına çıkıyordu (33 bin kişide 85 sn). Ayrıca herkes ilk uygun yöneticiye bağlanıyordu, 5 bin kişilik veride bir kişinin yüzlerce doğrudan bağlısı oluyordu. `ortak.js`'teki `yoneticiler()` adayları departman ve seviyeye göre ayrı tutar, ekip 15 kişi olunca sıradakine geçer. Test: `tests/buyuk-ik.test.mjs`.

### Gerçekçiliği kim ölçüyor? (0.7.0, 22 Aralık 2026)

"Doğrulama" sekmesi hedef ile gerçekleşeni karşılaştırıyordu, ama hedefi de biz yazmıştık. Veriyi dış kaynaklarla karşılaştırınca iki sayı açık kaldı:

| Ölçü | Bizde | Dış kaynak | Sonuç |
|---|---|---|---|
| Ortalama teslim süresi | 73 saat | 42,2 saat (Ticaret Bakanlığı, 2025) | 46 saate çekildi |
| 2023'te en düşük ücret bandı | 29.260 TL | Asgari ücret 13.414,50 TL; ortalama brüt 23.789 TL (TÜİK) | 15.610 TL; varsayılan dönemin yılına bağlandı |
| Saatte toplanan satır | 45,6 | En iyiler 70 ve üstü (WERC 2025) | Uygun |
| Toplama hatası | %0,39 | En iyilerde %0,32 | Uygun |
| İlk %20 müşterinin ciro payı | %57 | %75 (UCI Online Retail, toptan alıcılar dahil) | Makul: tüketiciye satışta yoğunlaşma daha düşük |

**Ders:** Kendi hedefini tutturmak gerçekçilik kanıtı değildir. **Mülakat sorusu:** "Sentetik verinin gerçekçi olduğunu nasıl savunursun?" Her ana ölçü için bir dış kaynak gösteririm ve testte o kaynakla karşılaştırırım.
