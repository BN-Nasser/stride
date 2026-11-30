import React, { useState } from "react";
import { Alert } from "react-native";
import { useStrideStore } from "@stride/shared";
import type { CourseDefinition } from "@stride/shared";
import { SheetShell, ActionRow } from "@/components/courses/sheetParts";
import type { CourseActions } from "@/components/courses/useCourseActions";

type Props = {
  visible: boolean;
  course: CourseDefinition | null;
  index: number;
  count: number;
  ar: boolean;
  actions: CourseActions;
  onClose: () => void;
  onEdit: (c: CourseDefinition) => void;
  onDelete: (c: CourseDefinition) => void;
};

/** Course-level actions: reorder, lock, duplicate, move to folder, export as tasks, reset progress, edit, delete. */
export default function CourseActionsSheet({ visible, course, index, count, ar, actions, onClose, onEdit, onDelete }: Props) {
  const L = (en: string, a: string) => (ar ? a : en);
  const folders = useStrideStore((s) => s.folders);
  const [view, setView] = useState<"root" | "folders">("root");
  const close = () => { setView("root"); onClose(); };
  if (!course) return null;
  const locked = !!course.locked;
  const done = (ok: boolean) => { if (ok) close(); };
  const confirm = (title: string, msg: string, go: () => void, destructive = true) =>
    Alert.alert(title, msg, [{ text: L("Cancel", "إلغاء"), style: "cancel" }, { text: L("Confirm", "تأكيد"), style: destructive ? "destructive" : "default", onPress: go }]);
  if (view === "folders") {
    return (
      <SheetShell visible={visible} title={L("Move to folder", "نقل إلى مجلد")} onClose={close} onBack={() => setView("root")} ar={ar}>
        {folders.length === 0 ? <ActionRow ar={ar} icon="folder" label={L("No folders yet", "لا توجد مجلدات")} onPress={() => setView("root")} disabled /> : null}
        {folders.map((f) => (
          <ActionRow key={f.id} ar={ar} icon="folder" label={(ar ? f.nameAr : f.nameEn) || f.name} hint={course.folderId === f.id ? L("Current folder", "المجلد الحالي") : undefined}
            disabled={locked || course.folderId === f.id} onPress={() => done(actions.moveToFolder(course.id, f.id))} />
        ))}
      </SheetShell>
    );
  }
  return (
    <SheetShell visible={visible} title={course.name} onClose={close} ar={ar}>
      <ActionRow ar={ar} icon="arrow-up" label={L("Move up", "تحريك للأعلى")} disabled={index <= 0} onPress={() => actions.moveCourse(course.id, -1)} />
      <ActionRow ar={ar} icon="arrow-down" label={L("Move down", "تحريك للأسفل")} disabled={index >= count - 1} onPress={() => actions.moveCourse(course.id, 1)} />
      <ActionRow ar={ar} icon={locked ? "unlock" : "lock"} label={locked ? L("Unlock course", "فتح قفل المقرر") : L("Lock course", "قفل المقرر")}
        hint={locked ? L("Editing, moving and reset are blocked while locked.", "التعديل والنقل وإعادة الضبط متوقفة أثناء القفل.") : undefined}
        onPress={() => done(actions.lock(course.id, !locked))} />
      <ActionRow ar={ar} icon="pencil" label={L("Edit name, color, icon", "تعديل الاسم واللون والأيقونة")} disabled={locked} onPress={() => { close(); onEdit(course); }} />
      <ActionRow ar={ar} icon="layers" label={L("Duplicate course", "تكرار المقرر")} onPress={() => done(actions.duplicate(course.id))} />
      <ActionRow ar={ar} icon="folder-open" label={L("Move to folder", "نقل إلى مجلد")} disabled={locked} onPress={() => setView("folders")} />
      <ActionRow ar={ar} icon="list-todo" label={L("Export as tasks", "تصدير كمهام")} hint={L("Creates a standalone task for every task. The course stays.", "ينشئ مهمة مستقلة لكل مهمة. يبقى المقرر كما هو.")}
        onPress={() => confirm(L("Export as tasks", "تصدير كمهام"), L("Create standalone tasks from this course?", "إنشاء مهام مستقلة من هذا المقرر؟"), () => {
          const n = actions.exportAsTasks(course.id);
          Alert.alert(L("Exported", "تم التصدير"), `${n} ${L("tasks created", "مهمة")}`);
          close();
        }, false)} />
      <ActionRow ar={ar} icon="rotate-ccw" label={L("Reset progress", "إعادة ضبط التقدم")} disabled={locked}
        onPress={() => confirm(L("Reset progress", "إعادة ضبط التقدم"), L("Mark every task not done and clear completion. Structure is kept.", "تعليم كل المهام كغير منجزة ومسح الإنجاز. تبقى البنية."), () => done(actions.reset(course.id)))} />
      <ActionRow ar={ar} icon="trash-2" danger label={L("Delete course", "حذف المقرر")} disabled={locked} onPress={() => { close(); onDelete(course); }} />
    </SheetShell>
  );
}
