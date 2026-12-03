import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";
import { initAnalyticsTracking } from "./lib/analyticsTracker";
import { applyAdSenseScripts, getAdSenseConfigClient } from "./lib/adsenseService";

// Register PWA service worker for offline pharmacy caching & home screen installation
if (typeof window !== "undefined" && "serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {});
  });
}

// Initialize analytics heartbeat and AdSense scripts
initAnalyticsTracking();
applyAdSenseScripts(getAdSenseConfigClient());

createRoot(document.getElementById("root")!).render(<App />);
