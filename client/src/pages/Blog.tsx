import { useState, useMemo, useEffect, useCallback, useRef } from "react";
import { Link } from "wouter";
import {
  ArrowRight,
  Search,
  MapPin,
  CheckCircle2,
  Pill,
  Calculator,
  ChevronDown,
  ChevronUp,
  FileText,
  ShieldAlert,
  X,
  Loader2,
} from "lucide-react";
import { MEDICINES_DATABASE, type MedicineItem } from "@/lib/medicineData";
import { PAINKILLER_GUIDE } from "@/lib/painkillerData";
import { HEALTH_EDITORIAL_GUIDES } from "@shared/editorialGuides";
import { InContentAd } from "@/components/SiteLayout";
import { trackSiteSearch } from "@/lib/analyticsTracker";

interface PortalMedicineItem {
  id: string;
  barcode: string;
  name: string;
  activeIngredient: string;
  category: string;
  prescriptionType: string;
  isOtc: boolean;
  isReimbursedBySGK: boolean;
  publicSalePrice: number | null;
  publicBasePrice: number | null;
  patientCopayEstimated: number | null;
  manufacturer: string;
  indications: string;
  usageInstructions: string;
  prescriptionWarning: string;
  atcCode?: string;
  usageRoute?: string;
  sgkEquivalentGroup?: string | null;
  sgkPublicNo?: string | null;
  source?: "curated" | "titck-sgk-online";
}

interface CatalogStats {
  total: number;
  otc: number;
  rx: number;
  sgk: number;
  priced: number;
}

interface CategoryCount {
  name: string;
  count: number;
}

type PrescriptionFilter = "all" | "otc" | "rx";
type SortOption = "default" | "price-asc" | "price-desc" | "name-asc";

const PAGE_LIMIT = 50;

function toPortalItem(med: MedicineItem): PortalMedicineItem {
  return {
    ...med,
    isOtc: med.prescriptionType.includes("Reçetesiz"),
    source: "curated",
  };
}

const LOCAL_FALLBACK_ITEMS: PortalMedicineItem[] = MEDICINES_DATABASE.map(toPortalItem);

function computeLocalStats(): CatalogStats {
  const total = LOCAL_FALLBACK_ITEMS.length;
  const otc = LOCAL_FALLBACK_ITEMS.filter((m) => m.isOtc).length;
  const sgk = LOCAL_FALLBACK_ITEMS.filter((m) => m.isReimbursedBySGK).length;
  return { total, otc, rx: total - otc, sgk, priced: total };
}

function computeLocalCategories(): CategoryCount[] {
  const map = new Map<string, number>();
  for (const m of LOCAL_FALLBACK_ITEMS) {
    map.set(m.category, (map.get(m.category) || 0) + 1);
  }
  return Array.from(map.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([name, count]) => ({ name, count }));
}

function getShortPrescriptionMeta(med: PortalMedicineItem): {
  label: string;
  tone: "otc" | "rx" | "controlled";
} {
  if (med.isOtc || med.prescriptionType.includes("Reçetesiz")) {
    return { label: "Reçetesiz (OTC)", tone: "otc" };
  }
  if (med.prescriptionType.includes("Yeşil")) {
    return { label: "Yeşil Reçete", tone: "controlled" };
  }
  if (med.prescriptionType.includes("Kırmızı")) {
    return { label: "Kırmızı Reçete", tone: "controlled" };
  }
  if (med.prescriptionType.includes("Mor")) {
    return { label: "Mor Reçete", tone: "controlled" };
  }
  if (med.prescriptionType.includes("Turuncu")) {
    return { label: "Turuncu Reçete", tone: "controlled" };
  }
  return { label: "Reçeteli", tone: "rx" };
}

function formatPriceTr(value: number): string {
  return `${value.toFixed(2).replace(".", ",")} ₺`;
}

export default function Blog() {
  const [searchTerm, setSearchTerm] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [prescriptionFilter, setPrescriptionFilter] = useState<PrescriptionFilter>("all");
  const [medicineCategory, setMedicineCategory] = useState<string>("Tümü");
  const [sortBy, setSortBy] = useState<SortOption>("default");

  const [items, setItems] = useState<PortalMedicineItem[]>(() =>
    LOCAL_FALLBACK_ITEMS.slice(0, PAGE_LIMIT)
  );
  const [totalMatches, setTotalMatches] = useState<number>(LOCAL_FALLBACK_ITEMS.length);
  const [page, setPage] = useState<number>(1);
  const [hasMore, setHasMore] = useState<boolean>(LOCAL_FALLBACK_ITEMS.length > PAGE_LIMIT);
  const [stats, setStats] = useState<CatalogStats>(computeLocalStats);
  const [categories, setCategories] = useState<CategoryCount[]>(computeLocalCategories);
  const [loading, setLoading] = useState<boolean>(true);
  const [loadingMore, setLoadingMore] = useState<boolean>(false);

  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});
  const [showPainkillerTable, setShowPainkillerTable] = useState(false);

  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    document.title = "İlaç Rehberi: Reçete Durumu, Fiyat ve Ne İşe Yarar | Nöbetçi Eczanem";
    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) {
      metaDesc.setAttribute(
        "content",
        "Türkiye'deki binlerce ruhsatlı ilacın reçeteli/reçetesiz durumu, güncel fiyat/SGK bilgisi ve ne işe yaradığı tek sayfada."
      );
    }
  }, []);

  // Debounce live search input
  useEffect(() => {
    const id = window.setTimeout(() => {
      const trimmed = searchTerm.trim();
      setDebouncedQuery(trimmed);
      if (trimmed.length >= 2) {
        trackSiteSearch(trimmed, "İlaç");
      }
    }, 240);
    return () => window.clearTimeout(id);
  }, [searchTerm]);

  const filterLocalFallback = useCallback(
    (qRaw: string, rx: PrescriptionFilter, cat: string, sort: SortOption, targetPage: number) => {
      const q = qRaw.toLocaleLowerCase("tr-TR");
      let list = LOCAL_FALLBACK_ITEMS.filter((med) => {
        if (rx === "otc" && !med.isOtc) return false;
        if (rx === "rx" && med.isOtc) return false;
        if (cat !== "Tümü" && med.category !== cat) return false;
        if (!q) return true;
        return (
          med.name.toLocaleLowerCase("tr-TR").includes(q) ||
          med.activeIngredient.toLocaleLowerCase("tr-TR").includes(q) ||
          med.indications.toLocaleLowerCase("tr-TR").includes(q) ||
          med.category.toLocaleLowerCase("tr-TR").includes(q) ||
          med.barcode.includes(q)
        );
      });

      if (sort === "price-asc") {
        list = [...list].sort(
          (a, b) => (a.publicSalePrice ?? 999999) - (b.publicSalePrice ?? 999999)
        );
      } else if (sort === "price-desc") {
        list = [...list].sort((a, b) => (b.publicSalePrice ?? -1) - (a.publicSalePrice ?? -1));
      } else if (sort === "name-asc") {
        list = [...list].sort((a, b) => a.name.localeCompare(b.name, "tr"));
      }

      const end = targetPage * PAGE_LIMIT;
      return {
        items: list.slice(0, end),
        total: list.length,
        hasMore: end < list.length,
      };
    },
    []
  );

  const fetchMedicinesPage = useCallback(
    async (targetPage: number, append: boolean) => {
      if (abortRef.current) abortRef.current.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      if (append) {
        setLoadingMore(true);
      } else {
        setLoading(true);
      }

      try {
        const params = new URLSearchParams({
          rx: prescriptionFilter,
          category: medicineCategory,
          sort: sortBy,
          page: String(targetPage),
          limit: String(PAGE_LIMIT),
        });
        if (debouncedQuery) params.set("q", debouncedQuery);

        const apiBase = (import.meta.env.VITE_API_BASE_URL || "").replace(/\/$/, "");
        const res = await fetch(`${apiBase}/api/medicines?${params.toString()}`, {
          signal: controller.signal,
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const json = await res.json();
        if (!json.success || !Array.isArray(json.items)) {
          throw new Error("Invalid catalog response");
        }

        if (controller.signal.aborted) return;

        setItems((prev) => (append ? [...prev, ...json.items] : json.items));
        setTotalMatches(Number(json.total) || 0);
        setHasMore(Boolean(json.hasMore));
        setPage(targetPage);
        if (json.stats) setStats(json.stats);
        if (Array.isArray(json.categories) && json.categories.length > 0) {
          setCategories(json.categories);
        }
      } catch (err: any) {
        if (err?.name === "AbortError") return;
        const local = filterLocalFallback(
          debouncedQuery,
          prescriptionFilter,
          medicineCategory,
          sortBy,
          targetPage
        );
        setItems(local.items);
        setTotalMatches(local.total);
        setHasMore(local.hasMore);
        setPage(targetPage);
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
          setLoadingMore(false);
        }
      }
    },
    [debouncedQuery, prescriptionFilter, medicineCategory, sortBy, filterLocalFallback]
  );

  useEffect(() => {
    fetchMedicinesPage(1, false);
  }, [fetchMedicinesPage]);

  const expandedCount = useMemo(
    () => Object.values(expandedIds).filter(Boolean).length,
    [expandedIds]
  );

  const toggleMedicine = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const resetFilters = () => {
    setSearchTerm("");
    setDebouncedQuery("");
    setPrescriptionFilter("all");
    setMedicineCategory("Tümü");
    setSortBy("default");
  };

  return (
    <main className="min-h-screen bg-slate-50 pb-16">
      {/* Üst Başlık & Özet Metrik Şeridi */}
      <section className="bg-white border-b border-slate-200">
        <div className="container max-w-6xl mx-auto px-4 py-5 sm:py-6">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div className="space-y-1">
              <p className="text-xs font-semibold text-red-700">
                TİTCK &amp; SGK Online İlaç Veritabanı
              </p>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 leading-tight [text-wrap:balance]">
                İlaç Rehberi: Reçete, Fiyat ve Ne İşe Yarar
              </h1>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <Link
                href="/"
                className="min-h-10 px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
              >
                <MapPin size={15} className="shrink-0" />
                <span>Nöbetçi Eczaneler</span>
              </Link>
              <Link
                href="/sgk-katki-payi-hesaplayici"
                className="min-h-10 px-3.5 py-2 rounded-lg bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
              >
                <Calculator size={15} className="shrink-0 text-slate-600" />
                <span>SGK Hesapla</span>
              </Link>
            </div>
          </div>

          {/* 4-Sütun Temiz Tabular Metrik Şeridi */}
          <div className="mt-5 pt-4 border-t border-slate-200 grid grid-cols-2 sm:grid-cols-4 gap-4 sm:gap-6">
            <div>
              <p className="text-xs text-slate-500">Kayıtlı İlaç</p>
              <p className="text-xl sm:text-2xl font-extrabold text-slate-900 tabular-nums mt-0.5">
                {stats.total.toLocaleString("tr-TR")}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Reçetesiz (OTC)</p>
              <p className="text-xl sm:text-2xl font-extrabold text-emerald-700 tabular-nums mt-0.5">
                {stats.otc.toLocaleString("tr-TR")}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Reçeteli İlaç</p>
              <p className="text-xl sm:text-2xl font-extrabold text-amber-700 tabular-nums mt-0.5">
                {stats.rx.toLocaleString("tr-TR")}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">SGK Ödeme Listesi</p>
              <p className="text-xl sm:text-2xl font-extrabold text-slate-900 tabular-nums mt-0.5">
                {stats.sgk.toLocaleString("tr-TR")}
              </p>
            </div>
          </div>

          <div className="mt-4 p-3 rounded-xl bg-amber-50/80 border border-amber-200 text-[11px] sm:text-xs text-amber-950 leading-relaxed flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <span>
              <strong>Bilgilendirme:</strong> Listelenen PSF fiyatları ve SGK katılım payları referans
              amaçlıdır; kesin perakende satış fiyatı{" "}
              <a
                href="https://www.titck.gov.tr"
                target="_blank"
                rel="noreferrer"
                className="underline font-semibold"
              >
                TİTCK güncel tarife listesi
              </a>{" "}
              ve eczanedeki SGK MEDULA provizyonuna göre değişebilir.
            </span>
            <span className="shrink-0 font-bold text-amber-900">
              Editoryal İnceleme: 2026-12-18
            </span>
          </div>
        </div>
      </section>

      {/* Birleşik Arama & Filtre Kontrol Çubuğu */}
      <section className="bg-white/95 backdrop-blur-xs border-b border-slate-200 sticky top-[60px] lg:top-[68px] z-20">
        <div className="container max-w-6xl mx-auto px-4 py-3 space-y-2.5">
          <div className="flex flex-col lg:flex-row items-stretch lg:items-center gap-2.5">
            {/* Canlı Arama */}
            <div className="relative flex-1 min-w-0">
              <Search
                size={16}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
              />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="İlaç adı, etken madde, ne işe yarar, ATC veya barkod ara..."
                aria-label="İlaç rehberinde ara"
                className="w-full h-10 sm:h-11 pl-10 pr-9 rounded-lg border border-slate-300 bg-slate-50 focus:bg-white focus:border-red-600 focus:outline-none text-sm text-slate-900 placeholder:text-slate-400"
              />
              {searchTerm && (
                <button
                  type="button"
                  onClick={() => setSearchTerm("")}
                  aria-label="Aramayı temizle"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  <X size={15} />
                </button>
              )}
            </div>

            {/* Reçete Durumu Segmented Kontrolü */}
            <div
              className="grid grid-cols-3 sm:inline-flex items-center p-1 bg-slate-100 rounded-lg border border-slate-200 shrink-0"
              role="group"
              aria-label="Reçete durumuna göre filtrele"
            >
              <button
                type="button"
                onClick={() => setPrescriptionFilter("all")}
                className={`min-h-8 px-3 py-1.5 rounded-md text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  prescriptionFilter === "all"
                    ? "bg-white text-slate-900 shadow-2xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Tümü
              </button>
              <button
                type="button"
                onClick={() => setPrescriptionFilter("otc")}
                className={`min-h-8 px-3 py-1.5 rounded-md text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  prescriptionFilter === "otc"
                    ? "bg-white text-emerald-800 shadow-2xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Reçetesiz
              </button>
              <button
                type="button"
                onClick={() => setPrescriptionFilter("rx")}
                className={`min-h-8 px-3 py-1.5 rounded-md text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  prescriptionFilter === "rx"
                    ? "bg-white text-amber-900 shadow-2xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Reçeteli
              </button>
            </div>

            {/* Kategori ve Sıralama Seçicileri */}
            <div className="grid grid-cols-2 sm:flex items-center gap-2 shrink-0">
              <select
                value={medicineCategory}
                onChange={(e) => setMedicineCategory(e.target.value)}
                aria-label="İlaç kategorisi"
                className="h-10 sm:h-11 px-3 rounded-lg border border-slate-300 bg-white text-xs sm:text-sm font-medium text-slate-800 focus:border-red-600 focus:outline-none cursor-pointer min-w-0 sm:max-w-[230px]"
              >
                <option value="Tümü">
                  Tüm Kategoriler ({stats.total.toLocaleString("tr-TR")})
                </option>
                {categories.map((cat) => (
                  <option key={cat.name} value={cat.name}>
                    {cat.name} ({cat.count.toLocaleString("tr-TR")})
                  </option>
                ))}
              </select>

              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                aria-label="Sıralama"
                className="h-10 sm:h-11 px-3 rounded-lg border border-slate-300 bg-white text-xs sm:text-sm font-medium text-slate-800 focus:border-red-600 focus:outline-none cursor-pointer shrink-0"
              >
                <option value="default">Önerilen Sıra</option>
                <option value="price-asc">Fiyat: Artan</option>
                <option value="price-desc">Fiyat: Azalan</option>
                <option value="name-asc">İsim: A → Z</option>
              </select>
            </div>
          </div>

          {/* Alt Durum Satırı */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
            <div className="flex items-center gap-2 tabular-nums">
              {loading && <Loader2 size={13} className="animate-spin text-red-600 shrink-0" />}
              <span>
                Listelenen:{" "}
                <strong className="text-slate-900">{items.length.toLocaleString("tr-TR")}</strong> /{" "}
                <strong className="text-slate-900">
                  {totalMatches.toLocaleString("tr-TR")}
                </strong>{" "}
                ilaç
              </span>
              {(searchTerm || prescriptionFilter !== "all" || medicineCategory !== "Tümü") && (
                <>
                  <span aria-hidden="true">·</span>
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="text-red-700 hover:underline font-semibold cursor-pointer"
                  >
                    Filtreleri sıfırla
                  </button>
                </>
              )}
            </div>

            {expandedCount > 0 && (
              <button
                type="button"
                onClick={() => setExpandedIds({})}
                className="text-slate-700 hover:text-slate-900 font-semibold underline cursor-pointer"
              >
                Açık detayları daralt ({expandedCount})
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Ana Tek Sayfa İlaç Listesi (Özet Satırlar + Yanında Genişlet Butonu) */}
      <div className="container max-w-6xl mx-auto px-4 pt-5 space-y-6">
        {!loading && items.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-3">
            <Pill size={30} className="text-slate-400 mx-auto" />
            <h2 className="text-base font-bold text-slate-900">Eşleşen ilaç bulunamadı</h2>
            <button
              type="button"
              onClick={resetFilters}
              className="min-h-10 px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-bold cursor-pointer"
            >
              Tüm İlaçları Göster ({stats.total.toLocaleString("tr-TR")})
            </button>
          </div>
        ) : (
          <section
            aria-label="Tüm ilaçlar özet listesi"
            className="bg-white rounded-2xl border border-slate-200 overflow-hidden"
          >
            {/* Masaüstü Sütun Başlıkları */}
            <div className="hidden lg:grid lg:grid-cols-12 gap-4 items-center px-5 py-3 bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-500">
              <div className="col-span-3">İlaç Adı &amp; Etken Madde</div>
              <div className="col-span-2">Reçete Durumu</div>
              <div className="col-span-2">Fiyat / SGK</div>
              <div className="col-span-4">Ne İşe Yarar (Özet)</div>
              <div className="col-span-1 text-right">Detay</div>
            </div>

            {/* İlaç Satırları */}
            <div className="divide-y divide-slate-200">
              {items.map((med) => {
                const isExpanded = !!expandedIds[med.id];
                const rxMeta = getShortPrescriptionMeta(med);
                const hasPrice = med.publicSalePrice !== null;
                const workerCopay =
                  hasPrice && med.isReimbursedBySGK
                    ? Number((med.publicSalePrice! * 0.2).toFixed(2))
                    : med.publicSalePrice;

                return (
                  <article
                    key={med.id}
                    className={`transition-colors ${
                      isExpanded ? "bg-slate-50/40" : "hover:bg-slate-50/60"
                    }`}
                  >
                    <div className="px-4 sm:px-5 py-3.5 grid grid-cols-1 lg:grid-cols-12 gap-2.5 lg:gap-4 items-start lg:items-center">
                      {/* 1. İlaç Adı & Etken Madde */}
                      <div className="lg:col-span-3 min-w-0">
                        <div className="flex items-start justify-between gap-3 lg:block">
                          <div className="min-w-0">
                            <h2 className="text-sm sm:text-[15px] font-bold text-slate-900 leading-snug break-words">
                              {med.name}
                            </h2>
                            <p className="text-xs text-slate-500 mt-0.5 truncate">
                              {med.activeIngredient} · {med.category}
                            </p>
                          </div>

                          {/* Mobilde Sağ Üstte Fiyat / SGK */}
                          <div className="lg:hidden text-right shrink-0">
                            {hasPrice ? (
                              <>
                                <p className="font-mono font-bold text-base text-slate-900 tabular-nums whitespace-nowrap">
                                  {formatPriceTr(med.publicSalePrice!)}
                                </p>
                                <p className="text-[11px] text-slate-500 whitespace-nowrap">
                                  {med.isReimbursedBySGK ? "SGK Öder" : "SGK Dışı"}
                                </p>
                              </>
                            ) : (
                              <>
                                <p className="text-xs font-bold text-slate-900 whitespace-nowrap">
                                  {med.isReimbursedBySGK ? "SGK Öder" : "Eczane Satışlı"}
                                </p>
                                <p className="text-[11px] text-slate-500 whitespace-nowrap">
                                  TİTCK Kayıtlı
                                </p>
                              </>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* 2. Reçete Durumu */}
                      <div className="lg:col-span-2 flex flex-wrap items-center gap-x-2 gap-y-1">
                        {rxMeta.tone === "otc" ? (
                          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-800 whitespace-nowrap">
                            <CheckCircle2 size={15} className="text-emerald-600 shrink-0" />
                            <span>{rxMeta.label}</span>
                          </span>
                        ) : rxMeta.tone === "controlled" ? (
                          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-rose-800 whitespace-nowrap">
                            <ShieldAlert size={15} className="text-rose-600 shrink-0" />
                            <span>{rxMeta.label}</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-900 whitespace-nowrap">
                            <FileText size={15} className="text-amber-600 shrink-0" />
                            <span>{rxMeta.label}</span>
                          </span>
                        )}
                      </div>

                      {/* 3. Fiyat / SGK (Masaüstü) */}
                      <div className="hidden lg:block lg:col-span-2">
                        {hasPrice ? (
                          <>
                            <p className="font-mono font-bold text-[15px] text-slate-900 tabular-nums whitespace-nowrap">
                              {formatPriceTr(med.publicSalePrice!)}
                            </p>
                            <p className="text-[11px] text-slate-500 tabular-nums mt-0.5">
                              {med.isReimbursedBySGK && med.patientCopayEstimated !== null
                                ? `SGK Öder · Pay ~${formatPriceTr(med.patientCopayEstimated)}`
                                : "SGK Dışı"}
                            </p>
                          </>
                        ) : (
                          <>
                            <p className="text-xs font-bold text-slate-900 whitespace-nowrap">
                              {med.isReimbursedBySGK ? "SGK Öder" : "SGK Dışı"}
                            </p>
                            <p className="text-[11px] text-slate-500 mt-0.5 whitespace-nowrap">
                              {med.sgkEquivalentGroup
                                ? `Eşdeğer: ${med.sgkEquivalentGroup}`
                                : "TİTCK Resmi Liste"}
                            </p>
                          </>
                        )}
                      </div>

                      {/* 4. Ne İşe Yarar (Kısa Özet) */}
                      <div className="lg:col-span-4 min-w-0">
                        <p className="text-xs sm:text-[13px] text-slate-700 leading-relaxed line-clamp-2">
                          <span className="lg:hidden font-semibold text-slate-900">
                            Ne işe yarar:{" "}
                          </span>
                          {med.indications}
                        </p>
                      </div>

                      {/* 5. Genişlet / Daralt Butonu */}
                      <div className="lg:col-span-1 flex items-center justify-end pt-1 lg:pt-0">
                        <button
                          type="button"
                          onClick={() => toggleMedicine(med.id)}
                          aria-expanded={isExpanded}
                          className={`min-h-10 w-full lg:w-auto px-3.5 py-2 rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                            isExpanded
                              ? "bg-slate-900 text-white hover:bg-slate-800"
                              : "bg-white text-slate-800 border border-slate-300 hover:border-slate-400 hover:bg-slate-100"
                          }`}
                        >
                          <span>{isExpanded ? "Daralt" : "Genişlet"}</span>
                          {isExpanded ? (
                            <ChevronUp size={15} className="shrink-0" />
                          ) : (
                            <ChevronDown size={15} className="shrink-0" />
                          )}
                        </button>
                      </div>
                    </div>

                    {/* Genişletilmiş Detay Alanı */}
                    {isExpanded && (
                      <div className="px-4 sm:px-6 py-4 bg-slate-50 border-t border-slate-200 space-y-4">
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                          <div className="space-y-1">
                            <h3 className="text-xs font-bold text-slate-900">Ne İşe Yarar</h3>
                            <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                              {med.indications}
                            </p>
                          </div>

                          <div className="space-y-1">
                            <h3 className="text-xs font-bold text-slate-900">Kullanım</h3>
                            <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                              {med.usageInstructions}
                            </p>
                          </div>

                          <div className="space-y-1">
                            <h3 className="text-xs font-bold text-slate-900">Reçete &amp; Uyarı</h3>
                            <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                              {med.prescriptionWarning}
                            </p>
                          </div>
                        </div>

                        <div className="pt-3.5 border-t border-slate-200 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5 text-xs">
                          <div>
                            <p className="text-slate-500">Eczane Fiyatı (PSF)</p>
                            <p className="font-mono font-bold text-slate-900 tabular-nums mt-0.5">
                              {hasPrice ? formatPriceTr(med.publicSalePrice!) : "TİTCK Güncel Tarife"}
                            </p>
                          </div>
                          <div>
                            <p className="text-slate-500">SGK Durumu</p>
                            <p className="font-semibold text-slate-900 tabular-nums mt-0.5">
                              {hasPrice &&
                              med.isReimbursedBySGK &&
                              med.patientCopayEstimated !== null &&
                              workerCopay !== null
                                ? `Emekli ${formatPriceTr(med.patientCopayEstimated)} / Çalışan ${formatPriceTr(workerCopay)}`
                                : med.isReimbursedBySGK
                                ? `SGK Öder${med.sgkPublicNo ? ` (${med.sgkPublicNo})` : ""}`
                                : "SGK Dışı"}
                            </p>
                          </div>
                          <div>
                            <p className="text-slate-500">Reçete Sınıfı</p>
                            <p className="font-semibold text-slate-900 mt-0.5">
                              {med.prescriptionType}
                            </p>
                          </div>
                          <div>
                            <p className="text-slate-500">
                              {med.atcCode ? "ATC / Uygulama" : "Kamu Taban"}
                            </p>
                            <p className="font-mono font-semibold text-slate-800 mt-0.5">
                              {med.atcCode
                                ? `${med.atcCode}${med.usageRoute ? ` · ${med.usageRoute}` : ""}`
                                : med.publicBasePrice !== null
                                ? formatPriceTr(med.publicBasePrice)
                                : med.usageRoute || "-"}
                            </p>
                          </div>
                          <div>
                            <p className="text-slate-500">Üretici Firma</p>
                            <p className="font-semibold text-slate-800 mt-0.5">
                              {med.manufacturer}
                            </p>
                          </div>
                          <div>
                            <p className="text-slate-500">Barkod</p>
                            <p className="font-mono font-semibold text-slate-800 tabular-nums mt-0.5">
                              {med.barcode}
                            </p>
                          </div>
                        </div>

                        <div className="pt-3 border-t border-slate-200/80 flex flex-wrap items-center justify-between gap-3 text-xs">
                          <span className="text-slate-500">
                            Etken madde:{" "}
                            <strong className="text-slate-800">{med.activeIngredient}</strong>
                          </span>
                          <div className="flex flex-wrap items-center gap-4 font-semibold">
                            <Link
                              href="/"
                              className="text-red-700 hover:underline inline-flex items-center gap-1 whitespace-nowrap"
                            >
                              <span>En Yakın Nöbetçi Eczane</span>
                              <ArrowRight size={13} />
                            </Link>
                            <Link
                              href="/sgk-katki-payi-hesaplayici"
                              className="text-slate-700 hover:text-slate-900 hover:underline whitespace-nowrap"
                            >
                              SGK Katkı Payı Hesapla
                            </Link>
                            <Link
                              href="/ilac-etkilesim"
                              className="text-slate-700 hover:text-slate-900 hover:underline whitespace-nowrap"
                            >
                              İlaç Etkileşim Kontrolü
                            </Link>
                          </div>
                        </div>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>

            {/* Sayfalama / Daha Fazla Yükle */}
            {hasMore && (
              <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-center">
                <button
                  type="button"
                  disabled={loadingMore}
                  onClick={() => fetchMedicinesPage(page + 1, true)}
                  className="min-h-10 px-5 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white text-xs sm:text-sm font-bold inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
                >
                  {loadingMore && <Loader2 size={15} className="animate-spin shrink-0" />}
                  <span>
                    Daha Fazla İlaç Yükle ({(totalMatches - items.length).toLocaleString("tr-TR")}{" "}
                    kaldı)
                  </span>
                </button>
              </div>
            )}
          </section>
        )}

        <InContentAd />

        {/* Açılır-Kapanır Ağrı Kesiciler Hızlı Karşılaştırma */}
        <section className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <div className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2 className="text-sm sm:text-base font-bold text-slate-900">
              Ağrı Kesiciler Hızlı Karşılaştırma ({PAINKILLER_GUIDE.length} grup)
            </h2>
            <button
              type="button"
              onClick={() => setShowPainkillerTable((prev) => !prev)}
              aria-expanded={showPainkillerTable}
              className="min-h-10 px-4 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-xs font-bold text-slate-800 inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>{showPainkillerTable ? "Gizle" : "Genişlet"}</span>
              {showPainkillerTable ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
            </button>
          </div>

          {showPainkillerTable && (
            <div className="border-t border-slate-200 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                  <tr>
                    <th className="py-3 px-4">İlaç / Marka</th>
                    <th className="py-3 px-4">Etken Madde</th>
                    <th className="py-3 px-4">Ne İşe Yarar</th>
                    <th className="py-3 px-4">Aç / Tok</th>
                    <th className="py-3 px-4 text-right whitespace-nowrap">Fiyat Bandı</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {PAINKILLER_GUIDE.map((p) => (
                    <tr key={p.brand} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4 font-bold text-slate-900">{p.brand}</td>
                      <td className="py-3 px-4 text-slate-700">{p.activeIngredient}</td>
                      <td className="py-3 px-4 text-slate-700 max-w-xs">{p.indications}</td>
                      <td className="py-3 px-4 text-slate-700">{p.usageAdvice}</td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-slate-900 tabular-nums whitespace-nowrap">
                        {p.priceRange}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Editoryal Sağlık & Eczacılık Kütüphanesi */}
        <section id="saglik-makaleleri" className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 space-y-8">
          <header className="pb-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div className="space-y-1">
              <p className="text-xs font-bold uppercase tracking-wider text-red-700">
                Sağlık &amp; Eczacılık Kütüphanesi
              </p>
              <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900">
                İlaç Kullanımı, SGK Kuralları ve Nöbetçi Eczane Rehberleri
              </h2>
            </div>
            <Link
              href="/sss"
              className="text-xs sm:text-sm font-bold text-red-700 hover:underline inline-flex items-center gap-1 whitespace-nowrap"
            >
              <span>Sıkça Sorulan Sorular</span>
              <ArrowRight size={14} />
            </Link>
          </header>

          <div className="divide-y divide-slate-200">
            {HEALTH_EDITORIAL_GUIDES.map((article, idx) => (
              <article key={article.id} id={article.id} className="py-7 first:pt-2 last:pb-2 space-y-4">
                <div className="space-y-1.5">
                  <p className="text-xs text-slate-500 font-medium">
                    {String(idx + 1).padStart(2, "0")}. {article.category} · {article.readMinutes} dk okuma ·{" "}
                    {article.updatedAt}
                  </p>
                  <h3 className="text-lg sm:text-xl font-extrabold text-slate-900 leading-snug">
                    {article.title}
                  </h3>
                </div>

                <div className="space-y-3 text-sm text-slate-700 leading-relaxed max-w-prose">
                  {article.paragraphs.map((para) => (
                    <p key={para}>{para}</p>
                  ))}
                </div>

                <div className="bg-slate-50 rounded-xl border border-slate-200 p-4 space-y-1.5">
                  <p className="text-xs font-bold text-slate-900">Öne Çıkan Bilgiler</p>
                  <ul className="space-y-1 text-xs sm:text-sm text-slate-700">
                    {article.keyTakeaways.map((item) => (
                      <li key={item}>• {item}</li>
                    ))}
                  </ul>
                </div>
              </article>
            ))}
          </div>
        </section>

        <div className="text-xs text-slate-500 text-center space-y-1">
          <p>
            Editoryal inceleme: Nöbetçi Eczanem Editoryal Ekibi · Son gözden geçirme: 2026-12-18 ·
            Kaynaklar: 6197 Sayılı Kanun, TEB, TİTCK İTS ve SGK SUT.
          </p>
          <p>
            Bilgilendirme amaçlıdır; ilaç kullanımından önce hekiminize veya eczacınıza danışın.
          </p>
        </div>
      </div>
    </main>
  );
}
