import { useEffect, useRef } from 'react';

const BLOCK_ROWS = [
  [0.24, 0.16, 0.28, 0.18],
  [0.14, 0.22, 0.18, 0.26, 0.12],
  [0.20, 0.14, 0.30, 0.22],
  [0.16, 0.12, 0.24, 0.18, 0.18],
  [0.28, 0.18, 0.22, 0.14],
  [0.15, 0.25, 0.18, 0.24],
  [0.22, 0.16, 0.28, 0.16],
  [0.18, 0.24, 0.14, 0.22],
  [0.26, 0.14, 0.20, 0.24],
];

export default function StyleSpecCanvas({ className = '' }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    let rafId = 0;
    let inView = false;
    let width = 600;
    let height = 400;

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

    const io = new IntersectionObserver(
      ([entry]) => {
        inView = entry.isIntersecting;
      },
      { threshold: 0.05 }
    );
    io.observe(canvas);

    const draw = (now) => {
      if (inView) {
        const t = now * 0.001;
        ctx.clearRect(0, 0, width, height);

        const bg = ctx.createLinearGradient(0, 0, width, height);
        bg.addColorStop(0, '#eaeced');
        bg.addColorStop(1, '#dddfe3');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, width, height);

        const padX = width * 0.08;
        const padY = height * 0.13;
        const lineW = width - padX * 2;
        const rowGap = (height - padY * 2) / BLOCK_ROWS.length;
        const activeRow = Math.floor((t * 0.85) % BLOCK_ROWS.length);
        const ruleIds = ['WS-034', 'R-021', 'TD-108', 'VR-019', 'CX-042'];
        const activeLabel = ruleIds[activeRow % ruleIds.length];

        BLOCK_ROWS.forEach((row, rIdx) => {
          const y = padY + rIdx * rowGap + (rIdx >= 3 ? 8 : 0) + (rIdx >= 6 ? 8 : 0);
          let x = padX;
          const isRowActive = rIdx === activeRow;

          row.forEach((frac, bIdx) => {
            const bw = Math.max(18, frac * lineW * 0.88);
            const bh = 6.5;
            const isToken = isRowActive && (bIdx === 1 || bIdx === 2);

            ctx.fillStyle = isToken ? 'rgba(18, 18, 18, 0.86)' : 'rgba(18, 18, 18, 0.24)';
            ctx.beginPath();
            ctx.roundRect(x, y, bw, bh, 2);
            ctx.fill();

            if (isRowActive && bIdx === 1) {
              const cx = x + bw * 0.5;
              ctx.strokeStyle = 'rgba(18, 18, 18, 0.55)';
              ctx.lineWidth = 1;
              ctx.beginPath();
              ctx.moveTo(cx, y - 3);
              ctx.lineTo(cx, y - 12);
              ctx.stroke();

              ctx.fillStyle = '#121212';
              ctx.font = '600 9px "Montserrat Z", sans-serif';
              ctx.fillText(activeLabel, cx - 16, y - 15);
            }

            x += bw + 10;
          });
        });
      }
      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      io.disconnect();
    };
  }, []);

  return <canvas ref={canvasRef} className={className} />;
}
