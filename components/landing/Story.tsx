"use client";

import { motion, useMotionValueEvent, useScroll, useSpring, useTransform, type MotionValue } from "framer-motion";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

const HeroScene = dynamic(() => import("./HeroScene"), { ssr: false, loading: () => <div className="h-full w-full" /> });

const inr = (n: number) => "Rs. " + Math.round(n).toLocaleString("en-IN");

/** Number that eases towards its target instead of jumping. */
function Rolling({ value, format = (n: number) => String(Math.round(n)) }: { value: number; format?: (n: number) => string }) {
  const s = useSpring(value, { stiffness: 90, damping: 20 });
  const [shown, setShown] = useState(value);
  useEffect(() => s.set(value), [s, value]);
  useMotionValueEvent(s, "change", setShown);
  return <>{format(shown)}</>;
}

/* ---------------------------------------------------------------- hero */

export function Hero() {
  return (
    <section className="arch-grid relative min-h-screen overflow-hidden pt-28">
      <div className="mx-auto grid max-w-7xl items-center gap-6 px-6 md:grid-cols-[1.05fr_1fr] md:px-10">
        <div className="relative z-10 pb-10 md:pb-0">
          <p className="mb-6 max-w-md text-sm text-muted">Vernacular land-title and predatory-loan auditor for Patta, Chitta, RTC, 7/12 and Bhu-Aadhaar records.</p>
          <h1 className="font-serif text-[clamp(2.8rem,6.4vw,5.6rem)] leading-[0.98] tracking-tight">
            Know your land
            <br />
            before you sign.
          </h1>
          <p className="mt-7 max-w-lg text-base leading-relaxed text-muted">
            Photograph the Patta, the EC and the stamp paper. Five agents rebuild thirty years of ownership, check the land against
            temple, tank and Poramboke registers, and tell you the risk aloud in Tamil, Telugu, Kannada or Hindi.
          </p>
          <div className="mt-9 flex flex-wrap items-center gap-3">
            <Link href="/audit" className="rounded-md bg-ink px-5 py-3 text-sm font-medium text-canvas transition-opacity hover:opacity-85 focus-visible:outline-2 focus-visible:outline-accent">
              Open the auditor
            </Link>
            <a href="#journey" className="rounded-md border border-line px-5 py-3 text-sm transition-colors hover:bg-surface-2">
              Follow Arun&apos;s plot purchase
            </a>
          </div>
          <dl className="mt-12 grid max-w-md grid-cols-3 gap-px overflow-hidden rounded-md border border-line bg-line text-xs">
            {[
              ["4 min", "to a verdict"],
              ["Rs. 299", "full 30-year audit"],
              ["0", "office visits"],
            ].map(([a, b]) => (
              <div key={b} className="bg-surface px-3 py-3">
                <dt className="font-serif text-xl italic">{a}</dt>
                <dd className="mt-1 text-muted">{b}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div className="relative h-[52vh] md:h-[78vh]">
          <HeroScene />
          <p className="pointer-events-none absolute bottom-6 right-2 font-mono text-[10px] text-faint">S.No. 108/2A | 0.85 ac | 1998 to 2026</p>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------- vortex */

const RINGS = [
  "Patta  Chitta  Adangal  A-Register  ",
  "Encumbrance Certificate  Form 15  Mother Deed  ",
  "Legal-heir certificate  Release Deed  Partition  ",
  "FMB sketch  Sub-division  RTC  7/12  Khatauni  ",
  "Stamp paper  GPA  Promissory note  Interest  ",
];

export function Vortex() {
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const scale = useTransform(scrollYProgress, [0, 1], [0.7, 4.2]);
  const fade = useTransform(scrollYProgress, [0.42, 0.58], [1, 0]);
  const reveal = useTransform(scrollYProgress, [0.6, 0.78], [0, 1]);
  return (
    <section ref={ref} className="relative h-[260vh] bg-[#050505] text-[#EDEDF0]" aria-label="Thirty years of paper">
      <div className="dot-field sticky top-0 flex h-screen items-center justify-center overflow-hidden" style={{ ["--grid" as string]: "rgba(255,255,255,0.07)" }}>
        <motion.svg style={{ scale, opacity: fade }} viewBox="-500 -500 1000 1000" className="h-[110vmin] w-[110vmin]" aria-hidden>
          {RINGS.map((t, i) => {
            const r = 90 + i * 75;
            return (
              <g key={i} style={{ animation: `spin ${60 + i * 25}s linear infinite ${i % 2 ? "reverse" : ""}`, transformOrigin: "0 0" }}>
                <path id={`ring${i}`} d={`M ${-r},0 a ${r},${r} 0 1,1 ${2 * r},0 a ${r},${r} 0 1,1 ${-2 * r},0`} fill="none" />
                <text className="font-mono" fontSize={16 + i * 2} fill={i === 4 ? "#FFD1DC" : "#C4B5FD"} opacity={0.55 + i * 0.08} letterSpacing="2">
                  <textPath href={`#ring${i}`}>{t.repeat(Math.ceil((2 * Math.PI * r) / (t.length * (9 + i))))}</textPath>
                </text>
              </g>
            );
          })}
        </motion.svg>
        <motion.div style={{ opacity: fade }} className="absolute max-w-sm text-center">
          <p className="font-serif text-3xl leading-tight md:text-4xl">
            Thirty years of paper.
            <br />
            <span className="italic text-[#C4B5FD]">Nine offices.</span> One plot.
          </p>
        </motion.div>
        <motion.div style={{ opacity: reveal }} className="absolute max-w-xl px-6 text-center">
          <p className="font-serif text-4xl leading-tight md:text-5xl">A clean-looking Patta proves nothing on its own.</p>
          <p className="mt-5 text-sm leading-relaxed text-[#a1a1ab]">
            Two thirds of pending civil cases in India are land disputes. Most begin with a buyer who checked one record and trusted the rest.
          </p>
        </motion.div>
      </div>
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </section>
  );
}

/* ---------------------------------------------------------- old way */

// Illustrative Tamil Nadu figures: office fees, Rs.700 daily wage lost per visit, bus and auto fares.
const LEDGER = [
  { day: 1, office: "VAO office", task: "Patta, Chitta and Adangal copies", fee: 300, wage: 700 },
  { day: 2, office: "VAO office", task: "Return visit: officer on field duty", fee: 0, wage: 700 },
  { day: 4, office: "Taluk office", task: "Apply for FMB sketch", fee: 200, wage: 700 },
  { day: 7, office: "Taluk office", task: "Collect FMB and A-Register extract", fee: 250, wage: 700 },
  { day: 9, office: "Sub-Registrar", task: "30-year EC search", fee: 600, wage: 700 },
  { day: 11, office: "Sub-Registrar", task: "Certified copies of three old deeds", fee: 1500, wage: 700 },
  { day: 14, office: "Tahsildar", task: "Legal-heir certificate check", fee: 400, wage: 700 },
  { day: 16, office: "Survey office", task: "Boundary measurement", fee: 1500, wage: 700 },
  { day: 21, office: "Advocate", task: "30-year title opinion", fee: 12000, wage: 0 },
];
const TRAVEL_PER_TRIP = 200;
export const OLD_TOTAL = LEDGER.reduce((s, r) => s + r.fee + r.wage + TRAVEL_PER_TRIP, 0);
export const OLD_DAYS = 21;

const OFFICES: Record<string, [number, number]> = {
  Home: [60, 330],
  "VAO office": [170, 240],
  "Taluk office": [330, 300],
  "Sub-Registrar": [450, 170],
  Tahsildar: [290, 80],
  "Survey office": [560, 300],
  Advocate: [600, 70],
};
const ROUTE = ["Home", ...LEDGER.flatMap((r, i) => (i < 6 && i % 2 === 1 ? ["Home", r.office] : [r.office]))];

function RouteMap({ progress }: { progress: MotionValue<number> }) {
  const pts = ROUTE.map((o) => OFFICES[o]);
  const d = pts.map(([x, y], i) => `${i ? "L" : "M"}${x},${y}`).join(" ");
  const seg = useTransform(progress, (v) => Math.min(pts.length - 1.001, Math.max(0, v * (pts.length - 1))));
  const x = useTransform(seg, (s) => pts[Math.floor(s)][0] + (pts[Math.floor(s) + 1][0] - pts[Math.floor(s)][0]) * (s % 1));
  const y = useTransform(seg, (s) => pts[Math.floor(s)][1] + (pts[Math.floor(s) + 1][1] - pts[Math.floor(s)][1]) * (s % 1));
  return (
    <svg viewBox="0 0 700 390" className="h-auto max-h-[42vh] w-full overflow-visible" role="img" aria-label="Route between government offices, drawn like a survey sketch">
      <path d={d} fill="none" stroke="var(--line)" strokeWidth="1" strokeDasharray="2 6" />
      <motion.path d={d} fill="none" stroke="var(--accent-2)" strokeWidth="1.4" style={{ pathLength: progress }} />
      {Object.entries(OFFICES).map(([name, [ox, oy]]) => (
        <g key={name}>
          <rect x={ox - 5} y={oy - 5} width="10" height="10" fill="var(--surface)" stroke="var(--ink)" strokeWidth="1" transform={`rotate(45 ${ox} ${oy})`} />
          <text x={ox + 12} y={oy + 4} className="font-serif italic" fontSize="15" fill="var(--ink)">
            {name}
          </text>
        </g>
      ))}
      <motion.circle r="6" fill="var(--accent-2)" style={{ cx: x, cy: y }} />
      <text x="690" y="385" className="font-mono" fontSize="10" fill="var(--faint)" textAnchor="end">
        Not to scale
      </text>
    </svg>
  );
}

export function OldWay() {
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const [step, setStep] = useState(0);
  useMotionValueEvent(scrollYProgress, "change", (v) => setStep(Math.min(LEDGER.length, Math.floor(v * (LEDGER.length + 0.6)))));
  const shown = LEDGER.slice(0, step);
  const cost = shown.reduce((s, r) => s + r.fee + r.wage + TRAVEL_PER_TRIP, 0);
  const day = shown.length ? shown[shown.length - 1].day : 0;

  return (
    <section id="journey" ref={ref} className="relative h-[480vh]">
      <div className="sticky top-0 flex h-screen items-center overflow-hidden">
        <div className="mx-auto grid w-full max-w-7xl items-center gap-12 px-6 py-10 md:grid-cols-[1fr_1fr] md:px-10">
          <div className="min-w-0">
            <p className="max-w-md text-sm leading-relaxed text-muted">Arun is buying 0.85 acres in Thandalam, Survey 108/2A. This is how verification works today.</p>
            <h2 className="mt-4 font-serif text-[clamp(1.9rem,3.2vw,2.9rem)] leading-[1.05]">The paperwork alone takes weeks. Every single purchase.</h2>
            <div className="mt-8 grid items-center gap-6 lg:grid-cols-[auto_minmax(0,1fr)]">
              <div className="flex items-end gap-8 lg:flex-col lg:items-start lg:gap-5">
                <div>
                  <p className="font-serif text-[clamp(3.5rem,7vw,6rem)] leading-none tabular-nums">
                    <Rolling value={day} />
                  </p>
                  <p className="mt-2 text-xs text-muted">days spent</p>
                </div>
                <div>
                  <p className="font-serif text-[clamp(1.6rem,2.6vw,2.4rem)] italic leading-none tabular-nums text-accent-2">
                    <Rolling value={cost} format={inr} />
                  </p>
                  <p className="mt-2 text-xs text-muted">fees, lost wages and travel</p>
                </div>
              </div>
              <div className="hidden min-w-0 md:block">
                <RouteMap progress={scrollYProgress} />
              </div>
            </div>
          </div>

          <ol className="self-center font-mono text-[12px]" aria-label="Verification ledger">
            {LEDGER.map((r, i) => {
              const on = i < step;
              const cur = i === step - 1;
              return (
                <li key={i} className={`border-l border-line pl-4 transition-opacity duration-500 ${on ? "opacity-100" : "opacity-20"}`}>
                  {(i === 0 || LEDGER[i - 1].day !== r.day) && <p className="pt-3 text-[10px] text-faint">Day {String(r.day).padStart(2, "0")}</p>}
                  <div className={`flex items-baseline px-1 py-1 ${cur ? "bg-ink text-canvas" : ""}`}>
                    <span className="truncate">
                      {r.office}: {r.task}
                    </span>
                    <span className="leader" />
                    <span className="tabular-nums">{inr(r.fee + r.wage + TRAVEL_PER_TRIP)}</span>
                  </div>
                </li>
              );
            })}
            <li className="mt-4 flex items-baseline border-t border-line pt-3">
              <span>9 trips, 21 days, 1 advocate</span>
              <span className="leader" />
              <span className="tabular-nums">{inr(OLD_TOTAL)}</span>
            </li>
            <li className="mt-2 text-[10px] text-faint">Illustrative Tamil Nadu figures with a Rs.700 daily wage. Actual costs vary.</li>
          </ol>
        </div>
      </div>
    </section>
  );
}

/* ---------------------------------------------------------- new way */

const STAGES = [
  { t: "Photograph", d: "Patta, EC, 1998 and 2014 deeds, FMB sketch. Pages hashed with SHA-256." },
  { t: "Vision & vernacular OCR", d: "Deskews, strips stamp-paper tint, reads Tamil and English. Weak handwriting gets a second, high-contrast pass." },
  { t: "Entity & clause extraction", d: "Sellers, buyers, heirs, survey numbers, extents, boundaries, hidden riders." },
  { t: "Title graph", d: "Replays 30 years of transfers. Arumugam to Rajendran to Lakshmi: no gaps, no missing heirs." },
  { t: "Statutory cross-check", d: "Not temple, tank, Poramboke or Wakf land. Patta mutated in 2015." },
  { t: "Voice counselor", d: "Score 94. Read aloud in Tamil, with three things to confirm at the Sub-Registrar." },
];

export function NewWay() {
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const [k, setK] = useState(0);
  useMotionValueEvent(scrollYProgress, "change", (v) => setK(Math.min(STAGES.length, Math.floor(v * (STAGES.length + 0.8)))));
  const seconds = Math.round((252 * k) / STAGES.length);
  return (
    <section id="clearpatta" ref={ref} className="relative h-[380vh]">
      <div className="arch-grid sticky top-0 flex h-screen items-center overflow-hidden">
        <div className="mx-auto grid w-full max-w-7xl items-center gap-10 px-6 py-10 md:grid-cols-[1fr_auto_1fr] md:px-10">
          <div>
            <p className="text-sm text-muted">Same plot, same documents, from Arun&apos;s phone.</p>
            <h2 className="mt-4 font-serif text-[clamp(2rem,4vw,3.4rem)] leading-[1.02]">Five agents do the rounds instead of him.</h2>
            <p className="mt-8 font-serif text-[clamp(3.5rem,8vw,7rem)] leading-none tabular-nums">
              {String(Math.floor(seconds / 60)).padStart(2, "0")}:{String(seconds % 60).padStart(2, "0")}
            </p>
            <p className="mt-2 text-xs text-muted">minutes, no office visit</p>
          </div>

          {/* phone */}
          <div className="relative mx-auto h-[min(560px,80vh)] w-[290px] rounded-[38px] border border-line bg-surface p-3 shadow-[0_40px_80px_-40px_rgba(0,0,0,0.5)]">
            <div className="flex h-full flex-col overflow-hidden rounded-[28px] border border-line bg-canvas">
              <div className="flex items-center justify-between border-b border-line px-4 py-3 text-[11px]">
                <span className="font-serif text-sm">
                  Clear<span className="italic text-accent">Patta</span>
                </span>
                <span className="font-mono text-faint">108/2A</span>
              </div>
              <ol className="flex-1 space-y-2 overflow-hidden p-3">
                {STAGES.map((s, i) => (
                  <motion.li
                    key={s.t}
                    animate={{ opacity: i < k ? 1 : 0.25, x: i < k ? 0 : 8 }}
                    transition={{ duration: 0.35 }}
                    className={`rounded-md border p-2.5 ${i === k - 1 ? "border-accent bg-surface-2" : "border-line bg-surface"}`}
                  >
                    <p className="flex items-center gap-2 text-[11px] font-medium">
                      <span className={`h-1.5 w-1.5 rounded-full ${i < k ? "bg-clear" : "bg-faint"}`} />
                      {s.t}
                    </p>
                    {i < k && <p className="mt-1 text-[10px] leading-snug text-muted">{s.d}</p>}
                  </motion.li>
                ))}
              </ol>
              <motion.div animate={{ height: k >= STAGES.length ? 92 : 0 }} className="overflow-hidden border-t border-line bg-surface">
                <div className="flex items-center gap-3 px-4 py-3">
                  <p className="font-serif text-5xl italic text-clear">94</p>
                  <div className="text-[11px] leading-snug">
                    <p className="font-medium text-clear">Clear title</p>
                    <p className="text-muted">Safe to register at SRO Sriperumbudur</p>
                  </div>
                </div>
              </motion.div>
            </div>
          </div>

          <dl className="space-y-6 md:pl-6">
            {[
              ["Cost", "Rs. 299", "full 30-year audit; loan and Patta red-flag scan is free"],
              ["Trips", "0", "records come from the state portals or a phone photo"],
              ["Proof", "Every flag", "points to the exact line on the original page"],
            ].map(([a, b, c]) => (
              <div key={a} className="border-t border-line pt-3">
                <dt className="text-xs text-muted">{a}</dt>
                <dd className="mt-1 font-serif text-3xl">{b}</dd>
                <dd className="mt-1 text-xs text-muted">{c}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
}

/* ---------------------------------------------------------- savings */

export function Savings() {
  const rows = [
    { k: "Time to a verdict", old: "21 days", now: "4 minutes", ratio: 4 / (21 * 24 * 60) },
    { k: "Cost", old: inr(OLD_TOTAL), now: "Rs. 299", ratio: 299 / OLD_TOTAL },
    { k: "Office visits", old: "9", now: "0", ratio: 0 },
  ];
  return (
    <section id="savings" className="border-y border-line bg-surface py-28">
      <div className="mx-auto max-w-6xl px-6 md:px-10">
        <h2 className="max-w-2xl font-serif text-[clamp(2rem,4vw,3.4rem)] leading-[1.05]">What Arun keeps.</h2>
        <p className="mt-6 font-serif text-[clamp(3.5rem,9vw,8rem)] italic leading-none text-clear">{inr(OLD_TOTAL - 299)}</p>
        <p className="mt-3 max-w-md text-sm text-muted">and three weeks of work, on a single plot purchase. For a borrower facing a stamp-paper loan, what is saved is the land itself.</p>
        <div className="mt-14 space-y-8">
          {rows.map((r) => (
            <div key={r.k} className="grid items-center gap-3 md:grid-cols-[180px_1fr]">
              <p className="text-sm text-muted">{r.k}</p>
              <div className="space-y-2">
                <div className="flex items-center gap-3">
                  <motion.div initial={{ width: 0 }} whileInView={{ width: "100%" }} viewport={{ once: true }} transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1] }} className="h-2 max-w-[70%] bg-faint/50" />
                  <span className="whitespace-nowrap font-mono text-xs text-muted">Today: {r.old}</span>
                </div>
                <div className="flex items-center gap-3">
                  <motion.div
                    initial={{ width: 0 }}
                    whileInView={{ width: `${Math.max(0.6, r.ratio * 70)}%` }}
                    viewport={{ once: true }}
                    transition={{ duration: 1.2, delay: 0.3 }}
                    className="h-2 bg-clear"
                  />
                  <span className="whitespace-nowrap font-mono text-xs">ClearPatta: {r.now}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
