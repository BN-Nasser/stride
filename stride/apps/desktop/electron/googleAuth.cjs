/**
 * Google sign-in for Stride desktop (Firebase account).
 *
 * signInWithPopup cannot work in the packaged Electron app: the renderer
 * runs from a local origin, so Firebase's popup never shows the Google
 * account chooser. Use the same Desktop OAuth flow as Drive sync instead:
 * PKCE + loopback redirect in the system browser, prompt=select_account so
 * the user always picks which email to use, then hand the one-time ID token
 * to the renderer for signInWithCredential. No token is stored here.
 */
const crypto = require("node:crypto");
const http = require("node:http");

const AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth";
const TOKEN_URL = "https://oauth2.googleapis.com/token";
const SCOPE = "openid email profile";

const b64url = (buf) => Buffer.from(buf).toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

function createPkcePair(randomBytes = crypto.randomBytes) {
  const verifier = b64url(randomBytes(48));
  const challenge = b64url(crypto.createHash("sha256").update(verifier).digest());
  return { verifier, challenge };
}

function buildAuthUrl({ clientId, redirectUri, challenge, state }) {
  const q = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: "code",
    scope: SCOPE,
    code_challenge: challenge,
    code_challenge_method: "S256",
    prompt: "select_account",
    state,
  });
  return `${AUTH_URL}?${q.toString()}`;
}

/** deps: { clientId, clientSecret, fetchImpl, openExternal } */
function createGoogleAuth(deps) {
  const fetchImpl = deps.fetchImpl || fetch;
  const clientId = deps.clientId || "";
  const clientSecret = deps.clientSecret || "";

  async function signIn() {
    if (!clientId) return { ok: false, reason: "not-configured" };
    const { verifier, challenge } = createPkcePair();
    const state = b64url(crypto.randomBytes(16));
    let redirectUri = "";
    const code = await new Promise((resolve, reject) => {
      let settled = false;
      const server = http.createServer((req, res) => {
        const url = new URL(req.url, "http://127.0.0.1");
        if (url.pathname !== "/oauth2callback") { res.writeHead(404); res.end(); return; }
        const ok = url.searchParams.get("state") === state && Boolean(url.searchParams.get("code"));
        res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
        res.end(ok
          ? "<html><body style='font-family:sans-serif'><h2>Stride is signed in with Google.</h2><p>You can close this tab.</p></body></html>"
          : "<html><body style='font-family:sans-serif'><h2>Google sign-in did not finish.</h2><p>You can close this tab and try again in Stride.</p></body></html>");
        finish(ok ? null : new Error("Google sign-in was cancelled"), url.searchParams.get("code"));
      });
      const timer = setTimeout(() => finish(new Error("Google sign-in timed out")), 180000);
      timer.unref?.();
      function finish(err, value) {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        try { server.close(); } catch {}
        if (err) reject(err); else resolve(value);
      }
      server.listen(0, "127.0.0.1", () => {
        redirectUri = `http://127.0.0.1:${server.address().port}/oauth2callback`;
        Promise.resolve()
          .then(() => deps.openExternal(buildAuthUrl({ clientId, redirectUri, challenge, state })))
          .catch(() => finish(new Error("Could not open the browser for Google sign-in")));
      });
      server.on("error", (err) => finish(err));
    });
    const body = {
      client_id: clientId,
      code,
      code_verifier: verifier,
      grant_type: "authorization_code",
      redirect_uri: redirectUri,
      ...(clientSecret ? { client_secret: clientSecret } : {}),
    };
    const res = await fetchImpl(TOKEN_URL, {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams(body).toString(),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.id_token) throw new Error(data.error_description || data.error || "Google sign-in failed");
    return { ok: true, idToken: data.id_token };
  }

  return { signIn };
}

module.exports = { createGoogleAuth, buildAuthUrl, createPkcePair };
