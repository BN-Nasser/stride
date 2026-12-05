// Stage 7b Batch 1 (Y01/Y02): pure stats helpers for StatsView. No storage,
// no network; everything derives from the props StatsView already receives.

import { habitValueDone } from "@stride/shared";

// habHist in this app is day-first: { "2027-01-10": { h1: true } }.
// Returns every day key where at least one habit was checked, for the shared
// longestStreakFromDates.
// habitTargets (optional, id -> target) lets a measured amount below its target not count; the rule is the
// shared habitValueDone (non-numbers keep reading by truthiness, exactly as before).
export function habitDoneDaysAll(habHist, habitTargets) {
  const out = [];
  for (const [day, v] of Object.entries(habHist || {})) {
    if (v && typeof v === "object" && Object.entries(v).some(([id, x]) => habitValueDone(x, habitTargets?.[id]))) out.push(day);
  }
  return out;
}

// Y02 year grid: weeks x 7 cells ending at endDayKey, each week starting
// Saturday (the Stride week start). focusByDaySec maps day key -> seconds.
// Oldest week first; each cell is { day, secs }.
export function focusYearGrid(focusByDaySec, endDayKey, weeks = 26) {
  const [y, m, d] = String(endDayKey).split("-").map(Number);
  const end = new Date(Date.UTC(y, m - 1, d));
  if (Number.isNaN(end.getTime()) || weeks < 1) return [];
  // JS getUTCDay: 0=Sun..6=Sat. Days since the Saturday on or before end.
  const sinceSaturday = (end.getUTCDay() + 1) % 7;
  const start = new Date(end);
  start.setUTCDate(start.getUTCDate() - sinceSaturday - (weeks - 1) * 7);
  const key = (dt) =>
    `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, "0")}-${String(dt.getUTCDate()).padStart(2, "0")}`;
  const out = [];
  const cur = new Date(start);
  for (let w = 0; w < weeks; w += 1) {
    const week = [];
    for (let i = 0; i < 7; i += 1) {
      const k = key(cur);
      week.push({ day: k, secs: Math.max(0, Number(focusByDaySec?.[k]) || 0) });
      cur.setUTCDate(cur.getUTCDate() + 1);
    }
    out.push(week);
  }
  return out;
}
