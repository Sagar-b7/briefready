import React, { useEffect, useState } from 'react';

export function useReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReduced(mq.matches);
    const listener = (e) => setReduced(e.matches);
    mq.addEventListener?.('change', listener);
    return () => mq.removeEventListener?.('change', listener);
  }, []);
  return reduced;
}

export class SceneErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch() {
    // Graceful fallback to flat SVG diagram
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback || null;
    }
    return this.props.children;
  }
}

export function HeroSvgFallback() {
  return (
    <svg viewBox="0 0 560 360" className="w-full h-full" role="img" aria-label="BriefReady diagram: chat request unfolding into Confirmed, Unclear, Missing trays and a project document">
      <rect x="0" y="0" width="560" height="360" fill="#FAF6EE" />
      <g stroke="#DCD4C3" strokeWidth="1" opacity="0.6">
        {Array.from({ length: 14 }).map((_, i) => (
          <line key={`v${i}`} x1={i * 40} y1="0" x2={i * 40} y2="360" />
        ))}
        {Array.from({ length: 9 }).map((_, i) => (
          <line key={`h${i}`} x1="0" y1={i * 40} x2="560" y2={i * 40} />
        ))}
      </g>
      {/* Request Sheet */}
      <g transform="translate(36,96)">
        <rect x="4" y="6" width="128" height="150" rx="3" fill="#E8E1D3" />
        <rect width="128" height="150" rx="3" fill="#FFFFFF" stroke="#1E2430" strokeWidth="1.5" />
        <text x="14" y="26" fontFamily="IBM Plex Mono, monospace" fontSize="9" fill="#5E6573">REQUEST</text>
        <line x1="14" y1="42" x2="108" y2="42" stroke="#1E2430" strokeWidth="2" />
        <rect x="14" y="54" width="60" height="9" fill="#FDD580" opacity="0.7" />
        <line x1="14" y1="60" x2="112" y2="60" stroke="#3B4252" strokeWidth="2" />
        <line x1="14" y1="78" x2="96" y2="78" stroke="#3B4252" strokeWidth="2" />
        <rect x="14" y="92" width="44" height="9" fill="#FDD580" opacity="0.7" />
        <line x1="14" y1="98" x2="88" y2="98" stroke="#3B4252" strokeWidth="2" />
      </g>
      {/* Connectors */}
      <path d="M168 150 C200 150, 200 90, 224 90" fill="none" stroke="#1F7A4D" strokeWidth="1.8" />
      <path d="M168 172 L224 172" fill="none" stroke="#A86400" strokeWidth="1.8" />
      <path d="M168 194 C200 194, 200 254, 224 254" fill="none" stroke="#C2412D" strokeWidth="1.8" />
      {/* Three trays */}
      <g transform="translate(226,56)">
        <rect width="142" height="62" rx="3" fill="#E8F4EE" stroke="#1F7A4D" strokeWidth="1.6" />
        <text x="14" y="24" fontFamily="IBM Plex Mono, monospace" fontSize="10" fontWeight="600" fill="#1F7A4D">CONFIRMED</text>
        <line x1="14" y1="38" x2="112" y2="38" stroke="#1F7A4D" strokeWidth="2" opacity="0.6" />
        <line x1="14" y1="48" x2="86" y2="48" stroke="#1F7A4D" strokeWidth="2" opacity="0.4" />
      </g>
      <g transform="translate(226,140)">
        <rect width="142" height="62" rx="3" fill="#FDF3E1" stroke="#A86400" strokeWidth="1.6" />
        <text x="14" y="24" fontFamily="IBM Plex Mono, monospace" fontSize="10" fontWeight="600" fill="#A86400">UNCLEAR</text>
        <line x1="14" y1="38" x2="108" y2="38" stroke="#A86400" strokeWidth="2" opacity="0.6" />
        <line x1="14" y1="48" x2="72" y2="48" stroke="#A86400" strokeWidth="2" opacity="0.4" />
      </g>
      <g transform="translate(226,224)">
        <rect width="142" height="62" rx="3" fill="#FBECE9" stroke="#C2412D" strokeWidth="1.6" />
        <text x="14" y="24" fontFamily="IBM Plex Mono, monospace" fontSize="10" fontWeight="600" fill="#C2412D">MISSING</text>
        <line x1="14" y1="38" x2="116" y2="38" stroke="#C2412D" strokeWidth="2" opacity="0.6" />
        <line x1="14" y1="48" x2="90" y2="48" stroke="#C2412D" strokeWidth="2" opacity="0.4" />
      </g>
      {/* Bound Brief / SRS */}
      <path d="M372 172 L408 172" fill="none" stroke="#2447D6" strokeWidth="2" />
      <g transform="translate(410,78)">
        <rect x="6" y="8" width="118" height="190" rx="3" fill="#DCE2F0" />
        <rect width="118" height="190" rx="3" fill="#FFFFFF" stroke="#2447D6" strokeWidth="2" />
        <rect width="14" height="190" rx="2" fill="#2447D6" />
        <text x="26" y="34" fontFamily="Source Serif 4, serif" fontSize="14" fontWeight="600" fill="#1E2430">Verified</text>
        <text x="26" y="52" fontFamily="Source Serif 4, serif" fontSize="14" fontWeight="600" fill="#1E2430">Brief</text>
        <line x1="26" y1="74" x2="100" y2="74" stroke="#1F7A4D" strokeWidth="2.5" />
        <line x1="26" y1="92" x2="96" y2="92" stroke="#DCD4C3" strokeWidth="2" />
        <line x1="26" y1="108" x2="88" y2="108" stroke="#DCD4C3" strokeWidth="2" />
        <line x1="26" y1="132" x2="98" y2="132" stroke="#2447D6" strokeWidth="2" />
        <line x1="26" y1="148" x2="82" y2="148" stroke="#DCD4C3" strokeWidth="2" />
        <rect x="26" y="162" width="66" height="16" fill="#E8F4EE" stroke="#1F7A4D" strokeWidth="1" />
        <text x="33" y="173" fontFamily="IBM Plex Mono, monospace" fontSize="7.5" fontWeight="600" fill="#1F7A4D">CONFIRMED</text>
      </g>
    </svg>
  );
}
