import Link from "next/link";

export function Closing() {
  return (
    <footer className="border-t border-line bg-canvas py-24 text-ink">
      <div className="mx-auto max-w-6xl px-6 md:px-10">
        <p className="max-w-3xl font-serif text-[clamp(2.4rem,5.5vw,4.8rem)] leading-[1.02]">
          Scan before you sign.
          <br />
          <span className="italic text-accent">Not after you lose it.</span>
        </p>
        <Link href="/audit" className="mt-10 inline-block rounded-md bg-ink px-6 py-3 text-sm font-medium text-canvas transition-opacity hover:opacity-85">
          Open the auditor
        </Link>
        <p className="mt-20 max-w-2xl text-xs leading-relaxed text-faint">
          ClearPatta is a pre-transaction risk screening tool, not legal advice. Every flag links to the line it came from so an advocate or
          Sub-Registrar can confirm it in minutes. Uploaded documents are processed in memory and are not stored.
        </p>
      </div>
    </footer>
  );
}
