// SEAM. The only file the desktop stores import synced-list logic from.
// Today it re-exports the LOCAL STUB. When the shared syncedLists module lands,
// swap this one line to: export * from "@stride/shared";
// and delete _syncedListsStub.js in the same commit (tests/desktop/syncedListsSeamGuard.test.mjs enforces it).
export * from "./_syncedListsStub.js";
