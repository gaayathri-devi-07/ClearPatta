import Link from "next/link";
import { COMPETITORS } from "@/lib/competitors";

const TRAPS = [
  {
    id: "s1",
    score: 18,
    tone: "text-critical",
    name: "Selvi's Rs.1.5 lakh loan",
    body: "The stamp paper hides an irrevocable power of attorney: one missed instalment and the lender can sell her 1.20 acres. Interest works out to 48% a year, and part of Survey 42/3B is temple endowment and lake-buffer land.",
  },
  {
    id: "s2",
    score: 54,
    tone: "text-warn",
    name: "Farook's ancestral-land purchase",
    body: "The seller inherited a third of the land but is selling all of it. Two sisters never released their shares, 0.35 acres were already sold, and the Patta still names their late father.",
  },
  {
    id: "s3",
    score: 94,
    tone: "text-clear",
    name: "Arun's clean plot",
    body: "Three owners since 1998, every transfer registered, boundaries unchanged across deeds, Patta mutated, nil encumbrance. Safe to register.",
  },
];

export function Traps() {
  return (
    <section className="py-28">
      <div className="mx-auto max-w-6xl px-6 md:px-10">
        <h2 className="max-w-2xl font-serif text-[clamp(2rem,4vw,3.4rem)] leading-[1.05]">Three real-world traps. Open any of them live.</h2>
        <div className="mt-12 grid gap-px overflow-hidden rounded-lg border border-line bg-line md:grid-cols-3">
          {TRAPS.map((t) => (
            <Link key={t.id} href={`/audit?s=${t.id}`} className="group flex flex-col bg-surface p-7 transition-colors hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-accent">
              <p className={`font-serif text-6xl italic ${t.tone}`}>
                {t.score}
                <span className="text-lg text-faint not-italic">/100</span>
              </p>
              <h3 className="mt-6 font-serif text-2xl">{t.name}</h3>
              <p className="mt-3 flex-1 text-sm leading-relaxed text-muted">{t.body}</p>
              <span className="mt-6 text-sm underline decoration-line underline-offset-4 group-hover:decoration-ink">Audit this case</span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

const AGENTS = [
  ["Vision & vernacular OCR", "Deskew, stamp-paper tint removal, script-aware OCR with bounding boxes. Fields under 80% confidence get a high-contrast re-read.", "Gemini multimodal or on-device Tesseract"],
  ["Entity & clause extraction", "Grantor, grantee, heirs, survey and extent, boundaries, and hidden riders such as GPA, compound interest and sale-on-default.", "Schema-validated JSON"],
  ["Title graph & lineage", "Replays every transfer as an acreage ledger. Catches chain breaks, missing release deeds, area inflation and mutation gaps; matches Subramanian to Subramaniyan.", "Deterministic graph replay"],
  ["Statutory & revenue cross-check", "HR&CE, waterbody buffer, Poramboke, Anadeenam, Wakf and forest registers; Money-Lenders Act ceilings on the effective annual rate.", "Rule tables with citations"],
  ["Vernacular voice counselor", "A calm brief in Tamil, Telugu, Kannada or Hindi, and the documents to demand before paying.", "Speech synthesis on the phone"],
];

export function Agents() {
  return (
    <section id="agents" className="arch-grid border-t border-line py-28">
      <div className="mx-auto max-w-6xl px-6 md:px-10">
        <h2 className="max-w-2xl font-serif text-[clamp(2rem,4vw,3.4rem)] leading-[1.05]">Not one prompt. Five agents, each checking the last.</h2>
        <p className="mt-5 max-w-xl text-sm leading-relaxed text-muted">
          Language models read the paper. Arithmetic, ownership and law are checked by deterministic code, so an acreage total or an interest rate is
          computed, never guessed.
        </p>
        <ol className="mt-12 grid gap-px overflow-hidden rounded-lg border border-line bg-line md:grid-cols-5">
          {AGENTS.map(([t, d, tech], i) => (
            <li key={t} className="flex flex-col bg-surface p-5">
              <span className="font-mono text-[11px] text-accent">Agent {i + 1}</span>
              <h3 className="mt-3 font-serif text-xl leading-snug">{t}</h3>
              <p className="mt-3 flex-1 text-[13px] leading-relaxed text-muted">{d}</p>
              <p className="mt-4 border-t border-line pt-3 font-mono text-[10px] text-faint">{tech}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

export function Compare() {
  return (
    <section className="py-28">
      <div className="mx-auto max-w-6xl px-6 md:px-10">
        <h2 className="max-w-2xl font-serif text-[clamp(2rem,4vw,3.4rem)] leading-[1.05]">Others fetch records. ClearPatta reads them for you.</h2>
        <div className="mt-10 overflow-x-auto rounded-lg border border-line">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="bg-surface-2 text-xs text-muted">
              <tr>
                <th className="px-4 py-3 font-medium">Product</th>
                <th className="px-4 py-3 font-medium">What it does</th>
                <th className="px-4 py-3 font-medium">Gap for a farmer or first-time buyer</th>
              </tr>
            </thead>
            <tbody>
              {COMPETITORS.map((c) => (
                <tr key={c.name} className="border-t border-line align-top">
                  <td className="px-4 py-4 font-serif text-lg">{c.name}</td>
                  <td className="px-4 py-4 text-muted">{c.does}</td>
                  <td className="px-4 py-4 text-muted">{c.gap}</td>
                </tr>
              ))}
              <tr className="border-t border-line bg-surface align-top">
                <td className="px-4 py-4 font-serif text-lg">
                  Clear<span className="italic text-accent">Patta</span>
                </td>
                <td className="px-4 py-4">30-year title graph, loan-trap and restricted-land audit, proof on the original page.</td>
                <td className="px-4 py-4">Spoken verdict in the user&apos;s language, free loan scan, Rs.299 full audit, works offline.</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}

export function Closing() {
  return (
    <footer className="border-t border-line bg-[#050505] py-24 text-[#EDEDF0]">
      <div className="mx-auto max-w-6xl px-6 md:px-10">
        <p className="max-w-3xl font-serif text-[clamp(2.4rem,5.5vw,4.8rem)] leading-[1.02]">
          Scan before you sign.
          <br />
          <span className="italic text-[#C4B5FD]">Not after you lose it.</span>
        </p>
        <Link href="/audit" className="mt-10 inline-block rounded-md bg-[#EDEDF0] px-6 py-3 text-sm font-medium text-[#050505] transition-opacity hover:opacity-85">
          Open the auditor
        </Link>
        <p className="mt-20 max-w-2xl text-xs leading-relaxed text-[#6b6b76]">
          ClearPatta is a pre-transaction risk screening tool, not legal advice. Every flag links to the line it came from so an advocate or
          Sub-Registrar can confirm it in minutes. Uploaded documents are processed in memory and are not stored.
        </p>
      </div>
    </footer>
  );
}
