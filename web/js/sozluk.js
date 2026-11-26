// Sözlük: iller, adlar, kategoriler ve kurgusal şirket bilgileri.
// İl nüfusları: TÜİK Adrese Dayalı Nüfus Kayıt Sistemi 2023 sonuçları (Wikipedia "Provinces of Turkey by population"
// tablosu üzerinden). Yalnız ağırlık olarak kullanılır; üretilen müşteri sayısı bu oranlarla dağılır.
// Ad ağırlıkları yaklaşıktır: sık kullanılan adlardan derlenmiştir, kesin istatistik değildir.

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
export const KARGO_GUN = { 'Marmara': [1, 2], 'Ege': [2, 3], 'İç Anadolu': [2, 3], 'Karadeniz': [2, 4], 'Akdeniz': [2, 4], 'Doğu Anadolu': [3, 5], 'Güneydoğu Anadolu': [3, 5] };

export const KADIN = [['Fatma', 30], ['Ayşe', 25], ['Emine', 20], ['Hatice', 18], ['Zeynep', 18], ['Elif', 16], ['Meryem', 10], ['Zehra', 9], ['Şerife', 8], ['Merve', 10], ['Esra', 8], ['Büşra', 8], ['Kübra', 7], ['Özlem', 7], ['Yasemin', 7], ['Sultan', 7], ['Hanife', 6], ['Hacer', 6], ['Melek', 6], ['Tuğba', 6], ['Ebru', 6], ['Esma', 6], ['Leyla', 5], ['Gülsüm', 5], ['Derya', 5], ['Songül', 5], ['Sevgi', 5], ['Ecrin', 5], ['Defne', 5], ['Selin', 5], ['İrem', 5], ['Gamze', 5], ['Sibel', 5], ['Nur', 4], ['Asel', 3]];
export const ERKEK = [['Mehmet', 32], ['Mustafa', 26], ['Ahmet', 22], ['Ali', 20], ['Hüseyin', 18], ['Hasan', 17], ['İbrahim', 15], ['Yusuf', 14], ['İsmail', 12], ['Murat', 12], ['Osman', 10], ['Ömer', 10], ['Ramazan', 9], ['Abdullah', 9], ['Emre', 9], ['Halil', 8], ['Süleyman', 8], ['Burak', 8], ['Mahmut', 7], ['Recep', 7], ['Fatih', 7], ['Salih', 6], ['Kadir', 6], ['Hakan', 6], ['Kemal', 6], ['Emir', 6], ['Furkan', 6], ['Serkan', 5], ['Yiğit', 5], ['Berat', 5], ['Onur', 5], ['Can', 5], ['Uğur', 5], ['Eymen', 4], ['Cem', 4]];
export const SOYAD = [['Yılmaz', 30], ['Kaya', 22], ['Demir', 21], ['Şahin', 19], ['Çelik', 19], ['Yıldız', 17], ['Yıldırım', 17], ['Öztürk', 16], ['Aydın', 16], ['Özdemir', 15], ['Arslan', 14], ['Doğan', 14], ['Kılıç', 13], ['Aslan', 12], ['Çetin', 12], ['Kara', 12], ['Koç', 11], ['Kurt', 11], ['Özkan', 10], ['Şimşek', 10], ['Polat', 9], ['Özcan', 9], ['Korkmaz', 9], ['Çakır', 8], ['Erdoğan', 8], ['Yavuz', 8], ['Can', 8], ['Acar', 7], ['Şen', 7], ['Aktaş', 7], ['Güler', 7], ['Yalçın', 7], ['Güneş', 7], ['Bozkurt', 6], ['Bulut', 6], ['Keskin', 6], ['Ünal', 6], ['Turan', 6], ['Gül', 6], ['Özer', 6], ['Işık', 5], ['Kaplan', 5], ['Avcı', 5], ['Sarı', 5], ['Tekin', 5], ['Taş', 5], ['Köse', 5], ['Yüksel', 5], ['Ateş', 5], ['Aksoy', 5]];
// RFC 2606 / 6761: .test alan adları hiçbir gerçek e-posta adresine karşılık gelmez
export const E_POSTA_ALANI = ['ornek.test', 'posta.test', 'eposta.test'];

// Yıldız Ev & Yaşam (kurgusal) kategorileri. Fiyat: dönem başındaki ortanca liste fiyatı (TL) ve log-normal sigma;
// iade: satır başına iade olasılığı (varsayılan %7 genel orana göre ölçeklenir); pay: satış adedi payı.
export const KATEGORILER = [
  { ad: 'Mobilya', kod: 'MOB', fiyat: 4500, sigma: 0.5, iade: 0.06, pay: 0.12, desi: [40, 250], urunler: ['Koltuk Takımı', 'Üçlü Kanepe', 'Berjer', 'Yemek Masası', 'Sandalye (2\'li)', 'TV Ünitesi', 'Kitaplık', 'Çalışma Masası', 'Gardırop', 'Komodin', 'Orta Sehpa', 'Baza Seti'] },
  { ad: 'Ev Tekstili', kod: 'TEK', fiyat: 650, sigma: 0.55, iade: 0.12, pay: 0.26, desi: [2, 15], urunler: ['Nevresim Takımı', 'Yorgan', 'Yastık (2\'li)', 'Battaniye', 'Pike Takımı', 'Halı', 'Kilim', 'Fon Perde', 'Havlu Seti', 'Bornoz', 'Masa Örtüsü', 'Kırlent Kılıfı'] },
  { ad: 'Mutfak', kod: 'MUT', fiyat: 550, sigma: 0.6, iade: 0.04, pay: 0.24, desi: [1, 12], urunler: ['Tencere Seti', 'Döküm Tava', 'Çaydanlık', 'Türk Kahvesi Makinesi', 'Yemek Takımı', 'Bardak Seti', 'Çatal Kaşık Seti', 'Saklama Kabı Seti', 'Kesme Tahtası', 'Bıçak Seti', 'Fırın Kabı', 'Termos'] },
  { ad: 'Aydınlatma', kod: 'AYD', fiyat: 900, sigma: 0.55, iade: 0.05, pay: 0.1, desi: [2, 20], urunler: ['Avize', 'Lambader', 'Masa Lambası', 'Aplik', 'Spot Lamba', 'LED Şerit', 'Gece Lambası', 'Sarkıt Lamba'] },
  { ad: 'Dekorasyon', kod: 'DEK', fiyat: 380, sigma: 0.6, iade: 0.07, pay: 0.18, desi: [1, 10], urunler: ['Duvar Aynası', 'Kanvas Tablo', 'Vazo', 'Mum Seti', 'Duvar Saati', 'Biblo', 'Çerçeve Seti', 'Saksı', 'Yapay Çiçek', 'Dekoratif Tepsi'] },
  { ad: 'Banyo', kod: 'BAN', fiyat: 320, sigma: 0.5, iade: 0.05, pay: 0.1, desi: [1, 25], urunler: ['Banyo Paspası', 'Duş Perdesi', 'Sabunluk Seti', 'Havluluk', 'Banyo Dolabı', 'Çamaşır Sepeti', 'Diş Fırçalık', 'Banyo Rafı'] }
];
export const SERI = ['Ada', 'Lina', 'Nova', 'Mira', 'Defne', 'Ela', 'Ege', 'Pera', 'Truva', 'Mavi', 'Kumsal', 'Çınar', 'Lale', 'Zeytin', 'Asya', 'Bade', 'Selvi', 'Yaren'];
export const RENK = ['Antrasit', 'Krem', 'Beyaz', 'Gri', 'Lacivert', 'Yeşil', 'Bej', 'Siyah', 'Ceviz', 'Meşe', 'Hardal', 'Pudra'];
// Kurgusal kargo firmaları ve ödeme yöntemleri (gerçek marka adı kullanılmaz)
export const KARGO = [['Kuzey Kargo', 0.38], ['Martı Ekspres', 0.27], ['Anadolu Hızlı', 0.22], ['Ege Lojistik', 0.13]];
export const ODEME = [['Kredi kartı', 0.70], ['Banka kartı', 0.12], ['Kapıda ödeme', 0.08], ['Havale/EFT', 0.05], ['Dijital cüzdan', 0.05]];
export const IADE_NEDEN = { 'Ev Tekstili': [['Ölçü/beden uymadı', 0.35], ['Renk farklı geldi', 0.2], ['Beklentiyi karşılamadı', 0.25], ['Hasarlı geldi', 0.1], ['Vazgeçtim', 0.1]],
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
