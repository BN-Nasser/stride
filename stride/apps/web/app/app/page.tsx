"use client";

import Link from "next/link";
import { useStatsStore } from "@stride/shared";
import { Button } from "@/components/ui/button";

export default function DashboardPage() {
  const summary = useStatsStore();

  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-white">Dashboard</h1>
        <p className="text-slate-400">Overview of your productivity.</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: "Productivity", value: `${summary.productivityScore}`, sub: "0–100 score" },
          { label: "Tasks", value: `${summary.tasksTotal}`, sub: "total" },
          { label: "Done today", value: `${summary.tasksDoneToday}`, sub: "tasks" },
          { label: "Notes", value: `${summary.notesCount}`, sub: "saved" },
        ].map((x) => (
          <div key={x.label} className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
            <div className="text-xs uppercase tracking-wide text-slate-500">{x.label}</div>
            <div className="mt-2 text-3xl font-black text-indigo-300">{x.value}</div>
            <div className="text-xs text-slate-600">{x.sub}</div>
          </div>
        ))}
      </div>
      <div className="flex flex-wrap gap-3">
        <Link href="/app/tasks">
          <Button>Go to tasks</Button>
        </Link>
        <Link href="/app/habits">
          <Button variant="outline">Habits</Button>
        </Link>
      </div>
    </div>
  );
}
