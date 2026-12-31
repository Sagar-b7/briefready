import React from 'react';
import { Link } from 'react-router-dom';

export default function Footer({ settings = {} }) {
  return (
    <footer className="no-print border-t border-paper-rule bg-paper-warm">
      <div className="max-w-[1280px] mx-auto px-5 sm:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-10 border-b border-paper-rule">
          <div className="md:col-span-5">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-cobalt text-white font-display font-bold text-xs">
                BR
              </span>
              <span className="font-display text-xl font-bold text-ink tracking-tight">BriefReady</span>
            </div>
            <p className="text-sm text-ink-muted mt-3 max-w-sm leading-relaxed">
              Practical requirements discovery for teams who build real software. Ask every important question early, keep facts separate from guesses, and export complete FR, NFR, and UML documentation.
            </p>
          </div>

          <div className="md:col-span-2">
            <div className="text-xs font-semibold text-ink uppercase tracking-wider mb-3">Product</div>
            <ul className="space-y-2.5 text-sm text-ink-muted">
              <li><Link to="/" className="hover:text-ink transition-colors">Home</Link></li>
              <li><Link to="/try" className="hover:text-ink transition-colors">Try BriefReady</Link></li>
              <li><Link to="/register" className="hover:text-ink transition-colors">Customer sign up</Link></li>
              <li><Link to="/login" className="hover:text-ink transition-colors">Customer login</Link></li>
              <li><Link to="/developer-login" className="hover:text-ink transition-colors">Developer login</Link></li>
            </ul>
          </div>

          <div className="md:col-span-3">
            <div className="text-xs font-semibold text-ink uppercase tracking-wider mb-3">Deliverables</div>
            <ul className="space-y-2.5 text-sm text-ink-muted">
              <li>Deep developer Q&amp;A</li>
              <li>Verified project briefs</li>
              <li>FR &amp; NFR specifications</li>
              <li>9 exportable UML diagrams</li>
            </ul>
          </div>

          <div className="md:col-span-2">
            <div className="text-xs font-semibold text-ink uppercase tracking-wider mb-3">Contact</div>
            <ul className="space-y-2.5 text-sm text-ink-muted">
              {settings.contact_email ? (
                <li>{settings.contact_email}</li>
              ) : (
                <li className="text-ink-faint text-xs">Not configured yet</li>
              )}
              {settings.contact_phone && <li>{settings.contact_phone}</li>}
              {settings.contact_address && <li>{settings.contact_address}</li>}
            </ul>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-[13.5px] text-ink-muted">
          <div>&copy; {new Date().getFullYear()} BriefReady. All rights reserved.</div>
          <div>Built by Ajay M. Batagurki, Naveen S. Kalmath, Sagar B &amp; Shrihari Kesthi</div>
        </div>
      </div>
    </footer>
  );
}
