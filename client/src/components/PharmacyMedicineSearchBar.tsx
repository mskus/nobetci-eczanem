import { useEffect, useMemo, useState } from "react";
import { Link } from "wouter";
import {
  Search,
  Pill,
  X,
  PhoneCall,
  MapPin,
  CheckCircle2,
  ShieldAlert,
  ArrowRight,
  SlidersHorizontal,
  Sparkles,
} from "lucide-react";
import type { MedicineItem } from "@/lib/medicineData";
import { TURKEY_MEDICINE_EQUIVALENTS } from "@shared/internationalSeo";
import { trackSiteSearch } from "@/lib/analyticsTracker";

export interface SelectedMedicineInfo {
  id: string;
  name: string;
  activeIngredient: string;
  category: string;
  isOtc: boolean;
  prescriptionLabel: string;
  priceText?: string;
  indications?: string;
}

export type PharmacyQuickFilter = "all" | "with_phone" | "with_coords";
export type MedicineRxFilter = "all" | "otc" | "rx";

interface PharmacyMedicineSearchBarProps {
  query: string;
  onQueryChange: (val: string) => void;
  pharmacyQuickFilter: PharmacyQuickFilter;
  onPharmacyQuickFilterChange: (val: PharmacyQuickFilter) => void;
  selectedMedicine: SelectedMedicineInfo | null;
  onSelectMedicine: (med: SelectedMedicineInfo | null) => void;
  totalPharmacyCount: number;
  matchedPharmacyCount: number;
  lang: string;
}

const POPULAR_MEDICINES = [
  "Parol",
  "Majezik",
  "Arveles",
  "Augmentin",
  "Nurofen",
  "Calpol",
  "Rennie",
  "Zyrtec",
];

function normalizeTr(val: string): string {
  return val
    .toLocaleLowerCase("tr-TR")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/ı/g, "i");
}

function toSelectedMedicine(item: MedicineItem): SelectedMedicineInfo {
  const isOtc = item.prescriptionType.startsWith("Reçetesiz");
  return {
    id: item.id,
    name: item.name,
    activeIngredient: item.activeIngredient,
    category: item.category,
    isOtc,
    prescriptionLabel: isOtc ? "Reçetesiz (OTC)" : item.prescriptionType.split(" ")[0],
    priceText: item.publicSalePrice ? `${item.publicSalePrice.toFixed(2)} TL` : undefined,
    indications: item.indications,
  };
}

export default function PharmacyMedicineSearchBar({
  query,
  onQueryChange,
  pharmacyQuickFilter,
  onPharmacyQuickFilterChange,
  selectedMedicine,
  onSelectMedicine,
  totalPharmacyCount,
  matchedPharmacyCount,
  lang,
}: PharmacyMedicineSearchBarProps) {
  const [medDb, setMedDb] = useState<MedicineItem[] | null>(null);
  const [rxFilter, setRxFilter] = useState<MedicineRxFilter>("all");
  const [apiResults, setApiResults] = useState<SelectedMedicineInfo[]>([]);
  const [apiSearching, setApiSearching] = useState(false);

  // Lazy-load local medicine database on first interaction so initial Home bundle stays light
  const ensureMedDb = () => {
    if (medDb !== null) return;
    import("@/lib/medicineData")
      .then((mod) => setMedDb(mod.MEDICINES_DATABASE))
      .catch(() => setMedDb([]));
  };

  useEffect(() => {
    if (query.trim().length >= 2) {
      ensureMedDb();
    }
  }, [query]);

  // Debounced KVKK-safe analytics tracking & live TİTCK /api/medicines/search fallback
  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setApiResults([]);
      setApiSearching(false);
      return;
    }

    const trackId = window.setTimeout(() => {
      trackSiteSearch(trimmed, "EczaneListesi");
    }, 600);

    const controller = new AbortController();
    const fetchId = window.setTimeout(async () => {
      setApiSearching(true);
      try {
        const rxParam = rxFilter === "all" ? "all" : rxFilter;
        const res = await fetch(
          `/api/medicines/search?q=${encodeURIComponent(trimmed)}&rx=${rxParam}&limit=6`,
          { signal: controller.signal }
        );
        if (!res.ok) return;
        const json = await res.json();
        const items = Array.isArray(json?.items) ? json.items : [];
        setApiResults(
          items.map((it: Record<string, unknown>) => ({
            id: String(it.id || it.barcode || it.name),
            name: String(it.name || ""),
            activeIngredient: String(it.activeIngredient || ""),
            category: String(it.category || "Ruhsatlı İlaç"),
            isOtc: Boolean(it.isOtc),
            prescriptionLabel: Boolean(it.isOtc)
              ? "Reçetesiz (OTC)"
              : String(it.prescriptionType || "Reçeteli"),
            priceText:
              typeof it.publicSalePrice === "number" && it.publicSalePrice > 0
                ? `${it.publicSalePrice.toFixed(2)} TL`
                : undefined,
            indications: it.indications ? String(it.indications) : undefined,
          }))
        );
      } catch {
        // ignore abort/network fallback
      } finally {
        setApiSearching(false);
      }
    }, 260);

    return () => {
      window.clearTimeout(trackId);
      window.clearTimeout(fetchId);
      controller.abort();
    };
  }, [query, rxFilter]);

  const matchedMedicines = useMemo<SelectedMedicineInfo[]>(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) return [];

    const normQ = normalizeTr(trimmed);
    const results: SelectedMedicineInfo[] = [];
    const seenNames = new Set<string>();

    // 1. Instant local MEDICINES_DATABASE matches
    if (medDb && medDb.length > 0) {
      for (const item of medDb) {
        const isOtc = item.prescriptionType.startsWith("Reçetesiz");
        if (rxFilter === "otc" && !isOtc) continue;
        if (rxFilter === "rx" && isOtc) continue;

        const hay = normalizeTr(
          `${item.name} ${item.activeIngredient} ${item.category} ${item.indications}`
        );
        if (hay.includes(normQ)) {
          const key = item.name.toLowerCase();
          if (!seenNames.has(key)) {
            seenNames.add(key);
            results.push(toSelectedMedicine(item));
          }
        }
        if (results.length >= 6) break;
      }
    }

    // 2. International tourist medicine equivalents (e.g. Tylenol -> Parol, Advil -> Nurofen)
    if (results.length < 6) {
      for (const eq of TURKEY_MEDICINE_EQUIVALENTS) {
        if (rxFilter === "otc" && eq.prescriptionRequired) continue;
        if (rxFilter === "rx" && !eq.prescriptionRequired) continue;
        const hay = normalizeTr(
          `${eq.internationalNames} ${eq.activeIngredient} ${eq.turkishEquivalents.join(" ")}`
        );
        if (hay.includes(normQ)) {
          const title = `${eq.turkishEquivalents.join(" / ")} (${eq.internationalNames})`;
          const key = title.toLowerCase();
          if (!seenNames.has(key)) {
            seenNames.add(key);
            results.push({
              id: `eq-${eq.activeIngredient}`,
              name: title,
              activeIngredient: eq.activeIngredient,
              category: eq.category,
              isOtc: !eq.prescriptionRequired,
              prescriptionLabel: eq.prescriptionRequired ? "Reçeteli" : "Reçetesiz (OTC)",
              indications: eq.notes[lang as keyof typeof eq.notes] || eq.notes.tr || eq.notes.en,
            });
          }
        }
        if (results.length >= 6) break;
      }
    }

    // 3. Merge server TİTCK API results if fewer than 6 local matches
    for (const apiItem of apiResults) {
      if (results.length >= 6) break;
      const key = apiItem.name.toLowerCase();
      if (!seenNames.has(key)) {
        seenNames.add(key);
        results.push(apiItem);
      }
    }

    return results;
  }, [query, medDb, rxFilter, apiResults, lang]);

  const handleQuickPick = (medName: string) => {
    ensureMedDb();
    onQueryChange(medName);
    trackSiteSearch(medName, "EczaneListesi-Hızlıİlaç");
  };

  const handleClearAll = () => {
    onQueryChange("");
    onSelectMedicine(null);
    onPharmacyQuickFilterChange("all");
    setRxFilter("all");
  };

  const isFilteringPharmacies =
    matchedPharmacyCount !== totalPharmacyCount || pharmacyQuickFilter !== "all";

  return (
    <div className="mt-3 mb-4 rounded-2xl border border-slate-200 bg-white shadow-xs p-3.5 sm:p-4 space-y-3">
      {/* Üst Satır: Arama Kutusu + Hızlı Filtreler */}
      <div className="flex flex-col lg:flex-row lg:items-center gap-2.5">
        <div className="relative flex-1">
          <Search
            size={17}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-red-600 pointer-events-none"
          />
          <input
            type="search"
            value={query}
            onFocus={ensureMedDb}
            onChange={(e) => {
              const val = e.target.value;
              onQueryChange(val);
              if (!val.trim()) {
                onSelectMedicine(null);
              }
            }}
            placeholder="İlaç adı (Parol, Majezik, Augmentin...) veya eczane / mahalle ara..."
            aria-label="İlaç adı veya nöbetçi eczane ara"
            className="w-full h-11 pl-10 pr-10 text-xs sm:text-sm font-semibold text-slate-900 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-red-600 focus:ring-2 focus:ring-red-100 outline-none transition-all"
          />
          {(query || selectedMedicine) && (
            <button
              type="button"
              onClick={handleClearAll}
              aria-label="Aramayı temizle"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-lg bg-slate-200/80 hover:bg-slate-300 text-slate-700 flex items-center justify-center cursor-pointer transition-colors"
            >
              <X size={14} />
            </button>
          )}
        </div>

        {/* Hızlı Eczane Filtre Butonları */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="hidden sm:inline-flex items-center gap-1 text-[11px] font-extrabold text-slate-500 mr-1">
            <SlidersHorizontal size={13} />
            Filtre:
          </span>
          {(
            [
              { id: "all", label: `Tümü (${totalPharmacyCount})` },
              { id: "with_phone", label: "Telefonlu", icon: PhoneCall },
              { id: "with_coords", label: "Harita Konumlu", icon: MapPin },
            ] as const
          ).map((btn) => {
            const active = pharmacyQuickFilter === btn.id;
            const Icon = "icon" in btn ? btn.icon : null;
            return (
              <button
                key={btn.id}
                type="button"
                onClick={() => onPharmacyQuickFilterChange(btn.id)}
                className={`h-9 px-3 rounded-xl text-xs font-extrabold border inline-flex items-center gap-1.5 transition-all cursor-pointer ${
                  active
                    ? "bg-slate-900 text-white border-slate-900 shadow-2xs"
                    : "bg-white text-slate-700 border-slate-200 hover:border-slate-400 hover:bg-slate-50"
                }`}
              >
                {Icon && <Icon size={13} />}
                <span>{btn.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Hızlı Popüler İlaç Seçimleri (Arama boşken) */}
      {!query.trim() && !selectedMedicine && (
        <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
          <span className="text-[11px] font-black text-slate-500 inline-flex items-center gap-1 mr-1">
            <Pill size={13} className="text-red-600" />
            Hızlı İlaç Ara:
          </span>
          {POPULAR_MEDICINES.map((med) => (
            <button
              key={med}
              type="button"
              onClick={() => handleQuickPick(med)}
              className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-red-50 hover:text-red-700 hover:border-red-200 border border-slate-200/80 text-[11px] font-bold text-slate-700 transition-colors cursor-pointer"
            >
              {med}
            </button>
          ))}
        </div>
      )}

      {/* Aktif Seçili İlaç Teyit Bandı */}
      {selectedMedicine && (
        <div className="p-3 sm:p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex items-start gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-emerald-600 text-white flex items-center justify-center shrink-0 mt-0.5">
              <Pill size={16} />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs sm:text-sm font-black text-emerald-950">
                  {selectedMedicine.name}
                </span>
                <span
                  className={`text-[10px] font-black px-2 py-0.5 rounded-md border ${
                    selectedMedicine.isOtc
                      ? "bg-white text-emerald-700 border-emerald-300"
                      : "bg-amber-50 text-amber-800 border-amber-300"
                  }`}
                >
                  {selectedMedicine.prescriptionLabel}
                </span>
                {selectedMedicine.priceText && (
                  <span className="text-[11px] font-black text-emerald-800">
                    ~{selectedMedicine.priceText}
                  </span>
                )}
              </div>
              <p className="text-[11px] text-emerald-800 font-semibold mt-0.5">
                Etken madde: {selectedMedicine.activeIngredient}. Aşağıdaki nöbetçi eczanelerden en yakınını arayarak anlık stok teyidi yapabilirsiniz.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onSelectMedicine(null)}
            className="shrink-0 self-start sm:self-center px-2.5 py-1.5 rounded-lg bg-white hover:bg-emerald-100 text-emerald-900 border border-emerald-300 text-[11px] font-black cursor-pointer"
          >
            Seçimi Kaldır
          </button>
        </div>
      )}

      {/* İlaç Eşleşme Paneli (Kullanıcı 2+ karakter yazdığında) */}
      {query.trim().length >= 2 && (
        <div className="pt-2 border-t border-slate-100 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Sparkles size={14} className="text-red-600" />
              <span className="text-xs font-black text-slate-800">
                İlaç Eşleşmeleri ({matchedMedicines.length})
              </span>
              {apiSearching && (
                <span className="text-[11px] text-slate-400 font-semibold">Aranıyor...</span>
              )}
            </div>

            <div className="flex items-center gap-1.5">
              {(
                [
                  { id: "all", label: "Tümü" },
                  { id: "otc", label: "Reçetesiz" },
                  { id: "rx", label: "Reçeteli" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setRxFilter(tab.id)}
                  className={`px-2 py-1 rounded-lg text-[11px] font-bold border cursor-pointer transition-colors ${
                    rxFilter === tab.id
                      ? "bg-red-600 text-white border-red-600"
                      : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
              <Link
                href="/blog"
                className="hidden sm:inline-flex items-center gap-1 text-[11px] font-black text-red-700 hover:underline ml-1"
              >
                <span>Tüm Rehber</span>
                <ArrowRight size={12} />
              </Link>
            </div>
          </div>

          {matchedMedicines.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {matchedMedicines.map((med) => {
                const isSelected = selectedMedicine?.id === med.id;
                return (
                  <button
                    key={med.id}
                    type="button"
                    onClick={() => onSelectMedicine(isSelected ? null : med)}
                    className={`text-left p-3 rounded-xl border transition-all cursor-pointer ${
                      isSelected
                        ? "bg-emerald-50/90 border-emerald-500 ring-1 ring-emerald-400"
                        : "bg-slate-50/70 border-slate-200 hover:border-red-300 hover:bg-white"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-xs font-black text-slate-900 leading-snug line-clamp-1">
                        {med.name}
                      </span>
                      {med.isOtc ? (
                        <span className="shrink-0 inline-flex items-center gap-0.5 text-[10px] font-black px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800">
                          <CheckCircle2 size={10} /> Reçetesiz
                        </span>
                      ) : (
                        <span className="shrink-0 inline-flex items-center gap-0.5 text-[10px] font-black px-1.5 py-0.5 rounded bg-amber-100 text-amber-800">
                          <ShieldAlert size={10} /> Reçeteli
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] font-semibold text-slate-600 mt-1 line-clamp-1">
                      {med.activeIngredient}
                      {med.priceText ? ` · ~${med.priceText}` : ""}
                    </div>
                    {med.indications && (
                      <p className="text-[11px] text-slate-500 mt-1 line-clamp-2 leading-snug">
                        {med.indications}
                      </p>
                    )}
                    <div className="mt-2 text-[10px] font-black text-red-700">
                      {isSelected ? "✓ Nöbetçi eczanede sormak için seçildi" : "Seç ve eczanede stok sor →"}
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="text-[11px] text-slate-500 font-medium">
              {isFilteringPharmacies
                ? `Eczane listesi "${query.trim()}" için filtrelendi (${matchedPharmacyCount} / ${totalPharmacyCount} eczane).`
                : `“${query.trim()}” için doğrudan ilaç eşleşmesi bulunamadı; aşağıdaki nöbetçi eczaneleri arayarak bilgi alabilirsiniz.`}
            </div>
          )}
        </div>
      )}

      {/* Aktif Filtre Özeti */}
      {isFilteringPharmacies && (
        <div className="flex items-center justify-between text-[11px] font-bold text-slate-600 pt-1">
          <span>
            Gösterilen nöbetçi eczane: <strong className="text-slate-900">{matchedPharmacyCount}</strong> /{" "}
            {totalPharmacyCount}
          </span>
          <button
            type="button"
            onClick={handleClearAll}
            className="text-red-700 hover:underline font-black cursor-pointer"
          >
            Filtreleri Temizle
          </button>
        </div>
      )}
    </div>
  );
}
