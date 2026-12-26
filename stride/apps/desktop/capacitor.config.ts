import type { CapacitorConfig } from "@capacitor/cli";

/**
 * Stride for Android (Capacitor).
 *
 * The mobile app is the exact same renderer as the desktop app: the Vite
 * build in `dist/` is wrapped in a native Android shell. Every desktop
 * feature is therefore present on mobile; only the layout adapts
 * (see `src/mobile/mobile.css` — thumb bottom navigation, single-column
 * Today with stats below, FAB above the bar, bottom sheets).
 *
 * Build / sync / open:
 *   npm run mobile:build    # vite build only
 *   npm run mobile:sync     # vite build + cap sync android
 *   npm run mobile:android  # open the Android project in Android Studio
 */
const config: CapacitorConfig = {
  appId: "com.monasser.stride",
  appName: "Stride",
  webDir: "dist",
  // Matches the app's dark background so there is no white flash on launch.
  backgroundColor: "#080b14",
  server: {
    // Serve the bundled renderer from https://localhost inside the WebView.
    // Firebase Auth / Firestore expect a secure-context origin.
    androidScheme: "https",
  },
  android: {
    allowMixedContent: false,
    // Keep the WebView from resizing/zooming the layout on focus; the
    // mobile layout handles the on-screen keyboard with dvh units.
    captureInput: true,
    webContentsDebuggingEnabled: false,
  },
};

export default config;
