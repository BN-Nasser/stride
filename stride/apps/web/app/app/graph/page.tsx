"use client";

import dynamic from "next/dynamic";
import { useMemo } from "react";
import { useStrideStore } from "@stride/shared";
import { useT } from "@/lib/i18n";

const ForceGraph2D = dynamic(() => import("react-force-graph-2d"), { ssr: false });

export default function GraphPage() {
  const t = useT();
  const tasks = useStrideStore((s) => s.tasks);
  const habitDefs = useStrideStore((s) => s.habitDefs);
  const courseDefs = useStrideStore((s) => s.courseDefs);

  const data = useMemo(() => {
    const nodes = [
      ...tasks.slice(0, 40).map((t) => ({
        id: t.id,
        name: t.title.slice(0, 24),
        color: "#6366f1",
        val: 4,
      })),
      ...habitDefs.slice(0, 20).map((h) => ({
        id: h.id,
        name: (h.nameEn || h.name || h.id).slice(0, 20),
        color: "#10b981",
        val: 3,
      })),
      ...courseDefs.slice(0, 10).map((c) => ({
        id: c.id,
        name: c.name.slice(0, 20),
        color: "#8b5cf6",
        val: 5,
      })),
    ];
    const links: { source: string; target: string }[] = [];
    for (let i = 1; i < Math.min(nodes.length, 30); i++) {
      links.push({ source: nodes[i - 1].id, target: nodes[i].id });
    }
    return { nodes, links };
  }, [tasks, habitDefs, courseDefs]);

  return (
    <div className="flex h-[calc(100vh-8rem)] flex-col">
      <h1 className="mb-4 text-2xl font-bold text-white">{t("graph")}</h1>
      <div className="min-h-[480px] flex-1 overflow-hidden rounded-2xl border border-white/10 bg-[#0a0a12]">
        <ForceGraph2D
          graphData={data}
          nodeLabel="name"
          nodeColor={(n: Record<string, unknown>) => String((n as { color?: string }).color || "#6366f1")}
          linkColor={() => "rgba(99,102,241,0.35)"}
          backgroundColor="#08080f"
        />
      </div>
    </div>
  );
}

