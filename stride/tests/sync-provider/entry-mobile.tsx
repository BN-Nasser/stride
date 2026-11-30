import React from "react";
import { createRoot } from "react-dom/client";
import { StrideProvider } from "../../apps/mobile/providers/StrideProvider";
import { useStrideStore } from "../../packages/shared/src/index";
import { useSyncUi } from "../../apps/mobile/lib/sync-ui";
(window as any).__w = {
  mount() { const d = document.createElement("div"); document.body.appendChild(d); createRoot(d).render(<StrideProvider><span id="x">ok</span></StrideProvider>); },
  store: useStrideStore,
  ui: useSyncUi,
};
