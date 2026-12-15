"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { AuditResult, DocLine, Flag, Severity, SourceDoc } from "@/lib/types";

const SEV_STROKE: Record<Severity, string> = { critical: "var(--critical)", warn: "var(--warn)", info: "var(--accent)" };

const PAPER: Record<string, string> = {
  STAMP_PAPER: "bg-[#eef3e4] text-[#1d2a1a]",
  PATTA: "bg-[#f4f1e8] text-[#1f1d18]",
  EC: "bg-[#fbfaf6] text-[#1f1d18]",
  default: "bg-[#fbf9f3] text-[#1f1d18]",
};

function LineText({ l }: { l: DocLine }) {
  // Sizes are in container-query units so the page reads the same at any pane width.
  const size =
    l.style === "title" ? "text-[2.6cqw] font-semibold tracking-wide" : l.style === "header" ? "text-[2cqw] font-semibold" : l.style === "stamp" ? "text-[2.3cqw] font-bold tracking-[0.2em]" : l.style === "small" ? "text-[1.35cqw]" : l.style === "table" ? "font-mono text-[1.4cqw] whitespace-pre" : "text-[1.6cqw]";
  const center = l.style === "title" || l.style === "stamp" || (l.style === "small" && l.bbox[1] > 150) || (l.style === "header" && l.gloss);
  return (
    <div className={`${size} leading-[1.2] ${center ? "text-center" : ""} ${l.handwritten ? "-rotate-3 font-serif italic text-[#1c3faa]" : ""}`}>
      <span>{l.text}</span>
      {l.gloss && <span className="block text-[1.3cqw] italic opacity-60">{l.gloss}</span>}
    </div>
  );
}

function Page({ doc, marks, activeIds, onPick }: { doc: SourceDoc; marks: Map<string, Flag>; activeIds: Set<string>; onPick: (f: Flag) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const first = [...activeIds][0];
    if (!first || !ref.current) return;
    ref.current.querySelector(`[data-line="${first}"]`)?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [activeIds]);

  return (
    <div ref={ref} className={`@container relative mx-auto aspect-[1/1.414] w-full max-w-[560px] overflow-hidden rounded-sm shadow-[0_20px_50px_-30px_rgba(0,0,0,0.6)] ${doc.imageUrl ? "bg-white" : (PAPER[doc.kind] ?? PAPER.default)}`}>
      {doc.imageUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={doc.imageUrl} alt={`Uploaded page: ${doc.title}`} className="absolute inset-0 h-full w-full object-fill" />
      ) : (
        <>
          {doc.kind === "STAMP_PAPER" && (
            <>
              <div className="absolute inset-x-[8%] top-[2%] h-[16%] rounded-sm border-2 border-double border-[#5d7a4f]/50" />
              <div className="absolute right-[8%] top-[4%] flex h-[11%] w-[15%] items-center justify-center rounded-full border border-[#5d7a4f]/60 text-center text-[1.2cqw] leading-tight text-[#5d7a4f]">
                Satyameva
                <br />
                Jayate
              </div>
              <div className="absolute bottom-[3%] right-[6%] h-[9%] w-[16%] rotate-[-8deg] rounded-full border-2 border-[#7c2a3a]/40" title="Sub-registrar seal zone" />
            </>
          )}
          {doc.kind === "PATTA" && <div className="absolute right-[6%] top-[6%] h-[10%] w-[14%] rotate-[10deg] rounded-full border-2 border-[#33408a]/35" title="Revenue seal" />}
          {doc.lines.map((l) => (
            <div
              key={l.id}
              data-line={l.id}
              className="absolute overflow-hidden"
              style={{ top: `${l.bbox[0] / 10}%`, left: `${l.bbox[1] / 10}%`, width: `${(l.bbox[3] - l.bbox[1]) / 10}%`, height: `${(l.bbox[2] - l.bbox[0]) / 10}%` }}
            >
              <LineText l={l} />
            </div>
          ))}
        </>
      )}
      {doc.imageUrl && doc.lines.map((l) => <span key={l.id} data-line={l.id} className="absolute" style={{ top: `${l.bbox[0] / 10}%`, left: `${l.bbox[1] / 10}%` }} />)}

      <svg className="absolute inset-0 h-full w-full" viewBox="0 0 1000 1000" preserveAspectRatio="none" aria-hidden>
        {doc.lines.map((l) => {
          const f = marks.get(l.id);
          const lowConf = l.conf < 0.8;
          if (!f && !lowConf && !l.enhanced) return null;
          const on = activeIds.has(l.id);
          const color = f ? SEV_STROKE[f.severity] : "var(--warn)";
          const [y0, x0, y1, x1] = l.bbox;
          return (
            <rect
              key={l.id}
              x={x0 - 6}
              y={y0 - 4}
              width={x1 - x0 + 12}
              height={y1 - y0 + 8}
              rx="3"
              fill={color}
              fillOpacity={on ? 0.14 : 0.05}
              stroke={color}
              strokeWidth={on ? 2.5 : 1.2}
              strokeDasharray={f ? undefined : "6 4"}
              className={`${on ? "pulse-box" : ""} ${f ? "cursor-pointer" : ""}`}
              style={{ pointerEvents: f ? "auto" : "none" }}
              onClick={() => f && onPick(f)}
              vectorEffect="non-scaling-stroke"
            >
              <title>{f ? f.title : l.enhanced ? `Re-read by high-contrast ROI pass (${Math.round(l.conf * 100)}%)` : `Low-confidence read (${Math.round(l.conf * 100)}%)`}</title>
            </rect>
          );
        })}
      </svg>
    </div>
  );
}

export default function DocViewer({ result, active, onSelect }: { result: AuditResult; active: Flag | null; onSelect: (f: Flag) => void }) {
  const [docId, setDocId] = useState(result.docs[0]?.id);
  const marks = useMemo(() => {
    const m = new Map<string, Flag>();
    // Most severe flag wins when two flags cite the same line (flags arrive sorted by severity).
    for (const f of [...result.flags].reverse()) for (const e of f.evidence) m.set(e.lineId, f);
    return m;
  }, [result]);
  const activeIds = useMemo(() => new Set(active?.evidence.map((e) => e.lineId) ?? []), [active]);

  const target = active?.evidence[0]?.docId;
  const [prevTarget, setPrevTarget] = useState(target);
  if (target !== prevTarget) {
    setPrevTarget(target);
    if (target) setDocId(target);
  }
  const [prevResult, setPrevResult] = useState(result);
  if (result !== prevResult) {
    setPrevResult(result);
    setDocId(result.docs[0]?.id);
  }

  const doc = result.docs.find((d) => d.id === docId) ?? result.docs[0];
  if (!doc) return <p className="p-6 text-sm text-muted">No pages in this audit.</p>;

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-1 overflow-x-auto border-b border-line px-3 py-2">
        {result.docs.map((d) => {
          const flagged = d.lines.some((l) => marks.has(l.id));
          return (
            <button
              key={d.id}
              type="button"
              onClick={() => setDocId(d.id)}
              aria-pressed={d.id === doc.id}
              className={`shrink-0 rounded-md border px-2.5 py-1 text-[11px] ${d.id === doc.id ? "border-ink bg-surface-2" : "border-line text-muted hover:text-ink"}`}
            >
              {flagged && <span className="mr-1.5 inline-block h-1.5 w-1.5 rounded-full bg-critical align-middle" />}
              {d.title}
            </button>
          );
        })}
      </div>
      <div className="arch-grid flex-1 overflow-y-auto p-4">
        <Page doc={doc} marks={marks} activeIds={activeIds} onPick={onSelect} />
        <div className="mx-auto mt-3 max-w-[560px] space-y-1 font-mono text-[10px] text-faint">
          <p className="truncate">
            {doc.issuer} | {doc.year} | SHA-256 {doc.sha256}
          </p>
          <p>
            Boxes are [ymin, xmin, ymax, xmax] on a 0-1000 grid. Solid: cited by a flag. Dashed: low-confidence read.
            {active && active.evidence[0] && ` Focused: ${result.docs.flatMap((d) => d.lines).find((l) => l.id === active.evidence[0].lineId)?.bbox.join(", ")}`}
          </p>
        </div>
      </div>
    </div>
  );
}
