/**
 * TabuTR – Hafif ses bildirimleri (Web Audio API, dosya gerektirmez).
 * Sesler kısa, düşük seviyeli ve tekrarsızdır.
 */
let ctx = null;

function getCtx() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}

/** Kullanıcı etkileşimi sırasında çağrılarak mobil tarayıcılarda sesin kilidi açılır. */
export function unlockAudio() {
  getCtx();
}

function tone(freq, start, duration, volume = 0.06, type = 'sine') {
  const ac = getCtx();
  if (!ac) return;
  const t0 = ac.currentTime + start;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(volume, t0 + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
  osc.connect(gain).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + duration + 0.05);
}

/** Son 10 saniye: tek, yumuşak "ding". */
export function playWarning() {
  try { tone(880, 0, 0.35, 0.05); } catch { /* ses desteklenmiyor */ }
}

/** Süre bitti: iki notalı, alçalan kısa bildirim. */
export function playTimeUp() {
  try {
    tone(660, 0, 0.25, 0.06);
    tone(440, 0.22, 0.4, 0.06);
  } catch { /* yok say */ }
}

/** Oyun sonu: kısa, yükselen üç nota. */
export function playGameOver() {
  try {
    tone(523, 0, 0.22, 0.05);
    tone(659, 0.18, 0.22, 0.05);
    tone(784, 0.36, 0.45, 0.05);
  } catch { /* yok say */ }
}

/** Doğru cevabı: neşeli iki notalı yükselen ses. */
export function playCorrect() {
  try {
    tone(587, 0, 0.11, 0.08, 'sine');
    tone(880, 0.07, 0.17, 0.085, 'sine');
  } catch { /* yok say */ }
}

/** Altın kart doğru cevabı: parlak üç notalı ses. */
export function playGolden() {
  try {
    tone(659, 0, 0.1, 0.08, 'sine');
    tone(880, 0.07, 0.12, 0.085, 'sine');
    tone(1175, 0.14, 0.24, 0.09, 'sine');
  } catch { /* yok say */ }
}

/** Tabu (yanlış) cevabı: net ve belirgin çift tonlu buzzer. */
export function playTaboo() {
  try {
    tone(310, 0, 0.16, 0.11, 'sawtooth');
    tone(220, 0.13, 0.22, 0.12, 'sawtooth');
    tone(155, 0.13, 0.22, 0.07, 'square');
  } catch { /* yok say */ }
}

/** Pas cevabı: nötr kısa tık sesi. */
export function playPass() {
  try {
    tone(440, 0, 0.08, 0.06, 'sine');
    tone(392, 0.06, 0.09, 0.055, 'sine');
  } catch { /* yok say */ }
}

/** Mobil cihazlarda kısa dokunsal titreşim geri bildirimi. */
export function vibrate(pattern) {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(pattern);
    }
  } catch { /* yok say */ }
}
