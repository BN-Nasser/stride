import { useStrideStore } from "@stride/shared";

/** Web-only labels for the note save error row. Kept local because lib/i18n.ts is owned by another workstream. */
const EN = {
  saveFailed: "Could not save. Your text is kept here.",
  retry: "Retry",
  useSaved: "Use saved version",
};

const AR: Record<keyof typeof EN, string> = {
  saveFailed: "تعذر الحفظ. نصك محفوظ هنا.",
  retry: "إعادة المحاولة",
  useSaved: "استخدام النسخة المحفوظة",
};

export type NoteSaveTextKey = keyof typeof EN;

export function useNoteSaveText(): (key: NoteSaveTextKey) => string {
  const lang = useStrideStore((s) => s.settings.lang);
  const dict = lang === "ar" ? AR : EN;
  return (key) => dict[key];
}
