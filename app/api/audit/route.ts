import { createHash } from "node:crypto";
import { z } from "zod";
import { runAudit } from "@/lib/agents/orchestrator";
import { findSurvey, textToDoc } from "@/lib/engine/extract";
import { extractWithGemini, geminiEnabled, type UploadPart } from "@/lib/gemini";
import { getScenario } from "@/lib/mockScenarios";
import { clientIp, LIMITS, rateLimit, sameOrigin, sniffMime } from "@/lib/security";
import type { CaseFile, StateCode } from "@/lib/types";

export const runtime = "nodejs";
export const maxDuration = 60;

const err = (status: number, code: string, message: string, extra: Record<string, string> = {}) =>
  Response.json({ error: code, message }, { status, headers: extra });

export async function GET() {
  return Response.json({ gemini: geminiEnabled(), limits: LIMITS });
}

const ScenarioBody = z.object({ scenarioId: z.enum(["s1", "s2", "s3"]) });
const StateField = z.enum(["TN", "KA", "MH", "AP", "TS", "UP"]).catch("TN");

export async function POST(req: Request) {
  if (!sameOrigin(req)) return err(403, "FORBIDDEN", "Cross-site requests are not allowed.");
  const ip = clientIp(req);
  const len = Number(req.headers.get("content-length") ?? 0);
  if (len > LIMITS.maxBodyBytes) return err(413, "TOO_LARGE", "Upload is larger than 40 MB.");
  const type = req.headers.get("content-type") ?? "";

  // Pre-loaded scenarios: cheap, deterministic.
  if (type.includes("application/json")) {
    const rl = rateLimit(`s:${ip}`, 120, 60_000);
    if (!rl.ok) return err(429, "RATE_LIMITED", "Too many requests.", { "Retry-After": String(rl.retryAfter) });
    const body = ScenarioBody.safeParse(await req.json().catch(() => null));
    if (!body.success) return err(400, "BAD_REQUEST", "Unknown scenario.");
    return Response.json(runAudit(getScenario(body.data.scenarioId)!));
  }

  if (!type.includes("multipart/form-data")) return err(415, "UNSUPPORTED", "Send JSON or multipart form data.");
  const rl = rateLimit(`u:${ip}`, 10, 10 * 60_000);
  if (!rl.ok) return err(429, "RATE_LIMITED", "Upload limit reached. Try again shortly.", { "Retry-After": String(rl.retryAfter) });

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return err(400, "BAD_REQUEST", "Could not read the upload.");
  }

  const state = StateField.parse(form.get("state")) as StateCode;
  const text = String(form.get("text") ?? "").slice(0, LIMITS.maxTextChars).trim();
  const files = form.getAll("files").filter((f): f is File => f instanceof File && f.size > 0);
  if (files.length > LIMITS.maxFiles) return err(400, "TOO_MANY", `At most ${LIMITS.maxFiles} files.`);
  if (!files.length && !text) return err(400, "EMPTY", "Add a document photo, PDF, or paste the document text.");

  // Validate every file by size and magic bytes; hash it; keep it only in memory for this request.
  const parts: UploadPart[] = [];
  const hashes: string[] = [];
  for (const f of files) {
    if (f.size > LIMITS.maxFileBytes) return err(413, "TOO_LARGE", `${f.name.slice(0, 60)} is over 8 MB.`);
    const bytes = new Uint8Array(await f.arrayBuffer());
    const mime = sniffMime(bytes);
    if (!mime) return err(415, "UNSUPPORTED", `${f.name.slice(0, 60)} is not a JPEG, PNG, WebP or PDF.`);
    hashes.push(createHash("sha256").update(bytes).digest("hex"));
    parts.push({ mimeType: mime, base64: Buffer.from(bytes).toString("base64") });
  }
  const enhanced: (UploadPart | null)[] = [];
  for (let i = 0; i < parts.length; i++) {
    const e = form.get(`enhanced_${i}`);
    if (e instanceof File && e.size > 0 && e.size <= LIMITS.maxFileBytes) {
      const bytes = new Uint8Array(await e.arrayBuffer());
      const mime = sniffMime(bytes);
      enhanced.push(mime && mime !== "application/pdf" ? { mimeType: mime, base64: Buffer.from(bytes).toString("base64") } : null);
    } else enhanced.push(null);
  }

  try {
    if (parts.length) {
      if (!geminiEnabled())
        return err(
          503,
          "OCR_OFFLINE",
          "Photo and PDF reading needs GEMINI_API_KEY on the server. Paste the document text instead, or run the on-device OCR.",
        );
      const { caseFile } = await extractWithGemini(parts, enhanced, hashes);
      if (text) caseFile.docs.push(textToDoc("paste", "Pasted text", text));
      return Response.json(runAudit({ ...caseFile, state }, "gemini+deterministic"));
    }

    const doc = textToDoc("paste", "Pasted document text", text);
    const c: CaseFile = {
      id: `text-${createHash("sha256").update(text).digest("hex").slice(0, 8)}`,
      title: "Pasted document audit",
      state,
      district: "",
      taluk: "",
      village: "",
      survey: findSurvey([doc]) ?? "unknown",
      ulpin: "not linked",
      parcel: { polygon: [[-30, -30], [30, -30], [30, 30], [-30, 30]] },
      docs: [doc],
      deeds: [],
      heirs: [],
    };
    return Response.json(runAudit(c));
  } catch (e) {
    console.error("audit failed", e instanceof Error ? e.message : e);
    return err(502, "AUDIT_FAILED", "The document reader did not return a usable result. Try a clearer photo.");
  }
}
