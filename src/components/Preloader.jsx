import { useEffect, useState } from 'react';

const DIGITS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];

export default function Preloader({ targetProgress, onFinished }) {
  const [display, setDisplay] = useState(0);
  const [done, setDone] = useState(false);

  useEffect(() => {
    let raf = 0;
    let current = 0;
    const step = () => {
      const goal = Math.max(current, targetProgress);
      current += (goal - current) * 0.14;
      if (targetProgress >= 100 && goal - current < 0.6) {
        current = 100;
      }
      const rounded = Math.min(100, Math.round(current));
      setDisplay(rounded);
      if (rounded >= 100 && targetProgress >= 100) {
        setTimeout(() => {
          setDone(true);
          document.body.classList.remove('loading');
          onFinished?.();
        }, 320);
        return;
      }
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [targetProgress, onFinished]);

  const str = String(display).padStart(3, '0');

  return (
    <div className={`preloader ${done ? 'is-done' : ''}`} aria-hidden={done}>
      <div className="preloader__digits" aria-hidden="true">
        {str.split('').map((ch, idx) => (
          <span key={idx} className="preloader__digit-col">
            <span
              className="preloader__digit-track"
              style={{ transform: `translateY(-${Number(ch) * 10}%)` }}
            >
              {DIGITS.map((d) => (
                <span key={d}>{d}</span>
              ))}
            </span>
          </span>
        ))}
      </div>
      <span className="preloader__label">Loading Writopedia</span>
      <div
        className="preloader__bar"
        role="progressbar"
        aria-label="Loading Writopedia"
        aria-valuenow={display}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div className="preloader__bar-fill" style={{ width: `${display}%` }} />
      </div>
    </div>
  );
}
