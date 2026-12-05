import { useState, useEffect } from "react";

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || "").replace(/\/$/, "");
const LOCAL_ADSENSE_KEY = "nobetci_adsense_settings_v2";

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

export function normalizeClientPublisherId(raw?: string): string {
  const str = String(raw || "").trim();
  if (!str) return "";
  const caMatch = str.match(/ca-pub-\d{10,20}/i);
  if (caMatch) return caMatch[0].toLowerCase();
  const pubMatch = str.match(/pub-\d{10,20}/i);
  if (pubMatch) return `ca-${pubMatch[0].toLowerCase()}`;
  return "";
}

let cachedConfig: AdSenseConfigClient = (() => {
  try {
    if (typeof window !== "undefined") {
      const raw = localStorage.getItem(LOCAL_ADSENSE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          ...DEFAULT_CONFIG,
          ...parsed,
          slots: { ...DEFAULT_CONFIG.slots, ...(parsed.slots || {}) },
        };
      }
    }
  } catch {
    // ignore storage parse failure
  }
  return DEFAULT_CONFIG;
})();

const listeners: Array<(cfg: AdSenseConfigClient) => void> = [];

export function getAdSenseConfigClient(): AdSenseConfigClient {
  return cachedConfig;
}

export function saveAdSenseConfigClient(newCfg: AdSenseConfigClient) {
  const normalized: AdSenseConfigClient = {
    ...DEFAULT_CONFIG,
    ...newCfg,
    publisherId:
      normalizeClientPublisherId(newCfg.publisherId) ||
      normalizeClientPublisherId(newCfg.headerScripts),
    slots: { ...DEFAULT_CONFIG.slots, ...(newCfg.slots || {}) },
  };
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

export function applyAdSenseScripts(cfg: AdSenseConfigClient) {
  if (typeof window === "undefined" || typeof document === "undefined") return;

  const cleanPubId =
    normalizeClientPublisherId(cfg.publisherId) ||
    normalizeClientPublisherId(cfg.headerScripts);

  // 1. Sync <meta name="google-adsense-account"> in <head>
  let metaAccount = document.querySelector('meta[name="google-adsense-account"]') as HTMLMetaElement | null;
  if (cleanPubId) {
    if (!metaAccount) {
      metaAccount = document.createElement("meta");
      metaAccount.name = "google-adsense-account";
      document.head.appendChild(metaAccount);
    }
    metaAccount.content = cleanPubId;
  } else if (metaAccount && metaAccount.dataset.dynamic === "1") {
    metaAccount.remove();
  }

  // 2. Sync Google AdSense script whenever valid publisherId is present (supports verification + ads)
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

  // 3. Safely apply allowlisted verification <meta> tags from headerScripts via DOM API (no raw innerHTML)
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

export function useAdSense() {
  const [config, setConfig] = useState<AdSenseConfigClient>(cachedConfig);

  useEffect(() => {
    listeners.push(setConfig);

    fetch(`${API_BASE_URL}/api/adsense/public`, { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (json && json.success && json.data) {
          const normalized: AdSenseConfigClient = {
            ...DEFAULT_CONFIG,
            ...json.data,
            slots: { ...DEFAULT_CONFIG.slots, ...(json.data.slots || {}) },
          };
          cachedConfig = normalized;
          try {
            localStorage.setItem(LOCAL_ADSENSE_KEY, JSON.stringify(normalized));
          } catch {
            // ignore
          }
          setConfig(normalized);
          applyAdSenseScripts(normalized);
        }
      })
      .catch(() => {});

    applyAdSenseScripts(cachedConfig);

    return () => {
      const idx = listeners.indexOf(setConfig);
      if (idx !== -1) listeners.splice(idx, 1);
    };
  }, []);

  return config;
}
