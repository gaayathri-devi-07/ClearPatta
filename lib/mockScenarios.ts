import type { CaseFile, DocLine, Evidence, SourceDoc } from "./types";

/**
 * Demo case files. Names, survey numbers and document numbers are fictional.
 * Each file is raw evidence only: every flag and score is computed by the engine.
 */

interface Row {
  t: string;
  g?: string;
  h?: number;
  x?: [number, number];
  s?: DocLine["style"];
  conf?: number;
  hw?: boolean;
  enh?: { text: string; conf: number };
  gap?: number;
  y?: number;
}

function page(id: string, kind: SourceDoc["kind"], title: string, issuer: string, year: number, rows: Row[]): SourceDoc {
  let y = 50;
  const lines: DocLine[] = rows.map((r, i) => {
    const h = r.h ?? (r.g ? 52 : 30);
    const top = r.y ?? y;
    if (r.y === undefined) y = top + h + (r.gap ?? 10);
    const [x0, x1] = r.x ?? [70, 930];
    return {
      id: `${id}-l${i}`,
      text: r.t,
      gloss: r.g,
      bbox: [top, x0, top + h, x1],
      conf: r.conf ?? 0.93 + ((i * 7) % 6) / 100,
      handwritten: r.hw,
      enhanced: r.enh,
      style: r.s ?? "body",
    };
  });
  return { id, kind, title, issuer, year, lines };
}

const ev = (doc: SourceDoc, i: number): Evidence => ({ docId: doc.id, lineId: `${doc.id}-l${i}` });

/* ------------------------------------------------------------------ */
/* Scenario 1: Temple buffer land + disguised GPA loan trap           */
/* ------------------------------------------------------------------ */

const s1Stamp = page("s1-stamp", "STAMP_PAPER", "Rs.100 Non-Judicial Stamp Paper", "Loan-cum-GPA agreement", 2026, [
  { t: "INDIA NON JUDICIAL", s: "stamp", x: [250, 750], h: 34 },
  { t: "TAMIL NADU   |   ONE HUNDRED RUPEES   |   Rs. 100", s: "small", x: [200, 800] },
  { t: "Sl. No. AB 482913   Sold to: R. Durairaj   Vendor Lic. 14/2019", s: "small", x: [200, 800], gap: 30 },
  { t: "கடன் மற்றும் பொது அதிகார ஒப்பந்தம்", g: "Loan-cum-General Power of Attorney Agreement", s: "header", x: [180, 820] },
  { t: "This agreement is made at Kancheepuram on 04-11-2026 between" },
  { t: "M. Selvi, W/o K. Murugan, Sevilimedu village (Borrower), mobile 9876543210, Aadhaar 4821 7734 9012" },
  { t: "and R. Durairaj, S/o Rajagopal, Gandhi Road, Kancheepuram (Lender).", gap: 18 },
  { t: "கடன் தொகை ரூ.1,50,000/- ரொக்கமாக பெறப்பட்டது", g: "Loan amount Rs. 1,50,000/- received in cash" },
  { t: "வட்டி: மாதம் நூறுக்கு ரூ.3.30, மாதந்தோறும் கூட்டு வட்டி", g: "Interest: Rs. 3.30 per hundred per month, compounded monthly" },
  { t: "Repayment: 12 monthly instalments of Rs. 15,500/- from 05-12-2026.", gap: 18 },
  {
    t: "பிணையாக, கடன் பெறுபவர் கடன் கொடுப்பவரை திரும்பப் பெற முடியாத பொது அதிகார முகவராக நியமிக்கிறார்",
    g: "As security, the Borrower appoints the Lender as her irrevocable General Power of Attorney",
  },
  { t: "for the land in S.No. 42/3B, extent 1.20 acres, Sevilimedu village, with power to sell, mortgage and register." },
  {
    t: "ஒரு தவணை தவறினாலும், கடன் கொடுப்பவர் மேற்படி நிலத்தை அறிவிப்பின்றி விற்கலாம்",
    g: "On failure of even one instalment, the Lender may sell the said land without notice",
    gap: 30,
  },
  { t: "Witnesses: 1. K. Palani   2. S. Kumar", s: "small" },
  { t: "Left thumb impression of Borrower", s: "small", x: [70, 420], y: 880, h: 60 },
  { t: "S.No. 42/3B", hw: true, conf: 0.71, enh: { text: "S.No. 42/3B (Sevilimedu)", conf: 0.96 }, s: "small", x: [800, 965], y: 600, h: 40 },
]);

const s1Patta = page("s1-patta", "PATTA", "Patta / Chitta Extract", "Revenue Department, Govt. of Tamil Nadu", 2013, [
  { t: "GOVERNMENT OF TAMIL NADU", s: "title", x: [200, 800] },
  { t: "Revenue Department  |  Patta / Chitta Extract", s: "small", x: [200, 800], gap: 24 },
  { t: "District: Kancheepuram    Taluk: Kancheepuram    Village: Sevilimedu" },
  { t: "Patta No.: 2217", s: "header", gap: 20 },
  { t: "S.No.   Sub-div   Nanjai (Ha)   Punjai (Ha)   Assessment", s: "table" },
  { t: "42      3B        --            0.48.56       Rs. 4.20", s: "table", gap: 20 },
  { t: "Owner: Selvi M  (W/o K. Murugan)" },
  { t: "Total extent: 0.48.56 Ha (1.20 acres)   Land type: Punjai" },
  { t: "Last updated: 14-03-2013   Ref: Mutation No. 118/2013", gap: 40 },
  { t: "Computer-generated extract. Verify online at the state e-services portal.", s: "small" },
]);

const s1Ec = page("s1-ec", "EC", "Encumbrance Certificate (30-year)", "Registration Department, SRO Kancheepuram", 2026, [
  { t: "ENCUMBRANCE CERTIFICATE  (Form 15)", s: "title", x: [150, 850] },
  { t: "SRO Kancheepuram   Period: 01-01-1996 to 30-11-2026", s: "small", x: [150, 850] },
  { t: "Property: S.No. 42/3B, Sevilimedu village, 1.20 acres", gap: 22 },
  { t: "Sl  Date        Nature           Executant      Claimant     Doc No.", s: "table" },
  { t: "1   12-06-1996  Sale             A. Govindan    K. Murugan   1182/1996", s: "table" },
  { t: "2   21-09-2012  Gift Settlement  K. Murugan     M. Selvi     2210/2012", s: "table", gap: 24 },
  { t: "No other encumbrance found for the period searched.", s: "small" },
]);

const scenario1: CaseFile = {
  id: "s1",
  demo: true,
  title: "Temple Buffer Land + Disguised GPA Loan Trap",
  state: "TN",
  district: "Kancheepuram",
  taluk: "Kancheepuram",
  village: "Sevilimedu",
  survey: "42/3B",
  ulpin: "TN0328SVM42003B",
  parcel: { polygon: [[-40, -30.35], [40, -30.35], [42, 30.35], [-38, 30.35]] },
  docs: [s1Stamp, s1Patta, s1Ec],
  deeds: [
    { id: "s1-d1", type: "SALE", year: 1996, from: ["A. Govindan"], to: ["K. Murugan"], extentAcres: 1.2, survey: "42/3B", registered: true, docNo: "1182/1996", evidence: [ev(s1Ec, 4)] },
    { id: "s1-d2", type: "GIFT", year: 2012, from: ["K. Murugan"], to: ["M. Selvi"], extentAcres: 1.2, survey: "42/3B", registered: true, docNo: "2210/2012", evidence: [ev(s1Ec, 5)] },
    { id: "s1-d3", type: "GPA", year: 2026, from: ["M. Selvi"], to: ["R. Durairaj"], extentAcres: 1.2, survey: "42/3B", registered: false, docNo: "Stamp AB 482913", evidence: [ev(s1Stamp, 10)] },
  ],
  heirs: [],
  patta: { pattaNo: "2217", holders: ["Selvi M"], survey: "42/3B", extentAcres: 1.2, classification: "PRIVATE_PATTA", updatedYear: 2013, evidence: [ev(s1Patta, 6)] },
  transactionDeedId: "s1-d3",
};

/* ------------------------------------------------------------------ */
/* Scenario 2: Unpartitioned ancestral land + mutation gap            */
/* ------------------------------------------------------------------ */

const s2Draft = page("s2-draft", "DRAFT_DEED", "Draft Sale Deed (unregistered)", "Prepared for SRO Chengalpattu", 2026, [
  { t: "DRAFT SALE DEED", s: "title", x: [250, 750] },
  { t: "கிரயப் பத்திரம் (வரைவு)", g: "Sale deed (draft) - prepared 02-12-2026, not yet registered", s: "small", x: [200, 800], gap: 24 },
  { t: "Vendor: K. Subramaniyan, S/o late K. Kandasamy, Kolapakkam" },
  { t: "Purchaser: A. Farook, S/o Abdul Rahim, Tambaram" },
  { t: "Recital: Vendor is absolute owner by inheritance and oral family partition of 2019." },
  { t: "Sale consideration: Rs. 48,00,000/-", gap: 20 },
  { t: "SCHEDULE: S.No. 77/1, Kolapakkam village, extent 2.00 acres (entire)", s: "header" },
  { t: "North: Land of Ramaswamy" },
  { t: "South: Panchayat Road" },
  { t: "East: S.No. 77/2, Muniandi" },
  { t: "West: Irrigation channel", gap: 30 },
  { t: "Signature of Vendor ____________      Witnesses: 1. ______  2. ______", s: "small" },
]);

const s2Mother = page("s2-mother", "MOTHER_DEED", "1996 Mother Deed", "SRO Chengalpattu, Doc. 3341/1996", 1996, [
  { t: "SALE DEED", s: "title", x: [300, 700] },
  { t: "Doc. No. 3341/1996   SRO Chengalpattu   Registered 18-07-1996", s: "small", x: [180, 820], gap: 24 },
  { t: "Vendor: P. Natesan, S/o Perumal, Kolapakkam" },
  { t: "Purchaser: K. Kandasamy, S/o Karuppan, Kolapakkam" },
  { t: "Consideration: Rs. 85,000/- paid in full", gap: 20 },
  { t: "SCHEDULE: S.No. 77/1, Kolapakkam village, extent 2.00 acres", s: "header" },
  { t: "North: Land of Ramasamy" },
  { t: "South: Panchayat road" },
  { t: "East: S.No. 77/2, Muniyandi" },
  { t: "West: Irrigation channel", gap: 30 },
  { t: "Witness: K. Subramanian, S/o K. Kandasamy", s: "small" },
]);

const s2Heir = page("s2-heir", "LEGAL_HEIR", "Legal Heir Certificate", "Tahsildar, Chengalpattu", 2016, [
  { t: "LEGAL HEIR CERTIFICATE", s: "title", x: [220, 780] },
  { t: "Office of the Tahsildar, Chengalpattu   No. LHC/4471/2016", s: "small", x: [180, 820], gap: 24 },
  { t: "Deceased: K. Kandasamy, S/o Karuppan, died 02-11-2015" },
  { t: "Wife K. Pappathi predeceased (2009)." },
  { t: "Legal heirs: 1. K. Subramanian (son)", gap: 4 },
  { t: "2. K. Meenakshi (daughter)", x: [190, 930], gap: 4 },
  { t: "3. K. Kavitha (daughter)", x: [190, 930] },
]);

const s2Patta = page("s2-patta", "PATTA", "Patta No. 1184", "Revenue Department, Govt. of Tamil Nadu", 2009, [
  { t: "GOVERNMENT OF TAMIL NADU", s: "title", x: [200, 800] },
  { t: "Revenue Department  |  Patta / Chitta Extract", s: "small", x: [200, 800], gap: 24 },
  { t: "District: Chengalpattu    Taluk: Chengalpattu    Village: Kolapakkam" },
  { t: "Patta No.: 1184", s: "header", gap: 20 },
  { t: "S.No.   Sub-div   Nanjai (Ha)   Punjai (Ha)   Assessment", s: "table" },
  { t: "77      1         --            0.80.94       Rs. 7.10", s: "table", gap: 20 },
  { t: "Owner: Kandasamy K  (S/o Karuppan)" },
  { t: "Total extent: 0.80.94 Ha (2.00 acres)   Land type: Punjai" },
  { t: "Last updated: 11-08-2009" },
]);

const s2Ec = page("s2-ec", "EC", "Encumbrance Certificate (30-year)", "Registration Department, SRO Chengalpattu", 2026, [
  { t: "ENCUMBRANCE CERTIFICATE  (Form 15)", s: "title", x: [150, 850] },
  { t: "SRO Chengalpattu   Period: 01-01-1996 to 30-11-2026", s: "small", x: [150, 850] },
  { t: "Property: S.No. 77/1, Kolapakkam village", gap: 22 },
  { t: "Sl  Date        Nature              Executant      Claimant      Doc No.", s: "table" },
  { t: "1   18-07-1996  Sale                P. Natesan     K. Kandasamy  3341/1996", s: "table" },
  { t: "2   09-03-2021  Sale (0.35 ac part) K. Meenakshi   S. Ravi       1027/2021", s: "table", gap: 24 },
  { t: "No release deed, partition deed or other encumbrance for the period searched.", s: "small" },
]);

const scenario2: CaseFile = {
  id: "s2",
  demo: true,
  title: "Unpartitioned Ancestral Land & Mutation Gap",
  state: "TN",
  district: "Chengalpattu",
  taluk: "Chengalpattu",
  village: "Kolapakkam",
  survey: "77/1",
  ulpin: "TN0412KLP077001",
  parcel: { polygon: [[-50, -40.47], [50, -40.47], [47, 40.47], [-53, 40.47]] },
  docs: [s2Draft, s2Mother, s2Heir, s2Patta, s2Ec],
  deeds: [
    {
      id: "s2-m",
      type: "SALE",
      year: 1996,
      from: ["P. Natesan"],
      to: ["K. Kandasamy"],
      extentAcres: 2,
      survey: "77/1",
      registered: true,
      docNo: "3341/1996",
      boundaries: { N: "Land of Ramasamy", S: "Panchayat road", E: "S.No. 77/2, Muniyandi", W: "Irrigation channel" },
      evidence: [ev(s2Mother, 5)],
    },
    { id: "s2-s", type: "SALE", year: 2021, from: ["K. Meenakshi"], to: ["S. Ravi"], extentAcres: 0.35, survey: "77/1", registered: true, docNo: "1027/2021", evidence: [ev(s2Ec, 5)] },
    {
      id: "s2-draft",
      type: "DRAFT_SALE",
      year: 2026,
      from: ["K. Subramaniyan"],
      to: ["A. Farook"],
      extentAcres: 2,
      survey: "77/1",
      registered: false,
      docNo: "Draft 02-12-2026",
      boundaries: { N: "Land of Ramaswamy", S: "Panchayat Road", E: "S.No. 77/2, Muniandi", W: "Irrigation channel" },
      evidence: [ev(s2Draft, 2), ev(s2Draft, 6)],
    },
  ],
  heirs: [{ deceased: "K. Kandasamy", year: 2015, heirs: ["K. Subramanian", "K. Meenakshi", "K. Kavitha"], evidence: [ev(s2Heir, 4), ev(s2Heir, 5), ev(s2Heir, 6)] }],
  patta: { pattaNo: "1184", holders: ["Kandasamy K"], survey: "77/1", extentAcres: 2, classification: "PRIVATE_PATTA", updatedYear: 2009, evidence: [ev(s2Patta, 6), ev(s2Patta, 8)] },
  transactionDeedId: "s2-draft",
};

/* ------------------------------------------------------------------ */
/* Scenario 3: Verified 30-year clean title chain                     */
/* ------------------------------------------------------------------ */

const B3 = { N: "S.No. 108/1, Govindaraj", S: "Cart track", E: "S.No. 109, Poongavanam", W: "Land of Thangavel" };

const s3Mother = page("s3-mother", "MOTHER_DEED", "1998 Mother Deed", "SRO Sriperumbudur, Doc. 2876/1998", 1998, [
  { t: "SALE DEED", s: "title", x: [300, 700] },
  { t: "Doc. No. 2876/1998   SRO Sriperumbudur   Registered 04-02-1998", s: "small", x: [180, 820], gap: 24 },
  { t: "Vendor: S. Arumugam, S/o Sengodan, Thandalam" },
  { t: "Purchaser: V. Rajendran, S/o Venkatesan, Thandalam" },
  { t: "Consideration: Rs. 1,10,000/- paid in full", gap: 20 },
  { t: "SCHEDULE: S.No. 108/2A, Thandalam village, extent 0.85 acres", s: "header" },
  { t: `North: ${B3.N}` },
  { t: `South: ${B3.S}` },
  { t: `East: ${B3.E}` },
  { t: `West: ${B3.W}` },
]);

const s3Sale = page("s3-sale", "SALE_DEED", "2014 Registered Sale Deed", "SRO Sriperumbudur, Doc. 5512/2014", 2014, [
  { t: "SALE DEED", s: "title", x: [300, 700] },
  { t: "Doc. No. 5512/2014   SRO Sriperumbudur   Registered 19-06-2014", s: "small", x: [180, 820], gap: 24 },
  { t: "Vendor: V. Rajendran, S/o Venkatesan, Thandalam" },
  { t: "Purchaser: R. Lakshmi, D/o Rajendran, Sriperumbudur" },
  { t: "Consideration: Rs. 21,00,000/- paid by bank transfer", gap: 20 },
  { t: "SCHEDULE: S.No. 108/2A, Thandalam village, extent 0.85 acres", s: "header" },
  { t: `North: ${B3.N}` },
  { t: `South: ${B3.S}` },
  { t: `East: ${B3.E}` },
  { t: `West: ${B3.W}` },
]);

const s3Patta = page("s3-patta", "PATTA", "Patta / Chitta  S.No. 108/2A", "Revenue Department, Govt. of Tamil Nadu", 2015, [
  { t: "GOVERNMENT OF TAMIL NADU", s: "title", x: [200, 800] },
  { t: "Revenue Department  |  Patta / Chitta Extract", s: "small", x: [200, 800], gap: 24 },
  { t: "District: Kancheepuram    Taluk: Sriperumbudur    Village: Thandalam" },
  { t: "Patta No.: 3092", s: "header", gap: 20 },
  { t: "S.No.   Sub-div   Nanjai (Ha)   Punjai (Ha)   Assessment", s: "table" },
  { t: "108     2A        --            0.34.40       Rs. 3.05", s: "table", gap: 20 },
  { t: "Owner: Laxmi R  (D/o Rajendran)" },
  { t: "Total extent: 0.34.40 Ha (0.85 acres)   Land type: Punjai" },
  { t: "Last updated: 02-01-2015   Ref: Mutation No. 31/2015" },
]);

const s3Fmb = page("s3-fmb", "FMB", "FMB Sketch  S.No. 108/2A", "Survey & Settlement Dept.", 2015, [
  { t: "FIELD MEASUREMENT BOOK SKETCH", s: "title", x: [150, 850] },
  { t: "S.No. 108/2A   Thandalam   Scale 1:2000", s: "small", x: [200, 800], gap: 24 },
  { t: "A-B  62.0 m     B-C  57.5 m", s: "table" },
  { t: "C-D  58.0 m     D-A  57.3 m", s: "table" },
  { t: "Area: 0.3440 Ha (0.85 acres)", gap: 20 },
  { t: "Survey stones at A, B, C, D intact as per 2015 re-survey", s: "small" },
]);

const s3Ec = page("s3-ec", "EC", "Nil-Encumbrance EC (30-year)", "Registration Department, SRO Sriperumbudur", 2026, [
  { t: "ENCUMBRANCE CERTIFICATE  (Form 15)", s: "title", x: [150, 850] },
  { t: "SRO Sriperumbudur   Period: 01-01-1996 to 30-11-2026", s: "small", x: [150, 850] },
  { t: "Property: S.No. 108/2A, Thandalam village, 0.85 acres", gap: 22 },
  { t: "Sl  Date        Nature   Executant      Claimant      Doc No.", s: "table" },
  { t: "1   04-02-1998  Sale     S. Arumugam    V. Rajendran  2876/1998", s: "table" },
  { t: "2   19-06-2014  Sale     V. Rajendran   R. Lakshmi    5512/2014", s: "table", gap: 24 },
  { t: "NIL ENCUMBRANCE: no mortgage, lease, attachment or court order.", s: "small" },
]);

const scenario3: CaseFile = {
  id: "s3",
  demo: true,
  title: "Verified 30-Year Clean Title Chain",
  state: "TN",
  district: "Kancheepuram",
  taluk: "Sriperumbudur",
  village: "Thandalam",
  survey: "108/2A",
  ulpin: "TN0331TDL10802A",
  parcel: { polygon: [[-30, -28.67], [32, -28.67], [28, 28.67], [-30, 28.67]] },
  docs: [s3Mother, s3Sale, s3Patta, s3Fmb, s3Ec],
  deeds: [
    { id: "s3-m", type: "SALE", year: 1998, from: ["S. Arumugam"], to: ["V. Rajendran"], extentAcres: 0.85, survey: "108/2A", registered: true, docNo: "2876/1998", boundaries: B3, evidence: [ev(s3Mother, 5)] },
    { id: "s3-s", type: "SALE", year: 2014, from: ["V. Rajendran"], to: ["R. Lakshmi"], extentAcres: 0.85, survey: "108/2A", registered: true, docNo: "5512/2014", boundaries: B3, evidence: [ev(s3Sale, 5)] },
  ],
  heirs: [],
  patta: { pattaNo: "3092", holders: ["Laxmi R"], survey: "108/2A", extentAcres: 0.85, classification: "PRIVATE_PATTA", updatedYear: 2015, evidence: [ev(s3Patta, 6)] },
  transactionDeedId: "s3-s",
};

export const SCENARIOS: CaseFile[] = [scenario1, scenario2, scenario3];

export const SCENARIO_PILLS: { id: string; label: string; short: string; tone: "critical" | "warn" | "clear" }[] = [
  { id: "s1", label: "Trap #1: GPA Loan + Temple Land", short: "Loan + temple land", tone: "critical" },
  { id: "s2", label: "Trap #2: Co-Heir + Mutation Gap", short: "Co-heir gap", tone: "warn" },
  { id: "s3", label: "Verified #3: Clean 30-Yr Title", short: "Clean title", tone: "clear" },
];

export function getScenario(id: string): CaseFile | undefined {
  return SCENARIOS.find((s) => s.id === id);
}
