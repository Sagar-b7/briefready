import React, { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Check,
  AlertTriangle,
  HelpCircle,
  Copy,
  Download,
  RefreshCw,
  Plus,
  Trash2,
  ShieldCheck,
  FileText,
} from 'lucide-react';
import {
  addQuestion,
  addRequirement,
  confirmAllRequirements,
  deleteRequirement,
  downloadSrsExport,
  generateProjectSrs,
  getProjectDetail,
  reanalyseProject,
  saveProjectBrief,
  saveProjectSrs,
  submitQuestionResponse,
  updateDeliverable,
  updateRequirement,
} from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';
import UmlDiagramViewer from '../components/UmlDiagramViewer.jsx';

const TraceabilityMap3D = lazy(() => import('../components/three/TraceabilityMap3D.jsx'));

export default function ProjectWorkspacePage() {
  const { id } = useParams();
  const { user } = useAuth();
  const isDev = user?.role === 'developer';

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [tab, setTab] = useState('requirements'); // request | requirements | questions | brief | checklist | traceability | srs | history
  const [activeReqId, setActiveReqId] = useState(null);
  const [traceMode, setTraceMode] = useState('3d'); // 3d | 2d

  // Local editors
  const [briefText, setBriefText] = useState('');
  const [replyDrafts, setReplyDrafts] = useState({});
  const [newQuestion, setNewQuestion] = useState('');
  const [newReq, setNewReq] = useState({ requirement_description: '', classification: 'unclear', requirement_type: 'functional', priority: 'Must' });
  const [srsDraft, setSrsDraft] = useState({ functional_requirements: [], non_functional_requirements: [] });
  const [srsSubTab, setSrsSubTab] = useState('spec'); // spec | uml
  const [justStampedId, setJustStampedId] = useState(null);

  const load = async () => {
    try {
      const res = await getProjectDetail(id);
      setData(res);
      setBriefText(res.latestBrief?.content || '');
      if (res.latestSrs) {
        setSrsDraft({
          functional_requirements: res.latestSrs.functional_requirements || [],
          non_functional_requirements: res.latestSrs.non_functional_requirements || [],
        });
      }
      setError('');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [id]);

  const toast = (msg) => {
    setNotice(msg);
    setTimeout(() => setNotice(''), 2500);
  };

  const handleReqPatch = async (reqId, patch) => {
    try {
      await updateRequirement(id, reqId, patch);
      if (patch.confirmation_status === 'customer_confirmed') {
        setJustStampedId(reqId);
        setTimeout(() => setJustStampedId(null), 900);
      }
      toast('Requirement saved.');
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleConfirmAll = async () => {
    setError('');
    try {
      await confirmAllRequirements(id);
      toast('All important requirements confirmed!');
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleAnswer = async (qId) => {
    const text = (replyDrafts[qId] || '').trim();
    if (!text) return;
    try {
      await submitQuestionResponse(id, qId, text);
      setReplyDrafts((prev) => ({ ...prev, [qId]: '' }));
      toast('Response recorded.');
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleGenerateSrs = async () => {
    setError('');
    try {
      await generateProjectSrs(id);
      toast('SRS generated (Functional & Non-Functional Requirements only).');
      setTab('srs');
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleSaveSrs = async () => {
    if (!data?.latestSrs) return;
    try {
      await saveProjectSrs(id, data.latestSrs.id, srsDraft);
      toast('SRS changes saved.');
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  const highlightedRequest = useMemo(() => {
    if (!data?.project?.original_request) return [];
    const text = data.project.original_request;
    const chars = Array.from(text).map((ch) => ({ ch, type: 'plain' }));
    for (const r of data.requirements || []) {
      if (!r.original_evidence || !r.quote_verified) continue;
      const esc = r.original_evidence.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+');
      try {
        const m = new RegExp(esc, 'i').exec(text);
        if (!m) continue;
        for (let i = m.index; i < Math.min(m.index + m[0].length, chars.length); i += 1) {
          chars[i].type = r.id === activeReqId ? 'active' : r.classification === 'confirmed' ? 'confirmed' : 'unclear';
        }
      } catch {
        // ignore
      }
    }
    const groups = [];
    for (const c of chars) {
      const prev = groups[groups.length - 1];
      if (prev && prev.type === c.type) prev.text += c.ch;
      else groups.push({ text: c.ch, type: c.type });
    }
    return groups;
  }, [data, activeReqId]);

  if (loading) {
    return <div className="max-w-[1360px] mx-auto px-4 py-14 text-center font-mono text-sm text-ink-muted">Loading project dossier…</div>;
  }

  if (!data) {
    return (
      <div className="max-w-xl mx-auto px-4 py-14">
        <div className="paper-panel p-6 text-center space-y-3">
          <div className="text-missing font-mono text-sm">{error || 'Project unavailable.'}</div>
          <Link to={isDev ? '/developer' : '/dashboard'} className="text-cobalt underline text-sm">
            ← Return to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  const { project, requirements, questions, deliverables, latestSrs, liveUml, srsDocuments, readiness, history } = data;
  const activeUmlDiagrams = (latestSrs?.uml_diagrams?.length ? latestSrs.uml_diagrams : liveUml?.diagrams) || [];
  const confirmed = requirements.filter((r) => r.classification === 'confirmed');
  const unclear = requirements.filter((r) => r.classification === 'unclear');
  const missing = requirements.filter((r) => r.classification === 'missing');

  return (
    <div className="max-w-[1360px] mx-auto px-4 sm:px-8 py-8 space-y-5">
      {/* Top Bar */}
      <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 border-b border-paper-rule pb-5">
        <div>
          <Link
            to={isDev ? '/developer' : '/dashboard'}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-muted hover:text-ink mb-2"
          >
            <ArrowLeft className="w-4 h-4" /> Back to {isDev ? 'Developer Desk' : 'My Workspace'}
          </Link>
          <div className="flex items-center flex-wrap gap-2.5">
            <span className="font-mono text-sm font-semibold text-cobalt bg-cobalt-bg border border-cobalt-border px-2.5 py-1 rounded-md">
              {project.project_code}
            </span>
            <span className="text-xs font-semibold uppercase tracking-wider px-2.5 py-1 rounded-md border border-paper-deep bg-paper-warm text-ink-soft">
              {project.current_status.replace(/_/g, ' ')}
            </span>
            {project.customer_confirmed_all && (
              <span className="status-pill-confirmed"><Check className="w-3.5 h-3.5" /> Client Confirmed</span>
            )}
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-ink mt-2">{project.project_name}</h1>
          <div className="text-sm text-ink-muted mt-1.5">
            Customer: <span className="text-ink-soft font-medium">{project.customer_name}</span> ({project.customer_email}) &bull; Engine: {project.analysis_engine || 'Local Demo'}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={async () => {
              await reanalyseProject(id);
              toast('Re-analysed original request.');
              load();
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium rounded-full border border-paper-deep bg-white text-ink hover:border-ink transition-colors"
          >
            <RefreshCw className="w-4 h-4" /> Re-analyse
          </button>
          {!isDev && !project.customer_confirmed_all && (
            <button
              type="button"
              onClick={handleConfirmAll}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 text-sm font-semibold rounded-full bg-confirmed text-white hover:opacity-90 transition-opacity"
            >
              <ShieldCheck className="w-4 h-4" /> Confirm All Requirements
            </button>
          )}
          {isDev && (
            <button
              type="button"
              onClick={handleGenerateSrs}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 text-sm font-semibold rounded-full bg-cobalt text-white hover:bg-cobalt-hover transition-colors"
            >
              <FileText className="w-4 h-4" /> Generate SRS
            </button>
          )}
        </div>
      </div>

      {/* Outdated SRS warning */}
      {project.current_status === 'srs_outdated' && (
        <div className="p-4 rounded-xl bg-missing-bg border border-missing-border text-sm text-missing font-medium">
          Warning: A requirement changed after the previous SRS was generated. The existing SRS version is preserved as outdated — please reconfirm requirements and generate a new SRS version.
        </div>
      )}

      {notice && (
        <div className="p-3.5 rounded-xl bg-confirmed-bg border border-confirmed-border text-sm font-medium text-confirmed">
          {notice}
        </div>
      )}
      {error && (
        <div className="p-3.5 rounded-xl bg-missing-bg border border-missing-border text-sm font-medium text-missing">
          {error}
        </div>
      )}

      {/* Real-data SRS Readiness Progress Ruler */}
      <div className="surface-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex-1">
          <div className="flex items-center justify-between gap-3 flex-wrap text-sm mb-2">
            <span className="font-semibold text-ink-soft uppercase tracking-wide text-xs">SRS Readiness Ruler</span>
            <span className="font-semibold text-ink">
              {project.completeness_score || 0}% complete &bull; {confirmed.length} Confirmed &bull; {unclear.length} Unclear &bull; {missing.length} Missing
            </span>
          </div>
          <div className="h-3 rounded-full bg-paper-warm border border-paper-rule overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-300 ${readiness.ready ? 'bg-confirmed' : 'bg-cobalt'}`}
              style={{ width: `${project.completeness_score || 0}%` }}
            />
          </div>
        </div>
        <div className="text-sm font-semibold shrink-0">
          {readiness.ready ? (
            <span className="text-confirmed">Ready for SRS</span>
          ) : (
            <span className="text-missing">{readiness.blockers.length} blocker(s) remaining</span>
          )}
        </div>
      </div>

      {/* Pill Navigation Tabs */}
      <div className="flex items-center gap-1.5 p-1 rounded-full bg-paper-warm border border-paper-rule overflow-x-auto w-fit max-w-full">
        {[
          { id: 'request', label: 'Request' },
          { id: 'requirements', label: `Requirements (${requirements.length})` },
          { id: 'questions', label: `Questions (${questions.length})` },
          { id: 'brief', label: 'Brief' },
          { id: 'checklist', label: `Checklist (${deliverables.length})` },
          { id: 'traceability', label: 'Traceability' },
          { id: 'srs', label: `SRS & UML${latestSrs ? ` v${latestSrs.version}` : ''}` },
          { id: 'history', label: 'History' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`pill-tab ${tab === t.id ? 'pill-tab-active' : ''}`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Tab Content Panel */}
      <div className="surface-card p-5 sm:p-7">
        {/* REQUEST */}
        {tab === 'request' && (
          <div className="space-y-4">
            <div className="text-sm font-medium uppercase tracking-wider text-ink-muted">
              Original Request (Preserved Verbatim in MySQL)
            </div>
            <div className="font-serif text-lg leading-[1.85] text-ink bg-paper/60 border border-paper-rule p-5 whitespace-pre-wrap">
              {highlightedRequest.map((seg, i) =>
                seg.type === 'active' ? (
                  <mark key={i} className="highlighter-active text-ink">{seg.text}</mark>
                ) : seg.type === 'confirmed' ? (
                  <mark key={i} className="highlighter-green text-ink">{seg.text}</mark>
                ) : seg.type === 'unclear' ? (
                  <mark key={i} className="highlighter-amber text-ink">{seg.text}</mark>
                ) : (
                  <span key={i}>{seg.text}</span>
                ),
              )}
            </div>
            {project.potential_contradictions?.length > 0 && (
              <div className="p-3.5 bg-missing-bg border border-missing-border text-xs">
                <div className="font-mono uppercase text-missing font-semibold mb-1">Potential Contradictions</div>
                {project.potential_contradictions.map((c, i) => (
                  <div key={i}>&bull; <strong>{c.summary}</strong> {c.impact}</div>
                ))}
              </div>
            )}
            {project.unsupported_assumptions?.length > 0 && (
              <div className="p-3.5 bg-cobalt-bg border border-cobalt-border text-xs">
                <div className="font-mono uppercase text-cobalt font-semibold mb-1">Blocked AI Assumptions</div>
                {project.unsupported_assumptions.map((a, i) => (
                  <div key={i}>&bull; {a}</div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* REQUIREMENTS */}
        {tab === 'requirements' && (
          <div className="space-y-5">
            {requirements.map((r) => {
              const borderClass =
                r.classification === 'confirmed'
                  ? 'border-l-confirmed bg-confirmed-bg/20'
                  : r.classification === 'unclear'
                    ? 'border-l-unclear bg-unclear-bg/25'
                    : r.classification === 'missing'
                      ? 'border-l-missing bg-missing-bg/25'
                      : 'border-l-paper-deep bg-paper/40';
              return (
                <div
                  key={r.id}
                  onMouseEnter={() => setActiveReqId(r.id)}
                  onMouseLeave={() => setActiveReqId(null)}
                  className={`border border-paper-rule border-l-4 ${borderClass} rounded-xl p-5 space-y-3`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center flex-wrap gap-2">
                      <span className="font-mono text-sm font-semibold text-cobalt">{r.requirement_code}</span>
                      <span className="text-xs font-semibold uppercase px-2.5 py-1 rounded-full border border-paper-deep bg-white text-ink-soft">
                        {r.classification.replace(/_/g, ' ')}
                      </span>
                      <span className="text-xs font-medium uppercase px-2.5 py-1 rounded-full border border-paper-rule bg-white text-ink-soft">
                        {r.requirement_type.replace(/_/g, ' ')}
                      </span>
                      <span className="text-xs font-semibold uppercase px-2.5 py-1 rounded-full border border-cobalt-border bg-cobalt-bg text-cobalt">
                        MoSCoW: {r.priority}
                      </span>
                      {(r.confirmation_status === 'customer_confirmed' || justStampedId === r.id) && (
                        <span className="status-pill-confirmed"><Check className="w-3.5 h-3.5" /> Confirmed</span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <select
                        value={r.classification}
                        onChange={(e) => handleReqPatch(r.id, { classification: e.target.value })}
                        className="text-sm font-medium border border-paper-deep bg-white rounded-lg px-3 py-1.5 text-ink"
                      >
                        <option value="confirmed">Confirmed</option>
                        <option value="unclear">Unclear</option>
                        <option value="missing">Missing</option>
                        <option value="excluded">Excluded</option>
                        <option value="not_applicable">N/A</option>
                      </select>
                      <select
                        value={r.requirement_type}
                        onChange={(e) => handleReqPatch(r.id, { requirement_type: e.target.value })}
                        className="text-sm font-medium border border-paper-deep bg-white rounded-lg px-3 py-1.5 text-ink"
                      >
                        <option value="functional">Functional (FR)</option>
                        <option value="non_functional">Non-Functional (NFR)</option>
                        <option value="constraint">Constraint</option>
                      </select>
                      <select
                        value={r.priority}
                        onChange={(e) => handleReqPatch(r.id, { priority: e.target.value })}
                        className="text-sm font-medium border border-paper-deep bg-white rounded-lg px-3 py-1.5 text-ink"
                      >
                        <option value="Must">Must</option>
                        <option value="Should">Should</option>
                        <option value="Could">Could</option>
                        <option value="Wont">Won&rsquo;t</option>
                      </select>
                      {!isDev && r.classification === 'confirmed' && r.confirmation_status !== 'customer_confirmed' && (
                        <button
                          type="button"
                          onClick={() => handleReqPatch(r.id, { confirmation_status: 'customer_confirmed' })}
                          className="px-4 py-1.5 text-sm font-semibold rounded-lg bg-confirmed text-white hover:opacity-90"
                        >
                          Approve
                        </button>
                      )}
                      {isDev && (
                        <button
                          type="button"
                          onClick={async () => {
                            await deleteRequirement(id, r.id);
                            load();
                          }}
                          className="p-2 rounded-lg text-ink-faint hover:text-missing hover:bg-missing-bg"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>

                  <p className="text-base font-semibold text-ink leading-snug">{r.requirement_description}</p>
                  {r.original_evidence && (
                    <div className="text-sm text-ink-soft bg-white/90 px-3 py-1.5 rounded-md border-l-2 border-confirmed inline-block">
                      Evidence: &ldquo;{r.original_evidence}&rdquo;
                      <span className="text-confirmed font-medium">
                        {r.quote_verified ? ' (verified verbatim)' : ' (unverified)'}
                      </span>
                    </div>
                  )}
                  {r.reason && <div className="text-sm text-ink-soft">Note: {r.reason}</div>}
                </div>
              );
            })}

            {/* Add requirement */}
            <div className="pt-4 border-t border-paper-rule flex flex-col sm:flex-row gap-2">
              <input
                value={newReq.requirement_description}
                onChange={(e) => setNewReq({ ...newReq, requirement_description: e.target.value })}
                placeholder="Add new requirement…"
                className="flex-1 px-3 py-2 text-sm border border-paper-deep bg-paper/40"
              />
              <select
                value={newReq.classification}
                onChange={(e) => setNewReq({ ...newReq, classification: e.target.value })}
                className="px-2.5 py-2 text-sm border border-paper-deep bg-white"
              >
                <option value="confirmed">Confirmed</option>
                <option value="unclear">Unclear</option>
                <option value="missing">Missing</option>
              </select>
              <button
                type="button"
                onClick={async () => {
                  if (!newReq.requirement_description.trim()) return;
                  await addRequirement(id, newReq);
                  setNewReq({ ...newReq, requirement_description: '' });
                  toast('Requirement added.');
                  load();
                }}
                className="px-4 py-2 bg-ink text-white text-sm font-medium uppercase inline-flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" /> Add
              </button>
            </div>
          </div>
        )}

        {/* QUESTIONS */}
        {tab === 'questions' && (
          <div className="space-y-4">
            {isDev && (
              <div className="flex gap-2 pb-4 border-b border-paper-rule">
                <input
                  value={newQuestion}
                  onChange={(e) => setNewQuestion(e.target.value)}
                  placeholder="Developer: add a new clarification question for the customer…"
                  className="flex-1 px-3 py-2 text-sm border border-paper-deep bg-paper/40"
                />
                <button
                  type="button"
                  onClick={async () => {
                    if (!newQuestion.trim()) return;
                    await addQuestion(id, { question_text: newQuestion });
                    setNewQuestion('');
                    toast('Question sent to customer.');
                    load();
                  }}
                  className="px-4 py-2 bg-cobalt text-white text-sm font-medium uppercase"
                >
                  Send Question
                </button>
              </div>
            )}

            {questions.length === 0 ? (
              <p className="text-sm italic text-ink-muted">No clarification questions generated.</p>
            ) : (
              questions.map((q, idx) => (
                <div key={q.id} className="sticky-note p-4 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-sm font-medium uppercase text-unclear font-semibold">
                        Q{idx + 1} &bull; Settles: {q.settles_label || 'Scope'} &bull; {q.question_status}
                      </span>
                      <div className="text-sm font-medium text-ink mt-0.5">{q.question_text}</div>
                    </div>
                  </div>

                  {q.responses?.map((resp) => (
                    <div key={resp.id} className="bg-white border border-confirmed-border border-l-4 border-l-confirmed px-3 py-2 text-sm">
                      <div className="text-sm font-medium uppercase text-confirmed">
                        Reply from {resp.responder_name}
                      </div>
                      <div className="text-ink mt-0.5">{resp.response_text}</div>
                    </div>
                  ))}

                  {!isDev && <div className="flex gap-2">
                    <input
                      value={replyDrafts[q.id] || ''}
                      onChange={(e) => setReplyDrafts({ ...replyDrafts, [q.id]: e.target.value })}
                      placeholder="Write your clarification answer…"
                      className="flex-1 px-3 py-1.5 text-sm border border-paper-deep bg-white"
                    />
                    <button
                      type="button"
                      onClick={() => handleAnswer(q.id)}
                      className="px-3.5 py-1.5 bg-ink text-white text-sm font-medium uppercase"
                    >
                      Submit Reply
                    </button>
                  </div>}
                </div>
              ))
            )}
          </div>
        )}

        {/* EDITABLE BRIEF */}
        {tab === 'brief' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm text-ink-muted">
                Editable Project Brief (v{data.latestBrief?.version || 1}) &bull; Unresolved fields marked &ldquo;To be confirmed.&rdquo;
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(briefText);
                    toast('Brief copied to clipboard.');
                  }}
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-sm border border-ink"
                >
                  <Copy className="w-3.5 h-3.5" /> Copy
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await saveProjectBrief(id, { content: briefText });
                    toast('Project brief saved (new version recorded).');
                    load();
                  }}
                  className="px-3.5 py-1.5 text-xs font-mono bg-cobalt text-white"
                >
                  Save Brief
                </button>
              </div>
            </div>
            <textarea
              rows={18}
              value={briefText}
              onChange={(e) => setBriefText(e.target.value)}
              className="w-full p-4 font-mono text-xs leading-relaxed border border-paper-deep bg-paper/40 focus:outline-none focus:border-ink focus:bg-white"
            />
          </div>
        )}

        {/* DELIVERABLES CHECKLIST */}
        {tab === 'checklist' && (
          <div className="space-y-3">
            {deliverables.length === 0 ? (
              <p className="text-sm italic text-ink-muted">No confirmed deliverables yet.</p>
            ) : (
              deliverables.map((d) => (
                <div key={d.id} className="p-4 border border-paper-rule bg-paper/30 flex items-start justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="font-semibold text-sm text-ink">{d.title}</h4>
                      <span className={`text-sm font-medium uppercase px-1.5 py-0.5 border ${d.agreement_status === 'agreed' ? 'bg-confirmed-bg text-confirmed border-confirmed-border' : 'bg-cobalt-bg text-cobalt border-cobalt-border'}`}>
                        {d.agreement_status.replace(/_/g, ' ')}
                      </span>
                    </div>
                    <p className="text-[13.5px] text-ink-muted mt-1">{d.definition_of_done || d.description}</p>
                  </div>
                  <select
                    value={d.status}
                    onChange={async (e) => {
                      await updateDeliverable(id, d.id, { status: e.target.value });
                      load();
                    }}
                    className="text-sm border border-paper-deep bg-white px-2 py-1"
                  >
                    <option value="pending">Pending</option>
                    <option value="in_progress">In Progress</option>
                    <option value="completed">Completed</option>
                  </select>
                </div>
              ))
            )}
          </div>
        )}

        {/* TRACEABILITY MAP (3D + 2D toggle) */}
        {tab === 'traceability' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-serif text-xl font-semibold text-ink">Requirement Traceability Map</h3>
                <p className="text-[13.5px] text-ink-muted">Live links from Source Quote → Requirement → Clarification Question → SRS Item.</p>
              </div>
              <div className="inline-flex border border-paper-deep text-xs font-mono">
                <button
                  type="button"
                  onClick={() => setTraceMode('3d')}
                  className={`px-3 py-1 ${traceMode === '3d' ? 'bg-ink text-white' : 'bg-paper'}`}
                >
                  3D Map
                </button>
                <button
                  type="button"
                  onClick={() => setTraceMode('2d')}
                  className={`px-3 py-1 ${traceMode === '2d' ? 'bg-ink text-white' : 'bg-paper'}`}
                >
                  2D Table
                </button>
              </div>
            </div>

            {traceMode === '3d' ? (
              <Suspense fallback={<div className="h-[360px] bg-paper border border-paper-rule animate-pulse" />}>
                <TraceabilityMap3D requirements={requirements} questions={questions} srs={latestSrs} />
              </Suspense>
            ) : (
              <div className="overflow-x-auto border border-paper-rule">
                <table className="w-full text-left text-xs border-collapse">
                  <thead className="bg-paper-warm font-mono uppercase text-[13.5px] text-ink-muted">
                    <tr>
                      <th className="py-2.5 px-3">Code</th>
                      <th className="py-2.5 px-3">Source Quote</th>
                      <th className="py-2.5 px-3">Requirement</th>
                      <th className="py-2.5 px-3">Status</th>
                      <th className="py-2.5 px-3">Linked Question</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-paper-rule">
                    {requirements.map((r) => {
                      const q = questions.find((item) => Number(item.requirement_id) === Number(r.id));
                      return (
                        <tr key={r.id}>
                          <td className="py-2.5 px-3 font-mono text-cobalt">{r.requirement_code}</td>
                          <td className="py-2.5 px-3 font-mono text-ink-muted">{r.original_evidence || '—'}</td>
                          <td className="py-2.5 px-3">{r.requirement_description}</td>
                          <td className="py-2.5 px-3 font-mono uppercase text-xs">{r.classification}</td>
                          <td className="py-2.5 px-3 text-ink-muted">{q ? q.question_text : '—'}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* SRS & ALL 9 UML DIAGRAMS */}
        {tab === 'srs' && (
          <div className="space-y-5">
            {!latestSrs ? (
              <div className="space-y-5">
                <div className={`p-4 rounded-2xl border ${readiness.ready ? 'bg-confirmed-bg border-confirmed-border' : 'bg-missing-bg border-missing-border'}`}>
                  <div className="text-xs uppercase font-semibold">
                    {readiness.ready
                      ? 'Ready to generate SRS + UML Blueprint'
                      : `SRS Generation Blocked (${readiness.blockers.length} item(s) open)`}
                  </div>
                  {!readiness.ready && (
                    <ul className="mt-2 list-disc pl-5 text-xs space-y-1 text-ink-soft">
                      {readiness.blockers.map((b, i) => (
                        <li key={i}><strong>[{b.requirement_code}]</strong> {b.description} &mdash; {b.reason}</li>
                      ))}
                    </ul>
                  )}
                </div>
                {isDev && readiness.ready && (
                  <button
                    type="button"
                    onClick={handleGenerateSrs}
                    className="px-5 py-2.5 rounded-full bg-cobalt text-white text-sm font-medium hover:bg-cobalt-hover"
                  >
                    Generate Final SRS + 9 UML Diagrams
                  </button>
                )}

                {activeUmlDiagrams.length > 0 && (
                  <div className="pt-2 space-y-3">
                    <h3 className="font-display text-lg font-semibold text-ink">
                      Live UML Preview ({activeUmlDiagrams.length} diagrams)
                    </h3>
                    <UmlDiagramViewer diagrams={activeUmlDiagrams} />
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-paper-rule pb-4">
                  <div>
                    <div className="text-xs uppercase text-cobalt font-semibold">
                      Software Requirements Specification &bull; Version {latestSrs.version} &bull; {latestSrs.approval_status}
                    </div>
                    <p className="text-[13.5px] text-ink-muted mt-0.5">
                      Includes Functional Requirements, Non-Functional Requirements, and {activeUmlDiagrams.length} exportable UML diagrams.
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {isDev && (
                      <button
                        type="button"
                        onClick={handleSaveSrs}
                        className="px-4 py-2 rounded-full text-xs font-medium bg-ink text-white"
                      >
                        Save Edits
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => downloadSrsExport(id, latestSrs.id, 'docx', `${project.project_code}-SRS-v${latestSrs.version}.docx`)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-medium border border-cobalt text-cobalt hover:bg-cobalt hover:text-white transition-colors"
                    >
                      <Download className="w-3.5 h-3.5" /> Export DOCX
                    </button>
                    <button
                      type="button"
                      onClick={() => downloadSrsExport(id, latestSrs.id, 'pdf', `${project.project_code}-SRS-v${latestSrs.version}.pdf`)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-medium bg-cobalt text-white hover:bg-cobalt-hover transition-colors"
                    >
                      <Download className="w-3.5 h-3.5" /> Export PDF
                    </button>
                    <button
                      type="button"
                      onClick={() => downloadSrsExport(id, latestSrs.id, 'md', `${project.project_code}-SRS-v${latestSrs.version}.md`)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-medium border border-paper-deep bg-white text-ink hover:border-ink transition-colors"
                    >
                      <Download className="w-3.5 h-3.5" /> Markdown
                    </button>
                  </div>
                </div>

                {/* Clean toggle between FR/NFR and UML */}
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setSrsSubTab('spec')}
                    className={`pill-tab ${srsSubTab === 'spec' ? 'pill-tab-active' : 'bg-paper-warm'}`}
                  >
                    FR &amp; NFR Requirements
                  </button>
                  <button
                    type="button"
                    onClick={() => setSrsSubTab('uml')}
                    className={`pill-tab ${srsSubTab === 'uml' ? 'pill-tab-active' : 'bg-paper-warm'}`}
                  >
                    UML Diagrams ({activeUmlDiagrams.length})
                  </button>
                </div>

                {srsSubTab === 'uml' ? (
                  <UmlDiagramViewer diagrams={activeUmlDiagrams} />
                ) : (
                  <div className="space-y-5">
                    {/* 1. Functional Requirements */}
                    <div>
                      <h3 className="font-display text-lg font-semibold text-ink mb-2">1. Functional Requirements</h3>
                      <div className="space-y-2">
                        {srsDraft.functional_requirements.map((fr, idx) => (
                          <div key={fr.id || idx} className="border border-paper-rule rounded-xl p-3 bg-paper-warm/40 flex flex-col sm:flex-row gap-2 sm:items-center">
                            <span className="font-mono text-xs font-semibold text-cobalt w-20 shrink-0">{fr.id}</span>
                            <input
                              readOnly={!isDev}
                              value={fr.statement}
                              onChange={(e) => {
                                const next = [...srsDraft.functional_requirements];
                                next[idx] = { ...next[idx], statement: e.target.value };
                                setSrsDraft({ ...srsDraft, functional_requirements: next });
                              }}
                              className="flex-1 text-sm bg-white border border-paper-rule rounded-lg px-2.5 py-1.5"
                            />
                            <span className="font-mono text-xs text-confirmed uppercase">{fr.status || 'Confirmed'}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* 2. Non-Functional Requirements */}
                    <div>
                      <h3 className="font-display text-lg font-semibold text-ink mb-2">2. Non-Functional Requirements</h3>
                      {srsDraft.non_functional_requirements.length === 0 ? (
                        <p className="text-[13.5px] text-ink-muted border border-dashed border-paper-deep rounded-xl p-4 bg-paper-warm/40">
                          No explicit non-functional requirements were confirmed in the client request or clarification replies. None were invented.
                        </p>
                      ) : (
                        <div className="space-y-2">
                          {srsDraft.non_functional_requirements.map((nfr, idx) => (
                            <div key={nfr.id || idx} className="border border-paper-rule rounded-xl p-3 bg-paper-warm/40 flex flex-col sm:flex-row gap-2 sm:items-center">
                              <span className="font-mono text-xs font-semibold text-cobalt w-20 shrink-0">{nfr.id}</span>
                              <input
                                readOnly={!isDev}
                                value={nfr.statement}
                                onChange={(e) => {
                                  const next = [...srsDraft.non_functional_requirements];
                                  next[idx] = { ...next[idx], statement: e.target.value };
                                  setSrsDraft({ ...srsDraft, non_functional_requirements: next });
                                }}
                                className="flex-1 text-sm bg-white border border-paper-rule rounded-lg px-2.5 py-1.5"
                              />
                              <span className="font-mono text-xs text-confirmed uppercase">{nfr.status || 'Confirmed'}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {srsDocuments.length > 1 && (
                  <div className="pt-3 border-t border-paper-rule text-xs font-mono text-ink-muted">
                    Previous SRS versions preserved: {srsDocuments.slice(1).map((s) => `v${s.version} (${s.approval_status})`).join(', ')}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* CHANGE HISTORY */}
        {tab === 'history' && (
          <div className="space-y-2">
            {history.length === 0 ? (
              <p className="text-sm italic text-ink-muted">No change records yet.</p>
            ) : (
              history.map((h) => (
                <div key={h.id} className="p-3 border border-paper-rule bg-paper/30 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                  <div>
                    <span className="font-mono uppercase text-xs text-cobalt mr-2">{h.change_type}</span>
                    <span className="font-medium text-ink">{h.change_description}</span>
                    {h.impact_note && <span className="block text-missing font-mono text-[13px] mt-0.5">{h.impact_note}</span>}
                  </div>
                  <div className="font-mono text-xs text-ink-faint">
                    {h.actor_name || 'System'} &bull; {new Date(h.created_at).toLocaleString()}
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}
