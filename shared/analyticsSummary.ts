/**
 * Shared KVKK-Compliant Analytics Schema, Sanitizer & Aggregation Engine
 *
 * Privacy Principles (6698 sayılı KVKK):
 * - ZERO IP addresses stored or processed
 * - ZERO personal identifiers (names, emails, phones, TCKN, exact GPS coords)
 * - Ephemeral per-tab session IDs only (no cross-site or cross-session cookies)
 * - Automatic PII scrubbing on search queries before storage
 * - Turkey timezone (UTC+3 fixed) used for daily, weekly, monthly & hourly stats
 */

export type AnalyticsDeviceType = "mobile" | "desktop" | "tablet";
export type AnalyticsPlatform = "web" | "pwa" | "android_app" | "ios_app";
export type AnalyticsScreenBucket = "xs" | "sm" | "md" | "lg" | "xl";
export type AnalyticsTrafficSource =
  | "google_organic"
  | "yandex_organic"
  | "bing_organic"
  | "duckduckgo_organic"
  | "social"
  | "direct"
  | "referral"
  | "paid_campaign"
  | "native_app";

export type AnalyticsSearchOrigin = "referrer_query" | "seo_landing" | "utm_term";
export type AnalyticsPeriodKey = "today" | "7d" | "30d" | "all";

export interface AnalyticsSessionRecord {
  sessionId: string;
  page: string;
  landingPage?: string;
  city?: string;
  district?: string;
  lang?: string;
  browserLang?: string;
  deviceType: AnalyticsDeviceType;
  browser?: string;
  os?: string;
  platform?: AnalyticsPlatform;
  screenBucket?: AnalyticsScreenBucket;
  trafficSource?: AnalyticsTrafficSource;
  referrerDomain?: string;
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
  entrySearchTerm?: string;
  entrySearchOrigin?: AnalyticsSearchOrigin;
  siteSearchTerm?: string;
  pageCount?: number;
  durationSeconds: number;
  timestamp: string;
  createdAt?: string;
}

export interface AnalyticsTrendPoint {
  key: string;
  label: string;
  date: string; // Kept for backward compatibility with dailyTrend consumers
  visitors: number;
  pageviews: number;
}

export interface AnalyticsHourlyPoint {
  hour: string; // "00" .. "23"
  visitors: number;
  isNightShift: boolean; // 19:00 - 08:59 Turkey time
}

export interface AnalyticsSearchEntry {
  term: string;
  count: number;
  origin: AnalyticsSearchOrigin | "site_search";
}

export interface AnalyticsSummaryReport {
  period: AnalyticsPeriodKey;
  generatedAt: string;
  kvkkCompliant: true;
  // Global snapshot KPIs (always computed across all loaded sessions)
  totalVisitors: number;
  todayVisitors: number;
  thisWeekVisitors: number;
  thisMonthVisitors: number;
  // Period-filtered KPIs
  periodVisitors: number;
  periodPageviews: number;
  avgDurationSeconds: number;
  avgPagesPerSession: number;
  mobileSharePercent: number;
  // Time-series trends (Turkey time)
  dailyTrend: AnalyticsTrendPoint[]; // Last 14 days
  weeklyTrend: AnalyticsTrendPoint[]; // Last 8 weeks
  monthlyTrend: AnalyticsTrendPoint[]; // Last 6 months
  hourlyDistribution: AnalyticsHourlyPoint[]; // 00..23 Turkey time
  // Detailed breakdowns (filtered by selected period)
  languages: Record<string, number>;
  browserLanguages: Record<string, number>;
  devices: {
    mobile: number;
    desktop: number;
    tablet: number;
  };
  osBreakdown: Record<string, number>;
  browsers: Record<string, number>;
  platforms: Record<string, number>;
  screenBuckets: Record<string, number>;
  trafficSources: Record<string, number>;
  referrerDomains: Record<string, number>;
  utmCampaigns: Record<string, number>;
  entrySearches: AnalyticsSearchEntry[];
  siteSearches: AnalyticsSearchEntry[];
  landingPages: Record<string, number>;
  pageviews: Record<string, number>;
  cities: Record<string, number>;
  districts: Record<string, number>;
  recentSessions: AnalyticsSessionRecord[];
}

export const SUPPORTED_ANALYTICS_LANGS = new Set([
  "tr",
  "en",
  "de",
  "ar",
  "ru",
  "fr",
  "fa",
  "nl",
  "pl",
  "uk",
  "ro",
  "it",
  "es",
  "zh",
  "ka",
]);

export const VALID_PLATFORMS = new Set<AnalyticsPlatform>([
  "web",
  "pwa",
  "android_app",
  "ios_app",
]);

export const VALID_SCREEN_BUCKETS = new Set<AnalyticsScreenBucket>([
  "xs",
  "sm",
  "md",
  "lg",
  "xl",
]);

export const VALID_TRAFFIC_SOURCES = new Set<AnalyticsTrafficSource>([
  "google_organic",
  "yandex_organic",
  "bing_organic",
  "duckduckgo_organic",
  "social",
  "direct",
  "referral",
  "paid_campaign",
  "native_app",
]);

export const VALID_SEARCH_ORIGINS = new Set<AnalyticsSearchOrigin>([
  "referrer_query",
  "seo_landing",
  "utm_term",
]);

export const LANGUAGE_LABELS: Record<string, string> = {
  tr: "Türkçe (TR)",
  en: "İngilizce (EN)",
  de: "Almanca (DE)",
  ar: "Arapça (AR)",
  ru: "Rusça (RU)",
  fr: "Fransızca (FR)",
  fa: "Farsça (FA)",
  nl: "Felemenkçe (NL)",
  pl: "Lehçe (PL)",
  uk: "Ukraynaca (UK)",
  ro: "Rumence (RO)",
  it: "İtalyanca (IT)",
  es: "İspanyolca (ES)",
  zh: "Çince (ZH)",
  ka: "Gürcüce (KA)",
};

export const TRAFFIC_SOURCE_LABELS: Record<string, string> = {
  google_organic: "Google Arama",
  yandex_organic: "Yandex Arama",
  bing_organic: "Bing Arama",
  duckduckgo_organic: "DuckDuckGo",
  social: "Sosyal Medya",
  direct: "Doğrudan Giriş",
  referral: "Diğer Siteler (Referans)",
  paid_campaign: "Kampanya / Reklam (UTM)",
  native_app: "Mobil Uygulama",
};

export const PLATFORM_DISPLAY_LABELS: Record<string, string> = {
  web: "Mobil / Masaüstü Web",
  pwa: "PWA (Ana Ekran)",
  android_app: "Android Uygulama",
  ios_app: "iOS Uygulama",
};

export const SCREEN_BUCKET_LABELS: Record<string, string> = {
  xs: "Küçük Telefon (<480px)",
  sm: "Büyük Telefon (480–767px)",
  md: "Tablet (768–1023px)",
  lg: "Dizüstü (1024–1439px)",
  xl: "Geniş Ekran (1440px+)",
};

const TR_OFFSET_MS = 3 * 60 * 60 * 1000; // Europe/Istanbul is permanently UTC+3
const TR_MONTH_SHORT = ["Oca", "Şub", "Mar", "Nis", "May", "Haz", "Tem", "Ağu", "Eyl", "Eki", "Kas", "Ara"];

/**
 * Scrubs any potentially sensitive personal data (emails, phone numbers, TCKN/long numeric IDs, URLs)
 * before a search query is stored. Strictly KVKK-compliant.
 */
export function sanitizeSearchTerm(raw: unknown, maxLen = 80): string {
  if (typeof raw !== "string") return "";
  let cleaned = raw
    .replace(/https?:\/\/\S+/gi, " ")
    .replace(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g, " ")
    // Strip phone numbers, TCKN, credit cards, or any 8+ digit token (with optional spaces/dashes/parens)
    .replace(/(?:\+?\d[\d\s\-().]{6,}\d)/g, (match) => {
      const digits = match.replace(/\D/g, "");
      return digits.length >= 8 ? " " : match;
    })
    .replace(/[<>"{}|\\^`[\]]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  if (cleaned.length > maxLen) {
    cleaned = cleaned.slice(0, maxLen).trim();
  }
  return cleaned.length >= 2 ? cleaned : "";
}

/**
 * Strips query string and hash from a pathname so no accidental tokens/PII leak into page logs.
 */
export function sanitizePathname(raw: unknown, maxLen = 200): string {
  if (typeof raw !== "string") return "/";
  const base = raw.split(/[?#]/)[0].trim();
  if (!base) return "/";
  const normalized = base.startsWith("/") ? base : `/${base}`;
  return normalized.slice(0, maxLen);
}

/**
 * Normalizes a short safe ASCII/token string (utm params, referrer domain, browser lang).
 */
export function sanitizeShortToken(raw: unknown, maxLen = 60): string {
  if (typeof raw !== "string") return "";
  return raw
    .replace(/[\r\n\t<>"{}|\\^`]/g, "")
    .trim()
    .slice(0, maxLen);
}

/**
 * Extracts only the hostname from a referrer URL (never query strings or paths).
 */
export function extractReferrerDomain(referrerUrl: string, currentHost?: string): string {
  if (!referrerUrl) return "direct";
  try {
    const parsed = new URL(referrerUrl);
    const host = parsed.hostname.toLowerCase().replace(/^www\./, "");
    if (!host) return "direct";
    if (currentHost && host === currentHost.toLowerCase().replace(/^www\./, "")) {
      return "direct";
    }
    return host.slice(0, 80);
  } catch {
    return "direct";
  }
}

/**
 * Extracts KVKK-scrubbed search query parameter from a referrer URL if present
 * (e.g., Yandex `?text=`, Bing/Google/DDG `?q=`, Yahoo `?p=`).
 */
export function extractSearchQueryFromReferrer(referrerUrl: string): string {
  if (!referrerUrl) return "";
  try {
    const parsed = new URL(referrerUrl);
    const candidate =
      parsed.searchParams.get("q") ||
      parsed.searchParams.get("text") ||
      parsed.searchParams.get("p") ||
      parsed.searchParams.get("query") ||
      "";
    return sanitizeSearchTerm(candidate, 80);
  } catch {
    return "";
  }
}

/**
 * Classifies traffic source from referrer domain, UTM params, and native platform.
 */
export function classifyTrafficSource(params: {
  referrerDomain?: string;
  utmSource?: string;
  utmMedium?: string;
  platform?: AnalyticsPlatform;
}): AnalyticsTrafficSource {
  if (params.platform === "android_app" || params.platform === "ios_app") {
    return "native_app";
  }
  const med = (params.utmMedium || "").toLowerCase();
  const src = (params.utmSource || "").toLowerCase();
  if (med && /(cpc|ppc|paid|ads|display|banner|campaign|sponsored)/.test(med)) {
    return "paid_campaign";
  }
  if (src && /(google|googleads|adwords)/.test(src) && med) {
    return "paid_campaign";
  }

  const dom = (params.referrerDomain || "").toLowerCase();
  if (!dom || dom === "direct") {
    if (src) {
      if (src.includes("google")) return "google_organic";
      if (src.includes("yandex")) return "yandex_organic";
      if (src.includes("bing")) return "bing_organic";
      if (/(instagram|facebook|twitter|x\.com|tiktok|youtube|whatsapp|t\.me|telegram|linkedin|reddit)/.test(src)) {
        return "social";
      }
      return "paid_campaign";
    }
    return "direct";
  }

  if (/(^|\.)google\./.test(dom) || dom === "android-app" || dom.includes("googlequicksearchbox")) {
    return "google_organic";
  }
  if (/(^|\.)yandex\./.test(dom) || dom === "ya.ru") {
    return "yandex_organic";
  }
  if (/(^|\.)bing\.com$/.test(dom)) {
    return "bing_organic";
  }
  if (/(^|\.)duckduckgo\.com$/.test(dom)) {
    return "duckduckgo_organic";
  }
  if (
    /(facebook|fb\.com|instagram|t\.co|twitter|x\.com|linkedin|tiktok|youtube|youtu\.be|pinterest|reddit|whatsapp|telegram|t\.me|eksisozluk)/.test(
      dom
    )
  ) {
    return "social";
  }
  return "referral";
}

/**
 * Detects UI language from a URL pathname (e.g. "/en/..." -> "en", default "tr").
 */
export function detectLangFromPath(pathname: string): string {
  const clean = sanitizePathname(pathname).toLowerCase();
  const seg = clean.split("/").filter(Boolean)[0] || "";
  if (SUPPORTED_ANALYTICS_LANGS.has(seg)) {
    return seg;
  }
  return "tr";
}

/**
 * Infers human-readable search intent from an SEO landing page path.
 * Helpful when search engines (like Google) omit `?q=` via HTTPS referrer policy.
 */
export function inferSearchIntentFromPath(pathname: string): string {
  const clean = sanitizePathname(pathname).toLowerCase().replace(/\/+$/, "") || "/";
  if (clean === "/") return "nöbetçi eczane (ana sayfa)";

  const segments = clean.split("/").filter(Boolean);
  const first = segments[0];
  const isLocalized = SUPPORTED_ANALYTICS_LANGS.has(first) && first !== "tr";
  const langTag = isLocalized ? first.toUpperCase() : "";
  const rest = isLocalized ? segments.slice(1) : segments;

  if (rest.length === 0) {
    return isLocalized ? `duty pharmacy turkey (${langTag})` : "nöbetçi eczane (ana sayfa)";
  }

  const joined = rest.join("/");

  // Known high-intent pages
  if (joined === "en-yakin-eczane") return "en yakın nöbetçi eczane";
  if (joined === "en-yakin-hastaneler") return "en yakın hastaneler";
  if (joined === "nobetci-eczaneler") return "türkiye nöbetçi eczaneler";
  if (joined === "ilac-rehberi" || joined === "blog") return "ilaç rehberi";
  if (joined === "nobetci-eczane-mobil-uygulama") return "nöbetçi eczane mobil uygulama";
  if (joined === "iletisim") return "iletişim";
  if (joined === "hakkimizda") return "hakkımızda";
  if (joined.includes("medicine-guide") || joined.includes("ilac")) {
    return isLocalized ? `turkey medicine guide (${langTag})` : "ilaç rehberi";
  }
  if (
    joined.includes("pharmacy-near-me") ||
    joined.includes("apotheke-in-der-naehe") ||
    joined.includes("saydaliya") ||
    joined.includes("apteka") ||
    joined.includes("pharmacie")
  ) {
    const readable = decodeURIComponent(joined.replace(/\//g, " ").replace(/-/g, " ")).trim();
    return sanitizeSearchTerm(isLocalized ? `${readable} (${langTag})` : readable, 80);
  }

  // City / District duty pharmacy SEO routes
  // e.g. /istanbul/kadikoy-nobetci-eczane or /istanbul-nobetci-eczane or /en/antalya/alanya-duty-pharmacy
  const readableSlug = rest
    .map((part) => {
      try {
        return decodeURIComponent(part);
      } catch {
        return part;
      }
    })
    .join(" ")
    .replace(/-/g, " ")
    .replace(/\bnobetci eczane\b/g, "nöbetçi eczane")
    .replace(/\s+/g, " ")
    .trim();

  const labeled = isLocalized ? `${readableSlug} (${langTag})` : readableSlug;
  return sanitizeSearchTerm(labeled, 80);
}

/**
 * Converts an ISO timestamp into Turkey (UTC+3) date components.
 */
export function getTurkeyTimeParts(isoOrMs: string | number): {
  dateKey: string; // YYYY-MM-DD
  monthKey: string; // YYYY-MM
  weekStartKey: string; // Monday YYYY-MM-DD
  hour: number; // 0..23
  ms: number;
} {
  const parsedMs = typeof isoOrMs === "number" ? isoOrMs : Date.parse(isoOrMs);
  const safeMs = Number.isFinite(parsedMs) ? parsedMs : Date.now();
  const trDate = new Date(safeMs + TR_OFFSET_MS);

  const y = trDate.getUTCFullYear();
  const m = trDate.getUTCMonth() + 1;
  const d = trDate.getUTCDate();
  const hour = trDate.getUTCHours();

  const pad = (n: number) => String(n).padStart(2, "0");
  const dateKey = `${y}-${pad(m)}-${pad(d)}`;
  const monthKey = `${y}-${pad(m)}`;

  // Compute Monday of that Turkey calendar week
  const dow = trDate.getUTCDay(); // 0=Sun .. 6=Sat
  const diffToMonday = dow === 0 ? -6 : 1 - dow;
  const mondayDate = new Date(Date.UTC(y, m - 1, d + diffToMonday));
  const weekStartKey = `${mondayDate.getUTCFullYear()}-${pad(mondayDate.getUTCMonth() + 1)}-${pad(
    mondayDate.getUTCDate()
  )}`;

  return { dateKey, monthKey, weekStartKey, hour, ms: safeMs };
}

function formatDayShortLabel(dateKey: string): string {
  const [, mm, dd] = dateKey.split("-");
  const mIdx = Math.max(0, Math.min(11, Number(mm) - 1));
  return `${Number(dd)} ${TR_MONTH_SHORT[mIdx]}`;
}

function formatWeekLabel(mondayKey: string): string {
  const [y, m, d] = mondayKey.split("-").map(Number);
  const start = new Date(Date.UTC(y, m - 1, d));
  const end = new Date(Date.UTC(y, m - 1, d + 6));
  const sLabel = `${start.getUTCDate()} ${TR_MONTH_SHORT[start.getUTCMonth()]}`;
  const eLabel = `${end.getUTCDate()} ${TR_MONTH_SHORT[end.getUTCMonth()]}`;
  return `${sLabel}–${eLabel}`;
}

function formatMonthLabel(monthKey: string): string {
  const [y, m] = monthKey.split("-").map(Number);
  const mIdx = Math.max(0, Math.min(11, m - 1));
  return `${TR_MONTH_SHORT[mIdx]} ${y}`;
}

/**
 * Deduplicates and merges two arrays of session records by sessionId (e.g. Firestore + Express),
 * keeping the richer metadata & higher duration/pageCount. Never includes IP addresses.
 */
export function mergeSessionRecords(
  primary: AnalyticsSessionRecord[],
  secondary: AnalyticsSessionRecord[]
): AnalyticsSessionRecord[] {
  const byId = new Map<string, AnalyticsSessionRecord>();

  const upsert = (rec: AnalyticsSessionRecord) => {
    if (!rec || !rec.sessionId) return;
    const prev = byId.get(rec.sessionId);
    if (!prev) {
      byId.set(rec.sessionId, { ...rec });
      return;
    }
    const prevTs = Date.parse(prev.timestamp || "") || 0;
    const nextTs = Date.parse(rec.timestamp || "") || 0;
    const latest = nextTs >= prevTs ? rec : prev;
    const earlier = nextTs >= prevTs ? prev : rec;

    byId.set(rec.sessionId, {
      sessionId: rec.sessionId,
      page: latest.page || earlier.page || "/",
      landingPage: earlier.landingPage || latest.landingPage || earlier.page || latest.page || "/",
      city: latest.city || earlier.city,
      district: latest.district || earlier.district,
      lang: latest.lang || earlier.lang,
      browserLang: latest.browserLang || earlier.browserLang,
      deviceType: latest.deviceType || earlier.deviceType || "mobile",
      browser: latest.browser || earlier.browser,
      os: latest.os || earlier.os,
      platform: latest.platform || earlier.platform,
      screenBucket: latest.screenBucket || earlier.screenBucket,
      trafficSource: earlier.trafficSource || latest.trafficSource,
      referrerDomain: earlier.referrerDomain || latest.referrerDomain,
      utmSource: earlier.utmSource || latest.utmSource,
      utmMedium: earlier.utmMedium || latest.utmMedium,
      utmCampaign: earlier.utmCampaign || latest.utmCampaign,
      entrySearchTerm: earlier.entrySearchTerm || latest.entrySearchTerm,
      entrySearchOrigin: earlier.entrySearchOrigin || latest.entrySearchOrigin,
      siteSearchTerm: latest.siteSearchTerm || earlier.siteSearchTerm,
      pageCount: Math.max(prev.pageCount || 1, rec.pageCount || 1),
      durationSeconds: Math.max(prev.durationSeconds || 0, rec.durationSeconds || 0),
      timestamp: latest.timestamp || earlier.timestamp,
      createdAt: earlier.createdAt || latest.createdAt || earlier.timestamp,
    });
  };

  for (const r of primary) upsert(r);
  for (const r of secondary) upsert(r);

  return Array.from(byId.values()).sort(
    (a, b) => (Date.parse(b.timestamp || "") || 0) - (Date.parse(a.timestamp || "") || 0)
  );
}

/**
 * Builds a complete, KVKK-compliant analytics summary with daily, weekly, monthly,
 * hourly, language, device/OS/browser/platform, traffic source, and search breakdowns.
 */
export function buildAnalyticsReport(
  rawSessions: AnalyticsSessionRecord[],
  period: AnalyticsPeriodKey = "all",
  nowMs: number = Date.now()
): AnalyticsSummaryReport {
  // Always deduplicate by sessionId first so heartbeats never double-count visitors or devices
  const deduped = mergeSessionRecords(rawSessions, []);

  const nowParts = getTurkeyTimeParts(nowMs);
  const todayDateKey = nowParts.dateKey;
  const thisMonthKey = nowParts.monthKey;

  // Build rolling window date sets in Turkey time
  const last7DateKeys = new Set<string>();
  const last14DateKeys: string[] = [];
  const last30DateKeys = new Set<string>();

  for (let i = 29; i >= 0; i--) {
    const dk = getTurkeyTimeParts(nowMs - i * 86400000).dateKey;
    last30DateKeys.add(dk);
    if (i < 14) last14DateKeys.push(dk);
    if (i < 7) last7DateKeys.add(dk);
  }

  // Last 8 weeks (Monday keys)
  const last8WeekKeys: string[] = [];
  const seenWeeks = new Set<string>();
  for (let w = 7; w >= 0; w--) {
    const wk = getTurkeyTimeParts(nowMs - w * 7 * 86400000).weekStartKey;
    if (!seenWeeks.has(wk)) {
      seenWeeks.add(wk);
      last8WeekKeys.push(wk);
    }
  }

  // Last 6 months (YYYY-MM)
  const last6MonthKeys: string[] = [];
  const [curYear, curMonth] = thisMonthKey.split("-").map(Number);
  for (let m = 5; m >= 0; m--) {
    const dt = new Date(Date.UTC(curYear, curMonth - 1 - m, 1));
    const mk = `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, "0")}`;
    last6MonthKeys.push(mk);
  }

  // Initialize trend buckets
  const dailyMap: Record<string, { visitors: number; pageviews: number }> = {};
  for (const dk of last14DateKeys) dailyMap[dk] = { visitors: 0, pageviews: 0 };

  const weeklyMap: Record<string, { visitors: number; pageviews: number }> = {};
  for (const wk of last8WeekKeys) weeklyMap[wk] = { visitors: 0, pageviews: 0 };

  const monthlyMap: Record<string, { visitors: number; pageviews: number }> = {};
  for (const mk of last6MonthKeys) monthlyMap[mk] = { visitors: 0, pageviews: 0 };

  // Global snapshot counts
  let todayVisitors = 0;
  let thisWeekVisitors = 0;
  let thisMonthVisitors = 0;

  // Filter sessions for the active period while populating global KPIs & trends
  const periodSessions: AnalyticsSessionRecord[] = [];

  for (const s of deduped) {
    const parts = getTurkeyTimeParts(s.timestamp || s.createdAt || nowMs);
    const pv = Math.max(1, Math.min(500, Math.round(Number(s.pageCount) || 1)));

    if (parts.dateKey === todayDateKey) todayVisitors++;
    if (last7DateKeys.has(parts.dateKey)) thisWeekVisitors++;
    if (parts.monthKey === thisMonthKey) thisMonthVisitors++;

    if (dailyMap[parts.dateKey]) {
      dailyMap[parts.dateKey].visitors += 1;
      dailyMap[parts.dateKey].pageviews += pv;
    }
    if (weeklyMap[parts.weekStartKey]) {
      weeklyMap[parts.weekStartKey].visitors += 1;
      weeklyMap[parts.weekStartKey].pageviews += pv;
    }
    if (monthlyMap[parts.monthKey]) {
      monthlyMap[parts.monthKey].visitors += 1;
      monthlyMap[parts.monthKey].pageviews += pv;
    }

    const inPeriod =
      period === "all" ||
      (period === "today" && parts.dateKey === todayDateKey) ||
      (period === "7d" && last7DateKeys.has(parts.dateKey)) ||
      (period === "30d" && last30DateKeys.has(parts.dateKey));

    if (inPeriod) {
      periodSessions.push(s);
    }
  }

  // Detailed breakdowns on periodSessions
  const hourlyCounts = new Array<number>(24).fill(0);
  const languages: Record<string, number> = {};
  const browserLanguages: Record<string, number> = {};
  const devices = { mobile: 0, desktop: 0, tablet: 0 };
  const osBreakdown: Record<string, number> = {};
  const browsers: Record<string, number> = {};
  const platforms: Record<string, number> = {};
  const screenBuckets: Record<string, number> = {};
  const trafficSources: Record<string, number> = {};
  const referrerDomains: Record<string, number> = {};
  const utmCampaigns: Record<string, number> = {};
  const entrySearchMap = new Map<string, { term: string; count: number; origin: AnalyticsSearchOrigin }>();
  const siteSearchMap = new Map<string, number>();
  const landingPages: Record<string, number> = {};
  const pageviews: Record<string, number> = {};
  const cities: Record<string, number> = {};
  const districts: Record<string, number> = {};

  let totalDuration = 0;
  let durationCount = 0;
  let totalPageviews = 0;

  for (const s of periodSessions) {
    const parts = getTurkeyTimeParts(s.timestamp || s.createdAt || nowMs);
    hourlyCounts[parts.hour] += 1;

    const pv = Math.max(1, Math.min(500, Math.round(Number(s.pageCount) || 1)));
    totalPageviews += pv;

    if (s.durationSeconds > 0) {
      totalDuration += s.durationSeconds;
      durationCount++;
    }

    // Site language (fallback to path detection for legacy docs)
    const siteLang =
      s.lang && SUPPORTED_ANALYTICS_LANGS.has(s.lang.toLowerCase())
        ? s.lang.toLowerCase()
        : detectLangFromPath(s.landingPage || s.page || "/");
    languages[siteLang] = (languages[siteLang] || 0) + 1;

    // Browser language
    const bLang = s.browserLang ? sanitizeShortToken(s.browserLang, 20) : "Belirtilmedi";
    browserLanguages[bLang] = (browserLanguages[bLang] || 0) + 1;

    // Device / OS / Browser / Platform / Screen
    if (s.deviceType === "desktop") devices.desktop++;
    else if (s.deviceType === "tablet") devices.tablet++;
    else devices.mobile++;

    const osName = s.os && s.os.trim() ? s.os.trim() : "Bilinmiyor";
    osBreakdown[osName] = (osBreakdown[osName] || 0) + 1;

    const brName = s.browser && s.browser.trim() ? s.browser.trim() : "Bilinmiyor";
    browsers[brName] = (browsers[brName] || 0) + 1;

    const plat = s.platform && VALID_PLATFORMS.has(s.platform) ? s.platform : "web";
    platforms[plat] = (platforms[plat] || 0) + 1;

    if (s.screenBucket && VALID_SCREEN_BUCKETS.has(s.screenBucket)) {
      screenBuckets[s.screenBucket] = (screenBuckets[s.screenBucket] || 0) + 1;
    }

    // Traffic Source & Referrer Domain
    const refDom = s.referrerDomain ? s.referrerDomain.toLowerCase() : "direct";
    const tSource =
      s.trafficSource && VALID_TRAFFIC_SOURCES.has(s.trafficSource)
        ? s.trafficSource
        : classifyTrafficSource({
            referrerDomain: refDom,
            utmSource: s.utmSource,
            utmMedium: s.utmMedium,
            platform: plat,
          });
    trafficSources[tSource] = (trafficSources[tSource] || 0) + 1;
    referrerDomains[refDom] = (referrerDomains[refDom] || 0) + 1;

    if (s.utmCampaign || s.utmSource) {
      const utmLabel = [s.utmSource, s.utmMedium, s.utmCampaign].filter(Boolean).join(" / ");
      if (utmLabel) {
        utmCampaigns[utmLabel] = (utmCampaigns[utmLabel] || 0) + 1;
      }
    }

    // Entry Search Term (explicit referrer query / UTM term / SEO landing intent)
    const cleanLanding = sanitizePathname(s.landingPage || s.page || "/");
    const explicitEntry = sanitizeSearchTerm(s.entrySearchTerm || "", 80);
    const resolvedEntry = explicitEntry || inferSearchIntentFromPath(cleanLanding);
    const resolvedOrigin: AnalyticsSearchOrigin =
      explicitEntry && s.entrySearchOrigin && VALID_SEARCH_ORIGINS.has(s.entrySearchOrigin)
        ? s.entrySearchOrigin
        : explicitEntry
        ? "referrer_query"
        : "seo_landing";

    if (resolvedEntry) {
      const key = `${resolvedOrigin}::${resolvedEntry.toLowerCase()}`;
      const existing = entrySearchMap.get(key);
      if (existing) {
        existing.count += 1;
      } else {
        entrySearchMap.set(key, { term: resolvedEntry, count: 1, origin: resolvedOrigin });
      }
    }

    // In-site Search Term (medicine, hospital, pharmacy filter)
    const cleanSiteSearch = sanitizeSearchTerm(s.siteSearchTerm || "", 80);
    if (cleanSiteSearch) {
      const lowerKey = cleanSiteSearch.toLowerCase();
      siteSearchMap.set(lowerKey, (siteSearchMap.get(lowerKey) || 0) + 1);
    }

    // Pages & Location
    landingPages[cleanLanding] = (landingPages[cleanLanding] || 0) + 1;
    const cleanPage = sanitizePathname(s.page || "/");
    pageviews[cleanPage] = (pageviews[cleanPage] || 0) + pv;

    const cityName = s.city && s.city.trim() ? s.city.trim() : "Belirtilmedi";
    cities[cityName] = (cities[cityName] || 0) + 1;

    if (s.district && s.district.trim() && s.district.trim() !== "Tümü") {
      const distLabel = s.city ? `${s.city.trim()} / ${s.district.trim()}` : s.district.trim();
      districts[distLabel] = (districts[distLabel] || 0) + 1;
    }
  }

  const dailyTrend: AnalyticsTrendPoint[] = last14DateKeys.map((dk) => ({
    key: dk,
    date: dk,
    label: formatDayShortLabel(dk),
    visitors: dailyMap[dk]?.visitors || 0,
    pageviews: dailyMap[dk]?.pageviews || 0,
  }));

  const weeklyTrend: AnalyticsTrendPoint[] = last8WeekKeys.map((wk) => ({
    key: wk,
    date: wk,
    label: formatWeekLabel(wk),
    visitors: weeklyMap[wk]?.visitors || 0,
    pageviews: weeklyMap[wk]?.pageviews || 0,
  }));

  const monthlyTrend: AnalyticsTrendPoint[] = last6MonthKeys.map((mk) => ({
    key: mk,
    date: mk,
    label: formatMonthLabel(mk),
    visitors: monthlyMap[mk]?.visitors || 0,
    pageviews: monthlyMap[mk]?.pageviews || 0,
  }));

  const hourlyDistribution: AnalyticsHourlyPoint[] = hourlyCounts.map((visitors, h) => ({
    hour: `${String(h).padStart(2, "0")}:00`,
    visitors,
    isNightShift: h >= 19 || h < 9,
  }));

  const entrySearches: AnalyticsSearchEntry[] = Array.from(entrySearchMap.values())
    .sort((a, b) => b.count - a.count)
    .slice(0, 25);

  const siteSearches: AnalyticsSearchEntry[] = Array.from(siteSearchMap.entries())
    .map(([term, count]) => ({ term, count, origin: "site_search" as const }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 25);

  const periodVisitors = periodSessions.length;
  const mobileSharePercent =
    periodVisitors > 0 ? Math.round(((devices.mobile + devices.tablet) / periodVisitors) * 100) : 0;

  return {
    period,
    generatedAt: new Date(nowMs).toISOString(),
    kvkkCompliant: true,
    totalVisitors: deduped.length,
    todayVisitors,
    thisWeekVisitors,
    thisMonthVisitors,
    periodVisitors,
    periodPageviews: totalPageviews,
    avgDurationSeconds: durationCount > 0 ? Math.round(totalDuration / durationCount) : 0,
    avgPagesPerSession: periodVisitors > 0 ? Number((totalPageviews / periodVisitors).toFixed(1)) : 0,
    mobileSharePercent,
    dailyTrend,
    weeklyTrend,
    monthlyTrend,
    hourlyDistribution,
    languages,
    browserLanguages,
    devices,
    osBreakdown,
    browsers,
    platforms,
    screenBuckets,
    trafficSources,
    referrerDomains,
    utmCampaigns,
    entrySearches,
    siteSearches,
    landingPages,
    pageviews,
    cities,
    districts,
    recentSessions: periodSessions.slice(0, 120),
  };
}
