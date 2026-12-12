import { useEffect, useRef } from 'react';

const CHANNELS = 9;
const EVENTS = [
  { ch: 0, phase: 0.18, label: 'EVT 333' },
  { ch: 1, phase: 0.62, label: 'EVT 599' },
  { ch: 3, phase: 0.76, label: 'EVT 364' },
  { ch: 4, phase: 0.71, label: 'EVT 383' },
  { ch: 8, phase: 0.87, label: 'EVT 583' },
];

export default function TelemetryCanvas({ className = '' }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    let rafId = 0;
    let inView = false;
    let pointerNorm = null;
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

    const onMove = (e) => {
      const rect = canvas.getBoundingClientRect();
      pointerNorm = {
        x: (e.clientX - rect.left) / Math.max(1, rect.width),
        y: (e.clientY - rect.top) / Math.max(1, rect.height),
      };
    };
    const onLeave = () => {
      pointerNorm = null;
    };
    canvas.addEventListener('pointermove', onMove, { passive: true });
    canvas.addEventListener('pointerleave', onLeave);

    const draw = (now) => {
      if (inView) {
        const t = now * 0.001;
        ctx.clearRect(0, 0, width, height);

        const bg = ctx.createLinearGradient(0, 0, width, height);
        bg.addColorStop(0, '#eceef0');
        bg.addColorStop(1, '#dcdfe4');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, width, height);

        const padL = width * 0.06;
        const padR = width * 0.14;
        const plotW = width - padL - padR;
        const padT = height * 0.14;
        const plotH = height * 0.76;

        // Vertical time grid
        ctx.strokeStyle = 'rgba(18, 18, 18, 0.06)';
        ctx.lineWidth = 1;
        for (let g = 1; g <= 4; g++) {
          const gx = padL + (plotW * g) / 5;
          ctx.beginPath();
          ctx.moveTo(gx, padT);
          ctx.lineTo(gx, padT + plotH);
          ctx.stroke();
        }

        // Header telemetry line
        const sec = (90 + (t % 30)).toFixed(1);
        ctx.fillStyle = 'rgba(18, 18, 18, 0.58)';
        ctx.font = '500 10px "Montserrat Z", sans-serif';
        ctx.fillText(`● REC  90 Hz  ·  9 channels  ·  ${sec}s`, padL, padT - 12);

        const activeCh = pointerNorm
          ? Math.max(0, Math.min(CHANNELS - 1, Math.floor(((pointerNorm.y - 0.14) / 0.76) * CHANNELS)))
          : 3;

        for (let c = 0; c < CHANNELS; c++) {
          const cy = padT + ((c + 0.5) / CHANNELS) * plotH;
          const isFocus = c === activeCh;

          // Channel label
          ctx.fillStyle = isFocus ? 'rgba(18,18,18,0.85)' : 'rgba(18,18,18,0.45)';
          ctx.font = '500 9px "Montserrat Z", sans-serif';
          ctx.fillText(`CH0${c + 1}`, padL, cy - 9);

          // Waveform trace
          ctx.beginPath();
          const steps = 110;
          let peak = 0;
          for (let s = 0; s <= steps; s++) {
            const u = s / steps;
            const x = padL + u * plotW;
            const freq1 = 22 + c * 4.5;
            const freq2 = 53 + c * 7.2;
            const env = 0.65 + 0.35 * Math.sin(u * 9 + t * 1.4 + c);
            let wave =
              (Math.sin(u * freq1 - t * 3.1 + c * 1.7) * 0.55 +
                Math.sin(u * freq2 + t * 4.6 + c) * 0.32 +
                Math.cos(u * 91 - t * 6.2 + c * 3.1) * 0.13) *
              env;

            // Spike marker
            for (const ev of EVENTS) {
              if (ev.ch === c) {
                const dist = Math.abs(u - ev.phase);
                if (dist < 0.025) {
                  wave += (1 - dist / 0.025) * 1.65 * Math.sin((u - ev.phase) * 180);
                }
              }
            }

            const amp = (isFocus ? 7.5 : 5.2) * wave;
            peak = Math.max(peak, Math.abs(amp));
            const y = cy + amp;
            if (s === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.strokeStyle = isFocus ? 'rgba(18,18,18,0.92)' : 'rgba(18,18,18,0.45)';
          ctx.lineWidth = isFocus ? 1.4 : 0.9;
          ctx.stroke();

          // End dot
          ctx.beginPath();
          ctx.arc(padL + plotW, cy, 2, 0, Math.PI * 2);
          ctx.fillStyle = '#121212';
          ctx.fill();

          // Right side meter bar + uV readout
          const uv = Math.round(11 + peak * 3.1);
          const barX = padL + plotW + 12;
          const barW = Math.max(20, padR - 22);
          ctx.fillStyle = 'rgba(18,18,18,0.55)';
          ctx.font = '500 9px "Montserrat Z", sans-serif';
          ctx.fillText(`${uv} µV`, barX, cy - 3);
          ctx.fillStyle = 'rgba(18,18,18,0.14)';
          ctx.fillRect(barX, cy + 3, barW, 2);
          ctx.fillStyle = isFocus ? '#121212' : 'rgba(18,18,18,0.45)';
          ctx.fillRect(barX, cy + 3, Math.min(barW, (uv / 42) * barW), 2);
        }

        // Event labels
        ctx.font = '500 8px "Montserrat Z", sans-serif';
        for (const ev of EVENTS) {
          const cy = padT + ((ev.ch + 0.5) / CHANNELS) * plotH;
          const ex = padL + ev.phase * plotW;
          ctx.strokeStyle = 'rgba(18,18,18,0.28)';
          ctx.setLineDash([2, 2]);
          ctx.beginPath();
          ctx.moveTo(ex, cy - 13);
          ctx.lineTo(ex, cy + 12);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.fillStyle = 'rgba(18,18,18,0.65)';
          ctx.fillText(ev.label, ex + 4, cy - 8);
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
