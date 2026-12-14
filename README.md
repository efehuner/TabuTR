# TabuTR – Türkçe Tabu Oyunu

**TabuTR**, arkadaşlarınızla aynı ortamda oynayabileceğiniz, tamamen Türkçe, mobil uyumlu, çevrimdışı çalışabilen (PWA & Android APK) ve kendi kelime setlerinizi oluşturup paylaşabileceğiniz modern bir Tabu uygulamasıdır.

## Projenin Amacı

Kullanıcıların herhangi bir sunucuya veya ek kurulum adımına ihtiyaç duymadan tarayıcı veya Android cihaz üzerinden iki takım halinde Tabu oynayabilmesini, farklı oyun modları ve esnek kurallarla oyunu özelleştirebilmesini, çoklu kelime setleri oluşturup arkadaşlarıyla paylaşabilmesini ve tüm verilerini cihazlarında kalıcı olarak saklayabilmesini sağlamaktır.

## Özellikler

- **Tamamen Türkçe ve Modern Arayüz:**
  - Açık, Koyu (**Dark Mode**) ve Sistem teması desteği (ana menüden tek dokunuşla tema geçişi).
  - Tüm menüler, uyarılar, butonlar ve oyun akışı Türkçedir.
- **İki Takımlı Dönüşümlü Sistem (Mavi & Kırmızı):**
  - Özelleştirilebilir takım adları ve sınırsız oyuncu ekleme/silme.
  - Minimum 4 oyuncu kuralı: Her iki takımda en az 2 oyuncu bulunması zorunludur (2 Mavi + 2 Kırmızı).
  - Takım içinde oyuncular rastgele ve adil seçilir; herkes bir kez anlatmadan aynı oyuncu tekrar seçilmez.
- **Üç Farklı Oyun Modu:**
  - **🎯 Klasik Tabu:** Sırayla anlatma düzeni; oyun bitişini **Tur Sayısı** (`1–20`) veya **Hedef Puan** (`10–100`) olarak belirleyebilme.
  - **💣 Bomba Modu (Sıcak Patates):** Oyun başında takımların dönüşümlü **oturma ve el değiştirme sırası** belirlenir. Her el seçilen süre aralığından (**30–60**, **60–90**, **90–120**, **30–90**, **60–120** veya **30–120 sn**) gizli bir fitille başlar; süre fitilin rastgele anlarında hızlanıp sarı ve kırmızıya döner. **DOĞRU** bilen telefonu yanındaki rakibe verir, **TABU** süreden **4 saniye yakar**, bomba kimin elinde patlarsa karşı takım **+1 puan** kazanır.
  - **🗣️ Az Kelime Modu:** Yasaklı kelime ve `TABU` butonu olmadan yalnızca hedef kelimeyi en az kelimeyle anlatma modu. Her turda anlatılacak kelime sayısı (`1–10`) seçilir, pas hakkı sınırsızdır (**+3 / +4 / +5** kelime cezası seçilebilir) ve oyun sonunda toplam en az kelime kullanan takım kazanır.
- **Esnek Oyun Kuralları & Altın Kartlar:**
  - **3'lü Pas Sistemi:** `Oyun Boyunca` (`0–30`), `Tur Başına` (`1–7`, her yeni turda sıfırlanır) veya `Sınırsız` pas seçeneği.
  - **Özelleştirilebilir Tabu Cezası:** `Ceza Yok (0)`, `−1 Puan` veya `−2 Puan`.
  - **⭐ Altın Kartlar (+2 Puan):** İsteğe bağlı açılabilen ve bilindiğinde +2 puan kazandıran bonus kartlar.
- **5.000 Kartlık Arşiv & 4 Zorluk Seviyesi:**
  - **Varsayılan Kelimeler:** Günlük hayat, nesneler, yiyecek & içecek, doğa, ünlüler, şirketler & markalar, tarih, bilim, deyimler ve soyut kavramlardan oluşan **5.000 benzersiz Türkçe Tabu kartı** (**1.500 Kolay**, **1.500 Orta**, **1.000 Zor**, **1.000 Çok Zor**).
  - Ana kelimenin parçasını veya kökünü içeren yasaklı kelimelerden arındırılmıştır (**0 örtüşme**).
  - **Ağırlıklı Zorluk Dağılımı:** Seçili zorluklara göre kartlar dengeli olasılıkla gelir (**Kolay %35 · Orta %35 · Zor %20 · Çok Zor %10**).
  - Aynı oyun içinde kelimeler tekrar etmez; önceki oyunlarda görülmemiş kelimelere öncelik verilir.
- **Çoklu Özel Kelime Setleri, Toplu Ekleme & Set Paylaşımı:**
  - İstenildiği kadar **özel kelime seti** oluşturma, ad/açıklama/renk düzenleme ve oyun kurulumunda birden fazla seti birlikte seçebilme.
  - **Toplu Kelime Ekleme:** Metin yapıştırma (`Kelime: y1, y2, y3, y4, y5 [zor]`, CSV, noktalı virgül veya Excel/E-Tablolar sekme ayrımı) ve `.txt` / `.csv` / `.json` dosya içe aktarımı ile tek seferde yüzlerce kart ekleme.
  - **Sunucusuz Mobil Set Paylaşımı:** Özel setleri WhatsApp / Android Paylaşım Menüsü üzerinden veya kopyalanabilir anlaşılır paylaşım mesajıyla gönderme; **📥 Set Al → 📋 Panodan Yapıştır** ile tam WhatsApp mesajından otomatik kod ayıklama veya `.json` içe/dışa aktarma.
- **Ses Efektleri, Uyarılar ve Görsel Geri Bildirim:**
  - Web Audio API ile dosya gerektirmeyen **Doğru**, **Altın Doğru**, **Tabu**, **Pas**, **Son 10 Saniye Uyarısı**, **Süre Bitişi / Oyun Sonu** ve **Bomba Tik-Tak / Patlama** sesleri.
  - Son 10 saniye görsel uyarısı, Android titreşim geri bildirimi ve oyun sonu **Konfeti** animasyonu.
  - Aktif anlatım süresince ekranın kapanmasını önleyen **Wake Lock** desteği.
- **Oyun Geçmişi, Liderlik Tablosu & Hatalı Kart Bildirimi:**
  - Tamamlanan oyunların ayrıntılı tur dökümleri, **Günün Yıldızı** ve **📊 Liderlik Tablosu** (En Çok Doğru Bilenler, En Çok Tabu Yapanlar, En Yüksek Takım Skorları).
  - Oyun sırasında süreyi/puanı etkilemeden hatalı kart bildirimi.
- **PWA & Android APK Desteği:**
  - `manifest.webmanifest` ve Service Worker (`sw.js`) ile çevrimdışı oynanabilirlik.
  - Capacitor 6 + GitHub Actions ile otomatik imzalı `TabuTR.apk` derlemesi ve GitHub Releases yayını.

## Kullanılan Teknolojiler

- **HTML5 & CSS3:** Responsive tasarım, Açık/Koyu tema değişkenleri, Canvas konfeti animasyonu ve güvenli alan (`safe-area-inset`) desteği.
- **Saf JavaScript (ES Modülleri):** Derleme (build) adımı olmadan modüler mimari.
- **Web Audio API:** Harici ses dosyası olmadan sentezlenen oyun sesleri.
- **CompressionStream / DecompressionStream:** Sunucusuz sıkıştırılmış set paylaşım kodları (`T2:` / `T1:`).
- **LocalStorage:** Kalıcı istemci tarafı veri saklama.
- **Capacitor 6 & GitHub Actions:** Otomatik Android APK derleme (`@capacitor/app`, `@capacitor/share`) ve GitHub Pages yayını.

## Proje Yapısı

```text
TabuTR/
├── index.html                  # Uygulama giriş sayfası
├── manifest.webmanifest        # PWA manifest dosyası
├── sw.js                       # Çevrimdışı destek için Service Worker
├── .nojekyll                   # GitHub Pages statik sunum ayarı
├── css/
│   └── style.css               # Açık/Koyu tema ve tüm ekran stilleri
├── icons/                      # SVG ve PNG uygulama ikonları
├── js/
│   ├── app.js                  # Uygulama başlatıcı, tema, #import işleyici ve geri tuşu
│   ├── bulkParser.js           # Toplu kelime ve JSON içe aktarma ayrıştırıcısı
│   ├── confetti.js             # Oyun sonu konfeti animasyonu
│   ├── config.js               # Sabitler, zorluk ağırlıkları ve varsayılan ayarlar
│   ├── game.js                 # Oyun motorları (TabuGame, BombGame ve MinWordsGame)
│   ├── pwa.js                  # Service Worker kaydı ve yükleme istemi
│   ├── router.js               # Ekran yönlendiricisi
│   ├── share.js                # Sunucusuz set paylaşım kodlayıcı, çözücü ve pano yardımcıları
│   ├── sound.js                # Web Audio API ses efektleri ve titreşim
│   ├── storage.js              # LocalStorage veri katmanı ve otomatik sürüm göçü
│   ├── theme.js                # Açık / Koyu / Sistem tema yönetimi
│   ├── timer.js                # Geri sayım zamanlayıcısı
│   ├── ui.js                   # Modal, onay penceresi ve bildirim (toast) yardımcıları
│   ├── utils.js                # Yardımcı fonksiyonlar (shuffle, esc, norm vb.)
│   ├── data/
│   │   ├── defaultWords.js     # 5.000 kartlık veri seti birleştiricisi
│   │   ├── wordsEasy.js        # 1.500 Kolay kart
│   │   ├── wordsMedium.js      # 1.500 Orta kart
│   │   ├── wordsHard.js        # 1.000 Zor kart
│   │   └── wordsVeryHard.js    # 1.000 Çok Zor kart
│   └── screens/
│       ├── menu.js             # Ana menü ve çıkış ekranı
│       ├── setup.js            # Takım, oyun modu, çoklu set ve zorluk kurulumu
│       ├── play.js             # Klasik Tabu, Bomba, Az Kelime ve sonuç ekranları
│       ├── wordsets.js         # Çoklu set yönetimi, toplu ekleme, paylaşım ve bildirimler
│       ├── settings.js         # Oyun kuralları, pas sistemi, tema ve ses ayarları
│       └── history.js          # Oyun geçmişi ve liderlik tablosu
├── tests/
│   ├── index.html              # Tarayıcı içi test sayfası
│   └── tests.js                # 143 birim ve uçtan uca arayüz testi
├── tools/
│   ├── build_words.py          # Kelime derleme ve doğrulama betiği
│   ├── curate_words.py         # Kelime kürasyon betiği
│   ├── fix_and_expand_4000.py  # Örtüşme temizleyici ve 4.000 kart oluşturucu
│   ├── expand_5000.py          # 5.000 kart genişletme ve doğrulama betiği
│   └── make_icons.py           # Bağımlılıksız PNG ikon üretici
└── .github/workflows/
    ├── build-apk.yml           # Capacitor Android APK derleme ve Release iş akışı
    └── pages.yml               # GitHub Pages yayınlama iş akışı
```

## Yerel Ortamda Çalıştırma

Uygulama ES modülleri (`type="module"`) ve Service Worker kullandığı için dosyaları doğrudan çift tıklamak yerine yerel bir HTTP sunucusu üzerinden açmanız gerekir.

### Python ile (önerilen)

Proje klasöründe terminal açıp şu komutu çalıştırın:

```bash
python -m http.server 8000
```

Ardından tarayıcınızda şu adresleri açabilirsiniz:

- Uygulama: `http://localhost:8000`
- Otomatik testler (138 test): `http://localhost:8000/tests/`

### Node.js veya VS Code ile

- Node.js varsa: `npx serve .`
- VS Code kullanıyorsanız **Live Server** eklentisiyle `index.html` dosyasını başlatabilirsiniz.
