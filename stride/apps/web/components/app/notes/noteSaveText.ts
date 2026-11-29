import { useStrideStore } from "@stride/shared";

/**
 * Web-only labels for the note save row. Kept local because lib/i18n.ts is owned by another workstream.
 * The editor gets no acknowledgement that anything is stored, only that the in-memory store accepted the edit,
 * so no label claims a storage location or a sync.
 */
const EN = {
  accepted: "Edit accepted",
  saveFailed: "Edit not applied. Your text is kept only in this page session and is lost if you reload.",
  restored: "An unsent edit is kept only in this page session and is lost if you reload. Apply it, or use the current version.",
  retry: "Apply edit",
  useSaved: "Use current version",
};

const AR: Record<keyof typeof EN, string> = {
  accepted: "تم قبول التعديل",
  saveFailed: "لم يتم تطبيق التعديل. نصك محفوظ فقط في جلسة هذه الصفحة ويضيع إذا أعدت التحميل.",
  restored: "تعديل لم يُطبَّق محفوظ فقط في جلسة هذه الصفحة ويضيع إذا أعدت التحميل. طبّقه أو استخدم النسخة الحالية.",
  retry: "تطبيق التعديل",
  useSaved: "استخدام النسخة الحالية",
};

export type NoteSaveTextKey = keyof typeof EN;

export function useNoteSaveText(): (key: NoteSaveTextKey) => string {
  const lang = useStrideStore((s) => s.settings.lang);
  const dict = lang === "ar" ? AR : EN;
  return (key) => dict[key];
}
