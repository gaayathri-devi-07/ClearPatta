"use client";

import Lenis from "lenis";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ThemeToggle } from "../ThemeToggle";

export function SmoothScroll() {
  const reduce = useReducedMotion();
  useEffect(() => {
    if (reduce) return;
    const lenis = new Lenis({ autoRaf: true, lerp: 0.09 });
    return () => lenis.destroy();
  }, [reduce]);
  return null;
}

/** Split-panel opening: vellum and obsidian halves part to reveal the page. */
export function Loader() {
  const [done, setDone] = useState(false);
  const [n, setN] = useState(0);
  useEffect(() => {
    const t0 = performance.now();
    let raf = 0;
    const tick = () => {
      const k = Math.min(1, (performance.now() - t0) / 900);
      setN(Math.round(k * 100));
      if (k < 1) raf = requestAnimationFrame(tick);
      else setTimeout(() => setDone(true), 150);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);
  return (
    <AnimatePresence>
      {!done && (
        <motion.div className="fixed inset-0 z-[100] flex" aria-hidden exit={{ opacity: 1 }} transition={{ duration: 0.9 }}>
          <motion.div className="flex h-full w-1/2 items-end justify-end bg-[#F7F4EC] p-8" exit={{ y: "-100%" }} transition={{ duration: 0.8, ease: [0.76, 0, 0.24, 1] }}>
            <span className="font-serif text-4xl text-[#141417] md:text-6xl">Clear</span>
          </motion.div>
          <motion.div className="flex h-full w-1/2 items-end justify-between bg-[#050505] p-8" exit={{ y: "100%" }} transition={{ duration: 0.8, ease: [0.76, 0, 0.24, 1] }}>
            <span className="font-serif text-4xl italic text-[#EDEDF0] md:text-6xl">Patta</span>
            <span className="font-mono text-xs text-[#C4B5FD]">{String(n).padStart(3, "0")}</span>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

const TICKER = [
  "Patta and Chitta, Tamil Nadu",
  "RTC Pahani, Karnataka",
  "7/12 Satbara, Maharashtra",
  "Khatauni, Uttar Pradesh",
  "Bhu-Aadhaar ULPIN parcel ID",
  "30-year Encumbrance Certificate",
  "FMB sketch",
  "Legal-heir certificate",
  "Rs.100 stamp-paper loan agreements",
];

export function Nav() {
  return (
    <header className="fixed inset-x-0 top-4 z-50 flex justify-center px-4">
      <div className="glass hairline w-full max-w-3xl overflow-hidden rounded-xl">
        <nav aria-label="Primary" className="flex items-center gap-1 px-3 py-2 text-sm">
          <Link href="/" className="mr-2 font-serif text-lg tracking-tight">
            Clear<span className="italic text-accent">Patta</span>
          </Link>
          <div className="hidden flex-1 items-center gap-1 text-muted md:flex">
            {[
              ["#journey", "The old way"],
              ["#clearpatta", "With ClearPatta"],
              ["#savings", "Savings"],
              ["#agents", "How it works"],
            ].map(([h, l]) => (
              <a key={h} href={h} className="rounded-md px-2.5 py-1 transition-colors hover:bg-surface-2 hover:text-ink">
                {l}
              </a>
            ))}
          </div>
          <div className="ml-auto flex items-center gap-2">
            <ThemeToggle />
            <Link href="/audit" className="rounded-md bg-ink px-3 py-1.5 text-xs font-medium text-canvas transition-opacity hover:opacity-85">
              Open the auditor
            </Link>
          </div>
        </nav>
        <div className="border-t border-line py-1 font-mono text-[10px] text-faint">
          <div className="marquee flex w-max gap-8 whitespace-nowrap">
            {[...TICKER, ...TICKER].map((t, i) => (
              <span key={i}>{t}</span>
            ))}
          </div>
        </div>
      </div>
    </header>
  );
}
