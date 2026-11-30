"use client";

import { useEffect, useRef, useState } from "react";
import { flatSubsDeep, useStrideStore, useTaskStore } from "@stride/shared";
import type { StrideTask } from "@stride/shared";
import { folderOptions } from "./taskFolders";
import { INPUT_CLASS, useTaskText } from "./taskText";

function parseTags(raw: string): string[] {
  const seen = new Set<string>();
  raw
    .split(/[,،]/)
    .map((s) => s.trim())
    .filter(Boolean)
    .forEach((s) => seen.add(s));
  return Array.from(seen);
}

/** Expanded editor for one task: folder, priority, dates, tags, note and subtasks. */
export function TaskDetails({ task }: { task: StrideTask }) {
  const tt = useTaskText();
  const { updateTask, addSubtask, toggleSubtask, removeSubtask } = useTaskStore();
  const folders = useStrideStore((s) => s.folders);
  const lang = useStrideStore((s) => s.settings.lang);
  const [tagsText, setTagsText] = useState((task.tags ?? []).join(", "));
  const [noteText, setNoteText] = useState(task.note ?? "");
  const [subTitle, setSubTitle] = useState("");
  // A sync update must not overwrite text the user is typing right now. While a field has focus, incoming values are
  // ignored; the blur handler saves the typed value, and the store value then flows back in.
  // Each ref holds the text the field had when it got focus (null = not focused). A blur only saves when the user
  // changed the text from that baseline, so an untouched field never overwrites a newer remote value.
  const tagsFocused = useRef<string | null>(null);
  const noteFocused = useRef<string | null>(null);
  const taskIdRef = useRef(task.id);

  // Another task was selected: drop focus state and drafts so the old task's text is never applied to the new one.
  useEffect(() => {
    if (taskIdRef.current === task.id) return;
    taskIdRef.current = task.id;
    tagsFocused.current = null;
    noteFocused.current = null;
    setTagsText((task.tags ?? []).join(", "));
    setNoteText(task.note ?? "");
    setSubTitle("");
  }, [task.id, task.tags, task.note]);

  useEffect(() => {
    if (tagsFocused.current === null) setTagsText((task.tags ?? []).join(", "));
  }, [task.tags]);
  useEffect(() => {
    if (noteFocused.current === null) setNoteText(task.note ?? "");
  }, [task.note]);

  const options = folderOptions(folders, lang);
  const hasCurrent = !task.folderId || options.some((o) => o.id === task.folderId);
  const subs = flatSubsDeep(task.subtasks ?? []);

  const addSub = () => {
    const v = subTitle.trim();
    if (!v) return;
    addSubtask(task.id, v, null);
    setSubTitle("");
  };

  return (
    <div className="space-y-3 border-t border-white/10 px-3 py-3 text-sm">
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="space-y-1">
          <span className="text-xs text-slate-400">{tt("folder")}</span>
          <select
            className={`${INPUT_CLASS} w-full`}
            value={task.folderId ?? ""}
            onChange={(e) => updateTask(task.id, { folderId: e.target.value || undefined })}
          >
            <option value="">{tt("noFolder")}</option>
            {!hasCurrent && <option value={task.folderId}>{task.folderId}</option>}
            {options.map((o) => (
              <option key={o.id} value={o.id}>
                {o.label}
              </option>
            ))}
          </select>
        </label>
        <label className="space-y-1">
          <span className="text-xs text-slate-400">{tt("priority")}</span>
          <select
            className={`${INPUT_CLASS} w-full`}
            value={task.priority}
            onChange={(e) => updateTask(task.id, { priority: e.target.value })}
          >
            <option value="low">{tt("low")}</option>
            <option value="medium">{tt("medium")}</option>
            <option value="high">{tt("high")}</option>
            <option value="urgent">{tt("urgent")}</option>
          </select>
        </label>
        <label className="space-y-1">
          <span className="text-xs text-slate-400">{tt("start")}</span>
          <input
            type="date"
            className={`${INPUT_CLASS} w-full`}
            value={task.startDate ?? ""}
            onChange={(e) => updateTask(task.id, { startDate: e.target.value })}
          />
        </label>
        <label className="space-y-1">
          <span className="text-xs text-slate-400">{tt("due")}</span>
          <input
            type="date"
            className={`${INPUT_CLASS} w-full`}
            value={task.dueDate ?? ""}
            onChange={(e) => updateTask(task.id, { dueDate: e.target.value })}
          />
        </label>
        <label className="space-y-1">
          <span className="text-xs text-slate-400">{tt("dueTime")}</span>
          <input
            type="time"
            className={`${INPUT_CLASS} w-full`}
            value={task.dueTime ?? ""}
            onChange={(e) => updateTask(task.id, { dueTime: e.target.value })}
          />
        </label>
        <label className="space-y-1">
          <span className="text-xs text-slate-400">{tt("tags")}</span>
          <input
            className={`${INPUT_CLASS} w-full`}
            value={tagsText}
            onChange={(e) => setTagsText(e.target.value)}
            onFocus={() => {
              tagsFocused.current = tagsText;
            }}
            onBlur={() => {
              const base = tagsFocused.current;
              tagsFocused.current = null;
              if (base !== null && tagsText !== base && taskIdRef.current === task.id) {
                updateTask(task.id, { tags: parseTags(tagsText) });
              } else {
                setTagsText((task.tags ?? []).join(", "));
              }
            }}
          />
        </label>
      </div>
      <label className="block space-y-1">
        <span className="text-xs text-slate-400">{tt("note")}</span>
        <textarea
          rows={2}
          className={`${INPUT_CLASS} w-full`}
          value={noteText}
          onChange={(e) => setNoteText(e.target.value)}
          onFocus={() => {
            noteFocused.current = noteText;
          }}
          onBlur={() => {
            const base = noteFocused.current;
            noteFocused.current = null;
            if (base !== null && noteText !== base && taskIdRef.current === task.id) {
              updateTask(task.id, { note: noteText });
            } else {
              setNoteText(task.note ?? "");
            }
          }}
        />
      </label>
      <div className="space-y-2">
        <div className="text-xs text-slate-400">{tt("subtasks")}</div>
        <ul className="space-y-1">
          {subs.map((s) => (
            <li key={s.id} className="flex items-center gap-2" style={{ paddingInlineStart: s._depth * 16 }}>
              <input type="checkbox" checked={s.done} onChange={() => toggleSubtask(task.id, s.id)} aria-label={s.title} />
              <span className={`flex-1 ${s.done ? "text-slate-500 line-through" : "text-slate-200"}`}>{s.title}</span>
              <button type="button" className="p-1 text-xs text-red-400 hover:underline" aria-label={`${tt("remove")}: ${s.title}`} onClick={() => removeSubtask(task.id, s.id)}>
                {tt("remove")}
              </button>
            </li>
          ))}
        </ul>
        <div className="flex gap-2">
          <input
            className={`${INPUT_CLASS} flex-1`}
            value={subTitle}
            placeholder={tt("newSubtaskPlaceholder")}
            aria-label={tt("newSubtaskPlaceholder")}
            onChange={(e) => setSubTitle(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.nativeEvent.isComposing) addSub();
            }}
          />
          <button type="button" className="rounded-lg border border-white/10 px-3 py-2 text-xs text-slate-200 hover:bg-white/5" onClick={addSub}>
            {tt("addSubtask")}
          </button>
        </div>
      </div>
    </div>
  );
}
