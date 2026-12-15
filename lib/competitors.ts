export const COMPETITORS = [
  {
    name: "Landeed",
    does: "Retrieves digital records (EC, Patta, 7/12, RTC) across states.",
    gap: "Hands over raw PDFs without a verdict; no check of informal loan papers, co-heir releases or vernacular voice guidance.",
  },
  {
    name: "LegiScore",
    does: "Property credit ratings and title search reports for banks, NBFCs and urban buyers.",
    gap: "English reports built for institutions; village money-lender agreements and non-literate borrowers are out of scope.",
  },
  {
    name: "LegalByte",
    does: "Lawyer-prepared due-diligence reports, roughly Rs.8,500 to Rs.14,000 each.",
    gap: "Slow and manual, locked to a few states, and misses registration-to-mutation gaps.",
  },
  {
    name: "DocXplor",
    does: "Digitises handwritten registers inside government record rooms.",
    gap: "A back-office tool for officials; offers nothing to a citizen at the point of signing.",
  },
];

export const BENCHMARK_ROWS: { feature: string; values: [boolean, boolean, boolean, boolean, boolean] }[] = [
  // order: ClearPatta, Landeed, LegiScore, LegalByte, DocXplor
  { feature: "30-year title-chain graph", values: [true, false, true, true, false] },
  { feature: "Predatory loan / GPA audit", values: [true, false, false, false, false] },
  { feature: "Restricted land (temple, tank, Poramboke)", values: [true, false, true, true, false] },
  { feature: "Registration-to-mutation gap check", values: [true, false, false, false, false] },
  { feature: "Proof highlighted on the original page", values: [true, false, false, false, true] },
  { feature: "Spoken verdict in Tamil, Telugu, Kannada, Hindi", values: [true, false, false, false, false] },
  { feature: "Works offline on a budget phone", values: [true, false, false, false, false] },
  { feature: "Free for small borrowers", values: [true, false, false, false, false] },
];
