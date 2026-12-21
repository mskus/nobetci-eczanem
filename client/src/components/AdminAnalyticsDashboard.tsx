import { useMemo, useState } from "react";
import {
  Users,
  Clock,
  TrendingUp,
  MapPin,
  Smartphone,
  Monitor,
  Tablet,
  Calendar,
  Globe2,
  Search,
  Compass,
  ShieldCheck,
  Download,
  Layers,
  Moon,
  Sun,
  Trash2,
  Languages,
  Cpu,
  AlertTriangle,
  X,
  Loader2,
} from "lucide-react";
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
  buildAnalyticsReport,
  LANGUAGE_LABELS,
  PLATFORM_DISPLAY_LABELS,
  SCREEN_BUCKET_LABELS,
  TRAFFIC_SOURCE_LABELS,
  type AnalyticsPeriodKey,
  type AnalyticsSessionRecord,
  type AnalyticsSummaryReport,
} from "@shared/analyticsSummary";

interface AdminAnalyticsDashboardProps {
  sessions: AnalyticsSessionRecord[];
  fallbackReport: AnalyticsSummaryReport | null;
  loading: boolean;
  isFirebaseAdmin: boolean;
  onClearAnalytics: () => Promise<void> | void;
  onDeleteBatch: (sessionIds: string[], periodLabel: string) => Promise<void> | void;
  onDeleteSession: (sessionId: string) => Promise<void> | void;
}

const PERIOD_OPTIONS: Array<{ key: AnalyticsPeriodKey; label: string }> = [
  { key: "today", label: "Bugün" },
  { key: "7d", label: "Haftalık (7 Gün)" },
  { key: "30d", label: "Aylık (30 Gün)" },
  { key: "all", label: "Tüm Zamanlar" },
];

const ORIGIN_BADGE: Record<string, { label: string; cls: string }> = {
  referrer_query: {
    label: "Arama Motoru",
    cls: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  utm_term: {
    label: "UTM / Sorgu",
    cls: "bg-amber-50 text-amber-700 border-amber-200",
  },
  seo_landing: {
    label: "SEO Giriş",
    cls: "bg-blue-50 text-blue-700 border-blue-200",
  },
  site_search: {
    label: "Site İçi",
    cls: "bg-purple-50 text-purple-700 border-purple-200",
  },
};

function formatDuration(sec: number): string {
  const s = Math.max(0, Math.round(sec || 0));
  if (s < 60) return `${s} sn`;
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m} dk ${r} sn`;
}

function sortedEntries(map: Record<string, number> | undefined, limit = 10): Array<[string, number]> {
  return Object.entries(map || {})
    .filter(([, count]) => count > 0)
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit);
}

function escapeCsvCell(val: unknown): string {
  const str = String(val ?? "").replace(/"/g, '""');
  return `"${str}"`;
}

export default function AdminAnalyticsDashboard({
  sessions,
  fallbackReport,
  loading,
  isFirebaseAdmin,
  onClearAnalytics,
  onDeleteBatch,
  onDeleteSession,
}: AdminAnalyticsDashboardProps) {
  const [period, setPeriod] = useState<AnalyticsPeriodKey>("30d");
  const [trendMode, setTrendMode] = useState<"daily" | "weekly" | "monthly">("daily");
  const [langTab, setLangTab] = useState<"site" | "browser">("site");
  const [geoTab, setGeoTab] = useState<"cities" | "districts">("cities");
  const [techTab, setTechTab] = useState<"os" | "browser" | "platform" | "screen">("os");
  const [pageTab, setPageTab] = useState<"landing" | "pageviews">("landing");
  const [searchTab, setSearchTab] = useState<"entry" | "site">("entry");
  const [sessionFilter, setSessionFilter] = useState("");
  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [deletingAll, setDeletingAll] = useState(false);
  const [deletingSessionId, setDeletingSessionId] = useState<string | null>(null);

  const report = useMemo<AnalyticsSummaryReport>(() => {
    if (sessions.length > 0) {
      return buildAnalyticsReport(sessions, period);
    }
    if (fallbackReport) {
      return fallbackReport;
    }
    return buildAnalyticsReport([], period);
  }, [sessions, fallbackReport, period]);

  const trendData = useMemo(() => {
    if (trendMode === "weekly") return report.weeklyTrend;
    if (trendMode === "monthly") return report.monthlyTrend;
    return report.dailyTrend;
  }, [report, trendMode]);

  const devicePieData = useMemo(
    () =>
      [
        { name: "Mobil", value: report.devices.mobile, color: "#dc2626" },
        { name: "Masaüstü", value: report.devices.desktop, color: "#2563eb" },
        { name: "Tablet", value: report.devices.tablet, color: "#7c3aed" },
      ].filter((d) => d.value > 0),
    [report.devices]
  );

  const cityChartData = useMemo(
    () =>
      sortedEntries(report.cities, 10).map(([name, count]) => ({
        name,
        count,
      })),
    [report.cities]
  );

  const districtEntries = useMemo(() => sortedEntries(report.districts, 12), [report.districts]);
  const trafficEntries = useMemo(() => sortedEntries(report.trafficSources, 9), [report.trafficSources]);
  const referrerEntries = useMemo(() => sortedEntries(report.referrerDomains, 8), [report.referrerDomains]);
  const utmEntries = useMemo(() => sortedEntries(report.utmCampaigns, 6), [report.utmCampaigns]);

  const activeLangEntries = useMemo(() => {
    const raw = langTab === "site" ? report.languages : report.browserLanguages;
    return sortedEntries(raw, 12).map(([code, count]) => ({
      code,
      label: langTab === "site" ? LANGUAGE_LABELS[code] || code.toUpperCase() : code,
      count,
    }));
  }, [report.languages, report.browserLanguages, langTab]);

  const activeTechEntries = useMemo(() => {
    if (techTab === "os") {
      return sortedEntries(report.osBreakdown, 8).map(([k, count]) => ({ label: k, count }));
    }
    if (techTab === "browser") {
      return sortedEntries(report.browsers, 8).map(([k, count]) => ({ label: k, count }));
    }
    if (techTab === "platform") {
      return sortedEntries(report.platforms, 6).map(([k, count]) => ({
        label: PLATFORM_DISPLAY_LABELS[k] || k,
        count,
      }));
    }
    return sortedEntries(report.screenBuckets, 6).map(([k, count]) => ({
      label: SCREEN_BUCKET_LABELS[k] || k,
      count,
    }));
  }, [report.osBreakdown, report.browsers, report.platforms, report.screenBuckets, techTab]);

  const activePageEntries = useMemo(() => {
    const src = pageTab === "landing" ? report.landingPages : report.pageviews;
    return sortedEntries(src, 10);
  }, [report.landingPages, report.pageviews, pageTab]);

  const filteredSessions = useMemo(() => {
    const q = sessionFilter.trim().toLocaleLowerCase("tr-TR");
    if (!q) return report.recentSessions;
    return report.recentSessions.filter((s) => {
      const hay = [
        s.city,
        s.district,
        s.lang,
        s.browserLang,
        s.page,
        s.landingPage,
        s.trafficSource ? TRAFFIC_SOURCE_LABELS[s.trafficSource] || s.trafficSource : "",
        s.referrerDomain,
        s.entrySearchTerm,
        s.siteSearchTerm,
        s.browser,
        s.os,
        s.platform,
        s.deviceType,
      ]
        .filter(Boolean)
        .join(" ")
        .toLocaleLowerCase("tr-TR");
      return hay.includes(q);
    });
  }, [report.recentSessions, sessionFilter]);

  const nightShiftCount = useMemo(
    () =>
      report.hourlyDistribution
        .filter((h) => h.isNightShift)
        .reduce((acc, item) => acc + item.visitors, 0),
    [report.hourlyDistribution]
  );
  const nightShiftPct =
    report.periodVisitors > 0 ? Math.round((nightShiftCount / report.periodVisitors) * 100) : 0;

  const handleExportCsv = () => {
    const headers = [
      "Tarih (TR)",
      "Şehir",
      "İlçe",
      "Site Dili",
      "Tarayıcı Dili",
      "Trafik Kaynağı",
      "Referans Domain",
      "Giriş Araması / Niyeti",
      "Site İçi Arama",
      "İlk Giriş Sayfası",
      "Son Sayfa",
      "Sayfa Sayısı",
      "Süre (sn)",
      "Cihaz",
      "İşletim Sistemi",
      "Tarayıcı",
      "Platform",
    ];
    const rows = filteredSessions.map((s) => [
      new Date(s.timestamp).toLocaleString("tr-TR", { timeZone: "Europe/Istanbul" }),
      s.city || "",
      s.district || "",
      s.lang || "tr",
      s.browserLang || "",
      s.trafficSource ? TRAFFIC_SOURCE_LABELS[s.trafficSource] || s.trafficSource : "direct",
      s.referrerDomain || "direct",
      s.entrySearchTerm || "",
      s.siteSearchTerm || "",
      s.landingPage || s.page,
      s.page,
      s.pageCount || 1,
      s.durationSeconds || 0,
      s.deviceType,
      s.os || "",
      s.browser || "",
      s.platform || "web",
    ]);
    const csv =
      "\uFEFF" +
      [headers.map(escapeCsvCell).join(","), ...rows.map((r) => r.map(escapeCsvCell).join(","))].join(
        "\n"
      );
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `nobetcieczane-kvkk-analitik-${period}-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  if (loading && sessions.length === 0 && !fallbackReport) {
    return (
      <div className="p-10 text-center text-sm font-bold text-slate-500">
        Detaylı istatistikler yükleniyor...
      </div>
    );
  }

  const totalForPct = Math.max(1, report.periodVisitors);

  return (
    <div className="space-y-6">
      {/* KVKK Uyumluluk Şeridi + Dönem Filtresi */}
      <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center shrink-0">
            <ShieldCheck size={18} />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs sm:text-sm font-black text-slate-900">
                KVKK Uyumlu Anonim Ziyaretçi Analitiği
              </span>
              <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200">
                Sıfır IP · Sıfır Kişisel Veri
              </span>
            </div>
            <p className="text-[11px] text-slate-500 mt-0.5">
              IP adresi, e-posta, telefon veya kalıcı takip çerezi tutulmaz. Arama sorguları kişisel veri filtresinden otomatik temizlenir · Türkiye saati (UTC+3).
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div className="inline-flex p-1 rounded-xl bg-slate-100 border border-slate-200">
            {PERIOD_OPTIONS.map((opt) => (
              <button
                key={opt.key}
                type="button"
                onClick={() => setPeriod(opt.key)}
                className={`px-3 py-1.5 rounded-lg text-xs font-black transition-all cursor-pointer ${
                  period === opt.key
                    ? "bg-slate-900 text-white shadow-2xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={handleExportCsv}
            className="px-3 py-2 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <Download size={14} />
            <span>CSV</span>
          </button>
          <button
            type="button"
            onClick={() => setResetModalOpen(true)}
            disabled={report.totalVisitors === 0 && sessions.length === 0}
            className="px-3 py-2 rounded-xl bg-red-600 hover:bg-red-700 disabled:opacity-45 text-white text-xs font-black flex items-center gap-1.5 cursor-pointer transition-colors shadow-2xs"
          >
            <Trash2 size={14} />
            <span>İstatistikleri Sıfırla / Sil</span>
          </button>
        </div>
      </div>

      {/* İstatistik Sıfırlama / Silme Onay Penceresi */}
      {resetModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="İstatistikleri Sıfırla veya Sil"
        >
          <div className="w-full max-w-md rounded-2xl bg-white border border-slate-200 shadow-2xl p-5 sm:p-6 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-red-50 border border-red-200 text-red-600 flex items-center justify-center shrink-0">
                  <AlertTriangle size={20} />
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-900">
                    İstatistikleri Sıfırla / Sil
                  </h3>
                  <p className="text-xs text-slate-500">
                    Bu işlem hem Firestore bulut veritabanından hem sunucu kaydından kalıcı olarak siler.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => !deletingAll && setResetModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                aria-label="Kapat"
              >
                <X size={16} />
              </button>
            </div>

            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1">
              <div className="flex justify-between">
                <span className="text-slate-600 font-semibold">Toplam Kayıtlı Oturum:</span>
                <span className="font-black text-slate-900">{report.totalVisitors}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600 font-semibold">
                  Seçili Dönem ({PERIOD_OPTIONS.find((o) => o.key === period)?.label}):
                </span>
                <span className="font-black text-red-700">{report.periodVisitors} oturum</span>
              </div>
            </div>

            <div className="space-y-2.5">
              {period !== "all" && report.recentSessions.length > 0 && (
                <button
                  type="button"
                  disabled={deletingAll}
                  onClick={async () => {
                    setDeletingAll(true);
                    try {
                      const periodLabel =
                        PERIOD_OPTIONS.find((o) => o.key === period)?.label || "Seçili dönem";
                      const ids = report.recentSessions.map((s) => s.sessionId);
                      await onDeleteBatch(ids, periodLabel);
                      setResetModalOpen(false);
                    } finally {
                      setDeletingAll(false);
                    }
                  }}
                  className="w-full py-2.5 px-4 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 text-xs font-black flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                >
                  {deletingAll ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
                  <span>
                    Sadece {PERIOD_OPTIONS.find((o) => o.key === period)?.label} Kayıtlarını Sil (
                    {report.recentSessions.length})
                  </span>
                </button>
              )}

              <button
                type="button"
                disabled={deletingAll}
                onClick={async () => {
                  setDeletingAll(true);
                  try {
                    await onClearAnalytics();
                    setResetModalOpen(false);
                  } finally {
                    setDeletingAll(false);
                  }
                }}
                className="w-full py-2.5 px-4 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-black flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 shadow-xs"
              >
                {deletingAll ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
                <span>Tüm İstatistikleri Kalıcı Olarak Sıfırla</span>
              </button>

              <button
                type="button"
                disabled={deletingAll}
                onClick={() => setResetModalOpen(false)}
                className="w-full py-2 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
              >
                Vazgeç
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 6'lı Özet KPI Kartları (Günlük / Haftalık / Aylık / Dönem / Süre / Mobil) */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3.5">
        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-1.5">
            <span className="text-[11px] font-black uppercase tracking-wider">Bugün</span>
            <Users size={15} className="text-blue-600" />
          </div>
          <div className="text-2xl font-black text-slate-900">
            {report.todayVisitors.toLocaleString("tr-TR")}
          </div>
          <p className="text-[11px] text-slate-500 font-medium mt-0.5">Günlük tekil oturum</p>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-1.5">
            <span className="text-[11px] font-black uppercase tracking-wider">Son 7 Gün</span>
            <TrendingUp size={15} className="text-indigo-600" />
          </div>
          <div className="text-2xl font-black text-slate-900">
            {report.thisWeekVisitors.toLocaleString("tr-TR")}
          </div>
          <p className="text-[11px] text-slate-500 font-medium mt-0.5">Haftalık tekil oturum</p>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-1.5">
            <span className="text-[11px] font-black uppercase tracking-wider">Bu Ay</span>
            <Calendar size={15} className="text-emerald-600" />
          </div>
          <div className="text-2xl font-black text-slate-900">
            {report.thisMonthVisitors.toLocaleString("tr-TR")}
          </div>
          <p className="text-[11px] text-emerald-700 font-semibold mt-0.5">
            Toplam {report.totalVisitors.toLocaleString("tr-TR")} kayıt
          </p>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-1.5">
            <span className="text-[11px] font-black uppercase tracking-wider">Sayfa Hitleri</span>
            <Layers size={15} className="text-amber-600" />
          </div>
          <div className="text-2xl font-black text-slate-900">
            {report.periodPageviews.toLocaleString("tr-TR")}
          </div>
          <p className="text-[11px] text-slate-500 font-medium mt-0.5">
            Ort. {report.avgPagesPerSession} sayfa / oturum
          </p>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-1.5">
            <span className="text-[11px] font-black uppercase tracking-wider">Ort. Süre</span>
            <Clock size={15} className="text-purple-600" />
          </div>
          <div className="text-2xl font-black text-purple-900">
            {formatDuration(report.avgDurationSeconds)}
          </div>
          <p className="text-[11px] text-purple-700 font-medium mt-0.5">Aktif oturum süresi</p>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-1.5">
            <span className="text-[11px] font-black uppercase tracking-wider">Mobil Oranı</span>
            <Smartphone size={15} className="text-rose-600" />
          </div>
          <div className="text-2xl font-black text-rose-900">%{report.mobileSharePercent}</div>
          <p className="text-[11px] text-slate-500 font-medium mt-0.5">
            {report.devices.mobile} tel · {report.devices.desktop} PC · {report.devices.tablet} tab
          </p>
        </div>
      </div>

      {/* Satır 1: Günlük / Haftalık / Aylık Trend + 24 Saatlik Türkiye Yoğunluğu */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <div className="xl:col-span-7 p-5 sm:p-6 rounded-2xl bg-white border border-slate-200 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4 pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <TrendingUp className="text-emerald-600" size={18} />
              <h3 className="font-black text-slate-900 text-sm sm:text-base">
                Ziyaretçi &amp; Sayfa Görüntüleme Trendi
              </h3>
            </div>
            <div className="inline-flex p-0.5 rounded-lg bg-slate-100 border border-slate-200">
              {(
                [
                  { id: "daily", label: "Günlük (14G)" },
                  { id: "weekly", label: "Haftalık (8H)" },
                  { id: "monthly", label: "Aylık (6A)" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setTrendMode(tab.id)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-black cursor-pointer transition-all ${
                    trendMode === tab.id
                      ? "bg-white text-slate-900 shadow-2xs"
                      : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trendData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="gradVisitorsV2" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#dc2626" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#dc2626" stopOpacity={0.02} />
                  </linearGradient>
                  <linearGradient id="gradPageviewsV2" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563eb" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#2563eb" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="label" tick={{ fontSize: 10, fill: "#475569" }} />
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
                  fill="url(#gradVisitorsV2)"
                />
                <Area
                  type="monotone"
                  dataKey="pageviews"
                  name="Sayfa Görüntüleme"
                  stroke="#2563eb"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#gradPageviewsV2)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="xl:col-span-5 p-5 sm:p-6 rounded-2xl bg-white border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between gap-2 mb-4 pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <Moon className="text-red-600" size={18} />
              <h3 className="font-black text-slate-900 text-sm sm:text-base">
                Saatlik Yoğunluk (TR Saati)
              </h3>
            </div>
            <span className="text-[11px] font-bold text-slate-600 inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-red-600 inline-block" />
              Gece Nöbeti %{nightShiftPct}
            </span>
          </div>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={report.hourlyDistribution}
                margin={{ top: 6, right: 4, left: -24, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis
                  dataKey="hour"
                  tick={{ fontSize: 9, fill: "#475569" }}
                  interval={2}
                />
                <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: "#475569" }} />
                <Tooltip
                  contentStyle={{
                    borderRadius: "12px",
                    border: "1px solid #cbd5e1",
                    fontSize: "12px",
                  }}
                />
                <Bar dataKey="visitors" name="Oturum" radius={[4, 4, 0, 0]}>
                  {report.hourlyDistribution.map((entry) => (
                    <Cell
                      key={entry.hour}
                      fill={entry.isNightShift ? "#dc2626" : "#3b82f6"}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-2 flex items-center justify-between text-[11px] text-slate-500 font-semibold">
            <span className="inline-flex items-center gap-1 text-red-700">
              <Moon size={12} /> 19:00–08:59 Nöbet Saatleri
            </span>
            <span className="inline-flex items-center gap-1 text-blue-700">
              <Sun size={12} /> 09:00–18:59 Gündüz
            </span>
          </div>
        </div>
      </div>

      {/* Satır 2: Trafik Kaynakları & Hangi Arama ile Girildi */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Trafik Kaynakları + Referans Domain + UTM */}
        <div className="p-5 sm:p-6 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <Compass className="text-blue-600" size={18} />
              <h3 className="font-black text-slate-900 text-sm sm:text-base">
                Giriş Kanalları &amp; Trafik Kaynakları
              </h3>
            </div>
            <span className="text-xs text-slate-400 font-bold">
              {report.periodVisitors} oturum
            </span>
          </div>

          {trafficEntries.length > 0 ? (
            <div className="space-y-2.5">
              {trafficEntries.map(([key, count]) => {
                const pct = Math.round((count / totalForPct) * 100);
                return (
                  <div key={key} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-slate-800">
                        {TRAFFIC_SOURCE_LABELS[key] || key}
                      </span>
                      <span className="font-black text-slate-700">
                        {count} <span className="text-slate-400 font-semibold">(%{pct})</span>
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-blue-600 transition-all"
                        style={{ width: `${Math.max(4, pct)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="py-8 text-center text-xs text-slate-400">
              Seçili dönem için trafik kaynağı verisi bulunmuyor.
            </div>
          )}

          {referrerEntries.length > 0 && (
            <div className="pt-3 border-t border-slate-100">
              <div className="text-[11px] font-black uppercase tracking-wider text-slate-500 mb-2">
                Referans Alan Adları (Domain)
              </div>
              <div className="flex flex-wrap gap-1.5">
                {referrerEntries.map(([dom, cnt]) => (
                  <span
                    key={dom}
                    className="px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200 text-[11px] font-bold text-slate-700"
                  >
                    {dom === "direct" ? "Doğrudan" : dom}{" "}
                    <span className="text-slate-400">({cnt})</span>
                  </span>
                ))}
              </div>
            </div>
          )}

          {utmEntries.length > 0 && (
            <div className="pt-3 border-t border-slate-100">
              <div className="text-[11px] font-black uppercase tracking-wider text-slate-500 mb-2">
                UTM Kampanyaları
              </div>
              <div className="space-y-1">
                {utmEntries.map(([label, cnt]) => (
                  <div
                    key={label}
                    className="flex items-center justify-between text-xs px-2.5 py-1.5 rounded-lg bg-amber-50/70 border border-amber-200/70"
                  >
                    <span className="font-mono font-bold text-amber-900 truncate">{label}</span>
                    <span className="font-black text-amber-800 ml-2">{cnt}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Hangi Arama ile Girildi & Site İçi Aramalar */}
        <div className="p-5 sm:p-6 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <Search className="text-emerald-600" size={18} />
              <h3 className="font-black text-slate-900 text-sm sm:text-base">
                Hangi Arama ile Girildi &amp; Site İçi Aramalar
              </h3>
            </div>
            <div className="inline-flex p-0.5 rounded-lg bg-slate-100 border border-slate-200">
              <button
                type="button"
                onClick={() => setSearchTab("entry")}
                className={`px-2.5 py-1 rounded-md text-[11px] font-black cursor-pointer ${
                  searchTab === "entry"
                    ? "bg-white text-slate-900 shadow-2xs"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                Giriş Aramaları ({report.entrySearches.length})
              </button>
              <button
                type="button"
                onClick={() => setSearchTab("site")}
                className={`px-2.5 py-1 rounded-md text-[11px] font-black cursor-pointer ${
                  searchTab === "site"
                    ? "bg-white text-slate-900 shadow-2xs"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                Site İçi ({report.siteSearches.length})
              </button>
            </div>
          </div>

          <p className="text-[11px] text-slate-500 leading-relaxed">
            {searchTab === "entry"
              ? "Arama motoru sorgu parametresi (Yandex/Bing/UTM) veya Google HTTPS gizliliği nedeniyle ziyaretçinin düştüğü SEO giriş sayfasının arama niyeti gösterilir."
              : "Ziyaretçilerin İlaç Rehberi, Turist İlaç Rehberi ve Hastane arama kutularına yazdığı KVKK-temizlenmiş terimler."}
          </p>

          {(() => {
            const items = searchTab === "entry" ? report.entrySearches : report.siteSearches;
            if (items.length === 0) {
              return (
                <div className="py-10 text-center text-xs text-slate-400">
                  {searchTab === "entry"
                    ? "Henüz giriş araması kaydı bulunmuyor."
                    : "Henüz site içi arama kaydı bulunmuyor."}
                </div>
              );
            }
            const maxCnt = Math.max(1, items[0]?.count || 1);
            return (
              <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                {items.slice(0, 15).map((item, i) => {
                  const badge = ORIGIN_BADGE[item.origin] || ORIGIN_BADGE.seo_landing;
                  const widthPct = Math.max(6, Math.round((item.count / maxCnt) * 100));
                  return (
                    <div
                      key={`${item.origin}-${item.term}-${i}`}
                      className="p-2.5 rounded-xl bg-slate-50/80 border border-slate-100 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="font-bold text-slate-900 truncate">{item.term}</span>
                          <span
                            className={`shrink-0 text-[10px] font-black px-1.5 py-0.5 rounded border ${badge.cls}`}
                          >
                            {badge.label}
                          </span>
                        </div>
                        <span className="font-black text-slate-800 shrink-0">{item.count}</span>
                      </div>
                      <div className="h-1.5 rounded-full bg-slate-200/70 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-emerald-600"
                          style={{ width: `${widthPct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            );
          })()}
        </div>
      </div>

      {/* Satır 3: Dil Dağılımı (15 Dil + Tarayıcı Dili) + Şehir & İlçe Yoğunluğu */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="p-5 sm:p-6 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <Languages className="text-indigo-600" size={18} />
              <h3 className="font-black text-slate-900 text-sm sm:text-base">
                Kullanıcı Dil Dağılımı
              </h3>
            </div>
            <div className="inline-flex p-0.5 rounded-lg bg-slate-100 border border-slate-200">
              <button
                type="button"
                onClick={() => setLangTab("site")}
                className={`px-2.5 py-1 rounded-md text-[11px] font-black cursor-pointer ${
                  langTab === "site"
                    ? "bg-white text-slate-900 shadow-2xs"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                Site Dili (15 Dil)
              </button>
              <button
                type="button"
                onClick={() => setLangTab("browser")}
                className={`px-2.5 py-1 rounded-md text-[11px] font-black cursor-pointer ${
                  langTab === "browser"
                    ? "bg-white text-slate-900 shadow-2xs"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                Tarayıcı Dili
              </button>
            </div>
          </div>

          {activeLangEntries.length > 0 ? (
            <div className="space-y-2.5 max-h-68 overflow-y-auto pr-1">
              {activeLangEntries.map((item) => {
                const pct = Math.round((item.count / totalForPct) * 100);
                return (
                  <div key={item.code} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-slate-800 flex items-center gap-1.5">
                        <Globe2 size={13} className="text-indigo-500" />
                        {item.label}
                      </span>
                      <span className="font-black text-slate-700">
                        {item.count} <span className="text-slate-400 font-semibold">(%{pct})</span>
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-indigo-600"
                        style={{ width: `${Math.max(4, pct)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="py-10 text-center text-xs text-slate-400">
              Seçili dönem için dil verisi bulunmuyor.
            </div>
          )}
        </div>

        {/* Konum: Şehirler & İlçeler */}
        <div className="p-5 sm:p-6 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <MapPin className="text-red-600" size={18} />
              <h3 className="font-black text-slate-900 text-sm sm:text-base">
                Şehir &amp; İlçe Bazlı Ziyaretler
              </h3>
            </div>
            <div className="inline-flex p-0.5 rounded-lg bg-slate-100 border border-slate-200">
              <button
                type="button"
                onClick={() => setGeoTab("cities")}
                className={`px-2.5 py-1 rounded-md text-[11px] font-black cursor-pointer ${
                  geoTab === "cities"
                    ? "bg-white text-slate-900 shadow-2xs"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                Şehirler
              </button>
              <button
                type="button"
                onClick={() => setGeoTab("districts")}
                className={`px-2.5 py-1 rounded-md text-[11px] font-black cursor-pointer ${
                  geoTab === "districts"
                    ? "bg-white text-slate-900 shadow-2xs"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                İlçeler ({districtEntries.length})
              </button>
            </div>
          </div>

          {geoTab === "cities" ? (
            cityChartData.length > 0 ? (
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={cityChartData}
                    layout="vertical"
                    margin={{ top: 4, right: 20, left: 10, bottom: 4 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                    <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: "#475569" }} />
                    <YAxis
                      dataKey="name"
                      type="category"
                      width={96}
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
                Henüz şehir kaydı bulunmuyor.
              </div>
            )
          ) : districtEntries.length > 0 ? (
            <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
              {districtEntries.map(([label, cnt]) => {
                const maxC = Math.max(1, districtEntries[0]?.[1] || 1);
                const w = Math.max(6, Math.round((cnt / maxC) * 100));
                return (
                  <div key={label} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-slate-800">{label}</span>
                      <span className="font-black text-slate-700">{cnt}</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden">
                      <div className="h-full rounded-full bg-red-600" style={{ width: `${w}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="h-64 flex items-center justify-center text-xs text-slate-400">
              Henüz ilçe seçimi kaydı bulunmuyor.
            </div>
          )}
        </div>
      </div>

      {/* Satır 4: Cihaz / OS / Tarayıcı / Platform + Giriş & Popüler Sayfalar */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="p-5 sm:p-6 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <Cpu className="text-rose-600" size={18} />
              <h3 className="font-black text-slate-900 text-sm sm:text-base">
                Cihaz, İşletim Sistemi, Tarayıcı &amp; Platform
              </h3>
            </div>
            <div className="inline-flex p-0.5 rounded-lg bg-slate-100 border border-slate-200">
              {(
                [
                  { id: "os", label: "OS" },
                  { id: "browser", label: "Tarayıcı" },
                  { id: "platform", label: "Platform" },
                  { id: "screen", label: "Ekran" },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTechTab(t.id)}
                  className={`px-2 py-1 rounded-md text-[11px] font-black cursor-pointer ${
                    techTab === t.id
                      ? "bg-white text-slate-900 shadow-2xs"
                      : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
            <div className="sm:col-span-5 h-48">
              {devicePieData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={devicePieData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={40}
                      outerRadius={66}
                      paddingAngle={4}
                    >
                      {devicePieData.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend wrapperStyle={{ fontSize: "11px" }} />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex items-center justify-center text-xs text-slate-400">
                  Cihaz verisi yok
                </div>
              )}
            </div>

            <div className="sm:col-span-7 space-y-2">
              {activeTechEntries.length > 0 ? (
                activeTechEntries.map((item) => {
                  const pct = Math.round((item.count / totalForPct) * 100);
                  return (
                    <div key={item.label} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-slate-800 truncate">{item.label}</span>
                        <span className="font-black text-slate-700 shrink-0 ml-2">
                          {item.count} <span className="text-slate-400 font-semibold">(%{pct})</span>
                        </span>
                      </div>
                      <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-rose-600"
                          style={{ width: `${Math.max(4, pct)}%` }}
                        />
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="py-6 text-center text-xs text-slate-400">
                  Bu kırılımda henüz veri yok.
                </div>
              )}
            </div>
          </div>
        </div>

        {/* İlk Giriş (Landing) & Popüler Sayfalar */}
        <div className="p-5 sm:p-6 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <Layers className="text-blue-600" size={18} />
              <h3 className="font-black text-slate-900 text-sm sm:text-base">
                Sayfa Performansı
              </h3>
            </div>
            <div className="inline-flex p-0.5 rounded-lg bg-slate-100 border border-slate-200">
              <button
                type="button"
                onClick={() => setPageTab("landing")}
                className={`px-2.5 py-1 rounded-md text-[11px] font-black cursor-pointer ${
                  pageTab === "landing"
                    ? "bg-white text-slate-900 shadow-2xs"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                İlk Giriş (Landing)
              </button>
              <button
                type="button"
                onClick={() => setPageTab("pageviews")}
                className={`px-2.5 py-1 rounded-md text-[11px] font-black cursor-pointer ${
                  pageTab === "pageviews"
                    ? "bg-white text-slate-900 shadow-2xs"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                Toplam Görüntüleme
              </button>
            </div>
          </div>

          {activePageEntries.length > 0 ? (
            <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
              {activePageEntries.map(([pg, cnt]) => {
                const maxC = Math.max(1, activePageEntries[0]?.[1] || 1);
                const w = Math.max(5, Math.round((cnt / maxC) * 100));
                return (
                  <div key={pg} className="space-y-1">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-mono font-semibold text-slate-800 truncate">{pg}</span>
                      <span className="font-black text-blue-700 shrink-0">{cnt}</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden">
                      <div className="h-full rounded-full bg-blue-600" style={{ width: `${w}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="py-10 text-center text-xs text-slate-400">
              Henüz sayfa verisi bulunmuyor.
            </div>
          )}
        </div>
      </div>

      {/* Satır 5: Genişletilmiş Anonim Oturum Logları */}
      <div className="rounded-2xl bg-white border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-black text-slate-900 text-base">
              Detaylı Anonim Oturum Kayıtları
            </h3>
            <p className="text-xs text-slate-500">
              Şehir, dil, trafik kaynağı, giriş/site araması, sayfa akışı ve cihaz bilgisi · IP adresi kaydedilmez
            </p>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <input
              type="search"
              value={sessionFilter}
              onChange={(e) => setSessionFilter(e.target.value)}
              placeholder="Şehir, dil, arama, kaynak, cihaz..."
              className="px-3 py-1.5 text-xs font-semibold border border-slate-300 rounded-lg focus:outline-none focus:border-slate-700 w-56"
            />
            <span className="text-xs font-bold px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700">
              {isFirebaseAdmin ? "Firestore + Sunucu" : "Sunucu Kaydı"} ({filteredSessions.length})
            </span>
            <button
              type="button"
              onClick={() => setResetModalOpen(true)}
              className="text-xs font-bold px-2.5 py-1 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 cursor-pointer transition-colors inline-flex items-center gap-1"
            >
              <Trash2 size={12} />
              <span>Tümünü Sıfırla</span>
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-extrabold uppercase text-[10px]">
              <tr>
                <th className="py-3 px-3.5">Tarih (TR)</th>
                <th className="py-3 px-3.5">Konum</th>
                <th className="py-3 px-3.5">Dil</th>
                <th className="py-3 px-3.5">Kaynak &amp; Arama</th>
                <th className="py-3 px-3.5">Giriş → Sayfa</th>
                <th className="py-3 px-3.5">Cihaz / OS / Tarayıcı</th>
                <th className="py-3 px-3.5">Süre</th>
                <th className="py-3 px-3 text-right">Sil</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredSessions.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-slate-400">
                    Eşleşen anonim oturum kaydı bulunmuyor.
                  </td>
                </tr>
              ) : (
                filteredSessions.map((s, idx) => {
                  const srcLabel = s.trafficSource
                    ? TRAFFIC_SOURCE_LABELS[s.trafficSource] || s.trafficSource
                    : "Doğrudan Giriş";
                  const langCode = (s.lang || "tr").toUpperCase();
                  const platLabel = s.platform
                    ? PLATFORM_DISPLAY_LABELS[s.platform] || s.platform
                    : "Web";
                  return (
                    <tr key={`${s.sessionId}-${idx}`} className="hover:bg-slate-50/80 align-top">
                      <td className="py-2.5 px-3.5 font-mono text-slate-600 whitespace-nowrap">
                        {new Date(s.timestamp).toLocaleString("tr-TR", {
                          timeZone: "Europe/Istanbul",
                          day: "2-digit",
                          month: "2-digit",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </td>
                      <td className="py-2.5 px-3.5 font-bold text-slate-900 whitespace-nowrap">
                        {s.city || "Belirtilmedi"}
                        {s.district ? (
                          <span className="block text-[11px] font-medium text-slate-500">
                            {s.district}
                          </span>
                        ) : null}
                      </td>
                      <td className="py-2.5 px-3.5 whitespace-nowrap">
                        <span className="inline-block px-2 py-0.5 rounded bg-indigo-50 text-indigo-800 border border-indigo-200 font-black text-[10px]">
                          {langCode}
                        </span>
                        {s.browserLang ? (
                          <span className="block text-[10px] text-slate-400 font-mono mt-0.5">
                            {s.browserLang}
                          </span>
                        ) : null}
                      </td>
                      <td className="py-2.5 px-3.5 max-w-[230px]">
                        <div className="font-bold text-slate-800 truncate">{srcLabel}</div>
                        {s.entrySearchTerm ? (
                          <div className="text-[11px] text-emerald-700 font-semibold truncate">
                            Giriş: {s.entrySearchTerm}
                          </div>
                        ) : null}
                        {s.siteSearchTerm ? (
                          <div className="text-[11px] text-purple-700 font-semibold truncate">
                            Site içi: {s.siteSearchTerm}
                          </div>
                        ) : null}
                      </td>
                      <td className="py-2.5 px-3.5 font-mono text-[11px] text-slate-700 max-w-[220px]">
                        {s.landingPage && s.landingPage !== s.page ? (
                          <div className="text-[10px] text-slate-400 truncate">
                            {s.landingPage} →
                          </div>
                        ) : null}
                        <span className="inline-block px-1.5 py-0.5 rounded bg-slate-100 border border-slate-200 truncate max-w-full">
                          {s.page}
                        </span>
                      </td>
                      <td className="py-2.5 px-3.5 text-slate-700 whitespace-nowrap">
                        <div className="inline-flex items-center gap-1 font-semibold">
                          {s.deviceType === "mobile" ? (
                            <Smartphone size={13} className="text-rose-600" />
                          ) : s.deviceType === "tablet" ? (
                            <Tablet size={13} className="text-purple-600" />
                          ) : (
                            <Monitor size={13} className="text-blue-600" />
                          )}
                          <span>
                            {s.os || "OS"} · {s.browser || "Tarayıcı"}
                          </span>
                        </div>
                        <div className="text-[10px] text-slate-400">{platLabel}</div>
                      </td>
                      <td className="py-2.5 px-3.5 whitespace-nowrap">
                        <div className="font-extrabold text-purple-800">
                          {formatDuration(s.durationSeconds || 0)}
                        </div>
                        <div className="text-[10px] text-slate-400 font-semibold">
                          {s.pageCount || 1} sayfa
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-right whitespace-nowrap">
                        <button
                          type="button"
                          disabled={deletingSessionId === s.sessionId}
                          onClick={async () => {
                            setDeletingSessionId(s.sessionId);
                            try {
                              await onDeleteSession(s.sessionId);
                            } finally {
                              setDeletingSessionId(null);
                            }
                          }}
                          title="Bu oturum kaydını sil"
                          aria-label="Oturum kaydını sil"
                          className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer disabled:opacity-50"
                        >
                          {deletingSessionId === s.sessionId ? (
                            <Loader2 size={14} className="animate-spin text-red-600" />
                          ) : (
                            <Trash2 size={14} />
                          )}
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
