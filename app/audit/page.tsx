import type { Metadata } from "next";
import WorkspaceLoader from "@/components/workspace/WorkspaceLoader";

export const metadata: Metadata = { title: "Auditor | ClearPatta" };

export default async function AuditPage({ searchParams }: { searchParams: Promise<{ s?: string }> }) {
  const { s } = await searchParams;
  const initial = s === "s2" || s === "s3" ? s : "s1";
  return <WorkspaceLoader initial={initial} />;
}
