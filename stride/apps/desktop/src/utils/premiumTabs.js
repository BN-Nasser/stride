// Premium task tabs: Inbox / Next Stride / This Week / Waiting / Someday /
// Done / Trash. Week runs Saturday..Friday everywhere. Pure functions so
// tab counts always equal the rows the tab shows.
export const PREMIUM_TABS = ["inbox", "next", "week", "waiting", "someday", "done", "trash"];

export const PREMIUM_TAB_LABELS = {
  inbox: { en: "Inbox", ar: "الوارد" },
  next: { en: "Next Stride", ar: "الخطوة الجاية" },
  week: { en: "This Week", ar: "الأسبوع ده" },
  waiting: { en: "Waiting", ar: "مستني" },
  someday: { en: "Someday", ar: "لبعدين" },
  done: { en: "Done", ar: "خلصت" },
  trash: { en: "Trash", ar: "سلة المهملات" },
};

const DAY = 86400000;
export const isoOf = (d) => {
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};
export const parseIso = (iso) => {
  const d = new Date(`${iso}T00:00:00`);
  return Number.isNaN(d.getTime()) ? null : d;
};
export const addDaysIso = (iso, n) => {
  const d = parseIso(iso);
  if (!d) return iso;
  d.setDate(d.getDate() + n);
  return isoOf(d);
};
// Saturday-start week containing iso: [Sat, Sun, Mon, Tue, Wed, Thu, Fri]
export function weekDays(iso) {
  const d = parseIso(iso) || new Date();
  const back = (d.getDay() + 1) % 7; // Sat=0 ... Fri=6
  const sat = new Date(d.getTime() - back * DAY);
  return Array.from({ length: 7 }, (_, i) => isoOf(new Date(sat.getTime() + i * DAY)));
}

export const taskStatus = (t) => t?.status || (t?.done ? "done" : "open");
export const isTrashed = (t) => taskStatus(t) === "trash";
export const isDoneTask = (t) => !isTrashed(t) && (taskStatus(t) === "done" || !!t?.done);
export const isOpenTask = (t) => !isTrashed(t) && !isDoneTask(t) && taskStatus(t) !== "wontdo";
export const flowOf = (t) => (t?.flowState === "waiting" || t?.flowState === "someday" ? t.flowState : null);

// The one next stride for a day: pinned first, then earliest due time,
// then oldest. Overdue open tasks count when the day is today.
export function nextStrideTask(tasks, dayIso, todayIso) {
  const pool = (tasks || []).filter((t) => isOpenTask(t) && !flowOf(t) &&
    (t.dueDate === dayIso || (dayIso === todayIso && t.dueDate && t.dueDate < dayIso)));
  pool.sort((a, b) =>
    ((b.pinned ? 1 : 0) - (a.pinned ? 1 : 0)) ||
    String(a.dueDate || "").localeCompare(String(b.dueDate || "")) ||
    String(a.dueTime || "99:99").localeCompare(String(b.dueTime || "99:99")) ||
    ((a.createdAt || 0) - (b.createdAt || 0)));
  return pool[0] || null;
}

export function premiumTabTasks(tasks, tabId, { dayIso, todayIso, rootFolderId = "my_life" } = {}) {
  const all = tasks || [];
  const week = weekDays(dayIso || todayIso);
  switch (tabId) {
    case "inbox":
      return all.filter((t) => isOpenTask(t) && !flowOf(t) && (!t.folderId || t.folderId === rootFolderId));
    case "next": {
      const n = nextStrideTask(all, dayIso || todayIso, todayIso);
      return n ? [n] : [];
    }
    case "week":
      return all.filter((t) => isOpenTask(t) && !flowOf(t) && t.dueDate && week.includes(t.dueDate));
    case "waiting":
      return all.filter((t) => isOpenTask(t) && flowOf(t) === "waiting");
    case "someday":
      return all.filter((t) => isOpenTask(t) && flowOf(t) === "someday");
    case "done":
      return all.filter((t) => isDoneTask(t) && (t.completedOn || "") === (dayIso || todayIso));
    case "trash":
      return all.filter(isTrashed);
    default:
      return all.filter((t) => !isTrashed(t));
  }
}

export function premiumTabCounts(tasks, opts) {
  const out = {};
  for (const id of PREMIUM_TABS) out[id] = premiumTabTasks(tasks, id, opts).length;
  return out;
}

// Soft delete: anything deleted lands in Trash and can come back.
// Permanent deletion happens only from Trash (empty / delete forever).
export const trashTask = (t, now = Date.now()) =>
  isTrashed(t) ? t : { ...t, status: "trash", prevStatus: taskStatus(t), trashedAt: now };
export const restoreTask = (t) => {
  if (!isTrashed(t)) return t;
  const { trashedAt, prevStatus, ...rest } = t;
  const status = prevStatus && prevStatus !== "trash" ? prevStatus : "open";
  return { ...rest, status, done: status === "done" };
};
export const setFlowState = (t, flow) =>
  ({ ...t, flowState: flow === "waiting" || flow === "someday" ? flow : null });
