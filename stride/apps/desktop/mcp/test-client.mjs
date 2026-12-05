// Simulated MCP client for apps/desktop/mcp/server.mjs. Drives the server over
// stdio against a temp store. Usage: node test-client.mjs
import { spawn } from "child_process";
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

srv.kill(); srvW.kill();
console.log(fails === 0 ? "ALL PASS" : fails + " FAILURES");
process.exit(fails === 0 ? 0 : 1);
