// Quick Capture main-process logic (queue + shortcut + window hand-off). Plain Node, Electron objects are fakes: SIMULATED, not a real Electron run.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { createCaptureQueue } = require("../../apps/desktop/electron/captureQueue.cjs");
const { createQuickCapture, prepareLinuxShortcuts } = require("../../apps/desktop/electron/quickCapture.cjs");

const tmpdir = () => fs.mkdtempSync(path.join(os.tmpdir(), "qc-"));
const entry = (id, html = "<p>hi</p>") => ({ id, html, target: { kind: "note-new", folderId: "notes_root" }, createdAt: 1 });

test("queue: enqueue, dedupe by id, ack, survives restart", () => {
  const dir = tmpdir(); const file = path.join(dir, "q.json");
  const q = createCaptureQueue({ file, fs });
  assert.deepEqual(q.enqueue(entry("a")), { ok: true });
  assert.deepEqual(q.enqueue(entry("a")), { ok: true, duplicate: true });
  q.enqueue(entry("b"));
  const q2 = createCaptureQueue({ file, fs });
  assert.deepEqual(q2.pending().map((e) => e.id), ["a", "b"]);
  assert.equal(q2.ack("a"), true);
  assert.equal(q2.ack("zzz"), true); // replay safe
  assert.deepEqual(createCaptureQueue({ file, fs }).pending().map((e) => e.id), ["b"]);
  assert.equal(fs.existsSync(file + ".tmp"), false, "no temp file left behind");
});
test("queue: rejects bad id, bad html, too large, full; keeps what it has", () => {
  const dir = tmpdir(); const q = createCaptureQueue({ file: path.join(dir, "q.json"), fs, maxEntries: 2, maxEntryBytes: 20 });
  assert.equal(q.enqueue({ id: "", html: "x" }).reason, "bad-id");
  assert.equal(q.enqueue({ id: "a", html: 5 }).reason, "bad-html");
  assert.equal(q.enqueue({ id: "a", html: "x".repeat(21) }).reason, "too-large");
  assert.equal(q.enqueue(entry("a", "x")).ok, true); assert.equal(q.enqueue(entry("b", "x")).ok, true);
  assert.equal(q.enqueue(entry("c", "x")).reason, "full");
  assert.equal(q.pending().length, 2);
});
test("queue: corrupt primary falls back to .bak; both bad moves the file aside and starts empty", () => {
  const dir = tmpdir(); const file = path.join(dir, "q.json");
  const q = createCaptureQueue({ file, fs }); q.enqueue(entry("a")); q.enqueue(entry("b")); // .bak now holds [a]
  fs.writeFileSync(file, "{not json");
  assert.deepEqual(createCaptureQueue({ file, fs }).pending().map((e) => e.id), ["a"]);
  fs.writeFileSync(file, "{not json"); fs.writeFileSync(file + ".bak", "also bad");
  const q3 = createCaptureQueue({ file, fs });
  assert.deepEqual(q3.pending(), []);
  assert.ok(fs.readdirSync(dir).some((n) => n.startsWith("q.json.corrupt-")), "corrupt file kept, not overwritten");
});

function fakeElectron({ taken = [], displays } = {}) {
  const registered = new Map(); const handlers = new Map(); const windows = [];
  class Win {
    constructor(o) { this.opts = o; this.sent = []; this.visible = false; this.destroyed = false; this.handlers = {}; this.url = ""; this.size = [o.width, o.height];
      this.webContents = { sent: this.sent, send: (ch, p) => this.sent.push([ch, p]), on: (ev, cb) => { this.wcHandlers = { ...(this.wcHandlers || {}), [ev]: cb }; } }; windows.push(this); }
    on(ev, cb) { this.handlers[ev] = cb; } isDestroyed() { return this.destroyed; } isVisible() { return this.visible; }
    show() { this.visible = true; } hide() { this.visible = false; } focus() { this.focused = true; }
    setAlwaysOnTop(v, l) { this.top = [v, l]; } getSize() { return this.size; } setPosition(x, y) { this.pos = [x, y]; }
    loadURL(u) { this.url = u; return Promise.resolve(); }
  }
  return { windows, registered, handlers, electron: {
    BrowserWindow: Win,
    globalShortcut: { register: (a, cb) => { if (taken.includes(a)) return false; registered.set(a, cb); return true; }, unregister: (a) => { registered.delete(a); } },
    ipcMain: { handle: (ch, fn) => handlers.set(ch, fn) },
    screen: { getCursorScreenPoint: () => ({ x: 10, y: 10 }), getDisplayNearestPoint: () => ({ workArea: { x: 0, y: 0, width: 1920, height: 1080 } }) },
  } };
}
function setup(opts = {}) {
  const dir = tmpdir(); const f = fakeElectron(opts); const queue = createCaptureQueue({ file: path.join(dir, "q.json"), fs });
  const main = new f.electron.BrowserWindow({ width: 1, height: 1 });
  const qc = createQuickCapture({ electron: f.electron, fs, path, platform: opts.platform || "linux", env: opts.env || {}, queue, configFile: path.join(dir, "cfg.json"), preload: "p.js", getMainWindow: () => main });
  qc.attachMainWindow(main); qc.setAppUrl("http://127.0.0.1:49174/"); qc.start();
  const capWin = f.windows.find((w) => w !== main);
  const call = (ch, sender, ...a) => f.handlers.get(ch)({ sender }, ...a);
  return { f, qc, queue, main, capWin, call, dir };
}

test("shortcut: first default registers; falls through when taken; reports when none can", () => {
  let s = setup();
  assert.equal(s.qc.getStatus().accelerator, "Control+Alt+N"); assert.equal(s.qc.getStatus().registered, true);
  s = setup({ taken: ["Control+Alt+N"] });
  assert.equal(s.qc.getStatus().accelerator, "Control+Shift+Space");
  assert.deepEqual(s.qc.getStatus().tried.map((t) => t.ok), [false, true]);
  s = setup({ taken: ["Control+Alt+N", "Control+Shift+Space", "Control+Alt+Q"], env: { XDG_SESSION_TYPE: "wayland" } });
  assert.equal(s.qc.getStatus().registered, false); assert.equal(s.qc.getStatus().reason, "wayland-portal-refused");
  s = setup({ taken: ["Control+Alt+N", "Control+Shift+Space", "Control+Alt+Q"] });
  assert.equal(s.qc.getStatus().reason, "all-taken");
});
test("window: hidden always-on-top frameless, loads #/capture, toggles via shortcut, centered on cursor display", () => {
  const s = setup();
  assert.equal(s.capWin.opts.alwaysOnTop, true); assert.equal(s.capWin.opts.show, false); assert.equal(s.capWin.opts.frame, false); assert.equal(s.capWin.opts.skipTaskbar, true);
  assert.equal(s.capWin.url, "http://127.0.0.1:49174/#/capture");
  s.f.registered.get("Control+Alt+N")();
  assert.equal(s.capWin.visible, true); assert.deepEqual(s.capWin.pos, [740, 194]); assert.ok(s.capWin.sent.some(([c]) => c === "capture:shown"));
  s.f.registered.get("Control+Alt+N")();
  assert.equal(s.capWin.visible, false);
  s.capWin.handlers.close({ preventDefault() { s.prevented = true; } }); assert.equal(s.prevented, true, "close hides, does not destroy");
});
test("submit: queued first, capture window hides, applied only once the main renderer is ready, replay after reload", async () => {
  const s = setup();
  s.qc.show();
  const r = await s.call("capture:submit", s.capWin.webContents, entry("c1"));
  assert.deepEqual(r, { ok: true, queued: true, duplicate: false });
  assert.equal(s.capWin.visible, false); assert.equal(s.queue.pending().length, 1);
  assert.equal(s.main.sent.filter(([c]) => c === "capture:apply").length, 0, "renderer not ready: nothing sent, nothing lost");
  const ready = await s.call("capture:rendererReady", s.main.webContents);
  assert.equal(ready.pending, 1);
  const applies = s.main.sent.filter(([c]) => c === "capture:apply"); assert.equal(applies.length, 1); assert.equal(applies[0][1][0].id, "c1");
  // main renderer reloads before acking: pending entry is delivered again (at-least-once), still one entry
  s.main.wcHandlers["did-start-loading"]();
  await s.call("capture:rendererReady", s.main.webContents);
  assert.equal(s.main.sent.filter(([c]) => c === "capture:apply").length, 2); assert.equal(s.queue.pending().length, 1);
  assert.equal(await s.call("capture:ack", s.main.webContents, "c1"), true); assert.equal(s.queue.pending().length, 0);
  assert.equal(await s.call("capture:ack", s.main.webContents, "c1"), true, "double ack is fine");
});
test("submit: duplicate id is not queued twice; failed enqueue keeps the capture window open", async () => {
  const s = setup();
  await s.call("capture:submit", s.capWin.webContents, entry("d1"));
  const again = await s.call("capture:submit", s.capWin.webContents, entry("d1"));
  assert.equal(again.duplicate, true); assert.equal(s.queue.pending().length, 1);
  s.qc.show();
  const bad = await s.call("capture:submit", s.capWin.webContents, { id: "", html: "x" });
  assert.equal(bad.ok, false); assert.equal(s.capWin.visible, true, "draft stays on screen when the save fails");
});
test("security: unknown senders are refused for every channel", async () => {
  const s = setup(); const evil = { id: 99 };
  assert.equal((await s.call("capture:submit", evil, entry("x"))).reason, "untrusted-sender");
  assert.equal((await s.call("capture:rendererReady", evil)).reason, "untrusted-sender");
  assert.equal(await s.call("capture:ack", evil, "x"), false);
  assert.equal(await s.call("capture:open", evil), false);
  assert.equal(await s.call("capture:getStatus", evil), null);
  assert.equal(await s.call("capture:setShortcut", s.capWin.webContents, "Control+Alt+K"), null, "only the main window changes the shortcut");
  assert.equal(s.queue.pending().length, 0);
});
test("setShortcut: persists, re-registers, null restores defaults; dispose unregisters", async () => {
  const s = setup();
  const r = await s.call("capture:setShortcut", s.main.webContents, "Control+Alt+K");
  assert.equal(r.accelerator, "Control+Alt+K"); assert.ok(s.f.registered.has("Control+Alt+K")); assert.equal(s.f.registered.size, 1);
  assert.equal(JSON.parse(fs.readFileSync(path.join(s.dir, "cfg.json"), "utf8")).accelerator, "Control+Alt+K");
  const back = await s.call("capture:setShortcut", s.main.webContents, null); assert.equal(back.accelerator, "Control+Alt+N");
  s.qc.dispose(); assert.equal(s.f.registered.size, 0);
});
test("setEnabled: off unregisters and persists, on re-registers, shortcut choice kept, bad input and unknown sender refused", async () => {
  const s = setup();
  await s.call("capture:setShortcut", s.main.webContents, "Control+Alt+K");
  const off = await s.call("capture:setEnabled", s.main.webContents, false);
  assert.equal(off.registered, false); assert.equal(off.reason, "disabled"); assert.equal(s.f.registered.size, 0);
  assert.equal(JSON.parse(fs.readFileSync(path.join(s.dir, "cfg.json"), "utf8")).enabled, false);
  assert.equal(JSON.parse(fs.readFileSync(path.join(s.dir, "cfg.json"), "utf8")).accelerator, "Control+Alt+K");
  const bad = await s.call("capture:setEnabled", s.main.webContents, "yes"); assert.equal(bad.error, "bad-enabled");
  const on = await s.call("capture:setEnabled", s.main.webContents, true);
  assert.equal(on.registered, true); assert.equal(on.accelerator, "Control+Alt+K");
});
test("linux prep: portal switch + desktop name only on linux", () => {
  const calls = []; const app = { commandLine: { appendSwitch: (k, v) => calls.push([k, v]) }, setDesktopName: (n) => calls.push(["name", n]) };
  assert.equal(prepareLinuxShortcuts(app, "win32").applied, false); assert.equal(calls.length, 0);
  assert.equal(prepareLinuxShortcuts(app, "linux").applied, true);
  assert.deepEqual(calls, [["enable-features", "GlobalShortcutsPortal"], ["name", "stride.desktop"]]);
});
test("context: only the main window publishes; capture window reads it and gets pushes; oversize/garbage refused", async () => {
  const s = setup(); const ctx = { folders: [{ id: "f1", name: "A" }], courses: [], notes: [] };
  assert.equal(await s.call("capture:setContext", s.capWin.webContents, ctx), false, "capture window cannot publish");
  assert.equal(await s.call("capture:getContext", s.capWin.webContents), null, "nothing cached yet");
  assert.equal(await s.call("capture:setContext", s.main.webContents, "nope"), false);
  assert.equal(await s.call("capture:setContext", s.main.webContents, ctx), true);
  assert.ok(s.capWin.sent.some(([c, p]) => c === "capture:context" && p.folders[0].id === "f1"));
  assert.deepEqual(await s.call("capture:getContext", s.capWin.webContents), ctx);
  assert.equal(await s.call("capture:getContext", { id: 99 }), null, "unknown sender gets nothing");
  assert.equal(await s.call("capture:setContext", s.main.webContents, { big: "x".repeat(4100000) }), false);
});
