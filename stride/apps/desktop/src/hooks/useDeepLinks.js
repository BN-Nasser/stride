// I05: renderer intake for stride:// links (registered OS-side in main.cjs).
// Links are untrusted input from other apps: parseDeepLink validates, and the
// allowlist below is the ONLY handling — navigate (open) or prefill the palette
// (add/search). Nothing saves and nothing destructive runs from a link.
import { useEffect } from "react";
import { parseDeepLink } from "@stride/shared";

/** Where an open-link kind navigates. Navigation only. */
const OPEN_TAB = { task: "tasks", note: "notes", course: "tasks", journal: "calendar" };

/** Render a parsed add-link back into quick-add syntax so the palette's parser re-reads it. */
export function addLinkToSeedText(link) {
  const bits = [link.title];
  if (link.due) bits.push(link.due);
  if (link.time) bits.push(link.time);
  if (link.priority) bits.push("!" + link.priority);
  for (const tg of link.tags || []) bits.push("#" + tg);
  return bits.join(" ");
}

export function useDeepLinks({ setTab, openPaletteWith }) {
  useEffect(() => {
    const bridge = window.strideDeepLinks;
    if (!bridge) return undefined; // web / browser: no protocol bridge
    const handle = (url) => {
      let dl = null;
      try { dl = parseDeepLink(String(url || "")); } catch { dl = null; }
      if (!dl) return;
      if (dl.type === "open") {
        const tab = OPEN_TAB[dl.link.kind];
        if (tab) setTab(tab);
      } else if (dl.type === "search") {
        openPaletteWith(dl.q);
      } else if (dl.type === "add") {
        openPaletteWith(addLinkToSeedText(dl));
      }
    };
    let off = () => {};
    if (bridge.onLink) off = bridge.onLink(handle);
    // lane C contract: getPending returns ONE queued link per call (first call also
    // marks the renderer ready); drain until null, then live events flow via onLink.
    (async () => {
      try {
        for (let i = 0; i < 10; i++) {
          const u = await bridge.getPending?.();
          if (!u) break;
          handle(u);
        }
      } catch { /* bridge gone */ }
    })();
    return off;
  }, [setTab, openPaletteWith]);
}
