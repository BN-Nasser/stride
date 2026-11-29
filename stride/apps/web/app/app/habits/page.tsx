"use client";

import { habitDoneAt, toDateKey, useHabitStore, useStrideStore } from "@stride/shared";
import { Button } from "@/components/ui/button";
import { useState } from "react";
import { Check } from "lucide-react";
import { useT } from "@/lib/i18n";
import { useHabitText } from "@/components/app/habits/habitText";

/** Local day keys for the last `n` days, oldest first. */
function lastDays(n: number): string[] {
  const out: string[] = [];
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    out.push(toDateKey(d));
  }
  return out;
}

export default function HabitsPage() {
  const { habitDefs, habits, markHabitDone, createHabit, deleteHabit } = useHabitStore();
  const t = useT();
  const ht = useHabitText();
  const lang = useStrideStore((s) => s.settings.lang);
  const [name, setName] = useState("");
  const today = toDateKey();
  const days = lastDays(7);
  const visible = habitDefs.filter((h) => !h.archived);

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

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">{t("habits")}</h1>
        <p className="text-slate-400">{t("habitsSub")}</p>
      </div>
      <div className="flex gap-2">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.nativeEvent.isComposing) add(); }}
          placeholder={t("newHabit")}
          aria-label={t("newHabit")}
          className="min-w-0 flex-1 rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm text-white"
        />
        <Button variant="accent" type="button" onClick={add}>
          {t("add")}
        </Button>
      </div>
      <ul className="space-y-3">
        {visible.map((h) => {
          const done = habitDoneAt(habits, h.id, today);
          const label = (lang === "ar" ? h.nameAr || h.name || h.nameEn : h.nameEn || h.name || h.nameAr) || h.id;
          return (
            <li key={h.id} className="rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3">
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="truncate font-medium text-white">{label}</div>
                  <div className="text-xs text-slate-500">{(h.frequency ?? "daily") === "daily" ? t("daily") : h.frequency}</div>
                </div>
                <div className="flex items-center gap-2">
                  <Button type="button" variant={done ? "accent" : "outline"} size="sm" aria-pressed={done} aria-label={`${done ? t("doneBtn") : t("markDone")}: ${label}`} onClick={() => markHabitDone(h.id, today, !done)}>
                    {done ? (<><Check className="me-1 h-4 w-4" aria-hidden="true" />{t("doneBtn")}</>) : t("markDone")}
                  </Button>
                  <button
                    type="button"
                    className="p-1 text-xs text-red-400 hover:underline"
                    aria-label={`${ht("remove")}: ${label}`}
                    onClick={() => {
                      if (window.confirm(ht("confirmDelete"))) deleteHabit(h.id);
                    }}
                  >
                    {ht("remove")}
                  </button>
                </div>
              </div>
              <div className="mt-3 flex items-center gap-1.5" role="group" aria-label={`${label}: ${ht("last7")}`}>
                {days.map((day) => {
                  const on = habitDoneAt(habits, h.id, day);
                  return (
                    <button
                      key={day}
                      type="button"
                      title={`${day} · ${on ? ht("dayDone") : ht("dayMissed")}`}
                      aria-pressed={on}
                      aria-label={`${label} · ${day} · ${on ? ht("dayDone") : ht("dayMissed")}`}
                      onClick={() => markHabitDone(h.id, day, !on)}
                      className={`h-7 w-7 rounded-md border text-[9px] ${on ? "border-emerald-500 bg-emerald-500/30" : "border-white/10 bg-black/20"} ${day === today ? "ring-1 ring-white/30" : ""}`}
                    />
                  );
                })}
              </div>
            </li>
          );
        })}
      </ul>
      {visible.length === 0 && <p className="text-center text-slate-500">{t("noHabits")}</p>}
    </div>
  );
}
