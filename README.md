# TabuTR – Türkçe Tabu Oyunu

**TabuTR**, arkadaşlarınızla aynı ortamda oynayabileceğiniz, tamamen Türkçe, mobil uyumlu, çevrimdışı çalışabilen (PWA) ve kendi kelime setlerinizi oluşturabileceğiniz modern bir Tabu web uygulamasıdır.

## Projenin Amacı

Kullanıcıların herhangi bir sunucuya veya ek kurulum adımına ihtiyaç duymadan tarayıcı veya mobil cihaz üzerinden iki takım halinde Tabu oynayabilmesini, oyun kurallarını özelleştirebilmesini, kendi kelime setlerini yönetebilmesini ve verilerini cihazlarında kalıcı olarak saklayabilmesini sağlamaktır.

## Özellikler

- **Tamamen Türkçe Arayüz:** Bütün menüler, uyarılar, butonlar ve oyun akışı Türkçedir.
- **İki Takımlı Dönüşümlü Sistem (Mavi & Kırmızı):**
  - Özelleştirilebilir takım adları ve sınırsız oyuncu ekleme/silme.
  - Minimum 4 oyuncu kuralı: Her iki takımda en az 2 oyuncu bulunması zorunludur (2 Mavi + 2 Kırmızı).
  - Takımlar her zaman dönüşümlü oynar (Mavi Takım başlar).
  - Takım içinde oyuncular rastgele ve adil seçilir; herkes bir kez anlatmadan aynı oyuncu tekrar seçilmez.
- **Kapsamlı Kelime Seti Yönetimi:**
  - **Varsayılan Kelimeler:** Günlük hayat, yiyecek & içecek, doğa & hayvanlar, bilim & teknoloji, meslekler, coğrafya ve genel kültür kategorilerinden **221 hazır Türkçe Tabu kartı** (her kartta 1 ana kelime + 5 yasaklı kelime).
  - **Kendi Kelimelerim:** Kullanıcıya özel kelime seti oluşturma, ekleme, düzenleme ve silme.
  - **Karışık Mod:** Varsayılan ve özel kelimeleri birlikte kullanabilme.
  - **Minimum Kelime Koruması:** Oyun başlatılırken seçilen setin yeterliliği kontrol edilir (varsayılan sette en az 20, özel sette en az 10 kelime). Kullanıcı istediği kelimeyi silebilir; ancak kelime sayısı sınırın altındaysa oyun başlatılamaz ve uyarı gösterilir.
- **Akıllı Kelime Karıştırma:**
  - Her yeni oyunda kelimeler Fisher–Yates algoritmasıyla karıştırılır.
  - Aynı oyun içinde gösterilen kelimeler tekrar etmez; havuz bittiğinde yeniden karıştırılır.
  - Önceki oyunlarda görülmemiş kelimelere öncelik verilir.
- **Oyun Mekaniği ve Süre Sistemi:**
  - **DOĞRU (+1 puan)**, **TABU (-1 puan)** ve **PAS (puan değişmez)** aksiyonları.
  - Takımların puanları ve pas hakları birbirinden bağımsız tutulur; pas hakkı 0 olduğunda PAS butonu devre dışı kalır.
  - Ayarlanabilir tur süresi (`30`, `45`, `60`, `90`, `120` saniye — varsayılan `60` sn), tur sayısı (`1–20` — varsayılan `5`) ve pas hakkı (`0–30` — varsayılan `5`).
  - 1 tur, Mavi ve Kırmızı takımın birer kez anlatmasıyla tamamlanır.
  - **Son 10 Saniye Uyarısı:** Görsel kenarlık/sayaç uyarısı ve Web Audio API ile üretilen düşük seviyeli, tek seferlik bildirim sesi; süre bitişi, oyun sonu bildirim sesleri ve Android titreşim geri bildirimi ayarlardan bağımsız olarak açılıp kapatılabilir.
- **Android / Mobil Uyumluluk İyileştirmeleri:**
  - Aktif anlatım süresince ekranın kapanmasını önleyen **Wake Lock** desteği.
  - Hızlı dokunmalarda gecikmeyi ve yanlışlıkla yakınlaştırmayı önleyen `touch-action: manipulation` ve dokunsal titreşim geri bildirimi.
- **Oyun Sonu Maç Özeti & Günün Yıldızı:**
  - Oyun sonunda kazanan takım ve puanların yanı sıra toplam doğru/tabu/pas sayıları ve en yüksek net skoru yapan **Günün Yıldızı** oyuncusu gösterilir.
- **Hatalı Kelime Bildirme:**
  - Oyun kartı üzerinden oyunu, süreyi, puanı veya pas hakkını etkilemeden hatalı kart bildirimi yapılabilir.
  - Varsayılan ve kullanıcıya ait kelimeler için yapılan bildirimler ayrı ayrı cihazda saklanır ve görüntülenebilir.
- **Oyun Geçmişi:**
  - Tamamlanan oyunların tarihi, takım adları, puanları, kazananı, oynanan tur sayısı ve tur bazlı ayrıntıları cihazda saklanır.
  - Onay penceresiyle geçmişi temizleme desteği bulunur.
- **PWA ve Çevrimdışı Destek:**
  - `manifest.webmanifest` ve Service Worker (`sw.js`) ile mobil cihazlara uygulama gibi yüklenebilir ve internet olmadan oynanabilir.
  - Tüm ayarlar, özel kelimeler, bildirimler ve oyun geçmişi `LocalStorage` üzerinde kalıcı olarak saklanır.

## Kullanılan Teknolojiler

- **HTML5 & CSS3:** Responsive (mobil, tablet, masaüstü) tasarım, CSS değişkenleri ve güvenli alan (`safe-area-inset`) desteği.
- **Saf JavaScript (ES Modülleri):** Herhangi bir harici kütüphane veya derleme (build) adımı gerektirmez.
- **Web Audio API:** Harici ses dosyasına gerek duymadan hafif uyarı ve bitiş sesleri üretimi.
- **LocalStorage:** Kalıcı istemci tarafı veri saklama.
- **PWA (Web App Manifest + Service Worker):** Çevrimdışı önbellekleme ve ana ekrana ekleme desteği.
- **GitHub Actions:** Otomatik GitHub Pages dağıtımı.

## Proje Yapısı

```text
Tabu/
├── index.html                  # Uygulama giriş sayfası
├── manifest.webmanifest        # PWA manifest dosyası
├── sw.js                       # Çevrimdışı destek için Service Worker
├── .nojekyll                   # GitHub Pages statik sunum ayarı
├── css/
│   └── style.css               # Tüm ekranlar için responsive stiller
├── icons/                      # SVG ve PNG uygulama ikonları
├── js/
│   ├── app.js                  # Uygulama başlatıcı ve ekran kayıtları
│   ├── config.js               # Sabitler ve varsayılan ayarlar
│   ├── game.js                 # DOM'dan bağımsız oyun motoru (TabuGame)
│   ├── pwa.js                  # Service Worker kaydı ve yükleme istemi
│   ├── router.js               # Ekran yönlendiricisi
│   ├── sound.js                # Web Audio API bildirim sesleri
│   ├── storage.js              # LocalStorage veri katmanı
│   ├── timer.js                # Geri sayım zamanlayıcısı
│   ├── ui.js                   # Modal, onay penceresi ve bildirim yardımcıları
│   ├── utils.js                # Yardımcı fonksiyonlar (shuffle, esc vb.)
│   ├── data/
│   │   └── defaultWords.js     # 221 hazır Türkçe Tabu kartı
│   └── screens/
│       ├── menu.js             # Ana menü ve çıkış ekranı
│       ├── setup.js            # Takım ve oyuncu kurulum ekranı
│       ├── play.js             # Oyuncu sırası, Tabu kartı ve sonuç ekranları
│       ├── wordsets.js         # Kelime setleri, düzenleyici ve bildirimler
│       ├── settings.js         # Oyun ve ses/uyarı ayarları
│       └── history.js          # Oyun geçmişi ve ayrıntı ekranı
├── tests/
│   ├── index.html              # Tarayıcı içi test sayfası
│   └── tests.js                # Birim ve uçtan uca arayüz testleri
├── tools/
│   └── make_icons.py           # Bağımlılıksız PNG ikon üretici
└── .github/workflows/
    └── pages.yml               # GitHub Pages yayınlama iş akışı
```

## Yerel Ortamda Çalıştırma

Uygulama ES modülleri (`type="module"`) ve Service Worker kullandığı için dosyaları doğrudan çift tıklamak yerine basit bir yerel HTTP sunucusu üzerinden açmanız gerekir.

### Python ile (önerilen)

Proje klasöründe terminal açıp şu komutu çalıştırın:

```bash
python -m http.server 8000
```

Ardından tarayıcınızda şu adresi açın:

- Uygulama: `http://localhost:8000`
- Otomatik testler: `http://localhost:8000/tests/`

### Node.js veya VS Code ile

- Node.js varsa: `npx serve .`
- VS Code kullanıyorsanız **Live Server** eklentisiyle `index.html` dosyasını başlatabilirsiniz.
