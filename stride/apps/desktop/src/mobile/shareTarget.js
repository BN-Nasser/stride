// Android share target bridge. Native side: StrideSharePlugin.java +
// the .ShareTarget activity-alias (ACTION_SEND text/plain), so Stride
// appears in other apps' share sheets. On web/desktop every call is a
// safe no-op; a `stride-share-link` window event is also honoured so the
// flow can be exercised in a browser.
import { Capacitor, registerPlugin } from "@capacitor/core";

const StrideShare = (() => {
  try { return Capacitor.isNativePlatform() ? registerPlugin("StrideShare") : null; }
  catch { return null; }
})();

export async function getPendingShare() {
  if (!StrideShare) return "";
  try { const r = await StrideShare.getPendingShare(); return r?.text || ""; }
  catch { return ""; }
}
export async function clearPendingShare() {
  if (!StrideShare) return;
  try { await StrideShare.clearPendingShare(); } catch { /* ignore */ }
}
export async function setShareTargetEnabled(enabled) {
  if (!StrideShare) return;
  try { await StrideShare.setEnabled({ enabled: !!enabled }); } catch { /* ignore */ }
}
export function onShareReceived(cb) {
  const cleanups = [];
  if (StrideShare) {
    let handle;
    StrideShare.addListener("shareReceived", (r) => cb(r?.text || ""))
      .then((h) => { handle = h; }).catch(() => {});
    cleanups.push(() => { try { handle?.remove(); } catch { /* ignore */ } });
  }
  const onEvent = (e) => cb(e?.detail?.text || "");
  window.addEventListener("stride-share-link", onEvent);
  cleanups.push(() => window.removeEventListener("stride-share-link", onEvent));
  return () => cleanups.forEach((f) => f());
}
