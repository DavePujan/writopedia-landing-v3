import { useCallback, useEffect, useRef, useState } from 'react';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { AUDIO_TRACKS } from './data/writopedia.js';
import WebGLStage from './components/WebGLStage.jsx';
import Preloader from './components/Preloader.jsx';
import CustomCursor from './components/CustomCursor.jsx';
import PersistentFrame from './components/PersistentFrame.jsx';
import {
  AboutSection,
  FooterSection,
  HeroSection,
  IndustriesSection,
  LeadershipSection,
  ServicesSection,
  StatementSection,
  WorkSection,
} from './components/Sections.jsx';
import { A11yPanel, ContactModal, CookieBanner, LegalModal } from './components/Modals.jsx';

gsap.registerPlugin(ScrollTrigger);

const DEFAULT_A11Y = {
  scale: 100,
  textSpacing: false,
  highContrast: false,
  underlineLinks: false,
  focusOutline: false,
  standardCursor: false,
  reduceMotion: false,
  pause3D: false,
  keyboardShortcuts: true,
};

export default function App() {
  const [loadProgress, setLoadProgress] = useState(15);
  const [activeChapter, setActiveChapter] = useState({ num: '', label: '' });
  const [tourState, setTourState] = useState({ running: false, mode: 'hero' });

  const [cookieOpen, setCookieOpen] = useState(false);
  const [a11yOpen, setA11yOpen] = useState(false);
  const [contactOpen, setContactOpen] = useState(false);
  const [legalKind, setLegalKind] = useState(null);
  const [a11y, setA11y] = useState(DEFAULT_A11Y);
  const [insights, setInsights] = useState({ minutes: 0, scrollPct: 0, interactions: 0 });

  const [isMuted, setIsMuted] = useState(true);
  const [trackIndex, setTrackIndex] = useState(0);

  const scrollProgressRef = useRef(0);
  const scrollStateRef = useRef({
    progress: 0,
    heroToDome: 0,
    portal: 0,
    portalRaw: 0,
    domePush: 0,
    aboutWhite: 0,
    footer: 0,
  });
  const audioLevelRef = useRef(0);
  const lenisRef = useRef(null);
  const tourRafRef = useRef(0);
  const tourRunningRef = useRef(false);

  const audioRef = useRef(null);
  const clickSfxRef = useRef(null);
  const audioCtxRef = useRef(null);
  const analyserRef = useRef(null);
  const freqDataRef = useRef(null);

  // Show cookie sheet cleanly after loader finishes + safety timeout
  useEffect(() => {
    const t = setTimeout(() => setLoadProgress(100), 3000);
    return () => clearTimeout(t);
  }, []);

  const handleLoaderDone = useCallback(() => {
    try {
      if (localStorage.getItem('writo_cookie_consent')) return;
    } catch {
      // Ignore storage access errors in private browsing
    }
    setTimeout(() => setCookieOpen(true), 450);
  }, []);

  const handleCloseCookie = useCallback((decision) => {
    if (decision) {
      try {
        localStorage.setItem('writo_cookie_consent', decision);
      } catch {
        // Ignore storage access errors in private browsing
      }
    }
    setCookieOpen(false);
  }, []);

  // Apply accessibility classes to <html>
  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty('--a11y-scale', String(a11y.scale / 100));
    root.classList.toggle('text-spacing', a11y.textSpacing);
    root.classList.toggle('high-contrast', a11y.highContrast);
    root.classList.toggle('underline-links', a11y.underlineLinks);
    root.classList.toggle('focus-outline', a11y.focusOutline);
    root.classList.toggle('standard-cursor', a11y.standardCursor);
    root.classList.toggle('reduce-motion', a11y.reduceMotion);
  }, [a11y]);

  // Preload SFX & ambient audio
  useEffect(() => {
    const clickAudio = new Audio('/sounds/click.ogg');
    clickAudio.volume = 0.25;
    clickSfxRef.current = clickAudio;

    const music = new Audio(AUDIO_TRACKS[0].src);
    music.loop = true;
    music.volume = 0.4;
    audioRef.current = music;

    let raf = 0;
    const sampleAudio = () => {
      if (analyserRef.current && freqDataRef.current && !music.paused) {
        analyserRef.current.getByteFrequencyData(freqDataRef.current);
        let sum = 0;
        const len = Math.min(24, freqDataRef.current.length);
        for (let i = 0; i < len; i++) sum += freqDataRef.current[i];
        audioLevelRef.current = sum / (len * 255);
      } else {
        audioLevelRef.current *= 0.9;
      }
      raf = requestAnimationFrame(sampleAudio);
    };
    raf = requestAnimationFrame(sampleAudio);

    return () => {
      cancelAnimationFrame(raf);
      music.pause();
    };
  }, []);

  const ensureAudioAnalyser = useCallback(() => {
    const music = audioRef.current;
    if (!music || audioCtxRef.current) return;
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      const ctx = new Ctx();
      const src = ctx.createMediaElementSource(music);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 64;
      src.connect(analyser);
      analyser.connect(ctx.destination);
      audioCtxRef.current = ctx;
      analyserRef.current = analyser;
      freqDataRef.current = new Uint8Array(analyser.frequencyBinCount);
    } catch {
      // Fallback safely if AudioContext is blocked
    }
  }, []);

  const playClickSfx = useCallback(() => {
    setInsights((s) => ({ ...s, interactions: s.interactions + 1 }));
    if (isMuted || !clickSfxRef.current) return;
    clickSfxRef.current.currentTime = 0;
    clickSfxRef.current.play().catch(() => {});
  }, [isMuted]);

  const toggleMute = useCallback(() => {
    const music = audioRef.current;
    if (!music) return;
    if (isMuted) {
      ensureAudioAnalyser();
      audioCtxRef.current?.resume?.();
      music.play().catch(() => {});
      setIsMuted(false);
    } else {
      music.pause();
      setIsMuted(true);
    }
  }, [isMuted, ensureAudioAnalyser]);

  const switchTrack = useCallback(
    (delta) => {
      const next = (trackIndex + delta + AUDIO_TRACKS.length) % AUDIO_TRACKS.length;
      setTrackIndex(next);
      const music = audioRef.current;
      if (music) {
        const wasPlaying = !music.paused;
        music.src = AUDIO_TRACKS[next].src;
        if (wasPlaying || !isMuted) {
          ensureAudioAnalyser();
          audioCtxRef.current?.resume?.();
          music.play().catch(() => {});
          setIsMuted(false);
        }
      }
    },
    [trackIndex, isMuted, ensureAudioAnalyser]
  );

  // Lenis + GSAP ScrollTrigger + Surface Color Inversion + Chapter Tracking
  useEffect(() => {
    const lenis = new Lenis({
      duration: 1.15,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
    });
    lenisRef.current = lenis;

    const updateSurfacesAndChapters = (scrollY) => {
      const vh = window.innerHeight || 900;
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - vh);
      const progress = Math.max(0, Math.min(1, scrollY / maxScroll));
      scrollProgressRef.current = progress;

      const clamp01 = (v) => Math.max(0, Math.min(1, v));
      const heroEl = document.getElementById('hero');
      const descEl = document.getElementById('studio-description');
      const aboutEl = document.getElementById('about');
      const servicesEl = document.getElementById('services');
      const footerEl = document.getElementById('footer');

      // Dynamic frame inset interpolation on scroll (apekon.com 40px -> 20px logo & corner glide)
      const isMobileFrame = window.innerWidth < 768;
      const insetStart = isMobileFrame ? 20 : 40;
      const insetEnd = isMobileFrame ? 14 : 20;
      const insetT = clamp01(scrollY / (vh * 1.5));
      const currentInset = insetStart - (insetStart - insetEnd) * insetT;
      document.documentElement.style.setProperty('--frame-inset', `${currentInset.toFixed(2)}px`);

      // DOM-locked scroll choreography across every screen height!
      const heroToDome = descEl
        ? clamp01((scrollY - 60) / Math.max(1, descEl.offsetTop + descEl.offsetHeight * 0.25))
        : clamp01(progress * 8);

      const descRect = descEl?.getBoundingClientRect();
      const aboutRect = aboutEl?.getBoundingClientRect();
      const servicesRect = servicesEl?.getBoundingClientRect();
      const footerRect = footerEl?.getBoundingClientRect();

      // Dome push-in begins right as statement fades out, immediately handing off to portal dissolve
      const domePush = descRect ? clamp01((1.65 * vh - descRect.bottom) / (0.65 * vh)) : 0;
      const portalRaw = descRect ? clamp01((1.18 * vh - descRect.bottom) / (0.72 * vh)) : 0;
      const leaveWhite = servicesRect ? clamp01((vh * 0.92 - servicesRect.top) / (vh * 0.55)) : 0;
      const portal = clamp01(portalRaw * (1 - leaveWhite));
      const aboutWhite = clamp01(clamp01((portalRaw - 0.52) / 0.48) * (1 - leaveWhite));
      const footerProgress = footerRect ? clamp01((vh - footerRect.top) / (vh * 0.95)) : 0;

      if (aboutEl) {
        aboutEl.style.setProperty('--portal', portalRaw >= 0.98 ? '1.5' : portalRaw.toFixed(4));
      }

      scrollStateRef.current = {
        progress,
        heroToDome,
        domePush,
        portal,
        portalRaw,
        aboutWhite,
        footer: footerProgress,
      };

      // Update surface-top-light / surface-bottom-light / surface-cursor-light
      const lightTargets = document.querySelectorAll('[data-light-section="true"], [data-light-card="true"]');
      let topLight = false;
      let bottomLight = false;

      if (aboutWhite > 0.45) {
        topLight = true;
        bottomLight = true;
      } else {
        lightTargets.forEach((el) => {
          // #about sits behind the dark dome tunnel until aboutWhite reveals it
          if (el.id === 'about') return;
          const r = el.getBoundingClientRect();
          if (r.top <= 62 && r.bottom >= 20) topLight = true;
          if (r.top <= vh - 24 && r.bottom >= vh - 80) bottomLight = true;
        });
      }

      const root = document.documentElement;
      root.classList.toggle('surface-top-light', topLight);
      root.classList.toggle('surface-bottom-light', bottomLight);
      root.classList.toggle('surface-cursor-light', topLight || bottomLight);

      // Collapse full nav into MENU only while inside #work stacked cards;
      // restore full nav links across #industries, #leadership, and #footer (matches apekon.com).
      const workEl = document.getElementById('work');
      const indEl = document.getElementById('industries');
      const workRect = workEl?.getBoundingClientRect();
      const indRect = indEl?.getBoundingClientRect();
      const inWorkZone = workRect
        ? workRect.top <= vh * 0.18 && (!indRect || indRect.top > vh * 0.55)
        : false;
      root.classList.toggle('nav-collapsed', inWorkZone);

      // Chapter indicator
      const chapters = [
        { id: 'about', num: '01', label: 'OUR AGENCY' },
        { id: 'services', num: '02', label: 'WHAT WE OFFER' },
        { id: 'work', num: '03', label: 'WORK & CASE STUDIES' },
        { id: 'industries', num: '04', label: 'INDUSTRIES' },
        { id: 'leadership', num: '05', label: 'IMPACT & CRAFT' },
      ];
      let nextChapter = { num: '', label: '' };
      for (const ch of chapters) {
        const el = document.getElementById(ch.id);
        if (el && el.getBoundingClientRect().top <= vh * 0.55) {
          nextChapter = { num: ch.num, label: ch.label };
        }
      }
      if (progress > 0.93) nextChapter = { num: '', label: '' };
      setActiveChapter((prev) =>
        prev.num === nextChapter.num && prev.label === nextChapter.label ? prev : nextChapter
      );

      // Tour button mode
      const nextMode = progress >= 0.94 ? 'footer' : scrollY > 120 ? 'compact' : 'hero';
      setTourState((prev) => (prev.mode === nextMode ? prev : { ...prev, mode: nextMode }));
    };

    updateSurfacesAndChapters(window.scrollY || 0);

    lenis.on('scroll', ({ scroll }) => {
      ScrollTrigger.update();
      updateSurfacesAndChapters(scroll);
    });

    const tick = (time) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    const onResize = () => {
      lenis.resize();
      ScrollTrigger.refresh();
    };
    window.addEventListener('resize', onResize);

    // Session insights timer
    const startTs = Date.now();
    const insightTimer = setInterval(() => {
      setInsights((prev) => ({
        ...prev,
        minutes: Math.floor((Date.now() - startTs) / 60000),
        scrollPct: Math.round(scrollProgressRef.current * 100),
      }));
    }, 2000);

    return () => {
      clearInterval(insightTimer);
      window.removeEventListener('resize', onResize);
      gsap.ticker.remove(tick);
      lenis.destroy();
    };
  }, []);

  const stopTour = useCallback(() => {
    tourRunningRef.current = false;
    cancelAnimationFrame(tourRafRef.current);
    setTourState((prev) => ({ ...prev, running: false }));
  }, []);

  const toggleTour = useCallback(() => {
    const lenis = lenisRef.current;
    if (!lenis) return;

    if (tourRunningRef.current) {
      stopTour();
      return;
    }

    if (scrollProgressRef.current >= 0.94) {
      lenis.scrollTo(0, { immediate: false });
    }

    tourRunningRef.current = true;
    setTourState((prev) => ({ ...prev, running: true }));

    let last = performance.now();
    const step = (now) => {
      if (!tourRunningRef.current) return;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const p = lenis.scroll / maxScroll;
      // Curated tour pacing: brisk across spacers/transitions, slower through Statement, About, Work, and Leadership
      let pxPerSec = 260;
      if (p < 0.08) pxPerSec = 280;
      else if (p < 0.16) pxPerSec = 175;
      else if (p < 0.26) pxPerSec = 190;
      else if (p < 0.45) pxPerSec = 235;
      else if (p < 0.65) pxPerSec = 185;
      else if (p < 0.78) pxPerSec = 210;
      else if (p < 0.90) pxPerSec = 195;
      else pxPerSec = 270;

      const nextY = lenis.scroll + dt * pxPerSec;
      if (nextY >= maxScroll - 4) {
        lenis.scrollTo(maxScroll, { immediate: true });
        stopTour();
        return;
      }
      lenis.scrollTo(nextY, { immediate: true });
      tourRafRef.current = requestAnimationFrame(step);
    };
    tourRafRef.current = requestAnimationFrame(step);
  }, [stopTour]);

  // Stop auto-tour on manual wheel/touch
  useEffect(() => {
    const interrupt = () => {
      if (tourRunningRef.current) stopTour();
    };
    window.addEventListener('wheel', interrupt, { passive: true });
    window.addEventListener('touchstart', interrupt, { passive: true });
    return () => {
      window.removeEventListener('wheel', interrupt);
      window.removeEventListener('touchstart', interrupt);
    };
  }, [stopTour]);

  const scrollToTarget = useCallback(
    (selector) => {
      stopTour();
      const target = document.querySelector(selector);
      if (target && lenisRef.current) {
        if (selector === '#about') {
          const desc = document.getElementById('studio-description');
          const vh = window.innerHeight || 900;
          const descBottom = desc ? desc.offsetTop + desc.offsetHeight : target.offsetTop + vh;
          // Land right as the white portal finishes opening so the paragraph starts dimmed and darkens on scroll
          const fullAboutY = Math.max(target.offsetTop + vh * 0.72, descBottom - vh * 0.28);
          lenisRef.current.scrollTo(fullAboutY);
          return;
        }
        lenisRef.current.scrollTo(target, { offset: 0 });
      }
    },
    [stopTour]
  );

  // Keyboard shortcuts
  useEffect(() => {
    if (!a11y.keyboardShortcuts) return undefined;
    const onKey = (e) => {
      if (['INPUT', 'TEXTAREA'].includes(document.activeElement?.tagName)) return;
      if (e.key === 'Escape') {
        setA11yOpen(false);
        setContactOpen(false);
        setLegalKind(null);
      } else if (e.key.toLowerCase() === 't') {
        toggleTour();
      } else if (e.key.toLowerCase() === 'm') {
        toggleMute();
      } else if (e.key.toLowerCase() === 'a') {
        setA11yOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [a11y.keyboardShortcuts, toggleTour, toggleMute]);

  return (
    <>
      <a href="#main-content" className="skip-link">
        Skip to content
      </a>

      <Preloader targetProgress={loadProgress} onFinished={handleLoaderDone} />

      <WebGLStage
        scrollStateRef={scrollStateRef}
        audioLevelRef={audioLevelRef}
        paused={a11y.pause3D}
        reduceMotion={a11y.reduceMotion}
        onReadyProgress={setLoadProgress}
      />

      <CustomCursor />

      <PersistentFrame
        activeChapter={activeChapter}
        tourState={tourState}
        onToggleTour={toggleTour}
        onScrollTo={scrollToTarget}
        isMuted={isMuted}
        onToggleMute={toggleMute}
        trackIndex={trackIndex}
        onPrevTrack={() => switchTrack(-1)}
        onNextTrack={() => switchTrack(1)}
        onToggleA11y={() => setA11yOpen((v) => !v)}
        a11yOpen={a11yOpen}
        onPlayClickSfx={playClickSfx}
      />

      <main id="main-content">
        <HeroSection
          isMuted={isMuted}
          onToggleMute={toggleMute}
          onPlayClickSfx={playClickSfx}
        />
        <StatementSection />
        <AboutSection />
        <ServicesSection />
        <WorkSection onOpenContact={() => setContactOpen(true)} onPlayClickSfx={playClickSfx} />
        <IndustriesSection onOpenContact={() => setContactOpen(true)} onPlayClickSfx={playClickSfx} />
        <LeadershipSection />
        <FooterSection
          onOpenContact={() => setContactOpen(true)}
          onOpenLegal={(k) => setLegalKind(k)}
          onOpenCookies={() => setCookieOpen(true)}
          onPlayClickSfx={playClickSfx}
          isMuted={isMuted}
          onToggleMute={toggleMute}
        />
      </main>

      <CookieBanner
        visible={cookieOpen}
        onClose={handleCloseCookie}
        onOpenLegal={(k) => setLegalKind(k)}
      />

      <A11yPanel
        open={a11yOpen}
        settings={a11y}
        onUpdate={setA11y}
        onReset={() => setA11y(DEFAULT_A11Y)}
        stats={insights}
      />

      <ContactModal
        open={contactOpen}
        onClose={() => setContactOpen(false)}
        onOpenLegal={(k) => setLegalKind(k)}
      />

      <LegalModal kind={legalKind} onClose={() => setLegalKind(null)} />
    </>
  );
}
