/** Ana menü ekranı. */
import { navigate } from '../router.js';
import { confirmDialog } from '../ui.js';
import { canInstall, promptInstall, onInstallAvailabilityChange } from '../pwa.js';
import { getWords, getCustomSets } from '../storage.js';

export async function confirmExit() {
  const ok = await confirmDialog({
    title: 'Çıkış',
    message: 'TabuTR\'den çıkmak istediğinize emin misiniz? Ayarlarınız ve kelimeleriniz cihazınızda saklı kalacak.',
    confirmLabel: 'Çıkış Yap',
    danger: true,
  });
  if (!ok) return;
  try {
    const capApp = window.Capacitor?.Plugins?.App;
    if (capApp && typeof capApp.exitApp === 'function') {
      capApp.exitApp();
      return;
    }
  } catch { /* yok say */ }
  window.close(); // Tarayıcıda yalnızca script ile açılan pencerelerde çalışır
  setTimeout(() => navigate('goodbye'), 250);
}

export function renderMenu(view) {
  const defCount = getWords('default').length;
  const customSets = getCustomSets();
  const customWordsCount = customSets.reduce((sum, s) => sum + s.words.length, 0);
  const totalWords = defCount + customWordsCount;

  view.innerHTML = `
    <div class="menu-wrap">
      <div class="logo" aria-label="TabuTR">
        <span class="logo-blue">Tabu</span><span class="logo-red">TR</span>
      </div>
      <p class="tagline">Anlat, bil, kazan! Yasaklı kelimelere dikkat.</p>
      <div class="menu-stats-pill">
        <span>✨ ${totalWords.toLocaleString('tr-TR')} Kart</span>
        <span class="pill-sep">·</span>
        <span>4 Zorluk</span>
        ${customSets.length ? `<span class="pill-sep">·</span><span>${customSets.length} Özel Set</span>` : ''}
      </div>

      <nav class="menu-buttons">
        <button class="btn btn-play btn-lg" data-go="setup" type="button">▶ Oyna</button>
        <button class="btn btn-menu" data-go="wordsets" type="button">📚 Kelime Setleri</button>
        <button class="btn btn-menu" data-go="settings" type="button">⚙️ Ayarlar</button>
        <button class="btn btn-menu" data-go="history" type="button">🏆 Oyun Geçmişi</button>
        <button class="btn btn-menu btn-install hidden" data-action="install" type="button">📲 Uygulamayı Yükle</button>
        <button class="btn btn-menu btn-exit" data-action="exit" type="button">🚪 Çıkış</button>
      </nav>

      <div class="menu-teams" aria-hidden="true">
        <span class="chip chip-blue">Mavi Takım</span>
        <span class="vs">VS</span>
        <span class="chip chip-red">Kırmızı Takım</span>
      </div>
    </div>`;

  view.querySelectorAll('[data-go]').forEach((b) =>
    b.addEventListener('click', () => navigate(b.dataset.go)),
  );

  const installBtn = view.querySelector('[data-action="install"]');
  const refreshInstall = () => installBtn.classList.toggle('hidden', !canInstall());
  refreshInstall();
  const off = onInstallAvailabilityChange(refreshInstall);
  installBtn.addEventListener('click', () => promptInstall());

  view.querySelector('[data-action="exit"]').addEventListener('click', confirmExit);

  return off;
}

export function renderGoodbye(view) {
  view.innerHTML = `
    <div class="menu-wrap goodbye">
      <div class="logo"><span class="logo-blue">Tabu</span><span class="logo-red">TR</span></div>
      <h2>Görüşmek üzere! 👋</h2>
      <p class="muted">Oyunu tamamen kapatmak için bu sekmeyi veya uygulama penceresini kapatabilirsiniz.</p>
      <button class="btn btn-primary btn-lg" type="button" data-action="menu">Ana Menüye Dön</button>
    </div>`;
  view.querySelector('[data-action="menu"]').addEventListener('click', () => navigate('menu'));
}
