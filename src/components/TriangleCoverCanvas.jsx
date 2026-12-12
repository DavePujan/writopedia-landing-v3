import { useEffect, useRef } from 'react';

/**
 * Interactive equilateral-triangle mosaic overlay that ripples on hover.
 */
export default function TriangleCoverCanvas({ active = false, dark = false }) {
  const canvasRef = useRef(null);
  const activeRef = useRef(active);
  const darkRef = useRef(dark);

  activeRef.current = active;
  darkRef.current = dark;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    let rafId = 0;
    let progress = 0;
    let width = 0;
    let height = 0;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    let last = performance.now();
    const tick = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;

      const target = activeRef.current ? 1 : 0;
      progress += (target - progress) * Math.min(1, dt * 8);

      ctx.clearRect(0, 0, width, height);

      if (progress > 0.01) {
        const size = 18;
        const triH = size * 0.8660254;
        const cols = Math.ceil(width / (size * 0.5)) + 2;
        const rows = Math.ceil(height / triH) + 2;
        const ink = darkRef.current ? '18, 18, 18' : '250, 250, 250';
        const cx = width * 0.5;
        const cy = height * 0.5;
        const maxR = Math.hypot(cx, cy) || 1;
        const t = now * 0.004;

        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            const up = (r + c) % 2 === 0;
            const x = c * (size * 0.5);
            const y = r * triH;
            const d = Math.hypot(x - cx, y - cy) / maxR;
            const seed = Math.sin(r * 12.9898 + c * 78.233) * 43758.5453;
            const rnd = seed - Math.floor(seed);
            const wave = Math.sin(t + rnd * 6.28) * 0.5 + 0.5;
            const vis = Math.max(0, Math.min(1, (progress * 1.35 - d * 0.75) * 1.8));
            if (vis <= 0.02) continue;

            ctx.beginPath();
            if (up) {
              ctx.moveTo(x, y);
              ctx.lineTo(x + size * 0.5, y + triH);
              ctx.lineTo(x - size * 0.5, y + triH);
            } else {
              ctx.moveTo(x - size * 0.5, y);
              ctx.lineTo(x + size * 0.5, y);
              ctx.lineTo(x, y + triH);
            }
            ctx.closePath();

            ctx.strokeStyle = `rgba(${ink}, ${(vis * (0.15 + wave * 0.28)).toFixed(3)})`;
            ctx.lineWidth = 0.75;
            ctx.stroke();

            if (rnd > 0.72) {
              ctx.fillStyle = `rgba(${ink}, ${(vis * wave * 0.14).toFixed(3)})`;
              ctx.fill();
            }
          }
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, []);

  return <canvas ref={canvasRef} className="triangle-cover" aria-hidden="true" />;
}
