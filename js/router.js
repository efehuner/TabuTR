/** TabuTR – Basit ekran yönlendiricisi. */

const screens = new Map();
let cleanup = null;
let currentName = null;
let navToken = 0;

/**
 * Ekran kaydı. render(container, params) isteğe bağlı olarak bir temizleme fonksiyonu döndürür.
 */
export function registerScreen(name, render) {
  screens.set(name, render);
}

export function navigate(name, params = {}) {
  const render = screens.get(name);
  if (!render) throw new Error(`Ekran bulunamadı: ${name}`);
  if (typeof cleanup === 'function') {
    try { cleanup(); } catch (e) { console.error(e); }
  }
  cleanup = null;
  closeAllModals();
  const app = document.getElementById('app');
  app.innerHTML = '';
  app.dataset.screen = name;
  currentName = name;
  const view = document.createElement('div');
  view.className = `screen screen-${name}`;
  app.appendChild(view);
  const token = ++navToken;
  const ret = render(view, params);
  // Ekran render sırasında başka bir ekrana yönlendirdiyse onun temizleyicisini ezme
  if (token === navToken) cleanup = typeof ret === 'function' ? ret : null;
  window.scrollTo(0, 0);
}

export function currentScreen() {
  return currentName;
}

function closeAllModals() {
  const root = document.getElementById('modal-root');
  if (root) root.innerHTML = '';
}

/**
 * Android donanım / hareket geri tuşu için aktif ekrana göre geri dönüş davranışı.
 * @param {() => void} onMenuBack Ana menüdeyken geri tuşuna basıldığında çalışır
 */
export function handleBack(onMenuBack) {
  const modal = document.querySelector('#modal-root .modal-overlay');
  if (modal) {
    const closeBtn = modal.querySelector('.modal-close');
    if (closeBtn) closeBtn.click();
    return;
  }
  const turnOverExit = document.querySelector('.turn-over [data-action="exit"]');
  if (turnOverExit) {
    turnOverExit.click();
    return;
  }
  const backBtn = document.querySelector('#app [data-action="back"]');
  if (backBtn) {
    backBtn.click();
    return;
  }
  const quitBtn = document.querySelector('#app [data-action="quit"]');
  if (quitBtn) {
    quitBtn.click();
    return;
  }
  if (currentName === 'results' || currentName === 'goodbye') {
    navigate('menu');
    return;
  }
  if (currentName === 'menu') {
    onMenuBack?.();
  }
}
