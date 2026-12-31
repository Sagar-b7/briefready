import React from 'react';
import { Canvas } from '@react-three/fiber';
import { ContactShadows, Html, Line, OrbitControls, RoundedBox } from '@react-three/drei';
import { SceneErrorBoundary, useReducedMotion } from './SceneErrorBoundary.jsx';

/**
 * Interactive 3D Traceability Map driven by REAL project data:
 * Columns: Source Quote -> Requirement -> Clarification Question -> SRS Item
 */
function TraceabilityScene({ requirements = [], questions = [], srs }) {
  const sampleReqs = requirements.slice(0, 6);
  const srsItems = [
    ...(srs?.functional_requirements || []),
    ...(srs?.non_functional_requirements || []),
  ];

  const colX = [-3.0, -1.0, 1.0, 3.0];

  return (
    <group position={[0, -0.35, 0]}>
      <RoundedBox args={[8.2, 0.14, Math.max(3.6, sampleReqs.length * 0.72 + 1.0)]} radius={0.04} smoothness={2} position={[0, -0.07, 0]} receiveShadow>
        <meshStandardMaterial color="#F1ECE0" roughness={0.96} />
      </RoundedBox>

      {/* Column headers */}
      {[
        { x: colX[0], label: 'Quote' },
        { x: colX[1], label: 'Requirement' },
        { x: colX[2], label: 'Question' },
        { x: colX[3], label: 'SRS Item' },
      ].map((h) => (
        <Html key={h.label} position={[h.x, 1.15, -Math.max(1.5, sampleReqs.length * 0.34)]} center distanceFactor={9}>
          <div className="px-2 py-0.5 bg-[#1E2430] text-white text-sm font-medium uppercase tracking-wider whitespace-nowrap">
            {h.label}
          </div>
        </Html>
      ))}

      {sampleReqs.map((req, idx) => {
        const z = (idx - (sampleReqs.length - 1) / 2) * 0.72;
        const linkedQ = questions.find((q) => Number(q.requirement_id) === Number(req.id));
        const linkedSrs = srsItems.find((s) => s.requirement_code === req.requirement_code);

        const color =
          req.classification === 'confirmed'
            ? '#1F7A4D'
            : req.classification === 'unclear'
              ? '#A86400'
              : '#C2412D';

        return (
          <group key={req.id || idx}>
            {/* Quote block */}
            <RoundedBox args={[1.25, 0.24, 0.44]} radius={0.02} position={[colX[0], 0.22, z]} castShadow>
              <meshStandardMaterial color={req.original_evidence ? '#FFFFFF' : '#E8E1D3'} roughness={0.9} />
            </RoundedBox>
            <Line points={[[colX[0] + 0.62, 0.22, z], [colX[1] - 0.62, 0.3, z]]} color={color} lineWidth={1.4} />

            {/* Requirement block */}
            <RoundedBox args={[1.25, 0.34, 0.46]} radius={0.02} position={[colX[1], 0.3, z]} castShadow>
              <meshStandardMaterial color={color} roughness={0.82} />
            </RoundedBox>
            <Html position={[colX[1], 0.6, z]} center distanceFactor={9}>
              <div className="font-mono text-[8.5px] bg-white px-1 border border-[#DCD4C3] text-[#1E2430] whitespace-nowrap">
                {req.requirement_code}
              </div>
            </Html>

            {/* Optional linked question */}
            {linkedQ && (
              <>
                <Line points={[[colX[1] + 0.62, 0.3, z], [colX[2] - 0.62, 0.26, z]]} color="#A86400" lineWidth={1.3} />
                <RoundedBox args={[1.2, 0.26, 0.44]} radius={0.02} position={[colX[2], 0.26, z]} castShadow>
                  <meshStandardMaterial color="#FDF3E1" roughness={0.88} />
                </RoundedBox>
              </>
            )}

            {/* Optional linked SRS item */}
            {linkedSrs && (
              <>
                <Line
                  points={[[linkedQ ? colX[2] + 0.6 : colX[1] + 0.62, 0.28, z], [colX[3] - 0.62, 0.38, z]]}
                  color="#2447D6"
                  lineWidth={1.5}
                />
                <RoundedBox args={[1.25, 0.42, 0.46]} radius={0.02} position={[colX[3], 0.38, z]} castShadow>
                  <meshStandardMaterial color="#2447D6" roughness={0.8} />
                </RoundedBox>
                <Html position={[colX[3], 0.72, z]} center distanceFactor={9}>
                  <div className="font-mono text-[8.5px] bg-[#EDF1FD] px-1 border border-[#2447D6] text-[#2447D6] whitespace-nowrap">
                    {linkedSrs.id}
                  </div>
                </Html>
              </>
            )}
          </group>
        );
      })}
      <ContactShadows position={[0, 0.01, 0]} opacity={0.22} scale={10} blur={2.4} far={4} color="#1E2430" />
    </group>
  );
}

export default function TraceabilityMap3D({ requirements = [], questions = [], srs }) {
  const reduced = useReducedMotion();

  if (requirements.length === 0) {
    return (
      <div className="p-8 text-center text-sm text-ink-muted border border-dashed border-paper-deep bg-paper">
        No requirements analysed yet to render the 3D traceability map.
      </div>
    );
  }

  if (reduced) {
    return (
      <div className="p-4 text-xs font-mono text-ink-muted bg-paper border border-paper-rule">
        3D animation paused (reduced motion enabled). Switch to the 2D Table View to inspect full Quote → Requirement → Question → SRS traceability.
      </div>
    );
  }

  return (
    <SceneErrorBoundary
      fallback={
        <div className="p-4 text-xs font-mono text-ink-muted bg-paper border border-paper-rule">
          WebGL unavailable — use the 2D Traceability Table view above.
        </div>
      }
    >
      <div className="w-full h-[360px] bg-paper/70 border border-paper-rule relative cursor-grab active:cursor-grabbing">
        <Canvas shadows dpr={[1, 1.75]} camera={{ position: [0, 3.8, 7.2], fov: 36 }}>
          <color attach="background" args={['#FAF6EE']} />
          <ambientLight intensity={0.95} />
          <directionalLight position={[6, 8, 5]} intensity={0.85} castShadow />
          <TraceabilityScene requirements={requirements} questions={questions} srs={srs} />
          <OrbitControls enablePan={false} maxPolarAngle={Math.PI / 2.2} minDistance={4.5} maxDistance={11} />
        </Canvas>
        <div className="absolute bottom-2 left-3 text-sm font-medium uppercase tracking-wider text-ink-faint pointer-events-none">
          Showing up to 6 real project records &bull; Drag to orbit, scroll to zoom
        </div>
      </div>
    </SceneErrorBoundary>
  );
}
