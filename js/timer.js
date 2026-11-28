/**
 * TabuTR – Geri sayım zamanlayıcısı.
 * Gerçek saat (performance.now) temel alınır; sekme arka plana geçse bile sapma olmaz.
 */
export class CountdownTimer {
  constructor({ seconds, warningAt = 10, onTick, onWarning, onEnd }) {
    this.total = seconds;
    this.warningAt = warningAt;
    this.onTick = onTick;
    this.onWarning = onWarning;
    this.onEnd = onEnd;
    this.endAt = 0;
    this.handle = null;
    this.warned = false;
    this.finished = false;
    this.lastShown = null;
  }

  start() {
    if (this.handle || this.finished) return; // biten süre tekrar başlatılamaz
    this.endAt = performance.now() + this.total * 1000;
    this.#tick();
    this.handle = setInterval(() => this.#tick(), 100);
  }

  get remaining() {
    if (this.finished) return 0;
    if (!this.endAt) return this.total;
    return Math.max(0, Math.ceil((this.endAt - performance.now()) / 1000));
  }

  #tick() {
    if (this.finished) return;
    const left = this.remaining;
    if (left !== this.lastShown) {
      this.lastShown = left;
      this.onTick?.(left);
    }
    if (!this.warned && left <= this.warningAt && left > 0) {
      this.warned = true;
      this.onWarning?.(left);
    }
    if (left <= 0) {
      this.finished = true;
      this.stop();
      this.onEnd?.();
    }
  }

  stop() {
    if (this.handle) clearInterval(this.handle);
    this.handle = null;
  }

  /** Zamanlayıcıyı tamamen iptal eder (onEnd çağrılmaz). */
  cancel() {
    this.finished = true;
    this.stop();
  }
}
