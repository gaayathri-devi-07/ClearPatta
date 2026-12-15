import type { BoundaryRow, CaseFile, Deed, Evidence, Flag, GraphEdge, GraphNode } from "../types";
import { jaroWinkler, nameSimilarity, NAME_MATCH_THRESHOLD, textSimilarity } from "./fuzzy";

const EPS = 0.005;
const spelling = (n: string) =>
  n
    .toLowerCase()
    .replace(/[^a-z\s]/g, " ")
    .split(/\s+/)
    .filter((p) => p.length > 1)
    .sort()
    .join(" ");

/** Resolves spelling variants to one canonical person id. */
class PersonIndex {
  nodes = new Map<string, GraphNode>();
  variants: { a: string; b: string; score: number }[] = [];

  resolve(name: string, year: number, role: GraphNode["role"]): GraphNode {
    for (const n of this.nodes.values()) {
      if (nameSimilarity(n.label, name) >= NAME_MATCH_THRESHOLD) {
        if (!n.aliases.includes(name)) {
          n.aliases.push(name);
          // Word order and punctuation are not variants; a different spelling is.
          const a = spelling(n.label);
          const b = spelling(name);
          if (a !== b) this.variants.push({ a: n.label, b: name, score: jaroWinkler(a, b) });
        }
        return n;
      }
    }
    const n: GraphNode = { id: `p${this.nodes.size}`, label: name, aliases: [name], role, holdingAcres: 0, year };
    this.nodes.set(n.id, n);
    return n;
  }
}

export interface TitleAnalysis {
  flags: Flag[];
  nodes: GraphNode[];
  edges: GraphEdge[];
  holdersNow: Map<string, number>;
  boundaries: BoundaryRow[];
  motherExtent: number;
  soldOutOfParent: number;
}

const EDGE_TYPE: Record<Deed["type"], GraphEdge["type"]> = {
  SALE: "SOLD_TO",
  GIFT: "GIFTED_TO",
  INHERITANCE: "INHERITED_BY",
  RELEASE: "RELEASED_TO",
  PARTITION_UNREGISTERED: "INHERITED_BY",
  GPA: "GPA_GRANTED",
  DRAFT_SALE: "DRAFT_SALE",
};

/**
 * Title-Graph & Lineage agent.
 * Replays every deed in date order as a ledger of who holds how many acres, then checks the
 * pending transaction against that ledger.
 */
export function analyseTitle(c: CaseFile): TitleAnalysis {
  const flags: Flag[] = [];
  const idx = new PersonIndex();
  const edges: GraphEdge[] = [];
  const hold = new Map<string, number>();
  const add = (id: string, acres: number) => hold.set(id, Math.max(0, (hold.get(id) ?? 0) + acres));
  const tx = c.deeds.find((d) => d.id === c.transactionDeedId);

  // Inheritance events become deeds so they replay in order with everything else.
  const events: Deed[] = [
    ...c.deeds,
    ...c.heirs.map<Deed>((h, i) => ({
      id: `heir${i}`,
      type: "INHERITANCE",
      year: h.year,
      from: [h.deceased],
      to: h.heirs,
      extentAcres: 0,
      survey: c.survey,
      registered: true,
      evidence: h.evidence,
    })),
  ].sort((a, b) => a.year - b.year || (a.type === "DRAFT_SALE" ? 1 : 0) - (b.type === "DRAFT_SALE" ? 1 : 0));

  const mother = events.find((d) => d.registered && (d.type === "SALE" || d.type === "GIFT"));
  const motherExtent = mother?.extentAcres ?? c.patta?.extentAcres ?? 0;
  const sales: { extent: number; to: string[] }[] = [];
  let txSellers: string[] = [];
  let first = true;

  for (const d of events) {
    const from = d.from.map((n) => idx.resolve(n, d.year, "seller"));
    const to = d.to.map((n) =>
      idx.resolve(n, d.year, d.type === "GPA" ? "lender" : d.type === "INHERITANCE" ? "heir" : d.type === "DRAFT_SALE" ? "buyer" : "owner"),
    );
    let broken = false;

    if (first && d === mother) {
      // Mother deed: the grantor is the root of the 30-year window.
      for (const f of from) add(f.id, d.extentAcres / from.length);
      first = false;
    }

    const held = from.reduce((s, f) => s + (hold.get(f.id) ?? 0), 0);

    if (d.type === "INHERITANCE") {
      const share = held / Math.max(to.length, 1);
      for (const f of from) hold.set(f.id, 0);
      for (const t of to) add(t.id, share);
    } else if (d.type === "SALE" || d.type === "GIFT" || d.type === "RELEASE") {
      if (held + EPS < d.extentAcres && d.type !== "RELEASE") {
        broken = true;
        flags.push({
          id: `chain-${d.id}`,
          code: "CHAIN_BREAK",
          severity: "critical",
          agent: "graph",
          title: `Chain break: ${d.from.join(", ")} held ${held.toFixed(2)} ac but conveyed ${d.extentAcres.toFixed(2)} ac`,
          detail: `No registered link gives ${d.from.join(", ")} title to the extent conveyed in ${d.docNo ?? d.id} (${d.year}).`,
          rule: "Transfer of Property Act 1882, s.7 and s.8: a person can transfer only the interest they hold.",
          evidence: d.evidence ?? [],
          inspect3D: "stack",
          params: { seller: d.from.join(", "), year: d.year },
        });
      }
      const moved = d.type === "RELEASE" ? held : Math.min(held, d.extentAcres);
      for (const f of from) add(f.id, -moved * ((hold.get(f.id) ?? 0) / Math.max(held, EPS)));
      for (const t of to) add(t.id, moved / to.length);
      if (d !== mother && d.type === "SALE") sales.push({ extent: d.extentAcres, to: to.map((t) => t.id) });
    } else if (d.type === "DRAFT_SALE" && tx) {
      txSellers = from.map((f) => f.id);
      const coHolders = [...hold.entries()].filter(([id, a]) => a > EPS && !from.some((f) => f.id === id));
      if (held + EPS < d.extentAcres) {
        broken = true;
        const heirIds = new Set(c.heirs.flatMap((h) => h.heirs.map((n) => idx.resolve(n, h.year, "heir").id)));
        const coHeirs = coHolders.filter(([id]) => heirIds.has(id)).map(([id]) => idx.nodes.get(id)!.label);
        if (held < EPS) {
          flags.push({
            id: `chain-${d.id}`,
            code: "CHAIN_BREAK",
            severity: "critical",
            agent: "graph",
            title: `Chain break: seller ${d.from.join(", ")} has no registered title`,
            detail: `The 30-year record has no deed or inheritance that vests Survey ${c.survey} in ${d.from.join(", ")}.`,
            rule: "Transfer of Property Act 1882, s.7: only an owner can transfer.",
            evidence: d.evidence ?? [],
            inspect3D: "stack",
            params: { seller: d.from.join(", "), survey: c.survey },
          });
        } else if (coHeirs.length) {
          flags.push({
            id: `coheir-${d.id}`,
            code: "MISSING_COHEIR_RELEASE",
            severity: "warn",
            agent: "graph",
            title: `Seller holds ${held.toFixed(2)} ac but is selling ${d.extentAcres.toFixed(2)} ac; ${coHeirs.length} co-heir release deeds missing`,
            detail: `${coHeirs.join(" and ")} inherited undivided shares and have not executed registered Release Deeds in favour of ${d.from.join(", ")}.`,
            rule: "Hindu Succession Act 1956, s.8 and s.19; Registration Act 1908, s.17(1)(b): release of a share must be registered.",
            evidence: [...(d.evidence ?? []), ...c.heirs.flatMap((h) => h.evidence ?? [])],
            inspect3D: "stack",
            params: { seller: d.from.join(", "), heirs: coHeirs.join(", "), count: coHeirs.length, held: held.toFixed(2), selling: d.extentAcres.toFixed(2) },
          });
        }
      }
    }

    for (const f of from)
      for (const t of to)
        edges.push({
          id: `e-${d.id}-${f.id}-${t.id}`,
          source: f.id,
          target: t.id,
          type: EDGE_TYPE[d.type],
          deedId: d.id,
          year: d.year,
          label: `${EDGE_TYPE[d.type].replace("_", " ")} ${d.year}${d.extentAcres ? ` | ${d.extentAcres.toFixed(2)} ac` : ""}${d.registered ? "" : " | unregistered"}`,
          broken: broken || d.type === "GPA",
        });
  }

  // Area inflation: carved-out sub-divisions still held by buyers, plus the pending sale, exceed the parent.
  // A sale whose buyer is now the draft's seller is the same land being resold, so it is not counted twice.
  const soldOutOfParent =
    sales.filter((s) => !s.to.some((id) => txSellers.includes(id)) && s.to.some((id) => (hold.get(id) ?? 0) > EPS)).reduce((a, s) => a + s.extent, 0) +
    (tx?.type === "DRAFT_SALE" ? tx.extentAcres : 0);
  if (motherExtent && soldOutOfParent > motherExtent + EPS) {
    flags.push({
      id: "area-inflation",
      code: "AREA_INFLATION",
      severity: "warn",
      agent: "graph",
      title: `Area inflation: ${soldOutOfParent.toFixed(2)} ac conveyed out of a ${motherExtent.toFixed(2)} ac parent`,
      detail: `Registered sales plus the draft deed total ${soldOutOfParent.toFixed(2)} acres, ${(soldOutOfParent - motherExtent).toFixed(2)} acres more than the Mother Deed extent.`,
      rule: "FMB extent reconciliation; a deed cannot convey more land than the parent survey holds.",
      evidence: [...(mother?.evidence ?? []), ...(tx?.evidence ?? [])],
      inspect3D: "parcel",
      params: { sold: soldOutOfParent.toFixed(2), parent: motherExtent.toFixed(2), excess: (soldOutOfParent - motherExtent).toFixed(2) },
    });
  }

  // Registration-to-mutation gap: revenue record still names someone else.
  if (c.patta) {
    const current = [...hold.entries()].filter(([, a]) => a > EPS).map(([id]) => idx.nodes.get(id)!);
    const pattaIds = new Set(c.patta.holders.map((n) => idx.resolve(n, c.patta!.updatedYear, "owner").id));
    const lastRegistered = Math.max(...c.deeds.filter((d) => d.registered).map((d) => d.year), ...c.heirs.map((h) => h.year));
    const unmatched = current.filter((n) => !pattaIds.has(n.id));
    const stale = [...pattaIds].filter((id) => !current.some((n) => n.id === id));
    if (unmatched.length || stale.length) {
      flags.push({
        id: "mutation-gap",
        code: "MUTATION_GAP",
        severity: "warn",
        agent: "graph",
        title: `Mutation gap: Patta ${c.patta.pattaNo} last updated ${c.patta.updatedYear}, title changed ${lastRegistered}`,
        detail: `Patta still names ${c.patta.holders.join(", ")}. Registered title now rests with ${current.map((n) => n.label).join(", ")}. Until mutation, a second buyer can be shown the old Patta.`,
        rule: "TN Patta Pass Book Act 1983 / state RoR rules: transfer must be mutated in the Record of Rights.",
        evidence: c.patta.evidence ?? [],
        inspect3D: "stack",
        params: { patta: c.patta.pattaNo, pattaYear: c.patta.updatedYear, titleYear: lastRegistered, pattaHolder: c.patta.holders.join(", ") },
      });
    }
  }

  for (const v of idx.variants) {
    flags.push({
      id: `variant-${v.b}`,
      code: "NAME_VARIANT",
      severity: "info",
      agent: "graph",
      title: `Spelling variant matched: "${v.b}" = "${v.a}" (${Math.round(v.score * 100)}%)`,
      detail: "Treated as the same person by transliteration-aware matching. Confirm with an ID document at signing.",
      evidence: [],
      params: { a: v.a, b: v.b },
    });
  }

  // Boundary continuity between the Mother Deed and the pending deed.
  const boundaries: BoundaryRow[] = [];
  if (mother?.boundaries && tx?.boundaries) {
    for (const side of ["N", "S", "E", "W"] as const) {
      const sim = textSimilarity(mother.boundaries[side], tx.boundaries[side]);
      boundaries.push({ side, mother: mother.boundaries[side], draft: tx.boundaries[side], similarity: sim, match: sim >= 0.9 });
    }
    const drift = boundaries.filter((b) => !b.match);
    if (drift.length) {
      flags.push({
        id: "boundary-drift",
        code: "BOUNDARY_DRIFT",
        severity: "warn",
        agent: "graph",
        title: `Boundary drift on ${drift.map((b) => b.side).join(", ")} side${drift.length > 1 ? "s" : ""}`,
        detail: drift.map((b) => `${b.side}: "${b.mother}" became "${b.draft}"`).join("; "),
        rule: "Schedule of property must match the parent deed and FMB sketch.",
        evidence: tx.evidence ?? [],
        inspect3D: "parcel",
        params: { sides: drift.map((b) => b.side).join(", ") },
      });
    }
  }

  for (const [id, a] of hold) idx.nodes.get(id)!.holdingAcres = Math.round(a * 100) / 100;
  return { flags, nodes: [...idx.nodes.values()], edges, holdersNow: hold, boundaries, motherExtent, soldOutOfParent };
}

export function evidenceOf(...e: (Evidence | undefined)[]): Evidence[] {
  return e.filter((x): x is Evidence => !!x);
}
