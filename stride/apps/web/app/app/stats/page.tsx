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
import { useT } from "@/lib/i18n";
import { habitLabel, priorityCounts, shortLabel } from "@/components/app/stats/statsModel";
import { useStatsText } from "@/components/app/stats/statsText";

export default function StatsPage() {
  const summary = useStatsStore();
  const t = useT();
  const st = useStatsText();
  const lang = useStrideStore((s) => s.settings.lang);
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
      const n = tasks.filter((x) => x.done && x.completedOn === key).length;
      return { day: key.slice(5), n };
    });
  }, [tasks, range]);

  const barData = habitDefs.slice(0, 8).map((h) => {
    const full = habitLabel(h, lang);
    return { name: shortLabel(full), full, n: Object.values(habits?.[h.id] || {}).filter(Boolean).length };
  });

  const counts = priorityCounts(tasks);
  const pieData = [
    { name: t("pLow"), v: counts.low },
    { name: t("pMed"), v: counts.medium },
    { name: t("pHigh"), v: counts.high },
    { name: t("pUrgent"), v: counts.urgent },
    ...(counts.other > 0 ? [{ name: st("other"), v: counts.other }] : []),
  ];
  const pieTotal = pieData.reduce((a, d) => a + d.v, 0);
  const lineTotal = lineData.reduce((a, d) => a + d.n, 0);
  const barTotal = barData.reduce((a, d) => a + d.n, 0);
  const COLORS = ["#94a3b8", "#6366f1", "#f97316", "#ef4444", "#64748b"];

  return (
    <div className="mx-auto max-w-5xl space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">{t("statistics")}</h1>
          <p className="text-slate-400">{t("productivityScore")}: {summary.productivityScore}</p>
        </div>
        <div className="flex gap-2">
          {([7, 30, 90] as const).map((r) => (
            <Button key={r} size="sm" variant={range === r ? "accent" : "outline"} type="button" onClick={() => setRange(r)}>
              {r}{t("daysShort")}
            </Button>
          ))}
        </div>
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="h-64 rounded-2xl border border-white/10 bg-white/[0.03] p-4">
          <div className="mb-2 text-sm text-slate-400">{t("tasksPerDay")}</div>
          {lineTotal === 0 ? <p className="text-sm text-slate-500">{st("noCompleted")}</p> : <ResponsiveContainer width="100%" height="100%">
            <LineChart data={lineData}>
              <XAxis dataKey="day" stroke="#64748b" fontSize={10} />
              <YAxis stroke="#64748b" fontSize={10} />
              <Tooltip contentStyle={{ background: "#111", border: "1px solid #333" }} />
              <Line type="monotone" dataKey="n" stroke="var(--stride-accent, #6366f1)" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>}
        </div>
        <div className="h-64 rounded-2xl border border-white/10 bg-white/[0.03] p-4">
          <div className="mb-2 text-sm text-slate-400">{t("habitTouches")}</div>
          {barData.length === 0 ? <p className="text-sm text-slate-500">{st("noHabits")}</p> : barTotal === 0 ? <p className="text-sm text-slate-500">{st("noHabitChecks")}</p> : <ResponsiveContainer width="100%" height="100%">
            <BarChart data={barData}>
              <XAxis dataKey="name" stroke="#64748b" fontSize={9} />
              <YAxis stroke="#64748b" fontSize={10} />
              <Tooltip contentStyle={{ background: "#111", border: "1px solid #333" }} labelFormatter={(_, p) => (p?.[0]?.payload as { full?: string } | undefined)?.full ?? ""} />
              <Bar dataKey="n" fill="#10b981" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>}
        </div>
      </div>
      <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
        <div className="mb-2 text-sm text-slate-400">{t("byPriority")}</div>
        {pieTotal === 0 ? (
          <p className="text-sm text-slate-500">{st("noTasks")}</p>
        ) : (
          <div className="flex flex-col items-center gap-4 sm:flex-row">
            <div className="h-56 w-full sm:w-1/2">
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
            <ul className="w-full space-y-1 text-sm sm:w-1/2" aria-label={t("byPriority")}>
              {pieData.map((d, i) => (
                <li key={i} className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: COLORS[i % COLORS.length] }} aria-hidden="true" />
                  <span className="min-w-0 flex-1 truncate text-slate-300">{d.name}</span>
                  <span className="tabular-nums text-slate-400">{d.v}</span>
                </li>
              ))}
              <li className="flex items-center gap-2 border-t border-white/10 pt-1 text-slate-400">
                <span className="min-w-0 flex-1">{st("total")}</span>
                <span className="tabular-nums">{pieTotal}</span>
              </li>
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
