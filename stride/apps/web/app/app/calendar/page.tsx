"use client";

import { habitDoneAt, toDateKey, useHabitStore, useStrideStore, useTaskStore } from "@stride/shared";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { buildEventMap, buildMonthCells, dayCount, eventsFor, formatDueTime, habitsDoneOn, monthHabitDone, monthStats, priorityTone, shiftMonth, sortDue } from "@/components/app/calendar/calendarModel";
import { dayTitle, monthTitle, useCalendarText, weekdayLabels } from "@/components/app/calendar/calendarText";
import { Button } from "@/components/ui/button";

const DOT: Record<string, string> = { high: "bg-red-500", medium: "bg-amber-500", normal: "bg-sky-400", done: "bg-emerald-500" };

function tone(priority: string | undefined): string {
  return DOT[priorityTone(priority)];
}

/** Read-only month and day view of tasks by due date. Nothing here changes tasks. */
export default function CalendarPage() {
  const { tasks } = useTaskStore();
  const { habitDefs, habits } = useHabitStore();
  const lang = useStrideStore((s) => s.settings.lang);
  const tx = useCalendarText();
  const todayKey = toDateKey();
  const [view, setView] = useState(() => {
    const n = new Date();
    return { year: n.getFullYear(), month0: n.getMonth() };
  });
  const [selected, setSelected] = useState(todayKey);
  const detailRef = useRef<HTMLDivElement | null>(null);

  // On narrow screens the day list sits below the 6-row grid: bring it into view after a day is picked.
  const pick = (key: string) => {
    setSelected(key);
    if (typeof window !== "undefined" && window.matchMedia("(max-width: 1023px)").matches) {
      window.setTimeout(() => detailRef.current?.scrollIntoView?.({ block: "nearest", behavior: "smooth" }), 0);
    }
  };

  const map = useMemo(() => buildEventMap(tasks), [tasks]);
  const cells = useMemo(() => buildMonthCells(view.year, view.month0), [view]);
  const stats = useMemo(() => monthStats(map, view.year, view.month0), [map, view]);
  const day = eventsFor(map, selected);
  const doneAt = (id: string, key: string) => habitDoneAt(habits, id, key);
  const habitCount = useMemo(() => monthHabitDone(habitDefs, (id, key) => habitDoneAt(habits, id, key), view.year, view.month0), [habitDefs, habits, view]);
  const dayHabits = habitsDoneOn(habitDefs, doneAt, selected);
  const dueSorted = useMemo(() => sortDue(day.due), [day]);

  const go = (delta: number) => setView((v) => shiftMonth(v.year, v.month0, delta));
  const goToday = () => {
    const n = new Date();
    setView({ year: n.getFullYear(), month0: n.getMonth() });
    setSelected(toDateKey(n));
  };

  const weekdays = weekdayLabels(lang);

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_20rem]">
      <section className="space-y-3" aria-label={tx("grid")}>
        <div className="flex items-center justify-between gap-2">
          <h1 className="text-lg font-semibold">{monthTitle(view.year, view.month0, lang)}</h1>
          <div className="flex items-center gap-1">
            <Button variant="ghost" size="icon" type="button" onClick={() => go(-1)} aria-label={tx("prevMonth")}>
              <ChevronLeft className="h-4 w-4 rtl:rotate-180" />
            </Button>
            <Button variant="ghost" size="icon" type="button" onClick={() => go(1)} aria-label={tx("nextMonth")}>
              <ChevronRight className="h-4 w-4 rtl:rotate-180" />
            </Button>
            <Button variant="accent" type="button" onClick={goToday}>
              {tx("today")}
            </Button>
          </div>
        </div>
        <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-semibold text-slate-400">
          {weekdays.map((w) => (
            <div key={w}>{w}</div>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-1">
          {cells.map((c, i) => {
            if (!c.key) return <div key={`blank-${i}`} className="min-h-14 rounded-xl sm:min-h-20" aria-hidden="true" />;
            const ev = eventsFor(map, c.key);
            const n = dayCount(ev);
            const isToday = c.key === todayKey;
            const isSel = c.key === selected;
            const preview = ev.due.slice(0, 2);
            return (
              <button
                key={c.key}
                type="button"
                onClick={() => pick(c.key as string)}
                aria-pressed={isSel}
                aria-current={isToday ? "date" : undefined}
                aria-label={`${dayTitle(c.key, lang)}, ${n} ${tx("items")}`}
                className={`flex min-h-14 flex-col items-start gap-1 rounded-xl border p-1.5 text-start sm:min-h-20 sm:p-2 ${
                  isSel ? "border-sky-400 bg-sky-400/10" : "border-white/10 bg-white/5 hover:bg-white/10"
                }`}
              >
                <span className="flex w-full items-center justify-between">
                  <span className={`text-sm ${isToday ? "font-bold text-sky-300" : ""}`}>{c.day}</span>
                  {n > 0 && <span className="rounded-md bg-sky-400/15 px-1 text-[10px] font-semibold text-sky-300">{n}</span>}
                </span>
                <span className="hidden w-full space-y-0.5 sm:block">
                  {preview.map((tk) => (
                    <span key={tk.id} className="flex items-center gap-1 text-[10px]">
                      <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${tone(tk.priority)}`} />
                      <span className={`truncate ${tk.done ? "text-slate-500 line-through" : ""}`}>{tk.title}</span>
                    </span>
                  ))}
                  {n > preview.length && <span className="text-[10px] text-slate-500">+{n - preview.length}</span>}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      <aside className="space-y-3">
        <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">{tx("insights")}</p>
          <div className="mt-2 grid grid-cols-3 gap-2 text-center">
            <div className="rounded-xl bg-white/5 p-2">
              <div className="text-lg font-bold">{stats.items}</div>
              <div className="text-[11px] text-slate-400">{tx("dueItems")}</div>
            </div>
            <div className="rounded-xl bg-white/5 p-2">
              <div className="text-lg font-bold">{stats.done}</div>
              <div className="text-[11px] text-slate-400">{tx("doneItems")}</div>
            </div>
            <div className="rounded-xl bg-white/5 p-2">
              <div className="text-lg font-bold">{habitCount}</div>
              <div className="text-[11px] text-slate-400">{tx("habitsDone")}</div>
            </div>
          </div>
        </div>

        <div ref={detailRef} className="scroll-mt-16 rounded-2xl border border-white/10 bg-white/5 p-4" aria-live="polite">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold">{dayTitle(selected, lang)}</h2>
            <span className="rounded-full bg-sky-400/15 px-2 py-0.5 text-[11px] font-semibold text-sky-300">
              {dayCount(day)} {tx("items")}
            </span>
          </div>
          <ul className="mt-3 space-y-2">
            {dueSorted.map((tk) => (
              <li key={`due-${tk.id}`} className="flex items-center gap-2 rounded-xl bg-white/5 px-3 py-2">
                <span className={`h-2 w-2 shrink-0 rounded-full ${tone(tk.priority)}`} />
                <span className="min-w-0 flex-1">
                  <span className={`block truncate text-sm ${tk.done ? "text-slate-500 line-through" : ""}`}>{tk.title}</span>
                  <span className="block text-[10px] uppercase tracking-wide text-slate-500">
                    {tx("task")}
                    {formatDueTime(tk.dueTime) ? ` · ${tx("dueAt")} ${formatDueTime(tk.dueTime)}` : ""}
                    {tk.priority === "high" ? ` · ${tx("priorityHigh")}` : tk.priority === "urgent" ? ` · ${tx("priorityUrgent")}` : ""}
                  </span>
                </span>
                {tk.done && <span className="text-xs text-emerald-400">{tx("completed")}</span>}
              </li>
            ))}
            {day.completed.map((tk) => (
              <li key={`done-${tk.id}`} className="flex items-center gap-2 rounded-xl bg-white/5 px-3 py-2">
                <span className={`h-2 w-2 shrink-0 rounded-full ${DOT.done}`} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm text-slate-400 line-through">{tk.title}</span>
                  <span className="block text-[10px] uppercase tracking-wide text-slate-500">{tx("completedOn")}</span>
                </span>
              </li>
            ))}
          </ul>
          {dayCount(day) === 0 && dayHabits.length === 0 && <p className="py-6 text-center text-sm text-slate-500">{tx("noItems")}</p>}
          {dayHabits.length > 0 && (
            <div className="mt-4">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-400">{tx("habitsDone")}</h3>
              <ul className="mt-2 space-y-1">
                {dayHabits.map((h) => (
                  <li key={h.id} className="flex items-center gap-2 rounded-xl bg-white/5 px-3 py-2 text-sm">
                    <span className={`h-2 w-2 shrink-0 rounded-full ${DOT.done}`} />
                    <span className="truncate">{lang === "ar" ? h.nameAr || h.name || h.nameEn || h.id : h.nameEn || h.name || h.nameAr || h.id}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}
