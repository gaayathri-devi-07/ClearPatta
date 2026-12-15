"use client";

import Lenis from "lenis";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import Link from "next/link";
import { useEffect, useState } from "react";
import { nav } from "@/lib/client/nav";
import { ThemeToggle } from "../ThemeToggle";

export function SmoothScroll() {
  const reduce = useReducedMotion();
  useEffect(() => {
    nav.landingSeen = true;
  }, []);
  useEffect(() => {
    if (reduce) return;
    const lenis = new Lenis({ autoRaf: true, lerp: 0.09 });
    return () => lenis.destroy();
  }, [reduce]);
  return null;
}

// Module state survives client-side navigation but resets on a full reload.
let introPlayed = false;

/** Split-panel opening, played on page load only, so coming back from the auditor does not replay the intro. */
export function Loader() {
  const [done, setDone] = useState(introPlayed);
  const [n, setN] = useState(0);
  useEffect(() => {
    if (introPlayed) return;
    const t0 = performance.now();
    let raf = 0;
    const tick = () => {
      const k = Math.min(1, (performance.now() - t0) / 900);
      setN(Math.round(k * 100));
      if (k < 1) raf = requestAnimationFrame(tick);
      else
        setTimeout(() => {
          introPlayed = true;
          setDone(true);
        }, 150);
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

/** Shown at the top of the page; past the hero it hides until the pointer nears the top edge (or the reader scrolls up on touch). */
export function Nav() {
  const [atTop, setAtTop] = useState(true);
  const [near, setNear] = useState(false);
  const [focused, setFocused] = useState(false);
  useEffect(() => {
    let lastY = window.scrollY;
    const touch = window.matchMedia("(pointer: coarse)").matches;
    const onScroll = () => {
      const y = window.scrollY;
      setAtTop(y < 40);
      if (touch) setNear(y < lastY);
      lastY = y;
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "mouse") setNear((n) => (n ? e.clientY < 110 : e.clientY < 56));
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("pointermove", onMove);
    };
  }, []);
  const show = atTop || near || focused;
  return (
    <header
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      className={`fixed inset-x-0 top-4 z-50 flex justify-center px-4 transition-all duration-300 ${show ? "translate-y-0 opacity-100" : "pointer-events-none -translate-y-[140%] opacity-0"}`}
    >
      <div className="glass hairline w-full max-w-3xl overflow-hidden rounded-xl">
        <nav aria-label="Primary" className="flex items-center gap-1 px-3 py-2 text-sm">
          <Link href="/" className="mr-2 font-serif text-lg tracking-tight">
            Clear<span className="italic text-accent">Patta</span>
          </Link>
          <div className="hidden flex-1 items-center gap-1 text-muted md:flex">
            {[
              ["#journey", "The old way"],
              ["#clearpatta", "With ClearPatta"],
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
      </div>
    </header>
  );
}
