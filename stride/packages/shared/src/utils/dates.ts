import { format, parseISO, isValid } from "date-fns";

export function toDateKey(value: Date | string | number = new Date()): string {
  const d = value instanceof Date ? value : new Date(value);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

export function reorderByIds(list: string[], fromId: string, toId: string): string[] {
  const arr = Array.isArray(list) ? [...list] : [];
  const fromIndex = arr.indexOf(fromId);
  const toIndex = arr.indexOf(toId);
  if (fromIndex < 0 || toIndex < 0 || fromIndex === toIndex) return arr;
  const [item] = arr.splice(fromIndex, 1);
  arr.splice(toIndex, 0, item);
  return arr;
}

export function makeSubId(): string {
  return `sub_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

export function makeTaskId(): string {
  return `task_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
}

export function formatDisplayDate(iso: string, locale = "en-US"): string {
  try {
    const p = parseISO(iso);
    if (!isValid(p)) return iso;
    return format(p, "PP");
  } catch {
    return iso;
  }
}
