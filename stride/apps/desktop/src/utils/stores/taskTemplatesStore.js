// Item 2: device-local task templates for the add bar. Holds the template
// map (id -> { id, name, createdAt, updatedAt, draft }). Drafts carry only
// the whitelisted plain task fields from the shared normalizeTemplateDraft,
// so synced-only fields and secrets can never be stored.
// Key uses the stride_local_ prefix so it stays out of sync, extras,
// selective sync and backups (same rule as reminderPrefsStore.js).
import {
  normalizeTemplateMap,
  upsertTemplate,
  removeTemplate,
  renameTemplate,
} from "@stride/shared";

export const TASK_TEMPLATES_KEY = "stride_local_taskTemplates";

export function normalizeTaskTemplates(raw, now) {
  return normalizeTemplateMap(raw, typeof now === "number" ? now : Date.now());
}

export function readTaskTemplates(now) {
  try {
    const raw = window.localStorage.getItem(TASK_TEMPLATES_KEY);
    return normalizeTaskTemplates(raw ? JSON.parse(raw) : null, now);
  } catch {
    return normalizeTaskTemplates(null, now);
  }
}

export function writeTaskTemplates(map, now) {
  const clean = normalizeTaskTemplates(map, now);
  try { window.localStorage.setItem(TASK_TEMPLATES_KEY, JSON.stringify(clean)); } catch { /* storage full/blocked */ }
  return clean;
}

export function upsertTaskTemplate(map, name, draft, now, makeId) {
  return upsertTemplate(map, name, draft, typeof now === "number" ? now : Date.now(), makeId || (() => `tpl_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`));
}

export function removeTaskTemplate(map, id, now) {
  return removeTemplate(map, id, typeof now === "number" ? now : Date.now());
}

export function renameTaskTemplate(map, id, name, now) {
  return renameTemplate(map, id, name, typeof now === "number" ? now : Date.now());
}
