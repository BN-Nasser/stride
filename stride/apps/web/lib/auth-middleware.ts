/**
 * Client-side route protection for /app/* is enforced in `AppShell`.
 * Next.js middleware cannot access Firebase client session; use client redirect.
 */
export const PROTECTED_PREFIX = "/app";

export function isProtectedPath(pathname: string): boolean {
  return pathname === PROTECTED_PREFIX || pathname.startsWith(`${PROTECTED_PREFIX}/`);
}
