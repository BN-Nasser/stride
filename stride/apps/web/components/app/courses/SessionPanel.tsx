"use client";

import { useState } from "react";
import { isSessionMarkedDone, useCourseStore } from "@stride/shared";
import type { CourseDefinition } from "@stride/shared";
import { itemRows, sessionItems } from "./sessionTree";
import { COURSE_FIELD, useCourseText } from "./courseText";

/** One session of a course: checklist of items with add, toggle and remove, all through the store actions. */
export function SessionPanel({ course, sessionIndex }: { course: CourseDefinition; sessionIndex: number }) {
  const tt = useCourseText();
  const { progress, toggleSessionSub, addSessionSub, removeSessionSub, renameSession, deleteSession } = useCourseStore();
  const [renaming, setRenaming] = useState(false);
  const [draft, setDraft] = useState("");
  const [title, setTitle] = useState("");
  const [childOf, setChildOf] = useState<string | null>(null);
  const session = course.sessions[sessionIndex];
  if (!session) return null;
  const rows = itemRows(sessionItems(session));

  const add = () => {
    const v = title.trim();
    if (!v) return;
    addSessionSub(course.id, sessionIndex, v, childOf);
    setTitle("");
    setChildOf(null);
  };

  return (
    <section className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
      {renaming ? (
        <form
          className="mb-2 flex flex-wrap gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (draft.trim()) renameSession(course.id, sessionIndex, draft);
            setRenaming(false);
          }}
        >
          <input value={draft} onChange={(e) => setDraft(e.target.value)} className={`${COURSE_FIELD} flex-1 py-1.5`} aria-label={tt("rename")} autoFocus />
          <button type="submit" className="rounded-lg border border-white/10 px-3 text-xs text-slate-200 hover:bg-white/5">
            {tt("save")}
          </button>
          <button type="button" className="text-xs text-slate-400 hover:text-white" onClick={() => setRenaming(false)}>
            {tt("cancel")}
          </button>
        </form>
      ) : (
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <h3 className="text-sm font-semibold text-white">{session.name || `${tt("untitledSession")} ${sessionIndex + 1}`}</h3>
          {isSessionMarkedDone(progress[course.id], sessionIndex) && (
            <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] text-emerald-300">{tt("sessionDone")}</span>
          )}
          <span className="flex-1" />
          <button
            type="button"
            className="p-1 text-xs text-slate-400 hover:text-white hover:underline"
            aria-label={`${tt("rename")}: ${session.name || `${tt("untitledSession")} ${sessionIndex + 1}`}`}
            onClick={() => {
              setDraft(session.name || "");
              setRenaming(true);
            }}
          >
            {tt("rename")}
          </button>
          <button
            type="button"
            className="p-1 text-xs text-red-400 hover:underline"
            aria-label={`${tt("deleteSession")}: ${session.name || `${tt("untitledSession")} ${sessionIndex + 1}`}`}
            onClick={() => {
              if (window.confirm(tt("confirmDeleteSession"))) deleteSession(course.id, sessionIndex);
            }}
          >
            {tt("deleteSession")}
          </button>
        </div>
      )}
      <ul className="space-y-1">
        {rows.map(({ node, depth }) => (
          <li key={node.id} className="flex items-center gap-2 text-sm" style={{ paddingInlineStart: depth * 16 }}>
            <input
              type="checkbox"
              checked={node.done}
              onChange={() => toggleSessionSub(course.id, sessionIndex, node.id)}
              aria-label={node.title}
            />
            <span className={`min-w-0 flex-1 break-words ${node.done ? "text-slate-500 line-through" : "text-slate-200"}`}>{node.title}</span>
            <button
              type="button"
              className={`p-1 text-xs hover:underline ${childOf === node.id ? "text-white" : "text-slate-400"}`}
              aria-pressed={childOf === node.id}
              aria-label={`${tt("subItem")}: ${node.title}`}
              onClick={() => setChildOf((cur) => (cur === node.id ? null : node.id))}
            >
              {tt("subItem")}
            </button>
            <button type="button" className="p-1 text-xs text-red-400 hover:underline" aria-label={`${tt("remove")}: ${node.title}`} onClick={() => removeSessionSub(course.id, sessionIndex, node.id)}>
              {tt("remove")}
            </button>
          </li>
        ))}
      </ul>
      <div className="mt-2 flex gap-2">
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.nativeEvent.isComposing) add();
          }}
          placeholder={childOf ? `${tt("subItem")}…` : tt("newLesson")}
          aria-label={childOf ? tt("subItem") : tt("newLesson")}
          className={`${COURSE_FIELD} min-w-0 flex-1 py-1.5`}
        />
        <button type="button" className="rounded-lg border border-white/10 px-3 text-xs text-slate-200 hover:bg-white/5" onClick={add}>
          {tt("addLesson")}
        </button>
      </div>
    </section>
  );
}
