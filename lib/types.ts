/** Normalised bounding box: [ymin, xmin, ymax, xmax], each 0-1000 of the page. */
export type BBox = [number, number, number, number];

export type Severity = "critical" | "warn" | "info";
export type Verdict = "CRITICAL_BLOCKER" | "VERIFY_BEFORE_PAYING" | "CLEAR_TITLE";
export type AgentId = "vision" | "entity" | "graph" | "statutory" | "voice";
export type Lang = "ta" | "te" | "kn" | "hi";
export type StateCode = "TN" | "KA" | "MH" | "AP" | "TS" | "UP";

export type DocKind =
  | "STAMP_PAPER"
  | "PATTA"
  | "EC"
  | "MOTHER_DEED"
  | "SALE_DEED"
  | "DRAFT_DEED"
  | "LEGAL_HEIR"
  | "FMB"
  | "UPLOAD";

export interface DocLine {
  id: string;
  text: string;
  /** English gloss for vernacular lines. */
  gloss?: string;
  bbox: BBox;
  conf: number;
  handwritten?: boolean;
  /** Result of the high-contrast ROI re-read, if one exists. */
  enhanced?: { text: string; conf: number };
  style?: "title" | "header" | "body" | "small" | "stamp" | "table";
}

export interface SourceDoc {
  id: string;
  kind: DocKind;
  title: string;
  issuer: string;
  year: number;
  lines: DocLine[];
  /** For uploads: object URL / data URL of the page preview (client only). */
  imageUrl?: string;
  sha256?: string;
}

export type DeedType = "SALE" | "GIFT" | "INHERITANCE" | "RELEASE" | "PARTITION_UNREGISTERED" | "GPA" | "DRAFT_SALE";

export interface Boundaries {
  N: string;
  S: string;
  E: string;
  W: string;
}

export interface Deed {
  id: string;
  type: DeedType;
  year: number;
  from: string[];
  to: string[];
  extentAcres: number;
  survey: string;
  registered: boolean;
  docNo?: string;
  boundaries?: Boundaries;
  evidence?: Evidence[];
}

export interface LegalHeirRecord {
  deceased: string;
  year: number;
  heirs: string[];
  evidence?: Evidence[];
}

export type LandClass =
  | "PRIVATE_PATTA"
  | "POROMBOKE"
  | "ANADEENAM"
  | "HRCE_TEMPLE"
  | "WAKF"
  | "WATERBODY_BUFFER"
  | "FOREST";

export interface PattaRecord {
  pattaNo: string;
  holders: string[];
  survey: string;
  extentAcres: number;
  classification: LandClass;
  updatedYear: number;
  evidence?: Evidence[];
}

export interface RestrictedOverlay {
  kind: LandClass;
  name: string;
  overlapPct: number;
  source: string;
  /** Polygon (metres, parcel-local) of the restricted area intersecting the plot. */
  polygon: [number, number][];
}

export interface Evidence {
  docId: string;
  lineId: string;
}

export interface LoanTerms {
  principal: number | null;
  ratePerMonthPct: number | null;
  compounding: boolean;
  gpaRider: boolean;
  gpaIrrevocable: boolean;
  saleOnDefault: boolean;
  defaultTriggerInstalments: number | null;
  evidence: Record<string, Evidence>;
}

export interface CaseFile {
  id: string;
  title: string;
  state: StateCode;
  district: string;
  taluk: string;
  village: string;
  survey: string;
  ulpin: string;
  parcel: { polygon: [number, number][] };
  docs: SourceDoc[];
  deeds: Deed[];
  heirs: LegalHeirRecord[];
  patta?: PattaRecord;
  /** The pending transaction being audited (draft deed). */
  transactionDeedId?: string;
}

export type FlagCode =
  | "RESTRICTED_LAND"
  | "DISGUISED_GPA_SALE"
  | "USURIOUS_INTEREST"
  | "CHAIN_BREAK"
  | "MISSING_COHEIR_RELEASE"
  | "MUTATION_GAP"
  | "AREA_INFLATION"
  | "BOUNDARY_DRIFT"
  | "NAME_VARIANT"
  | "FIELD_VERIFY";

export interface Flag {
  id: string;
  code: FlagCode;
  severity: Severity;
  agent: AgentId;
  title: string;
  detail: string;
  rule?: string;
  evidence: Evidence[];
  inspect3D?: "parcel" | "stack";
  /** Values used by the voice templates. */
  params: Record<string, string | number>;
}

export interface GraphNode {
  id: string;
  label: string;
  aliases: string[];
  role: "owner" | "heir" | "buyer" | "lender" | "seller";
  holdingAcres: number;
  year: number;
}

export interface GraphEdge {
  id: string;
  source: string;
  target: string;
  type: "SOLD_TO" | "INHERITED_BY" | "GIFTED_TO" | "RELEASED_TO" | "GPA_GRANTED" | "DRAFT_SALE";
  deedId: string;
  year: number;
  label: string;
  broken: boolean;
}

export interface AgentRun {
  id: AgentId;
  name: string;
  ms: number;
  confidence: number;
  notes: string[];
  selfCorrection?: { lineId: string; docId: string; before: number; after: number; text: string };
}

export interface BoundaryRow {
  side: keyof Boundaries;
  mother: string;
  draft: string;
  similarity: number;
  match: boolean;
}

export interface StatutoryRow {
  check: string;
  finding: string;
  rule: string;
  status: Severity | "ok";
}

export interface ChecklistItem {
  id: string;
  text: string;
  flagId?: string;
}

export interface VoiceBrief {
  lang: Lang;
  bcp47: string;
  label: string;
  script: string;
  gloss: string;
}

export interface AuditResult {
  caseId: string;
  title: string;
  survey: string;
  ulpin: string;
  village: string;
  state: StateCode;
  score: number;
  verdict: Verdict;
  flags: Flag[];
  telemetry: AgentRun[];
  loan: LoanTerms | null;
  graph: { nodes: GraphNode[]; edges: GraphEdge[] };
  boundaries: BoundaryRow[];
  statutory: StatutoryRow[];
  checklist: ChecklistItem[];
  voice: VoiceBrief[];
  docs: SourceDoc[];
  deeds: Deed[];
  parcel: {
    polygon: [number, number][];
    computedAcres: number;
    deedAcres: number;
    inflationPolygon?: [number, number][];
    overlays: RestrictedOverlay[];
  };
  engine: "deterministic" | "gemini+deterministic";
  generatedAt: string;
}
