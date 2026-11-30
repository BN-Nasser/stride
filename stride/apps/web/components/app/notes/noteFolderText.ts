import { useStrideStore } from "@stride/shared";

/** Web-only labels for notes folders. Kept local because lib/i18n.ts is owned by another workstream. */
const EN = {
  folders: "Folders",
  allNotes: "All Notes",
  newFolder: "New folder",
  folderNamePlaceholder: "Folder name",
  addFolder: "Add folder",
  rename: "Rename",
  save: "Save",
  cancel: "Cancel",
  moveTo: "Move to",
  topLevel: "Top level",
  deleteFolder: "Delete folder",
  confirmDeleteFolder: "Delete this folder and its subfolders? Notes inside move to All Notes.",
  noteFolder: "Folder",
  noNotesHere: "No notes in this folder.",
  confirmDeleteNote: "Delete this note? This cannot be undone.",
};

const AR: Record<keyof typeof EN, string> = {
  folders: "المجلدات",
  allNotes: "كل الملاحظات",
  newFolder: "مجلد جديد",
  folderNamePlaceholder: "اسم المجلد",
  addFolder: "إضافة مجلد",
  rename: "إعادة تسمية",
  save: "حفظ",
  cancel: "إلغاء",
  moveTo: "نقل إلى",
  topLevel: "المستوى الأعلى",
  deleteFolder: "حذف المجلد",
  confirmDeleteFolder: "حذف هذا المجلد ومجلداته الفرعية؟ الملاحظات بداخله تنتقل إلى كل الملاحظات.",
  noteFolder: "المجلد",
  noNotesHere: "لا توجد ملاحظات في هذا المجلد.",
  confirmDeleteNote: "حذف هذه الملاحظة؟ لا يمكن التراجع.",
};

export type NoteFolderTextKey = keyof typeof EN;

export function useNoteFolderText(): (key: NoteFolderTextKey) => string {
  const lang = useStrideStore((s) => s.settings.lang);
  const dict = lang === "ar" ? AR : EN;
  return (key) => dict[key];
}
