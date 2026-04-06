import type { StrideFolder } from "../types";

export function createFolderEntry(
  list: StrideFolder[],
  folder: Omit<StrideFolder, "id"> & { id?: string }
): StrideFolder[] {
  const id = folder.id || `folder_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;
  return [...list, { ...folder, id, parentId: folder.parentId ?? null }];
}

export function renameStrideFolder(list: StrideFolder[], id: string, name: string): StrideFolder[] {
  return list.map((f) => (f.id === id ? { ...f, name } : f));
}

export function deleteFolderCascade(list: StrideFolder[], id: string): StrideFolder[] {
  const remove = new Set<string>();
  const walk = (fid: string) => {
    remove.add(fid);
    list.filter((f) => f.parentId === fid).forEach((c) => walk(c.id));
  };
  walk(id);
  return list.filter((f) => !remove.has(f.id));
}
