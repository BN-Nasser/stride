// Bundles each *.component.test.jsx with the REAL component sources and the stubs in ./stubs.js, then writes .out/*.cjs.
const esbuild = require("esbuild");
const path = require("path");
const WEB = path.resolve(__dirname, "../..");
const STUBS = path.resolve(__dirname, "stubs.js");
const DYN = path.resolve(__dirname, "dynamic-stub.js");
const alias = {
  "@stride/shared": STUBS,
  "@/lib/sync-ui": STUBS,
  "@/lib/i18n": STUBS,
  "lucide-react": STUBS,
  "next/dynamic": DYN,
};
const entries = ["note-editor", "sync-status"];
Promise.all(entries.map((n) => esbuild.build({
  entryPoints: [path.join(__dirname, n + ".component.test.jsx")],
  bundle: true, platform: "node", format: "cjs", jsx: "automatic",
  outfile: path.join(__dirname, ".out", n + ".component.test.cjs"),
  nodePaths: [path.join(__dirname, "node_modules")],
  external: ["react", "react-dom", "react-quill-new", "@testing-library/react", "jsdom"],
  plugins: [{ name: "stride-alias", setup(b) {
    b.onResolve({ filter: /.*/ }, (a) => {
      if (alias[a.path]) return { path: alias[a.path] };
      if (a.path.endsWith(".css")) return { path: a.path, namespace: "css" };
    });
    b.onLoad({ filter: /.*/, namespace: "css" }, () => ({ contents: "", loader: "js" }));
  } }],
}))).then(() => console.log("built")).catch(() => process.exit(1));
