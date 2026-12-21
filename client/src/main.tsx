import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";
import { initAnalyticsTracking } from "./lib/analyticsTracker";
import { applyAdSenseScripts, getAdSenseConfigClient } from "./lib/adsenseService";
import { initNativeAndroid, isNativeApp } from "./lib/nativeAndroid";

// Initialize native Android features (StatusBar, SplashScreen, Hardware Back Button, Auto-Sync, AdMob/UMP)
initNativeAndroid();

// Register PWA service worker on web only (Capacitor bundles assets natively inside the APK/AAB)
if (typeof window !== "undefined" && "serviceWorker" in navigator && !isNativeApp()) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {});
  });
}

// Initialize analytics heartbeat and AdSense scripts (web only; native Android uses Google AdMob)
initAnalyticsTracking();
if (!isNativeApp()) {
  applyAdSenseScripts(getAdSenseConfigClient());
}

createRoot(document.getElementById("root")!).render(<App />);
