"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useRef, useState } from "react";
import { useTheme } from "next-themes";
import { useStrideStore } from "@stride/shared";
import { useT } from "@/lib/i18n";
import { habitLabel } from "@/components/app/stats/statsModel";
import { GRAPH_CAPS, GROUP_STYLE, buildNodes, groupInfo } from "@/components/app/graph/graphModel";
import { useGraphText } from "@/components/app/graph/graphText";

const ForceGraph2D = dynamic(() => import("react-force-graph-2d"), { ssr: false });

export default function GraphPage() {
  const t = useT();
  const gt = useGraphText();
  const lang = useStrideStore((s) => s.settings.lang);
  const { resolvedTheme } = useTheme();
  const light = resolvedTheme === "light";
  const boxRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 600, h: 480 });
  const tasks = useStrideStore((s) => s.tasks);
  const habitDefs = useStrideStore((s) => s.habitDefs);
  const courseDefs = useStrideStore((s) => s.courseDefs);

  // Links are intentionally not drawn: they used to connect each item to the next one in the list, which is not a real
  // relationship. No verified relationship data is used here, so this is an unlinked overview.
  const data = useMemo(() => {
    const nodes = buildNodes(tasks, habitDefs, courseDefs, (h) => habitLabel(h as (typeof habitDefs)[number], lang));
    return { nodes, links: [] as { source: string; target: string }[] };
  }, [tasks, habitDefs, courseDefs, lang]);

  // The graph box only exists when there is something to show, so (re)attach the size observer when that changes.
  const hasNodes = data.nodes.length > 0;
  useEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const update = () => setSize({ w: Math.max(200, Math.floor(el.clientWidth)), h: Math.max(320, Math.floor(el.clientHeight)) });
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [hasNodes]);

  const groups = [
    { key: "tasks" as const, label: gt("tasks"), info: groupInfo(tasks.length, GRAPH_CAPS.tasks), color: GROUP_STYLE.tasks.color },
    { key: "habits" as const, label: gt("habits"), info: groupInfo(habitDefs.length, GRAPH_CAPS.habits), color: GROUP_STYLE.habits.color },
    { key: "courses" as const, label: gt("courses"), info: groupInfo(courseDefs.length, GRAPH_CAPS.courses), color: GROUP_STYLE.courses.color },
  ];

  return (
    <div className="flex min-h-[calc(100vh-8rem)] flex-col gap-3">
      <h1 className="text-2xl font-bold text-white">{t("graph")}</h1>
      <p className="text-sm text-slate-400">{gt("unlinked")}</p>
      <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-300" aria-label={t("graph")}>
        {groups.map((g) => (
          <li key={g.key} className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: g.color }} aria-hidden="true" />
            <span>{g.label}</span>
            <span className="tabular-nums text-slate-400">
              {g.info.capped ? `${gt("showing")} ${g.info.shown} ${gt("of")} ${g.info.total}` : g.info.total}
            </span>
          </li>
        ))}
      </ul>
      {data.nodes.length === 0 ? (
        <p className="rounded-2xl border border-white/10 bg-white/[0.03] p-6 text-sm text-slate-400">{gt("empty")}</p>
      ) : (
        <div ref={boxRef} className="relative h-[60vh] min-h-[480px] min-w-0 flex-1 overflow-hidden rounded-2xl border border-white/10 bg-[#0a0a12]" aria-hidden="true">
          <div className="absolute inset-0">
            <ForceGraph2D
              graphData={data}
              width={size.w}
              height={size.h}
              nodeLabel="name"
              nodeColor={(n: Record<string, unknown>) => String((n as { color?: string }).color || "#6366f1")}
              linkColor={() => (light ? "rgba(71,85,105,0.45)" : "rgba(99,102,241,0.35)")}
              backgroundColor={light ? "#ffffff" : "#08080f"}
            />
          </div>
        </div>
      )}
      {data.nodes.length > 0 && (
        <details className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
          <summary className="cursor-pointer text-sm text-slate-300">{gt("listView")}</summary>
          <div className="mt-3 grid gap-4 sm:grid-cols-3">
            {groups.map((g) => (
              <section key={g.key}>
                <h2 className="mb-1 text-xs uppercase tracking-wide text-slate-500">{g.label}</h2>
                <ul className="space-y-0.5 text-sm text-slate-300">
                  {data.nodes
                    .filter((n) => n.group === g.key)
                    .map((n) => (
                      <li key={n.id} className="break-words">
                        {n.name}
                      </li>
                    ))}
                </ul>
              </section>
            ))}
          </div>
        </details>
      )}
    </div>
  );
}
