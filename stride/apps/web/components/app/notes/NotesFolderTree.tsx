"use client";

import { useEffect, useState } from "react";
import { NOTES_ROOT_FOLDER_ID } from "@stride/shared";
import type { NotesFolder } from "@stride/shared";
import { Folder, FolderOpen } from "lucide-react";
import { flattenFolders, folderAndDescendantIds } from "./noteFolders";
import { useNoteFolderText } from "./noteFolderText";

const FIELD =
  "rounded-lg border border-white/10 bg-black/30 px-2 py-1.5 text-xs text-white";

/** Folder tree for the notes sidebar. The root folder is shown as "All Notes". */
export function NotesFolderTree({
  folders,
  selectedId,
  counts,
  onSelect,
}: {
  folders: NotesFolder[];
  selectedId: string;
  counts: Map<string, number>;
  onSelect: (id: string) => void;
}) {
  const tt = useNoteFolderText();
  const rows = flattenFolders(folders, NOTES_ROOT_FOLDER_ID);
  const rootFolder = folders.find((f) => f.id === NOTES_ROOT_FOLDER_ID);
  const rootName = !rootFolder || rootFolder.name === "All Notes" ? tt("allNotes") : rootFolder.name;
  const allRows = [{ id: NOTES_ROOT_FOLDER_ID, name: rootName, depth: 0 }, ...rows.map((r) => ({ id: r.folder.id, name: r.folder.name || r.folder.id, depth: r.depth }))];
  const total = Array.from(counts.values()).reduce((a, b) => a + b, 0);

  return (
    <nav aria-label={tt("folders")}>
      <ul className="space-y-0.5">
        {allRows.map((r) => {
          const active = r.id === selectedId;
          const count = r.id === NOTES_ROOT_FOLDER_ID ? total : counts.get(r.id) ?? 0;
          const Icon = active ? FolderOpen : Folder;
          return (
            <li key={r.id}>
              <button
                type="button"
                aria-current={active ? "true" : undefined}
                onClick={() => onSelect(r.id)}
                className={`flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-start text-sm transition-colors ${active ? "text-white" : "text-slate-400 hover:bg-white/5"}`}
                style={{
                  paddingInlineStart: 8 + r.depth * 14,
                  backgroundColor: active ? "color-mix(in srgb, var(--stride-accent, #6366f1) 22%, transparent)" : undefined,
                }}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="flex-1 truncate">{r.name}</span>
                <span className="text-xs text-slate-600">{count}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/** Add / rename / move / delete controls for the selected folder. */
export function FolderToolbar({
  folders,
  selectedId,
  onCreate,
  onRename,
  onMove,
  onDelete,
}: {
  folders: NotesFolder[];
  selectedId: string;
  onCreate: (name: string) => void;
  onRename: (id: string, name: string) => void;
  onMove: (id: string, parentId: string) => void;
  onDelete: (id: string) => void;
}) {
  const tt = useNoteFolderText();
  const [newName, setNewName] = useState("");
  const [renaming, setRenaming] = useState(false);
  const [renameText, setRenameText] = useState("");
  const isRoot = selectedId === NOTES_ROOT_FOLDER_ID;
  const selected = folders.find((f) => f.id === selectedId);

  useEffect(() => {
    setRenaming(false);
    setRenameText(selected?.name ?? "");
  }, [selectedId, selected?.name]);

  const blocked = folderAndDescendantIds(folders, selectedId);
  const parentOptions = flattenFolders(folders, NOTES_ROOT_FOLDER_ID).filter((r) => !blocked.has(r.folder.id));
  const currentParent = selected?.parentId && selected.parentId !== NOTES_ROOT_FOLDER_ID ? selected.parentId : NOTES_ROOT_FOLDER_ID;

  const add = () => {
    const v = newName.trim();
    if (!v) return;
    onCreate(v);
    setNewName("");
  };

  return (
    <div className="space-y-2 border-t border-white/10 pt-3">
      <div className="flex gap-1">
        <input
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.nativeEvent.isComposing) add();
          }}
          placeholder={tt("folderNamePlaceholder")}
          aria-label={tt("newFolder")}
          className={`${FIELD} min-w-0 flex-1`}
        />
        <button type="button" onClick={add} className="rounded-lg border border-white/10 px-2 text-xs text-slate-200 hover:bg-white/5">
          {tt("addFolder")}
        </button>
      </div>
      {!isRoot && selected && (
        <div className="space-y-2">
          {renaming ? (
            <div className="flex gap-1">
              <input
                value={renameText}
                onChange={(e) => setRenameText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.nativeEvent.isComposing && renameText.trim()) {
                    onRename(selected.id, renameText.trim());
                    setRenaming(false);
                  }
                  if (e.key === "Escape") setRenaming(false);
                }}
                aria-label={tt("rename")}
                className={`${FIELD} min-w-0 flex-1`}
              />
              <button
                type="button"
                className="rounded-lg border border-white/10 px-2 text-xs text-slate-200 hover:bg-white/5"
                onClick={() => {
                  if (renameText.trim()) onRename(selected.id, renameText.trim());
                  setRenaming(false);
                }}
              >
                {tt("save")}
              </button>
              <button type="button" className="px-1 text-xs text-slate-400 hover:text-white" onClick={() => setRenaming(false)}>
                {tt("cancel")}
              </button>
            </div>
          ) : (
            <button type="button" className="py-1 text-xs text-slate-300 hover:underline" onClick={() => setRenaming(true)}>
              {tt("rename")}
            </button>
          )}
          <label className="flex items-center gap-2 text-xs text-slate-400">
            <span>{tt("moveTo")}</span>
            <select
              className={`${FIELD} min-w-0 flex-1`}
              value={currentParent}
              onChange={(e) => onMove(selected.id, e.target.value)}
            >
              <option value={NOTES_ROOT_FOLDER_ID}>{tt("topLevel")}</option>
              {parentOptions.map((r) => (
                <option key={r.folder.id} value={r.folder.id}>
                  {`${"– ".repeat(r.depth - 1)}${r.folder.name || r.folder.id}`}
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            className="py-1 text-xs text-red-400/90 hover:text-red-300 hover:underline"
            onClick={() => {
              if (window.confirm(tt("confirmDeleteFolder"))) onDelete(selected.id);
            }}
          >
            {tt("deleteFolder")}
          </button>
        </div>
      )}
    </div>
  );
}
