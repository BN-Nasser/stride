// Google Drive access tokens, in memory only.
//
// They last about an hour and must never reach settings, a backup file or the
// synced account record: a token stored there would hand the user's Drive to
// anyone who can read that record. A fresh page load starts with none, which is
// why the Drive panel offers a reconnect instead of pretending it still works.
import { isTokenFresh, tokenExpiry } from "@stride/shared";

const tokens = new Map();

export function rememberToken(accountId, accessToken, expiresIn, now = Date.now()) {
  const id = String(accountId || "");
  if (!id || !accessToken) return "";
  tokens.set(id, { accessToken: String(accessToken), expiresAt: tokenExpiry(expiresIn, now) });
  return id;
}

export function tokenFor(accountId, now = Date.now()) {
  const t = tokens.get(String(accountId || ""));
  if (!t) return "";
  if (!isTokenFresh(t.expiresAt, now)) {
    tokens.delete(String(accountId));
    return "";
  }
  return t.accessToken;
}

export const hasToken = (accountId, now = Date.now()) => tokenFor(accountId, now) !== "";

export function forgetToken(accountId) {
  tokens.delete(String(accountId || ""));
}

export function forgetAllTokens() {
  tokens.clear();
}

export const tokenCount = () => tokens.size;
