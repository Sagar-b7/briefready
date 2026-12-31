import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Plus, ArrowRight, FolderOpen, AlertCircle } from 'lucide-react';
import { createProject, listProjects } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';
import VoiceInputButton from '../components/VoiceInputButton.jsx';

const STATUS_BADGE = {
  submitted: 'bg-paper-warm text-ink-muted border-paper-deep',
  analysed: 'bg-cobalt-bg text-cobalt border-cobalt-border',
  clarifying: 'bg-unclear-bg text-unclear border-unclear-border',
  ready_for_confirmation: 'bg-cobalt-bg text-cobalt border-cobalt-border',
  confirmed: 'bg-confirmed-bg text-confirmed border-confirmed-border',
  srs_generated: 'bg-confirmed-bg text-confirmed border-confirmed-border',
  srs_outdated: 'bg-missing-bg text-missing border-missing-border',
};

export default function CustomerDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showNew, setShowNew] = useState(false);

  const [form, setForm] = useState({
    project_name: '',
    original_request: '',
    category: 'auto',
    supporting_info: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  const load = () => {
    setLoading(true);
    listProjects()
      .then((res) => {
        setProjects(res.projects || []);
        setError('');
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setSubmitError('');
    try {
      const res = await createProject(form);
      navigate(`/projects/${res.id}`);
    } catch (err) {
      setSubmitError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-[1360px] mx-auto px-4 sm:px-8 py-10 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-paper-rule pb-5">
        <div>
          <div className="text-sm font-medium uppercase tracking-[0.14em] text-cobalt">
            Customer Workspace
          </div>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-ink mt-1">
            Welcome, {user?.full_name}
          </h1>
          <p className="text-sm text-ink-muted mt-1">
            Submit a project request, answer clarification questions, confirm requirements, and access your agreed SRS.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowNew((v) => !v)}
          className="px-5 py-2.5 bg-cobalt text-white text-sm font-medium hover:bg-cobalt-hover inline-flex items-center gap-2 rounded-full shrink-0 transition-colors"
        >
          <Plus className="w-4 h-4" />
          {showNew ? 'Close Form' : 'New project request'}
        </button>
      </div>

      {/* New Project Request Submission Form */}
      {showNew && (
        <div className="paper-panel p-6 sm:p-8 border-t-4 border-t-cobalt">
          <h2 className="font-serif text-2xl font-semibold text-ink">New Project Request</h2>
          <p className="text-[13.5px] text-ink-muted mt-1">
            Paste one informal project description (or use English voice input and review the transcription before submitting). Your exact original wording is preserved verbatim.
          </p>

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="md:col-span-2">
                <label className="block text-sm font-medium uppercase tracking-wider text-ink-muted mb-1">
                  Project Name *
                </label>
                <input
                  required
                  value={form.project_name}
                  onChange={(e) => setForm({ ...form, project_name: e.target.value })}
                  placeholder="e.g. Clothing Store E-Commerce Website"
                  className="w-full px-3 py-2.5 border border-paper-deep bg-paper/40 text-sm focus:outline-none focus:border-ink focus:bg-white"
                />
              </div>
              <div>
                <label className="block text-sm font-medium uppercase tracking-wider text-ink-muted mb-1">
                  Category (optional)
                </label>
                <select
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  className="w-full px-3 py-2.5 border border-paper-deep bg-paper/40 text-sm focus:outline-none focus:border-ink focus:bg-white"
                >
                  <option value="auto">Auto-detect</option>
                  <option value="shop">Shop / E-commerce</option>
                  <option value="web">Web Project</option>
                  <option value="general">General Software</option>
                </select>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between gap-2 mb-1">
                <label className="block text-sm font-medium uppercase tracking-wider text-ink-muted">
                  Original Project Request *
                </label>
                <VoiceInputButton
                  onTranscript={(txt) =>
                    setForm((prev) => ({
                      ...prev,
                      original_request: prev.original_request ? `${prev.original_request} ${txt}` : txt,
                    }))
                  }
                />
              </div>
              <textarea
                required
                rows={5}
                value={form.original_request}
                onChange={(e) => setForm({ ...form, original_request: e.target.value })}
                placeholder='e.g. "I want to build an e-commerce website for my clothing business. Customers should be able to log in, browse products and make online payments. I need it quickly."'
                className="w-full px-3.5 py-3 border border-paper-deep bg-paper/40 text-sm leading-relaxed focus:outline-none focus:border-ink focus:bg-white"
              />
            </div>

            <div>
              <label className="block text-sm font-medium uppercase tracking-wider text-ink-muted mb-1">
                Optional Supporting Information
              </label>
              <input
                type="text"
                value={form.supporting_info}
                onChange={(e) => setForm({ ...form, supporting_info: e.target.value })}
                placeholder="Optional reference links or notes"
                className="w-full px-3 py-2 border border-paper-deep bg-paper/40 text-sm focus:outline-none focus:border-ink focus:bg-white"
              />
            </div>

            {submitError && (
              <div className="p-3 bg-missing-bg border border-missing-border text-xs font-mono text-missing">
                {submitError}
              </div>
            )}

            <div className="flex items-center gap-3">
              <button
                type="submit"
                disabled={submitting}
                className="px-6 py-2.5 bg-cobalt text-white text-sm font-medium hover:bg-cobalt-hover disabled:opacity-50"
              >
                {submitting ? 'Submitting & analysing…' : 'Submit Request'}
              </button>
              <button
                type="button"
                onClick={() => setShowNew(false)}
                className="px-4 py-2.5 text-sm border border-paper-deep text-ink-muted hover:text-ink"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {error && (
        <div className="p-4 bg-missing-bg border border-missing-border text-sm text-missing flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          {error}
        </div>
      )}

      {/* Project List */}
      {loading ? (
        <div className="p-10 text-center text-sm font-mono text-ink-muted">Loading your projects…</div>
      ) : projects.length === 0 ? (
        <div className="paper-panel p-12 text-center space-y-3">
          <FolderOpen className="w-8 h-8 text-ink-faint mx-auto" />
          <h3 className="font-serif text-2xl font-semibold text-ink">No projects submitted yet</h3>
          <p className="text-sm text-ink-muted max-w-md mx-auto">
            Click <strong>Submit New Project Request</strong> above to paste your first request and run BriefReady analysis.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {projects.map((p) => (
            <Link
              key={p.id}
              to={`/projects/${p.id}`}
              className="paper-card p-5 flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="font-mono text-xs text-cobalt font-semibold">{p.project_code}</span>
                  <span className={`text-sm font-medium uppercase tracking-wider px-2 py-0.5 border ${STATUS_BADGE[p.current_status] || STATUS_BADGE.submitted}`}>
                    {p.current_status.replace(/_/g, ' ')}
                  </span>
                </div>
                <h3 className="font-serif text-xl font-semibold text-ink leading-snug">{p.project_name}</h3>
                <div className="flex items-center gap-3 mt-3 font-mono text-[13px]">
                  <span className="text-confirmed">{p.confirmed_count} confirmed</span>
                  <span className="text-unclear">{p.unclear_count} unclear</span>
                  <span className="text-missing">{p.missing_count} missing</span>
                </div>
              </div>

              <div className="space-y-2">
                <div className="h-1.5 bg-paper-warm overflow-hidden">
                  <div
                    className={`h-full ${p.completeness_score === 100 ? 'bg-confirmed' : 'bg-cobalt'}`}
                    style={{ width: `${p.completeness_score || 0}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-xs font-mono text-ink-muted">
                  <span>{p.completeness_score || 0}% ready</span>
                  <span className="text-cobalt inline-flex items-center gap-1">Open <ArrowRight className="w-3 h-3" /></span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
