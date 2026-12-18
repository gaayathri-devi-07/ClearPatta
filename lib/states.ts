import type { StateCode } from "./types";

export interface OfficialCheck {
  id: string;
  record: string;
  portal: string;
  url: string;
  /** Where to click on the portal: its forms are behind a CAPTCHA, so the user fills them in. */
  steps: string;
  compare: string;
}

/**
 * Official records to confirm per state. The portals have no public API and use a CAPTCHA,
 * so ClearPatta sends the user there with the details to enter and asks what the portal shows.
 * shortcut: TN and AP only; add a state by adding its records here.
 */
export const OFFICIAL_CHECKS: Partial<Record<StateCode, OfficialCheck[]>> = {
  TN: [
    {
      id: "tn-govt-land",
      record: "Government or private land",
      portal: "TN e-Services (Survey and Settlement)",
      url: "https://eservices.tn.gov.in/",
      steps: "Citizen Services, then Verify Government/Private Land",
      compare: "The portal must say Private land for this survey number.",
    },
    {
      id: "tn-patta",
      record: "Patta / Chitta",
      portal: "TN e-Services",
      url: "https://eservices.tn.gov.in/",
      steps: "Citizen Services, then Verify Patta / Chitta",
      compare: "Owner name and extent must match the seller and the deed.",
    },
    {
      id: "tn-aregister",
      record: "A-Register extract",
      portal: "TN e-Services",
      url: "https://eservices.tn.gov.in/",
      steps: "Citizen Services, then View A-Register Extract",
      compare: "Land class must not be Poramboke, temple (Devadayam / Inam) or tank (Eri).",
    },
    {
      id: "tn-fmb",
      record: "FMB sketch",
      portal: "TN e-Services",
      url: "https://eservices.tn.gov.in/",
      steps: "Citizen Services, then FMB Sketch",
      compare: "Neighbouring survey numbers must match the boundaries in the deed.",
    },
    {
      id: "tn-ec",
      record: "Encumbrance Certificate (30 years)",
      portal: "TNREGINET",
      url: "https://tnreginet.gov.in/portal/",
      steps: "Encumbrance Certificate, then Search / View EC, for 30 years to today",
      compare: "Every sale must chain from one owner to the next, with no second sale by the same person.",
    },
  ],
  AP: [
    {
      id: "ap-adangal",
      record: "Adangal and 1-B",
      portal: "Meebhoomi",
      url: "https://meebhoomi.ap.gov.in/",
      steps: "Adangal, then ROR 1-B, by survey number",
      compare: "Pattadar name, extent and land class must match; not Government, assigned or endowment land.",
    },
    {
      id: "ap-22a",
      record: "Prohibited property (22A) list",
      portal: "IGRS Andhra Pradesh",
      url: "https://registration.ap.gov.in/",
      steps: "Prohibited Properties search, by district, village and survey number",
      compare: "The survey number must not be on the 22A list.",
    },
    {
      id: "ap-fmb",
      record: "FMB sketch",
      portal: "Meebhoomi",
      url: "https://meebhoomi.ap.gov.in/",
      steps: "FMB, by survey number",
      compare: "Neighbouring survey numbers must match the boundaries in the deed.",
    },
    {
      id: "ap-ec",
      record: "Encumbrance Certificate (30 years)",
      portal: "IGRS Andhra Pradesh",
      url: "https://registration.ap.gov.in/",
      steps: "Encumbrance Search, for 30 years to today",
      compare: "Every sale must chain from one owner to the next, with no second sale by the same person.",
    },
  ],
};
