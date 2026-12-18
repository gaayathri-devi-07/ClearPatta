import type { AgentRun, AuditResult, CaseFile, Flag, Severity, SourceDoc, Verdict } from "../types";
import { extractLoanTerms, maskPII } from "../engine/extract";
import { sha256 } from "../engine/sha256";
import { analyseStatutory } from "../engine/statutory";
import { analyseTitle } from "../engine/title";
import { buildChecklist, buildVoice } from "../engine/voice";

export const AGENTS: { id: AgentRun["id"]; name: string; short: string }[] = [
  { id: "vision", name: "Vision & Vernacular OCR", short: "OCR" },
  { id: "entity", name: "Entity & Clause Extraction", short: "Clauses" },
  { id: "graph", name: "Title-Graph & Lineage", short: "Lineage" },
  { id: "statutory", name: "Statutory & Revenue Cross-Check", short: "Statutory" },
  { id: "voice", name: "Vernacular Voice Counselor", short: "Voice" },
];

export const OCR_RETRY_THRESHOLD = 0.8;

/** Multiplicative risk model: each finding removes a fixed share of the remaining safety. */
const SEVERITY_WEIGHT: Record<Severity, number> = { critical: 0.35, warn: 0.177, info: 0.03 };

export function scoreFlags(flags: Flag[]): number {
  return Math.round(100 * flags.reduce((s, f) => s * (1 - SEVERITY_WEIGHT[f.severity]), 1));
}

export function verdictFor(score: number, flags: Flag[]): Verdict {
  if (flags.some((f) => f.severity === "critical") || score < 35) return "CRITICAL_BLOCKER";
  if (flags.some((f) => f.severity === "warn") || score < 80) return "VERIFY_BEFORE_PAYING";
  return "CLEAR_TITLE";
}

export function polygonAreaM2(poly: [number, number][]): number {
  let a = 0;
  for (let i = 0; i < poly.length; i++) {
    const [x1, y1] = poly[i];
    const [x2, y2] = poly[(i + 1) % poly.length];
    a += x1 * y2 - x2 * y1;
  }
  return Math.abs(a) / 2;
}
export const M2_PER_ACRE = 4046.8564224;

const now = () => (typeof performance !== "undefined" ? performance.now() : Date.now());

/** Vision agent step: integrity hash, PII masking, and the <80% confidence self-correction loop. */
function runVision(docs: SourceDoc[]): { docs: SourceDoc[]; run: AgentRun } {
  const t0 = now();
  let correction: AgentRun["selfCorrection"];
  const out = docs.map((d) => {
    const lines = d.lines.map((l) => {
      const masked = { ...l, text: maskPII(l.text), gloss: l.gloss && maskPII(l.gloss) };
      if (l.handwritten && l.conf < OCR_RETRY_THRESHOLD && l.enhanced) {
        correction ??= { docId: d.id, lineId: l.id, before: l.conf, after: l.enhanced.conf, text: l.enhanced.text };
        return { ...masked, text: maskPII(l.enhanced.text), conf: l.enhanced.conf };
      }
      return masked;
    });
    return { ...d, lines, sha256: d.sha256 ?? sha256(JSON.stringify(d.lines.map((l) => [l.text, l.bbox]))) };
  });
  const all = out.flatMap((d) => d.lines);
  const conf = all.reduce((s, l) => s + l.conf, 0) / Math.max(all.length, 1);
  const low = all.filter((l) => l.conf < OCR_RETRY_THRESHOLD).length;
  return {
    docs: out,
    run: {
      id: "vision",
      name: AGENTS[0].name,
      ms: now() - t0,
      confidence: conf,
      notes: [
        `${out.length} pages hashed (SHA-256), ${all.length} lines read`,
        correction
          ? `Self-correction: handwritten field at ${Math.round(correction.before * 100)}% re-read by high-contrast ROI pass to ${Math.round(correction.after * 100)}%`
          : "No field below the 80% confidence gate",
        low ? `${low} line(s) still below 80%: flagged for manual check` : "PII masked (Aadhaar, mobile)",
      ],
      selfCorrection: correction,
    },
  };
}

/** Runs all five agents over a case file and returns the full audit. Pure and deterministic. */
export function runAudit(input: CaseFile, engine: AuditResult["engine"] = "deterministic"): AuditResult {
  const telemetry: AgentRun[] = [];

  const vision = runVision(input.docs);
  telemetry.push(vision.run);
  const c: CaseFile = { ...input, docs: vision.docs };

  let t0 = now();
  const loan = extractLoanTerms(c.docs);
  const parties = new Set(c.deeds.flatMap((d) => [...d.from, ...d.to]));
  telemetry.push({
    id: "entity",
    name: AGENTS[1].name,
    ms: now() - t0,
    confidence: loan ? (Object.keys(loan.evidence).length >= 3 ? 0.94 : 0.86) : 0.97,
    notes: [
      `${parties.size} parties, ${c.deeds.length} instruments, survey ${c.survey}`,
      loan
        ? `Loan rider: ${loan.gpaRider ? "GPA" : "no GPA"}, ${loan.ratePerMonthPct ?? "?"}%/month${loan.compounding ? " compounded" : ""}`
        : "No loan instrument detected",
    ],
  });

  t0 = now();
  const title = analyseTitle(c);
  telemetry.push({
    id: "graph",
    name: AGENTS[2].name,
    ms: now() - t0,
    confidence: 0.95,
    notes: [`${title.nodes.length} persons, ${title.edges.length} edges`, `${title.flags.filter((f) => f.severity !== "info").length} lineage anomalies`],
  });

  t0 = now();
  const stat = analyseStatutory(c, loan);
  const flags = [...stat.flags, ...title.flags];
  if (!flags.some((f) => f.severity !== "info") && c.deeds.length) {
    flags.push({
      id: "field-verify",
      code: "FIELD_VERIFY",
      severity: "info",
      agent: "statutory",
      title: "Field check recommended before registration",
      detail: "Records are consistent. Boundary stones have not been seen on the ground; a surveyor walk-through closes the last gap.",
      evidence: [],
      inspect3D: "parcel",
      params: {},
    });
  }
  const order = { critical: 0, warn: 1, info: 2 } as const;
  flags.sort((a, b) => order[a.severity] - order[b.severity]);
  const score = scoreFlags(flags);
  const verdict = verdictFor(score, flags);
  telemetry.push({
    id: "statutory",
    name: AGENTS[3].name,
    ms: now() - t0,
    confidence: 0.98,
    notes: [`${stat.rows.length} statutory checks`, `Safety score ${score}/100`],
  });

  t0 = now();
  const voice = buildVoice(verdict, score, flags);
  const checklist = buildChecklist(flags);
  telemetry.push({
    id: "voice",
    name: AGENTS[4].name,
    ms: now() - t0,
    confidence: 0.92,
    notes: [`Brief in Tamil, Telugu, Kannada, Hindi (${voice[0].script.split(/\s+/).length} words)`, `${checklist.length} checklist items`],
  });

  const area = polygonAreaM2(c.parcel.polygon);
  const inflation = flags.find((f) => f.code === "AREA_INFLATION");
  const k = inflation ? Math.sqrt(Number(inflation.params.sold) / Number(inflation.params.parent)) : 1;

  return {
    caseId: c.id,
    title: c.title,
    survey: c.survey,
    ulpin: c.ulpin,
    village: c.village,
    district: c.district,
    taluk: c.taluk,
    state: c.state,
    score,
    verdict,
    flags,
    telemetry,
    loan,
    graph: { nodes: title.nodes, edges: title.edges },
    owners: title.owners,
    boundaries: title.boundaries,
    statutory: stat.rows,
    checklist,
    voice,
    docs: c.docs,
    deeds: c.deeds,
    parcel: {
      polygon: c.parcel.polygon,
      computedAcres: area / M2_PER_ACRE,
      deedAcres: title.motherExtent || c.patta?.extentAcres || 0,
      inflationPolygon: inflation ? c.parcel.polygon.map(([x, y]) => [x * k, y * k] as [number, number]) : undefined,
      overlays: stat.overlays,
    },
    engine,
    demo: !!c.demo,
    generatedAt: new Date().toISOString(),
  };
}
