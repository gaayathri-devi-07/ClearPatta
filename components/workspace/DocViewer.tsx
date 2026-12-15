"use client";

import { Download } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import type { AuditResult, DocLine, Flag, Severity, SourceDoc } from "@/lib/types";

const SEV_STROKE: Record<Severity, string> = { critical: "var(--critical)", warn: "var(--warn)", info: "var(--accent)" };

const PAPER: Record<string, string> = {
  STAMP_PAPER: "bg-[#eef3e4] text-[#1d2a1a]",
  PATTA: "bg-[#f4f1e8] text-[#1f1d18]",
  EC: "bg-[#fbfaf6] text-[#1f1d18]",
  default: "bg-[#fbf9f3] text-[#1f1d18]",
};

// Font size per line style, in percent of page width (matches the cqw classes in LineText).
const CQW: Record<string, number> = { title: 2.6, header: 2, stamp: 2.3, small: 1.35, table: 1.4 };
const isCentered = (l: DocLine) => l.style === "title" || l.style === "stamp" || (l.style === "small" && l.bbox[1] > 150) || (l.style === "header" && !!l.gloss);
const PAPER_HEX: Record<string, string> = { STAMP_PAPER: "#eef3e4", PATTA: "#f4f1e8", EC: "#fbfaf6", default: "#fbf9f3" };
const SEV_HEX: Record<Severity, string> = { critical: "#DC2626", warn: "#D97706", info: "#5B4B8A" };

function wrap(ctx: CanvasRenderingContext2D, text: string, max: number) {
  const out: string[] = [];
  let cur = "";
  for (const w of text.split(" ")) {
    const next = cur ? `${cur} ${w}` : w;
    if (cur && ctx.measureText(next).width > max) {
      out.push(cur);
      cur = w;
    } else cur = next;
  }
  if (cur) out.push(cur);
  return out;
}

/** Renders the page (or the uploaded photo) at A4 150 dpi with evidence boxes, and saves it as PNG. */
async function downloadPage(doc: SourceDoc, marks: Map<string, Flag>) {
  const W = 1240;
  const H = 1754;
  const FOOT = 70;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H + FOOT;
  const ctx = c.getContext("2d")!;
  const family = getComputedStyle(document.body).getPropertyValue("--font-inter").trim() || "sans-serif";
  ctx.fillStyle = doc.imageUrl ? "#ffffff" : (PAPER_HEX[doc.kind] ?? PAPER_HEX.default);
  ctx.fillRect(0, 0, W, H);

  if (doc.imageUrl) {
    const img = new Image();
    img.src = doc.imageUrl;
    await img.decode();
    ctx.drawImage(img, 0, 0, W, H);
  } else {
    ctx.textBaseline = "top";
    for (const l of doc.lines) {
      const [y0, x0, , x1] = l.bbox;
      const px = ((l.handwritten ? 1.6 : CQW[l.style ?? ""] ?? 1.6) * W) / 100;
      const weight = l.style === "title" || l.style === "header" ? "600" : l.style === "stamp" ? "700" : "400";
      ctx.font = l.handwritten ? `italic ${px}px Georgia, serif` : l.style === "table" ? `${px}px ui-monospace, monospace` : `${weight} ${px}px ${family}, sans-serif`;
      ctx.fillStyle = l.handwritten ? "#1c3faa" : "#1f1d18";
      const left = (x0 / 1000) * W;
      const width = ((x1 - x0) / 1000) * W;
      const centered = isCentered(l);
      ctx.textAlign = centered ? "center" : "left";
      const x = centered ? left + width / 2 : left;
      let y = (y0 / 1000) * H;
      for (const line of l.style === "table" ? [l.text] : wrap(ctx, l.text, width)) {
        ctx.fillText(line, x, y);
        y += px * 1.2;
      }
      if (l.gloss) {
        ctx.font = `italic ${(1.3 * W) / 100}px ${family}, sans-serif`;
        ctx.globalAlpha = 0.6;
        ctx.fillText(l.gloss, x, y);
        ctx.globalAlpha = 1;
      }
    }
    ctx.textAlign = "left";
  }

  for (const l of doc.lines) {
    const f = marks.get(l.id);
    if (!f) continue;
    const [y0, x0, y1, x1] = l.bbox;
    ctx.strokeStyle = SEV_HEX[f.severity];
    ctx.lineWidth = 3;
    ctx.strokeRect((x0 / 1000) * W - 8, (y0 / 1000) * H - 6, ((x1 - x0) / 1000) * W + 16, ((y1 - y0) / 1000) * H + 12);
  }

  ctx.fillStyle = "#141417";
  ctx.fillRect(0, H, W, FOOT);
  ctx.fillStyle = "#EDEDF0";
  ctx.font = `20px ui-monospace, monospace`;
  ctx.textBaseline = "middle";
  ctx.fillText(`ClearPatta audit copy | ${doc.title} | SHA-256 ${(doc.sha256 ?? "").slice(0, 32)}`, 28, H + FOOT / 2 - 12);
  ctx.fillStyle = "#9a9aa5";
  ctx.fillText("Not an official record. Boxes mark lines cited by a finding.", 28, H + FOOT / 2 + 14);

  const blob = await new Promise<Blob | null>((r) => c.toBlob(r, "image/png"));
  if (!blob) return;
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `clearpatta-${doc.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}.png`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

function LineText({ l }: { l: DocLine }) {
  // Sizes are in container-query units so the page reads the same at any pane width.
  const size =
    l.style === "title" ? "text-[2.6cqw] font-semibold tracking-wide" : l.style === "header" ? "text-[2cqw] font-semibold" : l.style === "stamp" ? "text-[2.3cqw] font-bold tracking-[0.2em]" : l.style === "small" ? "text-[1.35cqw]" : l.style === "table" ? "font-mono text-[1.4cqw] whitespace-pre" : "text-[1.6cqw]";
  const center = isCentered(l);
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
    <div ref={ref} className={`@container relative mx-auto aspect-[1/1.414] w-full max-w-[640px] overflow-hidden rounded-sm shadow-[0_20px_50px_-30px_rgba(0,0,0,0.6)] ${doc.imageUrl ? "bg-white" : (PAPER[doc.kind] ?? PAPER.default)}`}>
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
      <div className="flex items-center gap-3 border-b border-line px-6 py-3">
        <div className="no-scrollbar flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto">
          {result.docs.map((d) => {
            const flagged = d.lines.some((l) => marks.has(l.id));
            return (
              <button
                key={d.id}
                type="button"
                onClick={() => setDocId(d.id)}
                aria-pressed={d.id === doc.id}
                className={`shrink-0 rounded-full border px-3 py-1 text-[12px] ${d.id === doc.id ? "border-ink bg-surface-2 text-ink" : "border-line text-muted hover:text-ink"}`}
              >
                {flagged && <span className="mr-1.5 inline-block h-1.5 w-1.5 rounded-full bg-critical align-middle" />}
                {d.title}
              </button>
            );
          })}
        </div>
        <button
          type="button"
          onClick={() => void downloadPage(doc, marks)}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-line px-3 py-1 text-[12px] text-ink hover:border-ink"
          title="Save this page as a PNG with the evidence boxes"
        >
          <Download size={13} /> Download
        </button>
      </div>
      <div className="arch-grid flex-1 overflow-y-auto px-6 py-8">
        <Page doc={doc} marks={marks} activeIds={activeIds} onPick={onSelect} />
        <div className="mx-auto mt-4 flex max-w-[640px] flex-wrap items-center gap-x-5 gap-y-1 text-[11px] text-muted">
          <span>
            {doc.issuer}, {doc.year}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-4 rounded-sm border-2 border-critical" aria-hidden /> cited by a finding
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-4 rounded-sm border border-dashed border-warn" aria-hidden /> low-confidence read
          </span>
          <span className="w-full truncate font-mono text-[10px] text-faint" title={doc.sha256}>
            SHA-256 {doc.sha256}
          </span>
        </div>
      </div>
    </div>
  );
}
