import { useStrideStore } from "@stride/shared";

/** Web-only labels for the note save error row. Kept local because lib/i18n.ts is owned by another workstream. */
const EN = {
  savedLocal: "Saved on this device",
  saveFailed: "Could not save on this device. Your text is kept here.",
  retry: "Retry",
  useSaved: "Use saved version",
};

const AR: Record<keyof typeof EN, string> = {
  savedLocal: "تم الحفظ على هذا الجهاز",
  saveFailed: "تعذر الحفظ على هذا الجهاز. نصك محفوظ هنا.",
  retry: "إعادة المحاولة",
  useSaved: "استخدام النسخة المحفوظة",
};

export type NoteSaveTextKey = keyof typeof EN;

export function useNoteSaveText(): (key: NoteSaveTextKey) => string {
  const lang = useStrideStore((s) => s.settings.lang);
  const dict = lang === "ar" ? AR : EN;
  return (key) => dict[key];
}
