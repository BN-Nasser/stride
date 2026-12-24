/**
 * Build-time configuration baked into the packaged app.
 *
 * CI writes electron/buildConfig.json from the STRIDE_GOOGLE_CLIENT_ID
 * GitHub Actions variable before electron-builder runs, so the packaged
 * app carries the public OAuth client id with it. The file is generated,
 * never committed, and the value is never logged. In development the
 * STRIDE_GOOGLE_CLIENT_ID environment variable still overrides it.
 */
const fs = require("node:fs");
const path = require("node:path");

function loadBuildConfig(dir = __dirname) {
  try {
    const parsed = JSON.parse(fs.readFileSync(path.join(dir, "buildConfig.json"), "utf8"));
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function resolveGoogleClientId(env = process.env, config = loadBuildConfig()) {
  const fromEnv = String(env.STRIDE_GOOGLE_CLIENT_ID || "").trim();
  if (fromEnv) return fromEnv;
  return String(config.googleClientId || "").trim();
}

// Google's token endpoint requires the Desktop client's secret in the
// exchange even with PKCE. For installed apps it is not treated as
// confidential, but it is still never logged or shown in the UI.
function resolveGoogleClientSecret(env = process.env, config = loadBuildConfig()) {
  const fromEnv = String(env.STRIDE_GOOGLE_CLIENT_SECRET || "").trim();
  if (fromEnv) return fromEnv;
  return String(config.googleClientSecret || "").trim();
}

module.exports = { loadBuildConfig, resolveGoogleClientId, resolveGoogleClientSecret };
