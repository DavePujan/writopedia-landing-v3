import { useCallback, useEffect, useRef, useState } from 'react';
import { AUDIO_TRACKS, NAV_ITEMS } from '../data/writopedia.js';
import TriangleCoverCanvas from './TriangleCoverCanvas.jsx';

function LetterRollLink({ label, href, onClick }) {
  return (
    <a href={href} className="header__nav-link letter-roll" onClick={onClick}>
      {label.split('').map((ch, idx) => (
        <span key={idx} className="letter-roll__char" style={{ '--i': idx }}>
          <span className="letter-roll__track">
            <span className="letter-roll__line" data-char={ch === ' ' ? '\u00A0' : ch}>
              {ch === ' ' ? '\u00A0' : ch}
            </span>
          </span>
        </span>
      ))}
    </a>
  );
}

/* Old apekon-style Greek glyph roll wordmark (kept commented for testing)
const WORDMARK_GLYPHS = [
  ['w', 'ω'],
  ['r', 'ρ'],
  ['i', 'ι'],
  ['t', 'τ'],
  ['o', 'ό'],
  ['p', 'π'],
  ['e', 'ε'],
  ['d', 'δ'],
  ['i', 'ι'],
  ['a', 'α'],
];
*/

export default function PersistentFrame({
  activeChapter,
  tourState,
  onToggleTour,
  onScrollTo,
  isMuted,
  onToggleMute,
  trackIndex,
  onPrevTrack,
  onNextTrack,
  onToggleA11y,
  a11yOpen,
  onPlayClickSfx,
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [slowDownMsg, setSlowDownMsg] = useState(false);
  // const [wordmarkAnimating, setWordmarkAnimating] = useState(false);
  const [tourHover, setTourHover] = useState(false);
  const lastToggleRef = useRef(0);
  // const animTimerRef = useRef(0);

  const logoWrapWritRef = useRef(null);
  const logoWrapPediaRef = useRef(null);
  const logoWritRef = useRef(null);
  const logoORef = useRef(null);
  const logoPediaRef = useRef(null);
  const portalRunIdRef = useRef(0);
  const portalAnimsRef = useRef([]);
  const portalTimersRef = useRef([]);

  const clearPortalRun = useCallback(() => {
    portalRunIdRef.current += 1;
    portalAnimsRef.current.forEach((a) => {
      try {
        a.cancel();
      } catch {
        // ignore finished/canceled animations
      }
    });
    portalAnimsRef.current = [];
    portalTimersRef.current.forEach((id) => clearTimeout(id));
    portalTimersRef.current = [];
  }, []);

  // Replicates Writopedia Motion Studio — Young Serif + #E11D48 Crimson + Concept 1: O-Portal Expand
  const triggerYoungSerifPortal = useCallback(async () => {
    const wrapWrit = logoWrapWritRef.current;
    const wrapPedia = logoWrapPediaRef.current;
    const elWrit = logoWritRef.current;
    const elO = logoORef.current;
    const elPedia = logoPediaRef.current;
    if (!wrapWrit || !wrapPedia || !elWrit || !elO || !elPedia) return;

    clearPortalRun();
    const runId = portalRunIdRef.current;

    if (document.documentElement.classList.contains('reduce-motion')) {
      wrapWrit.style.maxWidth = 'none';
      wrapPedia.style.maxWidth = 'none';
      return;
    }

    const waitMs = (ms) =>
      new Promise((resolve) => {
        if (runId !== portalRunIdRef.current) return resolve(false);
        const id = window.setTimeout(() => resolve(runId === portalRunIdRef.current), ms);
        portalTimersRef.current.push(id);
      });

    const runAnim = (el, keyframes, options) => {
      const a = el.animate(keyframes, { fill: 'forwards', ...options });
      portalAnimsRef.current.push(a);
      return a;
    };

    try {
      if (document.fonts && document.fonts.ready) {
        await document.fonts.ready;
      }
    } catch {
      // continue if document.fonts is unavailable
    }
    if (runId !== portalRunIdRef.current) return;

    // Measure full natural widths first while unwrapped
    wrapWrit.style.maxWidth = 'none';
    wrapPedia.style.maxWidth = 'none';
    wrapWrit.style.opacity = '1';
    wrapPedia.style.opacity = '1';
    const writWidth = Math.ceil(elWrit.getBoundingClientRect().width) + 4;
    const pediaWidth = Math.ceil(elPedia.getBoundingClientRect().width) + 4;

    wrapWrit.style.maxWidth = '0px';
    wrapPedia.style.maxWidth = '0px';
    wrapWrit.style.opacity = '0';
    wrapPedia.style.opacity = '0';

    // Phase 1: Central white "o" portal entrance
    runAnim(
      elO,
      [
        { opacity: 0, transform: 'scale(0.15) rotate(-24deg)', filter: 'drop-shadow(0 0 0px transparent)' },
        { opacity: 1, transform: 'scale(1.18) rotate(4deg)', filter: 'drop-shadow(0 0 18px rgba(255, 255, 255, 0.35))', offset: 0.65 },
        { opacity: 1, transform: 'scale(1) rotate(0deg)', filter: 'drop-shadow(0 0 0px transparent)' },
      ],
      { duration: 540, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }
    );

    if (!(await waitMs(420))) return;

    // Phase 2: Outward horizontal portal expansion ("writ" left, "pedia" right)
    const expandEase = 'cubic-bezier(0.22, 1, 0.36, 1)';
    runAnim(
      wrapWrit,
      [
        { maxWidth: '0px', opacity: 0 },
        { maxWidth: `${writWidth}px`, opacity: 1 },
      ],
      { duration: 640, easing: expandEase }
    );
    runAnim(
      wrapPedia,
      [
        { maxWidth: '0px', opacity: 0 },
        { maxWidth: `${pediaWidth}px`, opacity: 1 },
      ],
      { duration: 640, easing: expandEase }
    );
    runAnim(
      elWrit,
      [{ transform: 'translateX(45%)' }, { transform: 'translateX(0%)' }],
      { duration: 640, easing: expandEase }
    );
    runAnim(
      elPedia,
      [{ transform: 'translateX(-45%)' }, { transform: 'translateX(0%)' }],
      { duration: 640, easing: expandEase }
    );

    if (!(await waitMs(660))) return;

    // Phase 3: Subtle settle glow on white "o"
    runAnim(
      elO,
      [
        { transform: 'scale(1)', filter: 'drop-shadow(0 0 0px transparent)' },
        { transform: 'scale(1.07)', filter: 'drop-shadow(0 0 14px rgba(255, 255, 255, 0.35))' },
        { transform: 'scale(1)', filter: 'drop-shadow(0 0 0px transparent)' },
      ],
      { duration: 360, easing: 'ease-in-out' }
    );

    if (!(await waitMs(380))) return;
    wrapWrit.style.maxWidth = 'none';
    wrapPedia.style.maxWidth = 'none';
  }, [clearPortalRun]);

  useEffect(() => {
    const initialTimer = window.setTimeout(triggerYoungSerifPortal, 700);
    let randomTimer = 0;
    const scheduleNext = () => {
      const delay = 8000 + Math.random() * 12000;
      randomTimer = window.setTimeout(() => {
        triggerYoungSerifPortal();
        scheduleNext();
      }, delay);
    };
    scheduleNext();
    return () => {
      clearTimeout(initialTimer);
      clearTimeout(randomTimer);
      clearPortalRun();
    };
  }, [triggerYoungSerifPortal, clearPortalRun]);

  /* Old wordmark animation trigger & scheduler (kept commented for testing)
  const triggerWordmarkWave = useCallback(() => {
    setWordmarkAnimating(false);
    clearTimeout(animTimerRef.current);
    requestAnimationFrame(() => {
      setWordmarkAnimating(true);
      // 3000ms keyframe + 9 * 110ms stagger = 3990ms total
      animTimerRef.current = window.setTimeout(() => {
        setWordmarkAnimating(false);
      }, 4200);
    });
  }, []);

  // Replicates apekon.com scheduler: 700ms initial wave, hover trigger, random 8-20s repeat
  useEffect(() => {
    const initialTimer = window.setTimeout(triggerWordmarkWave, 700);
    let randomTimer = 0;
    const scheduleNext = () => {
      const delay = 8000 + Math.random() * 12000;
      randomTimer = window.setTimeout(() => {
        triggerWordmarkWave();
        scheduleNext();
      }, delay);
    };
    scheduleNext();
    return () => {
      clearTimeout(initialTimer);
      clearTimeout(randomTimer);
      clearTimeout(animTimerRef.current);
    };
  }, [triggerWordmarkWave]);
  */

  useEffect(() => {
    document.documentElement.classList.toggle('menu-mode', menuOpen);
  }, [menuOpen]);

  const handleMenuToggle = () => {
    onPlayClickSfx?.();
    const now = performance.now();
    if (now - lastToggleRef.current < 900) {
      setSlowDownMsg(true);
      setTimeout(() => setSlowDownMsg(false), 1800);
    }
    lastToggleRef.current = now;
    setMenuOpen((prev) => !prev);
  };

  const handleLinkClick = (e, href) => {
    e.preventDefault();
    onPlayClickSfx?.();
    setMenuOpen(false);
    onScrollTo?.(href);
  };

  const currentTrack = AUDIO_TRACKS[trackIndex] || AUDIO_TRACKS[0];
  const isFounder = activeChapter.num === '05';

  return (
    <>
      <div className="frame">
        <header className="header">
          <a
            href="#hero"
            className="header__logo"
            aria-label="Writopedia Home"
            onMouseEnter={triggerYoungSerifPortal}
            onClick={(e) => handleLinkClick(e, '#hero')}
          >
            {/* Old wordmark JSX (kept commented out for testing):
            <span
              className={`header__wordmark header__logo-img ${wordmarkAnimating ? 'is-animating' : ''}`}
              aria-hidden="true"
            >
              {WORDMARK_GLYPHS.map(([latin, greek], idx) => (
                <span key={idx} className="header__wordmark-char">
                  <span className="header__wordmark-track" style={{ '--i': idx }}>
                    <span>{latin}</span>
                    <span>{greek}</span>
                    <span>{latin}</span>
                  </span>
                </span>
              ))}
            </span>
            */}

            <span className="header__wordmark-ys" aria-hidden="true">
              <span ref={logoWrapWritRef} className="header__ys-clip header__ys-clip--writ">
                <span ref={logoWritRef} className="header__ys-part">writ</span>
              </span>
              <span ref={logoORef} className="header__ys-o">o</span>
              <span ref={logoWrapPediaRef} className="header__ys-clip header__ys-clip--pedia">
                <span ref={logoPediaRef} className="header__ys-part">pedia</span>
              </span>
            </span>
          </a>

          <nav id="site-nav" className="header__nav" aria-label="Main navigation">
            <ul className="header__nav-list">
              {NAV_ITEMS.map((item) => (
                <li key={item.href}>
                  <LetterRollLink
                    label={item.label}
                    href={item.href}
                    onClick={(e) => handleLinkClick(e, item.href)}
                  />
                </li>
              ))}
            </ul>

            <button
              type="button"
              className="header__menu-toggle"
              aria-expanded={menuOpen}
              aria-controls="fullscreen-menu-drawer"
              onClick={handleMenuToggle}
            >
              <span>{menuOpen ? 'CLOSE' : 'MENU'}</span>
            </button>
          </nav>
        </header>

        <div className="frame__bottom">
          <div className="frame__start">
            <a
              href="#hero"
              className="page-emblem"
              aria-label="Back to top"
              onClick={(e) => handleLinkClick(e, '#hero')}
            >
              <img
                src="/icons/monogram-mark.png"
                alt="Writopedia monogram"
              />
            </a>
            <div className={`frame__section ${activeChapter.label ? 'is-visible' : ''}`}>
              <span className="frame__section-number">{activeChapter.num}</span>
              <span className="frame__section-label">{activeChapter.label}</span>
            </div>
          </div>

          <div className="frame__end">
            <div className="player" aria-label="Ambient soundtrack">
              <button
                type="button"
                aria-label="Previous track"
                onClick={() => {
                  onPlayClickSfx?.();
                  onPrevTrack?.();
                }}
              >
                <svg width="12" height="12" viewBox="0 0 16 16" fill="currentColor">
                  <path
                    fillRule="evenodd"
                    d="M11.354 1.646a.5.5 0 0 1 0 .708L5.707 8l5.647 5.646a.5.5 0 0 1-.708.708l-6-6a.5.5 0 0 1 0-.708l6-6a.5.5 0 0 1 .708 0"
                  />
                </svg>
              </button>
              <span className="player__title" title={currentTrack.title}>
                {currentTrack.title}
              </span>
              <button
                type="button"
                aria-label="Next track"
                onClick={() => {
                  onPlayClickSfx?.();
                  onNextTrack?.();
                }}
              >
                <svg width="12" height="12" viewBox="0 0 16 16" fill="currentColor">
                  <path
                    fillRule="evenodd"
                    d="M4.646 1.646a.5.5 0 0 1 .708 0l6 6a.5.5 0 0 1 0 .708l-6 6a.5.5 0 0 1-.708-.708L10.293 8 4.646 2.354a.5.5 0 0 1 0-.708"
                  />
                </svg>
              </button>
            </div>

            <div className="page-tools">
              <button
                type="button"
                className="tool-btn"
                aria-label={isMuted ? 'Unmute ambient audio' : 'Mute ambient audio'}
                aria-pressed={!isMuted}
                onClick={() => {
                  onPlayClickSfx?.();
                  onToggleMute?.();
                }}
              >
                {isMuted ? (
                  <svg width="18" height="18" viewBox="0 0 16 16" fill="currentColor">
                    <path d="M6.717 3.55A.5.5 0 0 1 7 4v8a.5.5 0 0 1-.812.39L3.825 10.5H1.5A.5.5 0 0 1 1 10V6a.5.5 0 0 1 .5-.5h2.325l2.363-1.89a.5.5 0 0 1 .529-.06m7.137 2.096a.5.5 0 0 1 0 .708L12.207 8l1.647 1.646a.5.5 0 0 1-.708.708L11.5 8.707l-1.646 1.647a.5.5 0 0 1-.708-.708L10.793 8 9.146 6.354a.5.5 0 1 1 .708-.708L11.5 7.293l1.646-1.647a.5.5 0 0 1 .708 0" />
                  </svg>
                ) : (
                  <svg width="18" height="18" viewBox="0 0 16 16" fill="currentColor">
                    <path d="M11.536 14.01A8.47 8.47 0 0 0 14.026 8a8.47 8.47 0 0 0-2.49-6.01l-.708.707A7.48 7.48 0 0 1 13.025 8c0 2.071-.84 3.946-2.197 5.303z" />
                    <path d="M10.121 12.596A6.48 6.48 0 0 0 12.025 8a6.48 6.48 0 0 0-1.904-4.596l-.707.707A5.48 5.48 0 0 1 11.025 8a5.48 5.48 0 0 1-1.61 3.89z" />
                    <path d="M8.707 11.182A4.5 4.5 0 0 0 10.025 8a4.5 4.5 0 0 0-1.318-3.182L8 5.525A3.5 3.5 0 0 1 9.025 8 3.5 3.5 0 0 1 8 10.475zM6.717 3.55A.5.5 0 0 1 7 4v8a.5.5 0 0 1-.812.39L3.825 10.5H1.5A.5.5 0 0 1 1 10V6a.5.5 0 0 1 .5-.5h2.325l2.363-1.89a.5.5 0 0 1 .529-.06" />
                  </svg>
                )}
              </button>

              <button
                type="button"
                className="tool-btn"
                aria-label="Accessibility and Insights"
                aria-expanded={a11yOpen}
                aria-controls="a11y-panel"
                onClick={() => {
                  onPlayClickSfx?.();
                  onToggleA11y?.();
                }}
              >
                <svg width="18" height="18" viewBox="0 0 16 16" fill="currentColor">
                  <path d="M8 4.143A1.071 1.071 0 1 0 8 2a1.071 1.071 0 0 0 0 2.143m-4.658 1.44a.5.5 0 0 0-.184.683l.526.911 2.253.751-.443 3.541-1.202 2.404a.5.5 0 1 0 .894.448L6.5 11.716l1.5-2.083 1.5 2.083 1.314 2.627a.5.5 0 0 0 .894-.448l-1.202-2.404-.443-3.54 2.253-.752.526-.911a.5.5 0 0 0-.683-.683l-2.063 1.03H5.804L3.74 5.583z" />
                </svg>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Tour Floating Control */}
      <button
        type="button"
        className={`scroll-down-btn triangle-host ${
          tourState.mode === 'compact' ? 'is-compact' : tourState.mode === 'footer' ? 'is-footer' : ''
        }`}
        aria-label="Take the tour: scroll the page automatically"
        onMouseEnter={() => setTourHover(true)}
        onMouseLeave={() => setTourHover(false)}
        onClick={() => {
          onPlayClickSfx?.();
          onToggleTour?.();
        }}
      >
        <TriangleCoverCanvas active={tourHover && tourState.mode !== 'compact'} />
        {tourState.running ? (
          <svg width="12" height="12" viewBox="0 0 16 16" fill="currentColor">
            <path d="M5.5 3.5A1.5 1.5 0 0 1 7 5v6a1.5 1.5 0 0 1-3 0V5a1.5 1.5 0 0 1 1.5-1.5m5 0A1.5 1.5 0 0 1 12 5v6a1.5 1.5 0 0 1-3 0V5a1.5 1.5 0 0 1 1.5-1.5" />
          </svg>
        ) : (
          <svg width="12" height="12" viewBox="0 0 16 16" fill="currentColor">
            <path d="m11.596 8.697-6.363 3.692c-.54.313-1.233-.066-1.233-.697V4.308c0-.63.692-1.01 1.233-.696l6.363 3.692a.802.802 0 0 1 0 1.393" />
          </svg>
        )}
        {tourState.mode !== 'compact' && (
          <span>
            {tourState.running
              ? 'PAUSE TOUR'
              : tourState.mode === 'footer'
                ? 'TAKE THE TOUR AGAIN'
                : 'TAKE THE TOUR'}
          </span>
        )}
      </button>

      {/* Bottom center chevron when scrolling mid-page */}
      <div
        className={`scroll-chevron ${tourState.mode === 'compact' ? 'is-visible' : ''}`}
        aria-hidden="true"
      >
        <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor">
          <path
            fillRule="evenodd"
            d="M1.646 4.646a.5.5 0 0 1 .708 0L8 10.293l5.646-5.647a.5.5 0 0 1 .708.708l-6 6a.5.5 0 0 1-.708 0l-6-6a.5.5 0 0 1 0-.708"
          />
        </svg>
      </div>

      {/* Fullscreen Drawer */}
      <div
        id="fullscreen-menu-drawer"
        className={`menu-drawer ${menuOpen ? 'is-open' : ''}`}
        aria-hidden={!menuOpen}
      >
        <p className={`menu-drawer__notice ${slowDownMsg ? 'is-visible' : ''}`}>
          SLOW DOWN, THERE&apos;S A LOT HERE.
        </p>

        <ul className="menu-drawer__links">
          {NAV_ITEMS.map((item, idx) => (
            <li key={item.href} className="menu-drawer__item" style={{ '--idx': idx }}>
              <a
                href={item.href}
                className="menu-drawer__link"
                onClick={(e) => handleLinkClick(e, item.href)}
              >
                <span>{item.drawerLabel}</span>
                <span>→</span>
              </a>
            </li>
          ))}
        </ul>

        <div className="menu-drawer__footer">
          <a href="mailto:hello@writopedia.com" className="menu-drawer__email">
            hello@writopedia.com
          </a>
          <div className="menu-drawer__socials">
            <a href="https://x.com" target="_blank" rel="noreferrer">
              X
            </a>
            <a href="https://instagram.com" target="_blank" rel="noreferrer">
              Instagram
            </a>
            <a href="https://linkedin.com" target="_blank" rel="noreferrer">
              LinkedIn
            </a>
          </div>
        </div>
      </div>
    </>
  );
}
