#!/usr/bin/env node
/**
 * verify-phase.mjs - per-phase release verification for the Stride monorepo.
 *
 * Runs, from the repo root (the directory that contains apps/ and packages/):
 *   1. shared package unit tests (packages/shared/src/**\/*.test.ts) via tsx
 *   2. TypeScript type-checks: packages/shared, apps/web, apps/mobile (skips any
 *      package whose type-check script is a no-op echo)
 *   3. Version report: versions of apps/desktop, apps/mobile, apps/web, packages/shared
 *   4. SHA-256 manifest of release artifacts: pass explicit paths with
 *      `--artifacts <file...>`, or it scans the default output locations
 *      (desktop dist_electron, mobile android/app/build/outputs)
 *
 * Usage:
 *   node scripts/verify-phase.mjs [--json] [--artifacts path1 path2 ...]
 *
 * Zero new dependencies: node >= 18. tsx is resolved from node_modules/.bin,
 * then PATH; typescript from the workspace node_modules.
 * Exit code 0 = all executed steps passed; 1 = a step failed; 2 = bad usage.
 */
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, resolve, relative } from 'node:path';

const root = resolve(process.cwd());
const args = process.argv.slice(2);
const asJson = args.includes('--json');
let artifacts = [];
const ai = args.indexOf('--artifacts');
if (ai !== -1) artifacts = args.slice(ai + 1).filter(a => !a.startsWith('--'));

const results = { steps: [], artifacts: [], versions: {} };
const fail = (name, detail) => { results.steps.push({ name, ok: false, detail }); };
const pass = (name, detail) => { results.steps.push({ name, ok: true, detail }); };

function findBin(names) {
  for (const n of names) {
    const p = join(root, 'node_modules', '.bin', n);
    if (existsSync(p)) return p;
  }
  for (const n of names) {
    try { execFileSync('which', [n], { stdio: 'pipe' }); return n; } catch {}
  }
  return null;
}

function run(name, cmd, cmdArgs, opts = {}) {
  try {
    const out = execFileSync(cmd, cmdArgs, { cwd: root, stdio: 'pipe', encoding: 'utf8', ...opts });
    pass(name, (out || '').trim().split('\n').slice(-3).join(' | ').slice(0, 400));
  } catch (e) {
    const out = ((e.stdout || '') + '\n' + (e.stderr || '')).trim();
    fail(name, out.split('\n').slice(-6).join(' | ').slice(0, 800));
  }
}

function walk(dir, out = []) {
  if (!existsSync(dir)) return out;
  for (const e of readdirSync(dir)) {
    const p = join(dir, e);
    const s = statSync(p);
    if (s.isDirectory()) walk(p, out);
    else out.push(p);
  }
  return out;
}

// 1. shared unit tests
{
  const tsx = findBin(['tsx']);
  const tests = walk(join(root, 'packages', 'shared', 'src')).filter(f => f.endsWith('.test.ts'));
  if (!tsx) fail('shared-tests', 'tsx not found in node_modules/.bin or PATH; install dev deps first');
  else if (tests.length === 0) fail('shared-tests', 'no .test.ts files under packages/shared/src');
  else run(`shared-tests (${tests.length} files)`, tsx, ['--test', ...tests]);
}

// 2. type-checks (workspace typescript; skip echo no-op scripts)
{
  let tsc = join(root, 'node_modules', 'typescript', 'bin', 'tsc');
  if (!existsSync(tsc)) {
    try {
      const dir = join(root, 'node_modules', '.pnpm');
      const hit = readdirSync(dir).find(d => d.startsWith('typescript@'));
      if (hit) tsc = join(dir, hit, 'node_modules', 'typescript', 'bin', 'tsc');
    } catch {}
  }
  if (!existsSync(tsc)) fail('tsc', 'workspace typescript not found; run pnpm install');
  else {
    run('tsc packages/shared', tsc, ['-p', join('packages', 'shared', 'tsconfig.json'), '--noEmit']);
    for (const app of ['web', 'mobile']) {
      const appDir = join(root, 'apps', app);
      const pj = JSON.parse(readFileSync(join(appDir, 'package.json'), 'utf8'));
      const script = pj.scripts && pj.scripts['type-check'];
      if (!script || script.startsWith('echo')) { pass(`tsc apps/${app}`, 'skipped: no real type-check script'); continue; }
      // Run the app's own type-check script from the app directory (the same
      // way turbo/CI runs it), so its own tsconfig and tsc version apply.
      // Fallback: app-local tsc with -p tsconfig.json from the app dir.
      const pnpm = findBin(['pnpm']);
      if (pnpm) run(`tsc apps/${app}`, pnpm, ['-C', appDir, 'run', 'type-check']);
      else {
        const appTsc = join(appDir, 'node_modules', '.bin', 'tsc');
        run(`tsc apps/${app}`, existsSync(appTsc) ? appTsc : tsc, ['--noEmit', '-p', 'tsconfig.json'], { cwd: appDir });
      }
    }
  }
}

// 3. versions
for (const [name, p] of [['apps/desktop', 'apps/desktop/package.json'], ['apps/mobile(app.json)', 'apps/mobile/app.json'], ['apps/mobile(pkg)', 'apps/mobile/package.json'], ['apps/web', 'apps/web/package.json'], ['packages/shared', 'packages/shared/package.json']]) {
  try { const j = JSON.parse(readFileSync(join(root, p), 'utf8')); results.versions[name] = j.version || (j.expo && j.expo.version) || null; }
  catch { results.versions[name] = null; }
}

// 4. artifact sha256 manifest
{
  let files = artifacts.map(a => resolve(a));
  if (files.length === 0) {
    files = [
      ...walk(join(root, 'apps', 'desktop', 'dist_electron')).filter(f => /\.(deb|AppImage|exe|msi|msix|zip|dmg)$/i.test(f)),
      ...walk(join(root, 'apps', 'mobile', 'android', 'app', 'build', 'outputs')).filter(f => /\.(apk|aab)$/i.test(f)),
    ];
  }
  for (const f of files) {
    if (!existsSync(f)) { results.artifacts.push({ path: relative(root, f), error: 'missing' }); continue; }
    const h = createHash('sha256');
    h.update(readFileSync(f));
    results.artifacts.push({ path: relative(root, f), sha256: h.digest('hex'), bytes: statSync(f).size });
  }
  if (results.artifacts.length === 0) pass('artifacts', 'no artifacts found (build first, or pass --artifacts)');
  else pass('artifacts', `${results.artifacts.length} file(s) hashed`);
}

const ok = results.steps.every(s => s.ok);
if (asJson) {
  console.log(JSON.stringify({ ok, ...results }, null, 2));
} else {
  console.log(`verify-phase: ${ok ? 'PASS' : 'FAIL'}`);
  for (const s of results.steps) console.log(`  [${s.ok ? 'ok' : 'FAIL'}] ${s.name}${s.detail ? ' - ' + s.detail : ''}`);
  console.log('  versions: ' + Object.entries(results.versions).map(([k, v]) => `${k}=${v}`).join(' '));
  for (const a of results.artifacts) console.log(`  artifact ${a.path}: ${a.sha256 ? a.sha256.slice(0, 16) + '...' : 'MISSING'} (${a.bytes ?? '?'} bytes)`);
}
process.exit(ok ? 0 : 1);
