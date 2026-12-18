"use client";

import dynamic from "next/dynamic";
import type { AuditResult, Flag, OwnerRow, Severity, Source } from "@/lib/types";
import DocViewer from "./DocViewer";

const SpatialTitle3D = dynamic(() => import("../SpatialTitle3D"), {
  ssr: false,
  loading: () => <Pending label="Loading 3D inspector" />,
});
const LineageGraph = dynamic(() => import("./LineageGraph"), {
  ssr: false,
  loading: () => <Pending label="Loading lineage graph" />,
});

export type CanvasTab = "docs" | "3d" | "graph" | "diff";

function Pending({ label }: { label: string }) {
  return <div className="flex h-full items-center justify-center font-mono text-xs text-faint">{label}</div>;
}

const STATUS: Record<Severity | "ok", string> = {
  critical: "text-critical",
  warn: "text-warn",
  info: "text-accent",
  ok: "text-clear",
};
const STATUS_LABEL: Record<Severity | "ok", string> = {
  critical: "Blocker",
  warn: "Verify",
  info: "Note",
  ok: "Pass",
};

export const SOURCE_LABEL: Record<Source, string> = {
  document: "From your papers",
  official: "Official list",
  user_confirmed: "You confirmed",
  demo: "Sample data",
  not_checked: "Not checked",
};

const HOW: Record<OwnerRow["how"], string> = {
  EARLIEST_ON_RECORD: "Earliest owner on record",
  SALE: "Bought",
  GIFT: "Gift / settlement",
  INHERITANCE: "Inherited",
  RELEASE: "Release of share",
  PARTITION_UNREGISTERED: "Unregistered partition",
  GPA: "Power of attorney",
  DRAFT_SALE: "Draft sale",
  CANCELLATION: "Cancellation",
};

function OwnerHistory({ r }: { r: AuditResult }) {
  if (!r.owners.length) return null;
  return (
    <section className="border-t border-line px-6 py-5">
      <h3 className="font-serif text-lg">Every owner on record</h3>
      <p className="mt-1 text-[12px] text-muted">Oldest first, replayed deed by deed. Acres show what each person received and what they still hold.</p>
      <table className="mt-3 w-full text-left text-[13px]">
        <thead className="text-[12px] text-muted">
          <tr className="border-b border-line">
            <th className="py-2 pr-3 font-medium">Year</th>
            <th className="py-2 pr-3 font-medium">Owner</th>
            <th className="py-2 pr-3 font-medium">How</th>
            <th className="py-2 pr-3 font-medium">From</th>
            <th className="py-2 pr-3 font-medium">Deed</th>
            <th className="py-2 pr-3 text-right font-medium">Received</th>
            <th className="py-2 text-right font-medium">Holds now</th>
          </tr>
        </thead>
        <tbody>
          {r.owners.map((o, i) => (
            <tr key={i} className="border-b border-line/60 align-top">
              <td className="py-2 pr-3 font-mono text-[12px]">{o.year}</td>
              <td className="py-2 pr-3">
                {o.name}
                {o.aliases.length > 0 && <span className="block text-[11px] text-faint">also written {o.aliases.join(", ")}</span>}
              </td>
              <td className="py-2 pr-3 text-muted">{HOW[o.how]}</td>
              <td className="py-2 pr-3 text-muted">{o.from.join(", ") || "—"}</td>
              <td className="py-2 pr-3 font-mono text-[12px]">{o.docNo ?? "—"}</td>
              <td className="py-2 pr-3 text-right font-mono text-[12px]">{o.acres.toFixed(2)} ac</td>
              <td className={`py-2 text-right font-mono text-[12px] ${o.holdsNow > 0 ? "text-ink" : "text-faint"}`}>{o.holdsNow.toFixed(2)} ac</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

function DiffMatrix({ r }: { r: AuditResult }) {
  const inflation = r.flags.find((f) => f.code === "AREA_INFLATION");
  const areaDelta = Math.abs(r.parcel.computedAcres - r.parcel.deedAcres) / Math.max(r.parcel.deedAcres, 0.01);
  return (
    <div className="mx-auto max-w-4xl space-y-12 px-8 py-8 text-sm">
      <section>
        <h3 className="font-serif text-xl">Do the boundaries match?</h3>
        <p className="mt-1 text-[13px] text-muted">Each side of the plot in the Mother Deed against the deed you are about to sign.</p>
        {r.boundaries.length ? (
          <table className="mt-4 w-full text-left text-[13px]">
            <thead className="text-[12px] text-muted">
              <tr className="border-b border-line">
                <th className="py-3 pr-4 font-medium">Side</th>
                <th className="py-3 pr-4 font-medium">Mother Deed</th>
                <th className="py-3 pr-4 font-medium">Pending deed</th>
                <th className="py-3 text-right font-medium">Match</th>
              </tr>
            </thead>
            <tbody>
              {r.boundaries.map((b) => (
                <tr key={b.side} className="border-b border-line/60">
                  <td className="py-3 pr-4 font-mono">{b.side}</td>
                  <td className="py-3 pr-4">{b.mother}</td>
                  <td className="py-3 pr-4">{b.draft}</td>
                  <td className={`py-3 text-right font-mono ${b.match ? "text-clear" : "text-warn"}`}>{Math.round(b.similarity * 100)}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="mt-2 text-muted">This packet has no pair of deeds with boundary schedules to compare.</p>
        )}
      </section>

      <section>
        <h3 className="font-serif text-xl">Is the land size consistent?</h3>
        <p className="mt-1 text-[13px] text-muted">Acres in the parent deed, the survey map, and everything sold out of it so far.</p>
        <dl className="mt-4 grid grid-cols-1 gap-px overflow-hidden rounded-lg border border-line bg-line text-[13px] sm:grid-cols-3">
          {[
            ["Parent deed", `${r.parcel.deedAcres.toFixed(2)} ac`, "ok"],
            ["FMB polygon (computed)", `${r.parcel.computedAcres.toFixed(2)} ac`, areaDelta < 0.05 ? "ok" : "warn"],
            ["Conveyed out of parent", inflation ? `${inflation.params.sold} ac` : "within extent", inflation ? "warn" : "ok"],
          ].map(([k, v, s]) => (
            <div key={k} className="bg-surface p-5">
              <dt className="text-[11px] text-muted">{k}</dt>
              <dd className={`mt-2 font-mono text-xl ${STATUS[s as "ok"]}`}>{v}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section>
        <h3 className="font-serif text-xl">Can this land and this loan be legally signed?</h3>
        <p className="mt-1 text-[13px] text-muted">Restricted-land registries and the Money-Lenders Act, checked rule by rule.</p>
        <table className="mt-4 w-full text-left text-[13px]">
          <thead className="text-[12px] text-muted">
            <tr className="border-b border-line">
              <th className="py-3 pr-4 font-medium">Check</th>
              <th className="py-3 pr-4 font-medium">Finding</th>
              <th className="py-3 pr-4 font-medium">Rule</th>
              <th className="py-3 text-right font-medium">Status</th>
            </tr>
          </thead>
          <tbody>
            {r.statutory.map((s) => (
              <tr key={s.check} className="border-b border-line/60 align-top">
                <td className="py-3 pr-4">{s.check}</td>
                <td className="py-3 pr-4 font-mono text-[12px]">{s.finding}</td>
                <td className="py-3 pr-4 text-[12px] leading-relaxed text-muted">{s.rule}</td>
                <td className={`py-3 text-right text-[12px] font-medium ${STATUS[s.status]}`}>
                  {s.source === "not_checked" ? "Not checked" : STATUS_LABEL[s.status]}
                  <span className="block text-[11px] font-normal text-faint">{SOURCE_LABEL[s.source]}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {r.loan && (
        <section>
          <h3 className="font-serif text-xl">Loan terms found on the stamp paper</h3>
          <dl className="mt-4 grid grid-cols-2 gap-x-8 gap-y-4 font-mono text-[13px] md:grid-cols-3">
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
  onSelect,
  lead,
}: {
  result: AuditResult;
  tab: CanvasTab;
  setTab: (t: CanvasTab) => void;
  mode3d: "parcel" | "stack";
  setMode3d: (m: "parcel" | "stack") => void;
  active: Flag | null;
  onSelect: (f: Flag) => void;
  /** Rendered before the tabs, e.g. the sidebar toggle when the sidebar is closed. */
  lead?: React.ReactNode;
}) {
  const tabs: [CanvasTab, string][] = [
    ["docs", `Documents (${result.docs.length})`],
    ["3d", "3D land view"],
    ["graph", "Ownership history"],
    ["diff", "Checks in detail"],
  ];
  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-3 border-b border-line px-4">
        {lead}
        <div role="tablist" className="no-scrollbar flex min-w-0 items-center gap-5 overflow-x-auto px-2">
          {tabs.map(([id, label]) => (
            <button
              key={id}
              role="tab"
              type="button"
              aria-selected={tab === id}
              onClick={() => setTab(id)}
              className={`-mb-px shrink-0 border-b-2 py-3 text-[13px] transition-colors ${tab === id ? "border-ink text-ink" : "border-transparent text-muted hover:text-ink"}`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      <div className="relative min-h-0 flex-1">
        {tab === "docs" && <DocViewer result={result} active={active} onSelect={onSelect} />}
        {tab === "3d" && (
          <>
            <div className="absolute left-3 top-3 z-10 flex gap-1 rounded-md border border-line bg-surface p-0.5 text-[11px]">
              {(["parcel", "stack"] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMode3d(m)}
                  aria-pressed={mode3d === m}
                  className={`rounded px-2 py-1 ${mode3d === m ? "bg-surface-2 text-ink" : "text-muted"}`}
                >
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
        {tab === "graph" && (
          <div className="flex h-full flex-col overflow-y-auto">
            <div className="h-[60%] min-h-[320px] shrink-0">
              <LineageGraph result={result} />
            </div>
            <OwnerHistory r={result} />
          </div>
        )}
        {tab === "diff" && (
          <div className="h-full overflow-y-auto">
            <DiffMatrix r={result} />
          </div>
        )}
      </div>
    </div>
  );
}
