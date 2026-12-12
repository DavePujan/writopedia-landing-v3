import { useEffect, useRef } from 'react';

export default function PortraitCanvas({ className = '' }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    let rafId = 0;
    let inView = false;
    let width = 500;
    let height = 700;
    const pointer = { x: 0.5, y: 0.5, active: 0 };

    const imgFull = new Image();
    const imgChrome = new Image();
    let loadedCount = 0;
    const onLoad = () => {
      loadedCount++;
    };
    imgFull.onload = onLoad;
    imgChrome.onload = onLoad;
    imgFull.src = '/images/andreas_full.webp';
    imgChrome.src = '/images/andreas_chrome.webp';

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

    const onMove = (e) => {
      const rect = canvas.getBoundingClientRect();
      pointer.x = (e.clientX - rect.left) / Math.max(1, rect.width);
      pointer.y = (e.clientY - rect.top) / Math.max(1, rect.height);
      pointer.active = 1;
    };
    const onLeave = () => {
      pointer.active = 0;
    };
    canvas.addEventListener('pointermove', onMove, { passive: true });
    canvas.addEventListener('pointerleave', onLeave);

    let chromeWeight = 0.2;

    const draw = (now) => {
      if (inView && loadedCount >= 2) {
        const t = now * 0.001;
        chromeWeight += ((pointer.active ? 0.92 : 0.25) - chromeWeight) * 0.08;

        ctx.clearRect(0, 0, width, height);
        ctx.drawImage(imgFull, 0, 0, width, height);

        // Draw equilateral triangle mosaic revealing chrome portrait under cursor + ambient wave
        const size = 28;
        const triH = size * 0.8660254;
        const cols = Math.ceil(width / (size * 0.5)) + 2;
        const rows = Math.ceil(height / triH) + 2;
        const px = pointer.x * width;
        const py = pointer.y * height;

        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            const up = (r + c) % 2 === 0;
            const x = c * (size * 0.5);
            const y = r * triH;
            const seed = Math.sin(r * 19.31 + c * 47.17) * 43758.5453;
            const rnd = seed - Math.floor(seed);

            const dist = Math.hypot(x - px, y - py);
            const hoverMask = pointer.active ? Math.max(0, 1 - dist / (width * 0.45)) : 0;
            const ambientMask = (Math.sin(t * 1.4 + r * 0.45 + c * 0.28 + rnd * 3.0) * 0.5 + 0.5) * 0.45;
            const strength = Math.min(1, hoverMask * 1.2 + ambientMask * chromeWeight);

            if (strength > 0.32 && rnd > 0.25) {
              ctx.save();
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
              ctx.clip();
              ctx.globalAlpha = Math.min(1, strength);
              ctx.drawImage(imgChrome, 0, 0, width, height);
              ctx.restore();

              ctx.strokeStyle = `rgba(250, 250, 250, ${(strength * 0.22).toFixed(3)})`;
              ctx.lineWidth = 0.6;
              ctx.stroke();
            } else {
              // Faint ambient triangle wire grid around the silhouette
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
              ctx.strokeStyle = 'rgba(250, 250, 250, 0.045)';
              ctx.lineWidth = 0.5;
              ctx.stroke();
            }
          }
        }
      }
      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      io.disconnect();
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerleave', onLeave);
    };
  }, []);

  return <canvas ref={canvasRef} className={className} />;
}
