import { describe, expect, it } from "vitest";
import { runAudit } from "../lib/agents/orchestrator";
import { effectiveAnnualRate, extractLoanTerms, maskPII, textToDoc } from "../lib/engine/extract";
import { nameSimilarity, sameName } from "../lib/engine/fuzzy";
import { sha256 } from "../lib/engine/sha256";
import { pcmToWav } from "../lib/engine/wav";
import { getScenario } from "../lib/mockScenarios";
import type { CaseFile } from "../lib/types";

const audit = (id: string) => runAudit(getScenario(id)!);
const codes = (id: string) => audit(id).flags.map((f) => f.code);

describe("fuzzy transliteration matching", () => {
  it("matches spelling variants of the same person", () => {
    expect(sameName("K. Subramaniyan", "K. Subramanian")).toBe(true);
    expect(sameName("R. Laxmi", "R. Lakshmi")).toBe(true);
    expect(sameName("Kandasamy K", "K. Kandasamy")).toBe(true);
    expect(sameName("Land of Ramaswamy", "Land of Ramasamy")).toBe(true);
  });
  it("keeps different people apart", () => {
    expect(sameName("K. Meenakshi", "K. Kavitha")).toBe(false);
    expect(sameName("K. Ravi", "S. Ravi")).toBe(false);
    expect(nameSimilarity("P. Natesan", "K. Kandasamy")).toBeLessThan(0.8);
  });
});

describe("clause extraction and interest maths", () => {
  it("computes effective annual rates", () => {
    expect(effectiveAnnualRate(3.3, true)).toBeCloseTo(47.6, 1);
    expect(effectiveAnnualRate(2, false)).toBeCloseTo(24, 5);
  });
  it("finds a GPA rider and sale-on-default in pasted text", () => {
    const doc = textToDoc(
      "t",
      "paste",
      "Loan of Rs. 50,000 given to borrower.\nInterest 5% per month compounded.\nBorrower executes an irrevocable General Power of Attorney.\nIf even one instalment is missed the lender may sell the land.",
    );
    const t = extractLoanTerms([doc])!;
    expect(t.principal).toBe(50000);
    expect(t.ratePerMonthPct).toBe(5);
    expect(t.compounding).toBe(true);
    expect(t.gpaRider && t.gpaIrrevocable && t.saleOnDefault).toBe(true);
    expect(t.defaultTriggerInstalments).toBe(1);
  });
  it("masks Aadhaar and mobile numbers", () => {
    expect(maskPII("Aadhaar 4821 7734 9012")).toBe("Aadhaar XXXX XXXX 9012");
    expect(maskPII("mobile 9876543210")).toBe("mobile XXXXXX3210");
    expect(maskPII("Doc 1182/1996, Rs. 1,50,000")).toBe("Doc 1182/1996, Rs. 1,50,000");
  });
});

describe("sha256", () => {
  it("matches the standard test vectors", () => {
    expect(sha256("")).toBe("e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855");
    expect(sha256("abc")).toBe("ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
    expect(sha256("a".repeat(1000))).toBe("41edece42d63e8d9bf515a9ba6932e1c20cbc9f5a5d134645adb5db1b9737ea3");
  });
});

describe("scenario 1: GPA loan on temple / tank buffer land", () => {
  const r = audit("s1");
  it("is a critical blocker scoring 18", () => {
    expect(r.score).toBe(18);
    expect(r.verdict).toBe("CRITICAL_BLOCKER");
  });
  it("raises restricted land, GPA and usury flags", () => {
    expect(r.flags.filter((f) => f.code === "RESTRICTED_LAND")).toHaveLength(2);
    expect(codes("s1")).toContain("DISGUISED_GPA_SALE");
    expect(r.flags.find((f) => f.code === "USURIOUS_INTEREST")!.params.ear).toBe("48");
    expect(r.loan!.principal).toBe(150000);
  });
  it("runs the OCR self-correction loop and masks PII", () => {
    const sc = r.telemetry[0].selfCorrection!;
    expect(sc.before).toBeLessThan(0.8);
    expect(sc.after).toBeGreaterThan(0.9);
    const text = r.docs.flatMap((d) => d.lines.map((l) => l.text)).join(" ");
    expect(text).not.toContain("9876543210");
    expect(text).not.toContain("4821 7734");
  });
  it("hashes every page", () => {
    expect(r.docs.every((d) => /^[0-9a-f]{64}$/.test(d.sha256!))).toBe(true);
  });
});

describe("scenario 2: co-heirs and mutation gap", () => {
  const r = audit("s2");
  it("needs verification before paying, scoring 54", () => {
    expect(r.score).toBe(54);
    expect(r.verdict).toBe("VERIFY_BEFORE_PAYING");
  });
  it("finds the two missing co-heir releases, area inflation and mutation gap", () => {
    const coheir = r.flags.find((f) => f.code === "MISSING_COHEIR_RELEASE")!;
    expect(coheir.params.count).toBe(2);
    expect(String(coheir.params.heirs)).toContain("Meenakshi");
    expect(String(coheir.params.heirs)).toContain("Kavitha");
    expect(r.flags.find((f) => f.code === "AREA_INFLATION")!.params.sold).toBe("2.35");
    expect(codes("s2")).toContain("MUTATION_GAP");
    expect(codes("s2")).toContain("NAME_VARIANT");
  });
  it("finds boundary continuity despite spelling drift", () => {
    expect(r.boundaries.every((b) => b.match)).toBe(true);
  });
});

describe("scenario 3: clean title", () => {
  const r = audit("s3");
  it("is clear with score 94", () => {
    expect(r.score).toBe(94);
    expect(r.verdict).toBe("CLEAR_TITLE");
    expect(r.flags.every((f) => f.severity === "info")).toBe(true);
  });
  it("computed FMB area agrees with the deed extent", () => {
    expect(r.parcel.computedAcres).toBeCloseTo(0.85, 2);
  });
});

describe("chain break detection", () => {
  it("flags a seller with no title", () => {
    const base = getScenario("s3")!;
    const c: CaseFile = {
      ...base,
      transactionDeedId: "x",
      deeds: [...base.deeds, { id: "x", type: "DRAFT_SALE", year: 2026, from: ["M. Stranger"], to: ["J. Buyer"], extentAcres: 0.85, survey: "108/2A", registered: false }],
    };
    const r = runAudit(c);
    expect(r.flags.map((f) => f.code)).toContain("CHAIN_BREAK");
    expect(r.verdict).toBe("CRITICAL_BLOCKER");
  });
});

describe("voice counselor", () => {
  it("speaks in all four languages with the score", () => {
    const r = audit("s1");
    expect(r.voice.map((v) => v.bcp47)).toEqual(["ta-IN", "te-IN", "kn-IN", "hi-IN"]);
    for (const v of r.voice) expect(v.script).toContain("18");
    expect(r.voice[0].script).toContain("42/3B");
  });
});

describe("pcmToWav", () => {
  it("writes a 44-byte PCM header around the samples", () => {
    const wav = pcmToWav(new Uint8Array([1, 2, 3, 4]), 24000);
    const v = new DataView(wav.buffer);
    expect(wav.length).toBe(48);
    expect(String.fromCharCode(...wav.slice(0, 4))).toBe("RIFF");
    expect(String.fromCharCode(...wav.slice(8, 12))).toBe("WAVE");
    expect(v.getUint32(24, true)).toBe(24000);
    expect(v.getUint32(40, true)).toBe(4);
    expect([...wav.slice(44)]).toEqual([1, 2, 3, 4]);
  });
});
