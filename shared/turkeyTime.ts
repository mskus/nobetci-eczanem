export const CANONICAL_HOST = "nobetcieczane.life";
export const CANONICAL_ORIGIN = `https://${CANONICAL_HOST}`;

/**
 * Current calendar date (YYYY-MM-DD) in Europe/Istanbul timezone.
 */
export function getIstanbulDateIso(now: Date = new Date()): string {
  try {
    const parts = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Europe/Istanbul",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).formatToParts(now);
    const y = parts.find((p) => p.type === "year")?.value;
    const m = parts.find((p) => p.type === "month")?.value;
    const d = parts.find((p) => p.type === "day")?.value;
    if (y && m && d) return `${y}-${m}-${d}`;
  } catch {
    // fallback below
  }
  const shifted = new Date(now.getTime() + 3 * 60 * 60 * 1000);
  return shifted.toISOString().split("T")[0];
}

/**
 * Active Turkish pharmacy duty shift date (YYYY-MM-DD).
 * Official chambers switch shifts at 09:00 TRT: between 00:00 and 08:59 TRT,
 * overnight pharmacies from the previous evening are still on duty.
 */
export function getDutyShiftDateIso(now: Date = new Date()): string {
  try {
    const hourStr = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Europe/Istanbul",
      hour: "2-digit",
      hour12: false,
    }).format(now);
    const hour = Number(hourStr);
    if (Number.isFinite(hour) && hour < 9) {
      return getIstanbulDateIso(new Date(now.getTime() - 24 * 60 * 60 * 1000));
    }
  } catch {
    // fallback below
  }
  return getIstanbulDateIso(now);
}

/**
 * Formats HH:mm timestamp in Europe/Istanbul timezone.
 */
export function formatIstanbulTime(now: Date = new Date()): string {
  try {
    return new Intl.DateTimeFormat("tr-TR", {
      timeZone: "Europe/Istanbul",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).format(now);
  } catch {
    return "09:00";
  }
}

export interface NormalizedTurkishPhone {
  formatted: string;
  telHref: string;
  isValid: boolean;
}

/**
 * Normalizes Turkish landline/mobile phone strings without inventing digits.
 */
export function normalizeTurkishPhone(raw?: string | null): NormalizedTurkishPhone {
  const input = String(raw || "").trim();
  if (!input) {
    return { formatted: "", telHref: "", isValid: false };
  }

  const parts = input
    .split(/[\/,;]+/)
    .map((p) => p.trim())
    .filter(Boolean);

  if (parts.length === 0) {
    return { formatted: "", telHref: "", isValid: false };
  }

  let primaryTel = "";
  const formattedParts: string[] = [];

  for (const part of parts) {
    const digits = part.replace(/[^0-9]/g, "");
    let local10 = "";

    if (digits.length === 10 && !digits.startsWith("0")) {
      local10 = digits;
    } else if (digits.length === 11 && digits.startsWith("0")) {
      local10 = digits.slice(1);
    } else if (digits.length === 12 && digits.startsWith("90")) {
      local10 = digits.slice(2);
    } else if (digits.length === 13 && digits.startsWith("090")) {
      local10 = digits.slice(3);
    }

    if (local10.length === 10 && /^[1-9]\d{9}$/.test(local10)) {
      const pretty = `0 (${local10.slice(0, 3)}) ${local10.slice(3, 6)} ${local10.slice(6, 8)} ${local10.slice(8, 10)}`;
      formattedParts.push(pretty);
      if (!primaryTel) {
        primaryTel = `+90${local10}`;
      }
    } else if (/^444\d{4}$/.test(digits)) {
      const pretty = `${digits.slice(0, 3)} ${digits.slice(3, 5)} ${digits.slice(5, 7)}`;
      formattedParts.push(pretty);
      if (!primaryTel) {
        primaryTel = digits;
      }
    } else if (/^(112|182|184|114)$/.test(digits)) {
      formattedParts.push(digits);
      if (!primaryTel) {
        primaryTel = digits;
      }
    }
  }

  if (formattedParts.length === 0 || !primaryTel) {
    return { formatted: "", telHref: "", isValid: false };
  }

  return {
    formatted: formattedParts.join(" / "),
    telHref: primaryTel,
    isValid: true,
  };
}

export const CANONICAL_HIGH_INTENT_HOME_PATHS = [
  "/en/pharmacy-near-me",
  "/en/24-hour-pharmacy",
  "/en/pharmacy-on-duty-near-me",
  "/ar/aqrab-saydaliya-munawaba",
  "/ar/saydaliya-munawaba",
] as const;

export const STATIC_REVISION_DATE = "2026-12-18";

/**
 * Escapes untrusted text before inserting into HTML strings / map popups.
 */
export function escapeHtml(input: unknown): string {
  return String(input ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

const DUPLICATE_HOME_ALIAS_TARGETS: Record<string, string> = {
  "/fr/pharmacie-de-garde": "/fr",
  "/fr/pharmacie-ouverte-turquie": "/fr",
  "/fa/darookhaneh-shabaneh-roozi": "/fa",
  "/fa/nazdiktarin-darookhaneh": "/fa",
  "/nl/dienstapotheek-turkije": "/nl",
  "/nl/apotheek-in-de-buurt": "/nl",
  "/pl/apteka-dyzurna-turcja": "/pl",
  "/pl/apteka-calodobowa": "/pl",
  "/uk/cherhova-apteka-turechchyna": "/uk",
  "/uk/tsilodobova-apteka": "/uk",
  "/ro/farmacie-de-garda-turcia": "/ro",
  "/ro/farmacie-non-stop": "/ro",
  "/it/farmacia-di-turno-turchia": "/it",
  "/it/farmacia-aperta-ora": "/it",
  "/es/farmacia-de-guardia-turquia": "/es",
  "/es/farmacia-24-horas": "/es",
  "/zh/turkey-24h-pharmacy": "/zh",
  "/zh/pharmacy-near-me": "/zh",
  "/ka/morige-aftiaqi-turqeti": "/ka",
  "/ka/24-saatiani-aftiaqi": "/ka",
  "/fr/pharmacie-de-garde-turquie": "/fr",
  "/fr/pharmacie-de-garde-istanbul": "/fr/istanbul-pharmacie-de-garde",
  "/fr/pharmacie-de-garde-antalya": "/fr/antalya-pharmacie-de-garde",
  "/fr/pharmacie-de-garde-izmir": "/fr/izmir-pharmacie-de-garde",
  "/fr/pharmacie-de-garde-bursa": "/fr/bursa-pharmacie-de-garde",
  "/fr/pharmacie-de-garde-bodrum": "/fr/mugla/bodrum-pharmacie-de-garde",
  "/deprem-takibi": "/deprem",
  "/ilac-rehberi": "/blog",
};

const ASSET_OR_SPECIAL_PREFIXES = [
  "/api/",
  "/assets/",
  "/@",
  "/src/",
  "/node_modules/",
  "/.well-known/",
];

const EXACT_PASSTHROUGH_PATHS = new Set([
  "/robots.txt",
  "/sitemap.xml",
  "/ads.txt",
  "/healthz",
  "/llms.txt",
  "/ai-catalog.json",
  "/manifest.webmanifest",
  "/nobetcieczanelife2026indexnowkey.txt",
]);

/**
 * Resolves a single-hop 301 canonical redirect target when needed for:
 * - www.nobetcieczane.life -> nobetcieczane.life
 * - HTTP -> HTTPS (only on production domain)
 * - Uppercase path characters -> lowercase
 * - Trailing slash removal (except "/")
 * - Exact duplicate alias consolidation (/deprem-takibi -> /deprem, verbatim language aliases -> /{lang})
 * Preserves localhost / 127.0.0.1 / AI Studio preview hosts without changing scheme/host.
 */
export function resolveCanonicalRedirect(params: {
  pathname: string;
  search?: string;
  host?: string;
  proto?: string;
}): string | null {
  const rawPath = params.pathname || "/";
  const search = params.search || "";

  const lowerRawPath = rawPath.toLowerCase();
  const isIndexHtml = lowerRawPath === "/index.html";

  if (
    !isIndexHtml &&
    (EXACT_PASSTHROUGH_PATHS.has(lowerRawPath) ||
      ASSET_OR_SPECIAL_PREFIXES.some((p) => rawPath.startsWith(p)) ||
      /\.[a-zA-Z0-9]{2,12}$/.test(rawPath))
  ) {
    return null;
  }

  const rawHost = String(params.host || "").trim().toLowerCase();
  const hostWithoutPort = rawHost.replace(/:\d+$/, "");
  const isProdDomain =
    hostWithoutPort === CANONICAL_HOST || hostWithoutPort === `www.${CANONICAL_HOST}`;

  const rawProto = String(params.proto || "https")
    .split(",")[0]
    .trim()
    .toLowerCase();
  const needsHostOrProtoRedirect =
    isProdDomain && (hostWithoutPort === `www.${CANONICAL_HOST}` || rawProto === "http");

  const collapsedSlashes = rawPath.replace(/\/{2,}/g, "/");
  const strippedTrailing =
    collapsedSlashes.length > 1 ? collapsedSlashes.replace(/\/+$/, "") : collapsedSlashes;
  const lowerPath = isIndexHtml ? "/" : strippedTrailing.toLowerCase();
  const consolidatedPath = DUPLICATE_HOME_ALIAS_TARGETS[lowerPath] || lowerPath;

  const pathChanged = consolidatedPath !== rawPath;

  if (!needsHostOrProtoRedirect && !pathChanged) {
    return null;
  }

  if (isProdDomain) {
    return `${CANONICAL_ORIGIN}${consolidatedPath}${search}`;
  }

  return `${consolidatedPath}${search}`;
}
