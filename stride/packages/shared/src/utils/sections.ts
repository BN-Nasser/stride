// Item 3: sections inside folders. A section is { id, name } stored on the
// folder object (optional `sections` field), so folder create/rename/delete
// and whole-object sync pass it through with zero changes to the sync layer.
// Tasks point at a section with optional `sectionId` + `sectionOrder` fields;
// updateTask spreads patches, so the fields survive updates. createTask
// builds from an explicit field list, so callers set the two fields on the
// object createTask returns (approved option b: zero CA-owned change).
// Collapsed state is NOT here: it is device-local (stride_local_ key) keyed
// by folder+section id. Pure module; no React, no storage.

import type { StrideFolder, StrideTask } from "../types";

export const MAX_SECTIONS_PER_FOLDER = 30;
const MAX_SECTION_NAME = 60;
/** Orders rebalance when neighbors get closer than this gap. */
const MIN_ORDER_GAP = 1e-4;

export interface SectionLike {
  id: string;
  name: string;
}

export interface SectionTaskLike {
  id: string;
  folderId?: string | null;
  sectionId?: string | null;
  sectionOrder?: number | null;
  createdAt?: number | null;
}

const cleanName = (v: unknown): string | undefined => {
  if (typeof v !== "string") return undefined;
  const s = v.trim().slice(0, MAX_SECTION_NAME);
  return s ? s : undefined;
};

/** Defensive read of a folder's sections: keeps only well-formed {id,name}
 *  entries, dedupes by id (first wins), caps the count. Never throws. */
export function normalizeFolderSections(raw: unknown): SectionLike[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: SectionLike[] = [];
  for (const s of raw) {
    if (!s || typeof s !== "object") continue;
    const id = (s as any).id;
    const name = cleanName((s as any).name);
    if (typeof id !== "string" || !id || !name || seen.has(id)) continue;
    seen.add(id);
    out.push({ id, name });
    if (out.length >= MAX_SECTIONS_PER_FOLDER) break;
  }
  return out;
}

export function makeSectionId(now?: number): string {
  const t = typeof now === "number" ? now : Date.now();
  return `sec_${t}_${Math.random().toString(36).slice(2, 8)}`;
}

/** Append a section to a folder. Returns the same folder reference when the
 *  name is blank or the folder is full (no-op), else a new folder object. */
export function addSectionToFolder<T extends { sections?: unknown }>(folder: T, name: string, id?: string): T {
  const clean = cleanName(name);
  if (!clean) return folder;
  const sections = normalizeFolderSections(folder.sections);
  if (sections.length >= MAX_SECTIONS_PER_FOLDER) return folder;
  return { ...folder, sections: [...sections, { id: id || makeSectionId(), name: clean }] };
}

/** Rename a section in place (by id). Blank name is a no-op. */
export function renameSectionInFolder<T extends { sections?: unknown }>(folder: T, sectionId: string, name: string): T {
  const clean = cleanName(name);
  if (!clean) return folder;
  const sections = normalizeFolderSections(folder.sections);
  if (!sections.some((s) => s.id === sectionId)) return folder;
  return { ...folder, sections: sections.map((s) => (s.id === sectionId ? { ...s, name: clean } : s)) };
}

/** Remove a section from a folder. Tasks are handled separately via
 *  removeSectionFromTasks so the caller can update both collections. */
export function removeSectionFromFolder<T extends { sections?: unknown }>(folder: T, sectionId: string): T {
  const sections = normalizeFolderSections(folder.sections);
  const next = sections.filter((s) => s.id !== sectionId);
  if (next.length === sections.length) return folder;
  const out: any = { ...folder };
  if (next.length === 0) delete out.sections;
  else out.sections = next;
  return out;
}

/** Move every task pointing at sectionId back to unsectioned (fields
 *  removed, not nulled, so old payloads stay clean). */
export function removeSectionFromTasks<T extends SectionTaskLike>(tasks: T[], sectionId: string): T[] {
  return tasks.map((t) => {
    if (t.sectionId !== sectionId) return t;
    const out: any = { ...t };
    delete out.sectionId;
    delete out.sectionOrder;
    return out;
  });
}

/** Next append order inside a section: max existing sectionOrder + 1 (1 when empty). */
export function nextSectionOrder<T extends SectionTaskLike>(tasks: T[], sectionId: string): number {
  let max = 0;
  for (const t of tasks) {
    if (t.sectionId === sectionId && typeof t.sectionOrder === "number" && t.sectionOrder > max) max = t.sectionOrder;
  }
  return max + 1;
}

/** Fractional order between two neighbors. before/after may be null at the
 *  ends. Returns null when the gap is too small and a rebalance is needed. */
export function orderBetween(before: number | null, after: number | null): number | null {
  if (before == null && after == null) return 1;
  if (before == null) return (after as number) / 2;
  if (after == null) return before + 1;
  if (after - before < MIN_ORDER_GAP) return null;
  return before + (after - before) / 2;
}

/** Rewrite a section's orders as 1..n in current order. Only tasks in the
 *  section are touched; everything else keeps its reference. */
export function rebalanceSectionOrders<T extends SectionTaskLike>(tasks: T[], sectionId: string): T[] {
  const inSection = tasks
    .filter((t) => t.sectionId === sectionId)
    .sort((a, b) => (a.sectionOrder ?? 0) - (b.sectionOrder ?? 0));
  const orderById = new Map<string, number>();
  inSection.forEach((t, i) => orderById.set(t.id, i + 1));
  return tasks.map((t) => (orderById.has(t.id) ? ({ ...t, sectionOrder: orderById.get(t.id) } as T) : t));
}

/** Assign a task to a section (or unsectioned when sectionId is null),
 *  appending at the end of the target section. Fields are deleted on the
 *  unsectioned path. Other tasks keep their references. */
export function moveTaskToSection<T extends SectionTaskLike>(tasks: T[], taskId: string, sectionId: string | null): T[] {
  return tasks.map((t) => {
    if (t.id !== taskId) return t;
    if (sectionId == null) {
      const out: any = { ...t };
      delete out.sectionId;
      delete out.sectionOrder;
      return out;
    }
    return { ...t, sectionId, sectionOrder: nextSectionOrder(tasks, sectionId) };
  });
}

export interface SectionGroup<T> {
  /** null for the unsectioned group, else the section id. */
  sectionId: string | null;
  name: string;
  tasks: T[];
}

/** Group a folder's tasks under its sections for the list view. Unsectioned
 *  first (the existing flat list), then sections in folder order. Tasks are
 *  sorted by sectionOrder with createdAt as tiebreak. A task whose sectionId
 *  does not exist on its own folder renders as unsectioned. Only tasks that
 *  belong to the folder itself are sectioned; child-folder tasks stay
 *  unsectioned. */
export function groupTasksBySection<T extends SectionTaskLike>(
  tasks: T[],
  folderId: string,
  sections: SectionLike[],
  unsectionedName: string
): SectionGroup<T>[] {
  const own = tasks.filter((t) => (t.folderId ?? null) === folderId);
  const rest = tasks.filter((t) => (t.folderId ?? null) !== folderId);
  const valid = new Set(sections.map((s) => s.id));
  const byOrder = (a: T, b: T) => (a.sectionOrder ?? 0) - (b.sectionOrder ?? 0) || (a.createdAt ?? 0) - (b.createdAt ?? 0);
  const unsectioned = own.filter((t) => !t.sectionId || !valid.has(t.sectionId));
  const groups: SectionGroup<T>[] = [
    { sectionId: null, name: unsectionedName, tasks: [...unsectioned, ...rest] },
  ];
  for (const s of sections) {
    groups.push({ sectionId: s.id, name: s.name, tasks: own.filter((t) => t.sectionId === s.id).sort(byOrder) });
  }
  return groups;
}
