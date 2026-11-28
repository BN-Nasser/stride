// Run: node --experimental-strip-types scripts/noteSanitize.check.mts
import { sanitizeNoteHtml as S } from "../lib/noteSanitize.ts";
const bad = /<script|<iframe|<svg|<math|<form|<textarea|\son[a-z]+=|javascript:|data:text|\sstyle=|srcdoc/i;
const inputs = [
  `<p>a</p><script>alert(1)</script><p>b</p>`, `<p>x<script>alert(1)`, `<scr<script>ipt>alert(1)</scr</script>ipt>`,
  `<img src=x onerror=alert(1)>`, `<a href="&#106;avascript:alert(1)">1</a>`, `<a href="&#x6A;&#x61;vascript&colon;alert(1)">2</a>`,
  `<a href="java\tscript:alert(1)">3</a><a href="  JaVaScRiPt:alert(1)">4</a>`, `<a href="data:text/html;base64,PHNjcmlwdD4=">5</a>`,
  `<svg><script>alert(1)</script></svg><p>after</p>`, `<p style="background:url(javascript:x)" onclick="x()">7</p>`,
  `<iframe srcdoc="<script>alert(1)</script>"></iframe>ok`, `<math><mi//xlink:href="data:x,<script>alert(1)</script>">`,
  `<!--<script>alert(1)</script>--><p>c</p>`, `<textarea><script>alert(1)</script></textarea>t`, `<form action=x><button>go</button></form>`,
  `<img src="data:image/svg+xml;base64,PHN2Zz4=">`,
];
let fail = 0;
for (const h of inputs) {
  const o = S(h);
  if (bad.test(o)) { fail++; console.log("FAIL", JSON.stringify(h), "=>", JSON.stringify(o)); }
}
const keep = S(`<p class="ql-align-right">hi <strong>b</strong> <a href="https://ok.test/?a=1&b=2">l</a></p><ul><li>one<li>two</ul>`);
if (!/<strong>b<\/strong>/.test(keep) || !/href="https:\/\/ok\.test\/\?a=1&amp;b=2"/.test(keep) || !/<ul><li>one<\/li><li>two<\/li><\/ul>/.test(keep) || !/ql-align-right/.test(keep)) { fail++; console.log("FAIL keep", keep); }
console.log(fail ? `${fail} failure(s)` : `ok (${inputs.length} hostile inputs + 1 keep case)`);
process.exit(fail ? 1 : 0);
