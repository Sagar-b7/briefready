import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Check, ExternalLink, X, ChevronDown } from 'lucide-react';
import Footer from '../components/Footer.jsx';
import HeroIllustration from '../components/HeroIllustration.jsx';
import { fetchPublicPortfolio, fetchPublicSettings, submitContactMessage } from '../api.js';

const STEPS = [
  {
    num: '01',
    title: 'Paste any rough request',
    desc: 'Drop a chat message, email, or one-line idea like "Build a modern website quickly for my restaurant." No formatting required.',
    badge: 'Instant start · No login',
  },
  {
    num: '02',
    title: 'Deep developer discovery',
    desc: 'BriefReady detects the project domain and asks every practical question a real developer needs — pages, flows, roles, payments, POS/integrations, hosting, security, SEO, and exact launch date.',
    badge: '10+ domains covered',
  },
  {
    num: '03',
    title: 'Separate facts from guesses',
    desc: 'Every confirmed item quotes the client verbatim. Vague wording like "modern" or "quickly" becomes clear choices so nothing is silently assumed.',
    badge: 'Zero hallucinated scope',
  },
  {
    num: '04',
    title: 'Confirm & generate SRS + UML',
    desc: 'Turn answered questions into confirmed Functional & Non-Functional Requirements plus 9 live UML diagrams (Use Case, Activity, Sequence, Class, ER, State, Component, Deployment, Architecture).',
    badge: 'Export PDF, DOCX & MD',
  },
];

const CAPABILITY_GROUPS = [
  {
    id: 'discovery',
    label: 'Discovery',
    items: [
      { title: 'Domain-aware questioning', desc: 'Automatically recognizes restaurants, e-commerce stores, clinics, SaaS apps, events, portfolios, LMS, and more.' },
      { title: 'Quick-select answer chips', desc: 'Clients click concrete options instead of writing long essays, making clarification effortless.' },
      { title: 'Vague wording detector', desc: 'Flags subjective phrases like "modern", "clean", "fast", or "quickly" and turns them into measurable choices.' },
    ],
  },
  {
    id: 'verification',
    label: 'Verification',
    items: [
      { title: 'Verbatim quote checks', desc: 'Every confirmed requirement points directly back to the exact words the client wrote or confirmed.' },
      { title: 'Contradiction & risk alerts', desc: 'Surfaces conflicting requests (like "no checkout" + "online payments") and schedule risks upfront.' },
      { title: 'Coverage highlighting', desc: 'Shows any sentence from the original message that was overlooked so hidden wishes never slip through.' },
    ],
  },
  {
    id: 'documentation',
    label: 'SRS & UML Exports',
    items: [
      { title: 'FR, NFR & constraints', desc: 'Structured Software Requirements Specification built strictly from confirmed items and client answers.' },
      { title: '9 dynamic UML diagrams', desc: 'Use Case, Activity, Sequence, Class, ER, State, Component, Deployment, and Architecture — all updating as you answer.' },
      { title: 'PDF, DOCX, SVG & Markdown', desc: 'Every export includes your full requirements and UML diagrams — ready to hand straight to engineering.' },
    ],
  },
];

const DOMAIN_STRIP = [
  'Restaurants',
  'Online Stores',
  'SaaS Apps',
  'Clinics & Booking',
  'Education / LMS',
  'Real Estate',
  'Events & Fests',
  'Agencies & Studios',
];

export default function HomePage() {
  const navigate = useNavigate();
  const [heroPrompt, setHeroPrompt] = useState('');
  const [activeStep, setActiveStep] = useState(0);
  const [activeCapGroup, setActiveCapGroup] = useState('discovery');
  const [portfolio, setPortfolio] = useState([]);
  const [selectedProject, setSelectedProject] = useState(null);
  const [settings, setSettings] = useState({});
  const [showContactForm, setShowContactForm] = useState(false);

  const [contact, setContact] = useState({ name: '', email: '', subject: '', message: '' });
  const [contactState, setContactState] = useState({ loading: false, error: '', success: '' });

  useEffect(() => {
    fetchPublicPortfolio().then((res) => setPortfolio(res.items || [])).catch(() => {});
    fetchPublicSettings().then((res) => setSettings(res.settings || {})).catch(() => {});
  }, []);

  const handleHeroSubmit = (e) => {
    e.preventDefault();
    const trimmed = heroPrompt.trim();
    if (trimmed) {
      navigate('/try', { state: { initialPrompt: trimmed, autoRun: true } });
    } else {
      navigate('/try');
    }
  };

  const handleContactSubmit = async (e) => {
    e.preventDefault();
    setContactState({ loading: true, error: '', success: '' });
    try {
      const res = await submitContactMessage(contact);
      setContactState({ loading: false, error: '', success: res.message || 'Message received.' });
      setContact({ name: '', email: '', subject: '', message: '' });
    } catch (err) {
      setContactState({ loading: false, error: err.message, success: '' });
    }
  };

  const selectedCapabilities = CAPABILITY_GROUPS.find((g) => g.id === activeCapGroup) || CAPABILITY_GROUPS[0];

  return (
    <div className="min-h-screen flex flex-col bg-white">
      {/* 1. HERO */}
      <section className="pt-12 pb-16 sm:pt-20 sm:pb-24 bg-white">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-6 space-y-6">
              <h1 className="font-display text-[2.6rem] sm:text-[3.5rem] leading-[1.08] font-bold tracking-[-0.03em] text-ink">
                Clarify <span className="hero-highlight">Everything</span>
                <br />
                Before You Build
              </h1>

              <p className="text-[17px] leading-[1.6] text-ink-soft max-w-[520px]">
                Paste any rough project idea and BriefReady asks every detailed question a developer needs — then builds your brief, FR/NFR specification, and 9 exportable UML diagrams.{' '}
                <strong className="font-semibold text-ink">Zero silent guesses.</strong>
              </p>

              {/* Pill Input + Blue Pill CTA */}
              <form onSubmit={handleHeroSubmit} className="pt-2 flex flex-col sm:flex-row gap-3 max-w-[540px]">
                <input
                  type="text"
                  value={heroPrompt}
                  onChange={(e) => setHeroPrompt(e.target.value)}
                  placeholder='Try "Build a modern website quickly for my restaurant"'
                  className="flex-1 px-5 py-3.5 rounded-full border border-paper-deep text-[14.5px] text-ink placeholder:text-ink-faint focus:outline-none focus:border-cobalt focus:ring-4 focus:ring-cobalt/10 transition-all"
                />
                <button
                  type="submit"
                  className="px-6 py-3.5 rounded-full bg-cobalt text-white text-[14.5px] font-medium hover:bg-cobalt-hover transition-colors inline-flex items-center justify-center gap-2 shrink-0 shadow-sm"
                >
                  Clarify brief
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>

              <p className="text-[13.5px] text-ink-muted">
                No account required to try &bull; Exports PDF, DOCX &amp; Markdown with all UML diagrams
              </p>
            </div>

            {/* Clean editorial line-art illustration */}
            <div className="lg:col-span-6 flex justify-center">
              <div className="w-full max-w-[540px]">
                <HeroIllustration />
              </div>
            </div>
          </div>

          {/* Calm domain strip */}
          <div className="mt-20 pt-10 border-t border-paper-rule/70 text-center">
            <p className="text-sm font-medium text-ink-muted mb-7">
              Tailored discovery questions &amp; UML blueprints for real-world projects
            </p>
            <div className="flex flex-wrap items-center justify-center gap-x-9 gap-y-4 text-[15px] font-display font-semibold tracking-tight text-ink-muted/80">
              {DOMAIN_STRIP.map((name) => (
                <button
                  key={name}
                  type="button"
                  onClick={() => navigate('/try', { state: { initialPrompt: `Build a modern website quickly for my ${name.toLowerCase()}`, autoRun: false } })}
                  className="hover:text-ink transition-colors"
                >
                  {name}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 2. CENTERED EDITORIAL BAND & WARM SPLIT SHOWCASE */}
      <section id="showcase" className="py-20 sm:py-24 bg-paper-warm/70 border-y border-paper-rule">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8">
          <div className="text-center max-w-2xl mx-auto mb-14 space-y-5">
            <h2 className="font-display text-[2.2rem] sm:text-[3rem] leading-[1.12] font-semibold tracking-[-0.025em] text-ink">
              Your next build,
              <br />
              fully specified first
            </h2>
            <p className="text-[16px] text-ink-soft leading-relaxed">
              Practical requirements engineering without the clutter. Ask only what matters, show options only when you select them, and ship clean documentation developers actually love reading.
            </p>
            <div className="flex items-center justify-center gap-5 pt-2">
              <Link
                to="/try"
                className="px-6 py-3 rounded-full bg-ink text-white text-sm font-medium hover:bg-cobalt transition-colors"
              >
                Open workspace
              </Link>
              <a
                href="#how-it-works"
                className="text-sm font-medium text-ink underline underline-offset-4 decoration-paper-deep hover:decoration-ink transition-colors"
              >
                See how it works
              </a>
            </div>
          </div>

          {/* Split Editorial Showcase Cards */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 rounded-3xl overflow-hidden bg-gradient-to-br from-[#C95534] via-[#DE6B48] to-[#B8452A] p-8 sm:p-10 min-h-[340px] flex items-center justify-center relative shadow-card">
              <div className="bg-white rounded-2xl shadow-float p-6 w-full max-w-[460px] relative space-y-3">
                <div className="text-xs font-semibold text-ink-muted uppercase tracking-wider">
                  Restaurant request analysed
                </div>
                <p className="text-sm text-ink-soft leading-relaxed">
                  &ldquo;Build a modern website quickly for my restaurant.&rdquo;
                </p>
                <div className="space-y-2 pt-2">
                  <div className="h-2.5 w-11/12 rounded-full bg-paper-warm" />
                  <div className="h-2.5 w-9/12 rounded-full bg-paper-warm" />
                  <div className="h-2.5 w-10/12 rounded-full bg-paper-warm" />
                </div>

                <span className="absolute -left-3 sm:-left-6 top-16 px-3.5 py-1.5 rounded-lg bg-[#C95534] text-white text-xs font-medium shadow-md">
                  23 developer questions
                </span>
                <span className="absolute -right-2 sm:-right-5 bottom-16 px-3.5 py-1.5 rounded-lg bg-[#B8452A] text-white text-xs font-medium shadow-md">
                  9 live UML diagrams
                </span>
                <span className="absolute left-8 -bottom-3.5 px-3.5 py-1.5 rounded-lg bg-[#111827] text-white text-xs font-medium shadow-md">
                  ready to export PDF &amp; DOCX
                </span>
              </div>
            </div>

            <div className="lg:col-span-5 rounded-3xl bg-white border border-paper-rule p-8 sm:p-10 flex flex-col justify-between shadow-soft">
              <div className="space-y-4">
                <span className="inline-flex items-center px-3 py-1 rounded-full bg-cobalt-bg text-cobalt text-xs font-semibold">
                  Developer-grade clarity
                </span>
                <h3 className="font-display text-2xl font-semibold text-ink leading-snug">
                  One calm screen. Every answer linked directly to your SRS &amp; UML.
                </h3>
                <p className="text-sm text-ink-muted leading-relaxed">
                  Unlike cluttered dashboards that dump 40 controls on screen at once, BriefReady keeps each step focused. Pick a category to answer, pick a diagram to inspect, and export cleanly when ready.
                </p>
              </div>
              <div className="pt-8 space-y-2.5 text-sm text-ink">
                <div className="flex items-center gap-2.5">
                  <Check className="w-4 h-4 text-confirmed shrink-0" />
                  Menu, reservations, ordering, POS &amp; delivery covered
                </div>
                <div className="flex items-center gap-2.5">
                  <Check className="w-4 h-4 text-confirmed shrink-0" />
                  Use Case, Sequence, Class, ER, State &amp; Architecture
                </div>
                <div className="flex items-center gap-2.5">
                  <Check className="w-4 h-4 text-confirmed shrink-0" />
                  No silent AI guesses — every gap asks explicitly
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. HOW IT WORKS — Progressive Step Selector */}
      <section id="how-it-works" className="py-20 sm:py-24 bg-white">
        <div className="max-w-[1040px] mx-auto px-5 sm:px-8">
          <div className="text-center max-w-xl mx-auto mb-12">
            <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-ink">
              Four clear steps from idea to blueprint
            </h2>
          </div>

          <div className="flex flex-wrap justify-center gap-2 mb-8">
            {STEPS.map((st, idx) => (
              <button
                key={st.num}
                type="button"
                onClick={() => setActiveStep(idx)}
                className={`pill-tab ${activeStep === idx ? 'pill-tab-active' : 'border border-paper-rule'}`}
              >
                <span className="font-mono text-xs opacity-75">{st.num}</span>
                {st.title}
              </button>
            ))}
          </div>

          <div className="rounded-3xl border border-paper-rule bg-paper-warm/50 p-8 sm:p-12 text-center space-y-4">
            <span className="inline-flex items-center px-3 py-1 rounded-full bg-white border border-paper-rule text-xs font-medium text-cobalt">
              {STEPS[activeStep].badge}
            </span>
            <h3 className="font-display text-2xl sm:text-3xl font-semibold text-ink">
              {STEPS[activeStep].title}
            </h3>
            <p className="text-base text-ink-soft max-w-2xl mx-auto leading-relaxed">
              {STEPS[activeStep].desc}
            </p>
            <div className="pt-3">
              <Link
                to="/try"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-cobalt hover:text-cobalt-hover"
              >
                Try this step live <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 4. CAPABILITIES — Category Pills */}
      <section id="services" className="py-20 bg-paper-warm/70 border-y border-paper-rule">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
            <div>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-ink">
                Everything developers ask for
              </h2>
              <p className="text-sm text-ink-muted mt-2">
                Select a focus area to inspect what is included.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {CAPABILITY_GROUPS.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => setActiveCapGroup(g.id)}
                  className={`pill-tab ${activeCapGroup === g.id ? 'pill-tab-active' : 'bg-white border border-paper-rule'}`}
                >
                  {g.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {selectedCapabilities.items.map((item) => (
              <div key={item.title} className="surface-card p-7 space-y-2.5">
                <h3 className="font-display text-lg font-semibold text-ink">{item.title}</h3>
                <p className="text-sm text-ink-muted leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 5. EXAMPLES / PORTFOLIO */}
      {portfolio.length > 0 && (
        <section id="our-work" className="py-20 bg-white">
          <div className="max-w-[1280px] mx-auto px-5 sm:px-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
              <div>
                <h2 className="font-display text-3xl font-semibold tracking-tight text-ink">
                  Sample project briefs
                </h2>
                <p className="text-sm text-ink-muted mt-1">
                  Clearly labelled demo entries showing how BriefReady structures real requests.
                </p>
              </div>
              <Link to="/try" className="text-sm font-medium text-cobalt hover:underline">
                Run your own prompt →
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {portfolio.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedProject(item)}
                  className="text-left surface-card surface-card-hover p-6 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2">
                    <span className="inline-flex px-2.5 py-0.5 rounded-full text-[13px] font-medium bg-paper-warm text-ink-muted">
                      {Number(item.is_sample_demo) === 1 ? 'Sample entry' : 'Project'}
                    </span>
                    <h3 className="font-display text-lg font-semibold text-ink">{item.title}</h3>
                    <p className="text-sm text-ink-muted leading-relaxed">{item.description}</p>
                  </div>
                  <span className="text-xs font-semibold text-cobalt">View details →</span>
                </button>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 6. CONTACT */}
      <section id="contact" className="py-20 bg-paper-warm/70 border-t border-paper-rule">
        <div className="max-w-[780px] mx-auto px-5 sm:px-8 text-center">
          <h2 className="font-display text-3xl font-semibold tracking-tight text-ink">
            Questions about BriefReady?
          </h2>
          <p className="text-sm text-ink-muted mt-2">
            Reach out to the team{settings.contact_email ? ` at ${settings.contact_email}` : ''} or open the contact form below.
          </p>

          <div className="mt-6">
            <button
              type="button"
              onClick={() => setShowContactForm((v) => !v)}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-ink text-white text-sm font-medium hover:bg-cobalt transition-colors"
            >
              {showContactForm ? 'Hide message form' : 'Send us a message'}
              <ChevronDown className={`w-4 h-4 transition-transform ${showContactForm ? 'rotate-180' : ''}`} />
            </button>
          </div>

          {showContactForm && (
            <form onSubmit={handleContactSubmit} className="mt-8 surface-card p-6 sm:p-8 text-left space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <input
                  required
                  placeholder="Full name"
                  value={contact.name}
                  onChange={(e) => setContact({ ...contact, name: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-xl border border-paper-deep text-sm focus:outline-none focus:border-cobalt"
                />
                <input
                  required
                  type="email"
                  placeholder="Email address"
                  value={contact.email}
                  onChange={(e) => setContact({ ...contact, email: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-xl border border-paper-deep text-sm focus:outline-none focus:border-cobalt"
                />
              </div>
              <input
                required
                placeholder="Subject"
                value={contact.subject}
                onChange={(e) => setContact({ ...contact, subject: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl border border-paper-deep text-sm focus:outline-none focus:border-cobalt"
              />
              <textarea
                required
                rows={4}
                placeholder="How can we help?"
                value={contact.message}
                onChange={(e) => setContact({ ...contact, message: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl border border-paper-deep text-sm focus:outline-none focus:border-cobalt"
              />
              {contactState.error && (
                <p className="text-xs text-missing bg-missing-bg border border-missing-border rounded-xl p-3">{contactState.error}</p>
              )}
              {contactState.success && (
                <p className="text-xs text-confirmed bg-confirmed-bg border border-confirmed-border rounded-xl p-3">{contactState.success}</p>
              )}
              <button
                type="submit"
                disabled={contactState.loading}
                className="px-6 py-2.5 rounded-full bg-cobalt text-white text-sm font-medium hover:bg-cobalt-hover disabled:opacity-50"
              >
                {contactState.loading ? 'Sending…' : 'Send message'}
              </button>
            </form>
          )}
        </div>
      </section>

      <Footer settings={settings} />

      {/* Project Modal */}
      {selectedProject && (
        <div className="fixed inset-0 z-50 bg-ink/35 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setSelectedProject(null)}>
          <div className="bg-white rounded-3xl shadow-float max-w-lg w-full p-7 relative" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              onClick={() => setSelectedProject(null)}
              className="absolute top-5 right-5 p-1.5 rounded-full text-ink-muted hover:bg-paper-warm hover:text-ink"
              aria-label="Close"
            >
              <X className="w-4 h-4" />
            </button>
            <span className="text-xs font-medium text-cobalt">
              {Number(selectedProject.is_sample_demo) === 1 ? 'Sample / demo entry' : 'Project'}
            </span>
            <h3 className="font-display text-2xl font-semibold text-ink mt-1 pr-8">{selectedProject.title}</h3>
            <p className="text-sm text-ink-soft mt-3 leading-relaxed">{selectedProject.description}</p>
            {selectedProject.details && (
              <p className="text-sm text-ink-muted mt-3 pt-3 border-t border-paper-rule leading-relaxed">{selectedProject.details}</p>
            )}
            {selectedProject.project_url && (
              <a
                href={selectedProject.project_url}
                target="_blank"
                rel="noreferrer"
                className="mt-5 inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-cobalt text-white text-sm font-medium"
              >
                Visit project <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
