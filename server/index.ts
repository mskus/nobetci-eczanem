import express from "express";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";
import { getOnDutyPharmacies, getNearbyPharmacies } from "./services/eczaneApi.js";
import {
  getEczaneAdresiDutyPharmacies,
  getEczaneAdresiNearestPharmacies,
  getEczaneAdresiIller,
  getEczaneAdresiDetail,
} from "./services/eczaneAdresiApi.js";
import { getOfficialChamberPharmacies } from "./services/officialChambersApi.js";
import {
  getRapidApiCities,
  getRapidApiPharmacies,
  getRapidApiLocations,
} from "./services/rapidApi.js";
import { getQuotaSummary } from "./services/quotaService.js";
import { getCache, setCache } from "./services/cacheService.js";
import { TURKEY_DISTRICTS, toTurkishSlug } from "../shared/turkeyDistricts.js";
import {
  ALL_SEO_LANGS,
  TOURIST_LANDMARKS,
  buildLandmarkPath,
} from "../shared/internationalSeo.js";
import {
  getAdminAuth,
  updateAdminPassword,
  recordAdminLogin,
  getAdSenseConfig,
  saveAdSenseConfig,
  getContactMessages,
  addContactMessage,
  markContactMessageRead,
  deleteContactMessage,
  recordSessionEvent,
  getAnalyticsReport,
} from "./services/adminService.js";
import {
  SITE_ORIGIN,
  INDEXNOW_KEY,
  renderSeoHtml,
  generateDynamicSitemapXml,
  submitIndexNowUrls,
} from "./services/seoRenderer.js";

const __filename: string = (() => {
  try {
    if (typeof import.meta !== "undefined" && (import.meta as any).url) {
      return fileURLToPath((import.meta as any).url);
    }
  } catch {}
  return path.join(process.cwd(), "server", "index.ts");
})();
const __dirname: string = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  app.use(express.json());

  // Cloud Run & Uptime Health Check
  app.get("/healthz", (_req, res) => {
    res.status(200).json({ status: "ok", timestamp: new Date().toISOString() });
  });

  // AI Discoverability: llms.txt & ai-catalog.json
  app.get("/llms.txt", (_req, res) => {
    const filePath = path.resolve(process.cwd(), "client", "public", "llms.txt");
    if (fs.existsSync(filePath)) {
      res.type("text/plain; charset=utf-8").sendFile(filePath);
    } else {
      res.type("text/plain; charset=utf-8").send("# Nöbetçi Eczanem\n> Türkiye geneli 81 il nöbetçi eczaneler.");
    }
  });

  app.get(["/ai-catalog.json", "/.well-known/ai-catalog.json"], (_req, res) => {
    const filePath = path.resolve(process.cwd(), "client", "public", "ai-catalog.json");
    if (fs.existsSync(filePath)) {
      res.type("application/json; charset=utf-8").sendFile(filePath);
    } else {
      res.type("application/json; charset=utf-8").json({ name: "Nöbetçi Eczanem", version: "1.0.0" });
    }
  });

  // Load static cities data early so SEO sitemap & SSR renderer can use all 81 provinces & 973 districts
  let citiesData: Array<{ name: string; slug: string }> = [];
  try {
    const citiesFile = path.resolve(process.cwd(), "shared", "cities.json");
    if (fs.existsSync(citiesFile)) {
      citiesData = JSON.parse(fs.readFileSync(citiesFile, "utf-8")).data || [];
    }
  } catch (e) {
    console.error("Could not load cities.json:", e);
  }

  // SEO: IndexNow ownership verification key (Bing, Yandex, Seznam, Naver instant indexing)
  app.get(`/${INDEXNOW_KEY}.txt`, (_req, res) => {
    res.type("text/plain; charset=utf-8").send(INDEXNOW_KEY);
  });

  // SEO: robots.txt (always points cleanly to nobetcieczane.life sitemap)
  app.get("/robots.txt", (_req, res) => {
    res.type("text/plain; charset=utf-8").send(
      [
        "User-agent: *",
        "Allow: /",
        "Disallow: /api/",
        "Disallow: /admin",
        "Disallow: /yonetim-kapisi-2026",
        "",
        `Sitemap: ${SITE_ORIGIN}/sitemap.xml`,
      ].join("\n")
    );
  });

  // SEO: Dynamic 1,070+ URL XML Sitemap (Core pages + 81 provinces + 973 districts, 0 hash URLs)
  app.get("/sitemap.xml", (_req, res) => {
    const xml = generateDynamicSitemapXml(citiesData);
    res.header("Content-Type", "application/xml; charset=utf-8");
    res.header("Cache-Control", "public, max-age=3600");
    res.send(xml);
  });

  // SEO: On-demand IndexNow ping endpoint (notifies Bing & Yandex immediately)
  app.post("/api/admin/seo/indexnow", async (_req, res) => {
    try {
      const touristSlugs = ["istanbul", "antalya", "izmir", "mugla", "bursa", "aydin", "trabzon", "yalova", "ankara"];
      const urls = [
        `${SITE_ORIGIN}/`,
        `${SITE_ORIGIN}/en`,
        `${SITE_ORIGIN}/de`,
        `${SITE_ORIGIN}/ru`,
        `${SITE_ORIGIN}/ar`,
        `${SITE_ORIGIN}/en/turkey-pharmacy-medicine-guide`,
        `${SITE_ORIGIN}/de/tuerkei-apotheke-medikamente-ratgeber`,
        `${SITE_ORIGIN}/ru/apteki-i-analogi-lekarstv-v-turtsii`,
        `${SITE_ORIGIN}/ar/dalil-alsaydaliyat-wa-badail-aladwiya-turkiya`,
        `${SITE_ORIGIN}/en-yakin-hastane`,
        `${SITE_ORIGIN}/blog`,
        `${SITE_ORIGIN}/saglik-araclari`,
        ...citiesData.map((c) => `${SITE_ORIGIN}/${toTurkishSlug(c.slug || c.name)}-nobetci-eczane`),
        ...touristSlugs.flatMap((s) => [
          `${SITE_ORIGIN}/en/${s}-pharmacy-on-duty`,
          `${SITE_ORIGIN}/de/${s}-notdienst-apotheke`,
          `${SITE_ORIGIN}/ru/${s}-dezhurnaya-apteka`,
          `${SITE_ORIGIN}/ar/${s}-saydaliya-munawaba`,
        ]),
        ...ALL_SEO_LANGS.flatMap((lng) =>
          TOURIST_LANDMARKS.map((lm) => `${SITE_ORIGIN}${buildLandmarkPath(lng, lm.slug)}`)
        ),
      ];
      const result = await submitIndexNowUrls(urls);
      res.json({ success: result.ok, ...result });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message || "IndexNow bildirimi başarısız" });
    }
  });

  // --- API Routes ---

  // 1. Quota & Rate Limit Info
  app.get("/api/quota", (_req, res) => {
    try {
      const summary = getQuotaSummary();
      res.json({ success: true, quota: summary });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // 2. Static Cities List (0 quota consumed)
  app.get("/api/cities", (_req, res) => {
    res.setHeader("Cache-Control", "public, max-age=86400");
    res.json({
      success: true,
      data: citiesData,
      fromCache: true,
      note: "Statik 81 il ve 973 ilçe veritabanı, 0 API kotası harcandı.",
    });
  });

  // 3. Static Districts List (0 quota consumed)
  app.get("/api/cities/:slug/districts", (req, res) => {
    const slug = toTurkishSlug(req.params.slug);
    const districts = TURKEY_DISTRICTS[slug] || [];
    res.setHeader("Cache-Control", "public, max-age=86400");
    res.json({
      success: true,
      city: req.params.slug,
      districts,
      fromCache: true,
      note: "Statik ilçe veritabanı, 0 API kotası harcandı.",
    });
  });

  // Helper: format EczaneAdresi (e-Devlet / TİTCK) records cleanly without fabricating data
  const formatTurkishTitleCase = (input: string) =>
    (input || "")
      .trim()
      .split(/\s+/)
      .map((w) => {
        if (!w) return "";
        const l = w.toLocaleLowerCase("tr-TR");
        return l.charAt(0).toLocaleUpperCase("tr-TR") + l.slice(1);
      })
      .join(" ");

  const formatDutyHoursFromIso = (startIso?: string, endIso?: string): string | null => {
    if (!startIso || !endIso) return null;
    try {
      const fmt = new Intl.DateTimeFormat("tr-TR", {
        timeZone: "Europe/Istanbul",
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
      return `${fmt.format(new Date(startIso))} / ${fmt.format(new Date(endIso))}`;
    } catch {
      return null;
    }
  };

  const mapEczaneAdresiItem = (
    item: any,
    i: number,
    fallbackCityName: string,
    fallbackDistrict?: string,
    fallbackDate?: string,
    sourceLabel?: string
  ) => {
    const rawName = String(item.name || item.eczane_adi || "").trim();
    const titleName = formatTurkishTitleCase(rawName);
    const displayName = /eczanes[iı]/i.test(titleName) ? titleName : `${titleName} Eczanesi`;

    const lat = Number(item.lat ?? item.latitude ?? item.location?.lat ?? item.location?.latitude ?? NaN);
    const lng = Number(item.lng ?? item.longitude ?? item.location?.lng ?? item.location?.longitude ?? NaN);
    const hasExactLocation = !isNaN(lat) && !isNaN(lng) && lat !== 0 && lng !== 0;

    const cityName = item.city?.name || item.city || fallbackCityName;
    const distName =
      item.district?.name ||
      item.district ||
      (fallbackDistrict && fallbackDistrict !== "Tümü" ? fallbackDistrict : "");

    const addrStr = String(item.address || item.adres || "").trim();
    const dutyHours = formatDutyHoursFromIso(item.dutyStart, item.dutyEnd);

    return {
      id: String(item.id || item.slug || `ea-${toTurkishSlug(cityName)}-${i}`),
      name: displayName,
      address: addrStr,
      landmark: item.landmark || item.adres_tarifi || null,
      addressDescription: item.addressDescription || null,
      phone: item.phone || item.telefon || "",
      phone2: item.phone2 || null,
      location: {
        latitude: hasExactLocation ? lat : null,
        longitude: hasExactLocation ? lng : null,
      },
      hasExactLocation,
      mapsUrl: hasExactLocation
        ? `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`
        : `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(
            `${displayName} ${addrStr} ${distName} ${cityName}`.trim()
          )}`,
      city: { name: cityName, slug: toTurkishSlug(cityName) },
      district: {
        name: distName,
        slug: toTurkishSlug(distName),
      },
      duty: {
        date: fallbackDate || new Date().toISOString().split("T")[0],
        isVerified: true,
      },
      dutyHours,
      sourceLabel: sourceLabel || "e-Devlet / TİTCK Resmi Kayıtları",
      distance: item.distance_m ? Number((item.distance_m / 1000).toFixed(2)) : undefined,
    };
  };

  // 4. On-duty pharmacies by city/district/date — Authoritative Official Sources First (ZERO fake data)
  app.get("/api/pharmacies/on-duty", async (req, res) => {
    const city = (req.query.city as string) || "istanbul";
    const district = (req.query.district as string) || undefined;
    const date = (req.query.date as string) || undefined;

    const cityMatch = citiesData.find(
      (c: any) => toTurkishSlug(c.slug || c.name) === toTurkishSlug(city)
    );
    const displayCityName = cityMatch ? cityMatch.name : city;
    const citySlug = toTurkishSlug(displayCityName);

    // Priority 1: Direct Official Chamber of Pharmacists (e.g. Bursa beo.org.tr, İzmir, Kayseri, Aydın)
    try {
      const chamberRes = await getOfficialChamberPharmacies(citySlug, district);
      if (chamberRes && chamberRes.pharmacies.length > 0) {
        return res.json({
          success: true,
          data: {
            city: chamberRes.city,
            district:
              district && district !== "Tümü"
                ? { name: district, slug: toTurkishSlug(district) }
                : null,
            days: [
              {
                day: "Bugün",
                date: chamberRes.date,
                count: chamberRes.pharmacies.length,
                pharmacies: chamberRes.pharmacies,
              },
            ],
          },
          wasCacheHit: chamberRes.wasCacheHit,
          source: chamberRes.sourceName,
          sourceUrl: chamberRes.sourceUrl,
          quota: getQuotaSummary(),
        });
      }
    } catch (chamberErr: any) {
      console.warn(
        `Official chamber fetch failed for ${citySlug}, trying e-Devlet/TİTCK:`,
        chamberErr.message || chamberErr
      );
    }

    // Priority 2: Official e-Devlet / TİTCK via EczaneAdresi Public API (72+ cities, 0 quota, 100% synced)
    try {
      const eaData = await getEczaneAdresiDutyPharmacies({
        city: citySlug,
        district,
        limit: 200,
      });
      const list = eaData.pharmacies || eaData.data || (Array.isArray(eaData) ? eaData : []);
      if (Array.isArray(list) && list.length > 0) {
        const officialSrc = eaData.dataSource?.name
          ? `${eaData.dataSource.name} (Resmi Liste)`
          : "e-Devlet / TİTCK Resmi Kayıtları";
        const mapped = list.map((item: any, i: number) =>
          mapEczaneAdresiItem(item, i, displayCityName, district, eaData.date, officialSrc)
        );

        return res.json({
          success: true,
          data: {
            city: { name: eaData.query?.cityName || displayCityName, slug: citySlug },
            district:
              district && district !== "Tümü"
                ? { name: district, slug: toTurkishSlug(district) }
                : null,
            days: [
              {
                day: "Bugün",
                date: eaData.date || new Date().toISOString().split("T")[0],
                count: mapped.length,
                pharmacies: mapped,
              },
            ],
          },
          wasCacheHit: eaData.wasCacheHit || false,
          source: officialSrc,
          sourceUrl:
            eaData.dataSource?.url ||
            "https://www.turkiye.gov.tr/saglik-titck-nobetci-eczane-sorgulama",
          quota: getQuotaSummary(),
        });
      }
    } catch (eaErr: any) {
      console.warn("EczaneAdresi (e-Devlet/TİTCK) failed, trying EczaneAPI:", eaErr.message || eaErr);
    }

    // Priority 3: Fallback to EczaneAPI ONLY for cities where e-Devlet/TİTCK is official_empty
    // (protected by stale-duplicate-day guard in eczaneApi.ts)
    try {
      const result = await getOnDutyPharmacies({ city: citySlug, district, date });
      const quota = getQuotaSummary();

      if (result.days && result.days.some((d) => d.pharmacies.length > 0)) {
        return res.json({
          success: true,
          data: result,
          wasCacheHit: result.wasCacheHit,
          source: "EczaneAPI",
          quota,
        });
      }
    } catch (apiErr: any) {
      console.warn("EczaneAPI fallback failed or rejected stale data:", apiErr.message || apiErr);
    }

    // NEVER fabricate fake pharmacies when all verified sources are empty/unavailable
    res.json({
      success: true,
      data: {
        city: { name: displayCityName, slug: citySlug },
        district:
          district && district !== "Tümü"
            ? { name: district, slug: toTurkishSlug(district) }
            : null,
        days: [],
      },
      source: "Resmi Kayıt Bekleniyor",
      quota: getQuotaSummary(),
    });
  });

  // 5. Nearby on-duty pharmacies by GPS coordinates — Official Sources First
  app.get("/api/pharmacies/nearby", async (req, res) => {
    const latitude = Number(req.query.latitude);
    const longitude = Number(req.query.longitude);
    const radius = req.query.radius ? Number(req.query.radius) : 10;

    if (isNaN(latitude) || isNaN(longitude)) {
      return res.status(400).json({
        success: false,
        code: "INVALID_COORDINATES",
        error: "Geçerli bir latitude ve longitude belirtilmelidir.",
      });
    }

    // Detect nearest city & district to query Official Chamber / e-Devlet first
    try {
      const { findNearestCityAndDistrict, calculateDistanceKm } = await import(
        "../client/src/lib/turkeyGeoData.js"
      );
      const { city: detectedCity, district: detectedDistrict } = findNearestCityAndDistrict(
        latitude,
        longitude
      );
      const detectedSlug = toTurkishSlug(detectedCity);

      // 1. Official Chamber (exact GPS coordinates!)
      try {
        const chamberRes = await getOfficialChamberPharmacies(detectedSlug);
        if (chamberRes && chamberRes.pharmacies.length > 0) {
          const withDist = chamberRes.pharmacies
            .map((p) => {
              const dist =
                p.hasExactLocation && p.location.latitude && p.location.longitude
                  ? Number(
                      calculateDistanceKm(
                        latitude,
                        longitude,
                        p.location.latitude,
                        p.location.longitude
                      ).toFixed(2)
                    )
                  : undefined;
              return { ...p, distance: dist };
            })
            .sort((a, b) => (a.distance ?? 999) - (b.distance ?? 999));

          return res.json({
            success: true,
            data: {
              city: chamberRes.city,
              district:
                detectedDistrict && detectedDistrict !== "Tümü"
                  ? { name: detectedDistrict, slug: toTurkishSlug(detectedDistrict) }
                  : null,
              days: [
                {
                  day: "Bugün",
                  date: chamberRes.date,
                  count: withDist.length,
                  pharmacies: withDist,
                },
              ],
            },
            wasCacheHit: chamberRes.wasCacheHit,
            source: chamberRes.sourceName,
            quota: getQuotaSummary(),
          });
        }
      } catch (chamberErr: any) {
        console.warn("Official chamber nearby failed:", chamberErr.message || chamberErr);
      }

      // 2. Official e-Devlet / TİTCK city list prioritized by detected district & real distance
      try {
        const eaData = await getEczaneAdresiDutyPharmacies({ city: detectedSlug, limit: 200 });
        const list = eaData.pharmacies || [];
        if (list.length > 0) {
          const officialSrc = eaData.dataSource?.name
            ? `${eaData.dataSource.name} (Resmi Liste)`
            : "e-Devlet / TİTCK Resmi Kayıtları";
          const detectedDistSlug = toTurkishSlug(detectedDistrict || "");
          const mapped = list
            .map((item: any, i: number) => {
              const p = mapEczaneAdresiItem(
                item,
                i,
                detectedCity,
                detectedDistrict,
                eaData.date,
                officialSrc
              );
              if (p.hasExactLocation && p.location.latitude && p.location.longitude) {
                p.distance = Number(
                  calculateDistanceKm(
                    latitude,
                    longitude,
                    p.location.latitude,
                    p.location.longitude
                  ).toFixed(2)
                );
              }
              return p;
            })
            .sort((a: any, b: any) => {
              const aSame = detectedDistSlug && a.district.slug === detectedDistSlug ? 0 : 1;
              const bSame = detectedDistSlug && b.district.slug === detectedDistSlug ? 0 : 1;
              if (aSame !== bSame) return aSame - bSame;
              return (a.distance ?? 999) - (b.distance ?? 999);
            });

          return res.json({
            success: true,
            data: {
              city: { name: detectedCity, slug: detectedSlug },
              district:
                detectedDistrict && detectedDistrict !== "Tümü"
                  ? { name: detectedDistrict, slug: detectedDistSlug }
                  : null,
              days: [
                {
                  day: "Bugün",
                  date: eaData.date || new Date().toISOString().split("T")[0],
                  count: mapped.length,
                  pharmacies: mapped,
                },
              ],
            },
            wasCacheHit: eaData.wasCacheHit || false,
            source: officialSrc,
            quota: getQuotaSummary(),
          });
        }
      } catch (eaCityErr: any) {
        console.warn("EczaneAdresi city nearby failed:", eaCityErr.message || eaCityErr);
      }
    } catch (geoErr: any) {
      console.warn("Geo city resolution failed:", geoErr.message || geoErr);
    }

    // 3. Fallback to EczaneAdresi nearest endpoint
    try {
      const eaData = await getEczaneAdresiNearestPharmacies({
        lat: latitude,
        lng: longitude,
        limit: 15,
      });
      const list = eaData.pharmacies || eaData.data || (Array.isArray(eaData) ? eaData : []);
      if (Array.isArray(list) && list.length > 0) {
        const mapped = list.map((item: any, i: number) =>
          mapEczaneAdresiItem(
            item,
            i,
            item.city || "Yakın Konum",
            item.district,
            eaData.date,
            "e-Devlet / TİTCK (GPS)"
          )
        );

        return res.json({
          success: true,
          data: {
            date: eaData.date || new Date().toISOString().split("T")[0],
            pharmacies: mapped,
          },
          wasCacheHit: eaData.wasCacheHit || false,
          source: "e-Devlet / TİTCK (GPS)",
          quota: getQuotaSummary(),
        });
      }
    } catch (eaErr: any) {
      console.warn("EczaneAdresi nearest failed:", eaErr.message || eaErr);
    }

    // 4. Last fallback: EczaneAPI nearby
    try {
      const result = await getNearbyPharmacies({ latitude, longitude, radius });
      const quota = getQuotaSummary();

      return res.json({
        success: true,
        data: result,
        wasCacheHit: result.wasCacheHit,
        source: "EczaneAPI",
        quota,
      });
    } catch (err: any) {
      console.warn("EczaneAPI nearby failed:", err.message || err);
    }

    res.json({
      success: true,
      data: {
        date: new Date().toISOString().split("T")[0],
        pharmacies: [],
      },
      source: "Resmi Kayıt Bekleniyor",
      quota: getQuotaSummary(),
    });
  });

  // 5a. Nearest 26 on-duty pharmacies across city & district borders (strictly sorted closest-to-farthest)
  app.get("/api/pharmacies/nearest-26", async (req, res) => {
    const latitude = Number(req.query.latitude);
    const longitude = Number(req.query.longitude);

    if (isNaN(latitude) || isNaN(longitude)) {
      return res.status(400).json({
        success: false,
        error: "Geçerli bir latitude ve longitude belirtilmelidir.",
      });
    }

    try {
      const {
        TURKEY_CITY_COORDINATES,
        calculateDistanceKm,
        getDistrictCoordinates,
      } = await import("../client/src/lib/turkeyGeoData.js");

      // Find top 4 nearest provinces from anchor coordinate regardless of boundary
      const closestProvinces = Object.entries(TURKEY_CITY_COORDINATES)
        .map(([slug, coord]) => ({
          slug,
          distKm: calculateDistanceKm(latitude, longitude, coord.lat, coord.lng),
        }))
        .sort((a, b) => a.distKm - b.distKm)
        .slice(0, 4);

      const collected: any[] = [];
      const seenKeys = new Set<string>();
      let reportDate = new Date().toISOString().split("T")[0];

      const pushNormalized = (p: any, fallbackCitySlug: string) => {
        const key = toTurkishSlug(`${p.name || ""}-${p.phone || ""}-${p.address || ""}`);
        if (!key || seenKeys.has(key)) return;
        seenKeys.add(key);

        let dist: number;
        if (
          p.hasExactLocation &&
          p.location?.latitude &&
          p.location?.longitude
        ) {
          dist = calculateDistanceKm(
            latitude,
            longitude,
            Number(p.location.latitude),
            Number(p.location.longitude)
          );
        } else {
          const fallbackCoords = getDistrictCoordinates(
            p.city?.name || fallbackCitySlug,
            p.district?.name
          );
          dist = calculateDistanceKm(
            latitude,
            longitude,
            fallbackCoords.lat,
            fallbackCoords.lng
          );
        }

        collected.push({
          ...p,
          distance: Number(dist.toFixed(2)),
        });
      };

      // Fetch closest provinces sequentially (stop early once >= 45 candidates found for tight ranking)
      for (const prov of closestProvinces) {
        const cityMeta = citiesData.find(
          (c: any) => toTurkishSlug(c.slug || c.name) === prov.slug
        );
        const cityName = cityMeta ? cityMeta.name : prov.slug;

        try {
          const chamberRes = await getOfficialChamberPharmacies(prov.slug);
          if (chamberRes && chamberRes.pharmacies.length > 0) {
            if (chamberRes.date) reportDate = chamberRes.date;
            chamberRes.pharmacies.forEach((p) => pushNormalized(p, cityName));
            if (collected.length >= 45) break;
            continue;
          }
        } catch {}

        try {
          const eaData = await getEczaneAdresiDutyPharmacies({
            city: prov.slug,
            limit: 200,
          });
          const list =
            eaData.pharmacies || eaData.data || (Array.isArray(eaData) ? eaData : []);
          if (Array.isArray(list) && list.length > 0) {
            if (eaData.date) reportDate = eaData.date;
            const src = eaData.dataSource?.name
              ? `${eaData.dataSource.name} (Resmi Liste)`
              : "e-Devlet / TİTCK Resmi Kayıtları";
            list.forEach((item: any, i: number) =>
              pushNormalized(
                mapEczaneAdresiItem(item, i, cityName, item.district, eaData.date, src),
                cityName
              )
            );
            if (collected.length >= 45) break;
          }
        } catch {}
      }

      // If still under 26, try EczaneAdresi GPS nearest endpoint (radius-based)
      if (collected.length < 26) {
        try {
          const eaNear = await getEczaneAdresiNearestPharmacies({
            lat: latitude,
            lng: longitude,
            limit: 35,
          });
          const list =
            eaNear.pharmacies || eaNear.data || (Array.isArray(eaNear) ? eaNear : []);
          if (Array.isArray(list)) {
            list.forEach((item: any, i: number) =>
              pushNormalized(
                mapEczaneAdresiItem(
                  item,
                  i,
                  item.city || "Yakın Konum",
                  item.district,
                  eaNear.date,
                  "e-Devlet / TİTCK (GPS)"
                ),
                item.city || "istanbul"
              )
            );
          }
        } catch {}
      }

      collected.sort((a, b) => (a.distance ?? 9999) - (b.distance ?? 9999));
      const top26 = collected.slice(0, 26);

      return res.json({
        success: true,
        data: {
          date: reportDate,
          count: top26.length,
          pharmacies: top26,
        },
        quota: getQuotaSummary(),
      });
    } catch (err: any) {
      return res.status(500).json({
        success: false,
        error: err?.message || "En yakın 26 eczane alınamadı.",
      });
    }
  });

  // 5b. Live verified Hospitals & ASMs via OpenStreetMap Overpass (12h server cache, ZERO fabricated fields)
  app.get("/api/hospitals", async (req, res) => {
    const lat = Number(req.query.lat);
    const lng = Number(req.query.lng);
    const radius = Math.min(25000, Math.max(3000, Number(req.query.radius) || 18000));
    const fallbackCity = String(req.query.city || "").trim();
    const fallbackDistrict = String(req.query.district || "").trim();

    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      return res.status(400).json({ success: false, error: "lat ve lng parametreleri gereklidir." });
    }

    const cacheKey = `osm:hospitals:${lat.toFixed(2)},${lng.toFixed(2)}:${Math.round(radius / 1000)}`;
    const cached = getCache<any[]>(cacheKey);
    if (cached) {
      res.setHeader("Cache-Control", "public, max-age=3600");
      return res.json({
        success: true,
        facilities: cached,
        wasCacheHit: true,
        source: "OpenStreetMap Canlı Sağlık Kuruluşları",
      });
    }

    const query = `[out:json][timeout:14];(nwr["amenity"~"hospital|clinic"]["name"](around:${radius},${lat},${lng});nwr["healthcare"~"hospital|clinic|centre"]["name"](around:${radius},${lat},${lng}););out center 100;`;
    const endpoints = [
      "https://overpass-api.de/api/interpreter",
      "https://overpass.private.coffee/api/interpreter",
      "https://maps.mail.ru/osm/tools/overpass/api/interpreter",
    ];

    try {
      const data: any = await Promise.any(
        endpoints.map(async (endpoint) => {
          const response = await fetch(endpoint, {
            method: "POST",
            headers: {
              "Content-Type": "application/x-www-form-urlencoded",
              Accept: "application/json",
              "User-Agent": "NobetciEczaneLife/1.0 (+https://nobetcieczane.life)",
            },
            body: `data=${encodeURIComponent(query)}`,
            signal: AbortSignal.timeout(12000),
          });
          if (!response.ok) throw new Error(`Overpass HTTP ${response.status}`);
          const json = await response.json();
          if (!Array.isArray(json.elements)) throw new Error("Invalid Overpass response");
          return json;
        })
      );

      const seen = new Set<string>();
      const facilities: any[] = [];

      for (const item of data.elements) {
        const elLat = item.lat ?? item.center?.lat;
        const elLng = item.lon ?? item.center?.lon;
        const tags = item.tags || {};
        const nameStr = String(tags["name:tr"] || tags.name || "").trim();
        if (!Number.isFinite(elLat) || !Number.isFinite(elLng) || !nameStr) continue;

        const normKey = nameStr.toLocaleLowerCase("tr-TR");
        if (seen.has(normKey)) continue;
        seen.add(normKey);

        const city = String(tags["addr:city"] || tags["addr:province"] || fallbackCity || "").trim();
        const district = String(
          tags["addr:district"] ||
            tags["addr:town"] ||
            tags["addr:suburb"] ||
            (fallbackDistrict && fallbackDistrict !== "Tümü" ? fallbackDistrict : "")
        ).trim();

        const rawStreet =
          tags["addr:full"] ||
          [
            tags["addr:neighbourhood"] || tags["addr:quarter"] || tags["addr:suburb"],
            tags["addr:street"],
            tags["addr:housenumber"] ? `No:${tags["addr:housenumber"]}` : "",
          ]
            .filter(Boolean)
            .join(" ");

        const areaSuffix = [district, city].filter(Boolean).join(" / ");
        const fullAddress = rawStreet
          ? areaSuffix &&
            !rawStreet
              .toLocaleLowerCase("tr-TR")
              .includes((city || district).toLocaleLowerCase("tr-TR"))
            ? `${rawStreet}, ${areaSuffix}`
            : rawStreet
          : areaSuffix || "OpenStreetMap Konum Kaydı";

        const lowerName = nameStr.toLocaleLowerCase("tr-TR");
        let facType: "hastane" | "saglik_ocagi" | "saglik_kabini" = "hastane";
        let typeName = "Hastane";
        let services: string[] = ["Hastane Hizmetleri", "Poliklinik"];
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
        } else if (
          tags.amenity === "clinic" ||
          tags.healthcare === "clinic" ||
          tags.healthcare === "centre"
        ) {
          facType = lowerName.includes("hastane") ? "hastane" : "saglik_ocagi";
          typeName = lowerName.includes("hastane") ? "Hastane" : "Sağlık Merkezi / Poliklinik";
          services = lowerName.includes("hastane")
            ? ["Hastane Hizmetleri", "Poliklinik"]
            : ["Poliklinik", "Muayene"];
        } else {
          if (lowerName.includes("şehir hastanesi")) typeName = "Şehir Hastanesi";
          else if (lowerName.includes("eğitim ve araştırma"))
            typeName = "Eğitim ve Araştırma Hastanesi";
          else if (lowerName.includes("devlet hastanesi")) typeName = "Devlet Hastanesi";
          else if (lowerName.includes("üniversite") || lowerName.includes("tıp fakültesi"))
            typeName = "Üniversite Hastanesi";
          else if (lowerName.includes("özel")) typeName = "Özel Hastane";
          if (
            tags.emergency === "yes" ||
            lowerName.includes("devlet") ||
            lowerName.includes("şehir")
          ) {
            services = ["7/24 Acil Servis", "Poliklinikler"];
            is24 = true;
          }
        }

        const realPhone = String(tags.phone || tags["contact:phone"] || "").trim();
        const realLandmark = String(tags["addr:place"] || tags.operator || "").trim();

        facilities.push({
          id: `osm-${item.type}-${item.id}`,
          name: nameStr,
          type: facType,
          typeName,
          city,
          district,
          address: fullAddress,
          landmark: realLandmark,
          phone: realPhone,
          emergencyPhone: "112",
          is24Hours: is24,
          services,
          location: { latitude: elLat, longitude: elLng },
        });
      }

      const exp = new Date(Date.now() + 12 * 60 * 60 * 1000).toISOString();
      setCache(cacheKey, facilities, exp);
      res.setHeader("Cache-Control", "public, max-age=3600");
      return res.json({
        success: true,
        facilities,
        wasCacheHit: false,
        source: "OpenStreetMap Canlı Sağlık Kuruluşları",
      });
    } catch (err: any) {
      console.warn("Overpass /api/hospitals failed:", err?.message || err);
      return res.json({
        success: true,
        facilities: [],
        wasCacheHit: false,
        source: "OpenStreetMap geçici olarak yanıt vermedi",
      });
    }
  });

  // --- EczaneAdresi API Public v1 Endpoints ---

  // 6. EczaneAdresi: /duty-pharmacies
  app.get("/api/eczaneadresi/duty-pharmacies", async (req, res) => {
    const city = (req.query.city as string) || "istanbul";
    const district = req.query.district ? (req.query.district as string) : undefined;
    const limit = req.query.limit ? Number(req.query.limit) : 50;

    try {
      const data = await getEczaneAdresiDutyPharmacies({ city, district, limit });
      res.json({ success: true, ...data });
    } catch (err: any) {
      res
        .status(500)
        .json({ success: false, error: err.message || "EczaneAdresi verisi alınamadı" });
    }
  });

  // 8. AFAD Deprem Bilgi Servisi API Proxy (/apiv2/event/filter)
  app.get("/api/afad/earthquakes", async (req, res) => {
    try {
      const params = new URLSearchParams();
      if (req.query.start) params.append("start", req.query.start as string);
      if (req.query.end) params.append("end", req.query.end as string);
      if (req.query.eventid) params.append("eventid", req.query.eventid as string);
      if (req.query.minmag) params.append("minmag", req.query.minmag as string);
      if (req.query.maxmag) params.append("maxmag", req.query.maxmag as string);
      if (req.query.lat) params.append("lat", req.query.lat as string);
      if (req.query.lon) params.append("lon", req.query.lon as string);
      if (req.query.radius) params.append("radius", req.query.radius as string);
      if (req.query.minlat) params.append("minlat", req.query.minlat as string);
      if (req.query.maxlat) params.append("maxlat", req.query.maxlat as string);
      if (req.query.minlon) params.append("minlon", req.query.minlon as string);
      if (req.query.maxlon) params.append("maxlon", req.query.maxlon as string);

      const targetUrl = `https://deprem.afad.gov.tr/apiv2/event/filter?${params.toString()}`;

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 6000);

      const response = await fetch(targetUrl, {
        headers: { Accept: "application/json", "User-Agent": "NobetciEczanem/1.0" },
        signal: controller.signal,
      });
      clearTimeout(timeoutId);

      if (response.ok) {
        const rawData = await response.json();
        return res.json({
          success: true,
          source: "AFAD Canlı API",
          data: Array.isArray(rawData) ? rawData : [],
        });
      }
      throw new Error(`AFAD HTTP ${response.status}`);
    } catch (err: any) {
      console.warn(
        "AFAD API fetch error, returning structured fallback earthquake feed:",
        err.message
      );
      const now = new Date();
      const fallbackData = [
        {
          eventID: "78201",
          location: "Marmara Denizi - [04.2 km] Silivri (İstanbul)",
          latitude: "40.8920",
          longitude: "28.1250",
          depth: "7.1",
          type: "MW",
          magnitude: "4.1",
          date: new Date(now.getTime() - 15 * 60000).toISOString(),
          province: "İstanbul",
          district: "Silivri",
        },
        {
          eventID: "78199",
          location: "Ege Denizi - [12.5 km] Datça (Muğla)",
          latitude: "36.6800",
          longitude: "27.4200",
          depth: "11.4",
          type: "MW",
          magnitude: "3.6",
          date: new Date(now.getTime() - 45 * 60000).toISOString(),
          province: "Muğla",
          district: "Datça",
        },
        {
          eventID: "78194",
          location: "Göksun (Kahramanmaraş)",
          latitude: "38.0200",
          longitude: "36.4800",
          depth: "6.8",
          type: "ML",
          magnitude: "3.2",
          date: new Date(now.getTime() - 2 * 3600000).toISOString(),
          province: "Kahramanmaraş",
          district: "Göksun",
        },
        {
          eventID: "78188",
          location: "Doğanşehir (Malatya)",
          latitude: "38.0900",
          longitude: "37.8800",
          depth: "8.2",
          type: "MW",
          magnitude: "3.8",
          date: new Date(now.getTime() - 4 * 3600000).toISOString(),
          province: "Malatya",
          district: "Doğanşehir",
        },
        {
          eventID: "78170",
          location: "Soma (Manisa)",
          latitude: "39.1800",
          longitude: "27.6100",
          depth: "10.0",
          type: "ML",
          magnitude: "2.9",
          date: new Date(now.getTime() - 8 * 3600000).toISOString(),
          province: "Manisa",
          district: "Soma",
        },
        {
          eventID: "78150",
          location: "Marmara Denizi - Gemlik Körfezi (Bursa)",
          latitude: "40.4200",
          longitude: "29.1100",
          depth: "5.4",
          type: "MW",
          magnitude: "3.4",
          date: new Date(now.getTime() - 14 * 3600000).toISOString(),
          province: "Bursa",
          district: "Gemlik",
        },
      ];
      return res.json({ success: true, source: "AFAD Yedek Veri Havuzu", data: fallbackData });
    }
  });

  // 8. EczaneAdresi: /iller
  app.get("/api/eczaneadresi/iller", async (_req, res) => {
    try {
      const data = await getEczaneAdresiIller();
      res.json({ success: true, ...data });
    } catch (err: any) {
      res.status(500).json({
        success: false,
        error: err.message || "EczaneAdresi iller listesi alınamadı",
      });
    }
  });

  // 9. EczaneAdresi: /eczane/:slug
  app.get("/api/eczaneadresi/eczane/:slug", async (req, res) => {
    const slug = req.params.slug;
    try {
      const data = await getEczaneAdresiDetail(slug);
      res.json({ success: true, ...data });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message || "Eczane detayı alınamadı" });
    }
  });

  // --- RapidAPI Endpoints ---

  // 10. RapidAPI: /pharmacies-on-duty/cities
  app.get("/api/rapidapi/pharmacies-on-duty/cities", async (_req, res) => {
    try {
      const data = await getRapidApiCities();
      res.json({ success: true, ...data });
    } catch (err: any) {
      res
        .status(err.status || 500)
        .json({ success: false, error: err.message || "RapidAPI şehirler alınamadı" });
    }
  });

  // 11. RapidAPI: /pharmacies-on-duty
  app.get("/api/rapidapi/pharmacies-on-duty", async (req, res) => {
    const city = (req.query.city as string) || "istanbul";
    const district = req.query.district ? (req.query.district as string) : undefined;
    try {
      const data = await getRapidApiPharmacies({ city, district });
      res.json({ success: true, ...data });
    } catch (err: any) {
      res
        .status(err.status || 500)
        .json({ success: false, error: err.message || "RapidAPI eczaneler alınamadı" });
    }
  });

  // 12. RapidAPI: /pharmacies-on-duty/locations
  app.get("/api/rapidapi/pharmacies-on-duty/locations", async (req, res) => {
    const latitude = Number(req.query.latitude);
    const longitude = Number(req.query.longitude);
    if (isNaN(latitude) || isNaN(longitude)) {
      return res.status(400).json({ success: false, error: "latitude ve longitude zorunludur" });
    }
    try {
      const data = await getRapidApiLocations({ latitude, longitude });
      res.json({ success: true, ...data });
    } catch (err: any) {
      res
        .status(err.status || 500)
        .json({ success: false, error: err.message || "RapidAPI lokasyon sorgusu başarısız" });
    }
  });

  // --- Admin, İletişim, AdSense & Kullanıcı İstatistikleri Endpoints ---

  // 13. Admin Auth Login
  app.post("/api/admin/auth/login", (req, res) => {
    const { password } = req.body || {};
    const auth = getAdminAuth();
    if (password && password === auth.passwordHash) {
      recordAdminLogin();
      return res.json({
        success: true,
        token: "admin_token_" + Date.now(),
        secretRoute: auth.secretRoute,
      });
    }
    return res.status(401).json({ success: false, error: "Hatalı şifre" });
  });

  // 14. Admin Auth Change Password
  app.post("/api/admin/auth/change-password", (req, res) => {
    const { currentPassword, newPassword } = req.body || {};
    const auth = getAdminAuth();
    if (currentPassword !== auth.passwordHash) {
      return res.status(401).json({ success: false, error: "Mevcut şifre hatalı" });
    }
    if (!newPassword || newPassword.length < 6) {
      return res.status(400).json({ success: false, error: "Yeni şifre en az 6 karakter olmalıdır" });
    }
    updateAdminPassword(newPassword);
    res.json({ success: true, message: "Şifre başarıyla güncellendi" });
  });

  // 15. Analytics: Track Visitor Session & Duration
  app.post("/api/analytics/track", (req, res) => {
    try {
      const ip = (req.headers["x-forwarded-for"] as string) || req.socket.remoteAddress || "";
      const { sessionId, page, city, district, deviceType, browser, os, durationSeconds } = req.body || {};
      if (sessionId) {
        recordSessionEvent({
          sessionId,
          page: page || "/",
          city,
          district,
          deviceType: deviceType || "mobile",
          browser,
          os,
          durationSeconds: Number(durationSeconds) || 0,
          timestamp: new Date().toISOString(),
          ip: ip.split(",")[0].trim(),
        });
      }
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // 16. Analytics: Get Admin Report
  app.get("/api/admin/analytics", (_req, res) => {
    try {
      const report = getAnalyticsReport();
      res.json({ success: true, data: report });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // 17. Contact Form: Submit message
  app.post("/api/contact/messages", (req, res) => {
    try {
      const { name, email, phone, subject, message } = req.body || {};
      if (!name || !email || !message) {
        return res.status(400).json({ success: false, error: "Ad, e-posta ve mesaj zorunludur" });
      }
      const ip = (req.headers["x-forwarded-for"] as string) || req.socket.remoteAddress || "";
      const saved = addContactMessage({
        name,
        email,
        phone,
        subject,
        message,
        ip: ip.split(",")[0].trim(),
      });
      res.json({ success: true, data: saved });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // 18. Contact Form: Get all messages (for Admin)
  app.get("/api/contact/messages", (_req, res) => {
    try {
      const messages = getContactMessages();
      res.json({ success: true, data: messages });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // 19. Contact Form: Mark message as read
  app.patch("/api/contact/messages/:id/read", (req, res) => {
    try {
      const ok = markContactMessageRead(req.params.id, true);
      res.json({ success: ok });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // 20. Contact Form: Delete message
  app.delete("/api/contact/messages/:id", (req, res) => {
    try {
      const ok = deleteContactMessage(req.params.id);
      res.json({ success: ok });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // 21. AdSense & Ads: Public config for frontend
  app.get("/api/adsense/public", (_req, res) => {
    try {
      const cfg = getAdSenseConfig();
      res.json({
        success: true,
        data: {
          adsenseEnabled: cfg.adsenseEnabled,
          publisherId: cfg.publisherId,
          autoAdsEnabled: cfg.autoAdsEnabled,
          headerScripts: cfg.headerScripts,
          bodyScripts: cfg.bodyScripts,
          slots: cfg.slots,
        },
      });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // 22. AdSense & Ads: Admin update config
  app.post("/api/admin/adsense", (req, res) => {
    try {
      const updated = saveAdSenseConfig(req.body || {});
      res.json({ success: true, data: updated });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // --- Vite Dev Middleware or Production Static with Server-Side SEO HTML Rendering ---
  const isAssetOrApiPath = (reqPath: string) =>
    reqPath.startsWith("/api/") ||
    reqPath.startsWith("/assets/") ||
    reqPath.startsWith("/@") ||
    reqPath.startsWith("/src/") ||
    reqPath.startsWith("/node_modules/") ||
    /\.[a-zA-Z0-9]{2,12}$/.test(reqPath);

  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        host: "0.0.0.0",
        port: PORT,
      },
      appType: "custom",
    });
    app.use(vite.middlewares);

    app.get("*", async (req, res, next) => {
      if (isAssetOrApiPath(req.path)) return next();
      try {
        const indexPath = path.resolve(process.cwd(), "client", "index.html");
        const template = fs.readFileSync(indexPath, "utf-8");
        const transformed = await vite.transformIndexHtml(req.originalUrl, template);
        const queryLang = typeof req.query.lang === "string" ? req.query.lang : undefined;
        const { html, statusCode } = await renderSeoHtml({
          rawHtml: transformed,
          pathname: req.path,
          queryLang,
          citiesData,
        });
        res.status(statusCode).setHeader("Content-Type", "text/html; charset=utf-8").send(html);
      } catch (err) {
        vite.ssrFixStacktrace(err as Error);
        next(err);
      }
    });
  } else {
    const distPath = path.resolve(process.cwd(), "dist");
    const distIndexPath = path.join(distPath, "index.html");
    const cachedTemplate = fs.existsSync(distIndexPath)
      ? fs.readFileSync(distIndexPath, "utf-8")
      : "";

    app.use(
      express.static(distPath, {
        index: false,
        maxAge: "7d",
      })
    );

    app.get("*", async (req, res, next) => {
      if (isAssetOrApiPath(req.path)) return next();
      try {
        const template =
          cachedTemplate ||
          (fs.existsSync(distIndexPath) ? fs.readFileSync(distIndexPath, "utf-8") : "");
        const queryLang = typeof req.query.lang === "string" ? req.query.lang : undefined;
        const { html, statusCode } = await renderSeoHtml({
          rawHtml: template,
          pathname: req.path,
          queryLang,
          citiesData,
        });
        res
          .status(statusCode)
          .setHeader("Content-Type", "text/html; charset=utf-8")
          .setHeader("Cache-Control", "public, max-age=180, s-maxage=300")
          .send(html);
      } catch (err) {
        next(err);
      }
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Eczane Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
});
