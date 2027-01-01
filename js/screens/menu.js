/** Ana menü ekranı. */
import { navigate } from '../router.js';
import { confirmDialog } from '../ui.js';
import { canInstall, promptInstall, onInstallAvailabilityChange } from '../pwa.js';
import { getSettings, saveSettings } from '../storage.js';
import { applyTheme, resolveTheme } from '../theme.js';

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
  const currentTheme = resolveTheme(getSettings().theme);

  view.innerHTML = `
    <button class="btn btn-menu theme-quick-btn" type="button" data-action="toggle-theme" aria-label="Temayı değiştir" title="Açık / Koyu Tema">
      ${currentTheme === 'dark' ? '☀️ Açık' : '🌙 Koyu'}
    </button>
    <div class="menu-wrap">
      <div class="logo" aria-label="TabuTR">
        <span class="logo-blue">Tabu</span><span class="logo-red">TR</span>
      </div>
      <p class="tagline">Anlat, bil, kazan! Yasaklı kelimelere dikkat.</p>

      <nav class="menu-buttons">
        <button class="btn btn-play btn-lg" data-go="gameselect" type="button">▶ Oyna</button>
        <button class="btn btn-menu" data-go="wordsets" type="button">📚 Kelime Setleri</button>
        <button class="btn btn-menu" data-go="settings" type="button">⚙️ Ayarlar</button>
        <button class="btn btn-menu" data-go="history" type="button">🏆 Oyun Geçmişi</button>
        <button class="btn btn-menu" data-go="howtoplay" type="button">📖 Nasıl Oynanır?</button>
        <button class="btn btn-menu" data-go="feedback" type="button">💬 Geri Bildirim</button>
        <button class="btn btn-menu btn-install hidden" data-action="install" type="button">📲 Uygulamayı Yükle</button>
        <button class="btn btn-menu btn-exit" data-action="exit" type="button">🚪 Çıkış</button>
      </nav>
    </div>`;

  view.querySelectorAll('[data-go]').forEach((b) =>
    b.addEventListener('click', () => navigate(b.dataset.go)),
  );

  const installBtn = view.querySelector('[data-action="install"]');
  const refreshInstall = () => installBtn.classList.toggle('hidden', !canInstall());
  refreshInstall();
  const off = onInstallAvailabilityChange(refreshInstall);
  installBtn.addEventListener('click', () => promptInstall());

  const themeBtn = view.querySelector('[data-action="toggle-theme"]');
  themeBtn.addEventListener('click', () => {
    const s = getSettings();
    const next = resolveTheme(s.theme) === 'dark' ? 'light' : 'dark';
    s.theme = next;
    saveSettings(s);
    applyTheme(next);
    themeBtn.textContent = next === 'dark' ? '☀️ Açık' : '🌙 Koyu';
  });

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
