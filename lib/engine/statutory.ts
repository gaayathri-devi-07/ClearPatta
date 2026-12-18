import type { CaseFile, Evidence, Flag, LandClass, LoanTerms, RestrictedOverlay, Source, StateCode, StatutoryRow } from "../types";
import { detectLandClasses, effectiveAnnualRate } from "./extract";

/**
 * Illustrative restricted-land registry for the sample cases, keyed by state:village:survey.
 * shortcut: demo data only, so it never answers for a real upload; official lists (TN HR&CE, WRD tanks,
 * A-Register Poramboke, AP 22A) load into this shape per pilot district.
 */
const REGISTRY: Record<string, RestrictedOverlay[]> = {
  "TN:Sevilimedu:42/3B": [
    {
      kind: "HRCE_TEMPLE",
      name: "Arulmigu Ekambara Vinayagar Kovil endowment (Inam lands list)",
      overlapPct: 38,
      source: "HR&CE Department property register, Kancheepuram division",
      polygon: [[-40, -16], [0, -16], [0, 30], [-40, 30]],
    },
    {
      kind: "WATERBODY_BUFFER",
      name: "Sevilimedu Eri, 50 m protective buffer",
      overlapPct: 22,
      source: "WRD tank register + NGT buffer order",
      polygon: [[10, -30], [40, -30], [40, 5.6], [10, 5.6]],
    },
  ],
};

/** Restricted overlays and where they came from; "not_checked" when no list covers this land. */
export function lookupRestricted(c: Pick<CaseFile, "state" | "village" | "survey" | "demo">): { overlays: RestrictedOverlay[]; source: Source } {
  if (!c.demo) return { overlays: [], source: "not_checked" };
  return { overlays: REGISTRY[`${c.state}:${c.village}:${c.survey}`] ?? [], source: "demo" };
}

export const CLASS_LABEL: Record<LandClass, string> = {
  PRIVATE_PATTA: "Private Patta land",
  POROMBOKE: "Government Poramboke",
  ANADEENAM: "Anadeenam (unassessed Government land)",
  HRCE_TEMPLE: "HR&CE Temple endowment",
  WAKF: "Wakf property",
  WATERBODY_BUFFER: "Waterbody / NGT buffer",
  FOREST: "Reserve forest",
};

const CLASS_RULE: Record<Exclude<LandClass, "PRIVATE_PATTA">, string> = {
  POROMBOKE: "TN Land Encroachment Act 1905; Poramboke land vests in Government and cannot be privately sold.",
  ANADEENAM: "Revenue Standing Orders: Anadeenam is Government land pending assignment.",
  HRCE_TEMPLE: "TN HR&CE Act 1959, s.34: alienation of temple property is void without Commissioner sanction.",
  WAKF: "Waqf Act 1995, s.51: sale of waqf property is void without Board sanction.",
  WATERBODY_BUFFER: "TN Protection of Tanks and Eviction of Encroachment Act 2007; NGT waterbody buffer orders.",
  FOREST: "Forest (Conservation) Act 1980: no non-forest use or transfer without central approval.",
};

/**
 * Per-state ceiling on interest for private money lending, in % per annum, simple.
 * shortcut: single configurable ceiling per state; production reads the current government notification under each Money-Lenders Act.
 */
export const INTEREST_CAP: Record<StateCode, { capPa: number; act: string }> = {
  TN: { capPa: 12, act: "TN Money-Lenders Act 1957 and TN Prohibition of Charging Exorbitant Interest Act 2003" },
  KA: { capPa: 14, act: "Karnataka Money Lenders Act 1961 and Karnataka Prohibition of Charging Exorbitant Interest Act 2004" },
  MH: { capPa: 18, act: "Maharashtra Money-Lending (Regulation) Act 2014" },
  AP: { capPa: 12, act: "AP Money Lenders Act 1349F" },
  TS: { capPa: 12, act: "Telangana Money Lenders Act" },
  UP: { capPa: 14, act: "UP Regulation of Money-Lending Act 1976" },
};

const rupees = (n: number) => "Rs. " + n.toLocaleString("en-IN");

export interface StatutoryAnalysis {
  flags: Flag[];
  rows: StatutoryRow[];
  overlays: RestrictedOverlay[];
}

export function analyseStatutory(c: CaseFile, loan: LoanTerms | null): StatutoryAnalysis {
  const flags: Flag[] = [];
  const rows: StatutoryRow[] = [];
  const { overlays, source: registry } = lookupRestricted(c);
  const pattaEv: Evidence[] = c.patta?.evidence ?? [];

  // 1. Land classification: registry first, then the Patta's own class, then keywords in the text.
  const found = new Map<LandClass, { name: string; overlapPct?: number; evidence: Evidence[] }>();
  for (const o of overlays) found.set(o.kind, { name: o.name, overlapPct: o.overlapPct, evidence: pattaEv });
  if (c.patta && c.patta.classification !== "PRIVATE_PATTA" && !found.has(c.patta.classification))
    found.set(c.patta.classification, { name: CLASS_LABEL[c.patta.classification], evidence: pattaEv });
  if (!overlays.length && !c.patta)
    for (const k of detectLandClasses(c.docs)) if (!found.has(k.kind)) found.set(k.kind, { name: CLASS_LABEL[k.kind], evidence: [k.evidence] });

  for (const [kind, f] of found) {
    if (kind === "PRIVATE_PATTA") continue;
    flags.push({
      id: `restricted-${kind}`,
      code: "RESTRICTED_LAND",
      severity: "critical",
      agent: "statutory",
      title: `${CLASS_LABEL[kind]}${f.overlapPct ? `: ${f.overlapPct}% of Survey ${c.survey}` : ` referenced for Survey ${c.survey}`}`,
      detail: `${f.name}. This part of the land is barred from private sale or mortgage.`,
      rule: CLASS_RULE[kind],
      evidence: f.evidence,
      inspect3D: "parcel",
      source: f.overlapPct ? registry : "document",
      params: { kind, survey: c.survey, pct: f.overlapPct ?? 0, name: f.name },
    });
  }
  const docClasses = [...found.entries()].filter(([, f]) => !f.overlapPct).map(([k]) => k);
  rows.push({
    check: "Land class in your documents",
    finding: docClasses.length ? docClasses.map((k) => CLASS_LABEL[k]).join(" + ") : c.patta ? CLASS_LABEL[c.patta.classification] : "No restricted class written in the papers",
    rule: docClasses.length ? docClasses.map((k) => CLASS_RULE[k as Exclude<LandClass, "PRIVATE_PATTA">]).join(" ") : "Patta classification and land-class words in every page",
    status: docClasses.length ? "critical" : "ok",
    source: "document",
  });
  if (registry === "not_checked") {
    rows.push({
      check: "Government-land lists",
      finding: "Not checked: no official temple, tank, Poramboke or prohibited-land list is loaded for this village yet",
      rule: "Check the A-Register / Adangal classification on the state land-records portal.",
      status: "warn",
      source: "not_checked",
    });
    if (!found.size)
      flags.push({
        id: "not-verified",
        code: "NOT_VERIFIED",
        severity: "warn",
        agent: "statutory",
        title: "Government-land status not yet verified",
        detail: `Your papers do not mark Survey ${c.survey} as temple, tank, Poramboke or other Government land, but ClearPatta has no official list for this village yet. Confirm the classification on the state land-records portal before paying.`,
        rule: "A private Patta does not by itself rule out a temple, tank or Government claim recorded in the A-Register / Adangal.",
        evidence: [],
        source: "not_checked",
        params: { survey: c.survey },
      });
  } else {
    const hits = overlays.map((o) => `${CLASS_LABEL[o.kind]} (${o.overlapPct}%)`);
    rows.push({
      check: "Government-land lists",
      finding: hits.length ? hits.join(" + ") : "No restricted land listed for this survey",
      rule: overlays.length ? overlays.map((o) => o.source).join("; ") : "Temple, tank and Poramboke lists for this village",
      status: hits.length ? "critical" : "ok",
      source: registry,
    });
  }

  // 2. Loan: disguised sale through a GPA, and interest above the state ceiling.
  const cap = INTEREST_CAP[c.state];
  if (loan) {
    if (loan.gpaRider) {
      flags.push({
        id: "gpa-trap",
        code: "DISGUISED_GPA_SALE",
        severity: "critical",
        agent: "entity",
        title: `${loan.gpaIrrevocable ? "Irrevocable " : ""}GPA attached to a ${loan.principal ? rupees(loan.principal) + " " : ""}cash loan`,
        detail: `The loan paper appoints the lender as General Power of Attorney over the land${loan.saleOnDefault ? `, with power to sell it after ${loan.defaultTriggerInstalments === 1 ? "a single missed instalment" : "default"}` : ""}. This is a sale disguised as a loan.`,
        rule: "Suraj Lamp & Industries v. State of Haryana (2011) 14 SCC 656: GPA transfers do not convey title; Indian Contract Act 1872, s.16 (undue influence).",
        evidence: [loan.evidence.gpa, loan.evidence.saleOnDefault, loan.evidence.principal].filter((e): e is Evidence => !!e),
        inspect3D: "stack",
        params: { principal: loan.principal ?? 0, trigger: loan.defaultTriggerInstalments ?? 0 },
      });
    }
    rows.push({
      check: "GPA / sale rider on loan",
      finding: loan.gpaRider ? `${loan.gpaIrrevocable ? "Irrevocable " : ""}GPA found${loan.saleOnDefault ? ", sale on default" : ""}` : "None found",
      rule: "Suraj Lamp (2011) 14 SCC 656",
      status: loan.gpaRider ? "critical" : "ok",
      source: "document",
    });

    if (loan.ratePerMonthPct !== null) {
      const ear = effectiveAnnualRate(loan.ratePerMonthPct, loan.compounding);
      const over = ear > cap.capPa;
      if (over) {
        flags.push({
          id: "usury",
          code: "USURIOUS_INTEREST",
          severity: ear > 2 * cap.capPa ? "critical" : "warn",
          agent: "statutory",
          title: `${ear.toFixed(1)}% effective annual interest vs ${cap.capPa}% ceiling`,
          detail: `${loan.ratePerMonthPct}% per month${loan.compounding ? " compounded monthly" : ""} is ${ear.toFixed(1)}% a year${loan.principal ? `: on ${rupees(loan.principal)} that is ${rupees(Math.round((loan.principal * ear) / 100))} interest in year one` : ""}.`,
          rule: cap.act,
          evidence: [loan.evidence.rate, loan.evidence.compounding].filter((e): e is Evidence => !!e),
          params: { ear: ear.toFixed(0), cap: cap.capPa, monthly: loan.ratePerMonthPct },
        });
      }
      rows.push({
        check: "Effective annual interest",
        finding: `${ear.toFixed(1)}% (${loan.ratePerMonthPct}%/month${loan.compounding ? ", compounded" : ", simple"})`,
        rule: `${cap.act}: ceiling ${cap.capPa}% p.a.`,
        status: over ? (ear > 2 * cap.capPa ? "critical" : "warn") : "ok",
        source: "document",
      });
    }
  } else {
    rows.push({ check: "Loan / money-lending terms", finding: "No loan instrument in this packet", rule: cap.act, status: "ok", source: "document" });
  }

  return { flags, rows, overlays };
}
