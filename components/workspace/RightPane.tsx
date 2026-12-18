"use client";

import { animate, motion } from "framer-motion";
import { Box, Crosshair, ExternalLink } from "lucide-react";
import { useEffect, useState } from "react";
import { OFFICIAL_CHECKS } from "@/lib/states";
import type { AuditResult, Flag, Verdict } from "@/lib/types";
import { SOURCE_LABEL } from "./IntelligenceCanvas";
import VoiceCounselor from "./VoiceCounselor";

const VERDICT: Record<Verdict, { label: string; cls: string; bar: string }> = {
  CRITICAL_BLOCKER: { label: "Critical blocker: do not sign", cls: "text-critical border-critical", bar: "bg-critical" },
  VERIFY_BEFORE_PAYING: { label: "Verify before paying", cls: "text-warn border-warn", bar: "bg-warn" },
  CLEAR_TITLE: { label: "Clear title", cls: "text-clear border-clear", bar: "bg-clear" },
};
const SEV = { critical: "border-l-critical", warn: "border-l-warn", info: "border-l-accent" };
const SEV_TEXT = { critical: "text-critical", warn: "text-warn", info: "text-accent" };
const SEV_LABEL = { critical: "Critical", warn: "Verify", info: "Note" };

function Score({ value }: { value: number }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    const c = animate(0, value, { duration: 1.1, ease: [0.22, 1, 0.36, 1], onUpdate: (v) => setN(Math.round(v)) });
    return () => c.stop();
  }, [value]);
  return <>{n}</>;
}

export default function RightPane({
  result,
  running,
  active,
  onLocate,
  onInspect,
}: {
  result: AuditResult;
  running: boolean;
  active: Flag | null;
  onLocate: (f: Flag) => void;
  onInspect: (f: Flag) => void;
}) {
  const v = VERDICT[result.verdict];
  const [done, setDone] = useState<Record<string, boolean>>({});
  const [official, setOfficial] = useState<Record<string, "match" | "mismatch">>({});
  const [prev, setPrev] = useState(result.caseId);
  if (prev !== result.caseId) {
    setPrev(result.caseId);
    setDone({});
    setOfficial({});
  }
  const left = result.checklist.filter((c) => !done[c.id]).length;
  const checks = OFFICIAL_CHECKS[result.state] ?? [];
  const mismatched = checks.filter((c) => official[c.id] === "mismatch");
  const [view, setView] = useState<"findings" | "official" | "checklist" | "listen">("findings");
  const counts = { critical: 0, warn: 0, info: 0 };
  for (const f of result.flags) counts[f.severity]++;
  const summary = [counts.critical && `${counts.critical} blocker${counts.critical > 1 ? "s" : ""}`, counts.warn && `${counts.warn} to verify`, counts.info && `${counts.info} note${counts.info > 1 ? "s" : ""}`]
    .filter(Boolean)
    .join(", ");
  const views: [typeof view, string][] = [
    ["findings", `Findings (${result.flags.length})`],
    ...(checks.length ? [["official", "Official check"] as [typeof view, string]] : []),
    ["checklist", `Before you sign (${left})`],
    ["listen", "Listen"],
  ];

  return (
    <div className="flex min-h-full flex-col">
      <section aria-live="polite" className="border-b border-line px-7 pb-6 pt-7">
        <p className="text-[12px] text-muted">
          Survey No. <span className="font-mono text-ink">{result.survey}</span>
          {result.village && `, ${result.village}`}
        </p>
        {running ? (
          <div className="flex h-[92px] items-center">
            <p className="font-serif text-3xl italic text-faint">Auditing</p>
          </div>
        ) : (
          <div className="mt-2 flex items-end gap-5">
            <p className="font-serif text-[76px] italic leading-[0.9] tracking-tight">
              <span className={v.cls.split(" ")[0]}>
                <Score value={result.score} />
              </span>
              <span className="text-xl not-italic text-faint">/100</span>
            </p>
            <div className="mb-1.5 min-w-0">
              <p className={`inline-block rounded-full border px-2.5 py-0.5 text-xs font-medium ${v.cls}`}>{v.label}</p>
              <p className="mt-2 text-[13px] text-muted">{summary || "No issues found"}</p>
            </div>
          </div>
        )}
        {!running && mismatched.length > 0 && (
          <p role="alert" className="mt-3 rounded-md border border-critical px-3 py-2 text-[12px] text-critical">
            You found that the official {mismatched.map((c) => c.record).join(", ")} does not match these papers. Do not sign or pay.
          </p>
        )}
        {!running && result.demo && (
          <p className="mt-3 text-[12px] text-muted">Sample case: names and the land list are illustrative. Upload your own papers for a real check.</p>
        )}
        {!running && (
          <div className="mt-4 h-1 w-full rounded-full bg-surface-2">
            <motion.div className={`h-1 rounded-full ${v.bar}`} initial={{ width: 0 }} animate={{ width: `${result.score}%` }} transition={{ duration: 1.1 }} />
          </div>
        )}
      </section>

      <div role="tablist" className="no-scrollbar flex gap-5 overflow-x-auto border-b border-line px-7">
        {views.map(([id, label]) => (
          <button
            key={id}
            role="tab"
            type="button"
            aria-selected={view === id}
            onClick={() => setView(id)}
            className={`-mb-px whitespace-nowrap border-b-2 py-3 text-[13px] transition-colors ${view === id ? "border-ink text-ink" : "border-transparent text-muted hover:text-ink"}`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="flex-1 px-7 py-6">
        {view === "findings" && (
          <ul className="space-y-4">
            {result.flags.map((f) => (
              <li key={f.id} className={`rounded-lg border border-l-[3px] border-line bg-surface p-5 transition-shadow ${SEV[f.severity]} ${active?.id === f.id ? "ring-1 ring-accent" : ""}`}>
                <p className="flex justify-between gap-3 text-[11px]">
                  <span className={`font-medium ${SEV_TEXT[f.severity]}`}>{SEV_LABEL[f.severity]}</span>
                  <span className="text-faint">{SOURCE_LABEL[f.source ?? "document"]}</span>
                </p>
                <p className="mt-1.5 text-[15px] font-medium leading-snug">{f.title}</p>
                <p className="mt-2 text-[13.5px] leading-relaxed text-muted">{f.detail}</p>
                {f.rule && (
                  <details className="mt-3 text-[12px] text-faint">
                    <summary className="cursor-pointer select-none hover:text-muted">Legal basis</summary>
                    <p className="mt-1.5 font-mono text-[11px] leading-relaxed">{f.rule}</p>
                  </details>
                )}
                {(f.evidence.length > 0 || f.inspect3D) && (
                  <div className="mt-4 flex flex-wrap gap-2">
                    {f.evidence.length > 0 && (
                      <button type="button" onClick={() => onLocate(f)} className="inline-flex items-center gap-1.5 rounded-full border border-line px-3 py-1 text-[12px] hover:border-ink">
                        <Crosshair size={12} /> Show on document
                      </button>
                    )}
                    {f.inspect3D && (
                      <button type="button" onClick={() => onInspect(f)} className="inline-flex items-center gap-1.5 rounded-full border border-line px-3 py-1 text-[12px] hover:border-ink">
                        <Box size={12} /> See in 3D
                      </button>
                    )}
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}

        {view === "official" && (
          <div>
            <p className="text-[13px] leading-relaxed text-muted">
              Government portals have no public connection and ask for a CAPTCHA, so open each one, enter these details, and tell ClearPatta what it shows.
            </p>
            <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1 rounded-md border border-line bg-surface-2 px-3 py-2 font-mono text-[12px]">
              {[
                ["District", result.district],
                ["Taluk", result.taluk],
                ["Village", result.village],
                ["Survey No.", result.survey],
              ].map(([k, val]) => (
                <div key={k}>
                  <dt className="text-faint">{k}</dt>
                  <dd className="select-all">{val || "not found in papers"}</dd>
                </div>
              ))}
            </dl>
            <ul className="mt-4 space-y-3">
              {checks.map((c) => (
                <li key={c.id} className="rounded-lg border border-line bg-surface p-4">
                  <a href={c.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-[14px] font-medium hover:underline">
                    {c.record} <ExternalLink size={12} />
                  </a>
                  <p className="mt-1 text-[12px] text-muted">
                    {c.portal}: {c.steps}
                  </p>
                  <p className="mt-2 text-[13px] leading-snug">{c.compare}</p>
                  <div className="mt-3 flex gap-2" role="group" aria-label={`What the official ${c.record} shows`}>
                    {(["match", "mismatch"] as const).map((m) => (
                      <button
                        key={m}
                        type="button"
                        aria-pressed={official[c.id] === m}
                        onClick={() => setOfficial((o) => ({ ...o, [c.id]: m }))}
                        className={`rounded-full border px-3 py-1 text-[12px] ${
                          official[c.id] === m ? (m === "match" ? "border-clear text-clear" : "border-critical text-critical") : "border-line text-muted hover:border-ink"
                        }`}
                      >
                        {m === "match" ? "Matches" : "Does not match"}
                      </button>
                    ))}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}

        {view === "checklist" && (
          <ul className="space-y-2">
            {result.checklist.map((c) => (
              <li key={c.id}>
                <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-line px-4 py-3.5 text-[14px] leading-snug hover:bg-surface-2">
                  <input
                    type="checkbox"
                    checked={!!done[c.id]}
                    onChange={(e) => setDone((d) => ({ ...d, [c.id]: e.target.checked }))}
                    className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--accent)]"
                  />
                  <span className={done[c.id] ? "text-faint line-through" : ""}>{c.text}</span>
                </label>
              </li>
            ))}
          </ul>
        )}

        {view === "listen" && (running ? <p className="text-[13px] text-muted">Available once the audit finishes.</p> : <VoiceCounselor key={result.caseId + result.generatedAt} briefs={result.voice} />)}
      </div>

      <p className="border-t border-line px-7 py-4 text-[11px] leading-relaxed text-faint">
        Pre-transaction risk screening, not legal advice. Each finding cites the line it came from so an advocate or Sub-Registrar can confirm it.
      </p>
    </div>
  );
}
