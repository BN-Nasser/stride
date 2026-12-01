"use client";

import Link from "next/link";
import { useStatsStore } from "@stride/shared";
import { Button } from "@/components/ui/button";
import { useT } from "@/lib/i18n";

export default function DashboardPage() {
  const summary = useStatsStore();
  const t = useT();

  return (
    <div className="me-auto max-w-4xl space-y-8 pe-3">
      <div>
        <h1 className="ps-2 text-2xl font-bold text-white">{t("dashboard")}</h1>
        <p className="ps-2 text-slate-400">{t("dashSub")}</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: t("productivity"), value: `${summary.productivityScore}`, sub: t("score") },
          { label: t("tasks"), value: `${summary.tasksTotal}`, sub: t("total") },
          { label: t("doneToday"), value: `${summary.tasksDoneToday}`, sub: t("unitTasks") },
          { label: t("notes"), value: `${summary.notesCount}`, sub: t("saved") },
        ].map((x) => (
          <div key={x.label} className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
            <div className="text-xs uppercase tracking-wide text-slate-500">{x.label}</div>
            <div className="mt-2 text-3xl font-black" style={{ color: "var(--stride-accent, #a5b4fc)" }}>{x.value}</div>
            <div className="text-xs text-slate-600">{x.sub}</div>
          </div>
        ))}
      </div>
      <div className="flex flex-wrap gap-3">
        <Link href="/app/tasks">
          <Button variant="accent">{t("goTasks")}</Button>
        </Link>
        <Link href="/app/habits">
          <Button variant="outline">{t("habits")}</Button>
        </Link>
      </div>
    </div>
  );
}

