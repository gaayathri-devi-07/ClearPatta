import { describe, expect, it } from "vitest";
import { runAudit } from "../lib/agents/orchestrator";
import { analyseTitle } from "../lib/engine/title";
import { getScenario } from "../lib/mockScenarios";
import type { CaseFile, Deed } from "../lib/types";

let n = 0;
const deed = (type: Deed["type"], year: number, from: string, to: string, acres: number, docNo?: string, extra: Partial<Deed> = {}): Deed => ({
  id: `d${n++}`,
  type,
  year,
  from: from.split(" & "),
  to: to.split(" & "),
  extentAcres: acres,
  survey: "12/1",
  registered: type !== "DRAFT_SALE",
  docNo,
  ...extra,
});
const kase = (deeds: Deed[], more: Partial<CaseFile> = {}): CaseFile => ({
  id: "t",
  title: "t",
  state: "TN",
  district: "",
  taluk: "",
  village: "V",
  survey: "12/1",
  ulpin: "",
  parcel: { polygon: [] },
  docs: [],
  deeds,
  heirs: [],
  ...more,
});
const codes = (c: CaseFile) => analyseTitle(c).flags.map((f) => f.code);

describe("title chain accuracy", () => {
  it("clean chain: no lineage findings, full owner history in order", () => {
    const t = analyseTitle(kase([deed("SALE", 1995, "Arumugam S", "Rajendran V", 1, "100/1995"), deed("SALE", 2010, "Rajendran V", "Lakshmi R", 1, "200/2010")]));
    expect(t.flags).toEqual([]);
    expect(t.owners.map((o) => [o.name, o.how, o.year, o.holdsNow])).toEqual([
      ["Arumugam S", "EARLIEST_ON_RECORD", 1995, 0],
      ["Rajendran V", "SALE", 1995, 0],
      ["Lakshmi R", "SALE", 2010, 1],
    ]);
  });

  it("double sale: the same seller sells the same land twice", () => {
    const t = analyseTitle(
      kase([deed("SALE", 1995, "Arumugam S", "Rajendran V", 1, "100/1995"), deed("SALE", 2010, "Rajendran V", "Lakshmi R", 1, "200/2010"), deed("SALE", 2018, "Rajendran V", "Prakash K", 1, "300/2018")]),
    );
    const f = t.flags.find((x) => x.code === "DOUBLE_SALE")!;
    expect(f.severity).toBe("critical");
    expect(f.title).toContain("Lakshmi R");
    expect(f.title).toContain("200/2010");
    expect(t.flags.some((x) => x.code === "CHAIN_BREAK")).toBe(false);
    // The first registered buyer keeps the land.
    expect(t.owners.find((o) => o.name === "Lakshmi R")!.holdsNow).toBe(1);
    expect(t.owners.some((o) => o.name === "Prakash K")).toBe(false);
  });

  it("double sale offered through a draft deed", () => {
    expect(codes(kase([deed("SALE", 1995, "A", "B", 1, "1/95"), deed("SALE", 2010, "B", "C", 1, "2/10"), deed("DRAFT_SALE", 2026, "B", "D", 1)], { transactionDeedId: `d${n - 1}` }))).toContain(
      "DOUBLE_SALE",
    );
  });

  it("missing link: seller never acquired the land", () => {
    expect(codes(kase([deed("SALE", 1995, "Arumugam S", "Rajendran V", 1, "1/95"), deed("SALE", 2012, "Murugesan P", "Lakshmi R", 1, "2/12")]))).toEqual(["CHAIN_BREAK"]);
  });

  it("partial-share over-sale: seller holds 0.4 ac but sells 1 ac", () => {
    const f = analyseTitle(kase([deed("SALE", 1995, "A", "B", 1, "1/95"), deed("SALE", 2005, "B", "C", 0.6, "2/05"), deed("SALE", 2015, "B", "D", 1, "3/15")])).flags;
    expect(f.map((x) => x.code)).toContain("DOUBLE_SALE");
  });

  it("gift then sale by the donee is a clean chain", () => {
    expect(codes(kase([deed("SALE", 1995, "A", "B", 1, "1/95"), deed("GIFT", 2005, "B", "C", 1, "2/05"), deed("SALE", 2015, "C", "D", 1, "3/15")]))).toEqual([]);
  });

  it("cancelled sale returns the land, so the later sale by the original owner is valid", () => {
    const c = kase([
      deed("SALE", 1995, "A", "B", 1, "1/95"),
      deed("SALE", 2005, "B", "C", 1, "2/05"),
      deed("CANCELLATION", 2006, "B & C", "B", 0, "9/06", { cancelsDocNo: "2/05" }),
      deed("SALE", 2015, "B", "D", 1, "3/15"),
    ]);
    const t = analyseTitle(c);
    expect(t.flags).toEqual([]);
    expect(t.owners.at(-1)).toMatchObject({ name: "D", holdsNow: 1 });
  });

  it("a later sale by the buyer of a cancelled deed is a broken link", () => {
    const c = kase([
      deed("SALE", 1995, "A", "B", 1, "1/95"),
      deed("SALE", 2005, "B", "C", 1, "2/05"),
      deed("CANCELLATION", 2006, "B & C", "B", 0, "9/06", { cancelsDocNo: "2/05" }),
      deed("SALE", 2015, "C", "D", 1, "3/15"),
    ]);
    expect(codes(c)).toEqual(["CHAIN_BREAK"]);
  });

  it("EC that does not reach back 30 years is a missing-link warning", () => {
    const c = kase([deed("SALE", 2010, "A", "B", 1, "1/10")], { ecFrom: new Date().getFullYear() - 12 });
    expect(codes(c)).toEqual(["EC_GAP"]);
  });

  it("transliteration variants are one person", () => {
    const t = analyseTitle(kase([deed("SALE", 1995, "A", "Lakshmi R", 1, "1/95"), deed("SALE", 2015, "Laxmi R", "D", 1, "2/15")]));
    expect(t.flags.map((f) => f.code)).toEqual(["NAME_VARIANT"]);
  });

  it("same name with a different father is not merged (no false clean chain)", () => {
    const t = analyseTitle(kase([deed("SALE", 1995, "A", "Murugan S/o Kandasamy", 1, "1/95"), deed("SALE", 2015, "Murugan S/o Palani", "D", 1, "2/15")]));
    expect(t.flags.map((f) => f.code)).toContain("CHAIN_BREAK");
  });

  it("demo scenarios keep their scores", () => {
    expect(["s1", "s2", "s3"].map((id) => runAudit(getScenario(id)!).score)).toEqual([18, 54, 94]);
  });

  it("a real upload never reports land as checked against a government list", () => {
    const r = runAudit({ ...getScenario("s3")!, demo: false });
    const row = r.statutory.find((s) => s.check === "Government-land lists")!;
    expect(row.source).toBe("not_checked");
    expect(row.status).not.toBe("ok");
    expect(r.verdict).not.toBe("CLEAR_TITLE");
  });
});
