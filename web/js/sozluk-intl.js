// Uluslararası (International) bölge sözlüğü: kurgusal şirket, ülkeler, şehirler, adlar, katalog ve sabit listeler.
// Türkiye bölgesi sozluk.js'i kullanır; bu dosya ona dokunmaz.
//
// Şirket: Brightfield Home & Living (kurgusal). Altı ülkede çevrim içi mağaza ve her ülkede bir dağıtım merkezi işletir.
// Şehir ağırlıkları şehir merkezi nüfusunun yaklaşık değeridir (bin kişi, 2022-2024 resmî tahminlerinin yuvarlanmışı);
// yalnız ağırlık olarak kullanılır, kesin istatistik değildir. Her ülkede yalnız büyük şehirler vardır.
// Ad ve soyadlar ayrı havuzlardan seçilir (gerçek bir kişinin adını soyadıyla birlikte saklamayız); havuzlar sık kullanılan
// adlardan derlenmiştir, sırası yaklaşık sıklık sırasıdır ve ağırlık sıradan türetilir (sıraAgirlik).

export const SIRKET = 'Brightfield Home & Living';

// Ülkeler: kod (ISO 3166-1 alfa-2), ad, para birimi ve sembolü, yerel tarih ve sayı biçimi, müşteri payı, yurt içi kargo süresi
// (iş günü, en az–en çok), iade süresi (gün). AB ve Birleşik Krallık'ta mesafeli satışta cayma süresi 14 gündür; ABD'de yasal
// süre yoktur, şirket politikası 30 gündür.
// tarih: 'MDY' ay/gün/yıl (ABD), 'DMY' gün/ay/yıl; ayr: tarih ayırıcısı; ondalik/binlik: sayı ayırıcıları.
export const ULKELER = [
  { kod: 'US', ad: 'United States', para: 'USD', sembol: '$', yerel: 'en-US', tarih: 'MDY', ayr: '/', ondalik: '.', binlik: ',', saat12: true, pay: 0.40, kargo: [2, 5], iadeGun: 30 },
  { kod: 'GB', ad: 'United Kingdom', para: 'GBP', sembol: '£', yerel: 'en-GB', tarih: 'DMY', ayr: '/', ondalik: '.', binlik: ',', pay: 0.18, kargo: [1, 2], iadeGun: 14 },
  { kod: 'DE', ad: 'Germany', para: 'EUR', sembol: '€', yerel: 'de-DE', tarih: 'DMY', ayr: '.', ondalik: ',', binlik: '.', pay: 0.16, kargo: [1, 3], iadeGun: 14 },
  { kod: 'FR', ad: 'France', para: 'EUR', sembol: '€', yerel: 'fr-FR', tarih: 'DMY', ayr: '/', ondalik: ',', binlik: ' ', pay: 0.12, kargo: [1, 3], iadeGun: 14 },
  { kod: 'ES', ad: 'Spain', para: 'EUR', sembol: '€', yerel: 'es-ES', tarih: 'DMY', ayr: '/', ondalik: ',', binlik: '.', pay: 0.08, kargo: [2, 4], iadeGun: 14 },
  { kod: 'NL', ad: 'Netherlands', para: 'EUR', sembol: '€', yerel: 'nl-NL', tarih: 'DMY', ayr: '-', ondalik: ',', binlik: '.', pay: 0.06, kargo: [1, 2], iadeGun: 14 }
];
export const ULKE = Object.fromEntries(ULKELER.map(u => [u.kod, u]));
export const PARA_BIRIMLERI = ['USD', 'GBP', 'EUR'];
export const SEMBOL = { USD: '$', GBP: '£', EUR: '€' };

// Sabit dönem kurları (1 birim = kaç USD). Resmî kur değildir: taban değer ve yavaş, belirlenimci (rastgelesiz) bir salınımla
// her ay için TEK bir kur üretilir; kur tablosu pakette ayrı bir tablodur ve aynı ay için her zaman aynı değeri verir.
// Bütün USD sütunları: yerel tutar × siparişin ayının kuru, kuruşa yuvarlanır.
const KUR_TABAN = { USD: 1, EUR: 1.08, GBP: 1.27 };
export function aylikKur(para, yilAy) {
  if (para === 'USD') return 1;
  const [y, a] = yilAy.split('-').map(Number), m = (y - 2020) * 12 + (a - 1);
  const salinim = para === 'EUR' ? 0.035 * Math.sin(2 * Math.PI * m / 17) + 0.012 * Math.cos(2 * Math.PI * m / 5) : 0.03 * Math.sin(2 * Math.PI * m / 19 + 1) + 0.01 * Math.cos(2 * Math.PI * m / 7);
  return Math.round(KUR_TABAN[para] * (1 + salinim) * 10000) / 10000;
}

// [şehir, yaklaşık nüfus (bin)]
export const SEHIRLER = {
  US: [['New York', 8336], ['Los Angeles', 3822], ['Chicago', 2665], ['Houston', 2303], ['Phoenix', 1644], ['Philadelphia', 1567], ['San Antonio', 1472], ['San Diego', 1381], ['Dallas', 1300], ['Austin', 974], ['Jacksonville', 971], ['San Jose', 971], ['Fort Worth', 956], ['Columbus', 907], ['Charlotte', 897], ['Indianapolis', 880], ['Seattle', 749], ['Denver', 713], ['Nashville', 683], ['Las Vegas', 656], ['Boston', 654], ['Atlanta', 499], ['Miami', 449], ['Minneapolis', 425]],
  GB: [['London', 8866], ['Birmingham', 1145], ['Leeds', 812], ['Glasgow', 635], ['Manchester', 568], ['Sheffield', 556], ['Edinburgh', 514], ['Liverpool', 496], ['Bristol', 472], ['Leicester', 368], ['Cardiff', 362], ['Belfast', 345], ['Nottingham', 323], ['Newcastle upon Tyne', 300], ['Brighton', 277], ['Southampton', 249]],
  DE: [['Berlin', 3755], ['Hamburg', 1892], ['München', 1512], ['Köln', 1084], ['Frankfurt am Main', 773], ['Stuttgart', 633], ['Düsseldorf', 629], ['Leipzig', 616], ['Dortmund', 595], ['Essen', 584], ['Bremen', 577], ['Dresden', 563], ['Hannover', 545], ['Nürnberg', 523], ['Duisburg', 502], ['Münster', 320]],
  FR: [['Paris', 2133], ['Marseille', 873], ['Lyon', 522], ['Toulouse', 504], ['Nice', 342], ['Nantes', 323], ['Montpellier', 302], ['Strasbourg', 291], ['Bordeaux', 261], ['Lille', 236], ['Rennes', 225], ['Reims', 180], ['Toulon', 180], ['Saint-Étienne', 173], ['Le Havre', 166], ['Dijon', 159], ['Grenoble', 157]],
  ES: [['Madrid', 3332], ['Barcelona', 1660], ['Valencia', 807], ['Zaragoza', 682], ['Sevilla', 681], ['Málaga', 586], ['Murcia', 466], ['Palma', 423], ['Las Palmas de Gran Canaria', 379], ['Alicante', 349], ['Bilbao', 346], ['Córdoba', 319], ['Valladolid', 298], ['Vigo', 293], ['Gijón', 268], ['A Coruña', 247]],
  NL: [['Amsterdam', 918], ['Rotterdam', 664], ['Den Haag', 556], ['Utrecht', 368], ['Eindhoven', 238], ['Groningen', 236], ['Tilburg', 225], ['Almere', 218], ['Breda', 186], ['Nijmegen', 180], ['Apeldoorn', 166], ['Arnhem', 165], ['Haarlem', 163], ['Enschede', 160], ["'s-Hertogenbosch", 157], ['Zwolle', 131], ['Leiden', 127], ['Maastricht', 121]]
};
// Kirli sürüm: şehir adının gerçek hayatta görülen yazım varyantları (İngilizce ad, aksansız yazım, kısaltma)
export const SEHIR_VARYANT = {
  'New York': ['New York City', 'NYC', 'New York, NY'], 'Los Angeles': ['LA', 'Los Angeles, CA'], 'Fort Worth': ['Ft. Worth', 'Ft Worth'], 'San Antonio': ['San Antonio, TX'], 'Las Vegas': ['Las Vegas, NV'], 'Philadelphia': ['Phila.'],
  'Newcastle upon Tyne': ['Newcastle', 'Newcastle-upon-Tyne'], 'Brighton': ['Brighton and Hove', 'Brighton & Hove'],
  'München': ['Munchen', 'Muenchen', 'Munich'], 'Köln': ['Koln', 'Koeln', 'Cologne'], 'Düsseldorf': ['Dusseldorf', 'Duesseldorf'], 'Nürnberg': ['Nurnberg', 'Nuernberg', 'Nuremberg'],
  'Frankfurt am Main': ['Frankfurt', 'Frankfurt a.M.', 'Frankfurt/Main'], 'Hannover': ['Hanover'], 'Münster': ['Munster', 'Muenster'],
  'Saint-Étienne': ['Saint-Etienne', 'St-Etienne', 'St Étienne'], 'Marseille': ['Marseilles'], 'Lyon': ['Lyons'],
  'Sevilla': ['Seville'], 'Málaga': ['Malaga'], 'Córdoba': ['Cordoba'], 'Zaragoza': ['Saragossa'], 'Palma': ['Palma de Mallorca'], 'Las Palmas de Gran Canaria': ['Las Palmas', 'Las Palmas de G.C.'], 'Gijón': ['Gijon'], 'A Coruña': ['La Coruña', 'A Coruna'],
  'Den Haag': ["'s-Gravenhage", 'The Hague'], "'s-Hertogenbosch": ['Den Bosch', 's-Hertogenbosch'],
  // depo ve ofis şehirleri (0.5.0: International depo ve İK)
  'Edison': ['Edison, NJ', 'Edison Twp'], 'Ontario': ['Ontario, CA'], 'Secaucus': ['Secaucus, NJ'], 'Milton Keynes': ['MK', 'Milton-Keynes'],
  'Bad Hersfeld': ['Hersfeld', 'Bad-Hersfeld'], 'Saint-Priest': ['St-Priest', 'St Priest'], 'Alcalá de Henares': ['Alcala de Henares', 'Alcalá'], 'Tilburg': ['Tilburg NL'],
  'London': ['London, UK', 'Greater London'], 'Paris': ['Paris, FR'], 'Berlin': ['Berlin, DE'], 'Madrid': ['Madrid, ES'], 'Amsterdam': ['A\'dam']
};

// Ad havuzları dil grubuna göre (ABD ve Birleşik Krallık İngilizce havuzu paylaşır). Ad ve soyad ayrı seçilir.
const EN_KADIN = ['Olivia', 'Emma', 'Charlotte', 'Amelia', 'Sophia', 'Isabella', 'Ava', 'Mia', 'Evelyn', 'Harper', 'Emily', 'Abigail', 'Elizabeth', 'Ella', 'Madison', 'Scarlett', 'Victoria', 'Grace', 'Chloe', 'Lily',
  'Hannah', 'Zoe', 'Nora', 'Lucy', 'Ruby', 'Freya', 'Isla', 'Poppy', 'Daisy', 'Alice', 'Florence', 'Jessica', 'Sarah', 'Laura', 'Rebecca', 'Rachel', 'Megan', 'Lauren', 'Ashley', 'Jennifer',
  'Amanda', 'Stephanie', 'Nicole', 'Melissa', 'Michelle', 'Kimberly', 'Amy', 'Angela', 'Heather', 'Samantha', 'Katherine', 'Natalie', 'Anna', 'Claire', 'Holly', 'Eleanor', 'Georgia', 'Phoebe', 'Imogen', 'Matilda',
  'Evie', 'Esme', 'Maya', 'Layla', 'Aria', 'Penelope', 'Riley', 'Leah', 'Stella', 'Hazel', 'Violet', 'Aurora', 'Savannah', 'Brooklyn', 'Naomi', 'Caroline', 'Julia', 'Diana', 'Helen', 'Susan',
  'Karen', 'Linda', 'Patricia', 'Margaret', 'Deborah', 'Sharon', 'Rose', 'Bethany', 'Kayla', 'Brianna'];
const EN_ERKEK = ['James', 'John', 'Robert', 'Michael', 'William', 'David', 'Richard', 'Joseph', 'Thomas', 'Charles', 'Christopher', 'Daniel', 'Matthew', 'Anthony', 'Mark', 'Steven', 'Andrew', 'Joshua', 'Kevin', 'Brian',
  'George', 'Edward', 'Ryan', 'Jacob', 'Nicholas', 'Tyler', 'Benjamin', 'Samuel', 'Alexander', 'Jack', 'Harry', 'Oliver', 'Noah', 'Liam', 'Ethan', 'Logan', 'Lucas', 'Mason', 'Henry', 'Owen',
  'Leo', 'Oscar', 'Arthur', 'Freddie', 'Alfie', 'Archie', 'Theo', 'Charlie', 'Isaac', 'Max', 'Finley', 'Harrison', 'Callum', 'Connor', 'Jordan', 'Aaron', 'Adam', 'Nathan', 'Luke', 'Dylan',
  'Elijah', 'Caleb', 'Gabriel', 'Julian', 'Wyatt', 'Hunter', 'Carter', 'Grayson', 'Levi', 'Isaiah', 'Jayden', 'Austin', 'Patrick', 'Sean', 'Peter', 'Paul', 'Simon', 'Stephen', 'Gary', 'Scott',
  'Kenneth', 'Jeffrey', 'Timothy', 'Ronald', 'Jason', 'Eric', 'Jonathan', 'Justin', 'Brandon', 'Gregory'];
const EN_SOYAD = ['Smith', 'Johnson', 'Williams', 'Brown', 'Jones', 'Miller', 'Davis', 'Garcia', 'Rodriguez', 'Wilson', 'Martinez', 'Anderson', 'Taylor', 'Thomas', 'Hernandez', 'Moore', 'Martin', 'Jackson', 'Thompson', 'White',
  'Lopez', 'Lee', 'Gonzalez', 'Harris', 'Clark', 'Lewis', 'Robinson', 'Walker', 'Perez', 'Hall', 'Young', 'Allen', 'Sanchez', 'Wright', 'King', 'Scott', 'Green', 'Baker', 'Adams', 'Nelson',
  'Hill', 'Ramirez', 'Campbell', 'Mitchell', 'Roberts', 'Carter', 'Phillips', 'Evans', 'Turner', 'Torres', 'Parker', 'Collins', 'Edwards', 'Stewart', 'Flores', 'Morris', 'Nguyen', 'Murphy', 'Rivera', 'Cook',
  'Rogers', 'Morgan', 'Peterson', 'Cooper', 'Reed', 'Bailey', 'Bell', 'Gomez', 'Kelly', 'Howard', 'Ward', 'Cox', 'Diaz', 'Richardson', 'Wood', 'Watson', 'Brooks', 'Bennett', 'Gray', 'James',
  'Reyes', 'Cruz', 'Hughes', 'Price', 'Myers', 'Long', 'Foster', 'Sanders', 'Ross', 'Morales', 'Powell', 'Sullivan', 'Russell', 'Ortiz', 'Jenkins', 'Gutierrez', 'Perry', 'Butler', 'Barnes', 'Fisher',
  'Henderson', 'Coleman', 'Simmons', 'Patterson', 'Jordan', 'Reynolds', 'Hamilton', 'Graham', 'Kim', 'Gonzales', 'Alexander', 'Ramos', 'Wallace', 'Griffin', 'West', 'Cole', 'Hayes', 'Chavez', 'Gibson', 'Bryant',
  'Ellis', 'Stevens', 'Murray', 'Ford', 'Marshall', 'Owens', 'McDonald', 'Harrison', 'Ruiz', 'Kennedy', 'Wells', 'Alvarez', 'Woods', 'Mendoza', 'Castillo', 'Olson', 'Webb', 'Washington', 'Tucker', 'Freeman',
  'Burns', 'Henry', 'Vasquez', 'Snyder', 'Simpson', 'Crawford', 'Jimenez', 'Porter', 'Mason', 'Shaw', 'Gordon', 'Wagner', 'Hunter', 'Romero', 'Hicks', 'Dixon', 'Hunt', 'Palmer', 'Robertson', 'Black',
  'Holmes', 'Stone', 'Meyer', 'Boyd', 'Mills', 'Warren', 'Fox', 'Rose', 'Rice', 'Moreno', 'Schmidt', 'Patel', 'Ferguson', 'Nichols', 'Herrera', 'Medina', 'Ryan', 'Fernandez', 'Weaver', 'Daniels',
  'Stephens', 'Gardner', 'Payne', 'Kelley', 'Dunn', 'Pierce', 'Arnold', 'Tran', 'Spencer', 'Peters', 'Hawkins', 'Grant', 'Hansen', 'Castro', 'Hoffman', 'Hart', 'Elliott', 'Cunningham', 'Knight', 'Bradley',
  'Davies', 'Lloyd', 'Morrison', 'Hudson', 'Chapman', 'Walsh', 'Barker', 'Harvey', 'Atkinson', 'Lawrence'];
const DE_KADIN = ['Anna', 'Maria', 'Laura', 'Julia', 'Lena', 'Lea', 'Sarah', 'Lisa', 'Katharina', 'Sophie', 'Hannah', 'Emma', 'Mia', 'Leonie', 'Johanna', 'Marie', 'Clara', 'Charlotte', 'Paula', 'Greta',
  'Frieda', 'Ida', 'Lina', 'Emilia', 'Sabine', 'Petra', 'Andrea', 'Claudia', 'Susanne', 'Monika', 'Ursula', 'Birgit', 'Kerstin', 'Nicole', 'Stefanie', 'Christina', 'Melanie', 'Jana', 'Franziska', 'Ines',
  'Anja', 'Heike', 'Martina', 'Silke', 'Tanja', 'Bärbel', 'Jutta', 'Gisela', 'Doris', 'Renate'];
const DE_ERKEK = ['Thomas', 'Michael', 'Andreas', 'Stefan', 'Christian', 'Markus', 'Frank', 'Peter', 'Klaus', 'Jürgen', 'Uwe', 'Wolfgang', 'Dieter', 'Bernd', 'Jörg', 'Matthias', 'Tobias', 'Sebastian', 'Alexander', 'Daniel',
  'Jan', 'Lukas', 'Leon', 'Felix', 'Paul', 'Jonas', 'Maximilian', 'Elias', 'Noah', 'Ben', 'Finn', 'Moritz', 'Niklas', 'Tim', 'Florian', 'Philipp', 'Julian', 'Fabian', 'Simon', 'Björn',
  'Holger', 'Torsten', 'Ralf', 'Dirk', 'Sven', 'Kai', 'Lars', 'Günter', 'Horst', 'Hans'];
const DE_SOYAD = ['Müller', 'Schmidt', 'Schneider', 'Fischer', 'Weber', 'Meyer', 'Wagner', 'Becker', 'Schulz', 'Hoffmann', 'Schäfer', 'Koch', 'Bauer', 'Richter', 'Klein', 'Wolf', 'Schröder', 'Neumann', 'Schwarz', 'Zimmermann',
  'Braun', 'Krüger', 'Hofmann', 'Hartmann', 'Lange', 'Schmitt', 'Werner', 'Schmitz', 'Krause', 'Meier', 'Lehmann', 'Schmid', 'Schulze', 'Maier', 'Köhler', 'Herrmann', 'König', 'Walter', 'Mayer', 'Huber',
  'Kaiser', 'Fuchs', 'Peters', 'Lang', 'Scholz', 'Möller', 'Weiß', 'Jung', 'Hahn', 'Schubert', 'Vogel', 'Friedrich', 'Keller', 'Günther', 'Frank', 'Berger', 'Winkler', 'Roth', 'Beck', 'Lorenz',
  'Baumann', 'Franke', 'Albrecht', 'Schuster', 'Simon', 'Ludwig', 'Böhm', 'Winter', 'Kraus', 'Martin', 'Schumacher', 'Krämer', 'Vogt', 'Stein', 'Jäger', 'Otto', 'Sommer', 'Groß', 'Seidel', 'Heinrich',
  'Brandt', 'Haas', 'Schreiber', 'Graf', 'Schulte', 'Dietrich', 'Ziegler', 'Kuhn', 'Kühn', 'Pohl', 'Engel', 'Horn', 'Busch', 'Bergmann', 'Voigt', 'Sauer', 'Arnold', 'Wolff', 'Pfeiffer', 'Thiel',
  'Hesse', 'Ebert', 'Hübner', 'Kuhlmann', 'Fiedler', 'Wendt', 'Lindner', 'Strauß', 'Nowak', 'Lenz'];
const FR_KADIN = ['Marie', 'Nathalie', 'Isabelle', 'Sylvie', 'Catherine', 'Françoise', 'Valérie', 'Christine', 'Sandrine', 'Sophie', 'Céline', 'Julie', 'Camille', 'Léa', 'Manon', 'Chloé', 'Emma', 'Inès', 'Jade', 'Louise',
  'Alice', 'Lina', 'Juliette', 'Margaux', 'Pauline', 'Élodie', 'Aurélie', 'Émilie', 'Mathilde', 'Clémence', 'Anaïs', 'Laëtitia', 'Hélène', 'Brigitte', 'Monique', 'Nicole', 'Martine', 'Agnès', 'Océane', 'Zoé',
  'Caroline', 'Virginie', 'Stéphanie', 'Delphine', 'Charlotte', 'Lucie', 'Margot', 'Elise', 'Amandine', 'Noémie'];
const FR_ERKEK = ['Jean', 'Pierre', 'Michel', 'Philippe', 'Alain', 'Nicolas', 'Christophe', 'Patrick', 'Laurent', 'Frédéric', 'Sébastien', 'Julien', 'Stéphane', 'David', 'Thomas', 'Olivier', 'Éric', 'François', 'Antoine', 'Maxime',
  'Hugo', 'Lucas', 'Louis', 'Gabriel', 'Arthur', 'Raphaël', 'Jules', 'Léo', 'Théo', 'Mathis', 'Nathan', 'Clément', 'Romain', 'Guillaume', 'Benoît', 'Jérôme', 'Thierry', 'Pascal', 'Bernard', 'Gérard',
  'Vincent', 'Damien', 'Cédric', 'Fabien', 'Yannick', 'Mathieu', 'Quentin', 'Adrien', 'Baptiste', 'Florian'];
const FR_SOYAD = ['Martin', 'Bernard', 'Dubois', 'Thomas', 'Robert', 'Richard', 'Petit', 'Durand', 'Leroy', 'Moreau', 'Simon', 'Laurent', 'Lefebvre', 'Michel', 'Garcia', 'David', 'Bertrand', 'Roux', 'Vincent', 'Fournier',
  'Morel', 'Girard', 'André', 'Lefèvre', 'Mercier', 'Dupont', 'Lambert', 'Bonnet', 'François', 'Martinez', 'Legrand', 'Garnier', 'Faure', 'Rousseau', 'Blanc', 'Guérin', 'Muller', 'Henry', 'Roussel', 'Nicolas',
  'Perrin', 'Morin', 'Mathieu', 'Clément', 'Gauthier', 'Dumont', 'Lopez', 'Fontaine', 'Chevalier', 'Robin', 'Masson', 'Sanchez', 'Gérard', 'Nguyen', 'Boyer', 'Denis', 'Lemaire', 'Duval', 'Joly', 'Gautier',
  'Roger', 'Roche', 'Roy', 'Noël', 'Meyer', 'Lucas', 'Meunier', 'Jean', 'Perez', 'Marchand', 'Dufour', 'Blanchard', 'Marie', 'Barbier', 'Brun', 'Dumas', 'Brunet', 'Schmitt', 'Leroux', 'Colin',
  'Fernandez', 'Pierre', 'Renard', 'Arnaud', 'Rolland', 'Caron', 'Aubert', 'Giraud', 'Leclerc', 'Vidal', 'Bourgeois', 'Renaud', 'Lemoine', 'Picard', 'Gaillard', 'Philippe', 'Leclercq', 'Lacroix', 'Fabre', 'Dupuis',
  'Olivier', 'Rodriguez', 'Da Silva', 'Hubert', 'Louis', 'Charles', 'Guillot', 'Rivière', 'Le Gall', 'Guillaume'];
const ES_KADIN = ['María', 'Carmen', 'Ana', 'Isabel', 'Laura', 'Cristina', 'Marta', 'Lucía', 'Paula', 'Elena', 'Sara', 'Raquel', 'Pilar', 'Rosa', 'Beatriz', 'Silvia', 'Patricia', 'Andrea', 'Sofía', 'Martina',
  'Julia', 'Alba', 'Noelia', 'Irene', 'Claudia', 'Nuria', 'Rocío', 'Inés', 'Lorena', 'Mónica', 'Teresa', 'Alicia', 'Esther', 'Natalia', 'Eva', 'Olga', 'Victoria', 'Daniela', 'Valeria', 'Ángela',
  'Mercedes', 'Dolores', 'Concepción', 'Yolanda', 'Marina', 'Sonia', 'Susana', 'Amparo', 'Montserrat', 'Lidia'];
const ES_ERKEK = ['Antonio', 'José', 'Manuel', 'Francisco', 'David', 'Juan', 'Javier', 'Daniel', 'Carlos', 'Jesús', 'Alejandro', 'Miguel', 'Rafael', 'Pablo', 'Pedro', 'Ángel', 'Sergio', 'Fernando', 'Jorge', 'Luis',
  'Alberto', 'Álvaro', 'Adrián', 'Diego', 'Raúl', 'Iván', 'Rubén', 'Óscar', 'Enrique', 'Ramón', 'Hugo', 'Mario', 'Marcos', 'Víctor', 'Andrés', 'Joaquín', 'Santiago', 'Gonzalo', 'Nicolás', 'Tomás',
  'Emilio', 'Ignacio', 'Jaime', 'Eduardo', 'Salvador', 'Guillermo', 'Agustín', 'Lorenzo', 'Gabriel', 'Martín'];
const ES_SOYAD = ['García', 'Rodríguez', 'González', 'Fernández', 'López', 'Martínez', 'Sánchez', 'Pérez', 'Gómez', 'Martín', 'Jiménez', 'Ruiz', 'Hernández', 'Díaz', 'Moreno', 'Muñoz', 'Álvarez', 'Romero', 'Alonso', 'Gutiérrez',
  'Navarro', 'Torres', 'Domínguez', 'Vázquez', 'Ramos', 'Gil', 'Ramírez', 'Serrano', 'Blanco', 'Molina', 'Morales', 'Suárez', 'Ortega', 'Delgado', 'Castro', 'Ortiz', 'Rubio', 'Marín', 'Sanz', 'Núñez',
  'Iglesias', 'Medina', 'Garrido', 'Cortés', 'Castillo', 'Santos', 'Lozano', 'Guerrero', 'Cano', 'Prieto', 'Méndez', 'Cruz', 'Calvo', 'Gallego', 'Vidal', 'León', 'Márquez', 'Herrera', 'Peña', 'Flores',
  'Cabrera', 'Campos', 'Vega', 'Fuentes', 'Carrasco', 'Diez', 'Caballero', 'Reyes', 'Nieto', 'Aguilar', 'Pascual', 'Santana', 'Herrero', 'Lorenzo', 'Montero', 'Hidalgo', 'Giménez', 'Ibáñez', 'Ferrer', 'Durán',
  'Santiago', 'Benítez', 'Mora', 'Vicente', 'Vargas', 'Arias', 'Carmona', 'Crespo', 'Román', 'Pastor', 'Soto', 'Sáez', 'Velasco', 'Moya', 'Soler', 'Parra', 'Esteban', 'Bravo', 'Gallardo', 'Rojas'];
const NL_KADIN = ['Emma', 'Julia', 'Sophie', 'Anna', 'Lisa', 'Eva', 'Sanne', 'Lotte', 'Fleur', 'Femke', 'Anouk', 'Iris', 'Noor', 'Sara', 'Lieke', 'Tess', 'Saar', 'Maud', 'Esmee', 'Isa',
  'Zoë', 'Mila', 'Yara', 'Nina', 'Linda', 'Marieke', 'Ingrid', 'Annemarie', 'Mieke', 'Ellen', 'Monique', 'Petra', 'Wilma', 'Karin', 'Marloes', 'Joyce', 'Kim', 'Romy', 'Evi', 'Floor',
  'Anke', 'Hanneke', 'Janneke', 'Marjolein', 'Willemijn', 'Josine', 'Roos', 'Liv', 'Fenna', 'Jet'];
const NL_ERKEK = ['Daan', 'Sem', 'Lucas', 'Levi', 'Finn', 'Milan', 'Thijs', 'Jesse', 'Bram', 'Lars', 'Ruben', 'Stijn', 'Tim', 'Thomas', 'Sven', 'Jeroen', 'Bas', 'Niels', 'Joost', 'Wouter',
  'Pieter', 'Jan', 'Kees', 'Henk', 'Willem', 'Gerrit', 'Johan', 'Martijn', 'Mark', 'Dennis', 'Rick', 'Koen', 'Sander', 'Erik', 'Robin', 'Luuk', 'Teun', 'Gijs', 'Mees', 'Joris',
  'Hendrik', 'Arjen', 'Maarten', 'Rutger', 'Jasper', 'Wessel', 'Siem', 'Floris', 'Hidde', 'Rens'];
const NL_SOYAD = ['de Jong', 'Jansen', 'de Vries', 'van den Berg', 'van Dijk', 'Bakker', 'Janssen', 'Visser', 'Smit', 'Meijer', 'de Boer', 'Mulder', 'de Groot', 'Bos', 'Vos', 'Peters', 'Hendriks', 'van Leeuwen', 'Dekker', 'Brouwer',
  'de Wit', 'Dijkstra', 'Smits', 'de Graaf', 'van der Meer', 'van der Linden', 'Kok', 'Jacobs', 'de Haan', 'Vermeulen', 'van den Heuvel', 'van der Veen', 'van den Broek', 'de Bruijn', 'de Bruin', 'van der Heijden', 'Schouten', 'van Beek', 'Willems', 'van Vliet',
  'van de Ven', 'Hoekstra', 'Maas', 'Verhoeven', 'Koster', 'van Dam', 'van der Wal', 'Prins', 'Blom', 'Huisman', 'Peeters', 'de Lange', 'Kuipers', 'van Wijk', 'Post', 'Kuiper', 'Veenstra', 'Kramer', 'van den Brink', 'Scholten',
  'Martens', 'Vonk', 'van der Laan', 'Bosman', 'Wolters', 'Timmermans', 'Groen', 'Gerritsen', 'Jonker', 'van Doorn', 'Molenaar', 'Boer', 'Klein', 'Willemsen', 'Vink', 'de Ruiter', 'Hermans', 'Boersma', 'Evers', 'van Rijn',
  'Bouwman', 'Sanders', 'Kroon', 'Verbeek', 'Driessen', 'van Loon', 'Brink', 'Koning', 'van Dongen', 'Lammers', 'de Koning', 'Mertens', 'Goossens', 'Hofman', 'Verschuren', 'Postma', 'van Es', 'Wijnands', 'Haverkamp', 'Zwart'];
export const AD_HAVUZU = {
  en: { kadin: EN_KADIN, erkek: EN_ERKEK, soyad: EN_SOYAD }, de: { kadin: DE_KADIN, erkek: DE_ERKEK, soyad: DE_SOYAD },
  fr: { kadin: FR_KADIN, erkek: FR_ERKEK, soyad: FR_SOYAD }, es: { kadin: ES_KADIN, erkek: ES_ERKEK, soyad: ES_SOYAD }, nl: { kadin: NL_KADIN, erkek: NL_ERKEK, soyad: NL_SOYAD }
};
export const ULKE_DIL = { US: 'en', GB: 'en', DE: 'de', FR: 'fr', ES: 'es', NL: 'nl' };
// Sıra ağırlığı: listedeki ilk adlar biraz daha sık (yaklaşık; kesin istatistik değil)
export const siraAgirlik = n => Array.from({ length: n }, (_, i) => 1 / (1 + i * 0.03));
export const E_POSTA_ALANI_INTL = ['example.test', 'mail.test', 'inbox.test'];

// Katalog: Türkiye kataloğuyla aynı yapı ve sıra (ürün türünün hacmi Türkiye'deki desi aralığından kg'a çevrilir).
// fiyat: ortanca liste fiyatı (USD).
export const KATEGORILER_INTL = [
  { ad: 'Furniture', kod: 'FUR', fiyat: 450, sigma: 0.5, iade: 0.06, pay: 0.12, urunler: ['Sofa Set', 'Three-Seater Sofa', 'Armchair', 'Dining Table', 'Chair (Set of 2)', 'TV Unit', 'Bookcase', 'Desk', 'Wardrobe', 'Bedside Table', 'Coffee Table', 'Bed Base'] },
  { ad: 'Home Textiles', kod: 'TEX', fiyat: 65, sigma: 0.55, iade: 0.12, pay: 0.26, urunler: ['Duvet Cover Set', 'Duvet', 'Pillow (Set of 2)', 'Blanket', 'Coverlet Set', 'Rug', 'Flatweave Rug', 'Curtain', 'Towel Set', 'Bathrobe', 'Tablecloth', 'Cushion Cover'] },
  { ad: 'Kitchen', kod: 'KIT', fiyat: 55, sigma: 0.6, iade: 0.04, pay: 0.24, urunler: ['Cookware Set', 'Cast Iron Pan', 'Kettle', 'Coffee Maker', 'Dinnerware Set', 'Glass Set', 'Cutlery Set', 'Food Storage Set', 'Chopping Board', 'Knife Set', 'Baking Dish', 'Vacuum Flask'] },
  { ad: 'Lighting', kod: 'LIT', fiyat: 90, sigma: 0.55, iade: 0.05, pay: 0.1, urunler: ['Chandelier', 'Floor Lamp', 'Table Lamp', 'Wall Light', 'Spotlight', 'LED Strip', 'Night Light', 'Pendant Light'] },
  { ad: 'Decor', kod: 'DEC', fiyat: 38, sigma: 0.6, iade: 0.07, pay: 0.18, urunler: ['Wall Mirror', 'Canvas Print', 'Vase', 'Candle Set', 'Wall Clock', 'Ornament', 'Photo Frame Set', 'Plant Pot', 'Artificial Flowers', 'Decorative Tray'] },
  { ad: 'Bathroom', kod: 'BAT', fiyat: 32, sigma: 0.5, iade: 0.05, pay: 0.1, urunler: ['Bath Mat', 'Shower Curtain', 'Soap Dish Set', 'Towel Rail', 'Bathroom Cabinet', 'Laundry Basket', 'Toothbrush Holder', 'Bathroom Shelf'] }
];
export const SERI_INTL = ['Aria', 'Linden', 'Nova', 'Mira', 'Oslo', 'Harbor', 'Willow', 'Ember', 'Juniper', 'Sienna', 'Cove', 'Alder', 'Maple', 'Olive', 'Atlas', 'Brook', 'Cedar', 'Haven'];
export const RENK_INTL = ['Charcoal', 'Cream', 'White', 'Grey', 'Navy', 'Sage', 'Beige', 'Black', 'Walnut', 'Oak', 'Mustard', 'Blush'];
// Kurgusal kargo firmaları (gerçek marka adı kullanılmaz); takip numarası ön eki
export const KARGO_INTL = [['Harbor Parcel', 0.38, 'HP'], ['Swiftlane Express', 0.27, 'SX'], ['Meridian Post', 0.22, 'MP'], ['Bluecrest Logistics', 0.13, 'BL']];
// Ödeme yöntemleri; ülkeye göre ağırlık (Hollanda'da banka havalesi, Almanya'da sonra öde daha yaygın). Kapıda ödeme yok.
export const ODEME_INTL = ['Credit card', 'Debit card', 'Digital wallet', 'Bank transfer', 'Pay later'];
export const ODEME_AGIRLIK = {
  US: [0.58, 0.2, 0.17, 0.01, 0.04], GB: [0.4, 0.38, 0.17, 0.02, 0.03], DE: [0.25, 0.15, 0.3, 0.12, 0.18],
  FR: [0.6, 0.12, 0.2, 0.03, 0.05], ES: [0.55, 0.2, 0.17, 0.04, 0.04], NL: [0.15, 0.1, 0.25, 0.42, 0.08]
};
export const IADE_NEDEN_INTL = {
  'Home Textiles': [['Wrong size', 0.35], ['Colour not as expected', 0.2], ['Did not meet expectations', 0.25], ['Arrived damaged', 0.1], ['Changed my mind', 0.1]],
  _: [['Arrived damaged', 0.3], ['Did not meet expectations', 0.3], ['Wrong item sent', 0.1], ['Changed my mind', 0.2], ['Wrong size', 0.1]]
};
// Ücretsiz kargo eşiği ve kargo ücreti (yerel para birimi, dönem başı; fiyat artışıyla güncellenir), kupon üst sınırı
export const KARGO_UCRET = { USD: { esik: 75, ucret: 6.99, kupon: 25 }, GBP: { esik: 60, ucret: 4.99, kupon: 20 }, EUR: { esik: 70, ucret: 5.99, kupon: 25 } };

// ---------------------------------------------------------------------------------------------------------------------
// Depo operasyonu (International, 0.5.0). Türkiye bölgesinin depo yapısıyla aynı ölçek (dört aktif + bir kapalı depo yerine beş
// aktif + bir kapalı): ABD'de iki kıyıda iki depo (doğu, batı), Birleşik Krallık ve Almanya'da birer depo, Hollanda'da AB merkezi
// (TLB: Hollanda, Fransa ve İspanya siparişleri). pay: toplama hacmindeki pay = e-ticaretteki ülke müşteri payı (ABD %40 = doğu %24 +
// batı %16; TLB %26 = NL %6 + FR %12 + ES %8). Her depoya en az %16 düştüğü için vardiya açma kuralı ve kadro doluluğu hedefi
// Türkiye bölgesindekiyle aynen işler (Fransa ve İspanya'ya ayrı küçük depo açılsaydı tek toplayıcı yarı boş kalırdı).
// Kodlar kurgusaldır. Kapalı depo (SCS) Türkiye'deki HDK'nin karşılığıdır: "kapalı depoyu süz" alıştırması için kalır (aktif = 0).
export const DEPOLAR_INTL = [
  { kod: 'EDI', ad: 'Edison Fulfillment Center', ulke: 'US', sehir: 'Edison', tz: 'America/New_York', alan: 45000, pay: 0.24, aktif: 1, acilis: '2019-04-01' },
  { kod: 'ONT', ad: 'Ontario Fulfillment Center', ulke: 'US', sehir: 'Ontario', tz: 'America/Los_Angeles', alan: 38000, pay: 0.16, aktif: 1, acilis: '2021-03-01' },
  { kod: 'MKY', ad: 'Milton Keynes Distribution Centre', ulke: 'GB', sehir: 'Milton Keynes', tz: 'Europe/London', alan: 26000, pay: 0.18, aktif: 1, acilis: '2018-09-01' },
  { kod: 'BHF', ad: 'Bad Hersfeld Distribution Centre', ulke: 'DE', sehir: 'Bad Hersfeld', tz: 'Europe/Berlin', alan: 24000, pay: 0.16, aktif: 1, acilis: '2020-06-01' },
  { kod: 'TLB', ad: 'Tilburg European Distribution Centre', ulke: 'NL', sehir: 'Tilburg', tz: 'Europe/Amsterdam', alan: 36000, pay: 0.26, aktif: 1, acilis: '2021-09-01', hizmet: ['NL', 'FR', 'ES'] },
  { kod: 'SCS', ad: 'Secaucus Legacy Warehouse', ulke: 'US', sehir: 'Secaucus', tz: 'America/New_York', alan: 15000, pay: 0, aktif: 0, acilis: '2016-02-01', kapanis: '2024-12-31' }
];
// E-ticarette siparişin çıktığı ülke (kargoya veriliş günü bu ülkenin takvimine göre): Fransa ve İspanya siparişleri TLB'den
export const CIKIS_ULKE = { US: 'US', GB: 'GB', DE: 'DE', NL: 'NL', FR: 'NL', ES: 'NL' };
// Vardiyalar (kod İngilizce; Türkiye bölgesindeki Sabah/Akşam/Gece ile aynı sıra ve hız çarpanı). Vardiya 8 saattir, 30 dakika mola
// (net 7,5 saat). Başlangıç saatleri ülkeye göre (yerel saat): Hollanda'da 7-15 / 15-23 / 23-07, diğerlerinde 6-14 / 14-22 / 22-06
// (Fransa ve İspanya ileride depo eklenirse diye tanımlı). Bunlar şirketin vardiya düzenidir (yasal kural değildir). Gece vardiyası gece yarısını geçer;
// gece yarısından sonraki görevlerin tarihi ertesi gündür, vardiyanın iş günü başladığı gündür.
export const VARDIYALAR_INTL = [{ kod: 'Morning', verim: 1.0 }, { kod: 'Evening', verim: 0.97 }, { kod: 'Night', verim: 0.9 }];
export const VARDIYA_SAAT = { US: [6, 14, 22], GB: [6, 14, 22], DE: [6, 14, 22], FR: [5, 13, 21], ES: [6, 14, 22], NL: [7, 15, 23] };
// Pazar günü depo kapalı: Almanya'da pazar ve resmî tatilde çalıştırma yasağı (Arbeitszeitgesetz §9; istisnalar depoları genelde
// kapsamaz). Fransa'daki pazar dinlenmesi ilkesi (Code du travail L3132-3) Fransa'da depo olmadığı için veride görünmez, tanımlı kalır.
// Diğer ülkelerde pazar hacmi yarıdır (Türkiye'deki gibi).
// Ulusal resmî tatilde bütün depolar kapalıdır (şirket politikası; sadeleştirme).
export const PAZAR_KAPALI = { DE: true, FR: true };
export const GOREV_DURUM = { tamam: 'COMPLETED', eksik: 'SHORT', iptal: 'CANCELLED' };
export const HATA_TURU_INTL = [['Wrong item', 0.35], ['Short pick', 0.3], ['Over pick', 0.1], ['Damaged item', 0.1], ['Picked from wrong location', 0.15]];
export const TESPIT_INTL = { paket: 'Packing check', sikayet: 'Customer complaint' };
export const ROL_INTL = { toplayici: 'Picker', amir: 'Shift supervisor' };
// Kirli sürümde depo koduna yetim kayıt: gerçek koda benzeyen ama tabloda olmayan kodlar
export const YETIM_DEPO_INTL = ['RNO', 'DFW', 'CVG', 'BRU', 'MXP', 'WRO', 'LNZ', 'DUB'];

// ---------------------------------------------------------------------------------------------------------------------
// İK (International, 0.5.0)
// Departmanlar Türkiye bölgesiyle aynı sıra, pay ve devir çarpanıyla (İngilizce ad, CC- maliyet merkezi).
export const DEPT_INTL = [
  ['Warehouse Operations', 'CC-100', 0.34, 1.6], ['Logistics', 'CC-110', 0.1, 1.0], ['Sales', 'CC-200', 0.14, 1.0], ['Customer Service', 'CC-210', 0.14, 1.6],
  ['Finance', 'CC-300', 0.06, 0.7], ['Human Resources', 'CC-310', 0.04, 0.7], ['IT', 'CC-320', 0.08, 0.7], ['Procurement', 'CC-330', 0.05, 0.7], ['Marketing', 'CC-400', 0.05, 0.7]
];
export const SEVIYE_INTL = [[1, 'Associate', 0.42], [2, 'Specialist', 0.33], [3, 'Senior Specialist', 0.15], [4, 'Manager', 0.08], [5, 'Director', 0.02]];
export const UNVAN_DEPO_INTL = { 1: 'Warehouse Associate', 2: 'Team Lead', 3: 'Shift Supervisor', 4: 'Warehouse Manager', 5: 'Director of Operations' };
// Çalışanların ülkesi: depo ve lojistik depoların hacim payıyla (depo senaryosundaki ülkelerde, depo şehrinde: ABD %40, GB %18,
// DE %16, NL %26); satış ve müşteri hizmetleri satış payıyla (ülkenin ofis şehrinde); merkez işlevleri (finans, İK, BT, satın alma,
// pazarlama) ABD, Birleşik Krallık ve Hollanda'daki (AB merkezi) ofislerde.
export const ULKE_PAY_DEPO = { US: 0.4, GB: 0.18, DE: 0.16, NL: 0.26 };
export const ULKE_PAY_SATIS = { US: 0.4, GB: 0.18, DE: 0.16, FR: 0.12, ES: 0.08, NL: 0.06 };
export const ULKE_PAY_MERKEZ = { US: 0.55, GB: 0.2, NL: 0.25 };
export const OFIS_SEHRI = { US: 'New York', GB: 'London', DE: 'Berlin', FR: 'Paris', ES: 'Madrid', NL: 'Amsterdam' };
// Yıllık izin kuralı (5 günlük çalışma haftası, iş günü). Yasal asgari yasa metnindeki birimden 5 günlük haftaya çevrilmiştir:
// - DE: Bundesurlaubsgesetz §3: yılda 24 Werktage (pazartesi-cumartesi) = 5 günlük haftada 20 iş günü.
// - FR: Code du travail L3141-3: ayda 2,5 jours ouvrables = yılda 30 = 5 hafta = 25 iş günü.
// - GB: Working Time Regulations 1998, reg. 13 ve 13A: 5,6 hafta = 28 gün, üst sınır 28; resmî tatiller (bank holidays) bu 28 güne
//   sayılabilir. Şirket bunu kullanır: 28 = 8 resmî tatil (İngiltere ve Galler) + 20 kullanılabilir iş günü.
// - NL: Burgerlijk Wetboek art. 7:634: yılda haftalık çalışma süresinin 4 katı = 20 iş günü.
// - ES: Estatuto de los Trabajadores art. 38: 30 takvim günü ≈ 22 iş günü; şirket iş günü olarak sayar.
// - US: federal yasada ücretli yıllık izin zorunluluğu yoktur (FLSA); şirket politikası 15 iş günü (eyalet kuralları modellenmez).
// Şirket hakkı = yasal asgari (US hariç); kıdeme göre artış yok; izin yılı takvim yılıdır, yıl içinde giren ya da ayrılan için
// çalıştığı günlerle orantılıdır (yuvarlanır); devreden izin modellenmez.
export const IZIN_KURALI = {
  US: { yasal: null, resmiDahil: 0, hak: 15, tur: 'Company policy', dayanak: 'No statutory paid leave in US federal law (FLSA); company policy of 15 working days' },
  GB: { yasal: 28, resmiDahil: 1, hak: 20, tur: 'Statutory minimum', dayanak: 'Working Time Regulations 1998, reg. 13 and 13A: 5.6 weeks (28 days, capped); the 8 bank holidays count toward it, leaving 20 bookable days' },
  DE: { yasal: 20, resmiDahil: 0, hak: 20, tur: 'Statutory minimum', dayanak: 'Bundesurlaubsgesetz s. 3: 24 working days on a six-day week = 20 on a five-day week' },
  FR: { yasal: 25, resmiDahil: 0, hak: 25, tur: 'Statutory minimum', dayanak: 'Code du travail L3141-3: 2.5 days (jours ouvrables) per month = 30 a year = 25 working days on a five-day week' },
  ES: { yasal: 22, resmiDahil: 0, hak: 22, tur: 'Statutory minimum', dayanak: 'Estatuto de los Trabajadores art. 38: 30 calendar days = about 22 working days' },
  NL: { yasal: 20, resmiDahil: 0, hak: 20, tur: 'Statutory minimum', dayanak: 'Burgerlijk Wetboek art. 7:634: four times the weekly working time = 20 days on a five-day week' }
};
// Temsilî yıllık brüt ücret tabanı (yerel para birimi, dönem başı, 1. seviye "Associate"). Gerçek piyasa verisi değildir; yalnız
// ülkeler ve seviyeler arası oranı göstermek içindir (seviye çarpanları Türkiye bölgesiyle aynı: 1; 1,35; 1,8; 2,6; 4). Bant alt
// sınırı tabanın %85'i, depo 1. seviyede taban ayrıca × 0,85. En düşük bant bilinçli olarak yüksek tutuldu; asgari ücret verisi
// kaynak olarak kullanılmadı, kurumda kullanılacaksa ülkenin güncel asgari ücretiyle karşılaştırılmalıdır.
export const UCRET_TABAN = { US: 50000, GB: 36000, DE: 44000, FR: 32000, ES: 26000, NL: 44000 };
export const AYRILIS_INTL = [['Resignation', 0.62], ['Dismissal', 0.15], ['Retirement', 0.06], ['Left during probation', 0.12], ['End of contract', 0.05]];
export const EGITIM_INTL = [['Secondary education', 0.3], ['Vocational qualification', 0.25], ['Bachelor\'s degree', 0.33], ['Master\'s degree', 0.11], ['Doctorate', 0.01]];
export const IZIN_TUR_INTL = { yillik: 'Annual leave', diger: [['Sick leave', 0.7], ['Compassionate leave', 0.25], ['Unpaid leave', 0.05]] };
export const ONAY_INTL = { evet: 'Approved', hayir: 'Rejected' };
export const DEVAMSIZLIK_INTL = { gec: 'Late arrival', yok: 'Unexcused absence' };
