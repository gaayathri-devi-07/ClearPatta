"use client";

import { motion } from "framer-motion";
import { Check, Loader2, RotateCcw } from "lucide-react";
import { useEffect, useState } from "react";
import type { AuditResult } from "@/lib/types";

const STEP_MS = 650;

/** Replays the five-agent run stage by stage, including the OCR self-correction loop. */
export default function TelemetryBar({ result, onDone, onRerun }: { result: AuditResult; onDone: () => void; onRerun: () => void }) {
  const runs = result.telemetry;
  const sc = runs[0].selfCorrection;
  // Phase units: vision gets an extra unit for the ROI retry when it happened.
  const units = runs.map((r, i) => (i === 0 && sc ? 2 : 1));
  const total = units.reduce((a, b) => a + b, 0);
  const [t, setT] = useState(0);

  useEffect(() => {
    const id = setInterval(() => setT((v) => (v >= total ? v : v + 1)), STEP_MS);
    return () => clearInterval(id);
  }, [total]);
  useEffect(() => {
    if (t >= total) onDone();
  }, [t, total, onDone]);

  const starts = units.map((_, i) => units.slice(0, i).reduce((a, b) => a + b, 0));
  const state = units.map((u, i) => (t >= starts[i] + u ? "done" : t >= starts[i] ? "run" : "idle"));
  const retrying = sc && t === 1;

  const current = state.findIndex((x) => x === "run");

  return (
    <div className="flex items-center gap-4 border-b border-line bg-canvas px-5 py-2.5">
      <ol className="flex min-w-0 flex-1 items-center gap-2 overflow-x-auto">
        {runs.map((r, i) => (
          <li key={r.id} className="flex shrink-0 items-center gap-2" title={`${r.name}: ${r.notes.join(" | ")}`}>
            {i > 0 && <span className={`h-px w-6 ${state[i] === "idle" ? "bg-line" : "bg-clear"}`} aria-hidden />}
            <span className={`flex h-5 w-5 items-center justify-center rounded-full border ${state[i] === "done" ? "border-clear text-clear" : state[i] === "run" ? "border-accent text-accent" : "border-line text-faint"}`}>
              {state[i] === "done" ? <Check size={11} /> : state[i] === "run" ? <Loader2 size={11} className="animate-spin" /> : <span className="text-[9px]">{i + 1}</span>}
            </span>
            <span className={`text-[12px] ${state[i] === "idle" ? "text-faint" : "text-ink"}`}>{r.name.split(" & ")[0]}</span>
            {state[i] === "done" && <span className="font-mono text-[10px] text-faint">{r.ms < 1 ? r.ms.toFixed(2) : r.ms.toFixed(0)} ms</span>}
          </li>
        ))}
      </ol>
      <motion.p key={current} initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="hidden max-w-[34ch] truncate font-mono text-[11px] text-muted xl:block" aria-live="polite">
        {retrying && sc
          ? <span className="text-warn">Field read at {Math.round(sc.before * 100)}%, re-reading a sharpened crop</span>
          : current >= 0
            ? `${runs[current].name}: working`
            : `All five agents done | ${result.engine === "deterministic" ? "deterministic engine" : "Gemini + deterministic"}`}
      </motion.p>
      <button type="button" onClick={onRerun} className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-line px-3 py-1.5 text-xs text-ink hover:border-ink">
        <RotateCcw size={12} /> Re-run
      </button>
    </div>
  );
}
