/** TabuTR – Arayüz yardımcıları: modal, onay penceresi, bildirim (toast). */
import { esc } from './utils.js';

/**
 * Modal açar.
 * @param {object} o
 * @param {string} o.title
 * @param {string|HTMLElement} o.body  HTML metni veya eleman
 * @param {{label:string, kind?:string, onClick?:(close:Function)=>any, id?:string}[]} [o.actions]
 * @param {boolean} [o.dismissible=true]
 * @returns {{el:HTMLElement, close:Function}}
 */
export function openModal({ title, body, actions = [], dismissible = true, className = '' }) {
  const root = document.getElementById('modal-root');
  const overlay = document.createElement('div');
  overlay.className = 'modal-overlay';
  overlay.innerHTML = `
    <div class="modal ${className}" role="dialog" aria-modal="true" aria-label="${esc(title)}">
      <div class="modal-header">
        <h2>${esc(title)}</h2>
        ${dismissible ? '<button class="icon-btn modal-close" aria-label="Kapat" type="button">✕</button>' : ''}
      </div>
      <div class="modal-body"></div>
      <div class="modal-actions"></div>
    </div>`;
  const bodyEl = overlay.querySelector('.modal-body');
  if (typeof body === 'string') bodyEl.innerHTML = body;
  else if (body) bodyEl.appendChild(body);

  const close = () => {
    overlay.remove();
    document.removeEventListener('keydown', onKey);
  };
  const onKey = (e) => {
    if (e.key === 'Escape' && dismissible) close();
  };
  document.addEventListener('keydown', onKey);

  const actionsEl = overlay.querySelector('.modal-actions');
  actions.forEach((a) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `btn ${a.kind || 'btn-secondary'}`;
    b.textContent = a.label;
    if (a.id) b.id = a.id;
    b.addEventListener('click', () => {
      const r = a.onClick ? a.onClick(close) : undefined;
      if (r !== false && !a.keepOpen) close();
    });
    actionsEl.appendChild(b);
  });
  if (!actions.length) actionsEl.remove();

  overlay.querySelector('.modal-close')?.addEventListener('click', close);
  overlay.addEventListener('click', (e) => {
    if (e.target === overlay && dismissible) close();
  });
  root.appendChild(overlay);
  const firstInput = overlay.querySelector('input, select, textarea');
  if (firstInput) setTimeout(() => firstInput.focus(), 50);
  return { el: overlay, close };
}

/** Onay penceresi; kullanıcı onaylarsa true döner. */
export function confirmDialog({ title = 'Emin misiniz?', message, confirmLabel = 'Evet', cancelLabel = 'Vazgeç', danger = false }) {
  return new Promise((resolve) => {
    let done = false;
    const finish = (v) => { if (!done) { done = true; resolve(v); } };
    const m = openModal({
      title,
      body: `<p>${esc(message)}</p>`,
      actions: [
        { label: cancelLabel, kind: 'btn-secondary', onClick: () => finish(false) },
        { label: confirmLabel, kind: danger ? 'btn-danger' : 'btn-primary', onClick: () => finish(true) },
      ],
    });
    // Dışarı tıklama / ESC / ✕ ile kapatılırsa "hayır" kabul edilir
    const obs = new MutationObserver(() => {
      if (!m.el.isConnected) { obs.disconnect(); finish(false); }
    });
    obs.observe(document.getElementById('modal-root'), { childList: true });
  });
}

/** Uyarı penceresi (tek butonlu). */
export function alertDialog({ title = 'Uyarı', message, okLabel = 'Tamam' }) {
  return new Promise((resolve) => {
    const m = openModal({ title, body: `<p>${esc(message)}</p>`, actions: [{ label: okLabel, kind: 'btn-primary' }] });
    const obs = new MutationObserver(() => {
      if (!m.el.isConnected) { obs.disconnect(); resolve(); }
    });
    obs.observe(document.getElementById('modal-root'), { childList: true });
  });
}

/** Kısa süreli bildirim. type: 'info' | 'success' | 'error' */
export function toast(message, type = 'info', ms = 2600) {
  const root = document.getElementById('toast-root');
  const el = document.createElement('div');
  el.className = `toast toast-${type}`;
  el.textContent = message;
  root.appendChild(el);
  requestAnimationFrame(() => el.classList.add('show'));
  setTimeout(() => {
    el.classList.remove('show');
    setTimeout(() => el.remove(), 300);
  }, ms);
}

/** Ekran başlığı (geri butonlu). */
export function headerHTML(title, { back = true, backLabel = 'Geri', extra = '' } = {}) {
  return `
    <header class="topbar">
      ${back ? `<button class="btn btn-ghost back-btn" type="button" data-action="back">← ${esc(backLabel)}</button>` : '<span></span>'}
      <h1 class="topbar-title">${esc(title)}</h1>
      <div class="topbar-extra">${extra}</div>
    </header>`;
}
