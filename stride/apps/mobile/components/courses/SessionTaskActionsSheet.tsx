import React, { useEffect, useState } from "react";
import { Alert, TextInput, Text } from "react-native";
import type { CourseDefinition } from "@stride/shared";
import { SheetShell, ActionRow } from "@/components/courses/sheetParts";
import type { CourseActions } from "@/components/courses/useCourseActions";
import { colors, fontFamily, radius, space, lazySheet, useTheme } from "@/constants/theme";

/** What the sheet acts on: a whole session, or one task (tasks nested deeper than the top level can only be edited). */
export type SessionTaskTarget =
  | { kind: "session"; courseId: string; si: number }
  | { kind: "task"; courseId: string; si: number; taskId: string; title: string; topLevel: boolean };

type View = "root" | "edit" | "pickCourse" | "pickSession" | "newCourse";
type Props = { visible: boolean; target: SessionTaskTarget | null; courses: CourseDefinition[]; ar: boolean; actions: CourseActions; onClose: () => void };

/**
 * Session and task actions. Session: move up/down, move or copy to another course, move to a new course.
 * Task: rename (patchSubtask), move or copy to a course + session (or a new section), move to a new course, convert to a
 * standalone task. Locking is enforced by the shared actions (useCourseActions alerts and changes nothing).
 */
export default function SessionTaskActionsSheet({ visible, target, courses, ar, actions, onClose }: Props) {
  useTheme();
  const L = (en: string, a: string) => (ar ? a : en);
  const [view, setView] = useState<View>("root");
  const [copy, setCopy] = useState(false);
  const [dst, setDst] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [title, setTitle] = useState("");
  useEffect(() => { if (visible) { setView("root"); setCopy(false); setDst(null); setName(""); setTitle(target && target.kind === "task" ? target.title : ""); } }, [visible, target]);
  if (!target) return null;
  const src = courses.find((c) => c.id === target.courseId);
  if (!src) return null;
  const isTask = target.kind === "task";
  const done = (ok: boolean) => { if (ok) onClose(); };
  const back = view === "root" ? undefined : () => setView(view === "pickSession" ? "pickCourse" : "root");
  const others = courses.filter((c) => c.id !== src.id || isTask);
  const courseRows = () => (
    <>
      {others.map((c) => (
        <ActionRow key={c.id} ar={ar} icon="graduation-cap" label={c.name} hint={c.locked ? L("Locked", "مقفل") : undefined}
          disabled={!!c.locked}
          onPress={() => {
            if (!isTask) { done(actions.sessionToCourse(target.courseId, target.si, c.id, copy)); return; }
            setDst(c.id); setView("pickSession");
          }} />
      ))}
      <ActionRow ar={ar} icon="plus-circle" label={L("New course", "مقرر جديد")} onPress={() => setView("newCourse")} />
    </>
  );
  if (view === "edit" && isTask) {
    return (
      <SheetShell visible={visible} title={L("Rename task", "تعديل المهمة")} onClose={onClose} onBack={back} ar={ar}>
        <TextInput style={[styles.inp, ar && { textAlign: "right" }]} value={title} onChangeText={setTitle} placeholder={L("Task title", "عنوان المهمة")} placeholderTextColor={colors.muted} autoFocus />
        <ActionRow ar={ar} icon="check" label={L("Save", "حفظ")} disabled={!title.trim()} onPress={() => done(actions.editTask(target.courseId, target.si, target.taskId, { title: title.trim() }))} />
      </SheetShell>
    );
  }
  if (view === "newCourse") {
    return (
      <SheetShell visible={visible} title={L("New course", "مقرر جديد")} onClose={onClose} onBack={back} ar={ar}>
        <Text style={[styles.hint, ar && { textAlign: "right" }]}>{L("The item moves into a new course with this name.", "ينتقل العنصر إلى مقرر جديد بهذا الاسم.")}</Text>
        <TextInput style={[styles.inp, ar && { textAlign: "right" }]} value={name} onChangeText={setName} placeholder={L("Course name", "اسم المقرر")} placeholderTextColor={colors.muted} autoFocus />
        <ActionRow ar={ar} icon="check" label={L("Create and move", "إنشاء ونقل")} disabled={!name.trim()}
          onPress={() => done(isTask ? actions.taskToNewCourse(target.courseId, target.si, target.taskId, name.trim()) : actions.sessionToNewCourse(target.courseId, target.si, name.trim()))} />
      </SheetShell>
    );
  }
  if (view === "pickCourse") {
    return (
      <SheetShell visible={visible} title={(copy ? L("Copy to course", "نسخ إلى مقرر") : L("Move to course", "نقل إلى مقرر"))} onClose={onClose} onBack={back} ar={ar}>
        {courseRows()}
      </SheetShell>
    );
  }
  if (view === "pickSession" && isTask) {
    const d = courses.find((c) => c.id === dst);
    if (!d) return null;
    return (
      <SheetShell visible={visible} title={d.name} onClose={onClose} onBack={back} ar={ar}>
        {(d.sessions || []).map((s, i) => (
          <ActionRow key={i} ar={ar} icon="list" label={s.name || `${L("Session", "جلسة")} ${i + 1}`}
            onPress={() => done(actions.taskToCourse(target.courseId, target.si, target.taskId, d.id, i, null, copy))} />
        ))}
        <ActionRow ar={ar} icon="plus-circle" label={L("New section (named like this session)", "قسم جديد (باسم هذه الجلسة)")}
          onPress={() => done(actions.taskToCourse(target.courseId, target.si, target.taskId, d.id, 0, (src.sessions[target.si]?.name || L("Section", "قسم")), copy))} />
      </SheetShell>
    );
  }
  const nS = src.sessions.length;
  return (
    <SheetShell visible={visible} title={isTask ? target.title : (src.sessions[target.si]?.name || L("Session", "جلسة"))} onClose={onClose} ar={ar}>
      {isTask ? (
        <>
          <ActionRow ar={ar} icon="pencil" label={L("Rename", "تعديل الاسم")} onPress={() => setView("edit")} />
          <ActionRow ar={ar} icon="arrow-right" label={L("Move to course", "نقل إلى مقرر")} disabled={!target.topLevel} hint={!target.topLevel ? L("Only top-level tasks can move.", "المهام الرئيسية فقط يمكن نقلها.") : undefined} onPress={() => { setCopy(false); setView("pickCourse"); }} />
          <ActionRow ar={ar} icon="copy" label={L("Copy to course", "نسخ إلى مقرر")} disabled={!target.topLevel} onPress={() => { setCopy(true); setView("pickCourse"); }} />
          <ActionRow ar={ar} icon="square-check" label={L("Convert to standalone task", "تحويل إلى مهمة مستقلة")} disabled={!target.topLevel}
            onPress={() => Alert.alert(L("Convert to task", "تحويل إلى مهمة"), L("The task leaves the course and becomes a normal task.", "تخرج المهمة من المقرر وتصبح مهمة عادية."),
              [{ text: L("Cancel", "إلغاء"), style: "cancel" }, { text: L("Convert", "تحويل"), onPress: () => done(actions.taskToStandalone(target.courseId, target.si, target.taskId)) }])} />
        </>
      ) : (
        <>
          <ActionRow ar={ar} icon="arrow-up" label={L("Move up", "تحريك للأعلى")} disabled={target.si <= 0} onPress={() => { if (actions.moveSession(target.courseId, target.si, -1)) onClose(); }} />
          <ActionRow ar={ar} icon="arrow-down" label={L("Move down", "تحريك للأسفل")} disabled={target.si >= nS - 1} onPress={() => { if (actions.moveSession(target.courseId, target.si, 1)) onClose(); }} />
          <ActionRow ar={ar} icon="arrow-right" label={L("Move to course", "نقل إلى مقرر")} onPress={() => { setCopy(false); setView("pickCourse"); }} />
          <ActionRow ar={ar} icon="copy" label={L("Copy to course", "نسخ إلى مقرر")} onPress={() => { setCopy(true); setView("pickCourse"); }} />
        </>
      )}
    </SheetShell>
  );
}

const styles = lazySheet(() => ({
  inp: { backgroundColor: "rgba(255,255,255,0.05)", color: colors.text, fontFamily: fontFamily.medium, fontSize: 15, borderRadius: radius.md, padding: space.md, margin: space.sm, borderWidth: 1, borderColor: colors.border },
  hint: { color: colors.muted, fontFamily: fontFamily.regular, fontSize: 12, marginHorizontal: space.md, marginTop: space.sm },
}));
