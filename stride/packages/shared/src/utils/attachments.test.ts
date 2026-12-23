// @ts-nocheck (test file: run with tsx; node:test types are not installed in this package)
import test from "node:test"; import assert from "node:assert/strict";
import {
  MAX_ATTACHMENT_BYTES,
  MAX_ATTACHMENTS_PER_TASK,
  attachmentDoc,
  attachmentRejection,
  formatBytes,
  isLocalOnly,
  normalizeAttachment,
  normalizeAttachments,
  totalAttachmentBytes,
  usageByAccount,
  withAccount,
} from "./attachments";

const DRIVE = { id: "att_1", name: "report.pdf", size: 2048, mime: "application/pdf", source: "drive", accountId: "acc_a", fileId: "drv_9", addedOn: "2026-12-23" };

test("a pointer needs a name, a file id and a size", () => {
  assert.equal(normalizeAttachment({ name: "", fileId: "x", size: 10 }), null);
  assert.equal(normalizeAttachment({ name: "a.txt", fileId: "", size: 10 }), null);
  assert.equal(normalizeAttachment({ name: "a.txt", fileId: "x", size: 0 }), null);
  assert.equal(normalizeAttachment(null), null);
  assert.deepEqual(normalizeAttachment(DRIVE), DRIVE);
});

test("a drive pointer without an account falls back to local, so it cannot claim a file it cannot reach", () => {
  const p = normalizeAttachment({ ...DRIVE, accountId: "" });
  assert.equal(p.source, "local");
  assert.equal(p.accountId, null);
  assert.equal(isLocalOnly(p), true);
});

test("sizes are capped and junk is dropped from the list, duplicates by id removed", () => {
  const big = normalizeAttachment({ ...DRIVE, id: "att_big", size: MAX_ATTACHMENT_BYTES * 4 });
  assert.equal(big.size, MAX_ATTACHMENT_BYTES);
  const list = normalizeAttachments([DRIVE, DRIVE, null, { name: "x" }, { ...DRIVE, id: "att_2", fileId: "drv_10" }]);
  assert.deepEqual(list.map((p) => p.id), ["att_1", "att_2"]);
});

test("a task can only hold so many files, and one file has a ceiling", () => {
  assert.equal(attachmentRejection([], 1024), null);
  assert.equal(attachmentRejection([], 0), "empty");
  assert.equal(attachmentRejection([], MAX_ATTACHMENT_BYTES + 1), "too_large");
  const full = Array.from({ length: MAX_ATTACHMENTS_PER_TASK }, (_, i) => ({ ...DRIVE, id: `a${i}` }));
  assert.equal(attachmentRejection(full, 1024), "too_many");
});

test("usage is counted per Google account, with local files kept apart", () => {
  const list = normalizeAttachments([
    DRIVE,
    { ...DRIVE, id: "att_2", accountId: "acc_b", fileId: "drv_10", size: 1024 },
    { ...DRIVE, id: "att_3", source: "local", accountId: "", fileId: "local_1", size: 512 },
  ]);
  assert.deepEqual(usageByAccount(list), { acc_a: 2048, acc_b: 1024, local: 512 });
  assert.equal(totalAttachmentBytes(list), 3584);
});

test("moving a file to another account changes the pointer, and to null makes it local again", () => {
  const moved = withAccount(normalizeAttachment(DRIVE), "acc_b");
  assert.equal(moved.accountId, "acc_b");
  assert.equal(moved.source, "drive");
  const back = withAccount(moved, null);
  assert.equal(back.accountId, null);
  assert.equal(back.source, "local");
});

test("only the pointer fields go to the database - never the file", () => {
  const doc = attachmentDoc(normalizeAttachment(DRIVE));
  assert.deepEqual(Object.keys(doc).sort(), ["accountId", "addedOn", "fileId", "id", "mime", "name", "size"]);
  assert.equal(typeof doc.size, "number");
});

test("sizes read the way a person says them", () => {
  assert.equal(formatBytes(512), "512 B");
  assert.equal(formatBytes(2048), "2 KB");
  assert.equal(formatBytes(5 * 1024 * 1024), "5.0 MB");
  assert.equal(formatBytes(0), "0 B");
  assert.equal(formatBytes(2048, true), "2 ك.ب");
});
