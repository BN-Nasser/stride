/** Eisenhower matrix screen settings: what counts as important and as urgent. Stored per device. Pure. */
import { DEFAULT_MATRIX_VIEW, type MatrixView } from "./matrix";

export type MatrixPriority = "low" | "medium" | "high" | "urgent";
export const MATRIX_PRIORITIES: readonly MatrixPriority[] = ["low", "medium", "high", "urgent"];
export const MATRIX_URGENT_DAYS: readonly number[] = [0, 1, 2, 3, 7];
export interface MatrixPrefs { importantAtLeast: MatrixPriority; urgentDays: number }
export const DEFAULT_MATRIX_PREFS: MatrixPrefs = { importantAtLeast: "high", urgentDays: 2 };
export const MATRIX_PREFS_STORAGE_KEY = "stride_local_matrix_prefs";

export function normalizeMatrixPrefs(raw: unknown): MatrixPrefs {
  const o = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const imp = MATRIX_PRIORITIES.includes(o.importantAtLeast as MatrixPriority) ? (o.importantAtLeast as MatrixPriority) : DEFAULT_MATRIX_PREFS.importantAtLeast;
  const days = typeof o.urgentDays === "number" && MATRIX_URGENT_DAYS.includes(o.urgentDays) ? o.urgentDays : DEFAULT_MATRIX_PREFS.urgentDays;
  return { importantAtLeast: imp, urgentDays: days };
}

export function matrixViewFromPrefs(p: MatrixPrefs): MatrixView {
  return { ...DEFAULT_MATRIX_VIEW, important: { kind: "priority", atLeast: p.importantAtLeast }, urgent: { kind: "dueWithinDays", days: p.urgentDays } };
}

export const QUADRANTS: Readonly<Record<1 | 2 | 3 | 4, { en: string; ar: string; hintEn: string; hintAr: string }>> = {
  1: { en: "Do first", ar: "افعلها أولا", hintEn: "Important and urgent", hintAr: "مهمة وعاجلة" },
  2: { en: "Schedule", ar: "جدولها", hintEn: "Important, not urgent", hintAr: "مهمة وغير عاجلة" },
  3: { en: "Quick or hand off", ar: "سريعة أو فوّضها", hintEn: "Urgent, not important", hintAr: "عاجلة وغير مهمة" },
  4: { en: "Later", ar: "لاحقا", hintEn: "Neither", hintAr: "لا مهمة ولا عاجلة" },
};
