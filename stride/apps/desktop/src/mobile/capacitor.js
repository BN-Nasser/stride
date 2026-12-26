// Native-shell detection for the Capacitor (Android) build.
//
// The same renderer runs on desktop (Electron), in the browser, and inside
// the Android WebView. This module only *marks* the document when it is
// running natively so `mobile.css` can apply safe-area insets and
// touch-first rules. It changes nothing on desktop or web.
import { Capacitor } from "@capacitor/core";

export const isNative = (() => {
  try {
    return Capacitor.isNativePlatform();
  } catch {
    return false;
  }
})();

export function initNativeShell() {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  if (isNative) {
    root.classList.add("stride-native");
    root.classList.add(`stride-native-${Capacitor.getPlatform()}`);
  }
  // Small screens get the mobile layout in the browser too (same rules the
  // Android shell uses); the class lets CSS target it without repeating
  // media queries everywhere. Kept in sync on resize/orientation change.
  const mq = window.matchMedia("(max-width: 900px)");
  const apply = () => root.classList.toggle("stride-mobile", mq.matches || isNative);
  apply();
  if (typeof mq.addEventListener === "function") mq.addEventListener("change", apply);
}
