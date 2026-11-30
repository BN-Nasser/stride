import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import { QUILL_VERSION, QUILL_JS, QUILL_SNOW_CSS, QUILL_LICENSE, QUILL_JS_THIRD_PARTY_LICENSE } from "../lib/quillAssets.ts";

const sha = (s: string) => crypto.createHash("sha256").update(Buffer.from(s, "utf8")).digest("hex");
assert.equal(QUILL_VERSION, "2.0.3");
assert.equal(sha(QUILL_JS), "f6157c72ac9b3f51cdead426335688a027b12405d9d6a4daadd38a676b2d7ff2");
assert.equal(sha(QUILL_SNOW_CSS), "1c7948cd13aa92fac6390319bc1e5e461823da171519d3a768db56164f871636");
assert.equal(sha(QUILL_LICENSE), "395c12b616d6f58238b4be39284d4d9221b58dd6e1f1e34d9ab537e34abbb022");
assert.equal(Buffer.byteLength(QUILL_JS, "utf8"), 209274);
assert.equal(Buffer.byteLength(QUILL_SNOW_CSS, "utf8"), 24606);
// licence files shipped next to the app match the strings byte for byte
const lic = (n: string) => fs.readFileSync(new URL(`../assets/licenses/quill/${n}`, import.meta.url));
assert.equal(lic("LICENSE").toString("utf8"), QUILL_LICENSE);
assert.equal(lic("quill.js.LICENSE.txt").toString("utf8"), QUILL_JS_THIRD_PARTY_LICENSE);
assert.ok(/BSD 3-Clause|BSD-3|Redistribution and use/i.test(QUILL_LICENSE));
// the inlined JS must be safe inside an HTML <script> block and a JS source line
for (const [n, s] of [["js", QUILL_JS], ["css", QUILL_SNOW_CSS]] as const) {
  assert.ok(!/\u2028|\u2029/.test(s), n + " has U+2028/9");
  assert.ok(!/<\/script/i.test(s), n + " has closing script");
  assert.ok(!s.includes("<!--"), n + " has comment open");
}
// no network at runtime: the bundle is a string constant, the shell builder is fed it
assert.ok(QUILL_JS.length > 100000);
console.log("quillAssets checks passed");
