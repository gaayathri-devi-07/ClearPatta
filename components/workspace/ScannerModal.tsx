"use client";

import { Camera, FileUp, Loader2, Trash2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { auditUpload } from "@/lib/client/audit";
import type { AuditResult, StateCode } from "@/lib/types";
import Modal from "./Modal";

const ACCEPT = ["image/jpeg", "image/png", "image/webp", "application/pdf"];
const MAX_FILES = 6;
const MAX_BYTES = 8 * 1024 * 1024;

const SAMPLE = `Loan agreement on Rs.100 non-judicial stamp paper, Kancheepuram, 10-12-2026.
Borrower: P. Lakshmanan, Survey No. 15/2, Vadakkupattu village. Mobile 9840012345.
Lender: S. Gopal. Loan of Rs. 80,000 received in cash.
Interest at 4% per month, compounded monthly.
The borrower executes an irrevocable General Power of Attorney in favour of the lender over the land.
If even one instalment is missed the lender may sell the land without notice.
Part of the survey number adjoins the village eri (tank) bund.`;

export default function ScannerModal({ open, onClose, onResult }: { open: boolean; onClose: () => void; onResult: (r: AuditResult) => void }) {
  const [files, setFiles] = useState<File[]>([]);
  const [text, setText] = useState("");
  const [state, setState] = useState<StateCode>("TN");
  const [busy, setBusy] = useState(false);
  const [log, setLog] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [server, setServer] = useState<{ gemini: boolean } | null>(null);
  const [drag, setDrag] = useState(false);
  const pick = useRef<HTMLInputElement>(null);
  const cam = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open || server) return;
    fetch("/api/audit")
      .then((r) => r.json())
      .then(setServer)
      .catch(() => setServer({ gemini: false }));
  }, [open, server]);

  const add = (list: FileList | null) => {
    if (!list) return;
    setError("");
    const next = [...files];
    for (const f of Array.from(list)) {
      if (!ACCEPT.includes(f.type)) {
        setError(`${f.name} is not a JPEG, PNG, WebP or PDF.`);
        continue;
      }
      if (f.size > MAX_BYTES) {
        setError(`${f.name} is over 8 MB.`);
        continue;
      }
      if (next.length >= MAX_FILES) {
        setError(`At most ${MAX_FILES} pages per audit.`);
        break;
      }
      next.push(f);
    }
    setFiles(next);
  };

  const run = async () => {
    setBusy(true);
    setError("");
    setLog([]);
    try {
      const r = await auditUpload({ files, text, state, useServerAI: !!server?.gemini }, (m) => setLog((l) => [...l, m]));
      onResult(r);
      setFiles([]);
      setText("");
      setLog([]);
    } catch (e) {
      setError(e instanceof Error ? e.message : "The audit could not finish. Try a clearer photo or paste the text.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open={open} onClose={() => !busy && onClose()} title="Scan or upload documents">
      <div className="space-y-5 p-5">
        <p className="text-[12px] text-muted">
          {server === null
            ? "Checking reader"
            : server.gemini
              ? "Reader: Gemini multimodal OCR on the server, with on-device OCR as backup."
              : "Reader: on-device OCR (English + Tamil). Nothing leaves this browser."}{" "}
          Files are processed in memory and never stored.
        </p>

        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDrag(true);
          }}
          onDragLeave={() => setDrag(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDrag(false);
            add(e.dataTransfer.files);
          }}
          className={`relative overflow-hidden rounded-lg border border-dashed p-6 text-center transition-colors ${drag ? "border-accent bg-surface-2" : "border-line"}`}
        >
          {busy && <span className="scanbeam pointer-events-none absolute inset-x-0 h-px bg-accent shadow-[0_0_12px_var(--accent)]" />}
          <p className="font-serif text-lg">Drop Patta, EC, deeds or stamp-paper photos</p>
          <p className="mt-1 text-[12px] text-muted">JPEG, PNG, WebP or PDF, up to 6 pages, 8 MB each</p>
          <div className="mt-4 flex justify-center gap-2">
            <button type="button" onClick={() => pick.current?.click()} className="inline-flex items-center gap-1.5 rounded-md border border-line px-3 py-1.5 text-xs hover:border-ink">
              <FileUp size={13} /> Choose files
            </button>
            <button type="button" onClick={() => cam.current?.click()} className="inline-flex items-center gap-1.5 rounded-md border border-line px-3 py-1.5 text-xs hover:border-ink">
              <Camera size={13} /> Use camera
            </button>
          </div>
          <input ref={pick} type="file" multiple accept={ACCEPT.join(",")} className="hidden" onChange={(e) => (add(e.target.files), (e.target.value = ""))} />
          <input ref={cam} type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => (add(e.target.files), (e.target.value = ""))} />
        </div>

        {files.length > 0 && (
          <ul className="space-y-1">
            {files.map((f, i) => (
              <li key={i} className="flex items-center justify-between rounded-md border border-line px-3 py-1.5 text-[12px]">
                <span className="truncate">{f.name}</span>
                <span className="flex items-center gap-3 font-mono text-[10px] text-muted">
                  {(f.size / 1024).toFixed(0)} KB
                  <button type="button" aria-label={`Remove ${f.name}`} onClick={() => setFiles(files.filter((_, j) => j !== i))} className="hover:text-critical">
                    <Trash2 size={12} />
                  </button>
                </span>
              </li>
            ))}
          </ul>
        )}

        <div>
          <div className="flex items-baseline justify-between">
            <label htmlFor="paste" className="text-[12px] font-medium">
              Or paste the document text
            </label>
            <button type="button" onClick={() => setText(SAMPLE)} className="text-[11px] text-accent underline-offset-2 hover:underline">
              Insert a sample loan agreement
            </button>
          </div>
          <textarea
            id="paste"
            value={text}
            onChange={(e) => setText(e.target.value.slice(0, 20000))}
            rows={5}
            placeholder="Type or paste the agreement, Patta or EC text in any language"
            className="mt-1.5 w-full rounded-md border border-line bg-canvas p-2.5 font-mono text-[12px] outline-none focus:border-accent"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="text-[12px]">
            State{" "}
            <select value={state} onChange={(e) => setState(e.target.value as StateCode)} className="ml-1 rounded border border-line bg-canvas px-2 py-1 text-[12px]">
              {(["TN", "KA", "MH", "AP", "TS", "UP"] as StateCode[]).map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
          <button
            type="button"
            disabled={busy || (!files.length && !text.trim())}
            onClick={run}
            className="ml-auto inline-flex items-center gap-2 rounded-md bg-ink px-4 py-2 text-xs font-medium text-canvas disabled:opacity-40"
          >
            {busy && <Loader2 size={13} className="animate-spin" />}
            Run the five-agent audit
          </button>
        </div>

        {(log.length > 0 || error) && (
          <div className="rounded-md border border-line bg-canvas p-3 font-mono text-[11px]" aria-live="polite">
            {log.map((l, i) => (
              <p key={i} className={i === log.length - 1 && busy ? "text-ink" : "text-muted"}>
                {l}
              </p>
            ))}
            {error && <p className="text-critical">{error}</p>}
          </div>
        )}
      </div>
    </Modal>
  );
}
