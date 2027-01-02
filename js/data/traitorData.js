/**
 * TabuTR – Aramızdaki Hain kelime grubu (cluster) veri seti.
 * Varsayılan set 8 tematik alt setten oluşur:
 *   8 tematik set × 15 kelime grubu = 120 grup (~720 kelime, 1800+ sırasız / 3600+ sıralı çift kombinasyonu).
 * Her gruptaki herhangi iki kelime birbiriyle yakın kategoride ve dengeli bir oyun çıkarımı üretecek şekilde seçilmiştir.
 * Gelecekte kullanıcı tanımlı set ve grupların eklenebilmesi için genişletilebilir v2 şeması kullanır.
 */

import { deepClone } from '../utils.js';

export const TRAITOR_DATA_SCHEMA_VERSION = 2;

const RAW_TRAITOR_SETS = [
  {
    id: 'gunluk-yasam',
    name: 'Günlük Yaşam & Eşyalar',
    description: 'Mobilyadan kıyafete, mutfaktan kişisel bakıma ev ve günlük hayat grupları.',
    icon: '🏠',
    color: '#f59e0b',
    groups: [
      { id: 'oturma-mobilyalari', name: 'Oturma Mobilyaları', words: ['Koltuk', 'Kanepe', 'Sandalye', 'Tabure', 'Berjer', 'Puf'] },
      { id: 'yatak-tekstili', name: 'Yatak Tekstili', words: ['Yastık', 'Yorgan', 'Battaniye', 'Çarşaf', 'Pike', 'Nevresim'] },
      { id: 'sofra-gerecleri', name: 'Sofra Gereçleri', words: ['Çatal', 'Kaşık', 'Bıçak', 'Tabak', 'Kase', 'Bardak'] },
      { id: 'pisirme-gerecleri', name: 'Pişirme Gereçleri', words: ['Tencere', 'Tava', 'Cezve', 'Çaydanlık', 'Tepsi', 'Süzgeç'] },
      { id: 'temizlik-malzemeleri', name: 'Temizlik Malzemeleri', words: ['Süpürge', 'Paspas', 'Kova', 'Fırça', 'Bez', 'Sünger'] },
      { id: 'kisisel-bakim', name: 'Kişisel Bakım Ürünleri', words: ['Sabun', 'Şampuan', 'Havlu', 'Bornoz', 'Tarak', 'Ayna'] },
      { id: 'ust-giyim', name: 'Üst Giyim', words: ['Gömlek', 'Tişört', 'Kazak', 'Hırka', 'Ceket', 'Mont'] },
      { id: 'alt-giyim', name: 'Alt Giyim', words: ['Pantolon', 'Şort', 'Etek', 'Tayt', 'Eşofman', 'Salopet'] },
      { id: 'kis-aksesuarlari', name: 'Kış Aksesuarları', words: ['Atkı', 'Bere', 'Eldiven', 'Şapka', 'Şal', 'Boyunluk'] },
      { id: 'ayakkabilar', name: 'Ayakkabılar', words: ['Bot', 'Çizme', 'Terlik', 'Sandalet', 'Babet', 'Kundura'] },
      { id: 'taki-aksesuar', name: 'Takı & Aksesuarlar', words: ['Kolye', 'Bileklik', 'Yüzük', 'Küpe', 'Saat', 'Broş'] },
      { id: 'kirtasiye', name: 'Kırtasiye Malzemeleri', words: ['Kalem', 'Silgi', 'Defter', 'Cetvel', 'Makas', 'Zımba'] },
      { id: 'tamir-aletleri', name: 'Tamir Aletleri', words: ['Çekiç', 'Tornavida', 'Pense', 'Matkap', 'Testere', 'Anahtar'] },
      { id: 'cantalar', name: 'Çantalar', words: ['Bavul', 'Cüzdan', 'Sırt Çantası', 'Portföy', 'Heybe', 'Kese'] },
      { id: 'kucuk-ev-aletleri', name: 'Küçük Ev Aletleri', words: ['Ütü', 'Tost Makinesi', 'Blender', 'Mikser', 'Kettle', 'Fön'] },
    ],
  },
  {
    id: 'hayvanlar-doga',
    name: 'Hayvanlar & Doğa',
    description: 'Kedigillerden su kütlelerine, ağaçlardan hava olaylarına doğal yaşam grupları.',
    icon: '🐾',
    color: '#10b981',
    groups: [
      { id: 'kedigiller', name: 'Kedigiller', words: ['Kedi', 'Kaplan', 'Aslan', 'Leopar', 'Çita', 'Puma', 'Vaşak'] },
      { id: 'su-kutleleri', name: 'Su Kütleleri', words: ['Okyanus', 'Deniz', 'Göl', 'Nehir', 'Dere', 'Şelale', 'Baraj'] },
      { id: 'kopekgiller', name: 'Köpekgiller', words: ['Köpek', 'Kurt', 'Tilki', 'Çakal', 'Koyot', 'Fenek'] },
      { id: 'ciftlik-hayvanlari', name: 'Çiftlik Hayvanları', words: ['İnek', 'Koyun', 'Keçi', 'At', 'Eşek', 'Tavuk', 'Kaz'] },
      { id: 'deniz-canlilari', name: 'Deniz Canlıları', words: ['Yunus', 'Balina', 'Köpekbalığı', 'Fok', 'Ahtapot', 'Mors'] },
      { id: 'yirtici-kuslar', name: 'Yırtıcı Kuşlar', words: ['Kartal', 'Şahin', 'Atmaca', 'Doğan', 'Akbaba', 'Baykuş'] },
      { id: 'bocekler', name: 'Böcekler', words: ['Arı', 'Karınca', 'Kelebek', 'Uğur Böceği', 'Çekirge', 'Sinek'] },
      { id: 'surungenler', name: 'Sürüngenler', words: ['Yılan', 'Kertenkele', 'Timsah', 'Kaplumbağa', 'Bukalemun', 'İguana'] },
      { id: 'kemirgenler', name: 'Kemirgenler', words: ['Tavşan', 'Sincap', 'Fare', 'Hamster', 'Kunduz', 'Kirpi'] },
      { id: 'buyuk-memeliler', name: 'Büyük Kara Memelileri', words: ['Fil', 'Gergedan', 'Zürafa', 'Zebra', 'Su Aygırı', 'Bizon'] },
      { id: 'hava-olaylari', name: 'Hava Olayları', words: ['Yağmur', 'Kar', 'Dolu', 'Sis', 'Fırtına', 'Rüzgar'] },
      { id: 'yeryuzu-sekilleri', name: 'Yeryüzü Şekilleri', words: ['Dağ', 'Tepe', 'Vadi', 'Ova', 'Yayla', 'Kanyon'] },
      { id: 'agaclar', name: 'Ağaçlar', words: ['Çam', 'Meşe', 'Çınar', 'Kavak', 'Söğüt', 'Palmiye'] },
      { id: 'cicekler', name: 'Çiçekler', words: ['Gül', 'Lale', 'Papatya', 'Orkide', 'Menekşe', 'Nergis'] },
      { id: 'doga-alanlari', name: 'Doğal Alanlar', words: ['Orman', 'Çöl', 'Çayır', 'Bataklık', 'Kumsal', 'Tundra'] },
    ],
  },
  {
    id: 'yemek-icecek',
    name: 'Yemek & İçecek',
    description: 'Sıcak içeceklerden Türk tatlılarına, meyvelerden hamur işlerine lezzet grupları.',
    icon: '🍽️',
    color: '#ef4444',
    groups: [
      { id: 'sicak-icecekler', name: 'Sıcak İçecekler', words: ['Kahve', 'Çay', 'Salep', 'Ihlamur', 'Kakao', 'Espresso'] },
      { id: 'bahce-meyveleri', name: 'Bahçe Meyveleri', words: ['Elma', 'Armut', 'Şeftali', 'Kayısı', 'Erik', 'Ayva', 'Kiraz'] },
      { id: 'turuncgiller-tropikal', name: 'Turunçgiller & Tropikal Meyveler', words: ['Portakal', 'Mandalina', 'Limon', 'Greyfurt', 'Muz', 'Ananas'] },
      { id: 'yaz-meyveleri', name: 'Yaz Meyveleri', words: ['Karpuz', 'Kavun', 'Çilek', 'Üzüm', 'İncir', 'Ahududu'] },
      { id: 'soguk-icecekler', name: 'Soğuk İçecekler', words: ['Ayran', 'Limonata', 'Soda', 'Şalgam', 'Kefir', 'Gazoz'] },
      { id: 'turk-tatlilari', name: 'Türk Tatlıları', words: ['Baklava', 'Künefe', 'Sütlaç', 'Kazandibi', 'Lokma', 'Tulumba'] },
      { id: 'pastane-tatlilari', name: 'Pastane Tatlıları', words: ['Pasta', 'Dondurma', 'Ekler', 'Sufle', 'Tiramisu', 'Waffle'] },
      { id: 'hamur-isleri', name: 'Hamur İşleri', words: ['Börek', 'Poğaça', 'Simit', 'Açma', 'Pide', 'Lahmacun'] },
      { id: 'hizli-yemekler', name: 'Hızlı Yemekler', words: ['Pizza', 'Hamburger', 'Tost', 'Döner', 'Kumru', 'Hotdog'] },
      { id: 'klasik-yemekler', name: 'Klasik Yemekler', words: ['Kebap', 'Köfte', 'Mantı', 'Sarma', 'Dolma', 'Kuru Fasulye'] },
      { id: 'tahil-makarna', name: 'Tahıl & Makarnalar', words: ['Makarna', 'Pilav', 'Bulgur', 'Erişte', 'Kuskus', 'Ravioli'] },
      { id: 'kahvaltiliklar', name: 'Kahvaltılıklar', words: ['Peynir', 'Zeytin', 'Bal', 'Reçel', 'Sucuk', 'Pastırma'] },
      { id: 'corbalar', name: 'Çorbalar', words: ['Mercimek', 'Ezogelin', 'Tarhana', 'Paça', 'İşkembe', 'Şehriye'] },
      { id: 'sebzeler', name: 'Sebzeler', words: ['Patates', 'Havuç', 'Soğan', 'Sarımsak', 'Patlıcan', 'Kabak'] },
      { id: 'kuruyemisler', name: 'Kuruyemişler', words: ['Fındık', 'Ceviz', 'Badem', 'Kaju', 'Leblebi', 'Fıstık'] },
    ],
  },
  {
    id: 'meslekler-roller',
    name: 'Meslekler & Roller',
    description: 'Sağlıktan sanata, mühendislikten zanaata aynı alanda çalışan meslek grupları.',
    icon: '🧑‍💼',
    color: '#3b82f6',
    groups: [
      { id: 'saglik-meslekleri', name: 'Sağlık Meslekleri', words: ['Doktor', 'Hemşire', 'Eczacı', 'Veteriner', 'Cerrah', 'Diyetisyen'] },
      { id: 'egitim-meslekleri', name: 'Eğitim Meslekleri', words: ['Öğretmen', 'Profesör', 'Dekan', 'Rektör', 'Pedagog', 'Okutman'] },
      { id: 'hukuk-meslekleri', name: 'Hukuk Meslekleri', words: ['Avukat', 'Hakim', 'Savcı', 'Noter', 'Arabulucu', 'Mübaşir'] },
      { id: 'guvenlik-kurtarma', name: 'Güvenlik & Kurtarma', words: ['Polis', 'Dedektif', 'Asker', 'İtfaiyeci', 'Bekçi', 'Jandarma'] },
      { id: 'mutfak-servis', name: 'Mutfak & Servis', words: ['Aşçı', 'Garson', 'Fırıncı', 'Pastacı', 'Barista', 'Kasap'] },
      { id: 'yapi-tasarim', name: 'Yapı & Tasarım', words: ['Mimar', 'Mühendis', 'Müteahhit', 'Dekoratör', 'Haritacı', 'Planlamacı'] },
      { id: 'gorsel-sanatcilar', name: 'Görsel Sanatçılar', words: ['Ressam', 'Heykeltıraş', 'Fotoğrafçı', 'Karikatürist', 'Seramikçi', 'Grafiker'] },
      { id: 'medya-yazarlik', name: 'Medya & Yazarlık', words: ['Yazar', 'Gazeteci', 'Editör', 'Muhabir', 'Spiker', 'Senarist'] },
      { id: 'sahne-muzik-meslek', name: 'Sahne & Müzik', words: ['Oyuncu', 'Yönetmen', 'Şarkıcı', 'Besteci', 'Orkestra Şefi', 'Dansçı'] },
      { id: 'bakim-moda', name: 'Bakım & Moda', words: ['Berber', 'Kuaför', 'Terzi', 'Modacı', 'Stilist', 'Makyöz'] },
      { id: 'finans-ofis', name: 'Finans & Ofis', words: ['Bankacı', 'Muhasebeci', 'Ekonomist', 'Broker', 'Denetçi', 'Yatırımcı'] },
      { id: 'ulasim-meslekleri', name: 'Ulaşım Meslekleri', words: ['Pilot', 'Kaptan', 'Makinist', 'Şoför', 'Kurye', 'Hostes'] },
      { id: 'ustalar-zanaatkarlar', name: 'Ustalar & Zanaatkarlar', words: ['Marangoz', 'Demirci', 'Elektrikçi', 'Tesisatçı', 'Boyacı', 'Kaynakçı'] },
      { id: 'bilim-arastirma', name: 'Bilim & Araştırma', words: ['Astronot', 'Arkeolog', 'Tarihçi', 'Kimyager', 'Biyolog', 'Fizikçi'] },
      { id: 'doga-tarim-meslek', name: 'Doğa & Tarım', words: ['Çiftçi', 'Bahçıvan', 'Ormancı', 'Çoban', 'Balıkçı', 'Arıcı'] },
    ],
  },
  {
    id: 'spor-oyunlar',
    name: 'Spor & Oyunlar',
    description: 'Takım sporlarından masa ve sokak oyunlarına rekabet dolu branş grupları.',
    icon: '⚽',
    color: '#22c55e',
    groups: [
      { id: 'takim-top-sporlari', name: 'Takım Top Sporları', words: ['Futbol', 'Basketbol', 'Voleybol', 'Hentbol', 'Rugby', 'Beyzbol'] },
      { id: 'raket-sporlari', name: 'Raket Sporları', words: ['Tenis', 'Badminton', 'Squash', 'Padel', 'Pingpong', 'Kriket'] },
      { id: 'dovus-sporlari', name: 'Dövüş Sporları', words: ['Boks', 'Muay Thai', 'Judo', 'Karate', 'Tekvando', 'Güreş'] },
      { id: 'su-sporlari', name: 'Su Sporları', words: ['Yüzme', 'Dalış', 'Sörf', 'Kürek', 'Kano', 'Yelken'] },
      { id: 'kis-sporlari', name: 'Kış Sporları', words: ['Kayak', 'Snowboard', 'Curling', 'Kızak', 'Biatlon', 'Slalom'] },
      { id: 'hedef-salon-sporlari', name: 'Hedef & Salon Sporları', words: ['Golf', 'Bilardo', 'Bowling', 'Dart', 'Okçuluk', 'Eskrim'] },
      { id: 'masa-zeka-oyunlari', name: 'Masa & Zeka Oyunları', words: ['Satranç', 'Dama', 'Tavla', 'Okey', 'Scrabble', 'Jenga'] },
      { id: 'kutu-kart-oyunlari', name: 'Kutu & Kart Oyunları', words: ['Monopoly', 'Risk', 'Catan', 'Tabu', 'Uno', 'İskambil'] },
      { id: 'sokak-oyunlari', name: 'Sokak Oyunları', words: ['Saklambaç', 'Ebelemece', 'Körebe', 'Yakartop', 'Seksek', 'İstop'] },
      { id: 'fitness-esneklik', name: 'Fitness & Esneklik', words: ['Yoga', 'Pilates', 'Jimnastik', 'Aerobik', 'Zumba', 'Krosfit'] },
      { id: 'atletizm', name: 'Atletizm Branşları', words: ['Maraton', 'Sprint', 'Engelli Koşu', 'Uzun Atlama', 'Gülle', 'Cirit'] },
      { id: 'motor-sporlari', name: 'Motor Sporları', words: ['Formula 1', 'Ralli', 'Motokros', 'Karting', 'Drift', 'Drag'] },
      { id: 'doga-sporlari', name: 'Doğa Sporları', words: ['Dağcılık', 'Kampçılık', 'Trekking', 'Rafting', 'Yamaç Paraşütü', 'Mağaracılık'] },
      { id: 'video-oyun-turleri', name: 'Video Oyun Türleri', words: ['Strateji', 'Aksiyon', 'Yarış', 'Bulmaca', 'Korku', 'Simülasyon'] },
      { id: 'spor-ekipmanlari', name: 'Spor Ekipmanları', words: ['Raket', 'Kale', 'Pota', 'File', 'Düdük', 'Eldiven'] },
    ],
  },
  {
    id: 'ulasim-mekanlar',
    name: 'Ulaşım & Mekanlar',
    description: 'Kara, hava, deniz taşıtlarından şehir ve tatil mekanlarına kapsamlı gruplar.',
    icon: '✈️',
    color: '#06b6d4',
    groups: [
      { id: 'hava-tasitlari', name: 'Hava Taşıtları', words: ['Uçak', 'Helikopter', 'Planör', 'Zeplin', 'Jet', 'Balon'] },
      { id: 'rayli-toplu-tasima', name: 'Raylı & Toplu Taşıma', words: ['Tren', 'Metro', 'Tramvay', 'Marmaray', 'Otobüs', 'Minibüs'] },
      { id: 'bireysel-kara-araclari', name: 'Bireysel Kara Araçları', words: ['Bisiklet', 'Scooter', 'Motosiklet', 'Moped', 'Kaykay', 'Paten'] },
      { id: 'deniz-tasitlari', name: 'Deniz Taşıtları', words: ['Gemi', 'Vapur', 'Feribot', 'Yat', 'Kayık', 'Sandal'] },
      { id: 'ticari-is-araclari', name: 'Ticari & İş Araçları', words: ['Kamyon', 'Tır', 'Traktör', 'Dozer', 'Vinç', 'Kepçe'] },
      { id: 'ulasim-merkezleri', name: 'Ulaşım Merkezleri', words: ['Havalimanı', 'Otogar', 'İstasyon', 'İskele', 'Marina', 'Terminal'] },
      { id: 'konaklama-mekanlari', name: 'Konaklama Mekanları', words: ['Otel', 'Pansiyon', 'Hostel', 'Tatil Köyü', 'Apart', 'Bungalov'] },
      { id: 'yeme-icme-mekanlari', name: 'Yeme İçme Mekanları', words: ['Restoran', 'Kafe', 'Lokanta', 'Pastane', 'Fırın', 'Büfe'] },
      { id: 'kultur-mekanlari', name: 'Kültür Mekanları', words: ['Sinema', 'Tiyatro', 'Müze', 'Galeri', 'Kütüphane', 'Konser Salonu'] },
      { id: 'alisveris-mekanlari', name: 'Alışveriş Mekanları', words: ['Market', 'Bakkal', 'Manav', 'Pazar', 'Mağaza', 'Pasaj'] },
      { id: 'kamu-kurumlari', name: 'Eğitim, Sağlık & Kamu', words: ['Okul', 'Üniversite', 'Hastane', 'Klinik', 'Eczane', 'Adliye'] },
      { id: 'eglence-spor-mekanlari', name: 'Eğlence & Spor Mekanları', words: ['Lunapark', 'Stadyum', 'Sirk', 'Akvaryum', 'Havuz', 'Plaj'] },
      { id: 'tarihi-yapilar', name: 'Tarihi & Dini Yapılar', words: ['Kale', 'Saray', 'Cami', 'Katedral', 'Kule', 'Medrese'] },
      { id: 'yerlesim-yerleri', name: 'Yerleşim Yerleri', words: ['Metropol', 'Şehir', 'Kasaba', 'Köy', 'Belde', 'Mahalle'] },
      { id: 'yol-gecis-yapilari', name: 'Yol & Geçiş Yapıları', words: ['Köprü', 'Tünel', 'Viyadük', 'Bulvar', 'Cadde', 'Kavşak'] },
    ],
  },
  {
    id: 'kultur-sanat-eglence',
    name: 'Kültür, Sanat & Eğlence',
    description: 'Müzik aletlerinden danslara, edebiyattan film türlerine kültür sanat grupları.',
    icon: '🎭',
    color: '#a855f7',
    groups: [
      { id: 'telli-calgilar', name: 'Telli Çalgılar', words: ['Gitar', 'Bağlama', 'Keman', 'Çello', 'Ud', 'Harp'] },
      { id: 'nefesli-calgilar', name: 'Nefesli Çalgılar', words: ['Flüt', 'Ney', 'Saksafon', 'Trompet', 'Klarnet', 'Zurna'] },
      { id: 'vurmali-calgilar', name: 'Vurmalı Çalgılar', words: ['Davul', 'Darbuka', 'Bateri', 'Tef', 'Marakas', 'Ksilofon'] },
      { id: 'tuslu-calgilar', name: 'Tuşlu Çalgılar', words: ['Piyano', 'Org', 'Akordeon', 'Klavye', 'Klavsen', 'Synthesizer'] },
      { id: 'edebi-turler', name: 'Edebi Türler', words: ['Roman', 'Hikaye', 'Masal', 'Efsane', 'Biyografi', 'Deneme'] },
      { id: 'film-turleri', name: 'Film Türleri', words: ['Komedi', 'Korku', 'Gerilim', 'Dram', 'Bilimkurgu', 'Aksiyon'] },
      { id: 'dans-turleri', name: 'Dans Türleri', words: ['Bale', 'Tango', 'Vals', 'Salsa', 'Halay', 'Zeybek'] },
      { id: 'muzik-turleri', name: 'Müzik Türleri', words: ['Rock', 'Pop', 'Caz', 'Rap', 'Klasik', 'Arabesk'] },
      { id: 'sahne-gosteri', name: 'Sahne & Gösteri', words: ['Tiyatro', 'Opera', 'Müzikal', 'Stand-up', 'Konser', 'Festival'] },
      { id: 'gorsel-sanatlar', name: 'Görsel Sanatlar', words: ['Heykel', 'Seramik', 'Fotoğraf', 'Karikatür', 'Gravür', 'Mozaik'] },
      { id: 'resim-teknikleri', name: 'Boya & Resim Teknikleri', words: ['Suluboya', 'Guaj', 'Pastel', 'Karakalem', 'Akrilik', 'Fresk'] },
      { id: 'ekran-icerikleri', name: 'Ekran İçerikleri', words: ['Dizi', 'Film', 'Belgesel', 'Anime', 'Sitcom', 'Haber'] },
      { id: 'yayin-medya', name: 'Yayın & Medya Türleri', words: ['Radyo', 'Podcast', 'Dergi', 'Gazete', 'Blog', 'Fanzin'] },
      { id: 'eglence-etkinlikleri', name: 'Eğlence Etkinlikleri', words: ['Karaoke', 'Sergi', 'Defile', 'Karnaval', 'Kermes', 'Balo'] },
      { id: 'muzik-topluluklari', name: 'Müzik Toplulukları', words: ['Koro', 'Orkestra', 'Bando', 'Düet', 'Trio', 'Kuartet'] },
    ],
  },
  {
    id: 'teknoloji-bilim',
    name: 'Teknoloji & Bilim',
    description: 'Cihazlardan siber güvenliğe, uzaydan temel bilimlere teknoloji ve bilim grupları.',
    icon: '🔬',
    color: '#6366f1',
    groups: [
      { id: 'akilli-cihazlar', name: 'Akıllı Cihazlar', words: ['Telefon', 'Tablet', 'Laptop', 'Masaüstü', 'E-okuyucu', 'Konsol'] },
      { id: 'cevre-birimleri', name: 'Bilgisayar Çevre Birimleri', words: ['Fare', 'Klavye', 'Monitör', 'Kulaklık', 'Hoparlör', 'Yazıcı'] },
      { id: 'depolama-guc', name: 'Depolama & Güç', words: ['Powerbank', 'Flaş Bellek', 'Hard Disk', 'SSD', 'Pil', 'Akü'] },
      { id: 'ag-baglanti', name: 'Ağ & Bağlantı', words: ['Router', 'Modem', 'Bluetooth', 'Wi-Fi', 'Ethernet', 'Anten'] },
      { id: 'dijital-iletisim', name: 'Dijital İletişim', words: ['E-posta', 'SMS', 'Bildirim', 'Arama', 'Sohbet', 'Forum'] },
      { id: 'guvenlik-erisim', name: 'Güvenlik & Erişim', words: ['Şifre', 'PIN Kodu', 'Antivirüs', 'Biyometri', 'Token', 'Captcha'] },
      { id: 'yazilim-web', name: 'Yazılım & Web', words: ['Uygulama', 'Web Sitesi', 'Tarayıcı', 'Sunucu', 'Veritabanı', 'Bulut'] },
      { id: 'uzay-nesneleri', name: 'Uzay & Gök Cisimleri', words: ['Güneş', 'Ay', 'Yıldız', 'Gezegen', 'Galaksi', 'Karadelik'] },
      { id: 'bilim-olcum-araclari', name: 'Bilim & Ölçüm Araçları', words: ['Teleskop', 'Mikroskop', 'Termometre', 'Barometre', 'Pusula', 'Büyüteç'] },
      { id: 'temel-bilimler', name: 'Temel Bilim Dalları', words: ['Fizik', 'Kimya', 'Biyoloji', 'Astronomi', 'Jeoloji', 'Matematik'] },
      { id: 'kimya-madde', name: 'Kimya & Madde', words: ['Atom', 'Molekül', 'Element', 'İyon', 'Katalizör', 'Çözelti'] },
      { id: 'biyoloji-genetik', name: 'Biyoloji & Genetik', words: ['DNA', 'RNA', 'Gen', 'Kromozom', 'Hücre', 'Protein'] },
      { id: 'enerji-turleri', name: 'Enerji Türleri', words: ['Elektrik', 'Biyokütle', 'Kinetik', 'Termik', 'Nükleer', 'Jeotermal'] },
      { id: 'robotik-yeni-teknoloji', name: 'Robotik & Yeni Teknoloji', words: ['Drone', 'Robot', 'Uydu', 'Sensör', 'Çip', 'Lazer'] },
      { id: 'aydinlatma-araclari', name: 'Aydınlatma Araçları', words: ['Ampul', 'LED', 'Fener', 'Spot', 'Avize', 'Abajur'] },
    ],
  },
];

function trKey(value) {
  return String(value ?? '').trim().toLocaleLowerCase('tr-TR');
}

/**
 * Tek bir kelime grubunu (cluster) standart şemaya normalize eder.
 * Tekrarlayan kelimeleri temizler; en az 2 benzersiz kelime yoksa null döner.
 */
export function normalizeTraitorGroup(group, index = 0, setId = 'custom') {
  if (!group || typeof group !== 'object') return null;

  const rawWords = Array.isArray(group.words) ? group.words : [];
  const seen = new Set();
  const words = [];

  for (const w of rawWords) {
    const trimmed = String(w ?? '').trim();
    if (!trimmed) continue;
    const key = trKey(trimmed);
    if (seen.has(key)) continue;
    seen.add(key);
    words.push(trimmed);
  }

  if (words.length < 2) return null;

  const id = group.id ? String(group.id).trim() : `${setId}_g${index + 1}`;
  const name = String(group.name ?? '').trim() || `Grup ${index + 1}`;

  return {
    id,
    name,
    words,
  };
}

/**
 * Tek bir kelime çiftini standart şemaya normalize eder (geriye dönük uyumluluk / özel 2'li çiftler için).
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
  if (trKey(normal) === trKey(traitor)) return null;

  return {
    id: id || `${setId}_p${index + 1}`,
    normal,
    traitor,
  };
}

/**
 * Tek bir kelime setini standart v2 şemasına normalize eder.
 * Hem yeni `groups` yapısını hem de isteğe bağlı eski `pairs` dizisini destekler.
 */
export function normalizeTraitorSet(set) {
  if (!set || typeof set !== 'object') return null;

  const id = String(set.id ?? '').trim();
  const name = String(set.name ?? '').trim();
  if (!id || !name) return null;

  const rawGroups = Array.isArray(set.groups) ? set.groups : [];
  const groups = rawGroups
    .map((group, idx) => normalizeTraitorGroup(group, idx, id))
    .filter(Boolean);

  const rawPairs = Array.isArray(set.pairs) ? set.pairs : [];
  const pairs = rawPairs
    .map((pair, idx) => normalizeTraitorPair(pair, idx, id))
    .filter(Boolean);

  if (groups.length === 0 && pairs.length === 0) return null;

  return {
    id,
    name,
    description: String(set.description ?? '').trim(),
    icon: String(set.icon ?? '🗂️').trim() || '🗂️',
    color: String(set.color ?? '#6366f1').trim() || '#6366f1',
    isBuiltIn: Boolean(set.isBuiltIn),
    groups,
    pairs,
  };
}

/**
 * Bir kelime grubundaki olası çift kombinasyon sayılarını döndürür.
 */
export function countGroupCombinations(group) {
  const rawWords = Array.isArray(group?.words) ? group.words : [];
  const unique = new Set(rawWords.map(trKey).filter(Boolean));
  const n = unique.size;
  return {
    words: n,
    unordered: (n * (n - 1)) / 2,
    ordered: n * (n - 1),
  };
}

/**
 * Bir setin toplam grup, kelime ve kombinasyon istatistiklerini döndürür.
 */
export function countSetStats(set) {
  const groups = Array.isArray(set?.groups) ? set.groups : [];
  const pairs = Array.isArray(set?.pairs) ? set.pairs : [];

  let groupCount = 0;
  let wordCount = 0;
  let unorderedPairCount = 0;
  let orderedPairCount = 0;

  for (const g of groups) {
    const combo = countGroupCombinations(g);
    if (combo.words < 2) continue;
    groupCount += 1;
    wordCount += combo.words;
    unorderedPairCount += combo.unordered;
    orderedPairCount += combo.ordered;
  }

  for (const p of pairs) {
    if (!p || !p.normal || !p.traitor) continue;
    if (trKey(p.normal) === trKey(p.traitor)) continue;
    groupCount += 1;
    wordCount += 2;
    unorderedPairCount += 1;
    orderedPairCount += 1;
  }

  return {
    groupCount,
    wordCount,
    unorderedPairCount,
    orderedPairCount,
  };
}

const BUILT_IN_TRAITOR_SETS = RAW_TRAITOR_SETS.map((raw) =>
  normalizeTraitorSet({
    ...raw,
    isBuiltIn: true,
    groups: raw.groups.map((g, idx) => ({
      id: g.id || `${raw.id}_g${idx + 1}`,
      name: g.name,
      words: g.words,
    })),
    pairs: [],
  })
).filter(Boolean);

/**
 * Yerleşik tüm "Aramızdaki Hain" kelime setlerinin derin kopyasını döndürür.
 */
export function getBuiltInTraitorSets() {
  return deepClone(BUILT_IN_TRAITOR_SETS);
}

/**
 * Seçili set kimliklerine göre düzleştirilmiş kelime gruplarını döndürür.
 * `selectedSetIds` boşsa veya `'all'` içeriyorsa tüm setlerin grupları döner.
 * Eski özel setlerdeki `pairs` girdilerini 2 kelimelik `fixedDirection: true` grup olarak ekler.
 */
export function getGroupsForSelectedSets(sets, selectedSetIds = ['all']) {
  const safeSets = Array.isArray(sets) ? sets : [];
  const ids = Array.isArray(selectedSetIds) ? selectedSetIds.filter(Boolean) : [];
  const useAll = ids.length === 0 || ids.includes('all');
  const idSet = useAll ? null : new Set(ids);

  const result = [];
  for (const set of safeSets) {
    if (!set) continue;
    if (idSet && !idSet.has(set.id)) continue;

    if (Array.isArray(set.groups)) {
      for (const group of set.groups) {
        if (!group || !Array.isArray(group.words) || group.words.length < 2) continue;
        result.push({
          id: group.id,
          name: group.name,
          words: group.words.slice(),
          setId: set.id,
          setName: set.name,
        });
      }
    }

    if (Array.isArray(set.pairs)) {
      for (const pair of set.pairs) {
        if (!pair || !pair.normal || !pair.traitor) continue;
        if (trKey(pair.normal) === trKey(pair.traitor)) continue;
        result.push({
          id: pair.id,
          name: set.name,
          words: [pair.normal, pair.traitor],
          fixedDirection: true,
          setId: set.id,
          setName: set.name,
        });
      }
    }
  }
  return result;
}

/**
 * Geriye dönük uyumluluk: seçili setlerdeki grupları ve eski `pairs` dizilerini
 * sırasız (`i < j`) çift listesine açarak döndürür.
 */
export function getPairsForSelectedSets(sets, selectedSetIds = ['all']) {
  const safeSets = Array.isArray(sets) ? sets : [];
  const ids = Array.isArray(selectedSetIds) ? selectedSetIds.filter(Boolean) : [];
  const useAll = ids.length === 0 || ids.includes('all');
  const idSet = useAll ? null : new Set(ids);

  const result = [];
  for (const set of safeSets) {
    if (!set) continue;
    if (idSet && !idSet.has(set.id)) continue;

    if (Array.isArray(set.groups)) {
      for (const group of set.groups) {
        if (!group || !Array.isArray(group.words) || group.words.length < 2) continue;
        const words = group.words;
        for (let i = 0; i < words.length; i++) {
          for (let j = i + 1; j < words.length; j++) {
            const normal = words[i];
            const traitor = words[j];
            const sortedKey = [normal, traitor].sort((a, b) => a.localeCompare(b, 'tr-TR')).join('|');
            result.push({
              id: `${group.id}::${sortedKey}`,
              groupId: group.id,
              groupName: group.name,
              normal,
              traitor,
              setId: set.id,
              setName: set.name,
            });
          }
        }
      }
    }

    if (Array.isArray(set.pairs)) {
      for (const pair of set.pairs) {
        if (!pair || !pair.normal || !pair.traitor) continue;
        if (trKey(pair.normal) === trKey(pair.traitor)) continue;
        result.push({
          id: pair.id,
          groupId: pair.id,
          groupName: set.name,
          normal: pair.normal,
          traitor: pair.traitor,
          setId: set.id,
          setName: set.name,
        });
      }
    }
  }
  return result;
}
