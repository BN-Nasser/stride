// Simulated MCP client for apps/desktop/mcp/server.mjs. Drives the server over
// stdio against a temp store. Usage: node test-client.mjs
import { spawn } from "child_process";
import crypto from "crypto";
import fs from "fs";
import os from "os";
import path from "path";
import { fileURLToPath } from "url";

const here = path.dirname(fileURLToPath(import.meta.url));
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "stride-mcp-test-"));
const storeFile = path.join(tmp, "stride-storage.json");
const today = new Date();
const dk = (d) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
const seed = {
  mlpv4_folders: JSON.stringify([{ id: "my_life", name: "My Life", color: "#3b82f6", parentId: null }, { id: "work", name: "Work", color: "#10b981", parentId: null }]),
  mlpv4_tasks: JSON.stringify([
    { id: "t1", text: "Buy milk", done: false, createdAt: 1, folderId: "my_life", due: dk(today), tags: ["home"] },
    { id: "t2", text: "Old report", done: false, createdAt: 2, folderId: "work", due: dk(new Date(Date.now() - 86400000)) },
    { id: "t3", text: "Done thing", done: true, status: "done", createdAt: 3, folderId: "work" },
    { id: "t4", text: "Trashed thing", done: false, status: "trash", createdAt: 4, folderId: "my_life" },
  ]),
  mlpv4_custom_tags: JSON.stringify([{ id: "home", name: "Home" }]),
  mlpv5_habit_defs: JSON.stringify([{ id: "h1", name: "Read", target: 10 }]),
  mlpv4_hist: JSON.stringify({ [dk(today)]: { h1: true } }),
  mlpv4_pomo_records: JSON.stringify([{ id: "r1", label: "Focus Session", startedAt: Date.now(), durationSec: 1500 }]),
};
fs.writeFileSync(storeFile, JSON.stringify(seed));

let idc = 0;
const pending = new Map();
const srv = spawn(process.execPath, [path.join(here, "server.mjs"), "--store", storeFile], { stdio: ["pipe", "pipe", "inherit"] });
const srvW = spawn(process.execPath, [path.join(here, "server.mjs"), "--store", storeFile, "--allow-write"], { stdio: ["pipe", "pipe", "inherit"] });

function client(proc) {
  const buf = { s: "" };
  proc.stdout.on("data", (d) => {
    buf.s += d;
    let i;
    while ((i = buf.s.indexOf("\n")) >= 0) {
      const line = buf.s.slice(0, i); buf.s = buf.s.slice(i + 1);
      if (!line.trim()) continue;
      const msg = JSON.parse(line);
      if (pending.has(msg.id)) { pending.get(msg.id)(msg); pending.delete(msg.id); }
    }
  });
  return (method, params) => new Promise((res) => {
    const id = ++idc;
    pending.set(id, res);
    proc.stdin.write(JSON.stringify({ jsonrpc: "2.0", id, method, params }) + "\n");
  });
}
const ro = client(srv);
const rw = client(srvW);

let fails = 0;
const check = (name, cond) => { console.log(cond ? "PASS" : "FAIL", name); if (!cond) fails++; };
const call = async (c, name, args) => {
  const r = await c("tools/call", { name, arguments: args || {} });
  if (r.error) return { error: r.error.message };
  return JSON.parse(r.result.content[0].text);
};

await ro("initialize", {});
await rw("initialize", {});
const roTools = (await ro("tools/list", {})).result.tools.map((t) => t.name);
const rwTools = (await rw("tools/list", {})).result.tools.map((t) => t.name);
check("read-only hides write tools", !roTools.includes("create_task") && roTools.includes("list_tasks"));
check("write mode exposes write tools", rwTools.includes("create_task") && rwTools.includes("delete_task"));
check("read-only refuses write", (await call(ro, "create_task", { title: "x" })).error?.includes("read-only"));

check("list_lists", (await call(ro, "list_lists")).value.length === 2);
check("list_tasks excludes trash", (await call(ro, "list_tasks")).value.length === 3);
check("list_tasks filter status=trash", (await call(ro, "list_tasks", { status: "trash" })).value.length === 1);
check("search_tasks", (await call(ro, "search_tasks", { query: "milk" })).value.length === 1);
check("get_agenda has overdue + today", (await call(ro, "get_agenda")).value.overdue.length === 1 && (await call(ro, "get_agenda")).value.today.length === 1);
check("list_habits", (await call(ro, "list_habits")).value[0].doneToday === true);
check("list_focus_records", (await call(ro, "list_focus_records")).value.length === 1);

const created = await call(rw, "create_task", { title: "Write test", list: "work" });
check("create_task", Boolean(created.value?.created));
const id = created.value.created;
check("complete_task", (await call(rw, "complete_task", { ids: [id] })).value.changed.length === 1);
check("status now done", (await call(ro, "get_task", { id })).value.status === "done");
check("reopen_task", (await call(rw, "reopen_task", { ids: [id] })).value.changed.length === 1);
check("delete_task soft", (await call(rw, "delete_task", { ids: [id] })).value.trashed.length === 1);
check("status now trash", (await call(ro, "get_task", { id })).value.status === "trash");
check("bulk cap enforced", (await call(rw, "complete_task", { ids: Array.from({ length: 26 }, (_, i) => "x" + i) })).error?.includes("bulk_cap"));
check("update_task rejects bad field", (await call(rw, "update_task", { id: "t1", patch: { status: "done" } })).error?.includes("not writable"));
check("create_list", Boolean((await call(rw, "create_list", { name: "Side" })).value?.created));
check("add_check_item", (await call(rw, "add_check_item", { id: "t1", text: "sub" })).value.subtasks === 1);

// read-back persisted on disk
const onDisk = JSON.parse(JSON.parse(fs.readFileSync(storeFile, "utf8")).mlpv4_tasks);
check("disk has created task", onDisk.some((t) => t.id === id));

// --- token enforcement (--require-token) ---
const tokR = "sk-stride-readtoken00000000001";
const tokW = "sk-stride-writetoken0000000002";
const tokX = "sk-stride-revokedtoken00000003";
const hash = (s) => crypto.createHash("sha256").update(s).digest("hex");
const grantsRec = { enabled: true, clients: [
  { id: "reader", name: "Reader", scope: "read", tokenHash: hash(tokR), tokenTail: tokR.slice(-4), createdAt: 1 },
  { id: "writer", name: "Writer", scope: "write", tokenHash: hash(tokW), tokenTail: tokW.slice(-4), createdAt: 2 },
  { id: "old", name: "Old", scope: "write", tokenHash: hash(tokX), tokenTail: tokX.slice(-4), createdAt: 3, revokedAt: 4 },
] };
const disk2 = JSON.parse(fs.readFileSync(storeFile, "utf8"));
disk2.mlpv4_mcp_grants = JSON.stringify(grantsRec);
fs.writeFileSync(storeFile, JSON.stringify(disk2));

const expectRefuse = (args, why) => new Promise((res) => {
  const p = spawn(process.execPath, [path.join(here, "server.mjs"), "--store", storeFile, "--require-token", ...args], { stdio: ["pipe", "pipe", "pipe"] });
  let errS = "";
  p.stderr.on("data", (d) => { errS += d; });
  p.on("close", (code) => res(code !== 0 && errS.includes(why)));
});
check("token: missing --token refused", await expectRefuse([], "missing --token"));
check("token: unknown token refused", await expectRefuse(["--token", "sk-stride-nope"], "unknown or revoked"));
check("token: revoked token refused", await expectRefuse(["--token", tokX], "unknown or revoked"));

const srvTR = spawn(process.execPath, [path.join(here, "server.mjs"), "--store", storeFile, "--require-token", "--token", tokR], { stdio: ["pipe", "pipe", "inherit"] });
const srvTW = spawn(process.execPath, [path.join(here, "server.mjs"), "--store", storeFile, "--require-token", "--token", tokW], { stdio: ["pipe", "pipe", "inherit"] });
const tr = client(srvTR);
const tw = client(srvTW);
await tr("initialize", {});
await tw("initialize", {});
const trTools = (await tr("tools/list", {})).result.tools.map((t) => t.name);
check("token read scope hides write tools", !trTools.includes("create_task") && trTools.includes("list_tasks"));
check("token read scope refuses write", (await call(tr, "create_task", { title: "x" })).error?.includes("read-only"));
check("token read scope reads", (await call(tr, "list_tasks")).value.length >= 1);
check("token write scope writes", Boolean((await call(tw, "create_task", { title: "tok write" })).value?.created));
srvTR.kill(); srvTW.kill();

// master switch off in the store refuses even a valid token
disk2.mlpv4_mcp_grants = JSON.stringify({ ...grantsRec, enabled: false });
fs.writeFileSync(storeFile, JSON.stringify(disk2));
check("token: master switch off refuses", await expectRefuse(["--token", tokW], "disabled"));

// --selftest boots and exits 0 on a readable store
check("selftest ok", await new Promise((res) => {
  const p = spawn(process.execPath, [path.join(here, "server.mjs"), "--store", storeFile, "--selftest"], { stdio: ["pipe", "pipe", "pipe"] });
  let out = "";
  p.stdout.on("data", (d) => { out += d; });
  p.on("close", (code) => res(code === 0 && out.includes('"ok":true')));
}));

srv.kill(); srvW.kill();
console.log(fails === 0 ? "ALL PASS" : fails + " FAILURES");
process.exit(fails === 0 ? 0 : 1);
