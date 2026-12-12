import { useEffect, useRef, useState } from 'react';

export default function CustomCursor() {
  const ballRef = useRef(null);
  const tooltipRef = useRef(null);
  const [cursorMode, setCursorMode] = useState('default'); // default | play | pause

  useEffect(() => {
    const ball = ballRef.current;
    const tooltip = tooltipRef.current;
    if (!ball || !tooltip) return undefined;

    const isFinePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    if (!isFinePointer) return undefined;

    let mx = -100;
    let my = -100;
    let cx = -100;
    let cy = -100;
    let lastMx = 0;
    let lastMy = 0;
    let lastTime = performance.now();
    let tensionTimer = 0;
    let raf = 0;
    let currentLabel = '';
    let currentMode = 'default';

    const setCursorLabel = (label, big = false, mode = 'default') => {
      if (currentLabel !== label) {
        currentLabel = label;
        tooltip.textContent = label;
      }
      if (currentMode !== mode) {
        currentMode = mode;
        setCursorMode(mode);
      }
      ball.classList.toggle('has-tooltip', Boolean(label));
      ball.classList.toggle('is-big', big);
    };

    let lastTarget = null;

    const evaluateTarget = (target, speed = 0) => {
      lastTarget = target || lastTarget;
      const t = target || (mx >= 0 && my >= 0 ? document.elementFromPoint(mx, my) : null);
      if (!t) return;

      const interactiveEl = t.closest?.('a, button, input, textarea, [role="dialog"]');
      const customEl = t.closest?.('[data-cursor]');
      const modeEl = t.closest?.('[data-cursor-mode]');

      if (interactiveEl && !interactiveEl.hasAttribute('data-cursor-mode')) {
        clearTimeout(tensionTimer);
        setCursorLabel(interactiveEl.getAttribute?.('data-cursor') || '', Boolean(interactiveEl.getAttribute?.('data-cursor')), 'default');
      } else if (customEl) {
        clearTimeout(tensionTimer);
        setCursorLabel(customEl.getAttribute('data-cursor') || '', true, 'default');
      } else if (modeEl) {
        clearTimeout(tensionTimer);
        const modeVal = modeEl.getAttribute('data-cursor-mode') || 'play';
        const tip = modeEl.getAttribute('data-cursor-tooltip') || '';
        setCursorLabel(tip, true, modeVal);
      } else if (speed > 2.6) {
        setCursorLabel(speed > 4.0 ? 'DO YOU FEEL THE TENSION?' : 'DO YOU FEEL IT?', true, 'default');
        clearTimeout(tensionTimer);
        tensionTimer = window.setTimeout(() => setCursorLabel('', false, 'default'), 750);
      } else if (!currentLabel.startsWith('DO YOU FEEL')) {
        setCursorLabel('', false, 'default');
      }
    };

    const onMove = (e) => {
      mx = e.clientX;
      my = e.clientY;
      const now = performance.now();
      const dt = Math.max(8, now - lastTime);
      const speed = Math.hypot(mx - lastMx, my - lastMy) / dt;
      lastMx = mx;
      lastMy = my;
      lastTime = now;
      evaluateTarget(e.target, speed);
    };

    const onClickSync = () => {
      requestAnimationFrame(() => evaluateTarget(null, 0));
    };

    const onLeave = () => {
      mx = -100;
      my = -100;
      lastTarget = null;
      setCursorLabel('', false, 'default');
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('click', onClickSync, { passive: true });
    document.addEventListener('mouseleave', onLeave);

    const observer = new MutationObserver(() => {
      if (mx >= 0 && my >= 0) evaluateTarget(null, 0);
    });
    observer.observe(document.body, {
      attributes: true,
      subtree: true,
      attributeFilter: ['data-cursor-mode', 'data-cursor-tooltip'],
    });

    const tick = () => {
      cx += (mx - cx) * 0.24;
      cy += (my - cy) * 0.24;
      ball.style.transform = `translate3d(${cx}px, ${cy}px, 0)`;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(tensionTimer);
      observer.disconnect();
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('click', onClickSync);
      document.removeEventListener('mouseleave', onLeave);
    };
  }, []);

  const isPlayOrPause = cursorMode === 'play' || cursorMode === 'pause';

  return (
    <div
      ref={ballRef}
      className={`cursor__ball ${isPlayOrPause ? 'is-media' : ''}`}
      aria-hidden="true"
    >
      <div className="cursor__ring">
        {isPlayOrPause && (
          <svg
            className="cursor__tri-ring"
            width="60"
            height="60"
            viewBox="0 0 60 60"
            aria-hidden="true"
          >
            <path
              d="M26.79 -2.60A3.00 3.00 0 0 1 26.79 2.60L-11.14 24.50A3.00 3.00 0 0 1 -15.64 21.90L-15.64 -21.90A3.00 3.00 0 0 1 -11.14 -24.50L26.79 -2.60Z"
              transform="translate(30 30)"
              fill="none"
              stroke="currentColor"
              strokeWidth="1"
              strokeLinejoin="round"
            />
          </svg>
        )}
        {cursorMode === 'play' ? (
          <svg width="16" height="16" viewBox="0 0 20 20">
            <path
              d="M7 5 L15 10 L7 15 Z"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinejoin="round"
            />
          </svg>
        ) : cursorMode === 'pause' ? (
          <svg width="16" height="16" viewBox="0 0 20 20" fill="currentColor">
            <rect x="6" y="5" width="2.5" height="10" />
            <rect x="11.5" y="5" width="2.5" height="10" />
          </svg>
        ) : (
          <svg width="14" height="14" viewBox="0 0 20 20" fill="currentColor">
            <polygon points="10,2 18,17 2,17" />
          </svg>
        )}
      </div>
      <span ref={tooltipRef} className="cursor__tooltip" />
    </div>
  );
}
