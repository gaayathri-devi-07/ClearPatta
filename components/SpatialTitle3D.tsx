"use client";

import { Html, OrbitControls } from "@react-three/drei";
import { Canvas } from "@react-three/fiber";
import { useMemo } from "react";
import { CLASS_LABEL } from "@/lib/engine/statutory";
import type { AuditResult } from "@/lib/types";
import { usePalette } from "./ThemeToggle";
import { Fiber, GroundGrid, NorthArrow, Prism, S, Slab, SurveyStones } from "./three/primitives";

const DOC_TYPE: Record<string, string> = {
  SALE: "Sale Deed",
  GIFT: "Gift Settlement",
  RELEASE: "Release Deed",
  GPA: "Loan-cum-GPA",
  DRAFT_SALE: "Draft Sale Deed",
  INHERITANCE: "Inheritance",
};

function Label({ children, color, border }: { children: React.ReactNode; color: string; border: string }) {
  return (
    <div
      className="pointer-events-none whitespace-nowrap rounded-sm px-2 py-1 font-mono text-[10px] leading-tight"
      style={{ color, border: `1px solid ${border}`, background: "var(--glass)", backdropFilter: "blur(6px)" }}
    >
      {children}
    </div>
  );
}

function ParcelView({ r, p }: { r: AuditResult; p: ReturnType<typeof usePalette> }) {
  const poly = r.parcel.polygon;
  const maxX = Math.max(...poly.map(([x]) => Math.abs(x))) * S;
  return (
    <group>
      <GroundGrid size={Math.ceil(maxX * 4)} color={p.line} />
      <Prism polygon={poly} height={0.35} color={p.surface} edge={p.ink} />
      <SurveyStones polygon={poly} color={p.accent} />
      {r.parcel.inflationPolygon && (
        <>
          <Prism polygon={r.parcel.inflationPolygon} height={0.9} color={p.warn} wireOnly edge={p.warn} />
          <Html position={[r.parcel.inflationPolygon[1][0] * S, 1.2, -r.parcel.inflationPolygon[1][1] * S]} center>
            <Label color={p.warn} border={p.warn}>
              Claimed {r.flags.find((f) => f.code === "AREA_INFLATION")?.params.sold} ac vs parent {r.parcel.deedAcres.toFixed(2)} ac
            </Label>
          </Html>
        </>
      )}
      {r.parcel.overlays.map((o) => {
        const cx = (o.polygon.reduce((s, [x]) => s + x, 0) / o.polygon.length) * S;
        const cy = (o.polygon.reduce((s, [, y]) => s + y, 0) / o.polygon.length) * S;
        return (
          <group key={o.kind}>
            <Prism polygon={o.polygon} height={1.6} y={0.36} color={p.critical} opacity={0.32} edge={p.critical} />
            <Html position={[cx, 2.3, -cy]} center>
              <Label color={p.critical} border={p.critical}>
                {CLASS_LABEL[o.kind]} | {o.overlapPct}%
              </Label>
            </Html>
          </group>
        );
      })}
      <NorthArrow position={[maxX + 1.4, 0.05, -maxX * 0.6]} color={p.ink} />
      <Html position={[maxX + 1.4, 0.2, -maxX * 0.6 - 1.7]} center>
        <span className="font-mono text-[10px]" style={{ color: p.ink }}>N</span>
      </Html>
      <Html position={[0, 0.6, 0]} center>
        <Label color={p.ink} border={p.line}>
          S.No. {r.survey} | FMB {r.parcel.computedAcres.toFixed(2)} ac | deed {r.parcel.deedAcres.toFixed(2)} ac
        </Label>
      </Html>
    </group>
  );
}

function StackView({ r, p, onPick }: { r: AuditResult; p: ReturnType<typeof usePalette>; onPick?: (deedId: string) => void }) {
  const layers = useMemo(() => {
    const deeds = [...r.deeds].sort((a, b) => a.year - b.year);
    const patta = r.docs.find((d) => d.kind === "PATTA");
    const items = deeds.map((d) => ({
      key: d.id,
      label: `${d.year} ${DOC_TYPE[d.type] ?? d.type}${d.docNo ? ` | ${d.docNo}` : ""}`,
      year: d.year,
      broken: r.graph.edges.some((e) => e.deedId === d.id && e.broken),
    }));
    if (patta)
      items.push({
        key: patta.id,
        label: `${patta.year} Patta / Chitta`,
        year: patta.year + 0.5,
        broken: r.flags.some((f) => f.code === "MUTATION_GAP"),
      });
    return items.sort((a, b) => a.year - b.year).map((it, i) => ({ ...it, y: 0.6 + i * 1.35 }));
  }, [r]);

  return (
    <group>
      <GroundGrid size={14} color={p.line} />
      {layers.map((l, i) => {
        const color = l.broken ? p.critical : p.accent;
        return (
          <group key={l.key}>
            <Slab y={l.y} color={color} edge={l.broken ? p.critical : p.ink} active={l.broken} onClick={() => onPick?.(l.key)} />
            <Html position={[2.4, l.y + 0.05, 1.5]}>
              <Label color={l.broken ? p.critical : p.ink} border={l.broken ? p.critical : p.line}>
                {l.label}
                {l.broken ? " | link fails" : ""}
              </Label>
            </Html>
            {i > 0 && <Fiber from={[-1.8, layers[i - 1].y, -1.2]} to={[-1.8, l.y, -1.2]} color={l.broken ? p.critical : p.accent} broken={l.broken} />}
          </group>
        );
      })}
    </group>
  );
}

export default function SpatialTitle3D({ result, mode, onPick }: { result: AuditResult; mode: "parcel" | "stack"; onPick?: (id: string) => void }) {
  const p = usePalette();
  return (
    <Canvas camera={{ position: mode === "parcel" ? [8, 9, 10] : [8, 6, 9], fov: 42 }} dpr={[1, 2]} gl={{ antialias: true, alpha: true }}>
      <ambientLight intensity={p.dark ? 0.55 : 0.9} />
      <directionalLight position={[6, 12, 8]} intensity={p.dark ? 1.1 : 0.9} />
      <directionalLight position={[-8, 4, -6]} intensity={0.3} color={p.accent} />
      {mode === "parcel" ? <ParcelView r={result} p={p} /> : <StackView r={result} p={p} onPick={onPick} />}
      <OrbitControls enableDamping makeDefault minDistance={4} maxDistance={32} target={mode === "stack" ? [0, 2.5, 0] : [0, 0, 0]} />
    </Canvas>
  );
}
