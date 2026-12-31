import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Shield, UserPlus, LogIn } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

export function RegisterPage() {
  const { registerCustomer } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    full_name: '',
    email: '',
    phone: '',
    password: '',
    confirm_password: '',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const onSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await registerCustomer(form);
      navigate('/dashboard');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-lg mx-auto px-4 py-14">
      <div className="paper-panel p-7 sm:p-8">
        <div className="inline-flex items-center gap-1.5 text-sm font-medium uppercase tracking-wider text-cobalt">
          <UserPlus className="w-3.5 h-3.5" /> Customer Account
        </div>
        <h1 className="font-serif text-3xl font-semibold text-ink mt-1">
          Register as Customer
        </h1>
        <p className="text-sm text-ink-muted mt-1.5">
          Create a customer account to submit project requests, answer clarification questions, confirm requirements, and access your SRS.
        </p>

        <form onSubmit={onSubmit} className="mt-6 space-y-4">
          <div>
            <label className="block text-sm font-medium uppercase tracking-wider text-ink-muted mb-1">Full Name</label>
            <input
              required
              value={form.full_name}
              onChange={(e) => setForm({ ...form, full_name: e.target.value })}
              className="w-full px-3 py-2.5 border border-paper-deep bg-paper/40 text-sm focus:outline-none focus:border-ink focus:bg-white"
            />
          </div>
          <div>
            <label className="block text-sm font-medium uppercase tracking-wider text-ink-muted mb-1">Email Address</label>
            <input
              required
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="w-full px-3 py-2.5 border border-paper-deep bg-paper/40 text-sm focus:outline-none focus:border-ink focus:bg-white"
            />
          </div>
          <div>
            <label className="block text-sm font-medium uppercase tracking-wider text-ink-muted mb-1">Contact Number (optional)</label>
            <input
              type="text"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="w-full px-3 py-2.5 border border-paper-deep bg-paper/40 text-sm focus:outline-none focus:border-ink focus:bg-white"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium uppercase tracking-wider text-ink-muted mb-1">Password</label>
              <input
                required
                minLength={8}
                type="password"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                className="w-full px-3 py-2.5 border border-paper-deep bg-paper/40 text-sm focus:outline-none focus:border-ink focus:bg-white"
              />
            </div>
            <div>
              <label className="block text-sm font-medium uppercase tracking-wider text-ink-muted mb-1">Confirm Password</label>
              <input
                required
                minLength={8}
                type="password"
                value={form.confirm_password}
                onChange={(e) => setForm({ ...form, confirm_password: e.target.value })}
                className="w-full px-3 py-2.5 border border-paper-deep bg-paper/40 text-sm focus:outline-none focus:border-ink focus:bg-white"
              />
            </div>
          </div>

          {error && (
            <div className="p-3 text-xs font-mono text-missing bg-missing-bg border border-missing-border">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-full bg-cobalt text-white text-sm font-medium hover:bg-cobalt-hover disabled:opacity-50 transition-colors"
          >
            {loading ? 'Creating account…' : 'Create Customer Account'}
          </button>
        </form>

        <div className="mt-5 pt-4 border-t border-paper-rule text-[13.5px] text-ink-muted flex items-center justify-between">
          <span>Already registered? <Link to="/login" className="text-cobalt underline">Customer Login</Link></span>
          <Link to="/try" className="text-ink-soft hover:underline">Try without login</Link>
        </div>
      </div>
    </div>
  );
}

export function CustomerLoginPage() {
  const { loginCustomer } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const onSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await loginCustomer(form);
      navigate('/dashboard');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-16">
      <div className="paper-panel p-7 sm:p-8">
        <div className="inline-flex items-center gap-1.5 text-sm font-medium uppercase tracking-wider text-cobalt">
          <LogIn className="w-3.5 h-3.5" /> Customer Portal
        </div>
        <h1 className="font-serif text-3xl font-semibold text-ink mt-1">
          Customer Login
        </h1>
        <p className="text-sm text-ink-muted mt-1">Sign in to view your submitted projects, respond to questions, and confirm requirements.</p>

        <form onSubmit={onSubmit} className="mt-6 space-y-4">
          <div>
            <label className="block text-sm font-medium uppercase tracking-wider text-ink-muted mb-1">Email</label>
            <input
              required
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="w-full px-3 py-2.5 border border-paper-deep bg-paper/40 text-sm focus:outline-none focus:border-ink focus:bg-white"
            />
          </div>
          <div>
            <label className="block text-sm font-medium uppercase tracking-wider text-ink-muted mb-1">Password</label>
            <input
              required
              type="password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              className="w-full px-3 py-2.5 border border-paper-deep bg-paper/40 text-sm focus:outline-none focus:border-ink focus:bg-white"
            />
          </div>

          {error && (
            <div className="p-3 text-xs font-mono text-missing bg-missing-bg border border-missing-border">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-full bg-ink text-white text-sm font-medium hover:bg-cobalt disabled:opacity-50 transition-colors"
          >
            {loading ? 'Signing in…' : 'Sign In as Customer'}
          </button>
        </form>

        <div className="mt-5 pt-4 border-t border-paper-rule flex items-center justify-between text-[13.5px] text-ink-muted">
          <Link to="/register" className="text-cobalt underline">Create customer account</Link>
          <Link to="/developer-login" className="text-ink-soft hover:text-ink underline">Developer Login →</Link>
        </div>
      </div>
    </div>
  );
}

export function DeveloperLoginPage() {
  const { loginDeveloper } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const onSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await loginDeveloper(form);
      navigate('/developer');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-16">
      <div className="paper-panel p-7 sm:p-8 border-t-4 border-t-ink">
        <div className="inline-flex items-center gap-1.5 text-sm font-medium uppercase tracking-wider text-ink">
          <Shield className="w-3.5 h-3.5 text-cobalt" /> Website Owner Access
        </div>
        <h1 className="font-serif text-3xl font-semibold text-ink mt-1">
          Developer Login
        </h1>
        <p className="text-sm text-ink-muted mt-1">
          Restricted owner login. Public developer registration is disabled — initial account is seeded via server environment variables.
        </p>

        <form onSubmit={onSubmit} className="mt-6 space-y-4">
          <div>
            <label className="block text-sm font-medium uppercase tracking-wider text-ink-muted mb-1">Developer Email</label>
            <input
              required
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="w-full px-3 py-2.5 border border-paper-deep bg-paper/40 text-sm focus:outline-none focus:border-ink focus:bg-white"
            />
          </div>
          <div>
            <label className="block text-sm font-medium uppercase tracking-wider text-ink-muted mb-1">Password</label>
            <input
              required
              type="password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              className="w-full px-3 py-2.5 border border-paper-deep bg-paper/40 text-sm focus:outline-none focus:border-ink focus:bg-white"
            />
          </div>

          {error && (
            <div className="p-3 text-xs font-mono text-missing bg-missing-bg border border-missing-border">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-full bg-cobalt text-white text-sm font-medium hover:bg-cobalt-hover disabled:opacity-50 transition-colors"
          >
            {loading ? 'Authenticating…' : 'Sign In as Developer'}
          </button>
        </form>

        <div className="mt-5 pt-4 border-t border-paper-rule text-[13.5px] text-ink-muted">
          <Link to="/login" className="text-ink-soft hover:underline">← Back to Customer Login</Link>
        </div>
      </div>
    </div>
  );
}
