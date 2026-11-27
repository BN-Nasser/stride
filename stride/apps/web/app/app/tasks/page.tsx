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
import { useTaskStore } from "@stride/shared";
import { useMemo, useState } from "react";
import { SortableTaskRow } from "@/components/app/tasks/SortableTaskRow";
import { Button } from "@/components/ui/button";
import { useT } from "@/lib/i18n";
import { toDateKey } from "@stride/shared";
import type { StrideTask } from "@stride/shared";

export default function TasksPage() {
  const { tasks, setTasks, createTask, updateTask, deleteTask } = useTaskStore();
  const t = useT();
  const [filter, setFilter] = useState<"all" | "open" | "done">("all");
  const [title, setTitle] = useState("");

  const list = useMemo(() => {
    let arr = tasks;
    if (filter === "open") arr = arr.filter((x) => !x.done);
    if (filter === "done") arr = arr.filter((x) => x.done);
    return [...arr].sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0));
  }, [tasks, filter]);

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
    createTask({
      title: v,
      folderId: "my_life",
      priority: "medium",
      startDate: toDateKey(),
      dueDate: toDateKey(),
      tags: [],
      subtasks: [],
      done: false,
    });
    setTitle("");
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">{t("tasks")}</h1>
        <p className="text-slate-400">{t("tasksSub")}</p>
      </div>
      <div className="flex flex-wrap gap-2">
        {(["all", "open", "done"] as const).map((f) => (
          <Button key={f} variant={filter === f ? "accent" : "outline"} size="sm" type="button" onClick={() => setFilter(f)}>
            {t(f === "all" ? "fAll" : f === "open" ? "fOpen" : "fDone")}
          </Button>
        ))}
      </div>
      <div className="flex gap-2">
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.nativeEvent.isComposing) add(); }}
          placeholder={t("newTask")}
          className="flex-1 rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm text-white"
        />
        <Button variant="accent" type="button" onClick={add}>
          {t("add")}
        </Button>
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

