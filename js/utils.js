/** TabuTR – Yardımcı fonksiyonlar. */

/** Fisher–Yates karıştırma (yeni dizi döndürür). */
export function shuffle(arr, rng = Math.random) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Kullanıcı girdisini HTML'e güvenle yerleştirmek için kaçış. */
export function esc(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** Türkçe duyarlı karşılaştırma için normalleştirme. */
export function norm(s) {
  return String(s ?? '').trim().toLocaleLowerCase('tr-TR').replace(/\s+/g, ' ');
}

export function uid(prefix = 'id') {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function clamp(n, min, max) {
  return Math.min(max, Math.max(min, n));
}

export function formatDate(ts) {
  try {
    return new Date(ts).toLocaleString('tr-TR', {
      day: '2-digit', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit',
    });
  } catch {
    return new Date(ts).toISOString();
  }
}

export function deepClone(obj) {
  return JSON.parse(JSON.stringify(obj));
}
