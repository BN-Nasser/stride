// Runs the provider-only "Unsaved after apply" scenarios. Usage: node run.mjs web|mobile
// Prerequisites: pnpm install in the repo, puppeteer-core installed somewhere resolvable
// (npm i --no-save puppeteer-core in the directory you run from), and a Chrome binary (CHROME=/path, default /usr/bin/google-chrome).
// Run `node build.mjs <target>` first.
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
const here = path.dirname(fileURLToPath(import.meta.url));
const target = process.argv[2];
if (!["web", "mobile"].includes(target)) { console.error("usage: node run.mjs web|mobile"); process.exit(2); }
import { createRequire } from "module";
// puppeteer-core is resolved from the directory you run this in (install it there with npm i --no-save puppeteer-core)
const puppeteer = createRequire(path.join(process.cwd(), "noop.js"))("puppeteer-core");
const code = fs.readFileSync(path.join(here, ".out", `${target}.js`), "utf8");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const br = await puppeteer.launch({ executablePath: process.env.CHROME || "/usr/bin/google-chrome", headless: "new", args: ["--no-sandbox", "--disable-dev-shm-usage"] });
let fails = 0;
const expect = (name, got, want) => { const ok = got === want; if (!ok) fails++; console.log(ok ? "PASS" : "FAIL", name, "dirty=" + got, "(want " + want + ")"); };
async function fresh() {
  const ctx = await br.createBrowserContext();
  const p = await ctx.newPage();
  p.on("pageerror", (e) => console.log("pageerror", String(e).slice(0, 200)));
  await p.setContent("<!doctype html><html><body></body></html>");
  await p.evaluate("window.__mm={'stride-mobile':new Map(),'stride-sync-state':new Map()}");
  await p.addScriptTag({ content: code });
  await p.evaluate(() => window.__w.mount());
  await sleep(500);
  await p.evaluate(() => window.__authCb({ uid: "u1", email: "a@b.c", getIdToken: async () => "t" }));
  await sleep(800);
  return p;
}
const dirty = (p) => p.evaluate(() => window.__w.ui.getState().dirty);
const hash = (p) => p.evaluate(() => window.__last.payloadHash);
const apply = (p) => p.evaluate(() => window.__last.setters.setTasks([{ id: "c1", title: "CLOUD", priority: "high", tags: [], subtasks: [], done: false }]));
const cloud = (p, v) => p.evaluate((v) => window.__setCloud(v), v);
const edit = (p) => p.evaluate(() => window.__w.store.setState({ settings: { ...window.__w.store.getState().settings, zz: 1 } }));

// S1: a clean cloud apply followed by a synced cycle (baseline = pre-apply hash) is not "Unsaved"
{ const p = await fresh(); const h0 = await hash(p); await apply(p); await sleep(300); await cloud(p, { status: "synced", syncedPayloadHash: h0, lastSync: 1 }); await sleep(300); expect("S1 apply -> synced", await dirty(p), false); }
// S2: a real edit after the adoption is "Unsaved"
{ const p = await fresh(); const h0 = await hash(p); await apply(p); await sleep(300); await cloud(p, { status: "synced", syncedPayloadHash: h0, lastSync: 1 }); await sleep(300); await edit(p); await sleep(300); expect("S2 apply -> synced -> edit", await dirty(p), true); }
// S3: an edit between the apply and the synced status is "Unsaved"
{ const p = await fresh(); const h0 = await hash(p); await apply(p); await sleep(300); await edit(p); await sleep(300); await cloud(p, { status: "synced", syncedPayloadHash: h0, lastSync: 1 }); await sleep(300); expect("S3 apply -> edit -> synced", await dirty(p), true); }
// S4: a failed cycle never adopts: error, then synced with the old baseline stays "Unsaved"
{ const p = await fresh(); const h0 = await hash(p); await apply(p); await sleep(300); await cloud(p, { status: "error" }); await sleep(300); await cloud(p, { status: "synced", syncedPayloadHash: h0, lastSync: 1 }); await sleep(300); expect("S4 apply -> error -> synced", await dirty(p), true); }
// S5: control, baseline equal to the current payload is clean
{ const p = await fresh(); await apply(p); await sleep(300); const h = await hash(p); await cloud(p, { status: "synced", syncedPayloadHash: h, lastSync: 1 }); await sleep(300); expect("S5 baseline == payload", await dirty(p), false); }
await br.close();
console.log(fails ? `${fails} FAILED` : "all passed", "(provider logic only, stubbed sync hook)");
process.exit(fails ? 1 : 0);
