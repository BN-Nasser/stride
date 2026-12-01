/** F05: custom focus timer presets. Pure validation/normalize; storage decision on the line. */

export interface FocusTimerPreset { id: string; name: string; focusMinutes: number; breakMinutes: number; cycles: number }

export function normalizeFocusTimerPreset(v: unknown): FocusTimerPreset | null {
  const o = (v && typeof v === 'object' ? v : null) as Record<string, unknown> | null;
  if (!o) return null;
  const clamp = (n: unknown, lo: number, hi: number) => (typeof n === 'number' && Number.isFinite(n) ? Math.min(hi, Math.max(lo, Math.round(n))) : null);
  const focus = clamp(o.focusMinutes, 1, 240), brk = clamp(o.breakMinutes, 0, 60), cyc = clamp(o.cycles, 1, 12);
  if (focus == null || brk == null || cyc == null) return null;
  const name = typeof o.name === 'string' && o.name.trim() ? o.name.trim().slice(0, 40) : `${focus}/${brk}`;
  return { id: typeof o.id === 'string' && o.id ? o.id : name.toLowerCase().replace(/\s+/g, '-'), name, focusMinutes: focus, breakMinutes: brk, cycles: cyc };
}

export const DEFAULT_FOCUS_PRESETS: FocusTimerPreset[] = [
  { id: 'classic', name: '25/5', focusMinutes: 25, breakMinutes: 5, cycles: 4 },
  { id: 'long', name: '50/10', focusMinutes: 50, breakMinutes: 10, cycles: 2 },
];
export function totalCycleMinutes(p: FocusTimerPreset): number { return p.cycles * p.focusMinutes + Math.max(0, p.cycles - 1) * p.breakMinutes; }
