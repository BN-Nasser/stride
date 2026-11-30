// @ts-nocheck (test file: run with tsx; node:test types are not installed in this package)
import test from "node:test";
import assert from "node:assert/strict";
import * as Q from "./quillBundle";
import { FONT_FAMILIES, FONT_SIZES } from "./editorToolbar";

test("assets list covers js and css from the quill package", () => {
  assert.deepEqual(Q.REQUIRED_QUILL_ASSETS.map((a) => a.file), ["quill.min.js", "quill.snow.css"]);
  assert.ok(Q.REQUIRED_QUILL_ASSETS.every((a) => a.from.startsWith("quill/dist/")));
});
test("offline fonts and size whitelist come from Z14", () => {
  assert.deepEqual(Q.offlineFontIds(), FONT_FAMILIES.filter((f) => f.offline).map((f) => f.id));
  assert.deepEqual(Q.defaultSizeWhitelist(), FONT_SIZES.map((s) => `${s}px`));
  assert.ok(!Q.offlineFontIds().includes("cairo")); // web font, not offline
});
test("shell: structure, options, deterministic", () => {
  const html = Q.buildEditorHtml({ quillJs: "QUILL_JS", quillCss: "QUILL_CSS" }, { lang: "ar", rtl: true, placeholder: "اكتب", readOnly: true });
  assert.ok(html.startsWith("<!DOCTYPE html>") && html.includes('lang="ar"') && html.includes('dir="rtl"'));
  assert.ok(html.includes("QUILL_JS") && html.includes("QUILL_CSS") && html.includes("readOnly:true") && html.includes("اكتب"));
  assert.ok(html.includes('window.' + Q.EDITOR_BRIDGE_GLOBAL));
  assert.equal(html, Q.buildEditorHtml({ quillJs: "QUILL_JS", quillCss: "QUILL_CSS" }, { lang: "ar", rtl: true, placeholder: "اكتب", readOnly: true }));
  const en = Q.buildEditorHtml({ quillJs: "", quillCss: "" }); assert.ok(en.includes('lang="en"') && en.includes("quill-missing"));
});
test("shell: script-breakout and HTML injection are escaped", () => {
  const evil = "</script><script>alert(1)</script>";
  const html = Q.buildEditorHtml({ quillJs: "x;" + evil, quillCss: "" }, { placeholder: evil, extraCss: "" });
  assert.ok(!html.includes("</script><script>alert")); // neither the js nor the placeholder can break out
  assert.ok(html.includes("<\\/script>")); // inline js escaped
  assert.ok(html.includes("\\u003c/script>".replace("\\u003c", "\\u003c")) || html.includes("\\u003c")); // placeholder JSON-escaped
});
