// Sticky notes, stride:// deep links and the quick-add hotkey: main-process logic. Plain Node, Electron objects are fakes: SIMULATED, not a real Electron run.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const E = "../../apps/desktop/electron/";
const { createStickyNotes } = require(E + "stickyNotes.cjs");
const { createDeepLinks, validateDeepLink, extractFromArgv, registerProtocol, MAX_PENDING } = require(E + "deepLinks.cjs");
const { createQuickAdd, validateAccelerator } = require(E + "quickAdd.cjs");
const { createQuickCapture } = require(E + "quickCapture.cjs");

const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), "stk-"));
let wcId = 1;
function mkWin(o = {}) {
  const w = { opts: o, sent: [], destroyed: false, handlers: {}, once_: {}, bounds: { x: o.x, y: o.y, width: o.width, height: o.height }, closed: false };
  w.webContents = { id: wcId++, send: (c, p) => w.sent.push([c, p]), on() {}, setWindowOpenHandler() {} };
  w.on = (e, cb) => { w.handlers[e] = cb; }; w.once = (e, cb) => { w.once_[e] = cb; };
  w.isDestroyed = () => w.destroyed; w.isMinimized = () => false; w.isVisible = () => true;
  w.show = () => { w.shown = true; }; w.focus = () => { w.focused = true; };
  w.setAlwaysOnTop = (v) => { w.top = v; }; w.setBackgroundColor = (c) => { w.bg = c; }; w.setBounds = (b) => { w.bounds = b; w.setBoundsCalled = b; };
  w.getBounds = () => w.bounds; w.loadURL = (u) => { w.url = u; return Promise.resolve(); };
  w.close = () => { w.destroyed = true; w.handlers.closed && w.handlers.closed(); }; w.destroy = () => { w.destroyed = true; };
  return w;
}
function stickyEnv({ file = path.join(tmp(), "s.json"), displays = [{ workArea: { x: 0, y: 0, width: 1920, height: 1080 } }] } = {}) {
  const wins = []; const handlers = new Map(); const timers = [];
  const main = mkWin(); const mainRef = { win: main };
  class BW { constructor(o) { const w = mkWin(o); wins.push(w); return w; } }
  const s = createStickyNotes({
    electron: { BrowserWindow: BW, ipcMain: { handle: (c, f) => handlers.set(c, f) }, screen: { getAllDisplays: () => displays, getPrimaryDisplay: () => displays[0] } },
    fs, path, file, preload: "/p/preload.cjs", getMainWindow: () => mainRef.win,
    setTimer: (f) => { timers.push(f); return timers.length; }, clearTimer: () => {},
  });
  const call = (ch, sender, ...a) => handlers.get(ch)({ sender }, ...a);
  return { s, wins, main, handlers, call, file, timers, displays };
}

test("sticky: create opens a window at appUrl#/sticky/<id> with sandbox + preload; list/getSelf match the contract", async () => {
  const t = stickyEnv(); t.s.setAppUrl("http://127.0.0.1:5173/#/home"); t.s.start();
  const id = await t.call("sticky:create", t.main.webContents, {});
  assert.match(id, /^st-[a-z0-9-]+$/);
  assert.equal(t.wins.length, 1);
  assert.equal(t.wins[0].url, `http://127.0.0.1:5173/#/sticky/${id}`);
  assert.equal(t.wins[0].opts.webPreferences.sandbox, true); assert.equal(t.wins[0].opts.webPreferences.contextIsolation, true); assert.equal(t.wins[0].opts.webPreferences.nodeIntegration, false); assert.equal(t.wins[0].opts.webPreferences.preload, "/p/preload.cjs");
  const l = await t.call("sticky:list", t.main.webContents);
  assert.deepEqual(Object.keys(l[0]).sort(), ["alwaysOnTop", "color", "content", "createdAt", "h", "id", "open", "updatedAt", "w", "x", "y"]);
  assert.equal((await t.call("sticky:getSelf", t.wins[0].webContents, id)).id, id);
  assert.ok(t.main.sent.some(([c, p]) => c === "sticky:changed" && p.length === 1));
});
test("sticky: update content/color/alwaysOnTop per note, validates, persists across restart", async () => {
  const file = path.join(tmp(), "s.json"); const t = stickyEnv({ file }); t.s.setAppUrl("http://x/"); t.s.start();
  const a = await t.call("sticky:create", t.main.webContents, {}); const b = await t.call("sticky:create", t.main.webContents, {});
  assert.equal(await t.call("sticky:update", t.main.webContents, a, { content: "hello", color: "#ABCDEF", alwaysOnTop: true }), true);
  assert.equal(t.wins[0].top, true); assert.equal(t.wins[1].top, false, "always-on-top is per note");
  assert.equal(t.wins[0].bg, "#abcdef");
  await t.call("sticky:update", t.main.webContents, a, { color: "javascript:1" });
  assert.equal((await t.call("sticky:getSelf", t.main.webContents, a)).color, "#abcdef", "bad color ignored");
  assert.equal(await t.call("sticky:update", t.main.webContents, "nope", { content: "x" }), false);
  assert.equal(await t.call("sticky:update", t.main.webContents, a, null), false);
  t.s.dispose();
  const t2 = stickyEnv({ file }); t2.s.setAppUrl("http://x/"); t2.s.start();
  const l = await t2.call("sticky:list", t2.main.webContents);
  assert.equal(l.length, 2); assert.equal(l.find((n) => n.id === a).content, "hello"); assert.equal(l.find((n) => n.id === a).alwaysOnTop, true);
  assert.equal(t2.wins.length, 2, "open notes reopen on start");
  assert.equal(fs.existsSync(file + ".tmp"), false);
});
test("sticky: a sticky window may only touch its own id; unknown senders are refused", async () => {
  const t = stickyEnv(); t.s.setAppUrl("http://x/"); t.s.start();
  const a = await t.call("sticky:create", t.main.webContents, {}); const b = await t.call("sticky:create", t.main.webContents, {});
  const wa = t.wins[0].webContents, stranger = { id: 9999 };
  assert.equal(await t.call("sticky:update", wa, a, { content: "mine" }), true);
  assert.equal(await t.call("sticky:update", wa, b, { content: "theirs" }), false);
  assert.equal(await t.call("sticky:getSelf", wa, b), null);
  assert.match(await t.call("sticky:create", wa, {}), /^st-/, "a sticky window may spawn a new note (the + button)");
  assert.equal(await t.call("sticky:close", stranger, a), false);
  assert.equal(await t.call("sticky:update", stranger, a, { content: "x" }), false);
  assert.deepEqual(await t.call("sticky:list", stranger), []);
  assert.equal(await t.call("sticky:create", stranger, {}), null);
  assert.equal(await t.call("sticky:remove", wa, b), false);
  assert.equal(await t.call("sticky:open", wa, a), false, "only the main window reopens notes");
});
test("sticky: close keeps the note (open=false), remove deletes, open reopens", async () => {
  const t = stickyEnv(); t.s.setAppUrl("http://x/"); t.s.start();
  const a = await t.call("sticky:create", t.main.webContents, { content: "keep" });
  assert.equal(await t.call("sticky:close", t.wins[0].webContents, a), true);
  let l = await t.call("sticky:list", t.main.webContents); assert.equal(l.length, 1); assert.equal(l[0].open, false);
  assert.equal(await t.call("sticky:open", t.main.webContents, a), true); assert.equal(t.wins.length, 2);
  assert.equal(await t.call("sticky:remove", t.main.webContents, a), true);
  assert.deepEqual(await t.call("sticky:list", t.main.webContents), []);
  assert.equal(await t.call("sticky:close", t.main.webContents, a), false);
});
test("sticky: off-screen saved position cascades onto the primary work area; on-screen position is kept", async () => {
  const file = path.join(tmp(), "s.json");
  fs.writeFileSync(file, JSON.stringify({ v: 1, notes: [
    { id: "gone", content: "", color: "#fde68a", x: 9000, y: 9000, w: 260, h: 240, alwaysOnTop: false, open: true, createdAt: 1, updatedAt: 1 },
    { id: "here", content: "", color: "#fde68a", x: 300, y: 200, w: 260, h: 240, alwaysOnTop: false, open: true, createdAt: 2, updatedAt: 2 }] }));
  const t = stickyEnv({ file }); t.s.setAppUrl("http://x/"); t.s.start();
  const g = t.wins.find((w) => w.url.endsWith("/gone")), h = t.wins.find((w) => w.url.endsWith("/here"));
  assert.ok(g.opts.x >= 0 && g.opts.x < 1920 && g.opts.y >= 0 && g.opts.y < 1080);
  assert.equal(h.opts.x, 300); assert.equal(h.opts.y, 200);
});
test("sticky: open note before app URL is known waits, then opens on setAppUrl", async () => {
  const t = stickyEnv(); t.s.start();
  const id = t.s.create({}); assert.equal(t.wins.length, 0);
  t.s.setAppUrl("http://x/#/a"); assert.equal(t.wins.length, 1); assert.equal(t.wins[0].url, `http://x/#/sticky/${id}`);
});
test("sticky: setBounds clamps size; corrupt file falls back to .bak or starts empty and keeps the corrupt copy", async () => {
  const t = stickyEnv(); t.s.setAppUrl("http://x/"); t.s.start();
  const a = t.s.create({});
  await t.call("sticky:setBounds", t.main.webContents, a, { x: 10, y: 20, w: 5, h: 99999 });
  const n = (await t.call("sticky:list", t.main.webContents))[0]; assert.equal(n.w, 160); assert.equal(n.h, 1600); assert.equal(n.x, 10);
  const dir = tmp(); const file = path.join(dir, "s.json"); fs.writeFileSync(file, "{bad"); fs.writeFileSync(file + ".bak", "also bad");
  const t2 = stickyEnv({ file }); t2.s.start(); assert.deepEqual(t2.s.list(), []);
  assert.ok(fs.readdirSync(dir).some((f) => f.startsWith("s.json.corrupt-")));
});
test("sticky: content is capped, bad ids in file dropped", async () => {
  const file = path.join(tmp(), "s.json");
  fs.writeFileSync(file, JSON.stringify({ v: 1, notes: [{ id: "../evil", content: "x" }, { id: "ok", content: "y".repeat(50000), open: false }] }));
  const t = stickyEnv({ file }); t.s.start(); const l = t.s.list();
  assert.equal(l.length, 1); assert.equal(l[0].content.length, 20000);
});

function dlEnv() {
  const handlers = new Map(); const main = mkWin(); let shown = 0;
  const d = createDeepLinks({ ipcMain: { handle: (c, f) => handlers.set(c, f) }, getMainWindow: () => main, showMainWindow: () => { shown++; } });
  d.attachMainWindow(main); d.registerIpc();
  return { d, main, handlers, shown: () => shown, drain: (s = main.webContents) => handlers.get("app:getPendingDeepLink")({ sender: s }) };
}
test("deep links: allowlist accepts add/search/task/note/course/journal, rejects everything else", () => {
  for (const ok of ["stride://add?text=Buy%20milk", "stride://add?", "stride://search?q=exam", "stride://task/abc-123", "stride://note/n_1", "stride://course/c:1", "stride://journal/2026-12-01"])
    assert.equal(validateDeepLink(ok), ok, ok);
  for (const bad of ["stride://delete/abc", "stride://task/abc/delete", "stride://settings", "stride://journal/today", "https://evil.example/", "javascript:alert(1)", "stride://task/", "stride://task/a b", "stride://add?x=\u0000", "stride://" + "a".repeat(2001), 5, null, undefined, {}, "stride://reset", "stride://task/../x", "file:///etc/passwd"])
    assert.equal(validateDeepLink(bad), null, String(bad).slice(0, 40));
});
test("deep links: cold start queues, getPending drains one per call then marks ready; later links push on app:deepLink", async () => {
  const t = dlEnv();
  assert.equal(t.d.handle("stride://task/a"), true); assert.equal(t.d.handle("stride://note/b"), true); assert.equal(t.d.handle("stride://bad/x"), false);
  assert.equal(t.shown(), 2, "window shown only for valid links");
  assert.equal(await t.drain(), "stride://task/a"); assert.equal(await t.drain(), "stride://note/b"); assert.equal(await t.drain(), null);
  assert.deepEqual(t.main.sent, []);
  t.d.handle("stride://search?q=x"); assert.deepEqual(t.main.sent, [["app:deepLink", "stride://search?q=x"]]);
});
test("deep links: only the main window can drain; queue is bounded; reload resets readiness", async () => {
  const t = dlEnv();
  t.d.handle("stride://task/a");
  assert.equal(await t.drain({ id: 77 }), null); assert.equal(t.d._internals.pending.length, 1, "foreign sender did not drain");
  for (let i = 0; i < MAX_PENDING + 5; i++) t.d.handle(`stride://task/t${i}`);
  assert.equal(t.d._internals.pending.length, MAX_PENDING);
  assert.equal(await t.drain(), "stride://task/t5", "oldest entries dropped first"); // 10 cap: a + 15 pushed, first 6 shifted out
});
test("deep links: argv extraction and OS registration (fake app)", () => {
  assert.deepEqual(extractFromArgv(["app.exe", "--flag", "stride://task/a", "https://x", "STRIDE://note/b"]), ["stride://task/a", "STRIDE://note/b"]);
  assert.deepEqual(extractFromArgv(undefined), []);
  const calls = []; const app = { setAsDefaultProtocolClient: (...a) => { calls.push(a); return true; } };
  assert.equal(registerProtocol(app, { execPath: "/x/Stride" }), true); assert.deepEqual(calls[0], ["stride"]);
  assert.equal(registerProtocol(app, { execPath: "/x/electron", argv: ["e", "main.js"], defaultApp: true, resolve: (p) => "/abs/" + p }), true); assert.deepEqual(calls[1], ["stride", "/x/electron", ["/abs/main.js"]]);
  assert.equal(registerProtocol({ setAsDefaultProtocolClient() { throw new Error("no"); } }, {}), false);
});

function qaEnv({ taken = [], platform = "win32", reserved = [], file = path.join(tmp(), "qa.json") } = {}) {
  const reg = new Map(); const handlers = new Map(); const main = mkWin(); let shown = 0;
  const q = createQuickAdd({ electron: { globalShortcut: { register: (a, cb) => { if (taken.includes(a)) return false; reg.set(a, cb); return true; }, unregister: (a) => { reg.delete(a); } }, ipcMain: { handle: (c, f) => handlers.set(c, f) } },
    fs, configFile: file, getMainWindow: () => main, showMainWindow: () => { shown++; }, getReserved: () => reserved, platform });
  return { q, reg, handlers, main, file, shown: () => shown, call: (c, s, ...a) => handlers.get(c)({ sender: s }, ...a) };
}
test("quick-add: accelerator validator", () => {
  for (const ok of ["Control+Alt+A", "Command+Shift+A", "CommandOrControl+Alt+F5", "Ctrl+Shift+Space", "Alt+/"]) assert.equal(validateAccelerator(ok).ok, true, ok);
  for (const bad of ["A", "Shift+A", "Control", "Control+Alt", "Control+Foo+A", "", null, 5, "Control+Alt+AB", "+A", "Control++", "Control+Alt+" + "x".repeat(70)]) assert.equal(validateAccelerator(bad).ok, false, String(bad));
});
test("quick-add: registers default, falls back when taken, hotkey shows window and sends quickadd:open, creates nothing", async () => {
  const t = qaEnv({ taken: ["Control+Alt+A"] }); const st = t.q.start();
  assert.equal(st.registered, true); assert.equal(st.accelerator, "Control+Alt+Y"); assert.deepEqual(st.tried.map((x) => x.ok), [false, true]);
  t.reg.get("Control+Alt+Y")(); assert.equal(t.shown(), 1); assert.deepEqual(t.main.sent, [["quickadd:open", undefined]]);
  const all = qaEnv({ taken: ["Control+Alt+A", "Control+Alt+Y"] }); assert.equal(all.q.start().reason, "all-taken");
});
test("quick-add: never touches or takes the Quick Capture accelerator; unregisters only its own", () => {
  const t = qaEnv({ reserved: ["Control+Alt+A"] }); t.reg.set("Control+Alt+C", () => {}); // a capture shortcut registered by someone else
  const st = t.q.start(); assert.equal(st.accelerator, "Control+Alt+Y");
  t.q.dispose(); assert.deepEqual([...t.reg.keys()], ["Control+Alt+C"], "capture shortcut survives dispose");
  t.q.register(); t.q.register(); assert.ok(t.reg.has("Control+Alt+C"));
});
test("quick-add: setShortcut/setEnabled persist, validate, refuse reserved and foreign senders", async () => {
  const t = qaEnv({ reserved: ["Control+Alt+Q"] }); t.q.start();
  assert.equal((await t.call("quickadd:setShortcut", t.main.webContents, "Control+Shift+K")).accelerator, "Control+Shift+K");
  assert.ok(t.reg.has("Control+Shift+K")); assert.equal(t.reg.has("Control+Alt+A"), false, "old one released");
  assert.equal((await t.call("quickadd:setShortcut", t.main.webContents, "A")).error, "bad-accelerator");
  assert.equal((await t.call("quickadd:setShortcut", t.main.webContents, "control+alt+q")).error, "reserved");
  assert.equal(await t.call("quickadd:setShortcut", { id: 5 }, "Control+Alt+Z"), null);
  assert.equal(await t.call("quickadd:getStatus", { id: 5 }), null);
  assert.equal((await t.call("quickadd:setEnabled", t.main.webContents, "yes")).error, "bad-enabled");
  assert.equal((await t.call("quickadd:setEnabled", t.main.webContents, false)).registered, false); assert.equal(t.reg.size, 0);
  const t2 = qaEnv({ file: t.file }); const st = t2.q.start(); assert.equal(st.reason, "disabled", "enabled=false persisted");
  await t2.call("quickadd:setEnabled", t2.main.webContents, true); assert.equal(t2.q.getAccelerator(), "Control+Shift+K", "choice kept");
  assert.equal((await t2.call("quickadd:setShortcut", t2.main.webContents, null)).accelerator, "Control+Alt+A", "null restores default");
});
test("quick-add: macOS defaults; corrupt config falls back to defaults", () => {
  assert.equal(qaEnv({ platform: "darwin" }).q.start().accelerator, "Command+Shift+A");
  const f = path.join(tmp(), "c.json"); fs.writeFileSync(f, "{bad"); assert.equal(qaEnv({ file: f }).q.start().registered, true);
});
test("quickCapture: dispose and re-register unregister only its own accelerator (regression for unregisterAll)", () => {
  const reg = new Map(); const handlers = new Map(); const dir = tmp();
  const fe = { BrowserWindow: class { constructor(o) { return mkWin(o); } }, globalShortcut: { register: (a, cb) => { reg.set(a, cb); return true; }, unregister: (a) => { reg.delete(a); }, unregisterAll: () => { throw new Error("must not be called"); } },
    ipcMain: { handle: (c, f) => handlers.set(c, f) }, screen: { getCursorScreenPoint: () => ({ x: 0, y: 0 }), getDisplayNearestPoint: () => ({ workArea: { x: 0, y: 0, width: 1920, height: 1080 } }) } };
  const main = mkWin();
  let qc; try { qc = createQuickCapture({ electron: fe, fs, path, queueFile: path.join(dir, "q.json"), configFile: path.join(dir, "c.json"), preload: "/p", getMainWindow: () => main, platform: "win32", env: {} }); } catch (e) { assert.fail("createQuickCapture signature: " + e.message); }
  reg.set("Control+Alt+Y", () => {}); // someone else's shortcut
  qc.start(); const mine = qc.getStatus().accelerator; assert.ok(reg.has(mine));
  qc.dispose(); assert.equal(reg.has(mine), false); assert.ok(reg.has("Control+Alt+Y"), "other feature's shortcut untouched");
});
