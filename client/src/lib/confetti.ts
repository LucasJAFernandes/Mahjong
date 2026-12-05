const COLORS = ['#e3bb55', '#d4453a', '#2a9470', '#f4ecd6', '#4a86d6'];

export function confetti(amount: number) {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const canvas = document.createElement('canvas');
  canvas.className = 'pointer-events-none fixed inset-0 z-60 h-full w-full';
  document.body.appendChild(canvas);
  const w = (canvas.width = innerWidth);
  const h = (canvas.height = innerHeight);
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas.remove();
  const pieces = Array.from({ length: amount }, (_, i) => ({
    x: w / 2 + (Math.random() - 0.5) * w * 0.3,
    y: h * 0.55,
    vx: (Math.random() - 0.5) * 14,
    vy: -Math.random() * 16 - 4,
    r: Math.random() * 6 + 3,
    color: COLORS[i % COLORS.length]!,
    angle: Math.random() * 6,
    spin: (Math.random() - 0.5) * 0.4,
  }));
  const start = performance.now();
  const frame = (now: number) => {
    const elapsed = now - start;
    ctx.clearRect(0, 0, w, h);
    for (const p of pieces) {
      p.vy += 0.35;
      p.x += p.vx;
      p.y += p.vy;
      p.vx *= 0.99;
      p.angle += p.spin;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.angle);
      ctx.fillStyle = p.color;
      ctx.globalAlpha = Math.max(0, 1 - elapsed / 3200);
      ctx.fillRect(-p.r, -p.r / 2, p.r * 2, p.r);
      ctx.restore();
    }
    if (elapsed < 3300) requestAnimationFrame(frame);
    else canvas.remove();
  };
  requestAnimationFrame(frame);
}
