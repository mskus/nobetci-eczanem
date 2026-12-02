import { getCache, setCache } from "./cacheService.js";
import { toTurkishSlug } from "../../shared/turkeyDistricts.js";

const BASE_URL = "https://eczaneadresi.com/api/public/v1";
const HEADERS = {
  Accept: "application/json",
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
};

function getFreshCacheExpiry(minutes = 30): string {
  const now = new Date();
  const shortExp = new Date(now.getTime() + minutes * 60 * 1000);
  // Also expire at next 08:35 TR (05:35 UTC) duty transition
  const nextDuty = new Date(now);
  nextDuty.setUTCHours(5, 35, 0, 0);
  if (now >= nextDuty) {
    nextDuty.setUTCDate(nextDuty.getUTCDate() + 1);
  }
  return (shortExp < nextDuty ? shortExp : nextDuty).toISOString();
}

export interface EczaneAdresiPharmacy {
  id: number | string;
  name: string;
  slug: string;
  url?: string;
  phone: string;
  phoneE164?: string;
  address: string;
  city: string;
  district?: string;
  lat?: number | null;
  lng?: number | null;
  distance_m?: number;
  mapsUrl?: string;
  dutyStart?: string;
  dutyEnd?: string;
  dutyStatus?: string;
  isOnDutyNow?: boolean;
  duty?: {
    date: string;
    isVerified: boolean;
  };
}

/**
 * 1. GET /duty-pharmacies
 * Official e-Devlet / TİTCK duty pharmacies for any of Turkey's 81 cities.
 * Fetches full city (limit=200) and caches for 30 minutes so district filtering is instant and never truncated.
 */
export async function getEczaneAdresiDutyPharmacies(params: {
  city: string;
  district?: string;
  limit?: number;
}) {
  const citySlug = toTurkishSlug(params.city);
  const districtSlug =
    params.district && params.district !== "Tümü" && toTurkishSlug(params.district) !== "tumu"
      ? toTurkishSlug(params.district)
      : undefined;
  const limit = Math.max(params.limit || 200, 200);

  const cacheKey = `ea:duty-city:${citySlug}`;
  let data = getCache<any>(cacheKey);
  let wasCacheHit = true;

  if (!data) {
    wasCacheHit = false;
    const url = `${BASE_URL}/duty-pharmacies?city=${encodeURIComponent(citySlug)}&limit=${limit}`;

    const res = await fetch(url, {
      headers: HEADERS,
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) {
      throw new Error(`HTTP_${res.status}: ${res.statusText}`);
    }
    data = await res.json();
    if (Array.isArray(data?.pharmacies) && data.pharmacies.length > 0) {
      setCache(cacheKey, data, getFreshCacheExpiry(30));
    }
  }

  const allPharmacies: EczaneAdresiPharmacy[] = Array.isArray(data?.pharmacies)
    ? data.pharmacies
    : [];

  const filtered = districtSlug
    ? allPharmacies.filter((p) => {
        const pDist = toTurkishSlug(p.district || "");
        return pDist === districtSlug || pDist.includes(districtSlug) || districtSlug.includes(pDist);
      })
    : allPharmacies;

  return {
    ...data,
    pharmacies: filtered,
    count: filtered.length,
    wasCacheHit,
  };
}

/**
 * 2. GET /nearest-pharmacies
 * GPS koordinatına en yakın nöbetçi eczaneler.
 */
export async function getEczaneAdresiNearestPharmacies(params: {
  lat: number;
  lng: number;
  limit?: number;
}) {
  const latRounded = Number(params.lat).toFixed(3);
  const lngRounded = Number(params.lng).toFixed(3);
  const limit = params.limit || 15;

  const cacheKey = `ea:nearest:${latRounded}_${lngRounded}_${limit}`;
  const cached = getCache<any>(cacheKey);
  if (cached) {
    return { ...cached, wasCacheHit: true };
  }

  const url = `${BASE_URL}/nearest-pharmacies?lat=${encodeURIComponent(params.lat)}&lng=${encodeURIComponent(params.lng)}&limit=${limit}`;

  const res = await fetch(url, {
    headers: HEADERS,
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) {
    throw new Error(`HTTP_${res.status}: ${res.statusText}`);
  }
  const data = await res.json();
  if (Array.isArray(data?.pharmacies) && data.pharmacies.length > 0) {
    setCache(cacheKey, data, getFreshCacheExpiry(30));
  }
  return { ...data, wasCacheHit: false };
}

/**
 * 3. GET /iller
 */
export async function getEczaneAdresiIller() {
  const cacheKey = "ea:iller";
  const cached = getCache<any>(cacheKey);
  if (cached) {
    return { ...cached, wasCacheHit: true };
  }

  const url = `${BASE_URL}/iller`;
  const res = await fetch(url, { headers: HEADERS, signal: AbortSignal.timeout(8000) });
  if (!res.ok) {
    throw new Error(`HTTP_${res.status}: ${res.statusText}`);
  }
  const data = await res.json();
  setCache(cacheKey, data);
  return { ...data, wasCacheHit: false };
}

/**
 * 4. GET /eczane/{slug}
 */
export async function getEczaneAdresiDetail(slug: string) {
  const cacheKey = `ea:eczane:${slug}`;
  const cached = getCache<any>(cacheKey);
  if (cached) {
    return { ...cached, wasCacheHit: true };
  }

  const url = `${BASE_URL}/eczane/${encodeURIComponent(slug)}`;
  const res = await fetch(url, { headers: HEADERS, signal: AbortSignal.timeout(8000) });
  if (!res.ok) {
    throw new Error(`HTTP_${res.status}: ${res.statusText}`);
  }
  const data = await res.json();
  setCache(cacheKey, data, getFreshCacheExpiry(30));
  return { ...data, wasCacheHit: false };
}
