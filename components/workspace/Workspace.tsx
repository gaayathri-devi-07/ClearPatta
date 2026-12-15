"use client";

import { ArrowLeft, Fingerprint, PanelLeftClose, PanelLeftOpen, Plus, Scale } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { auditScenario } from "@/lib/client/audit";
import { nav } from "@/lib/client/nav";
import { SCENARIO_PILLS } from "@/lib/mockScenarios";
import type { AuditResult, Flag } from "@/lib/types";
import { ThemeToggle } from "../ThemeToggle";
import BenchmarkModal from "./BenchmarkModal";
import IntelligenceCanvas, { type CanvasTab } from "./IntelligenceCanvas";
import RightPane from "./RightPane";
import ScannerModal from "./ScannerModal";
import TelemetryBar from "./TelemetryBar";

const DOT = { critical: "bg-critical", warn: "bg-warn", clear: "bg-clear" };

export default function Workspace({ initial }: { initial: string }) {
  const [scenario, setScenario] = useState<string>(initial);
  const [result, setResult] = useState<AuditResult | null>(null);
  const [runKey, setRunKey] = useState(0);
  const [running, setRunning] = useState(true);
  const [active, setActive] = useState<Flag | null>(null);
  const [tab, setTab] = useState<CanvasTab>("docs");
  const [mode3d, setMode3d] = useState<"parcel" | "stack">("parcel");
  const [scanOpen, setScanOpen] = useState(false);
  const [benchOpen, setBenchOpen] = useState(false);
  // WorkspaceLoader renders this client-only, so window is available here.
  const [sideOpen, setSideOpen] = useState(() => window.innerWidth >= 1280);
  const router = useRouter();
  const reqId = useRef(0);

  const goHome = () => {
    // Back to where the reader left the landing page; a fresh tab goes to its top.
    if (nav.landingSeen) router.back();
    else router.push("/");
  };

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

  const locate = (f: Flag) => {
    setActive(f);
    setTab("docs");
  };

  const inspect = (f: Flag) => {
    setActive(f);
    if (f.inspect3D) {
      setTab("3d");
      setMode3d(f.inspect3D);
    }
  };

  const hash = result?.docs[0]?.sha256;

  const pickCase = (id: string) => {
    setScenario(id);
    if (window.innerWidth < 1024) setSideOpen(false);
  };

  const sideToggle = (
    <button
      type="button"
      onClick={() => setSideOpen((o) => !o)}
      aria-label={sideOpen ? "Close sidebar" : "Open sidebar"}
      aria-expanded={sideOpen}
      aria-controls="workspace-sidebar"
      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-muted hover:bg-surface-2 hover:text-ink"
    >
      {sideOpen ? <PanelLeftClose size={17} /> : <PanelLeftOpen size={17} />}
    </button>
  );

  return (
    <div className="flex h-screen overflow-hidden">
      {sideOpen && <div className="fixed inset-0 z-30 bg-black/40 lg:hidden" onClick={() => setSideOpen(false)} aria-hidden />}
      <aside
        id="workspace-sidebar"
        aria-label="Cases and audit run"
        className={`fixed inset-y-0 left-0 z-40 flex w-72 shrink-0 flex-col border-r border-line bg-surface transition-[margin,transform] duration-300 lg:static lg:z-auto ${sideOpen ? "translate-x-0 lg:ml-0" : "-translate-x-full lg:-ml-72 lg:translate-x-0"}`}
        inert={!sideOpen}
      >
        <div className="flex items-center gap-2 px-4 py-4">
          <button type="button" onClick={goHome} className="group flex min-w-0 flex-1 items-center gap-2 text-left" aria-label="Back to the ClearPatta home page">
            <ArrowLeft size={15} className="shrink-0 text-muted transition-transform group-hover:-translate-x-0.5" />
            <span className="font-serif text-xl tracking-tight">
              Clear<span className="italic text-accent">Patta</span>
            </span>
          </button>
          {sideToggle}
        </div>

        <div className="flex-1 space-y-7 overflow-y-auto px-4 pb-4">
          <button
            type="button"
            onClick={() => setScanOpen(true)}
            className={`flex w-full items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-[13px] font-medium ${scenario === "upload" ? "bg-accent text-canvas" : "bg-ink text-canvas hover:opacity-85"}`}
          >
            <Plus size={15} /> Check my documents
          </button>

          <section>
            <h2 className="px-2 text-[11px] font-medium text-faint">Sample cases</h2>
            <ul className="mt-2 space-y-0.5">
              {SCENARIO_PILLS.map((p) => (
                <li key={p.id}>
                  <button
                    type="button"
                    onClick={() => pickCase(p.id)}
                    aria-current={scenario === p.id ? "true" : undefined}
                    className={`flex w-full items-start gap-2.5 rounded-lg px-2 py-2 text-left transition-colors ${scenario === p.id ? "bg-surface-2" : "hover:bg-surface-2/60"}`}
                  >
                    <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${DOT[p.tone]}`} aria-hidden />
                    <span className="min-w-0">
                      <span className={`block text-[13px] ${scenario === p.id ? "font-medium text-ink" : "text-ink"}`}>{p.short}</span>
                      <span className="block text-[11.5px] leading-snug text-muted">{p.label.replace(/^[^:]+:\s*/, "")}</span>
                    </span>
                  </button>
                </li>
              ))}
              {scenario === "upload" && (
                <li className="flex items-center gap-2.5 rounded-lg bg-surface-2 px-2 py-2 text-[13px] font-medium">
                  <span className="h-2 w-2 shrink-0 rounded-full bg-accent" aria-hidden /> Your documents
                </li>
              )}
            </ul>
          </section>

          {result && (
            <section>
              <h2 className="px-2 text-[11px] font-medium text-faint">Five-agent check</h2>
              <div className="mt-2 px-2">
                <TelemetryBar key={runKey} result={result} onDone={() => setRunning(false)} onRerun={() => (scenario === "upload" ? (setRunning(true), setRunKey((k) => k + 1)) : load(scenario))} />
              </div>
            </section>
          )}
        </div>

        <div className="space-y-1 border-t border-line px-4 py-3">
          {hash && (
            <p title={`SHA-256 of page 1: ${hash}`} className="flex items-center gap-1.5 px-2 pb-1 font-mono text-[10px] text-faint">
              <Fingerprint size={12} className="text-clear" /> {result!.docs.length} pages hashed | {hash.slice(0, 8)}
            </p>
          )}
          <div className="flex items-center justify-between gap-2">
            <button type="button" onClick={() => setBenchOpen(true)} className="inline-flex items-center gap-1.5 rounded-md px-2 py-1.5 text-[12px] text-muted hover:bg-surface-2 hover:text-ink">
              <Scale size={13} /> vs. Incumbents
            </button>
            <ThemeToggle />
          </div>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        {result ? (
          <main className="grid min-h-0 flex-1 grid-cols-1 overflow-y-auto lg:grid-cols-[minmax(0,1fr)_minmax(340px,420px)] lg:overflow-hidden">
            <section aria-label="Evidence" className="min-h-[75vh] border-line lg:min-h-0 lg:border-r">
              <IntelligenceCanvas
                result={result}
                tab={tab}
                setTab={setTab}
                mode3d={mode3d}
                setMode3d={setMode3d}
                active={active}
                onSelect={setActive}
                lead={sideOpen ? null : sideToggle}
              />
            </section>
            <section aria-label="Verdict, findings and checklist" className="min-h-0 overflow-y-auto">
              <RightPane result={result} running={running} active={active} onLocate={locate} onInspect={inspect} />
            </section>
          </main>
        ) : (
          <div className="arch-grid flex flex-1 items-center justify-center">
            <p className="font-serif text-2xl italic text-muted">Running the five agents</p>
          </div>
        )}
      </div>

      <ScannerModal open={scanOpen} onClose={() => setScanOpen(false)} onResult={onUploaded} />
      <BenchmarkModal open={benchOpen} onClose={() => setBenchOpen(false)} />
    </div>
  );
}
