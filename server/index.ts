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
import { getQuotaSummary } from "./services/quotaService.js";
import { getCache, setCache } from "./services/cacheService.js";
import crypto from "crypto";
import { TURKEY_DISTRICTS, toTurkishSlug } from "../shared/turkeyDistricts.js";
import {
  ALL_SEO_LANGS,
  FOREIGN_SEO_LANGS,
  TOURIST_DISTRICTS,
  TOURIST_GUIDE_PATHS,
  TOURIST_LANDMARKS,
  buildLandmarkPath,
  buildLocalizedAreaPath,
} from "../shared/internationalSeo.js";
import {
  CANONICAL_HIGH_INTENT_HOME_PATHS,
  getIstanbulDateIso,
  normalizeTurkishPhone,
  resolveCanonicalRedirect,
} from "../shared/turkeyTime.js";
import {
  getAdminAuthStatus,
  verifyAdminPassword,
  setupInitialAdminPassword,
  updateAdminPassword,
  recordAdminLogin,
  issueAdminSessionToken,
  verifyAdminSessionToken,
  revokeAdminSessionToken,
  checkLoginRateLimit,
  recordLoginFailure,
  clearLoginFailures,
  getAdSenseConfig,
  getAdSensePersistenceSource,
  saveAdSenseConfig,
  getAdMobConfig,
  getPublicAdMobConfig,
  saveAdMobConfig,
  buildAdsTxtContent,
  extractSafeVerificationMetaTags,
  getContactMessages,
  addContactMessage,
  markContactMessageRead,
  deleteContactMessage,
  getMobileAppConfig,
  saveMobileAppConfig,
  addMobileAppLink,
  deleteMobileAppLink,
  saveMobileAppUploadedFile,
  deleteMobileAppUploadedFile,
  resolveMobileUploadPath,
  recordSessionEvent,
  getAnalyticsReport,
  getAnalyticsSessions,
  clearAnalyticsStore,
  deleteAnalyticsSessions,
  hydrateRuntimeConfigsFromFirestoreRest,
  ensureFirestoreHydrated,
  verifyFirebaseGoogleIdToken,
  type MobilePlatformTag,
} from "./services/adminService.js";
import {
  SITE_ORIGIN,
  INDEXNOW_KEY,
  renderSeoHtml,
  generateDynamicSitemapXml,
  submitIndexNowUrls,
} from "./services/seoRenderer.js";
import { queryMedicinesCatalog } from "./services/medicineApi.js";
import {
  buildMobileOpenApiSpec,
  bumpMobileRevision,
  getActiveMobileSseCount,
  getMobileBootstrapPayload,
  getMobileModuleVersions,
  getMobileSyncBundle,
  getMobileVersionDiff,
  registerMobileSseClient,
  startMobileDutyShiftWatcher,
  type MobileSyncModule,
} from "./services/mobileSyncService.js";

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

  app.set("trust proxy", 1);
  app.use(express.json({ limit: "2mb" }));
  await hydrateRuntimeConfigsFromFirestoreRest();
  startMobileDutyShiftWatcher();

  // Baseline security headers (iframe-safe — no X-Frame-Options)
  app.use((_req, res, next) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
    res.setHeader("Permissions-Policy", "geolocation=(self), camera=(), microphone=()");
    next();
  });

  // Single-hop 301 canonical host / HTTPS / trailing-slash / case / alias redirect
  app.use((req, res, next) => {
    if (req.method !== "GET" && req.method !== "HEAD") return next();
    const qIdx = req.originalUrl.indexOf("?");
    const search = qIdx >= 0 ? req.originalUrl.slice(qIdx) : "";
    const target = resolveCanonicalRedirect({
      pathname: req.path,
      search,
      host: req.get("host") || "",
      proto: String(req.headers["x-forwarded-proto"] || req.protocol || "https"),
    });
    if (target) {
      return res.redirect(301, target);
    }
    return next();
  });

  // Admin Bearer Auth Middleware (server-verified HMAC-SHA256 tokens)
  const extractBearerToken = (req: express.Request): string | null => {
    const header = String(req.headers.authorization || "");
    if (!header.startsWith("Bearer ")) return null;
    const token = header.slice(7).trim();
    return token || null;
  };

  const requireAdminAuth: express.RequestHandler = (req, res, next) => {
    const token = extractBearerToken(req);
    const payload = verifyAdminSessionToken(token);
    if (!payload) {
      return res.status(401).json({
        success: false,
        error: "Yetkisiz erişim. Lütfen yönetici paneline giriş yapınız.",
      });
    }
    return next();
  };

  // Mobile & Cross-Origin API Middleware: strictly public read endpoints only (NEVER wildcard on admin/private routes)
  app.use("/api", (req, res, next) => {
    const isPrivateAdminRoute =
      req.path.startsWith("/admin") || req.path.startsWith("/contact/messages");
    if (isPrivateAdminRoute) {
      res.setHeader("Cache-Control", "no-store");
      return next();
    }
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
    res.setHeader(
      "Access-Control-Allow-Headers",
      "Content-Type, Authorization, X-App-Version, X-App-Platform, If-None-Match"
    );
    res.setHeader(
      "Access-Control-Expose-Headers",
      "ETag, X-Content-Version, X-Duty-Shift, X-Sync-Timestamp"
    );
    if (req.method === "OPTIONS") {
      return res.status(204).end();
    }
    return next();
  });

  // Android App Links & iOS Universal Links (for native mobile apps & TWA)
  app.get("/.well-known/assetlinks.json", (_req, res) => {
    const pkg = process.env.ANDROID_APP_PACKAGE || "life.nobetcieczane.app";
    const sha256 = process.env.ANDROID_SHA256_FINGERPRINT || "";
    res.setHeader("Cache-Control", "public, max-age=3600");
    return res.json(
      sha256
        ? [
            {
              relation: ["delegate_permission/common.handle_all_urls"],
              target: {
                namespace: "android_app",
                package_name: pkg,
                sha256_cert_fingerprints: [sha256],
              },
            },
          ]
        : []
    );
  });

  app.get("/.well-known/apple-app-site-association", (_req, res) => {
    const appId = process.env.IOS_APP_ID || "";
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.setHeader("Cache-Control", "public, max-age=3600");
    return res.json({
      applinks: {
        apps: [],
        details: appId
          ? [
              {
                appID: appId,
                paths: ["/", "/*-nobetci-eczane", "/en-yakin-hastane", "/blog", "/ilac-rehberi"],
              },
            ]
          : [],
      },
    });
  });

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

  // AdSense & AdMob: Dynamic /ads.txt & /app-ads.txt for Google publisher verification
  app.get(["/ads.txt", "/app-ads.txt"], async (_req, res) => {
    await ensureFirestoreHydrated();
    const content = buildAdsTxtContent();
    const fallbackLine = "google.com, pub-7609934234911329, DIRECT, f08c47fec0942fa0";
    res.setHeader("Cache-Control", "public, max-age=300");
    res.type("text/plain; charset=utf-8").send(`${content || fallbackLine}\n`);
  });

  // SEO: robots.txt (Google, Mediapartners-Google, Bing & Yandex optimized)
  app.get("/robots.txt", (_req, res) => {
    res.type("text/plain; charset=utf-8").send(
      [
        "User-agent: Mediapartners-Google",
        "Allow: /",
        "",
        "User-agent: *",
        "Allow: /",
        "Disallow: /api/",
        "Disallow: /admin",
        "Disallow: /yonetim",
        "",
        "User-agent: Yandex",
        "Allow: /",
        "Disallow: /api/",
        "Disallow: /admin",
        "Disallow: /yonetim",
        "Clean-param: utm_source&utm_medium&utm_campaign&utm_term&utm_content&fbclid&gclid&yclid&ymclid /",
        `Host: ${SITE_ORIGIN}`,
        "",
        `Sitemap: ${SITE_ORIGIN}/sitemap.xml`,
      ].join("\n")
    );
  });

  // SEO: Dynamic 1,500+ URL XML Sitemap (Core pages + 81 provinces + 973 districts + 6 languages)
  app.get("/sitemap.xml", (_req, res) => {
    const xml = generateDynamicSitemapXml(citiesData);
    res.header("Content-Type", "application/xml; charset=utf-8");
    res.header("Cache-Control", "public, max-age=3600");
    res.send(xml);
  });

  // SEO: On-demand IndexNow ping endpoint (protected — notifies IndexNow, Bing & Yandex immediately)
  app.post("/api/admin/seo/indexnow", requireAdminAuth, async (_req, res) => {
    try {
      const touristSlugs = [
        "istanbul",
        "antalya",
        "izmir",
        "mugla",
        "bursa",
        "aydin",
        "trabzon",
        "yalova",
        "ankara",
        "mersin",
        "sakarya",
        "kocaeli",
        "sanliurfa",
        "mardin",
        "diyarbakir",
        "van",
        "erzurum",
        "malatya",
        "kahramanmaras",
        "afyonkarahisar",
        "nevsehir",
        "rize",
        "artvin",
        "edirne",
        "canakkale",
        "balikesir",
      ];
      const urls = [
        ...ALL_SEO_LANGS.map((l) => `${SITE_ORIGIN}${l === "tr" ? "/" : `/${l}`}`),
        ...CANONICAL_HIGH_INTENT_HOME_PATHS.map((p) => `${SITE_ORIGIN}${p}`),
        `${SITE_ORIGIN}/en/tylenol-in-turkey`,
        ...ALL_SEO_LANGS.map((l) => `${SITE_ORIGIN}${TOURIST_GUIDE_PATHS[l]}`),
        `${SITE_ORIGIN}/en-yakin-hastane`,
        `${SITE_ORIGIN}/blog`,
        `${SITE_ORIGIN}/saglik-araclari`,
        `${SITE_ORIGIN}/hakkimizda`,
        `${SITE_ORIGIN}/sss`,
        `${SITE_ORIGIN}/veri-kaynaklari`,
        `${SITE_ORIGIN}/gizlilik-politikasi`,
        `${SITE_ORIGIN}/cerez-politikasi`,
        `${SITE_ORIGIN}/kullanim-kosullari`,
        `${SITE_ORIGIN}/iletisim`,
        ...citiesData.map((c) => `${SITE_ORIGIN}/${toTurkishSlug(c.slug || c.name)}-nobetci-eczane`),
        ...touristSlugs.flatMap((s) =>
          FOREIGN_SEO_LANGS.map((lng) => `${SITE_ORIGIN}${buildLocalizedAreaPath(lng, s)}`)
        ),
        ...TOURIST_DISTRICTS.flatMap((d) =>
          FOREIGN_SEO_LANGS.map(
            (lng) => `${SITE_ORIGIN}${buildLocalizedAreaPath(lng, d.citySlug, d.districtSlug)}`
          )
        ),
        ...ALL_SEO_LANGS.flatMap((lng) =>
          TOURIST_LANDMARKS.map((lm) => `${SITE_ORIGIN}${buildLandmarkPath(lng, lm.slug)}`)
        ),
      ];
      const result = await submitIndexNowUrls(urls);
      res.json({ success: result.ok, ...result });
    } catch (err: any) {
      console.error("IndexNow ping error:", err?.message || err);
      res.status(500).json({ success: false, error: "IndexNow bildirimi başarısız oldu." });
    }
  });

  // --- API Routes ---

  // 1. Quota & Rate Limit Info
  app.get("/api/quota", (_req, res) => {
    try {
      const summary = getQuotaSummary();
      res.json({ success: true, quota: summary });
    } catch (err: any) {
      console.error("Quota summary error:", err?.message || err);
      res.status(500).json({ success: false, error: "Kota bilgisi okunamadı." });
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

    const normPhone = normalizeTurkishPhone(item.phone || item.telefon);
    const normPhone2 = normalizeTurkishPhone(item.phone2);

    return {
      id: String(item.id || item.slug || `ea-${toTurkishSlug(cityName)}-${i}`),
      name: displayName,
      address: addrStr,
      landmark: item.landmark || item.adres_tarifi || null,
      addressDescription: item.addressDescription || null,
      phone: normPhone.isValid ? normPhone.formatted : "",
      phone2: normPhone2.isValid ? normPhone2.formatted : null,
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
        date: fallbackDate || getIstanbulDateIso(),
        isVerified: true,
      },
      dutyHours,
      sourceLabel: sourceLabel || "e-Devlet / TİTCK Resmi Kayıtları",
      distance: item.distance_m ? Number((item.distance_m / 1000).toFixed(2)) : undefined,
    };
  };

  // Helper: fetch official chamber capped at ~1.5s so slow hosts never stall responses
  const fetchChamberFast = async (citySlug: string, district?: string, timeoutMs = 1500) => {
    try {
      return await Promise.race([
        getOfficialChamberPharmacies(citySlug, district),
        new Promise<null>((resolve) => setTimeout(() => resolve(null), timeoutMs)),
      ]);
    } catch {
      return null;
    }
  };

  // 4. On-duty pharmacies by city/district/date — Authoritative Official Sources First (ZERO fake data)
  app.get(["/api/pharmacies/on-duty", "/api/mobile/v1/pharmacies"], async (req, res) => {
    const city = (req.query.city as string) || "istanbul";
    const district = (req.query.district as string) || undefined;
    const date = (req.query.date as string) || undefined;

    const cityMatch = citiesData.find(
      (c: any) => toTurkishSlug(c.slug || c.name) === toTurkishSlug(city)
    );
    const displayCityName = cityMatch ? cityMatch.name : city;
    const citySlug = toTurkishSlug(displayCityName);

    // Run Official Chamber (capped 1.5s) and e-Devlet/TİTCK (EczaneAdresi) in parallel
    const [chamberSettled, eaSettled] = await Promise.allSettled([
      fetchChamberFast(citySlug, district, 1500),
      getEczaneAdresiDutyPharmacies({ city: citySlug, district, limit: 200 }),
    ]);

    if (
      chamberSettled.status === "fulfilled" &&
      chamberSettled.value &&
      chamberSettled.value.pharmacies.length > 0
    ) {
      const chamberRes = chamberSettled.value;
      res.setHeader("Cache-Control", "public, max-age=120");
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

    if (eaSettled.status === "fulfilled" && eaSettled.value) {
      const eaData = eaSettled.value;
      const list = eaData.pharmacies || eaData.data || (Array.isArray(eaData) ? eaData : []);
      if (Array.isArray(list) && list.length > 0) {
        const officialSrc = eaData.dataSource?.name
          ? `${eaData.dataSource.name} (Resmi Liste)`
          : "e-Devlet / TİTCK Resmi Kayıtları";
        const mapped = list.map((item: any, i: number) =>
          mapEczaneAdresiItem(item, i, displayCityName, district, eaData.date, officialSrc)
        );

        res.setHeader("Cache-Control", "public, max-age=120");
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
                date: eaData.date || getIstanbulDateIso(),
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

      // Run Official Chamber (capped 1.5s) & e-Devlet/TİTCK concurrently
      const [chamberSettled, eaSettled] = await Promise.allSettled([
        fetchChamberFast(detectedSlug, undefined, 1500),
        getEczaneAdresiDutyPharmacies({ city: detectedSlug, limit: 200 }),
      ]);

      if (
        chamberSettled.status === "fulfilled" &&
        chamberSettled.value &&
        chamberSettled.value.pharmacies.length > 0
      ) {
        const chamberRes = chamberSettled.value;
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

        res.setHeader("Cache-Control", "public, max-age=120");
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

      if (eaSettled.status === "fulfilled" && eaSettled.value) {
        const eaData = eaSettled.value;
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

          res.setHeader("Cache-Control", "public, max-age=120");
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
                  date: eaData.date || getIstanbulDateIso(),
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
            date: eaData.date || getIstanbulDateIso(),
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
        date: getIstanbulDateIso(),
        pharmacies: [],
      },
      source: "Resmi Kayıt Bekleniyor",
      quota: getQuotaSummary(),
    });
  });

  // 5a. Nearest N (default 26, configurable via ?limit=15) on-duty pharmacies across city & district borders
  const handleNearestCrossBoundary = async (req: express.Request, res: express.Response) => {
    const latitude = Number(req.query.latitude);
    const longitude = Number(req.query.longitude);
    const requestedLimit = Number(req.query.limit);
    const limit = Number.isFinite(requestedLimit)
      ? Math.min(30, Math.max(1, Math.round(requestedLimit)))
      : 26;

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

      // Find nearest provinces sorted by distance from anchor coordinate
      const rankedProvinces = Object.entries(TURKEY_CITY_COORDINATES)
        .map(([slug, coord]) => ({
          slug,
          distKm: calculateDistanceKm(latitude, longitude, coord.lat, coord.lng),
        }))
        .sort((a, b) => a.distKm - b.distKm);

      // Always query the closest province + up to 2 neighboring provinces within 110 km (or top 2 overall)
      const targetProvinces = rankedProvinces.filter(
        (p, idx) => idx === 0 || idx === 1 || (idx < 3 && p.distKm <= 110)
      );

      const collected: any[] = [];
      const seenKeys = new Set<string>();
      let reportDate = getIstanbulDateIso();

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

      const fetchProvinceDuty = async (provSlug: string) => {
        const cityMeta = citiesData.find(
          (c: any) => toTurkishSlug(c.slug || c.name) === provSlug
        );
        const cityName = cityMeta ? cityMeta.name : provSlug;

        // Run chamber (capped 1.4s) & e-Devlet/TİTCK concurrently so slow chamber hosts never stall nearest lookup
        const [chamberSettled, eaSettled] = await Promise.allSettled([
          fetchChamberFast(provSlug, undefined, 1400),
          getEczaneAdresiDutyPharmacies({ city: provSlug, limit: 200 }),
        ]);

        if (
          chamberSettled.status === "fulfilled" &&
          chamberSettled.value &&
          chamberSettled.value.pharmacies.length > 0
        ) {
          return {
            date: chamberSettled.value.date,
            cityName,
            items: chamberSettled.value.pharmacies,
            alreadyNormalized: true,
          };
        }

        if (eaSettled.status === "fulfilled" && eaSettled.value) {
          const eaData = eaSettled.value;
          const list =
            eaData.pharmacies || eaData.data || (Array.isArray(eaData) ? eaData : []);
          if (Array.isArray(list) && list.length > 0) {
            const src = eaData.dataSource?.name
              ? `${eaData.dataSource.name} (Resmi Liste)`
              : "e-Devlet / TİTCK Resmi Kayıtları";
            return {
              date: eaData.date,
              cityName,
              items: list.map((item: any, i: number) =>
                mapEczaneAdresiItem(item, i, cityName, item.district, eaData.date, src)
              ),
              alreadyNormalized: true,
            };
          }
        }

        return { date: undefined, cityName, items: [], alreadyNormalized: true };
      };

      // Fetch target provinces in parallel so border cities are genuinely merged quickly
      const provinceResults = await Promise.allSettled(
        targetProvinces.map((prov) => fetchProvinceDuty(prov.slug))
      );

      for (const r of provinceResults) {
        if (r.status === "fulfilled" && r.value.items.length > 0) {
          if (r.value.date) reportDate = r.value.date;
          r.value.items.forEach((p: any) => pushNormalized(p, r.value.cityName));
        }
      }

      // If still under requested limit, try 3rd/4th closest province sequentially
      if (collected.length < limit) {
        const extraProvinces = rankedProvinces.slice(targetProvinces.length, 4);
        for (const prov of extraProvinces) {
          const extra = await fetchProvinceDuty(prov.slug);
          if (extra.items.length > 0) {
            if (extra.date) reportDate = extra.date;
            extra.items.forEach((p: any) => pushNormalized(p, extra.cityName));
            if (collected.length >= limit) break;
          }
        }
      }

      // If still under limit, try EczaneAdresi GPS nearest endpoint
      if (collected.length < limit) {
        try {
          const eaNear = await getEczaneAdresiNearestPharmacies({
            lat: latitude,
            lng: longitude,
            limit: Math.max(limit + 10, 25),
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
      const topItems = collected.slice(0, limit);

      res.setHeader("Cache-Control", "public, max-age=120");
      return res.json({
        success: true,
        data: {
          date: reportDate,
          count: topItems.length,
          pharmacies: topItems,
        },
        source: "Resmi Konum Bazlı Nöbetçi Eczane Servisi",
        quota: getQuotaSummary(),
      });
    } catch (err: any) {
      return res.status(500).json({
        success: false,
        error: err?.message || "En yakın nöbetçi eczaneler alınamadı.",
      });
    }
  };

  app.get(
    ["/api/pharmacies/nearest", "/api/pharmacies/nearest-26", "/api/mobile/v1/pharmacies/nearest"],
    handleNearestCrossBoundary
  );

  // 5b. Live verified Hospitals & ASMs via OpenStreetMap Overpass (12h server cache, ZERO fabricated fields)
  const handleHospitalsQuery = async (req: express.Request, res: express.Response) => {
    const lat = Number(req.query.lat);
    const lng = Number(req.query.lng);
    const radius = Math.min(25000, Math.max(3000, Number(req.query.radius) || 18000));
    const limit = req.query.limit
      ? Math.min(100, Math.max(1, Number(req.query.limit) || 20))
      : undefined;
    const fallbackCity = String(req.query.city || "").trim();
    const fallbackDistrict = String(req.query.district || "").trim();

    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      return res.status(400).json({ success: false, error: "lat ve lng parametreleri gereklidir." });
    }

    const haversineKm = (lat1: number, lng1: number, lat2: number, lng2: number) => {
      const toRad = (deg: number) => (deg * Math.PI) / 180;
      const dLat = toRad(lat2 - lat1);
      const dLng = toRad(lng2 - lng1);
      const a =
        Math.sin(dLat / 2) ** 2 +
        Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
      return Number((6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))).toFixed(2));
    };

    const decorateAndSort = (list: any[]) => {
      const sorted = list
        .map((item) => ({
          ...item,
          distance:
            item?.location && Number.isFinite(item.location.latitude) && Number.isFinite(item.location.longitude)
              ? haversineKm(lat, lng, item.location.latitude, item.location.longitude)
              : item.distance,
        }))
        .sort((a, b) => (a.distance ?? 999) - (b.distance ?? 999));
      return limit ? sorted.slice(0, limit) : sorted;
    };

    const cacheKey = `osm:hospitals:${lat.toFixed(2)},${lng.toFixed(2)}:${Math.round(radius / 1000)}`;
    const cached = getCache<any[]>(cacheKey);
    if (cached) {
      res.setHeader("Cache-Control", "public, max-age=3600");
      return res.json({
        success: true,
        facilities: decorateAndSort(cached),
        wasCacheHit: true,
        source: "OpenStreetMap Canlı Sağlık Kuruluşları",
      });
    }

    const query = `[out:json][timeout:12];(nwr["amenity"~"hospital|clinic"]["name"](around:${radius},${lat},${lng});nwr["healthcare"~"hospital|clinic|centre"]["name"](around:${radius},${lat},${lng}););out center 100;`;
    const endpoints = [
      "https://overpass-api.de/api/interpreter",
      "https://overpass.kumi.systems/api/interpreter",
      "https://overpass.private.coffee/api/interpreter",
    ];

    const classifyFacility = (
      nameStr: string,
      tags: Record<string, string | undefined>
    ): {
      facType: "hastane" | "saglik_ocagi" | "saglik_kabini";
      typeName: string;
      services: string[];
      is24: boolean;
    } => {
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

      return { facType, typeName, services, is24 };
    };

    const fetchFromOverpass = async (): Promise<any[]> => {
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
            signal: AbortSignal.timeout(5500),
          });
          if (!response.ok) throw new Error(`Overpass HTTP ${response.status}`);
          const ct = response.headers.get("content-type") || "";
          if (!ct.includes("json")) throw new Error("Non-JSON Overpass response");
          const json = await response.json();
          if (!Array.isArray(json.elements) || json.elements.length === 0) {
            throw new Error("Empty Overpass response");
          }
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

        const { facType, typeName, services, is24 } = classifyFacility(nameStr, tags);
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

      return facilities;
    };

    const fetchFromPhotonFallback = async (): Promise<any[]> => {
      const radiusKm = Math.max(5, radius / 1000);
      const latDelta = radiusKm / 111.0;
      const lngDelta = radiusKm / (111.0 * Math.max(0.2, Math.cos((lat * Math.PI) / 180)));
      const bbox = `${(lng - lngDelta).toFixed(4)},${(lat - latDelta).toFixed(4)},${(
        lng + lngDelta
      ).toFixed(4)},${(lat + latDelta).toFixed(4)}`;

      const queries = [
        `https://photon.komoot.io/api/?q=hastane&bbox=${bbox}&limit=30&osm_tag=amenity:hospital&osm_tag=amenity:clinic`,
        `https://photon.komoot.io/api/?q=aile+sagligi&bbox=${bbox}&limit=20&osm_tag=amenity:clinic&osm_tag=healthcare:clinic&osm_tag=amenity:doctors`,
        `https://photon.komoot.io/api/?q=tip+merkezi&bbox=${bbox}&limit=15&osm_tag=amenity:clinic&osm_tag=amenity:hospital`,
      ];

      const settled = await Promise.allSettled(
        queries.map(async (url) => {
          const r = await fetch(url, {
            headers: {
              Accept: "application/json",
              "User-Agent": "NobetciEczaneLife/1.0 (+https://nobetcieczane.life)",
            },
            signal: AbortSignal.timeout(6000),
          });
          if (!r.ok) throw new Error(`Photon HTTP ${r.status}`);
          return r.json();
        })
      );

      const seen = new Set<string>();
      const facilities: any[] = [];

      for (const resItem of settled) {
        if (resItem.status !== "fulfilled" || !Array.isArray(resItem.value?.features)) continue;
        for (const feat of resItem.value.features) {
          const coords = feat?.geometry?.coordinates;
          const props = feat?.properties || {};
          const elLng = Number(coords?.[0]);
          const elLat = Number(coords?.[1]);
          const nameStr = String(props.name || "").trim();
          if (!Number.isFinite(elLat) || !Number.isFinite(elLng) || !nameStr) continue;
          const normKey = nameStr.toLocaleLowerCase("tr-TR");
          if (normKey === "hastane" || normKey === "acil") continue;
          if (haversineKm(lat, lng, elLat, elLng) > radiusKm) continue;

          if (seen.has(normKey)) continue;
          seen.add(normKey);

          const city = String(props.state || props.city || fallbackCity || "").trim();
          const district = String(
            props.district ||
              props.county ||
              props.locality ||
              (fallbackDistrict && fallbackDistrict !== "Tümü" ? fallbackDistrict : "")
          ).trim();
          const streetPart = [props.street, props.housenumber ? `No:${props.housenumber}` : ""]
            .filter(Boolean)
            .join(" ");
          const areaSuffix = [district, city].filter(Boolean).join(" / ");
          const fullAddress = streetPart
            ? areaSuffix
              ? `${streetPart}, ${areaSuffix}`
              : streetPart
            : areaSuffix || "OpenStreetMap Konum Kaydı";

          const { facType, typeName, services, is24 } = classifyFacility(nameStr, {
            amenity: props.osm_value,
          });

          facilities.push({
            id: `osm-photon-${props.osm_type || "n"}-${props.osm_id || facilities.length}`,
            name: nameStr,
            type: facType,
            typeName,
            city,
            district,
            address: fullAddress,
            landmark: "",
            phone: "",
            emergencyPhone: "112",
            is24Hours: is24,
            services,
            location: { latitude: elLat, longitude: elLng },
          });
        }
      }

      return facilities;
    };

    try {
      let facilities: any[] = [];
      let sourceLabel = "OpenStreetMap Canlı Sağlık Kuruluşları";

      try {
        facilities = await fetchFromOverpass();
      } catch {
        facilities = await fetchFromPhotonFallback();
        if (facilities.length > 0) {
          sourceLabel = "OpenStreetMap Photon Canlı Sağlık Kuruluşları";
        }
      }

      if (facilities.length === 0) {
        facilities = await fetchFromPhotonFallback();
        if (facilities.length > 0) {
          sourceLabel = "OpenStreetMap Photon Canlı Sağlık Kuruluşları";
        }
      }

      if (facilities.length > 0) {
        const exp = new Date(Date.now() + 12 * 60 * 60 * 1000).toISOString();
        setCache(cacheKey, facilities, exp);
      }

      res.setHeader("Cache-Control", "public, max-age=3600");
      return res.json({
        success: true,
        facilities: decorateAndSort(facilities),
        wasCacheHit: false,
        source: sourceLabel,
      });
    } catch {
      return res.json({
        success: true,
        facilities: [],
        wasCacheHit: false,
        source: "OpenStreetMap geçici olarak yanıt vermedi",
      });
    }
  };

  app.get(["/api/hospitals", "/api/mobile/v1/hospitals/nearest"], handleHospitalsQuery);

  // 5c. Online Turkish Medicines Catalog API (8,000+ TİTCK & SGK official records + curated PSF prices)
  app.get(["/api/medicines", "/api/mobile/v1/medicines"], async (req, res) => {
    try {
      const q = typeof req.query.q === "string" ? req.query.q : undefined;
      const rx = typeof req.query.rx === "string" ? req.query.rx : "all";
      const category = typeof req.query.category === "string" ? req.query.category : "Tümü";
      const sort = typeof req.query.sort === "string" ? req.query.sort : "default";
      const page = req.query.page ? Number(req.query.page) : 1;
      const limit = req.query.limit ? Number(req.query.limit) : 50;

      const result = await queryMedicinesCatalog({ q, rx, category, sort, page, limit });
      res.setHeader("Cache-Control", "public, max-age=1800");
      return res.json({ success: true, ...result });
    } catch (err: any) {
      console.error("Medicines catalog error:", err?.message || err);
      return res.status(500).json({
        success: false,
        error: "İlaç kataloğu yüklenemedi.",
      });
    }
  });

  // --- Mobile App Auto-Sync & Remote Config Infrastructure (/api/mobile/v1/*) ---

  const resolveRequestOrigin = (req: express.Request) => {
    const rawProto = String(req.headers["x-forwarded-proto"] || req.protocol || "https")
      .split(",")[0]
      .trim()
      .toLowerCase();
    const proto = rawProto === "http" ? "http" : "https";
    const host = String(req.get("host") || "").trim();
    if (!host || !/^[a-zA-Z0-9.-]+(?::\d{1,5})?$/.test(host)) {
      return SITE_ORIGIN;
    }
    return `${proto}://${host}`;
  };

  // M1. Bootstrap & Remote Config (ETag + 304 Not Modified)
  app.get(["/api/mobile/v1/bootstrap", "/api/mobile/bootstrap"], async (req, res) => {
    try {
      const payload = await getMobileBootstrapPayload(resolveRequestOrigin(req), citiesData);
      const etag = `"${payload.contentVersion}"`;
      res.setHeader("ETag", etag);
      res.setHeader("X-Content-Version", payload.contentVersion);
      res.setHeader("X-Duty-Shift", payload.dutyShiftKey);
      res.setHeader("X-Sync-Timestamp", payload.serverTime);
      res.setHeader("Cache-Control", "public, max-age=60");

      if (req.headers["if-none-match"] === etag) {
        return res.status(304).end();
      }
      return res.json({ success: true, ...payload });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err?.message || "Bootstrap alınamadı." });
    }
  });

  // M2. Lightweight Version & Module Diff Check (app launch / resume / background sync)
  app.get(["/api/mobile/v1/version", "/api/mobile/version"], async (req, res) => {
    try {
      const diff = await getMobileVersionDiff({
        contentVersion: typeof req.query.contentVersion === "string" ? req.query.contentVersion : undefined,
        cities: typeof req.query.cities === "string" ? req.query.cities : undefined,
        pharmacies: typeof req.query.pharmacies === "string" ? req.query.pharmacies : undefined,
        hospitals: typeof req.query.hospitals === "string" ? req.query.hospitals : undefined,
        medicines: typeof req.query.medicines === "string" ? req.query.medicines : undefined,
        guides: typeof req.query.guides === "string" ? req.query.guides : undefined,
        config: typeof req.query.config === "string" ? req.query.config : undefined,
      });
      res.setHeader("X-Content-Version", diff.contentVersion);
      res.setHeader("X-Duty-Shift", diff.dutyShiftKey);
      res.setHeader("X-Sync-Timestamp", diff.serverTime);
      res.setHeader("Cache-Control", "no-cache");
      return res.json({ success: true, ...diff });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err?.message || "Sürüm kontrolü başarısız." });
    }
  });

  // M3. Delta Sync Bundle (downloads only requested/changed modules in 1 request, ETag supported)
  app.get(["/api/mobile/v1/sync", "/api/mobile/sync"], async (req, res) => {
    try {
      const validModules: MobileSyncModule[] = [
        "cities",
        "pharmacies",
        "hospitals",
        "medicines",
        "guides",
        "config",
      ];
      const rawModules = typeof req.query.modules === "string" ? req.query.modules : "";
      const requested = rawModules
        .split(",")
        .map((m) => m.trim().toLowerCase())
        .filter((m): m is MobileSyncModule => validModules.includes(m as MobileSyncModule));

      const bundle = await getMobileSyncBundle(requested, citiesData);
      const etag = `"sync-${bundle.contentVersion}-${bundle.includedModules.join("-")}"`;
      res.setHeader("ETag", etag);
      res.setHeader("X-Content-Version", bundle.contentVersion);
      res.setHeader("X-Duty-Shift", bundle.dutyShiftKey);
      res.setHeader("X-Sync-Timestamp", bundle.serverTime);
      res.setHeader("Cache-Control", "public, max-age=300");

      if (req.headers["if-none-match"] === etag) {
        return res.status(304).end();
      }
      return res.json({ success: true, ...bundle });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err?.message || "Sync paketi alınamadı." });
    }
  });

  // M4. Live SSE Auto-Update Push Stream (notifies connected mobile apps immediately on change)
  app.get(["/api/mobile/v1/events", "/api/mobile/events"], async (req, res) => {
    res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
    res.setHeader("Cache-Control", "no-cache, no-transform");
    res.setHeader("Connection", "keep-alive");
    res.setHeader("X-Accel-Buffering", "no");
    res.flushHeaders?.();

    registerMobileSseClient(res);

    try {
      const manifest = await getMobileModuleVersions();
      res.write(
        `event: connected\ndata: ${JSON.stringify({
          type: "connected",
          contentVersion: manifest.contentVersion,
          dutyShiftKey: manifest.dutyShiftKey,
          versions: manifest.versions,
          timestamp: manifest.serverTime,
        })}\n\n`
      );
    } catch {}

    const keepAlive = setInterval(() => {
      try {
        res.write(`: ping ${Date.now()}\n\n`);
      } catch {
        clearInterval(keepAlive);
      }
    }, 25000);

    req.on("close", () => {
      clearInterval(keepAlive);
    });
  });

  // M5. Webhook / Admin Push Trigger (strictly protected via Admin Bearer token OR configured webhook secret)
  app.post("/api/mobile/v1/notify-update", async (req, res) => {
    const adminPayload = verifyAdminSessionToken(extractBearerToken(req));
    const configuredSecret = process.env.MOBILE_SYNC_WEBHOOK_SECRET?.trim();
    let webhookAuthorized = false;

    if (configuredSecret) {
      const provided = String(req.headers["x-sync-secret"] || "");
      const a = crypto.createHash("sha256").update(provided).digest();
      const b = crypto.createHash("sha256").update(configuredSecret).digest();
      webhookAuthorized = provided.length > 0 && crypto.timingSafeEqual(a, b);
    }

    if (!adminPayload && !webhookAuthorized) {
      return res.status(401).json({ success: false, error: "Yetkisiz senkronizasyon isteği." });
    }
    const reason = typeof req.body?.reason === "string" ? req.body.reason.slice(0, 80) : "website-updated";
    const validModules: MobileSyncModule[] = [
      "cities",
      "pharmacies",
      "hospitals",
      "medicines",
      "guides",
      "config",
    ];
    const requestedModules = Array.isArray(req.body?.modules)
      ? req.body.modules.filter((m: any): m is MobileSyncModule => validModules.includes(m))
      : validModules;

    const manifest = await bumpMobileRevision(reason, requestedModules);
    return res.json({
      success: true,
      notifiedClients: getActiveMobileSseCount(),
      contentVersion: manifest.contentVersion,
      versions: manifest.versions,
    });
  });

  // M6. OpenAPI 3.0 Spec for Mobile Codegen (Flutter / Dart, Swift, Kotlin, React Native)
  app.get(["/api/mobile/openapi.json", "/api/mobile/v1/openapi.json"], (req, res) => {
    res.setHeader("Cache-Control", "public, max-age=3600");
    return res.json(buildMobileOpenApiSpec(resolveRequestOrigin(req)));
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
      console.warn("AFAD API fetch error (returning empty without synthetic events):", err?.message || err);
      return res.json({
        success: true,
        unavailable: true,
        source: "AFAD Canlı API Geçici Olarak Yanıt Vermiyor",
        data: [],
      });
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
    const slug = String(req.params.slug || "").trim();
    if (!/^[a-zA-Z0-9_-]{1,120}$/.test(slug)) {
      return res.status(400).json({ success: false, error: "Geçersiz eczane kimliği." });
    }
    try {
      const data = await getEczaneAdresiDetail(slug);
      res.json({ success: true, ...data });
    } catch (err: any) {
      console.error("EczaneAdresi detail error:", err?.message || err);
      res.status(500).json({ success: false, error: "Eczane detayı alınamadı." });
    }
  });

  // --- Admin, İletişim, AdSense, Mobil Dağıtım & Kullanıcı İstatistikleri Endpoints ---

  // 13a. Admin Auth Status (unauthenticated callers only see setup state; sensitive metadata requires Bearer auth)
  app.get("/api/admin/auth/status", (req, res) => {
    const status = getAdminAuthStatus();
    const isAuthed = Boolean(verifyAdminSessionToken(extractBearerToken(req)));
    if (!isAuthed) {
      return res.json({
        success: true,
        configured: status.configured,
        mode: status.mode,
      });
    }
    return res.json({ success: true, ...status });
  });

  // 13b. One-Time First-Run Admin Password Setup (locks immediately once configured)
  app.post("/api/admin/auth/setup", (req, res) => {
    const { password } = req.body || {};
    const result = setupInitialAdminPassword(String(password || ""));
    if (!result.ok) {
      return res.status(400).json({ success: false, error: result.error });
    }
    recordAdminLogin();
    const session = issueAdminSessionToken();
    return res.json({
      success: true,
      token: session.token,
      expiresAt: session.expiresAt,
      status: getAdminAuthStatus(),
    });
  });

  // 13c. Admin Auth Login (scrypt/env verified + brute-force protected + HMAC Bearer token)
  app.post("/api/admin/auth/login", (req, res) => {
    const ip =
      String(req.headers["x-forwarded-for"] || req.socket.remoteAddress || "unknown")
        .split(",")[0]
        .trim();
    const limitCheck = checkLoginRateLimit(ip);
    if (!limitCheck.allowed) {
      return res.status(429).json({
        success: false,
        error: `Çok fazla hatalı deneme. Lütfen ${Math.ceil((limitCheck.retryAfterSec || 60) / 60)} dakika sonra tekrar deneyin.`,
      });
    }

    const status = getAdminAuthStatus();
    if (!status.configured) {
      return res.status(403).json({
        success: false,
        setupRequired: true,
        error: "Henüz yönetici şifresi oluşturulmadı. İlk kurulum ekranından şifrenizi belirleyin.",
      });
    }

    const { password } = req.body || {};
    if (typeof password === "string" && verifyAdminPassword(password)) {
      clearLoginFailures(ip);
      recordAdminLogin();
      const session = issueAdminSessionToken();
      return res.json({
        success: true,
        token: session.token,
        expiresAt: session.expiresAt,
        secretRoute: status.secretRoute,
      });
    }

    recordLoginFailure(ip);
    return res.status(401).json({ success: false, error: "Hatalı yönetici şifresi." });
  });

  // 13c-2. Persistent Admin Auth via Google Firebase ID Token (survives container updates & restarts)
  app.post("/api/admin/auth/firebase-login", async (req, res) => {
    const ip =
      String(req.headers["x-forwarded-for"] || req.socket.remoteAddress || "unknown")
        .split(",")[0]
        .trim();
    const limitCheck = checkLoginRateLimit(ip);
    if (!limitCheck.allowed) {
      return res.status(429).json({
        success: false,
        error: `Çok fazla hatalı deneme. Lütfen ${Math.ceil((limitCheck.retryAfterSec || 60) / 60)} dakika sonra tekrar deneyin.`,
      });
    }

    const authHeader = String(req.headers.authorization || "");
    const bearerIdToken = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
    const idToken =
      typeof req.body?.idToken === "string" && req.body.idToken.trim()
        ? req.body.idToken.trim()
        : bearerIdToken;

    const verified = await verifyFirebaseGoogleIdToken(idToken);
    if (!verified) {
      recordLoginFailure(ip);
      return res.status(401).json({
        success: false,
        error: "Google yönetici doğrulaması başarısız. Lütfen yetkili yönetici Google hesabıyla giriş yapın.",
      });
    }

    clearLoginFailures(ip);
    recordAdminLogin();
    await ensureFirestoreHydrated();
    const session = issueAdminSessionToken();
    const status = getAdminAuthStatus();
    return res.json({
      success: true,
      token: session.token,
      expiresAt: session.expiresAt,
      email: verified.email,
      mode: "firebase_google",
      secretRoute: status.secretRoute,
    });
  });

  // 13d. Admin Logout (server-side token revocation)
  app.post("/api/admin/auth/logout", requireAdminAuth, (req, res) => {
    revokeAdminSessionToken(extractBearerToken(req));
    res.json({ success: true });
  });

  // 14. Admin Auth Change Password (protected)
  app.post("/api/admin/auth/change-password", requireAdminAuth, (req, res) => {
    const { currentPassword, newPassword } = req.body || {};
    if (typeof currentPassword !== "string" || !verifyAdminPassword(currentPassword)) {
      return res.status(401).json({ success: false, error: "Mevcut şifre hatalı." });
    }
    const result = updateAdminPassword(String(newPassword || ""));
    if (!result.ok) {
      return res.status(400).json({ success: false, error: result.error });
    }
    const fresh = issueAdminSessionToken();
    return res.json({
      success: true,
      token: fresh.token,
      expiresAt: fresh.expiresAt,
      message: "Şifre scrypt şifreleme ile güvenli şekilde güncellendi.",
    });
  });

  // 15. Analytics: Track Visitor Session & Duration (public write — KVKK-compliant: NO IP stored)
  app.post("/api/analytics/track", (req, res) => {
    try {
      const body = (req.body || {}) as Record<string, unknown>;
      const sessionId = typeof body.sessionId === "string" ? body.sessionId.trim().slice(0, 80) : "";
      if (sessionId && /^[a-zA-Z0-9_-]{4,80}$/.test(sessionId)) {
        recordSessionEvent({
          sessionId,
          page: String(body.page || "/").slice(0, 200),
          landingPage: body.landingPage ? String(body.landingPage).slice(0, 200) : undefined,
          city: body.city ? String(body.city).slice(0, 60) : undefined,
          district: body.district ? String(body.district).slice(0, 60) : undefined,
          lang: body.lang ? String(body.lang).slice(0, 16) : undefined,
          browserLang: body.browserLang ? String(body.browserLang).slice(0, 20) : undefined,
          deviceType:
            body.deviceType === "desktop" || body.deviceType === "tablet"
              ? body.deviceType
              : "mobile",
          browser: body.browser ? String(body.browser).slice(0, 40) : undefined,
          os: body.os ? String(body.os).slice(0, 40) : undefined,
          platform: body.platform as any,
          screenBucket: body.screenBucket as any,
          trafficSource: body.trafficSource as any,
          referrerDomain: body.referrerDomain ? String(body.referrerDomain).slice(0, 80) : undefined,
          utmSource: body.utmSource ? String(body.utmSource).slice(0, 40) : undefined,
          utmMedium: body.utmMedium ? String(body.utmMedium).slice(0, 40) : undefined,
          utmCampaign: body.utmCampaign ? String(body.utmCampaign).slice(0, 60) : undefined,
          entrySearchTerm: body.entrySearchTerm ? String(body.entrySearchTerm).slice(0, 80) : undefined,
          entrySearchOrigin: body.entrySearchOrigin as any,
          siteSearchTerm: body.siteSearchTerm ? String(body.siteSearchTerm).slice(0, 80) : undefined,
          pageCount: Math.min(500, Math.max(1, Math.round(Number(body.pageCount) || 1))),
          durationSeconds: Math.min(86400, Math.max(0, Math.round(Number(body.durationSeconds) || 0))),
          timestamp: new Date().toISOString(),
          createdAt: typeof body.createdAt === "string" ? body.createdAt : undefined,
        });
      }
      res.json({ success: true });
    } catch (err: any) {
      console.error("Analytics track error:", err?.message || err);
      res.status(500).json({ success: false, error: "İstatistik kaydedilemedi." });
    }
  });

  // 16. Analytics: Get Admin Report (protected)
  app.get("/api/admin/analytics", requireAdminAuth, (req, res) => {
    try {
      const rawPeriod = String(req.query.period || "all");
      const period =
        rawPeriod === "today" || rawPeriod === "7d" || rawPeriod === "30d" ? rawPeriod : "all";
      const report = getAnalyticsReport(period);
      const sessions = getAnalyticsSessions(500);
      res.json({ success: true, data: report, sessions });
    } catch (err: any) {
      console.error("Admin analytics error:", err?.message || err);
      res.status(500).json({ success: false, error: "Analitik veriler okunamadı." });
    }
  });

  // 16b. Analytics: Reset all stored sessions or delete selected sessionIds (protected)
  app.delete("/api/admin/analytics", requireAdminAuth, (req, res) => {
    try {
      const ids = Array.isArray(req.body?.sessionIds)
        ? (req.body.sessionIds as unknown[]).map((v) => String(v || "").trim()).filter(Boolean)
        : [];
      if (ids.length > 0) {
        const deletedCount = deleteAnalyticsSessions(ids);
        return res.json({
          success: true,
          deletedCount,
          data: getAnalyticsReport("all"),
          sessions: getAnalyticsSessions(500),
        });
      }
      clearAnalyticsStore();
      res.json({ success: true, data: getAnalyticsReport("all"), sessions: [] });
    } catch (err: any) {
      console.error("Clear analytics error:", err?.message || err);
      res.status(500).json({ success: false, error: "Analitik veriler sıfırlanamadı." });
    }
  });

  // 16c. Analytics: Delete a single session by ID (protected)
  app.delete("/api/admin/analytics/:sessionId", requireAdminAuth, (req, res) => {
    try {
      const sessionId = String(req.params.sessionId || "").trim();
      if (!sessionId || !/^[a-zA-Z0-9_-]{4,128}$/.test(sessionId)) {
        return res.status(400).json({ success: false, error: "Geçersiz oturum kimliği." });
      }
      const deletedCount = deleteAnalyticsSessions([sessionId]);
      res.json({
        success: true,
        deletedCount,
        data: getAnalyticsReport("all"),
        sessions: getAnalyticsSessions(500),
      });
    } catch (err: any) {
      console.error("Delete single analytics session error:", err?.message || err);
      res.status(500).json({ success: false, error: "Oturum kaydı silinemedi." });
    }
  });

  // 17. Contact Form: Submit message (public write)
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
      console.error("Contact form error:", err?.message || err);
      res.status(500).json({ success: false, error: "Mesaj kaydedilemedi." });
    }
  });

  // 18. Contact Form: Get all messages (protected)
  app.get("/api/contact/messages", requireAdminAuth, (_req, res) => {
    try {
      const messages = getContactMessages();
      res.json({ success: true, data: messages });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // 19. Contact Form: Mark message as read (protected)
  app.patch("/api/contact/messages/:id/read", requireAdminAuth, (req, res) => {
    try {
      const ok = markContactMessageRead(req.params.id, true);
      res.json({ success: ok });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // 20. Contact Form: Delete message (protected)
  app.delete("/api/contact/messages/:id", requireAdminAuth, (req, res) => {
    try {
      const ok = deleteContactMessage(req.params.id);
      res.json({ success: ok });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // 21. AdSense & Ads: Public config for frontend
  app.get("/api/adsense/public", async (_req, res) => {
    try {
      await ensureFirestoreHydrated();
      const cfg = getAdSenseConfig();
      res.setHeader("Cache-Control", "no-store");
      res.json({
        success: true,
        data: {
          adsenseEnabled: cfg.adsenseEnabled,
          publisherId: cfg.publisherId,
          autoAdsEnabled: cfg.autoAdsEnabled,
          adsTxtCustom: cfg.adsTxtCustom || "",
          headerScripts: cfg.headerScripts,
          bodyScripts: cfg.bodyScripts,
          slots: cfg.slots,
        },
      });
    } catch (err: any) {
      console.error("AdSense public read error:", err?.message || err);
      res.status(500).json({ success: false, error: "AdSense ayarları okunamadı." });
    }
  });

  // 22. AdSense & Ads: Admin update config (protected)
  app.post("/api/admin/adsense", requireAdminAuth, (req, res) => {
    try {
      const updated = saveAdSenseConfig(req.body || {});
      res.json({ success: true, data: updated, adsTxt: buildAdsTxtContent(updated) });
    } catch (err: any) {
      console.error("AdSense save error:", err?.message || err);
      res.status(500).json({ success: false, error: "AdSense ayarları kaydedilemedi." });
    }
  });

  // 22b. AdSense: Live verification readiness diagnostic (protected)
  app.get("/api/admin/adsense/verify", requireAdminAuth, async (_req, res) => {
    try {
      await ensureFirestoreHydrated(true);
      const cfg = getAdSenseConfig();
      const validPublisherId = /^ca-pub-\d{10,20}$/.test(cfg.publisherId);
      const adsTxt = buildAdsTxtContent(cfg);
      const extraMetas = extractSafeVerificationMetaTags(cfg.headerScripts);
      const activeSlots = Object.entries(cfg.slots)
        .filter(([, s]) => s.enabled && Boolean(s.slotId))
        .map(([k]) => k);

      res.json({
        success: true,
        data: {
          publisherId: cfg.publisherId,
          validPublisherId,
          adsenseEnabled: cfg.adsenseEnabled,
          autoAdsEnabled: cfg.autoAdsEnabled,
          ssrMetaTagReady: validPublisherId,
          ssrScriptTagReady: validPublisherId,
          adsTxtReady: validPublisherId && adsTxt.includes("google.com"),
          adsTxtPreview: adsTxt,
          extraVerificationMetas: extraMetas,
          activeSlots,
          persistenceSource: getAdSensePersistenceSource(),
        },
      });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // 22c. Android Google AdMob: Public remote config for Capacitor app
  app.get(["/api/mobile/v1/ads", "/api/mobile/ads"], (_req, res) => {
    try {
      res.setHeader("Cache-Control", "public, max-age=120");
      res.json({ success: true, data: getPublicAdMobConfig() });
    } catch (err: any) {
      console.error("AdMob public read error:", err?.message || err);
      res.status(500).json({ success: false, error: "AdMob ayarları okunamadı." });
    }
  });

  // 22d. Android Google AdMob: Admin read & update config (protected, bumps mobile config revision)
  app.get("/api/admin/admob", requireAdminAuth, (_req, res) => {
    try {
      res.setHeader("Cache-Control", "no-store");
      res.json({ success: true, data: getAdMobConfig() });
    } catch (err: any) {
      console.error("AdMob admin read error:", err?.message || err);
      res.status(500).json({ success: false, error: "AdMob ayarları okunamadı." });
    }
  });

  app.post("/api/admin/admob", requireAdminAuth, async (req, res) => {
    try {
      const updated = saveAdMobConfig(req.body || {});
      await bumpMobileRevision("admob-config-updated", ["config"]).catch(() => {});
      res.json({ success: true, data: updated, publicData: getPublicAdMobConfig() });
    } catch (err: any) {
      console.error("AdMob save error:", err?.message || err);
      res.status(500).json({ success: false, error: "AdMob ayarları kaydedilemedi." });
    }
  });

  // 23. Nöbetçi Eczanem Mobil: Public Downloads & Links Metadata
  app.get(["/api/mobile/v1/downloads", "/api/mobile/downloads"], async (_req, res) => {
    await ensureFirestoreHydrated();
    const cfg = getMobileAppConfig();
    res.setHeader("Cache-Control", "public, max-age=120");
    res.json({
      success: true,
      data: {
        appName: cfg.appName,
        latestVersion: cfg.latestVersion,
        releaseNotes: cfg.releaseNotes,
        showDownloadBanner: cfg.showDownloadBanner,
        androidPlayUrl: cfg.androidPlayUrl,
        iosAppStoreUrl: cfg.iosAppStoreUrl,
        directApkUrl: cfg.directApkUrl,
        links: cfg.links,
        files: cfg.files.map((f) => ({
          id: f.id,
          originalName: f.originalName,
          platform: f.platform,
          version: f.version,
          notes: f.notes,
          sizeBytes: f.sizeBytes,
          uploadedAt: f.uploadedAt,
          downloadUrl: `/api/mobile/files/${f.id}`,
        })),
        updatedAt: cfg.updatedAt,
      },
    });
  });

  // 24. Nöbetçi Eczanem Mobil: Safe Confined File Download
  app.get("/api/mobile/files/:id", (req, res) => {
    const cfg = getMobileAppConfig();
    const record = cfg.files.find((f) => f.id === req.params.id);
    if (!record) {
      return res.status(404).json({ success: false, error: "Dosya bulunamadı." });
    }
    const filePath = resolveMobileUploadPath(record.storedName);
    if (!filePath || !fs.existsSync(filePath)) {
      return res.status(404).json({ success: false, error: "Dosya sunucuda mevcut değil." });
    }
    const safeDownloadName = record.originalName.replace(/["\r\n]/g, "_");
    res.setHeader("Cache-Control", "private, no-store");
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Content-Type", "application/octet-stream");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename*=UTF-8''${encodeURIComponent(safeDownloadName)}`
    );
    return res.sendFile(filePath);
  });

  // 25. Nöbetçi Eczanem Mobil: Admin Config, Links & Secure File Upload (ALL protected)
  app.get("/api/admin/mobile-app", requireAdminAuth, async (_req, res) => {
    await ensureFirestoreHydrated();
    res.json({ success: true, data: getMobileAppConfig() });
  });

  app.put("/api/admin/mobile-app", requireAdminAuth, async (req, res) => {
    const result = saveMobileAppConfig(req.body || {});
    if (!result.ok) {
      return res.status(400).json({ success: false, error: result.error });
    }
    await bumpMobileRevision("mobile-app-updated", ["config"]);
    return res.json({ success: true, data: result.data });
  });

  app.post("/api/admin/mobile-app/links", requireAdminAuth, async (req, res) => {
    const result = addMobileAppLink(req.body || {});
    if (!result.ok) {
      return res.status(400).json({ success: false, error: result.error });
    }
    await bumpMobileRevision("mobile-app-updated", ["config"]);
    return res.json({ success: true, link: result.link, data: result.config });
  });

  app.delete("/api/admin/mobile-app/links/:id", requireAdminAuth, async (req, res) => {
    const result = deleteMobileAppLink(req.params.id);
    if (result.ok) {
      await bumpMobileRevision("mobile-app-updated", ["config"]);
    }
    return res.json({ success: result.ok, data: result.config });
  });

  app.post(
    "/api/admin/mobile-app/upload",
    requireAdminAuth,
    express.raw({ type: () => true, limit: "52mb" }),
    async (req, res) => {
      try {
        const buffer = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
        const rawNameHeader = String(req.headers["x-file-name"] || "mobil-dosya.bin");
        let decodedName = rawNameHeader;
        try {
          decodedName = decodeURIComponent(rawNameHeader);
        } catch {
          decodedName = rawNameHeader;
        }
        const platform = String(req.headers["x-file-platform"] || "all") as MobilePlatformTag;
        const rawVersion = String(req.headers["x-file-version"] || "");
        const rawNotes = String(req.headers["x-file-notes"] || "");
        let decodedNotes = rawNotes;
        try {
          decodedNotes = decodeURIComponent(rawNotes);
        } catch {
          decodedNotes = rawNotes;
        }

        const result = saveMobileAppUploadedFile({
          originalName: decodedName,
          mimeType: String(req.headers["content-type"] || "application/octet-stream"),
          buffer,
          platform,
          version: rawVersion,
          notes: decodedNotes,
        });
        if (!result.ok) {
          return res.status(400).json({ success: false, error: result.error });
        }
        await bumpMobileRevision("mobile-app-updated", ["config"]);
        return res.json({ success: true, file: result.file, data: result.config });
      } catch (err: any) {
        return res.status(500).json({
          success: false,
          error: err?.message || "Dosya yükleme sırasında hata oluştu.",
        });
      }
    }
  );

  app.delete("/api/admin/mobile-app/files/:id", requireAdminAuth, async (req, res) => {
    const result = deleteMobileAppUploadedFile(req.params.id);
    if (result.ok) {
      await bumpMobileRevision("mobile-app-updated", ["config"]);
    }
    return res.json({ success: result.ok, data: result.config });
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
