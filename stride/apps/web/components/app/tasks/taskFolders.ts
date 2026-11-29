import type { StrideFolder } from "@stride/shared";

export const DEFAULT_FOLDER_ID = "my_life";

export function folderName(f: StrideFolder, lang: string): string {
  const name = lang === "ar" ? f.nameAr || f.name || f.nameEn : f.nameEn || f.name || f.nameAr;
  return name || f.id;
}

/** Flat, depth-first folder list for a <select>. Guards against cycles and orphans. */
export function folderOptions(folders: StrideFolder[], lang: string): { id: string; label: string }[] {
  const ids = new Set(folders.map((f) => f.id));
  const children = new Map<string | null, StrideFolder[]>();
  folders.forEach((f) => {
    const parent = f.parentId && ids.has(f.parentId) ? f.parentId : null;
    const arr = children.get(parent) ?? [];
    arr.push(f);
    children.set(parent, arr);
  });
  const out: { id: string; label: string }[] = [];
  const seen = new Set<string>();
  const walk = (parent: string | null, depth: number) => {
    (children.get(parent) ?? []).forEach((f) => {
      if (seen.has(f.id)) return;
      seen.add(f.id);
      out.push({ id: f.id, label: `${"– ".repeat(depth)}${folderName(f, lang)}` });
      walk(f.id, depth + 1);
    });
  };
  walk(null, 0);
  // Corrupted data (for example A -> B -> A) is never reached from a root. List those folders at the top
  // level, one at a time, so they stay visible and selectable. Nothing is mutated and no loop can occur.
  folders.forEach((f) => {
    if (seen.has(f.id)) return;
    seen.add(f.id);
    out.push({ id: f.id, label: folderName(f, lang) });
    walk(f.id, 1);
  });
  return out;
}

/** Folder to preselect for new tasks: "my_life" when it exists (or there are no folders yet), else the first folder. */
export function defaultFolderId(folders: StrideFolder[]): string {
  if (folders.length === 0 || folders.some((f) => f.id === DEFAULT_FOLDER_ID)) return DEFAULT_FOLDER_ID;
  return folders[0].id;
}
