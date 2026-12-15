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

  return (
    <div className="border-b border-line bg-canvas">
      <div className="flex items-stretch overflow-x-auto">
        <ol className="grid min-w-[900px] flex-1 grid-cols-5">
          {runs.map((r, i) => (
            <li key={r.id} className={`relative border-r border-line px-3 py-2 ${state[i] === "run" ? "bg-surface-2" : ""}`}>
              {state[i] === "run" && <motion.span layoutId="beam" className="absolute inset-x-0 top-0 h-px bg-accent" />}
              <div className="flex items-center gap-2 text-[11px]">
                <span className={`flex h-4 w-4 items-center justify-center rounded-full border ${state[i] === "done" ? "border-clear text-clear" : state[i] === "run" ? "border-accent text-accent" : "border-line text-faint"}`}>
                  {state[i] === "done" ? <Check size={10} /> : state[i] === "run" ? <Loader2 size={10} className="animate-spin" /> : <span className="text-[8px]">{i + 1}</span>}
                </span>
                <span className="truncate font-medium">{r.name}</span>
              </div>
              <div className="mt-1 flex gap-3 font-mono text-[10px] text-muted">
                <span>{state[i] === "done" ? `${r.ms < 1 ? r.ms.toFixed(2) : r.ms.toFixed(0)} ms` : "-- ms"}</span>
                <span>conf {state[i] === "done" ? `${Math.round(r.confidence * 100)}%` : "--"}</span>
              </div>
              <p className="mt-0.5 truncate font-mono text-[10px] text-faint" title={r.notes.join(" | ")}>
                {i === 0 && retrying && sc ? (
                  <span className="text-warn">
                    Field at {Math.round(sc.before * 100)}% &lt; 80%: running high-contrast ROI pass
                  </span>
                ) : state[i] === "done" ? (
                  r.notes[i === 0 && sc ? 1 : 0]
                ) : state[i] === "run" ? (
                  "working"
                ) : (
                  "queued"
                )}
              </p>
            </li>
          ))}
        </ol>
        <div className="flex shrink-0 items-center gap-3 px-3">
          <span className="hidden font-mono text-[10px] text-faint xl:inline">{result.engine === "deterministic" ? "Engine: deterministic" : "Engine: Gemini + deterministic"}</span>
          <button type="button" onClick={onRerun} className="inline-flex items-center gap-1.5 rounded-md bg-ink px-3 py-1.5 text-xs font-medium text-canvas hover:opacity-85">
            <RotateCcw size={12} /> Re-run live audit
          </button>
        </div>
      </div>
    </div>
  );
}
