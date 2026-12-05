/**
 * Nöbetçi Eczanem — Universal Mobile Auto-Sync SDK
 *
 * Works in React Native, Expo, Capacitor, Ionic, and Web apps.
 * Automatically detects website/data updates via contentVersion hashes,
 * downloads ONLY changed modules via ETag/delta sync, and listens to
 * live SSE push notifications so the mobile app stays up to date automatically.
 */

export type SyncModuleName =
  | "cities"
  | "pharmacies"
  | "hospitals"
  | "medicines"
  | "guides"
  | "config";

export interface SyncStorageAdapter {
  getItem(key: string): Promise<string | null> | string | null;
  setItem(key: string, value: string): Promise<void> | void;
}

export interface MobileSyncState {
  contentVersion: string;
  dutyShiftKey: string;
  versions: Record<SyncModuleName, string>;
  lastSyncedAt: string;
  bootstrap?: any;
  data: {
    cities?: any[];
    guides?: any;
    config?: any;
    medicinesMeta?: any;
  };
}

export interface MobileSyncClientOptions {
  baseUrl?: string;
  storage?: SyncStorageAdapter;
  appVersion?: string;
  platform?: "ios" | "android" | "web";
  onDataUpdated?: (changedModules: SyncModuleName[], state: MobileSyncState) => void;
}

const STORAGE_KEY = "nobetci_mobile_sync_state_v1";

const defaultMemoryStore = new Map<string, string>();
const fallbackStorage: SyncStorageAdapter = {
  getItem: (k) => defaultMemoryStore.get(k) ?? null,
  setItem: (k, v) => {
    defaultMemoryStore.set(k, v);
  },
};

export class MobileSyncClient {
  private readonly baseUrl: string;
  private readonly storage: SyncStorageAdapter;
  private readonly headers: Record<string, string>;
  private readonly onDataUpdated?: (changedModules: SyncModuleName[], state: MobileSyncState) => void;
  private state: MobileSyncState | null = null;
  private pollTimer: ReturnType<typeof setInterval> | null = null;
  private sseAbort: AbortController | null = null;

  constructor(options: MobileSyncClientOptions = {}) {
    this.baseUrl = (options.baseUrl || "https://nobetcieczane.life").replace(/\/+$/, "");
    this.storage = options.storage || fallbackStorage;
    this.onDataUpdated = options.onDataUpdated;
    this.headers = {
      Accept: "application/json",
      "X-App-Version": options.appVersion || "1.0.0",
      "X-App-Platform": options.platform || "web",
    };
  }

  async loadLocalState(): Promise<MobileSyncState | null> {
    if (this.state) return this.state;
    try {
      const raw = await this.storage.getItem(STORAGE_KEY);
      if (raw) {
        this.state = JSON.parse(raw) as MobileSyncState;
        return this.state;
      }
    } catch {
      // ignore corrupt cache
    }
    return null;
  }

  private async saveLocalState(next: MobileSyncState): Promise<void> {
    this.state = next;
    try {
      await this.storage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore storage quota errors
    }
  }

  /**
   * Checks server module hashes and downloads ONLY changed modules automatically.
   * Call on app launch, foreground resume, or pull-to-refresh.
   */
  async checkAndSync(force = false): Promise<{
    updated: boolean;
    changedModules: SyncModuleName[];
    state: MobileSyncState;
  }> {
    const local = await this.loadLocalState();
    const versionParams = new URLSearchParams();
    if (!force && local?.versions) {
      versionParams.set("contentVersion", local.contentVersion);
      (Object.keys(local.versions) as SyncModuleName[]).forEach((mod) => {
        if (local.versions[mod]) versionParams.set(mod, local.versions[mod]);
      });
    }

    const versionRes = await fetch(
      `${this.baseUrl}/api/mobile/v1/version?${versionParams.toString()}`,
      { headers: this.headers }
    );
    if (!versionRes.ok) {
      throw new Error(`Version check failed: HTTP ${versionRes.status}`);
    }
    const versionJson = await versionRes.json();
    const changedModules: SyncModuleName[] = force
      ? ["cities", "pharmacies", "hospitals", "medicines", "guides", "config"]
      : Array.isArray(versionJson.changedModules)
      ? versionJson.changedModules
      : [];

    if (!force && local && versionJson.upToDate) {
      return { updated: false, changedModules: [], state: local };
    }

    // Fetch bootstrap + delta bundle only for changed static/config modules
    const bundleModules = changedModules.filter((m) =>
      ["cities", "guides", "config", "medicines"].includes(m)
    );

    const [bootstrapRes, syncRes] = await Promise.all([
      fetch(`${this.baseUrl}/api/mobile/v1/bootstrap`, {
        headers: {
          ...this.headers,
          ...(local?.contentVersion && !force ? { "If-None-Match": `"${local.contentVersion}"` } : {}),
        },
      }),
      bundleModules.length > 0
        ? fetch(`${this.baseUrl}/api/mobile/v1/sync?modules=${bundleModules.join(",")}`, {
            headers: this.headers,
          })
        : Promise.resolve(null),
    ]);

    const bootstrapJson =
      bootstrapRes.status === 304 ? local?.bootstrap : await bootstrapRes.json();
    const syncJson = syncRes && syncRes.ok ? await syncRes.json() : null;

    const nextState: MobileSyncState = {
      contentVersion: versionJson.contentVersion,
      dutyShiftKey: versionJson.dutyShiftKey,
      versions: versionJson.versions,
      lastSyncedAt: new Date().toISOString(),
      bootstrap: bootstrapJson || local?.bootstrap,
      data: {
        cities: syncJson?.data?.cities ?? local?.data?.cities,
        guides: syncJson?.data?.guides ?? local?.data?.guides,
        config: syncJson?.data?.config ?? local?.data?.config,
        medicinesMeta: syncJson?.data?.medicinesMeta ?? local?.data?.medicinesMeta,
      },
    };

    await this.saveLocalState(nextState);
    this.onDataUpdated?.(changedModules, nextState);

    return { updated: true, changedModules, state: nextState };
  }

  /**
   * Starts automatic background polling (default every 5 minutes) + live SSE push sync.
   */
  startAutoSync(pollIntervalMs = 5 * 60 * 1000) {
    this.stopAutoSync();
    this.checkAndSync().catch(() => {});

    this.pollTimer = setInterval(() => {
      this.checkAndSync().catch(() => {});
    }, pollIntervalMs);

    this.connectLiveEvents();
  }

  stopAutoSync() {
    if (this.pollTimer) {
      clearInterval(this.pollTimer);
      this.pollTimer = null;
    }
    if (this.sseAbort) {
      this.sseAbort.abort();
      this.sseAbort = null;
    }
  }

  private connectLiveEvents() {
    if (typeof EventSource !== "undefined") {
      const es = new EventSource(`${this.baseUrl}/api/mobile/v1/events`);
      es.addEventListener("sync", () => {
        this.checkAndSync().catch(() => {});
      });
      const controller = new AbortController();
      controller.signal.addEventListener("abort", () => es.close());
      this.sseAbort = controller;
    }
  }

  async getNearestPharmacies(lat: number, lng: number, limit = 15) {
    const res = await fetch(
      `${this.baseUrl}/api/mobile/v1/pharmacies/nearest?lat=${lat}&lng=${lng}&limit=${limit}`,
      { headers: this.headers }
    );
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json();
  }

  async getNearestHospitals(lat: number, lng: number, radius = 18000, limit = 20) {
    const res = await fetch(
      `${this.baseUrl}/api/mobile/v1/hospitals/nearest?lat=${lat}&lng=${lng}&radius=${radius}&limit=${limit}`,
      { headers: this.headers }
    );
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json();
  }

  async searchMedicines(params: {
    q?: string;
    rx?: "all" | "otc" | "rx";
    category?: string;
    sort?: "default" | "price-asc" | "price-desc" | "name-asc";
    page?: number;
    limit?: number;
  }) {
    const qs = new URLSearchParams();
    if (params.q) qs.set("q", params.q);
    if (params.rx) qs.set("rx", params.rx);
    if (params.category) qs.set("category", params.category);
    if (params.sort) qs.set("sort", params.sort);
    if (params.page) qs.set("page", String(params.page));
    if (params.limit) qs.set("limit", String(params.limit));

    const res = await fetch(`${this.baseUrl}/api/mobile/v1/medicines?${qs.toString()}`, {
      headers: this.headers,
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json();
  }
}
