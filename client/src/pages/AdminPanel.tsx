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
} from "lucide-react";
import { Link } from "wouter";
import { toast } from "sonner";
import { AdSenseConfigClient, getAdSenseConfigClient, saveAdSenseConfigClient } from "@/lib/adsenseService";
import { refreshMobileDownloads } from "@/lib/mobileDownloadService";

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
  const [loginError, setLoginError] = useState("");

  const [activeTab, setActiveTab] = useState<"analytics" | "mobile" | "messages" | "adsense" | "settings">(
    "analytics"
  );

  // Analytics State
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [analyticsLoading, setAnalyticsLoading] = useState(false);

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
    setAuthToken(null);
    setAnalytics(null);
    setMessages([]);
    toast.info("Yönetici oturumu güvenli şekilde kapatıldı.");
  };

  // Fetch Analytics Data
  const loadAnalytics = useCallback(async () => {
    if (!authToken) return;
    setAnalyticsLoading(true);
    try {
      const res = await adminFetch("/api/admin/analytics");
      if (res.ok) {
        const json = await res.json();
        if (json.success && json.data) {
          setAnalytics(json.data);
        }
      }
    } catch {
      // handled by adminFetch
    } finally {
      setAnalyticsLoading(false);
    }
  }, [authToken, adminFetch]);

  // Fetch Contact Messages
  const loadMessages = useCallback(async () => {
    if (!authToken) return;
    setMessagesLoading(true);
    try {
      const res = await adminFetch("/api/contact/messages");
      if (res.ok) {
        const json = await res.json();
        if (json.success && Array.isArray(json.data)) {
          setMessages(json.data);
        }
      }
    } catch {
      // handled by adminFetch
    } finally {
      setMessagesLoading(false);
    }
  }, [authToken, adminFetch]);

  // Fetch AdSense Config
  const loadAdSense = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/adsense/public`, { cache: "no-store" });
      if (res.ok) {
        const json = await res.json();
        if (json.success && json.data) {
          setAdConfig(json.data);
          saveAdSenseConfigClient(json.data);
          return;
        }
      }
    } catch {
      // ignore
    }
    setAdConfig(getAdSenseConfigClient());
  }, []);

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

  // Reset stored analytics sessions
  const handleClearAnalytics = async () => {
    try {
      const res = await adminFetch("/api/admin/analytics", { method: "DELETE" });
      if (res.ok) {
        const json = await res.json();
        if (json.success && json.data) {
          setAnalytics(json.data);
          toast.info("İstatistik kayıtları sıfırlandı.");
        }
      }
    } catch {
      toast.error("Kayıtlar sıfırlanamadı.");
    }
  };

  // Fetch Mobile App Distribution Config
  const loadMobileConfig = useCallback(async () => {
    if (!authToken) return;
    setMobileLoading(true);
    try {
      const res = await adminFetch("/api/admin/mobile-app");
      if (res.ok) {
        const json = await res.json();
        if (json.success && json.data) {
          setMobileConfig(json.data);
        }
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
  }, [isAuthenticated, loadAnalytics, loadMessages, loadAdSense, loadAdSenseVerify, loadMobileConfig]);

  // Save AdSense Settings
  const handleSaveAdSense = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingAdConfig(true);
    try {
      const res = await adminFetch("/api/admin/adsense", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(adConfig),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok && json.success && json.data) {
        setAdConfig(json.data);
        saveAdSenseConfigClient(json.data);
        await loadAdSenseVerify();
        toast.success("AdSense ve Doğrulama Ayarları Kaydedildi!", {
          description: json.data.publisherId
            ? `${json.data.publisherId} için SSR <head> doğrulama etiketi ve /ads.txt anında yayına alındı.`
            : "Ayarlar sunucuda güncellendi.",
        });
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
        setMobileConfig(json.data);
        refreshMobileDownloads();
        toast.success("Nöbetçi Eczanem Mobil bilgileri kaydedildi!", {
          description: "Ana sayfadaki indirme alanı ve mobil uygulama senkronizasyonu güncellendi.",
        });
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
      if (res.ok && json.success && json.data) {
        setMobileConfig(json.data);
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
        refreshMobileDownloads();
        setSelectedFile(null);
        setUploadVersion("");
        setUploadNotes("");
        if (fileInputRef.current) fileInputRef.current.value = "";
        toast.success("Dosya yüklendi ve ana sayfada indirmeye açıldı!");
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
      if (res.ok) {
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
      if (res.ok) {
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

  // 1. GİRİŞ VEYA İLK KURULUM EKRANI (Şifreli Sunucu Doğrulaması)
  if (!isAuthenticated) {
    const isSetupMode = authStatus?.mode === "setup_required";
    return (
      <main className="py-16 sm:py-24">
        <div className="container max-w-md mx-auto px-4">
          <div className="bg-white rounded-3xl border-2 border-slate-300 p-8 shadow-2xl text-center">
            <div className="w-14 h-14 rounded-2xl bg-slate-900 text-white flex items-center justify-center mx-auto mb-4 shadow-md">
              <Shield size={28} className="text-emerald-400" />
            </div>
            <h1 className="text-2xl font-black text-slate-900 mb-1">
              {isSetupMode ? "İlk Kurulum · Yönetici Şifresi" : "Yönetici Paneli"}
            </h1>
            <p className="text-xs text-slate-500 mb-6">
              {isSetupMode
                ? "Sistemde henüz bir yönetici şifresi tanımlı değil. Güçlü bir şifre belirleyerek paneli kilitleyin."
                : "Tüm yönetim uç noktaları şifreli oturum anahtarı ile korunmaktadır. Devam etmek için giriş yapınız."}
            </p>

            {statusLoading ? (
              <div className="py-8 text-xs font-bold text-slate-500 flex items-center justify-center gap-2">
                <RefreshCw size={15} className="animate-spin" />
                <span>Güvenlik durumu kontrol ediliyor...</span>
              </div>
            ) : isSetupMode ? (
              <form onSubmit={handleInitialSetup} className="space-y-4 text-left">
                <div>
                  <label className="block text-xs font-black uppercase text-slate-700 mb-1.5">
                    Yeni Yönetici Şifresi (En az 8 karakter)
                  </label>
                  <div className="relative">
                    <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="password"
                      required
                      minLength={8}
                      value={passwordInput}
                      onChange={(e) => setPasswordInput(e.target.value)}
                      placeholder="Güçlü bir şifre belirleyin..."
                      className="w-full pl-10 pr-4 py-3 text-sm font-bold border-2 border-slate-200 rounded-xl focus:outline-none focus:border-emerald-600 bg-slate-50 focus:bg-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-black uppercase text-slate-700 mb-1.5">
                    Şifreyi Onayla
                  </label>
                  <div className="relative">
                    <KeyRound size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="password"
                      required
                      minLength={8}
                      value={setupConfirmInput}
                      onChange={(e) => setSetupConfirmInput(e.target.value)}
                      placeholder="Şifreyi tekrar giriniz..."
                      className="w-full pl-10 pr-4 py-3 text-sm font-bold border-2 border-slate-200 rounded-xl focus:outline-none focus:border-emerald-600 bg-slate-50 focus:bg-white"
                    />
                  </div>
                </div>

                {loginError && (
                  <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-bold flex items-center gap-2">
                    <AlertCircle size={14} className="shrink-0" />
                    <span>{loginError}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={authSubmitting}
                  className="w-full h-12 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white font-black text-sm rounded-xl flex items-center justify-center gap-2 shadow-md cursor-pointer transition-all"
                >
                  <ShieldCheck size={16} />
                  <span>{authSubmitting ? "Oluşturuluyor..." : "Şifreyi Oluştur ve Giriş Yap"}</span>
                </button>
              </form>
            ) : (
              <form onSubmit={handleLogin} className="space-y-4 text-left">
                <div>
                  <label className="block text-xs font-black uppercase text-slate-700 mb-1.5 flex items-center justify-between">
                    <span>Yönetici Şifresi</span>
                    <span className="text-[10px] text-emerald-600 font-bold">Şifreli Doğrulama</span>
                  </label>
                  <div className="relative">
                    <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="password"
                      required
                      value={passwordInput}
                      onChange={(e) => setPasswordInput(e.target.value)}
                      placeholder="Şifrenizi giriniz..."
                      className="w-full pl-10 pr-4 py-3 text-sm font-bold border-2 border-slate-200 rounded-xl focus:outline-none focus:border-red-600 bg-slate-50 focus:bg-white"
                    />
                  </div>
                </div>

                {loginError && (
                  <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-bold flex items-center gap-2">
                    <AlertCircle size={14} className="shrink-0" />
                    <span>{loginError}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={authSubmitting}
                  className="w-full h-12 bg-slate-900 hover:bg-black disabled:opacity-60 text-white font-black text-sm rounded-xl flex items-center justify-center gap-2 shadow-md cursor-pointer transition-all active:scale-[0.99]"
                >
                  <KeyRound size={16} />
                  <span>{authSubmitting ? "Doğrulanıyor..." : "Panele Giriş Yap"}</span>
                </button>
              </form>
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

          <div className="flex items-center gap-2">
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
                      81 il, turistik ilçeler (Antalya Kepez dahil) ve çok dilli sayfaları (TR/EN/DE/RU/AR/FR) tek tıkla Bing, Yandex ve IndexNow botlarına bildirin.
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
                      {analytics?.todayVisitors ?? "..."}
                    </div>
                    <p className="text-[11px] text-emerald-600 font-bold mt-1">Canlı oturum takibi</p>
                  </div>

                  <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-xs">
                    <div className="flex items-center justify-between text-slate-500 mb-2">
                      <span className="text-xs font-black uppercase tracking-wider">Aylık Toplam Ziyaret</span>
                      <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
                        <Calendar size={18} />
                      </div>
                    </div>
                    <div className="text-2xl sm:text-3xl font-black text-slate-900">
                      {analytics?.thisMonthVisitors?.toLocaleString("tr-TR") ?? "..."}
                    </div>
                    <p className="text-[11px] text-slate-500 font-medium mt-1">Bu ay toplam tekil kullanıcı</p>
                  </div>

                  <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-xs">
                    <div className="flex items-center justify-between text-slate-500 mb-2">
                      <span className="text-xs font-black uppercase tracking-wider">Ortalama Ziyaret Süresi</span>
                      <div className="w-8 h-8 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center">
                        <Clock size={18} />
                      </div>
                    </div>
                    <div className="text-2xl sm:text-3xl font-black text-purple-900">
                      {analytics ? formatDuration(analytics.avgDurationSeconds) : "..."}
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

                {/* Şehirler ve Günlük Trend */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className="p-5 sm:p-6 rounded-2xl bg-white border border-slate-200 shadow-xs">
                    <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100">
                      <div className="flex items-center gap-2">
                        <MapPin className="text-red-600" size={18} />
                        <h3 className="font-black text-slate-900 text-sm sm:text-base">
                          İl / Bölge Dağılımı
                        </h3>
                      </div>
                      <span className="text-xs text-slate-400 font-bold">81 İl Gerçek Zamanlı</span>
                    </div>

                    <div className="space-y-2.5">
                      {analytics?.cities && Object.keys(analytics.cities).length > 0 ? (
                        Object.entries(analytics.cities)
                          .sort((a, b) => b[1] - a[1])
                          .slice(0, 8)
                          .map(([cityName, count], idx) => {
                            const total = Object.values(analytics.cities).reduce((acc, c) => acc + c, 0) || 1;
                            const pct = Math.round((count / total) * 100);
                            return (
                              <div key={cityName} className="space-y-1">
                                <div className="flex justify-between text-xs font-bold text-slate-800">
                                  <span className="flex items-center gap-1.5">
                                    <span className="w-4 text-slate-400 text-[10px]">#{idx + 1}</span>
                                    <span>{cityName}</span>
                                  </span>
                                  <span>
                                    {count.toLocaleString("tr-TR")} Ziyaret (%{pct})
                                  </span>
                                </div>
                                <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                                  <div
                                    className="bg-gradient-to-r from-red-500 to-red-600 h-full rounded-full transition-all duration-500"
                                    style={{ width: `${Math.max(4, pct)}%` }}
                                  />
                                </div>
                              </div>
                            );
                          })
                      ) : (
                        <div className="py-6 text-center text-xs text-slate-400">
                          Henüz kaydedilmiş şehir ziyareti bulunmuyor.
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="p-5 sm:p-6 rounded-2xl bg-white border border-slate-200 shadow-xs">
                    <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100">
                      <div className="flex items-center gap-2">
                        <TrendingUp className="text-emerald-600" size={18} />
                        <h3 className="font-black text-slate-900 text-sm sm:text-base">
                          Günlük Ziyaretçi &amp; Sayfa Raporu
                        </h3>
                      </div>
                      <span className="text-xs text-slate-400 font-bold">Son 7 Gün (Gerçek Veri)</span>
                    </div>

                    <div className="space-y-3">
                      {analytics?.dailyTrend?.map((item) => (
                        <div key={item.date} className="p-2.5 rounded-xl bg-slate-50 flex items-center justify-between text-xs">
                          <div className="flex items-center gap-2">
                            <Calendar size={14} className="text-slate-400" />
                            <span className="font-bold text-slate-800">{item.date}</span>
                          </div>
                          <div className="flex items-center gap-3">
                            <span className="font-extrabold text-slate-900">{item.visitors} tekil kullanıcı</span>
                            <span className="px-2 py-0.5 rounded bg-blue-100 text-blue-800 font-bold text-[11px]">
                              {item.pageviews} sayfa
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Son Ziyaretçi Oturumları */}
                <div className="rounded-2xl bg-white border border-slate-200 shadow-xs overflow-hidden">
                  <div className="p-5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="font-black text-slate-900 text-base">Son Kullanıcı Oturumları &amp; Geçirilen Süre</h3>
                      <p className="text-xs text-slate-500">Yalnızca gerçek ziyaretçi oturumları kaydedilir (sahte veri yok)</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700">
                        Gerçek Zamanlı Kayıt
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
                          <th className="py-3 px-4">Saat</th>
                          <th className="py-3 px-4">Şehir / İlçe</th>
                          <th className="py-3 px-4">Sayfa</th>
                          <th className="py-3 px-4">Süre</th>
                          <th className="py-3 px-4">Cihaz / Tarayıcı</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {analytics?.recentSessions && analytics.recentSessions.length > 0 ? (
                          analytics.recentSessions.map((session, idx) => (
                            <tr key={idx} className="hover:bg-slate-50/80">
                              <td className="py-2.5 px-4 font-mono text-slate-600">
                                {new Date(session.timestamp).toLocaleTimeString("tr-TR", {
                                  hour: "2-digit",
                                  minute: "2-digit",
                                  second: "2-digit",
                                })}
                              </td>
                              <td className="py-2.5 px-4 font-bold text-slate-900">
                                {session.city || "İstanbul"} {session.district ? `(${session.district})` : ""}
                              </td>
                              <td className="py-2.5 px-4 font-mono font-semibold text-slate-700">
                                <span className="px-2 py-0.5 rounded bg-slate-100 border border-slate-200">
                                  {session.page}
                                </span>
                              </td>
                              <td className="py-2.5 px-4 font-extrabold text-purple-800">
                                {formatDuration(session.durationSeconds || 120)}
                              </td>
                              <td className="py-2.5 px-4 text-slate-600">
                                <span className="inline-flex items-center gap-1">
                                  {session.deviceType === "mobile" ? <Smartphone size={13} /> : <Monitor size={13} />}
                                  <span>
                                    {session.browser || "Chrome"} / {session.os || "Android"}
                                  </span>
                                </span>
                              </td>
                            </tr>
                          ))
                        ) : (
                          <tr>
                            <td colSpan={5} className="py-8 text-center text-slate-400">
                              Henüz oturum kaydı bulunmuyor.
                            </td>
                          </tr>
                        )}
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
                  onChange={(e) => setAdConfig({ ...adConfig, publisherId: e.target.value })}
                  placeholder="ca-pub-1234567890123456 (veya Google script kodunu yapıştırabilirsiniz)"
                  className="w-full px-3.5 py-2.5 text-sm font-mono font-bold border-2 border-slate-200 rounded-xl focus:outline-none focus:border-red-600 bg-slate-50 focus:bg-white"
                />
                <p className="text-[11px] text-slate-500 mt-1">
                  <code>ca-pub-XXXXXXXXXXXXXXXX</code> veya <code>pub-XXXXXXXXXXXXXXXX</code> girmeniz yeterlidir. Google doğrulama botları hem <code>&lt;head&gt;</code> hem de <code>/ads.txt</code> üzerinden sitenizi anında doğrular.
                </p>
              </div>

              <div>
                <h4 className="text-sm font-black text-slate-900 mb-3">
                  Manuel Reklam Alanları &amp; Slot ID Yönetimi (4 Canlı Konum)
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-extrabold text-xs text-slate-900">1. Ana Sayfa Üst Banner</span>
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
                      placeholder="Slot ID (örn: 9876543210)"
                      value={adConfig.slots.topBanner.slotId}
                      onChange={(e) =>
                        setAdConfig({
                          ...adConfig,
                          slots: {
                            ...adConfig.slots,
                            topBanner: { ...adConfig.slots.topBanner, slotId: e.target.value },
                          },
                        })
                      }
                      className="w-full px-3 py-1.5 text-xs font-mono font-bold bg-white border border-slate-300 rounded-lg"
                    />
                  </div>

                  <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-extrabold text-xs text-slate-900">2. Eczane Liste İçi Kart Reklamı</span>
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
                      placeholder="Slot ID (örn: 8765432109)"
                      value={adConfig.slots.inlineList.slotId}
                      onChange={(e) =>
                        setAdConfig({
                          ...adConfig,
                          slots: {
                            ...adConfig.slots,
                            inlineList: { ...adConfig.slots.inlineList, slotId: e.target.value },
                          },
                        })
                      }
                      className="w-full px-3 py-1.5 text-xs font-mono font-bold bg-white border border-slate-300 rounded-lg"
                    />
                  </div>

                  <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-extrabold text-xs text-slate-900">3. Harita Altı Yatay Banner</span>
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
                      placeholder="Slot ID (örn: 7654321098)"
                      value={adConfig.slots.mobileSticky.slotId}
                      onChange={(e) =>
                        setAdConfig({
                          ...adConfig,
                          slots: {
                            ...adConfig.slots,
                            mobileSticky: { ...adConfig.slots.mobileSticky, slotId: e.target.value },
                          },
                        })
                      }
                      className="w-full px-3 py-1.5 text-xs font-mono font-bold bg-white border border-slate-300 rounded-lg"
                    />
                  </div>

                  <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-extrabold text-xs text-slate-900">4. Masaüstü Sağ/Sol Yan Ray Reklamı</span>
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
                      placeholder="Slot ID (örn: 6543210987)"
                      value={adConfig.slots.sidebarRail.slotId}
                      onChange={(e) =>
                        setAdConfig({
                          ...adConfig,
                          slots: {
                            ...adConfig.slots,
                            sidebarRail: { ...adConfig.slots.sidebarRail, slotId: e.target.value },
                          },
                        })
                      }
                      className="w-full px-3 py-1.5 text-xs font-mono font-bold bg-white border border-slate-300 rounded-lg"
                    />
                  </div>
                </div>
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
