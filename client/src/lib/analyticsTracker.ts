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
  Timestamp,
} from "firebase/firestore";
import { db, handleFirestoreError, OperationType } from "./firebase";

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || "").replace(/\/$/, "");

export interface ClientTrackEvent {
  sessionId: string;
  page: string;
  city?: string;
  district?: string;
  deviceType: "mobile" | "desktop" | "tablet";
  browser: string;
  os: string;
  durationSeconds: number;
  timestamp: string;
}

export interface AnalyticsTrendPoint {
  date: string;
  visitors: number;
  pageviews: number;
}

export interface AnalyticsSummaryReport {
  totalVisitors: number;
  todayVisitors: number;
  thisMonthVisitors: number;
  avgDurationSeconds: number;
  pageviews: Record<string, number>;
  cities: Record<string, number>;
  devices: {
    mobile: number;
    desktop: number;
    tablet: number;
  };
  dailyTrend: AnalyticsTrendPoint[];
  recentSessions: ClientTrackEvent[];
}

function getDeviceType(): "mobile" | "desktop" | "tablet" {
  if (typeof window === "undefined") return "desktop";
  const ua = navigator.userAgent.toLowerCase();
  if (/(tablet|ipad|playbook|silk)|(android(?!.*mobi))/i.test(ua)) {
    return "tablet";
  }
  if (/Mobile|Android|iP(hone|od)|IEMobile|BlackBerry|Kindle|Silk-Accelerated|(hpw|web)OS|Opera M(obi|ini)/i.test(ua)) {
    return "mobile";
  }
  return "desktop";
}

function getBrowser(): string {
  if (typeof window === "undefined") return "Bilinmiyor";
  const ua = navigator.userAgent;
  if (ua.includes("Firefox")) return "Firefox";
  if (ua.includes("SamsungBrowser")) return "Samsung Browser";
  if (ua.includes("Opera") || ua.includes("OPR")) return "Opera";
  if (ua.includes("Edge") || ua.includes("Edg")) return "Edge";
  if (ua.includes("Chrome")) return "Chrome";
  if (ua.includes("Safari")) return "Safari";
  return "Diğer";
}

function getOS(): string {
  if (typeof window === "undefined") return "Bilinmiyor";
  const ua = navigator.userAgent;
  if (ua.includes("Win")) return "Windows";
  if (ua.includes("Mac")) return "macOS";
  if (ua.includes("iPhone") || ua.includes("iPad")) return "iOS";
  if (ua.includes("Android")) return "Android";
  if (ua.includes("Linux")) return "Linux";
  return "Diğer";
}

let activeSessionId = "";
let sessionStartTime = Date.now();
let lastTrackedCity = "";
let lastTrackedDistrict = "";
let initialized = false;
let firestoreCreatedForSession = false;
let lastFirestoreWriteAt = 0;
let lastWrittenPage = "";
let lastWrittenCity = "";
let lastWrittenDuration = 0;
let firestoreWriteQueue: Promise<void> = Promise.resolve();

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

function writeSessionMeta(sid: string, state: "pending" | "created", startMs: number, durSec: number) {
  try {
    sessionStorage.setItem("nobetci_session_id", sid);
    sessionStorage.setItem(`nobetci_fs_v2_${sid}`, state);
    sessionStorage.setItem(`nobetci_fs_start_${sid}`, String(startMs));
    sessionStorage.setItem(`nobetci_fs_dur_${sid}`, String(durSec));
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
  lastFirestoreWriteAt = 0;
  lastWrittenPage = "";
  lastWrittenCity = "";
  writeSessionMeta(newSid, "pending", sessionStartTime, 0);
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

async function executeFirestoreSessionWrite(payload: ClientTrackEvent, force = false): Promise<void> {
  const now = Date.now();
  const sid = getSessionId();
  const city = (lastTrackedCity || payload.city || "").slice(0, 60);
  const district = (lastTrackedDistrict || payload.district || "").slice(0, 60);
  const page = payload.page.slice(0, 200) || "/";

  const changedMeta = page !== lastWrittenPage || city !== lastWrittenCity;
  if (!force && firestoreCreatedForSession && !changedMeta && now - lastFirestoreWriteAt < 55000) {
    return;
  }

  const elapsedSec = Math.max(1, Math.round((now - sessionStartTime) / 1000));
  const safeDuration = Math.min(86400, Math.max(lastWrittenDuration, elapsedSec, Math.round(payload.durationSeconds)));
  const sessionRef = doc(db, "analytics_sessions", sid);
  const path = `analytics_sessions/${sid}`;
  const wasCreated = firestoreCreatedForSession;

  try {
    if (!wasCreated) {
      const createData: Record<string, unknown> = {
        sessionId: sid,
        page,
        city,
        district,
        deviceType: payload.deviceType,
        browser: (payload.browser || "Bilinmiyor").slice(0, 40),
        os: (payload.os || "Bilinmiyor").slice(0, 40),
        durationSeconds: safeDuration,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      await setDoc(sessionRef, createData);
      firestoreCreatedForSession = true;
    } else {
      await updateDoc(sessionRef, {
        page,
        city,
        district,
        durationSeconds: safeDuration,
        updatedAt: serverTimestamp(),
      });
    }
    lastFirestoreWriteAt = now;
    lastWrittenPage = page;
    lastWrittenCity = city;
    lastWrittenDuration = safeDuration;
    writeSessionMeta(sid, "created", sessionStartTime, safeDuration);
  } catch (error) {
    const errCode = (error as { code?: string } | null)?.code;
    const errMsg = error instanceof Error ? error.message : String(error);
    // If document was cleared by an admin while this tab stayed open, recreate under a fresh session ID
    if (wasCreated && (errCode === "not-found" || errMsg.includes("No document to update"))) {
      const freshSid = rotateSessionId();
      const freshPath = `analytics_sessions/${freshSid}`;
      try {
        await setDoc(doc(db, "analytics_sessions", freshSid), {
          sessionId: freshSid,
          page,
          city,
          district,
          deviceType: payload.deviceType,
          browser: (payload.browser || "Bilinmiyor").slice(0, 40),
          os: (payload.os || "Bilinmiyor").slice(0, 40),
          durationSeconds: 1,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        firestoreCreatedForSession = true;
        lastFirestoreWriteAt = now;
        lastWrittenPage = page;
        lastWrittenCity = city;
        lastWrittenDuration = 1;
        writeSessionMeta(freshSid, "created", sessionStartTime, 1);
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

  const page = (pagePath || window.location.pathname || "/").slice(0, 200);
  if (page.startsWith("/yonetim-kapisi") || page.startsWith("/admin")) {
    return;
  }

  const sessionId = getSessionId();
  const durationSeconds = Math.max(1, Math.round((Date.now() - sessionStartTime) / 1000));

  const payload: ClientTrackEvent = {
    sessionId,
    page,
    city: lastTrackedCity || undefined,
    district: lastTrackedDistrict || undefined,
    deviceType: getDeviceType(),
    browser: getBrowser(),
    os: getOS(),
    durationSeconds,
    timestamp: new Date().toISOString(),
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

  // Persist directly to Firestore so visitor logs & locations survive container restarts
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

export async function fetchAnalyticsFromFirestore(): Promise<AnalyticsSummaryReport> {
  const path = "analytics_sessions";
  try {
    const q = query(
      collection(db, path),
      orderBy("updatedAt", "desc"),
      limit(500)
    );
    const snap = await getDocs(q);
    const sessions: ClientTrackEvent[] = snap.docs.map((d) => {
      const raw = d.data() as Record<string, unknown>;
      return {
        sessionId: String(raw.sessionId || d.id),
        page: String(raw.page || "/"),
        city: raw.city ? String(raw.city) : undefined,
        district: raw.district ? String(raw.district) : undefined,
        deviceType:
          raw.deviceType === "desktop" || raw.deviceType === "tablet"
            ? raw.deviceType
            : "mobile",
        browser: String(raw.browser || "Bilinmiyor"),
        os: String(raw.os || "Bilinmiyor"),
        durationSeconds: Number(raw.durationSeconds || 0),
        timestamp: timestampToIso(raw.updatedAt || raw.createdAt),
      };
    });

    const now = new Date();
    const todayStr = now.toISOString().split("T")[0];
    const thisMonthStr = todayStr.substring(0, 7);

    const uniqueIds = new Set<string>();
    const todayIds = new Set<string>();
    const monthIds = new Set<string>();
    const pageviews: Record<string, number> = {};
    const cities: Record<string, number> = {};
    const devices = { mobile: 0, desktop: 0, tablet: 0 };
    const dailyMap: Record<string, { visitors: Set<string>; pageviews: number }> = {};

    for (let i = 6; i >= 0; i--) {
      const d = new Date(Date.now() - i * 86400000).toISOString().split("T")[0];
      dailyMap[d] = { visitors: new Set(), pageviews: 0 };
    }

    let totalDur = 0;
    let durCount = 0;

    for (const s of sessions) {
      uniqueIds.add(s.sessionId);
      const sDate = s.timestamp.split("T")[0];
      if (sDate === todayStr) todayIds.add(s.sessionId);
      if (sDate.substring(0, 7) === thisMonthStr) monthIds.add(s.sessionId);

      if (s.durationSeconds > 0) {
        totalDur += s.durationSeconds;
        durCount++;
      }

      const pg = s.page || "/";
      pageviews[pg] = (pageviews[pg] || 0) + 1;

      const c = s.city && s.city.trim() ? s.city.trim() : "Belirtilmedi";
      cities[c] = (cities[c] || 0) + 1;

      if (s.deviceType === "mobile") devices.mobile++;
      else if (s.deviceType === "tablet") devices.tablet++;
      else devices.desktop++;

      if (!dailyMap[sDate]) {
        dailyMap[sDate] = { visitors: new Set(), pageviews: 0 };
      }
      dailyMap[sDate].visitors.add(s.sessionId);
      dailyMap[sDate].pageviews++;
    }

    const dailyTrend = Object.keys(dailyMap)
      .sort()
      .slice(-7)
      .map((d) => ({
        date: d,
        visitors: dailyMap[d].visitors.size,
        pageviews: dailyMap[d].pageviews,
      }));

    return {
      totalVisitors: uniqueIds.size,
      todayVisitors: todayIds.size,
      thisMonthVisitors: monthIds.size,
      avgDurationSeconds: durCount > 0 ? Math.round(totalDur / durCount) : 0,
      pageviews,
      cities,
      devices,
      dailyTrend,
      recentSessions: sessions.slice(0, 100),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function clearAnalyticsInFirestore(): Promise<void> {
  const path = "analytics_sessions";
  try {
    const q = query(collection(db, path), limit(500));
    const snap = await getDocs(q);
    await Promise.all(snap.docs.map((d) => deleteDoc(doc(db, path, d.id))));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
