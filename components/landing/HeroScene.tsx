"use client";

import { OrbitControls } from "@react-three/drei";
import { Canvas, useFrame } from "@react-three/fiber";
import { useRef } from "react";
import type * as THREE from "three";
import { usePalette } from "../ThemeToggle";
import { Fiber, GroundGrid, NorthArrow, Prism, Slab, SurveyStones } from "../three/primitives";

const PLOT: [number, number][] = [[-30, -28.67], [32, -28.67], [28, 28.67], [-30, 28.67]];
const YEARS = [1.4, 2.6, 3.8, 5];

function Scene() {
  const p = usePalette();
  const g = useRef<THREE.Group>(null);
  useFrame((st) => {
    if (!g.current) return;
    // Subtle parallax that follows the pointer.
    g.current.rotation.x += (st.pointer.y * 0.08 - g.current.rotation.x) * 0.05;
    g.current.rotation.z += (-st.pointer.x * 0.05 - g.current.rotation.z) * 0.05;
  });
  return (
    <group ref={g} position={[0, -1.6, 0]}>
      <GroundGrid size={16} color={p.line} />
      <Prism polygon={PLOT} height={0.3} color={p.surface} edge={p.ink} />
      <SurveyStones polygon={PLOT} color={p.accent} height={0.7} />
      <NorthArrow position={[4.6, 0.05, -2.4]} color={p.ink} />
      {YEARS.map((y, i) => (
        <group key={y}>
          <Slab y={y} color={i === 3 ? p.clear : p.accent} edge={p.ink} width={3.6} depth={2.6} active={i === 3} />
          {i > 0 && <Fiber from={[-1.6, YEARS[i - 1], -1]} to={[-1.6, y, -1]} color={p.accent} />}
        </group>
      ))}
    </group>
  );
}

export default function HeroScene() {
  const p = usePalette();
  return (
    <Canvas camera={{ position: [10, 7, 11], fov: 38 }} dpr={[1, 2]} gl={{ alpha: true, antialias: true }} aria-hidden>
      <ambientLight intensity={p.dark ? 0.6 : 0.95} />
      <directionalLight position={[5, 10, 6]} intensity={1} />
      <directionalLight position={[-6, 3, -4]} intensity={0.35} color={p.accent} />
      <Scene />
      <OrbitControls enableZoom={false} enablePan={false} autoRotate autoRotateSpeed={0.6} target={[0, 1.2, 0]} />
    </Canvas>
  );
}
