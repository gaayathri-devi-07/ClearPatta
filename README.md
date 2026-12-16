# ClearPatta

Vernacular land-title and predatory-loan auditor. A buyer or borrower photographs their Patta, EC, deeds or stamp-paper loan agreement; five agents read them, rebuild 30 years of ownership, check restricted-land registries and interest law, and explain the result aloud in Tamil, Telugu, Kannada or Hindi.

## Run it

```powershell
npm install
npm run dev
```

Open http://localhost:3000. The story landing page is at `/`; the auditor is at `/audit` (`/audit?s=s1`, `s2`, `s3` open the three seeded cases).

It works with no API key and no internet:

- The three demo cases run through the deterministic engine on the server, or in the browser if the server is unreachable.
- Uploaded photos are read on the device with Tesseract (English and Tamil). The OCR model files are copied into `public/ocr` by `npm install`.
- Pasted text (for example a loan agreement) is audited directly.

Optional: copy `.env.example` to `.env.local` and set `GEMINI_API_KEY` to read handwritten and Indic documents with Gemini (structured JSON output, with a second pass over contrast-enhanced crops for weak fields). The key stays on the server.

Voice counselor: set `SARVAM_API_KEY` (Sarvam Bulbul v3, built for Indian languages) or `ELEVENLABS_API_KEY` for natural Tamil, Telugu, Kannada and Hindi audio from `/api/tts`. Without either, the browser's own voice for that language is used (Edge has all four), else the English translation is read aloud and the page says so.

Other commands:

```powershell
npm test
```

```powershell
npm run typecheck
```

```powershell
npm run build; npm start
```

## The three cases

| Case | Score | What the engine finds |
| --- | --- | --- |
| S1: Selvi's Rs.1.5 lakh stamp-paper loan | 18, do not sign | Hidden irrevocable GPA with sale on one missed instalment (Suraj Lamp, 2011); Rs.3.30 per hundred per month compounded is about 48% a year against TN's 12% cap; Survey 42/3B overlaps HR&CE temple land (38%) and a waterbody buffer (22%). The handwritten survey number is read at 71% confidence and re-read from an enhanced crop. |
| S2: Farook's ancestral-land purchase | 54, verify before paying | Seller "K. Subramaniyan" fuzzy-matched to heir "K. Subramanian"; two co-heir release deeds missing; 2.35 ac being conveyed from a 2.00 ac parent; Patta 1184 still in the late father's name (2019 partition never mutated). |
| S3: Arun's clean plot | 94, clear | 1998 to 2014 chain intact, boundaries unchanged, Patta mutated, nil encumbrance. Advises a field check. |

The scores are computed from the evidence each time, not stored. `tests/engine.test.ts` pins them.

## How it works

```
photo / PDF / text
  -> 1 Vision & vernacular OCR      hash (SHA-256), mask Aadhaar and phone numbers, re-read fields under 80% confidence
  -> 2 Entity & clause extraction   parties, survey numbers, extents, loan terms, GPA and default triggers
  -> 3 Title graph & lineage        fuzzy name resolution (Jaro-Winkler + transliteration folds), acreage ledger replay
  -> 4 Statutory cross-check        restricted-land registry, Money-Lenders Act caps, disguised-sale doctrine
  -> 5 Vernacular voice counselor   verdict and checklist in ta / te / kn / hi
  -> score = 100 x product of (1 - weight) per flag; any critical flag blocks
```

- `lib/engine/`: deterministic rules (fuzzy matching, title replay, statutory checks, PII masking, SHA-256, voice scripts). Runs on server and client.
- `lib/agents/orchestrator.ts`: the five-agent pipeline, telemetry and scoring.
- `lib/gemini.ts`: optional Gemini extraction, validated with zod before the engine sees it.
- `app/api/audit/route.ts`: the API.
- `components/SpatialTitle3D.tsx`: FMB parcel with encroachment and area-inflation volumes, and the exploded deed stack with failing links in red.
- `components/landing/`: the scroll story (the old way's nine office visits against four minutes on a phone).

## Security

- Documents are processed in memory and never written to disk or logged. Each file is identified by its SHA-256 hash.
- Aadhaar and mobile numbers are masked before any text is shown, stored in state or spoken.
- Uploads are checked by magic bytes (JPEG, PNG, WebP, PDF), capped at 8 MB a file, 6 files and 40 MB a request.
- Same-origin check on POST, per-IP rate limits (120 scenario runs a minute, 10 uploads per 10 minutes).
- Strict Content-Security-Policy (`default-src 'self'`, no third-party scripts, `frame-ancestors 'none'`), HSTS, nosniff, COOP, `no-store` on API responses. The microphone is disabled; the camera is limited to this origin.
- Model output is schema-checked and clamped; the engine, not the model, decides the verdict.

## Limits to state plainly

- The restricted-land registry is seeded for the demo villages. Production needs the state GIS layers (TN: HR&CE, PWD tanks, Poramboke).
- Interest caps are one configurable rate per state.
- An uploaded parcel without FMB coordinates is drawn as a square of the deed extent.
- On-device OCR reads text and loan terms; it does not parse EC tables into a deed chain. Gemini mode does.
- Cost and time figures on the landing page are illustrative Tamil Nadu estimates.
- This is decision support, not a legal opinion.

## Pitch plan

**Problem (30 s).** Two thirds of pending civil cases in India are land disputes. A clean-looking Patta proves nothing on its own: the risk sits in a missing release deed from 2009, a survey number that overlaps temple land, or a clause on page 3 of a stamp-paper loan. Checking means nine office visits over three weeks, or a lawyer's report at Rs.8,500 to Rs.14,000.

**Demo (3 min).** Scroll the landing page once (the old way, then the phone). Open the auditor:

1. S1: point at the dashed box on the handwritten survey number (self-correction), the GPA clause, the red temple and waterbody volumes in 3D. Play the Tamil explanation.
2. S2: open the lineage graph; the red dashed edges are the missing co-heir releases. Show the amber 2.35 ac outline against the 2.00 ac parent. Diff tab: the reconciliation table.
3. S3: 94, clear. The engine says yes when it should.
4. Paste the sample loan text into Scan and audit it live.

**Why it wins (vs. Incumbents button).** Landeed fetches records; LegiScore and LegalByte score or summarise them; DocXplor searches them. None reconstructs the title from a phone photo, reads stamp-paper loans, or explains the result in the borrower's language.

**Scale.** Every state has the same three records (RoR, EC, cadastral map) under different names: 7/12 in Maharashtra, Pahani in Karnataka and Telangana, Jamabandi in Punjab. ULPIN gives a national parcel ID; Bhashini adds the remaining languages. A new state is a registry and a rule table, not a new model.

**Revenue.** Free loan red-flag scan; Rs.299 to Rs.499 full 30-year audit; per-call API for NBFCs, housing-finance lenders and registration agents doing pre-sanction checks.

**Judge questions.**

- *What if OCR is wrong?* Fields under 80% confidence are re-read from an enhanced crop and stay marked on the page; every flag points to the line it came from.
- *Is the AI deciding?* No. The model only extracts; deterministic rules with statute citations produce the score, and the same input always gives the same score.
- *Privacy?* Nothing is stored; IDs are masked; it runs offline on the phone.
- *Legal liability?* It is decision support that tells the user exactly which document to fetch and which officer to ask. It ends with a field-verification checklist, not a guarantee.
