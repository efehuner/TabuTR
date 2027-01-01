/**
 * TabuTR – Aramızdaki Hain kelime çifti veri seti.
 * 8 tematik set × 30 çift = 240 benzersiz, sosyal çıkarım için dengeli Türkçe kelime çifti.
 * Gelecekte kullanıcı tanımlı setlerin eklenebilmesi için genişletilebilir şema içerir.
 */

import { deepClone } from '../utils.js';

export const TRAITOR_DATA_SCHEMA_VERSION = 1;

const RAW_TRAITOR_SETS = [
  {
    id: 'gunluk-yasam',
    name: 'Günlük Yaşam & Eşyalar',
    description: 'Evde, çantada ve her gün elimizin altında olan yakın eşyalar.',
    icon: '🏠',
    color: '#f59e0b',
    pairs: [
      ['Şemsiye', 'Yağmurluk'],
      ['Gözlük', 'Lens'],
      ['Yastık', 'Yorgan'],
      ['Saat', 'Takvim'],
      ['Cüzdan', 'Çanta'],
      ['Ayna', 'Tarak'],
      ['Kalem', 'Fırça'],
      ['Bardak', 'Fincan'],
      ['Tabak', 'Kase'],
      ['Çatal', 'Kaşık'],
      ['Bıçak', 'Makas'],
      ['Anahtar', 'Kilit'],
      ['Mum', 'Fener'],
      ['Havlu', 'Bornoz'],
      ['Terlik', 'Çorap'],
      ['Atkı', 'Bere'],
      ['Eldiven', 'Şapka'],
      ['Koltuk', 'Kanepe'],
      ['Masa', 'Sehpa'],
      ['Perde', 'Panjur'],
      ['Halı', 'Kilim'],
      ['Sabun', 'Şampuan'],
      ['Diş Fırçası', 'Diş İpi'],
      ['Defter', 'Ajanda'],
      ['Zarf', 'Pul'],
      ['Bavul', 'Sırt Çantası'],
      ['Tencere', 'Tava'],
      ['Süpürge', 'Paspas'],
      ['Ütü', 'Kurutucu'],
      ['Çekiç', 'Tornavida'],
    ],
  },
  {
    id: 'hayvanlar-doga',
    name: 'Hayvanlar & Doğa',
    description: 'Vahşi yaşam, evcil dostlar, yeryüzü şekilleri ve doğa olayları.',
    icon: '🐾',
    color: '#10b981',
    pairs: [
      ['Kedi', 'Kaplan'],
      ['Deniz', 'Okyanus'],
      ['Köpek', 'Kurt'],
      ['Aslan', 'Çita'],
      ['Kartal', 'Şahin'],
      ['Penguen', 'Fok'],
      ['Yunus', 'Balina'],
      ['Kurbağa', 'Semender'],
      ['Arı', 'Eşek Arısı'],
      ['Kelebek', 'Güve'],
      ['Örümcek', 'Akrep'],
      ['Karınca', 'Termit'],
      ['At', 'Zebra'],
      ['Deve', 'Lama'],
      ['Geyik', 'Ren Geyiği'],
      ['Ayı', 'Panda'],
      ['Tavşan', 'Sincap'],
      ['Kirpi', 'Oklu Kirpi'],
      ['Tilki', 'Çakal'],
      ['Baykuş', 'Yarasa'],
      ['Dağ', 'Tepe'],
      ['Göl', 'Nehir'],
      ['Orman', 'Çayır'],
      ['Çöl', 'Kumsal'],
      ['Şelale', 'Dere'],
      ['Bulut', 'Sis'],
      ['Yağmur', 'Kar'],
      ['Şimşek', 'Gök Gürültüsü'],
      ['Volkan', 'Deprem'],
      ['Gül', 'Lale'],
    ],
  },
  {
    id: 'yemek-icecek',
    name: 'Yemek & İçecek',
    description: 'Tatlısından tuzlusuna, sıcak içeceklerden taze meyvelere lezzetler.',
    icon: '🍽️',
    color: '#ef4444',
    pairs: [
      ['Kahve', 'Çay'],
      ['Elma', 'Armut'],
      ['Pizza', 'Lahmacun'],
      ['Hamburger', 'Tost'],
      ['Makarna', 'Erişte'],
      ['Pilav', 'Bulgur'],
      ['Kebap', 'Köfte'],
      ['Börek', 'Poğaça'],
      ['Simit', 'Açma'],
      ['Baklava', 'Künefe'],
      ['Sütlaç', 'Kazandibi'],
      ['Dondurma', 'Pasta'],
      ['Çikolata', 'Karamel'],
      ['Portakal', 'Mandalina'],
      ['Çilek', 'Ahududu'],
      ['Karpuz', 'Kavun'],
      ['Üzüm', 'Kiraz'],
      ['Muz', 'Ananas'],
      ['Domates', 'Salatalık'],
      ['Soğan', 'Sarımsak'],
      ['Patates', 'Havuç'],
      ['Peynir', 'Kaşar'],
      ['Yoğurt', 'Ayran'],
      ['Bal', 'Reçel'],
      ['Zeytin', 'Turşu'],
      ['Limonata', 'Portakal Suyu'],
      ['Soda', 'Maden Suyu'],
      ['Mercimek Çorbası', 'Ezogelin'],
      ['Mantı', 'Ravioli'],
      ['Krep', 'Pankek'],
    ],
  },
  {
    id: 'meslekler-roller',
    name: 'Meslekler & Roller',
    description: 'Aynı ortamda çalışan veya benzer beceriler kullanan meslek çiftleri.',
    icon: '🧑‍💼',
    color: '#3b82f6',
    pairs: [
      ['Doktor', 'Hemşire'],
      ['Öğretmen', 'Profesör'],
      ['Avukat', 'Hakim'],
      ['Polis', 'Dedektif'],
      ['İtfaiyeci', 'Kurtarma Görevlisi'],
      ['Pilot', 'Kaptan'],
      ['Aşçı', 'Garson'],
      ['Fırıncı', 'Pastacı'],
      ['Berber', 'Kuaför'],
      ['Terzi', 'Modacı'],
      ['Mimar', 'Mühendis'],
      ['Ressam', 'Heykeltıraş'],
      ['Yazar', 'Gazeteci'],
      ['Fotoğrafçı', 'Kameraman'],
      ['Şarkıcı', 'Besteci'],
      ['Oyuncu', 'Yönetmen'],
      ['Diş Hekimi', 'Eczacı'],
      ['Veteriner', 'Çiftçi'],
      ['Bankacı', 'Muhasebeci'],
      ['Şoför', 'Kurye'],
      ['Marangoz', 'Demirci'],
      ['Elektrikçi', 'Tesisatçı'],
      ['Bahçıvan', 'Ormancı'],
      ['Kütüphaneci', 'Arşivci'],
      ['Antrenör', 'Hakem'],
      ['Sihirbaz', 'Palyaço'],
      ['Astronot', 'Bilim İnsanı'],
      ['Arkeolog', 'Tarihçi'],
      ['Tercüman', 'Rehber'],
      ['Psikolog', 'Psikiyatrist'],
    ],
  },
  {
    id: 'spor-oyunlar',
    name: 'Spor & Oyunlar',
    description: 'Takım sporlarından masa ve sokak oyunlarına rekabet dolu ikililer.',
    icon: '⚽',
    color: '#22c55e',
    pairs: [
      ['Futbol', 'Basketbol'],
      ['Voleybol', 'Hentbol'],
      ['Tenis', 'Badminton'],
      ['Masa Tenisi', 'Squash'],
      ['Yüzme', 'Dalış'],
      ['Boks', 'Kickboks'],
      ['Judo', 'Karate'],
      ['Güreş', 'Halter'],
      ['Kayak', 'Snowboard'],
      ['Buz Pateni', 'Buz Hokeyi'],
      ['Golf', 'Bilardo'],
      ['Bowling', 'Dart'],
      ['Satranç', 'Dama'],
      ['Tavla', 'Okey'],
      ['İskambil', 'Uno'],
      ['Monopoly', 'Risk'],
      ['Tabu', 'Sessiz Sinema'],
      ['Saklambaç', 'Ebelemece'],
      ['Körebe', 'Yakartop'],
      ['İp Atlama', 'Seksek'],
      ['Okçuluk', 'Eskrim'],
      ['Kürek', 'Kano'],
      ['Sörf', 'Yelken'],
      ['Bisiklet Yarışı', 'Maraton'],
      ['Jimnastik', 'Pilates'],
      ['Yoga', 'Meditasyon'],
      ['Dağcılık', 'Kampçılık'],
      ['Formula 1', 'Ralli'],
      ['Beyzbol', 'Kriket'],
      ['Rugby', 'Amerikan Futbolu'],
    ],
  },
  {
    id: 'ulasim-mekanlar',
    name: 'Ulaşım & Mekanlar',
    description: 'Kara, hava, deniz araçları ve günlük hayatta uğradığımız mekanlar.',
    icon: '✈️',
    color: '#06b6d4',
    pairs: [
      ['Uçak', 'Helikopter'],
      ['Tren', 'Metro'],
      ['Otobüs', 'Minibüs'],
      ['Taksi', 'Uber'],
      ['Bisiklet', 'Scooter'],
      ['Motosiklet', 'Moped'],
      ['Gemi', 'Vapur'],
      ['Kayık', 'Yat'],
      ['Tramvay', 'Teleferik'],
      ['Kamyon', 'Tır'],
      ['Havalimanı', 'Otogar'],
      ['Otel', 'Pansiyon'],
      ['Restoran', 'Kafe'],
      ['Sinema', 'Tiyatro'],
      ['Müze', 'Sanat Galerisi'],
      ['Kütüphane', 'Kitabevi'],
      ['Okul', 'Üniversite'],
      ['Hastane', 'Klinik'],
      ['Eczane', 'Laboratuvar'],
      ['Market', 'Pazar'],
      ['Park', 'Bahçe'],
      ['Plaj', 'Havuz'],
      ['Stadyum', 'Spor Salonu'],
      ['Cami', 'Katedral'],
      ['Kale', 'Saray'],
      ['Köprü', 'Tünel'],
      ['Ada', 'Yarımada'],
      ['Köy', 'Kasaba'],
      ['Çiftlik', 'Bağ'],
      ['Lunapark', 'Hayvanat Bahçesi'],
    ],
  },
  {
    id: 'kultur-sanat-eglence',
    name: 'Kültür, Sanat & Eğlence',
    description: 'Müzik aletleri, edebi türler, sahne sanatları ve eğlence dünyası.',
    icon: '🎭',
    color: '#a855f7',
    pairs: [
      ['Roman', 'Hikaye'],
      ['Şiir', 'Şarkı Sözü'],
      ['Bale', 'Opera'],
      ['Konser', 'Festival'],
      ['Gitar', 'Bağlama'],
      ['Piyano', 'Org'],
      ['Keman', 'Çello'],
      ['Davul', 'Darbuka'],
      ['Flüt', 'Ney'],
      ['Saksafon', 'Trompet'],
      ['Korku Filmi', 'Gerilim Filmi'],
      ['Komedi Filmi', 'Sitcom'],
      ['Çizgi Film', 'Anime'],
      ['Belgesel', 'Haber'],
      ['Dizi', 'Film'],
      ['Heykel', 'Seramik'],
      ['Yağlı Boya', 'Suluboya'],
      ['Karikatür', 'Çizgi Roman'],
      ['Tango', 'Vals'],
      ['Halay', 'Zeybek'],
      ['Sirk', 'Stand-up'],
      ['Karaoke', 'Quiz Gecesi'],
      ['Masal', 'Efsane'],
      ['Biyografi', 'Otobiyografi'],
      ['Radyo', 'Podcast'],
      ['Sahne', 'Perde Arkası'],
      ['Sergi', 'Defile'],
      ['Müze Kart', 'Konser Bileti'],
      ['Koro', 'Orkestra'],
      ['Fotoğraf', 'Tablo'],
    ],
  },
  {
    id: 'teknoloji-bilim',
    name: 'Teknoloji & Bilim',
    description: 'Cihazlar, dijital dünya kavramları, uzay ve temel bilim çiftleri.',
    icon: '🔬',
    color: '#6366f1',
    pairs: [
      ['Telefon', 'Tablet'],
      ['Bilgisayar', 'Laptop'],
      ['Fare', 'Klavye'],
      ['Kulaklık', 'Hoparlör'],
      ['Televizyon', 'Monitör'],
      ['Kamera', 'Mikrofon'],
      ['Şarj Aleti', 'Powerbank'],
      ['USB Bellek', 'Hard Disk'],
      ['Router', 'Modem'],
      ['Akıllı Saat', 'Akıllı Bileklik'],
      ['Drone', 'Robot'],
      ['Yazıcı', 'Tarayıcı'],
      ['Oyun Konsolu', 'VR Gözlük'],
      ['E-posta', 'SMS'],
      ['Şifre', 'PIN Kodu'],
      ['Bulut Depolama', 'Sunucu'],
      ['Uygulama', 'Web Sitesi'],
      ['Antivirüs', 'Güvenlik Duvarı'],
      ['Uydu', 'Teleskop'],
      ['Mikroskop', 'Büyüteç'],
      ['Termometre', 'Barometre'],
      ['Pusula', 'GPS'],
      ['Pil', 'Akü'],
      ['Ampul', 'LED'],
      ['Güneş', 'Ay'],
      ['Yıldız', 'Gezegen'],
      ['Galaksi', 'Karadelik'],
      ['Atom', 'Molekül'],
      ['DNA', 'Gen'],
      ['Fizik', 'Kimya'],
    ],
  },
];

/**
 * Tek bir kelime çiftini standart şemaya normalize eder.
 * Dizi formatını ([normal, traitor]) veya nesne formatını ({ id, normal, traitor }) kabul eder.
 */
export function normalizeTraitorPair(pair, index = 0, setId = 'custom') {
  if (!pair) return null;
  let id = null;
  let normal = '';
  let traitor = '';

  if (Array.isArray(pair)) {
    normal = String(pair[0] ?? '').trim();
    traitor = String(pair[1] ?? '').trim();
  } else if (typeof pair === 'object') {
    id = pair.id ? String(pair.id).trim() : null;
    normal = String(pair.normal ?? '').trim();
    traitor = String(pair.traitor ?? '').trim();
  } else {
    return null;
  }

  if (!normal || !traitor) return null;
  if (normal.toLocaleLowerCase('tr-TR') === traitor.toLocaleLowerCase('tr-TR')) return null;

  return {
    id: id || `${setId}_p${index + 1}`,
    normal,
    traitor,
  };
}

/**
 * Tek bir kelime setini standart şemaya normalize eder (yerleşik veya kullanıcı tanımlı).
 */
export function normalizeTraitorSet(set) {
  if (!set || typeof set !== 'object') return null;

  const id = String(set.id ?? '').trim();
  const name = String(set.name ?? '').trim();
  if (!id || !name) return null;

  const rawPairs = Array.isArray(set.pairs) ? set.pairs : [];
  const pairs = rawPairs
    .map((pair, idx) => normalizeTraitorPair(pair, idx, id))
    .filter(Boolean);

  return {
    id,
    name,
    description: String(set.description ?? '').trim(),
    icon: String(set.icon ?? '🗂️').trim() || '🗂️',
    color: String(set.color ?? '#6366f1').trim() || '#6366f1',
    isBuiltIn: Boolean(set.isBuiltIn),
    pairs,
  };
}

const BUILT_IN_TRAITOR_SETS = RAW_TRAITOR_SETS.map((raw) =>
  normalizeTraitorSet({
    ...raw,
    isBuiltIn: true,
    pairs: raw.pairs.map((pair, idx) => ({
      id: `${raw.id}_${idx + 1}`,
      normal: pair[0],
      traitor: pair[1],
    })),
  })
).filter(Boolean);

/**
 * Yerleşik tüm "Aramızdaki Hain" kelime setlerinin derin kopyasını döndürür.
 */
export function getBuiltInTraitorSets() {
  return deepClone(BUILT_IN_TRAITOR_SETS);
}

/**
 * Seçili set kimliklerine göre düzleştirilmiş kelime çifti listesini döndürür.
 * `selectedSetIds` boşsa veya `'all'` içeriyorsa tüm setlerin çiftleri döner.
 */
export function getPairsForSelectedSets(sets, selectedSetIds = ['all']) {
  const safeSets = Array.isArray(sets) ? sets : [];
  const ids = Array.isArray(selectedSetIds) ? selectedSetIds.filter(Boolean) : [];
  const useAll = ids.length === 0 || ids.includes('all');
  const idSet = useAll ? null : new Set(ids);

  const result = [];
  for (const set of safeSets) {
    if (!set || !Array.isArray(set.pairs)) continue;
    if (idSet && !idSet.has(set.id)) continue;

    for (const pair of set.pairs) {
      if (!pair || !pair.normal || !pair.traitor) continue;
      result.push({
        id: pair.id,
        normal: pair.normal,
        traitor: pair.traitor,
        setId: set.id,
        setName: set.name,
      });
    }
  }
  return result;
}
