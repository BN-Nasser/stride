"use client";

import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import type { StrideTask } from "@stride/shared";
import { GripVertical, Check } from "lucide-react";
import { useT } from "@/lib/i18n";

export function SortableTaskRow({
  task,
  onToggle,
  onDelete,
}: {
  task: StrideTask;
  onToggle: () => void;
  onDelete: () => void;
}) {
  const t = useT();
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: task.id });
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.6 : 1,
  };

  return (
    <li
      ref={setNodeRef}
      style={style}
      className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2"
    >
      <button type="button" className="cursor-grab text-slate-500" {...attributes} {...listeners}>
        <GripVertical className="h-4 w-4" />
      </button>
      <button
        type="button"
        onClick={onToggle}
        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md border ${
          task.done ? "border-emerald-500 bg-emerald-500/20 text-emerald-400" : "border-slate-600"
        }`}
        aria-label={t("toggleDone")}
      >
        {task.done ? <Check className="h-4 w-4" aria-hidden="true" /> : null}
      </button>
      <span className={`flex-1 text-sm ${task.done ? "text-slate-500 line-through" : "text-slate-100"}`}>{task.title}</span>
      <span className="text-[10px] uppercase text-slate-600">{t(task.priority === "low" ? "pLow" : task.priority === "high" ? "pHigh" : task.priority === "urgent" ? "pUrgent" : "pMed")}</span>
      <button type="button" onClick={onDelete} className="text-xs text-red-400 hover:underline">
        {t("delete")}
      </button>
    </li>
  );
}

