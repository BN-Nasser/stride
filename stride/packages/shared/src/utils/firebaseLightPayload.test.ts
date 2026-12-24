import { test } from "node:test";
import assert from "node:assert/strict";
import { sanitizeForFirebase, assertNoAttachmentContent, rehydrateFromLocal, DRIVE_REF_PREFIX } from "./firebaseLightPayload";

const pdf = "data:application/pdf;base64," + "JVBERi0xLjQK".repeat(4000);
const voice = "data:audio/webm;base64," + "GkXfo59ChoEBQveBAULygQRC84EIQoKEd2VibUKHgQJChYECGFOAZwEAAAAA".repeat(2000);
const image = "data:image/png;base64," + "iVBORw0KGgoAAAANSUhEUg".repeat(3000);

function samplePayload() {
  return {
    tasks: [
      { id: "t1", title: "Review the contract", attachments: [
        { id: "a1", name: "contract.pdf", size: 240000, mime: "application/pdf", source: "drive", accountId: "u1", fileId: "drive-file-1", addedOn: "2026-12-24", contentBase64: pdf },
        { id: "a2", name: "voice-note.webm", size: 90000, mime: "audio/webm", source: "drive", accountId: "u1", fileId: "drive-file-2", addedOn: "2026-12-24" },
      ] },
      { id: "t2", title: "Plain task" },
    ],
    notes: [{ id: "n1", title: "Meeting", body: `<p>see</p><img src="${image}">` }],
    settings: { lang: "en", background: image },
    habits: {},
  };
}

test("no attachment content reaches Firebase: PDF, voice and image are stripped", () => {
  const { payload, extracted } = sanitizeForFirebase(samplePayload());
  assertNoAttachmentContent(payload); // explicit proof, throws on any leak
  const text = JSON.stringify(payload);
  assert.ok(!text.includes("data:application/pdf"));
  assert.ok(!text.includes("data:audio"));
  assert.ok(!text.includes("data:image"));
  assert.ok(!text.includes("JVBERi0xLjQK"));
  assert.equal(extracted.length, 1); // image twice deduped; pdf content dropped, pointer kept
  assert.ok(extracted.every((e) => e.size > 0 && e.hash.length === 16));
});

test("task names and Drive pointers stay, content does not", () => {
  const { payload } = sanitizeForFirebase(samplePayload());
  assert.equal(payload.tasks[0].title, "Review the contract");
  const att = payload.tasks[0].attachments[0] as any;
  assert.equal(att.name, "contract.pdf");
  assert.equal(att.fileId, "drive-file-1");
  assert.equal(att.size, 240000);
  assert.equal(att.contentBase64, undefined);
  assert.ok(String(payload.notes[0].body).includes(DRIVE_REF_PREFIX));
});

test("payload shrinks by orders of magnitude", () => {
  const r = sanitizeForFirebase(samplePayload());
  console.log(`firebase payload bytes before=${r.bytesBefore} after=${r.bytesAfter}`);
  assert.ok(r.bytesAfter < r.bytesBefore / 20, `${r.bytesAfter} !< ${r.bytesBefore}/20`);
  assert.ok(r.bytesAfter < 4096);
});

test("assertNoAttachmentContent catches leaks", () => {
  assert.throws(() => assertNoAttachmentContent({ tasks: [{ note: voice }] }));
  assert.throws(() => assertNoAttachmentContent({ x: { contentBase64: "QUJD".repeat(500) } }));
  assert.doesNotThrow(() => assertNoAttachmentContent({ tasks: [{ title: "ok", attachments: [{ id: "a", name: "f.pdf", size: 1, mime: "application/pdf", accountId: "u", fileId: "d1", addedOn: "" }] }] }));
});

test("pull rehydrates local embedded content, nothing is lost on the device", () => {
  const original = samplePayload();
  const { payload: light } = sanitizeForFirebase(original);
  const back = rehydrateFromLocal(light, original);
  assert.ok(String(back.notes[0].body).includes("data:image/png"));
  assert.equal(back.settings.background, image);
});

test("note voice recording keeps a Drive pointer and is extracted, not dropped", () => {
  const payload = { notes: [{ id: "n1", title: "t", attachments: [{ id: "att_1", name: "MIC Rec", type: "audio", data: voice, duration: "0:10", createdAt: Date.UTC(2026, 11, 24) }] }] };
  const r = sanitizeForFirebase(payload as any);
  assertNoAttachmentContent(r.payload);
  const att = (r.payload as any).notes[0].attachments[0];
  assert.equal(att.name, "MIC Rec");
  assert.equal(att.mime, "audio/webm");
  assert.ok(att.size > 0);
  assert.ok(String(att.fileId).startsWith(DRIVE_REF_PREFIX));
  assert.equal(att.addedOn, "2026-12-24");
  assert.equal(r.extracted.length, 1);
  const back = rehydrateFromLocal(r.payload, payload) as any;
  assert.equal(back.notes[0].attachments[0].data, voice);
  assert.equal(back.notes[0].attachments[0].fileId, att.fileId);
});

test("data URLs with parameters and raw SVG bodies never reach Firebase", () => {
  const payload = {
    clip: "data:audio/webm;codecs=opus;base64," + "QUJD".repeat(100),
    bg: "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg'><rect width='9'/></svg>",
    html: `<img src="data:image/png;base64,${"QUJD".repeat(50)}">`,
  };
  const r = sanitizeForFirebase(payload);
  assertNoAttachmentContent(r.payload);
  assert.ok(!JSON.stringify(r.payload).includes("data:"));
  assert.equal(r.extracted.length, 3);
  assert.throws(() => assertNoAttachmentContent({ x: payload.bg }));
  assert.throws(() => assertNoAttachmentContent({ x: payload.clip }));
});
