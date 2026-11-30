import { MMKV } from "react-native-mmkv";
import { useStrideStore, selectSyncPayload } from "@stride/shared";

// Backup export/import for mobile. Same file format as desktop ("stride-backup" v2) and same shape checks.
// Mobile holds the 15 core categories only; desktop "extras" in a file are reported and skipped, never applied.
export const BACKUP_KEYS = ["settings","icons","iconLibrary","courseDefs","habitDefs","folders","folderPages","tasks","graphSettings","progress","subProg","habits","habHist","notes","recStart"] as const;
const kv = new MMKV({ id: "stride-backups" });
const PREFIX = "preimport-";
const EXTRAS_KEY = "kept-extras";
// Desktop-only extras from imported files cannot be shown on mobile; they are kept here verbatim and written back on export (not synced).
function keptExtras(): Record<string, any> {
  try { const r = kv.getString(EXTRAS_KEY); const o = r ? JSON.parse(r) : {}; return o && typeof o === "object" && !Array.isArray(o) ? o : {}; } catch { return {}; }
}

const isObj = (v: any) => v !== null && typeof v === "object" && !Array.isArray(v);
const isStr = (v: any) => typeof v === "string";
const idOk = (v: any) => typeof v === "string" || typeof v === "number";
const arrOfObjs = (v: any, strFields: string[] = []) => Array.isArray(v) && v.every((e: any) => isObj(e) && (e.id === undefined || idOk(e.id)) && strFields.every((f) => e[f] === undefined || e[f] === null || isStr(e[f])));
// progress/subProg values: a finite count (legacy) or an array of finite session numbers (what desktop markSessionDone writes).
const progOk = (x: any) => (typeof x === "number" && Number.isFinite(x)) || (Array.isArray(x) && x.every((n: any) => typeof n === "number" && Number.isFinite(n)));
const dayMap = (v: any) => isObj(v) && Object.values(v).every((d: any) => isObj(d) && Object.values(d).every((x: any) => typeof x === "boolean" || typeof x === "number"));
// Deep-enough shape check so wrongly shaped nested data is rejected BEFORE it is stored (stored bad shapes can crash rendering).
// Returns an error string or "" when fine.
export function checkShape(key: string, v: any): string {
  switch (key) {
    case "settings": return isObj(v) && (v.lang === undefined || v.lang === "en" || v.lang === "ar") && (v.theme === undefined || isStr(v.theme)) ? "" : "settings";
    case "graphSettings": return isObj(v) ? "" : "graphSettings";
    case "icons": return isObj(v) && Object.values(v).every(isStr) ? "" : "icons";
    case "progress": case "subProg": return isObj(v) && Object.values(v).every(progOk) ? "" : key;
    case "habits": case "habHist": return dayMap(v) ? "" : key;
    case "tasks": return arrOfObjs(v, ["text", "title", "list", "dueDate"]) && v.every((e: any) => e.text !== undefined || e.title !== undefined) ? "" : "tasks";
    case "courseDefs": case "habitDefs": case "folders": return arrOfObjs(v, ["name", "nameAr", "title"]) && v.every((e: any) => e.id !== undefined) ? "" : key;
    case "folderPages": return arrOfObjs(v, ["name", "nameAr", "folderId", "pageType"]) && v.every((e: any) => e.id !== undefined) ? "" : key;
    case "iconLibrary": return Array.isArray(v) && v.every((e: any) => isStr(e) || (isObj(e) && (e.id === undefined || idOk(e.id)))) ? "" : key;
    case "notes": return Array.isArray(v) ? (arrOfObjs(v, ["title"]) ? "" : key) : isObj(v) ? "" : key;
    case "recStart": return isStr(v) && (v === "" || /^\d{4}-\d{2}-\d{2}/.test(v)) ? "" : key;
    case "customFilters": case "customTags": return arrOfObjs(v, ["name", "label"]) ? "" : key;
    case "focusRecords": return arrOfObjs(v) ? "" : key;
    case "folderPageItems": case "folderPageNotebooks": case "focusDailyLog": return isObj(v) ? "" : key;
    default: return "";
  }
}


const coreTypeOk = (k: string, v: any) => (["tasks","courseDefs","habitDefs","folders","folderPages","iconLibrary"].includes(k) ? Array.isArray(v) : k === "recStart" ? typeof v === "string" : k === "notes" ? (Array.isArray(v) || (v && typeof v === "object")) : v && typeof v === "object");
const countOf = (v: any) => (Array.isArray(v) ? v.length : v && typeof v === "object" ? Object.keys(v).length : 1);

export function buildBackupText(): string {
  const data = selectSyncPayload(useStrideStore.getState());
  return JSON.stringify({ format: "stride-backup", version: 2, exportedAt: new Date().toISOString(), data, extras: keptExtras() }, null, 2);
}

export type ParsedBackup =
  | { ok: false; error: string }
  | { ok: true; data: Record<string, any>; extras: Record<string, any>; core: string[]; categories: { key: string; count: number }[]; skippedExtras: string[] };

// Step 1: validate only. Nothing changes.
export function parseBackupText(text: string): ParsedBackup {
  try {
    const parsed = JSON.parse(text);
    const data = parsed && parsed.format === "stride-backup" && parsed.data ? parsed.data : parsed;
    if (!data || typeof data !== "object" || Array.isArray(data)) return { ok: false, error: "Not a Stride backup file" };
    const core = (BACKUP_KEYS as readonly string[]).filter((k) => Object.prototype.hasOwnProperty.call(data, k));
    const extras = parsed && parsed.extras && typeof parsed.extras === "object" && !Array.isArray(parsed.extras) ? parsed.extras : {};
    const skippedExtras = Object.keys(extras);
    if (!core.length) return { ok: false, error: "Not a Stride backup file" };
    const bad = core.find((k) => !coreTypeOk(k, data[k]) || checkShape(k, data[k]));
    if (bad) return { ok: false, error: `Invalid field: ${bad}` };
    return { ok: true, data, extras, core, categories: core.map((k) => ({ key: k, count: countOf(data[k]) })), skippedExtras };
  } catch {
    return { ok: false, error: "Could not read backup text" };
  }
}

export function lastPreimportText(): string | null {
  const keys = kv.getAllKeys().filter((k) => k.startsWith(PREFIX)).sort();
  const k = keys[keys.length - 1];
  return k ? kv.getString(k) ?? null : null;
}

// Step 2: keep a copy of this device first (last 3, verified by reading it back). Returns the copy text so the UI can hand it to the share sheet.
export function savePreimportCopy(): { ok: true; text: string } | { ok: false; error: string } {
  try {
    const text = buildBackupText();
    if (text.length < 50) return { ok: false, error: "Could not create a backup of this device first. Nothing was changed." };
    const key = PREFIX + new Date().toISOString();
    kv.set(key, text);
    if (kv.getString(key) !== text) return { ok: false, error: "Could not create a backup of this device first. Nothing was changed." };
    kv.getAllKeys().filter((k) => k.startsWith(PREFIX)).sort().slice(0, -3).forEach((k) => kv.delete(k));
    return { ok: true, text };
  } catch {
    return { ok: false, error: "Could not create a backup of this device first. Nothing was changed." };
  }
}

// Step 3: replace only the categories present in the file.
export function applyBackup(parsed: Extract<ParsedBackup, { ok: true }>) {
  const pick: Record<string, any> = {};
  parsed.core.forEach((k) => (pick[k] = parsed.data[k]));
  useStrideStore.getState().hydrate(pick);
  // Keep desktop-only extras verbatim so a later mobile export does not drop them.
  if (Object.keys(parsed.extras).length) kv.set(EXTRAS_KEY, JSON.stringify({ ...keptExtras(), ...parsed.extras }));
}

export function restoreLastPreimport(): { ok: boolean; error?: string } {
  const t = lastPreimportText();
  if (!t) return { ok: false, error: "No pre-import copy on this device" };
  const p = parseBackupText(t);
  if (!p.ok) return { ok: false, error: "Pre-import copy unreadable" };
  applyBackup(p);
  return { ok: true };
}
