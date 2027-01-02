/** Nasıl Oynanır? ekranı: Tabu, Sessiz Sinema, Kukla, Aramızdaki Hain ve Kim Yapar? kuralları. */
import { navigate } from '../router.js';
import { headerHTML } from '../ui.js';

export function renderHowToPlay(view, { tab = 'tabu' } = {}) {
  const renderTabContent = () => {
    if (tab === 'charades') {
      return `
        <section class="card howto-card">
          <h3 class="section-title">🎭 Klasik Sessiz Sinema</h3>
          <ul class="howto-list">
            <li>Anlatıcı ekrandaki kelimeyi <b>konuşmadan ve ses çıkarmadan</b> yalnızca beden hareketleriyle canlandırır.</li>
            <li>Takım arkadaşları kelimeyi doğru tahmin ederse <b>DOĞRU (+1 puan)</b> basılır ve yeni karta geçilir.</li>
            <li>Anlatıcı konuşur veya ses çıkarırsa <b>KONUŞTU</b> ceza butonuna basılır (ayarlardan 0 / −1 / −2 puan seçilebilir).</li>
            <li>İstenirse pas hakkı kullanılarak <b>PAS</b> geçilebilir (Oyun Boyunca, Tur Başına veya Sınırsız pas).</li>
          </ul>
        </section>

        <section class="card howto-card">
          <h3 class="section-title">🕵️ Gizli Görevli Sessiz Sinema</h3>
          <ul class="howto-list">
            <li>Kartta iki bilgi çıkar: <b>ana kelime</b> ve kimseye gösterilmeyen bir <b>gizli görev</b> (ör. <em>"Robot gibi hareket et."</em>).</li>
            <li>Anlatıcı kelimeyi anlatırken gizli görevi de yerine getirmeye çalışır.</li>
            <li>Hem kelime bilinip hem gizli görev tamamlanırsa karttaki <b>⭐ Görev Tamamlandı</b> düğmesi aktif edilip <b>DOĞRU</b>'ya basılır ve bonus puan (<b>+1</b> veya <b>+2</b>) kazanılır.</li>
            <li>Kelime tahmin edilmeden süre biterse bonus puan verilmez.</li>
          </ul>
        </section>

        <section class="card howto-card">
          <h3 class="section-title">📖 Sahne &amp; Hikâye Anlatma</h3>
          <ul class="howto-list">
            <li>Tek bir kelime yerine kısa bir <b>olay veya komik durum</b> gösterilir (ör. <em>"Sabah uyanan bir adam otobüsü kaçırır..."</em>).</li>
            <li>Anlatıcı sahneyi sessizce canlandırır; takım arkadaşları alttaki <b>Tahmin Edilecek Olayı</b> yakın şekilde tahmin etmeye çalışır.</li>
            <li>Doğru tahmin edildiğinde sahne puanı kazanılır (varsayılan <b>+2 puan</b>, kurulumdan <b>+1 / +2 / +3</b> olarak ayarlanabilir).</li>
          </ul>
        </section>

        <section class="card howto-card">
          <h3 class="section-title">⚙️ Ortak Kurallar &amp; Kartlar</h3>
          <ul class="howto-list">
            <li>Kurulumda birden fazla oynanış türünü aynı anda seçerseniz kartlar karışık gelir.</li>
            <li>Tur sayısı (1–20) veya hedef puan (10–100) ile oyun bitiş modu belirlenebilir.</li>
            <li>Tüm varsayılan kelimeler, görevler ve sahneler <b>📚 Kartları Yönet</b> ekranından aranabilir, düzenlenebilir ve yeni kartlar eklenebilir.</li>
          </ul>
        </section>`;
    }

    if (tab === 'traitor') {
      return `
        <section class="card howto-card">
          <h3 class="section-title">🕵️ Aramızdaki Hain Nedir?</h3>
          <ul class="howto-list">
            <li>En az <b>3 oyuncu</b> ile tek cihaz üzerinden oynanan sosyal çıkarım oyunudur.</li>
            <li><b>Masumlar</b> aynı gizli kelimeyi, <b>Hainler</b> ise aynı gruptan ilişkili farklı bir gizli kelimeyi alır.</li>
            <li>Her kelime seti birbiriyle yakın <b>kelime gruplarından</b> oluşur (ör. <em>Su Kütleleri: Okyanus, Deniz, Göl, Nehir…</em>). Oyun her elde bir gruptan rastgele iki farklı kelime seçerek tekrarları önler.</li>
            <li>Birden fazla hain varsa <b>hainler birbirini bilir</b>; masumlar ise kimin hain olduğunu bilmez.</li>
            <li><b>🕶️ Gizli Mod (İsteğe Bağlı):</b> Açıldığında kimse Masum mu Hain mi olduğunu bilmez; herkes yalnızca kendi kelimesini görür ve hainler birbirini göremez.</li>
          </ul>
        </section>

        <section class="card howto-card">
          <h3 class="section-title">🤫 Gizli Kelime &amp; Konuşma Turları</h3>
          <ul class="howto-list">
            <li>Oyun başında telefon sırayla her oyuncuya verilir; her oyuncu yalnızca kendi rolünü ve gizli kelimesini görür.</li>
            <li>Ardından belirlenen tur sayısı boyunca (<b>1–3 tur</b> veya rastgele) herkes sırayla kendi kelimesini doğrudan söylemeden ilişkili bir kelime veya kısa bir ipucu verir.</li>
            <li>Amaç: Masumlar kelimeyi açık etmeden hainleri yakalamaya çalışır; hainler ise masum gibi davranarak gizlenir.</li>
          </ul>
        </section>

        <section class="card howto-card">
          <h3 class="section-title">🗳️ Oylama ve Eşitlik Kuralı</h3>
          <ul class="howto-list">
            <li>Konuşma turları tamamlandığında telefon tekrar elden ele dolaşır ve herkes gizlice <b>1 oy</b> kullanır. Kimse kendine oy veremez.</li>
            <li>1. oylamada en çok oyu tek bir kişi alırsa o oyuncu elenir ve oyun biter.</li>
            <li>1. oylamada en yüksek oyda <b>eşitlik</b> olursa, yalnızca eşit kalan adaylar arasında <b>sıfırdan 2. oylama</b> yapılır (1. tur oyları taşınmaz).</li>
          </ul>
        </section>

        <section class="card howto-card">
          <h3 class="section-title">🏆 Kazanma Koşulları</h3>
          <ul class="howto-list">
            <li>Elenen kişi <b>Hain</b> ise <b>Masumlar kazanır</b>; <b>Masum</b> ise <b>Hainler kazanır</b>.</li>
            <li>2. oylamada da eşitlik olursa (2 veya daha fazla aday):
              <br>• Eşit kalanların tamamı <b>Hain</b> ise → <b>Masumlar kazanır</b>.
              <br>• Eşit kalanların tamamı <b>Masum</b> ise → <b>Hainler kazanır</b>.
              <br>• Eşit kalanlar arasında hem hain hem masum varsa → kimse elenmez ve oyun <b>Berabere</b> biter.</li>
          </ul>
        </section>`;
    }

    if (tab === 'kimyapar') {
      return `
        <section class="card howto-card">
          <h3 class="section-title">👉 Kim Yapar? Nedir?</h3>
          <ul class="howto-list">
            <li>En az <b>3 oyuncu</b> ile tek cihaz üzerinden oynanan eğlenceli bir parti ve oylama oyunudur.</li>
            <li>Her turda ekranda komik veya şaşırtıcı bir soru çıkar (ör. <em>"Grubun en geç kalanı kim?"</em>).</li>
            <li>Soruyu beğenmezseniz oylamaya geçmeden önce <b>🔄 Soruyu Değiştir</b> butonuyla başka bir soru getirebilirsiniz.</li>
          </ul>
        </section>

        <section class="card howto-card">
          <h3 class="section-title">🗳️ Sırayla Gizli Oylama</h3>
          <ul class="howto-list">
            <li><b>Oylamayı Başlat</b>'a basıldığında telefon sırayla her oyuncuya verilir; herkes gizlice tek bir kişiye oy verir.</li>
            <li><b>🙋 Kendine Oy Verme:</b> Kurulumdan açıldığında oyuncular kendilerine de oy verebilir; kapatıldığında yalnızca diğer oyuncular seçilebilir.</li>
            <li>Tüm oylar tamamlandığında telefon masaya / ortaya konur ve <b>👀 Sonuçları Aç</b> butonuyla sonuçlar hep birlikte görülür.</li>
          </ul>
        </section>

        <section class="card howto-card">
          <h3 class="section-title">🕶️ Anonim Oylama &amp; Eşitlik</h3>
          <ul class="howto-list">
            <li><b>Oyları Gizle (Anonim):</b> Açıkken her oyuncunun kaç oy aldığı görünür ancak kimin kime oy verdiği gizli kalır. Kapalıyken oy veren isimler de gösterilir.</li>
            <li>Bir turda en yüksek oyu birden fazla kişi paylaşırsa eşit kalan oyuncular <b>ortak seçilenler</b> olarak ilan edilir.</li>
          </ul>
        </section>

        <section class="card howto-card">
          <h3 class="section-title">🏆 Unvanlar &amp; Özel Sorular</h3>
          <ul class="howto-list">
            <li>Oyun sonunda en çok seçilenler ve oy istatistiklerine göre eğlenceli <b>Gecenin Unvanları</b> (ör. oybirliği, en çok oy alan vb.) verilir.</li>
            <li>Kurulum ekranındaki <b>✏️ Özel Soru Ekle</b> bölümünden veya oyun içindeki <b>➕ Soru Ekle</b> butonundan kendi sorularınızı ekleyip anında oynayabilirsiniz.</li>
          </ul>
        </section>`;
    }

    if (tab === 'puppet') {
      return `
        <section class="card howto-card">
          <h3 class="section-title">🪆 Kukla Modu Nedir?</h3>
          <ul class="howto-list">
            <li>Her iki takımda en az <b>2 oyuncu</b> bulunur.</li>
            <li>Her turda aktif takımdan birbirinden farklı <b>2 kişi</b> adil sırayla seçilir:
              <br><b>🗣️ Yönlendirici:</b> Telefon ekranındaki eylemi görür.
              <br><b>🪆 Kukla:</b> Ekrana bakmaz, verilen komutları hareketle uygular.</li>
          </ul>
        </section>

        <section class="card howto-card">
          <h3 class="section-title">📖 Nasıl Oynanır? (Örnek)</h3>
          <div class="howto-example">
            <b>Örnek Kart:</b> Araba Sürmek<br>
            ✅ <b>Doğru komut:</b> <em>"Oturur gibi yap, iki elini öne uzat, yuvarlak bir şey tutar gibi çevir, sağ ayağınla yere bas."</em><br>
            ❌ <b>Yasak (İhlal):</b> <em>"Direksiyon çevir", "Trafikte sürdüğümüz şey", "Yolda gidiyorsun"</em> gibi nesne adı veya bilgi vermek yasaktır!
          </div>
          <ul class="howto-list">
            <li>Yönlendirici <b>sadece fiziksel hareket komutları</b> verir; nesne adı, yer, ses veya dolaylı ipucu veremez.</li>
            <li>Kukla hareketleri uygular; <b>kukla ve takım arkadaşları</b> yapılan eylemi birlikte tahmin eder.</li>
            <li>Bilindiğinde <b>DOĞRU (+1 puan)</b> basılır ve sıradaki karta geçilir.</li>
          </ul>
        </section>

        <section class="card howto-card">
          <h3 class="section-title">🚫 İhlal, Pas ve Ayarlar</h3>
          <ul class="howto-list">
            <li>Yönlendirici bilgi/ipucu verirse <b>İHLAL</b> butonuna basılır (ceza: 0 / −1 / −2 puan).</li>
            <li>Pas sistemi (Oyun Boyunca / Tur Başına / Sınırsız), tur süresi (30–120 sn) ve bitiş modu (Tur Sayısı / Hedef Puan) Tabu ile aynıdır.</li>
            <li>3 vs 2 gibi farklı takım boyutlarında da her takımın sırası bağımsız ve adil ilerler.</li>
          </ul>
        </section>`;
    }

    return `
      <section class="card howto-card">
        <h3 class="section-title">🎯 Klasik Tabu</h3>
        <ul class="howto-list">
          <li>Her takımda en az <b>2 oyuncu</b> bulunur. Mavi ve Kırmızı takım sırayla oynar; takım içinde herkes anlatmadan aynı kişi tekrar gelmez.</li>
          <li>Anlatıcı üstteki <b>ana kelimeyi</b>, alttaki <b>5 yasaklı kelimeyi</b> (veya köklerini) söylemeden takım arkadaşlarına anlatır.</li>
          <li><b>DOĞRU (+1 puan)</b>, <b>TABU (0 / −1 / −2 puan)</b> ve <b>PAS (0 puan)</b> butonları kullanılır.</li>
          <li>İsteğe bağlı açılan <b>⭐ Altın Kartlar</b> bilindiğinde <b>+2 puan</b> kazandırır.</li>
        </ul>
      </section>

      <section class="card howto-card">
        <h3 class="section-title">💣 Bomba Modu (Sıcak Patates)</h3>
        <ul class="howto-list">
          <li>Oyun başında takımların <b>sabit oturma sırası</b> belirlenir. Eşit olmayan takımlarda (ör. 3 vs 2) her takım kendi sırasını takip eder; kimse üst üste iki kez oynamaz.</li>
          <li>Her el seçilen aralıktan (<b>30–60</b> ile <b>30–120 sn</b> arası) gizli bir fitille başlar; sayaç rastgele anlarda hızlanıp kızarır.</li>
          <li>Takımın kelimeyi bilince <b>DOĞRU</b>'ya basılır ve telefon sıradaki rakibe verilir.</li>
          <li><b>TABU</b> yapılırsa bomba aynı kişide kalır ve süreden <b>4 saniye yanar</b>. Bomba kimin elinde patlarsa <b>karşı takım +1 puan</b> alır.</li>
        </ul>
      </section>

      <section class="card howto-card">
        <h3 class="section-title">🗣️ Az Kelime Modu</h3>
        <ul class="howto-list">
          <li>Yasaklı kelimeler ve <b>TABU</b> butonu yoktur; amaç hedef kelimeleri <b>en az kelime söyleyerek</b> anlatmaktır.</li>
          <li>Kurulumdan her turda anlatılacak kelime sayısı (<b>1–10</b>) ve pas cezası (<b>+3 / +4 / +5 kelime</b>) seçilir.</li>
          <li>Bu modda pas hakkı <b>sınırsızdır</b>. Söylenen her kelime için <b>+1 KELİME</b>'ye basılır (yanlış basımda <b>−1 Geri Al</b>).</li>
          <li>Oyun sonunda toplamda <b>en az kelime kullanan takım</b> kazanır.</li>
        </ul>
      </section>

      <section class="card howto-card">
        <h3 class="section-title">⚙️ Pas Sistemleri &amp; Özel Setler</h3>
        <ul class="howto-list">
          <li><b>Oyun Boyunca (0–30):</b> Takımın tüm oyun boyunca kullanacağı toplam pas hakkı.</li>
          <li><b>Tur Başına (1–7):</b> Her yeni turda sıfırlanan anlatıcı pas hakkı.</li>
          <li><b>Sınırsız:</b> Pas kısıtlaması olmadan oynanır.</li>
          <li><b>Kelime Setleri</b> bölümünden kendi setlerinizi oluşturabilir, toplu kelime ekleyebilir ve WhatsApp üzerinden arkadaşlarınızla paylaşabilirsiniz.</li>
        </ul>
      </section>`;
  };

  const render = () => {
    view.innerHTML = `
      ${headerHTML('📖 Nasıl Oynanır?', { back: true })}
      <div class="container narrow">
        <div class="tabs howto-tabs" role="tablist" aria-label="Oyun kuralları">
          <button class="tab ${tab === 'tabu' ? 'active' : ''}" role="tab" aria-selected="${tab === 'tabu'}" type="button" data-htp-tab="tabu">🎯 Tabu</button>
          <button class="tab ${tab === 'charades' ? 'active' : ''}" role="tab" aria-selected="${tab === 'charades'}" type="button" data-htp-tab="charades">🎬 Sessiz Sinema</button>
          <button class="tab ${tab === 'puppet' ? 'active' : ''}" role="tab" aria-selected="${tab === 'puppet'}" type="button" data-htp-tab="puppet">🪆 Kukla</button>
          <button class="tab ${tab === 'traitor' ? 'active' : ''}" role="tab" aria-selected="${tab === 'traitor'}" type="button" data-htp-tab="traitor">🕵️ Hain</button>
          <button class="tab ${tab === 'kimyapar' ? 'active' : ''}" role="tab" aria-selected="${tab === 'kimyapar'}" type="button" data-htp-tab="kimyapar">👉 Kim Yapar?</button>
        </div>

        <div class="howto-content">${renderTabContent()}</div>

        <div class="bottom-actions">
          <button class="btn btn-secondary" type="button" data-action="back2">← Ana Menü</button>
          <button class="btn btn-play" type="button" data-action="play">▶ Oyna</button>
        </div>
      </div>`;

    view.querySelectorAll('[data-htp-tab]').forEach((b) =>
      b.addEventListener('click', () => {
        tab = b.dataset.htpTab;
        render();
      }),
    );
    view.querySelector('[data-action="play"]').addEventListener('click', () => navigate('gameselect'));
    view.querySelectorAll('[data-action="back"], [data-action="back2"]').forEach((b) =>
      b.addEventListener('click', () => navigate('menu')),
    );
  };

  render();
}
