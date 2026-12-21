import { Capacitor } from "@capacitor/core";
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
  Timestamp,
} from "firebase/firestore";
import { db, handleFirestoreError, OperationType } from "./firebase";
import {
  buildAnalyticsReport,
  classifyTrafficSource,
  detectLangFromPath,
  extractReferrerDomain,
  extractSearchQueryFromReferrer,
  inferSearchIntentFromPath,
  sanitizePathname,
  sanitizeSearchTerm,
  sanitizeShortToken,
  SUPPORTED_ANALYTICS_LANGS,
  VALID_PLATFORMS,
  VALID_SCREEN_BUCKETS,
  VALID_SEARCH_ORIGINS,
  VALID_TRAFFIC_SOURCES,
  type AnalyticsDeviceType,
  type AnalyticsPeriodKey,
  type AnalyticsPlatform,
  type AnalyticsScreenBucket,
  type AnalyticsSearchOrigin,
  type AnalyticsSessionRecord,
  type AnalyticsSummaryReport,
  type AnalyticsTrafficSource,
} from "@shared/analyticsSummary";

export type {
  AnalyticsDeviceType,
  AnalyticsPeriodKey,
  AnalyticsPlatform,
  AnalyticsScreenBucket,
  AnalyticsSearchOrigin,
  AnalyticsSessionRecord,
  AnalyticsSummaryReport,
  AnalyticsTrafficSource,
};

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || "").replace(/\/$/, "");

export type ClientTrackEvent = AnalyticsSessionRecord;

function getDeviceType(): AnalyticsDeviceType {
  if (typeof window === "undefined") return "desktop";
  const ua = navigator.userAgent.toLowerCase();
  if (/(tablet|ipad|playbook|silk)|(android(?!.*mobi))/i.test(ua)) {
    return "tablet";
  }
  if (
    /Mobile|Android|iP(hone|od)|IEMobile|BlackBerry|Kindle|Silk-Accelerated|(hpw|web)OS|Opera M(obi|ini)/i.test(
      ua
    )
  ) {
    return "mobile";
  }
  return "desktop";
}

function getBrowser(): string {
  if (typeof window === "undefined") return "Bilinmiyor";
  const ua = navigator.userAgent;
  if (ua.includes("Firefox") || ua.includes("FxiOS")) return "Firefox";
  if (ua.includes("SamsungBrowser")) return "Samsung Browser";
  if (ua.includes("Opera") || ua.includes("OPR")) return "Opera";
  if (ua.includes("Edg")) return "Edge";
  if (ua.includes("CriOS") || ua.includes("Chrome")) return "Chrome";
  if (ua.includes("Safari")) return "Safari";
  return "Diğer";
}

function getOS(): string {
  if (typeof window === "undefined") return "Bilinmiyor";
  const ua = navigator.userAgent;
  if (/iPhone|iPad|iPod/i.test(ua)) return "iOS";
  if (/Android/i.test(ua)) return "Android";
  if (/Windows/i.test(ua)) return "Windows";
  if (/Macintosh|Mac OS X/i.test(ua)) return "macOS";
  if (/Linux/i.test(ua)) return "Linux";
  return "Diğer";
}

function getPlatform(): AnalyticsPlatform {
  if (typeof window === "undefined") return "web";
  try {
    if (Capacitor.isNativePlatform()) {
      const capPlat = Capacitor.getPlatform();
      if (capPlat === "ios") return "ios_app";
      return "android_app";
    }
  } catch {
    // non-capacitor browser environment
  }
  try {
    const isStandalone =
      window.matchMedia?.("(display-mode: standalone)")?.matches ||
      Boolean((navigator as { standalone?: boolean }).standalone);
    if (isStandalone) return "pwa";
  } catch {
    // ignore
  }
  return "web";
}

function getScreenBucket(): AnalyticsScreenBucket {
  if (typeof window === "undefined") return "lg";
  const w = window.innerWidth || window.screen?.width || 1024;
  if (w < 480) return "xs";
  if (w < 768) return "sm";
  if (w < 1024) return "md";
  if (w < 1440) return "lg";
  return "xl";
}

function getCurrentSiteLang(pagePath: string): string {
  const fromPath = detectLangFromPath(pagePath);
  if (fromPath !== "tr") return fromPath;
  if (typeof document !== "undefined") {
    const htmlLang = (document.documentElement.lang || "").toLowerCase().split("-")[0];
    if (SUPPORTED_ANALYTICS_LANGS.has(htmlLang)) {
      return htmlLang;
    }
  }
  return "tr";
}

function getBrowserLanguage(): string {
  if (typeof navigator === "undefined") return "tr-TR";
  const raw = navigator.language || (Array.isArray(navigator.languages) ? navigator.languages[0] : "") || "";
  return sanitizeShortToken(raw, 20) || "Bilinmiyor";
}

interface SessionAcquisitionMeta {
  landingPage: string;
  referrerDomain: string;
  trafficSource: AnalyticsTrafficSource;
  utmSource: string;
  utmMedium: string;
  utmCampaign: string;
  entrySearchTerm: string;
  entrySearchOrigin: AnalyticsSearchOrigin;
}

let activeSessionId = "";
let sessionStartTime = Date.now();
let lastTrackedCity = "";
let lastTrackedDistrict = "";
let lastSiteSearchTerm = "";
let activePageCount = 1;
let lastNavigatedPath = "";
let acquisitionMeta: SessionAcquisitionMeta | null = null;
let initialized = false;
let firestoreCreatedForSession = false;
let lastFirestoreWriteAt = 0;
let lastWrittenPage = "";
let lastWrittenCity = "";
let lastWrittenLang = "";
let lastWrittenSiteSearch = "";
let lastWrittenDuration = 0;
let lastWrittenPageCount = 1;
let siteSearchDebounceTimer: number | null = null;
let firestoreWriteQueue: Promise<void> = Promise.resolve();

function captureAcquisitionMeta(initialPath: string): SessionAcquisitionMeta {
  const landingPage = sanitizePathname(initialPath || (typeof window !== "undefined" ? window.location.pathname : "/"));
  const platform = getPlatform();
  const referrerUrl = typeof document !== "undefined" ? document.referrer || "" : "";
  const currentHost = typeof window !== "undefined" ? window.location.hostname : "";
  const referrerDomain = extractReferrerDomain(referrerUrl, currentHost);

  let utmSource = "";
  let utmMedium = "";
  let utmCampaign = "";
  let urlSearchTerm = "";

  if (typeof window !== "undefined" && window.location.search) {
    try {
      const sp = new URLSearchParams(window.location.search);
      utmSource = sanitizeShortToken(sp.get("utm_source") || "", 40);
      utmMedium = sanitizeShortToken(sp.get("utm_medium") || "", 40);
      utmCampaign = sanitizeShortToken(sp.get("utm_campaign") || "", 60);
      urlSearchTerm = sanitizeSearchTerm(
        sp.get("utm_term") || sp.get("q") || sp.get("query") || sp.get("search") || "",
        80
      );
    } catch {
      // ignore invalid URLSearchParams
    }
  }

  const referrerQuery = extractSearchQueryFromReferrer(referrerUrl);
  let entrySearchTerm = "";
  let entrySearchOrigin: AnalyticsSearchOrigin = "seo_landing";

  if (referrerQuery) {
    entrySearchTerm = referrerQuery;
    entrySearchOrigin = "referrer_query";
  } else if (urlSearchTerm) {
    entrySearchTerm = urlSearchTerm;
    entrySearchOrigin = "utm_term";
  } else {
    entrySearchTerm = inferSearchIntentFromPath(landingPage);
    entrySearchOrigin = "seo_landing";
  }

  const trafficSource = classifyTrafficSource({
    referrerDomain,
    utmSource,
    utmMedium,
    platform,
  });

  return {
    landingPage,
    referrerDomain,
    trafficSource,
    utmSource,
    utmMedium,
    utmCampaign,
    entrySearchTerm,
    entrySearchOrigin,
  };
}

function getOrCaptureAcquisitionMeta(sid: string, initialPath: string): SessionAcquisitionMeta {
  if (acquisitionMeta) return acquisitionMeta;
  try {
    const raw = sessionStorage.getItem(`nobetci_acq_${sid}`);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<SessionAcquisitionMeta>;
      if (parsed && typeof parsed.landingPage === "string") {
        acquisitionMeta = {
          landingPage: sanitizePathname(parsed.landingPage),
          referrerDomain: sanitizeShortToken(parsed.referrerDomain || "direct", 80) || "direct",
          trafficSource:
            parsed.trafficSource && VALID_TRAFFIC_SOURCES.has(parsed.trafficSource)
              ? parsed.trafficSource
              : "direct",
          utmSource: sanitizeShortToken(parsed.utmSource || "", 40),
          utmMedium: sanitizeShortToken(parsed.utmMedium || "", 40),
          utmCampaign: sanitizeShortToken(parsed.utmCampaign || "", 60),
          entrySearchTerm: sanitizeSearchTerm(parsed.entrySearchTerm || "", 80),
          entrySearchOrigin:
            parsed.entrySearchOrigin && VALID_SEARCH_ORIGINS.has(parsed.entrySearchOrigin)
              ? parsed.entrySearchOrigin
              : "seo_landing",
        };
        return acquisitionMeta;
      }
    }
  } catch {
    // ignore storage errors
  }

  acquisitionMeta = captureAcquisitionMeta(initialPath);
  try {
    sessionStorage.setItem(`nobetci_acq_${sid}`, JSON.stringify(acquisitionMeta));
  } catch {
    // ignore
  }
  return acquisitionMeta;
}

function generateSecureSessionId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `ses_${crypto.randomUUID().replace(/-/g, "")}`;
  }
  const arr = new Uint8Array(16);
  if (typeof crypto !== "undefined" && crypto.getRandomValues) {
    crypto.getRandomValues(arr);
  } else {
    for (let i = 0; i < arr.length; i++) arr[i] = Math.floor(Math.random() * 256);
  }
  const hex = Array.from(arr, (b) => b.toString(16).padStart(2, "0")).join("");
  return `ses_${hex}`;
}

function writeSessionMeta(
  sid: string,
  state: "pending" | "created",
  startMs: number,
  durSec: number,
  pageCount: number
) {
  try {
    sessionStorage.setItem("nobetci_session_id", sid);
    sessionStorage.setItem(`nobetci_fs_v2_${sid}`, state);
    sessionStorage.setItem(`nobetci_fs_start_${sid}`, String(startMs));
    sessionStorage.setItem(`nobetci_fs_dur_${sid}`, String(durSec));
    sessionStorage.setItem(`nobetci_fs_pc_${sid}`, String(pageCount));
  } catch {
    // ignore storage errors in restricted contexts
  }
}

function rotateSessionId(): string {
  const newSid = generateSecureSessionId();
  activeSessionId = newSid;
  firestoreCreatedForSession = false;
  sessionStartTime = Date.now();
  lastWrittenDuration = 0;
  lastWrittenPageCount = 1;
  activePageCount = 1;
  lastFirestoreWriteAt = 0;
  lastWrittenPage = "";
  lastWrittenCity = "";
  lastWrittenLang = "";
  lastWrittenSiteSearch = "";
  acquisitionMeta = null;
  writeSessionMeta(newSid, "pending", sessionStartTime, 0, 1);
  return newSid;
}

export function getSessionId(): string {
  if (activeSessionId) return activeSessionId;
  try {
    const sid = sessionStorage.getItem("nobetci_session_id");
    const fsState = sid ? sessionStorage.getItem(`nobetci_fs_v2_${sid}`) : null;
    if (!sid || !/^[a-zA-Z0-9_-]{8,128}$/.test(sid) || fsState !== "created") {
      return rotateSessionId();
    }
    activeSessionId = sid;
    firestoreCreatedForSession = fsState === "created";
    const storedStart = Number(sessionStorage.getItem(`nobetci_fs_start_${sid}`));
    if (Number.isFinite(storedStart) && storedStart > 0 && storedStart <= Date.now()) {
      sessionStartTime = storedStart;
    } else {
      sessionStartTime = Date.now();
      sessionStorage.setItem(`nobetci_fs_start_${sid}`, String(sessionStartTime));
    }
    const storedDur = Number(sessionStorage.getItem(`nobetci_fs_dur_${sid}`));
    lastWrittenDuration = Number.isFinite(storedDur) && storedDur >= 0 ? Math.round(storedDur) : 0;

    const storedPc = Number(sessionStorage.getItem(`nobetci_fs_pc_${sid}`));
    const safePc = Number.isFinite(storedPc) && storedPc >= 1 ? Math.min(500, Math.round(storedPc)) : 1;
    activePageCount = safePc;
    lastWrittenPageCount = safePc;
  } catch {
    return rotateSessionId();
  }
  return activeSessionId;
}

export function updateTrackedLocation(city?: string, district?: string) {
  const nextCity = city ? String(city).trim().slice(0, 60) : "";
  const nextDistrict = district && district !== "Tümü" ? String(district).trim().slice(0, 60) : "";
  const changed = Boolean(nextCity && nextCity !== lastTrackedCity);
  if (nextCity) lastTrackedCity = nextCity;
  if (nextDistrict) lastTrackedDistrict = nextDistrict;
  if (changed && initialized) {
    trackPageView(window.location.pathname, true);
  }
}

/**
 * Records an anonymized, KVKK-scrubbed in-site search term (e.g. medicine name, hospital, district).
 * Automatically debounced (1.2s) so partial keystrokes are never sent and Firestore quota is respected.
 */
export function trackSiteSearch(rawTerm: string, scope?: string) {
  if (typeof window === "undefined") return;
  const cleaned = sanitizeSearchTerm(rawTerm, 60);
  if (!cleaned || cleaned.length < 2) return;

  const prefixed = scope ? sanitizeSearchTerm(`${scope}: ${cleaned}`, 80) : cleaned;
  if (!prefixed || prefixed === lastSiteSearchTerm) return;

  if (siteSearchDebounceTimer !== null) {
    window.clearTimeout(siteSearchDebounceTimer);
  }
  siteSearchDebounceTimer = window.setTimeout(() => {
    siteSearchDebounceTimer = null;
    lastSiteSearchTerm = prefixed;
    trackPageView(window.location.pathname, true);
  }, 1200);
}

function buildFirestoreCreateDoc(
  sid: string,
  payload: ClientTrackEvent,
  safeDuration: number,
  safePageCount: number
): Record<string, unknown> {
  const docData: Record<string, unknown> = {
    sessionId: sid,
    page: sanitizePathname(payload.page),
    landingPage: sanitizePathname(payload.landingPage || payload.page),
    city: (payload.city || "").slice(0, 60),
    district: (payload.district || "").slice(0, 60),
    lang: (payload.lang || "tr").slice(0, 16),
    browserLang: (payload.browserLang || "").slice(0, 20),
    deviceType: payload.deviceType,
    browser: (payload.browser || "Bilinmiyor").slice(0, 40),
    os: (payload.os || "Bilinmiyor").slice(0, 40),
    platform: payload.platform && VALID_PLATFORMS.has(payload.platform) ? payload.platform : "web",
    screenBucket:
      payload.screenBucket && VALID_SCREEN_BUCKETS.has(payload.screenBucket)
        ? payload.screenBucket
        : "lg",
    trafficSource:
      payload.trafficSource && VALID_TRAFFIC_SOURCES.has(payload.trafficSource)
        ? payload.trafficSource
        : "direct",
    referrerDomain: (payload.referrerDomain || "direct").slice(0, 80),
    utmSource: (payload.utmSource || "").slice(0, 40),
    utmMedium: (payload.utmMedium || "").slice(0, 40),
    utmCampaign: (payload.utmCampaign || "").slice(0, 60),
    entrySearchTerm: (payload.entrySearchTerm || "").slice(0, 80),
    entrySearchOrigin:
      payload.entrySearchOrigin && VALID_SEARCH_ORIGINS.has(payload.entrySearchOrigin)
        ? payload.entrySearchOrigin
        : "seo_landing",
    siteSearchTerm: (payload.siteSearchTerm || "").slice(0, 80),
    pageCount: safePageCount,
    durationSeconds: safeDuration,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  return docData;
}

async function executeFirestoreSessionWrite(payload: ClientTrackEvent, force = false): Promise<void> {
  const now = Date.now();
  const sid = getSessionId();
  const city = (lastTrackedCity || payload.city || "").slice(0, 60);
  const district = (lastTrackedDistrict || payload.district || "").slice(0, 60);
  const page = sanitizePathname(payload.page);
  const lang = (payload.lang || "tr").slice(0, 16);
  const siteSearchTerm = (lastSiteSearchTerm || payload.siteSearchTerm || "").slice(0, 80);

  const changedMeta =
    page !== lastWrittenPage ||
    city !== lastWrittenCity ||
    lang !== lastWrittenLang ||
    (Boolean(siteSearchTerm) && siteSearchTerm !== lastWrittenSiteSearch);

  if (!force && firestoreCreatedForSession && !changedMeta && now - lastFirestoreWriteAt < 55000) {
    return;
  }

  const elapsedSec = Math.max(1, Math.round((now - sessionStartTime) / 1000));
  const safeDuration = Math.min(86400, Math.max(lastWrittenDuration, elapsedSec, Math.round(payload.durationSeconds)));
  const safePageCount = Math.min(500, Math.max(lastWrittenPageCount, activePageCount, Number(payload.pageCount) || 1));

  const sessionRef = doc(db, "analytics_sessions", sid);
  const path = `analytics_sessions/${sid}`;
  const wasCreated = firestoreCreatedForSession;

  try {
    if (!wasCreated) {
      const createData = buildFirestoreCreateDoc(
        sid,
        { ...payload, page, city, district, lang, siteSearchTerm },
        safeDuration,
        safePageCount
      );
      await setDoc(sessionRef, createData);
      firestoreCreatedForSession = true;
    } else {
      await updateDoc(sessionRef, {
        page,
        city,
        district,
        lang,
        siteSearchTerm,
        pageCount: safePageCount,
        durationSeconds: safeDuration,
        updatedAt: serverTimestamp(),
      });
    }
    lastFirestoreWriteAt = now;
    lastWrittenPage = page;
    lastWrittenCity = city;
    lastWrittenLang = lang;
    lastWrittenSiteSearch = siteSearchTerm;
    lastWrittenDuration = safeDuration;
    lastWrittenPageCount = safePageCount;
    writeSessionMeta(sid, "created", sessionStartTime, safeDuration, safePageCount);
  } catch (error) {
    const errCode = (error as { code?: string } | null)?.code;
    const errMsg = error instanceof Error ? error.message : String(error);
    if (wasCreated && (errCode === "not-found" || errMsg.includes("No document to update"))) {
      const freshSid = rotateSessionId();
      const freshPath = `analytics_sessions/${freshSid}`;
      try {
        const freshDoc = buildFirestoreCreateDoc(
          freshSid,
          { ...payload, page, city, district, lang, siteSearchTerm },
          1,
          1
        );
        await setDoc(doc(db, "analytics_sessions", freshSid), freshDoc);
        firestoreCreatedForSession = true;
        lastFirestoreWriteAt = now;
        lastWrittenPage = page;
        lastWrittenCity = city;
        lastWrittenLang = lang;
        lastWrittenSiteSearch = siteSearchTerm;
        lastWrittenDuration = 1;
        lastWrittenPageCount = 1;
        writeSessionMeta(freshSid, "created", sessionStartTime, 1, 1);
        return;
      } catch (retryError) {
        handleFirestoreError(retryError, OperationType.CREATE, freshPath);
      }
    }
    handleFirestoreError(error, wasCreated ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

function persistAnalyticsToFirestore(payload: ClientTrackEvent, force = false): Promise<void> {
  const run = firestoreWriteQueue.then(() => executeFirestoreSessionWrite(payload, force));
  firestoreWriteQueue = run.catch(() => {});
  return run;
}

export function trackPageView(pagePath?: string, forceFirestore = false) {
  if (typeof window === "undefined") return;

  const page = sanitizePathname(pagePath || window.location.pathname || "/");
  if (page.startsWith("/yonetim-kapisi") || page.startsWith("/admin")) {
    return;
  }

  const sessionId = getSessionId();
  const acq = getOrCaptureAcquisitionMeta(sessionId, page);

  if (lastNavigatedPath && lastNavigatedPath !== page) {
    activePageCount = Math.min(500, activePageCount + 1);
  }
  lastNavigatedPath = page;

  const durationSeconds = Math.max(1, Math.round((Date.now() - sessionStartTime) / 1000));
  const lang = getCurrentSiteLang(page);
  const nowIso = new Date().toISOString();

  const payload: ClientTrackEvent = {
    sessionId,
    page,
    landingPage: acq.landingPage,
    city: lastTrackedCity || undefined,
    district: lastTrackedDistrict || undefined,
    lang,
    browserLang: getBrowserLanguage(),
    deviceType: getDeviceType(),
    browser: getBrowser(),
    os: getOS(),
    platform: getPlatform(),
    screenBucket: getScreenBucket(),
    trafficSource: acq.trafficSource,
    referrerDomain: acq.referrerDomain,
    utmSource: acq.utmSource || undefined,
    utmMedium: acq.utmMedium || undefined,
    utmCampaign: acq.utmCampaign || undefined,
    entrySearchTerm: acq.entrySearchTerm || undefined,
    entrySearchOrigin: acq.entrySearchOrigin,
    siteSearchTerm: lastSiteSearchTerm || undefined,
    pageCount: activePageCount,
    durationSeconds,
    timestamp: nowIso,
    createdAt: new Date(sessionStartTime).toISOString(),
  };

  try {
    fetch(`${API_BASE_URL}/api/analytics/track`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      keepalive: true,
    }).catch(() => {});
  } catch {
    // ignore network telemetry error
  }

  // Persist directly to Firestore so visitor stats survive deployments & container restarts
  void persistAnalyticsToFirestore(payload, forceFirestore).catch(() => {});
}

export function initAnalyticsTracking() {
  if (typeof window === "undefined" || initialized) return;
  initialized = true;
  getSessionId();
  trackPageView(window.location.pathname, true);

  setInterval(() => {
    if (document.visibilityState === "visible") {
      trackPageView();
    }
  }, 60000);

  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") {
      trackPageView(window.location.pathname, true);
    }
  });
}

function timestampToIso(ts: unknown): string {
  if (ts instanceof Timestamp) {
    return ts.toDate().toISOString();
  }
  if (ts && typeof (ts as { toDate?: () => Date }).toDate === "function") {
    return (ts as { toDate: () => Date }).toDate().toISOString();
  }
  if (typeof ts === "string") return ts;
  return new Date().toISOString();
}

export async function fetchAnalyticsSessionsFromFirestore(): Promise<AnalyticsSessionRecord[]> {
  const path = "analytics_sessions";
  try {
    const q = query(collection(db, path), orderBy("updatedAt", "desc"), limit(500));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const raw = d.data() as Record<string, unknown>;
      const platformVal = String(raw.platform || "") as AnalyticsPlatform;
      const screenVal = String(raw.screenBucket || "") as AnalyticsScreenBucket;
      const sourceVal = String(raw.trafficSource || "") as AnalyticsTrafficSource;
      const originVal = String(raw.entrySearchOrigin || "") as AnalyticsSearchOrigin;

      return {
        sessionId: String(raw.sessionId || d.id),
        page: sanitizePathname(raw.page || "/"),
        landingPage: raw.landingPage ? sanitizePathname(raw.landingPage) : undefined,
        city: raw.city ? String(raw.city) : undefined,
        district: raw.district ? String(raw.district) : undefined,
        lang: raw.lang ? String(raw.lang) : undefined,
        browserLang: raw.browserLang ? String(raw.browserLang) : undefined,
        deviceType:
          raw.deviceType === "desktop" || raw.deviceType === "tablet" ? raw.deviceType : "mobile",
        browser: String(raw.browser || "Bilinmiyor"),
        os: String(raw.os || "Bilinmiyor"),
        platform: VALID_PLATFORMS.has(platformVal) ? platformVal : "web",
        screenBucket: VALID_SCREEN_BUCKETS.has(screenVal) ? screenVal : undefined,
        trafficSource: VALID_TRAFFIC_SOURCES.has(sourceVal) ? sourceVal : undefined,
        referrerDomain: raw.referrerDomain ? String(raw.referrerDomain) : undefined,
        utmSource: raw.utmSource ? String(raw.utmSource) : undefined,
        utmMedium: raw.utmMedium ? String(raw.utmMedium) : undefined,
        utmCampaign: raw.utmCampaign ? String(raw.utmCampaign) : undefined,
        entrySearchTerm: raw.entrySearchTerm ? String(raw.entrySearchTerm) : undefined,
        entrySearchOrigin: VALID_SEARCH_ORIGINS.has(originVal) ? originVal : undefined,
        siteSearchTerm: raw.siteSearchTerm ? String(raw.siteSearchTerm) : undefined,
        pageCount: Math.max(1, Number(raw.pageCount) || 1),
        durationSeconds: Number(raw.durationSeconds || 0),
        timestamp: timestampToIso(raw.updatedAt || raw.createdAt),
        createdAt: raw.createdAt ? timestampToIso(raw.createdAt) : undefined,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAnalyticsFromFirestore(
  period: AnalyticsPeriodKey = "all"
): Promise<AnalyticsSummaryReport> {
  const sessions = await fetchAnalyticsSessionsFromFirestore();
  return buildAnalyticsReport(sessions, period);
}

export async function clearAnalyticsInFirestore(): Promise<{ deletedCount: number }> {
  const path = "analytics_sessions";
  let deletedCount = 0;
  try {
    // Loop bounded queries (limit <= 500 matches firestore.rules) until collection is empty
    for (let pass = 0; pass < 20; pass++) {
      const q = query(collection(db, path), limit(500));
      const snap = await getDocs(q);
      if (snap.empty) break;

      const batch = writeBatch(db);
      snap.docs.forEach((d) => batch.delete(doc(db, path, d.id)));
      await batch.commit();
      deletedCount += snap.size;

      if (snap.size < 500) break;
    }
    return { deletedCount };
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function deleteAnalyticsSessionInFirestore(sessionId: string): Promise<void> {
  const cleanId = sessionId.trim();
  if (!cleanId || !/^[a-zA-Z0-9_-]{4,128}$/.test(cleanId)) return;
  const path = `analytics_sessions/${cleanId}`;
  try {
    await deleteDoc(doc(db, "analytics_sessions", cleanId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function deleteAnalyticsSessionsBatchInFirestore(
  sessionIds: string[]
): Promise<{ deletedCount: number }> {
  const validIds = Array.from(
    new Set(
      sessionIds
        .map((id) => String(id || "").trim())
        .filter((id) => /^[a-zA-Z0-9_-]{4,128}$/.test(id))
    )
  );
  if (validIds.length === 0) return { deletedCount: 0 };

  const path = "analytics_sessions";
  let deletedCount = 0;
  try {
    for (let i = 0; i < validIds.length; i += 400) {
      const chunk = validIds.slice(i, i + 400);
      const batch = writeBatch(db);
      chunk.forEach((sid) => batch.delete(doc(db, path, sid)));
      await batch.commit();
      deletedCount += chunk.length;
    }
    return { deletedCount };
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
