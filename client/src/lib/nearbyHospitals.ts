import type { HealthFacility, FacilityType } from "./healthFacilityData";
import { findNearestCityAndDistrict } from "./turkeyGeoData";

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || "").replace(/\/$/, "");

type OsmElement = {
  type: string;
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string>;
};

const cache = new Map<string, { until: number; facilities: HealthFacility[] }>();

export async function getNearbyHospitals(
  latitude: number,
  longitude: number,
  signal?: AbortSignal,
  cityHint?: string,
  districtHint?: string
): Promise<HealthFacility[]> {
  const key = `${latitude.toFixed(2)},${longitude.toFixed(2)}`;
  const cached = cache.get(key);
  if (cached && cached.until > Date.now()) return cached.facilities;

  // 1. Prefer server-cached /api/hospitals proxy (12h cache, multi-mirror failover, zero fabricated fields)
  try {
    const params = new URLSearchParams({
      lat: String(latitude),
      lng: String(longitude),
      radius: "18000",
    });
    if (cityHint) params.set("city", cityHint);
    if (districtHint && districtHint !== "Tümü") params.set("district", districtHint);

    const apiRes = await fetch(`${API_BASE_URL}/api/hospitals?${params.toString()}`, {
      signal: signal
        ? AbortSignal.any([signal, AbortSignal.timeout(13000)])
        : AbortSignal.timeout(13000),
    });
    if (apiRes.ok) {
      const json = await apiRes.json();
      if (json.success && Array.isArray(json.facilities) && json.facilities.length > 0) {
        const list: HealthFacility[] = json.facilities;
        cache.set(key, { until: Date.now() + 15 * 60 * 1000, facilities: list });
        return list;
      }
    }
  } catch (err: any) {
    if (err?.name === "AbortError") throw err;
  }

  // 2. Direct OpenStreetMap Overpass fallback (ZERO fabricated phone/address/landmark!)
  const query = `[out:json][timeout:12];(nwr["amenity"~"hospital|clinic"]["name"](around:18000,${latitude},${longitude});nwr["healthcare"~"hospital|clinic|centre"]["name"](around:18000,${latitude},${longitude}););out center 100;`;
  const endpoints = [
    "https://overpass-api.de/api/interpreter",
    "https://overpass.kumi.systems/api/interpreter",
  ];
  const requestController = new AbortController();
  const requestSignal = signal
    ? AbortSignal.any([signal, requestController.signal, AbortSignal.timeout(10000)])
    : AbortSignal.any([requestController.signal, AbortSignal.timeout(10000)]);

  try {
    const data = await Promise.any(
      endpoints.map(async (endpoint) => {
        const response = await fetch(`${endpoint}?${new URLSearchParams({ data: query })}`, {
          method: "GET",
          headers: { Accept: "application/json" },
          signal: requestSignal,
        });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const ct = response.headers.get("content-type") || "";
        if (!ct.includes("json")) throw new Error("Non-JSON response");
        const candidate = await response.json();
        if (!Array.isArray(candidate.elements) || candidate.elements.length === 0) {
          throw new Error("Harita yanıtı geçersiz");
        }
        return candidate;
      })
    );
    requestController.abort();

    const seen = new Set<string>();
    const facilities: HealthFacility[] = data.elements.flatMap((item: OsmElement) => {
      const lat = item.lat ?? item.center?.lat;
      const lon = item.lon ?? item.center?.lon;
      if (!Number.isFinite(lat) || !Number.isFinite(lon) || !item.tags?.name) return [];

      const tags = item.tags;
      const nameStr = (tags["name:tr"] || tags.name).trim();
      const normName = nameStr.toLocaleLowerCase("tr-TR");
      if (seen.has(normName)) return [];
      seen.add(normName);

      const detected = findNearestCityAndDistrict(lat!, lon!);
      const city = tags["addr:city"] || tags["addr:province"] || cityHint || detected.city;
      const district =
        tags["addr:district"] ||
        tags["addr:town"] ||
        tags["addr:suburb"] ||
        (districtHint && districtHint !== "Tümü"
          ? districtHint
          : detected.district !== "Tümü"
          ? detected.district
          : "");

      const rawAddress =
        tags["addr:full"] ||
        [
          tags["addr:neighbourhood"] || tags["addr:quarter"] || tags["addr:suburb"],
          tags["addr:street"],
          tags["addr:housenumber"] ? `No:${tags["addr:housenumber"]}` : "",
        ]
          .filter(Boolean)
          .join(" ");

      const areaSuffix = [district, city].filter(Boolean).join(" / ");
      const fullAddress = rawAddress ? `${rawAddress}, ${areaSuffix}` : areaSuffix;

      const lowerName = nameStr.toLocaleLowerCase("tr-TR");
      let facType: FacilityType = "hastane";
      let typeName = "Hastane";
      let services = ["Hastane Hizmetleri", "Poliklinikler"];
      let is24 = tags.opening_hours === "24/7" || tags.emergency === "yes";

      if (lowerName.includes("sağlık kabin") || lowerName.includes("kabini")) {
        facType = "saglik_kabini";
        typeName = "Sağlık Kabini";
        services = ["Hemşirelik Hizmetleri", "Enjeksiyon & Pansuman"];
      } else if (
        lowerName.includes("aile sağlığı") ||
        lowerName.includes("asm") ||
        lowerName.includes("sağlık ocağı") ||
        lowerName.includes("toplum sağlığı")
      ) {
        facType = "saglik_ocagi";
        typeName = "Aile Sağlığı Merkezi (ASM)";
        services = ["Aile Hekimliği", "Aşı & Tahlil", "Reçete"];
        is24 = false;
      } else if (tags.amenity === "clinic" || tags.healthcare === "clinic" || tags.healthcare === "centre") {
        facType = lowerName.includes("hastane") ? "hastane" : "saglik_ocagi";
        typeName = lowerName.includes("hastane") ? "Hastane" : "Sağlık Merkezi / Poliklinik";
      } else if (lowerName.includes("devlet") || lowerName.includes("şehir") || tags.emergency === "yes") {
        services = ["7/24 Acil Servis", "Poliklinikler"];
        is24 = true;
      }

      return [
        {
          id: `osm-${item.type}-${item.id}`,
          name: nameStr,
          type: facType,
          typeName,
          city,
          district,
          address: fullAddress,
          landmark: (tags["addr:place"] || tags.operator || "").trim(),
          phone: (tags.phone || tags["contact:phone"] || "").trim(),
          emergencyPhone: "112",
          is24Hours: is24,
          services,
          location: { latitude: lat!, longitude: lon! },
        },
      ];
    });

    cache.set(key, { until: Date.now() + 15 * 60 * 1000, facilities });
    return facilities;
  } catch {
    requestController.abort();
    throw new Error("Harita servislerine erişilemedi");
  }
}
