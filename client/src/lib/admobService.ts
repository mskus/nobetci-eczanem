import {
  AdMob,
  AdmobConsentStatus,
  BannerAdPluginEvents,
  BannerAdPosition,
  BannerAdSize,
  type AdMobBannerSize,
} from "@capacitor-community/admob";
import { isNativeApp } from "./nativeAndroid";

/**
 * Official Google AdMob Android Test Unit IDs.
 * Used safely as fallback until production IDs are provided via VITE_ADMOB_* env vars.
 */
const GOOGLE_TEST_BANNER_ID = "ca-app-pub-3940256099942544/6300978111";
const GOOGLE_TEST_INTERSTITIAL_ID = "ca-app-pub-3940256099942544/1033173712";

const CONFIGURED_BANNER_ID = String(import.meta.env.VITE_ADMOB_BANNER_ID || "").trim();
const CONFIGURED_INTERSTITIAL_ID = String(import.meta.env.VITE_ADMOB_INTERSTITIAL_ID || "").trim();

const ACTIVE_BANNER_ID = CONFIGURED_BANNER_ID || GOOGLE_TEST_BANNER_ID;
const ACTIVE_INTERSTITIAL_ID = CONFIGURED_INTERSTITIAL_ID || GOOGLE_TEST_INTERSTITIAL_ID;

const IS_TEST_MODE =
  String(import.meta.env.VITE_ADMOB_TEST_MODE || "").toLowerCase() === "true" ||
  !CONFIGURED_BANNER_ID ||
  ACTIVE_BANNER_ID === GOOGLE_TEST_BANNER_ID;

/**
 * Google Play Health & Safety best practice:
 * Never display ads on emergency hospital, first-aid, earthquake, or legal/admin routes.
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
];

let initialized = false;
let initPromise: Promise<void> | null = null;
let bannerVisible = false;
let nonPersonalizedAds = false;
let lastRoutePath = "/";

function isAdFreeRoute(pathname: string): boolean {
  const clean = (pathname || "/").toLowerCase();
  return AD_FREE_ROUTE_PREFIXES.some((prefix) => clean === prefix || clean.startsWith(`${prefix}/`));
}

function setBannerCssOffset(heightPx: number): void {
  try {
    document.documentElement.style.setProperty("--native-ad-banner-height", `${Math.max(0, Math.round(heightPx))}px`);
  } catch {
    // ignore
  }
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
      await AdMob.initialize({
        initializeForTesting: IS_TEST_MODE,
      });

      // Listen for banner height changes so the bottom navigation bar shifts cleanly with zero overlap
      AdMob.addListener(BannerAdPluginEvents.SizeChanged, (size: AdMobBannerSize) => {
        if (size && typeof size.height === "number" && size.height > 0) {
          setBannerCssOffset(size.height);
        }
      }).catch(() => {});

      AdMob.addListener(BannerAdPluginEvents.FailedToLoad, () => {
        bannerVisible = false;
        setBannerCssOffset(0);
      }).catch(() => {});

      // Google UMP Consent Flow (Mandatory for EEA/UK/Switzerland + Google Play Ads Policy)
      try {
        const consentInfo = await AdMob.requestConsentInfo({});
        if (
          consentInfo.isConsentFormAvailable &&
          consentInfo.status === AdmobConsentStatus.REQUIRED
        ) {
          const updated = await AdMob.showConsentForm();
          nonPersonalizedAds = updated.status !== AdmobConsentStatus.OBTAINED;
        } else {
          nonPersonalizedAds =
            consentInfo.status !== AdmobConsentStatus.OBTAINED &&
            consentInfo.status !== AdmobConsentStatus.NOT_REQUIRED;
        }
      } catch {
        // If UMP is not configured yet in AdMob Console, default to non-personalized ads safely
        nonPersonalizedAds = true;
      }

      initialized = true;
      await syncAdMobBannerForRoute(lastRoutePath || window.location.pathname);
    } catch {
      // Never crash the app if AdMob fails to initialize (e.g. offline mode)
      setBannerCssOffset(0);
    } finally {
      initPromise = null;
    }
  })();

  return initPromise;
}

/**
 * Shows or hides the adaptive bottom AdMob banner based on the current route.
 * Automatically hides ads on emergency & legal pages.
 */
export async function syncAdMobBannerForRoute(pathname: string): Promise<void> {
  lastRoutePath = pathname || "/";
  if (!isNativeApp()) return;
  if (!initialized) return;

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

  try {
    await AdMob.showBanner({
      adId: ACTIVE_BANNER_ID,
      adSize: BannerAdSize.ADAPTIVE_BANNER,
      position: BannerAdPosition.BOTTOM_CENTER,
      margin: 0,
      isTesting: IS_TEST_MODE,
      npa: nonPersonalizedAds,
    });
    bannerVisible = true;
  } catch {
    bannerVisible = false;
    setBannerCssOffset(0);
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

/**
 * Optional helper for rate-limited interstitial ads (disabled on emergency routes).
 */
export async function prepareAndShowInterstitial(): Promise<boolean> {
  if (!isNativeApp() || !initialized || isAdFreeRoute(lastRoutePath)) return false;
  try {
    await AdMob.prepareInterstitial({
      adId: ACTIVE_INTERSTITIAL_ID,
      isTesting: IS_TEST_MODE,
      npa: nonPersonalizedAds,
    });
    await AdMob.showInterstitial();
    return true;
  } catch {
    return false;
  }
}
