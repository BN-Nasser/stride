/**
 * Z20: turn pasted text into task drafts. Parsing only: it returns drafts and hints; the app shows them and the user confirms.
 * Reading the clipboard itself is a platform step (permission, and on some platforms only on a user tap) and is not decided here.
 */
export interface TaskDraft {
  title: string;
  /** hints found in the line, never applied by themselves */
  time?: string;
  date?: string;
}

const MAX_LINES = 50;
const MAX_TITLE = 300;
const LEAD_RE = /^\s*(?:[-*\u2022\u25E6\u25AA]|\d{1,3}[.)]|\[[ xX]?\]|\u2610|\u2611|[\u0660-\u0669]{1,3}[.)])\s*/;

export function parseClipboardLines(text: string): TaskDraft[] {
  if (typeof text !== "string") return [];
  const out: TaskDraft[] = [];
  for (const raw of text.replace(/\r\n?/g, "\n").split("\n")) {
    let line = raw.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, " ");
    // strip repeated list markers, such as "- [ ] "
    for (let i = 0; i < 2 && LEAD_RE.test(line); i++) line = line.replace(LEAD_RE, "");
    line = line.replace(/\s+/g, " ").trim();
    if (!line) continue;
    const draft: TaskDraft = { title: line.slice(0, MAX_TITLE) };
    const tm = /(?:^|\s)([01]?\d|2[0-3]):([0-5]\d)(?=\s|$)/.exec(line);
    if (tm) draft.time = `${tm[1].padStart(2, "0")}:${tm[2]}`;
    const dm = /(?:^|\s)(\d{4})-(\d{2})-(\d{2})(?=\s|$)/.exec(line);
    if (dm) {
      const t = new Date(Date.UTC(+dm[1], +dm[2] - 1, +dm[3]));
      if (t.getUTCFullYear() === +dm[1] && t.getUTCMonth() === +dm[2] - 1 && t.getUTCDate() === +dm[3]) draft.date = `${dm[1]}-${dm[2]}-${dm[3]}`;
    }
    out.push(draft);
    if (out.length >= MAX_LINES) break;
  }
  return out;
}

/** True when the text is worth offering "add as task(s)": at least one line, and not just a bare number or URL. */
export function worthOffering(text: string): boolean {
  const drafts = parseClipboardLines(text);
  if (!drafts.length) return false;
  if (drafts.length === 1) {
    const t = drafts[0].title;
    if (/^https?:\/\/\S+$/.test(t) || /^[\d\s.,+\-()]+$/.test(t)) return false;
  }
  return true;
}
