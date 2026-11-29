"use client";

import { initKeys, reconcileKeys, sessionSignature, type KeyState } from "@/components/app/courses/sessionKeys";
import { useEffect, useMemo, useRef, useState } from "react";
import { doneSessionIndices, useCourseStore, useStrideStore } from "@stride/shared";
import { Button } from "@/components/ui/button";
import { CourseCard } from "@/components/app/courses/CourseCard";
import { SessionPanel } from "@/components/app/courses/SessionPanel";
import { COURSE_FIELD, finishedSessionCount, useCourseText } from "@/components/app/courses/courseText";
import { folderName, folderOptions } from "@/components/app/tasks/taskFolders";

export default function CoursesPage() {
  const tt = useCourseText();
  const { courseDefs, progress, createCourse, deleteCourse, renameCourse, addSession } = useCourseStore();
  const folders = useStrideStore((s) => s.folders);
  const lang = useStrideStore((s) => s.settings.lang);
  const [name, setName] = useState("");
  const [folderId, setFolderId] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);
  const [sessionName, setSessionName] = useState("");
  const [renaming, setRenaming] = useState(false);
  const [draft, setDraft] = useState("");

  const options = useMemo(() => folderOptions(folders, lang), [folders, lang]);
  const folderById = useMemo(() => new Map(folders.map((f) => [f.id, f])), [folders]);
  const opened = courseDefs.find((c) => c.id === openId) ?? null;
  // Sessions have no stored id, so panel keys are derived by matching session content between snapshots (see
  // sessionKeys.ts). A panel's local state (rename, draft, parent pick) then follows its session when another one is
  // deleted, inserted or reordered, and unrelated drafts survive.
  const keyState = useRef<{ courseId: string; state: KeyState }>({ courseId: "", state: initKeys([]) });
  {
    const sigs = (opened?.sessions ?? []).map(sessionSignature);
    const k = keyState.current;
    if (k.courseId !== (opened?.id ?? "")) {
      k.courseId = opened?.id ?? "";
      k.state = initKeys(sigs, k.state.counter);
    } else {
      k.state = reconcileKeys(k.state, sigs);
    }
  }
  // A folder picked for new courses that no longer exists (deleted elsewhere) is not used.
  const effectiveFolderId = folderId && folderById.has(folderId) ? folderId : "";

  // Opening or closing a course swaps the whole view: start at the top instead of keeping the old scroll offset.
  useEffect(() => {
    if (typeof window !== "undefined") window.scrollTo?.({ top: 0 });
  }, [openId]);

  const add = () => {
    const v = name.trim();
    if (!v) return;
    // createCourse returns the new id: open exactly that course.
    const id = createCourse(v, effectiveFolderId || undefined);
    setName("");
    setRenaming(false);
    setOpenId(id);
  };

  if (opened) {
    return (
      <div className="mx-auto max-w-3xl space-y-4">
        <button type="button" className="text-sm text-slate-400 hover:text-white" onClick={() => {
            setRenaming(false);
            setOpenId(null);
          }}
        >
          <span aria-hidden="true" className="inline-block rtl:rotate-180">←</span> {tt("back")}
        </button>
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            {renaming ? (
              <form
                className="flex flex-wrap gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (draft.trim()) renameCourse(opened.id, draft);
                  setRenaming(false);
                }}
              >
                <input value={draft} onChange={(e) => setDraft(e.target.value)} className={`${COURSE_FIELD} min-w-[12rem] flex-1`} aria-label={tt("rename")} autoFocus />
                <Button variant="accent" type="submit">
                  {tt("save")}
                </Button>
                <button type="button" className="text-sm text-slate-400 hover:text-white" onClick={() => setRenaming(false)}>
                  {tt("cancel")}
                </button>
              </form>
            ) : (
              <div className="flex flex-wrap items-center gap-3">
                <h1 className="text-2xl font-bold text-white">{opened.name || opened.title || opened.id}</h1>
                <button
                  type="button"
                  className="text-sm text-slate-400 hover:text-white hover:underline"
                  onClick={() => {
                    setDraft(opened.name || opened.title || "");
                    setRenaming(true);
                  }}
                >
                  {tt("rename")}
                </button>
                {opened.locked && <span className="rounded-full border border-white/10 px-2 py-0.5 text-xs text-slate-400">{tt("locked")}</span>}
              </div>
            )}
            {opened.folderId && folderById.get(opened.folderId) && (
              <p className="text-xs text-slate-500">{folderName(folderById.get(opened.folderId)!, lang)}</p>
            )}
            <p className="text-xs text-slate-500">
              {finishedSessionCount(doneSessionIndices(progress[opened.id]), (opened.sessions ?? []).length)}/{(opened.sessions ?? []).length} {tt("sessionsDone")}
            </p>
          </div>
          <button
            type="button"
            className="text-sm text-red-400/90 hover:text-red-300 hover:underline"
            onClick={() => {
              if (window.confirm(tt("confirmDeleteCourse"))) {
                deleteCourse(opened.id);
                setRenaming(false);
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
            <SessionPanel key={keyState.current.state.keys[i] ?? `i${i}`} course={opened} sessionIndex={i} />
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
            aria-label={tt("newSession")}
            className={`${COURSE_FIELD} min-w-0 flex-1`}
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
          aria-label={tt("newCourse")}
          className={`${COURSE_FIELD} min-w-[12rem] flex-1`}
        />
        {options.length > 0 && (
          <select className={COURSE_FIELD} value={effectiveFolderId} onChange={(e) => setFolderId(e.target.value)} aria-label={tt("folder")}>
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
            onOpen={() => {
              setRenaming(false);
              setOpenId(c.id);
            }}
          />
        ))}
      </ul>
      {courseDefs.length === 0 && <p className="text-center text-slate-500">{tt("noCourses")}</p>}
    </div>
  );
}
