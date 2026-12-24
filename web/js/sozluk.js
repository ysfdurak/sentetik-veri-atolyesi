// Sözlük: iller, adlar, kategoriler ve kurgusal şirket bilgileri.
// İl nüfusları: TÜİK Adrese Dayalı Nüfus Kayıt Sistemi 2023 sonuçları (Wikipedia "Provinces of Turkey by population"
// tablosu üzerinden). Yalnız ağırlık olarak kullanılır; üretilen müşteri sayısı bu oranlarla dağılır.
// Ad ağırlıkları yaklaşıktır: sık kullanılan adlardan derlenmiştir, kesin istatistik değildir. Havuz geniştir (S60: 70 ad ×
// 50 soyadla müşterilerin %64'ü başka bir müşteriyle aynı ad soyadı taşıyordu; yakın kopya alıştırması belirsizleşiyordu).

export const NUFUS_KAYNAK = 'TÜİK ADNKS 2023 il nüfusları';
// [plaka, il, nüfus, bölge]
export const ILLER = [
  [1, 'Adana', 2270298, 'Akdeniz'], [2, 'Adıyaman', 604978, 'Güneydoğu Anadolu'], [3, 'Afyonkarahisar', 751344, 'Ege'], [4, 'Ağrı', 511238, 'Doğu Anadolu'],
  [5, 'Amasya', 339529, 'Karadeniz'], [6, 'Ankara', 5803482, 'İç Anadolu'], [7, 'Antalya', 2696249, 'Akdeniz'], [8, 'Artvin', 172356, 'Karadeniz'],
  [9, 'Aydın', 1161702, 'Ege'], [10, 'Balıkesir', 1273519, 'Marmara'], [11, 'Bilecik', 228058, 'Marmara'], [12, 'Bingöl', 285655, 'Doğu Anadolu'],
  [13, 'Bitlis', 359747, 'Doğu Anadolu'], [14, 'Bolu', 324789, 'Karadeniz'], [15, 'Burdur', 277452, 'Akdeniz'], [16, 'Bursa', 3214571, 'Marmara'],
  [17, 'Çanakkale', 570499, 'Marmara'], [18, 'Çankırı', 205501, 'İç Anadolu'], [19, 'Çorum', 528351, 'Karadeniz'], [20, 'Denizli', 1059082, 'Ege'],
  [21, 'Diyarbakır', 1818133, 'Güneydoğu Anadolu'], [22, 'Edirne', 419913, 'Marmara'], [23, 'Elazığ', 604411, 'Doğu Anadolu'], [24, 'Erzincan', 243399, 'Doğu Anadolu'],
  [25, 'Erzurum', 749993, 'Doğu Anadolu'], [26, 'Eskişehir', 915418, 'İç Anadolu'], [27, 'Gaziantep', 2164134, 'Güneydoğu Anadolu'], [28, 'Giresun', 461712, 'Karadeniz'],
  [29, 'Gümüşhane', 148539, 'Karadeniz'], [30, 'Hakkâri', 287625, 'Doğu Anadolu'], [31, 'Hatay', 1544640, 'Akdeniz'], [32, 'Isparta', 449777, 'Akdeniz'],
  [33, 'Mersin', 1938389, 'Akdeniz'], [34, 'İstanbul', 15655924, 'Marmara'], [35, 'İzmir', 4479525, 'Ege'], [36, 'Kars', 278335, 'Doğu Anadolu'],
  [37, 'Kastamonu', 388990, 'Karadeniz'], [38, 'Kayseri', 1445683, 'İç Anadolu'], [39, 'Kırklareli', 377156, 'Marmara'], [40, 'Kırşehir', 247179, 'İç Anadolu'],
  [41, 'Kocaeli', 2102907, 'Marmara'], [42, 'Konya', 2320241, 'İç Anadolu'], [43, 'Kütahya', 575674, 'Ege'], [44, 'Malatya', 742725, 'Doğu Anadolu'],
  [45, 'Manisa', 1475716, 'Ege'], [46, 'Kahramanmaraş', 1116618, 'Akdeniz'], [47, 'Mardin', 888874, 'Güneydoğu Anadolu'], [48, 'Muğla', 1066736, 'Ege'],
  [49, 'Muş', 399879, 'Doğu Anadolu'], [50, 'Nevşehir', 315994, 'İç Anadolu'], [51, 'Niğde', 377080, 'İç Anadolu'], [52, 'Ordu', 775800, 'Karadeniz'],
  [53, 'Rize', 350506, 'Karadeniz'], [54, 'Sakarya', 1098115, 'Marmara'], [55, 'Samsun', 1377546, 'Karadeniz'], [56, 'Siirt', 347412, 'Güneydoğu Anadolu'],
  [57, 'Sinop', 229716, 'Karadeniz'], [58, 'Sivas', 650401, 'İç Anadolu'], [59, 'Tekirdağ', 1167059, 'Marmara'], [60, 'Tokat', 606934, 'Karadeniz'],
  [61, 'Trabzon', 824352, 'Karadeniz'], [62, 'Tunceli', 89317, 'Doğu Anadolu'], [63, 'Şanlıurfa', 2213964, 'Güneydoğu Anadolu'], [64, 'Uşak', 377001, 'Ege'],
  [65, 'Van', 1127612, 'Doğu Anadolu'], [66, 'Yozgat', 420699, 'İç Anadolu'], [67, 'Zonguldak', 591492, 'Karadeniz'], [68, 'Aksaray', 438504, 'İç Anadolu'],
  [69, 'Bayburt', 86047, 'Karadeniz'], [70, 'Karaman', 263960, 'İç Anadolu'], [71, 'Kırıkkale', 285744, 'İç Anadolu'], [72, 'Batman', 647205, 'Güneydoğu Anadolu'],
  [73, 'Şırnak', 570745, 'Güneydoğu Anadolu'], [74, 'Bartın', 207238, 'Karadeniz'], [75, 'Ardahan', 92819, 'Doğu Anadolu'], [76, 'Iğdır', 209738, 'Doğu Anadolu'],
  [77, 'Yalova', 304780, 'Marmara'], [78, 'Karabük', 255242, 'Karadeniz'], [79, 'Kilis', 155179, 'Güneydoğu Anadolu'], [80, 'Osmaniye', 557666, 'Akdeniz'],
  [81, 'Düzce', 409865, 'Karadeniz']
];
// Kocaeli/İstanbul deposundan bölgelere kargo süresi (iş günü, en az–en çok). Gerekçe: anlaşmalı kargo
// firmalarının "aynı bölge ertesi gün, uzak bölge 3-5 gün" taahhüt aralığına yakın; kesin değer değildir.
// Kargoya verilişten teslime iş günü. Dayanak: Ticaret Bakanlığı "Türkiye'de e-Ticaretin Görünümü" 2025: ortalama teslim süresi 42,2 saat
// (iki yıl önce 46). 0.7.0'a kadar bölge aralıkları tahminle yazılmıştı ve ortalama 73 saat çıkıyordu (gerçek veriyle sınama, 22 Aralık 2026).
export const KARGO_GUN = { 'Marmara': [1, 1], 'Ege': [1, 2], 'İç Anadolu': [1, 2], 'Karadeniz': [1, 3], 'Akdeniz': [1, 3], 'Doğu Anadolu': [2, 3], 'Güneydoğu Anadolu': [2, 3] };
// Aylık brüt asgari ücret, yıl sonunda geçerli olan (TL; Asgari Ücret Tespit Komisyonu kararları). Taban ücretin varsayılanı buna göre bulunur.
export const ASGARI_BRUT = { 2020: 2943, 2021: 3577.5, 2022: 6471, 2023: 13414.5, 2024: 20002.5, 2025: 26005.5, 2026: 33030, 2027: 42966 };

export const KADIN = [
  ['Fatma', 30], ['Ayşe', 25], ['Emine', 20], ['Hatice', 18], ['Zeynep', 18], ['Elif', 16], ['Meryem', 10], ['Zehra', 9], ['Şerife', 8], ['Merve', 10],
  ['Esra', 8], ['Büşra', 8], ['Kübra', 7], ['Özlem', 7], ['Yasemin', 7], ['Sultan', 7], ['Hanife', 6], ['Hacer', 6], ['Melek', 6], ['Tuğba', 6],
  ['Ebru', 6], ['Esma', 6], ['Leyla', 5], ['Gülsüm', 5], ['Derya', 5], ['Songül', 5], ['Sevgi', 5], ['Ecrin', 5], ['Defne', 5], ['Selin', 5],
  ['İrem', 5], ['Gamze', 5], ['Sibel', 5], ['Nur', 4], ['Asel', 3], ['Rabia', 4], ['Sevda', 4], ['Aysel', 4], ['Dilek', 4], ['Nurcan', 4],
  ['Gülay', 4], ['Filiz', 4], ['Aynur', 4], ['Nermin', 4], ['Hülya', 4], ['Serap', 4], ['Pınar', 4], ['Gizem', 4], ['Ceren', 4], ['Seda', 4],
  ['Burcu', 4], ['Aslı', 4], ['Duygu', 4], ['Nazlı', 4], ['Ezgi', 4], ['Damla', 4], ['Buse', 4], ['Tuba', 4], ['Hande', 4], ['Cansu', 4], ['Ece', 3],
  ['Melike', 3], ['Beyza', 3], ['Sude', 3], ['Eylül', 3], ['Azra', 3], ['Nisa', 3], ['Ela', 3], ['Ada', 3], ['Asya', 3], ['Zümra', 3], ['Nehir', 3],
  ['Yaren', 3], ['Berra', 3], ['Feyza', 3], ['Şeyma', 3], ['Rümeysa', 3], ['Sümeyye', 3], ['Havva', 3], ['Saadet', 3], ['Nuray', 3], ['Necla', 3],
  ['Şükran', 3], ['Sevim', 3], ['Kevser', 3], ['Cennet', 2], ['Gönül', 2], ['Nurten', 2], ['Birsen', 2], ['Meltem', 2], ['Arzu', 2], ['Tülay', 2],
  ['Gül', 2], ['Şule', 2], ['Aylin', 2], ['Didem', 2], ['Banu', 2], ['Bahar', 2], ['Neslihan', 2], ['Eda', 2], ['İlknur', 2], ['Esin', 2],
  ['Fadime', 2], ['Ümmühan', 2], ['Dudu', 2], ['Nazife', 2], ['Saniye', 2], ['Fatoş', 2], ['Selma', 2], ['Sevil', 2], ['Nilay', 2], ['Özge', 2],
  ['Tuğçe', 2], ['Sinem', 2], ['Yağmur', 2], ['Simge', 2], ['Begüm', 2], ['İpek', 2], ['Elvan', 2], ['Nuran', 2], ['Gülşen', 2], ['Zeliha', 2],
  ['Rukiye', 2], ['Medine', 2], ['Nesrin', 2], ['Perihan', 2], ['Canan', 2], ['Hilal', 2], ['Nergis', 2], ['Aleyna', 2], ['Ebrar', 2], ['Elçin', 2],
  ['Gülten', 2], ['Sevinç', 2], ['Yeter', 2]
];
export const ERKEK = [
  ['Mehmet', 32], ['Mustafa', 26], ['Ahmet', 22], ['Ali', 20], ['Hüseyin', 18], ['Hasan', 17], ['İbrahim', 15], ['Yusuf', 14], ['İsmail', 12],
  ['Murat', 12], ['Osman', 10], ['Ömer', 10], ['Ramazan', 9], ['Abdullah', 9], ['Emre', 9], ['Halil', 8], ['Süleyman', 8], ['Burak', 8], ['Mahmut', 7],
  ['Recep', 7], ['Fatih', 7], ['Salih', 6], ['Kadir', 6], ['Hakan', 6], ['Kemal', 6], ['Emir', 6], ['Furkan', 6], ['Serkan', 5], ['Yiğit', 5],
  ['Berat', 5], ['Onur', 5], ['Can', 5], ['Uğur', 5], ['Eymen', 4], ['Cem', 4], ['Yasin', 4], ['Erkan', 4], ['Volkan', 4], ['Gökhan', 4], ['Tolga', 4],
  ['Barış', 4], ['Serdar', 4], ['Sinan', 4], ['Tuncay', 4], ['Orhan', 4], ['Cengiz', 4], ['Ercan', 4], ['Erdem', 4], ['Engin', 4], ['Levent', 4],
  ['Kaan', 4], ['Oğuz', 4], ['Batuhan', 4], ['Enes', 4], ['Yunus', 4], ['Muhammed', 4], ['Mert', 4], ['Ege', 4], ['Alp', 4], ['Arda', 4], ['Doruk', 3],
  ['Kerem', 3], ['Çağrı', 3], ['Tunahan', 3], ['Selim', 3], ['Zafer', 3], ['Metin', 3], ['Nihat', 3], ['Adem', 3], ['Bekir', 3], ['Cemal', 3],
  ['Davut', 3], ['Erhan', 3], ['Ferhat', 3], ['Gürkan', 3], ['Hamza', 3], ['İlker', 3], ['Kenan', 3], ['Kürşat', 3], ['Lütfi', 3], ['Mesut', 3],
  ['Necati', 3], ['Okan', 3], ['Rıza', 3], ['Sedat', 3], ['Şükrü', 2], ['Taner', 2], ['Tarık', 2], ['Umut', 2], ['Vedat', 2], ['Veli', 2],
  ['Yakup', 2], ['Zeki', 2], ['Abdurrahman', 2], ['Bayram', 2], ['Cihan', 2], ['Coşkun', 2], ['Dursun', 2], ['Eren', 2], ['Fikret', 2], ['Güven', 2],
  ['Hayati', 2], ['İsa', 2], ['Kazım', 2], ['Musa', 2], ['Nuri', 2], ['Oktay', 2], ['Rıdvan', 2], ['Sami', 2], ['Tamer', 2], ['Turgut', 2],
  ['Ufuk', 2], ['Erol', 2], ['Ayhan', 2], ['Bülent', 2], ['Hikmet', 2], ['Kubilay', 2], ['Mücahit', 2], ['Talha', 2], ['Ozan', 2], ['Aras', 2],
  ['Baran', 2], ['Çetin', 2], ['Gökay', 2], ['Harun', 2], ['İsmet', 2], ['Koray', 2], ['Faruk', 2], ['Sefa', 2], ['Tayfun', 2]
];
export const SOYAD = [
  ['Yılmaz', 30], ['Kaya', 22], ['Demir', 21], ['Şahin', 19], ['Çelik', 19], ['Yıldız', 17], ['Yıldırım', 17], ['Öztürk', 16], ['Aydın', 16],
  ['Özdemir', 15], ['Arslan', 14], ['Doğan', 14], ['Kılıç', 13], ['Aslan', 12], ['Çetin', 12], ['Kara', 12], ['Koç', 11], ['Kurt', 11], ['Özkan', 10],
  ['Şimşek', 10], ['Polat', 9], ['Özcan', 9], ['Korkmaz', 9], ['Çakır', 8], ['Erdoğan', 8], ['Yavuz', 8], ['Can', 8], ['Acar', 7], ['Şen', 7],
  ['Aktaş', 7], ['Güler', 7], ['Yalçın', 7], ['Güneş', 7], ['Bozkurt', 6], ['Bulut', 6], ['Keskin', 6], ['Ünal', 6], ['Turan', 6], ['Gül', 6],
  ['Özer', 6], ['Işık', 5], ['Kaplan', 5], ['Avcı', 5], ['Sarı', 5], ['Tekin', 5], ['Taş', 5], ['Köse', 5], ['Yüksel', 5], ['Ateş', 5], ['Aksoy', 5],
  ['Ay', 4], ['Altun', 4], ['Altıntaş', 4], ['Akın', 4], ['Akgül', 4], ['Akbulut', 4], ['Aksu', 4], ['Arık', 4], ['Ayhan', 4], ['Baş', 4],
  ['Başaran', 4], ['Bayram', 4], ['Bilgin', 4], ['Bilgiç', 4], ['Bozdağ', 4], ['Ceylan', 4], ['Coşkun', 4], ['Çiftçi', 4], ['Çolak', 4],
  ['Demirci', 4], ['Demirel', 4], ['Dinç', 4], ['Duman', 4], ['Durmaz', 4], ['Ekinci', 4], ['Erdem', 4], ['Eren', 4], ['Ergün', 4], ['Erol', 4],
  ['Ersoy', 4], ['Gök', 4], ['Gökçe', 4], ['Gündoğdu', 4], ['Gündüz', 4], ['Gürbüz', 4], ['Gürsoy', 4], ['İnce', 4], ['Karaca', 4], ['Karakaya', 3],
  ['Karataş', 3], ['Kartal', 3], ['Kılınç', 3], ['Kıraç', 3], ['Kocabaş', 3], ['Kocaman', 3], ['Korkut', 3], ['Kurtuluş', 3], ['Metin', 3],
  ['Oral', 3], ['Oruç', 3], ['Öz', 3], ['Özbek', 3], ['Özen', 3], ['Özgür', 3], ['Özmen', 3], ['Pehlivan', 3], ['Sağlam', 3], ['Sevim', 3],
  ['Soylu', 3], ['Sönmez', 3], ['Şeker', 3], ['Tan', 3], ['Taşdemir', 3], ['Tatlı', 3], ['Temel', 3], ['Tok', 3], ['Toprak', 3], ['Tuncer', 3],
  ['Turgut', 3], ['Uçar', 3], ['Uysal', 3], ['Uzun', 3], ['Ünlü', 3], ['Varol', 3], ['Yaman', 3], ['Yazıcı', 3], ['Yener', 2], ['Yetkin', 2],
  ['Yiğit', 2], ['Yurt', 2], ['Yücel', 2], ['Zengin', 2], ['Akçay', 2], ['Alkan', 2], ['Atalay', 2], ['Balcı', 2], ['Benli', 2], ['Cömert', 2],
  ['Çakmak', 2], ['Çınar', 2], ['Dağ', 2], ['Deniz', 2], ['Er', 2], ['Erbaş', 2], ['Esen', 2], ['Genç', 2], ['Güzel', 2], ['Kahraman', 2],
  ['Karagöz', 2], ['Koçak', 2], ['Köksal', 2], ['Kuş', 2], ['Meriç', 2], ['Mutlu', 2], ['Okur', 2], ['Önal', 2], ['Özkaya', 2], ['Parlak', 2],
  ['Sarıkaya', 2], ['Savaş', 2], ['Selçuk', 2], ['Sezer', 2], ['Taşkın', 2], ['Topal', 2], ['Topçu', 2], ['Türk', 2], ['Uslu', 2], ['Yağız', 2],
  ['Yalın', 2], ['Yaşar', 2], ['Yörük', 2], ['Akdağ', 2], ['Aktürk', 2], ['Bakır', 2], ['Berber', 2], ['Bozkaya', 2], ['Cebeci', 2], ['Çağlar', 2],
  ['Durmuş', 2], ['Elmas', 2], ['Erkan', 2], ['Gedik', 2], ['Gezer', 2], ['Karabulut', 2], ['Kaçar', 2], ['Kalkan', 2], ['Kandemir', 2],
  ['Kılıçarslan', 2], ['Kocatürk', 2], ['Kurnaz', 2], ['Oğuz', 2], ['Özdoğan', 2], ['Sevinç', 2], ['Sungur', 2], ['Şentürk', 2], ['Tekeli', 2],
  ['Tunç', 2], ['Uğur', 2], ['Ural', 2], ['Yazgan', 2], ['Yeşil', 2], ['Zorlu', 2]
];
// RFC 2606 / 6761: .test alan adları hiçbir gerçek e-posta adresine karşılık gelmez
export const E_POSTA_ALANI = ['ornek.test', 'posta.test', 'eposta.test'];

// Yıldız Ev & Yaşam (kurgusal) kategorileri. Fiyat: dönem başındaki ortanca liste fiyatı (TL) ve log-normal sigma;
// iade: satır başına iade olasılığı (varsayılan %7 genel orana göre ölçeklenir); pay: satış adedi payı.
// Desi ürün türüne göredir (URUN_DESI): aynı türdeki iki ürünün desisi birbirine yakın olur (S62; eskiden kategori aralığından
// rastgele geliyordu, bir halı 3, bir bornoz 14 desi çıkıyordu).
export const KATEGORILER = [
  { ad: 'Mobilya', kod: 'MOB', fiyat: 4500, sigma: 0.5, iade: 0.06, pay: 0.12, urunler: ['Koltuk Takımı', 'Üçlü Kanepe', 'Berjer', 'Yemek Masası', 'Sandalye (2\'li)', 'TV Ünitesi', 'Kitaplık', 'Çalışma Masası', 'Gardırop', 'Komodin', 'Orta Sehpa', 'Baza Seti'] },
  { ad: 'Ev Tekstili', kod: 'TEK', fiyat: 650, sigma: 0.55, iade: 0.12, pay: 0.26, urunler: ['Nevresim Takımı', 'Yorgan', 'Yastık (2\'li)', 'Battaniye', 'Pike Takımı', 'Halı', 'Kilim', 'Fon Perde', 'Havlu Seti', 'Bornoz', 'Masa Örtüsü', 'Kırlent Kılıfı'] },
  { ad: 'Mutfak', kod: 'MUT', fiyat: 550, sigma: 0.6, iade: 0.04, pay: 0.24, urunler: ['Tencere Seti', 'Döküm Tava', 'Çaydanlık', 'Türk Kahvesi Makinesi', 'Yemek Takımı', 'Bardak Seti', 'Çatal Kaşık Seti', 'Saklama Kabı Seti', 'Kesme Tahtası', 'Bıçak Seti', 'Fırın Kabı', 'Termos'] },
  { ad: 'Aydınlatma', kod: 'AYD', fiyat: 900, sigma: 0.55, iade: 0.05, pay: 0.1, urunler: ['Avize', 'Lambader', 'Masa Lambası', 'Aplik', 'Spot Lamba', 'LED Şerit', 'Gece Lambası', 'Sarkıt Lamba'] },
  { ad: 'Dekorasyon', kod: 'DEK', fiyat: 380, sigma: 0.6, iade: 0.07, pay: 0.18, urunler: ['Duvar Aynası', 'Kanvas Tablo', 'Vazo', 'Mum Seti', 'Duvar Saati', 'Biblo', 'Çerçeve Seti', 'Saksı', 'Yapay Çiçek', 'Dekoratif Tepsi'] },
  { ad: 'Banyo', kod: 'BAN', fiyat: 320, sigma: 0.5, iade: 0.05, pay: 0.1, urunler: ['Banyo Paspası', 'Duş Perdesi', 'Sabunluk Seti', 'Havluluk', 'Banyo Dolabı', 'Çamaşır Sepeti', 'Diş Fırçalık', 'Banyo Rafı'] }
];
// Ürün türüne göre desi aralığı (en az, en çok). Desi = en × boy × yükseklik (cm) / 3000; kargo fiyatlandırmasındaki
// hacimsel ağırlık. Değerler paketli ürün için yaklaşıktır, kesin ölçü değildir.
export const URUN_DESI = {
  'Koltuk Takımı': [180, 300], 'Üçlü Kanepe': [120, 200], 'Berjer': [50, 80], 'Yemek Masası': [60, 110], 'Sandalye (2\'li)': [25, 40], 'TV Ünitesi': [45, 90],
  'Kitaplık': [40, 80], 'Çalışma Masası': [35, 60], 'Gardırop': [150, 250], 'Komodin': [12, 25], 'Orta Sehpa': [15, 35], 'Baza Seti': [120, 200],
  'Nevresim Takımı': [2, 4], 'Yorgan': [8, 14], 'Yastık (2\'li)': [6, 10], 'Battaniye': [4, 8], 'Pike Takımı': [3, 5], 'Halı': [10, 30],
  'Kilim': [5, 12], 'Fon Perde': [2, 5], 'Havlu Seti': [2, 4], 'Bornoz': [2, 4], 'Masa Örtüsü': [1, 2], 'Kırlent Kılıfı': [1, 1],
  'Tencere Seti': [6, 12], 'Döküm Tava': [2, 4], 'Çaydanlık': [3, 5], 'Türk Kahvesi Makinesi': [2, 4], 'Yemek Takımı': [8, 15], 'Bardak Seti': [2, 5],
  'Çatal Kaşık Seti': [1, 3], 'Saklama Kabı Seti': [2, 5], 'Kesme Tahtası': [1, 2], 'Bıçak Seti': [1, 3], 'Fırın Kabı': [2, 4], 'Termos': [1, 2],
  'Avize': [8, 20], 'Lambader': [10, 18], 'Masa Lambası': [2, 5], 'Aplik': [1, 3], 'Spot Lamba': [1, 2], 'LED Şerit': [1, 1], 'Gece Lambası': [1, 1], 'Sarkıt Lamba': [3, 8],
  'Duvar Aynası': [5, 12], 'Kanvas Tablo': [3, 8], 'Vazo': [2, 4], 'Mum Seti': [1, 2], 'Duvar Saati': [2, 3], 'Biblo': [1, 2], 'Çerçeve Seti': [1, 3],
  'Saksı': [2, 6], 'Yapay Çiçek': [2, 5], 'Dekoratif Tepsi': [1, 3],
  'Banyo Paspası': [1, 2], 'Duş Perdesi': [1, 2], 'Sabunluk Seti': [1, 2], 'Havluluk': [2, 4], 'Banyo Dolabı': [15, 30], 'Çamaşır Sepeti': [3, 6],
  'Diş Fırçalık': [1, 1], 'Banyo Rafı': [2, 5]
};
export const SERI = ['Ada', 'Lina', 'Nova', 'Mira', 'Defne', 'Ela', 'Ege', 'Pera', 'Truva', 'Mavi', 'Kumsal', 'Çınar', 'Lale', 'Zeytin', 'Asya', 'Bade', 'Selvi', 'Yaren'];
export const RENK = ['Antrasit', 'Krem', 'Beyaz', 'Gri', 'Lacivert', 'Yeşil', 'Bej', 'Siyah', 'Ceviz', 'Meşe', 'Hardal', 'Pudra'];
// Kurgusal kargo firmaları ve ödeme yöntemleri (gerçek marka adı kullanılmaz)
export const KARGO = [['Kuzey Kargo', 0.38], ['Martı Ekspres', 0.27], ['Anadolu Hızlı', 0.22], ['Ege Lojistik', 0.13]];
export const ODEME = [['Kredi kartı', 0.70], ['Banka kartı', 0.12], ['Kapıda ödeme', 0.08], ['Havale/EFT', 0.05], ['Dijital cüzdan', 0.05]];
export const IADE_NEDEN = { 'Ev Tekstili': [['Ölçü uymadı', 0.35], ['Renk farklı geldi', 0.2], ['Beklentiyi karşılamadı', 0.25], ['Hasarlı geldi', 0.1], ['Vazgeçtim', 0.1]],
  _: [['Hasarlı geldi', 0.3], ['Beklentiyi karşılamadı', 0.3], ['Yanlış ürün gönderildi', 0.1], ['Vazgeçtim', 0.2], ['Ölçü uymadı', 0.1]] };

// Depolar (Yıldız Ev & Yaşam). HDK 2024 sonunda kapandı: aktif = 0 (raporlarda "aktif" süzgecinin anlamı olsun)
export const DEPOLAR = [
  { kod: 'TZL', ad: 'Tuzla Ana Depo', il: 'İstanbul', alan: 32000, pay: 0.42, aktif: 1, acilis: '2018-03-01' },
  { kod: 'GBZ', ad: 'Gebze Aktarma Deposu', il: 'Kocaeli', alan: 18000, pay: 0.22, aktif: 1, acilis: '2021-09-01' },
  { kod: 'SNC', ad: 'Sincan Bölge Deposu', il: 'Ankara', alan: 14000, pay: 0.2, aktif: 1, acilis: '2019-05-01' },
  { kod: 'KML', ad: 'Kemalpaşa Bölge Deposu', il: 'İzmir', alan: 12000, pay: 0.16, aktif: 1, acilis: '2022-02-01' },
  { kod: 'HDK', ad: 'Hadımköy Eski Depo', il: 'İstanbul', alan: 9000, pay: 0, aktif: 0, acilis: '2015-01-01', kapanis: '2024-12-31' }
];
export const VARDIYALAR = [{ kod: 'Sabah', bas: 8 * 3600, verim: 1.0 }, { kod: 'Akşam', bas: 16 * 3600, verim: 0.97 }, { kod: 'Gece', bas: 0, verim: 0.9 }];
