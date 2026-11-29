/**
 * Sessions have no id in the stored schema (CourseSession in shared types: name, subs, subtasks, collapsed), and course
 * progress is a list of session indices, so index is the only identity in storage. The UI still needs a stable React
 * key so a panel's local state (rename, draft, parent pick) follows the same session when others are added or removed.
 * These helpers derive keys by matching each session's content signature between two snapshots. Nothing is stored.
 *
 * Handled: delete or insert anywhere, reorder of sessions with distinct content, edit of one session in place
 * (same count, keeps its key). Not handled, so it falls back to fresh keys for the unmatched part: a delete combined
 * with an edit in the same sync, and identical duplicate sessions (the first identical one is matched first).
 */
export type SessionLike = { name?: string; subs?: unknown; subtasks?: unknown };

export function sessionSignature(s: SessionLike): string {
  return JSON.stringify([s?.name ?? "", s?.subs ?? null, s?.subtasks ?? null]);
}

export type KeyState = { keys: string[]; sigs: string[]; counter: number };

export function initKeys(sigs: string[], counter = 0): KeyState {
  return { keys: sigs.map((_, i) => `s${counter + i}`), sigs: [...sigs], counter: counter + sigs.length };
}

/** Greedy in-order match of `next` signatures to `prev` indices; null when `next` is not a subsequence of `prev` (or the reverse). */
function subsequenceMatch(short: string[], long: string[]): number[] | null {
  const idx: number[] = [];
  let j = 0;
  for (let i = 0; i < long.length && j < short.length; i++) {
    if (long[i] === short[j]) {
      idx.push(i);
      j++;
    }
  }
  return j === short.length ? idx : null;
}

export function reconcileKeys(prev: KeyState, nextSigs: string[]): KeyState {
  const same = prev.sigs.length === nextSigs.length && prev.sigs.every((s, i) => s === nextSigs[i]);
  if (same) return prev;
  const n = nextSigs.length;
  const p = prev.sigs.length;
  let counter = prev.counter;
  let keys: string[];
  if (n < p) {
    const m = subsequenceMatch(nextSigs, prev.sigs);
    if (m) keys = m.map((i) => prev.keys[i]);
    else {
      keys = nextSigs.map(() => `s${counter++}`);
    }
  } else if (n > p) {
    const m = subsequenceMatch(prev.sigs, nextSigs);
    if (m) {
      keys = new Array<string>(n);
      m.forEach((nextIndex, prevIndex) => (keys[nextIndex] = prev.keys[prevIndex]));
      for (let i = 0; i < n; i++) if (!keys[i]) keys[i] = `s${counter++}`;
    } else {
      keys = nextSigs.map(() => `s${counter++}`);
    }
  } else {
    // Same count, contents differ: a pure reorder of distinct sessions moves keys with them, otherwise it is an in-place edit.
    const used = new Set<number>();
    const perm = nextSigs.map((s) => {
      const at = prev.sigs.findIndex((q, i) => q === s && !used.has(i));
      if (at >= 0) used.add(at);
      return at;
    });
    const isPermutation = perm.every((x) => x >= 0) && new Set(prev.sigs).size === p;
    keys = isPermutation ? perm.map((i) => prev.keys[i]) : [...prev.keys];
  }
  return { keys, sigs: [...nextSigs], counter };
}
