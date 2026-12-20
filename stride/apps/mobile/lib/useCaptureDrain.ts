import { useEffect, useRef } from "react";
import { NativeModules } from "react-native";
import { useNotesStore, useStrideStore } from "@stride/shared";

type NativeCapture = {
  pending?: () => Promise<string>;
  ack?: (id: string) => Promise<boolean>;
};

const Native = NativeModules.StrideCapture as NativeCapture | undefined;

const ENTITIES: Record<string, string> = {
  "&amp;": "&",
  "&lt;": "<",
  "&gt;": ">",
  "&quot;": '"',
  "&#39;": "'",
  "&nbsp;": " ",
};

function htmlToPlain(html: string): string {
  return html
    .replace(/<\s*br\s*\/?>/gi, "\n")
    .replace(/<\s*\/\s*p\s*>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&[a-z#0-9]+;/gi, (m) => ENTITIES[m.toLowerCase()] ?? m)
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function titleOf(text: string): string {
  const first = text.split("\n").map((s) => s.trim()).find(Boolean) ?? "";
  return first.length > 60 ? first.slice(0, 59).trimEnd() + "…" : first;
}

/**
 * Applies entries that the native share target (CaptureShareActivity) queued while the app was closed or in the
 * background. At-least-once delivery: each entry carries its own id, the note id is derived from it, so a replay
 * finds the note already there and only re-acks. Nothing leaves the device until the normal sync runs.
 */
export function useCaptureDrain() {
  const { createNote } = useNotesStore();
  const running = useRef(false);

  useEffect(() => {
    if (!Native?.pending || !Native?.ack) return;
    let cancelled = false;

    const drain = async () => {
      if (running.current) return;
      running.current = true;
      try {
        const raw = await Native.pending!();
        let entries: any[] = [];
        try {
          entries = JSON.parse(raw ?? "[]");
        } catch {
          return;
        }
        if (!Array.isArray(entries) || entries.length === 0) return;
        for (const e of entries) {
          if (cancelled) return;
          const id = String(e?.id ?? "");
          const html = String(e?.html ?? "");
          if (!id) continue;
          if (!html.trim()) {
            try {
              await Native.ack!(id);
            } catch {}
            continue;
          }
          const noteId = "cap_" + id;
          const text = htmlToPlain(html);
          const existing = (useStrideStore.getState().notes ?? []) as any[];
          if (!existing.some((n) => n?.id === noteId)) {
            const now = Date.now();
            createNote({
              id: noteId,
              title: titleOf(text) || "Shared note",
              html,
              body: text,
              folderId: "notes_root",
              createdAt: Number(e?.createdAt) || now,
              updatedAt: now,
            });
          }
          try {
            await Native.ack!(id);
          } catch {}
        }
      } catch {
        // leave the queue in place; the next launch tries again
      } finally {
        running.current = false;
      }
    };

    void drain();
    return () => {
      cancelled = true;
    };
  }, [createNote]);
}
