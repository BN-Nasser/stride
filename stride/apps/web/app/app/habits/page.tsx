"use client";

import { useHabitStore } from "@stride/shared";
import { toDateKey, habitDoneAt, habitAmountAt, habitWeekProgress, clampTargetDays } from "@stride/shared";
import { Button } from "@/components/ui/button";
import { useEffect, useRef, useState } from "react";
import { Bell, Check, Pencil } from "lucide-react";
import { useT } from "@/lib/i18n";
import { buildTargetDaysPatch } from "@/lib/habitEditor";

export default function HabitsPage() {
  const { habitDefs, habits, toggleHabit, createHabit, updateHabit } = useHabitStore();
  const t = useT();
  const [name, setName] = useState("");
  const [editId, setEditId] = useState<string | null>(null);
  const [days, setDays] = useState(7);
  const openerRef = useRef<HTMLButtonElement | null>(null);
  const today = toDateKey();
  const editing = editId ? habitDefs.find((h) => h.id === editId) : undefined;

  useEffect(() => {
    if (!editId) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeEditor();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editId]);

  const add = () => {
    const v = name.trim();
    if (!v) return;
    createHabit({
      id: `habit_${Date.now()}`,
      nameEn: v,
      color: "#10b981",
      iconKey: "target",
    });
    setName("");
  };

  const openEditor = (id: string, targetDays: unknown, opener: HTMLButtonElement) => {
    openerRef.current = opener;
    setDays(clampTargetDays(targetDays));
    setEditId(id);
  };

  const closeEditor = () => {
    setEditId(null);
    openerRef.current?.focus();
  };

  const saveEditor = () => {
    if (!editId) return;
    updateHabit(editId, buildTargetDaysPatch(days));
    closeEditor();
  };

  return (
    <div className="me-auto max-w-3xl space-y-6 pe-3">
      <div>
        <h1 className="ps-2 text-2xl font-bold text-white">{t("habits")}</h1>
        <p className="ps-2 text-slate-400">{t("habitsSub")}</p>
      </div>
      <div className="flex gap-2">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.nativeEvent.isComposing) add(); }}
          placeholder={t("newHabit")}
          className="flex-1 rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm text-white"
        />
        <Button variant="accent" type="button" onClick={add}>
          {t("add")}
        </Button>
      </div>
      <ul className="space-y-3">
        {habitDefs.map((h) => {
          const done = habitDoneAt(habits, h.id, today, h.target);
          const amount = habitAmountAt(habits, h.id, today);
          const week = habitWeekProgress(habits, h.id, today, { target: h.target, targetDays: h.targetDays });
          return (
            <li key={h.id} className="flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3">
              <div>
                <div className="font-medium text-white">{h.nameEn || h.name}</div>
                <div className="text-xs text-slate-400">
                  {(h.frequency ?? "daily") === "daily" ? t("daily") : h.frequency}
                  {" · "}
                  <bdi dir="ltr">{week.done}/{week.target}</bdi> {t("thisWeek")}
                </div>
                {typeof h.target === "number" && amount !== undefined && (
                  <div className="mt-0.5 text-[11px] text-slate-400">
                    <bdi dir="ltr">{amount} / {h.target}</bdi> {h.unit}
                  </div>
                )}
                {h.reminderEnabled && h.reminderTime && (
                  <div className="mt-0.5 flex items-center gap-1 text-[11px] text-slate-400">
                    <Bell className="h-3 w-3" aria-hidden="true" />
                    <span><bdi dir="ltr">{h.reminderTime}</bdi> · {t("desktopOnly")}</span>
                  </div>
                )}
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  aria-label={t("editHabit")}
                  onClick={(e) => openEditor(h.id, h.targetDays, e.currentTarget)}
                  className="rounded-lg p-2 text-slate-400 hover:bg-white/5 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                >
                  <Pencil className="h-4 w-4" aria-hidden="true" />
                </button>
                <Button type="button" variant={done ? "accent" : "outline"} size="sm" onClick={() => toggleHabit(h.id, today, done, h.target)}>
                  {done ? (<><Check className="me-1 h-4 w-4" aria-hidden="true" />{t("doneBtn")}</>) : t("markDone")}
                </Button>
              </div>
            </li>
          );
        })}
      </ul>
      {habitDefs.length === 0 && <p className="text-center text-slate-500">{t("noHabits")}</p>}
      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4" onClick={closeEditor}>
          <div
            role="dialog"
            aria-modal="true"
            aria-label={t("editHabit")}
            className="w-full max-w-sm rounded-2xl border border-white/10 bg-[#0c0c14] p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="text-lg font-semibold text-white">{t("editHabit")}</h2>
            <p className="mt-1 font-medium text-white">{editing.nameEn || editing.name}</p>
            <div className="mt-4">
              <div className="text-xs text-slate-400">{t("daysPerWeek")}</div>
              <div className="mt-1.5 flex gap-1.5" role="group" aria-label={t("daysPerWeek")}>
                {[1, 2, 3, 4, 5, 6, 7].map((n) => (
                  <button
                    key={n}
                    type="button"
                    aria-pressed={days === n}
                    onClick={() => setDays(n)}
                    className={
                      days === n
                        ? "h-9 w-9 rounded-lg border border-[var(--stride-accent,#6366f1)] bg-[var(--stride-accent,#6366f1)] text-sm font-medium text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                        : "h-9 w-9 rounded-lg border border-white/10 bg-black/30 text-sm text-slate-400 hover:border-white/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                    }
                  >
                    {n}
                  </button>
                ))}
              </div>
            </div>
            <div className="mt-4 flex items-center justify-between text-sm">
              <span className="text-slate-400">{t("frequency")}</span>
              <span className="text-white">{(editing.frequency ?? "daily") === "daily" ? t("daily") : editing.frequency}</span>
            </div>
            {editing.reminderEnabled && editing.reminderTime && (
              <div className="mt-2 flex items-center justify-between text-sm">
                <span className="text-slate-400">{t("reminder")}</span>
                <span className="text-slate-400">
                  <bdi dir="ltr" className="text-white">{editing.reminderTime}</bdi>
                  {" · "}
                  <span className="text-xs text-slate-400">{t("desktopOnly")}</span>
                </span>
              </div>
            )}
            <div className="mt-5 flex justify-end gap-2">
              <Button type="button" variant="outline" size="sm" onClick={closeEditor}>
                {t("cancel")}
              </Button>
              <Button type="button" variant="accent" size="sm" onClick={saveEditor} className="focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-offset-[#0c0c14]">
                {t("save")}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
