import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Menu, X, ChevronRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

export default function Navbar() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const isHome = location.pathname === '/';

  const handleAnchor = (sectionId) => {
    setOpen(false);
    if (isHome) {
      const el = document.getElementById(sectionId);
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    } else {
      navigate(`/#${sectionId}`);
    }
  };

  const handleLogout = async () => {
    await logout();
    setOpen(false);
    navigate('/');
  };

  const dashboardPath = user?.role === 'developer' ? '/developer' : '/dashboard';

  return (
    <header className="no-print sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-paper-rule">
      <div className="max-w-[1280px] mx-auto px-5 sm:px-8 h-[70px] flex items-center justify-between gap-6">
        {/* Left: Crisp wordmark + clean nav links */}
        <div className="flex items-center gap-10">
          <Link to="/" className="flex items-center gap-2 shrink-0 group">
            <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-cobalt text-white font-display font-bold text-sm tracking-tight">
              BR
            </span>
            <span className="font-display font-bold text-[1.2rem] tracking-tight text-ink">
              BriefReady
            </span>
          </Link>

          <nav aria-label="Main Navigation" className="hidden lg:flex items-center gap-7 text-[14px] font-medium text-ink-soft">
            <button type="button" onClick={() => handleAnchor('showcase')} className="hover:text-ink transition-colors">
              Platform
            </button>
            <button type="button" onClick={() => handleAnchor('how-it-works')} className="hover:text-ink transition-colors">
              How it works
            </button>
            <button type="button" onClick={() => handleAnchor('services')} className="hover:text-ink transition-colors">
              Capabilities
            </button>
            <button type="button" onClick={() => handleAnchor('our-work')} className="hover:text-ink transition-colors">
              Examples
            </button>
            <button type="button" onClick={() => handleAnchor('contact')} className="hover:text-ink transition-colors">
              Contact
            </button>
          </nav>
        </div>

        {/* Right: Clean understated Sign in + Pill CTA */}
        <div className="hidden lg:flex items-center gap-5">
          {user ? (
            <>
              <button
                type="button"
                onClick={handleLogout}
                className="text-[14px] font-medium text-ink-soft hover:text-ink transition-colors"
              >
                Sign out
              </button>
              <Link
                to={dashboardPath}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-ink text-white text-[14px] font-medium hover:bg-cobalt transition-colors"
              >
                {user.role === 'developer' ? 'Developer desk' : 'Workspace'}
                <ChevronRight className="w-4 h-4" />
              </Link>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="text-[14px] font-medium text-ink underline underline-offset-4 decoration-paper-deep hover:decoration-ink transition-colors"
              >
                Sign in
              </Link>
              <Link
                to="/try"
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-cobalt text-white text-[14px] font-medium hover:bg-cobalt-hover transition-colors shadow-sm"
              >
                Start a brief
                <ChevronRight className="w-4 h-4" />
              </Link>
            </>
          )}
        </div>

        {/* Mobile menu toggle */}
        <button
          type="button"
          className="lg:hidden p-2 rounded-full border border-paper-rule text-ink hover:bg-paper-warm"
          aria-label="Toggle menu"
          onClick={() => setOpen((v) => !v)}
        >
          {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile drawer */}
      {open && (
        <div className="lg:hidden border-t border-paper-rule bg-white px-5 py-5 space-y-4">
          <div className="flex flex-col gap-3 text-[15px] font-medium text-ink-soft">
            <button type="button" onClick={() => handleAnchor('showcase')} className="text-left py-1 hover:text-ink">
              Platform
            </button>
            <button type="button" onClick={() => handleAnchor('how-it-works')} className="text-left py-1 hover:text-ink">
              How it works
            </button>
            <button type="button" onClick={() => handleAnchor('services')} className="text-left py-1 hover:text-ink">
              Capabilities
            </button>
            <button type="button" onClick={() => handleAnchor('our-work')} className="text-left py-1 hover:text-ink">
              Examples
            </button>
            <button type="button" onClick={() => handleAnchor('contact')} className="text-left py-1 hover:text-ink">
              Contact
            </button>
          </div>
          <div className="pt-4 border-t border-paper-rule flex flex-col gap-2.5">
            {user ? (
              <>
                <Link
                  to={dashboardPath}
                  onClick={() => setOpen(false)}
                  className="text-center py-2.5 rounded-full bg-ink text-white text-sm font-medium"
                >
                  {user.role === 'developer' ? 'Developer desk' : 'My workspace'}
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="py-2.5 rounded-full border border-paper-rule text-sm font-medium text-ink-soft"
                >
                  Sign out
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/try"
                  onClick={() => setOpen(false)}
                  className="text-center py-2.5 rounded-full bg-cobalt text-white text-sm font-medium"
                >
                  Start a brief (no login)
                </Link>
                <Link
                  to="/login"
                  onClick={() => setOpen(false)}
                  className="text-center py-2.5 rounded-full border border-paper-rule text-sm font-medium text-ink"
                >
                  Sign in
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
