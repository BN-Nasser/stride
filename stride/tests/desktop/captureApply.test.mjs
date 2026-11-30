import test from "node:test"; import assert from "node:assert/strict";
import { applyNoteOps, applyCourseOps } from "../../apps/desktop/src/components/capture/captureApply.js";
import { planSave, recordApplied } from "@stride/shared";
const mk=(id,html,target)=>({id,html,target,createdAt:5,updatedAt:5});
const ctx=(o={})=>({folders:[{id:"f1",name:"Bio"}],courses:[{id:"c1",name:"Bio",sessions:[{name:"S1",subs:[]}]},{id:"c0",name:"Empty",sessions:[]}],notes:[],now:5,applied:[],...o});
test("note-new twice is one note; shape kept",()=>{
  const p=planSave(mk("a","<p>hi</p>",{kind:"note-new",folderId:"f1"}),ctx());
  let n=applyNoteOps({notes:[],folders:[{id:"f1",name:"Bio"}]},p.ops); n=applyNoteOps(n,p.ops);
  assert.equal(n.notes.length,1); assert.equal(n.notes[0].id,"cap_a"); assert.equal(n.notes[0].folderId,"f1");
  assert.deepEqual(applyNoteOps([],p.ops).length,1);
});
test("course item + rest note; empty course gets First Section; bad index -> 0",()=>{
  const p=planSave(mk("b","<p>Read ch1</p><p>details here</p>",{kind:"course-item",courseId:"c1",sessionIndex:9}),ctx());
  assert.equal(p.ops[0].sessionIndex,0);
  const c=applyCourseOps(ctx().courses,p.ops); assert.equal(c[0].sessions[0].subtasks.length,1);
  const n=applyNoteOps({notes:[],folders:[{id:"f1",name:"Bio"}]},p.ops); assert.equal(n.notes[0].folderId,"f1"); assert.match(n.notes[0].title,/^Bio - Read ch1/);
  const p2=planSave(mk("c","<p>x</p>",{kind:"course-item",courseId:"c0"}),ctx()); assert.equal(p2.ops[0].createSession,true);
  const c2=applyCourseOps(ctx().courses,p2.ops); assert.equal(c2[1].sessions[0].name,"First Section"); assert.equal(c2[1].sessions[0].subtasks.length,1);
});
test("replay via ledger plans zero ops; append works once per plan",()=>{
  const led=recordApplied([],"d"); const p=planSave(mk("d","<p>x</p>",{kind:"course-notes",courseId:"c1"}),ctx({applied:led}));
  assert.equal(p.ops.length,0); assert.equal(p.replayed,true);
  const q=planSave(mk("e","<p>y</p>",{kind:"course-notes",courseId:"c1"}),ctx()); const n=applyNoteOps({notes:[],folders:[]},q.ops);
  assert.equal(n.notes[0].title,"Bio notes");
  const q2=planSave(mk("f","<p>z</p>",{kind:"course-notes",courseId:"c1"}),ctx({notes:[{id:n.notes[0].id,title:"Bio notes"}]}));
  assert.equal(q2.ops[0].op,"appendToNote"); const n2=applyNoteOps(n,q2.ops); assert.match(n2.notes[0].html,/y.*z/);
});
test("course-new",()=>{ const p=planSave(mk("g","<p>Chem</p><p>notes</p>",{kind:"course-new"}),ctx()); const c=applyCourseOps(ctx().courses,p.ops); assert.equal(c.at(-1).sessions[0].name,"First Section"); assert.equal(applyCourseOps(c,p.ops).length,c.length); });
