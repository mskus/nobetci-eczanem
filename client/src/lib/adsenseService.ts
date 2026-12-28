import { useState, useEffect } from "react";
import { doc, getDoc, serverTimestamp, setDoc } from "firebase/firestore";
import { db, handleFirestoreError, OperationType } from "./firebase";
import { isNativeApp } from "./nativeAndroid";

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || "").replace(/\/$/, "");
const LOCAL_ADSENSE_KEY = "nobetci_adsense_settings_v2";

declare global {
  interface Window {
    __SSR_ADSENSE_CONFIG__?: Partial<AdSenseConfigClient>;
  }
}

export interface AdSenseConfigClient {
  adsenseEnabled: boolean;
  publisherId: string;
  autoAdsEnabled: boolean;
  adsTxtCustom?: string;
  headerScripts: string;
  bodyScripts: string;
  slots: {
    topBanner: { enabled: boolean; slotId: string };
    inlineList: { enabled: boolean; slotId: string };
    mobileSticky: { enabled: boolean; slotId: string };
    sidebarRail: { enabled: boolean; slotId: string };
  };
}

const DEFAULT_CONFIG: AdSenseConfigClient = {
  adsenseEnabled: false,
  publisherId: "",
  autoAdsEnabled: true,
  adsTxtCustom: "",
  headerScripts: "",
  bodyScripts: "",
  slots: {
    topBanner: { enabled: true, slotId: "" },
    inlineList: { enabled: true, slotId: "" },
    mobileSticky: { enabled: true, slotId: "" },
    sidebarRail: { enabled: true, slotId: "" },
  },
};

const ALLOWED_META_NAMES = new Set([
  "google-site-verification",
  "google-adsense-account",
  "msvalidate.01",
  "yandex-verification",
  "p:domain_verify",
  "facebook-domain-verification",
]);

/**
 * Routes where AdSense display units MUST NOT be rendered (Google AdSense Program Policies:
 * no ads on admin/auth screens, 404/error screens, or thin legal/contact utility pages).
 */
const AD_EXCLUDED_EXACT_PATHS = new Set([
  "/admin",
  "/yonetim-kapisi-2026",
  "/404",
  "/gizlilik-politikasi",
  "/cerez-politikasi",
  "/kullanim-kosullari",
  "/iletisim",
  "/reklam-ver",
]);

export function isAdExcludedPath(pathname: string): boolean {
  const clean = (pathname || "/").split("?")[0].replace(/\/+$/, "") || "/";
  if (AD_EXCLUDED_EXACT_PATHS.has(clean)) return true;
  if (clean.startsWith("/admin/") || clean.startsWith("/yonetim-kapisi-2026/")) return true;
  return false;
}

export function isScriptExcludedPath(pathname: string): boolean {
  const clean = (pathname || "/").split("?")[0].replace(/\/+$/, "") || "/";
  return (
    clean === "/admin" ||
    clean.startsWith("/admin/") ||
    clean === "/yonetim-kapisi-2026" ||
    clean.startsWith("/yonetim-kapisi-2026/") ||
    clean === "/404"
  );
}

export function normalizeClientPublisherId(raw?: string): string {
  const str = String(raw || "").trim();
  if (!str) return "";
  const caMatch = str.match(/ca-pub-\d{10,20}/i);
  if (caMatch) return caMatch[0].toLowerCase();
  const pubMatch = str.match(/pub-\d{10,20}/i);
  if (pubMatch) return `ca-${pubMatch[0].toLowerCase()}`;
  return "";
}

export function extractAdSlotId(raw?: string): string {
  const str = String(raw || "").trim();
  if (!str) return "";
  const attrMatch = str.match(/data-ad-slot\s*=\s*["']?(\d{8,12})["']?/i);
  if (attrMatch) return attrMatch[1];
  if (/<script|adsbygoogle\.js|pagead2|https?:\/\//i.test(str)) {
    return "";
  }
  const withoutPub = str.replace(/(?:ca-)?pub-\d{10,20}/gi, "").trim();
  const digits = withoutPub.replace(/\D/g, "");
  return /^\d{8,12}$/.test(digits) ? digits : "";
}

function sanitizeSlot(slot?: { enabled?: boolean; slotId?: string }): { enabled: boolean; slotId: string } {
  return {
    enabled: slot?.enabled ?? true,
    slotId: extractAdSlotId(slot?.slotId),
  };
}

export function normalizeAdSenseClientPayload(raw: Partial<AdSenseConfigClient>): AdSenseConfigClient {
  const headerScripts = String(raw.headerScripts || "").slice(0, 4000);
  const publisherId =
    normalizeClientPublisherId(raw.publisherId) ||
    normalizeClientPublisherId(headerScripts);

  return {
    adsenseEnabled: Boolean(raw.adsenseEnabled),
    publisherId,
    autoAdsEnabled: raw.autoAdsEnabled ?? true,
    adsTxtCustom: String(raw.adsTxtCustom || "").slice(0, 4000),
    headerScripts,
    bodyScripts: String(raw.bodyScripts || "").slice(0, 2000),
    slots: {
      topBanner: sanitizeSlot(raw.slots?.topBanner),
      inlineList: sanitizeSlot(raw.slots?.inlineList),
      mobileSticky: sanitizeSlot(raw.slots?.mobileSticky),
      sidebarRail: sanitizeSlot(raw.slots?.sidebarRail),
    },
  };
}

export function hasConfiguredAdSense(cfg?: Partial<AdSenseConfigClient> | null): boolean {
  if (!cfg) return false;
  const hasSlot = Object.values(cfg.slots || {}).some((s) => Boolean(s?.slotId));
  return Boolean(
    cfg.publisherId || cfg.headerScripts || cfg.adsTxtCustom || cfg.adsenseEnabled || hasSlot
  );
}

let cachedConfig: AdSenseConfigClient = (() => {
  try {
    if (typeof window !== "undefined") {
      // 1. Prioritize instant SSR-injected payload (zero CLS & always matches server/Firestore)
      if (window.__SSR_ADSENSE_CONFIG__ && hasConfiguredAdSense(window.__SSR_ADSENSE_CONFIG__)) {
        const ssrNorm = normalizeAdSenseClientPayload(window.__SSR_ADSENSE_CONFIG__);
        try {
          localStorage.setItem(LOCAL_ADSENSE_KEY, JSON.stringify(ssrNorm));
        } catch {
          // ignore
        }
        return ssrNorm;
      }
      // 2. Fallback to locally cached config until network hydration completes
      const raw = localStorage.getItem(LOCAL_ADSENSE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return normalizeAdSenseClientPayload(parsed);
      }
    }
  } catch {
    // ignore storage parse failure
  }
  return DEFAULT_CONFIG;
})();

const listeners = new Set<(cfg: AdSenseConfigClient) => void>();
let sharedHydrationPromise: Promise<void> | null = null;
let lastHydratedAt = 0;
const HYDRATE_COOLDOWN_MS = 60_000;

function broadcastConfig(normalized: AdSenseConfigClient) {
  cachedConfig = normalized;
  try {
    if (typeof window !== "undefined") {
      localStorage.setItem(LOCAL_ADSENSE_KEY, JSON.stringify(normalized));
    }
  } catch {
    // ignore
  }
  applyAdSenseScripts(normalized);
  listeners.forEach((l) => l(normalized));
}

export function getAdSenseConfigClient(): AdSenseConfigClient {
  return cachedConfig;
}

export function saveAdSenseConfigClient(newCfg: AdSenseConfigClient) {
  const normalized = normalizeAdSenseClientPayload(newCfg);
  lastHydratedAt = Date.now();
  broadcastConfig(normalized);
}

export async function saveAdSenseToFirestore(cfg: AdSenseConfigClient): Promise<void> {
  const normalized = normalizeAdSenseClientPayload(cfg);
  const path = "site_settings/adsense_config";
  try {
    await setDoc(doc(db, "site_settings", "adsense_config"), {
      settingType: "adsense",
      adsenseEnabled: normalized.adsenseEnabled,
      publisherId: normalized.publisherId,
      autoAdsEnabled: normalized.autoAdsEnabled,
      adsTxtCustom: normalized.adsTxtCustom || "",
      headerScripts: normalized.headerScripts,
      bodyScripts: normalized.bodyScripts,
      slots: normalized.slots,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function loadAdSenseFromFirestore(): Promise<AdSenseConfigClient | null> {
  const path = "site_settings/adsense_config";
  try {
    const snap = await getDoc(doc(db, "site_settings", "adsense_config"));
    if (!snap.exists()) return null;
    const raw = snap.data() as Partial<AdSenseConfigClient>;
    return normalizeAdSenseClientPayload(raw);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export function applyAdSenseScripts(cfg: AdSenseConfigClient) {
  if (typeof window === "undefined" || typeof document === "undefined") return;
  if (isNativeApp()) return;
  if (isScriptExcludedPath(window.location.pathname)) return;

  const cleanPubId =
    normalizeClientPublisherId(cfg.publisherId) ||
    normalizeClientPublisherId(cfg.headerScripts);

  let metaAccount = document.querySelector('meta[name="google-adsense-account"]') as HTMLMetaElement | null;
  if (cleanPubId) {
    if (!metaAccount) {
      metaAccount = document.createElement("meta");
      metaAccount.name = "google-adsense-account";
      metaAccount.dataset.dynamic = "1";
      document.head.appendChild(metaAccount);
    }
    metaAccount.content = cleanPubId;
  } else if (metaAccount && metaAccount.dataset.dynamic === "1") {
    metaAccount.remove();
  }

  const expectedSrc = cleanPubId
    ? `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(cleanPubId)}`
    : "";
  const existingScript = document.querySelector(
    'script[src*="pagead2.googlesyndication.com/pagead/js/adsbygoogle.js"]'
  ) as HTMLScriptElement | null;

  if (cleanPubId) {
    if (!existingScript) {
      const script = document.createElement("script");
      script.id = "google-adsense-script";
      script.async = true;
      script.crossOrigin = "anonymous";
      script.src = expectedSrc;
      document.head.appendChild(script);
    } else if (existingScript.src !== expectedSrc) {
      existingScript.remove();
      const script = document.createElement("script");
      script.id = "google-adsense-script";
      script.async = true;
      script.crossOrigin = "anonymous";
      script.src = expectedSrc;
      document.head.appendChild(script);
    }
  }

  document.querySelectorAll('meta[data-admin-verify="1"]').forEach((el) => el.remove());
  if (cfg.headerScripts) {
    const metaRegex = /<meta\b[^>]*>/gi;
    let match: RegExpExecArray | null;
    while ((match = metaRegex.exec(cfg.headerScripts)) !== null) {
      const tag = match[0];
      const nameMatch = tag.match(/\bname\s*=\s*["']([^"']+)["']/i);
      const contentMatch = tag.match(/\bcontent\s*=\s*["']([^"']+)["']/i);
      if (!nameMatch || !contentMatch) continue;
      const name = nameMatch[1].trim().toLowerCase();
      const content = contentMatch[1].trim().slice(0, 200);
      if (!ALLOWED_META_NAMES.has(name) || !content) continue;
      if (name === "google-adsense-account" && cleanPubId) continue;
      const meta = document.createElement("meta");
      meta.name = name;
      meta.content = content;
      meta.dataset.adminVerify = "1";
      document.head.appendChild(meta);
    }
  }
}

function hydrateAdSenseOnce(): Promise<void> {
  if (sharedHydrationPromise) return sharedHydrationPromise;
  if (lastHydratedAt > 0 && Date.now() - lastHydratedAt < HYDRATE_COOLDOWN_MS) {
    return Promise.resolve();
  }

  sharedHydrationPromise = Promise.allSettled([
    fetch(`${API_BASE_URL}/api/adsense/public`, { cache: "no-store" }).then((res) =>
      res.ok ? res.json() : null
    ),
    loadAdSenseFromFirestore().catch(() => null),
  ])
    .then(([apiRes, fsRes]) => {
      lastHydratedAt = Date.now();
      const apiData =
        apiRes.status === "fulfilled" && apiRes.value?.success && apiRes.value?.data
          ? normalizeAdSenseClientPayload(apiRes.value.data)
          : null;
      const fsData = fsRes.status === "fulfilled" && fsRes.value ? fsRes.value : null;

      const fsConfigured = hasConfiguredAdSense(fsData);
      const apiConfigured = hasConfiguredAdSense(apiData);

      if (fsData && fsConfigured) {
        broadcastConfig(fsData);
      } else if (apiData && apiConfigured) {
        broadcastConfig(apiData);
      } else if (!hasConfiguredAdSense(cachedConfig) && (apiData || fsData)) {
        broadcastConfig(apiData || fsData!);
      }
    })
    .finally(() => {
      sharedHydrationPromise = null;
    });

  return sharedHydrationPromise;
}

export function useAdSense() {
  const [config, setConfig] = useState<AdSenseConfigClient>(cachedConfig);

  useEffect(() => {
    if (isNativeApp()) return;
    listeners.add(setConfig);
    applyAdSenseScripts(cachedConfig);
    void hydrateAdSenseOnce();

    return () => {
      listeners.delete(setConfig);
    };
  }, []);

  return config;
}
