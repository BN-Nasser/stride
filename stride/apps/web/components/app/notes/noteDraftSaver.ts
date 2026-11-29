/**
 * Debounced note saving that cannot lose or misplace an edit. Each draft keeps the note id and the sync scope it was
 * typed under, so a flush after the user switched notes (or signed out) still targets the original note, never the newly
 * selected one, and never writes into another scope. A failed save keeps the draft and is retried only on request.
 * Pure logic with injected timers so it runs in node tests.
 */
export type NoteSaveStatus = "pending" | "saved" | "error";

export type NoteDraftSaverOptions = {
  /** Writes html for a note. May throw. */
  save: (id: string, html: string) => void;
  /** True while the note still exists in the current store (a deleted note or another account's store drops the draft). */
  exists: (id: string) => boolean;
  /** Identifies the current account or session (for example signed-in or not). A draft only saves under the scope it started in. */
  scope: () => string;
  onStatus: (id: string, status: NoteSaveStatus) => void;
  delayMs?: number;
  setTimer?: (fn: () => void, ms: number) => unknown;
  clearTimer?: (handle: unknown) => void;
};

type Draft = { html: string; scope: string };

export class NoteDraftSaver {
  private drafts = new Map<string, Draft>();
  private failed = new Set<string>();
  private timer: unknown = null;
  private o: NoteDraftSaverOptions;
  constructor(o: NoteDraftSaverOptions) {
    this.o = o;
  }

  edit(id: string, html: string): void {
    const prev = this.drafts.get(id);
    this.drafts.set(id, { html, scope: prev?.scope ?? this.o.scope() });
    this.failed.delete(id);
    this.o.onStatus(id, "pending");
    this.schedule();
  }

  /** Saves every draft that has not already failed. Safe to call on note switch and unmount. */
  flush(): void {
    this.stopTimer();
    for (const id of [...this.drafts.keys()]) if (!this.failed.has(id)) this.commit(id);
  }

  /** The user asked to try again: the draft adopts the current scope and is written. */
  retry(id: string): void {
    const d = this.drafts.get(id);
    if (!d) return;
    d.scope = this.o.scope();
    this.failed.delete(id);
    this.commit(id);
  }

  discard(id: string): void {
    this.drafts.delete(id);
    this.failed.delete(id);
  }

  /** Unsaved text for a note (pending or failed), or undefined. */
  draft(id: string): string | undefined {
    return this.drafts.get(id)?.html;
  }
  hasFailed(id: string): boolean {
    return this.failed.has(id);
  }

  private commit(id: string): void {
    const d = this.drafts.get(id);
    if (!d) return;
    if (!this.o.exists(id)) {
      this.discard(id);
      return;
    }
    if (d.scope !== this.o.scope()) {
      this.failed.add(id);
      this.o.onStatus(id, "error");
      return;
    }
    try {
      this.o.save(id, d.html);
    } catch {
      this.failed.add(id);
      this.o.onStatus(id, "error");
      return;
    }
    this.drafts.delete(id);
    this.o.onStatus(id, "saved");
  }

  private schedule(): void {
    this.stopTimer();
    const set = this.o.setTimer ?? ((fn, ms) => setTimeout(fn, ms));
    this.timer = set(() => {
      this.timer = null;
      this.flush();
    }, this.o.delayMs ?? 450);
  }

  private stopTimer(): void {
    if (this.timer === null) return;
    (this.o.clearTimer ?? ((h) => clearTimeout(h as ReturnType<typeof setTimeout>)))(this.timer);
    this.timer = null;
  }
}

/** Whether a store value for the open note may replace the editor text. Unsaved or failed local text always wins. */
export function shouldAdoptStoreHtml(args: { hasUnsavedDraft: boolean; draftHtml: string; storeHtml: string }): boolean {
  return !args.hasUnsavedDraft && args.storeHtml !== args.draftHtml;
}
