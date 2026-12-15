"use client";

import { Background, BackgroundVariant, Controls, Handle, MarkerType, Position, ReactFlow, type Edge, type Node, type NodeProps } from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { useMemo } from "react";
import type { AuditResult, GraphNode } from "@/lib/types";
import { usePalette } from "../ThemeToggle";

type PersonNode = Node<{ p: GraphNode; current: boolean }, "person">;

function Person({ data }: NodeProps<PersonNode>) {
  const { p, current } = data;
  return (
    <div className={`min-w-[150px] rounded-md border bg-surface px-3 py-2 text-left ${current ? "border-ink" : "border-line"}`}>
      <Handle type="target" position={Position.Left} className="!h-1.5 !w-1.5 !border-0 !bg-faint" />
      <p className="font-serif text-[14px] leading-tight">{p.label}</p>
      {p.aliases.length > 1 && <p className="mt-0.5 font-mono text-[9px] text-accent">also: {p.aliases.filter((a) => a !== p.label).join(", ")}</p>}
      <p className="mt-1 flex justify-between gap-3 font-mono text-[9.5px] text-muted">
        <span>{p.role}</span>
        <span className={p.holdingAcres > 0 ? "text-clear" : ""}>{p.holdingAcres.toFixed(2)} ac</span>
      </p>
      <Handle type="source" position={Position.Right} className="!h-1.5 !w-1.5 !border-0 !bg-faint" />
    </div>
  );
}

const nodeTypes = { person: Person };

export default function LineageGraph({ result }: { result: AuditResult }) {
  const pal = usePalette();
  const { nodes, edges } = useMemo(() => {
    // Column = generation along the chain (longest path from a root), row = order within the column.
    const depth = new Map<string, number>(result.graph.nodes.map((n) => [n.id, 0]));
    for (let k = 0; k < result.graph.nodes.length; k++)
      for (const e of result.graph.edges) depth.set(e.target, Math.max(depth.get(e.target)!, depth.get(e.source)! + 1));
    const rows = new Map<number, number>();
    const nodes: PersonNode[] = result.graph.nodes.map((p) => {
      const col = depth.get(p.id)!;
      const row = rows.get(col) ?? 0;
      rows.set(col, row + 1);
      return {
        id: p.id,
        type: "person",
        position: { x: col * 300, y: row * 130 },
        data: { p, current: p.holdingAcres > 0 },
      };
    });
    const edges: Edge[] = result.graph.edges.map((e) => {
      const color = e.broken ? pal.critical : e.type === "DRAFT_SALE" ? pal.warn : pal.accent;
      return {
        id: e.id,
        source: e.source,
        target: e.target,
        animated: e.broken,
        style: {
          stroke: color,
          strokeWidth: e.broken ? 1.8 : 1.3,
          strokeDasharray: e.broken || e.type === "DRAFT_SALE" ? "6 4" : undefined,
        },
        markerEnd: {
          type: MarkerType.ArrowClosed,
          color,
          width: 16,
          height: 16,
        },
      };
    });
    return { nodes, edges };
  }, [result, pal]);

  if (!nodes.length)
    return (
      <p className="p-6 text-sm text-muted">No ownership transfers were found in these pages. Add the EC or the parent deeds to build the 30-year chain.</p>
    );

  return (
    <ReactFlow
      nodes={nodes}
      edges={edges}
      nodeTypes={nodeTypes}
      forceColorMode={pal.dark ? "dark" : "light"}
      fitView
      fitViewOptions={{ padding: 0.2 }}
      nodesConnectable={false}
      proOptions={{ hideAttribution: true }}
      minZoom={0.3}
    >
      <Background variant={BackgroundVariant.Lines} gap={24} color={pal.dark ? "rgba(255,255,255,0.045)" : "rgba(24,24,27,0.065)"} />
      <Controls showInteractive={false} />
      <div className="glass absolute left-3 top-3 z-10 flex flex-wrap gap-x-4 gap-y-1 rounded-md border border-line px-3 py-2 text-[11px] text-muted">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-px w-5 bg-accent" /> Registered transfer
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-5 border-t border-dashed border-warn" /> Pending sale
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-5 border-t border-dashed border-critical" /> Missing link
        </span>
      </div>
    </ReactFlow>
  );
}
