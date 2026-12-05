import { useEffect, useState } from "react";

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

export async function refreshMobileDownloads(): Promise<PublicMobileDownloads> {
  try {
    const res = await fetch(`${API_BASE_URL}/api/mobile/v1/downloads`, { cache: "no-store" });
    if (res.ok) {
      const json = await res.json();
      if (json.success && json.data) {
        cachedDownloads = {
          ...EMPTY_DOWNLOADS,
          ...json.data,
          links: Array.isArray(json.data.links) ? json.data.links : [],
          files: Array.isArray(json.data.files) ? json.data.files : [],
        };
        hasFetchedOnce = true;
        listeners.forEach((fn) => fn(cachedDownloads));
      }
    }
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
      refreshMobileDownloads();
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
