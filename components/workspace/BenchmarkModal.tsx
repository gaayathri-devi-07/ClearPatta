"use client";

import { Check, Minus } from "lucide-react";
import { BENCHMARK_ROWS, COMPETITORS } from "@/lib/competitors";
import Modal from "./Modal";

const COLS = ["ClearPatta", ...COMPETITORS.map((c) => c.name)];

export default function BenchmarkModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Modal open={open} onClose={onClose} title="ClearPatta vs. incumbents" wide>
      <div className="overflow-x-auto p-5">
        <table className="w-full min-w-[640px] text-left text-[13px]">
          <thead>
            <tr className="border-b border-line text-[11px] text-muted">
              <th className="py-2 pr-3 font-medium">Capability</th>
              {COLS.map((c, i) => (
                <th key={c} className={`px-2 py-2 text-center font-medium ${i === 0 ? "text-ink" : ""}`}>
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {BENCHMARK_ROWS.map((r) => (
              <tr key={r.feature} className="border-b border-line/60">
                <td className="py-2 pr-3">{r.feature}</td>
                {r.values.map((v, i) => (
                  <td key={i} className={`px-2 py-2 text-center ${i === 0 ? "bg-surface-2" : ""}`}>
                    {v ? <Check size={14} className={`inline ${i === 0 ? "text-clear" : "text-muted"}`} aria-label="Yes" /> : <Minus size={14} className="inline text-faint" aria-label="No" />}
                  </td>
                ))}
              </tr>
            ))}
            <tr>
              <td className="py-2 pr-3">Price to the citizen</td>
              {["Free scan, Rs.299 audit", "Per-document wallet", "Bank / B2B pricing", "Rs.8.5k to Rs.14k", "Not sold to citizens"].map((p, i) => (
                <td key={i} className={`px-2 py-2 text-center text-[11px] ${i === 0 ? "bg-surface-2 font-medium" : "text-muted"}`}>
                  {p}
                </td>
              ))}
            </tr>
          </tbody>
        </table>
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          {COMPETITORS.map((c) => (
            <div key={c.name} className="rounded-md border border-line p-3">
              <p className="font-serif text-base">{c.name}</p>
              <p className="mt-1 text-[12px] text-muted">{c.does}</p>
              <p className="mt-2 text-[12px]">
                <span className="text-warn">Gap: </span>
                {c.gap}
              </p>
            </div>
          ))}
        </div>
        <p className="mt-4 text-[11px] text-faint">Based on each product&apos;s public positioning at the time of writing.</p>
      </div>
    </Modal>
  );
}
