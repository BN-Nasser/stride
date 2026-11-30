import React from "react";
import { createRoot } from "react-dom/client";
import { StrideProvider } from "../../apps/web/providers/stride-provider";
import { useStrideStore } from "../../packages/shared/src/index";
import { useSyncUi } from "../../apps/web/lib/sync-ui";
(window as any).__w = {
  mount() { const d = document.createElement("div"); document.body.appendChild(d); createRoot(d).render(<StrideProvider><span id="x">ok</span></StrideProvider>); },
  store: useStrideStore,
  ui: useSyncUi,
};
