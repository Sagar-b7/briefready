import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Plus, Trash2, Edit3, Check } from 'lucide-react';
import {
  adminCreatePortfolio,
  adminDeletePortfolio,
  adminListCustomers,
  adminListMessages,
  adminListPortfolio,
  adminUpdateMessageStatus,
  adminUpdatePortfolio,
  adminUpdateSettings,
  fetchPublicSettings,
  listProjects,
} from '../api.js';

export default function DeveloperDashboard() {
  const [tab, setTab] = useState('projects'); // projects | customers | portfolio | messages | settings
  const [statusFilter, setStatusFilter] = useState('all');
  const [projects, setProjects] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [portfolio, setPortfolio] = useState([]);
  const [messages, setMessages] = useState([]);
  const [settings, setSettings] = useState({
    contact_email: '',
    contact_phone: '',
    contact_address: '',
    social_github: '',
    social_linkedin: '',
  });
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  // Portfolio editor
  const emptyPortfolio = {
    id: null,
    title: '',
    description: '',
    details: '',
    image_path_or_url: '',
    project_url: '',
    technology_stack: '',
    is_sample_demo: true,
    visibility: 'public',
  };
  const [pfForm, setPfForm] = useState(emptyPortfolio);

  const loadTab = async (targetTab = tab) => {
    setError('');
    try {
      if (targetTab === 'projects') {
        const res = await listProjects(statusFilter);
        setProjects(res.projects || []);
      } else if (targetTab === 'customers') {
        const res = await adminListCustomers();
        setCustomers(res.customers || []);
      } else if (targetTab === 'portfolio') {
        const res = await adminListPortfolio();
        setPortfolio(res.items || []);
      } else if (targetTab === 'messages') {
        const res = await adminListMessages();
        setMessages(res.messages || []);
      } else if (targetTab === 'settings') {
        const res = await fetchPublicSettings();
        setSettings((prev) => ({ ...prev, ...(res.settings || {}) }));
      }
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => {
    loadTab(tab);
  }, [tab, statusFilter]);

  const showToast = (msg) => {
    setNotice(msg);
    setTimeout(() => setNotice(''), 2500);
  };

  const handleSavePortfolio = async (e) => {
    e.preventDefault();
    try {
      if (pfForm.id) {
        await adminUpdatePortfolio(pfForm.id, pfForm);
        showToast('Portfolio entry updated.');
      } else {
        await adminCreatePortfolio(pfForm);
        showToast('Portfolio entry created.');
      }
      setPfForm(emptyPortfolio);
      loadTab('portfolio');
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDeletePortfolio = async (id) => {
    await adminDeletePortfolio(id);
    showToast('Portfolio entry removed.');
    loadTab('portfolio');
  };

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    try {
      await adminUpdateSettings(settings);
      showToast('Public site settings saved.');
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="max-w-[1360px] mx-auto px-4 sm:px-8 py-10 space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-paper-rule pb-5">
        <div>
          <div className="text-sm font-medium uppercase tracking-[0.14em] text-cobalt">
            Website Owner / Administrator Desk
          </div>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-ink mt-1">
            Developer Workspace
          </h1>
          <p className="text-sm text-ink-muted mt-1">
            Manage submitted projects, clarification cycles, SRS generation, customers, public portfolio, and contact settings.
          </p>
        </div>
        {notice && (
          <div className="px-3 py-1.5 bg-confirmed-bg border border-confirmed-border text-xs font-mono text-confirmed inline-flex items-center gap-1.5">
            <Check className="w-3.5 h-3.5" /> {notice}
          </div>
        )}
      </div>

      {/* Pill Tabs */}
      <div className="flex items-center gap-1.5 p-1 rounded-full bg-paper-warm border border-paper-rule overflow-x-auto w-fit max-w-full">
        {[
          { id: 'projects', label: 'All Projects' },
          { id: 'customers', label: 'Customers' },
          { id: 'portfolio', label: 'Portfolio' },
          { id: 'messages', label: 'Messages' },
          { id: 'settings', label: 'Settings' },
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

      {error && (
        <div className="p-3 bg-missing-bg border border-missing-border text-xs font-mono text-missing">{error}</div>
      )}

      {/* PROJECTS */}
      {tab === 'projects' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            {['all', 'submitted', 'analysed', 'clarifying', 'confirmed', 'srs_generated', 'srs_outdated'].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1 text-sm font-medium uppercase border transition-colors ${
                  statusFilter === st ? 'bg-ink text-white border-ink' : 'bg-white border-paper-rule text-ink-muted hover:border-ink'
                }`}
              >
                {st.replace(/_/g, ' ')}
              </button>
            ))}
          </div>

          <div className="paper-panel overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead className="bg-paper-warm border-b border-paper-rule text-sm font-medium uppercase tracking-wider text-ink-muted">
                <tr>
                  <th className="py-3 px-4">Code</th>
                  <th className="py-3 px-4">Project</th>
                  <th className="py-3 px-4">Customer</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Breakdown</th>
                  <th className="py-3 px-4">Ready</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-paper-rule">
                {projects.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-ink-muted text-sm italic">
                      No matching projects found.
                    </td>
                  </tr>
                ) : (
                  projects.map((p) => (
                    <tr key={p.id} className="hover:bg-paper/40">
                      <td className="py-3 px-4 font-mono text-xs text-cobalt font-semibold">{p.project_code}</td>
                      <td className="py-3 px-4 font-medium text-ink">{p.project_name}</td>
                      <td className="py-3 px-4 text-[13.5px] text-ink-muted">
                        {p.customer_name}
                        <span className="block">{p.customer_email}</span>
                      </td>
                      <td className="py-3 px-4 text-sm font-medium uppercase">{p.current_status.replace(/_/g, ' ')}</td>
                      <td className="py-3 px-4 font-mono text-[13px]">
                        <span className="text-confirmed">{p.confirmed_count}C</span> /{' '}
                        <span className="text-unclear">{p.unclear_count}U</span> /{' '}
                        <span className="text-missing">{p.missing_count}M</span>
                      </td>
                      <td className="py-3 px-4 font-mono text-xs">{p.completeness_score}%</td>
                      <td className="py-3 px-4 text-right">
                        <Link
                          to={`/projects/${p.id}`}
                          className="inline-flex items-center gap-1 px-3 py-1 text-sm font-medium uppercase border border-ink hover:bg-ink hover:text-white"
                        >
                          Manage <ArrowRight className="w-3 h-3" />
                        </Link>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* CUSTOMERS */}
      {tab === 'customers' && (
        <div className="paper-panel overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead className="bg-paper-warm border-b border-paper-rule text-sm font-medium uppercase tracking-wider text-ink-muted">
              <tr>
                <th className="py-3 px-4">Name</th>
                <th className="py-3 px-4">Email</th>
                <th className="py-3 px-4">Phone</th>
                <th className="py-3 px-4">Projects</th>
                <th className="py-3 px-4">Joined</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-paper-rule">
              {customers.length === 0 ? (
                <tr><td colSpan={5} className="py-8 text-center text-ink-muted italic">No registered customers yet.</td></tr>
              ) : (
                customers.map((c) => (
                  <tr key={c.id}>
                    <td className="py-3 px-4 font-medium">{c.full_name}</td>
                    <td className="py-3 px-4 font-mono text-xs">{c.email}</td>
                    <td className="py-3 px-4 text-[13.5px] text-ink-muted">{c.phone || '—'}</td>
                    <td className="py-3 px-4 font-mono text-xs">{c.project_count}</td>
                    <td className="py-3 px-4 text-sm text-ink-muted">
                      {new Date(c.created_at).toLocaleDateString()}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* PORTFOLIO MANAGER */}
      {tab === 'portfolio' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form onSubmit={handleSavePortfolio} className="lg:col-span-5 paper-panel p-5 space-y-3 h-fit">
            <h3 className="font-serif text-xl font-semibold text-ink">
              {pfForm.id ? 'Edit Portfolio Entry' : 'Add Portfolio Entry'}
            </h3>
            <input
              required
              placeholder="Project title"
              value={pfForm.title}
              onChange={(e) => setPfForm({ ...pfForm, title: e.target.value })}
              className="w-full px-3 py-2 border border-paper-deep text-sm"
            />
            <textarea
              required
              rows={3}
              placeholder="Short description"
              value={pfForm.description}
              onChange={(e) => setPfForm({ ...pfForm, description: e.target.value })}
              className="w-full px-3 py-2 border border-paper-deep text-sm"
            />
            <textarea
              rows={2}
              placeholder="Optional full project details"
              value={pfForm.details}
              onChange={(e) => setPfForm({ ...pfForm, details: e.target.value })}
              className="w-full px-3 py-2 border border-paper-deep text-sm"
            />
            <input
              placeholder="Technology stack (comma separated)"
              value={pfForm.technology_stack}
              onChange={(e) => setPfForm({ ...pfForm, technology_stack: e.target.value })}
              className="w-full px-3 py-2 border border-paper-deep text-sm"
            />
            <input
              placeholder="Image URL (optional)"
              value={pfForm.image_path_or_url}
              onChange={(e) => setPfForm({ ...pfForm, image_path_or_url: e.target.value })}
              className="w-full px-3 py-2 border border-paper-deep text-sm"
            />
            <input
              placeholder="Live project URL (only if real!)"
              value={pfForm.project_url}
              onChange={(e) => setPfForm({ ...pfForm, project_url: e.target.value })}
              className="w-full px-3 py-2 border border-paper-deep text-sm"
            />
            <div className="flex items-center gap-4 text-xs font-mono">
              <label className="flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={Boolean(pfForm.is_sample_demo)}
                  onChange={(e) => setPfForm({ ...pfForm, is_sample_demo: e.target.checked })}
                />
                Label as Sample / Demo Entry
              </label>
              <select
                value={pfForm.visibility}
                onChange={(e) => setPfForm({ ...pfForm, visibility: e.target.value })}
                className="border border-paper-deep px-2 py-1"
              >
                <option value="public">Public</option>
                <option value="hidden">Hidden</option>
              </select>
            </div>
            <div className="flex gap-2">
              <button type="submit" className="inline-flex items-center gap-1.5 px-4 py-2 bg-cobalt text-white text-sm font-medium uppercase tracking-wider">
                <Plus className="w-3.5 h-3.5" /> {pfForm.id ? 'Save Changes' : 'Add Entry'}
              </button>
              {pfForm.id && (
                <button type="button" onClick={() => setPfForm(emptyPortfolio)} className="px-3 py-2 text-sm border border-paper-deep">
                  Cancel
                </button>
              )}
            </div>
          </form>

          <div className="lg:col-span-7 space-y-3">
            {portfolio.map((item) => (
              <div key={item.id} className="paper-panel p-4 flex items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-sm font-medium uppercase px-1.5 py-0.5 border border-paper-rule bg-paper">
                      {item.visibility}
                    </span>
                    {Number(item.is_sample_demo) === 1 && (
                      <span className="text-sm font-medium uppercase px-1.5 py-0.5 border border-unclear-border bg-unclear-bg text-unclear">
                        Sample / Demo
                      </span>
                    )}
                  </div>
                  <h4 className="font-serif text-lg font-semibold">{item.title}</h4>
                  <p className="text-[13.5px] text-ink-muted mt-0.5">{item.description}</p>
                </div>
                <div className="flex gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setPfForm({ ...item, is_sample_demo: Number(item.is_sample_demo) === 1 })}
                    className="p-1.5 border border-paper-rule hover:border-ink"
                    title="Edit"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeletePortfolio(item.id)}
                    className="p-1.5 border border-paper-rule text-missing hover:bg-missing-bg"
                    title="Delete"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* CONTACT MESSAGES */}
      {tab === 'messages' && (
        <div className="space-y-3">
          {messages.length === 0 ? (
            <div className="paper-panel p-8 text-center text-ink-muted italic">No contact messages received yet.</div>
          ) : (
            messages.map((m) => (
              <div key={m.id} className="paper-panel p-5 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-semibold text-sm text-ink">{m.subject}</span>
                    <span className="text-[13.5px] text-ink-muted ml-2">from {m.name} ({m.email})</span>
                  </div>
                  <select
                    value={m.status}
                    onChange={async (e) => {
                      await adminUpdateMessageStatus(m.id, e.target.value);
                      loadTab('messages');
                    }}
                    className="text-[13px] font-mono border border-paper-deep px-2 py-1 bg-paper"
                  >
                    <option value="new">New</option>
                    <option value="read">Read</option>
                    <option value="replied">Replied</option>
                  </select>
                </div>
                <p className="text-sm text-ink-soft whitespace-pre-wrap">{m.message}</p>
              </div>
            ))
          )}
        </div>
      )}

      {/* SITE SETTINGS */}
      {tab === 'settings' && (
        <form onSubmit={handleSaveSettings} className="paper-panel p-6 max-w-2xl space-y-4">
          <h3 className="font-serif text-2xl font-semibold text-ink">Public Contact Details</h3>
          <p className="text-[13.5px] text-ink-muted">
            Leave blank anything you do not want displayed publicly. BriefReady never fabricates organisation contact information.
          </p>
          {[
            { key: 'contact_email', label: 'Contact Email' },
            { key: 'contact_phone', label: 'Phone Number' },
            { key: 'contact_address', label: 'Organisation Address' },
            { key: 'social_github', label: 'GitHub URL' },
            { key: 'social_linkedin', label: 'LinkedIn URL' },
          ].map((f) => (
            <div key={f.key}>
              <label className="block text-sm font-medium uppercase tracking-wider text-ink-muted mb-1">
                {f.label}
              </label>
              <input
                value={settings[f.key] || ''}
                onChange={(e) => setSettings({ ...settings, [f.key]: e.target.value })}
                className="w-full px-3 py-2 border border-paper-deep bg-paper/40 text-sm focus:outline-none focus:border-ink focus:bg-white"
              />
            </div>
          ))}
          <button type="submit" className="px-5 py-2.5 bg-cobalt text-white text-sm font-medium hover:bg-cobalt-hover">
            Save Public Settings
          </button>
        </form>
      )}
    </div>
  );
}
