#!/usr/bin/env node
// Bumps the Stride product version in every file that carries it.
//
//   node scripts/bump-version.mjs --dry-run                    show current values, change nothing
//   node scripts/bump-version.mjs 1.2.0 --dry-run              show what would change
//   node scripts/bump-version.mjs 1.2.0 --android-code 2 --ios-build 2    apply
//
// Rules: one SemVer product version (MAJOR.MINOR.PATCH) in every app. Build
// numbers are separate integers that only go up: --android-code (versionCode)
// and --ios-build (CFBundleVersion / CURRENT_PROJECT_VERSION). Without a build
// flag the build number is left as it is. Writing needs a version argument and
// no --dry-run. Edits are text replacements, so formatting is kept. Nothing is
// committed, tagged, built or published. Run from anywhere; paths are relative
// to the stride/ folder.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const dry = args.includes("--dry-run");
const flag = (n) => {
  const i = args.indexOf(n);
  return i >= 0 ? args[i + 1] : undefined;
};
const skip = new Set(args.flatMap((a, i) => (a === "--android-code" || a === "--ios-build" ? [i, i + 1] : [])));
const version = args.find((a, i) => !a.startsWith("--") && !skip.has(i));
const androidCode = flag("--android-code");
const iosBuild = flag("--ios-build");

const fail = (m) => {
  console.error("error: " + m);
  process.exit(1);
};
if (version && !/^\d+\.\d+\.\d+$/.test(version)) fail(`version must be MAJOR.MINOR.PATCH, got "${version}"`);
for (const [n, v] of [["--android-code", androidCode], ["--ios-build", iosBuild]])
  if (v !== undefined && !/^[1-9]\d*$/.test(v)) fail(`${n} must be a positive integer`);
if (!version && !dry) fail("give a version, or use --dry-run to only list the files");

// Each target: file, a regex with ONE capture group for the value, which value
// to write (version | android | ios), and how many matches are expected.
const T = [
  ["apps/desktop/package.json", /^  "version": "([^"]*)"/m, "version", 1],
  ["apps/desktop/package-lock.json", /^  "version": "([^"]*)"/m, "version", 1],
  ["apps/mobile/package.json", /^  "version": "([^"]*)"/m, "version", 1],
  ["apps/mobile/app.json", /^    "version": "([^"]*)"/m, "version", 1],
  ["apps/mobile/android/app/build.gradle", /versionName "([^"]*)"/g, "version", 1],
  ["apps/mobile/android/app/build.gradle", /versionCode (\d+)/g, "android", 1],
  ["apps/mobile/ios/Stride.xcodeproj/project.pbxproj", /MARKETING_VERSION = ([^;]*);/g, "version", 2],
  ["apps/mobile/ios/Stride.xcodeproj/project.pbxproj", /CURRENT_PROJECT_VERSION = ([^;]*);/g, "ios", 2],
  ["apps/mobile/ios/Stride/Info.plist", /<key>CFBundleShortVersionString<\/key>\s*<string>([^<]*)<\/string>/g, "version", 1],
  ["apps/mobile/ios/Stride/Info.plist", /<key>CFBundleVersion<\/key>\s*<string>([^<]*)<\/string>/g, "ios", 1],
];
// Not touched: apps/web/package.json and packages/shared/package.json (private, unversioned).

const want = { version, android: androidCode, ios: iosBuild };
const label = { version: "version", android: "android versionCode", ios: "ios build" };
const texts = new Map();
let problems = 0;
let changes = 0;

for (const [rel, re, kind, expect] of T) {
  const file = path.join(root, rel);
  if (!fs.existsSync(file)) {
    console.log(`MISSING  ${rel} (${label[kind]})`);
    problems++;
    continue;
  }
  let text = texts.get(rel) ?? fs.readFileSync(file, "utf8");
  const flags = re.flags.includes("g") ? re.flags : re.flags + "g";
  const found = [...text.matchAll(new RegExp(re.source, flags))];
  if (found.length !== expect) {
    console.log(`UNEXPECTED ${rel} (${label[kind]}): found ${found.length} match(es), expected ${expect}`);
    problems++;
    continue;
  }
  const cur = [...new Set(found.map((m) => m[1]))].join(", ");
  const next = want[kind];
  if (next === undefined) {
    console.log(`${dry ? "would keep" : "keep      "} ${rel}  ${label[kind]}: ${cur}${version ? " (no new value given)" : ""}`);
    continue;
  }
  if (cur === next) {
    console.log(`same      ${rel}  ${label[kind]}: ${cur}`);
    continue;
  }
  console.log(`${dry ? "would set" : "set      "} ${rel}  ${label[kind]}: ${cur} -> ${next}`);
  changes++;
  text = text.replace(new RegExp(re.source, flags), (m, g) => m.slice(0, m.lastIndexOf(g)) + next + m.slice(m.lastIndexOf(g) + g.length));
  texts.set(rel, text);
}
if (problems) fail(`${problems} problem(s); nothing written`);
if (!dry) {
  for (const [rel, text] of texts) fs.writeFileSync(path.join(root, rel), text);
  console.log(`wrote ${texts.size} file(s), ${changes} value(s). Review with git diff; nothing committed.`);
} else console.log(`dry run: ${changes} value(s) would change, nothing written.`);
