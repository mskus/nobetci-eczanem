import crypto from "crypto";
import fs from "fs";
import path from "path";
import {
  buildAnalyticsReport,
  mergeSessionRecords,
  sanitizePathname,
  sanitizeSearchTerm,
  sanitizeShortToken,
  SUPPORTED_ANALYTICS_LANGS,
  VALID_PLATFORMS,
  VALID_SCREEN_BUCKETS,
  VALID_SEARCH_ORIGINS,
  VALID_TRAFFIC_SOURCES,
  type AnalyticsPeriodKey,
  type AnalyticsPlatform,
  type AnalyticsScreenBucket,
  type AnalyticsSearchOrigin,
  type AnalyticsSessionRecord,
  type AnalyticsSummaryReport,
  type AnalyticsTrafficSource,
} from "../../shared/analyticsSummary";

const DATA_DIR = path.resolve(process.cwd(), "server", "runtime");
const LEGACY_DATA_DIR = path.resolve(process.cwd(), "server", "data");
const MOBILE_UPLOAD_DIR = path.resolve(process.cwd(), "server", "runtime", "uploads", "mobile");
const LEGACY_MOBILE_UPLOAD_DIR = path.resolve(process.cwd(), "server", "uploads", "mobile");

// Ephemeral in-memory fallback for session signing (never written to disk)
const RUNTIME_SESSION_SECRET =
  process.env.ADMIN_SESSION_SECRET && process.env.ADMIN_SESSION_SECRET.trim().length >= 16
    ? process.env.ADMIN_SESSION_SECRET.trim()
    : crypto.randomBytes(32).toString("hex");

const SESSION_TTL_MS = 8 * 60 * 60 * 1000; // 8 hours
const revokedJtis = new Set<string>();
let globalSessionEpoch = Date.now();

// --- Encryption at rest (AES-256-GCM when ADMIN_ENCRYPTION_KEY is configured) ---
function getAtRestKey(): Buffer | null {
  const raw = process.env.ADMIN_ENCRYPTION_KEY?.trim();
  if (!raw || raw.length < 8) return null;
  return crypto.createHash("sha256").update(raw).digest();
}

interface EncryptedEnvelope {
  __enc: "aes-256-gcm";
  iv: string;
  tag: string;
  data: string;
}

function encryptPayload(plaintext: string): string {
  const key = getAtRestKey();
  if (!key) return plaintext;
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  const env: EncryptedEnvelope = {
    __enc: "aes-256-gcm",
    iv: iv.toString("base64"),
    tag: tag.toString("base64"),
    data: encrypted.toString("base64"),
  };
  return JSON.stringify(env, null, 2);
}

function decryptPayload(raw: string): string {
  try {
    const parsed = JSON.parse(raw);
    if (parsed && parsed.__enc === "aes-256-gcm" && parsed.iv && parsed.tag && parsed.data) {
      const key = getAtRestKey();
      if (!key) {
        throw new Error("ADMIN_ENCRYPTION_KEY is required to read encrypted admin store");
      }
      const decipher = crypto.createDecipheriv(
        "aes-256-gcm",
        key,
        Buffer.from(parsed.iv, "base64")
      );
      decipher.setAuthTag(Buffer.from(parsed.tag, "base64"));
      const decrypted = Buffer.concat([
        decipher.update(Buffer.from(parsed.data, "base64")),
        decipher.final(),
      ]);
      return decrypted.toString("utf8");
    }
  } catch (err: any) {
    if (err?.message?.includes("ADMIN_ENCRYPTION_KEY")) throw err;
  }
  return raw;
}

function ensureFile<T>(filename: string, defaultData: T, encryptAtRest = false): T {
  try {
    const primaryPath = path.join(DATA_DIR, filename);
    const legacyPath = path.join(LEGACY_DATA_DIR, filename);
    const filePath = fs.existsSync(primaryPath)
      ? primaryPath
      : fs.existsSync(legacyPath)
      ? legacyPath
      : null;
    if (!filePath) {
      return defaultData;
    }
    const raw = fs.readFileSync(filePath, "utf-8");
    const decrypted = encryptAtRest ? decryptPayload(raw) : raw;
    return JSON.parse(decrypted) as T;
  } catch (err) {
    console.error(`Error reading ${filename}:`, err);
    return defaultData;
  }
}

function saveFile<T>(filename: string, data: T, encryptAtRest = false) {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const filePath = path.join(DATA_DIR, filename);
    const serialized = JSON.stringify(data, null, 2);
    fs.writeFileSync(filePath, encryptAtRest ? encryptPayload(serialized) : serialized, {
      encoding: "utf-8",
      mode: 0o600,
    });
  } catch (err) {
    console.error(`Error saving ${filename}:`, err);
  }
}

// --- 1. Hardened Admin Authentication (scrypt + env override + HMAC Bearer sessions) ---
export interface AdminAuthData {
  passwordHash: string | null; // format: scrypt$<saltHex>$<derivedHex>
  secretRoute: string;
  lastLoginAt: string | null;
  updatedAt: string | null;
}

const EMPTY_AUTH: AdminAuthData = {
  passwordHash: null,
  secretRoute: "/yonetim-kapisi-2026",
  lastLoginAt: null,
  updatedAt: null,
};

export function hashPasswordScrypt(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `scrypt$${salt}$${derived}`;
}

export function verifyPasswordScrypt(password: string, storedHash: string): boolean {
  if (!password || !storedHash || !storedHash.startsWith("scrypt$")) return false;
  const parts = storedHash.split("$");
  if (parts.length !== 3) return false;
  const [, salt, hexKey] = parts;
  if (!salt || !hexKey) return false;
  try {
    const candidate = crypto.scryptSync(password, salt, 64);
    const expected = Buffer.from(hexKey, "hex");
    if (candidate.length !== expected.length) return false;
    return crypto.timingSafeEqual(candidate, expected);
  } catch {
    return false;
  }
}

function constantTimeStringEqual(a: string, b: string): boolean {
  const hashA = crypto.createHash("sha256").update(a).digest();
  const hashB = crypto.createHash("sha256").update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

export function getAdminAuth(): AdminAuthData {
  const data = ensureFile<AdminAuthData>("admin_auth.json", EMPTY_AUTH, true);
  // Reject any legacy unhashed plaintext entry so only real scrypt hashes are accepted
  if (data.passwordHash && !data.passwordHash.startsWith("scrypt$")) {
    return { ...data, passwordHash: null };
  }
  return data;
}

export function getAdminAuthStatus(): {
  configured: boolean;
  mode: "env_configured" | "stored_hash" | "setup_required";
  encryptionAtRest: boolean;
  secretRoute: string;
  lastLoginAt: string | null;
} {
  const envPw = process.env.ADMIN_PASSWORD?.trim();
  const stored = getAdminAuth();
  if (envPw && envPw.length > 0) {
    return {
      configured: true,
      mode: "env_configured",
      encryptionAtRest: Boolean(getAtRestKey()),
      secretRoute: stored.secretRoute || "/yonetim-kapisi-2026",
      lastLoginAt: stored.lastLoginAt,
    };
  }
  if (stored.passwordHash && stored.passwordHash.startsWith("scrypt$")) {
    return {
      configured: true,
      mode: "stored_hash",
      encryptionAtRest: Boolean(getAtRestKey()),
      secretRoute: stored.secretRoute || "/yonetim-kapisi-2026",
      lastLoginAt: stored.lastLoginAt,
    };
  }
  return {
    configured: false,
    mode: "setup_required",
    encryptionAtRest: Boolean(getAtRestKey()),
    secretRoute: stored.secretRoute || "/yonetim-kapisi-2026",
    lastLoginAt: stored.lastLoginAt,
  };
}

export function verifyAdminPassword(candidate: string): boolean {
  if (!candidate || typeof candidate !== "string") return false;
  const envPw = process.env.ADMIN_PASSWORD?.trim();
  // Configured process.env ADMIN_PASSWORD always takes strict precedence
  if (envPw && envPw.length > 0) {
    return constantTimeStringEqual(candidate, envPw);
  }
  const stored = getAdminAuth();
  if (!stored.passwordHash) return false;
  return verifyPasswordScrypt(candidate, stored.passwordHash);
}

export function setupInitialAdminPassword(newPassword: string): { ok: boolean; error?: string } {
  const status = getAdminAuthStatus();
  if (status.configured) {
    return { ok: false, error: "Yönetici şifresi zaten yapılandırılmış." };
  }
  if (!newPassword || newPassword.length < 8) {
    return { ok: false, error: "Yönetici şifresi en az 8 karakter olmalıdır." };
  }
  const current = getAdminAuth();
  const updated: AdminAuthData = {
    ...current,
    passwordHash: hashPasswordScrypt(newPassword),
    updatedAt: new Date().toISOString(),
  };
  saveFile("admin_auth.json", updated, true);
  return { ok: true };
}

export function updateAdminPassword(newPassword: string): { ok: boolean; error?: string } {
  if (process.env.ADMIN_PASSWORD?.trim()) {
    return {
      ok: false,
      error: "ADMIN_PASSWORD ortam değişkeni ile yönetiliyor. Değişiklik için ortam değişkenini güncelleyin.",
    };
  }
  if (!newPassword || newPassword.length < 8) {
    return { ok: false, error: "Yeni şifre en az 8 karakter olmalıdır." };
  }
  const current = getAdminAuth();
  const updated: AdminAuthData = {
    ...current,
    passwordHash: hashPasswordScrypt(newPassword),
    updatedAt: new Date().toISOString(),
  };
  saveFile("admin_auth.json", updated, true);
  revokeAllAdminSessions();
  return { ok: true };
}

export function recordAdminLogin() {
  const current = getAdminAuth();
  current.lastLoginAt = new Date().toISOString();
  saveFile("admin_auth.json", current, true);
}

// --- Signed HMAC-SHA256 Bearer Session Tokens ---
interface AdminTokenPayload {
  sub: "admin";
  iat: number;
  exp: number;
  jti: string;
}

export function issueAdminSessionToken(): { token: string; expiresAt: string } {
  const now = Date.now();
  const payload: AdminTokenPayload = {
    sub: "admin",
    iat: now,
    exp: now + SESSION_TTL_MS,
    jti: crypto.randomBytes(16).toString("hex"),
  };
  const payloadB64 = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sigB64 = crypto
    .createHmac("sha256", RUNTIME_SESSION_SECRET)
    .update(payloadB64)
    .digest("base64url");
  return {
    token: `${payloadB64}.${sigB64}`,
    expiresAt: new Date(payload.exp).toISOString(),
  };
}

export function verifyAdminSessionToken(token: string | undefined | null): AdminTokenPayload | null {
  if (!token || typeof token !== "string") return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [payloadB64, sigB64] = parts;
  if (!payloadB64 || !sigB64) return null;

  try {
    const expectedSig = crypto
      .createHmac("sha256", RUNTIME_SESSION_SECRET)
      .update(payloadB64)
      .digest();
    const providedSig = Buffer.from(sigB64, "base64url");
    if (expectedSig.length !== providedSig.length) return null;
    if (!crypto.timingSafeEqual(expectedSig, providedSig)) return null;

    const payload = JSON.parse(Buffer.from(payloadB64, "base64url").toString("utf8")) as AdminTokenPayload;
    if (payload.sub !== "admin") return null;
    if (typeof payload.exp !== "number" || Date.now() > payload.exp) return null;
    if (typeof payload.iat !== "number" || payload.iat < globalSessionEpoch) return null;
    if (revokedJtis.has(payload.jti)) return null;
    return payload;
  } catch {
    return null;
  }
}

export function revokeAdminSessionToken(token: string | undefined | null) {
  const payload = verifyAdminSessionToken(token);
  if (payload?.jti) {
    revokedJtis.add(payload.jti);
  }
}

export function revokeAllAdminSessions() {
  globalSessionEpoch = Date.now();
  revokedJtis.clear();
}

// --- Brute-Force Protection on Login ---
const loginFailures = new Map<string, { count: number; resetAt: number }>();
const MAX_LOGIN_ATTEMPTS = 8;
const LOGIN_WINDOW_MS = 15 * 60 * 1000;

export function checkLoginRateLimit(ip: string): { allowed: boolean; retryAfterSec?: number } {
  const now = Date.now();
  const entry = loginFailures.get(ip);
  if (!entry || now > entry.resetAt) {
    if (entry) loginFailures.delete(ip);
    return { allowed: true };
  }
  if (entry.count >= MAX_LOGIN_ATTEMPTS) {
    return { allowed: false, retryAfterSec: Math.ceil((entry.resetAt - now) / 1000) };
  }
  return { allowed: true };
}

export function recordLoginFailure(ip: string) {
  const now = Date.now();
  const entry = loginFailures.get(ip);
  if (!entry || now > entry.resetAt) {
    loginFailures.set(ip, { count: 1, resetAt: now + LOGIN_WINDOW_MS });
  } else {
    entry.count += 1;
  }
}

export function clearLoginFailures(ip: string) {
  loginFailures.delete(ip);
}

// --- 2. AdSense & Ads Configuration ---
export interface AdSenseConfig {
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

const DEFAULT_ADSENSE: AdSenseConfig = {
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

export function normalizeAdSensePublisherId(raw?: string): string {
  const str = String(raw || "").trim();
  if (!str) return "";
  const caMatch = str.match(/ca-pub-\d{10,20}/i);
  if (caMatch) return caMatch[0].toLowerCase();
  const pubMatch = str.match(/pub-\d{10,20}/i);
  if (pubMatch) return `ca-${pubMatch[0].toLowerCase()}`;
  return "";
}

export function normalizeAdSlotId(raw?: string): string {
  const str = String(raw || "").trim();
  if (!str) return "";
  // Support pasting full Google AdSense <ins ... data-ad-slot="1234567890"> snippets
  const attrMatch = str.match(/data-ad-slot\s*=\s*["']?(\d{8,12})["']?/i);
  if (attrMatch) return attrMatch[1];
  // Reject Auto Ads <script> tags or URLs pasted without a data-ad-slot attribute
  if (/<script|adsbygoogle\.js|pagead2|https?:\/\//i.test(str)) {
    return "";
  }
  // Strip any ca-pub-XXXX fragment; real Google AdSense unit slot IDs are 8-12 digits
  const withoutPub = str.replace(/(?:ca-)?pub-\d{10,20}/gi, "").trim();
  const digits = withoutPub.replace(/\D/g, "");
  return /^\d{8,12}$/.test(digits) ? digits : "";
}

function getEnvAdSenseDefaults(): AdSenseConfig {
  const envHeader = String(process.env.ADSENSE_HEADER_SCRIPTS || "").slice(0, 4000);
  const envPub =
    normalizeAdSensePublisherId(process.env.ADSENSE_PUBLISHER_ID) ||
    normalizeAdSensePublisherId(envHeader);
  const envEnabledRaw = process.env.ADSENSE_ENABLED?.trim().toLowerCase();
  const envAutoRaw = process.env.ADSENSE_AUTO_ADS?.trim().toLowerCase();

  return {
    adsenseEnabled:
      envEnabledRaw !== undefined && envEnabledRaw !== ""
        ? envEnabledRaw !== "false" && envEnabledRaw !== "0"
        : Boolean(envPub),
    publisherId: envPub,
    autoAdsEnabled:
      envAutoRaw !== undefined && envAutoRaw !== ""
        ? envAutoRaw !== "false" && envAutoRaw !== "0"
        : true,
    adsTxtCustom: String(process.env.ADSENSE_ADS_TXT_CUSTOM || "").slice(0, 4000),
    headerScripts: envHeader,
    bodyScripts: "",
    slots: {
      topBanner: {
        enabled: true,
        slotId: normalizeAdSlotId(process.env.ADSENSE_SLOT_TOP_BANNER),
      },
      inlineList: {
        enabled: true,
        slotId: normalizeAdSlotId(process.env.ADSENSE_SLOT_INLINE_LIST),
      },
      mobileSticky: {
        enabled: true,
        slotId: normalizeAdSlotId(process.env.ADSENSE_SLOT_MOBILE_STICKY),
      },
      sidebarRail: {
        enabled: true,
        slotId: normalizeAdSlotId(process.env.ADSENSE_SLOT_SIDEBAR_RAIL),
      },
    },
  };
}

const ALLOWED_META_VERIFICATION_NAMES = new Set([
  "google-site-verification",
  "google-adsense-account",
  "msvalidate.01",
  "yandex-verification",
  "p:domain_verify",
  "facebook-domain-verification",
]);

function escapeAttrValue(val: string): string {
  return val
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

/**
 * Extracts ONLY strictly allowlisted verification <meta name="..." content="..." /> tags
 * from admin headerScripts so Google/Bing/Yandex verification works in SSR <head> without XSS risk.
 */
export function extractSafeVerificationMetaTags(raw?: string): Array<{ name: string; content: string }> {
  const text = String(raw || "");
  if (!text) return [];
  const results: Array<{ name: string; content: string }> = [];
  const seen = new Set<string>();
  const metaRegex = /<meta\b[^>]*>/gi;
  let match: RegExpExecArray | null;
  while ((match = metaRegex.exec(text)) !== null) {
    const tag = match[0];
    const nameMatch = tag.match(/\bname\s*=\s*["']([^"']+)["']/i);
    const contentMatch = tag.match(/\bcontent\s*=\s*["']([^"']+)["']/i);
    if (!nameMatch || !contentMatch) continue;
    const name = nameMatch[1].trim().toLowerCase();
    const content = contentMatch[1].trim().slice(0, 200);
    if (!ALLOWED_META_VERIFICATION_NAMES.has(name) || !content) continue;
    const key = `${name}:${content}`;
    if (seen.has(key)) continue;
    seen.add(key);
    results.push({ name, content });
  }
  return results;
}

/**
 * Builds the exact server-side <head> markup required by Google AdSense crawler & verification bots.
 * Emitted whenever a valid ca-pub-XXXX publisherId is configured so verification works immediately.
 */
export function buildAdSenseSsrHeadMarkup(cfg?: AdSenseConfig): string {
  const config = cfg || getAdSenseConfig();
  const pubId =
    normalizeAdSensePublisherId(config.publisherId) ||
    normalizeAdSensePublisherId(config.headerScripts);

  const lines: string[] = [];
  if (pubId) {
    lines.push(`<meta name="google-adsense-account" content="${escapeAttrValue(pubId)}" />`);
    lines.push(`<link rel="preconnect" href="https://pagead2.googlesyndication.com" crossorigin />`);
    lines.push(`<link rel="dns-prefetch" href="https://googleads.g.doubleclick.net" />`);
    lines.push(
      `<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(
        pubId
      )}" crossorigin="anonymous"></script>`
    );
  }

  const extraMetas = extractSafeVerificationMetaTags(config.headerScripts);
  for (const m of extraMetas) {
    if (m.name === "google-adsense-account" && pubId) continue;
    lines.push(
      `<meta name="${escapeAttrValue(m.name)}" content="${escapeAttrValue(m.content)}" />`
    );
  }

  return lines.join("\n    ");
}

export function getPublicAdSenseSsrPayload(cfg?: AdSenseConfig) {
  const config = cfg || getAdSenseConfig();
  return {
    adsenseEnabled: config.adsenseEnabled,
    publisherId: config.publisherId,
    autoAdsEnabled: config.autoAdsEnabled,
    slots: config.slots,
  };
}

/**
 * Generates dynamic /ads.txt response for Google AdSense publisher verification.
 */
export function buildAdsTxtContent(cfg?: AdSenseConfig): string {
  const config = cfg || getAdSenseConfig();
  let pubId =
    normalizeAdSensePublisherId(config.publisherId) ||
    normalizeAdSensePublisherId(config.headerScripts);

  if (!pubId) {
    const admob = getAdMobConfig();
    const admobMatch = admob.androidAppId.match(/ca-app-(pub-\d{10,20})/i);
    if (admobMatch) {
      pubId = `ca-${admobMatch[1].toLowerCase()}`;
    }
  }

  const lines: string[] = [];
  if (pubId) {
    const barePub = pubId.replace(/^ca-/i, "");
    lines.push(`google.com, ${barePub}, DIRECT, f08c47fec0942fa0`);
  }

  // Only include valid IAB ads.txt records (domain, pub-id, DIRECT|RESELLER[, cert-id]) or # comments;
  // ignore any pasted <script> / HTML tags so Google AdSense /ads.txt validation never breaks.
  const validAdsTxtRecord =
    /^(?:#.*|[a-z0-9.-]+\.[a-z]{2,}\s*,\s*[a-z0-9._-]+\s*,\s*(?:DIRECT|RESELLER)(?:\s*,\s*[a-z0-9]+)?)$/i;
  const customLines = String(config.adsTxtCustom || "")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0 && l.length <= 240 && !/[<>]/.test(l) && validAdsTxtRecord.test(l));

  for (const line of customLines) {
    if (!lines.some((existing) => existing.toLowerCase() === line.toLowerCase())) {
      lines.push(line);
    }
  }

  return lines.join("\n");
}

export function getAdSenseConfig(): AdSenseConfig {
  const envDefaults = getEnvAdSenseDefaults();
  const raw = ensureFile<Partial<AdSenseConfig> | null>("adsense_config.json", null);
  const hasDiskConfig = raw !== null && typeof raw === "object";
  const mergedHeader =
    hasDiskConfig && typeof raw.headerScripts === "string" && raw.headerScripts.trim()
      ? raw.headerScripts
      : envDefaults.headerScripts;
  const mergedPub =
    (hasDiskConfig
      ? normalizeAdSensePublisherId(raw.publisherId) || normalizeAdSensePublisherId(raw.headerScripts)
      : "") || envDefaults.publisherId;

  return {
    adsenseEnabled: hasDiskConfig
      ? Boolean(raw.adsenseEnabled) || (!hasAdSenseConfiguredFields(raw) && envDefaults.adsenseEnabled)
      : envDefaults.adsenseEnabled,
    publisherId: mergedPub,
    autoAdsEnabled:
      hasDiskConfig && raw.autoAdsEnabled !== undefined
        ? Boolean(raw.autoAdsEnabled)
        : envDefaults.autoAdsEnabled,
    adsTxtCustom:
      hasDiskConfig && typeof raw.adsTxtCustom === "string" && raw.adsTxtCustom.trim()
        ? raw.adsTxtCustom
        : envDefaults.adsTxtCustom || "",
    headerScripts: mergedHeader,
    bodyScripts: hasDiskConfig && typeof raw.bodyScripts === "string" ? raw.bodyScripts : "",
    slots: {
      topBanner: {
        enabled: raw?.slots?.topBanner?.enabled ?? envDefaults.slots.topBanner.enabled,
        slotId: normalizeAdSlotId(raw?.slots?.topBanner?.slotId) || envDefaults.slots.topBanner.slotId,
      },
      inlineList: {
        enabled: raw?.slots?.inlineList?.enabled ?? envDefaults.slots.inlineList.enabled,
        slotId: normalizeAdSlotId(raw?.slots?.inlineList?.slotId) || envDefaults.slots.inlineList.slotId,
      },
      mobileSticky: {
        enabled: raw?.slots?.mobileSticky?.enabled ?? envDefaults.slots.mobileSticky.enabled,
        slotId: normalizeAdSlotId(raw?.slots?.mobileSticky?.slotId) || envDefaults.slots.mobileSticky.slotId,
      },
      sidebarRail: {
        enabled: raw?.slots?.sidebarRail?.enabled ?? envDefaults.slots.sidebarRail.enabled,
        slotId: normalizeAdSlotId(raw?.slots?.sidebarRail?.slotId) || envDefaults.slots.sidebarRail.slotId,
      },
    },
  };
}

export function getAdSensePersistenceSource(): "env" | "firestore_or_runtime" | "unconfigured" {
  const envDefaults = getEnvAdSenseDefaults();
  const raw = ensureFile<Partial<AdSenseConfig> | null>("adsense_config.json", null);
  if (raw && hasAdSenseConfiguredFields(raw)) return "firestore_or_runtime";
  if (hasAdSenseConfiguredFields(envDefaults)) return "env";
  return "unconfigured";
}

export function saveAdSenseConfig(config: Partial<AdSenseConfig>): AdSenseConfig {
  const current = getAdSenseConfig();
  const nextHeaderScripts =
    config.headerScripts !== undefined ? String(config.headerScripts).slice(0, 4000) : current.headerScripts;
  const rawPub = config.publisherId !== undefined ? config.publisherId : current.publisherId;
  const cleanPubId =
    normalizeAdSensePublisherId(rawPub) ||
    normalizeAdSensePublisherId(nextHeaderScripts);

  const shouldAutoEnable =
    config.adsenseEnabled === undefined && !current.publisherId && Boolean(cleanPubId);

  const updated: AdSenseConfig = {
    adsenseEnabled:
      config.adsenseEnabled !== undefined
        ? Boolean(config.adsenseEnabled)
        : shouldAutoEnable
        ? true
        : current.adsenseEnabled,
    publisherId: cleanPubId,
    autoAdsEnabled:
      config.autoAdsEnabled !== undefined ? Boolean(config.autoAdsEnabled) : current.autoAdsEnabled,
    adsTxtCustom:
      config.adsTxtCustom !== undefined ? String(config.adsTxtCustom).slice(0, 4000) : current.adsTxtCustom || "",
    headerScripts: nextHeaderScripts,
    bodyScripts:
      config.bodyScripts !== undefined ? String(config.bodyScripts).slice(0, 2000) : current.bodyScripts,
    slots: {
      topBanner: {
        enabled: config.slots?.topBanner?.enabled ?? current.slots.topBanner.enabled,
        slotId: normalizeAdSlotId(config.slots?.topBanner?.slotId ?? current.slots.topBanner.slotId),
      },
      inlineList: {
        enabled: config.slots?.inlineList?.enabled ?? current.slots.inlineList.enabled,
        slotId: normalizeAdSlotId(config.slots?.inlineList?.slotId ?? current.slots.inlineList.slotId),
      },
      mobileSticky: {
        enabled: config.slots?.mobileSticky?.enabled ?? current.slots.mobileSticky.enabled,
        slotId: normalizeAdSlotId(config.slots?.mobileSticky?.slotId ?? current.slots.mobileSticky.slotId),
      },
      sidebarRail: {
        enabled: config.slots?.sidebarRail?.enabled ?? current.slots.sidebarRail.enabled,
        slotId: normalizeAdSlotId(config.slots?.sidebarRail?.slotId ?? current.slots.sidebarRail.slotId),
      },
    },
  };
  saveFile("adsense_config.json", updated);
  return updated;
}

// --- 2b. Android Google AdMob Remote Configuration (kept separate from Firestore adsense_config schema) ---
export interface AdMobConfig {
  enabled: boolean;
  androidAppId: string;
  androidBannerId: string;
  androidInterstitialId: string;
  interstitialEnabled: boolean;
  interstitialCooldownSec: number;
  testMode: boolean;
  updatedAt: string;
}

const ADMOB_APP_ID_REGEX = /^ca-app-pub-\d{10,20}~\d{6,20}$/;
const ADMOB_UNIT_ID_REGEX = /^ca-app-pub-\d{10,20}\/\d{6,20}$/;
const DEFAULT_PUBLISHER_BARE_ID = "pub-7609934234911329";

export function normalizeAdMobAppId(raw?: string): string {
  const s = String(raw || "").trim();
  return ADMOB_APP_ID_REGEX.test(s) ? s : "";
}

export function normalizeAdMobUnitId(raw?: string): string {
  const s = String(raw || "").trim();
  return ADMOB_UNIT_ID_REGEX.test(s) ? s : "";
}

function clampCooldownSec(val: unknown): number {
  const num = Number(val);
  if (!Number.isFinite(num)) return 240;
  return Math.max(120, Math.min(1800, Math.round(num)));
}

function parseOptionalBool(raw: unknown): boolean | undefined {
  if (typeof raw === "boolean") return raw;
  if (typeof raw === "string") {
    const clean = raw.trim().toLowerCase();
    if (clean === "true" || clean === "1") return true;
    if (clean === "false" || clean === "0") return false;
  }
  return undefined;
}

function getEnvAdMobDefaults(): AdMobConfig {
  const androidAppId = normalizeAdMobAppId(process.env.ADMOB_ANDROID_APP_ID);
  const androidBannerId = normalizeAdMobUnitId(process.env.ADMOB_ANDROID_BANNER_ID);
  const androidInterstitialId = normalizeAdMobUnitId(process.env.ADMOB_ANDROID_INTERSTITIAL_ID);
  const envEnabled = parseOptionalBool(process.env.ADMOB_ENABLED);
  const envInterstitial = parseOptionalBool(process.env.ADMOB_INTERSTITIAL_ENABLED);
  const envTestMode = parseOptionalBool(process.env.ADMOB_TEST_MODE);

  return {
    enabled: envEnabled ?? true,
    androidAppId,
    androidBannerId,
    androidInterstitialId,
    interstitialEnabled: envInterstitial ?? false,
    interstitialCooldownSec: clampCooldownSec(process.env.ADMOB_INTERSTITIAL_COOLDOWN_SEC),
    testMode: envTestMode ?? !androidBannerId,
    updatedAt: "",
  };
}

export function getAdMobConfig(): AdMobConfig {
  const envDefaults = getEnvAdMobDefaults();
  const raw = ensureFile<Partial<AdMobConfig> | null>("admob_config.json", null);
  const hasDisk = raw !== null && typeof raw === "object";

  const androidAppId =
    (hasDisk ? normalizeAdMobAppId(raw.androidAppId) : "") || envDefaults.androidAppId;
  const androidBannerId =
    (hasDisk ? normalizeAdMobUnitId(raw.androidBannerId) : "") || envDefaults.androidBannerId;
  const androidInterstitialId =
    (hasDisk ? normalizeAdMobUnitId(raw.androidInterstitialId) : "") ||
    envDefaults.androidInterstitialId;

  const rawTestMode = hasDisk && raw.testMode !== undefined ? Boolean(raw.testMode) : envDefaults.testMode;

  return {
    enabled: hasDisk && raw.enabled !== undefined ? Boolean(raw.enabled) : envDefaults.enabled,
    androidAppId,
    androidBannerId,
    androidInterstitialId,
    interstitialEnabled:
      hasDisk && raw.interstitialEnabled !== undefined
        ? Boolean(raw.interstitialEnabled)
        : envDefaults.interstitialEnabled,
    interstitialCooldownSec: clampCooldownSec(
      hasDisk && raw.interstitialCooldownSec !== undefined
        ? raw.interstitialCooldownSec
        : envDefaults.interstitialCooldownSec
    ),
    testMode: !androidBannerId ? true : rawTestMode,
    updatedAt: hasDisk && typeof raw.updatedAt === "string" ? raw.updatedAt : envDefaults.updatedAt,
  };
}

export function getPublicAdMobConfig() {
  const cfg = getAdMobConfig();
  const adsensePub = normalizeAdSensePublisherId(getAdSenseConfig().publisherId).replace(/^ca-/i, "");
  const appIdMatch = cfg.androidAppId.match(/ca-app-(pub-\d{10,20})/i);
  const publisherId = adsensePub || (appIdMatch ? appIdMatch[1].toLowerCase() : DEFAULT_PUBLISHER_BARE_ID);

  return {
    enabled: cfg.enabled,
    androidBannerId: cfg.androidBannerId,
    androidInterstitialId: cfg.androidInterstitialId,
    interstitialEnabled: cfg.interstitialEnabled,
    interstitialCooldownSec: cfg.interstitialCooldownSec,
    testMode: cfg.testMode,
    publisherId,
    appAdsTxtUrl: "https://nobetcieczane.life/app-ads.txt",
    updatedAt: cfg.updatedAt,
  };
}

export function saveAdMobConfig(input: Partial<AdMobConfig>): AdMobConfig {
  const current = getAdMobConfig();
  const androidAppId =
    input.androidAppId !== undefined ? normalizeAdMobAppId(input.androidAppId) : current.androidAppId;
  const androidBannerId =
    input.androidBannerId !== undefined
      ? normalizeAdMobUnitId(input.androidBannerId)
      : current.androidBannerId;
  const androidInterstitialId =
    input.androidInterstitialId !== undefined
      ? normalizeAdMobUnitId(input.androidInterstitialId)
      : current.androidInterstitialId;
  const nextTestMode =
    input.testMode !== undefined ? Boolean(input.testMode) : current.testMode;

  const updated: AdMobConfig = {
    enabled: input.enabled !== undefined ? Boolean(input.enabled) : current.enabled,
    androidAppId,
    androidBannerId,
    androidInterstitialId,
    interstitialEnabled:
      input.interstitialEnabled !== undefined
        ? Boolean(input.interstitialEnabled)
        : current.interstitialEnabled,
    interstitialCooldownSec:
      input.interstitialCooldownSec !== undefined
        ? clampCooldownSec(input.interstitialCooldownSec)
        : current.interstitialCooldownSec,
    testMode: !androidBannerId ? true : nextTestMode,
    updatedAt: new Date().toISOString(),
  };

  saveFile("admob_config.json", updated);
  return updated;
}

// --- 3. Contact Form Messages ---
export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  phone?: string;
  subject: string;
  message: string;
  createdAt: string;
  isRead: boolean;
  ip?: string;
}

export function getContactMessages(): ContactMessage[] {
  return ensureFile<ContactMessage[]>("contact_messages.json", [], true);
}

export function addContactMessage(
  msg: Omit<ContactMessage, "id" | "createdAt" | "isRead"> & { ip?: string }
): ContactMessage {
  const list = getContactMessages();
  const newMsg: ContactMessage = {
    id: "msg_" + Date.now() + "_" + crypto.randomBytes(4).toString("hex"),
    name: String(msg.name).slice(0, 120),
    email: String(msg.email).slice(0, 160),
    phone: msg.phone ? String(msg.phone).slice(0, 40) : "",
    subject: msg.subject ? String(msg.subject).slice(0, 160) : "Genel İletişim",
    message: String(msg.message).slice(0, 4000),
    createdAt: new Date().toISOString(),
    isRead: false,
    ip: msg.ip,
  };
  list.unshift(newMsg);
  saveFile("contact_messages.json", list.slice(0, 500), true);
  return newMsg;
}

export function markContactMessageRead(id: string, isRead = true): boolean {
  const list = getContactMessages();
  const target = list.find((m) => m.id === id);
  if (target) {
    target.isRead = isRead;
    saveFile("contact_messages.json", list, true);
    return true;
  }
  return false;
}

export function deleteContactMessage(id: string): boolean {
  const list = getContactMessages();
  const next = list.filter((m) => m.id !== id);
  if (next.length !== list.length) {
    saveFile("contact_messages.json", next, true);
    return true;
  }
  return false;
}

// --- 4. Nöbetçi Eczanem Mobil: Links & Secure File Uploads ---
export type MobilePlatformTag = "android" | "ios" | "web" | "all" | "other";

export interface MobileAppLink {
  id: string;
  title: string;
  url: string;
  platform: MobilePlatformTag;
  description: string;
  createdAt: string;
}

export interface MobileAppFile {
  id: string;
  originalName: string;
  storedName: string;
  mimeType: string;
  sizeBytes: number;
  platform: MobilePlatformTag;
  version: string;
  notes: string;
  uploadedAt: string;
}

export interface MobileAppDistributionConfig {
  appName: string;
  latestVersion: string;
  releaseNotes: string;
  showDownloadBanner: boolean;
  androidPlayUrl: string;
  iosAppStoreUrl: string;
  directApkUrl: string;
  links: MobileAppLink[];
  files: MobileAppFile[];
  updatedAt: string;
}

const DEFAULT_MOBILE_APP_CONFIG: MobileAppDistributionConfig = {
  appName: "Nöbetçi Eczanem Mobil",
  latestVersion: process.env.MOBILE_LATEST_VERSION || "1.0.0",
  releaseNotes: "",
  showDownloadBanner: false,
  androidPlayUrl: process.env.ANDROID_STORE_URL || "",
  iosAppStoreUrl: process.env.IOS_STORE_URL || "",
  directApkUrl: "",
  links: [],
  files: [],
  updatedAt: new Date().toISOString(),
};

export const ALLOWED_MOBILE_UPLOAD_EXTENSIONS = new Set([
  ".apk",
  ".aab",
  ".ipa",
  ".zip",
  ".pdf",
  ".json",
  ".png",
  ".jpg",
  ".jpeg",
  ".webp",
  ".txt",
]);

export const MAX_MOBILE_UPLOAD_BYTES = 50 * 1024 * 1024; // 50 MB

export function isSafeHttpUrl(rawUrl: string): boolean {
  if (!rawUrl || typeof rawUrl !== "string") return false;
  const trimmed = rawUrl.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

function confinePathToDir(baseDir: string, storedName: string): string | null {
  if (!storedName || typeof storedName !== "string") return null;
  if (storedName.includes("/") || storedName.includes("\\") || storedName.includes("..")) {
    return null;
  }
  const safeBase = path.basename(storedName);
  const resolved = path.resolve(baseDir, safeBase);
  if (!resolved.startsWith(baseDir + path.sep)) {
    return null;
  }
  return resolved;
}

export function resolveMobileUploadPath(storedName: string): string | null {
  const primary = confinePathToDir(MOBILE_UPLOAD_DIR, storedName);
  if (!primary) return null;
  if (fs.existsSync(primary)) return primary;
  const legacy = confinePathToDir(LEGACY_MOBILE_UPLOAD_DIR, storedName);
  if (legacy && fs.existsSync(legacy)) return legacy;
  return primary;
}

export function getMobileAppConfig(): MobileAppDistributionConfig {
  return ensureFile<MobileAppDistributionConfig>(
    "mobile_app_config.json",
    DEFAULT_MOBILE_APP_CONFIG
  );
}

export function saveMobileAppConfig(
  patch: Partial<
    Pick<
      MobileAppDistributionConfig,
      | "appName"
      | "latestVersion"
      | "releaseNotes"
      | "showDownloadBanner"
      | "androidPlayUrl"
      | "iosAppStoreUrl"
      | "directApkUrl"
    >
  >
): { ok: boolean; data?: MobileAppDistributionConfig; error?: string } {
  const current = getMobileAppConfig();
  const urlFields: Array<["androidPlayUrl" | "iosAppStoreUrl" | "directApkUrl", string | undefined]> = [
    ["androidPlayUrl", patch.androidPlayUrl],
    ["iosAppStoreUrl", patch.iosAppStoreUrl],
    ["directApkUrl", patch.directApkUrl],
  ];
  for (const [, val] of urlFields) {
    if (val !== undefined && val.trim() !== "" && !isSafeHttpUrl(val)) {
      return { ok: false, error: "Linkler yalnızca geçerli http:// veya https:// adresleri olabilir." };
    }
  }

  const updated: MobileAppDistributionConfig = {
    ...current,
    appName: patch.appName !== undefined ? String(patch.appName).trim().slice(0, 80) || current.appName : current.appName,
    latestVersion: patch.latestVersion !== undefined ? String(patch.latestVersion).trim().slice(0, 32) : current.latestVersion,
    releaseNotes: patch.releaseNotes !== undefined ? String(patch.releaseNotes).slice(0, 2000) : current.releaseNotes,
    showDownloadBanner:
      patch.showDownloadBanner !== undefined ? Boolean(patch.showDownloadBanner) : current.showDownloadBanner,
    androidPlayUrl: patch.androidPlayUrl !== undefined ? patch.androidPlayUrl.trim() : current.androidPlayUrl,
    iosAppStoreUrl: patch.iosAppStoreUrl !== undefined ? patch.iosAppStoreUrl.trim() : current.iosAppStoreUrl,
    directApkUrl: patch.directApkUrl !== undefined ? patch.directApkUrl.trim() : current.directApkUrl,
    updatedAt: new Date().toISOString(),
  };

  saveFile("mobile_app_config.json", updated);
  return { ok: true, data: updated };
}

export function addMobileAppLink(input: {
  title: string;
  url: string;
  platform?: MobilePlatformTag;
  description?: string;
}): { ok: boolean; link?: MobileAppLink; config?: MobileAppDistributionConfig; error?: string } {
  const title = String(input.title || "").trim().slice(0, 100);
  const url = String(input.url || "").trim();
  if (!title) return { ok: false, error: "Link başlığı zorunludur." };
  if (!isSafeHttpUrl(url)) {
    return { ok: false, error: "Geçerli bir https:// veya http:// linki giriniz." };
  }
  const allowedPlatforms: MobilePlatformTag[] = ["android", "ios", "web", "all", "other"];
  const platform: MobilePlatformTag = allowedPlatforms.includes(input.platform as MobilePlatformTag)
    ? (input.platform as MobilePlatformTag)
    : "all";

  const current = getMobileAppConfig();
  const link: MobileAppLink = {
    id: "mlnk_" + Date.now() + "_" + crypto.randomBytes(4).toString("hex"),
    title,
    url,
    platform,
    description: String(input.description || "").trim().slice(0, 300),
    createdAt: new Date().toISOString(),
  };
  const hadAssetsBefore = (current.links?.length || 0) + (current.files?.length || 0) > 0;
  current.links = [link, ...(current.links || [])].slice(0, 50);
  if (!hadAssetsBefore) {
    current.showDownloadBanner = true;
  }
  current.updatedAt = new Date().toISOString();
  saveFile("mobile_app_config.json", current);
  return { ok: true, link, config: current };
}

export function deleteMobileAppLink(id: string): { ok: boolean; config: MobileAppDistributionConfig } {
  const current = getMobileAppConfig();
  const before = current.links.length;
  current.links = current.links.filter((l) => l.id !== id);
  if (current.links.length !== before) {
    current.updatedAt = new Date().toISOString();
    saveFile("mobile_app_config.json", current);
    return { ok: true, config: current };
  }
  return { ok: false, config: current };
}

export function saveMobileAppUploadedFile(input: {
  originalName: string;
  mimeType: string;
  buffer: Buffer;
  platform?: MobilePlatformTag;
  version?: string;
  notes?: string;
}): { ok: boolean; file?: MobileAppFile; config?: MobileAppDistributionConfig; error?: string } {
  const cleanOriginal = path.basename(String(input.originalName || "dosya")).replace(/[^\w.\- ()ğüşıöçĞÜŞİÖÇ]/g, "_");
  const ext = path.extname(cleanOriginal).toLowerCase();
  if (!ALLOWED_MOBILE_UPLOAD_EXTENSIONS.has(ext)) {
    return {
      ok: false,
      error: `Desteklenmeyen dosya türü (${ext || "bilinmiyor"}). İzin verilenler: APK, AAB, IPA, ZIP, PDF, JSON, PNG, JPG, WEBP, TXT.`,
    };
  }
  if (!Buffer.isBuffer(input.buffer) || input.buffer.length === 0) {
    return { ok: false, error: "Dosya içeriği boş." };
  }
  if (input.buffer.length > MAX_MOBILE_UPLOAD_BYTES) {
    return { ok: false, error: "Dosya boyutu en fazla 50 MB olabilir." };
  }

  if (!fs.existsSync(MOBILE_UPLOAD_DIR)) {
    fs.mkdirSync(MOBILE_UPLOAD_DIR, { recursive: true });
  }

  const storedName = `${Date.now()}-${crypto.randomBytes(6).toString("hex")}${ext}`;
  const targetPath = confinePathToDir(MOBILE_UPLOAD_DIR, storedName);
  if (!targetPath) {
    return { ok: false, error: "Geçersiz dosya yolu." };
  }

  fs.writeFileSync(targetPath, input.buffer, { mode: 0o600 });

  const allowedPlatforms: MobilePlatformTag[] = ["android", "ios", "web", "all", "other"];
  const platform: MobilePlatformTag = allowedPlatforms.includes(input.platform as MobilePlatformTag)
    ? (input.platform as MobilePlatformTag)
    : ext === ".apk" || ext === ".aab"
    ? "android"
    : ext === ".ipa"
    ? "ios"
    : "all";

  const fileRecord: MobileAppFile = {
    id: "mfile_" + Date.now() + "_" + crypto.randomBytes(4).toString("hex"),
    originalName: cleanOriginal.slice(0, 140),
    storedName,
    mimeType: String(input.mimeType || "application/octet-stream").slice(0, 100),
    sizeBytes: input.buffer.length,
    platform,
    version: String(input.version || "").trim().slice(0, 32),
    notes: String(input.notes || "").trim().slice(0, 300),
    uploadedAt: new Date().toISOString(),
  };

  const current = getMobileAppConfig();
  const hadAssetsBefore = (current.links?.length || 0) + (current.files?.length || 0) > 0;
  current.files = [fileRecord, ...(current.files || [])].slice(0, 40);
  if (!hadAssetsBefore) {
    current.showDownloadBanner = true;
  }
  current.updatedAt = new Date().toISOString();
  saveFile("mobile_app_config.json", current);
  return { ok: true, file: fileRecord, config: current };
}

export function deleteMobileAppUploadedFile(id: string): {
  ok: boolean;
  config: MobileAppDistributionConfig;
} {
  const current = getMobileAppConfig();
  const target = current.files.find((f) => f.id === id);
  if (!target) return { ok: false, config: current };

  const targetPath = resolveMobileUploadPath(target.storedName);
  if (targetPath && fs.existsSync(targetPath)) {
    try {
      fs.unlinkSync(targetPath);
    } catch {
      // ignore disk cleanup error
    }
  }

  current.files = current.files.filter((f) => f.id !== id);
  current.updatedAt = new Date().toISOString();
  saveFile("mobile_app_config.json", current);
  return { ok: true, config: current };
}

// --- 5. Analytics & User Sessions (KVKK-Compliant: Zero IP / Zero PII) ---
export type UserSessionEvent = AnalyticsSessionRecord;
export type AnalyticsSummary = AnalyticsSummaryReport;

interface AnalyticsStore {
  sessions: UserSessionEvent[];
}

function stripLegacyPii(raw: Record<string, unknown>): UserSessionEvent | null {
  const sessionId = sanitizeShortToken(raw.sessionId, 80);
  if (!sessionId) return null;

  const deviceRaw = raw.deviceType;
  const deviceType =
    deviceRaw === "desktop" || deviceRaw === "tablet" ? deviceRaw : "mobile";

  const langRaw = sanitizeShortToken(raw.lang, 16).toLowerCase();
  const platRaw = String(raw.platform || "") as AnalyticsPlatform;
  const screenRaw = String(raw.screenBucket || "") as AnalyticsScreenBucket;
  const sourceRaw = String(raw.trafficSource || "") as AnalyticsTrafficSource;
  const originRaw = String(raw.entrySearchOrigin || "") as AnalyticsSearchOrigin;

  const entrySearch = sanitizeSearchTerm(raw.entrySearchTerm, 80);
  const siteSearch = sanitizeSearchTerm(raw.siteSearchTerm, 80);

  return {
    sessionId,
    page: sanitizePathname(raw.page || "/"),
    landingPage: raw.landingPage ? sanitizePathname(raw.landingPage) : undefined,
    city: raw.city ? sanitizeShortToken(raw.city, 60) : undefined,
    district: raw.district ? sanitizeShortToken(raw.district, 60) : undefined,
    lang: SUPPORTED_ANALYTICS_LANGS.has(langRaw) ? langRaw : undefined,
    browserLang: raw.browserLang ? sanitizeShortToken(raw.browserLang, 20) : undefined,
    deviceType,
    browser: raw.browser ? sanitizeShortToken(raw.browser, 40) : undefined,
    os: raw.os ? sanitizeShortToken(raw.os, 40) : undefined,
    platform: VALID_PLATFORMS.has(platRaw) ? platRaw : undefined,
    screenBucket: VALID_SCREEN_BUCKETS.has(screenRaw) ? screenRaw : undefined,
    trafficSource: VALID_TRAFFIC_SOURCES.has(sourceRaw) ? sourceRaw : undefined,
    referrerDomain: raw.referrerDomain
      ? sanitizeShortToken(raw.referrerDomain, 80).toLowerCase()
      : undefined,
    utmSource: raw.utmSource ? sanitizeShortToken(raw.utmSource, 40) : undefined,
    utmMedium: raw.utmMedium ? sanitizeShortToken(raw.utmMedium, 40) : undefined,
    utmCampaign: raw.utmCampaign ? sanitizeShortToken(raw.utmCampaign, 60) : undefined,
    entrySearchTerm: entrySearch || undefined,
    entrySearchOrigin: VALID_SEARCH_ORIGINS.has(originRaw) ? originRaw : undefined,
    siteSearchTerm: siteSearch || undefined,
    pageCount: Math.min(500, Math.max(1, Math.round(Number(raw.pageCount) || 1))),
    durationSeconds: Math.min(86400, Math.max(0, Math.round(Number(raw.durationSeconds) || 0))),
    timestamp: typeof raw.timestamp === "string" && raw.timestamp ? raw.timestamp : new Date().toISOString(),
    createdAt: typeof raw.createdAt === "string" && raw.createdAt ? raw.createdAt : undefined,
  };
}

export function getAnalyticsStore(): AnalyticsStore {
  const rawStore = ensureFile<{ sessions?: Array<Record<string, unknown>> }>("analytics.json", {
    sessions: [],
  });
  const cleaned = (rawStore.sessions || [])
    .map((item) => stripLegacyPii(item))
    .filter((item): item is UserSessionEvent => item !== null);
  return { sessions: cleaned };
}

export function recordSessionEvent(event: UserSessionEvent) {
  const cleanEvent = stripLegacyPii(event as unknown as Record<string, unknown>);
  if (!cleanEvent) return;

  const store = getAnalyticsStore();
  // Upsert by sessionId so heartbeats update duration/page instead of duplicating visitor records
  const merged = mergeSessionRecords([cleanEvent], store.sessions);
  const capped = merged.length > 5000 ? merged.slice(0, 5000) : merged;
  saveFile("analytics.json", { sessions: capped });
}

export function clearAnalyticsStore() {
  saveFile("analytics.json", { sessions: [] });
}

export function deleteAnalyticsSessions(sessionIds: string[]): number {
  const idSet = new Set(sessionIds.map((s) => String(s || "").trim()).filter(Boolean));
  if (idSet.size === 0) return 0;
  const store = getAnalyticsStore();
  const remaining = store.sessions.filter((s) => !idSet.has(s.sessionId));
  const deletedCount = store.sessions.length - remaining.length;
  if (deletedCount > 0) {
    saveFile("analytics.json", { sessions: remaining });
  }
  return deletedCount;
}

export function getAnalyticsSessions(maxCount = 500): UserSessionEvent[] {
  const store = getAnalyticsStore();
  return store.sessions.slice(0, Math.min(2000, Math.max(1, maxCount)));
}

export function getAnalyticsReport(period: AnalyticsPeriodKey = "all"): AnalyticsSummary {
  const store = getAnalyticsStore();
  return buildAnalyticsReport(store.sessions, period);
}

export function getFirebasePublicConfig(): {
  projectId: string;
  firestoreDatabaseId: string;
  apiKey: string;
  allowedAdminEmail: string;
} | null {
  try {
    const cfgPath = path.resolve(process.cwd(), "firebase-applet-config.json");
    if (!fs.existsSync(cfgPath)) return null;
    const fbCfg = JSON.parse(fs.readFileSync(cfgPath, "utf-8")) as {
      projectId?: string;
      firestoreDatabaseId?: string;
      apiKey?: string;
    };
    const projectId = String(fbCfg.projectId || "").trim();
    const firestoreDatabaseId = String(fbCfg.firestoreDatabaseId || "(default)").trim();
    const apiKey = String(fbCfg.apiKey || "").trim();
    if (!projectId || !apiKey) return null;
    const allowedAdminEmail = (process.env.ADMIN_EMAIL || "msafakkus@gmail.com").trim().toLowerCase();
    return { projectId, firestoreDatabaseId, apiKey, allowedAdminEmail };
  } catch {
    return null;
  }
}

let cachedGoogleCerts: { certs: Record<string, string>; expiresAt: number } | null = null;

async function fetchGoogleSecureTokenCerts(forceRefresh = false): Promise<Record<string, string>> {
  const now = Date.now();
  if (!forceRefresh && cachedGoogleCerts && now < cachedGoogleCerts.expiresAt) {
    return cachedGoogleCerts.certs;
  }
  const url =
    "https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com";
  const res = await fetch(url, {
    headers: { Accept: "application/json" },
    signal: AbortSignal.timeout(5000),
  });
  if (!res.ok) {
    throw new Error(`Google certs fetch failed (${res.status})`);
  }
  const cacheControl = String(res.headers.get("cache-control") || "");
  const maxAgeMatch = cacheControl.match(/max-age=(\d+)/i);
  const maxAgeMs = maxAgeMatch ? Math.max(60, Number(maxAgeMatch[1])) * 1000 : 3600 * 1000;
  const certs = (await res.json()) as Record<string, string>;
  cachedGoogleCerts = { certs, expiresAt: now + maxAgeMs };
  return certs;
}

/**
 * Cryptographically verifies a Firebase Auth ID Token using Google's public X.509 certificates.
 * Requires zero IAM permissions or service accounts and restricts admin access to the verified admin email.
 */
export async function verifyFirebaseGoogleIdToken(
  idToken: string
): Promise<{ uid: string; email: string } | null> {
  if (!idToken || typeof idToken !== "string") return null;
  const parts = idToken.trim().split(".");
  if (parts.length !== 3) return null;

  const fbCfg = getFirebasePublicConfig();
  if (!fbCfg) return null;

  try {
    const [headerB64, payloadB64, sigB64] = parts;
    const header = JSON.parse(Buffer.from(headerB64, "base64url").toString("utf8")) as {
      alg?: string;
      kid?: string;
    };
    if (header.alg !== "RS256" || !header.kid || typeof header.kid !== "string") {
      return null;
    }

    let certs = await fetchGoogleSecureTokenCerts(false);
    let certPem = certs[header.kid];
    if (!certPem) {
      certs = await fetchGoogleSecureTokenCerts(true);
      certPem = certs[header.kid];
    }
    if (!certPem) return null;

    const verifier = crypto.createVerify("RSA-SHA256");
    verifier.update(`${headerB64}.${payloadB64}`);
    verifier.end();
    const signatureValid = verifier.verify(certPem, Buffer.from(sigB64, "base64url"));
    if (!signatureValid) return null;

    const payload = JSON.parse(Buffer.from(payloadB64, "base64url").toString("utf8")) as {
      aud?: string;
      iss?: string;
      sub?: string;
      email?: string;
      email_verified?: boolean;
      exp?: number;
      iat?: number;
      auth_time?: number;
    };

    const nowSec = Math.floor(Date.now() / 1000);
    const expectedIss = `https://securetoken.google.com/${fbCfg.projectId}`;
    if (payload.aud !== fbCfg.projectId) return null;
    if (payload.iss !== expectedIss) return null;
    if (!payload.sub || typeof payload.sub !== "string" || payload.sub.length > 128) return null;
    if (typeof payload.exp !== "number" || payload.exp <= nowSec) return null;
    if (typeof payload.iat !== "number" || payload.iat > nowSec + 300) return null;
    if (typeof payload.auth_time === "number" && payload.auth_time > nowSec + 300) return null;
    if (payload.email_verified !== true) return null;

    const email = String(payload.email || "").trim().toLowerCase();
    if (!email || email !== fbCfg.allowedAdminEmail) return null;

    return { uid: payload.sub, email };
  } catch {
    return null;
  }
}

function decodeFirestoreValue(val: any): any {
  if (!val || typeof val !== "object") return undefined;
  if ("stringValue" in val) return String(val.stringValue);
  if ("booleanValue" in val) return Boolean(val.booleanValue);
  if ("integerValue" in val) return Number(val.integerValue);
  if ("doubleValue" in val) return Number(val.doubleValue);
  if ("timestampValue" in val) return String(val.timestampValue);
  if ("mapValue" in val) {
    const out: Record<string, any> = {};
    const fields = val.mapValue?.fields || {};
    for (const [k, v] of Object.entries(fields)) {
      out[k] = decodeFirestoreValue(v);
    }
    return out;
  }
  if ("arrayValue" in val) {
    const arr = val.arrayValue?.values || [];
    return arr.map(decodeFirestoreValue);
  }
  return undefined;
}

function decodeFirestoreFields(fields: Record<string, any> | undefined): Record<string, any> {
  const out: Record<string, any> = {};
  if (!fields) return out;
  for (const [k, v] of Object.entries(fields)) {
    out[k] = decodeFirestoreValue(v);
  }
  return out;
}

let lastFirestoreHydrateAt = 0;
let firestoreHasStoredAds = false;
let firestoreHydrateInFlight: Promise<void> | null = null;
const FIRESTORE_HYDRATE_TTL_CONFIGURED_MS = 10 * 60 * 1000;
const FIRESTORE_HYDRATE_TTL_EMPTY_MS = 60 * 1000;

function hasAdSenseConfiguredFields(cfg?: Partial<AdSenseConfig> | null): boolean {
  if (!cfg) return false;
  const hasSlot = Object.values(cfg.slots || {}).some((s) => Boolean(s?.slotId));
  return Boolean(
    cfg.publisherId || cfg.headerScripts || cfg.adsTxtCustom || cfg.adsenseEnabled || hasSlot
  );
}

export async function ensureFirestoreHydrated(force = false): Promise<void> {
  const ttl = firestoreHasStoredAds
    ? FIRESTORE_HYDRATE_TTL_CONFIGURED_MS
    : FIRESTORE_HYDRATE_TTL_EMPTY_MS;
  if (!force && lastFirestoreHydrateAt > 0 && Date.now() - lastFirestoreHydrateAt < ttl) {
    return;
  }
  if (!firestoreHydrateInFlight) {
    firestoreHydrateInFlight = hydrateRuntimeConfigsFromFirestoreRest().finally(() => {
      firestoreHydrateInFlight = null;
    });
  }
  await firestoreHydrateInFlight;
}

export async function hydrateRuntimeConfigsFromFirestoreRest(): Promise<void> {
  try {
    const fbCfg = getFirebasePublicConfig();
    if (!fbCfg) return;

    const baseDocUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
      fbCfg.projectId
    )}/databases/${encodeURIComponent(fbCfg.firestoreDatabaseId)}/documents`;

    const fetchDoc = async (docPath: string) => {
      const res = await fetch(`${baseDocUrl}/${docPath}?key=${encodeURIComponent(fbCfg.apiKey)}`, {
        headers: { Accept: "application/json" },
        signal: AbortSignal.timeout(4500),
      });
      if (res.status === 404) return { ok: true, data: null };
      if (!res.ok) return { ok: false, data: null };
      const json = (await res.json()) as { fields?: Record<string, any> };
      return { ok: true, data: json?.fields ? decodeFirestoreFields(json.fields) : null };
    };

    const [adsResult, mobileResult, linksRes] = await Promise.all([
      fetchDoc("site_settings/adsense_config").catch(() => ({ ok: false, data: null })),
      fetchDoc("site_settings/mobile_app_config").catch(() => ({ ok: false, data: null })),
      fetch(`${baseDocUrl}/mobile_links?pageSize=50&key=${encodeURIComponent(fbCfg.apiKey)}`, {
        headers: { Accept: "application/json" },
        signal: AbortSignal.timeout(4500),
      })
        .then(async (r) => (r.ok ? { ok: true, json: await r.json() } : { ok: false, json: null }))
        .catch(() => ({ ok: false, json: null })),
    ]);

    if (adsResult.ok && mobileResult.ok) {
      lastFirestoreHydrateAt = Date.now();
    }

    const adsData = adsResult.data;
    if (adsData && adsData.settingType === "adsense") {
      if (hasAdSenseConfiguredFields(adsData as Partial<AdSenseConfig>)) {
        firestoreHasStoredAds = true;
        const diskAds = ensureFile<Partial<AdSenseConfig> | null>("adsense_config.json", null);
        if (!diskAds || !hasAdSenseConfiguredFields(diskAds)) {
          saveAdSenseConfig(adsData as Partial<AdSenseConfig>);
        }
      }
    }

    const mobileData = mobileResult.data;
    if (mobileData && mobileData.settingType === "mobile_app") {
      const currentMobile = getMobileAppConfig();
      const hasLocalMobile = Boolean(
        currentMobile.androidPlayUrl ||
          currentMobile.iosAppStoreUrl ||
          currentMobile.directApkUrl ||
          currentMobile.releaseNotes ||
          currentMobile.showDownloadBanner ||
          currentMobile.links.length
      );
      if (!hasLocalMobile) {
        saveMobileAppConfig({
          appName: mobileData.appName,
          latestVersion: mobileData.latestVersion,
          releaseNotes: mobileData.releaseNotes,
          showDownloadBanner: Boolean(mobileData.showDownloadBanner),
          androidPlayUrl: mobileData.androidPlayUrl,
          iosAppStoreUrl: mobileData.iosAppStoreUrl,
          directApkUrl: mobileData.directApkUrl,
        });
      }
    }

    if (linksRes.ok && linksRes.json && Array.isArray((linksRes.json as any).documents)) {
      const currentMobile = getMobileAppConfig();
      if (currentMobile.links.length === 0) {
        const hydratedLinks: MobileAppLink[] = (linksRes.json as any).documents
          .map((d: any) => decodeFirestoreFields(d.fields))
          .filter((l: any) => l.id && l.title && isSafeHttpUrl(l.url))
          .map((l: any) => ({
            id: String(l.id),
            title: String(l.title).slice(0, 100),
            url: String(l.url).trim(),
            platform: (["android", "ios", "web", "all", "other"].includes(l.platform)
              ? l.platform
              : "all") as MobilePlatformTag,
            description: String(l.description || "").slice(0, 300),
            createdAt: String(l.createdAt || new Date().toISOString()),
          }));
        if (hydratedLinks.length > 0) {
          currentMobile.links = hydratedLinks.slice(0, 50);
          saveFile("mobile_app_config.json", currentMobile);
        }
      }
    }
  } catch (err) {
    console.warn("Firestore startup hydration skipped:", err instanceof Error ? err.message : err);
  }
}

