"use client";

import dynamic from "next/dynamic";
import type { AuditResult, Flag, Severity } from "@/lib/types";

const SpatialTitle3D = dynamic(() => import("../SpatialTitle3D"), { ssr: false, loading: () => <Pending label="Loading 3D inspector" /> });
const LineageGraph = dynamic(() => import("./LineageGraph"), { ssr: false, loading: () => <Pending label="Loading lineage graph" /> });

export type CanvasTab = "3d" | "graph" | "diff";

function Pending({ label }: { label: string }) {
  return <div className="flex h-full items-center justify-center font-mono text-xs text-faint">{label}</div>;
}

const STATUS: Record<Severity | "ok", string> = { critical: "text-critical", warn: "text-warn", info: "text-accent", ok: "text-clear" };
const STATUS_LABEL: Record<Severity | "ok", string> = { critical: "Blocker", warn: "Verify", info: "Note", ok: "Pass" };

function DiffMatrix({ r }: { r: AuditResult }) {
  const inflation = r.flags.find((f) => f.code === "AREA_INFLATION");
  const areaDelta = Math.abs(r.parcel.computedAcres - r.parcel.deedAcres) / Math.max(r.parcel.deedAcres, 0.01);
  return (
    <div className="space-y-8 overflow-y-auto p-5 text-sm">
      <section>
        <h3 className="font-serif text-lg">Schedule of property: Mother Deed vs. pending deed</h3>
        {r.boundaries.length ? (
          <table className="mt-3 w-full text-left text-[12px]">
            <thead className="text-[11px] text-muted">
              <tr className="border-b border-line">
                <th className="py-2 pr-2 font-medium">Side</th>
                <th className="py-2 pr-2 font-medium">Mother Deed</th>
                <th className="py-2 pr-2 font-medium">Pending deed</th>
                <th className="py-2 text-right font-medium">Match</th>
              </tr>
            </thead>
            <tbody>
              {r.boundaries.map((b) => (
                <tr key={b.side} className="border-b border-line/60">
                  <td className="py-2 pr-2 font-mono">{b.side}</td>
                  <td className="py-2 pr-2">{b.mother}</td>
                  <td className="py-2 pr-2">{b.draft}</td>
                  <td className={`py-2 text-right font-mono ${b.match ? "text-clear" : "text-warn"}`}>{Math.round(b.similarity * 100)}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="mt-2 text-muted">This packet has no pair of deeds with boundary schedules to compare.</p>
        )}
      </section>

      <section>
        <h3 className="font-serif text-lg">Extent reconciliation</h3>
        <dl className="mt-3 grid grid-cols-3 gap-px overflow-hidden rounded-md border border-line bg-line text-[12px]">
          {[
            ["Parent deed", `${r.parcel.deedAcres.toFixed(2)} ac`, "ok"],
            ["FMB polygon (computed)", `${r.parcel.computedAcres.toFixed(2)} ac`, areaDelta < 0.05 ? "ok" : "warn"],
            ["Conveyed out of parent", inflation ? `${inflation.params.sold} ac` : "within extent", inflation ? "warn" : "ok"],
          ].map(([k, v, s]) => (
            <div key={k} className="bg-surface p-3">
              <dt className="text-[11px] text-muted">{k}</dt>
              <dd className={`mt-1 font-mono text-base ${STATUS[s as "ok"]}`}>{v}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section>
        <h3 className="font-serif text-lg">Revenue classification and Money-Lenders Act audit</h3>
        <table className="mt-3 w-full text-left text-[12px]">
          <thead className="text-[11px] text-muted">
            <tr className="border-b border-line">
              <th className="py-2 pr-2 font-medium">Check</th>
              <th className="py-2 pr-2 font-medium">Finding</th>
              <th className="py-2 pr-2 font-medium">Rule</th>
              <th className="py-2 text-right font-medium">Status</th>
            </tr>
          </thead>
          <tbody>
            {r.statutory.map((s) => (
              <tr key={s.check} className="border-b border-line/60 align-top">
                <td className="py-2 pr-2">{s.check}</td>
                <td className="py-2 pr-2 font-mono text-[11px]">{s.finding}</td>
                <td className="py-2 pr-2 text-[11px] text-muted">{s.rule}</td>
                <td className={`py-2 text-right text-[11px] font-medium ${STATUS[s.status]}`}>{STATUS_LABEL[s.status]}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {r.loan && (
        <section>
          <h3 className="font-serif text-lg">Loan terms extracted from the stamp paper</h3>
          <dl className="mt-3 grid grid-cols-2 gap-x-6 gap-y-2 font-mono text-[11px] md:grid-cols-3">
            {[
              ["Principal", r.loan.principal ? `Rs. ${r.loan.principal.toLocaleString("en-IN")}` : "not found"],
              ["Rate", r.loan.ratePerMonthPct !== null ? `${r.loan.ratePerMonthPct}% / month` : "not found"],
              ["Compounding", r.loan.compounding ? "monthly" : "none"],
              ["GPA rider", r.loan.gpaRider ? (r.loan.gpaIrrevocable ? "irrevocable" : "yes") : "none"],
              ["Sale on default", r.loan.saleOnDefault ? `after ${r.loan.defaultTriggerInstalments ?? "?"} missed` : "no"],
            ].map(([k, v]) => (
              <div key={k}>
                <dt className="text-faint">{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}
    </div>
  );
}

export default function IntelligenceCanvas({
  result,
  tab,
  setTab,
  mode3d,
  setMode3d,
  active,
}: {
  result: AuditResult;
  tab: CanvasTab;
  setTab: (t: CanvasTab) => void;
  mode3d: "parcel" | "stack";
  setMode3d: (m: "parcel" | "stack") => void;
  active: Flag | null;
}) {
  const tabs: [CanvasTab, string][] = [
    ["3d", "3D spatial & deed stack"],
    ["graph", "30-year lineage graph"],
    ["diff", "Schedule & statutory diff"],
  ];
  return (
    <div className="flex h-full flex-col">
      <div role="tablist" className="flex items-center gap-1 border-b border-line px-3 py-2">
        {tabs.map(([id, label]) => (
          <button
            key={id}
            role="tab"
            type="button"
            aria-selected={tab === id}
            onClick={() => setTab(id)}
            className={`rounded-md px-2.5 py-1 text-[12px] ${tab === id ? "bg-ink text-canvas" : "text-muted hover:bg-surface-2 hover:text-ink"}`}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="relative min-h-0 flex-1">
        {tab === "3d" && (
          <>
            <div className="absolute left-3 top-3 z-10 flex gap-1 rounded-md border border-line bg-surface p-0.5 text-[11px]">
              {(["parcel", "stack"] as const).map((m) => (
                <button key={m} type="button" onClick={() => setMode3d(m)} aria-pressed={mode3d === m} className={`rounded px-2 py-1 ${mode3d === m ? "bg-surface-2 text-ink" : "text-muted"}`}>
                  {m === "parcel" ? "FMB parcel & encroachment" : "Exploded deed stack"}
                </button>
              ))}
            </div>
            {active?.inspect3D && (
              <p className="glass absolute bottom-3 left-3 right-3 z-10 rounded-md border border-line px-3 py-2 text-[12px]">
                <span className="font-medium">Inspecting:</span> {active.title}
              </p>
            )}
            <div className="h-full">
              <SpatialTitle3D key={`${result.caseId}-${mode3d}`} result={result} mode={mode3d} />
            </div>
            <p className="pointer-events-none absolute right-3 top-3 font-mono text-[10px] text-faint">Drag to orbit, scroll to zoom</p>
          </>
        )}
        {tab === "graph" && <LineageGraph result={result} />}
        {tab === "diff" && <div className="h-full overflow-y-auto"><DiffMatrix r={result} /></div>}
      </div>
    </div>
  );
}
