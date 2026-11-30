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
import { SortableContext, sortableKeyboardCoordinates, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { makeSubId, useStrideStore, useTaskStore } from "@stride/shared";
import { useMemo, useState } from "react";
import { WebTaskRow } from "@/components/app/tasks/WebTaskRow";
import { defaultFolderId, folderName, folderOptions } from "@/components/app/tasks/taskFolders";
import { reorderWithinVisible, sortTasks } from "@/components/app/tasks/taskOrder";
import { INPUT_CLASS, useTaskText } from "@/components/app/tasks/taskText";
import { Button } from "@/components/ui/button";
import { useT } from "@/lib/i18n";
import { toDateKey } from "@stride/shared";
import type { StrideTask, SubtaskNode } from "@stride/shared";

export default function TasksPage() {
  const { tasks, setTasks, createTask, updateTask, deleteTask } = useTaskStore();
  const folders = useStrideStore((s) => s.folders);
  const lang = useStrideStore((s) => s.settings.lang);
  const t = useT();
  const tt = useTaskText();
  const [filter, setFilter] = useState<"all" | "open" | "done">("all");
  const [folderFilter, setFolderFilter] = useState("");
  const [title, setTitle] = useState("");
  const [folderPick, setFolderPick] = useState("");
  const [priority, setPriority] = useState("medium");
  const [startDate, setStartDate] = useState(toDateKey());
  const [dueDate, setDueDate] = useState(toDateKey());
  const [tagsText, setTagsText] = useState("");
  const [subsText, setSubsText] = useState("");
  const [showMore, setShowMore] = useState(false);

  const options = useMemo(() => folderOptions(folders, lang), [folders, lang]);
  const folderById = useMemo(() => new Map(folders.map((f) => [f.id, f])), [folders]);
  // The user's pick wins while that folder still exists; otherwise fall back to the default folder.
  const effectiveFolder = folderPick && (folders.length === 0 || folderById.has(folderPick)) ? folderPick : defaultFolderId(folders);

  // A folder filter on a folder that no longer exists (for example deleted on another device) is ignored, so the list
  // cannot go empty behind a select that no longer offers that folder.
  const effectiveFilter = folderFilter && folderById.has(folderFilter) ? folderFilter : "";

  const list = useMemo(() => {
    let arr = tasks;
    if (filter === "open") arr = arr.filter((x) => !x.done);
    if (filter === "done") arr = arr.filter((x) => x.done);
    if (effectiveFilter) arr = arr.filter((x) => x.folderId === effectiveFilter);
    return sortTasks(arr);
  }, [tasks, filter, effectiveFilter]);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const onDragEnd = (e: DragEndEvent) => {
    const { active, over } = e;
    if (!over || active.id === over.id) return;
    // Only the slots held by visible tasks are permuted, so an active filter never collides with hidden tasks.
    const changes = reorderWithinVisible(
      tasks,
      list.map((x) => x.id),
      String(active.id),
      String(over.id)
    );
    if (changes.size === 0) return;
    setTasks((prev) =>
      prev.map((tk) => {
        const next = changes.get(tk.id);
        return next === undefined ? tk : { ...tk, order: next };
      })
    );
  };

  const add = () => {
    const v = title.trim();
    if (!v) return;
    const tags = Array.from(
      new Set(
        tagsText
          .split(/[,،]/)
          .map((s) => s.trim())
          .filter(Boolean)
      )
    );
    const subtasks: SubtaskNode[] = subsText
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean)
      .map((s) => ({ id: makeSubId(), title: s, done: false, subtasks: [] }));
    createTask({
      title: v,
      folderId: effectiveFolder,
      priority,
      startDate: startDate || toDateKey(),
      dueDate: dueDate || toDateKey(),
      tags,
      subtasks,
      done: false,
    });
    setTitle("");
    setTagsText("");
    setSubsText("");
  };

  const labelFor = (tk: StrideTask) => {
    const f = tk.folderId ? folderById.get(tk.folderId) : undefined;
    return f ? folderName(f, lang) : "";
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">{t("tasks")}</h1>
        <p className="text-slate-400">{t("tasksSub")}</p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {(["all", "open", "done"] as const).map((f) => (
          <Button key={f} variant={filter === f ? "accent" : "outline"} size="sm" type="button" aria-pressed={filter === f} onClick={() => setFilter(f)}>
            {t(f === "all" ? "fAll" : f === "open" ? "fOpen" : "fDone")}
          </Button>
        ))}
        {options.length > 0 && (
          <select
            className={`${INPUT_CLASS} ms-auto py-1`}
            value={effectiveFilter}
            onChange={(e) => setFolderFilter(e.target.value)}
            aria-label={tt("folder")}
          >
            <option value="">{tt("allFolders")}</option>
            {options.map((o) => (
              <option key={o.id} value={o.id}>
                {o.label}
              </option>
            ))}
          </select>
        )}
      </div>
      <div className="space-y-2">
        <div className="flex gap-2">
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.nativeEvent.isComposing) add(); }}
            placeholder={t("newTask")}
            aria-label={t("newTask")}
            className={`${INPUT_CLASS} min-w-0 flex-1`}
          />
          <Button variant="accent" type="button" onClick={add}>
            {t("add")}
          </Button>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            className={`${INPUT_CLASS} py-1`}
            value={effectiveFolder}
            onChange={(e) => setFolderPick(e.target.value)}
            aria-label={tt("folder")}
          >
            {options.length === 0 && <option value={effectiveFolder}>{effectiveFolder}</option>}
            {options.map((o) => (
              <option key={o.id} value={o.id}>
                {o.label}
              </option>
            ))}
          </select>
          <select className={`${INPUT_CLASS} py-1`} value={priority} onChange={(e) => setPriority(e.target.value)} aria-label={tt("priority")}>
            <option value="low">{tt("low")}</option>
            <option value="medium">{tt("medium")}</option>
            <option value="high">{tt("high")}</option>
            <option value="urgent">{tt("urgent")}</option>
          </select>
          <button type="button" className="text-xs text-slate-400 hover:text-white" onClick={() => setShowMore((v) => !v)} aria-expanded={showMore}>
            {showMore ? tt("less") : tt("more")}
          </button>
        </div>
        {showMore && (
          <div className="grid gap-2 sm:grid-cols-2">
            <label className="space-y-1">
              <span className="text-xs text-slate-400">{tt("start")}</span>
              <input type="date" className={`${INPUT_CLASS} w-full`} value={startDate} onChange={(e) => setStartDate(e.target.value)} />
            </label>
            <label className="space-y-1">
              <span className="text-xs text-slate-400">{tt("due")}</span>
              <input type="date" className={`${INPUT_CLASS} w-full`} value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
            </label>
            <label className="space-y-1 sm:col-span-2">
              <span className="text-xs text-slate-400">{tt("tags")}</span>
              <input className={`${INPUT_CLASS} w-full`} value={tagsText} onChange={(e) => setTagsText(e.target.value)} />
            </label>
            <label className="space-y-1 sm:col-span-2">
              <span className="text-xs text-slate-400">{tt("subtasksOnePerLine")}</span>
              <textarea rows={3} className={`${INPUT_CLASS} w-full`} value={subsText} onChange={(e) => setSubsText(e.target.value)} />
            </label>
          </div>
        )}
      </div>
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
        <SortableContext items={list.map((x) => x.id)} strategy={verticalListSortingStrategy}>
          <ul className="space-y-2">
            {list.map((tk: StrideTask) => (
              <WebTaskRow
                key={tk.id}
                task={tk}
                folderLabel={labelFor(tk)}
                onToggle={() => updateTask(tk.id, { done: !tk.done, completedOn: !tk.done ? toDateKey() : null })}
                onDelete={() => { if (window.confirm(tt("confirmDeleteTask"))) deleteTask(tk.id); }}
              />
            ))}
          </ul>
        </SortableContext>
      </DndContext>
      {list.length === 0 && <p className="text-center text-slate-500">{t("noTasks")}</p>}
    </div>
  );
}
