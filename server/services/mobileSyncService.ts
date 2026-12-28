import crypto from "crypto";
import type { Response } from "express";
import { TURKEY_DISTRICTS, toTurkishSlug } from "../../shared/turkeyDistricts.js";
import {
  ALL_SEO_LANGS,
  TOURIST_LANDMARKS,
  TURKEY_MEDICINE_EQUIVALENTS,
} from "../../shared/internationalSeo.js";
import { PAINKILLER_GUIDE } from "../../client/src/lib/painkillerData.js";
import { TITCK_ALERTS } from "../../client/src/lib/titckAlertsData.js";
import { getOnlineMedicinesCatalog } from "./medicineApi.js";
import { getMobileAppConfig, getPublicAdMobConfig } from "./adminService.js";

export type MobileSyncModule = "cities" | "pharmacies" | "hospitals" | "medicines" | "guides" | "config";

export interface MobileModuleVersions {
  cities: string;
  pharmacies: string;
  hospitals: string;
  medicines: string;
  guides: string;
  config: string;
}

export interface MobileEmergencyContact {
  id: string;
  number: string;
  label: string;
  description: string;
}

export interface MobileNavigationItem {
  id: string;
  title: string;
  route: string;
  webPath: string;
  icon: string;
  enabled: boolean;
  priority: number;
}

const SERVER_BOOT_TS = new Date().toISOString();
let manualRevisionCounter = 0;
let lastKnownDutyShiftKey = "";
const sseClients = new Set<Response>();

function sha256Short(payload: unknown): string {
  return crypto
    .createHash("sha256")
    .update(typeof payload === "string" ? payload : JSON.stringify(payload))
    .digest("hex")
    .slice(0, 16);
}

/**
 * Turkey on-duty pharmacy shift rolls over every morning at 09:00 Europe/Istanbul (UTC+3).
 */
export function getTurkeyDutyShiftKey(now = new Date()): string {
  const trTime = new Date(now.getTime() + 3 * 60 * 60 * 1000);
  const trHour = trTime.getUTCHours();
  if (trHour < 9) {
    trTime.setUTCDate(trTime.getUTCDate() - 1);
  }
  const yyyy = trTime.getUTCFullYear();
  const mm = String(trTime.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(trTime.getUTCDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}-0900TR`;
}

export const MOBILE_EMERGENCY_CONTACTS: MobileEmergencyContact[] = [
  { id: "emergency-112", number: "112", label: "112 Acil", description: "Ambulans & Acil Çağrı" },
  { id: "mhrs-182", number: "182", label: "182 MHRS", description: "Hastane Randevu" },
  { id: "sabim-184", number: "184", label: "ALO 184", description: "Sağlık İletişim Merkezi" },
  { id: "uzem-114", number: "114", label: "114 UZEM", description: "Ulusal Zehir Danışma" },
];

export const MOBILE_NAVIGATION: MobileNavigationItem[] = [
  {
    id: "duty-pharmacies",
    title: "Nöbetçi Eczaneler",
    route: "pharmacies",
    webPath: "/",
    icon: "pharmacy",
    enabled: true,
    priority: 1,
  },
  {
    id: "nearest-hospitals",
    title: "En Yakın Hastane",
    route: "hospitals",
    webPath: "/en-yakin-hastane",
    icon: "hospital",
    enabled: true,
    priority: 2,
  },
  {
    id: "medicine-guide",
    title: "İlaç Rehberi",
    route: "medicines",
    webPath: "/blog",
    icon: "pill",
    enabled: true,
    priority: 3,
  },
  {
    id: "health-tools",
    title: "Sağlık Araçları",
    route: "tools",
    webPath: "/saglik-araclari",
    icon: "activity",
    enabled: true,
    priority: 4,
  },
  {
    id: "pharmacist-card",
    title: "Eczacıya Göster",
    route: "pharmacist-card",
    webPath: "/#eczaciya-goster",
    icon: "languages",
    enabled: true,
    priority: 5,
  },
];

export const MOBILE_FEATURE_FLAGS = {
  crossBoundaryNearestPharmacies: true,
  nearestPharmaciesMaxCount: 15,
  crossBoundaryNearestHospitals: true,
  nearestHospitalsMaxCount: 20,
  printableA4PosterCount: 26,
  onlineMedicinesCatalog: true,
  showPharmacistCardLanguages: ALL_SEO_LANGS,
  whatsappShareEnabled: true,
  liveSseAutoSync: true,
};

const STATIC_CITIES_VERSION = sha256Short(TURKEY_DISTRICTS);
const STATIC_GUIDES_VERSION = sha256Short({
  equivalents: TURKEY_MEDICINE_EQUIVALENTS,
  landmarks: TOURIST_LANDMARKS,
  painkillers: PAINKILLER_GUIDE,
  titckAlerts: TITCK_ALERTS,
  emergencyContacts: MOBILE_EMERGENCY_CONTACTS,
});
const STATIC_HOSPITALS_VERSION = sha256Short({
  radiusMeters: 18000,
  maxRadiusKm: 35,
  maxCount: 20,
  crossBoundary: true,
});

function buildRemoteConfigObject() {
  const dist = getMobileAppConfig();
  return {
    siteOrigin: "https://nobetcieczane.life",
    supportedLanguages: ALL_SEO_LANGS,
    defaultLanguage: "tr",
    appVersion: {
      appName: dist.appName || "Nöbetçi Eczanem Mobil",
      latestVersion: dist.latestVersion || process.env.MOBILE_LATEST_VERSION || "1.0.0",
      minSupportedVersion: process.env.MOBILE_MIN_VERSION || "1.0.0",
      forceUpdate: process.env.MOBILE_FORCE_UPDATE === "true",
      releaseNotes: dist.releaseNotes || "",
      androidStoreUrl: dist.androidPlayUrl || process.env.ANDROID_STORE_URL || "",
      iosStoreUrl: dist.iosAppStoreUrl || process.env.IOS_STORE_URL || "",
      directApkUrl: dist.directApkUrl || "",
    },
    downloads: {
      showDownloadBanner: dist.showDownloadBanner,
      links: dist.links || [],
      files: (dist.files || []).map((f) => ({
        id: f.id,
        name: f.originalName,
        platform: f.platform,
        version: f.version,
        notes: f.notes,
        sizeBytes: f.sizeBytes,
        uploadedAt: f.uploadedAt,
        downloadUrl: `/api/mobile/files/${f.id}`,
      })),
      updatedAt: dist.updatedAt,
    },
    featureFlags: MOBILE_FEATURE_FLAGS,
    navigation: MOBILE_NAVIGATION,
    emergencyContacts: MOBILE_EMERGENCY_CONTACTS,
    ads: getPublicAdMobConfig(),
    revision: manualRevisionCounter,
  };
}

export async function getMobileModuleVersions(): Promise<{
  contentVersion: string;
  dutyShiftKey: string;
  serverTime: string;
  bootTime: string;
  versions: MobileModuleVersions;
  medicinesCount: number;
}> {
  const dutyShiftKey = getTurkeyDutyShiftKey();
  const configObj = buildRemoteConfigObject();

  let medicinesCount = 0;
  let medicinesVersion = "med-init";
  try {
    const catalog = await getOnlineMedicinesCatalog();
    medicinesCount = catalog.items.length;
    const firstId = catalog.items[0]?.id || "";
    const lastId = catalog.items[catalog.items.length - 1]?.id || "";
    medicinesVersion = sha256Short({
      count: medicinesCount,
      source: catalog.sourceLabel,
      firstId,
      lastId,
      rev: manualRevisionCounter,
    });
  } catch {
    medicinesVersion = sha256Short({ fallback: true, rev: manualRevisionCounter });
  }

  const versions: MobileModuleVersions = {
    cities: STATIC_CITIES_VERSION,
    pharmacies: sha256Short({ dutyShiftKey, rev: manualRevisionCounter }),
    hospitals: sha256Short({ base: STATIC_HOSPITALS_VERSION, rev: manualRevisionCounter }),
    medicines: medicinesVersion,
    guides: STATIC_GUIDES_VERSION,
    config: sha256Short(configObj),
  };

  const contentVersion = sha256Short(versions);

  return {
    contentVersion,
    dutyShiftKey,
    serverTime: new Date().toISOString(),
    bootTime: SERVER_BOOT_TS,
    versions,
    medicinesCount,
  };
}

export async function getMobileVersionDiff(clientQuery: {
  contentVersion?: string;
  cities?: string;
  pharmacies?: string;
  hospitals?: string;
  medicines?: string;
  guides?: string;
  config?: string;
}) {
  const manifest = await getMobileModuleVersions();
  const changedModules: MobileSyncModule[] = [];
  const allModules: MobileSyncModule[] = [
    "cities",
    "pharmacies",
    "hospitals",
    "medicines",
    "guides",
    "config",
  ];

  const hasPerModuleHashes = allModules.some((m) => Boolean(clientQuery[m]));

  if (hasPerModuleHashes) {
    for (const mod of allModules) {
      if (!clientQuery[mod] || clientQuery[mod] !== manifest.versions[mod]) {
        changedModules.push(mod);
      }
    }
  } else if (clientQuery.contentVersion && clientQuery.contentVersion !== manifest.contentVersion) {
    changedModules.push(...allModules);
  }

  const upToDate = hasPerModuleHashes
    ? changedModules.length === 0
    : Boolean(clientQuery.contentVersion && clientQuery.contentVersion === manifest.contentVersion);

  return {
    ...manifest,
    upToDate,
    changedModules,
    syncPolicy: {
      recommendedPollSeconds: 300,
      dutyShiftResetHourTr: 9,
      supportsETag: true,
      supportsSSE: true,
    },
  };
}

export async function getMobileBootstrapPayload(
  origin: string,
  citiesData: Array<{ name: string; slug: string }>
) {
  const manifest = await getMobileModuleVersions();
  const config = buildRemoteConfigObject();
  const base = origin.replace(/\/+$/, "");

  return {
    apiVersion: "v1",
    contentVersion: manifest.contentVersion,
    dutyShiftKey: manifest.dutyShiftKey,
    serverTime: manifest.serverTime,
    versions: manifest.versions,
    stats: {
      citiesCount: citiesData.length || Object.keys(TURKEY_DISTRICTS).length,
      districtsCount: Object.values(TURKEY_DISTRICTS).reduce((sum, list) => sum + list.length, 0),
      medicinesCount: manifest.medicinesCount,
      touristEquivalentsCount: TURKEY_MEDICINE_EQUIVALENTS.length,
    },
    config,
    syncPolicy: {
      recommendedPollSeconds: 300,
      dutyShiftResetHourTr: 9,
      cacheTtlSeconds: {
        bootstrap: 300,
        cities: 86400,
        guides: 86400,
        pharmacies: 1800,
        hospitals: 3600,
        medicines: 3600,
      },
      supportsETag: true,
      supportsSSE: true,
    },
    endpoints: {
      bootstrap: `${base}/api/mobile/v1/bootstrap`,
      version: `${base}/api/mobile/v1/version`,
      sync: `${base}/api/mobile/v1/sync`,
      eventsSse: `${base}/api/mobile/v1/events`,
      nearestPharmacies: `${base}/api/mobile/v1/pharmacies/nearest`,
      cityPharmacies: `${base}/api/mobile/v1/pharmacies`,
      nearestHospitals: `${base}/api/mobile/v1/hospitals/nearest`,
      medicines: `${base}/api/mobile/v1/medicines`,
      openapi: `${base}/api/mobile/openapi.json`,
    },
  };
}

export async function getMobileSyncBundle(
  requestedModules: MobileSyncModule[],
  citiesData: Array<{ name: string; slug: string }>
) {
  const manifest = await getMobileModuleVersions();
  const modules =
    requestedModules.length > 0 ? requestedModules : (["cities", "guides", "config"] as MobileSyncModule[]);
  const data: Record<string, unknown> = {};

  if (modules.includes("cities")) {
    data.cities = citiesData.map((c) => {
      const slug = toTurkishSlug(c.slug || c.name);
      return {
        name: c.name,
        slug,
        districts: TURKEY_DISTRICTS[slug] || [],
      };
    });
  }

  if (modules.includes("guides")) {
    data.guides = {
      touristEquivalents: TURKEY_MEDICINE_EQUIVALENTS,
      touristLandmarks: TOURIST_LANDMARKS,
      painkillerGuide: PAINKILLER_GUIDE,
      titckAlerts: TITCK_ALERTS,
      emergencyContacts: MOBILE_EMERGENCY_CONTACTS,
    };
  }

  if (modules.includes("config")) {
    data.config = buildRemoteConfigObject();
  }

  if (modules.includes("medicines")) {
    data.medicinesMeta = {
      totalCount: manifest.medicinesCount,
      endpoint: "/api/mobile/v1/medicines",
      pageLimit: 50,
    };
  }

  return {
    contentVersion: manifest.contentVersion,
    dutyShiftKey: manifest.dutyShiftKey,
    serverTime: manifest.serverTime,
    versions: manifest.versions,
    includedModules: modules,
    data,
  };
}

// --- Real-time SSE Live Update Push Hub ---

export function registerMobileSseClient(res: Response) {
  sseClients.add(res);
  res.on("close", () => {
    sseClients.delete(res);
  });
}

export async function broadcastMobileSyncEvent(
  reason: string,
  changedModules: MobileSyncModule[] = ["pharmacies", "hospitals", "medicines", "config"]
) {
  const manifest = await getMobileModuleVersions();
  const payload = JSON.stringify({
    type: "sync",
    reason,
    changedModules,
    contentVersion: manifest.contentVersion,
    dutyShiftKey: manifest.dutyShiftKey,
    versions: manifest.versions,
    timestamp: new Date().toISOString(),
  });

  for (const client of sseClients) {
    try {
      client.write(`event: sync\ndata: ${payload}\n\n`);
    } catch {
      sseClients.delete(client);
    }
  }

  return manifest;
}

export async function bumpMobileRevision(
  reason = "website-updated",
  changedModules: MobileSyncModule[] = ["pharmacies", "hospitals", "medicines", "guides", "config"]
) {
  manualRevisionCounter += 1;
  return broadcastMobileSyncEvent(reason, changedModules);
}

export function getActiveMobileSseCount(): number {
  return sseClients.size;
}

// Automatically watch Turkey 09:00 duty shift rollover so connected apps auto-refresh every morning
let dutyWatcherStarted = false;
export function startMobileDutyShiftWatcher() {
  if (dutyWatcherStarted) return;
  dutyWatcherStarted = true;
  lastKnownDutyShiftKey = getTurkeyDutyShiftKey();

  setInterval(() => {
    const currentShift = getTurkeyDutyShiftKey();
    if (currentShift !== lastKnownDutyShiftKey) {
      lastKnownDutyShiftKey = currentShift;
      broadcastMobileSyncEvent("duty-shift-rollover-0900", ["pharmacies"]).catch(() => {});
    }
  }, 5 * 60 * 1000);
}

export function buildMobileOpenApiSpec(origin: string) {
  const base = origin.replace(/\/+$/, "");
  return {
    openapi: "3.0.3",
    info: {
      title: "Nöbetçi Eczanem Mobile Sync & Data API",
      version: "1.0.0",
      description:
        "iOS, Android, Flutter ve React Native uygulamaları için otomatik içerik senkronizasyon (ETag / Delta Version / SSE Push) ve canlı sağlık verisi API'si.",
    },
    servers: [{ url: base }],
    paths: {
      "/api/mobile/v1/bootstrap": {
        get: {
          operationId: "getMobileBootstrap",
          summary: "Uygulama açılış ayarları, özellik bayrakları, menüler ve sürüm hash'leri (ETag destekli)",
          responses: {
            "200": { description: "Bootstrap manifest JSON" },
            "304": { description: "Değişiklik yok (ETag eşleşti)" },
          },
        },
      },
      "/api/mobile/v1/version": {
        get: {
          operationId: "checkMobileVersion",
          summary: "Web sitesi güncellendiğinde değişen modülleri (changedModules) döndürür",
          parameters: [
            { name: "contentVersion", in: "query", schema: { type: "string" } },
            { name: "cities", in: "query", schema: { type: "string" } },
            { name: "pharmacies", in: "query", schema: { type: "string" } },
            { name: "hospitals", in: "query", schema: { type: "string" } },
            { name: "medicines", in: "query", schema: { type: "string" } },
            { name: "guides", in: "query", schema: { type: "string" } },
            { name: "config", in: "query", schema: { type: "string" } },
          ],
          responses: { "200": { description: "Sürüm fark raporu ve değişen modül listesi" } },
        },
      },
      "/api/mobile/v1/sync": {
        get: {
          operationId: "getMobileSyncBundle",
          summary: "Sadece değişen modüllerin (cities, guides, config, medicines) verilerini tek istekte indirir",
          parameters: [
            {
              name: "modules",
              in: "query",
              schema: { type: "string" },
              description: "Virgülle ayrılmış modül listesi (örn: cities,guides,config)",
            },
          ],
          responses: {
            "200": { description: "Delta senkronizasyon paketi" },
            "304": { description: "Değişiklik yok" },
          },
        },
      },
      "/api/mobile/v1/events": {
        get: {
          operationId: "subscribeMobileEvents",
          summary: "Web sitesi veya nöbet vardiyası değiştiğinde anlık push güncellemesi veren SSE akışı",
          responses: { "200": { description: "text/event-stream (event: sync)" } },
        },
      },
      "/api/mobile/v1/pharmacies/nearest": {
        get: {
          operationId: "getMobileNearestPharmacies",
          summary: "İl/ilçe sınırı olmadan koordinata en yakın nöbetçi eczaneler (varsayılan 15)",
          parameters: [
            { name: "lat", in: "query", required: true, schema: { type: "number" } },
            { name: "lng", in: "query", required: true, schema: { type: "number" } },
            { name: "limit", in: "query", schema: { type: "integer", default: 15 } },
          ],
          responses: { "200": { description: "En yakın nöbetçi eczaneler listesi" } },
        },
      },
      "/api/mobile/v1/pharmacies": {
        get: {
          operationId: "getMobileCityPharmacies",
          summary: "Seçili il ve ilçeye göre nöbetçi eczaneler",
          parameters: [
            { name: "city", in: "query", required: true, schema: { type: "string" } },
            { name: "district", in: "query", schema: { type: "string" } },
          ],
          responses: { "200": { description: "İl/ilçe nöbetçi eczaneleri" } },
        },
      },
      "/api/mobile/v1/hospitals/nearest": {
        get: {
          operationId: "getMobileNearestHospitals",
          summary: "İl/ilçe sınırı olmadan koordinata en yakın hastaneler ve ASM'ler",
          parameters: [
            { name: "lat", in: "query", required: true, schema: { type: "number" } },
            { name: "lng", in: "query", required: true, schema: { type: "number" } },
            { name: "radius", in: "query", schema: { type: "integer", default: 18000 } },
            { name: "limit", in: "query", schema: { type: "integer", default: 20 } },
          ],
          responses: { "200": { description: "En yakın hastane ve sağlık kuruluşları" } },
        },
      },
      "/api/mobile/v1/medicines": {
        get: {
          operationId: "getMobileMedicines",
          summary: "8.000+ TİTCK & SGK ruhsatlı ilaç arama, reçete filtresi ve sayfalama",
          parameters: [
            { name: "q", in: "query", schema: { type: "string" } },
            { name: "rx", in: "query", schema: { type: "string", enum: ["all", "otc", "rx"] } },
            { name: "category", in: "query", schema: { type: "string" } },
            {
              name: "sort",
              in: "query",
              schema: { type: "string", enum: ["default", "price-asc", "price-desc", "name-asc"] },
            },
            { name: "page", in: "query", schema: { type: "integer", default: 1 } },
            { name: "limit", in: "query", schema: { type: "integer", default: 50 } },
          ],
          responses: { "200": { description: "İlaç rehberi sonuçları ve istatistikler" } },
        },
      },
    },
  };
}
