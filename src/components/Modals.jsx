import { useState } from 'react';

export function CookieBanner({ visible, onClose, onOpenLegal }) {
  const [customizing, setCustomizing] = useState(false);
  const [analytics, setAnalytics] = useState(false);
  const [marketing, setMarketing] = useState(false);

  if (!visible) return null;

  return (
    <section
      id="cookie-consent-banner"
      className="cookie-consent-banner awk-sheet"
      role="dialog"
      aria-label="Cookies"
    >
      <p className="cookie-consent__title">COOKIES</p>
      <p className="cookie-consent__desc">
        Analytics and marketing cookies stay off unless you allow them.{' '}
        <button type="button" onClick={() => onOpenLegal('privacy')}>
          Privacy policy
        </button>
      </p>

      {customizing && (
        <div style={{ marginTop: '0.75rem', borderTop: '1px solid var(--rule)', paddingTop: '0.6rem' }}>
          <div className="a11y-row">
            <span>Essential</span>
            <span className="a11y-state is-on">Always on</span>
          </div>
          <div className="a11y-row">
            <span>Analytics</span>
            <button type="button" className={`a11y-state ${analytics ? 'is-on' : ''}`} onClick={() => setAnalytics((v) => !v)}>
              {analytics ? 'On' : 'Off'}
            </button>
          </div>
          <div className="a11y-row">
            <span>Marketing</span>
            <button type="button" className={`a11y-state ${marketing ? 'is-on' : ''}`} onClick={() => setMarketing((v) => !v)}>
              {marketing ? 'On' : 'Off'}
            </button>
          </div>
        </div>
      )}

      <div className="cookie-consent__actions">
        <button type="button" className="pill-btn" onClick={() => onClose('rejected')}>
          Reject all
        </button>
        <button type="button" className="pill-btn pill-btn--solid" onClick={() => onClose('accepted')}>
          Accept all
        </button>
        <button
          type="button"
          className="pill-btn pill-btn--ghost"
          onClick={() => setCustomizing((v) => !v)}
        >
          {customizing ? 'Done' : 'Customize'}
        </button>
      </div>
    </section>
  );
}

export function A11yPanel({ open, settings, onUpdate, onReset, stats }) {
  const [tab, setTab] = useState('a11y');
  const [showShortcuts, setShowShortcuts] = useState(false);

  if (!open) return null;

  const toggle = (key) => onUpdate({ ...settings, [key]: !settings[key] });
  const adjustScale = (delta) =>
    onUpdate({
      ...settings,
      scale: Math.max(85, Math.min(130, settings.scale + delta)),
    });

  return (
    <section id="a11y-panel" className="a11y-panel awk-sheet" role="dialog" aria-label="Accessibility and Insights">
      <div className="a11y-tabs">
        <button
          type="button"
          className={`a11y-tab ${tab === 'a11y' ? 'is-active' : ''}`}
          onClick={() => setTab('a11y')}
        >
          Accessibility
        </button>
        <button
          type="button"
          className={`a11y-tab ${tab === 'insights' ? 'is-active' : ''}`}
          onClick={() => setTab('insights')}
        >
          Insights
        </button>
      </div>

      {tab === 'a11y' ? (
        <div>
          <div className="a11y-row">
            <span>Text size</span>
            <div className="a11y-stepper">
              <button type="button" aria-label="Decrease text size" onClick={() => adjustScale(-5)}>
                −
              </button>
              <span>{settings.scale}%</span>
              <button type="button" aria-label="Increase text size" onClick={() => adjustScale(5)}>
                +
              </button>
            </div>
          </div>
          {[
            ['textSpacing', 'Text spacing'],
            ['highContrast', 'High contrast'],
            ['underlineLinks', 'Underline links'],
            ['focusOutline', 'Focus outline'],
            ['standardCursor', 'Standard cursor'],
            ['reduceMotion', 'Reduce motion'],
            ['pause3D', 'Pause 3D background'],
            ['keyboardShortcuts', 'Keyboard shortcuts'],
          ].map(([key, label]) => (
            <div key={key} className="a11y-row">
              <span>{label}</span>
              <button
                type="button"
                className={`a11y-state ${settings[key] ? 'is-on' : ''}`}
                onClick={() => toggle(key)}
              >
                {settings[key] ? '• On' : 'Off'}
              </button>
            </div>
          ))}

          <button
            type="button"
            className="a11y-footer-btn"
            onClick={() => setShowShortcuts((v) => !v)}
          >
            Keyboard shortcut list ?
          </button>
          {showShortcuts && (
            <div style={{ marginTop: '0.5rem', color: 'var(--muted)', fontSize: '0.72rem', lineHeight: 1.55 }}>
              <div>T — Toggle Tour</div>
              <div>M — Mute / Unmute Audio</div>
              <div>A — Toggle Accessibility</div>
              <div>Esc — Close Panels</div>
            </div>
          )}
          <button type="button" className="a11y-footer-btn" onClick={onReset}>
            Reset settings
          </button>
        </div>
      ) : (
        <div style={{ color: 'rgba(250,250,250,0.8)', lineHeight: 1.5 }}>
          <p style={{ color: 'var(--muted)', fontSize: '0.72rem', marginBottom: '0.75rem' }}>
            Local session insights only. Nothing is sent externally.
          </p>
          <div className="a11y-row">
            <span>Session time</span>
            <span>{stats.minutes} min</span>
          </div>
          <div className="a11y-row">
            <span>Scroll depth</span>
            <span>{stats.scrollPct}%</span>
          </div>
          <div className="a11y-row">
            <span>Interactions</span>
            <span>{stats.interactions}</span>
          </div>
        </div>
      )}
    </section>
  );
}

export function ContactModal({ open, onClose, onOpenLegal }) {
  const [form, setForm] = useState({ name: '', brand: '', email: '', phone: '', details: '', budget: '' });
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  if (!open) return null;

  const validate = () => {
    const next = {};
    if (!form.name.trim()) next.name = 'Please enter your name.';
    if (!form.brand.trim()) next.brand = 'Please enter your brand name.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(form.email.trim())) next.email = 'Please enter a valid email.';
    const digits = form.phone.replace(/\D/g, '');
    if (digits.length < 7 || digits.length > 15) next.phone = 'Enter 7–15 digits.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatus(null);
    if (!validate()) return;
    setSubmitting(true);
    try {
      const res = await fetch('https://formsubmit.co/ajax/hello@writopedia.com', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          _subject: `New Project Inquiry from ${form.name} (${form.brand})`,
          ...form,
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || data?.success === false || data?.success === 'false') {
        throw new Error('Failed');
      }
      setForm({ name: '', brand: '', email: '', phone: '', details: '', budget: '' });
      setStatus({ kind: 'success', text: 'Sent to hello@writopedia.com. We will reply shortly.' });
    } catch {
      setStatus({ kind: 'error', text: 'Could not send right now. Please email hello@writopedia.com directly.' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="contact-modal-title" onClick={onClose}>
      <div className="modal-card awk-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h3 id="contact-modal-title">Have a project in mind?</h3>
          <button type="button" className="modal-close" aria-label="Close" onClick={onClose}>
            ×
          </button>
        </div>

        <form className="contact-form" onSubmit={handleSubmit} noValidate>
          <div className="contact-field">
            <label htmlFor="c-name">Your name *</label>
            <input
              id="c-name"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Enter your full name"
            />
            {errors.name && <span className="contact-field__err">{errors.name}</span>}
          </div>

          <div className="contact-field">
            <label htmlFor="c-brand">Brand name *</label>
            <input
              id="c-brand"
              value={form.brand}
              onChange={(e) => setForm({ ...form, brand: e.target.value })}
              placeholder="Company or brand"
            />
            {errors.brand && <span className="contact-field__err">{errors.brand}</span>}
          </div>

          <div className="contact-field">
            <label htmlFor="c-email">E-mail *</label>
            <input
              id="c-email"
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="you@company.com"
            />
            {errors.email && <span className="contact-field__err">{errors.email}</span>}
          </div>

          <div className="contact-field">
            <label htmlFor="c-phone">Mobile Number *</label>
            <input
              id="c-phone"
              type="tel"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              placeholder="+91 98765 43210"
            />
            {errors.phone && <span className="contact-field__err">{errors.phone}</span>}
          </div>

          <div className="contact-field">
            <label htmlFor="c-details">Project details</label>
            <textarea
              id="c-details"
              rows={3}
              value={form.details}
              onChange={(e) => setForm({ ...form, details: e.target.value })}
              placeholder="AI visuals, 3D product renders, brand film, or automation..."
            />
          </div>

          <div className="contact-field">
            <label htmlFor="c-budget">Budget range</label>
            <input
              id="c-budget"
              value={form.budget}
              onChange={(e) => setForm({ ...form, budget: e.target.value })}
              placeholder="Estimated budget or timeline"
            />
          </div>

          <button type="submit" className="pill-btn pill-btn--solid" disabled={submitting} style={{ alignSelf: 'flex-start', padding: '0.65rem 1.4rem' }}>
            {submitting ? 'Sending...' : 'Send Message'}
          </button>

          {status && <div className={`contact-status is-${status.kind}`}>{status.text}</div>}

          <p style={{ fontSize: '0.72rem', color: 'var(--muted)' }}>
            By submitting, you agree to our{' '}
            <button type="button" style={{ textDecoration: 'underline' }} onClick={() => onOpenLegal('terms')}>
              Terms
            </button>{' '}
            and{' '}
            <button type="button" style={{ textDecoration: 'underline' }} onClick={() => onOpenLegal('privacy')}>
              Privacy Policy
            </button>
            .
          </p>
        </form>
      </div>
    </div>
  );
}

export function LegalModal({ kind, onClose }) {
  if (!kind) return null;
  const isPrivacy = kind === 'privacy';
  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" onClick={onClose}>
      <div className="modal-card awk-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h3>{isPrivacy ? 'Privacy Policy' : 'Terms of Service'}</h3>
          <button type="button" className="modal-close" aria-label="Close" onClick={onClose}>
            ×
          </button>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem', fontSize: '0.875rem', lineHeight: 1.6, color: 'rgba(250,250,250,0.85)' }}>
          {isPrivacy ? (
            <>
              <p>
                Writopedia collects your name, brand name, email, phone number, and project details solely to respond to your inquiry and prepare tailored recommendations.
              </p>
              <p>
                We never sell or rent your contact details to third parties. To update or delete your inquiry data, write to hello@writopedia.com.
              </p>
            </>
          ) : (
            <>
              <p>
                By submitting a project inquiry through Writopedia, you agree that project estimates, timelines, and deliverables remain subject to mutual scope confirmation in writing.
              </p>
              <p>
                All creative concepts, AI workflows, and proposals shared during discovery remain confidential to both parties.
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
