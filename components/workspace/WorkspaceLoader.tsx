"use client";

import dynamic from "next/dynamic";

// Client-only: the audit carries timings and browser-only APIs (speech, WebGL), so nothing here is server-rendered.
const Workspace = dynamic(() => import("./Workspace"), {
  ssr: false,
  loading: () => (
    <div className="arch-grid flex h-screen items-center justify-center">
      <p className="font-serif text-2xl italic text-muted">Opening the auditor</p>
    </div>
  ),
});

export default function WorkspaceLoader({ initial }: { initial: string }) {
  return <Workspace initial={initial} />;
}
