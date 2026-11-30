/** I02: import tasks from CSV or JSON exports of common apps (free, on-device). Pure parsing + mapping; UI on the line. */

export interface ImportedTask { title: string; note?: string; dueDate?: string; priority?: 'none' | 'low' | 'medium' | 'high'; tags: string[]; listName?: string; status: 'open' | 'done' }

const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})/;
const normDate = (s: string): string | undefined => { const m = DATE_RE.exec(s.trim()); return m ? `${m[1]}-${m[2]}-${m[3]}` : undefined; };
const normPriority = (s: string): ImportedTask['priority'] => {
  const v = s.trim().toLowerCase();
  if (['high', '3'].includes(v)) return 'high';
  if (['medium', 'med', '2'].includes(v)) return 'medium';
  if (['low', '1'].includes(v)) return 'low';
  return 'none';
};

/** RFC4180-ish CSV: quoted fields with "" escapes, \n inside quotes. */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let cur: string[] = [], field = '', inQ = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQ) {
      if (c === '"') { if (text[i + 1] === '"') { field += '"'; i++; } else inQ = false; }
      else field += c;
    } else if (c === '"') inQ = true;
    else if (c === ',') { cur.push(field); field = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      cur.push(field); field = '';
      if (cur.length > 1 || cur[0] !== '') rows.push(cur);
      cur = [];
    } else field += c;
  }
  if (field !== '' || cur.length) { cur.push(field); rows.push(cur); }
  return rows;
}

const FIELD_MAP: Record<string, keyof ImportedTask> = {
  title: 'title', name: 'title', task: 'title', content: 'title',
  note: 'note', notes: 'note', description: 'note',
  due: 'dueDate', duedate: 'dueDate', 'due date': 'dueDate', date: 'dueDate',
  priority: 'priority', tags: 'tags', tag: 'tags', labels: 'tags', list: 'listName', listname: 'listName', folder: 'listName',
  status: 'status', state: 'status', done: 'status', completed: 'status',
};

/** Header-based CSV import. Unknown columns are ignored. */
export function importCsvTasks(text: string): ImportedTask[] {
  const rows = parseCsv(text);
  if (rows.length < 2) return [];
  const header = rows[0].map((h) => FIELD_MAP[h.trim().toLowerCase()] ?? null);
  const out: ImportedTask[] = [];
  for (const r of rows.slice(1)) {
    const t: ImportedTask = { title: '', tags: [], status: 'open' };
    let hasTitle = false;
    r.forEach((cell, i) => {
      const f = header[i];
      if (!f) return;
      if (f === 'title') { t.title = cell.trim(); hasTitle = !!t.title; }
      else if (f === 'note') t.note = cell;
      else if (f === 'dueDate') { const d = normDate(cell); if (d) t.dueDate = d; }
      else if (f === 'priority') t.priority = normPriority(cell);
      else if (f === 'tags') t.tags = cell.split(/[;,]/).map((x) => x.trim().replace(/^#/, '')).filter(Boolean);
      else if (f === 'listName') t.listName = cell.trim() || undefined;
      else if (f === 'status') { const v = cell.trim().toLowerCase(); t.status = ['done', 'completed', 'true', '1', 'yes', 'checked'].includes(v) ? 'done' : 'open'; }
    });
    if (hasTitle) out.push(t);
  }
  return out;
}

/** JSON import: an array, or {tasks|items|todos: []}; per item it reads title/name/content, note/description, due/date, priority, tags/labels, list/folder, status/completed. */
export function importJsonTasks(text: string): ImportedTask[] {
  let data: unknown;
  try { data = JSON.parse(text); } catch { return []; }
  const arr = Array.isArray(data) ? data
    : (data && typeof data === 'object'
        ? ((data as Record<string, unknown>).tasks ?? (data as Record<string, unknown>).items ?? (data as Record<string, unknown>).todos)
        : null);
  if (!Array.isArray(arr)) return [];
  const out: ImportedTask[] = [];
  for (const it of arr) {
    if (!it || typeof it !== 'object') continue;
    const o = it as Record<string, unknown>;
    const title = String(o.title ?? o.name ?? o.content ?? '').trim();
    if (!title) continue;
    const t: ImportedTask = { title, tags: [], status: 'open' };
    const note = o.note ?? o.description; if (typeof note === 'string') t.note = note;
    const due = o.due ?? o.dueDate ?? o.date; if (typeof due === 'string') { const d = normDate(due); if (d) t.dueDate = d; }
    if (typeof o.priority === 'string' || typeof o.priority === 'number') t.priority = normPriority(String(o.priority));
    const tags = o.tags ?? o.labels; if (Array.isArray(tags)) t.tags = tags.map(String).map((x) => x.replace(/^#/, '')).filter(Boolean);
    const list = o.list ?? o.listName ?? o.folder; if (typeof list === 'string' && list.trim()) t.listName = list.trim();
    const st = o.status ?? o.state; if (typeof st === 'string' && ['done', 'completed'].includes(st.toLowerCase())) t.status = 'done';
    if (o.completed === true) t.status = 'done';
    out.push(t);
  }
  return out;
}
