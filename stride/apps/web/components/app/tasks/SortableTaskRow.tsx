"use client";

import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import type { StrideTask } from "@stride/shared";
import { useTaskStore, flatSubsDeep, countSubDeep, MAX_SUBTASK_DEPTH } from "@stride/shared";
import { GripVertical, Check, ChevronDown, ChevronLeft, Plus, X } from "lucide-react";
import { useState } from "react";
import { useT } from "@/lib/i18n";
import { Button } from "@/components/ui/button";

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
  const { addSubtask, toggleSubtask, removeSubtask } = useTaskStore();
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: task.id });
  // 7b-4 (T05): expandable subtask editor. Rendering is flat (flatSubsDeep)
  // with depth indent; edits go through the store's deep helpers.
  const [open, setOpen] = useState(false);
  const [subInput, setSubInput] = useState("");
  const [childFor, setChildFor] = useState<string | null>(null);
  const [childInput, setChildInput] = useState("");
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.6 : 1,
  };

  const subs = task.subtasks || [];
  const { done, total } = countSubDeep(subs);
  const flat = open ? flatSubsDeep(subs) : [];
  const CollapseIcon = open ? ChevronDown : ChevronLeft; // ChevronLeft points "forward" in RTL, and html[dir=rtl] flips it below.

  const addTop = () => {
    const v = subInput.trim();
    if (!v) return;
    addSubtask(task.id, v, null);
    setSubInput("");
  };
  const addChild = (parentId: string) => {
    const v = childInput.trim();
    if (!v) return;
    addSubtask(task.id, v, parentId);
    setChildInput("");
    setChildFor(null);
  };

  return (
    <li
      ref={setNodeRef}
      style={style}
      className="rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2"
    >
      <div className="flex items-center gap-3">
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
        {total > 0 && (
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-label={t("subtasks")}
            className="flex items-center gap-1 text-[11px] text-slate-500 hover:text-slate-300"
          >
            <CollapseIcon className="h-3.5 w-3.5 rtl:-scale-x-100" aria-hidden="true" />
            <span>
              {done}/{total}
            </span>
          </button>
        )}
        {total === 0 && (
          <button
            type="button"
            onClick={() => setOpen(true)}
            aria-label={t("addSubtask")}
            className="text-slate-600 hover:text-slate-300"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        )}
        <span className="text-[10px] uppercase text-slate-600">{t(task.priority === "low" ? "pLow" : task.priority === "high" ? "pHigh" : task.priority === "urgent" ? "pUrgent" : "pMed")}</span>
        <button type="button" onClick={onDelete} className="text-xs text-red-400 hover:underline">
          {t("delete")}
        </button>
      </div>
      {open && (
        <div className="mt-2 space-y-1 border-t border-white/5 pt-2">
          {flat.map((s) => (
            <div key={s.id}>
              <div
                className="flex items-center gap-2 py-0.5"
                style={{ paddingInlineStart: `${s._depth * 16 + 36}px` }}
              >
                <button
                  type="button"
                  onClick={() => toggleSubtask(task.id, s.id)}
                  aria-label={t("toggleDone")}
                  className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                    s.done ? "border-emerald-500 bg-emerald-500/20 text-emerald-400" : "border-slate-600"
                  }`}
                >
                  {s.done ? <Check className="h-3 w-3" aria-hidden="true" /> : null}
                </button>
                <span className={`flex-1 text-xs ${s.done ? "text-slate-500 line-through" : "text-slate-200"}`}>{s.title}</span>
                {s._depth < MAX_SUBTASK_DEPTH - 1 && (
                  <button
                    type="button"
                    onClick={() => { setChildFor(childFor === s.id ? null : s.id); setChildInput(""); }}
                    aria-label={t("addChildSubtask")}
                    className="text-slate-600 hover:text-slate-300"
                  >
                    <Plus className="h-3 w-3" aria-hidden="true" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => removeSubtask(task.id, s.id)}
                  aria-label={t("removeSubtask")}
                  className="text-slate-600 hover:text-red-400"
                >
                  <X className="h-3 w-3" aria-hidden="true" />
                </button>
              </div>
              {childFor === s.id && (
                <div className="flex items-center gap-2 py-0.5" style={{ paddingInlineStart: `${(s._depth + 1) * 16 + 36}px` }}>
                  <input
                    autoFocus
                    value={childInput}
                    onChange={(e) => setChildInput(e.target.value)}
                    onKeyDown={(e) => { if (e.key === "Enter" && !e.nativeEvent.isComposing) addChild(s.id); if (e.key === "Escape") setChildFor(null); }}
                    placeholder={t("addSubtask")}
                    className="flex-1 rounded border border-white/10 bg-black/30 px-2 py-1 text-xs text-white"
                  />
                  <Button variant="outline" size="sm" type="button" onClick={() => addChild(s.id)}>
                    {t("add")}
                  </Button>
                </div>
              )}
            </div>
          ))}
          <div className="flex items-center gap-2 pt-1" style={{ paddingInlineStart: "36px" }}>
            <input
              value={subInput}
              onChange={(e) => setSubInput(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter" && !e.nativeEvent.isComposing) addTop(); }}
              placeholder={t("addSubtask")}
              className="flex-1 rounded border border-white/10 bg-black/30 px-2 py-1 text-xs text-white"
            />
            <Button variant="outline" size="sm" type="button" onClick={addTop}>
              {t("add")}
            </Button>
          </div>
        </div>
      )}
    </li>
  );
}
