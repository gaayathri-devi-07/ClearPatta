"use client";

import { Edges, Line } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";

/** World units per metre. */
export const S = 0.1;

export function shapeOf(poly: [number, number][]) {
  const s = new THREE.Shape();
  poly.forEach(([x, y], i) => (i ? s.lineTo(x * S, y * S) : s.moveTo(x * S, y * S)));
  s.closePath();
  return s;
}

/** Extruded cadastral volume lying on the ground plane (y up). */
export function Prism({
  polygon,
  height,
  color,
  opacity = 1,
  edge,
  y = 0,
  wireOnly = false,
}: {
  polygon: [number, number][];
  height: number;
  color: string;
  opacity?: number;
  edge?: string;
  y?: number;
  wireOnly?: boolean;
}) {
  const geo = useMemo(() => new THREE.ExtrudeGeometry(shapeOf(polygon), { depth: height, bevelEnabled: false }), [polygon, height]);
  return (
    <mesh geometry={geo} rotation={[-Math.PI / 2, 0, 0]} position={[0, y, 0]}>
      <meshStandardMaterial
        color={color}
        transparent={opacity < 1 || wireOnly}
        opacity={wireOnly ? 0.04 : opacity}
        roughness={0.85}
        metalness={0.05}
        depthWrite={!wireOnly && opacity === 1}
        side={THREE.DoubleSide}
      />
      {edge && <Edges color={edge} threshold={10} />}
    </mesh>
  );
}

export function SurveyStones({ polygon, color, height = 0.9 }: { polygon: [number, number][]; color: string; height?: number }) {
  return (
    <>
      {polygon.map(([x, y], i) => (
        <mesh key={i} position={[x * S, height / 2, -y * S]}>
          <cylinderGeometry args={[0.12, 0.16, height, 8]} />
          <meshStandardMaterial color={color} roughness={0.6} />
        </mesh>
      ))}
    </>
  );
}

export function NorthArrow({ position, color }: { position: [number, number, number]; color: string }) {
  return (
    <group position={position}>
      <Line points={[[0, 0, 0.9], [0, 0, -0.9]]} color={color} lineWidth={1.2} />
      <mesh position={[0, 0, -1.1]} rotation={[-Math.PI / 2, 0, 0]}>
        <coneGeometry args={[0.22, 0.5, 3]} />
        <meshStandardMaterial color={color} />
      </mesh>
    </group>
  );
}

export function GroundGrid({ size = 24, color }: { size?: number; color: string }) {
  return <gridHelper args={[size, size, color, color]} position={[0, -0.01, 0]} />;
}

/** A glass deed slab floating on the timeline axis. */
export function Slab({
  y,
  color,
  edge,
  width = 4.2,
  depth = 3,
  active = false,
  onClick,
}: {
  y: number;
  color: string;
  edge: string;
  width?: number;
  depth?: number;
  active?: boolean;
  onClick?: () => void;
}) {
  const ref = useRef<THREE.Mesh>(null);
  useFrame((st) => {
    if (ref.current) ref.current.position.y = y + Math.sin(st.clock.elapsedTime * 0.8 + y) * 0.06;
  });
  return (
    <mesh
      ref={ref}
      position={[0, y, 0]}
      onClick={(e) => {
        e.stopPropagation();
        onClick?.();
      }}
    >
      <boxGeometry args={[width, 0.08, depth]} />
      <meshPhysicalMaterial color={color} transparent opacity={active ? 0.55 : 0.28} roughness={0.15} metalness={0.1} clearcoat={1} />
      <Edges color={edge} />
    </mesh>
  );
}

/** Lineage fibre between two slabs; dashed and broken mid-way when the link fails. */
export function Fiber({ from, to, color, broken }: { from: [number, number, number]; to: [number, number, number]; color: string; broken?: boolean }) {
  const mid: [number, number, number] = [(from[0] + to[0]) / 2 + 0.6, (from[1] + to[1]) / 2, (from[2] + to[2]) / 2];
  const pts = useMemo(() => new THREE.QuadraticBezierCurve3(new THREE.Vector3(...from), new THREE.Vector3(...mid), new THREE.Vector3(...to)).getPoints(24), [from, mid, to]);
  if (!broken) return <Line points={pts} color={color} lineWidth={1.6} />;
  return (
    <>
      <Line points={pts.slice(0, 10)} color={color} lineWidth={1.6} dashed dashSize={0.12} gapSize={0.08} />
      <Line points={pts.slice(15)} color={color} lineWidth={1.6} dashed dashSize={0.12} gapSize={0.08} />
    </>
  );
}
