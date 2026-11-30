// jsdom component checks for components/app/SyncStatus.tsx (REAL source) against the stubs in ./stubs.js. See README.md for limits.
const { JSDOM } = require("jsdom");
const dom = new JSDOM("<!doctype html><html><body></body></html>", { url: "http://localhost" });
global.window = dom.window; global.document = dom.window.document;
Object.defineProperty(dom.window.navigator, "onLine", { value: true, configurable: true, writable: true });
Object.defineProperty(global, "navigator", { value: dom.window.navigator, configurable: true });
global.IS_REACT_ACT_ENVIRONMENT = true;
const assert = require("node:assert/strict");
const { render, act, cleanup, fireEvent } = require("@testing-library/react");
const shared = require("./stubs.js");
import { SyncStatus } from "../../components/app/SyncStatus";

const $ = (id) => document.querySelector("[data-testid=" + id + "]");
const text = () => document.body.textContent;
const btn = (label) => [...document.querySelectorAll("button")].find((b) => b.textContent === label);
const setOnline = async (v) => { await act(async () => { dom.window.navigator.onLine = v; dom.window.dispatchEvent(new dom.window.Event(v ? "online" : "offline")); }); };
let passed = 0, failed = 0;
async function test(name, fn) {
  cleanup(); shared.__resetShared(); shared.__resetSync(); dom.window.navigator.onLine = true;
  try { await fn(); passed++; console.log("PASS " + name); } catch (e) { failed++; console.log("FAIL " + name + "\n  " + String(e.stack || e).split("\n").slice(0, 4).join("\n  ")); }
}
const signedIn = (p = {}) => shared.__setSync({ signedIn: true, uid: "uidA", ...p });

(async () => {
  await test("signed out shows Local preview and no status region", async () => {
    render(<SyncStatus />);
    assert.ok(text().includes("Local preview"));
    assert.equal($("sync-status"), null);
  });
  await test("signed in and idle: Synced, polite live region, Sync now calls requestSync", async () => {
    signedIn();
    render(<SyncStatus />);
    assert.equal($("sync-status").getAttribute("aria-live"), "polite");
    assert.equal($("sync-status").getAttribute("role"), "status");
    assert.equal($("sync-status-label").textContent, "Synced");
    await act(async () => { fireEvent.click($("sync-now")); });
    assert.equal(shared.__getSync().syncCalls, 1);
  });
  await test("syncing hides the Sync now button", async () => {
    signedIn({ pending: true });
    render(<SyncStatus />);
    assert.equal($("sync-status-label").textContent, "Syncing");
    assert.equal($("sync-now"), null);
  });
  await test("dirty shows Unsaved changes with Sync now", async () => {
    signedIn({ dirty: true });
    render(<SyncStatus />);
    assert.equal($("sync-status-label").textContent, "Unsaved changes");
    assert.ok($("sync-now"));
  });
  await test("conflict shows paused and no Sync now", async () => {
    signedIn({ conflict: { x: 1 } });
    render(<SyncStatus />);
    assert.equal($("sync-status-label").textContent, "Sync paused: choose");
    assert.equal($("sync-now"), null);
  });
  await test("offline label follows the browser online/offline events and hides Sync now", async () => {
    signedIn({ dirty: true });
    render(<SyncStatus />);
    await setOnline(false);
    assert.equal($("sync-status-label").textContent, "Offline, unsaved changes");
    assert.equal($("sync-now"), null);
    await setOnline(true);
    assert.equal($("sync-status-label").textContent, "Unsaved changes");
  });
  await test("error: full text for screen readers, detail hidden until Show details, aria-expanded toggles", async () => {
    signedIn({ status: "error", error: "permission-denied at users/uidA" });
    render(<SyncStatus />);
    assert.equal($("sync-status-label").textContent, "Sync failed: permission-denied at users/uidA");
    assert.equal($("sync-status-label").className.includes("sr-only"), true);
    assert.equal($("sync-error-detail"), null);
    const b = btn("Show details");
    assert.equal(b.getAttribute("aria-expanded"), "false");
    await act(async () => { fireEvent.click(b); });
    assert.equal($("sync-error-detail").textContent, "Sync failed: permission-denied at users/uidA");
    assert.equal(btn("Hide details").getAttribute("aria-expanded"), "true");
    await act(async () => { fireEvent.click(btn("Hide details")); });
    assert.equal($("sync-error-detail"), null);
    assert.ok($("sync-now"));
  });
  await test("error without a message shows the plain failed label and no details button", async () => {
    signedIn({ status: "error", error: null });
    render(<SyncStatus />);
    assert.equal($("sync-status-label").textContent, "Sync failed");
    assert.equal(btn("Show details"), undefined);
  });
  await test("Arabic labels when settings.lang is ar", async () => {
    shared.__setLang("ar");
    signedIn();
    render(<SyncStatus />);
    assert.equal($("sync-status-label").textContent, "تمت المزامنة");
    assert.equal(btn("زامن الآن") !== undefined, true);
  });
  console.log("sync-status: " + passed + " passed, " + failed + " failed");
  process.exit(failed ? 1 : 0);
})();
