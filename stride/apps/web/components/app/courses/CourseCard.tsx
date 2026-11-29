"use client";

import { doneSessionIndices, useCourseStore } from "@stride/shared";
import type { CourseDefinition } from "@stride/shared";
import { itemCounts, sessionItems } from "./sessionTree";
import { finishedSessionCount, useCourseText } from "./courseText";

/** Course summary card. Counts are read from the item trees for display only. */
export function CourseCard({
  course,
  folderLabel,
  onOpen,
}: {
  course: CourseDefinition;
  folderLabel?: string;
  onOpen: () => void;
}) {
  const tt = useCourseText();
  const { progress } = useCourseStore();
  const sessions = course.sessions ?? [];
  let done = 0;
  let total = 0;
  sessions.forEach((s) => {
    const c = itemCounts(sessionItems(s));
    done += c.done;
    total += c.total;
  });

  const finished = finishedSessionCount(doneSessionIndices(progress[course.id]), sessions.length);

  return (
    <li>
      <button
        type="button"
        onClick={onOpen}
        className="flex w-full items-center gap-3 rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 text-start hover:bg-white/5"
      >
        <span className="h-8 w-1.5 shrink-0 rounded-full" style={{ backgroundColor: course.color || "#8b5cf6" }} aria-hidden="true" />
        <span className="min-w-0 flex-1">
          <span className="block truncate font-medium text-white">{course.name || course.title || course.id}</span>
          <span className="block text-xs text-slate-500">
            {finished}/{sessions.length} {tt("sessionsDone")} · {done}/{total} {tt("items")}
            {folderLabel ? ` · ${folderLabel}` : ""}
            {course.locked ? ` · ${tt("locked")}` : ""}
          </span>
        </span>
        <span className="text-xs text-slate-400">{tt("open")}</span>
      </button>
    </li>
  );
}
