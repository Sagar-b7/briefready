import React from 'react';
import { Canvas } from '@react-three/fiber';
import { ContactShadows, Html, Line, OrbitControls, RoundedBox } from '@react-three/drei';
import { SceneErrorBoundary, useReducedMotion } from './SceneErrorBoundary.jsx';

export const WORKFLOW_STATIONS = [
  {
    id: 0,
    num: '01',
    title: 'Client Request',
    short: 'Request',
    color: '#1E2430',
    bg: '#FFFFFF',
    pos: [-3.5, 0.25, 0.5],
    height: 0.45,
    description: 'The client pastes one informal message (or speaks in English and reviews the text). BriefReady stores the exact original wording verbatim.',
  },
  {
    id: 1,
    num: '02',
    title: 'AI Analysis',
    short: 'Analysis',
    color: '#2447D6',
    bg: '#EDF1FD',
    pos: [-2.1, 0.35, -0.35],
    height: 0.65,
    description: 'Structured JSON extraction proposes items. Ordinary code verifies every quote verbatim, checks vague wording, and adds missing decision slots.',
  },
  {
    id: 2,
    num: '03',
    title: 'Clarification',
    short: 'Clarify',
    color: '#A86400',
    bg: '#FDF3E1',
    pos: [-0.7, 0.4, 0.45],
    height: 0.72,
    description: 'Prioritised plain-English questions link directly to unclear phrases and missing slots. Clients answer without technical jargon.',
  },
  {
    id: 3,
    num: '04',
    title: 'Client Confirmation',
    short: 'Confirm',
    color: '#1F7A4D',
    bg: '#E8F4EE',
    pos: [0.7, 0.48, -0.35],
    height: 0.88,
    description: 'Clients review updated requirements and explicitly confirm them. Unresolved important items block final specification generation.',
  },
  {
    id: 4,
    num: '05',
    title: 'Brief & Checklist',
    short: 'Brief',
    color: '#3B4252',
    bg: '#F1ECE0',
    pos: [2.1, 0.52, 0.4],
    height: 0.95,
    description: 'An editable project brief (with "To be confirmed" placeholders where open) and deliverables checklist ready to copy or share.',
  },
  {
    id: 5,
    num: '06',
    title: 'SRS Generation',
    short: 'SRS',
    color: '#2447D6',
    bg: '#2447D6',
    pos: [3.55, 0.72, -0.2],
    height: 1.38,
    description: 'Only after confirmation: generate, edit, version, and export a clean DOCX/PDF SRS containing strictly Functional & Non-Functional Requirements.',
  },
];

function StationsScene({ activeIndex, onSelect }) {
  const pathPoints = WORKFLOW_STATIONS.map((s) => [s.pos[0], 0.14, s.pos[2]]);

  return (
    <group position={[0, -0.35, 0]}>
      <RoundedBox args={[9.0, 0.14, 3.0]} radius={0.04} smoothness={2} position={[0, -0.07, 0]} receiveShadow>
        <meshStandardMaterial color="#F1ECE0" roughness={0.96} />
      </RoundedBox>
      <Line points={pathPoints} color="#2447D6" lineWidth={2.2} />

      {WORKFLOW_STATIONS.map((st, idx) => {
        const isSelected = idx === activeIndex;
        const isFinal = idx === 5;
        return (
          <group
            key={st.id}
            position={[st.pos[0], st.height / 2, st.pos[2]]}
            onClick={(e) => {
              e.stopPropagation();
              onSelect(idx);
            }}
          >
            <RoundedBox
              args={[0.92, st.height + (isSelected ? 0.18 : 0), 0.92]}
              radius={0.04}
              smoothness={2}
              castShadow
              receiveShadow
            >
              <meshStandardMaterial
                color={isFinal ? '#2447D6' : isSelected ? '#FFFFFF' : st.bg}
                roughness={0.85}
              />
            </RoundedBox>
            {/* Accent cap */}
            <mesh position={[0, (st.height + (isSelected ? 0.18 : 0)) / 2 + 0.03, 0]}>
              <boxGeometry args={[0.94, 0.06, 0.94]} />
              <meshStandardMaterial color={isSelected ? '#2447D6' : st.color} roughness={0.8} />
            </mesh>
            <Html position={[0, st.height / 2 + (isSelected ? 0.44 : 0.34), 0]} center distanceFactor={9}>
              <button
                type="button"
                onClick={() => onSelect(idx)}
                className={`px-2 py-0.5 border text-sm font-medium uppercase tracking-wider whitespace-nowrap transition-colors ${
                  isSelected
                    ? 'bg-[#1E2430] text-white border-[#1E2430]'
                    : isFinal
                      ? 'bg-[#2447D6] text-white border-[#2447D6]'
                      : 'bg-white text-[#1E2430] border-[#DCD4C3] hover:border-[#2447D6]'
                }`}
              >
                {st.num} {st.short}
              </button>
            </Html>
          </group>
        );
      })}
      <ContactShadows position={[0, 0.01, 0]} opacity={0.25} scale={11} blur={2.4} far={4} color="#1E2430" />
    </group>
  );
}

function WorkflowSvgFallback({ activeIndex, onSelect }) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 p-4 bg-paper border border-paper-rule">
      {WORKFLOW_STATIONS.map((st, idx) => (
        <button
          key={st.id}
          type="button"
          onClick={() => onSelect(idx)}
          className={`p-3 border text-left transition-colors ${
            idx === activeIndex
              ? 'border-ink bg-white shadow-sm'
              : idx === 5
                ? 'border-cobalt bg-cobalt-bg'
                : 'border-paper-rule bg-paper-sheet hover:border-cobalt'
          }`}
        >
          <div className="font-mono text-xs text-ink-faint">{st.num}</div>
          <div className="font-medium text-sm text-ink mt-1">{st.title}</div>
        </button>
      ))}
    </div>
  );
}

export default function WorkflowPath3D({ activeIndex = 0, onSelect }) {
  const reduced = useReducedMotion();

  if (reduced) {
    return <WorkflowSvgFallback activeIndex={activeIndex} onSelect={onSelect} />;
  }

  return (
    <SceneErrorBoundary fallback={<WorkflowSvgFallback activeIndex={activeIndex} onSelect={onSelect} />}>
      <div className="w-full h-[290px] sm:h-[330px] bg-paper/70 border border-paper-rule relative cursor-grab active:cursor-grabbing">
        <Canvas shadows dpr={[1, 1.8]} camera={{ position: [0, 3.2, 7.6], fov: 36 }}>
          <color attach="background" args={['#FAF6EE']} />
          <ambientLight intensity={0.95} />
          <directionalLight position={[5, 8, 5]} intensity={0.88} castShadow />
          <StationsScene activeIndex={activeIndex} onSelect={onSelect} />
          <OrbitControls
            enableZoom={false}
            enablePan={false}
            minPolarAngle={Math.PI / 4.2}
            maxPolarAngle={Math.PI / 2.3}
            minAzimuthAngle={-0.55}
            maxAzimuthAngle={0.55}
          />
        </Canvas>
        <div className="absolute bottom-2 left-3 text-sm font-medium uppercase tracking-wider text-ink-faint pointer-events-none">
          Click any station to inspect stage
        </div>
      </div>
    </SceneErrorBoundary>
  );
}
