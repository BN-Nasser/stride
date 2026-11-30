/**
 * Z36: deep links to start Stride from another app. Parsing only. Nothing here runs an action:
 * the app shows what the link asks for and the user confirms before anything is saved.
 *   stride://add?title=...&due=YYYY-MM-DD&time=HH:MM&priority=high&tags=a,b
 *   stride://search?q=...
 *   stride://task/<id>   stride://note/<id>   stride://course/<id>   stride://journal/<YYYY-MM-DD>
 */
import { parseLink, type StrideLink } from "./links";

export type DeepLink =
  | { type: "add"; title: string; due?: string; time?: string; priority?: "low" | "medium" | "high" | "urgent"; tags: string[] }
  | { type: "search"; q: string }
  | { type: "open"; link: StrideLink };

const PRI = ["low", "medium", "high", "urgent"] as const;

function validDate(s: string | null): string | undefined {
  if (!s || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return undefined;
  const [y, m, d] = s.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d ? s : undefined;
}

function clean(s: string | null, max: number): string {
  // strip control characters; links come from other apps, so treat as untrusted text
  return String(s ?? "").replace(/[\u0000-\u001F\u007F]/g, " ").replace(/\s+/g, " ").trim().slice(0, max);
}

export function parseDeepLink(url: string): DeepLink | null {
  if (typeof url !== "string" || url.length > 2000) return null;
  const opened = parseLink(url);
  if (opened) return { type: "open", link: opened };
  const m = /^stride:\/\/(add|search)\?(.*)$/.exec(url.trim());
  if (!m) return null;
  let params: URLSearchParams;
  try {
    params = new URLSearchParams(m[2]);
  } catch {
    return null;
  }
  if (m[1] === "search") {
    const q = clean(params.get("q"), 200);
    return q ? { type: "search", q } : null;
  }
  const title = clean(params.get("title"), 300);
  if (!title) return null;
  const time = params.get("time");
  const pri = (params.get("priority") || "").toLowerCase();
  const tags = clean(params.get("tags"), 300)
    .split(",")
    .map((t) => t.trim().replace(/^#/, ""))
    .filter(Boolean)
    .slice(0, 10);
  return {
    type: "add",
    title,
    due: validDate(params.get("due")),
    time: time && /^([01]\d|2[0-3]):[0-5]\d$/.test(time) ? time : undefined,
    priority: (PRI as readonly string[]).includes(pri) ? (pri as "low" | "medium" | "high" | "urgent") : undefined,
    tags,
  };
}
