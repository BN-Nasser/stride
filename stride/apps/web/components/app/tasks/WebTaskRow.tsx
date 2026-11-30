"use client";

import { useState } from "react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { calculateProgressDeep } from "@stride/shared";
import type { StrideTask } from "@stride/shared";
import { GripVertical, Check, ChevronDown, ChevronRight } from "lucide-react";
import { useT } from "@/lib/i18n";
import { TaskDetails } from "./TaskDetails";
import { useTaskText } from "./taskText";

/** Web task row: same look as SortableTaskRow plus folder badge, subtask progress and an expandable editor. */
export function WebTaskRow({
  task,
  folderLabel,
  onToggle,
  onDelete,
}: {
  task: StrideTask;
  folderLabel?: string;
  onToggle: () => void;
  onDelete: () => void;
}) {
  const t = useT();
  const tt = useTaskText();
  const [open, setOpen] = useState(false);
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: task.id });
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.6 : 1,
  };
  const prog = calculateProgressDeep(task.subtasks ?? []);

  return (
    <li ref={setNodeRef} style={style} className="rounded-xl border border-white/10 bg-white/[0.03]">
      <div className="flex items-center gap-3 px-3 py-2">
        <button type="button" className="cursor-grab touch-none p-1 text-slate-500" aria-label={`${tt("dragHandle")}: ${task.title}`} {...attributes} {...listeners}>
          <GripVertical className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={onToggle}
          className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md border ${
            task.done ? "border-emerald-500 bg-emerald-500/20 text-emerald-400" : "border-slate-600"
          }`}
          aria-label={`${t("toggleDone")}: ${task.title}`}
          aria-pressed={task.done}
        >
          {task.done ? <Check className="h-4 w-4" aria-hidden="true" /> : null}
        </button>
        <div className="min-w-0 flex-1">
          <div className={`break-words text-sm ${task.done ? "text-slate-500 line-through" : "text-slate-100"}`}>{task.title}</div>
          {(folderLabel || task.dueDate || prog.total > 0) && (
            <div className="mt-0.5 flex flex-wrap gap-x-3 text-[11px] text-slate-500">
              {folderLabel && <span>{folderLabel}</span>}
              {task.dueDate && <span>{task.dueDate}</span>}
              {prog.total > 0 && (
                <span>
                  {prog.done}/{prog.total}
                </span>
              )}
            </div>
          )}
        </div>
        <span className="text-[10px] uppercase text-slate-600">
          {t(task.priority === "low" ? "pLow" : task.priority === "high" ? "pHigh" : task.priority === "urgent" ? "pUrgent" : "pMed")}
        </span>
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="p-1 text-slate-400 hover:text-white"
          aria-expanded={open}
          aria-label={`${open ? tt("hideDetails") : tt("details")}: ${task.title}`}
        >
          {open ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4 rtl:rotate-180" />}
        </button>
        <button type="button" onClick={onDelete} className="p-1 text-xs text-red-400 hover:underline" aria-label={`${t("delete")}: ${task.title}`}>
          {t("delete")}
        </button>
      </div>
      {open && <TaskDetails task={task} />}
    </li>
  );
}
