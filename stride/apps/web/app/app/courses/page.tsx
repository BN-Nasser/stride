"use client";

import { useEffect, useMemo, useState } from "react";
import { useCourseStore, useStrideStore } from "@stride/shared";
import { Button } from "@/components/ui/button";
import { CourseCard } from "@/components/app/courses/CourseCard";
import { SessionPanel } from "@/components/app/courses/SessionPanel";
import { COURSE_FIELD, useCourseText } from "@/components/app/courses/courseText";
import { folderName, folderOptions } from "@/components/app/tasks/taskFolders";

export default function CoursesPage() {
  const tt = useCourseText();
  const { courseDefs, createCourse, deleteCourse, addSession } = useCourseStore();
  const folders = useStrideStore((s) => s.folders);
  const lang = useStrideStore((s) => s.settings.lang);
  const [name, setName] = useState("");
  const [folderId, setFolderId] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);
  const [sessionName, setSessionName] = useState("");
  const [pendingNew, setPendingNew] = useState<{ before: number } | null>(null);

  const options = useMemo(() => folderOptions(folders, lang), [folders, lang]);
  const folderById = useMemo(() => new Map(folders.map((f) => [f.id, f])), [folders]);
  const opened = courseDefs.find((c) => c.id === openId) ?? null;

  // createCourse returns nothing, so after adding one, open the newest entry once it shows up in the list.
  useEffect(() => {
    if (pendingNew && courseDefs.length > pendingNew.before) {
      setOpenId(courseDefs[courseDefs.length - 1].id);
      setPendingNew(null);
    }
  }, [courseDefs, pendingNew]);

  const add = () => {
    const v = name.trim();
    if (!v) return;
    setPendingNew({ before: courseDefs.length });
    createCourse(v, folderId || undefined);
    setName("");
  };

  if (opened) {
    return (
      <div className="mx-auto max-w-3xl space-y-4">
        <button type="button" className="text-sm text-slate-400 hover:text-white" onClick={() => setOpenId(null)}>
          ← {tt("back")}
        </button>
        <div className="flex items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-white">{opened.name || opened.title || opened.id}</h1>
            {opened.folderId && folderById.get(opened.folderId) && (
              <p className="text-xs text-slate-500">{folderName(folderById.get(opened.folderId)!, lang)}</p>
            )}
          </div>
          <button
            type="button"
            className="text-sm text-red-400/90 hover:text-red-300 hover:underline"
            onClick={() => {
              if (window.confirm(tt("confirmDeleteCourse"))) {
                deleteCourse(opened.id);
                setOpenId(null);
              }
            }}
          >
            {tt("deleteCourse")}
          </button>
        </div>
        <h2 className="text-sm font-semibold text-slate-300">{tt("sessions")}</h2>
        <div className="space-y-3">
          {(opened.sessions ?? []).map((_, i) => (
            <SessionPanel key={i} course={opened} sessionIndex={i} />
          ))}
          {(opened.sessions ?? []).length === 0 && <p className="text-sm text-slate-500">{tt("noSessions")}</p>}
        </div>
        <div className="flex gap-2">
          <input
            value={sessionName}
            onChange={(e) => setSessionName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.nativeEvent.isComposing && sessionName.trim()) {
                addSession(opened.id, sessionName);
                setSessionName("");
              }
            }}
            placeholder={tt("newSession")}
            className={`${COURSE_FIELD} flex-1`}
          />
          <Button
            variant="accent"
            type="button"
            onClick={() => {
              if (!sessionName.trim()) return;
              addSession(opened.id, sessionName);
              setSessionName("");
            }}
          >
            {tt("addSession")}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">{tt("courses")}</h1>
        <p className="text-slate-400">{tt("coursesSub")}</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.nativeEvent.isComposing) add();
          }}
          placeholder={tt("newCourse")}
          className={`${COURSE_FIELD} min-w-[12rem] flex-1`}
        />
        {options.length > 0 && (
          <select className={COURSE_FIELD} value={folderId} onChange={(e) => setFolderId(e.target.value)} aria-label={tt("folder")}>
            <option value="">{tt("noFolder")}</option>
            {options.map((o) => (
              <option key={o.id} value={o.id}>
                {o.label}
              </option>
            ))}
          </select>
        )}
        <Button variant="accent" type="button" onClick={add}>
          {tt("addCourse")}
        </Button>
      </div>
      <ul className="space-y-2">
        {courseDefs.map((c) => (
          <CourseCard
            key={c.id}
            course={c}
            folderLabel={c.folderId && folderById.get(c.folderId) ? folderName(folderById.get(c.folderId)!, lang) : undefined}
            onOpen={() => setOpenId(c.id)}
          />
        ))}
      </ul>
      {courseDefs.length === 0 && <p className="text-center text-slate-500">{tt("noCourses")}</p>}
    </div>
  );
}
