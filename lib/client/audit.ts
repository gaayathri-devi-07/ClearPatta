"use client";

import { runAudit } from "../agents/orchestrator";
import { findSurvey, maskPII, textToDoc } from "../engine/extract";
import { sha256 } from "../engine/sha256";
import { getScenario } from "../mockScenarios";
import type { AuditResult, CaseFile, DocLine, SourceDoc, StateCode } from "../types";

/** Scenario audit through the API, falling back to the same engine in the browser if the network is down. */
export async function auditScenario(id: string): Promise<AuditResult> {
  try {
    const res = await fetch("/api/audit", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ scenarioId: id }),
    });
    if (res.ok) return (await res.json()) as AuditResult;
  } catch {
    // offline: fall through to local engine
  }
  const local = getScenario(id);
  if (!local) throw new Error(`Unknown scenario: ${id}`);
  return runAudit(local);
}

const MAX_SIDE = 2000;

async function loadBitmap(file: Blob): Promise<ImageBitmap> {
  return createImageBitmap(file);
}

function canvasFor(bmp: ImageBitmap, max = MAX_SIDE) {
  const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * k);
  c.height = Math.round(bmp.height * k);
  c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
  return c;
}

const toBlob = (c: HTMLCanvasElement, q = 0.82) =>
  new Promise<Blob>((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error("encode failed"))), "image/jpeg", q));

/**
 * High-contrast ROI enhancement: greyscale, then a percentile contrast stretch.
 * Removes most green/blue stamp-paper tint and lifts faded ink.
 */
export function enhanceCanvas(src: HTMLCanvasElement): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = src.width;
  c.height = src.height;
  const ctx = c.getContext("2d")!;
  ctx.drawImage(src, 0, 0);
  const img = ctx.getImageData(0, 0, c.width, c.height);
  const d = img.data;
  const hist = new Uint32Array(256);
  for (let i = 0; i < d.length; i += 4) {
    // Use the darkest channel: coloured stamp-paper backgrounds go light, ink stays dark.
    const g = Math.min(d[i], d[i + 1], d[i + 2]);
    d[i] = g;
    hist[g]++;
  }
  const total = d.length / 4;
  let lo = 0, hi = 255, acc = 0;
  for (let v = 0; v < 256; v++) if ((acc += hist[v]) > total * 0.02) { lo = v; break; }
  acc = 0;
  for (let v = 255; v >= 0; v--) if ((acc += hist[v]) > total * 0.02) { hi = v; break; }
  const span = Math.max(1, hi - lo);
  for (let i = 0; i < d.length; i += 4) {
    const v = Math.max(0, Math.min(255, ((d[i] - lo) * 255) / span));
    d[i] = d[i + 1] = d[i + 2] = v;
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

export interface PreparedImage {
  file: Blob;
  enhanced: Blob;
  preview: string;
  canvas: HTMLCanvasElement;
  bytesHash: string;
}

/** Downscales a phone photo (keeps uploads light on weak networks) and builds its enhanced twin. */
export async function prepareImage(file: File): Promise<PreparedImage> {
  const bmp = await loadBitmap(file);
  const canvas = canvasFor(bmp);
  const blob = await toBlob(canvas);
  const enhanced = await toBlob(enhanceCanvas(canvas), 0.85);
  return {
    file: blob,
    enhanced,
    preview: URL.createObjectURL(blob),
    canvas,
    bytesHash: sha256(new Uint8Array(await file.arrayBuffer())),
  };
}

export type Progress = (msg: string) => void;

/** On-device OCR (Tesseract, English + Tamil) with the <80% confidence ROI re-read loop. Works offline. */
export async function ocrOnDevice(images: PreparedImage[], names: string[], onProgress: Progress): Promise<SourceDoc[]> {
  const { createWorker } = await import("tesseract.js");
  onProgress("Loading on-device OCR (English + Tamil)");
  const worker = await createWorker(["eng", "tam"], 1, {
    workerPath: "/ocr/worker.min.js",
    corePath: "/ocr",
    langPath: "/ocr",
    gzip: true,
    workerBlobURL: false,
  });
  const docs: SourceDoc[] = [];
  try {
    for (let i = 0; i < images.length; i++) {
      const im = images[i];
      onProgress(`Reading page ${i + 1} of ${images.length}`);
      const { data } = await worker.recognize(im.canvas, {}, { blocks: true });
      const W = im.canvas.width;
      const H = im.canvas.height;
      const raw = (data.blocks ?? []).flatMap((b) => b.paragraphs.flatMap((p) => p.lines)).filter((l) => l.text.trim().length > 1);
      const enhanced = enhanceCanvas(im.canvas);
      const lines: DocLine[] = [];
      let retries = 0;
      for (const [j, l] of raw.entries()) {
        const conf = l.confidence / 100;
        const line: DocLine = {
          id: `u${i}-l${j}`,
          text: maskPII(l.text.trim()),
          bbox: [
            Math.round((l.bbox.y0 / H) * 1000),
            Math.round((l.bbox.x0 / W) * 1000),
            Math.round((l.bbox.y1 / H) * 1000),
            Math.round((l.bbox.x1 / W) * 1000),
          ],
          conf,
          // shortcut: OCR cannot tell handwriting apart, so any weak line enters the re-read loop.
          handwritten: conf < 0.8,
        };
        if (conf < 0.8 && retries < 12) {
          retries++;
          onProgress(`Self-correction: re-reading low-confidence line ${retries} with high-contrast ROI`);
          const pad = 6;
          const rect = {
            left: Math.max(0, l.bbox.x0 - pad),
            top: Math.max(0, l.bbox.y0 - pad),
            width: Math.min(W, l.bbox.x1 + pad) - Math.max(0, l.bbox.x0 - pad),
            height: Math.min(H, l.bbox.y1 + pad) - Math.max(0, l.bbox.y0 - pad),
          };
          const r = await worker.recognize(enhanced, { rectangle: rect });
          const c2 = r.data.confidence / 100;
          if (c2 > conf && r.data.text.trim()) line.enhanced = { text: maskPII(r.data.text.trim()), conf: c2 };
        }
        lines.push(line);
      }
      docs.push({
        id: `u${i}`,
        kind: "UPLOAD",
        title: names[i]?.slice(0, 60) || `Page ${i + 1}`,
        issuer: "On-device OCR",
        year: new Date().getFullYear(),
        lines,
        imageUrl: im.preview,
        sha256: im.bytesHash,
      });
    }
  } finally {
    await worker.terminate();
  }
  return docs;
}

export function caseFromDocs(docs: SourceDoc[], state: StateCode, title: string): CaseFile {
  return {
    id: `local-${docs[0]?.sha256?.slice(0, 8) ?? "x"}`,
    title,
    state,
    district: "",
    taluk: "",
    village: "",
    survey: findSurvey(docs) ?? "unknown",
    ulpin: "not linked",
    parcel: { polygon: [[-30, -30], [30, -30], [30, 30], [-30, 30]] },
    docs,
    deeds: [],
    heirs: [],
  };
}

export interface UploadInput {
  files: File[];
  text: string;
  state: StateCode;
  useServerAI: boolean;
}

/** Live upload: Gemini on the server when configured, otherwise on-device OCR + the same engine locally. */
export async function auditUpload(input: UploadInput, onProgress: Progress): Promise<AuditResult> {
  const images = input.files.filter((f) => f.type.startsWith("image/"));
  const pdfs = input.files.filter((f) => f.type === "application/pdf");
  onProgress("Compressing and hashing pages");
  const prepared = await Promise.all(images.map(prepareImage));

  if (input.useServerAI && (prepared.length || pdfs.length)) {
    const form = new FormData();
    prepared.forEach((p, i) => {
      form.append("files", p.file, `page-${i}.jpg`);
      form.append(`enhanced_${i}`, p.enhanced, `enhanced-${i}.jpg`);
    });
    pdfs.forEach((p) => form.append("files", p, p.name));
    if (input.text) form.append("text", input.text);
    form.append("state", input.state);
    onProgress("Gemini multimodal OCR + five-agent audit");
    try {
      const res = await fetch("/api/audit", { method: "POST", body: form });
      const body = await res.json();
      if (res.status === 429 || res.status === 413 || res.status === 415) throw Object.assign(new Error(body.message), { fatal: true });
      if (!res.ok) throw new Error(body.message ?? "Audit failed");
      const r = body as AuditResult;
      // Attach local previews so bounding boxes draw over the user's own photo.
      r.docs.forEach((d, i) => {
        if (prepared[i]) d.imageUrl = prepared[i].preview;
      });
      return r;
    } catch (e) {
      if ((e as { fatal?: boolean }).fatal || !prepared.length) throw e;
      onProgress("Server AI unavailable, switching to on-device OCR");
    }
  }

  if (pdfs.length && !prepared.length && !input.text)
    throw new Error("PDF reading needs the server AI key. Upload a photo of each page, or paste the text.");

  const docs = prepared.length ? await ocrOnDevice(prepared, images.map((f) => f.name), onProgress) : [];
  if (input.text) docs.push(textToDoc("paste", "Pasted document text", input.text));
  onProgress("Running five-agent audit on device");
  return runAudit(caseFromDocs(docs, input.state, "Live document audit"));
}
