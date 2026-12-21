import { Capacitor } from "@capacitor/core";
import { App as CapApp } from "@capacitor/app";
import { Browser } from "@capacitor/browser";
import { Geolocation } from "@capacitor/geolocation";
import { StatusBar, Style } from "@capacitor/status-bar";
import { SplashScreen } from "@capacitor/splash-screen";
import { MobileSyncClient, type MobileSyncState, type SyncModuleName } from "@shared/mobileSyncClient";

export const MOBILE_API_ORIGIN = (
  import.meta.env.VITE_API_BASE_URL || "https://nobetcieczane.life"
).replace(/\/+$/, "");

export const NATIVE_FALLBACK_VERSION = "1.2.0";

export interface NativeUpdateInfo {
  currentVersion: string;
  latestVersion: string;
  releaseNotes: string;
  updateUrl: string;
  isPlayStore: boolean;
}

let syncClientInstance: MobileSyncClient | null = null;
let latestUpdateInfo: NativeUpdateInfo | null = null;
const updateListeners = new Set<(info: NativeUpdateInfo | null) => void>();

/**
 * Returns true when running inside the Capacitor native Android/iOS wrapper.
 */
export function isNativeApp(): boolean {
  try {
    return Capacitor.isNativePlatform();
  } catch {
    return false;
  }
}

function compareSemver(a: string, b: string): number {
  const pa = String(a || "0").replace(/^v/i, "").split(".").map((n) => parseInt(n, 10) || 0);
  const pb = String(b || "0").replace(/^v/i, "").split(".").map((n) => parseInt(n, 10) || 0);
  const len = Math.max(pa.length, pb.length);
  for (let i = 0; i < len; i++) {
    const da = pa[i] || 0;
    const db = pb[i] || 0;
    if (da > db) return 1;
    if (da < db) return -1;
  }
  return 0;
}

function notifyUpdateListeners(info: NativeUpdateInfo | null) {
  latestUpdateInfo = info;
  updateListeners.forEach((cb) => {
    try {
      cb(info);
    } catch {
      // ignore
    }
  });
}

export function subscribeNativeUpdate(cb: (info: NativeUpdateInfo | null) => void): () => void {
  updateListeners.add(cb);
  if (latestUpdateInfo) {
    cb(latestUpdateInfo);
  }
  return () => {
    updateListeners.delete(cb);
  };
}

export async function openExternalUrl(url: string): Promise<void> {
  if (!url) return;
  if (isNativeApp()) {
    try {
      await Browser.open({ url });
      return;
    } catch {
      // fallback below
    }
  }
  window.open(url, "_blank", "noopener,noreferrer");
}

/**
 * Checks https://nobetcieczane.life/api/mobile/v1/downloads to see if a newer
 * Android app version has been published on Google Play or the portal.
 */
export async function checkNativeAppUpdate(): Promise<NativeUpdateInfo | null> {
  if (!isNativeApp()) return null;

  try {
    let currentVersion = NATIVE_FALLBACK_VERSION;
    try {
      const info = await CapApp.getInfo();
      if (info?.version) currentVersion = info.version;
    } catch {
      // keep fallback
    }

    const res = await fetch(`${MOBILE_API_ORIGIN}/api/mobile/v1/downloads`, {
      cache: "no-store",
      headers: {
        Accept: "application/json",
        "X-App-Platform": "android",
        "X-App-Version": currentVersion,
      },
    });
    if (!res.ok) return null;

    const json = await res.json();
    const data = json?.data;
    if (!json?.success || !data?.latestVersion) return null;

    if (compareSemver(data.latestVersion, currentVersion) > 0) {
      const playUrl = String(data.androidPlayUrl || "").trim();
      const apkUrl = String(data.directApkUrl || "").trim();
      const androidFile = Array.isArray(data.files)
        ? data.files.find((f: { platform?: string; downloadUrl?: string }) =>
            (f.platform === "android" || f.platform === "all") && f.downloadUrl
          )
        : null;
      const resolvedFileUrl = androidFile?.downloadUrl
        ? `${MOBILE_API_ORIGIN}${androidFile.downloadUrl}`
        : "";
      const updateUrl = playUrl || apkUrl || resolvedFileUrl || "https://nobetcieczane.life";

      const updateInfo: NativeUpdateInfo = {
        currentVersion,
        latestVersion: String(data.latestVersion),
        releaseNotes: String(data.releaseNotes || ""),
        updateUrl,
        isPlayStore: Boolean(playUrl),
      };
      notifyUpdateListeners(updateInfo);
      return updateInfo;
    }

    notifyUpdateListeners(null);
    return null;
  } catch {
    return null;
  }
}

/**
 * Starts the live website-to-Android auto-sync engine using MobileSyncClient
 * (/api/mobile/v1/version, /api/mobile/v1/sync, /api/mobile/v1/events SSE).
 */
export function startNativeWebsiteSync(): MobileSyncClient | null {
  if (!isNativeApp()) return null;
  if (syncClientInstance) return syncClientInstance;

  syncClientInstance = new MobileSyncClient({
    baseUrl: MOBILE_API_ORIGIN,
    platform: "android",
    appVersion: NATIVE_FALLBACK_VERSION,
    storage: {
      getItem: (key) => {
        try {
          return window.localStorage.getItem(key);
        } catch {
          return null;
        }
      },
      setItem: (key, value) => {
        try {
          window.localStorage.setItem(key, value);
        } catch {
          // ignore
        }
      },
    },
    onDataUpdated: (changedModules: SyncModuleName[], state: MobileSyncState) => {
      try {
        window.dispatchEvent(
          new CustomEvent("nobetci:mobile-sync-updated", {
            detail: { changedModules, contentVersion: state.contentVersion, dutyShiftKey: state.dutyShiftKey },
          })
        );
      } catch {
        // ignore
      }
    },
  });

  syncClientInstance.startAutoSync(5 * 60 * 1000);
  return syncClientInstance;
}

/**
 * Initializes native Android integrations required for Google Play quality & live website sync:
 * - Brand-colored status bar & safe-area class on documentElement
 * - Smooth splash screen dismissal
 * - Hardware back button navigation
 * - Automatic live website sync (/api/mobile/v1/version, /sync, /events SSE)
 * - App update check via /api/mobile/v1/downloads on launch & resume
 */
export function initNativeAndroid(): void {
  if (!isNativeApp()) return;

  try {
    document.documentElement.classList.add("native-android-app");
  } catch {
    // ignore
  }

  if (Capacitor.getPlatform() === "android") {
    StatusBar.setBackgroundColor({ color: "#d71920" }).catch(() => {});
    StatusBar.setStyle({ style: Style.Dark }).catch(() => {});
    StatusBar.setOverlaysWebView({ overlay: false }).catch(() => {});
  }

  // Hide splash screen once React has mounted
  window.requestAnimationFrame(() => {
    SplashScreen.hide({ fadeOutDuration: 200 }).catch(() => {});
  });

  // Start automatic website delta-sync + SSE live updates + downloads version check + AdMob/UMP
  const client = startNativeWebsiteSync();
  checkNativeAppUpdate().catch(() => {});
  import("./admobService")
    .then(({ initNativeAdMob }) => initNativeAdMob())
    .catch(() => {});

  // Re-sync immediately whenever the user returns to the Android app from background
  CapApp.addListener("appStateChange", ({ isActive }) => {
    if (isActive) {
      client?.checkAndSync().catch(() => {});
      checkNativeAppUpdate().catch(() => {});
    }
  }).catch(() => {});

  // Handle Android hardware / gesture back button gracefully across all 15 languages
  const ROOT_PATHS = new Set([
    "/",
    "/en",
    "/de",
    "/ar",
    "/ru",
    "/fr",
    "/fa",
    "/nl",
    "/pl",
    "/uk",
    "/ro",
    "/it",
    "/es",
    "/zh",
    "/ka",
  ]);
  CapApp.addListener("backButton", ({ canGoBack }) => {
    const path = window.location.pathname;
    const isRoot = ROOT_PATHS.has(path);
    if (!isRoot && (canGoBack || window.history.length > 1)) {
      window.history.back();
    } else {
      CapApp.exitApp();
    }
  }).catch(() => {});
}

/**
 * Requests foreground location permission natively on Android (runtime permission dialog)
 * and fetches the current GPS/network position.
 */
export async function getNativeLocation(): Promise<{ latitude: number; longitude: number } | null> {
  if (!isNativeApp()) return null;

  try {
    const perms = await Geolocation.checkPermissions();
    if (perms.location !== "granted" && perms.coarseLocation !== "granted") {
      const requested = await Geolocation.requestPermissions({
        permissions: ["location", "coarseLocation"],
      });
      if (requested.location !== "granted" && requested.coarseLocation !== "granted") {
        return null;
      }
    }

    const pos = await Geolocation.getCurrentPosition({
      enableHighAccuracy: false,
      timeout: 6000,
      maximumAge: 300000,
    });

    return {
      latitude: pos.coords.latitude,
      longitude: pos.coords.longitude,
    };
  } catch {
    return null;
  }
}
