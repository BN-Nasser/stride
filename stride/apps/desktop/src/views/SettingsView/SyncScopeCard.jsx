import { useState } from "react";
import {
  SYNC_RULES_KEY,
  MAX_FILE_BYTE_OPTIONS,
  DEFAULT_MAX_FILE_BYTES,
  parseSyncRules,
  serializeSyncRules,
  toggleFolder,
  toggleCourse,
  setSyncAll,
  setMaxFileBytes,
  ROOT_NOTES_FOLDER_ID,
  EXCLUDABLE_EXTRA_KEYS,
  setExtraKeyExcluded,
} from "@stride/shared";

// Settings > Sync: "Sync all" switch and "Choose what to sync". Rules live in this device's local storage only.
// Excluding never deletes anything: local copies are always kept.
function readRules() {
  try { return parseSyncRules(localStorage.getItem(SYNC_RULES_KEY)); } catch { return parseSyncRules(null); }
}

// The four synced tracks (A1-A4). Checked = syncs. Unchecking one turns "Sync all" off, re-checking while "Sync all" is on changes nothing else
// (same rule as folders and courses). Excluding never deletes: the local copy stays and the cloud copy is left as is.
export const EXTRA_SET_LABELS = {
  savedFilters: { en: "Saved filters", ar: "الفلاتر المحفوظة" },
  tagDefs: { en: "Tag definitions", ar: "تعريفات الوسوم" },
  taskDefaults: { en: "Task defaults", ar: "الإعدادات الافتراضية للمهام" },
  calendarColorRules: { en: "Calendar color rules", ar: "قواعد ألوان التقويم" },
};
export function toggleExtraSet(rules, name) {
  const wasExcluded = rules.excludedExtraKeys.includes(name);
  const next = setExtraKeyExcluded(rules, name, !wasExcluded);
  return rules.all && wasExcluded ? { ...next, all: true } : next;
}

const HIDDEN_FOLDER_IDS = new Set([ROOT_NOTES_FOLDER_ID, "my_life"]);

// Union of task folders (payload.folders) and notes folders (notes.folders), deduped by id, roots hidden.
export function listSyncFolders(folders, notes) {
  const nf = notes && typeof notes === "object" && !Array.isArray(notes) && Array.isArray(notes.folders) ? notes.folders : [];
  const seen = new Set(); const out = [];
  for (const f of [...(Array.isArray(folders) ? folders : []), ...nf]) {
    if (!f || !f.id || HIDDEN_FOLDER_IDS.has(f.id) || seen.has(f.id)) continue;
    seen.add(f.id); out.push(f);
  }
  return out;
}

export default function SyncScopeCard({ lang, bg, accent, folders = [], notes = null, courses = [] }) {
  const ar = lang === "ar";
  const [rules, setRulesState] = useState(readRules);
  const [open, setOpen] = useState(false);
  const save = (next) => {
    setRulesState(next);
    try { localStorage.setItem(SYNC_RULES_KEY, serializeSyncRules(next)); } catch { /* keep in memory */ }
  };
  const shownFolders = listSyncFolders(folders, notes);
  // Unchecking a folder/course or choosing a limit turns "Sync all" off. Re-checking while "Sync all" is on changes nothing else.
  const keepAll = (next, wasAll, stillOn) => (wasAll && stillOn ? { ...next, all: true } : next);
  const hasExclusion = !rules.all && (rules.excludedFolderIds.length > 0 || rules.excludedCourseIds.length > 0 || rules.excludedExtraKeys.length > 0 || rules.maxFileBytes != null);
  const hasSaved = rules.excludedFolderIds.length > 0 || rules.excludedCourseIds.length > 0 || rules.excludedExtraKeys.length > 0 || rules.maxFileBytes != null;
  const shownCourses = (Array.isArray(courses) ? courses : []).filter((c) => c && c.id);
  const card = { background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 12, padding: "12px 14px" };
  const row = { display: "flex", alignItems: "center", gap: 8, fontSize: 12, color: bg.text, padding: "4px 0" };
  const head = { fontSize: 11, fontWeight: 700, color: bg.muted, margin: "10px 0 4px" };
  const limitMb = rules.maxFileBytes == null ? "none" : String(rules.maxFileBytes);
  return (
    <div data-testid="sync-scope-card" style={card} dir={ar ? "rtl" : "ltr"}>
      <label style={{ ...row, fontWeight: 700 }}>
        <input type="checkbox" role="switch" data-testid="sync-all-switch" checked={rules.all} onChange={(e) => save(setSyncAll(rules, e.target.checked))} />
        {ar ? "مزامنة الكل" : "Sync all"}
      </label>
      <button type="button" data-testid="sync-choose-toggle" onClick={() => setOpen((v) => !v)}
        style={{ background: "transparent", border: `1px solid ${bg.border}`, borderRadius: 9, color: accent, padding: "8px 16px", fontSize: 12, lineHeight: 1.4, whiteSpace: "nowrap", cursor: "pointer", marginTop: 6 }}>
        {ar ? "اختر ما تريد مزامنته" : "Choose what to sync"}
      </button>
      {hasExclusion && (
        <div data-testid="sync-exclusion-note" style={{ fontSize: 11, color: bg.muted, marginTop: 8 }}>
          {ar ? "العناصر المستبعدة تبقى على هذا الجهاز وتبقى في السحابة؛ لا يُحذف شيء" : "Excluded items stay on this device and stay in the cloud; nothing is deleted"}
        </div>
      )}
      {open && (
        <div data-testid="sync-choose-panel" style={{ opacity: rules.all && hasSaved ? 0.6 : 1 }}>
          {rules.all && hasSaved && (
            <div data-testid="sync-all-on-note" style={{ fontSize: 11, color: bg.muted, marginTop: 8 }}>
              {ar ? "اختياراتك محفوظة، لكن كل شيء يُزامَن ما دام خيار «مزامنة الكل» مفعّلًا" : "Your choices are saved, but everything syncs while Sync all is on"}
            </div>
          )}
          <div style={head}>{ar ? "المجلدات" : "Folders"}</div>
          {shownFolders.length === 0 && <div style={{ fontSize: 11, color: bg.muted }}>{ar ? "لا توجد مجلدات" : "No folders"}</div>}
          {shownFolders.map((f) => (
            <label key={f.id} style={row}>
              <input type="checkbox" checked={!rules.excludedFolderIds.includes(f.id)} onChange={() => save(keepAll(toggleFolder(rules, f.id), rules.all, rules.excludedFolderIds.includes(f.id)))} />
              {f.name || f.id}
            </label>
          ))}
          <div style={head}>{ar ? "المقررات" : "Courses"}</div>
          {shownCourses.length === 0 && <div style={{ fontSize: 11, color: bg.muted }}>{ar ? "لا توجد مقررات" : "No courses"}</div>}
          {shownCourses.map((c) => (
            <label key={c.id} style={row}>
              <input type="checkbox" checked={!rules.excludedCourseIds.includes(c.id)} onChange={() => save(keepAll(toggleCourse(rules, c.id), rules.all, rules.excludedCourseIds.includes(c.id)))} />
              {(ar && c.nameAr) || c.name || c.id}
            </label>
          ))}
          <div style={head}>{ar ? "المسارات المتزامنة" : "Synced tracks"}</div>
          {EXCLUDABLE_EXTRA_KEYS.map((name) => (
            <label key={name} style={row}>
              <input type="checkbox" data-testid={"sync-extra-" + name} checked={!rules.excludedExtraKeys.includes(name)} onChange={() => save(toggleExtraSet(rules, name))} />
              {(EXTRA_SET_LABELS[name] || { en: name, ar: name })[ar ? "ar" : "en"]}
            </label>
          ))}
          <div style={{ fontSize: 11, color: bg.muted, marginTop: 2 }}>
            {ar ? "اختيار المسارات المرئية في التقويم يبقى على هذا الجهاز فقط" : "Which calendar tracks are shown stays on this device only"}
          </div>
          <div style={head}>{ar ? "حد حجم الملفات" : "Files limit"}</div>
          <select data-testid="sync-file-limit" value={limitMb} onChange={(e) => save(keepAll(setMaxFileBytes(rules, e.target.value === "none" ? null : Number(e.target.value)), rules.all, e.target.value === "none"))}
            style={{ background: bg.card, color: bg.text, border: `1px solid ${bg.border}`, borderRadius: 8, padding: "6px 8px", fontSize: 12 }}>
            <option value="none">{ar ? "بدون حد" : "No limit"}</option>
            {MAX_FILE_BYTE_OPTIONS.map((b) => (
              <option key={b} value={String(b)}>{Math.round(b / 1048576)} MB{b === DEFAULT_MAX_FILE_BYTES ? (ar ? " (الافتراضي)" : " (default)") : ""}</option>
            ))}
          </select>
        </div>
      )}
      <div style={{ fontSize: 11, color: bg.muted, marginTop: 10 }}>
        {ar ? "النسخ المحلية تبقى دائمًا" : "Local copies are always kept"}
      </div>
    </div>
  );
}
