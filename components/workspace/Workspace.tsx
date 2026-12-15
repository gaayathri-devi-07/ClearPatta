"use client";

import { ArrowLeft, Fingerprint, Plus, Scale } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { auditScenario } from "@/lib/client/audit";
import { SCENARIO_PILLS } from "@/lib/mockScenarios";
import type { AuditResult, Flag } from "@/lib/types";
import { ThemeToggle } from "../ThemeToggle";
import BenchmarkModal from "./BenchmarkModal";
import IntelligenceCanvas, { type CanvasTab } from "./IntelligenceCanvas";
import DocViewer from "./DocViewer";
import RightPane from "./RightPane";
import ScannerModal from "./ScannerModal";
import TelemetryBar from "./TelemetryBar";

const TONE = { critical: "border-critical text-critical", warn: "border-warn text-warn", clear: "border-clear text-clear" };

export default function Workspace({ initial }: { initial: string }) {
  const [scenario, setScenario] = useState<string>(initial);
  const [result, setResult] = useState<AuditResult | null>(null);
  const [runKey, setRunKey] = useState(0);
  const [running, setRunning] = useState(true);
  const [active, setActive] = useState<Flag | null>(null);
  const [tab, setTab] = useState<CanvasTab>("3d");
  const [mode3d, setMode3d] = useState<"parcel" | "stack">("parcel");
  const [scanOpen, setScanOpen] = useState(false);
  const [benchOpen, setBenchOpen] = useState(false);
  const reqId = useRef(0);

  const load = useCallback(async (id: string) => {
    const my = ++reqId.current;
    setRunning(true);
    setActive(null);
    const r = await auditScenario(id);
    if (my !== reqId.current) return;
    setResult(r);
    setRunKey((k) => k + 1);
  }, []);

  useEffect(() => {
    // An uploaded case is already audited; only seeded scenarios load here.
    if (scenario === "upload") return;
    // Loading the selected case is the effect: it fetches from /api/audit.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load(scenario);
  }, [scenario, load]);

  const onUploaded = (r: AuditResult) => {
    reqId.current++;
    setScenario("upload");
    setResult(r);
    setActive(null);
    setRunning(true);
    setRunKey((k) => k + 1);
    setScanOpen(false);
  };

  const inspect = (f: Flag) => {
    setActive(f);
    if (f.inspect3D) {
      setTab("3d");
      setMode3d(f.inspect3D);
    }
  };

  const hash = result?.docs[0]?.sha256;

  return (
    <div className="flex h-screen flex-col overflow-hidden">
      <header className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-line bg-surface px-4 py-2.5">
        <Link href="/" className="flex items-center gap-2 text-muted hover:text-ink" aria-label="Back to the story">
          <ArrowLeft size={15} />
        </Link>
        <div className="mr-2 leading-tight">
          <p className="font-serif text-xl tracking-tight">
            Clear<span className="italic text-accent">Patta</span>
          </p>
          <p className="text-[11px] text-muted">Vernacular Land-Title & Predatory Loan Auditor</p>
        </div>
        <nav aria-label="Scenarios" className="flex flex-wrap items-center gap-1.5">
          {SCENARIO_PILLS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setScenario(p.id)}
              aria-pressed={scenario === p.id}
              className={`rounded-full border px-3 py-1 text-xs transition-colors ${scenario === p.id ? `${TONE[p.tone]} bg-surface-2` : "border-line text-muted hover:text-ink"}`}
            >
              {p.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setScanOpen(true)}
            className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs ${scenario === "upload" ? "border-accent text-accent" : "border-dashed border-line text-ink hover:border-accent"}`}
          >
            <Plus size={12} /> Scan / upload docs
          </button>
        </nav>
        <div className="ml-auto flex items-center gap-2">
          {hash && (
            <span title={`SHA-256 of page 1: ${hash}`} className="hidden items-center gap-1.5 rounded-md border border-line px-2 py-1 font-mono text-[10px] text-muted lg:inline-flex">
              <Fingerprint size={12} className="text-clear" />
              {result!.docs.length} pages | {hash.slice(0, 10)}...
            </span>
          )}
          <button type="button" onClick={() => setBenchOpen(true)} className="inline-flex items-center gap-1.5 rounded-md border border-line px-2.5 py-1 text-xs text-muted hover:text-ink">
            <Scale size={13} /> vs. Incumbents
          </button>
          <ThemeToggle />
        </div>
      </header>

      {result ? (
        <>
          <TelemetryBar key={runKey} result={result} onDone={() => setRunning(false)} onRerun={() => (scenario === "upload" ? (setRunning(true), setRunKey((k) => k + 1)) : load(scenario))} />
          <main className="grid min-h-0 flex-1 grid-cols-1 overflow-y-auto lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)_minmax(320px,0.85fr)] lg:overflow-hidden">
            <section aria-label="Document proof viewer" className="min-h-[70vh] border-line lg:min-h-0 lg:border-r">
              <DocViewer result={result} active={active} onSelect={setActive} />
            </section>
            <section aria-label="Intelligence canvas" className="min-h-[70vh] border-line lg:min-h-0 lg:border-r">
              <IntelligenceCanvas result={result} tab={tab} setTab={setTab} mode3d={mode3d} setMode3d={setMode3d} active={active} />
            </section>
            <section aria-label="Score, voice and checklist" className="min-h-0 overflow-y-auto">
              <RightPane result={result} running={running} active={active} onLocate={setActive} onInspect={inspect} />
            </section>
          </main>
        </>
      ) : (
        <div className="arch-grid flex flex-1 items-center justify-center">
          <p className="font-serif text-2xl italic text-muted">Running the five agents</p>
        </div>
      )}

      <ScannerModal open={scanOpen} onClose={() => setScanOpen(false)} onResult={onUploaded} />
      <BenchmarkModal open={benchOpen} onClose={() => setBenchOpen(false)} />
    </div>
  );
}
