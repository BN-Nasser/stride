/**
 * Writes electron/buildConfig.json from build-time environment variables.
 * Run before electron-builder so the public Google OAuth client id from
 * the STRIDE_GOOGLE_CLIENT_ID GitHub Actions variable is baked into the
 * packaged app. The value itself is never printed.
 */
const fs = require("node:fs");
const path = require("node:path");

const googleClientId = String(process.env.STRIDE_GOOGLE_CLIENT_ID || "").trim();
const out = path.join(__dirname, "..", "electron", "buildConfig.json");
fs.writeFileSync(out, JSON.stringify({ googleClientId }, null, 2) + "\n");
console.log(`buildConfig.json written (googleClientId ${googleClientId ? "configured" : "not configured"})`);
