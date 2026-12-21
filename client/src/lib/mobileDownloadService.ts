import { useEffect, useState } from "react";
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
} from "firebase/firestore";
import { db, handleFirestoreError, OperationType } from "./firebase";

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || "").replace(/\/$/, "");

export type MobilePlatformTag = "android" | "ios" | "web" | "all" | "other";

export interface PublicMobileLink {
  id: string;
  title: string;
  url: string;
  platform: MobilePlatformTag;
  description?: string;
  createdAt: string;
}

export interface PublicMobileFile {
  id: string;
  originalName: string;
  platform: MobilePlatformTag;
  version?: string;
  notes?: string;
  sizeBytes: number;
  uploadedAt: string;
  downloadUrl: string;
}

export interface PublicMobileDownloads {
  appName: string;
  latestVersion: string;
  releaseNotes: string;
  showDownloadBanner: boolean;
  androidPlayUrl: string;
  iosAppStoreUrl: string;
  directApkUrl: string;
  links: PublicMobileLink[];
  files: PublicMobileFile[];
  updatedAt: string;
}

export interface DownloadActionItem {
  id: string;
  label: string;
  sublabel?: string;
  href: string;
  platform: MobilePlatformTag;
  isFile: boolean;
  fileName?: string;
}

const EMPTY_DOWNLOADS: PublicMobileDownloads = {
  appName: "Nöbetçi Eczanem Mobil",
  latestVersion: "1.0.0",
  releaseNotes: "",
  showDownloadBanner: false,
  androidPlayUrl: "",
  iosAppStoreUrl: "",
  directApkUrl: "",
  links: [],
  files: [],
  updatedAt: "",
};

let cachedDownloads: PublicMobileDownloads = EMPTY_DOWNLOADS;
let hasFetchedOnce = false;
const listeners: Array<(d: PublicMobileDownloads) => void> = [];

export function isSafeDownloadHref(url: string): boolean {
  const trimmed = String(url || "").trim();
  if (!trimmed) return false;
  if (trimmed.startsWith("/api/mobile/files/")) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

export function formatFileBytes(bytes: number): string {
  if (!bytes || bytes < 1024) return `${bytes || 0} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export async function saveMobileSettingsToFirestore(cfg: {
  appName: string;
  latestVersion: string;
  releaseNotes: string;
  showDownloadBanner: boolean;
  androidPlayUrl: string;
  iosAppStoreUrl: string;
  directApkUrl: string;
}): Promise<void> {
  const path = "site_settings/mobile_app_config";
  try {
    await setDoc(doc(db, "site_settings", "mobile_app_config"), {
      settingType: "mobile_app",
      appName: String(cfg.appName || "Nöbetçi Eczanem Mobil").slice(0, 80),
      latestVersion: String(cfg.latestVersion || "").slice(0, 32),
      releaseNotes: String(cfg.releaseNotes || "").slice(0, 2000),
      showDownloadBanner: Boolean(cfg.showDownloadBanner),
      androidPlayUrl: String(cfg.androidPlayUrl || "").trim().slice(0, 500),
      iosAppStoreUrl: String(cfg.iosAppStoreUrl || "").trim().slice(0, 500),
      directApkUrl: String(cfg.directApkUrl || "").trim().slice(0, 500),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveMobileLinkToFirestore(link: PublicMobileLink): Promise<void> {
  const path = `mobile_links/${link.id}`;
  try {
    await setDoc(doc(db, "mobile_links", link.id), {
      id: link.id,
      title: String(link.title || "").slice(0, 100),
      url: String(link.url || "").trim().slice(0, 500),
      platform: link.platform || "all",
      description: String(link.description || "").slice(0, 300),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteMobileLinkFromFirestore(id: string): Promise<void> {
  const path = `mobile_links/${id}`;
  try {
    await deleteDoc(doc(db, "mobile_links", id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveMobileFileMetaToFirestore(file: {
  id: string;
  originalName: string;
  platform: MobilePlatformTag;
  version?: string;
  notes?: string;
  sizeBytes: number;
}): Promise<void> {
  const path = `mobile_files/${file.id}`;
  try {
    await setDoc(doc(db, "mobile_files", file.id), {
      id: file.id,
      originalName: String(file.originalName || "dosya").slice(0, 140),
      platform: file.platform || "all",
      version: String(file.version || "").slice(0, 32),
      notes: String(file.notes || "").slice(0, 300),
      sizeBytes: Math.max(1, Math.round(Number(file.sizeBytes) || 1)),
      downloadPath: `/api/mobile/files/${file.id}`,
      uploadedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteMobileFileMetaFromFirestore(id: string): Promise<void> {
  const path = `mobile_files/${id}`;
  try {
    await deleteDoc(doc(db, "mobile_files", id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchPublicMobileFromFirestore(): Promise<Partial<PublicMobileDownloads> | null> {
  try {
    const [cfgSnap, linksSnap] = await Promise.all([
      getDoc(doc(db, "site_settings", "mobile_app_config")).catch(() => null),
      getDocs(query(collection(db, "mobile_links"), orderBy("createdAt", "desc"), limit(50))).catch(
        () => null
      ),
    ]);

    const result: Partial<PublicMobileDownloads> = {};
    if (cfgSnap && cfgSnap.exists()) {
      const d = cfgSnap.data() as Record<string, unknown>;
      result.appName = String(d.appName || "Nöbetçi Eczanem Mobil");
      result.latestVersion = String(d.latestVersion || "1.0.0");
      result.releaseNotes = String(d.releaseNotes || "");
      result.showDownloadBanner = Boolean(d.showDownloadBanner);
      result.androidPlayUrl = String(d.androidPlayUrl || "");
      result.iosAppStoreUrl = String(d.iosAppStoreUrl || "");
      result.directApkUrl = String(d.directApkUrl || "");
    }
    if (linksSnap && !linksSnap.empty) {
      result.links = linksSnap.docs.map((docItem) => {
        const d = docItem.data() as Record<string, unknown>;
        return {
          id: String(d.id || docItem.id),
          title: String(d.title || ""),
          url: String(d.url || ""),
          platform: (d.platform as MobilePlatformTag) || "all",
          description: d.description ? String(d.description) : "",
          createdAt: new Date().toISOString(),
        };
      });
    }
    return result;
  } catch {
    return null;
  }
}

export async function refreshMobileDownloads(): Promise<PublicMobileDownloads> {
  try {
    const [apiRes, fsFallback] = await Promise.all([
      fetch(`${API_BASE_URL}/api/mobile/v1/downloads`, { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : null))
        .catch(() => null),
      fetchPublicMobileFromFirestore(),
    ]);

    const apiData = apiRes?.success && apiRes?.data ? apiRes.data : {};
    const mergedLinks =
      Array.isArray(apiData.links) && apiData.links.length > 0
        ? apiData.links
        : fsFallback?.links || [];

    cachedDownloads = {
      ...EMPTY_DOWNLOADS,
      ...fsFallback,
      ...apiData,
      androidPlayUrl: apiData.androidPlayUrl || fsFallback?.androidPlayUrl || "",
      iosAppStoreUrl: apiData.iosAppStoreUrl || fsFallback?.iosAppStoreUrl || "",
      directApkUrl: apiData.directApkUrl || fsFallback?.directApkUrl || "",
      showDownloadBanner:
        Boolean(apiData.showDownloadBanner) || Boolean(fsFallback?.showDownloadBanner),
      links: mergedLinks,
      files: Array.isArray(apiData.files) ? apiData.files : [],
    };
    hasFetchedOnce = true;
    listeners.forEach((fn) => fn(cachedDownloads));
  } catch {
    // keep cached value
  }
  return cachedDownloads;
}

export function useMobileDownloads(): { data: PublicMobileDownloads; items: DownloadActionItem[] } {
  const [data, setData] = useState<PublicMobileDownloads>(cachedDownloads);

  useEffect(() => {
    listeners.push(setData);
    if (!hasFetchedOnce) {
      void refreshMobileDownloads();
    }
    return () => {
      const idx = listeners.indexOf(setData);
      if (idx !== -1) listeners.splice(idx, 1);
    };
  }, []);

  const items = buildDownloadActionItems(data);
  return { data, items };
}

export function buildDownloadActionItems(data: PublicMobileDownloads): DownloadActionItem[] {
  const list: DownloadActionItem[] = [];

  if (isSafeDownloadHref(data.androidPlayUrl)) {
    list.push({
      id: "store-android",
      label: "Google Play'den İndir",
      sublabel: "Android",
      href: data.androidPlayUrl.trim(),
      platform: "android",
      isFile: false,
    });
  }

  if (isSafeDownloadHref(data.iosAppStoreUrl)) {
    list.push({
      id: "store-ios",
      label: "App Store'dan İndir",
      sublabel: "iOS",
      href: data.iosAppStoreUrl.trim(),
      platform: "ios",
      isFile: false,
    });
  }

  if (isSafeDownloadHref(data.directApkUrl)) {
    list.push({
      id: "direct-apk",
      label: "Doğrudan APK İndir",
      sublabel: data.latestVersion ? `v${data.latestVersion}` : "Android APK",
      href: data.directApkUrl.trim(),
      platform: "android",
      isFile: true,
    });
  }

  for (const file of data.files || []) {
    const href = `${API_BASE_URL}${file.downloadUrl}`;
    if (!isSafeDownloadHref(href)) continue;
    const details = [
      file.version ? `v${file.version}` : "",
      formatFileBytes(file.sizeBytes),
    ]
      .filter(Boolean)
      .join(" · ");
    list.push({
      id: `file-${file.id}`,
      label: file.originalName,
      sublabel: details || "Dosya İndir",
      href,
      platform: file.platform || "all",
      isFile: true,
      fileName: file.originalName,
    });
  }

  for (const link of data.links || []) {
    if (!isSafeDownloadHref(link.url)) continue;
    list.push({
      id: `link-${link.id}`,
      label: link.title,
      sublabel: link.description || undefined,
      href: link.url.trim(),
      platform: link.platform || "all",
      isFile: false,
    });
  }

  return list;
}
