"use client";

import { useStrideStore, useStatsStore } from "@stride/shared";
import { eachDayOfInterval, subDays } from "date-fns";
import { toDateKey } from "@stride/shared";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";

export default function StatsPage() {
  const summary = useStatsStore();
  const tasks = useStrideStore((s) => s.tasks);
  const habitDefs = useStrideStore((s) => s.habitDefs);
  const habits = useStrideStore((s) => s.habits);
  const [range, setRange] = useState<7 | 30 | 90>(30);

  const lineData = useMemo(() => {
    const end = new Date();
    const start = subDays(end, range - 1);
    const days = eachDayOfInterval({ start, end });
    return days.map((d) => {
      const key = toDateKey(d);
      const n = tasks.filter((t) => t.done && t.completedOn === key).length;
      return { day: key.slice(5), n };
    });
  }, [tasks, range]);

  const barData = habitDefs.slice(0, 8).map((h) => ({
    name: (h.nameEn || h.name || h.id).slice(0, 12),
    n: Object.values(habits?.[h.id] || {}).filter(Boolean).length,
  }));

  const pieData = [
    { name: "low", v: tasks.filter((t) => t.priority === "low").length },
    { name: "med", v: tasks.filter((t) => t.priority === "medium" || !t.priority).length },
    { name: "high", v: tasks.filter((t) => t.priority === "high").length },
    { name: "urgent", v: tasks.filter((t) => t.priority === "urgent").length },
  ];
  const COLORS = ["#94a3b8", "#6366f1", "#f97316", "#ef4444"];

  return (
    <div className="mx-auto max-w-5xl space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Statistics</h1>
          <p className="text-slate-400">Productivity score: {summary.productivityScore}</p>
        </div>
        <div className="flex gap-2">
          {([7, 30, 90] as const).map((r) => (
            <Button key={r} size="sm" variant={range === r ? "default" : "outline"} type="button" onClick={() => setRange(r)}>
              {r}D
            </Button>
          ))}
        </div>
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="h-64 rounded-2xl border border-white/10 bg-white/[0.03] p-4">
          <div className="mb-2 text-sm text-slate-400">Tasks completed / day</div>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={lineData}>
              <XAxis dataKey="day" stroke="#64748b" fontSize={10} />
              <YAxis stroke="#64748b" fontSize={10} />
              <Tooltip contentStyle={{ background: "#111", border: "1px solid #333" }} />
              <Line type="monotone" dataKey="n" stroke="#6366f1" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
        <div className="h-64 rounded-2xl border border-white/10 bg-white/[0.03] p-4">
          <div className="mb-2 text-sm text-slate-400">Habit touches (all-time counts)</div>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={barData}>
              <XAxis dataKey="name" stroke="#64748b" fontSize={9} />
              <YAxis stroke="#64748b" fontSize={10} />
              <Tooltip contentStyle={{ background: "#111", border: "1px solid #333" }} />
              <Bar dataKey="n" fill="#10b981" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
      <div className="h-64 rounded-2xl border border-white/10 bg-white/[0.03] p-4">
        <div className="mb-2 text-sm text-slate-400">Tasks by priority</div>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={pieData} dataKey="v" nameKey="name" innerRadius={50} outerRadius={80} paddingAngle={3}>
              {pieData.map((_, i) => (
                <Cell key={i} fill={COLORS[i % COLORS.length]} />
              ))}
            </Pie>
            <Tooltip contentStyle={{ background: "#111", border: "1px solid #333" }} />
          </PieChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
