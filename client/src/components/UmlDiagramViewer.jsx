import React, { useRef, useState } from 'react';
import { Code2, Copy, CheckCheck, Download, Eye } from 'lucide-react';

const PALETTE = {
  ink: '#111827',
  soft: '#374151',
  muted: '#6B7280',
  border: '#D1D5DB',
  bgSoft: '#F8FAFC',
  cobalt: '#0B5CFF',
  cobaltBg: '#EFF5FF',
  cobaltBorder: '#BFDBFE',
  terra: '#C95534',
  terraBg: '#FEF2EE',
  teal: '#0F766E',
  tealBg: '#F0FDFA',
};

function ArrowDefs() {
  return (
    <defs>
      <marker id="arr-blue" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
        <path d="M 0 1 L 10 5 L 0 9 z" fill={PALETTE.cobalt} />
      </marker>
      <marker id="arr-muted" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
        <path d="M 0 1 L 10 5 L 0 9 z" fill={PALETTE.muted} />
      </marker>
      <marker id="arr-terra" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
        <path d="M 0 1 L 10 5 L 0 9 z" fill={PALETTE.terra} />
      </marker>
    </defs>
  );
}

function StickActor({ x, y, label }) {
  return (
    <g transform={`translate(${x}, ${y})`}>
      <circle cx="0" cy="-22" r="9" fill="#FFFFFF" stroke={PALETTE.ink} strokeWidth="2" />
      <line x1="0" y1="-13" x2="0" y2="12" stroke={PALETTE.ink} strokeWidth="2" />
      <line x1="-15" y1="-4" x2="15" y2="-4" stroke={PALETTE.ink} strokeWidth="2" />
      <line x1="0" y1="12" x2="-12" y2="28" stroke={PALETTE.ink} strokeWidth="2" />
      <line x1="0" y1="12" x2="12" y2="28" stroke={PALETTE.ink} strokeWidth="2" />
      <text x="0" y="45" textAnchor="middle" fontSize="11.5" fontWeight="600" fill={PALETTE.ink} fontFamily="Inter, sans-serif">
        {label}
      </text>
    </g>
  );
}

export function UmlSvgGraphic({ diagram, svgRef }) {
  const m = diagram?.model || {};
  const W = 820;
  const H = 470;

  let body = null;

  if (m.kind === 'use_case') {
    const ucs = (m.useCases || []).slice(0, 10);
    const gap = Math.min(36, 360 / Math.max(ucs.length, 1));
    const exts = (m.externalActors || []).slice(0, 3);
    body = (
      <>
        <rect x="190" y="24" width="430" height="422" rx="16" fill={PALETTE.bgSoft} stroke={PALETTE.cobalt} strokeWidth="1.8" />
        <text x="405" y="50" textAnchor="middle" fontSize="14" fontWeight="700" fill={PALETTE.cobalt} fontFamily="Inter, sans-serif">
          {m.systemName}
        </text>
        <StickActor x={84} y={162} label={m.primaryActor} />
        <StickActor x={84} y={358} label={m.secondaryActor} />
        {ucs.map((uc, idx) => {
          const cy = 84 + idx * gap;
          const isAdmin = /manage|approve|accept|view activity|fulfill/i.test(uc);
          return (
            <g key={uc}>
              <line
                x1={104}
                y1={isAdmin ? 352 : 156}
                x2={228}
                y2={cy}
                stroke={isAdmin ? PALETTE.terra : PALETTE.cobalt}
                strokeWidth="1.3"
                opacity="0.7"
              />
              <rect
                x="228"
                y={cy - 14}
                width="354"
                height="28"
                rx="14"
                fill="#FFFFFF"
                stroke={isAdmin ? PALETTE.terra : PALETTE.cobaltBorder}
                strokeWidth="1.5"
              />
              <text x="405" y={cy + 4} textAnchor="middle" fontSize="11.5" fontWeight="500" fill={PALETTE.ink} fontFamily="Inter, sans-serif">
                {uc}
              </text>
            </g>
          );
        })}
        {exts.map((ext, idx) => {
          const ey = 126 + idx * 116;
          const targetCy = 84 + Math.min(idx + 2, Math.max(0, ucs.length - 1)) * gap;
          return (
            <g key={ext}>
              <line
                x1={582}
                y1={targetCy}
                x2={658}
                y2={ey}
                stroke={PALETTE.muted}
                strokeWidth="1.3"
                strokeDasharray="4 4"
                markerEnd="url(#arr-muted)"
              />
              <rect x="660" y={ey - 22} width="140" height="44" rx="10" fill={PALETTE.terraBg} stroke={PALETTE.terra} strokeWidth="1.4" />
              <text x="730" y={ey + 4} textAnchor="middle" fontSize="11" fontWeight="600" fill={PALETTE.terra} fontFamily="Inter, sans-serif">
                {ext}
              </text>
            </g>
          );
        })}
      </>
    );
  } else if (m.kind === 'activity') {
    const steps = m.steps || [];
    const gap = Math.min(54, 415 / Math.max(steps.length, 1));
    const cx = 360;
    body = steps.map((s, idx) => {
      const cy = 40 + idx * gap;
      const nextCy = 40 + (idx + 1) * gap;
      const isDec = s.kind === 'decision';
      const isTerm = s.kind === 'start' || s.kind === 'end';
      return (
        <g key={s.id}>
          {isDec ? (
            <>
              <polygon
                points={`${cx},${cy - 20} ${cx + 128},${cy} ${cx},${cy + 20} ${cx - 128},${cy}`}
                fill={PALETTE.terraBg}
                stroke={PALETTE.terra}
                strokeWidth="1.6"
              />
              <text x={cx} y={cy + 4} textAnchor="middle" fontSize="11" fontWeight="600" fill={PALETTE.ink} fontFamily="Inter, sans-serif">
                {s.label}
              </text>
              <line
                x1={cx + 128}
                y1={cy}
                x2={560}
                y2={cy}
                stroke={PALETTE.muted}
                strokeWidth="1.3"
                strokeDasharray="4 4"
                markerEnd="url(#arr-muted)"
              />
              <rect x="564" y={cy - 15} width="166" height="30" rx="8" fill="#FFFFFF" stroke={PALETTE.border} strokeWidth="1.4" />
              <text x="647" y={cy + 4} textAnchor="middle" fontSize="11" fill={PALETTE.muted} fontFamily="Inter, sans-serif">
                No: {s.no || 'Retry'}
              </text>
            </>
          ) : (
            <>
              <rect
                x={cx - 150}
                y={cy - 16}
                width="300"
                height="32"
                rx={isTerm ? 16 : 8}
                fill={isTerm ? PALETTE.cobaltBg : '#FFFFFF'}
                stroke={isTerm ? PALETTE.cobalt : PALETTE.ink}
                strokeWidth="1.6"
              />
              <text x={cx} y={cy + 4} textAnchor="middle" fontSize="12" fontWeight="600" fill={PALETTE.ink} fontFamily="Inter, sans-serif">
                {s.label}
              </text>
            </>
          )}
          {idx < steps.length - 1 && (
            <line
              x1={cx}
              y1={cy + (isDec ? 20 : 16)}
              x2={cx}
              y2={nextCy - (steps[idx + 1].kind === 'decision' ? 20 : 16) - 2}
              stroke={PALETTE.cobalt}
              strokeWidth="1.5"
              markerEnd="url(#arr-blue)"
            />
          )}
        </g>
      );
    });
  } else if (m.kind === 'sequence') {
    const parts = m.participants || [];
    const msgs = (m.messages || []).slice(0, 12);
    const colW = (W - 60) / Math.max(parts.length, 1);
    const mGap = Math.min(31, 355 / Math.max(msgs.length, 1));
    body = (
      <>
        {parts.map((p, i) => {
          const px = 30 + colW * i + colW / 2;
          return (
            <g key={p}>
              <line x1={px} y1="62" x2={px} y2="444" stroke={PALETTE.border} strokeWidth="1.4" strokeDasharray="5 5" />
              <rect x={px - 62} y="24" width="124" height="38" rx="10" fill={PALETTE.cobaltBg} stroke={PALETTE.cobalt} strokeWidth="1.6" />
              <text x={px} y="47" textAnchor="middle" fontSize="11.5" fontWeight="700" fill={PALETTE.ink} fontFamily="Inter, sans-serif">
                {p}
              </text>
            </g>
          );
        })}
        {msgs.map((msg, i) => {
          const my = 88 + i * mGap;
          const x1 = 30 + colW * msg.from + colW / 2;
          const x2 = 30 + colW * msg.to + colW / 2;
          const dashed = msg.to < msg.from;
          const midX = (x1 + x2) / 2;
          return (
            <g key={i}>
              <line
                x1={x1}
                y1={my}
                x2={x2}
                y2={my}
                stroke={dashed ? PALETTE.muted : PALETTE.cobalt}
                strokeWidth="1.6"
                strokeDasharray={dashed ? '4 4' : undefined}
                markerEnd={dashed ? 'url(#arr-muted)' : 'url(#arr-blue)'}
              />
              <rect x={midX - 96} y={my - 17} width="192" height="14" rx="4" fill="#FFFFFF" opacity="0.92" />
              <text x={midX} y={my - 6} textAnchor="middle" fontSize="10" fontWeight="500" fill={PALETTE.ink} fontFamily="Inter, sans-serif">
                {i + 1}. {msg.label}
              </text>
            </g>
          );
        })}
      </>
    );
  } else if (m.kind === 'class') {
    const classes = (m.classes || []).slice(0, 6);
    const cols = 3;
    const cardW = 240;
    const cardH = 148;
    body = (
      <>
        {classes.map((c, i) => {
          const cx = 30 + (i % cols) * 260;
          const cy = 24 + Math.floor(i / cols) * 172;
          return (
            <g key={c.name}>
              <rect x={cx} y={cy} width={cardW} height={cardH} rx="10" fill="#FFFFFF" stroke={PALETTE.ink} strokeWidth="1.5" />
              <rect x={cx} y={cy} width={cardW} height="30" rx="10" fill={PALETTE.cobaltBg} stroke={PALETTE.ink} strokeWidth="1.5" />
              <text x={cx + cardW / 2} y={cy + 20} textAnchor="middle" fontSize="12.5" fontWeight="700" fill={PALETTE.cobalt} fontFamily="Inter, sans-serif">
                {c.name}
              </text>
              {(c.attrs || []).slice(0, 4).map((a, ai) => (
                <text key={a} x={cx + 12} y={cy + 50 + ai * 16} fontSize="10.5" fill={PALETTE.soft} fontFamily="JetBrains Mono, monospace">
                  + {a}
                </text>
              ))}
              <line x1={cx} y1={cy + 110} x2={cx + cardW} y2={cy + 110} stroke={PALETTE.border} strokeWidth="1" />
              {(c.methods || []).slice(0, 2).map((fn, fi) => (
                <text key={fn} x={cx + 12} y={cy + 126 + fi * 14} fontSize="10.2" fill={PALETTE.teal} fontFamily="JetBrains Mono, monospace">
                  + {fn}
                </text>
              ))}
            </g>
          );
        })}
        <rect x="30" y="382" width="760" height="64" rx="12" fill={PALETTE.bgSoft} stroke={PALETTE.border} strokeWidth="1.2" />
        <text x="48" y="406" fontSize="11.5" fontWeight="700" fill={PALETTE.ink} fontFamily="Inter, sans-serif">
          Relationships
        </text>
        <text x="48" y="427" fontSize="10.5" fill={PALETTE.soft} fontFamily="JetBrains Mono, monospace">
          {(m.relations || []).map((r) => `${r.from} → ${r.to} (${r.label})`).join('   •   ')}
        </text>
      </>
    );
  } else if (m.kind === 'er') {
    const entities = (m.entities || []).slice(0, 8);
    const cols = 4;
    const cardW = 178;
    const cardH = 148;
    body = (
      <>
        {entities.map((e, i) => {
          const cx = 30 + (i % cols) * 194;
          const cy = 28 + Math.floor(i / cols) * 172;
          return (
            <g key={e.name}>
              <rect x={cx} y={cy} width={cardW} height={cardH} rx="10" fill="#FFFFFF" stroke={PALETTE.teal} strokeWidth="1.6" />
              <rect x={cx} y={cy} width={cardW} height="30" rx="10" fill={PALETTE.tealBg} stroke={PALETTE.teal} strokeWidth="1.6" />
              <text x={cx + cardW / 2} y={cy + 20} textAnchor="middle" fontSize="11.5" fontWeight="700" fill={PALETTE.teal} fontFamily="JetBrains Mono, monospace">
                {e.name}
              </text>
              {(e.cols || []).slice(0, 5).map((col, ci) => (
                <text key={col} x={cx + 10} y={cy + 50 + ci * 18} fontSize="10" fill={PALETTE.ink} fontFamily="JetBrains Mono, monospace">
                  {col}
                </text>
              ))}
            </g>
          );
        })}
        <rect x="30" y="384" width="760" height="60" rx="12" fill={PALETTE.bgSoft} stroke={PALETTE.border} strokeWidth="1.2" />
        <text x="48" y="408" fontSize="11.5" fontWeight="700" fill={PALETTE.ink} fontFamily="Inter, sans-serif">
          Cardinalities &amp; Foreign Keys
        </text>
        <text x="48" y="429" fontSize="10" fill={PALETTE.soft} fontFamily="JetBrains Mono, monospace">
          {(m.relations || []).map((r) => `${r.from} [${r.card}] ${r.to}`).join('   |   ')}
        </text>
      </>
    );
  } else if (m.kind === 'state') {
    const mainNodes = (m.nodes || []).filter((n) => !n.branch);
    const branch = (m.nodes || []).find((n) => n.branch);
    const gap = 740 / Math.max(mainNodes.length, 1);
    const cy = 190;
    body = (
      <>
        <text x="410" y="64" textAnchor="middle" fontSize="15" fontWeight="700" fill={PALETTE.ink} fontFamily="Inter, sans-serif">
          {m.entity}
        </text>
        {mainNodes.map((n, i) => {
          const nx = 40 + i * gap + gap / 2;
          const isFinal = i === mainNodes.length - 1;
          return (
            <g key={n.id}>
              <rect
                x={nx - 60}
                y={cy - 28}
                width="120"
                height="56"
                rx="18"
                fill={isFinal ? PALETTE.tealBg : PALETTE.cobaltBg}
                stroke={isFinal ? PALETTE.teal : PALETTE.cobalt}
                strokeWidth="1.8"
              />
              <text x={nx} y={cy + 5} textAnchor="middle" fontSize="11.5" fontWeight="700" fill={PALETTE.ink} fontFamily="Inter, sans-serif">
                {n.label}
              </text>
              {i < mainNodes.length - 1 && (
                <line
                  x1={nx + 60}
                  y1={cy}
                  x2={nx + gap - 62}
                  y2={cy}
                  stroke={PALETTE.cobalt}
                  strokeWidth="1.8"
                  markerEnd="url(#arr-blue)"
                />
              )}
            </g>
          );
        })}
        {branch && (
          <g>
            <line x1="410" y1={cy + 28} x2="410" y2="322" stroke={PALETTE.terra} strokeWidth="1.6" strokeDasharray="5 4" markerEnd="url(#arr-terra)" />
            <text x="424" y="278" fontSize="11" fill={PALETTE.muted} fontFamily="Inter, sans-serif">
              Cancel / Timeout / Refund
            </text>
            <rect x="315" y="328" width="190" height="56" rx="18" fill={PALETTE.terraBg} stroke={PALETTE.terra} strokeWidth="1.8" />
            <text x="410" y="361" textAnchor="middle" fontSize="12" fontWeight="700" fill={PALETTE.terra} fontFamily="Inter, sans-serif">
              {branch.label}
            </text>
          </g>
        )}
      </>
    );
  } else if (m.kind === 'component') {
    const groups = m.groups || [];
    const colW = 234;
    body = groups.map((g, i) => {
      const gx = 36 + i * 256;
      return (
        <g key={g.title}>
          <rect x={gx} y="66" width={colW} height="330" rx="16" fill={PALETTE.bgSoft} stroke={i === 1 ? PALETTE.cobalt : PALETTE.border} strokeWidth="1.6" />
          <text x={gx + colW / 2} y="98" textAnchor="middle" fontSize="13.5" fontWeight="700" fill={i === 1 ? PALETTE.cobalt : PALETTE.ink} fontFamily="Inter, sans-serif">
            {g.title}
          </text>
          {(g.nodes || []).map((node, j) => {
            const ny = 128 + j * 82;
            return (
              <g key={node}>
                <rect x={gx + 22} y={ny} width={colW - 44} height="54" rx="10" fill="#FFFFFF" stroke={PALETTE.ink} strokeWidth="1.4" />
                <text x={gx + colW / 2} y={ny + 31} textAnchor="middle" fontSize="11.5" fontWeight="600" fill={PALETTE.ink} fontFamily="Inter, sans-serif">
                  {node}
                </text>
              </g>
            );
          })}
          {i < groups.length - 1 && (
            <line x1={gx + colW} y1="230" x2={gx + colW + 20} y2="230" stroke={PALETTE.cobalt} strokeWidth="2" markerEnd="url(#arr-blue)" />
          )}
        </g>
      );
    });
  } else if (m.kind === 'deployment') {
    const nodes = m.nodes || [];
    const gap = 750 / Math.max(nodes.length, 1);
    const cy = 232;
    body = nodes.map((n, i) => {
      const nx = 35 + i * gap;
      const nw = gap - 22;
      return (
        <g key={n.title}>
          <rect
            x={nx}
            y={cy - 54}
            width={nw}
            height="108"
            rx="14"
            fill={i === 2 ? PALETTE.cobaltBg : '#FFFFFF'}
            stroke={i === 2 ? PALETTE.cobalt : PALETTE.ink}
            strokeWidth="1.6"
          />
          <text x={nx + nw / 2} y={cy - 8} textAnchor="middle" fontSize="12" fontWeight="700" fill={PALETTE.ink} fontFamily="Inter, sans-serif">
            {n.title}
          </text>
          <text x={nx + nw / 2} y={cy + 18} textAnchor="middle" fontSize="10.5" fill={PALETTE.muted} fontFamily="JetBrains Mono, monospace">
            {n.sub}
          </text>
          {i < nodes.length - 1 && (
            <line x1={nx + nw} y1={cy} x2={nx + nw + 20} y2={cy} stroke={PALETTE.cobalt} strokeWidth="1.8" markerEnd="url(#arr-blue)" />
          )}
        </g>
      );
    });
  } else {
    // architecture
    const layers = m.layers || [];
    const fills = [PALETTE.cobaltBg, '#F3F4F6', PALETTE.terraBg, PALETTE.tealBg, '#F8FAFC'];
    const strokes = [PALETTE.cobalt, PALETTE.ink, PALETTE.terra, PALETTE.teal, PALETTE.muted];
    body = layers.map((l, i) => {
      const ly = 42 + i * 82;
      return (
        <g key={l.label}>
          <rect x="64" y={ly} width="692" height="60" rx="14" fill={fills[i % fills.length]} stroke={strokes[i % strokes.length]} strokeWidth="1.6" />
          <text x="92" y={ly + 25} fontSize="13.5" fontWeight="700" fill={PALETTE.ink} fontFamily="Inter, sans-serif">
            {l.label}
          </text>
          <text x="92" y={ly + 45} fontSize="11.5" fill={PALETTE.soft} fontFamily="Inter, sans-serif">
            {l.detail}
          </text>
          {i < layers.length - 1 && (
            <line x1="410" y1={ly + 60} x2="410" y2={ly + 80} stroke={PALETTE.cobalt} strokeWidth="1.8" markerEnd="url(#arr-blue)" />
          )}
        </g>
      );
    });
  }

  return (
    <svg
      ref={svgRef}
      viewBox={`0 0 ${W} ${H}`}
      xmlns="http://www.w3.org/2000/svg"
      className="w-full h-auto bg-white rounded-xl"
    >
      <ArrowDefs />
      <rect width={W} height={H} fill="#FFFFFF" />
      {body}
    </svg>
  );
}

/**
 * Progressive-disclosure UML viewer: displays ONLY the selected diagram,
 * hides Mermaid source code behind a toggle, and provides instant SVG/Copy exports.
 */
export default function UmlDiagramViewer({ diagrams = [], activeId, onSelect }) {
  const [internalId, setInternalId] = useState(diagrams[0]?.id || 'use_case');
  const [showCode, setShowCode] = useState(false);
  const [copied, setCopied] = useState(false);
  const svgRef = useRef(null);

  if (!diagrams.length) return null;

  const currentId = activeId || internalId;
  const setCurrent = (id) => {
    setInternalId(id);
    if (onSelect) onSelect(id);
  };
  const current = diagrams.find((d) => d.id === currentId) || diagrams[0];

  const handleCopyMermaid = async () => {
    await navigator.clipboard.writeText(current.mermaid || '');
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  const handleDownloadSvg = () => {
    if (!svgRef.current) return;
    const xml = new XMLSerializer().serializeToString(svgRef.current);
    const blob = new Blob([xml], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `BriefReady-${current.id}.svg`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      {/* Selector pills — clean single horizontal row */}
      <div className="flex flex-wrap items-center gap-1.5">
        {diagrams.map((d) => (
          <button
            key={d.id}
            type="button"
            onClick={() => setCurrent(d.id)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors ${
              d.id === current.id
                ? 'bg-ink text-white'
                : 'bg-paper-warm text-ink-soft hover:bg-paper-rule hover:text-ink'
            }`}
          >
            {d.short || d.title}
          </button>
        ))}
      </div>

      {/* Single focused diagram canvas */}
      <div className="border border-paper-rule rounded-2xl bg-white overflow-hidden">
        <div className="px-5 py-3.5 border-b border-paper-rule flex flex-wrap items-center justify-between gap-3 bg-paper-warm/60">
          <div>
            <h4 className="font-display font-semibold text-ink text-base">{current.title}</h4>
            <p className="text-[13.5px] text-ink-muted">{current.summary}</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowCode((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border border-paper-deep bg-white text-ink-soft hover:text-ink hover:border-ink transition-colors"
            >
              {showCode ? <Eye className="w-3.5 h-3.5" /> : <Code2 className="w-3.5 h-3.5" />}
              {showCode ? 'Visual view' : 'Mermaid code'}
            </button>
            <button
              type="button"
              onClick={handleCopyMermaid}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border border-paper-deep bg-white text-ink-soft hover:text-ink hover:border-ink transition-colors"
            >
              {copied ? <CheckCheck className="w-3.5 h-3.5 text-confirmed" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? 'Copied' : 'Copy'}
            </button>
            {!showCode && (
              <button
                type="button"
                onClick={handleDownloadSvg}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium bg-cobalt text-white hover:bg-cobalt-hover transition-colors"
              >
                <Download className="w-3.5 h-3.5" /> SVG
              </button>
            )}
          </div>
        </div>

        <div className="p-4 overflow-x-auto">
          {showCode ? (
            <pre className="p-4 rounded-xl bg-paper-warm text-xs font-mono text-ink leading-relaxed overflow-x-auto border border-paper-rule">
              {current.mermaid}
            </pre>
          ) : (
            <div className="min-w-[640px]">
              <UmlSvgGraphic diagram={current} svgRef={svgRef} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
