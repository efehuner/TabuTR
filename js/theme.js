/** TabuTR – Tema yönetimi (Açık / Koyu / Sistem). */

const mediaQuery = typeof window !== 'undefined' && typeof window.matchMedia === 'function'
  ? window.matchMedia('(prefers-color-scheme: dark)')
  : null;

export function resolveTheme(theme) {
  if (theme === 'dark' || theme === 'light') return theme;
  return mediaQuery?.matches ? 'dark' : 'light';
}

export function applyTheme(theme = 'light') {
  const resolved = resolveTheme(theme);
  document.documentElement.dataset.theme = resolved;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    meta.setAttribute('content', resolved === 'dark' ? '#0e1930' : '#f7f9fc');
  }
  return resolved;
}

export function initTheme(getThemeFn) {
  applyTheme(getThemeFn());
  if (mediaQuery && typeof mediaQuery.addEventListener === 'function') {
    mediaQuery.addEventListener('change', () => {
      if (getThemeFn() === 'system') applyTheme('system');
    });
  }
}
