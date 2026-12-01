"use client";

import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import { arrayMove, SortableContext, sortableKeyboardCoordinates, verticalListSortingStrategy } from "@dnd-kit/sortable";
import {
  useTaskStore,
  useStrideStore,
  toDateKey,
  parseAddBar,
  parseQuickAdd,
  isSmartQuickAddEnabled,
  disableKind,
  enableKind,
  toTaskRepeatFields,
  formatTimeOfDay,
  parseTimeOfDay,
  evaluateFilter,
} from "@stride/shared";
import type { StrideTask, QuickKind, QuickMatchLike, RepeatRule, WeekdayNum, FilterGroup } from "@stride/shared";
import { useMemo, useState } from "react";
import { SortableTaskRow } from "@/components/app/tasks/SortableTaskRow";
import SavedFilters from "@/components/app/SavedFilters";
import { Button } from "@/components/ui/button";
import { useT, useLang } from "@/lib/i18n";

const KIND_KEYS: Record<QuickKind, "kindDate" | "kindTime" | "kindRepeat" | "kindPriority" | "kindTag"> = {
  date: "kindDate",
  time: "kindTime",
  repeat: "kindRepeat",
  priority: "kindPriority",
  tag: "kindTag",
};

export default function TasksPage() {
  const { tasks, setTasks, createTask, updateTask, deleteTask } = useTaskStore();
  const smartQuickAddOn = useStrideStore((s) => isSmartQuickAddEnabled(s.settings));
  const t = useT();
  const lang = useLang();
  const [filter, setFilter] = useState<"all" | "open" | "done">("all");
  const [title, setTitle] = useState("");
  // 7b-4 (T01): smart quick add. Parses dates/times/repeats/priorities/#tags
  // out of the title with the shared en+ar parser; a chip cancel disables the
  // kind and re-parses, so the phrase stays literal in the title.
  const [disabledKinds, setDisabledKinds] = useState<QuickKind[]>([]);

  // A saved filter (this device only for now) replaces the all/open/done switch while it is active.
  const [saved, setSaved] = useState<{ id: string; group: FilterGroup } | null>(null);

  const list = useMemo(() => {
    let arr = tasks;
    if (saved) {
      const today = toDateKey();
      arr = arr.filter((x) =>
        evaluateFilter(saved.group, { listId: x.folderId ?? null, tags: x.tags, priority: x.priority, dueDate: x.dueDate ?? null, status: x.done ? "done" : "open", subtasks: x.subtasks }, today)
      );
      return [...arr].sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0));
    }
    if (filter === "open") arr = arr.filter((x) => !x.done);
    if (filter === "done") arr = arr.filter((x) => x.done);
    return [...arr].sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0));
  }, [tasks, filter, saved]);

  const parsed = useMemo(
    () => parseAddBar(title, (input, opts) => parseQuickAdd(input, { ...opts, workWeek: opts.workWeek as WeekdayNum[] | undefined }), toDateKey(), { enabled: smartQuickAddOn, disabled: disabledKinds }),
    [title, disabledKinds, smartQuickAddOn]
  );

  // Chip labels show the EFFECTIVE value that will be saved (not the raw
  // phrase), so what you see is what the task gets.
  const chipValue = (m: QuickMatchLike): string => {
    if (m.kind === "date" && parsed.dueDate) return parsed.dueDate;
    if (m.kind === "time" && parsed.dueTime) {
      const mins = parseTimeOfDay(parsed.dueTime);
      return mins != null ? formatTimeOfDay(mins, "12h", lang) : parsed.dueTime;
    }
    if (m.kind === "priority" && parsed.priority)
      return t(parsed.priority === "low" ? "pLow" : parsed.priority === "high" ? "pHigh" : parsed.priority === "urgent" ? "pUrgent" : "pMed");
    return m.text;
  };

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const onDragEnd = (e: DragEndEvent) => {
    const { active, over } = e;
    if (!over || active.id === over.id) return;
    const ids = list.map((x) => x.id);
    const oldIndex = ids.indexOf(String(active.id));
    const newIndex = ids.indexOf(String(over.id));
    if (oldIndex < 0 || newIndex < 0) return;
    const newOrder = arrayMove(ids, oldIndex, newIndex);
    const orderMap = new Map(newOrder.map((id, i) => [id, i]));
    setTasks((prev) =>
      prev.map((t) => (orderMap.has(t.id) ? { ...t, order: (orderMap.get(t.id) ?? 0) + 1 } : t))
    );
  };

  const add = () => {
    const v = title.trim();
    if (!v) return;
    const p = parsed.smart ? parsed : null;
    const due = p?.dueDate || toDateKey();
    createTask({
      title: p?.title || v,
      folderId: "my_life",
      priority: (p?.priority as StrideTask["priority"]) || "medium",
      startDate: due,
      dueDate: due,
      dueTime: p?.dueTime || "",
      ...(p?.repeatRule ? toTaskRepeatFields(p.repeatRule as RepeatRule) : { repeat: "none" }),
      tags: p?.tags ?? [],
      subtasks: [],
      done: false,
    });
    setTitle("");
    setDisabledKinds([]);
  };

  return (
    <div className="me-auto max-w-3xl space-y-6 pe-3">
      <div>
        <h1 className="ps-2 text-2xl font-bold text-white">{t("tasks")}</h1>
        <p className="ps-2 text-slate-400">{t("tasksSub")}</p>
      </div>
      <div className="flex flex-wrap gap-2">
        {(["all", "open", "done"] as const).map((f) => (
          <Button key={f} variant={!saved && filter === f ? "accent" : "outline"} size="sm" type="button" onClick={() => { setSaved(null); setFilter(f); }}>
            {t(f === "all" ? "fAll" : f === "open" ? "fOpen" : "fDone")}
          </Button>
        ))}
      </div>
      <SavedFilters status={filter} activeId={saved?.id ?? null} onSelect={(id, group) => setSaved(id && group ? { id, group } : null)} />
      <div className="space-y-2">
        <div className="flex gap-2">
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.nativeEvent.isComposing) add(); }}
            placeholder={t("quickAddExample")}
            className="flex-1 rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm text-white"
          />
          <Button variant="accent" type="button" onClick={add}>
            {t("add")}
          </Button>
        </div>
        {parsed.smart && parsed.matches.length > 0 && (
          <div data-testid="quick-add-chips" className="flex flex-wrap items-center gap-1.5">
            {parsed.matches.map((m, i) => (
              <span
                key={i}
                className="stride-chip inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-semibold"
              >
                <span>{t(KIND_KEYS[m.kind])}:</span>
                <span>{chipValue(m)}</span>
                <button
                  type="button"
                  aria-label={`cancel ${m.kind}`}
                  onClick={() => setDisabledKinds((d) => disableKind(d, m.kind))}
                  className="leading-none"
                >
                  ×
                </button>
              </span>
            ))}
            {disabledKinds.map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => setDisabledKinds((d) => enableKind(d, k))}
                className="stride-chip stride-chip-restore rounded-full px-2 py-0.5 text-[11px] font-semibold"
              >
                {t("restoreKind")} {t(KIND_KEYS[k])}
              </button>
            ))}
          </div>
        )}
      </div>
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
        <SortableContext items={list.map((x) => x.id)} strategy={verticalListSortingStrategy}>
          <ul className="space-y-2">
            {list.map((tk: StrideTask) => (
              <SortableTaskRow key={tk.id} task={tk} onToggle={() => updateTask(tk.id, { done: !tk.done, completedOn: !tk.done ? toDateKey() : null })} onDelete={() => deleteTask(tk.id)} />
            ))}
          </ul>
        </SortableContext>
      </DndContext>
      {list.length === 0 && <p className="text-center text-slate-500">{t("noTasks")}</p>}
    </div>
  );
}
