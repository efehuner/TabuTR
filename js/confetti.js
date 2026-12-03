/** TabuTR – Oyun sonu konfeti animasyonu (HTML5 Canvas). */

const COLORS = ['#3b82f6', '#e11d48', '#f59e0b', '#22c55e', '#a855f7', '#06b6d4', '#fde047'];

export function launchConfetti(container = document.body) {
  if (typeof window === 'undefined') return () => {};
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return () => {};

  const canvas = document.createElement('canvas');
  canvas.className = 'confetti-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  container.appendChild(canvas);

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    canvas.remove();
    return () => {};
  }

  let w = (canvas.width = window.innerWidth);
  let h = (canvas.height = window.innerHeight);
  const onResize = () => {
    w = canvas.width = window.innerWidth;
    h = canvas.height = window.innerHeight;
  };
  window.addEventListener('resize', onResize);

  const pieces = Array.from({ length: 110 }, () => ({
    x: Math.random() * w,
    y: -20 - Math.random() * h * 0.45,
    vx: (Math.random() - 0.5) * 4,
    vy: 2.5 + Math.random() * 4.5,
    size: 6 + Math.random() * 6,
    rot: Math.random() * Math.PI * 2,
    vRot: (Math.random() - 0.5) * 0.22,
    color: COLORS[Math.floor(Math.random() * COLORS.length)],
  }));

  let raf = 0;
  const startedAt = performance.now();
  const DURATION = 3600;

  const stop = () => {
    cancelAnimationFrame(raf);
    window.removeEventListener('resize', onResize);
    canvas.remove();
  };

  const frame = (now) => {
    const elapsed = now - startedAt;
    if (elapsed > DURATION) {
      stop();
      return;
    }
    ctx.clearRect(0, 0, w, h);
    const alpha = elapsed > DURATION - 900 ? Math.max(0, (DURATION - elapsed) / 900) : 1;
    ctx.globalAlpha = alpha;

    for (const p of pieces) {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.04;
      p.rot += p.vRot;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.65);
      ctx.restore();
    }
    raf = requestAnimationFrame(frame);
  };

  raf = requestAnimationFrame(frame);
  return stop;
}
