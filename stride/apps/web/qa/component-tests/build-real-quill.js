// Bundles real-quill.component.test.jsx against the REAL note-editor.tsx and the REAL react-quill-new / quill (kept external, resolved from node_modules).
const esbuild = require("esbuild");
const path = require("path");
const STUBS = path.resolve(__dirname, "stubs.js");
const alias = { "@stride/shared": STUBS, "@/lib/sync-ui": STUBS, "@/lib/i18n": STUBS, "lucide-react": STUBS, "next/dynamic": path.resolve(__dirname, "real-quill-dynamic.js") };
Promise.all(["real-quill.component.test", "real-quill-formats.component.test"].map((n) => esbuild.build({
  entryPoints: [path.join(__dirname, n + ".jsx")], bundle: true, platform: "node", format: "cjs", jsx: "automatic",
  outfile: path.join(__dirname, ".out", n + ".cjs"), nodePaths: [path.join(__dirname, "node_modules")],
  external: ["react", "react-dom", "react-quill-new", "quill", "@testing-library/react", "jsdom"],
  plugins: [{ name: "stride-alias", setup(b) {
    b.onResolve({ filter: /.*/ }, (a) => { if (alias[a.path]) return { path: alias[a.path] }; if (a.path.endsWith(".css")) return { path: a.path, namespace: "css" }; });
    b.onLoad({ filter: /.*/, namespace: "css" }, () => ({ contents: "", loader: "js" }));
  } }],
}))).then(() => console.log("built")).catch(() => process.exit(1));
