"use client";

import { useHabitStore } from "@stride/shared";
import { toDateKey } from "@stride/shared";
import { Button } from "@/components/ui/button";
import { useState } from "react";
import { Check } from "lucide-react";
import { useT } from "@/lib/i18n";

export default function HabitsPage() {
  const { habitDefs, habits, toggleHabit, createHabit } = useHabitStore();
  const habitMap = habits as Record<string, Record<string, boolean>>;
  const t = useT();
  const [name, setName] = useState("");
  const today = toDateKey();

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
          const done = Boolean(habitMap?.[h.id]?.[today]);
          return (
            <li key={h.id} className="flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3">
              <div>
                <div className="font-medium text-white">{h.nameEn || h.name}</div>
                <div className="text-xs text-slate-500">{(h.frequency ?? "daily") === "daily" ? t("daily") : h.frequency}</div>
              </div>
              <Button type="button" variant={done ? "accent" : "outline"} size="sm" onClick={() => toggleHabit(h.id, today, done, h.target)}>
                {done ? (<><Check className="me-1 h-4 w-4" aria-hidden="true" />{t("doneBtn")}</>) : t("markDone")}
              </Button>
            </li>
          );
        })}
      </ul>
      {habitDefs.length === 0 && <p className="text-center text-slate-500">{t("noHabits")}</p>}
    </div>
  );
}

