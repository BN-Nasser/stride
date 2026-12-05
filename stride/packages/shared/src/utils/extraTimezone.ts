/**
 * Extra time zone columns for the calendar timeline. For one calendar day in the base zone, gives the hour
 * labels of up to two more zones next to it, with a day offset when the other zone is on another date.
 * Uses Intl only (through floatingTime), local, no network. DST days work because every hour is converted as an instant.
 */
import { instantToWall, isValidWallTime } from "./floatingTime";

/** Wall time to instant, refined twice so a day that crosses a DST change still lands on the right offset (a single step can be an hour off after the change). */
function wallToInstantExact(date: string, time: string, zone: string): number {
  const target = Date.parse(`${date}T${time}:00Z`);
  let inst = target;
  for (let i = 0; i < 3; i++) {
    const w = instantToWall(inst, zone);
    inst += target - Date.parse(`${w.date}T${w.time}:00Z`);
  }
  return inst;
}

export const MAX_EXTRA_ZONES = 2;

export function isValidZone(z: unknown): z is string {
  if (typeof z !== "string" || !z || z.length > 64) return false;
  try { new Intl.DateTimeFormat("en-US", { timeZone: z }); return true; } catch { return false; }
}

/** Keep valid, unique zones that differ from the base, at most MAX_EXTRA_ZONES, in the given order. */
export function normalizeExtraZones(raw: unknown, baseZone: string): string[] {
  const out: string[] = [];
  if (Array.isArray(raw)) for (const z of raw) if (isValidZone(z) && z !== baseZone && !out.includes(z)) out.push(z);
  return out.slice(0, MAX_EXTRA_ZONES);
}

export interface ZoneHour { time: string; dayOffset: -1 | 0 | 1 | number }
export interface ZoneColumn { zone: string; hours: ZoneHour[] }

const dayDiff = (a: string, b: string): number => Math.round((Date.parse(`${a}T00:00:00Z`) - Date.parse(`${b}T00:00:00Z`)) / 86400000);

/** hours: the base-zone hours to label (default 0..23). Times that do not exist in the base zone (spring forward) are skipped. */
export function extraZoneColumns(day: string, baseZone: string, zones: string[], hours: number[] = Array.from({ length: 24 }, (_, i) => i)): ZoneColumn[] {
  const keep = normalizeExtraZones(zones, baseZone);
  return keep.map((zone) => {
    const hs: ZoneHour[] = [];
    for (const h of hours) {
      if (!Number.isInteger(h) || h < 0 || h > 23) continue;
      const wall = `${String(h).padStart(2, "0")}:00`;
      if (!isValidWallTime(wall)) continue;
      const inst = wallToInstantExact(day, wall, baseZone);
      const back = instantToWall(inst, baseZone);
      if (back.date !== day || back.time !== wall) continue; // this hour does not exist in the base zone that day
      const w = instantToWall(inst, zone);
      hs.push({ time: w.time, dayOffset: dayDiff(w.date, day) });
    }
    return { zone, hours: hs };
  });
}

/** Short offset label such as "+02:00 (3h ahead)" is a UI matter; this returns the offset in minutes at a base-zone moment. */
export function zoneOffsetMinutes(zone: string, instantMs: number): number {
  const w = instantToWall(instantMs, zone);
  return Math.round((Date.parse(`${w.date}T${w.time}:00Z`) - Math.floor(instantMs / 60000) * 60000) / 60000);
}
