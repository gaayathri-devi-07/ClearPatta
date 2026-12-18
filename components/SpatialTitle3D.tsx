"use client";

import { OrbitControls } from "@react-three/drei";
import { Canvas } from "@react-three/fiber";
import { useMemo } from "react";
import { CLASS_LABEL } from "@/lib/engine/statutory";
import type { AuditResult } from "@/lib/types";
import { usePalette } from "./ThemeToggle";
import { Fiber, GroundGrid, NorthArrow, Prism, S, Slab, SurveyStones, TextLabel } from "./three/primitives";

const DOC_TYPE: Record<string, string> = {
  SALE: "Sale Deed",
  GIFT: "Gift Settlement",
  RELEASE: "Release Deed",
  GPA: "Loan-cum-GPA",
  DRAFT_SALE: "Draft Sale Deed",
  INHERITANCE: "Inheritance",
  CANCELLATION: "Cancellation Deed",
};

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
          <TextLabel
            position={[r.parcel.inflationPolygon[1][0] * S, 1.2, -r.parcel.inflationPolygon[1][1] * S]}
            text={`Claimed ${r.flags.find((f) => f.code === "AREA_INFLATION")?.params.sold} ac vs parent ${r.parcel.deedAcres.toFixed(2)} ac`}
            color={p.warn}
            border={p.warn}
            bg={p.surface}
          />
        </>
      )}
      {r.parcel.overlays.map((o) => {
        const cx = (o.polygon.reduce((s, [x]) => s + x, 0) / o.polygon.length) * S;
        const cy = (o.polygon.reduce((s, [, y]) => s + y, 0) / o.polygon.length) * S;
        return (
          <group key={o.kind}>
            <Prism polygon={o.polygon} height={1.6} y={0.36} color={p.critical} opacity={0.32} edge={p.critical} />
            <TextLabel position={[cx, 2.3, -cy]} text={`${CLASS_LABEL[o.kind]} | ${o.overlapPct}%`} color={p.critical} border={p.critical} bg={p.surface} />
          </group>
        );
      })}
      <NorthArrow position={[maxX + 1.4, 0.05, -maxX * 0.6]} color={p.ink} />
      <TextLabel position={[maxX + 1.4, 0.2, -maxX * 0.6 - 1.7]} text="N" color={p.ink} />
      <TextLabel
        position={[0, 0.6, 0]}
        text={`S.No. ${r.survey} | FMB ${r.parcel.computedAcres.toFixed(2)} ac | deed ${r.parcel.deedAcres.toFixed(2)} ac`}
        color={p.ink}
        border={p.line}
        bg={p.surface}
      />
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
    <group position={[-1.6, 0, 0]}>
      <GroundGrid size={14} color={p.line} />
      {layers.map((l, i) => {
        const color = l.broken ? p.critical : p.accent;
        return (
          <group key={l.key}>
            <Slab y={l.y} color={color} edge={l.broken ? p.critical : p.ink} active={l.broken} onClick={() => onPick?.(l.key)} />
            <TextLabel
              position={[2.4, l.y + 0.05, 1.5]}
              anchor="left"
              text={`${l.label}${l.broken ? " | link fails" : ""}`}
              color={l.broken ? p.critical : p.ink}
              border={l.broken ? p.critical : p.line}
              bg={p.surface}
            />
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
    <Canvas camera={{ position: mode === "parcel" ? [11, 13, 15] : [9, 7, 11], fov: 40 }} dpr={[1, 2]} gl={{ antialias: true, alpha: true }}>
      <ambientLight intensity={p.dark ? 0.55 : 0.9} />
      <directionalLight position={[6, 12, 8]} intensity={p.dark ? 1.1 : 0.9} />
      <directionalLight position={[-8, 4, -6]} intensity={0.3} color={p.accent} />
      {mode === "parcel" ? <ParcelView r={result} p={p} /> : <StackView r={result} p={p} onPick={onPick} />}
      <OrbitControls enableDamping makeDefault minDistance={4} maxDistance={32} target={mode === "stack" ? [0, 2.5, 0] : [0, 0, 0]} />
    </Canvas>
  );
}
