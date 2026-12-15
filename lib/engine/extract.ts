import type { DocLine, Evidence, LandClass, LoanTerms, SourceDoc } from "../types";

/** Mask Aadhaar (12 digits) and Indian mobile numbers before anything is shown or sent on. */
export function maskPII(text: string): string {
  return text
    .replace(/\b(\d{4})[\s-]?(\d{4})[\s-]?(\d{4})\b/g, "XXXX XXXX $3")
    .replace(/(?<!\d)(?:\+91[\s-]?)?([6-9]\d{5})(\d{4})(?!\d)/g, "XXXXXX$2");
}

const lineText = (l: DocLine) => `${l.enhanced?.text ?? l.text} ${l.gloss ?? ""}`;

function parseAmount(s: string): number {
  return Number(s.replace(/,/g, ""));
}

const RE = {
  gpa: /general power of attorney|\bG\.?\s?P\.?\s?A\b|power of attorney|பொது அதிகார|సాధారణ అధికార|ಸಾಮಾನ್ಯ ಅಧಿಕಾರ|मुख्तारनामा|आम मुख्तार/i,
  irrevocable: /irrevocabl|திரும்பப் பெற முடியாத|रद्द नहीं|ರದ್ದುಪಡಿಸಲಾಗದ|రద్దు చేయలేని/i,
  saleOnDefault:
    /((sell|sale|transfer|alienate|விற்க)[^.]{0,80}(default|fail|miss|தவறி))|((default|fail|miss|தவறி)[^.]{0,80}(sell|sale|transfer|alienate|விற்க))/i,
  trigger: /\b(one|single|1|first|even one|ஒரு)\b[^.]{0,20}(instal+ment|payment|தவணை)/i,
  amount: /(?:Rs\.?|₹|INR)\s*([\d,]+(?:\.\d+)?)/i,
  loanWord: /loan|borrow|lend|advance|கடன்|ऋण|कर्ज|ಸಾಲ|రుణ/i,
  ratePerHundredMonth: /(?:Rs\.?|₹)?\s*([\d.]+)\s*(?:per|for every|for each)\s*(?:hundred|100|rupees? 100)\s*(?:per|a|each)\s*month/i,
  ratePctMonth: /([\d.]+)\s*%\s*(?:per|a|each|p\.?)\s*m(?:onth)?\b/i,
  ratePctYear: /([\d.]+)\s*%\s*(?:per annum|p\.?\s?a\.?|annual|a year|per year)/i,
  compound: /compound|கூட்டு வட்டி|चक्रवृद्धि|ಚಕ್ರಬಡ್ಡಿ|చక్రవడ్డీ/i,
};

/** Entity & Clause agent: pull loan terms and hidden riders out of OCR lines. */
export function extractLoanTerms(docs: SourceDoc[]): LoanTerms | null {
  const t: LoanTerms = {
    principal: null,
    ratePerMonthPct: null,
    compounding: false,
    gpaRider: false,
    gpaIrrevocable: false,
    saleOnDefault: false,
    defaultTriggerInstalments: null,
    evidence: {},
  };
  let sawLoan = false;
  for (const d of docs) {
    for (const l of d.lines) {
      const s = lineText(l);
      const ev: Evidence = { docId: d.id, lineId: l.id };
      if (RE.loanWord.test(s)) sawLoan = true;
      if (t.principal === null && RE.loanWord.test(s)) {
        const m = s.match(RE.amount);
        if (m) {
          t.principal = parseAmount(m[1]);
          t.evidence.principal = ev;
        }
      }
      if (t.ratePerMonthPct === null) {
        const m1 = s.match(RE.ratePerHundredMonth) ?? s.match(RE.ratePctMonth);
        const m2 = s.match(RE.ratePctYear);
        if (m1) t.ratePerMonthPct = Number(m1[1]);
        else if (m2) t.ratePerMonthPct = Number(m2[1]) / 12;
        if (m1 || m2) t.evidence.rate = ev;
      }
      if (RE.compound.test(s)) {
        t.compounding = true;
        t.evidence.compounding ??= ev;
      }
      if (RE.gpa.test(s)) {
        t.gpaRider = true;
        t.evidence.gpa ??= ev;
        if (RE.irrevocable.test(s)) t.gpaIrrevocable = true;
      }
      if (RE.saleOnDefault.test(s)) {
        t.saleOnDefault = true;
        t.evidence.saleOnDefault ??= ev;
        if (RE.trigger.test(s)) t.defaultTriggerInstalments = 1;
      }
    }
  }
  return sawLoan || t.gpaRider ? t : null;
}

/** Effective annual interest rate in percent. */
export function effectiveAnnualRate(ratePerMonthPct: number, compounding: boolean): number {
  const r = ratePerMonthPct / 100;
  return (compounding ? Math.pow(1 + r, 12) - 1 : 12 * r) * 100;
}

const CLASS_WORDS: [LandClass, RegExp][] = [
  ["HRCE_TEMPLE", /temple|devasthanam|kovil|கோயில்|கோவில்|देवस्थान|மடம்|hr\s?&\s?ce/i],
  ["WATERBODY_BUFFER", /\beri\b|tank|lake|ஏரி|குளம்|waterbody|ngt buffer|odai|ஓடை/i],
  ["POROMBOKE", /poramboke|புறம்போக்கு/i],
  ["ANADEENAM", /anadeenam|அனாதீனம்/i],
  ["WAKF", /wakf|waqf|வக்ஃப்|वक्फ/i],
  ["FOREST", /reserve forest|காப்புக் காடு|वन भूमि/i],
];

/** Keyword classifier used when no registry hit exists (e.g. pasted text uploads). */
export function detectLandClasses(docs: SourceDoc[]): { kind: LandClass; evidence: Evidence }[] {
  const out: { kind: LandClass; evidence: Evidence }[] = [];
  for (const d of docs)
    for (const l of d.lines)
      for (const [kind, re] of CLASS_WORDS)
        if (re.test(lineText(l)) && !out.some((o) => o.kind === kind)) out.push({ kind, evidence: { docId: d.id, lineId: l.id } });
  return out;
}

const SURVEY_RE = /(?:S\.?\s?No\.?|Survey\s*(?:No\.?|Number)?|சர்வே எண்|புல எண்)\s*:?\s*(\d{1,4}\s*\/\s*\d{0,3}[A-Z]?\d?|\d{1,4}[A-Z]?)/i;

export function findSurvey(docs: SourceDoc[]): string | null {
  for (const d of docs) for (const l of d.lines) {
    const m = lineText(l).match(SURVEY_RE);
    if (m) return m[1].replace(/\s+/g, "");
  }
  return null;
}

/** Turn pasted plain text into a pseudo-document with one full-width line per row. */
export function textToDoc(id: string, title: string, text: string): SourceDoc {
  const rows = text
    .split(/\r?\n/)
    .map((r) => r.trim())
    .filter(Boolean)
    .slice(0, 80);
  const h = Math.min(40, Math.floor(900 / Math.max(rows.length, 1)));
  return {
    id,
    kind: "UPLOAD",
    title,
    issuer: "Pasted text",
    year: new Date().getFullYear(),
    lines: rows.map((r, i) => ({
      id: `${id}-l${i}`,
      text: maskPII(r).slice(0, 400),
      bbox: [60 + i * h, 60, 60 + i * h + h - 6, 940],
      conf: 1,
      style: "body" as const,
    })),
  };
}
