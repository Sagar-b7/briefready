import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  ArrowRight,
  Check,
  CheckCheck,
  ChevronDown,
  Copy,
  Download,
  FileText,
  GitBranch,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  analyseRequest,
  exportPublicSrs,
  readiness,
  fetchSamples,
  regenerateUml,
  verifyDraft,
} from '../api.js';
import { formatFullBriefText } from '../utils/formatters.js';
import VoiceInputButton from '../components/VoiceInputButton.jsx';
import UmlDiagramViewer from '../components/UmlDiagramViewer.jsx';

function copyText(text) {
  if (navigator.clipboard && window.isSecureContext) {
    return navigator.clipboard.writeText(text);
  }
  const ta = document.createElement('textarea');
  ta.value = text;
  document.body.appendChild(ta);
  ta.select();
  const ok = document.execCommand('copy');
  document.body.removeChild(ta);
  if (!ok) return Promise.reject(new Error('Clipboard unavailable'));
  return Promise.resolve();
}

function classifyReqType(item) {
  const txt = `${item.statement || ''} ${item.slot || ''}`.toLowerCase();
  if (item.requirement_type === 'non_functional' || /mobile|phone|fast|speed|performance|secure|security|accessible|seo|responsive|load/.test(txt)) {
    return 'non_functional';
  }
  if (item.requirement_type === 'constraint' || item.slot === 'deadline' || item.slot === 'content' || item.slot === 'budget_hosting' || item.slot === 'definition_of_done') {
    return 'constraint';
  }
  return 'functional';
}

export default function TryBriefReadyPage() {
  const location = useLocation();
  const active = useRef(null);
  const [waiting, setWaiting] = useState(false);

  const [requestText, setRequestText] = useState(location.state?.initialPrompt || '');
  const [projectType, setProjectType] = useState('auto');
  const [samples, setSamples] = useState([]);
  const [engine, setEngine] = useState(null);
  const [brief, setBrief] = useState(null);
  const [devQuestions, setDevQuestions] = useState([]);
  const [questionCategories, setQuestionCategories] = useState([]);
  const [umlBundle, setUmlBundle] = useState(null);

  // Progressive disclosure toggles
  const [showOptions, setShowOptions] = useState(false);
  const [showSamples, setShowSamples] = useState(false);
  const [showSourceHighlighter, setShowSourceHighlighter] = useState(false);
  const [activeTab, setActiveTab] = useState('questions'); // questions | brief | checklist | srs | audit
  const [activeCategory, setActiveCategory] = useState('');
  const [expandedQuestionId, setExpandedQuestionId] = useState(null);
  const [briefFilter, setBriefFilter] = useState('confirmed'); // confirmed | unclear | missing | all
  const [editingItemId, setEditingItemId] = useState(null);
  const [srsSubTab, setSrsSubTab] = useState('uml'); // spec | uml
  const [showAddItem, setShowAddItem] = useState(false);

  const [newItemText, setNewItemText] = useState('');
  const [newItemStatus, setNewItemStatus] = useState('confirmed');
  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState('');
  const [umlRefreshing, setUmlRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [copiedMode, setCopiedMode] = useState('');

  useEffect(() => {
    fetchSamples().then((r) => setSamples(r.samples || [])).catch(() => {});
    readiness.check().then(r => setEngine(r?.engine || null));
    return () => active.current?.abort();
  }, []);

  const handleAnalyse = async (overrideText, overrideType) => {
    const text = (overrideText !== undefined ? overrideText : requestText).trim();
    const type = overrideType !== undefined ? overrideType : projectType;
    if (!text || active.current) return;
    const controller = new AbortController();
    active.current = controller;
    const { signal } = controller;
    const notice = setTimeout(() => setWaiting(true), 800);
    setProjectType(type);
    setLoading(true);
    setError('');
    try {
      const health = await readiness.wait(signal);
      signal.throwIfAborted();
      clearTimeout(notice);
      setWaiting(false);
      setEngine(health.engine || null);
      const result = await analyseRequest(text, type, signal);
      if (signal.aborted) return;
      setBrief(result);
      const qs = result.developerQuestions || [];
      const cats = result.questionCategories || [];
      setDevQuestions(qs);
      setQuestionCategories(cats);
      setUmlBundle(result.uml || null);
      setActiveCategory(cats[0] || '');
      setExpandedQuestionId(qs[0]?.id || null);
      setActiveTab('questions');
      setShowSamples(false);
      setShowOptions(false);
    } catch (err) {
      if (signal.aborted) return;
      if (!err.status) readiness.invalidate();
      setError(err instanceof TypeError
        ? 'Could not reach BriefReady. Check your connection and try again.'
        : err.message);
    } finally {
      clearTimeout(notice);
      active.current = null;
      if (!signal.aborted) {
        setWaiting(false);
        setLoading(false);
      }
    }
  };

  useEffect(() => {
    if (!location.state?.autoRun || !location.state.initialPrompt) return;
    const timer = setTimeout(() => handleAnalyse(location.state.initialPrompt, 'auto'), 0);
    return () => clearTimeout(timer);
  }, [location.state]);

  // Refresh UML diagrams live whenever user finishes answering questions
  const syncUmlFromAnswers = async (nextQuestions, nextItems) => {
    if (!brief) return;
    setUmlRefreshing(true);
    try {
      const updated = await regenerateUml({
        sourceText: brief.sourceText,
        items: nextItems || brief.items,
        developerQuestions: nextQuestions,
        projectType: brief.projectType || projectType,
      });
      setUmlBundle(updated);
    } catch {
      // ignore silently
    } finally {
      setUmlRefreshing(false);
    }
  };

  const applyAnswerToBrief = (qObj, selectedOptions, freeText) => {
    const combined = [...(selectedOptions || []), freeText?.trim()].filter(Boolean).join('; ');
    const nextQs = devQuestions.map((q) =>
      q.id === qObj.id
        ? { ...q, selectedOptions, answer: freeText, status: combined ? 'answered' : 'open' }
        : q,
    );
    setDevQuestions(nextQs);

    // Mirror answered discovery decision into brief items as Reply-backed confirmation
    if (brief) {
      const replyId = `reply-${qObj.id}`;
      const filtered = brief.items.filter((it) => it.id !== replyId);
      const nextItems = combined
        ? [
            ...filtered,
            {
              id: replyId,
              statement: `${qObj.settles || qObj.category}: ${combined}`,
              status: 'confirmed',
              quote: '',
              quoteVerified: false,
              slot: qObj.linkedSlot || 'features',
              requirement_type: qObj.category === 'Security & SEO' || qObj.category === 'Design & Content' ? 'non_functional' : qObj.category === 'Timeline & Budget' || qObj.category === 'Acceptance' ? 'constraint' : 'functional',
              important: Boolean(qObj.important),
              source: 'Reply',
              reason: '',
              flags: [],
            },
          ]
        : filtered;
      setBrief({ ...brief, items: nextItems });
      syncUmlFromAnswers(nextQs, nextItems);
    }
  };

  const toggleOption = (qObj, opt) => {
    const current = qObj.selectedOptions || [];
    const exists = current.includes(opt);
    const nextSelected = qObj.inputType === 'single_choice'
      ? (exists ? [] : [opt])
      : (exists ? current.filter((o) => o !== opt) : [...current, opt]);
    applyAnswerToBrief(qObj, nextSelected, qObj.answer || '');
  };

  const handleItemUpdate = async (itemId, patch) => {
    if (!brief) return;
    const updatedItems = brief.items.map((it) => (it.id === itemId ? { ...it, ...patch } : it));
    const next = { ...brief, items: updatedItems };
    setBrief(next);
    try {
      const verified = await verifyDraft(next);
      setBrief({ ...next, ...verified });
    } catch {
      // keep local edit
    }
  };

  const handleDeleteItem = (itemId) => {
    if (!brief) return;
    setBrief({ ...brief, items: brief.items.filter((i) => i.id !== itemId) });
  };

  const handleAddItem = () => {
    if (!brief || !newItemText.trim()) return;
    const created = {
      id: `manual-${Date.now()}`,
      statement: newItemText.trim(),
      status: newItemStatus,
      quote: '',
      quoteVerified: false,
      slot: 'features',
      important: true,
      source: 'Reply',
      flags: [],
    };
    setBrief({ ...brief, items: [...brief.items, created] });
    setNewItemText('');
    setShowAddItem(false);
  };

  // Build SRS rows dynamically from confirmed + answered brief items
  const srsLists = useMemo(() => {
    const confirmed = (brief?.items || []).filter((i) => i.status === 'confirmed');
    const fr = [];
    const nfr = [];
    const constraints = [];
    confirmed.forEach((it) => {
      const kind = classifyReqType(it);
      const entry = {
        statement: it.statement,
        evidence: it.quote ? `Quote: "${it.quote}"` : it.source || 'Client reply',
        status: 'Confirmed',
      };
      if (kind === 'non_functional') {
        nfr.push({ id: `NFR-${String(nfr.length + 1).padStart(3, '0')}`, ...entry });
      } else if (kind === 'constraint') {
        constraints.push({ id: `CON-${String(constraints.length + 1).padStart(3, '0')}`, ...entry });
      } else {
        fr.push({ id: `FR-${String(fr.length + 1).padStart(3, '0')}`, ...entry });
      }
    });
    return { fr, nfr, constraints };
  }, [brief]);

  const answeredCount = devQuestions.filter((q) => (q.selectedOptions?.length > 0) || q.answer?.trim()).length;
  const categoryQuestions = devQuestions.filter((q) => !activeCategory || q.category === activeCategory);
  const filteredItems = (brief?.items || []).filter((i) => briefFilter === 'all' || i.status === briefFilter);

  const handleExport = async (format) => {
    if (!brief) return;
    setExporting(format);
    setError('');
    try {
      const diagrams = umlBundle?.diagrams || [];
      let diagramImages = {};
      if (format === 'docx' && diagrams.length > 0) {
        const { renderAllDiagramsToPngMap } = await import('../utils/diagramExport.jsx');
        diagramImages = await renderAllDiagramsToPngMap(diagrams);
      }
      const projectName = `${brief.domain?.label || 'BriefReady Project'} Brief`;
      await exportPublicSrs(
        {
          format,
          projectName,
          domainLabel: brief.domain?.label || '',
          version: 1,
          summary: brief.summary,
          functionalRequirements: srsLists.fr,
          nonFunctionalRequirements: srsLists.nfr,
          constraints: srsLists.constraints,
          developerQuestions: devQuestions,
          umlDiagrams: diagrams,
          diagramImages,
        },
        `BriefReady-${(brief.domain?.id || 'project')}-SRS.${format}`,
      );
    } catch (err) {
      setError(err.message || 'Export failed.');
    } finally {
      setExporting('');
    }
  };

  const handleCopyAllQuestions = async () => {
    const lines = [
      `Developer Discovery Questions — ${brief?.domain?.label || 'Project'}`,
      '',
      ...devQuestions.map((q, idx) => {
        const ans = [...(q.selectedOptions || []), q.answer?.trim()].filter(Boolean).join('; ');
        return `${idx + 1}. [${q.category}] ${q.text}${ans ? `\n   Answer: ${ans}` : ''}`;
      }),
    ];
    await copyText(lines.join('\n'));
    setCopiedMode('questions');
    setTimeout(() => setCopiedMode(''), 1800);
  };

  // --- INITIAL CALM STATE (before any request is analysed) ---
  if (!brief) {
    return (
      <div className="max-w-[780px] mx-auto px-5 sm:px-8 py-16 sm:py-24">
        <div className="text-center space-y-3 mb-10">
          <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-ink">
            Paste your idea.
            <br />
            <span className="hero-highlight">We&rsquo;ll ask the rest.</span>
          </h1>
          <p className="text-base text-ink-soft max-w-xl mx-auto">
            Get every question a developer needs before building, plus your structured brief, FR/NFR specification, and 9 UML diagrams.
          </p>
        </div>

        <div className="surface-card p-5 sm:p-6 space-y-4">
          <textarea
            disabled={loading}
            rows={4}
            value={requestText}
            onChange={(e) => setRequestText(e.target.value)}
            placeholder='Example: "Build a modern website quickly for my restaurant"'
            className="w-full p-4 rounded-2xl border border-paper-rule bg-paper-warm/40 text-[15px] leading-relaxed text-ink placeholder:text-ink-faint focus:outline-none focus:bg-white focus:border-cobalt focus:ring-4 focus:ring-cobalt/10 resize-y"
          />

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowOptions((v) => !v)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-medium text-ink-soft bg-paper-warm hover:bg-paper-rule transition-colors"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                Options
              </button>
              <button
                type="button"
                onClick={() => setShowSamples((v) => !v)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-medium text-ink-soft bg-paper-warm hover:bg-paper-rule transition-colors"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Examples
              </button>
            </div>

            <button
              type="button"
              disabled={loading || !requestText.trim()}
              onClick={() => handleAnalyse()}
              className="px-6 py-2.5 rounded-full bg-cobalt text-white text-sm font-medium hover:bg-cobalt-hover disabled:opacity-40 transition-colors inline-flex items-center gap-2 shadow-sm"
            >
              {waiting ? 'Connecting…' : loading ? 'Analysing…' : error ? 'Try again' : 'Ask developer questions'}
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          {/* Revealed only when user clicks Options */}
          {showOptions && !loading && (
            <div className="pt-4 border-t border-paper-rule flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <label className="text-xs font-medium text-ink-muted">Project type</label>
                <select
                  value={projectType}
                  onChange={(e) => setProjectType(e.target.value)}
                  className="px-3 py-1.5 rounded-full text-xs border border-paper-deep bg-white focus:outline-none focus:border-cobalt"
                >
                  <option value="auto">Auto-detect</option>
                  <option value="shop">Store / E-commerce</option>
                  <option value="web">Web Project</option>
                  <option value="general">Core only</option>
                </select>
              </div>
              <VoiceInputButton
                onTranscript={(txt) => setRequestText((prev) => (prev ? `${prev} ${txt}` : txt))}
              />
            </div>
          )}

          {/* Revealed only when user clicks Examples */}
          {showSamples && !loading && (
            <div className="pt-4 border-t border-paper-rule flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  const p = 'Build a modern website quickly for my restaurant.';
                  setRequestText(p);
                  handleAnalyse(p, 'auto');
                }}
                className="px-3.5 py-1.5 rounded-full text-xs font-medium bg-terra-bg text-terra border border-terra-border hover:bg-terra hover:text-white transition-colors"
              >
                Restaurant website
              </button>
              {samples.slice(0, 5).map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => {
                    setRequestText(s.text);
                    handleAnalyse(s.text, s.projectType || 'auto');
                  }}
                  className="px-3.5 py-1.5 rounded-full text-xs font-medium bg-paper-warm text-ink-soft border border-paper-rule hover:border-cobalt hover:text-cobalt transition-colors"
                >
                  {s.label}
                </button>
              ))}
            </div>
          )}

          {waiting && (
            <div role="status" className="flex items-center gap-3 rounded-xl bg-blue-50 p-4 text-sm text-ink">
              <span aria-hidden="true" className="h-5 w-5 shrink-0 rounded-full border-2 border-cobalt border-t-transparent motion-safe:animate-spin" />
              <div>
                <strong>Preparing your workspace…</strong>
                <p>Connecting to the server can take about a minute. Your analysis will start automatically.</p>
              </div>
            </div>
          )}
          {error && (
            <div role="alert" className="p-3 rounded-xl bg-missing-bg border border-missing-border text-xs text-missing">
              {error}
            </div>
          )}
        </div>

        <p className="text-center text-xs text-ink-faint mt-6">
          {engine?.mode === 'live-llm' ? `Connected to ${engine.provider}` : 'Runs locally with deterministic verification'} &bull;{' '}
          <Link to="/register" className="underline hover:text-ink">
            Create an account
          </Link>{' '}
          to save projects with clients
        </p>
      </div>
    );
  }

  // --- ANALYSED WORKSPACE (clean progressive-disclosure single-focus tabs) ---
  return (
    <div className="max-w-[1160px] mx-auto px-5 sm:px-8 py-8 space-y-6">
      {/* Compact Top Summary Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-paper-rule">
        <div className="space-y-1">
          <div className="flex items-center flex-wrap gap-2">
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-cobalt-bg text-cobalt">
              {brief.domain?.label || 'Custom Web Project'}
            </span>
            <span className="text-[13.5px] text-ink-muted">
              {answeredCount} of {devQuestions.length} questions answered
            </span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-ink">
            Project Discovery &amp; Blueprint
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setShowSourceHighlighter((v) => !v)}
            className="px-3.5 py-2 rounded-full text-xs font-medium border border-paper-rule bg-white text-ink-soft hover:border-ink hover:text-ink transition-colors"
          >
            {showSourceHighlighter ? 'Hide request' : 'View original'}
          </button>
          <button
            type="button"
            onClick={() => {
              setBrief(null);
              setDevQuestions([]);
              setUmlBundle(null);
              setError('');
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-medium border border-paper-rule bg-white text-ink-soft hover:border-ink hover:text-ink transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" /> New prompt
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('srs')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold bg-cobalt text-white hover:bg-cobalt-hover transition-colors"
          >
            <Download className="w-3.5 h-3.5" /> SRS &amp; UML
          </button>
        </div>
      </div>

      {/* Collapsible Original Request */}
      {showSourceHighlighter && (
        <div className="p-5 rounded-2xl bg-paper-warm border border-paper-rule text-sm text-ink leading-relaxed">
          <div className="text-xs font-semibold text-ink-muted uppercase tracking-wider mb-1.5">
            Original message (preserved verbatim)
          </div>
          &ldquo;{brief.sourceText}&rdquo;
          {brief.unusedSentences?.length > 0 && (
            <div className="mt-3 text-xs text-missing">
              Unquoted sentence(s):{' '}
              {brief.unusedSentences.map((s) => (
                <span key={s.id} className="unused-sentence-stripe mr-2">&ldquo;{s.text}&rdquo;</span>
              ))}
            </div>
          )}
        </div>
      )}

      {error && (
        <div className="p-3.5 rounded-xl bg-missing-bg border border-missing-border text-xs text-missing">
          {error}
        </div>
      )}

      {/* Clean Single-Row Primary Pill Navigation */}
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-1.5 p-1 rounded-full bg-paper-warm border border-paper-rule overflow-x-auto">
          {[
            { id: 'questions', label: `Questions (${answeredCount}/${devQuestions.length})` },
            { id: 'brief', label: 'Brief' },
            { id: 'checklist', label: 'Checklist' },
            { id: 'srs', label: 'SRS & UML (9)' },
            { id: 'audit', label: 'Audit' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`pill-tab ${activeTab === t.id ? 'pill-tab-active' : ''}`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Slim progress pill */}
        <div className="hidden sm:flex items-center gap-2.5 text-[13.5px] text-ink-muted">
          <div className="w-28 h-2 rounded-full bg-paper-warm overflow-hidden border border-paper-rule">
            <div
              className="h-full rounded-full bg-cobalt transition-all duration-300"
              style={{ width: `${devQuestions.length ? Math.round((answeredCount / devQuestions.length) * 100) : 0}%` }}
            />
          </div>
          <span className="font-medium text-ink">
            {devQuestions.length ? Math.round((answeredCount / devQuestions.length) * 100) : 0}% clarified
          </span>
        </div>
      </div>

      {/* ================= TAB 1: DEVELOPER DISCOVERY QUESTIONS ================= */}
      {activeTab === 'questions' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            {/* Category filter pills — ONLY selected category questions render */}
            <div className="flex flex-wrap gap-1.5">
              {questionCategories.map((cat) => {
                const total = devQuestions.filter((q) => q.category === cat).length;
                const done = devQuestions.filter((q) => q.category === cat && (q.selectedOptions?.length > 0 || q.answer?.trim())).length;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => {
                      setActiveCategory(cat);
                      const first = devQuestions.find((q) => q.category === cat);
                      setExpandedQuestionId(first?.id || null);
                    }}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors border ${
                      activeCategory === cat
                        ? 'bg-cobalt text-white border-cobalt'
                        : done === total && total > 0
                          ? 'bg-confirmed-bg text-confirmed border-confirmed-border'
                          : 'bg-white text-ink-soft border-paper-rule hover:border-ink'
                    }`}
                  >
                    {cat} <span className="opacity-75 ml-1">{done}/{total}</span>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={handleCopyAllQuestions}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium border border-paper-rule bg-white text-ink-soft hover:text-ink"
            >
              {copiedMode === 'questions' ? <CheckCheck className="w-3.5 h-3.5 text-confirmed" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedMode === 'questions' ? 'Copied all' : 'Copy all Q&A'}
            </button>
          </div>

          <div className="space-y-3">
            {categoryQuestions.map((q) => {
              const isOpen = expandedQuestionId === q.id;
              const isAnswered = (q.selectedOptions?.length > 0) || Boolean(q.answer?.trim());
              const summaryAnswer = [...(q.selectedOptions || []), q.answer?.trim()].filter(Boolean).join(', ');
              return (
                <div
                  key={q.id}
                  className={`rounded-2xl border bg-white transition-all ${
                    isOpen ? 'border-cobalt shadow-soft' : isAnswered ? 'border-confirmed-border' : 'border-paper-rule hover:border-paper-deep'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setExpandedQuestionId(isOpen ? null : q.id)}
                    className="w-full px-5 py-4 flex items-start justify-between gap-4 text-left"
                  >
                    <div className="space-y-1 flex-1 min-w-0">
                      <div className="flex items-center flex-wrap gap-2">
                        {isAnswered && (
                          <span className="status-pill-confirmed">
                            <Check className="w-3 h-3" /> Answered
                          </span>
                        )}
                        {!isAnswered && q.important && (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[13px] font-medium bg-terra-bg text-terra">
                            Key decision
                          </span>
                        )}
                      </div>
                      <div className="font-display font-semibold text-[15px] text-ink">{q.text}</div>
                      {!isOpen && isAnswered && (
                        <div className="text-xs text-confirmed truncate">{summaryAnswer}</div>
                      )}
                    </div>
                    <ChevronDown className={`w-4 h-4 text-ink-muted shrink-0 mt-1 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                  </button>

                  {isOpen && (
                    <div className="px-5 pb-5 pt-1 space-y-4 border-t border-paper-rule/70">
                      <p className="text-[13.5px] text-ink-muted">
                        <strong className="text-ink-soft">Why developers ask this:</strong> {q.whyDevAsks}
                      </p>

                      {q.options?.length > 0 && (
                        <div className="flex flex-wrap gap-2">
                          {q.options.map((opt) => {
                            const selected = (q.selectedOptions || []).includes(opt);
                            return (
                              <button
                                key={opt}
                                type="button"
                                onClick={() => toggleOption(q, opt)}
                                className={`px-3.5 py-2 rounded-full text-xs font-medium border transition-colors ${
                                  selected
                                    ? 'bg-cobalt text-white border-cobalt'
                                    : 'bg-paper-warm text-ink-soft border-paper-rule hover:border-cobalt hover:text-cobalt'
                                }`}
                              >
                                {selected && <Check className="w-3 h-3 inline mr-1 -mt-0.5" />}
                                {opt}
                              </button>
                            );
                          })}
                        </div>
                      )}

                      <input
                        type="text"
                        value={q.answer || ''}
                        onChange={(e) => applyAnswerToBrief(q, q.selectedOptions || [], e.target.value)}
                        placeholder="Add custom details, reference URLs, dates, or specific notes…"
                        className="w-full px-4 py-2.5 rounded-xl border border-paper-deep text-sm text-ink placeholder:text-ink-faint focus:outline-none focus:border-cobalt focus:ring-2 focus:ring-cobalt/10"
                      />
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Next category helper */}
          {(() => {
            const idx = questionCategories.indexOf(activeCategory);
            const nextCat = idx >= 0 && idx < questionCategories.length - 1 ? questionCategories[idx + 1] : null;
            return (
              <div className="flex items-center justify-end gap-3 pt-2">
                {nextCat ? (
                  <button
                    type="button"
                    onClick={() => {
                      setActiveCategory(nextCat);
                      const first = devQuestions.find((q) => q.category === nextCat);
                      setExpandedQuestionId(first?.id || null);
                    }}
                    className="px-5 py-2.5 rounded-full bg-ink text-white text-xs font-medium hover:bg-cobalt transition-colors inline-flex items-center gap-1.5"
                  >
                    Next: {nextCat} <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setActiveTab('srs')}
                    className="px-5 py-2.5 rounded-full bg-cobalt text-white text-xs font-semibold hover:bg-cobalt-hover transition-colors inline-flex items-center gap-1.5"
                  >
                    Review SRS &amp; UML Diagrams <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            );
          })()}
        </div>
      )}

      {/* ================= TAB 2: BRIEF & REQUIREMENTS ================= */}
      {activeTab === 'brief' && (
        <div className="space-y-5">
          <div className="surface-card p-5 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-ink-muted uppercase tracking-wider">Summary</span>
              <button type="button" className="inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold bg-cobalt text-white"
                onClick={async () => {
                  try {
                    await copyText(formatFullBriefText(brief));
                    setCopiedMode('brief');
                    setTimeout(() => setCopiedMode(''), 1800);
                  } catch {
                    setCopiedMode('blocked');
                  }
                }}>
                <Copy className="w-4 h-4" />
                {copiedMode === 'brief' ? 'Brief copied' : copiedMode === 'blocked' ? 'Allow clipboard and retry' : 'Copy brief'}
              </button>
            </div>
            <textarea
              rows={2}
              value={brief.summary}
              onChange={(e) => setBrief({ ...brief, summary: e.target.value })}
              className="w-full text-[15px] text-ink leading-relaxed bg-transparent border border-transparent hover:border-paper-rule focus:border-cobalt focus:outline-none rounded-lg p-1 -ml-1 resize-none"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5">
              {[
                { id: 'confirmed', label: 'Confirmed', count: brief.items.filter((i) => i.status === 'confirmed').length },
                { id: 'unclear', label: 'Unclear', count: brief.items.filter((i) => i.status === 'unclear').length },
                { id: 'missing', label: 'Missing', count: brief.items.filter((i) => i.status === 'missing').length },
                { id: 'all', label: 'All', count: brief.items.length },
              ].map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setBriefFilter(f.id)}
                  className={`pill-tab ${briefFilter === f.id ? 'pill-tab-active' : 'bg-white border border-paper-rule'}`}
                >
                  {f.label} <span className="opacity-70">{f.count}</span>
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setShowAddItem((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium border border-paper-rule bg-white text-ink hover:border-ink"
            >
              <Plus className="w-3.5 h-3.5" /> Add item
            </button>
          </div>

          {showAddItem && (
            <div className="surface-card p-4 flex flex-col sm:flex-row gap-2">
              <input
                value={newItemText}
                onChange={(e) => setNewItemText(e.target.value)}
                placeholder="Write a requirement or open decision…"
                className="flex-1 px-4 py-2 rounded-full border border-paper-deep text-sm focus:outline-none focus:border-cobalt"
              />
              <select
                value={newItemStatus}
                onChange={(e) => setNewItemStatus(e.target.value)}
                className="px-3 py-2 rounded-full text-xs border border-paper-deep bg-white"
              >
                <option value="confirmed">Confirmed</option>
                <option value="unclear">Unclear</option>
                <option value="missing">Missing</option>
              </select>
              <button
                type="button"
                onClick={handleAddItem}
                className="px-5 py-2 rounded-full bg-ink text-white text-xs font-medium"
              >
                Add
              </button>
            </div>
          )}

          <div className="space-y-2.5">
            {filteredItems.length === 0 ? (
              <div className="surface-card p-8 text-center text-sm text-ink-muted">
                No items in this category yet.
              </div>
            ) : (
              filteredItems.map((item) => {
                const isEditing = editingItemId === item.id;
                const badgeClass =
                  item.status === 'confirmed'
                    ? 'bg-confirmed-bg text-confirmed'
                    : item.status === 'unclear'
                      ? 'bg-unclear-bg text-unclear'
                      : 'bg-missing-bg text-missing';
                return (
                  <div key={item.id} className="surface-card p-4 space-y-2.5">
                    <div className="flex items-start justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => setEditingItemId(isEditing ? null : item.id)}
                        className="text-left flex-1 min-w-0 space-y-1"
                      >
                        <div className="flex items-center gap-2">
                          <span className={`px-2.5 py-0.5 rounded-full text-[13px] font-semibold capitalize ${badgeClass}`}>
                            {item.status}
                          </span>
                          <span className="text-[13px] text-ink-faint">{item.source || 'Request'}</span>
                        </div>
                        <div className="text-sm font-medium text-ink">{item.statement}</div>
                        {item.quote && (
                          <div className="text-[13.5px] text-ink-muted">Quote: &ldquo;{item.quote}&rdquo;</div>
                        )}
                        {item.reason && !item.quote && (
                          <div className="text-[13.5px] text-ink-muted">{item.reason}</div>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingItemId(isEditing ? null : item.id)}
                        className="text-xs font-medium text-cobalt hover:underline shrink-0"
                      >
                        {isEditing ? 'Done' : 'Edit'}
                      </button>
                    </div>

                    {/* Controls revealed ONLY when editing */}
                    {isEditing && (
                      <div className="pt-3 border-t border-paper-rule flex flex-col sm:flex-row gap-2">
                        <input
                          value={item.statement}
                          onChange={(e) => handleItemUpdate(item.id, { statement: e.target.value })}
                          className="flex-1 px-3 py-1.5 rounded-lg border border-paper-deep text-sm"
                        />
                        <select
                          value={item.status}
                          onChange={(e) => handleItemUpdate(item.id, { status: e.target.value })}
                          className="px-3 py-1.5 rounded-lg border border-paper-deep text-xs bg-white"
                        >
                          <option value="confirmed">Confirmed</option>
                          <option value="unclear">Unclear</option>
                          <option value="missing">Missing</option>
                          <option value="excluded">Excluded</option>
                        </select>
                        <button
                          type="button"
                          onClick={() => handleDeleteItem(item.id)}
                          className="p-2 rounded-lg text-missing hover:bg-missing-bg"
                          aria-label="Delete item"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* ================= TAB 3: CHECKLIST ================= */}
      {activeTab === 'checklist' && (
        <div className="space-y-3">
          {brief.deliverables.length === 0 ? (
            <div className="surface-card p-8 text-center text-sm text-ink-muted">
              Answer questions or confirm requirements to populate the deliverables checklist.
            </div>
          ) : (
            brief.deliverables.map((del) => (
              <label key={del.id} className="surface-card p-4 flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(del.checked)}
                  onChange={() =>
                    setBrief({
                      ...brief,
                      deliverables: brief.deliverables.map((d) =>
                        d.id === del.id ? { ...d, checked: !d.checked } : d,
                      ),
                    })
                  }
                  className="mt-1 accent-cobalt"
                />
                <div>
                  <div className={`text-sm font-semibold ${del.checked ? 'line-through text-ink-faint' : 'text-ink'}`}>
                    {del.title}
                  </div>
                  <div className="text-[13.5px] text-ink-muted mt-0.5">{del.proposedDoD}</div>
                </div>
              </label>
            ))
          )}
        </div>
      )}

      {/* ================= TAB 4: SRS & ALL 9 UML DIAGRAMS ================= */}
      {activeTab === 'srs' && (
        <div className="space-y-6">
          {/* Export bar */}
          <div className="surface-card p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1">
              <h2 className="font-display text-lg font-semibold text-ink">
                Full SRS &amp; UML Package
              </h2>
              <p className="text-[13.5px] text-ink-muted">
                {srsLists.fr.length} FR &bull; {srsLists.nfr.length} NFR &bull; {answeredCount} Q&amp;A decisions &bull; {umlBundle?.diagrams?.length || 0} UML diagrams included in every export.
                {umlRefreshing && ' Updating diagrams…'}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={Boolean(exporting)}
                onClick={() => handleExport('pdf')}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold bg-cobalt text-white hover:bg-cobalt-hover disabled:opacity-50"
              >
                <Download className="w-3.5 h-3.5" /> {exporting === 'pdf' ? 'Building PDF…' : 'Export PDF'}
              </button>
              <button
                type="button"
                disabled={Boolean(exporting)}
                onClick={() => handleExport('docx')}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold bg-ink text-white hover:bg-cobalt disabled:opacity-50"
              >
                <Download className="w-3.5 h-3.5" /> {exporting === 'docx' ? 'Embedding UML…' : 'Export DOCX'}
              </button>
              <button
                type="button"
                disabled={Boolean(exporting)}
                onClick={() => handleExport('md')}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-medium border border-paper-deep bg-white text-ink hover:border-ink disabled:opacity-50"
              >
                <Download className="w-3.5 h-3.5" /> Markdown (.md)
              </button>
            </div>
          </div>

          {/* Sub-toggle: UML vs FR/NFR */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSrsSubTab('uml')}
              className={`pill-tab ${srsSubTab === 'uml' ? 'pill-tab-active' : 'bg-paper-warm'}`}
            >
              <GitBranch className="w-3.5 h-3.5" /> UML Diagrams ({umlBundle?.diagrams?.length || 0})
            </button>
            <button
              type="button"
              onClick={() => setSrsSubTab('spec')}
              className={`pill-tab ${srsSubTab === 'spec' ? 'pill-tab-active' : 'bg-paper-warm'}`}
            >
              <FileText className="w-3.5 h-3.5" /> FR &amp; NFR Spec
            </button>
          </div>

          {srsSubTab === 'uml' && (
            <UmlDiagramViewer diagrams={umlBundle?.diagrams || []} />
          )}

          {srsSubTab === 'spec' && (
            <div className="space-y-5">
              <div className="surface-card p-6 space-y-3">
                <h3 className="font-display text-base font-semibold text-ink">1. Functional Requirements</h3>
                {srsLists.fr.length === 0 ? (
                  <p className="text-[13.5px] text-ink-muted">No confirmed functional requirements yet.</p>
                ) : (
                  <div className="divide-y divide-paper-rule">
                    {srsLists.fr.map((r) => (
                      <div key={r.id} className="py-2.5 flex items-start gap-3 text-sm">
                        <span className="font-mono text-xs font-semibold text-cobalt w-16 shrink-0 pt-0.5">{r.id}</span>
                        <div className="flex-1">
                          <div className="text-ink">{r.statement}</div>
                          <div className="text-[13.5px] text-ink-muted mt-0.5">{r.evidence}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="surface-card p-6 space-y-3">
                <h3 className="font-display text-base font-semibold text-ink">2. Non-Functional Requirements</h3>
                {srsLists.nfr.length === 0 ? (
                  <p className="text-[13.5px] text-ink-muted">Answer Design, Security, or SEO questions to populate NFRs.</p>
                ) : (
                  <div className="divide-y divide-paper-rule">
                    {srsLists.nfr.map((r) => (
                      <div key={r.id} className="py-2.5 flex items-start gap-3 text-sm">
                        <span className="font-mono text-xs font-semibold text-cobalt w-16 shrink-0 pt-0.5">{r.id}</span>
                        <div className="flex-1">
                          <div className="text-ink">{r.statement}</div>
                          <div className="text-[13.5px] text-ink-muted mt-0.5">{r.evidence}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {srsLists.constraints.length > 0 && (
                <div className="surface-card p-6 space-y-3">
                  <h3 className="font-display text-base font-semibold text-ink">3. Constraints &amp; Acceptance</h3>
                  <div className="divide-y divide-paper-rule">
                    {srsLists.constraints.map((r) => (
                      <div key={r.id} className="py-2.5 flex items-start gap-3 text-sm">
                        <span className="font-mono text-xs font-semibold text-terra w-16 shrink-0 pt-0.5">{r.id}</span>
                        <div className="text-ink">{r.statement}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* ================= TAB 5: HONESTY AUDIT ================= */}
      {activeTab === 'audit' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { label: 'Proposed', val: brief.audit?.rawProposedCount || 0 },
              { label: 'Downgraded quotes', val: brief.audit?.downgradedQuoteFailures || 0 },
              { label: 'Missing slots caught', val: brief.audit?.missingSlotsAdded || 0 },
              { label: 'Unquoted sentences', val: brief.audit?.unusedSentencesCount || 0 },
            ].map((m) => (
              <div key={m.label} className="surface-card p-4">
                <div className="text-[13.5px] text-ink-muted">{m.label}</div>
                <div className="font-display text-3xl font-bold text-ink mt-1">{m.val}</div>
              </div>
            ))}
          </div>

          {brief.contradictions?.length > 0 && (
            <div className="p-4 rounded-2xl bg-missing-bg border border-missing-border text-sm space-y-1">
              <div className="font-semibold text-missing text-xs uppercase tracking-wider">Potential Contradictions</div>
              {brief.contradictions.map((c, idx) => (
                <div key={idx} className="text-ink-soft"><strong>{c.summary}</strong> &mdash; {c.impact}</div>
              ))}
            </div>
          )}

          {brief.risks?.length > 0 && (
            <div className="p-4 rounded-2xl bg-unclear-bg border border-unclear-border text-sm space-y-1">
              <div className="font-semibold text-unclear text-xs uppercase tracking-wider">Project Risks</div>
              {brief.risks.map((r, idx) => (
                <div key={idx} className="text-ink-soft"><strong>{r.area} ({r.level}):</strong> {r.detail}</div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
