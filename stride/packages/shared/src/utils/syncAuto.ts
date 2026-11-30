/** S01/S02: cloud layer switch + automatic sync scheduler. Pure logic; the host executes cycles and stores the two device-local keys.
 *  Device copy is always the working copy: this module never deletes anything and never blocks local saves.
 *  Both keys are device-local: NOT synced, NOT in extras, NOT in selective sync, NOT in backups. */

export const CLOUD_SYNC_KEY = 'stride_cloud_sync_v1';
export const AUTO_SYNC_KEY = 'stride_auto_sync_v1';

/** S02: cloud layer on or off. Off means zero cloud calls and nothing is deleted. New accounts start off. */
export type CloudSyncChoice = { cloud: 'on' | 'off' };
export const DEFAULT_CLOUD_SYNC: CloudSyncChoice = { cloud: 'off' };
export function normalizeCloudSync(v: unknown): CloudSyncChoice {
  const o = (v && typeof v === 'object' ? v : {}) as Record<string, unknown>;
  return { cloud: o.cloud === 'on' ? 'on' : 'off' };
}
export function parseCloudSync(raw: string | null | undefined): CloudSyncChoice {
  try { return normalizeCloudSync(raw ? JSON.parse(raw) : null); } catch { return { ...DEFAULT_CLOUD_SYNC }; }
}
export const serializeCloudSync = (c: CloudSyncChoice): string => JSON.stringify(normalizeCloudSync(c));
/** Turning the cloud layer off never produces a data operation. Explicit guard so callers cannot "clean up" cloud data here. */
export function cloudOffActions(): string[] { return []; }

/** S01: automatic sync configuration. Off by default until the real-host sync gate closes. */
export interface AutoSyncConfig { enabled: boolean; debounceMs: number; maxRetries: number; baseRetryMs: number; maxRetryMs: number }
export const DEFAULT_AUTO_SYNC: AutoSyncConfig = { enabled: false, debounceMs: 3000, maxRetries: 5, baseRetryMs: 5000, maxRetryMs: 300000 };
export function normalizeAutoSync(v: unknown): AutoSyncConfig {
  const o = (v && typeof v === 'object' ? v : {}) as Record<string, unknown>;
  const clamp = (n: unknown, lo: number, hi: number, dflt: number) => (typeof n === 'number' && Number.isFinite(n) ? Math.min(hi, Math.max(lo, Math.round(n))) : dflt);
  return {
    enabled: o.enabled === true,
    debounceMs: clamp(o.debounceMs, 500, 60000, DEFAULT_AUTO_SYNC.debounceMs),
    maxRetries: clamp(o.maxRetries, 0, 20, DEFAULT_AUTO_SYNC.maxRetries),
    baseRetryMs: clamp(o.baseRetryMs, 1000, 600000, DEFAULT_AUTO_SYNC.baseRetryMs),
    maxRetryMs: clamp(o.maxRetryMs, 5000, 3600000, DEFAULT_AUTO_SYNC.maxRetryMs),
  };
}
export function parseAutoSync(raw: string | null | undefined): AutoSyncConfig {
  try { return normalizeAutoSync(raw ? JSON.parse(raw) : null); } catch { return { ...DEFAULT_AUTO_SYNC }; }
}
export const serializeAutoSync = (c: AutoSyncConfig): string => JSON.stringify(normalizeAutoSync(c));

/** Scheduler state machine. The host calls step() on events and runs a sync cycle when the result is { run: true }. */
export type AutoSyncEvent =
  | 'edit' | 'startup' | 'focus' | 'online'
  | 'cycleOk' | 'cycleFail'
  | 'gateOpen' | 'gateClosed'
  | 'cloudOn' | 'cloudOff';
export type AutoSyncState =
  | { kind: 'off' }                    // cloud layer off: never runs
  | { kind: 'disabled' }               // auto sync disabled by config: only explicit Sync now (host-side)
  | { kind: 'gated' }                  // a gate, conflict or pending owner marker is open
  | { kind: 'idle' }
  | { kind: 'scheduled'; at: number }  // debounce window open
  | { kind: 'retry'; attempt: number; at: number }
  | { kind: 'failed' };                // retry cap reached; waits for user action or a new edit

export type AutoSyncStep = { state: AutoSyncState; runAt: number | null };

export function initialAutoSyncState(cloud: CloudSyncChoice, cfg: AutoSyncConfig): AutoSyncState {
  if (cloud.cloud === 'off') return { kind: 'off' };
  return cfg.enabled ? { kind: 'idle' } : { kind: 'disabled' };
}

export function retryDelay(cfg: AutoSyncConfig, attempt: number): number {
  return Math.min(cfg.maxRetryMs, cfg.baseRetryMs * 2 ** Math.max(0, attempt - 1));
}

export function stepAutoSync(state: AutoSyncState, ev: AutoSyncEvent, cfg: AutoSyncConfig, now: number): AutoSyncStep {
  const off = (): AutoSyncStep => ({ state: { kind: 'off' }, runAt: null });
  if (ev === 'cloudOff') return off();
  if (state.kind === 'off') return ev === 'cloudOn' ? { state: cfg.enabled ? { kind: 'idle' } : { kind: 'disabled' }, runAt: null } : { state, runAt: null };
  if (ev === 'cloudOn') return { state: cfg.enabled ? { kind: 'idle' } : { kind: 'disabled' }, runAt: null };
  if (!cfg.enabled) return { state: { kind: 'disabled' }, runAt: null };
  if (ev === 'gateOpen') return { state: { kind: 'gated' }, runAt: null };
  if (state.kind === 'gated') return ev === 'gateClosed' ? { state: { kind: 'idle' }, runAt: null } : { state, runAt: null };
  if (ev === 'gateClosed') return { state, runAt: null };
  const schedule = (): AutoSyncStep => ({ state: { kind: 'scheduled', at: now + cfg.debounceMs }, runAt: now + cfg.debounceMs });
  switch (ev) {
    case 'edit': return schedule(); // debounce: collapses bursts into one cycle
    case 'startup': case 'focus': case 'online':
      if (state.kind === 'retry') return { state, runAt: state.at };
      return schedule();
    case 'cycleOk': return { state: { kind: 'idle' }, runAt: null };
    case 'cycleFail': {
      const attempt = state.kind === 'retry' ? state.attempt + 1 : 1;
      if (attempt > cfg.maxRetries) return { state: { kind: 'failed' }, runAt: null };
      const at = now + retryDelay(cfg, attempt);
      return { state: { kind: 'retry', attempt, at }, runAt: at };
    }
    default: return { state, runAt: null };
  }
}

/** Status text for the S01 status chip (Arabic + English). */
export function autoSyncStatus(state: AutoSyncState, lang: 'ar' | 'en'): string {
  switch (state.kind) {
    case 'off': return lang === 'ar' ? 'المزامنة السحابية متوقفة' : 'Cloud sync is off';
    case 'disabled': return lang === 'ar' ? 'المزامنة التلقائية متوقفة' : 'Auto sync is off';
    case 'gated': return lang === 'ar' ? 'المزامنة متوقفة مؤقتاً' : 'Sync paused';
    case 'idle': return lang === 'ar' ? 'مُحدَّث' : 'Up to date';
    case 'scheduled': return lang === 'ar' ? 'سيُزامَن بعد قليل' : 'Syncing soon';
    case 'retry': return lang === 'ar' ? 'غير متصل، محفوظ على هذا الجهاز' : 'Offline, saved on this device';
    case 'failed': return lang === 'ar' ? 'لم تتم المزامنة، أعد المحاولة' : 'Not synced, try again';
  }
}
