import { ACCENT_PRESETS, useStrideStore } from "@stride/shared";

export type Lang = "en" | "ar";

/** Strings for the mobile Settings screen only. Other screens are still English. */
const DICT = {
  en: {
    settings: "Settings", signedInAs: "Signed in as", notSignedIn: "Not signed in — cloud sync is off until you log in.",
    email: "Email", github: "GitHub", linkedin: "LinkedIn", repo: "Repo",
    language: "Language", languageHint: "Applies to this screen. Other screens are still English.",
    accent: "Accent color", accentHint: "Applies to this screen for now.",
    graph: "Graph (Explore)", showHabits: "Show habits", showCourses: "Show courses",
    signOut: "Sign out", goToSignIn: "Go to sign in", exportData: "Export data (share / console)", reset: "Reset onboarding & cache",
  },
  ar: {
    settings: "الإعدادات", signedInAs: "تم تسجيل الدخول بـ", notSignedIn: "لم يتم تسجيل الدخول — المزامنة السحابية متوقفة حتى تسجّل الدخول.",
    email: "البريد", github: "GitHub", linkedin: "لينكدإن", repo: "المستودع",
    language: "اللغة", languageHint: "يُطبَّق على هذه الشاشة. بقية الشاشات ما زالت بالإنجليزية.",
    accent: "لون التمييز", accentHint: "يُطبَّق على هذه الشاشة حاليًا.",
    graph: "الرسم البياني (استكشاف)", showHabits: "إظهار العادات", showCourses: "إظهار المقررات",
    signOut: "تسجيل الخروج", goToSignIn: "الذهاب لتسجيل الدخول", exportData: "تصدير البيانات (مشاركة / وحدة التحكم)", reset: "إعادة ضبط التهيئة والذاكرة المؤقتة",
  },
} as const;

export type Key = keyof (typeof DICT)["en"];

export function useLang(): Lang {
  return useStrideStore((s) => s.settings.lang) === "ar" ? "ar" : "en";
}
export function useT() {
  const lang = useLang();
  return (k: Key): string => DICT[lang][k];
}
export function useAccent(): string {
  const id = useStrideStore((s) => s.settings.accent);
  return (ACCENT_PRESETS.find((a) => a.id === id) ?? ACCENT_PRESETS[0]).color;
}
export { ACCENT_PRESETS };
