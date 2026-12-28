import {
  AdMob,
  AdmobConsentStatus,
  BannerAdPluginEvents,
  BannerAdPosition,
  BannerAdSize,
  InterstitialAdPluginEvents,
  MaxAdContentRating,
  type AdMobBannerSize,
} from "@capacitor-community/admob";
import { MOBILE_API_ORIGIN, isNativeApp, recordNativeDiagnostic } from "./nativeAndroid";

/**
 * Official Google AdMob Android Test Unit IDs.
 * Used safely as fallback until production IDs are provided via remote /api/mobile/v1/ads or VITE_ADMOB_* env vars.
 */
export const GOOGLE_TEST_BANNER_ID = "ca-app-pub-3940256099942544/6300978111";
export const GOOGLE_TEST_INTERSTITIAL_ID = "ca-app-pub-3940256099942544/1033173712";

const RUNTIME_CACHE_KEY = "nobetci_admob_runtime_v1";
const INTERSTITIAL_TS_KEY = "nobetci_admob_last_interstitial_ts";
const MIN_INTERSTITIAL_COOLDOWN_SEC = 120;
const DEFAULT_INTERSTITIAL_COOLDOWN_SEC = 240;
const MIN_NAVIGATIONS_BEFORE_INTERSTITIAL = 3;

const ADMOB_UNIT_ID_REGEX = /^ca-app-pub-\d{10,20}\/\d{6,20}$/;

/**
 * Google Play Health & Safety best practice:
 * Never display ads on emergency hospital, first-aid, earthquake, legal, error, or admin routes.
 */
const AD_FREE_ROUTE_PREFIXES = [
  "/en-yakin-hastane",
  "/ilk-yardim",
  "/deprem",
  "/deprem-takibi",
  "/gizlilik-politikasi",
  "/privacy-policy",
  "/kullanim-kosullari",
  "/terms",
  "/cerez-politikasi",
  "/yonetim-kapisi-2026",
  "/admin",
  "/404",
];

const INTERSTITIAL_ELIGIBLE_PREFIXES = [
  "/blog",
  "/ilac-rehberi",
  "/saglik-araclari",
  "/turist-ilac-muadilleri-rehberi",
  "/sss",
];

export interface RuntimeAdMobConfig {
  enabled: boolean;
  androidBannerId: string;
  androidInterstitialId: string;
  interstitialEnabled: boolean;
  interstitialCooldownSec: number;
  testMode: boolean;
}

export interface RemoteAdMobPayload {
  enabled?: boolean;
  androidBannerId?: string;
  androidInterstitialId?: string;
  interstitialEnabled?: boolean;
  interstitialCooldownSec?: number;
  testMode?: boolean;
}

export interface InterstitialGateState {
  initialized: boolean;
  enabled: boolean;
  interstitialEnabled: boolean;
  interstitialReady: boolean;
  nonEmergencyNavCount: number;
  lastShownAtMs: number;
  cooldownSec: number;
}

export function normalizeAdMobUnitId(raw?: string): string {
  const s = String(raw || "").trim();
  return ADMOB_UNIT_ID_REGEX.test(s) ? s : "";
}

export function isAdFreeRoute(pathname: string): boolean {
  const clean = (pathname || "/").split("?")[0].toLowerCase().replace(/\/+$/, "") || "/";
  return AD_FREE_ROUTE_PREFIXES.some((prefix) => clean === prefix || clean.startsWith(`${prefix}/`));
}

export function isInterstitialEligibleRoute(pathname: string): boolean {
  const clean = (pathname || "/").split("?")[0].toLowerCase().replace(/\/+$/, "") || "/";
  if (isAdFreeRoute(clean)) return false;
  return INTERSTITIAL_ELIGIBLE_PREFIXES.some(
    (prefix) => clean === prefix || clean.startsWith(`${prefix}/`)
  );
}

/**
 * Pure config resolver:
 * Remote valid non-empty IDs -> build-time VITE_ADMOB_* env IDs -> official Google Test IDs.
 * Automatically forces testMode=true whenever the active banner ID is Google's test ID.
 */
export function resolveRuntimeAdMobConfig(
  remote?: RemoteAdMobPayload | null,
  buildEnv?: {
    bannerId?: string;
    interstitialId?: string;
    testMode?: string | boolean;
  }
): RuntimeAdMobConfig {
  const envBanner = normalizeAdMobUnitId(buildEnv?.bannerId);
  const envInterstitial = normalizeAdMobUnitId(buildEnv?.interstitialId);
  const envForceTest =
    typeof buildEnv?.testMode === "boolean"
      ? buildEnv.testMode
      : String(buildEnv?.testMode || "").toLowerCase() === "true";

  const remoteBanner = normalizeAdMobUnitId(remote?.androidBannerId);
  const remoteInterstitial = normalizeAdMobUnitId(remote?.androidInterstitialId);

  const androidBannerId = remoteBanner || envBanner || GOOGLE_TEST_BANNER_ID;
  const androidInterstitialId =
    remoteInterstitial || envInterstitial || GOOGLE_TEST_INTERSTITIAL_ID;

  const isTestBanner = androidBannerId === GOOGLE_TEST_BANNER_ID;
  const rawCooldown = Number(remote?.interstitialCooldownSec);
  const interstitialCooldownSec = Number.isFinite(rawCooldown)
    ? Math.max(MIN_INTERSTITIAL_COOLDOWN_SEC, Math.min(1800, Math.round(rawCooldown)))
    : DEFAULT_INTERSTITIAL_COOLDOWN_SEC;

  const requestedTestMode =
    remote?.testMode !== undefined ? Boolean(remote.testMode) : envForceTest;

  return {
    enabled: remote?.enabled !== undefined ? Boolean(remote.enabled) : true,
    androidBannerId,
    androidInterstitialId,
    interstitialEnabled: Boolean(remote?.interstitialEnabled),
    interstitialCooldownSec,
    testMode: isTestBanner ? true : requestedTestMode,
  };
}

/**
 * Pure policy gate for interstitial ads.
 * Never fires on launch, emergency/legal routes, or faster than the configured cooldown (>=120s).
 */
export function shouldTriggerInterstitial(
  state: InterstitialGateState,
  nowMs: number,
  pathname: string
): boolean {
  if (!state.initialized || !state.enabled || !state.interstitialEnabled) return false;
  if (!state.interstitialReady) return false;
  if (!isInterstitialEligibleRoute(pathname)) return false;
  if (state.nonEmergencyNavCount < MIN_NAVIGATIONS_BEFORE_INTERSTITIAL) return false;
  const cooldownMs =
    Math.max(MIN_INTERSTITIAL_COOLDOWN_SEC, state.cooldownSec || DEFAULT_INTERSTITIAL_COOLDOWN_SEC) *
    1000;
  if (state.lastShownAtMs > 0 && nowMs - state.lastShownAtMs < cooldownMs) return false;
  return true;
}

function readBuildEnv() {
  return {
    bannerId: String(import.meta.env.VITE_ADMOB_BANNER_ID || "").trim(),
    interstitialId: String(import.meta.env.VITE_ADMOB_INTERSTITIAL_ID || "").trim(),
    testMode: String(import.meta.env.VITE_ADMOB_TEST_MODE || "").trim(),
  };
}

function readCachedRemoteConfig(): RemoteAdMobPayload | null {
  try {
    if (typeof window === "undefined") return null;
    const raw = window.localStorage.getItem(RUNTIME_CACHE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as RemoteAdMobPayload;
  } catch {
    return null;
  }
}

function readLastInterstitialTs(): number {
  try {
    if (typeof sessionStorage === "undefined") return 0;
    return Number(sessionStorage.getItem(INTERSTITIAL_TS_KEY)) || 0;
  } catch {
    return 0;
  }
}

function saveLastInterstitialTs(ts: number): void {
  try {
    if (typeof sessionStorage !== "undefined") {
      sessionStorage.setItem(INTERSTITIAL_TS_KEY, String(ts));
    }
  } catch {
    // ignore
  }
}

let activeConfig: RuntimeAdMobConfig = resolveRuntimeAdMobConfig(
  readCachedRemoteConfig(),
  readBuildEnv()
);

let initialized = false;
let initPromise: Promise<void> | null = null;
let listenersBound = false;
let bannerCreated = false;
let bannerVisible = false;
let interstitialReady = false;
let interstitialLoading = false;
let nonEmergencyNavCount = 0;
let lastInterstitialShownAt = readLastInterstitialTs();
let nonPersonalizedAds = false;
let consentStatus = "UNKNOWN";
let lastError = "";
let lastRoutePath = "/";

function maskUnitId(id: string): string {
  if (!id) return "";
  const parts = id.split("/");
  if (parts.length !== 2) return id.slice(0, 14) + "...";
  return `${parts[0].slice(0, 14)}.../${parts[1].slice(-4)}`;
}

function setBannerCssOffset(heightPx: number): void {
  try {
    document.documentElement.style.setProperty(
      "--native-ad-banner-height",
      `${Math.max(0, Math.round(heightPx))}px`
    );
  } catch {
    // ignore
  }
}

async function fetchRemoteAdMobConfig(): Promise<RemoteAdMobPayload | null> {
  try {
    const signal =
      typeof AbortSignal !== "undefined" && typeof AbortSignal.timeout === "function"
        ? AbortSignal.timeout(2500)
        : undefined;
    const res = await fetch(`${MOBILE_API_ORIGIN}/api/mobile/v1/ads`, {
      cache: "no-store",
      signal,
    });
    if (!res.ok) return null;
    const json = await res.json();
    if (!json?.success || !json?.data) return null;
    try {
      window.localStorage.setItem(RUNTIME_CACHE_KEY, JSON.stringify(json.data));
    } catch {
      // ignore
    }
    return json.data as RemoteAdMobPayload;
  } catch {
    return null;
  }
}

async function refreshRemoteAdMobConfig(): Promise<void> {
  const remote = await fetchRemoteAdMobConfig();
  if (!remote) return;
  const previousBannerId = activeConfig.androidBannerId;
  activeConfig = resolveRuntimeAdMobConfig(remote, readBuildEnv());

  if (!initialized) return;

  if (!activeConfig.enabled) {
    if (bannerCreated) {
      try {
        await AdMob.removeBanner();
      } catch {
        // ignore
      }
      bannerCreated = false;
      bannerVisible = false;
      setBannerCssOffset(0);
    }
    return;
  }

  if (bannerCreated && previousBannerId !== activeConfig.androidBannerId) {
    try {
      await AdMob.removeBanner();
    } catch {
      // ignore
    }
    bannerCreated = false;
    bannerVisible = false;
    setBannerCssOffset(0);
  }

  await syncAdMobBannerForRoute(lastRoutePath || window.location.pathname);
  if (activeConfig.interstitialEnabled && !interstitialReady) {
    void preloadInterstitialSafely();
  }
}

async function preloadInterstitialSafely(): Promise<void> {
  if (
    !isNativeApp() ||
    !initialized ||
    !activeConfig.enabled ||
    !activeConfig.interstitialEnabled ||
    interstitialReady ||
    interstitialLoading
  ) {
    return;
  }
  interstitialLoading = true;
  try {
    await AdMob.prepareInterstitial({
      adId: activeConfig.androidInterstitialId,
      isTesting: activeConfig.testMode,
      npa: nonPersonalizedAds,
    });
  } catch (err) {
    lastError = err instanceof Error ? err.message : String(err || "Interstitial preload failed");
    interstitialReady = false;
  } finally {
    interstitialLoading = false;
  }
}

function bindGlobalListenersOnce(): void {
  if (listenersBound) return;
  listenersBound = true;

  // Listen for banner height changes including 0 when hidden/removed so bottom nav stays aligned
  AdMob.addListener(BannerAdPluginEvents.SizeChanged, (size: AdMobBannerSize) => {
    if (size && typeof size.height === "number" && size.height >= 0) {
      setBannerCssOffset(size.height);
    }
  }).catch(() => {});

  AdMob.addListener(BannerAdPluginEvents.FailedToLoad, (err) => {
    bannerCreated = false;
    bannerVisible = false;
    setBannerCssOffset(0);
    lastError = err?.message || "Banner failed to load";
  }).catch(() => {});

  // Interstitial lifecycle events
  AdMob.addListener(InterstitialAdPluginEvents.Loaded, () => {
    interstitialReady = true;
  }).catch(() => {});

  AdMob.addListener(InterstitialAdPluginEvents.Dismissed, () => {
    interstitialReady = false;
    void preloadInterstitialSafely();
  }).catch(() => {});

  AdMob.addListener(InterstitialAdPluginEvents.FailedToLoad, (err) => {
    interstitialReady = false;
    lastError = err?.message || "Interstitial failed to load";
  }).catch(() => {});

  // Retry banner once device comes back online after offline launch
  window.addEventListener("online", () => {
    if (initialized && activeConfig.enabled && !bannerCreated && !isAdFreeRoute(lastRoutePath)) {
      void syncAdMobBannerForRoute(lastRoutePath);
    }
  });

  // React to live server config pushes (kill-switch / unit updates)
  window.addEventListener("nobetci:mobile-sync-updated", (event) => {
    const detail = (event as CustomEvent<{ changedModules?: string[] }>).detail;
    if (Array.isArray(detail?.changedModules) && detail.changedModules.includes("config")) {
      void refreshRemoteAdMobConfig();
    }
  });
}

/**
 * Initializes Google AdMob SDK + Google UMP (User Messaging Platform) GDPR/EEA Consent
 * strictly inside the native Android/iOS app.
 */
export async function initNativeAdMob(): Promise<void> {
  if (!isNativeApp()) return;
  if (initialized) return;
  if (initPromise) return initPromise;

  initPromise = (async () => {
    try {
      const remote = await fetchRemoteAdMobConfig();
      if (remote) {
        activeConfig = resolveRuntimeAdMobConfig(remote, readBuildEnv());
      }

      await AdMob.initialize({
        initializeForTesting: activeConfig.testMode,
        tagForChildDirectedTreatment: false,
        tagForUnderAgeOfConsent: false,
        maxAdContentRating: MaxAdContentRating.General,
      });

      bindGlobalListenersOnce();

      // Google UMP Consent Flow (Mandatory for EEA/UK/Switzerland + Google Play Ads Policy)
      try {
        const consentInfo = await AdMob.requestConsentInfo({});
        consentStatus = String(consentInfo.status || "UNKNOWN");
        if (
          consentInfo.isConsentFormAvailable &&
          consentInfo.status === AdmobConsentStatus.REQUIRED
        ) {
          const updated = await AdMob.showConsentForm();
          consentStatus = String(updated.status || consentStatus);
          nonPersonalizedAds = updated.status !== AdmobConsentStatus.OBTAINED;
        } else {
          nonPersonalizedAds =
            consentInfo.status !== AdmobConsentStatus.OBTAINED &&
            consentInfo.status !== AdmobConsentStatus.NOT_REQUIRED;
        }
      } catch {
        // If UMP is not configured yet in AdMob Console, default safely to non-personalized ads
        consentStatus = "FALLBACK_NPA";
        nonPersonalizedAds = true;
      }

      initialized = true;
      await syncAdMobBannerForRoute(lastRoutePath || window.location.pathname);

      if (activeConfig.enabled && activeConfig.interstitialEnabled) {
        void preloadInterstitialSafely();
      }
    } catch (err) {
      lastError = err instanceof Error ? err.message : String(err || "AdMob init error");
      recordNativeDiagnostic("info", `AdMob init skipped: ${lastError}`);
      setBannerCssOffset(0);
    } finally {
      initPromise = null;
    }
  })();

  return initPromise;
}

/**
 * Manages adaptive bottom AdMob banner lifecycle per route:
 * - Removes banner when remote kill-switch disables ads
 * - Hides (and collapses CSS offset) on emergency & legal routes
 * - Resumes existing AdView cleanly instead of reloading when returning to ad-eligible routes
 */
export async function syncAdMobBannerForRoute(pathname: string): Promise<void> {
  lastRoutePath = pathname || "/";
  if (!isNativeApp() || !initialized) return;

  if (!activeConfig.enabled) {
    if (bannerCreated) {
      try {
        await AdMob.removeBanner();
      } catch {
        // ignore
      }
      bannerCreated = false;
      bannerVisible = false;
      setBannerCssOffset(0);
    }
    return;
  }

  if (isAdFreeRoute(lastRoutePath)) {
    if (bannerVisible) {
      try {
        await AdMob.hideBanner();
      } catch {
        // ignore
      }
      bannerVisible = false;
      setBannerCssOffset(0);
    }
    return;
  }

  if (bannerVisible) return;

  if (bannerCreated) {
    try {
      await AdMob.resumeBanner();
      bannerVisible = true;
      return;
    } catch {
      // Fall through to recreating banner if Android reclaimed the view
      bannerCreated = false;
    }
  }

  try {
    await AdMob.showBanner({
      adId: activeConfig.androidBannerId,
      adSize: BannerAdSize.ADAPTIVE_BANNER,
      position: BannerAdPosition.BOTTOM_CENTER,
      margin: 0,
      isTesting: activeConfig.testMode,
      npa: nonPersonalizedAds,
    });
    bannerCreated = true;
    bannerVisible = true;
  } catch (err) {
    bannerCreated = false;
    bannerVisible = false;
    setBannerCssOffset(0);
    lastError = err instanceof Error ? err.message : String(err || "showBanner error");
  }
}

/**
 * Policy-safe, rate-limited interstitial trigger on natural content transitions.
 * Never runs on launch, never runs on emergency/legal pages, and enforces >= 120s cooldown.
 */
export async function maybeShowInterstitialOnRouteChange(pathname: string): Promise<boolean> {
  if (!isNativeApp() || !initialized) return false;
  if (!isAdFreeRoute(pathname)) {
    nonEmergencyNavCount += 1;
  }

  if (activeConfig.enabled && activeConfig.interstitialEnabled && !interstitialReady) {
    void preloadInterstitialSafely();
  }

  const nowMs = Date.now();
  const canShow = shouldTriggerInterstitial(
    {
      initialized,
      enabled: activeConfig.enabled,
      interstitialEnabled: activeConfig.interstitialEnabled,
      interstitialReady,
      nonEmergencyNavCount,
      lastShownAtMs: lastInterstitialShownAt,
      cooldownSec: activeConfig.interstitialCooldownSec,
    },
    nowMs,
    pathname
  );

  if (!canShow) return false;

  try {
    interstitialReady = false;
    nonEmergencyNavCount = 0;
    lastInterstitialShownAt = nowMs;
    saveLastInterstitialTs(nowMs);
    await AdMob.showInterstitial();
    return true;
  } catch (err) {
    lastError = err instanceof Error ? err.message : String(err || "showInterstitial error");
    return false;
  }
}

/**
 * Opens Google UMP Privacy Options form so users can update/revoke ad consent anytime
 * (required by Google AdMob GDPR/EEA policy).
 */
export async function openAdPrivacyOptions(): Promise<boolean> {
  if (!isNativeApp()) return false;
  try {
    await initNativeAdMob();
    await AdMob.showPrivacyOptionsForm();
    return true;
  } catch {
    return false;
  }
}

export function getAdMobDiagnostics() {
  return {
    initialized,
    enabled: activeConfig.enabled,
    testMode: activeConfig.testMode,
    bannerVisible,
    bannerCreated,
    consentStatus,
    nonPersonalizedAds,
    activeBannerIdMasked: maskUnitId(activeConfig.androidBannerId),
    lastError,
  };
}
