import "server-only";
import { GoogleGenAI, Type, type Schema } from "@google/genai";
import { z } from "zod";
import type { BBox, CaseFile, Deed, DocKind, SourceDoc, StateCode } from "./types";

export const geminiEnabled = () => !!process.env.GEMINI_API_KEY;
const MODEL = () => process.env.GEMINI_MODEL || "gemini-2.5-flash";

const KINDS = ["STAMP_PAPER", "PATTA", "EC", "MOTHER_DEED", "SALE_DEED", "DRAFT_DEED", "LEGAL_HEIR", "FMB", "UPLOAD"] as const;
const DEED_TYPES = ["SALE", "GIFT", "RELEASE", "GPA", "DRAFT_SALE", "CANCELLATION"] as const;
const CLASSES = ["PRIVATE_PATTA", "POROMBOKE", "ANADEENAM", "HRCE_TEMPLE", "WAKF", "WATERBODY_BUFFER", "FOREST"] as const;
const STATES = ["TN", "KA", "MH", "AP", "TS", "UP"] as const;

const str = { type: Type.STRING };
const int = { type: Type.INTEGER };
const num = { type: Type.NUMBER };
const strArr = { type: Type.ARRAY, items: str };

const SCHEMA: Schema = {
  type: Type.OBJECT,
  required: ["documents", "survey", "village", "state", "deeds", "heirs", "transactionDeedIndex"],
  properties: {
    survey: str,
    village: str,
    district: str,
    state: { type: Type.STRING, enum: [...STATES] },
    documents: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        required: ["kind", "title", "year", "lines"],
        properties: {
          kind: { type: Type.STRING, enum: [...KINDS] },
          title: str,
          year: int,
          lines: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              required: ["text", "bbox", "conf"],
              properties: {
                text: str,
                gloss: str,
                bbox: { type: Type.ARRAY, items: int },
                conf: num,
                handwritten: { type: Type.BOOLEAN },
              },
            },
          },
        },
      },
    },
    deeds: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        required: ["type", "year", "from", "to", "extentAcres", "registered"],
        properties: {
          type: { type: Type.STRING, enum: [...DEED_TYPES] },
          year: int,
          from: strArr,
          to: strArr,
          extentAcres: num,
          registered: { type: Type.BOOLEAN },
          docNo: str,
          cancelsDocNo: str,
          docIndex: int,
          lineIndex: int,
          boundaries: { type: Type.OBJECT, properties: { N: str, S: str, E: str, W: str } },
        },
      },
    },
    heirs: {
      type: Type.ARRAY,
      items: { type: Type.OBJECT, required: ["deceased", "year", "heirs"], properties: { deceased: str, year: int, heirs: strArr } },
    },
    patta: {
      type: Type.OBJECT,
      nullable: true,
      properties: {
        pattaNo: str,
        holders: strArr,
        extentAcres: num,
        classification: { type: Type.STRING, enum: [...CLASSES] },
        updatedYear: int,
        docIndex: int,
        lineIndex: int,
      },
    },
    transactionDeedIndex: int,
    ecFromYear: int,
  },
};

// Model output is untrusted: validate and clamp everything before the engine sees it.
const clampBox = (b: number[]): BBox => {
  const c = (n: number) => Math.max(0, Math.min(1000, Math.round(Number.isFinite(n) ? n : 0)));
  const [y0, x0, y1, x1] = [c(b[0]), c(b[1]), c(b[2]), c(b[3])];
  return [Math.min(y0, y1), Math.min(x0, x1), Math.max(y0, y1, Math.min(y0, y1) + 8), Math.max(x0, x1, Math.min(x0, x1) + 20)];
};
const S = (max = 400) => z.string().max(4000).transform((s) => s.slice(0, max));
const year = z.number().int().min(1800).max(2100);

const Extracted = z.object({
  survey: S(40).catch(""),
  village: S(80).catch(""),
  district: S(80).optional().catch(undefined),
  state: z.enum(STATES).catch("TN"),
  documents: z
    .array(
      z.object({
        kind: z.enum(KINDS).catch("UPLOAD"),
        title: S(120).catch("Document"),
        year: year.catch(new Date().getFullYear()),
        lines: z
          .array(
            z.object({
              text: S(),
              gloss: S().optional(),
              bbox: z.array(z.number()).length(4).transform(clampBox),
              conf: z.number().min(0).max(1).catch(0.5),
              handwritten: z.boolean().optional(),
            }),
          )
          .max(200),
      }),
    )
    .max(12),
  deeds: z
    .array(
      z.object({
        type: z.enum(DEED_TYPES),
        year,
        from: z.array(S(80)).max(10),
        to: z.array(S(80)).max(10),
        extentAcres: z.number().min(0).max(100000),
        registered: z.boolean(),
        docNo: S(60).optional(),
        cancelsDocNo: S(60).optional(),
        docIndex: z.number().int().optional(),
        lineIndex: z.number().int().optional(),
        boundaries: z.object({ N: S(120), S: S(120), E: S(120), W: S(120) }).optional().catch(undefined),
      }),
    )
    .max(40)
    .catch([]),
  heirs: z.array(z.object({ deceased: S(80), year, heirs: z.array(S(80)).max(20) })).max(10).catch([]),
  patta: z
    .object({
      pattaNo: S(40),
      holders: z.array(S(80)).max(10),
      extentAcres: z.number().min(0).max(100000),
      classification: z.enum(CLASSES).catch("PRIVATE_PATTA"),
      updatedYear: year,
      docIndex: z.number().int().optional(),
      lineIndex: z.number().int().optional(),
    })
    .nullable()
    .optional()
    .catch(null),
  transactionDeedIndex: z.number().int().catch(-1),
  ecFromYear: year.optional().catch(undefined),
});

const PROMPT = `You are the Vision & Vernacular OCR agent and Entity & Clause Extraction agent of a land-title auditor for India.
The attached files are photos or PDFs of Indian land and loan documents (Patta/Chitta, RTC, 7/12, Encumbrance Certificate, sale deeds, stamp-paper loan agreements, legal-heir certificates, FMB sketches) in Tamil, Telugu, Kannada, Hindi, Marathi or English.
Return exactly one entry in "documents" per attached file, in the same order.
For every meaningful printed or handwritten line return: text exactly as written (original script), an English gloss when the line is not English, bbox as [ymin, xmin, ymax, xmax] normalised 0-1000 to the page, conf (0-1) for your reading, and handwritten=true for handwritten text.
Never invent text you cannot see; lower conf instead. Copy any Aadhaar or phone number as written (it is masked downstream).
Then extract the ownership facts: every transfer instrument as a deed (SALE, GIFT, RELEASE, GPA for power of attorney, DRAFT_SALE for an unregistered draft being considered, CANCELLATION with cancelsDocNo for a deed that cancels an earlier one), legal heirs, the Patta record with land classification, the survey number, village and state.
Read every row of an Encumbrance Certificate as its own deed, with its document number and year, even when the same seller appears twice: repeated sales by one seller are evidence, never merge them. Keep names exactly as written, including initials and father's name. ecFromYear is the first year of the EC search period, if an EC is attached.
docIndex/lineIndex point to the line that is the evidence. transactionDeedIndex is the index in deeds of the pending transaction the user is about to sign, or -1.
Extents must be in acres (1 hectare = 2.4711 acres, 100 cents = 1 acre).`;

export interface UploadPart {
  mimeType: string;
  base64: string;
}

function client() {
  return new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });
}

async function generate(parts: ({ text: string } | { inlineData: { mimeType: string; data: string } })[], schema?: Schema) {
  const res = await client().models.generateContent({
    model: MODEL(),
    contents: [{ role: "user", parts }],
    config: { responseMimeType: "application/json", ...(schema ? { responseSchema: schema } : {}), temperature: 0 },
  });
  return res.text ?? "";
}

/** Gemini extraction into a CaseFile, followed by the conditional ROI re-read for weak handwritten fields. */
export async function extractWithGemini(
  files: UploadPart[],
  enhanced: (UploadPart | null)[],
  hashes: string[],
): Promise<{ caseFile: CaseFile; geminiCalls: number }> {
  const raw = await generate([{ text: PROMPT }, ...files.map((f) => ({ inlineData: { mimeType: f.mimeType, data: f.base64 } }))], SCHEMA);
  const x = Extracted.parse(JSON.parse(raw));
  let calls = 1;

  const docs: SourceDoc[] = files.map((_, i) => {
    const d = x.documents[i] ?? { kind: "UPLOAD" as DocKind, title: `Upload ${i + 1}`, year: new Date().getFullYear(), lines: [] };
    return {
      id: `u${i}`,
      kind: d.kind,
      title: d.title,
      issuer: "Uploaded document",
      year: d.year,
      sha256: hashes[i],
      lines: d.lines.map((l, j) => ({ id: `u${i}-l${j}`, text: l.text, gloss: l.gloss || undefined, bbox: l.bbox, conf: l.conf, handwritten: l.handwritten })),
    };
  });

  // Self-correction loop: weak handwritten lines are re-read from the contrast-enhanced page.
  for (let i = 0; i < docs.length; i++) {
    const weak = docs[i].lines.filter((l) => l.handwritten && l.conf < 0.8);
    const img = enhanced[i];
    if (!weak.length || !img || calls >= 3) continue;
    calls++;
    try {
      const reread = await generate([
        {
          text: `This is a high-contrast enhanced version of the page. Re-read only these regions (bbox [ymin,xmin,ymax,xmax] 0-1000) and return JSON {"lines":[{"index":n,"text":"...","conf":0-1}]}: ${JSON.stringify(weak.map((l, n) => ({ index: n, bbox: l.bbox, previous: l.text })))}`,
        },
        { inlineData: { mimeType: img.mimeType, data: img.base64 } },
      ]);
      const parsed = z
        .object({ lines: z.array(z.object({ index: z.number().int(), text: S(), conf: z.number().min(0).max(1) })).max(50) })
        .safeParse(JSON.parse(reread));
      if (parsed.success)
        for (const r of parsed.data.lines) if (weak[r.index] && r.conf > weak[r.index].conf) weak[r.index].enhanced = { text: r.text, conf: r.conf };
    } catch {
      // A failed re-read leaves the original reading and its low confidence in place.
    }
  }

  const evFor = (di?: number, li?: number) =>
    di !== undefined && li !== undefined && docs[di]?.lines[li] ? [{ docId: docs[di].id, lineId: docs[di].lines[li].id }] : [];
  const deeds: Deed[] = x.deeds.map((d, i) => ({
    id: `ud${i}`,
    type: d.type,
    year: d.year,
    from: d.from,
    to: d.to,
    extentAcres: d.extentAcres,
    survey: x.survey,
    registered: d.registered,
    docNo: d.docNo,
    cancelsDocNo: d.cancelsDocNo,
    boundaries: d.boundaries,
    evidence: evFor(d.docIndex, d.lineIndex),
  }));
  const extent = x.patta?.extentAcres || deeds[0]?.extentAcres || 1;
  const side = Math.sqrt(extent * 4046.86);

  return {
    geminiCalls: calls,
    caseFile: {
      id: `upload-${hashes[0]?.slice(0, 8) ?? "x"}`,
      title: "Live document audit",
      state: x.state as StateCode,
      district: x.district ?? "",
      taluk: "",
      village: x.village,
      survey: x.survey || "unknown",
      ulpin: "not linked",
      // shortcut: square parcel of the recorded extent; production draws the FMB polygon from the sketch.
      parcel: { polygon: [[-side / 2, -side / 2], [side / 2, -side / 2], [side / 2, side / 2], [-side / 2, side / 2]] },
      docs,
      deeds,
      heirs: x.heirs,
      patta: x.patta
        ? {
            pattaNo: x.patta.pattaNo,
            holders: x.patta.holders,
            survey: x.survey,
            extentAcres: x.patta.extentAcres,
            classification: x.patta.classification,
            updatedYear: x.patta.updatedYear,
            evidence: evFor(x.patta.docIndex, x.patta.lineIndex),
          }
        : undefined,
      transactionDeedId: deeds[x.transactionDeedIndex]?.id,
      ecFrom: x.ecFromYear,
    },
  };
}
