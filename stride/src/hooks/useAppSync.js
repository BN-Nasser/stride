import { useEffect } from "react";

export function useAppSync(S) {
  const {
    activeFolderId, folders, setActiveFolderId, ROOT_MY_LIFE_ID,
    coreFolderPages, folderPages, activeFolderPageId, setActiveFolderPageId,
    setFolderSwipePage, loaded, cleanedLegacyDefaultsRef, setCourseDefs, setHabitDefs
  } = S;

  useEffect(() => {
    if (activeFolderId !== "all" && !(folders || []).some(f => f.id === activeFolderId)) {
      setActiveFolderId(ROOT_MY_LIFE_ID);
    }
  }, [folders, activeFolderId, setActiveFolderId, ROOT_MY_LIFE_ID]);

  useEffect(() => {
    const currentFolderId = activeFolderId || ROOT_MY_LIFE_ID;
    const availableIds = [];
    if (coreFolderPages?.tasks?.enabled !== false) availableIds.push("tasks");
    if (coreFolderPages?.habits?.enabled !== false) availableIds.push("habits");
    if (coreFolderPages?.courses?.enabled !== false) availableIds.push("courses");
    (folderPages || [])
      .filter(p => (p.folderId || ROOT_MY_LIFE_ID) === currentFolderId)
      .forEach(p => availableIds.push(p.id));
    if (availableIds.includes(activeFolderPageId)) return;
    const nextId = availableIds[0] || "tasks";
    setActiveFolderPageId(nextId);
    if (nextId === "habits" || nextId === "courses") setFolderSwipePage(nextId);
  }, [activeFolderId, activeFolderPageId, coreFolderPages, folderPages, ROOT_MY_LIFE_ID, setActiveFolderPageId, setFolderSwipePage]);


}
