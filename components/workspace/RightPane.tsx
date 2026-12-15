"use client";

import { animate, motion } from "framer-motion";
import { Box, Crosshair } from "lucide-react";
import { useEffect, useState } from "react";
import type { AuditResult, Flag, Verdict } from "@/lib/types";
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
  const [prev, setPrev] = useState(result.caseId);
  if (prev !== result.caseId) {
    setPrev(result.caseId);
    setDone({});
  }
  const left = result.checklist.filter((c) => !done[c.id]).length;

  return (
    <div className="space-y-7 p-5">
      <section aria-live="polite">
        <p className="text-[11px] text-muted">
          Title & contract safety score | S.No. <span className="font-mono">{result.survey}</span>
          {result.village && `, ${result.village}`}
        </p>
        {running ? (
          <div className="mt-2 flex h-[104px] items-center">
            <p className="font-serif text-3xl italic text-faint">Auditing</p>
          </div>
        ) : (
          <>
            <p className="mt-1 font-serif text-[88px] italic leading-none tracking-tight">
              <span className={v.cls.split(" ")[0]}>
                <Score value={result.score} />
              </span>
              <span className="text-2xl not-italic text-faint">/100</span>
            </p>
            <div className="mt-2 h-1 w-full bg-surface-2">
              <motion.div className={`h-1 ${v.bar}`} initial={{ width: 0 }} animate={{ width: `${result.score}%` }} transition={{ duration: 1.1 }} />
            </div>
            <p className={`mt-3 inline-block rounded border px-2 py-0.5 text-xs font-medium ${v.cls}`}>{v.label}</p>
            <p className="mt-2 font-mono text-[10px] text-faint">ULPIN {result.ulpin} | {result.flags.length} findings | {result.engine}</p>
          </>
        )}
      </section>

      {!running && <VoiceCounselor key={result.caseId + result.generatedAt} briefs={result.voice} />}

      <section>
        <h3 className="font-serif text-lg">Findings</h3>
        <ul className="mt-3 space-y-2">
          {result.flags.map((f) => (
            <li
              key={f.id}
              className={`rounded-md border border-l-2 border-line bg-surface p-3 transition-colors ${SEV[f.severity]} ${active?.id === f.id ? "ring-1 ring-accent" : ""}`}
            >
              <p className={`text-[10px] font-medium ${SEV_TEXT[f.severity]}`}>
                {SEV_LABEL[f.severity]} | {f.agent} agent
              </p>
              <p className="mt-1 text-[13px] font-medium leading-snug">{f.title}</p>
              <p className="mt-1 text-[12px] leading-relaxed text-muted">{f.detail}</p>
              {f.rule && <p className="mt-1.5 font-mono text-[10px] leading-snug text-faint">{f.rule}</p>}
              <div className="mt-2 flex gap-2">
                {f.evidence.length > 0 && (
                  <button type="button" onClick={() => onLocate(f)} className="inline-flex items-center gap-1 rounded border border-line px-2 py-0.5 text-[11px] hover:border-ink">
                    <Crosshair size={11} /> Locate on document
                  </button>
                )}
                {f.inspect3D && (
                  <button type="button" onClick={() => onInspect(f)} className="inline-flex items-center gap-1 rounded border border-line px-2 py-0.5 text-[11px] hover:border-ink">
                    <Box size={11} /> Inspect in 3D
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <div className="flex items-baseline justify-between">
          <h3 className="font-serif text-lg">Before you sign</h3>
          <span className="font-mono text-[10px] text-muted">{left} open</span>
        </div>
        <ul className="mt-3 space-y-1.5">
          {result.checklist.map((c) => (
            <li key={c.id}>
              <label className="flex cursor-pointer items-start gap-2.5 rounded-md px-1 py-1 text-[13px] leading-snug hover:bg-surface-2">
                <input
                  type="checkbox"
                  checked={!!done[c.id]}
                  onChange={(e) => setDone((d) => ({ ...d, [c.id]: e.target.checked }))}
                  className="mt-0.5 h-3.5 w-3.5 shrink-0 accent-[var(--accent)]"
                />
                <span className={done[c.id] ? "text-faint line-through" : ""}>{c.text}</span>
              </label>
            </li>
          ))}
        </ul>
      </section>

      <p className="border-t border-line pt-4 text-[11px] leading-relaxed text-faint">
        Pre-transaction risk screening, not legal advice. Each finding cites the line it came from so an advocate or Sub-Registrar can confirm it.
      </p>
    </div>
  );
}
