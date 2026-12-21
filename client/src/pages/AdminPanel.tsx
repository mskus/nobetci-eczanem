import { useState, useEffect, useCallback, useRef } from "react";
import {
  Shield,
  Lock,
  Users,
  Clock,
  TrendingUp,
  MapPin,
  Smartphone,
  Monitor,
  Mail,
  Trash2,
  Sparkles,
  Save,
  KeyRound,
  LogOut,
  RefreshCw,
  ExternalLink,
  Code,
  Calendar,
  AlertCircle,
  Check,
  Globe2,
  Send,
  Upload,
  Link2,
  Download,
  Copy,
  FileArchive,
  ShieldCheck,
  Plus,
  Database,
  BarChart3,
} from "lucide-react";
import { Link } from "wouter";
import { toast } from "sonner";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  updateDoc,
  Timestamp,
} from "firebase/firestore";
import {
  BOOTSTRAPPED_ADMIN_EMAIL,
  db,
  handleFirestoreError,
  OperationType,
  useFirebaseAuth,
} from "@/lib/firebase";
import {
  clearAnalyticsInFirestore,
  fetchAnalyticsFromFirestore,
} from "@/lib/analyticsTracker";
import {
  AdSenseConfigClient,
  extractAdSlotId,
  getAdSenseConfigClient,
  hasConfiguredAdSense,
  loadAdSenseFromFirestore,
  normalizeClientPublisherId,
  saveAdSenseConfigClient,
  saveAdSenseToFirestore,
} from "@/lib/adsenseService";
import {
  deleteMobileFileMetaFromFirestore,
  deleteMobileLinkFromFirestore,
  fetchPublicMobileFromFirestore,
  refreshMobileDownloads,
  saveMobileFileMetaToFirestore,
  saveMobileLinkToFirestore,
  saveMobileSettingsToFirestore,
} from "@/lib/mobileDownloadService";

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || "").replace(/\/$/, "");

interface ContactMessageItem {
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

interface AnalyticsData {
  totalVisitors: number;
  todayVisitors: number;
  thisMonthVisitors: number;
  avgDurationSeconds: number;
  pageviews: Record<string, number>;
  cities: Record<string, number>;
  devices: { mobile: number; desktop: number; tablet: number };
  dailyTrend: Array<{ date: string; visitors: number; pageviews: number }>;
  recentSessions: Array<{
    sessionId: string;
    page: string;
    city?: string;
    district?: string;
    deviceType: string;
    browser?: string;
    os?: string;
    durationSeconds: number;
    timestamp: string;
    ip?: string;
  }>;
}

interface AdminAuthStatus {
  configured: boolean;
  mode: "env_configured" | "stored_hash" | "setup_required";
  encryptionAtRest: boolean;
  secretRoute: string;
  lastLoginAt: string | null;
}

interface IndexNowEngineResult {
  engine: string;
  ok: boolean;
  status: number;
  detail?: string;
}

type MobilePlatformTag = "android" | "ios" | "web" | "all" | "other";

interface MobileAppLink {
  id: string;
  title: string;
  url: string;
  platform: MobilePlatformTag;
  description?: string;
  createdAt: string;
}

interface MobileAppFile {
  id: string;
  originalName: string;
  storedName: string;
  mimeType: string;
  sizeBytes: number;
  platform: MobilePlatformTag;
  version?: string;
  notes?: string;
  uploadedAt: string;
}

interface MobileAppDistributionConfig {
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

const EMPTY_MOBILE_CONFIG: MobileAppDistributionConfig = {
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

function isSafeHttpUrl(url: string): boolean {
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

function formatBytes(bytes: number): string {
  if (!bytes || bytes < 1024) return `${bytes || 0} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

const PLATFORM_LABELS: Record<MobilePlatformTag, string> = {
  android: "Android",
  ios: "iOS",
  web: "Web / PWA",
  all: "Tüm Platformlar",
  other: "Diğer",
};

export default function AdminPanel() {
  // Token kept strictly in React memory (never persisted to localStorage / sessionStorage)
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [authStatus, setAuthStatus] = useState<AdminAuthStatus | null>(null);
  const [statusLoading, setStatusLoading] = useState(true);

  // Login / First-run setup form state
  const [passwordInput, setPasswordInput] = useState("");
  const [setupConfirmInput, setSetupConfirmInput] = useState("");
  const [authSubmitting, setAuthSubmitting] = useState(false);
  const [firebaseAuthLoading, setFirebaseAuthLoading] = useState(false);
  const [loginError, setLoginError] = useState("");

  const [activeTab, setActiveTab] = useState<"analytics" | "mobile" | "messages" | "adsense" | "settings">(
    "analytics"
  );

  const { authReady, user: fbUser, isFirebaseAdmin, signInWithGoogle, signOutGoogle } = useFirebaseAuth();
  const firebaseAutoAttemptedUidRef = useRef<string | null>(null);

  // Analytics State
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [analyticsLoading, setAnalyticsLoading] = useState(false);
  const [sessionFilter, setSessionFilter] = useState("");

  // Messages State
  const [messages, setMessages] = useState<ContactMessageItem[]>([]);
  const [messagesLoading, setMessagesLoading] = useState(false);

  // AdSense State
  const [adConfig, setAdConfig] = useState<AdSenseConfigClient>(getAdSenseConfigClient());
  const [savingAdConfig, setSavingAdConfig] = useState(false);
  const [adVerifyLoading, setAdVerifyLoading] = useState(false);
  const [adVerify, setAdVerify] = useState<{
    publisherId: string;
    validPublisherId: boolean;
    adsenseEnabled: boolean;
    autoAdsEnabled: boolean;
    ssrMetaTagReady: boolean;
    ssrScriptTagReady: boolean;
    adsTxtReady: boolean;
    adsTxtPreview: string;
    extraVerificationMetas: Array<{ name: string; content: string }>;
    activeSlots: string[];
    persistenceSource?: "env" | "firestore_or_runtime" | "unconfigured";
  } | null>(null);

  // Mobile App Distribution State
  const [mobileConfig, setMobileConfig] = useState<MobileAppDistributionConfig>(EMPTY_MOBILE_CONFIG);
  const [mobileLoading, setMobileLoading] = useState(false);
  const [savingMobileConfig, setSavingMobileConfig] = useState(false);
  const [newLinkTitle, setNewLinkTitle] = useState("");
  const [newLinkUrl, setNewLinkUrl] = useState("");
  const [newLinkPlatform, setNewLinkPlatform] = useState<MobilePlatformTag>("android");
  const [newLinkDesc, setNewLinkDesc] = useState("");
  const [addingLink, setAddingLink] = useState(false);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadPlatform, setUploadPlatform] = useState<MobilePlatformTag>("android");
  const [uploadVersion, setUploadVersion] = useState("");
  const [uploadNotes, setUploadNotes] = useState("");
  const [uploadingFile, setUploadingFile] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Password Change State
  const [currentPw, setCurrentPw] = useState("");
  const [newPw, setNewPw] = useState("");
  const [confirmPw, setConfirmPw] = useState("");
  const [changingPw, setChangingPw] = useState(false);

  // IndexNow SEO Push State
  const [indexNowSending, setIndexNowSending] = useState(false);
  const [lastIndexNowInfo, setLastIndexNowInfo] = useState<{
    ok?: boolean;
    submittedUrls?: number;
    status?: number;
    message?: string;
    engines?: IndexNowEngineResult[];
    at?: string;
  } | null>(null);

  const isAuthenticated = Boolean(authToken);

  const loadAuthStatus = useCallback(async () => {
    setStatusLoading(true);
    try {
      const res = await fetch(`${API_BASE_URL}/api/admin/auth/status`, { cache: "no-store" });
      if (res.ok) {
        const json = await res.json();
        if (json.success) {
          setAuthStatus({
            configured: Boolean(json.configured),
            mode: json.mode,
            encryptionAtRest: Boolean(json.encryptionAtRest),
            secretRoute: json.secretRoute || "/yonetim-kapisi-2026",
            lastLoginAt: json.lastLoginAt || null,
          });
        }
      }
    } catch {
      // keep default null state; login will display error if server unreachable
    } finally {
      setStatusLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAuthStatus();
  }, [loadAuthStatus]);

  // Authenticated fetch helper attaching Authorization: Bearer <token>
  const adminFetch = useCallback(
    async (path: string, init: RequestInit = {}) => {
      if (!authToken) {
        throw new Error("Oturum bulunamadı.");
      }
      const headers = new Headers(init.headers || {});
      headers.set("Authorization", `Bearer ${authToken}`);
      const res = await fetch(`${API_BASE_URL}${path}`, {
        ...init,
        headers,
        cache: "no-store",
      });
      if (res.status === 401) {
        setAuthToken(null);
        toast.error("Yönetici oturumu sona erdi. Lütfen tekrar giriş yapın.");
      }
      return res;
    },
    [authToken]
  );

  // Exchange a verified Firebase Google ID Token for a server Bearer session token
  const exchangeFirebaseTokenForAdminSession = useCallback(async (user: NonNullable<typeof fbUser>) => {
    const idToken = await user.getIdToken();
    const res = await fetch(`${API_BASE_URL}/api/admin/auth/firebase-login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ idToken }),
      cache: "no-store",
    });
    const json = await res.json().catch(() => ({}));
    if (res.ok && json.success && json.token) {
      setAuthToken(json.token);
      setLoginError("");
      return true;
    }
    throw new Error(json.error || "Google yönetici oturumu sunucuda doğrulanamadı.");
  }, []);

  // Auto-login silently across project updates & reloads when Firebase Google Admin session is active
  useEffect(() => {
    if (!authReady) return;
    if (!fbUser || !isFirebaseAdmin) {
      firebaseAutoAttemptedUidRef.current = null;
      return;
    }
    if (authToken) return;
    if (firebaseAutoAttemptedUidRef.current === fbUser.uid) return;

    firebaseAutoAttemptedUidRef.current = fbUser.uid;
    let cancelled = false;
    setFirebaseAuthLoading(true);
    exchangeFirebaseTokenForAdminSession(fbUser)
      .catch((err) => {
        if (!cancelled) {
          setLoginError(err instanceof Error ? err.message : "Otomatik Google yönetici girişi başarısız.");
        }
      })
      .finally(() => {
        if (!cancelled) setFirebaseAuthLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [authReady, fbUser, isFirebaseAdmin, authToken, exchangeFirebaseTokenForAdminSession]);

  // Primary persistent login via Google Firebase Admin Auth
  const handleGoogleAdminLogin = async () => {
    setLoginError("");
    setFirebaseAuthLoading(true);
    try {
      const user = await signInWithGoogle();
      if (user.email?.toLowerCase() !== BOOTSTRAPPED_ADMIN_EMAIL || !user.emailVerified) {
        await signOutGoogle().catch(() => {});
        setLoginError(
          `Bu hesap (${user.email || "bilinmiyor"}) yetkili yönetici değil. Lütfen ${BOOTSTRAPPED_ADMIN_EMAIL} ile giriş yapın.`
        );
        return;
      }
      firebaseAutoAttemptedUidRef.current = user.uid;
      await exchangeFirebaseTokenForAdminSession(user);
      if (hasConfiguredAdSense(adConfig)) {
        await saveAdSenseToFirestore(adConfig).catch(() => {});
      }
      toast.success("Kalıcı Google yönetici oturumu aktif!", {
        description: "AdSense ve mobil ayarlarınız Firestore bulut veritabanına kalıcı olarak senkronize edildi.",
      });
    } catch (err: any) {
      setLoginError(
        err?.message && !String(err.message).includes("popup")
          ? String(err.message)
          : "Google doğrulama penceresi kapatıldı veya giriş başarısız oldu."
      );
    } finally {
      setFirebaseAuthLoading(false);
    }
  };

  // First-Run Initial Admin Password Setup
  const handleInitialSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError("");
    if (passwordInput.length < 8) {
      setLoginError("Yönetici şifresi en az 8 karakter olmalıdır.");
      return;
    }
    if (passwordInput !== setupConfirmInput) {
      setLoginError("Girilen şifreler eşleşmiyor.");
      return;
    }
    setAuthSubmitting(true);
    try {
      const res = await fetch(`${API_BASE_URL}/api/admin/auth/setup`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: passwordInput }),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok && json.success && json.token) {
        setAuthToken(json.token);
        if (json.status) setAuthStatus(json.status);
        setPasswordInput("");
        setSetupConfirmInput("");
        toast.success("Yönetici şifresi güvenli şekilde oluşturuldu ve giriş yapıldı.");
      } else {
        setLoginError(json.error || "İlk kurulum tamamlanamadı.");
        await loadAuthStatus();
      }
    } catch {
      setLoginError("Sunucuya bağlanılamadı. Lütfen tekrar deneyin.");
    } finally {
      setAuthSubmitting(false);
    }
  };

  // Standard Hardened Admin Login
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError("");
    setAuthSubmitting(true);
    try {
      const res = await fetch(`${API_BASE_URL}/api/admin/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: passwordInput }),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok && json.success && json.token) {
        setAuthToken(json.token);
        setPasswordInput("");
        toast.success("Şifreli yönetici girişi başarılı!");
        return;
      }
      if (json.setupRequired) {
        await loadAuthStatus();
      }
      setLoginError(json.error || "Şifre hatalı. Lütfen tekrar deneyiniz.");
    } catch {
      setLoginError("Sunucu ile bağlantı kurulamadı.");
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleLogout = async () => {
    try {
      if (authToken) {
        await fetch(`${API_BASE_URL}/api/admin/auth/logout`, {
          method: "POST",
          headers: { Authorization: `Bearer ${authToken}` },
        });
      }
    } catch {
      // clear local memory regardless
    }
    firebaseAutoAttemptedUidRef.current = null;
    await signOutGoogle().catch(() => {});
    setAuthToken(null);
    setAnalytics(null);
    setMessages([]);
    toast.info("Yönetici oturumu güvenli şekilde kapatıldı.");
  };

  // Fetch Analytics Data (persistent Firestore primary + Express runtime fallback)
  const loadAnalytics = useCallback(async () => {
    if (!authToken) return;
    setAnalyticsLoading(true);
    try {
      const [apiRes, fsReport] = await Promise.all([
        adminFetch("/api/admin/analytics")
          .then((r) => (r.ok ? r.json() : null))
          .catch(() => null),
        isFirebaseAdmin ? fetchAnalyticsFromFirestore().catch(() => null) : Promise.resolve(null),
      ]);

      const apiData = apiRes?.success && apiRes?.data ? (apiRes.data as AnalyticsData) : null;
      if (fsReport && fsReport.totalVisitors >= (apiData?.totalVisitors ?? 0)) {
        setAnalytics(fsReport);
      } else if (apiData) {
        setAnalytics(apiData);
      } else if (fsReport) {
        setAnalytics(fsReport);
      }
    } catch {
      // handled cleanly
    } finally {
      setAnalyticsLoading(false);
    }
  }, [authToken, adminFetch, isFirebaseAdmin]);

  // Fetch Contact Messages (persistent Firestore + Express runtime merge)
  const loadMessages = useCallback(async () => {
    if (!authToken) return;
    setMessagesLoading(true);
    try {
      const [apiRes, fsDocs] = await Promise.all([
        adminFetch("/api/contact/messages")
          .then((r) => (r.ok ? r.json() : null))
          .catch(() => null),
        isFirebaseAdmin
          ? getDocs(
              query(collection(db, "contact_messages"), orderBy("createdAt", "desc"), limit(200))
            ).catch((err) => {
              try {
                handleFirestoreError(err, OperationType.LIST, "contact_messages");
              } catch {
                // gracefully fall back to API
              }
              return null;
            })
          : Promise.resolve(null),
      ]);

      const apiMsgs: ContactMessageItem[] =
        apiRes?.success && Array.isArray(apiRes?.data) ? apiRes.data : [];

      const fsMsgs: ContactMessageItem[] = fsDocs
        ? fsDocs.docs.map((d) => {
            const raw = d.data() as Record<string, unknown>;
            const ts = raw.createdAt;
            const createdIso =
              ts instanceof Timestamp
                ? ts.toDate().toISOString()
                : typeof ts === "string"
                ? ts
                : new Date().toISOString();
            return {
              id: String(raw.id || d.id),
              name: String(raw.name || ""),
              email: String(raw.email || ""),
              phone: raw.phone ? String(raw.phone) : "",
              subject: String(raw.subject || "İletişim"),
              message: String(raw.message || ""),
              createdAt: createdIso,
              isRead: Boolean(raw.isRead),
            };
          })
        : [];

      const mergedMap = new Map<string, ContactMessageItem>();
      for (const m of fsMsgs) mergedMap.set(m.id, m);
      for (const m of apiMsgs) {
        if (!mergedMap.has(m.id)) mergedMap.set(m.id, m);
      }
      const merged = Array.from(mergedMap.values()).sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
      setMessages(merged);
    } catch {
      // handled cleanly
    } finally {
      setMessagesLoading(false);
    }
  }, [authToken, adminFetch, isFirebaseAdmin]);

  // Fetch AdSense Verification Status
  const loadAdSenseVerify = useCallback(async () => {
    if (!authToken) return;
    setAdVerifyLoading(true);
    try {
      const res = await adminFetch("/api/admin/adsense/verify");
      if (res.ok) {
        const json = await res.json();
        if (json.success && json.data) {
          setAdVerify(json.data);
        }
      }
    } catch {
      // ignore
    } finally {
      setAdVerifyLoading(false);
    }
  }, [authToken, adminFetch]);

  // Fetch AdSense Config (Firestore persistent primary + server runtime auto-heal)
  const loadAdSense = useCallback(async () => {
    try {
      const [apiRes, fsData] = await Promise.all([
        fetch(`${API_BASE_URL}/api/adsense/public`, { cache: "no-store" })
          .then((r) => (r.ok ? r.json() : null))
          .catch(() => null),
        loadAdSenseFromFirestore().catch(() => null),
      ]);
      const apiData = apiRes?.success && apiRes?.data ? (apiRes.data as AdSenseConfigClient) : null;
      const fsConfigured = hasConfiguredAdSense(fsData);
      const apiConfigured = hasConfiguredAdSense(apiData);
      const chosen = fsConfigured ? fsData : apiConfigured ? apiData : fsData || apiData;

      if (chosen) {
        setAdConfig(chosen);
        saveAdSenseConfigClient(chosen);

        // If server restarted/updated and lost runtime config while Firestore still has it, auto-heal server
        if (authToken && fsData && fsConfigured && !apiConfigured) {
          const healRes = await adminFetch("/api/admin/adsense", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(fsData),
          }).catch(() => null);
          if (healRes?.ok) {
            void loadAdSenseVerify();
          }
        } else if (isFirebaseAdmin && apiData && apiConfigured && !fsConfigured) {
          // If server had config from earlier session before Firestore was linked, persist it to Firestore
          await saveAdSenseToFirestore(apiData).catch(() => {});
        }
        return;
      }
    } catch {
      // ignore
    }
    setAdConfig(getAdSenseConfigClient());
  }, [authToken, adminFetch, isFirebaseAdmin, loadAdSenseVerify]);

  // Reset stored analytics sessions (both Express and Firestore)
  const handleClearAnalytics = async () => {
    try {
      const res = await adminFetch("/api/admin/analytics", { method: "DELETE" });
      if (isFirebaseAdmin) {
        await clearAnalyticsInFirestore();
      }
      if (res.ok) {
        const json = await res.json();
        if (json.success && json.data) {
          setAnalytics(json.data);
          toast.info("Tüm istatistik ve oturum kayıtları sıfırlandı.");
        }
      }
    } catch {
      toast.error("Kayıtlar sıfırlanamadı.");
    }
  };

  // Fetch Mobile App Distribution Config (merge server + Firestore & auto-heal after update)
  const loadMobileConfig = useCallback(async () => {
    if (!authToken) return;
    setMobileLoading(true);
    try {
      const [res, fsMobile] = await Promise.all([
        adminFetch("/api/admin/mobile-app").catch(() => null),
        fetchPublicMobileFromFirestore().catch(() => null),
      ]);
      const json = res?.ok ? await res.json().catch(() => null) : null;
      const serverData: MobileAppDistributionConfig | null =
        json?.success && json?.data ? (json.data as MobileAppDistributionConfig) : null;

      const serverHasStore = Boolean(
        serverData &&
          (serverData.androidPlayUrl ||
            serverData.iosAppStoreUrl ||
            serverData.directApkUrl ||
            serverData.releaseNotes ||
            serverData.showDownloadBanner)
      );
      const fsHasStore = Boolean(
        fsMobile &&
          (fsMobile.androidPlayUrl ||
            fsMobile.iosAppStoreUrl ||
            fsMobile.directApkUrl ||
            fsMobile.releaseNotes ||
            fsMobile.showDownloadBanner)
      );

      const mergedLinks =
        serverData && serverData.links.length > 0
          ? serverData.links
          : fsMobile?.links?.map((l) => ({
              id: l.id,
              title: l.title,
              url: l.url,
              platform: l.platform,
              description: l.description || "",
              createdAt: l.createdAt || new Date().toISOString(),
            })) || [];

      const merged: MobileAppDistributionConfig = {
        ...EMPTY_MOBILE_CONFIG,
        ...(serverData || {}),
        appName: serverData?.appName || fsMobile?.appName || EMPTY_MOBILE_CONFIG.appName,
        latestVersion:
          (serverHasStore ? serverData?.latestVersion : fsMobile?.latestVersion || serverData?.latestVersion) ||
          EMPTY_MOBILE_CONFIG.latestVersion,
        releaseNotes: serverData?.releaseNotes || fsMobile?.releaseNotes || "",
        showDownloadBanner: Boolean(serverData?.showDownloadBanner || fsMobile?.showDownloadBanner),
        androidPlayUrl: serverData?.androidPlayUrl || fsMobile?.androidPlayUrl || "",
        iosAppStoreUrl: serverData?.iosAppStoreUrl || fsMobile?.iosAppStoreUrl || "",
        directApkUrl: serverData?.directApkUrl || fsMobile?.directApkUrl || "",
        links: mergedLinks,
        files: serverData?.files || [],
        updatedAt: serverData?.updatedAt || fsMobile?.updatedAt || "",
      };

      setMobileConfig(merged);

      // Auto-heal Express runtime if server lost mobile store settings during an update
      if (!serverHasStore && fsHasStore && fsMobile) {
        await adminFetch("/api/admin/mobile-app", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            appName: merged.appName,
            latestVersion: merged.latestVersion,
            releaseNotes: merged.releaseNotes,
            showDownloadBanner: merged.showDownloadBanner,
            androidPlayUrl: merged.androidPlayUrl,
            iosAppStoreUrl: merged.iosAppStoreUrl,
            directApkUrl: merged.directApkUrl,
          }),
        }).catch(() => {});
      }
    } catch {
      // handled by adminFetch
    } finally {
      setMobileLoading(false);
    }
  }, [authToken, adminFetch]);

  useEffect(() => {
    if (isAuthenticated) {
      loadAnalytics();
      loadMessages();
      loadAdSense();
      loadAdSenseVerify();
      loadMobileConfig();
    }
  }, [isAuthenticated, authReady, isFirebaseAdmin, loadAnalytics, loadMessages, loadAdSense, loadAdSenseVerify, loadMobileConfig]);

  // Smart Publisher ID input: extracts ca-pub-XXXX even from full <script>/<meta> tags & auto-enables ads on first setup
  const handlePublisherIdChange = (rawVal: string) => {
    const extracted = normalizeClientPublisherId(rawVal);
    const shouldAutoEnable = !adConfig.publisherId && Boolean(extracted) && !adConfig.adsenseEnabled;
    setAdConfig((prev) => ({
      ...prev,
      publisherId: extracted || rawVal,
      adsenseEnabled: shouldAutoEnable ? true : prev.adsenseEnabled,
    }));
  };

  // Smart Slot ID input: extracts data-ad-slot digits from pasted <ins> snippets (and Publisher ID if missing)
  const handleSlotIdChange = (
    slotKey: keyof AdSenseConfigClient["slots"],
    rawVal: string
  ) => {
    const isHtmlSnippet = rawVal.includes("<") || /data-ad-slot/i.test(rawVal);
    const extractedSlot = isHtmlSnippet ? extractAdSlotId(rawVal) : rawVal.replace(/\D/g, "").slice(0, 20);
    const extractedPub = isHtmlSnippet ? normalizeClientPublisherId(rawVal) : "";

    setAdConfig((prev) => ({
      ...prev,
      publisherId: prev.publisherId || extractedPub,
      adsenseEnabled: !prev.publisherId && extractedPub ? true : prev.adsenseEnabled,
      slots: {
        ...prev.slots,
        [slotKey]: {
          ...prev.slots[slotKey],
          slotId: extractedSlot,
        },
      },
    }));
  };

  const buildAdSenseEnvSnippet = () => {
    const cleanPub = normalizeClientPublisherId(adConfig.publisherId) || "ca-pub-XXXXXXXXXXXXXXXX";
    const lines = [
      `ADSENSE_PUBLISHER_ID=${cleanPub}`,
      `ADSENSE_ENABLED=${adConfig.adsenseEnabled ? "true" : "false"}`,
      `ADSENSE_AUTO_ADS=${adConfig.autoAdsEnabled ? "true" : "false"}`,
    ];
    if (adConfig.slots.topBanner.slotId) {
      lines.push(`ADSENSE_SLOT_TOP_BANNER=${extractAdSlotId(adConfig.slots.topBanner.slotId)}`);
    }
    if (adConfig.slots.inlineList.slotId) {
      lines.push(`ADSENSE_SLOT_INLINE_LIST=${extractAdSlotId(adConfig.slots.inlineList.slotId)}`);
    }
    if (adConfig.slots.mobileSticky.slotId) {
      lines.push(`ADSENSE_SLOT_MOBILE_STICKY=${extractAdSlotId(adConfig.slots.mobileSticky.slotId)}`);
    }
    if (adConfig.slots.sidebarRail.slotId) {
      lines.push(`ADSENSE_SLOT_SIDEBAR_RAIL=${extractAdSlotId(adConfig.slots.sidebarRail.slotId)}`);
    }
    return lines.join("\n");
  };

  // Save AdSense Settings
  const handleSaveAdSense = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingAdConfig(true);
    try {
      const normalizedPayload: AdSenseConfigClient = {
        ...adConfig,
        publisherId: normalizeClientPublisherId(adConfig.publisherId) || adConfig.publisherId.trim(),
        slots: {
          topBanner: {
            enabled: adConfig.slots.topBanner.enabled,
            slotId: extractAdSlotId(adConfig.slots.topBanner.slotId),
          },
          inlineList: {
            enabled: adConfig.slots.inlineList.enabled,
            slotId: extractAdSlotId(adConfig.slots.inlineList.slotId),
          },
          mobileSticky: {
            enabled: adConfig.slots.mobileSticky.enabled,
            slotId: extractAdSlotId(adConfig.slots.mobileSticky.slotId),
          },
          sidebarRail: {
            enabled: adConfig.slots.sidebarRail.enabled,
            slotId: extractAdSlotId(adConfig.slots.sidebarRail.slotId),
          },
        },
      };

      const res = await adminFetch("/api/admin/adsense", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(normalizedPayload),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok && json.success && json.data) {
        setAdConfig(json.data);
        saveAdSenseConfigClient(json.data);

        let cloudSaved = false;
        if (isFirebaseAdmin) {
          try {
            await saveAdSenseToFirestore(json.data);
            cloudSaved = true;
          } catch {
            toast.error("Sunucuya yazıldı ancak Firestore bulut veritabanına kaydedilemedi.");
          }
        }

        await loadAdSenseVerify();
        if (cloudSaved) {
          toast.success("AdSense Ayarları Firestore'a Kalıcı Olarak Kaydedildi!", {
            description: json.data.publisherId
              ? `${json.data.publisherId} için SSR <head>, /ads.txt ve tüm site yuvaları güncellendi.`
              : "Ayarlar sunucu ve Firestore veritabanında güncellendi.",
          });
        } else {
          toast.success("AdSense ayarları yayına alındı!", {
            description:
              "Güncellemelerde kalıcı olması için tek seferlik Firestore bağlantısını kullanabilir veya .env bloğunu kopyalayabilirsiniz.",
          });
        }
      } else {
        toast.error(json.error || "AdSense ayarları kaydedilemedi.");
      }
    } catch {
      toast.error("Sunucuya bağlanılamadı.");
    } finally {
      setSavingAdConfig(false);
    }
  };

  // Save Mobile App General & Store Config
  const handleSaveMobileConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingMobileConfig(true);
    try {
      const res = await adminFetch("/api/admin/mobile-app", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          appName: mobileConfig.appName,
          latestVersion: mobileConfig.latestVersion,
          releaseNotes: mobileConfig.releaseNotes,
          showDownloadBanner: mobileConfig.showDownloadBanner,
          androidPlayUrl: mobileConfig.androidPlayUrl,
          iosAppStoreUrl: mobileConfig.iosAppStoreUrl,
          directApkUrl: mobileConfig.directApkUrl,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok && json.success && json.data) {
        setMobileConfig((prev) => ({
          ...json.data,
          links: json.data.links?.length ? json.data.links : prev.links,
        }));
        let cloudSaved = false;
        if (isFirebaseAdmin) {
          try {
            await saveMobileSettingsToFirestore(json.data);
            cloudSaved = true;
          } catch {
            toast.error("Sunucuya yazıldı ancak bulut veritabanına (Firestore) kaydedilemedi.");
          }
        } else {
          toast.warning("Google Bulut DB bağlı değil: Ayarlar güncellemede sıfırlanabilir.");
        }
        refreshMobileDownloads();
        if (cloudSaved) {
          toast.success("Nöbetçi Eczanem Mobil bilgileri kalıcı olarak kaydedildi!", {
            description: "Ana sayfa indirme alanı ve Firestore veritabanı senkronize edildi.",
          });
        }
      } else {
        toast.error(json.error || "Mobil ayarlar kaydedilemedi.");
      }
    } catch {
      toast.error("Sunucuya bağlanılamadı.");
    } finally {
      setSavingMobileConfig(false);
    }
  };

  // Add Custom Mobile Link
  const handleAddMobileLink = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLinkTitle.trim() || !isSafeHttpUrl(newLinkUrl)) {
      toast.error("Geçerli bir başlık ve https:// veya http:// linki giriniz.");
      return;
    }
    setAddingLink(true);
    try {
      const res = await adminFetch("/api/admin/mobile-app/links", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: newLinkTitle.trim(),
          url: newLinkUrl.trim(),
          platform: newLinkPlatform,
          description: newLinkDesc.trim(),
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok && json.success && json.data) {
        setMobileConfig(json.data);
        if (isFirebaseAdmin && json.link) {
          try {
            await saveMobileLinkToFirestore(json.link);
          } catch {
            toast.error("Link eklendi ancak Firestore'a kaydedilemedi.");
          }
        } else if (!isFirebaseAdmin) {
          toast.warning("Kalıcı kayıt için Google Bulut DB bağlayın.");
        }
        refreshMobileDownloads();
        setNewLinkTitle("");
        setNewLinkUrl("");
        setNewLinkDesc("");
        toast.success("Mobil link eklendi ve ana sayfada yayınlandı!");
      } else {
        toast.error(json.error || "Link eklenemedi.");
      }
    } catch {
      toast.error("Link eklenirken bağlantı hatası oluştu.");
    } finally {
      setAddingLink(false);
    }
  };

  // Delete Custom Mobile Link
  const handleDeleteMobileLink = async (id: string) => {
    try {
      const res = await adminFetch(`/api/admin/mobile-app/links/${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      const json = await res.json().catch(() => ({}));
      let fsDeleted = false;
      if (isFirebaseAdmin) {
        try {
          await deleteMobileLinkFromFirestore(id);
          fsDeleted = true;
        } catch {
          // handled below
        }
      }
      if ((res.ok && json.success && json.data) || fsDeleted) {
        setMobileConfig((prev) => ({
          ...(json?.data || prev),
          links: prev.links.filter((item) => item.id !== id),
        }));
        refreshMobileDownloads();
        toast.info("Mobil link silindi.");
      } else {
        toast.error(json.error || "Link silinemedi.");
      }
    } catch {
      toast.error("Sunucuya bağlanılamadı.");
    }
  };

  // Upload Mobile App File (APK, AAB, IPA, ZIP, PDF, JSON, PNG, JPG, WEBP, TXT up to 50 MB)
  const handleUploadMobileFile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) {
      toast.error("Lütfen yüklemek istediğiniz dosyayı seçin.");
      return;
    }
    if (selectedFile.size > 50 * 1024 * 1024) {
      toast.error("Dosya boyutu en fazla 50 MB olabilir.");
      return;
    }
    setUploadingFile(true);
    try {
      const res = await adminFetch("/api/admin/mobile-app/upload", {
        method: "POST",
        headers: {
          "Content-Type": selectedFile.type || "application/octet-stream",
          "X-File-Name": encodeURIComponent(selectedFile.name),
          "X-File-Platform": uploadPlatform,
          "X-File-Version": uploadVersion.trim(),
          "X-File-Notes": encodeURIComponent(uploadNotes.trim()),
        },
        body: selectedFile,
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok && json.success && json.data) {
        setMobileConfig(json.data);
        if (isFirebaseAdmin && json.file) {
          await saveMobileFileMetaToFirestore(json.file).catch(() => {});
        }
        refreshMobileDownloads();
        setSelectedFile(null);
        setUploadVersion("");
        setUploadNotes("");
        if (fileInputRef.current) fileInputRef.current.value = "";
        toast.success("Dosya sunucuya yüklendi ve ana sayfada indirmeye açıldı!", {
          description: "Not: Ham dosyalar sunucu diskinde tutulur; kalıcı dağıtım için Play Store / harici HTTPS URL de ekleyin.",
        });
      } else {
        toast.error(json.error || "Dosya yüklenemedi.");
      }
    } catch {
      toast.error("Dosya yüklenirken bağlantı hatası oluştu.");
    } finally {
      setUploadingFile(false);
    }
  };

  // Delete Uploaded Mobile File
  const handleDeleteMobileFile = async (id: string) => {
    try {
      const res = await adminFetch(`/api/admin/mobile-app/files/${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      const json = await res.json().catch(() => ({}));
      if (isFirebaseAdmin) {
        await deleteMobileFileMetaFromFirestore(id).catch(() => {});
      }
      if (res.ok && json.success && json.data) {
        setMobileConfig(json.data);
        refreshMobileDownloads();
        toast.info("Dosya sunucudan silindi.");
      } else {
        toast.error(json.error || "Dosya silinemedi.");
      }
    } catch {
      toast.error("Sunucuya bağlanılamadı.");
    }
  };

  const handleCopyText = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success(`${label} kopyalandı.`);
    } catch {
      toast.error("Panoya kopyalanamadı.");
    }
  };

  // Mark message as read
  const handleMarkAsRead = async (id: string) => {
    try {
      const res = await adminFetch(`/api/contact/messages/${encodeURIComponent(id)}/read`, {
        method: "PATCH",
      });
      if (isFirebaseAdmin) {
        try {
          await updateDoc(doc(db, "contact_messages", id), { isRead: true });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `contact_messages/${id}`);
        }
      }
      if (res.ok || isFirebaseAdmin) {
        setMessages((prev) => prev.map((m) => (m.id === id ? { ...m, isRead: true } : m)));
        toast.success("Mesaj okundu olarak işaretlendi.");
      }
    } catch {
      toast.error("İşlem tamamlanamadı.");
    }
  };

  // Delete message
  const handleDeleteMessage = async (id: string) => {
    try {
      const res = await adminFetch(`/api/contact/messages/${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      if (isFirebaseAdmin) {
        try {
          await deleteDoc(doc(db, "contact_messages", id));
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, `contact_messages/${id}`);
        }
      }
      if (res.ok || isFirebaseAdmin) {
        setMessages((prev) => prev.filter((m) => m.id !== id));
        toast.info("Mesaj silindi.");
      }
    } catch {
      toast.error("Mesaj silinemedi.");
    }
  };

  // Change Password (server-enforced scrypt + rotates Bearer token)
  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPw.length < 8) {
      toast.error("Yeni şifre en az 8 karakter olmalıdır.");
      return;
    }
    if (newPw !== confirmPw) {
      toast.error("Yeni şifreler eşleşmiyor.");
      return;
    }
    setChangingPw(true);
    try {
      const res = await adminFetch("/api/admin/auth/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword: currentPw, newPassword: newPw }),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok && json.success) {
        if (json.token) {
          setAuthToken(json.token);
        }
        toast.success(json.message || "Yönetici şifresi güvenli şekilde güncellendi!");
        setCurrentPw("");
        setNewPw("");
        setConfirmPw("");
      } else {
        toast.error(json.error || "Şifre güncellenemedi.");
      }
    } catch {
      toast.error("Sunucuya bağlanılamadı.");
    } finally {
      setChangingPw(false);
    }
  };

  // Ping Bing, Yandex & IndexNow Global
  const handleSendIndexNow = async () => {
    setIndexNowSending(true);
    try {
      const res = await adminFetch("/api/admin/seo/indexnow", {
        method: "POST",
      });
      const json = await res.json().catch(() => ({}));
      const count = Number(json.submittedUrls ?? json.submitted ?? 0);
      setLastIndexNowInfo({
        ok: Boolean(json.ok || json.success),
        submittedUrls: count,
        status: json.status,
        message: json.message || json.error,
        engines: Array.isArray(json.engines) ? json.engines : undefined,
        at: new Date().toLocaleTimeString("tr-TR"),
      });
      if (res.ok && (json.success || json.ok)) {
        toast.success("Bing & Yandex IndexNow bildirimi tamamlandı!", {
          description: `${count} URL anlık tarama kuyruğuna iletildi (HTTP ${json.status || 200}).`,
        });
      } else {
        toast.warning(json.message || json.error || "IndexNow yanıtını kontrol ediniz.");
      }
    } catch (err: any) {
      toast.error(err?.message || "IndexNow isteği gönderilemedi.");
    } finally {
      setIndexNowSending(false);
    }
  };

  const formatDuration = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const remainder = secs % 60;
    if (mins === 0) return `${remainder} sn`;
    return `${mins} dk ${remainder} sn`;
  };

  const unreadCount = messages.filter((m) => !m.isRead).length;

  // 1. GİRİŞ EKRANI (Kalıcı Google Yönetici Girişi + Opsiyonel Yerel Şifre)
  if (!isAuthenticated) {
    const isSetupMode = authStatus?.mode === "setup_required";
    const checkingSession = statusLoading || firebaseAuthLoading || (!authReady && Boolean(fbUser));

    return (
      <main className="py-16 sm:py-24">
        <div className="container max-w-md mx-auto px-4">
          <div className="bg-white rounded-3xl border-2 border-slate-300 p-8 shadow-2xl text-center">
            <div className="w-14 h-14 rounded-2xl bg-slate-900 text-white flex items-center justify-center mx-auto mb-4 shadow-md">
              <Shield size={28} className="text-emerald-400" />
            </div>
            <h1 className="text-2xl font-black text-slate-900 mb-1">Yönetici Paneli</h1>
            <p className="text-xs text-slate-500 mb-6">
              Google hesabınızla giriş yaptığınızda yönetici yetkiniz, AdSense ayarlarınız ve mobil linkleriniz güncellemelerde sıfırlanmaz; kalıcı veritabanında korunur.
            </p>

            {checkingSession ? (
              <div className="py-8 text-xs font-bold text-slate-600 flex flex-col items-center justify-center gap-2.5">
                <RefreshCw size={20} className="animate-spin text-emerald-600" />
                <span>Kalıcı yönetici oturumu doğrulanıyor...</span>
              </div>
            ) : (
              <div className="space-y-4 text-left">
                <button
                  type="button"
                  onClick={handleGoogleAdminLogin}
                  disabled={firebaseAuthLoading}
                  className="w-full h-12 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white font-black text-sm rounded-xl flex items-center justify-center gap-2 shadow-md cursor-pointer transition-all"
                >
                  <Database size={17} />
                  <span>Google ile Kalıcı Yönetici Girişi</span>
                </button>
                <p className="text-[11px] text-center text-slate-500">
                  Yetkili hesap: <strong className="text-slate-700">{BOOTSTRAPPED_ADMIN_EMAIL}</strong>
                </p>

                {loginError && (
                  <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-bold flex items-center gap-2">
                    <AlertCircle size={14} className="shrink-0" />
                    <span>{loginError}</span>
                  </div>
                )}

                <details className="pt-3 border-t border-slate-200" open={Boolean(passwordInput)}>
                  <summary className="text-xs font-bold text-slate-500 hover:text-slate-800 cursor-pointer select-none text-center">
                    {isSetupMode
                      ? "Alternatif: Yerel Sunucu Şifresi Belirle"
                      : "Alternatif: Yerel Sunucu Şifresi ile Giriş"}
                  </summary>

                  <div className="pt-4">
                    {isSetupMode ? (
                      <form onSubmit={handleInitialSetup} className="space-y-3 text-left">
                        <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-xl p-2.5">
                          Not: Yerel şifre yalnızca çalışan sunucu örneği için geçerlidir. Kalıcı giriş ve ayar senkronizasyonu için yukarıdaki <strong>Google ile Kalıcı Giriş</strong> butonunu kullanın.
                        </p>
                        <div>
                          <label className="block text-xs font-black uppercase text-slate-700 mb-1">
                            Yeni Yerel Şifre (En az 8 karakter)
                          </label>
                          <div className="relative">
                            <Lock size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                            <input
                              type="password"
                              required
                              minLength={8}
                              value={passwordInput}
                              onChange={(e) => setPasswordInput(e.target.value)}
                              placeholder="Güçlü bir şifre belirleyin..."
                              className="w-full pl-10 pr-4 py-2.5 text-sm font-bold border border-slate-300 rounded-xl focus:outline-none focus:border-emerald-600 bg-slate-50 focus:bg-white"
                            />
                          </div>
                        </div>

                        <div>
                          <label className="block text-xs font-black uppercase text-slate-700 mb-1">
                            Şifreyi Onayla
                          </label>
                          <div className="relative">
                            <KeyRound size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                            <input
                              type="password"
                              required
                              minLength={8}
                              value={setupConfirmInput}
                              onChange={(e) => setSetupConfirmInput(e.target.value)}
                              placeholder="Şifreyi tekrar giriniz..."
                              className="w-full pl-10 pr-4 py-2.5 text-sm font-bold border border-slate-300 rounded-xl focus:outline-none focus:border-emerald-600 bg-slate-50 focus:bg-white"
                            />
                          </div>
                        </div>

                        <button
                          type="submit"
                          disabled={authSubmitting}
                          className="w-full h-11 bg-slate-900 hover:bg-black disabled:opacity-60 text-white font-black text-xs rounded-xl flex items-center justify-center gap-2 cursor-pointer"
                        >
                          <ShieldCheck size={15} />
                          <span>{authSubmitting ? "Oluşturuluyor..." : "Yerel Şifreyi Oluştur ve Giriş Yap"}</span>
                        </button>
                      </form>
                    ) : (
                      <form onSubmit={handleLogin} className="space-y-3 text-left">
                        <div>
                          <label className="block text-xs font-black uppercase text-slate-700 mb-1">
                            Yerel Yönetici Şifresi
                          </label>
                          <div className="relative">
                            <Lock size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                            <input
                              type="password"
                              required
                              value={passwordInput}
                              onChange={(e) => setPasswordInput(e.target.value)}
                              placeholder="Şifrenizi giriniz..."
                              className="w-full pl-10 pr-4 py-2.5 text-sm font-bold border border-slate-300 rounded-xl focus:outline-none focus:border-red-600 bg-slate-50 focus:bg-white"
                            />
                          </div>
                        </div>

                        <button
                          type="submit"
                          disabled={authSubmitting}
                          className="w-full h-11 bg-slate-900 hover:bg-black disabled:opacity-60 text-white font-black text-xs rounded-xl flex items-center justify-center gap-2 cursor-pointer"
                        >
                          <KeyRound size={15} />
                          <span>{authSubmitting ? "Doğrulanıyor..." : "Şifre ile Giriş Yap"}</span>
                        </button>
                      </form>
                    )}
                  </div>
                </details>
              </div>
            )}
          </div>
        </div>
      </main>
    );
  }

  // 2. YÖNETİCİ PANELİ ANA EKRANI
  return (
    <main className="pb-16 bg-slate-50/70 min-h-screen">
      {/* Üst Bar */}
      <div className="bg-slate-900 text-white border-b border-slate-800">
        <div className="container max-w-7xl mx-auto px-4 py-3.5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-red-600 text-white flex items-center justify-center font-bold shadow-xs">
              <Shield size={20} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base sm:text-lg font-black text-white">Yönetici Paneli</h1>
                <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 text-[10px] font-bold">
                  Şifreli Oturum
                </span>
              </div>
              <p className="text-[11px] text-slate-400">
                Gizli URL: {authStatus?.secretRoute || "/yonetim-kapisi-2026"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {isFirebaseAdmin ? (
              <div className="px-3 py-1.5 rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 text-xs font-bold flex items-center gap-1.5">
                <Database size={14} className="text-emerald-400" />
                <span className="hidden md:inline">Kalıcı Bulut DB Bağlı ({fbUser?.email})</span>
                <span className="md:hidden">Bulut DB Aktif</span>
                <button
                  type="button"
                  onClick={() => void signOutGoogle()}
                  className="ml-1 underline text-[11px] text-emerald-300 hover:text-white cursor-pointer"
                >
                  Ayır
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={handleGoogleAdminLogin}
                disabled={firebaseAuthLoading}
                className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-60 text-slate-950 text-xs font-black flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Database size={14} />
                <span>Bulut DB Bağla (Kalıcı Kayıt)</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                loadAnalytics();
                loadMessages();
                loadAdSense();
                loadAdSenseVerify();
                loadMobileConfig();
                toast.success("Veriler yenilendi.");
              }}
              className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <RefreshCw size={14} />
              <span className="hidden sm:inline">Yenile</span>
            </button>

            <button
              type="button"
              onClick={handleLogout}
              className="px-3 py-1.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-black flex items-center gap-1.5 transition-colors shadow-2xs cursor-pointer"
            >
              <LogOut size={14} />
              <span>Çıkış Yap</span>
            </button>
          </div>
        </div>
      </div>

      <div className="container max-w-7xl mx-auto px-4 py-6">
        {/* Sekmeler */}
        <div className="flex flex-wrap items-center gap-2 mb-6">
          <button
            type="button"
            onClick={() => setActiveTab("analytics")}
            className={`px-4 py-2.5 rounded-xl font-black text-xs sm:text-sm flex items-center gap-2 transition-all cursor-pointer ${
              activeTab === "analytics"
                ? "bg-slate-900 text-white shadow-xs"
                : "bg-white text-slate-700 border border-slate-200 hover:bg-slate-100"
            }`}
          >
            <TrendingUp size={16} />
            <span>İstatistikler &amp; SEO</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("mobile")}
            className={`px-4 py-2.5 rounded-xl font-black text-xs sm:text-sm flex items-center gap-2 transition-all cursor-pointer ${
              activeTab === "mobile"
                ? "bg-slate-900 text-white shadow-xs"
                : "bg-white text-slate-700 border border-slate-200 hover:bg-slate-100"
            }`}
          >
            <Smartphone size={16} />
            <span>Nöbetçi Eczanem Mobil</span>
            {(mobileConfig.links.length + mobileConfig.files.length) > 0 && (
              <span className="px-1.5 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-black">
                {mobileConfig.links.length + mobileConfig.files.length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("messages")}
            className={`px-4 py-2.5 rounded-xl font-black text-xs sm:text-sm flex items-center gap-2 transition-all cursor-pointer relative ${
              activeTab === "messages"
                ? "bg-slate-900 text-white shadow-xs"
                : "bg-white text-slate-700 border border-slate-200 hover:bg-slate-100"
            }`}
          >
            <Mail size={16} />
            <span>Gelen Mesajlar</span>
            {unreadCount > 0 && (
              <span className="w-5 h-5 rounded-full bg-red-600 text-white text-[11px] font-black flex items-center justify-center">
                {unreadCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("adsense")}
            className={`px-4 py-2.5 rounded-xl font-black text-xs sm:text-sm flex items-center gap-2 transition-all cursor-pointer ${
              activeTab === "adsense"
                ? "bg-slate-900 text-white shadow-xs"
                : "bg-white text-slate-700 border border-slate-200 hover:bg-slate-100"
            }`}
          >
            <Sparkles size={16} />
            <span>Google AdSense &amp; Reklam</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("settings")}
            className={`px-4 py-2.5 rounded-xl font-black text-xs sm:text-sm flex items-center gap-2 transition-all cursor-pointer ${
              activeTab === "settings"
                ? "bg-slate-900 text-white shadow-xs"
                : "bg-white text-slate-700 border border-slate-200 hover:bg-slate-100"
            }`}
          >
            <KeyRound size={16} />
            <span>Şifre &amp; Güvenlik</span>
          </button>
        </div>

        {/* 1. SEKME: KULLANICI İSTATİSTİKLERİ & SEO INDEXNOW */}
        {activeTab === "analytics" && (
          <div className="space-y-6">
            {/* Bing, Yandex & IndexNow Anlık İndeksleme */}
            <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 text-white border border-slate-700 shadow-sm space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-400/30 text-emerald-400 flex items-center justify-center shrink-0">
                    <Globe2 size={20} />
                  </div>
                  <div>
                    <h2 className="text-sm sm:text-base font-black text-white">
                      Bing &amp; Yandex IndexNow Anlık İndeksleme
                    </h2>
                    <p className="text-xs text-slate-300 mt-0.5">
                      81 il, turistik ilçeler (Antalya Kepez dahil) ve tüm 15 turistik dil sayfasını (TR/EN/DE/RU/AR/FR/FA/NL/PL/UK/RO/IT/ES/ZH/KA) tek tıkla Bing, Yandex ve IndexNow botlarına bildirin.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleSendIndexNow}
                  disabled={indexNowSending}
                  className="shrink-0 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white font-black text-xs sm:text-sm flex items-center justify-center gap-2 shadow-sm cursor-pointer transition-all"
                >
                  {indexNowSending ? <RefreshCw size={15} className="animate-spin" /> : <Send size={15} />}
                  <span>{indexNowSending ? "Gönderiliyor..." : "Bing & Yandex IndexNow Bildir"}</span>
                </button>
              </div>

              {lastIndexNowInfo && (
                <div
                  className={`p-3 rounded-xl border text-xs space-y-2 ${
                    lastIndexNowInfo.ok
                      ? "bg-emerald-950/60 border-emerald-500/40 text-emerald-200"
                      : "bg-red-950/60 border-red-500/40 text-red-200"
                  }`}
                >
                  <div className="font-bold">
                    Son Bildirim ({lastIndexNowInfo.at}): {lastIndexNowInfo.submittedUrls ?? 0} URL gönderildi · Durum: HTTP{" "}
                    {lastIndexNowInfo.status ?? 0}
                  </div>
                  {lastIndexNowInfo.message && <div className="text-[11px] opacity-90">{lastIndexNowInfo.message}</div>}
                  {lastIndexNowInfo.engines && lastIndexNowInfo.engines.length > 0 && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {lastIndexNowInfo.engines.map((eng) => (
                        <span
                          key={eng.engine}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-black border ${
                            eng.ok
                              ? "bg-emerald-500/20 border-emerald-400/40 text-emerald-300"
                              : "bg-red-500/20 border-red-400/40 text-red-300"
                          }`}
                        >
                          {eng.engine}: HTTP {eng.status} {eng.ok ? "✓" : "✕"}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {analyticsLoading && !analytics ? (
              <div className="p-10 text-center text-sm font-bold text-slate-500">İstatistikler yükleniyor...</div>
            ) : (
              <>
                {/* 4'lü Özet Kartları */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-xs">
                    <div className="flex items-center justify-between text-slate-500 mb-2">
                      <span className="text-xs font-black uppercase tracking-wider">Bugünkü Ziyaretçi</span>
                      <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
                        <Users size={18} />
                      </div>
                    </div>
                    <div className="text-2xl sm:text-3xl font-black text-slate-900">
                      {analytics?.todayVisitors ?? 0}
                    </div>
                    <p className="text-[11px] text-emerald-600 font-bold mt-1">
                      Toplam {analytics?.totalVisitors ?? 0} tekil oturum
                    </p>
                  </div>

                  <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-xs">
                    <div className="flex items-center justify-between text-slate-500 mb-2">
                      <span className="text-xs font-black uppercase tracking-wider">Aylık Toplam Ziyaret</span>
                      <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
                        <Calendar size={18} />
                      </div>
                    </div>
                    <div className="text-2xl sm:text-3xl font-black text-slate-900">
                      {(analytics?.thisMonthVisitors ?? 0).toLocaleString("tr-TR")}
                    </div>
                    <p className="text-[11px] text-slate-500 font-medium mt-1">
                      {isFirebaseAdmin ? "Bulut DB senkronize" : "Bu ay toplam tekil kullanıcı"}
                    </p>
                  </div>

                  <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-xs">
                    <div className="flex items-center justify-between text-slate-500 mb-2">
                      <span className="text-xs font-black uppercase tracking-wider">Ortalama Ziyaret Süresi</span>
                      <div className="w-8 h-8 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center">
                        <Clock size={18} />
                      </div>
                    </div>
                    <div className="text-2xl sm:text-3xl font-black text-purple-900">
                      {analytics ? formatDuration(analytics.avgDurationSeconds) : "0 sn"}
                    </div>
                    <p className="text-[11px] text-purple-700 font-medium mt-1">Sayfada geçirilen aktif süre</p>
                  </div>

                  <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-xs">
                    <div className="flex items-center justify-between text-slate-500 mb-2">
                      <span className="text-xs font-black uppercase tracking-wider">Mobil Kullanım Oranı</span>
                      <div className="w-8 h-8 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center">
                        <Smartphone size={18} />
                      </div>
                    </div>
                    <div className="text-2xl sm:text-3xl font-black text-rose-900">
                      %
                      {(() => {
                        const d = analytics?.devices;
                        const total = d ? d.mobile + d.desktop + d.tablet : 0;
                        return total > 0 ? Math.round((d!.mobile / total) * 100) : 0;
                      })()}
                    </div>
                    <p className="text-[11px] text-rose-700 font-medium mt-1">Gerçek cihaz oranı</p>
                  </div>
                </div>

                {/* Görsel Analiz Grafikleri (Recharts) */}
                {(() => {
                  const trendData = (analytics?.dailyTrend || []).map((pt) => ({
                    ...pt,
                    label: pt.date.slice(5).split("-").reverse().join("/"),
                  }));
                  const cityData = Object.entries(analytics?.cities || {})
                    .sort((a, b) => b[1] - a[1])
                    .slice(0, 8)
                    .map(([name, count]) => ({ name, count }));
                  const pageData = Object.entries(analytics?.pageviews || {})
                    .sort((a, b) => b[1] - a[1])
                    .slice(0, 6)
                    .map(([page, count]) => ({
                      page: page.length > 22 ? page.slice(0, 22) + "…" : page,
                      fullPage: page,
                      count,
                    }));
                  const dev = analytics?.devices || { mobile: 0, desktop: 0, tablet: 0 };
                  const deviceData = [
                    { name: "Mobil", value: dev.mobile, color: "#dc2626" },
                    { name: "Masaüstü", value: dev.desktop, color: "#2563eb" },
                    { name: "Tablet", value: dev.tablet, color: "#7c3aed" },
                  ].filter((d) => d.value > 0);

                  return (
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                      {/* Grafik 1: Günlük Ziyaretçi & Sayfa Görüntüleme */}
                      <div className="p-5 sm:p-6 rounded-2xl bg-white border border-slate-200 shadow-xs">
                        <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100">
                          <div className="flex items-center gap-2">
                            <TrendingUp className="text-emerald-600" size={18} />
                            <h3 className="font-black text-slate-900 text-sm sm:text-base">
                              Günlük Ziyaretçi &amp; Sayfa Görüntüleme Grafiği
                            </h3>
                          </div>
                          <span className="text-xs text-slate-400 font-bold">Son 7 Gün</span>
                        </div>
                        <div className="h-64 w-full">
                          <ResponsiveContainer width="100%" height="100%">
                            <AreaChart data={trendData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                              <defs>
                                <linearGradient id="gradVisitors" x1="0" y1="0" x2="0" y2="1">
                                  <stop offset="5%" stopColor="#dc2626" stopOpacity={0.3} />
                                  <stop offset="95%" stopColor="#dc2626" stopOpacity={0.02} />
                                </linearGradient>
                                <linearGradient id="gradPageviews" x1="0" y1="0" x2="0" y2="1">
                                  <stop offset="5%" stopColor="#2563eb" stopOpacity={0.28} />
                                  <stop offset="95%" stopColor="#2563eb" stopOpacity={0.02} />
                                </linearGradient>
                              </defs>
                              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                              <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#475569" }} />
                              <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#475569" }} />
                              <Tooltip
                                contentStyle={{
                                  borderRadius: "12px",
                                  border: "1px solid #cbd5e1",
                                  fontSize: "12px",
                                }}
                              />
                              <Legend wrapperStyle={{ fontSize: "12px" }} />
                              <Area
                                type="monotone"
                                dataKey="visitors"
                                name="Tekil Ziyaretçi"
                                stroke="#dc2626"
                                strokeWidth={2.5}
                                fillOpacity={1}
                                fill="url(#gradVisitors)"
                              />
                              <Area
                                type="monotone"
                                dataKey="pageviews"
                                name="Sayfa Görüntüleme"
                                stroke="#2563eb"
                                strokeWidth={2}
                                fillOpacity={1}
                                fill="url(#gradPageviews)"
                              />
                            </AreaChart>
                          </ResponsiveContainer>
                        </div>
                      </div>

                      {/* Grafik 2: Konum / Şehir Yoğunluğu */}
                      <div className="p-5 sm:p-6 rounded-2xl bg-white border border-slate-200 shadow-xs">
                        <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100">
                          <div className="flex items-center gap-2">
                            <MapPin className="text-red-600" size={18} />
                            <h3 className="font-black text-slate-900 text-sm sm:text-base">
                              Konum &amp; Şehir Bazlı Ziyaret Grafiği
                            </h3>
                          </div>
                          <span className="text-xs text-slate-400 font-bold">İlk 8 Şehir</span>
                        </div>
                        {cityData.length > 0 ? (
                          <div className="h-64 w-full">
                            <ResponsiveContainer width="100%" height="100%">
                              <BarChart data={cityData} layout="vertical" margin={{ top: 4, right: 20, left: 10, bottom: 4 }}>
                                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                                <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: "#475569" }} />
                                <YAxis
                                  dataKey="name"
                                  type="category"
                                  width={95}
                                  tick={{ fontSize: 11, fontWeight: 700, fill: "#1e293b" }}
                                />
                                <Tooltip
                                  contentStyle={{
                                    borderRadius: "12px",
                                    border: "1px solid #cbd5e1",
                                    fontSize: "12px",
                                  }}
                                />
                                <Bar dataKey="count" name="Oturum" fill="#dc2626" radius={[0, 6, 6, 0]} />
                              </BarChart>
                            </ResponsiveContainer>
                          </div>
                        ) : (
                          <div className="h-64 flex items-center justify-center text-xs text-slate-400">
                            Henüz konum kaydı bulunmuyor.
                          </div>
                        )}
                      </div>

                      {/* Grafik 3: Cihaz Dağılımı */}
                      <div className="p-5 sm:p-6 rounded-2xl bg-white border border-slate-200 shadow-xs">
                        <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100">
                          <div className="flex items-center gap-2">
                            <Smartphone className="text-rose-600" size={18} />
                            <h3 className="font-black text-slate-900 text-sm sm:text-base">
                              Cihaz Dağılımı (Mobil / Masaüstü)
                            </h3>
                          </div>
                          <span className="text-xs text-slate-400 font-bold">Gerçek Kullanıcılar</span>
                        </div>
                        {deviceData.length > 0 ? (
                          <div className="h-60 w-full">
                            <ResponsiveContainer width="100%" height="100%">
                              <PieChart>
                                <Pie
                                  data={deviceData}
                                  dataKey="value"
                                  nameKey="name"
                                  cx="50%"
                                  cy="50%"
                                  innerRadius={52}
                                  outerRadius={82}
                                  paddingAngle={4}
                                >
                                  {deviceData.map((entry) => (
                                    <Cell key={entry.name} fill={entry.color} />
                                  ))}
                                </Pie>
                                <Tooltip />
                                <Legend wrapperStyle={{ fontSize: "12px" }} />
                              </PieChart>
                            </ResponsiveContainer>
                          </div>
                        ) : (
                          <div className="h-60 flex items-center justify-center text-xs text-slate-400">
                            Henüz cihaz verisi bulunmuyor.
                          </div>
                        )}
                      </div>

                      {/* Grafik 4: En Çok Ziyaret Edilen Sayfalar */}
                      <div className="p-5 sm:p-6 rounded-2xl bg-white border border-slate-200 shadow-xs">
                        <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100">
                          <div className="flex items-center gap-2">
                            <BarChart3 className="text-blue-600" size={18} />
                            <h3 className="font-black text-slate-900 text-sm sm:text-base">
                              En Çok Girilen Sayfalar
                            </h3>
                          </div>
                          <span className="text-xs text-slate-400 font-bold">Sayfa Hitleri</span>
                        </div>
                        {pageData.length > 0 ? (
                          <div className="h-60 w-full">
                            <ResponsiveContainer width="100%" height="100%">
                              <BarChart data={pageData} margin={{ top: 8, right: 10, left: -20, bottom: 20 }}>
                                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                                <XAxis
                                  dataKey="page"
                                  tick={{ fontSize: 10, fill: "#334155" }}
                                  angle={-15}
                                  textAnchor="end"
                                />
                                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#475569" }} />
                                <Tooltip
                                  contentStyle={{
                                    borderRadius: "12px",
                                    border: "1px solid #cbd5e1",
                                    fontSize: "12px",
                                  }}
                                />
                                <Bar dataKey="count" name="Görüntüleme" fill="#2563eb" radius={[6, 6, 0, 0]} />
                              </BarChart>
                            </ResponsiveContainer>
                          </div>
                        ) : (
                          <div className="h-60 flex items-center justify-center text-xs text-slate-400">
                            Henüz sayfa görüntüleme verisi yok.
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })()}

                {/* Son Ziyaretçi Oturumları & Log Kayıtları */}
                <div className="rounded-2xl bg-white border border-slate-200 shadow-xs overflow-hidden">
                  <div className="p-5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="font-black text-slate-900 text-base">Son Kullanıcı Oturumları &amp; Konum Logları</h3>
                      <p className="text-xs text-slate-500">
                        Kalıcı veritabanında saklanan gerçek ziyaretçi logları (şehir, sayfa, geçirilen süre, cihaz)
                      </p>
                    </div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <input
                        type="search"
                        value={sessionFilter}
                        onChange={(e) => setSessionFilter(e.target.value)}
                        placeholder="Şehir veya sayfa filtrele..."
                        className="px-3 py-1.5 text-xs font-semibold border border-slate-300 rounded-lg focus:outline-none focus:border-slate-700"
                      />
                      <span className="text-xs font-bold px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700">
                        {isFirebaseAdmin ? "Firestore Kalıcı Kayıt" : "Canlı Oturum"}
                      </span>
                      <button
                        type="button"
                        onClick={handleClearAnalytics}
                        className="text-xs font-bold px-2.5 py-1 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 cursor-pointer transition-colors"
                      >
                        Kayıtları Sıfırla
                      </button>
                    </div>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-extrabold uppercase text-[11px]">
                        <tr>
                          <th className="py-3 px-4">Tarih / Saat</th>
                          <th className="py-3 px-4">Şehir / Konum</th>
                          <th className="py-3 px-4">Sayfa</th>
                          <th className="py-3 px-4">Süre</th>
                          <th className="py-3 px-4">Cihaz / Tarayıcı</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {(() => {
                          const qFilter = sessionFilter.trim().toLocaleLowerCase("tr-TR");
                          const filtered = (analytics?.recentSessions || []).filter((s) => {
                            if (!qFilter) return true;
                            return (
                              (s.city || "").toLocaleLowerCase("tr-TR").includes(qFilter) ||
                              (s.district || "").toLocaleLowerCase("tr-TR").includes(qFilter) ||
                              (s.page || "").toLocaleLowerCase("tr-TR").includes(qFilter)
                            );
                          });
                          if (filtered.length === 0) {
                            return (
                              <tr>
                                <td colSpan={5} className="py-8 text-center text-slate-400">
                                  Eşleşen oturum kaydı bulunmuyor.
                                </td>
                              </tr>
                            );
                          }
                          return filtered.map((session, idx) => (
                            <tr key={`${session.sessionId}-${idx}`} className="hover:bg-slate-50/80">
                              <td className="py-2.5 px-4 font-mono text-slate-600 whitespace-nowrap">
                                {new Date(session.timestamp).toLocaleString("tr-TR", {
                                  day: "2-digit",
                                  month: "2-digit",
                                  hour: "2-digit",
                                  minute: "2-digit",
                                })}
                              </td>
                              <td className="py-2.5 px-4 font-bold text-slate-900">
                                {session.city || "Konum Belirtilmedi"}{" "}
                                {session.district ? `(${session.district})` : ""}
                              </td>
                              <td className="py-2.5 px-4 font-mono font-semibold text-slate-700">
                                <span className="px-2 py-0.5 rounded bg-slate-100 border border-slate-200">
                                  {session.page}
                                </span>
                              </td>
                              <td className="py-2.5 px-4 font-extrabold text-purple-800 whitespace-nowrap">
                                {formatDuration(session.durationSeconds || 0)}
                              </td>
                              <td className="py-2.5 px-4 text-slate-600 whitespace-nowrap">
                                <span className="inline-flex items-center gap-1">
                                  {session.deviceType === "mobile" ? <Smartphone size={13} /> : <Monitor size={13} />}
                                  <span>
                                    {session.browser || "Tarayıcı"} / {session.os || "OS"}
                                  </span>
                                </span>
                              </td>
                            </tr>
                          ));
                        })()}
                      </tbody>
                    </table>
                  </div>
                </div>
              </>
            )}
          </div>
        )}

        {/* 2. SEKME: NÖBETÇİ ECZANEM MOBİL (LİNK & DOSYA YÖNETİMİ) */}
        {activeTab === "mobile" && (
          <div className="space-y-6">
            {/* Üst Bilgi Bandı */}
            <div className="p-5 rounded-2xl bg-gradient-to-r from-red-700 via-red-600 to-rose-700 text-white shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="w-11 h-11 rounded-2xl bg-white/15 border border-white/25 flex items-center justify-center shrink-0">
                  <Smartphone size={22} />
                </div>
                <div>
                  <h2 className="text-base sm:text-lg font-black">Nöbetçi Eczanem Mobil · Link &amp; Dosya Merkezi</h2>
                  <p className="text-xs text-red-100 mt-0.5">
                    Mağaza linklerini, özel mobil bağlantıları ve APK / AAB / IPA / doküman dosyalarını buradan yönetin. Yapılan her değişiklik mobil uygulamaya otomatik senkronize edilir.
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0 flex-wrap">
                <Link
                  href="/"
                  className="px-3.5 py-2 rounded-xl bg-white text-red-700 hover:bg-red-50 text-xs font-black flex items-center gap-1.5 transition-colors shadow-xs"
                >
                  <ExternalLink size={14} />
                  <span>Ana Sayfada Gör</span>
                </Link>
                <button
                  type="button"
                  onClick={() =>
                    handleCopyText(`${window.location.origin}/api/mobile/v1/downloads`, "Mobil API bağlantısı")
                  }
                  className="px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 border border-white/30 text-white text-xs font-black flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <Copy size={14} />
                  <span>API Linkini Kopyala</span>
                </button>
              </div>
            </div>

            {!isFirebaseAdmin && (
              <div className="p-4 rounded-2xl bg-amber-50 border border-amber-300 flex flex-wrap items-center justify-between gap-3">
                <div className="text-xs text-amber-950 font-medium">
                  <strong>Kalıcı Bulut DB Bağlı Değil:</strong> Mağaza bağlantıları ve özel mobil linklerin proje güncellemelerinde sıfırlanmaması için Google hesabınızı bağlayın.
                </div>
                <button
                  type="button"
                  onClick={handleGoogleAdminLogin}
                  className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black flex items-center gap-1.5 cursor-pointer shrink-0"
                >
                  <Database size={14} />
                  <span>Kalıcı Kayıt İçin Google DB Bağla</span>
                </button>
              </div>
            )}

            {mobileLoading && !mobileConfig.updatedAt ? (
              <div className="p-10 text-center text-sm font-bold text-slate-500">Mobil ayarlar yükleniyor...</div>
            ) : (
              <>
                {/* 1. Mağaza Linkleri & Sürüm Bilgisi */}
                <form
                  onSubmit={handleSaveMobileConfig}
                  className="p-6 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
                    <div>
                      <h3 className="font-black text-slate-900 text-base">Mağaza Bağlantıları ve Sürüm Bilgisi</h3>
                      <p className="text-xs text-slate-500">
                        Google Play, App Store ve doğrudan APK indirme adreslerini tanımlayın.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setMobileConfig((prev) => ({
                          ...prev,
                          showDownloadBanner: !prev.showDownloadBanner,
                        }))
                      }
                      className={`px-3 py-1.5 rounded-xl font-black text-xs transition-colors cursor-pointer ${
                        mobileConfig.showDownloadBanner
                          ? "bg-emerald-600 text-white"
                          : "bg-slate-200 text-slate-700"
                      }`}
                    >
                      İndirme Bandı: {mobileConfig.showDownloadBanner ? "AKTİF" : "KAPALI"}
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-black uppercase text-slate-700 mb-1">Uygulama Adı</label>
                      <input
                        type="text"
                        value={mobileConfig.appName}
                        onChange={(e) => setMobileConfig({ ...mobileConfig, appName: e.target.value })}
                        placeholder="Nöbetçi Eczanem Mobil"
                        className="w-full px-3.5 py-2.5 text-sm font-bold border border-slate-300 rounded-xl focus:border-red-600 outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-black uppercase text-slate-700 mb-1">Güncel Sürüm</label>
                      <input
                        type="text"
                        value={mobileConfig.latestVersion}
                        onChange={(e) => setMobileConfig({ ...mobileConfig, latestVersion: e.target.value })}
                        placeholder="1.0.0"
                        className="w-full px-3.5 py-2.5 text-sm font-mono font-bold border border-slate-300 rounded-xl focus:border-red-600 outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-black uppercase text-slate-700 mb-1">
                        Google Play Store Linki (Android)
                      </label>
                      <input
                        type="url"
                        value={mobileConfig.androidPlayUrl}
                        onChange={(e) => setMobileConfig({ ...mobileConfig, androidPlayUrl: e.target.value })}
                        placeholder="https://play.google.com/store/apps/details?id=..."
                        className="w-full px-3.5 py-2.5 text-xs font-mono font-bold border border-slate-300 rounded-xl focus:border-red-600 outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-black uppercase text-slate-700 mb-1">
                        Apple App Store Linki (iOS)
                      </label>
                      <input
                        type="url"
                        value={mobileConfig.iosAppStoreUrl}
                        onChange={(e) => setMobileConfig({ ...mobileConfig, iosAppStoreUrl: e.target.value })}
                        placeholder="https://apps.apple.com/app/..."
                        className="w-full px-3.5 py-2.5 text-xs font-mono font-bold border border-slate-300 rounded-xl focus:border-red-600 outline-none"
                      />
                    </div>
                    <div className="md:col-span-2">
                      <label className="block text-xs font-black uppercase text-slate-700 mb-1">
                        Doğrudan APK / İndirme Bağlantısı (Opsiyonel Harici URL)
                      </label>
                      <input
                        type="url"
                        value={mobileConfig.directApkUrl}
                        onChange={(e) => setMobileConfig({ ...mobileConfig, directApkUrl: e.target.value })}
                        placeholder="https://..."
                        className="w-full px-3.5 py-2.5 text-xs font-mono font-bold border border-slate-300 rounded-xl focus:border-red-600 outline-none"
                      />
                    </div>
                    <div className="md:col-span-2">
                      <label className="block text-xs font-black uppercase text-slate-700 mb-1">Sürüm Notları</label>
                      <textarea
                        rows={3}
                        value={mobileConfig.releaseNotes}
                        onChange={(e) => setMobileConfig({ ...mobileConfig, releaseNotes: e.target.value })}
                        placeholder="Bu sürümdeki yenilikler ve düzeltmeler..."
                        className="w-full px-3.5 py-2.5 text-xs font-medium border border-slate-300 rounded-xl focus:border-red-600 outline-none"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={savingMobileConfig}
                    className="px-6 h-11 bg-slate-900 hover:bg-black disabled:opacity-60 text-white font-black text-xs sm:text-sm rounded-xl flex items-center gap-2 cursor-pointer transition-all"
                  >
                    <Save size={15} />
                    <span>{savingMobileConfig ? "Kaydediliyor..." : "Mağaza ve Sürüm Bilgilerini Kaydet"}</span>
                  </button>
                </form>

                {/* 2. Özel Mobil Link Ekle & Listele + Dosya Yükle & Listele */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* Özel Link Yönetimi */}
                  <div className="p-6 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-5">
                    <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
                      <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                        <Link2 size={18} />
                      </div>
                      <div>
                        <h3 className="font-black text-slate-900 text-base">Özel Mobil Linkler</h3>
                        <p className="text-xs text-slate-500">TestFlight, APK ayna linki, gizlilik politikası vb.</p>
                      </div>
                    </div>

                    <form onSubmit={handleAddMobileLink} className="space-y-3">
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                        <input
                          type="text"
                          required
                          value={newLinkTitle}
                          onChange={(e) => setNewLinkTitle(e.target.value)}
                          placeholder="Link başlığı (örn: TestFlight Beta)"
                          className="sm:col-span-2 px-3 py-2 text-xs font-bold border border-slate-300 rounded-xl focus:border-blue-600 outline-none"
                        />
                        <select
                          value={newLinkPlatform}
                          onChange={(e) => setNewLinkPlatform(e.target.value as MobilePlatformTag)}
                          className="px-3 py-2 text-xs font-bold border border-slate-300 rounded-xl bg-white focus:border-blue-600 outline-none"
                        >
                          <option value="android">Android</option>
                          <option value="ios">iOS</option>
                          <option value="web">Web / PWA</option>
                          <option value="all">Tüm Platformlar</option>
                          <option value="other">Diğer</option>
                        </select>
                      </div>
                      <input
                        type="url"
                        required
                        value={newLinkUrl}
                        onChange={(e) => setNewLinkUrl(e.target.value)}
                        placeholder="https://..."
                        className="w-full px-3 py-2 text-xs font-mono font-bold border border-slate-300 rounded-xl focus:border-blue-600 outline-none"
                      />
                      <input
                        type="text"
                        value={newLinkDesc}
                        onChange={(e) => setNewLinkDesc(e.target.value)}
                        placeholder="Kısa açıklama (opsiyonel)"
                        className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:border-blue-600 outline-none"
                      />
                      <button
                        type="submit"
                        disabled={addingLink}
                        className="w-full h-10 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-black text-xs rounded-xl flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Plus size={15} />
                        <span>{addingLink ? "Ekleniyor..." : "Mobil Link Ekle"}</span>
                      </button>
                    </form>

                    <div className="space-y-2.5 pt-2">
                      {mobileConfig.links.length === 0 ? (
                        <div className="p-6 text-center text-xs text-slate-400 border border-dashed border-slate-200 rounded-xl">
                          Henüz özel mobil link eklenmemiş.
                        </div>
                      ) : (
                        mobileConfig.links.map((item) => (
                          <div
                            key={item.id}
                            className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-start justify-between gap-3"
                          >
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="font-black text-xs text-slate-900">{item.title}</span>
                                <span className="px-2 py-0.5 rounded-md bg-blue-100 text-blue-800 text-[10px] font-black">
                                  {PLATFORM_LABELS[item.platform] || item.platform}
                                </span>
                              </div>
                              <p className="text-[11px] font-mono text-slate-500 truncate mt-0.5">{item.url}</p>
                              {item.description && (
                                <p className="text-[11px] text-slate-600 mt-1">{item.description}</p>
                              )}
                            </div>
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() => handleCopyText(item.url, "Link")}
                                className="p-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-slate-600 cursor-pointer"
                                title="Kopyala"
                              >
                                <Copy size={13} />
                              </button>
                              {isSafeHttpUrl(item.url) && (
                                <a
                                  href={item.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="p-1.5 rounded-lg bg-white border border-slate-200 hover:bg-blue-50 text-blue-600"
                                  title="Linki Aç"
                                >
                                  <ExternalLink size={13} />
                                </a>
                              )}
                              <button
                                type="button"
                                onClick={() => handleDeleteMobileLink(item.id)}
                                className="p-1.5 rounded-lg bg-white border border-slate-200 hover:bg-red-50 text-slate-500 hover:text-red-600 cursor-pointer"
                                title="Sil"
                              >
                                <Trash2 size={13} />
                              </button>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>

                  {/* Güvenli Dosya Yükleme Alanı */}
                  <div className="p-6 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-5">
                    <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
                      <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
                        <Upload size={18} />
                      </div>
                      <div>
                        <h3 className="font-black text-slate-900 text-base">Dosya Yükle (APK / IPA / ZIP / PDF)</h3>
                        <p className="text-xs text-slate-500">
                          Maks. 50 MB · APK, AAB, IPA, ZIP, PDF, JSON, PNG, JPG, WEBP, TXT
                        </p>
                      </div>
                    </div>

                    <p className="text-[11px] text-amber-900 bg-amber-50 border border-amber-200 rounded-xl p-2.5">
                      <strong>Not:</strong> Mağaza linkleri, doğrudan APK URL&apos;leri ve özel bağlantılar kalıcı veritabanında saklanır. Buradan yüklenen ham dosyalar sunucu diskinde tutulduğundan, proje güncellemelerinde etkilenmemesi için APK&apos;yı Play Store, GitHub Releases veya harici HTTPS linki olarak da eklemeniz önerilir.
                    </p>

                    <form onSubmit={handleUploadMobileFile} className="space-y-3">
                      <div className="p-4 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 hover:border-emerald-500 transition-colors">
                        <input
                          ref={fileInputRef}
                          type="file"
                          accept=".apk,.aab,.ipa,.zip,.pdf,.json,.png,.jpg,.jpeg,.webp,.txt"
                          onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                          className="w-full text-xs font-bold text-slate-700 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-black file:bg-slate-900 file:text-white hover:file:bg-black cursor-pointer"
                        />
                        {selectedFile && (
                          <div className="mt-2 text-[11px] font-bold text-emerald-700 flex items-center gap-1.5">
                            <FileArchive size={13} />
                            <span className="truncate">{selectedFile.name}</span>
                            <span className="text-slate-500">({formatBytes(selectedFile.size)})</span>
                          </div>
                        )}
                      </div>

                      <div className="grid grid-cols-2 gap-2.5">
                        <select
                          value={uploadPlatform}
                          onChange={(e) => setUploadPlatform(e.target.value as MobilePlatformTag)}
                          className="px-3 py-2 text-xs font-bold border border-slate-300 rounded-xl bg-white focus:border-emerald-600 outline-none"
                        >
                          <option value="android">Android</option>
                          <option value="ios">iOS</option>
                          <option value="all">Tüm Platformlar</option>
                          <option value="web">Web / PWA</option>
                          <option value="other">Diğer</option>
                        </select>
                        <input
                          type="text"
                          value={uploadVersion}
                          onChange={(e) => setUploadVersion(e.target.value)}
                          placeholder="Sürüm (örn: 1.0.2)"
                          className="px-3 py-2 text-xs font-mono font-bold border border-slate-300 rounded-xl focus:border-emerald-600 outline-none"
                        />
                      </div>

                      <input
                        type="text"
                        value={uploadNotes}
                        onChange={(e) => setUploadNotes(e.target.value)}
                        placeholder="Dosya açıklaması / notu (opsiyonel)"
                        className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:border-emerald-600 outline-none"
                      />

                      <button
                        type="submit"
                        disabled={uploadingFile || !selectedFile}
                        className="w-full h-10 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-black text-xs rounded-xl flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Upload size={15} />
                        <span>{uploadingFile ? "Sunucuya Yükleniyor..." : "Dosyayı Yükle ve Yayınla"}</span>
                      </button>
                    </form>

                    <div className="space-y-2.5 pt-2">
                      {mobileConfig.files.length === 0 ? (
                        <div className="p-6 text-center text-xs text-slate-400 border border-dashed border-slate-200 rounded-xl">
                          Henüz yüklenmiş mobil uygulama dosyası bulunmuyor.
                        </div>
                      ) : (
                        mobileConfig.files.map((file) => {
                          const downloadHref = `${API_BASE_URL}/api/mobile/files/${encodeURIComponent(file.id)}`;
                          const fullUrl =
                            typeof window !== "undefined"
                              ? `${window.location.origin}${downloadHref}`
                              : downloadHref;
                          return (
                            <div
                              key={file.id}
                              className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-start justify-between gap-3"
                            >
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <FileArchive size={14} className="text-emerald-700 shrink-0" />
                                  <span className="font-black text-xs text-slate-900 truncate">
                                    {file.originalName}
                                  </span>
                                  <span className="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 text-[10px] font-black">
                                    {PLATFORM_LABELS[file.platform] || file.platform}
                                  </span>
                                  {file.version && (
                                    <span className="px-1.5 py-0.5 rounded bg-slate-200 text-slate-700 text-[10px] font-mono font-bold">
                                      v{file.version}
                                    </span>
                                  )}
                                </div>
                                <div className="text-[11px] text-slate-500 mt-0.5">
                                  {formatBytes(file.sizeBytes)} ·{" "}
                                  {new Date(file.uploadedAt).toLocaleString("tr-TR")}
                                </div>
                                {file.notes && <p className="text-[11px] text-slate-600 mt-1">{file.notes}</p>}
                              </div>
                              <div className="flex items-center gap-1 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => handleCopyText(fullUrl, "İndirme linki")}
                                  className="p-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-slate-600 cursor-pointer"
                                  title="İndirme Linkini Kopyala"
                                >
                                  <Copy size={13} />
                                </button>
                                <a
                                  href={downloadHref}
                                  download={file.originalName}
                                  className="p-1.5 rounded-lg bg-white border border-slate-200 hover:bg-emerald-50 text-emerald-700"
                                  title="İndir"
                                >
                                  <Download size={13} />
                                </a>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteMobileFile(file.id)}
                                  className="p-1.5 rounded-lg bg-white border border-slate-200 hover:bg-red-50 text-slate-500 hover:text-red-600 cursor-pointer"
                                  title="Dosyayı Sil"
                                >
                                  <Trash2 size={13} />
                                </button>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>
        )}

        {/* 3. SEKME: GELEN MESAJLAR */}
        {activeTab === "messages" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between bg-white p-4 rounded-2xl border border-slate-200">
              <div>
                <h3 className="font-black text-slate-900 text-lg">İletişim Formu Mesajları</h3>
                <p className="text-xs text-slate-500">
                  Kullanıcıların /iletisim formundan gönderdiği tüm mesajlar ve hata düzeltme bildirimleri
                </p>
              </div>
              <span className="px-3 py-1.5 rounded-xl bg-slate-100 font-extrabold text-xs text-slate-800">
                Toplam {messages.length} Mesaj ({unreadCount} Okunmamış)
              </span>
            </div>

            {messagesLoading ? (
              <div className="p-12 text-center text-slate-500">Mesajlar yükleniyor...</div>
            ) : messages.length === 0 ? (
              <div className="bg-white p-12 rounded-2xl border border-dashed border-slate-300 text-center space-y-2">
                <Mail size={36} className="text-slate-400 mx-auto" />
                <h4 className="font-bold text-slate-800">Henüz Mesaj Yok</h4>
                <p className="text-xs text-slate-500">İletişim formundan mesaj geldiğinde burada listelenecektir.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3">
                {messages.map((item) => (
                  <div
                    key={item.id}
                    className={`p-5 rounded-2xl border transition-all ${
                      item.isRead ? "bg-white border-slate-200" : "bg-red-50/40 border-red-200 ring-1 ring-red-300"
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="font-black text-slate-900 text-base">{item.name}</h4>
                          {!item.isRead && (
                            <span className="px-2 py-0.5 rounded-full bg-red-600 text-white text-[10px] font-black uppercase">
                              Yeni
                            </span>
                          )}
                          <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[11px] font-extrabold">
                            {item.subject}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 mt-1">
                          <a href={`mailto:${item.email}`} className="text-blue-600 hover:underline font-bold">
                            {item.email}
                          </a>
                          {item.phone && <span>· Tel: {item.phone}</span>}
                          <span>· {new Date(item.createdAt).toLocaleString("tr-TR")}</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <a
                          href={`mailto:${item.email}?subject=RE: ${encodeURIComponent(item.subject)}`}
                          className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-extrabold text-xs flex items-center gap-1"
                        >
                          <Mail size={12} />
                          <span>E-Posta Yanıtla</span>
                        </a>

                        {!item.isRead && (
                          <button
                            type="button"
                            onClick={() => handleMarkAsRead(item.id)}
                            className="px-3 py-1.5 rounded-lg bg-emerald-100 hover:bg-emerald-200 text-emerald-800 font-extrabold text-xs flex items-center gap-1 cursor-pointer"
                          >
                            <Check size={12} />
                            <span>Okundu Say</span>
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => handleDeleteMessage(item.id)}
                          className="p-1.5 rounded-lg bg-slate-100 hover:bg-red-100 text-slate-500 hover:text-red-700 transition-colors cursor-pointer"
                          title="Sil"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>

                    <div className="mt-3 text-xs sm:text-sm text-slate-800 leading-relaxed whitespace-pre-wrap bg-slate-50/80 p-3.5 rounded-xl border border-slate-100 font-medium">
                      {item.message}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* 4. SEKME: GOOGLE ADSENSE VE REKLAM YÖNETİMİ */}
        {activeTab === "adsense" && (
          <form onSubmit={handleSaveAdSense} className="space-y-6">
            {isFirebaseAdmin ? (
              <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 flex flex-wrap items-center justify-between gap-2 text-xs text-emerald-950">
                <div className="flex items-center gap-2 font-medium">
                  <Database size={15} className="text-emerald-700 shrink-0" />
                  <span>
                    <strong>Firebase Kalıcı Depolama Aktif:</strong> Kaydettiğiniz yayıncı kimliği ve tüm reklam yuvaları Firestore&apos;a yazılır; güncellemelerden sonra otomatik yüklenir.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopyText(buildAdSenseEnvSnippet(), "Kalıcı .env bloğu")}
                  className="px-3 py-1.5 rounded-lg bg-white hover:bg-emerald-100 border border-emerald-300 text-emerald-900 font-bold text-[11px] flex items-center gap-1.5 cursor-pointer shrink-0"
                >
                  <Copy size={12} />
                  <span>Yedek .env Kopyala</span>
                </button>
              </div>
            ) : adVerify?.persistenceSource === "env" ? (
              <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 flex flex-wrap items-center justify-between gap-2 text-xs text-emerald-950">
                <div className="flex items-center gap-2 font-medium">
                  <ShieldCheck size={15} className="text-emerald-700 shrink-0" />
                  <span>
                    <strong>Ortam Değişkeni ile Kalıcı Kayıt Aktif:</strong> AdSense kimliğiniz e-posta bağlantısı gerektirmeden her güncellemede otomatik yükleniyor.
                  </span>
                </div>
              </div>
            ) : (
              <div className="p-4 rounded-2xl bg-slate-100 border border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div className="text-xs text-slate-700 space-y-0.5">
                  <div className="font-black text-slate-900">
                    Güncellemelerde Sıfırlanmayan Kalıcı Kayıt (2 Seçenek)
                  </div>
                  <p>
                    Firebase güvenlik kuralları gereği dışarıdan müdahaleyi önlemek için Firestore yazımı yalnızca tek seferlik Google yönetici doğrulamasıyla açılır. E-posta bağlamak istemezseniz tek tıkla <strong>.env / Gizli Anahtar</strong> kodunu kopyalayıp ortam ayarlarına ekleyebilirsiniz.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={handleGoogleAdminLogin}
                    disabled={firebaseAuthLoading}
                    className="px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white text-xs font-black flex items-center gap-1.5 cursor-pointer"
                  >
                    <Database size={14} />
                    <span>1 Kez Firestore&apos;a Bağla</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCopyText(buildAdSenseEnvSnippet(), "E-postasız kalıcı .env ayarları")}
                    className="px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-300 text-slate-900 text-xs font-black flex items-center gap-1.5 cursor-pointer"
                  >
                    <Copy size={14} />
                    <span>E-postasız .env Kopyala</span>
                  </button>
                </div>
              </div>
            )}

            {/* Canlı Google AdSense Site Doğrulama Kontrol Kartı */}
            <div className="p-5 rounded-2xl bg-slate-900 text-white border border-slate-700 shadow-sm space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-400/30 text-emerald-400 flex items-center justify-center shrink-0">
                    <ShieldCheck size={20} />
                  </div>
                  <div>
                    <h3 className="font-black text-sm sm:text-base text-white">
                      Google AdSense Site Doğrulama Durumu (Sunucu Taraflı)
                    </h3>
                    <p className="text-xs text-slate-300 mt-0.5">
                      Yayıncı kimliğinizi kaydettiğiniz anda sunucu tüm sayfaların <code>&lt;head&gt;</code> kısmına doğrulama kodunu ve <code>/ads.txt</code> dosyasını otomatik yerleştirir.
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <a
                    href="/ads.txt"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold flex items-center gap-1.5 border border-slate-600"
                  >
                    <ExternalLink size={13} />
                    <span>/ads.txt Aç</span>
                  </a>
                  <button
                    type="button"
                    onClick={loadAdSenseVerify}
                    disabled={adVerifyLoading}
                    className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white text-xs font-black flex items-center gap-1.5 cursor-pointer"
                  >
                    <RefreshCw size={13} className={adVerifyLoading ? "animate-spin" : ""} />
                    <span>Doğrulamayı Test Et</span>
                  </button>
                </div>
              </div>

              {adVerify && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs">
                  <div
                    className={`p-3 rounded-xl border ${
                      adVerify.validPublisherId
                        ? "bg-emerald-950/60 border-emerald-500/40 text-emerald-200"
                        : "bg-amber-950/60 border-amber-500/40 text-amber-200"
                    }`}
                  >
                    <div className="font-black">1. Yayıncı Kimliği</div>
                    <div className="font-mono text-[11px] mt-0.5">
                      {adVerify.validPublisherId ? `${adVerify.publisherId} ✓` : "Henüz girilmedi"}
                    </div>
                  </div>
                  <div
                    className={`p-3 rounded-xl border ${
                      adVerify.ssrMetaTagReady
                        ? "bg-emerald-950/60 border-emerald-500/40 text-emerald-200"
                        : "bg-amber-950/60 border-amber-500/40 text-amber-200"
                    }`}
                  >
                    <div className="font-black">2. SSR Meta Etiketi</div>
                    <div className="text-[11px] mt-0.5">
                      {adVerify.ssrMetaTagReady ? "google-adsense-account aktif ✓" : "Publisher ID bekleniyor"}
                    </div>
                  </div>
                  <div
                    className={`p-3 rounded-xl border ${
                      adVerify.ssrScriptTagReady
                        ? "bg-emerald-950/60 border-emerald-500/40 text-emerald-200"
                        : "bg-amber-950/60 border-amber-500/40 text-amber-200"
                    }`}
                  >
                    <div className="font-black">3. SSR AdSense Script</div>
                    <div className="text-[11px] mt-0.5">
                      {adVerify.ssrScriptTagReady ? "adsbygoogle.js <head> içinde ✓" : "Publisher ID bekleniyor"}
                    </div>
                  </div>
                  <div
                    className={`p-3 rounded-xl border ${
                      adVerify.adsTxtReady
                        ? "bg-emerald-950/60 border-emerald-500/40 text-emerald-200"
                        : "bg-amber-950/60 border-amber-500/40 text-amber-200"
                    }`}
                  >
                    <div className="font-black">4. Canlı /ads.txt</div>
                    <div className="text-[11px] mt-0.5 truncate">
                      {adVerify.adsTxtReady ? adVerify.adsTxtPreview.split("\n")[0] : "Henüz oluşturulmadı"}
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="p-6 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
                <div>
                  <h3 className="font-black text-slate-900 text-lg">Google AdSense Yapılandırması</h3>
                  <p className="text-xs text-slate-500">
                    Yayıncı kimliğinizi veya Google&apos;ın verdiği AdSense kodunu yapıştırın; doğrulama ve reklam alanları otomatik çalışır.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setAdConfig({ ...adConfig, adsenseEnabled: !adConfig.adsenseEnabled })}
                    className={`px-3 py-1.5 rounded-xl font-black text-xs transition-colors cursor-pointer ${
                      adConfig.adsenseEnabled ? "bg-emerald-600 text-white" : "bg-slate-200 text-slate-700"
                    }`}
                  >
                    Reklam Gösterimi: {adConfig.adsenseEnabled ? "AKTİF" : "KAPALI"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setAdConfig({ ...adConfig, autoAdsEnabled: !adConfig.autoAdsEnabled })}
                    className={`px-3 py-1.5 rounded-xl font-black text-xs transition-colors cursor-pointer ${
                      adConfig.autoAdsEnabled ? "bg-blue-600 text-white" : "bg-slate-200 text-slate-700"
                    }`}
                  >
                    Otomatik Reklamlar: {adConfig.autoAdsEnabled ? "AÇIK" : "KAPALI"}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-black uppercase text-slate-700 mb-1">
                  Google AdSense Yayıncı Kimliği (Publisher ID)
                </label>
                <input
                  type="text"
                  value={adConfig.publisherId}
                  onChange={(e) => handlePublisherIdChange(e.target.value)}
                  placeholder="ca-pub-1234567890123456 (veya tam Google <script> kodunu doğrudan yapıştırın)"
                  className="w-full px-3.5 py-2.5 text-sm font-mono font-bold border-2 border-slate-200 rounded-xl focus:outline-none focus:border-red-600 bg-slate-50 focus:bg-white"
                />
                <p className="text-[11px] text-slate-500 mt-1">
                  <code>ca-pub-XXXXXXXXXXXXXXXX</code>, <code>pub-XXXXXXXXXXXXXXXX</code> veya Google&apos;ın verdiği <code>&lt;script&gt;</code> kodunu doğrudan yapıştırabilirsiniz; kimlik otomatik ayıklanır ve reklam gösterimi aktif edilir.
                </p>
              </div>

              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <h4 className="text-sm font-black text-slate-900">
                    Tüm Site Reklam Yuvaları &amp; Slot ID Yönetimi (4 Optimize Konum)
                  </h4>
                  <span className="text-[11px] font-semibold text-slate-500">
                    Tam <code>&lt;ins&gt;</code> kodunu yapıştırırsanız Slot ID otomatik ayıklanır.
                  </span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-extrabold text-xs text-slate-900">1. Üst Yatay Banner (Tüm İçerik Sayfaları)</span>
                      <input
                        type="checkbox"
                        checked={adConfig.slots.topBanner.enabled}
                        onChange={(e) =>
                          setAdConfig({
                            ...adConfig,
                            slots: {
                              ...adConfig.slots,
                              topBanner: { ...adConfig.slots.topBanner, enabled: e.target.checked },
                            },
                          })
                        }
                        className="w-4 h-4 rounded text-red-600 cursor-pointer"
                      />
                    </div>
                    <input
                      type="text"
                      placeholder="Slot ID (örn: 9876543210 veya <ins> kodu)"
                      value={adConfig.slots.topBanner.slotId}
                      onChange={(e) => handleSlotIdChange("topBanner", e.target.value)}
                      className="w-full px-3 py-1.5 text-xs font-mono font-bold bg-white border border-slate-300 rounded-lg"
                    />
                  </div>

                  <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-extrabold text-xs text-slate-900">2. Liste &amp; Rehber İçi Reklam (Eczaneler + Blog + Turist Rehberi)</span>
                      <input
                        type="checkbox"
                        checked={adConfig.slots.inlineList.enabled}
                        onChange={(e) =>
                          setAdConfig({
                            ...adConfig,
                            slots: {
                              ...adConfig.slots,
                              inlineList: { ...adConfig.slots.inlineList, enabled: e.target.checked },
                            },
                          })
                        }
                        className="w-4 h-4 rounded text-red-600 cursor-pointer"
                      />
                    </div>
                    <input
                      type="text"
                      placeholder="Slot ID (örn: 8765432109 veya <ins> kodu)"
                      value={adConfig.slots.inlineList.slotId}
                      onChange={(e) => handleSlotIdChange("inlineList", e.target.value)}
                      className="w-full px-3 py-1.5 text-xs font-mono font-bold bg-white border border-slate-300 rounded-lg"
                    />
                  </div>

                  <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-extrabold text-xs text-slate-900">3. Orta / Alt Yatay Mobil &amp; Masaüstü Banner</span>
                      <input
                        type="checkbox"
                        checked={adConfig.slots.mobileSticky.enabled}
                        onChange={(e) =>
                          setAdConfig({
                            ...adConfig,
                            slots: {
                              ...adConfig.slots,
                              mobileSticky: { ...adConfig.slots.mobileSticky, enabled: e.target.checked },
                            },
                          })
                        }
                        className="w-4 h-4 rounded text-red-600 cursor-pointer"
                      />
                    </div>
                    <input
                      type="text"
                      placeholder="Slot ID (örn: 7654321098 veya <ins> kodu)"
                      value={adConfig.slots.mobileSticky.slotId}
                      onChange={(e) => handleSlotIdChange("mobileSticky", e.target.value)}
                      className="w-full px-3 py-1.5 text-xs font-mono font-bold bg-white border border-slate-300 rounded-lg"
                    />
                  </div>

                  <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-extrabold text-xs text-slate-900">4. Geniş Masaüstü Sağ/Sol Dikey Ray (160x600 · 2XL+)</span>
                      <input
                        type="checkbox"
                        checked={adConfig.slots.sidebarRail.enabled}
                        onChange={(e) =>
                          setAdConfig({
                            ...adConfig,
                            slots: {
                              ...adConfig.slots,
                              sidebarRail: { ...adConfig.slots.sidebarRail, enabled: e.target.checked },
                            },
                          })
                        }
                        className="w-4 h-4 rounded text-red-600 cursor-pointer"
                      />
                    </div>
                    <input
                      type="text"
                      placeholder="Slot ID (örn: 6543210987 veya <ins> kodu)"
                      value={adConfig.slots.sidebarRail.slotId}
                      onChange={(e) => handleSlotIdChange("sidebarRail", e.target.value)}
                      className="w-full px-3 py-1.5 text-xs font-mono font-bold bg-white border border-slate-300 rounded-lg"
                    />
                  </div>
                </div>
                <p className="text-[11px] text-slate-500 mt-2.5">
                  <strong>Kapsam &amp; Politika Koruması:</strong> Reklamlar Ana Sayfa, 81 İl/İlçe, 15 Dilli Turist İlaç Rehberi, İlaç Blogu, En Yakın Hastane, Sağlık Araçları, Deprem ve SSS sayfalarında görünürlük (lazy-load) ve boş yuva gizleme korumasıyla çalışır; yönetim, 404 ve yasal metin sayfalarında otomatik kapatılır.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-black uppercase text-slate-700 mb-1 flex items-center gap-1.5">
                    <Code size={14} className="text-red-600" />
                    <span>Site Doğrulama Meta Etiketleri (Google / Bing / Yandex)</span>
                  </label>
                  <textarea
                    rows={4}
                    value={adConfig.headerScripts}
                    onChange={(e) => setAdConfig({ ...adConfig, headerScripts: e.target.value })}
                    placeholder={'<meta name="google-adsense-account" content="ca-pub-..." />\n<meta name="google-site-verification" content="..." />'}
                    className="w-full p-3 font-mono text-xs border-2 border-slate-200 rounded-xl bg-slate-900 text-emerald-400 focus:outline-none focus:border-red-500"
                  />
                  <p className="text-[11px] text-slate-500 mt-1">
                    Buraya yapıştıracağınız doğrulama <code>&lt;meta&gt;</code> etiketleri ve AdSense kodu doğrudan sunucu HTML <code>&lt;head&gt;</code> içine eklenir.
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-black uppercase text-slate-700 mb-1">
                    Ek /ads.txt Satırları (Opsiyonel)
                  </label>
                  <textarea
                    rows={4}
                    value={adConfig.adsTxtCustom || ""}
                    onChange={(e) => setAdConfig({ ...adConfig, adsTxtCustom: e.target.value })}
                    placeholder="Google AdSense satırı Publisher ID üzerinden otomatik üretilir. Ek satır gerekiyorsa buraya yazın."
                    className="w-full p-3 font-mono text-xs border-2 border-slate-200 rounded-xl bg-slate-50 text-slate-800 focus:outline-none focus:border-red-500"
                  />
                  <p className="text-[11px] text-slate-500 mt-1">
                    <code>/ads.txt</code> dosyası Google satırını otomatik olarak içerir.
                  </p>
                </div>
              </div>

              <button
                type="submit"
                disabled={savingAdConfig}
                className="w-full sm:w-auto px-8 h-12 bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white font-black text-sm rounded-xl flex items-center justify-center gap-2 shadow-md cursor-pointer transition-all active:scale-[0.99]"
              >
                <Save size={16} />
                <span>{savingAdConfig ? "Kaydediliyor..." : "AdSense ve Doğrulama Ayarlarını Kaydet"}</span>
              </button>
            </div>
          </form>
        )}

        {/* 5. SEKME: ŞİFRE & SİSTEM ŞİFRELEME GÜVENLİĞİ */}
        {activeTab === "settings" && (
          <div className="max-w-2xl mx-auto space-y-6">
            {/* Sistem Güvenlik Özeti */}
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
              <div className="flex items-center gap-3 pb-3 border-b border-slate-100">
                <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center">
                  <ShieldCheck size={20} />
                </div>
                <div>
                  <h3 className="font-black text-slate-900 text-base">Sistem Şifreleme Durumu</h3>
                  <p className="text-xs text-slate-500">Tüm yönetici verileri ve uç noktaları koruma altındadır.</p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="text-[10px] font-black uppercase text-slate-500">Şifre Saklama</div>
                  <div className="font-black text-slate-900 mt-1">
                    {authStatus?.mode === "env_configured" ? "Sunucu Gizli Anahtarı" : "Tuzlu scrypt Özeti"}
                  </div>
                  <div className="text-[11px] text-emerald-700 font-bold mt-0.5">Düz metin saklanmaz</div>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="text-[10px] font-black uppercase text-slate-500">Oturum Koruması</div>
                  <div className="font-black text-slate-900 mt-1">İmzalı Bearer Oturumu</div>
                  <div className="text-[11px] text-emerald-700 font-bold mt-0.5">8 saat · Bellek içi</div>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="text-[10px] font-black uppercase text-slate-500">Disk Şifrelemesi</div>
                  <div className="font-black text-slate-900 mt-1">
                    {authStatus?.encryptionAtRest ? "AES-256-GCM Aktif" : "Opsiyonel Anahtar"}
                  </div>
                  <div className="text-[11px] text-slate-600 mt-0.5">
                    {authStatus?.encryptionAtRest
                      ? "Yönetici kayıtları şifreli"
                      : "ADMIN_ENCRYPTION_KEY ile açılır"}
                  </div>
                </div>
              </div>
            </div>

            {/* Şifre Değiştirme Kartı */}
            <div className="bg-white p-6 sm:p-8 rounded-2xl border border-slate-200 shadow-xs space-y-6">
              <div className="flex items-center gap-3 pb-4 border-b border-slate-100">
                <div className="w-10 h-10 rounded-xl bg-slate-900 text-white flex items-center justify-center font-bold">
                  <KeyRound size={20} className="text-emerald-400" />
                </div>
                <div>
                  <h3 className="font-black text-slate-900 text-lg">Yönetici Şifresini Değiştir</h3>
                  <p className="text-xs text-slate-500">
                    Yeni şifreniz sunucuda tek yönlü tuzlu özet olarak saklanır ve tüm eski oturumlar iptal edilir.
                  </p>
                </div>
              </div>

              {authStatus?.mode === "env_configured" ? (
                <div className="p-4 rounded-xl bg-blue-50 border border-blue-200 text-blue-900 text-xs font-medium">
                  Yönetici şifresi şu anda sunucu ortam değişkeni (<code>ADMIN_PASSWORD</code>) üzerinden yönetiliyor.
                  Şifreyi değiştirmek için Ayarlar &rarr; Gizli Anahtarlar bölümünden <code>ADMIN_PASSWORD</code> değerini
                  güncelleyebilirsiniz.
                </div>
              ) : (
                <form onSubmit={handleChangePassword} className="space-y-4">
                  <div>
                    <label className="block text-xs font-black uppercase text-slate-700 mb-1">Mevcut Şifre</label>
                    <input
                      type="password"
                      required
                      value={currentPw}
                      onChange={(e) => setCurrentPw(e.target.value)}
                      placeholder="Mevcut yönetici şifresi"
                      className="w-full px-3.5 py-2.5 text-sm font-bold border border-slate-300 rounded-xl focus:border-red-600 outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-black uppercase text-slate-700 mb-1">
                      Yeni Şifre (En az 8 karakter)
                    </label>
                    <input
                      type="password"
                      required
                      minLength={8}
                      value={newPw}
                      onChange={(e) => setNewPw(e.target.value)}
                      placeholder="En az 8 karakterli güçlü şifre"
                      className="w-full px-3.5 py-2.5 text-sm font-bold border border-slate-300 rounded-xl focus:border-red-600 outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-black uppercase text-slate-700 mb-1">Yeni Şifre (Tekrar)</label>
                    <input
                      type="password"
                      required
                      minLength={8}
                      value={confirmPw}
                      onChange={(e) => setConfirmPw(e.target.value)}
                      placeholder="Yeni şifreyi tekrar yazınız"
                      className="w-full px-3.5 py-2.5 text-sm font-bold border border-slate-300 rounded-xl focus:border-red-600 outline-none"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={changingPw}
                    className="w-full h-11 bg-slate-900 hover:bg-black disabled:opacity-60 text-white font-black text-xs sm:text-sm rounded-xl flex items-center justify-center gap-2 transition-all cursor-pointer shadow-xs"
                  >
                    <Save size={16} />
                    <span>{changingPw ? "Güncelleniyor..." : "Şifreyi Güncelle"}</span>
                  </button>
                </form>
              )}

              <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs space-y-1">
                <span className="font-bold flex items-center gap-1.5">
                  <Shield size={14} className="text-amber-700" /> Gizli Panel Bağlantısı
                </span>
                <p>
                  Yönetici paneli adresi: <code>{authStatus?.secretRoute || "/yonetim-kapisi-2026"}</code>. Bu bağlantı
                  arama motorları (robots.txt) tarafından taranmaya kapalıdır.
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
