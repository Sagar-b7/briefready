import React, { useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { ContactShadows, Html, Line, OrbitControls, RoundedBox } from '@react-three/drei';
import { HeroSvgFallback, SceneErrorBoundary, useReducedMotion } from './SceneErrorBoundary.jsx';

/**
 * Light, matte isometric architectural paper model:
 * A chat message sheet unfolds into three trays (Confirmed, Unclear, Missing),
 * then binds into a clean cobalt-spined project document.
 */
function ArchitecturalBriefModel({ reduced }) {
  const rootRef = useRef();
  const sheetRef = useRef();
  const tray1Ref = useRef();
  const tray2Ref = useRef();
  const tray3Ref = useRef();
  const docRef = useRef();

  const phaseOffset = useMemo(() => [0, 0.35, 0.7], []);

  useFrame((state) => {
    if (reduced) return;
    const t = state.clock.getElapsedTime();
    // Subtle breathing / architectural unfolding cadence
    const wave = (Math.sin(t * 0.55) + 1) * 0.5;
    if (rootRef.current) {
      rootRef.current.rotation.y = Math.sin(t * 0.18) * 0.08 - 0.12;
    }
    if (sheetRef.current) {
      sheetRef.current.position.y = 0.72 + Math.sin(t * 0.8) * 0.035;
    }
    if (tray1Ref.current) {
      tray1Ref.current.position.y = 0.35 + wave * 0.18 + Math.sin(t + phaseOffset[0]) * 0.025;
    }
    if (tray2Ref.current) {
      tray2Ref.current.position.y = 0.25 + wave * 0.09 + Math.sin(t + phaseOffset[1]) * 0.02;
    }
    if (tray3Ref.current) {
      tray3Ref.current.position.y = 0.15 + Math.sin(t + phaseOffset[2]) * 0.02;
    }
    if (docRef.current) {
      docRef.current.position.y = 0.92 + Math.sin(t * 0.7 + 1.2) * 0.04;
    }
  });

  return (
    <group ref={rootRef} position={[0, -0.35, 0]}>
      {/* Warm architectural drafting plinth */}
      <RoundedBox args={[7.4, 0.16, 4.4]} radius={0.04} smoothness={2} position={[0, -0.08, 0]} receiveShadow>
        <meshStandardMaterial color="#F1ECE0" roughness={0.95} metalness={0} />
      </RoundedBox>
      <Line
        points={[
          [-3.4, 0.01, -1.9],
          [3.4, 0.01, -1.9],
          [3.4, 0.01, 1.9],
          [-3.4, 0.01, 1.9],
          [-3.4, 0.01, -1.9],
        ]}
        color="#C4B9A3"
        lineWidth={1}
      />

      {/* Station 1: Raw Chat Request Sheet */}
      <group ref={sheetRef} position={[-2.35, 0.72, 0]} rotation={[0, 0.15, 0]}>
        <RoundedBox args={[1.38, 1.68, 0.09]} radius={0.03} smoothness={2} castShadow receiveShadow>
          <meshStandardMaterial color="#FFFFFF" roughness={0.9} metalness={0} />
        </RoundedBox>
        {/* Printed request text stripes + highlighter mark */}
        <mesh position={[0, 0.45, 0.05]}>
          <boxGeometry args={[0.96, 0.07, 0.01]} />
          <meshStandardMaterial color="#1E2430" roughness={0.85} />
        </mesh>
        <mesh position={[-0.1, 0.2, 0.05]}>
          <boxGeometry args={[0.76, 0.12, 0.012]} />
          <meshStandardMaterial color="#F7C96A" roughness={0.9} />
        </mesh>
        <mesh position={[0, 0.0, 0.05]}>
          <boxGeometry args={[0.94, 0.05, 0.01]} />
          <meshStandardMaterial color="#858B98" roughness={0.9} />
        </mesh>
        <mesh position={[-0.15, -0.22, 0.05]}>
          <boxGeometry args={[0.64, 0.12, 0.012]} />
          <meshStandardMaterial color="#F7C96A" roughness={0.9} />
        </mesh>
        <mesh position={[0, -0.45, 0.05]}>
          <boxGeometry args={[0.88, 0.05, 0.01]} />
          <meshStandardMaterial color="#858B98" roughness={0.9} />
        </mesh>
        <Html position={[0, -1.08, 0.05]} center distanceFactor={8} style={{ pointerEvents: 'none' }}>
          <div className="px-2 py-0.5 bg-white border border-[#1E2430] text-sm font-medium uppercase tracking-wider text-[#1E2430] whitespace-nowrap shadow-sm">
            Chat Request
          </div>
        </Html>
      </group>

      {/* Hairline routing arcs from request to 3 trays */}
      <Line points={[[-1.62, 0.72, -0.05], [-0.95, 0.9, -1.1], [-0.5, 0.55, -1.15]]} color="#1F7A4D" lineWidth={1.6} />
      <Line points={[[-1.62, 0.7, 0], [-0.95, 0.65, 0], [-0.5, 0.42, 0]]} color="#A86400" lineWidth={1.6} />
      <Line points={[[-1.62, 0.68, 0.05], [-0.95, 0.45, 1.1], [-0.5, 0.25, 1.15]]} color="#C2412D" lineWidth={1.6} />

      {/* Three sorting trays: Confirmed (Green), Unclear (Amber), Missing (Coral) */}
      {/* Tray 1: Confirmed */}
      <group ref={tray1Ref} position={[0.1, 0.35, -1.15]}>
        <RoundedBox args={[1.6, 0.24, 0.95]} radius={0.03} smoothness={2} castShadow receiveShadow>
          <meshStandardMaterial color="#E8F4EE" roughness={0.88} />
        </RoundedBox>
        <mesh position={[-0.76, 0.06, 0]} castShadow>
          <boxGeometry args={[0.08, 0.34, 0.95]} />
          <meshStandardMaterial color="#1F7A4D" roughness={0.8} />
        </mesh>
        {/* Paper index cards inside tray */}
        <mesh position={[0.05, 0.16, 0]} castShadow>
          <boxGeometry args={[1.22, 0.06, 0.68]} />
          <meshStandardMaterial color="#FFFFFF" roughness={0.92} />
        </mesh>
        <Html position={[0.05, 0.36, 0]} center distanceFactor={8} style={{ pointerEvents: 'none' }}>
          <div className="px-2 py-0.5 bg-[#E8F4EE] border border-[#1F7A4D] text-xs font-mono font-semibold uppercase tracking-wider text-[#1F7A4D] whitespace-nowrap">
            Confirmed
          </div>
        </Html>
      </group>

      {/* Tray 2: Unclear */}
      <group ref={tray2Ref} position={[0.1, 0.25, 0]}>
        <RoundedBox args={[1.6, 0.24, 0.95]} radius={0.03} smoothness={2} castShadow receiveShadow>
          <meshStandardMaterial color="#FDF3E1" roughness={0.88} />
        </RoundedBox>
        <mesh position={[-0.76, 0.06, 0]} castShadow>
          <boxGeometry args={[0.08, 0.34, 0.95]} />
          <meshStandardMaterial color="#A86400" roughness={0.8} />
        </mesh>
        <mesh position={[0.05, 0.16, 0]} castShadow>
          <boxGeometry args={[1.22, 0.06, 0.68]} />
          <meshStandardMaterial color="#FFFFFF" roughness={0.92} />
        </mesh>
        <Html position={[0.05, 0.36, 0]} center distanceFactor={8} style={{ pointerEvents: 'none' }}>
          <div className="px-2 py-0.5 bg-[#FDF3E1] border border-[#A86400] text-xs font-mono font-semibold uppercase tracking-wider text-[#A86400] whitespace-nowrap">
            Unclear
          </div>
        </Html>
      </group>

      {/* Tray 3: Missing */}
      <group ref={tray3Ref} position={[0.1, 0.15, 1.15]}>
        <RoundedBox args={[1.6, 0.24, 0.95]} radius={0.03} smoothness={2} castShadow receiveShadow>
          <meshStandardMaterial color="#FBECE9" roughness={0.88} />
        </RoundedBox>
        <mesh position={[-0.76, 0.06, 0]} castShadow>
          <boxGeometry args={[0.08, 0.34, 0.95]} />
          <meshStandardMaterial color="#C2412D" roughness={0.8} />
        </mesh>
        <mesh position={[0.05, 0.16, 0]} castShadow>
          <boxGeometry args={[1.22, 0.06, 0.68]} />
          <meshStandardMaterial color="#FFFFFF" roughness={0.92} />
        </mesh>
        <Html position={[0.05, 0.36, 0]} center distanceFactor={8} style={{ pointerEvents: 'none' }}>
          <div className="px-2 py-0.5 bg-[#FBECE9] border border-[#C2412D] text-xs font-mono font-semibold uppercase tracking-wider text-[#C2412D] whitespace-nowrap">
            Missing
          </div>
        </Html>
      </group>

      {/* Binding lines into final Document */}
      <Line points={[[0.94, 0.55, -1.1], [1.45, 0.85, -0.55], [1.75, 0.95, -0.15]]} color="#2447D6" lineWidth={1.6} />
      <Line points={[[0.94, 0.4, 0], [1.75, 0.92, 0]]} color="#2447D6" lineWidth={1.6} />
      <Line points={[[0.94, 0.25, 1.1], [1.45, 0.72, 0.55], [1.75, 0.88, 0.15]]} color="#2447D6" lineWidth={1.6} />

      {/* Final Bound Brief & SRS Document */}
      <group ref={docRef} position={[2.35, 0.92, 0]} rotation={[0, -0.22, 0]}>
        <RoundedBox args={[1.42, 1.9, 0.24]} radius={0.03} smoothness={2} castShadow receiveShadow>
          <meshStandardMaterial color="#FFFFFF" roughness={0.86} />
        </RoundedBox>
        {/* Cobalt binding spine */}
        <mesh position={[-0.64, 0, 0]} castShadow>
          <boxGeometry args={[0.18, 1.92, 0.26]} />
          <meshStandardMaterial color="#2447D6" roughness={0.75} />
        </mesh>
        {/* Clean page lines & stamp block */}
        <mesh position={[0.08, 0.52, 0.126]}>
          <boxGeometry args={[0.88, 0.08, 0.01]} />
          <meshStandardMaterial color="#1E2430" roughness={0.85} />
        </mesh>
        <mesh position={[0.08, 0.28, 0.126]}>
          <boxGeometry args={[0.88, 0.06, 0.01]} />
          <meshStandardMaterial color="#1F7A4D" roughness={0.85} />
        </mesh>
        <mesh position={[0.08, 0.08, 0.126]}>
          <boxGeometry args={[0.88, 0.05, 0.01]} />
          <meshStandardMaterial color="#DCD4C3" roughness={0.9} />
        </mesh>
        <mesh position={[0.08, -0.1, 0.126]}>
          <boxGeometry args={[0.74, 0.05, 0.01]} />
          <meshStandardMaterial color="#DCD4C3" roughness={0.9} />
        </mesh>
        {/* Confirmed green stamp */}
        <mesh position={[0.08, -0.5, 0.128]} rotation={[0, 0, -0.12]}>
          <boxGeometry args={[0.78, 0.22, 0.015]} />
          <meshStandardMaterial color="#E8F4EE" roughness={0.9} />
        </mesh>
        <Html position={[0.08, -1.16, 0.1]} center distanceFactor={8} style={{ pointerEvents: 'none' }}>
          <div className="px-2 py-0.5 bg-[#2447D6] text-white text-sm font-medium uppercase tracking-wider whitespace-nowrap shadow-sm">
            Brief &amp; SRS
          </div>
        </Html>
      </group>

      <ContactShadows position={[0, 0.01, 0]} opacity={0.28} scale={10} blur={2.4} far={4} color="#1E2430" />
    </group>
  );
}

export default function HeroBrief3D() {
  const reduced = useReducedMotion();

  if (reduced) {
    return <HeroSvgFallback />;
  }

  return (
    <SceneErrorBoundary fallback={<HeroSvgFallback />}>
      <div className="w-full h-full min-h-[320px] sm:min-h-[390px] bg-paper/60 relative cursor-grab active:cursor-grabbing">
        <Canvas shadows dpr={[1, 1.8]} camera={{ position: [0, 3.6, 7.6], fov: 35 }}>
          <color attach="background" args={['#FAF6EE']} />
          <ambientLight intensity={0.92} />
          <directionalLight
            position={[6, 9, 6]}
            intensity={0.9}
            castShadow
            shadow-mapSize={[1024, 1024]}
            shadow-camera-left={-5}
            shadow-camera-right={5}
            shadow-camera-top={5}
            shadow-camera-bottom={-5}
          />
          <directionalLight position={[-5, 4, -4]} intensity={0.35} color="#EDF1FD" />
          <ArchitecturalBriefModel reduced={reduced} />
          <OrbitControls
            enableZoom={false}
            enablePan={false}
            minPolarAngle={Math.PI / 4.2}
            maxPolarAngle={Math.PI / 2.25}
            minAzimuthAngle={-0.65}
            maxAzimuthAngle={0.65}
          />
        </Canvas>
        <div className="absolute bottom-2.5 right-3 text-sm font-medium uppercase tracking-wider text-ink-faint pointer-events-none">
          Drag to rotate architectural model
        </div>
      </div>
    </SceneErrorBoundary>
  );
}
