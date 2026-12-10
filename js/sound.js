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

/** Pas cevabı: belirgin iki notalı atlama sesi. */
export function playPass() {
  try {
    tone(520, 0, 0.085, 0.095, 'triangle');
    tone(360, 0.065, 0.11, 0.09, 'sine');
  } catch { /* yok say */ }
}

/** Bomba modu tik-tak sesi (urgency: 0 sakin, 1 gergin, 2 kritik). */
export function playTick(urgency = 0) {
  try {
    const freq = urgency >= 2 ? 1150 : (urgency === 1 ? 920 : 720);
    const vol = urgency >= 2 ? 0.075 : 0.05;
    tone(freq, 0, 0.045, vol, 'square');
  } catch { /* yok say */ }
}

/** Bomba modu: rakibe devretme sesi. */
export function playPassHandoff() {
  try {
    tone(523, 0, 0.08, 0.07, 'sine');
    tone(784, 0.06, 0.14, 0.08, 'sine');
  } catch { /* yok say */ }
}

/** Bomba modu: patlama sesi. */
export function playExplosion() {
  try {
    const ac = getCtx();
    if (!ac) return;
    const now = ac.currentTime;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(150, now);
    osc.frequency.exponentialRampToValueAtTime(34, now + 0.55);
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.6);
    osc.connect(gain).connect(ac.destination);
    osc.start(now);
    osc.stop(now + 0.65);

    // Kısa gürültü patlaması
    const len = Math.floor(ac.sampleRate * 0.4);
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ac.createBufferSource();
    src.buffer = buf;
    const filter = ac.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(650, now);
    const nGain = ac.createGain();
    nGain.gain.setValueAtTime(0.14, now);
    nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.4);
    src.connect(filter).connect(nGain).connect(ac.destination);
    src.start(now);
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
