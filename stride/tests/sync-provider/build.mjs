// Bundles one provider with the stubs. Usage: node build.mjs web|mobile
// Needs `vite` (it is a devDependency of apps/desktop; run `pnpm install` first).
import { createRequire } from "module";
import path from "path";
import { fileURLToPath, pathToFileURL } from "url";
const here = path.dirname(fileURLToPath(import.meta.url));
const repo = path.resolve(here, "../..");
const target = process.argv[2];
if (!["web", "mobile"].includes(target)) { console.error("usage: node build.mjs web|mobile"); process.exit(2); }
const req = createRequire(path.join(repo, "apps/desktop/package.json"));
const vite = await import(pathToFileURL(req.resolve("vite")).href);
const build = vite.build ?? vite.default?.build;
const st = path.join(here, "stubs.ts");
const webNm = path.join(repo, "apps/web/node_modules");
await build({
  root: here,
  logLevel: "warn",
  build: { outDir: path.join(here, ".out"), emptyOutDir: false, minify: false,
    lib: { entry: path.join(here, `entry-${target}.tsx`), formats: ["iife"], name: "SP", fileName: () => `${target}.js` } },
  define: { "process.env.NODE_ENV": '"development"' },
  esbuild: { jsx: "automatic" },
  resolve: { alias: [
    { find: /^@\/lib\/firebase$/, replacement: st },
    { find: /^firebase\/(auth|firestore)$/, replacement: st },
    { find: /^@\/components\/SyncConflictModal$/, replacement: st },
    { find: /^@\/constants\/theme$/, replacement: st },
    { find: /^@\/lib\/extrasMirror$/, replacement: st },
    { find: /^react-native-mmkv$/, replacement: st },
    // react-native/index.js is Flow source ("import typeof"); vite/esbuild cannot parse it. The provider only needs View/Text/Pressable.
    { find: /^react-native$/, replacement: st },
    { find: /^@stride\/shared$/, replacement: path.join(here, "shared.ts") },
    { find: /^@\/lib\/sync-ui$/, replacement: path.join(repo, `apps/${target}/lib/sync-ui.ts`) },
    { find: /^react$/, replacement: path.join(webNm, "react") },
    { find: /^react\/jsx-runtime$/, replacement: path.join(webNm, "react/jsx-runtime") },
    { find: /^react-dom\/client$/, replacement: path.join(webNm, "react-dom/client") },
    { find: /^react-dom$/, replacement: path.join(webNm, "react-dom") },
  ] },
});
console.log("built", target);
