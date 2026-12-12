import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { FAQS, INDUSTRIES, KEY_STATS, SERVICES, WORK_PANELS } from '../data/writopedia.js';
import HeadCanvas from './HeadCanvas.jsx';
import TelemetryCanvas from './TelemetryCanvas.jsx';
import StyleSpecCanvas from './StyleSpecCanvas.jsx';
import PortraitCanvas from './PortraitCanvas.jsx';
import TriangleCoverCanvas from './TriangleCoverCanvas.jsx';

gsap.registerPlugin(ScrollTrigger);

function ScrubWords({
  text,
  className = '',
  light = false,
  triggerRef = null,
  start = 'top 78%',
  end = 'bottom 42%',
}) {
  const containerRef = useRef(null);
  const words = text.split(' ');

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return undefined;
    const spans = el.querySelectorAll('.scrub-word');
    const triggerEl = triggerRef?.current || el;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        spans,
        { opacity: 0.16 },
        {
          opacity: 1,
          stagger: 0.05,
          ease: 'none',
          scrollTrigger: {
            trigger: triggerEl,
            start,
            end,
            scrub: 0.35,
          },
        }
      );
    }, el);

    return () => ctx.revert();
  }, [text, triggerRef, start, end]);

  return (
    <p ref={containerRef} className={className}>
      {words.map((word, idx) => (
        <span key={idx} className={`scrub-word ${light ? 'scrub-word--light' : ''}`}>
          {word}
          {idx < words.length - 1 ? ' ' : ''}
        </span>
      ))}
    </p>
  );
}

export function HeroSection({ isMuted, onToggleMute, onPlayClickSfx }) {
  const heroRef = useRef(null);
  const heroWords = 'Full-service creative, branding, video, and digital solutions—accelerated by proprietary AI workflows.'.split(' ');
  const locWords = ['AHMEDABAD,', 'IN', '·', 'WORLDWIDE'];

  useEffect(() => {
    const el = heroRef.current;
    if (!el) return undefined;
    const content = el.querySelector('.hero__content');
    const ctx = gsap.context(() => {
      gsap.to(content, {
        opacity: 0,
        y: -26,
        ease: 'none',
        scrollTrigger: {
          trigger: el,
          start: 'top top',
          end: 'bottom 45%',
          scrub: true,
        },
      });
    }, el);
    return () => ctx.revert();
  }, []);

  const handleHeroClick = (e) => {
    if (e.target?.closest?.('a, button, input, textarea, [role="dialog"]')) return;
    onPlayClickSfx?.();
    onToggleMute?.();
  };

  return (
    <section
      id="hero"
      ref={heroRef}
      className="hero"
      data-orb=""
      data-cursor-mode={isMuted ? 'play' : 'pause'}
      data-cursor-tooltip={isMuted ? 'Click or press M to play' : ''}
      onClick={handleHeroClick}
    >
      <h1 className="visually-hidden">Writopedia: Full-Service Creative, Accelerated by AI</h1>
      <div className="hero__content">
        <p className="hero__statement">
          {heroWords.map((w, i) => (
            <span key={i} className="hero-word" style={{ '--wi': i }}>
              {w}
              {i < heroWords.length - 1 ? '\u00A0' : ''}
            </span>
          ))}
        </p>
        <p className="hero__location">
          {locWords.map((w, i) => (
            <span key={i} className="hero-word" style={{ '--wi': i + 4 }}>
              {w}
              {i < locWords.length - 1 ? '\u00A0' : ''}
            </span>
          ))}
        </p>
      </div>
    </section>
  );
}

export function StatementSection() {
  const secRef = useRef(null);
  const textRef = useRef(null);

  useEffect(() => {
    const sec = secRef.current;
    const txt = textRef.current;
    if (!sec || !txt) return undefined;

    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: sec,
        start: 'top top',
        end: 'bottom bottom',
        scrub: true,
        onUpdate: (self) => {
          const p = self.progress;
          // Fast fadeIn (0.06..0.24) -> crisp hold (0.24..0.64) -> fadeOut (0.64..0.82) straight into dome push & portal
          let m = 1;
          if (p < 0.06) m = 0;
          else if (p < 0.24) m = (p - 0.06) / 0.18;
          else if (p > 0.82) m = 0;
          else if (p > 0.64) m = (0.82 - p) / 0.18;
          m = Math.max(0, Math.min(1, m));
          txt.style.opacity = String(m);
          txt.style.filter = `blur(${((1 - m) * 7).toFixed(2)}px)`;
        },
      });
    }, sec);

    return () => ctx.revert();
  }, []);

  return (
    <section id="studio-description" ref={secRef} className="studio-description">
      <div className="studio-description__sticky">
        <p ref={textRef} className="studio-description__text">
          From brand DNA and commercial filmmaking to enterprise web engineering and bespoke AI automation—every discipline operates under one roof.
        </p>
      </div>
    </section>
  );
}

const ABOUT_SCRUB_END = () => `+=${Math.round(window.innerHeight * 1.15)}`;

export function AboutSection() {
  const aboutRef = useRef(null);

  return (
    <section id="about" ref={aboutRef} className="home-about surface-white" data-light-section="true">
      <div className="about__pin">
        <h2 className="about__heading">
          <span className="about__line">We see the strategy</span>
          <span className="about__line about__line--end">behind the craft.</span>
        </h2>
        <div className="about__intro">
          <ScrubWords
            className="about__body"
            triggerRef={aboutRef}
            start="top -55%"
            end={ABOUT_SCRUB_END}
            text="Writopedia is a next-generation creative, branding, video, and AI solutions agency. We work as an extension of your team—combining photorealistic 3D, commercial storytelling, and custom AI pipelines to deliver campaign scale without sacrificing craft."
          />
        </div>
      </div>
    </section>
  );
}

export function ServicesSection() {
  const secRef = useRef(null);
  const [activeIdx, setActiveIdx] = useState(0);

  useEffect(() => {
    const sec = secRef.current;
    if (!sec) return undefined;
    const rows = sec.querySelectorAll('.service-row');

    const ctx = gsap.context(() => {
      rows.forEach((row, idx) => {
        const bar = row.querySelector('.service-row__progress');
        ScrollTrigger.create({
          trigger: row,
          start: 'top 62%',
          end: 'bottom 38%',
          onEnter: () => setActiveIdx(idx),
          onEnterBack: () => setActiveIdx(idx),
          onUpdate: (self) => {
            if (bar) bar.style.width = `${Math.round(self.progress * 100)}%`;
          },
        });
      });
    }, sec);

    return () => ctx.revert();
  }, []);

  return (
    <section id="services" ref={secRef} className="home-services">
      <div className="services__header">
        <h2 className="services__title">
          <span>The thinking.</span>
          <span>The build.</span>
          <span>The scale forward.</span>
        </h2>
        <p className="services__sub">
          Bring us the brief: a visual campaign to launch, a product line to render, or a workflow to automate.
        </p>
      </div>

      <div className="services__layout">
        <div className="services__counter-col">
          <div className="services__counter-wrap">
            <span className="services__counter-big">0{activeIdx + 1}</span>
            <span className="services__counter-total">/0{SERVICES.length}</span>
          </div>
          <div className="services__ticks" aria-hidden="true">
            {SERVICES.map((s, idx) => (
              <span key={s.num} className={`services__tick ${idx <= activeIdx ? 'is-active' : ''}`} />
            ))}
          </div>
        </div>

        <div className="services__list">
          {SERVICES.map((srv, idx) => (
            <article key={srv.num} className={`service-row ${idx === activeIdx ? 'is-active' : ''}`}>
              <div className="service-row__progress" />
              <span className="service-row__num">{srv.num}</span>
              <div className="service-row__grid">
                <div>
                  <h3 className="service-row__title">{srv.title}</h3>
                  <p className="service-row__desc">{srv.description}</p>
                </div>
                <ul className="service-row__tags">
                  {srv.tags.map((t) => (
                    <li key={t}>{t}</li>
                  ))}
                </ul>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function WorkCard({ panel, index, onOpenContact, onPlayClickSfx }) {
  const [linkHover, setLinkHover] = useState(false);

  return (
    <article
      className="product-panel surface-white-bg"
      data-light-card="true"
      style={{ '--i': index }}
    >
      <div className="product-panel__head">
        <h3 className="product-panel__title">{panel.name}</h3>
        <span className="product-panel__badge">{panel.badge}</span>
      </div>

      <div className="product-panel__body">
        <div className="product-panel__copy">
          <p className="product-panel__desc">{panel.description}</p>
          <button
            type="button"
            className="text-link triangle-host"
            onMouseEnter={() => setLinkHover(true)}
            onMouseLeave={() => setLinkHover(false)}
            onClick={() => {
              onPlayClickSfx?.();
              onOpenContact?.();
            }}
          >
            <TriangleCoverCanvas active={linkHover} dark />
            <span>{panel.ctaLabel}</span>
            <span className="text-link__arrow" aria-hidden="true">
              →
            </span>
          </button>
        </div>

        <div
          className="product-panel__media-wrap"
          data-cursor={panel.cursorLabel}
          onClick={() => {
            onPlayClickSfx?.();
            onOpenContact?.();
          }}
        >
          {panel.visualType === 'head' && <HeadCanvas className="product-panel__media" />}
          {panel.visualType === 'telemetry' && <TelemetryCanvas className="product-panel__media" />}
          {panel.visualType === 'stylespec' && <StyleSpecCanvas className="product-panel__media" />}
        </div>
      </div>
    </article>
  );
}

export function WorkSection({ onOpenContact, onPlayClickSfx }) {
  const stackRef = useRef(null);

  useEffect(() => {
    const stack = stackRef.current;
    if (!stack) return undefined;
    const cards = Array.from(stack.querySelectorAll('.product-panel'));

    const mm = gsap.matchMedia();
    mm.add('(min-width: 900px)', () => {
      cards.forEach((card, i) => {
        // Arrival scale
        ScrollTrigger.create({
          trigger: card,
          start: 'top 95%',
          end: 'top 18%',
          scrub: true,
          onUpdate: (self) => card.style.setProperty('--arrive', self.progress.toFixed(3)),
        });

        // Depth push-back when next card arrives over this card
        const next = cards[i + 1];
        if (next) {
          ScrollTrigger.create({
            trigger: next,
            start: 'top 90%',
            end: 'top 16%',
            scrub: true,
            onUpdate: (self) => card.style.setProperty('--depth', self.progress.toFixed(3)),
          });
        }
      });
    });

    return () => mm.revert();
  }, []);

  return (
    <section id="work" className="home-products">
      <div className="products__intro">
        <h2 className="products__heading">
          Ideas, <span>put to work.</span>
        </h2>
      </div>

      <div ref={stackRef} className="product-stack">
        {WORK_PANELS.map((panel, idx) => (
          <WorkCard
            key={panel.id}
            panel={panel}
            index={idx}
            onOpenContact={onOpenContact}
            onPlayClickSfx={onPlayClickSfx}
          />
        ))}
      </div>
    </section>
  );
}

export function IndustriesSection({ onOpenContact, onPlayClickSfx }) {
  const secRef = useRef(null);
  const pinRef = useRef(null);
  const trackRef = useRef(null);
  const railRef = useRef(null);
  const [stepNum, setStepNum] = useState(1);
  const [ctaHover, setCtaHover] = useState(false);

  useEffect(() => {
    const sec = secRef.current;
    const pin = pinRef.current;
    const track = trackRef.current;
    const rail = railRef.current;
    if (!sec || !pin || !track) return undefined;

    const mm = gsap.matchMedia();
    mm.add('(min-width: 900px)', () => {
      const getShift = () => Math.max(0, track.scrollWidth - pin.clientWidth + 40);
      const tween = gsap.to(track, {
        x: () => -getShift(),
        ease: 'none',
        scrollTrigger: {
          trigger: sec,
          pin: pin,
          start: 'top top',
          end: () => `+=${Math.max(1000, getShift() * 1.25)}`,
          scrub: 0.45,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            const p = self.progress;
            if (rail) rail.style.setProperty('--rail-p', Math.max(0.12, p).toFixed(4));
            setStepNum(Math.min(INDUSTRIES.length, Math.max(1, Math.floor(p * INDUSTRIES.length) + 1)));
          },
        },
      });
      return () => tween.kill();
    });

    return () => mm.revert();
  }, []);

  return (
    <section id="industries" ref={secRef} className="home-industries">
      <div ref={pinRef} className="industries__pin">
        <div className="industries__top">
          <div>
            <h2 className="industries__title">Trusted across industries</h2>
            <p className="industries__sub">
              Selected brand collaborations across consumer, enterprise, healthcare, and global tech.
            </p>
          </div>

          <div className="industries__bar-wrap">
            <div className="industries__rail">
              <div ref={railRef} className="industries__rail-fill" />
            </div>
            <div className="industries__counter">
              <span>0{stepNum}</span>
              <small>/0{INDUSTRIES.length}</small>
            </div>
          </div>
        </div>

        <div ref={trackRef} className="industries__track">
          {INDUSTRIES.map((ind, idx) => (
            <article
              key={ind.num}
              className={`industry-col ${idx + 1 === stepNum ? 'is-active' : ''}`}
            >
              <h3 className="industry-col__title">{ind.title}</h3>
              <ul className="industry-col__clients">
                {ind.clients.map((c) => (
                  <li key={c}>{c}</li>
                ))}
              </ul>
            </article>
          ))}

          <article className="industry-col industry-col--cta">
            <p className="industry-col__cta-eyebrow">Don&apos;t see your sector?</p>
            <button
              type="button"
              className="industry-col__cta-link triangle-host"
              onMouseEnter={() => setCtaHover(true)}
              onMouseLeave={() => setCtaHover(false)}
              onClick={() => {
                onPlayClickSfx?.();
                onOpenContact?.();
              }}
            >
              <TriangleCoverCanvas active={ctaHover} />
              <span>
                Let&apos;s
                <br />
                talk.
              </span>
            </button>
          </article>
        </div>
      </div>
    </section>
  );
}

export function LeadershipSection() {
  const stageRef = useRef(null);
  const [openFaq, setOpenFaq] = useState(null);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return undefined;

    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: stage,
        start: 'top bottom',
        end: 'bottom top',
        scrub: true,
        onUpdate: (self) => {
          stage.style.setProperty('--p', self.progress.toFixed(4));
        },
      });
    }, stage);

    return () => ctx.revert();
  }, []);

  return (
    <section id="leadership" className="founder">
      <div ref={stageRef} className="founder__stage">
        <div className="founder__pin">
          <div className="founder__portrait-wrap" data-cursor="MOVE TO REVEAL">
            <PortraitCanvas className="founder__portrait-canvas" />
          </div>

          <div className="founder__display-names">
            <div className="founder__big-word">Creative</div>
            <div className="founder__big-word founder__big-word--right">Engineering</div>
          </div>
        </div>
      </div>

      <div className="founder__bio-row">
        <span className="founder__tag">(BEHIND WRITOPEDIA)</span>
        <ScrubWords
          className="founder__bio"
          light
          text="Writopedia brings together art directors, 3D visualizers, and AI systems engineers under one roof. From Ahmedabad to global launches, we connect brand narrative with automation and real-time craft so ambitious teams move ten times faster without losing soul."
        />
      </div>

      <div className="impact-stats">
        <div className="impact-stats__head">
          <h3>Real digital results at campaign scale.</h3>
          <p>Measurable impact across visual production, SEO growth, and automated operations.</p>
        </div>
        <div className="impact-stats__grid">
          {KEY_STATS.map((st) => (
            <div key={st.label} className="impact-stat">
              <div className="impact-stat__val">{st.value}</div>
              <div className="impact-stat__lbl">{st.label}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="faq-block">
        <div className="faq-block__intro">
          <h3>Questions before we start creating.</h3>
          <p>Clear answers on how we blend human direction with AI workflows.</p>
        </div>
        <div className="faq-list">
          {FAQS.map((item, idx) => {
            const isOpen = openFaq === idx;
            return (
              <article key={item.num} className={`faq-item ${isOpen ? 'is-open' : ''}`}>
                <button
                  type="button"
                  className="faq-trigger"
                  aria-expanded={isOpen}
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                >
                  <span className="faq-q-wrap">
                    <span className="faq-num">{item.num}.</span>
                    <span>{item.question}</span>
                  </span>
                  <svg className="faq-chevron" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <polyline points="6 9 12 15 18 9" />
                  </svg>
                </button>
                <div className="faq-panel">
                  <div className="faq-panel__inner">
                    <p className="faq-answer">{item.answer}</p>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export function FooterSection({
  onOpenContact,
  onOpenLegal,
  onOpenCookies,
  onPlayClickSfx,
  isMuted,
  onToggleMute,
}) {
  const [emailHover, setEmailHover] = useState(false);

  return (
    <>
      <div className="pre-footer-spacer" aria-hidden="true" />
      <footer id="footer" className="footer">
        <div
          className="footer__emblem-stage"
          role="button"
          tabIndex={0}
          aria-label={isMuted ? 'Play ambient soundtrack' : 'Pause ambient soundtrack'}
          data-cursor-mode={isMuted ? 'play' : 'pause'}
          data-cursor-tooltip={isMuted ? 'Click or press M to play' : ''}
          onClick={() => {
            onPlayClickSfx?.();
            onToggleMute?.();
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onPlayClickSfx?.();
              onToggleMute?.();
            }
          }}
        />

        <div className="footer__email-wrap">
          <a
            href="mailto:hello@writopedia.com"
            className="footer__email triangle-host"
            onMouseEnter={() => setEmailHover(true)}
            onMouseLeave={() => setEmailHover(false)}
          >
            <TriangleCoverCanvas active={emailHover} />
            <span>hello@writopedia.com</span>
          </a>
          <div>
            <button
              type="button"
              className="footer__inquiry-btn"
              onClick={() => {
                onPlayClickSfx?.();
                onOpenContact?.();
              }}
            >
              <span>Start a Project</span>
              <span>→</span>
            </button>
          </div>
        </div>

        <div className="footer__meta-bar">
          <div className="footer__links-group">
            <a href="https://x.com" target="_blank" rel="noreferrer">
              X
            </a>
            <a href="https://instagram.com" target="_blank" rel="noreferrer">
              INSTAGRAM
            </a>
            <a href="https://linkedin.com" target="_blank" rel="noreferrer">
              LINKEDIN
            </a>
          </div>

          <div className="footer__links-group">
            <button type="button" onClick={() => onOpenLegal('terms')}>
              TERMS
            </button>
            <button type="button" onClick={() => onOpenLegal('privacy')}>
              PRIVACY
            </button>
            <button type="button" onClick={onOpenCookies}>
              COOKIES
            </button>
            <span>© 2026</span>
          </div>
        </div>
      </footer>
    </>
  );
}
