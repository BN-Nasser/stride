/**
 * Debounced note saving that cannot lose or misplace an edit. A draft belongs to the owner (Firebase uid, or null when
 * nobody is signed in) that was current when the user typed it, and to one note id. It is only ever written, shown or
 * restored while that same owner is current, so an edit never lands in another account's data. Drafts of other owners
 * are kept (not dropped) and come back as an explicit "restored" hold when their owner returns, because the stored note
 * may have changed meanwhile. A failed write also keeps the draft. Pure logic with injected timers, runs in node tests.
 *
 * What this cannot know: whether `save` is durable. `save` is the store's updateNote, an in-memory change; the
 * component gets no persistence acknowledgement.
 * Owner null is not proof of a deliberate guest workspace: it is also the value before auth resolves. A draft typed
 * under null is only written while the owner is still null, and is held (never written) once a uid appears.
 */
export type NoteSaveStatus = "pending" | "saved" | "error";
export type DraftHold = "error" | "restored";

export type NoteDraftSaverOptions = {
  /** Writes html for a note. May throw. */
  save: (id: string, html: string) => void;
  /** True while the note still exists in the current store. */
  exists: (id: string) => boolean;
  /** The current owner: uid, or null when nobody is signed in. */
  owner: () => string | null;
  onStatus: (id: string, status: NoteSaveStatus) => void;
  /** Where drafts live. Pass a module-level map to keep drafts after the editor unmounts. */
  store?: Map<string, NoteDraft>;
  delayMs?: number;
  setTimer?: (fn: () => void, ms: number) => unknown;
  clearTimer?: (handle: unknown) => void;
};

export type NoteDraft = { id: string; owner: string | null; html: string; hold: DraftHold | null };

const keyOf = (owner: string | null, id: string) => `${owner === null ? "~" : "u:" + owner}\u0000${id}`;

/** Drafts kept for the whole page session, shared by editor instances. */
export const sharedNoteDrafts = new Map<string, NoteDraft>();

export class NoteDraftSaver {
  private o: NoteDraftSaverOptions;
  private drafts: Map<string, NoteDraft>;
  private timer: unknown = null;
  constructor(o: NoteDraftSaverOptions) {
    this.o = o;
    this.drafts = o.store ?? new Map();
  }

  edit(id: string, html: string): void {
    const owner = this.o.owner();
    this.drafts.set(keyOf(owner, id), { id, owner, html, hold: null });
    this.o.onStatus(id, "pending");
    this.schedule();
  }

  /** Writes every unheld draft of the current owner. Drafts of other owners are left alone. */
  flush(): void {
    this.stopTimer();
    for (const d of Array.from(this.drafts.values())) if (this.isCurrent(d) && d.hold === null) this.commit(d);
  }

  /** The owner changed (or came back): the current owner's retained drafts wait for an explicit retry or discard. */
  adoptOwner(): void {
    this.stopTimer();
    for (const d of Array.from(this.drafts.values())) {
      if (this.isCurrent(d) && d.hold === null) {
        d.hold = "restored";
        this.o.onStatus(d.id, "error");
      }
    }
  }

  retry(id: string): void {
    const d = this.mine(id);
    if (!d) return;
    d.hold = null;
    this.commit(d);
  }

  discard(id: string): void {
    this.drafts.delete(keyOf(this.o.owner(), id));
  }

  /** Unsaved text for a note under the current owner, or undefined. Never returns another owner's draft. */
  draft(id: string): string | undefined {
    return this.mine(id)?.html;
  }
  holdReason(id: string): DraftHold | null {
    return this.mine(id)?.hold ?? null;
  }

  private mine(id: string): NoteDraft | undefined {
    return this.drafts.get(keyOf(this.o.owner(), id));
  }
  private isCurrent(d: NoteDraft): boolean {
    return d.owner === this.o.owner();
  }

  private commit(d: NoteDraft): void {
    if (!this.o.exists(d.id)) {
      this.drafts.delete(keyOf(d.owner, d.id));
      return;
    }
    try {
      this.o.save(d.id, d.html);
    } catch {
      d.hold = "error";
      this.o.onStatus(d.id, "error");
      return;
    }
    this.drafts.delete(keyOf(d.owner, d.id));
    this.o.onStatus(d.id, "saved");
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

/** Whether a store value for the open note may replace the editor text. Unsaved or held local text always wins. */
export function shouldAdoptStoreHtml(args: { hasUnsavedDraft: boolean; draftHtml: string; storeHtml: string }): boolean {
  return !args.hasUnsavedDraft && args.storeHtml !== args.draftHtml;
}
