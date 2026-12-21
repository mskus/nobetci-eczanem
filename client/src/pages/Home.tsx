import { Suspense, lazy, useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation } from "wouter";
import { toTurkishSlug } from "@shared/turkeyDistricts";
import {
  getDutyShiftDateIso,
  getIstanbulDateIso,
  normalizeTurkishPhone,
} from "@shared/turkeyTime";
import {
  LANG_HOME_PATHS,
  TOURIST_GUIDE_PATHS,
  TOURIST_LANDMARKS,
  buildLandmarkPath,
  buildLocalizedAreaPath,
  detectLangFromPathname,
  getLocalizedCityName,
  getLocalizedDistrictName,
  isHighIntentHomePath,
  isRtlLang,
  parseLocalizedAreaPath,
  type SeoLang,
} from "@shared/internationalSeo";
import {
  HEALTH_EDITORIAL_GUIDES,
  PHARMACY_FAQ_ITEMS,
  buildRegionEditorialSummary,
} from "@shared/editorialGuides";
import NotFound from "@/pages/NotFound";
import {
  ArrowRight,
  Check,
  Cross,
  MapPin,
  Navigation,
  Phone,
  AlertTriangle,
  Loader2,
  Layers,
  LocateFixed,
  Share2,
  Maximize2,
  Minimize2,
  Compass,
  Plane,
  Printer,
} from "lucide-react";
import { toast } from "sonner";
import { AdRail, MobileAd, ProminentLanguageBar, TopBannerAd } from "@/components/SiteLayout";
import { AdSenseUnit } from "@/components/AdSenseUnit";
import { useAdSense } from "@/lib/adsenseService";
import { ShowPharmacistBanner } from "@/components/ShowPharmacistCard";
import { WhatsAppIcon } from "@/components/WhatsAppIcon";
import { updateMultilingualSEOMeta, useLanguage } from "@/lib/i18n";

const RealLeafletMap = lazy(() =>
  import("@/components/RealLeafletMap").then((m) => ({
    default: m.RealLeafletMap,
  }))
);

const PrintableDutyPosterModal = lazy(() =>
  import("@/components/PrintableDutyPosterModal").then((m) => ({
    default: m.PrintableDutyPosterModal,
  }))
);
import {
  formatDistance,
  calculateDistanceKm,
  findNearestCityAndDistrict,
  getDistrictCoordinates,
  isUserInSelectedCity,
} from "@/lib/turkeyGeoData";
import {
  getCachedUserLocation,
  setCachedUserLocation,
  requestGlobalLocation,
} from "@/lib/globalLocation";
import { updateTrackedLocation } from "@/lib/analyticsTracker";
import {
  getLocalCities,
  getLocalDistricts,
  fetchDutyPharmaciesAuto,
  fetchNearestPharmaciesByCoordsAuto,
  buildPharmacyDirections,
  type RawPharmacy,
  type DayDutyGroup,
} from "@/lib/pharmacyService";
import PharmacyMedicineSearchBar, {
  type PharmacyQuickFilter,
  type SelectedMedicineInfo,
} from "@/components/PharmacyMedicineSearchBar";

// Phone normalization handled via @shared/turkeyTime normalizeTurkishPhone

function FormattedAddress({
  address,
  landmark: directLandmark,
  addressDescription,
  district,
  city,
}: {
  address: string;
  landmark?: string | null;
  addressDescription?: string | null;
  district?: string;
  city?: string;
}) {
  const { cleanAddress, landmarkText } = buildPharmacyDirections(
    address,
    directLandmark,
    addressDescription,
    district,
    city
  );
  const { t } = useLanguage();

  return (
    <div className="space-y-2 text-left">
      <div className="flex items-start gap-1.5">
        <MapPin size={15} className="text-red-600 shrink-0 mt-0.5" />
        <div className="min-w-0 flex-1">
          <p className="text-xs sm:text-[13px] font-bold text-gray-800 leading-snug break-words">
            {cleanAddress}
          </p>
        </div>
      </div>

      {landmarkText && (
        <div className="pl-5 pt-0.5">
          <div className="flex items-start gap-1.5 p-1.5 px-2.5 rounded-lg bg-amber-50/95 border border-amber-300/90 text-amber-950 shadow-2xs">
            <span className="text-[10px] font-black uppercase text-amber-800 bg-amber-200/90 px-1.5 py-0.2 rounded shrink-0">
              {t.addressDirectionTag}
            </span>
            <p className="text-[11px] font-extrabold leading-tight flex-1 text-amber-950 break-words">
              {landmarkText}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

const GUIDE_CTA_TITLE: Record<SeoLang, string> = {
  tr: "Turist İlaç Muadilleri & Eczane Rehberi",
  en: "Turkey Medicine Equivalents (Advil, Tylenol → Parol)",
  de: "Türkei Medikamenten-Äquivalente (Ibuprofen, Paracetamol)",
  ru: "Аналоги лекарств в Турции (Нурофен, ТераФлю, Смекта)",
  ar: "دليل بدائل الأدوية في تركيا (بنادول، بروفين، أوجمنتين)",
  fr: "Équivalents médicaments en Turquie (Doliprane, Advil)",
  fa: "راهنمای معادل داروها در ترکیه (تایلنول، ژلوفن، آنتی‌بیوتیک)",
  nl: "Medicijn-equivalenten in Turkije (Paracetamol, Ibuprofen)",
  pl: "Zamienniki leków w Turcji (Apap, Ibuprom, Nospa)",
  uk: "Аналоги ліків у Туреччині (Нурофен, Парацетамол)",
  ro: "Echivalente medicamente în Turcia (Nurofen, Paracetamol)",
  it: "Equivalenti farmaci in Turchia (Tachipirina, Brufen)",
  es: "Equivalentes de medicamentos en Turquía (Paracetamol, Ibuprofeno)",
  zh: "土耳其药品对照指南（泰诺/布洛芬/抗过敏药）",
  ka: "მედიკამენტების ანალოგები თურქეთში (პარაცეტამოლი, იბუპროფენი)",
};

function InlineListAd({ index }: { index: number }) {
  const { lang, t } = useLanguage();
  const adConfig = useAdSense();
  const isInlineAdSenseActive =
    adConfig.adsenseEnabled &&
    Boolean(adConfig.publisherId) &&
    adConfig.slots.inlineList.enabled &&
    Boolean(adConfig.slots.inlineList.slotId);

  if (isInlineAdSenseActive) {
    return (
      <div
        className="h-full flex flex-col justify-center items-center p-2.5 rounded-2xl border border-slate-200/80 bg-slate-50/70 shadow-xs overflow-hidden"
        aria-label="Liste içi reklam alanı"
      >
        <AdSenseUnit
          publisherId={adConfig.publisherId}
          slotId={adConfig.slots.inlineList.slotId}
          format="rectangle"
          minHeight={220}
        />
      </div>
    );
  }

  const adContents =
    lang !== "tr"
      ? [
          {
            title: GUIDE_CTA_TITLE[lang] || GUIDE_CTA_TITLE.en,
            subtitle: t.multilingualSeoSub,
            tag: "TURKEY RX",
            cta: t.navDrugGuide,
            link: TOURIST_GUIDE_PATHS[lang],
            highlight: "24/7 Eczane",
          },
          {
            title: t.navNearestHospital,
            subtitle: t.seoDescTemplate("Turkey"),
            tag: "EMERGENCY",
            cta: t.navNearestHospital,
            link: "/en-yakin-hastane",
            highlight: "112 · Turkey",
          },
        ]
      : [
          {
            title: "En Yakın Hastane & Acil Servis",
            subtitle: "Konumunuza en yakın hastane, ASM ve sağlık birimleri.",
            tag: "ACİL SAĞLIK",
            cta: "En Yakın Hastaneleri Gör",
            link: "/en-yakin-hastane",
            highlight: "81 İl Harita & İletişim",
          },
          {
            title: "SGK İlaç Katkı Payı Hesapla",
            subtitle: "Çalışan (%20), emekli (%10) ve muayene payını hesaplayın.",
            tag: "HESAPLAMA",
            cta: "Katkı Payı Hesapla",
            link: "/sgk-katki-payi-hesaplayici",
            highlight: "SGK & MEDULA",
          },
          {
            title: "İlaç Rehberi & Fiyat Listesi",
            subtitle: "Reçeteli/reçetesiz durum, fiyat/SGK ve ne işe yarar özeti.",
            tag: "İLAÇ REHBERİ",
            cta: "İlaç Rehberini Aç",
            link: "/blog",
            highlight: "8.000+ Ruhsatlı İlaç",
          },
          {
            title: "112 Acil & ALO 184",
            subtitle: "Acil durumlarda 112'yi, ilaç danışma için ALO 184'ü arayın.",
            tag: "ACİL ÇAĞRI",
            cta: "112 Acil Ara",
            link: "tel:112",
            highlight: "7/24 Ücretsiz Hat",
          },
        ];

  const ad = adContents[(index - 1) % adContents.length];

  return (
    <article
      className="h-full flex flex-col justify-between p-5 rounded-2xl border border-red-200 bg-gradient-to-b from-red-50/70 via-white to-amber-50/50 shadow-xs hover:border-red-400 hover:shadow-md transition-all text-left"
      aria-label="Hızlı sağlık servisi kartı"
    >
      <div>
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-black uppercase tracking-wider text-red-700 flex items-center gap-1.5 mb-1">
              <span className="inline-block w-2 h-2 rounded-full bg-red-600 animate-pulse" />
              {ad.tag}
            </p>
            <h3 className="text-lg sm:text-xl font-extrabold text-gray-900 leading-tight">
              {ad.title}
            </h3>
            <p className="text-xs font-bold text-red-800 mt-1">{ad.highlight}</p>
          </div>
        </div>

        <div className="my-3 py-3 border-y border-red-100/80 text-xs sm:text-sm text-gray-700 leading-relaxed">
          <p>{ad.subtitle}</p>
        </div>
      </div>

      <div className="mt-auto pt-2">
        {ad.link.startsWith("/") ? (
          <Link
            href={ad.link}
            className="button button-primary w-full flex items-center justify-center gap-2 font-black text-sm py-2.5 px-3 rounded-xl shadow-xs"
          >
            {ad.cta} <ArrowRight size={16} />
          </Link>
        ) : (
          <a
            className="button button-primary w-full flex items-center justify-center gap-2 font-black text-sm py-2.5 px-3 rounded-xl shadow-xs"
            href={ad.link}
          >
            {ad.cta} <ArrowRight size={16} />
          </a>
        )}
      </div>
    </article>
  );
}

function PharmacyCard({
  pharmacy,
  index,
  selected,
  onSelect,
  userLocation,
  selectedMedicine,
}: {
  pharmacy: RawPharmacy;
  index: number;
  selected: boolean;
  onSelect: () => void;
  userLocation?: { latitude: number; longitude: number } | null;
  selectedMedicine?: SelectedMedicineInfo | null;
}) {
  const { t } = useLanguage();
  const isAddressRejected =
    !pharmacy.address ||
    pharmacy.dataQuality?.status === "rejected" ||
    pharmacy.address.trim() === "";

  const normPhone = normalizeTurkishPhone(pharmacy.phone);
  const displayPhone = normPhone.isValid ? normPhone.formatted : "";

  const mapsUrl =
    pharmacy.mapsUrl ||
    (pharmacy.hasExactLocation && pharmacy.location?.latitude && pharmacy.location?.longitude
      ? `https://www.google.com/maps/dir/?api=1&destination=${pharmacy.location.latitude},${pharmacy.location.longitude}`
      : `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(
          `${pharmacy.name} ${pharmacy.address || ""} ${pharmacy.district?.name || ""} ${pharmacy.city?.name || ""}`.trim()
        )}`);

  const currentDistance = useMemo(() => {
    if (pharmacy.distance !== undefined) return pharmacy.distance;
    if (
      pharmacy.hasExactLocation &&
      userLocation &&
      pharmacy.location?.latitude &&
      pharmacy.location?.longitude
    ) {
      return calculateDistanceKm(
        userLocation.latitude,
        userLocation.longitude,
        pharmacy.location.latitude,
        pharmacy.location.longitude
      );
    }
    return undefined;
  }, [pharmacy.distance, pharmacy.hasExactLocation, pharmacy.location, userLocation]);

  const shareText = `${pharmacy.name} (Nöbetçi Eczane)\nAdres: ${pharmacy.address || ""}\nTel: ${pharmacy.phone || ""}\nHarita: ${mapsUrl}`;
  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(shareText)}`;

  const handleShare = (event: React.MouseEvent) => {
    event.stopPropagation();
    if (navigator.share) {
      navigator.share({ title: pharmacy.name, text: shareText, url: mapsUrl }).catch(() => {});
    } else {
      navigator.clipboard?.writeText(shareText);
      toast.success("Eczane adres ve konum bilgisi kopyalandı!");
    }
  };

  return (
    <article
      className={`h-full flex flex-col justify-between p-4 sm:p-5 rounded-2xl border transition-all cursor-pointer bg-white ${
        selected
          ? "border-red-600 ring-2 ring-red-500 shadow-md transform -translate-y-0.5"
          : "border-gray-200 hover:border-red-300 hover:shadow-md"
      }`}
      onClick={onSelect}
    >
      <div>
        <div className="flex items-start justify-between gap-2.5">
          <div className="flex items-start gap-2.5 min-w-0 flex-1">
            <span
              className={`w-7 h-7 rounded-lg font-black text-xs flex items-center justify-center shrink-0 mt-0.5 shadow-2xs ${
                selected ? "bg-red-700 text-white" : "bg-red-600 text-white"
              }`}
            >
              #{index + 1}
            </span>
            <div className="min-w-0 flex-1">
              <h3 className="text-base sm:text-lg font-extrabold text-gray-900 leading-snug break-words">
                {pharmacy.name}
              </h3>
              <p className="text-xs font-semibold text-gray-500 mt-0.5">
                {pharmacy.district?.name &&
                pharmacy.city?.name &&
                toTurkishSlug(pharmacy.district.name) !== toTurkishSlug(pharmacy.city.name)
                  ? `${pharmacy.district.name} · ${pharmacy.city.name}`
                  : pharmacy.district?.name || pharmacy.city?.name || ""}
              </p>
            </div>
          </div>

          {currentDistance !== undefined && (
            <span
              className="shrink-0 font-extrabold bg-red-50 text-red-700 border border-red-200 px-2.5 py-1 rounded-full text-xs inline-flex items-center gap-1 shadow-2xs whitespace-nowrap"
              title={
                userLocation
                  ? "Konumunuza olan yaklaşık mesafe"
                  : `${pharmacy.city?.name || "İl"} merkezine olan yaklaşık mesafe`
              }
            >
              <MapPin size={13} className="text-red-600 shrink-0" />
              {formatDistance(currentDistance)}
            </span>
          )}
        </div>

        <div className="my-3 py-3 border-y border-gray-100 flex-1">
          {isAddressRejected ? (
            <div className="flex items-start gap-2 text-xs bg-amber-50 text-amber-900 p-2.5 rounded-lg border border-amber-200">
              <AlertTriangle size={16} className="text-amber-600 shrink-0 mt-0.5" />
              <div>
                <strong>Adres teyit bekliyor:</strong> Resmi kaynak güvenlik sebebiyle adresi
                doğrulamamıştır. Lütfen gitmeden önce eczaneyi arayınız.
              </div>
            </div>
          ) : (
            <FormattedAddress
              address={pharmacy.address || ""}
              landmark={pharmacy.landmark}
              addressDescription={pharmacy.addressDescription}
              district={pharmacy.district?.name}
              city={pharmacy.city?.name}
            />
          )}
        </div>
      </div>

      {/* Mobil Ergonomik Aksiyon Butonları (Doğrulanmış Telefon + Tek Tık Aksiyonlar) */}
      <div className="mt-auto pt-2 space-y-2">
        {selectedMedicine && normPhone.isValid && (
          <div className="px-2.5 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200 text-[11px] font-bold text-emerald-800 flex items-center justify-between gap-2">
            <span className="truncate">
              {selectedMedicine.name.split(" (")[0]} için stok sor
            </span>
            <span className="shrink-0 text-[10px] font-black text-emerald-700">
              {selectedMedicine.isOtc ? "Reçetesiz" : "Reçeteli"}
            </span>
          </div>
        )}
        {normPhone.isValid ? (
          <a
            className="w-full min-h-11 rounded-xl border border-red-200 bg-red-50/90 hover:bg-red-100 text-red-800 flex items-center justify-center gap-2 font-black text-sm sm:text-[15px] py-2.5 px-3 transition-colors tabular-nums text-center"
            href={`tel:${normPhone.telHref}`}
            onClick={(event) => event.stopPropagation()}
            title={displayPhone}
          >
            <Phone size={16} className="shrink-0 text-red-600" />
            <span className="break-words leading-tight">{displayPhone}</span>
          </a>
        ) : (
          <div className="w-full min-h-11 rounded-xl border border-slate-200 bg-slate-50 text-slate-600 flex items-center justify-center gap-2 font-semibold text-xs py-2.5 px-3 text-center">
            <Phone size={14} className="shrink-0 text-slate-400" />
            <span>Telefon kaydı bulunamadı ·</span>
            <Link
              href="/iletisim"
              onClick={(event) => event.stopPropagation()}
              className="underline font-bold text-red-700 hover:text-red-800"
            >
              Bildir
            </Link>
          </div>
        )}

        <div className="flex items-center gap-2">
          <a
            className="flex-1 min-h-11 button button-primary flex items-center justify-center gap-1.5 font-extrabold text-xs sm:text-sm py-2 px-3 rounded-xl whitespace-nowrap"
            href={mapsUrl}
            target="_blank"
            rel="noreferrer"
            onClick={(event) => event.stopPropagation()}
          >
            <Navigation size={14} className="shrink-0" /> {t.directionsBtn}
          </a>
          <a
            className="min-h-11 w-11 shrink-0 rounded-xl border border-[#25D366]/40 bg-[#25D366]/10 hover:bg-[#25D366]/20 flex items-center justify-center transition-colors"
            href={whatsappUrl}
            target="_blank"
            rel="noreferrer"
            onClick={(event) => event.stopPropagation()}
            title="WhatsApp ile Paylaş"
            aria-label="WhatsApp ile Paylaş"
          >
            <WhatsAppIcon size={26} />
          </a>
          <button
            type="button"
            onClick={handleShare}
            className="min-h-11 w-11 shrink-0 rounded-xl border border-gray-200 bg-gray-50 hover:bg-gray-100 text-gray-700 flex items-center justify-center cursor-pointer"
            title={t.shareBtn}
            aria-label={t.shareBtn}
          >
            <Share2 size={16} />
          </button>
        </div>
      </div>
    </article>
  );
}

export default function Home() {
  const { lang, t } = useLanguage();
  const [location, setLocation] = useLocation();
  const [cityList] = useState<Array<{ name: string; slug: string }>>(() => getLocalCities());

  const routeResolution = useMemo(() => {
    const clean = (location || "/").replace(/\/+$/, "") || "/";
    if (Object.values(LANG_HOME_PATHS).includes(clean) || isHighIntentHomePath(clean)) {
      return {
        hasRouteParam: false,
        valid: true,
        city: null as string | null,
        district: null as string | null,
        landmark: null as (typeof TOURIST_LANDMARKS)[number] | null,
        routeLang: detectLangFromPathname(clean),
      };
    }

    const parsed = parseLocalizedAreaPath(clean, cityList);
    if (parsed) {
      return {
        hasRouteParam: true,
        valid: true,
        city: parsed.city.name,
        district: parsed.district ? parsed.district.name : "Tümü",
        landmark: parsed.landmark || null,
        routeLang: parsed.lang,
      };
    }

    return {
      hasRouteParam: true,
      valid: false,
      city: null as string | null,
      district: null as string | null,
      landmark: null as (typeof TOURIST_LANDMARKS)[number] | null,
      routeLang: null,
    };
  }, [location, cityList]);

  const cachedLoc = getCachedUserLocation();
  const initialArea = useMemo(() => {
    if (routeResolution.hasRouteParam && routeResolution.valid && routeResolution.city) {
      return { city: routeResolution.city, district: routeResolution.district || "Tümü" };
    }
    if (cachedLoc) {
      return findNearestCityAndDistrict(cachedLoc.latitude, cachedLoc.longitude);
    }
    return { city: "İstanbul", district: "Tümü" };
  }, []);

  const [districtList, setDistrictList] = useState<string[]>(() =>
    getLocalDistricts(initialArea.city)
  );
  const [city, setCity] = useState(initialArea.city);
  const [district, setDistrict] = useState(initialArea.district);
  const [isManualAreaFilter, setIsManualAreaFilter] = useState<boolean>(
    Boolean(routeResolution.hasRouteParam && routeResolution.valid && routeResolution.city)
  );
  const [selectedDayIndex, setSelectedDayIndex] = useState(0);
  const [mapExpanded, setMapExpanded] = useState(false);
  const [posterOpen, setPosterOpen] = useState(false);
  const [listSearchQuery, setListSearchQuery] = useState("");
  const [pharmacyQuickFilter, setPharmacyQuickFilter] = useState<PharmacyQuickFilter>("all");
  const [selectedMedicine, setSelectedMedicine] = useState<SelectedMedicineInfo | null>(null);
  const [expandedGuideId, setExpandedGuideId] = useState<string | null>(
    HEALTH_EDITORIAL_GUIDES[0]?.id || null
  );

  const ssrInitial = useMemo(() => {
    if (typeof window === "undefined") return null;
    const raw = (window as { __SSR_INITIAL_PHARMACIES__?: { date?: string; pharmacies?: RawPharmacy[] } }).__SSR_INITIAL_PHARMACIES__;
    if (raw && Array.isArray(raw.pharmacies) && raw.pharmacies.length > 0) {
      return [
        {
          day: "Bugün",
          date: raw.date || getDutyShiftDateIso(),
          count: raw.pharmacies.length,
          pharmacies: raw.pharmacies,
        },
      ] as DayDutyGroup[];
    }
    return null;
  }, []);

  const [loading, setLoading] = useState(!ssrInitial);
  const [daysData, setDaysData] = useState<DayDutyGroup[]>(() => ssrInitial || []);
  const [sourceMeta, setSourceMeta] = useState<{ name: string; url?: string }>(() => ({
    name: ssrInitial ? "Resmi Nöbetçi Eczane Kayıtları (Ön Yükleme)" : "Resmi Nöbetçi Eczane Servisi",
  }));
  const [selectedPharmacy, setSelectedPharmacy] = useState(0);
  const [userLocation, setUserLocation] = useState<{ latitude: number; longitude: number } | null>(
    cachedLoc
  );
  const [isLocationSorted, setIsLocationSorted] = useState<boolean>(false);
  const lastFetchedRouteKeyRef = useRef<string>("");
  const fetchSeqRef = useRef<number>(0);

  // Dynamic Multilingual SEO Title, Meta Description & Canonical URL
  useEffect(() => {
    if (!routeResolution.valid) return;
    const cSlug = toTurkishSlug(city);
    const localCity = getLocalizedCityName(lang, cSlug, city);
    const localDist =
      district && district !== "Tümü"
        ? getLocalizedDistrictName(lang, cSlug, toTurkishSlug(district), district)
        : null;
    const areaText = localDist ? `${localDist}, ${localCity}` : localCity;
    updateMultilingualSEOMeta(lang, areaText);
  }, [city, district, lang, routeResolution.valid]);

  // Fetch nearest 15 pharmacies from a coordinate regardless of city/district borders
  const fetchNearestLocationPharmacies = async (
    lat: number,
    lng: number,
    fallbackCity?: string,
    fromGps = false,
    silent = false
  ) => {
    const seq = ++fetchSeqRef.current;
    if (!silent) {
      setLoading(true);
    }
    try {
      const result = await fetchNearestPharmaciesByCoordsAuto(lat, lng, 15);
      if (seq !== fetchSeqRef.current) return;
      if (result.pharmacies.length > 0) {
        setDaysData([
          {
            day: "Bugün",
            date: result.date,
            count: result.pharmacies.length,
            pharmacies: result.pharmacies,
          },
        ]);
        setSourceMeta({ name: result.sourceName || "Resmi Konum Bazlı Nöbetçi Eczane Servisi" });
        setSelectedDayIndex(0);
        setSelectedPharmacy(0);
        setIsLocationSorted(Boolean(fromGps));
      } else if (fallbackCity) {
        await fetchPharmacies(fallbackCity, "Tümü", fromGps ? { latitude: lat, longitude: lng } : null, seq);
      } else {
        setDaysData([]);
        setSelectedDayIndex(0);
        setSelectedPharmacy(0);
        setIsLocationSorted(false);
      }
    } catch {
      if (seq !== fetchSeqRef.current) return;
      if (fallbackCity) {
        await fetchPharmacies(fallbackCity, "Tümü", fromGps ? { latitude: lat, longitude: lng } : null, seq);
      } else {
        setDaysData([]);
        setSelectedDayIndex(0);
        setSelectedPharmacy(0);
        setIsLocationSorted(false);
      }
    } finally {
      if (seq === fetchSeqRef.current) {
        setLoading(false);
      }
    }
  };

  const handleCityChange = (newCity: string) => {
    setIsManualAreaFilter(true);
    setCity(newCity);
    const newDistricts = getLocalDistricts(newCity);
    setDistrictList(newDistricts);
    setDistrict("Tümü");
    const cSlug = toTurkishSlug(newCity);
    lastFetchedRouteKeyRef.current = `${newCity}|Tümü`;
    setLocation(buildLocalizedAreaPath(lang, cSlug));
    fetchPharmacies(newCity, "Tümü", userLocation);
  };

  const handleDistrictChange = (newDistrict: string) => {
    setIsManualAreaFilter(true);
    setDistrict(newDistrict);
    const cSlug = toTurkishSlug(city);
    lastFetchedRouteKeyRef.current = `${city}|${newDistrict}`;
    if (newDistrict && newDistrict !== "Tümü") {
      setLocation(buildLocalizedAreaPath(lang, cSlug, toTurkishSlug(newDistrict)));
    } else {
      setLocation(buildLocalizedAreaPath(lang, cSlug));
    }
    fetchPharmacies(city, newDistrict, userLocation);
  };

  const fetchPharmacies = async (
    targetCity: string,
    targetDistrict?: string,
    locOverride?: { latitude: number; longitude: number } | null,
    existingSeq?: number
  ) => {
    const seq = existingSeq ?? ++fetchSeqRef.current;
    setLoading(true);
    const candidateLoc = locOverride !== undefined ? locOverride : userLocation;

    let activeLoc: { latitude: number; longitude: number } | null = null;
    const usedRealGps = Boolean(candidateLoc && isUserInSelectedCity(candidateLoc, targetCity));
    if (usedRealGps && candidateLoc) {
      activeLoc = candidateLoc;
    } else {
      const coords = getDistrictCoordinates(targetCity, targetDistrict);
      activeLoc = { latitude: coords.lat, longitude: coords.lng };
    }

    try {
      const result = await fetchDutyPharmaciesAuto(targetCity, targetDistrict, activeLoc);
      if (seq !== fetchSeqRef.current) return;
      if (result.success && result.days.length > 0) {
        setDaysData(result.days);
        setSourceMeta({ name: result.sourceName, url: result.sourceUrl });
        const todayIdx = result.days.findIndex((d) => d.day === "Bugün");
        setSelectedDayIndex(todayIdx !== -1 ? todayIdx : 0);
        setSelectedPharmacy(0);
        setIsLocationSorted(usedRealGps);
      } else {
        setDaysData([]);
        setSelectedDayIndex(0);
        setSelectedPharmacy(0);
        setIsLocationSorted(false);
      }
    } catch {
      if (seq !== fetchSeqRef.current) return;
      setDaysData([]);
      setSelectedDayIndex(0);
      setSelectedPharmacy(0);
      setIsLocationSorted(false);
    } finally {
      if (seq === fetchSeqRef.current) {
        setLoading(false);
      }
    }
  };

  // GPS Nearby: ignore city/district borders and show max 15 nearest pharmacies to exact coordinate
  const findNearby = async () => {
    setIsManualAreaFilter(false);
    if (routeResolution.hasRouteParam) {
      lastFetchedRouteKeyRef.current = "__home__";
      setLocation(LANG_HOME_PATHS[lang]);
    }
    setLoading(true);
    try {
      const loc = await requestGlobalLocation(true);
      if (loc) {
        setUserLocation(loc);
        setCachedUserLocation(loc);

        const { city: detectedCity, district: detectedDistrict } = findNearestCityAndDistrict(
          loc.latitude,
          loc.longitude
        );
        setCity(detectedCity);
        const newDists = getLocalDistricts(detectedCity);
        setDistrictList(newDists);
        setDistrict(detectedDistrict);
        updateTrackedLocation(detectedCity, detectedDistrict);

        await fetchNearestLocationPharmacies(loc.latitude, loc.longitude, detectedCity, true);
      } else {
        setUserLocation(null);
        setIsLocationSorted(false);
        const fallbackCoord = getDistrictCoordinates(city, district);
        await fetchNearestLocationPharmacies(fallbackCoord.lat, fallbackCoord.lng, city, false);
      }
    } catch {
      setUserLocation(null);
      setIsLocationSorted(false);
      const fallbackCoord = getDistrictCoordinates(city, district);
      await fetchNearestLocationPharmacies(fallbackCoord.lat, fallbackCoord.lng, city, false);
    } finally {
      setLoading(false);
    }
  };

  // Sync state when navigating via clean city/district SEO links or browser back/forward
  useEffect(() => {
    if (!routeResolution.valid) return;
    if (routeResolution.hasRouteParam && routeResolution.city) {
      const targetCity = routeResolution.city;
      const targetDistrict = routeResolution.district || "Tümü";
      const key = `${targetCity}|${targetDistrict}`;
      if (lastFetchedRouteKeyRef.current !== key) {
        lastFetchedRouteKeyRef.current = key;
        setIsManualAreaFilter(true);
        setCity(targetCity);
        setDistrictList(getLocalDistricts(targetCity));
        setDistrict(targetDistrict);
        fetchPharmacies(targetCity, targetDistrict, userLocation);
      }
    } else if (lastFetchedRouteKeyRef.current && lastFetchedRouteKeyRef.current !== "__home__") {
      lastFetchedRouteKeyRef.current = "__home__";
      setIsManualAreaFilter(false);
      const anchor = userLocation
        ? { lat: userLocation.latitude, lng: userLocation.longitude }
        : getDistrictCoordinates(city, district);
      fetchNearestLocationPharmacies(anchor.lat, anchor.lng, city, Boolean(userLocation));
    }
  }, [routeResolution]);

  // Initial fetch & Auto GPS on homepage mount:
  // If user didn't open a specific city/district URL, ignore city/district lock and fetch nearest 15 pharmacies!
  useEffect(() => {
    if (!routeResolution.valid) return;
    let mounted = true;

    const startKey = `${initialArea.city}|${initialArea.district}`;
    lastFetchedRouteKeyRef.current = startKey;

    if (routeResolution.hasRouteParam && routeResolution.city) {
      fetchPharmacies(initialArea.city, initialArea.district, cachedLoc);
    } else {
      const initialCoord = cachedLoc
        ? { lat: cachedLoc.latitude, lng: cachedLoc.longitude }
        : getDistrictCoordinates(initialArea.city, initialArea.district);
      const hasPreloadedCards = Boolean(ssrInitial && ssrInitial.length > 0);
      fetchNearestLocationPharmacies(
        initialCoord.lat,
        initialCoord.lng,
        initialArea.city,
        Boolean(cachedLoc),
        hasPreloadedCards
      );

      requestGlobalLocation().then((loc) => {
        if (!mounted) return;
        if (!loc) {
          setUserLocation(null);
          setIsLocationSorted(false);
          return;
        }
        setUserLocation(loc);
        setIsManualAreaFilter(false);
        const { city: detectedCity, district: detectedDistrict } = findNearestCityAndDistrict(
          loc.latitude,
          loc.longitude
        );
        setCity(detectedCity);
        const newDists = getLocalDistricts(detectedCity);
        setDistrictList(newDists);
        setDistrict(detectedDistrict);
        fetchNearestLocationPharmacies(
          loc.latitude,
          loc.longitude,
          detectedCity,
          true,
          hasPreloadedCards
        );
      });
    }

    return () => {
      mounted = false;
    };
  }, []);

  const activeDayGroup = daysData[selectedDayIndex] || daysData[0];
  const activePharmacies = activeDayGroup?.pharmacies || [];

  const displayedPharmacies = useMemo(() => {
    let base = activePharmacies;
    if (pharmacyQuickFilter === "with_phone") {
      base = base.filter((p) => normalizeTurkishPhone(p.phone).isValid);
    } else if (pharmacyQuickFilter === "with_coords") {
      base = base.filter((p) => Boolean(p.hasExactLocation && p.location?.latitude && p.location?.longitude));
    }

    const q = listSearchQuery.trim().toLocaleLowerCase("tr-TR");
    if (!q || selectedMedicine) {
      return base;
    }

    const pharmacyMatches = base.filter((p) => {
      const hay = [
        p.name,
        p.address,
        p.landmark,
        p.addressDescription,
        p.district?.name,
        p.city?.name,
      ]
        .filter(Boolean)
        .join(" ")
        .toLocaleLowerCase("tr-TR");
      return hay.includes(q);
    });

    // If query is a medicine name (0 direct pharmacy name/address hits), keep all nearby duty pharmacies visible for stock confirmation
    return pharmacyMatches.length > 0 ? pharmacyMatches : base;
  }, [activePharmacies, pharmacyQuickFilter, listSearchQuery, selectedMedicine]);

  // Inject live Schema.org Pharmacy ItemList JSON-LD for active pharmacies
  useEffect(() => {
    if (typeof document === "undefined" || !routeResolution.valid) return;
    const scriptId = "pharmacy-list-jsonld";
    let scriptEl = document.getElementById(scriptId) as HTMLScriptElement | null;
    if (activePharmacies.length === 0) {
      if (scriptEl) scriptEl.remove();
      return;
    }
    if (!scriptEl) {
      scriptEl = document.createElement("script");
      scriptEl.id = scriptId;
      scriptEl.type = "application/ld+json";
      document.head.appendChild(scriptEl);
    }
    const areaTitle = district && district !== "Tümü" ? `${city} ${district}` : city;
    const listedPharmacies = activePharmacies.slice(0, 30);
    scriptEl.textContent = JSON.stringify({
      "@context": "https://schema.org",
      "@type": "ItemList",
      name: `${areaTitle} Nöbetçi Eczaneleri`,
      numberOfItems: listedPharmacies.length,
      itemListElement: listedPharmacies.map((p, idx) => {
        const normP = normalizeTurkishPhone(p.phone);
        return {
          "@type": "ListItem",
          position: idx + 1,
          item: {
            "@type": "Pharmacy",
            name: p.name,
            ...(normP.isValid ? { telephone: normP.telHref.replace(/^tel:/, "") } : {}),
            address: {
              "@type": "PostalAddress",
              streetAddress: p.address || "",
              addressLocality: p.district?.name || city,
              addressRegion: p.city?.name || city,
              addressCountry: "TR",
            },
            ...(p.location?.latitude && p.location?.longitude
              ? {
                  geo: {
                    "@type": "GeoCoordinates",
                    latitude: p.location.latitude,
                    longitude: p.location.longitude,
                  },
                }
              : {}),
          },
        };
      }),
    });
    return () => {
      const existing = document.getElementById(scriptId);
      if (existing) existing.remove();
    };
  }, [activePharmacies, city, district, routeResolution.valid]);

  const translateDayLabel = (rawDay?: string) => {
    if (!rawDay) return "";
    if (rawDay === "Dün") return t.dayYesterday;
    if (rawDay === "Bugün") return t.dayToday;
    if (rawDay === "Yarın") return t.dayTomorrow;
    return rawDay;
  };

  if (routeResolution.hasRouteParam && !routeResolution.valid) {
    return <NotFound />;
  }

  return (
    <main dir={isRtlLang(lang) ? "rtl" : "ltr"}>
      <TopBannerAd />
      <section className="hero-section py-1.5 sm:py-3">
        <AdRail side="left" />
        <div className="hero-content container px-2 sm:px-4">
          {routeResolution.hasRouteParam ? (
            <h1 className="text-base sm:text-2xl font-black mb-1 text-center leading-tight">
              {(() => {
                const cSlug = toTurkishSlug(city);
                const localCity = getLocalizedCityName(lang, cSlug, city);
                const localDist =
                  district && district !== "Tümü"
                    ? getLocalizedDistrictName(lang, cSlug, toTurkishSlug(district), district)
                    : null;
                const areaLabel = routeResolution.landmark
                  ? routeResolution.landmark.labels[lang] || routeResolution.landmark.labels.en
                  : localDist
                  ? `${localCity} ${localDist}`
                  : localCity;
                return (
                  <>
                    <span>{areaLabel}</span> · {t.dutyPharmaciesHeading}
                  </>
                );
              })()}
            </h1>
          ) : (
            <h1 className="sr-only">{t.dutyPharmaciesHeading}</h1>
          )}

          {/* Sloganın Altında Yalnızca Bayraklardan Oluşan Dil Seçim Buton Grubu */}
          <div dir="ltr" className="mb-2.5 flex justify-center">
            <ProminentLanguageBar />
          </div>

          <div className="search-panel max-w-2xl mx-auto bg-white p-2 sm:p-4 rounded-2xl shadow-xl border border-red-100 w-full">
            {/* Otomatik Canlı Harita - Kesin Yükseklik ile Bozulmayan ve Tek Ekrana Sığan Yapı */}
            <div
              dir="ltr"
              className="w-full mb-2 rounded-xl sm:rounded-2xl overflow-hidden border border-gray-200 shadow-xs bg-slate-100 relative z-0 transition-all duration-300"
              style={{
                height: mapExpanded
                  ? "clamp(340px, 56dvh, 480px)"
                  : "clamp(195px, calc(100dvh - 385px), 340px)",
              }}
            >
              <Suspense
                fallback={
                  <div className="w-full h-full flex items-center justify-center text-xs font-bold text-slate-400">
                    Harita yükleniyor...
                  </div>
                }
              >
                <RealLeafletMap
                  pharmacies={activePharmacies}
                  selectedPharmacy={selectedPharmacy}
                  userLocation={userLocation}
                  onSelect={(idx) => {
                    setSelectedPharmacy(idx);
                    const el = document.getElementById(`pharmacy-card-${idx}`);
                    if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
                  }}
                  areaTitle={`${city} ${district !== "Tümü" ? district : ""}`}
                />
              </Suspense>
              <button
                type="button"
                onClick={() => setMapExpanded((prev) => !prev)}
                className="absolute bottom-2 right-2 z-[400] bg-white/95 hover:bg-white text-slate-900 font-extrabold text-[11px] px-2.5 py-1 rounded-lg border border-slate-300 shadow-sm flex items-center gap-1 cursor-pointer"
              >
                {mapExpanded ? <Minimize2 size={12} /> : <Maximize2 size={12} />}
                <span>{mapExpanded ? t.mapCollapse : t.mapExpand}</span>
              </button>
            </div>

            {/* Yaşlılar ve Mobil Kullanıcılar İçin Çok Kolay İl / İlçe Seçimi + Tek Buton */}
            <div className="bg-slate-50/90 p-2 sm:p-3.5 rounded-xl sm:rounded-2xl border-2 border-slate-200">
              <div className="grid grid-cols-2 gap-2 sm:gap-3">
                {/* 1. Şehir / İl Seçimi */}
                <div>
                  <label className="block text-[11px] sm:text-xs font-extrabold text-slate-900 mb-0.5 truncate">
                    {t.selectCityLabel}
                  </label>
                  <select
                    value={city}
                    onChange={(e) => handleCityChange(e.target.value)}
                    aria-label={t.selectCityLabel}
                    disabled={loading}
                    className="w-full h-10 sm:h-11 px-2 sm:px-3 py-1 text-xs sm:text-sm font-bold text-slate-900 bg-white border-2 border-slate-300 rounded-xl focus:border-red-600 focus:ring-2 focus:ring-red-200 outline-none transition-all cursor-pointer"
                  >
                    {cityList.length > 0 ? (
                      cityList.map((item) => (
                        <option key={item.slug} value={item.name} className="py-2 text-base">
                          {item.name}
                        </option>
                      ))
                    ) : (
                      <option value="İstanbul">İstanbul</option>
                    )}
                  </select>
                </div>

                {/* 2. İlçe Seçimi */}
                <div>
                  <label className="block text-[11px] sm:text-xs font-extrabold text-slate-900 mb-0.5 truncate">
                    {t.selectDistrictLabel}
                  </label>
                  <select
                    value={district}
                    onChange={(e) => handleDistrictChange(e.target.value)}
                    aria-label={t.selectDistrictLabel}
                    disabled={loading}
                    className="w-full h-10 sm:h-11 px-2 sm:px-3 py-1 text-xs sm:text-sm font-bold text-slate-900 bg-white border-2 border-slate-300 rounded-xl focus:border-red-600 focus:ring-2 focus:ring-red-200 outline-none transition-all cursor-pointer"
                  >
                    <option value="Tümü">
                      {t.allDistrictsOption} ({districtList.length})
                    </option>
                    {districtList.map((dist) => (
                      <option key={dist} value={dist} className="py-2 text-base">
                        {dist}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Tek Bir Ana Aksiyon Butonu: Nöbetçi Eczaneleri Göster */}
              <button
                type="button"
                className="w-full mt-2 sm:mt-3 h-10 sm:h-11 bg-red-600 hover:bg-red-700 text-white font-black text-xs sm:text-base rounded-xl shadow-xs transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-[0.99]"
                onClick={() => {
                  if (isManualAreaFilter) {
                    fetchPharmacies(city, district, userLocation);
                  } else if (userLocation) {
                    fetchNearestLocationPharmacies(
                      userLocation.latitude,
                      userLocation.longitude,
                      city,
                      true
                    );
                  } else {
                    const coord = getDistrictCoordinates(city, district);
                    fetchNearestLocationPharmacies(coord.lat, coord.lng, city, false);
                  }
                  document.getElementById("sonuclar")?.scrollIntoView({ behavior: "smooth" });
                }}
                disabled={loading}
              >
                {loading ? (
                  <Loader2 className="w-4 h-4 sm:w-5 sm:h-5 animate-spin text-white shrink-0" />
                ) : (
                  <LocateFixed className="w-4 h-4 sm:w-5 sm:h-5 text-white shrink-0" />
                )}
                <span>{t.showDutyPharmaciesBtn}</span>
              </button>
            </div>

            {/* Konum Bildirim Çubuğu */}
            {userLocation && isLocationSorted ? (
              <div className="mt-2 px-3 py-2 rounded-xl border border-emerald-300 bg-emerald-50 text-emerald-800 text-xs font-bold flex items-center justify-between gap-2 transition-all">
                <div className="flex items-center gap-2 text-left min-w-0">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0 stroke-[3]" />
                  <span>{t.locationListedStatus}</span>
                </div>
                <button
                  type="button"
                  onClick={findNearby}
                  className="shrink-0 underline font-extrabold hover:opacity-80 cursor-pointer"
                >
                  {t.refreshGpsBtn}
                </button>
              </div>
            ) : (
              <div
                role="alert"
                className="mt-2.5 p-3.5 sm:p-4 rounded-2xl border-2 border-red-500 ring-2 ring-red-200/80 bg-red-50 text-red-950 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-all"
              >
                <div className="flex items-start gap-2.5 text-left">
                  <div className="w-8 h-8 rounded-xl bg-red-600 text-white flex items-center justify-center shrink-0 mt-0.5 shadow-xs">
                    <AlertTriangle className="w-4 h-4 stroke-[2.5]" />
                  </div>
                  <div className="space-y-0.5">
                    <p className="text-xs sm:text-sm font-black text-red-800 leading-snug">
                      {t.locationNotSortedTitle}
                    </p>
                    <p className="text-[11px] sm:text-xs font-semibold text-red-700 leading-relaxed">
                      {!userLocation ? t.locationFallbackStatus : t.locationManualAreaStatus}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={findNearby}
                  className="shrink-0 px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white font-black text-xs sm:text-sm shadow-xs flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                >
                  <LocateFixed className="w-4 h-4 shrink-0" />
                  <span>{t.refreshGpsBtn}</span>
                </button>
              </div>
            )}
          </div>
        </div>
        <AdRail side="right" />
      </section>

      {/* Results Section */}
      <section className="results-section" id="sonuclar">
        <div className="container">
          {/* Results Header with Day Tabs on Top Right */}
          <div className="results-heading flex flex-col md:flex-row md:items-end justify-between gap-4 pb-2">
            <div>
              {isManualAreaFilter && (
                <p className="eyebrow uppercase font-bold tracking-wider text-red-600">
                  {city} {district !== "Tümü" ? `· ${district}` : `· ${t.allDistrictsText}`}
                </p>
              )}
              <h2 className="text-2xl sm:text-3xl font-black text-gray-900 mt-1">
                {t.dutyPharmaciesHeading}
              </h2>
            </div>

            {/* Dün / Bugün / Yarın Buttons + Konuma En Yakın 15 + A4 Vitrin Çıktısı / PDF Butonu */}
            <div className="w-full md:w-auto flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
              {isManualAreaFilter && (
                <button
                  type="button"
                  onClick={findNearby}
                  className="min-h-10 py-2 px-3.5 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 font-black text-xs flex items-center justify-center gap-1.5 cursor-pointer transition-all whitespace-nowrap"
                >
                  <LocateFixed size={14} className="shrink-0" />
                  <span>Konuma En Yakın 15</span>
                </button>
              )}
              {activePharmacies.length > 0 && (
                <button
                  type="button"
                  onClick={() => setPosterOpen(true)}
                  className="min-h-10 py-2 px-3.5 rounded-xl bg-slate-900 hover:bg-black text-white font-black text-xs flex items-center justify-center gap-1.5 shadow-xs cursor-pointer transition-all whitespace-nowrap"
                >
                  <Printer size={14} className="text-red-400 shrink-0" />
                  <span>Vitrin Çıktısı / PDF Al</span>
                </button>
              )}

              {daysData.length > 0 && (
                <div
                  className={`w-full sm:w-auto grid ${
                    daysData.length === 1
                      ? "grid-cols-1"
                      : daysData.length === 2
                      ? "grid-cols-2"
                      : "grid-cols-3"
                  } sm:flex items-center gap-1 p-1 bg-slate-100 rounded-xl border border-slate-200 shadow-2xs`}
                >
                  {daysData.map((dGroup, idx) => {
                    const isSelected = selectedDayIndex === idx;
                    return (
                      <button
                        key={dGroup.day || idx}
                        type="button"
                        onClick={() => {
                          setSelectedDayIndex(idx);
                          setSelectedPharmacy(0);
                        }}
                        className={`min-h-10 py-2 px-2 sm:px-3.5 rounded-lg text-xs font-black transition-all cursor-pointer flex items-center justify-center gap-1 whitespace-nowrap ${
                          isSelected
                            ? "bg-red-600 text-white shadow-xs"
                            : "text-gray-700 hover:text-gray-950 hover:bg-white/80"
                        }`}
                      >
                        <span>{translateDayLabel(dGroup.day)}</span>
                        {dGroup.date && (
                          <span
                            className={`hidden sm:inline text-[10px] font-bold px-1.5 py-0.2 rounded ${
                              isSelected ? "bg-red-700 text-white" : "text-gray-500"
                            }`}
                          >
                            {dGroup.date.slice(5).replace("-", "/")}
                          </span>
                        )}
                        <span
                          className={`text-[10px] font-extrabold px-1.5 py-0.5 rounded-full ${
                            isSelected ? "bg-white text-red-600" : "bg-gray-200 text-gray-700"
                          }`}
                        >
                          {dGroup.count}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* 15 Dilde "Eczacıya Göster" Anlık İletişim Kartı + Turist İlaç Rehberi */}
          <div className="mt-3 mb-2 space-y-2.5">
            <ShowPharmacistBanner />
            {lang !== "tr" && (
              <Link
                href={TOURIST_GUIDE_PATHS[lang]}
                className="block rounded-2xl border border-emerald-200 bg-gradient-to-r from-emerald-50 via-white to-teal-50 p-3.5 sm:p-4 shadow-xs hover:border-emerald-400 hover:shadow-sm transition-all"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-[11px] font-black uppercase tracking-wider text-emerald-700">
                      {t.navDrugGuide}
                    </p>
                    <p className="text-sm sm:text-base font-extrabold text-slate-900">
                      {GUIDE_CTA_TITLE[lang]}
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1.5 text-xs font-black text-emerald-800 bg-emerald-100 px-3 py-1.5 rounded-xl whitespace-nowrap shrink-0 self-start sm:self-center">
                    <span>{t.navDrugGuide}</span>
                    <ArrowRight size={14} />
                  </span>
                </div>
              </Link>
            )}
          </div>

          {/* İlaç Adına ve Eczaneye Göre Anlık Arama & Filtreleme Çubuğu */}
          {!loading && activePharmacies.length > 0 && (
            <PharmacyMedicineSearchBar
              query={listSearchQuery}
              onQueryChange={setListSearchQuery}
              pharmacyQuickFilter={pharmacyQuickFilter}
              onPharmacyQuickFilterChange={setPharmacyQuickFilter}
              selectedMedicine={selectedMedicine}
              onSelectMedicine={setSelectedMedicine}
              totalPharmacyCount={activePharmacies.length}
              matchedPharmacyCount={displayedPharmacies.length}
              lang={lang}
            />
          )}

          {/* Results layout */}
          {loading ? (
            <div className="py-24 text-center space-y-4">
              <Loader2 size={42} className="animate-spin text-red-600 mx-auto" />
              <p className="text-base font-bold text-gray-700">Nöbetçi eczaneler alınıyor...</p>
              <p className="text-xs text-gray-400">
                Akıllı önbellek ve resmi kaynaklar kontrol ediliyor
              </p>
            </div>
          ) : activePharmacies.length === 0 ? (
            <div className="py-16 text-center bg-gray-50 rounded-2xl border border-dashed border-gray-300 p-8 space-y-3">
              <Cross size={36} className="text-gray-400 mx-auto" />
              <h3 className="text-lg font-bold text-gray-800">
                Seçilen bölgede nöbetçi eczane bulunamadı
              </h3>
              <p className="text-sm text-gray-500 max-w-md mx-auto">
                {city} {district !== "Tümü" ? district : ""} için nöbetçi kaydı henüz yayımlanmamış
                veya nöbet listesi güncelleniyor olabilir.
              </p>
              <button
                type="button"
                onClick={() => handleDistrictChange("Tümü")}
                className="button button-secondary text-xs inline-flex items-center gap-2 mt-2"
              >
                <Layers size={14} /> Tüm {city} İlçelerini Göster
              </button>
            </div>
          ) : displayedPharmacies.length === 0 ? (
            <div className="py-12 text-center bg-slate-50 rounded-2xl border border-dashed border-slate-300 p-6 space-y-3 mt-4">
              <Cross size={32} className="text-slate-400 mx-auto" />
              <h3 className="text-base font-extrabold text-slate-800">
                Seçili filtreyle eşleşen nöbetçi eczane bulunamadı
              </h3>
              <button
                type="button"
                onClick={() => {
                  setListSearchQuery("");
                  setSelectedMedicine(null);
                  setPharmacyQuickFilter("all");
                }}
                className="button button-secondary text-xs inline-flex items-center gap-2"
              >
                Filtreleri Temizle ({activePharmacies.length} Eczaneyi Göster)
              </button>
            </div>
          ) : (
            <div className="pharmacy-grid grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 items-stretch mt-4">
              {displayedPharmacies.map((pharmacy, index) => (
                <div key={pharmacy.id || pharmacy.name + index} className="contents">
                  <div id={`pharmacy-card-${index}`} className="h-full">
                    <PharmacyCard
                      pharmacy={pharmacy}
                      index={index}
                      selected={index === selectedPharmacy}
                      onSelect={() => setSelectedPharmacy(index)}
                      userLocation={userLocation}
                      selectedMedicine={selectedMedicine}
                    />
                  </div>
                  {index === 2 && (
                    <div className="h-full">
                      <InlineListAd index={1} />
                    </div>
                  )}
                  {index === 5 && (
                    <div className="col-span-full">
                      <MobileAd />
                    </div>
                  )}
                  {index === 11 && (
                    <div className="h-full">
                      <InlineListAd index={2} />
                    </div>
                  )}
                </div>
              ))}
              {displayedPharmacies.length <= 5 && (
                <div className="col-span-full">
                  <MobileAd />
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Hızlı Sağlık & İlaç Araçları Şeridi */}
      <section className="py-6 bg-slate-50 border-t border-slate-200" id="saglik-portali-araclari">
        <div className="container max-w-6xl mx-auto px-4">
          <div className="p-3 sm:p-4 rounded-2xl bg-slate-900 text-white shadow-sm">
            <div className="flex items-center justify-between gap-2 mb-2.5">
              <h2 className="text-xs sm:text-sm font-extrabold text-white">
                Hızlı Sağlık &amp; İlaç Araçları
              </h2>
              <Link
                href="/saglik-araclari"
                className="text-xs font-bold text-emerald-400 hover:underline inline-flex items-center gap-1 whitespace-nowrap"
              >
                <span>Tüm Araçlar</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <Link
                href="/en-yakin-hastane"
                className="p-2.5 rounded-xl bg-slate-800 hover:bg-red-600 text-white text-xs font-extrabold flex items-center gap-2 transition-colors border border-slate-700"
              >
                <span className="w-5 h-5 rounded-md bg-red-600 text-white text-[10px] font-black flex items-center justify-center shrink-0">
                  1
                </span>
                <span className="truncate">Acil Hastane &amp; ASM</span>
              </Link>
              <Link
                href="/blog"
                className="p-2.5 rounded-xl bg-slate-800 hover:bg-emerald-600 text-white text-xs font-extrabold flex items-center gap-2 transition-colors border border-slate-700"
              >
                <span className="w-5 h-5 rounded-md bg-emerald-600 text-white text-[10px] font-black flex items-center justify-center shrink-0">
                  2
                </span>
                <span className="truncate">İlaç Rehberi &amp; Fiyatlar</span>
              </Link>
              <Link
                href="/sgk-katki-payi-hesaplayici"
                className="p-2.5 rounded-xl bg-slate-800 hover:bg-emerald-600 text-white text-xs font-extrabold flex items-center gap-2 transition-colors border border-slate-700"
              >
                <span className="w-5 h-5 rounded-md bg-emerald-600 text-white text-[10px] font-black flex items-center justify-center shrink-0">
                  3
                </span>
                <span className="truncate">SGK Katkı Payı</span>
              </Link>
              <Link
                href="/ilk-yardim"
                className="p-2.5 rounded-xl bg-slate-800 hover:bg-rose-600 text-white text-xs font-extrabold flex items-center gap-2 transition-colors border border-slate-700"
              >
                <span className="w-5 h-5 rounded-md bg-rose-600 text-white text-[10px] font-black flex items-center justify-center shrink-0">
                  4
                </span>
                <span className="truncate">Acil İlk Yardım</span>
              </Link>
              <Link
                href="/ilac-etkilesim"
                className="p-2.5 rounded-xl bg-slate-800 hover:bg-indigo-600 text-white text-xs font-extrabold flex items-center gap-2 transition-colors border border-slate-700"
              >
                <span className="w-5 h-5 rounded-md bg-indigo-600 text-white text-[10px] font-black flex items-center justify-center shrink-0">
                  5
                </span>
                <span className="truncate">İlaç Etkileşimi</span>
              </Link>
              <Link
                href="/kan-bagisi"
                className="p-2.5 rounded-xl bg-slate-800 hover:bg-red-600 text-white text-xs font-extrabold flex items-center gap-2 transition-colors border border-slate-700"
              >
                <span className="w-5 h-5 rounded-md bg-red-600 text-white text-[10px] font-black flex items-center justify-center shrink-0">
                  6
                </span>
                <span className="truncate">Kızılay Kan Rehberi</span>
              </Link>
              <Link
                href="/titck-ilac-geri-cekme"
                className="p-2.5 rounded-xl bg-slate-800 hover:bg-amber-600 text-white text-xs font-extrabold flex items-center gap-2 transition-colors border border-slate-700"
              >
                <span className="w-5 h-5 rounded-md bg-amber-600 text-white text-[10px] font-black flex items-center justify-center shrink-0">
                  7
                </span>
                <span className="truncate">TİTCK İlaç Toplatma</span>
              </Link>
              <Link
                href="/veri-kaynaklari"
                className="p-2.5 rounded-xl bg-slate-800 hover:bg-cyan-600 text-white text-xs font-extrabold flex items-center gap-2 transition-colors border border-slate-700"
              >
                <span className="w-5 h-5 rounded-md bg-cyan-600 text-white text-[10px] font-black flex items-center justify-center shrink-0">
                  8
                </span>
                <span className="truncate">Veri Kaynakları</span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Özgün Nöbetçi Eczane Rehberi, Bölgesel Bilgilendirme & Sıkça Sorulan Sorular */}
      <section
        id="eczane-bilgi-rehberi"
        aria-label="Nöbetçi Eczane Rehberi ve Sıkça Sorulan Sorular"
        className="py-10 bg-white border-t border-slate-200"
      >
        <div className="container max-w-6xl mx-auto px-4 space-y-10">
          {(() => {
            const regionSummary = buildRegionEditorialSummary(city, district);
            return (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                <div className="lg:col-span-7 space-y-4">
                  <p className="text-xs font-bold uppercase tracking-wider text-red-700">
                    Bölgesel Bilgilendirme &amp; Mevzuat
                  </p>
                  <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 leading-tight [text-wrap:balance]">
                    {regionSummary.heading}
                  </h2>
                  <div className="space-y-3 text-sm sm:text-[15px] text-slate-700 leading-relaxed max-w-prose">
                    {regionSummary.paragraphs.map((para) => (
                      <p key={para}>{para}</p>
                    ))}
                  </div>
                  <div className="pt-2 flex flex-wrap items-center gap-4 text-xs sm:text-sm font-bold">
                    <Link href="/sss" className="text-red-700 hover:underline inline-flex items-center gap-1">
                      <span>Tüm Sıkça Sorulan Sorular</span>
                      <ArrowRight size={14} />
                    </Link>
                    <Link href="/veri-kaynaklari" className="text-slate-700 hover:text-slate-900 underline">
                      Resmi Veri Doğrulama Süreci
                    </Link>
                    <Link href="/hakkimizda" className="text-slate-700 hover:text-slate-900 underline">
                      Hakkımızda
                    </Link>
                  </div>
                </div>

                <div className="lg:col-span-5 bg-slate-50 rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-4">
                  <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-200">
                    <h3 className="text-sm sm:text-base font-extrabold text-slate-900">
                      Sıkça Sorulan Sorular
                    </h3>
                    <Link href="/sss" className="text-xs font-bold text-red-700 hover:underline whitespace-nowrap">
                      Tümü ({PHARMACY_FAQ_ITEMS.length})
                    </Link>
                  </div>
                  <div className="divide-y divide-slate-200">
                    {PHARMACY_FAQ_ITEMS.slice(0, 4).map((faq) => (
                      <div key={faq.id} className="py-3 first:pt-0 last:pb-0 space-y-1">
                        <h4 className="text-xs sm:text-sm font-bold text-slate-900 leading-snug">
                          {faq.question}
                        </h4>
                        <p className="text-xs text-slate-600 leading-relaxed">
                          {faq.answer}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            );
          })()}

          <div className="pt-8 border-t border-slate-200 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-red-700">
                  Editoryal Sağlık Kütüphanesi
                </p>
                <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 mt-0.5">
                  Eczane, Reçete ve Acil İlaç Rehberleri
                </h2>
              </div>
              <Link
                href="/blog#saglik-makaleleri"
                className="text-xs sm:text-sm font-bold text-red-700 hover:underline inline-flex items-center gap-1 whitespace-nowrap"
              >
                <span>Tüm Rehber Yazılarını Oku ({HEALTH_EDITORIAL_GUIDES.length})</span>
                <ArrowRight size={14} />
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5 items-stretch">
              {HEALTH_EDITORIAL_GUIDES.slice(0, 3).map((article) => {
                const isOpen = expandedGuideId === article.id;
                return (
                  <article
                    key={article.id}
                    className="bg-slate-50/70 rounded-2xl border border-slate-200 p-5 flex flex-col justify-between space-y-4"
                  >
                    <div className="space-y-2">
                      <p className="text-xs text-slate-500 font-medium">
                        {article.category} · {article.readMinutes} dk okuma
                      </p>
                      <h3 className="text-base font-extrabold text-slate-900 leading-snug">
                        {article.title}
                      </h3>
                      <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                        {article.summary}
                      </p>

                      {isOpen && (
                        <div className="pt-3 mt-3 border-t border-slate-200 space-y-2.5 text-xs sm:text-sm text-slate-700 leading-relaxed">
                          {article.paragraphs.map((p) => (
                            <p key={p}>{p}</p>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="pt-2 border-t border-slate-200/80 flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedGuideId((prev) => (prev === article.id ? null : article.id))
                        }
                        className="text-xs font-bold text-red-700 hover:underline cursor-pointer"
                      >
                        {isOpen ? "Özete Dön" : "Tamamını Oku"}
                      </button>
                      <Link
                        href="/blog"
                        className="text-xs font-semibold text-slate-600 hover:text-slate-900"
                      >
                        İlaç Rehberi →
                      </Link>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Kompakt İl, İlçe & Semt Bağlantıları */}
      <section className="py-8 bg-white border-t border-gray-100">
        <div className="container max-w-6xl mx-auto px-4 space-y-6">
          {districtList.filter((d) => d !== "Tümü").length > 0 && (
            <div>
              <h3 className="text-xs font-black text-gray-700 uppercase tracking-wider mb-2.5">
                {getLocalizedCityName(lang, toTurkishSlug(city), city)} ({districtList.filter((d) => d !== "Tümü").length})
              </h3>
              <div className="flex flex-wrap gap-1.5">
                {districtList
                  .filter((d) => d !== "Tümü")
                  .map((d) => {
                    const cSlug = toTurkishSlug(city);
                    const dSlug = toTurkishSlug(d);
                    const href = buildLocalizedAreaPath(lang, cSlug, dSlug);
                    const localD = getLocalizedDistrictName(lang, cSlug, dSlug, d);
                    return (
                      <Link
                        key={d}
                        href={href}
                        onClick={() => {
                          document.getElementById("sonuclar")?.scrollIntoView({ behavior: "smooth" });
                        }}
                        className={`px-2.5 py-1 rounded-lg text-xs font-bold border transition-all ${
                          district === d
                            ? "bg-red-600 text-white border-red-600"
                            : "bg-white text-gray-700 border-gray-200 hover:bg-red-50 hover:text-red-700 hover:border-red-300"
                        }`}
                      >
                        {localD}
                      </Link>
                    );
                  })}
              </div>
            </div>
          )}

          <div className="pt-5 border-t border-gray-100">
            <h3 className="text-xs font-black text-gray-700 uppercase tracking-wider mb-2.5 flex items-center gap-1.5">
              <Plane size={14} className="text-red-600" />
              <span>
                {({
                  tr: "Popüler Bölgeler & Havalimanları",
                  en: "Airports & Resorts",
                  de: "Flughäfen & Urlaubsorte",
                  ru: "Аэропорты и курорты",
                  ar: "المطارات والمنتجعات",
                  fr: "Aéroports & Stations balnéaires",
                  fa: "فرودگاه‌ها و مناطق توریستی",
                  nl: "Luchthavens & Badplaatsen",
                  pl: "Lotniska i Kurorty",
                  uk: "Аеропорти та курорти",
                  ro: "Aeroporturi și Stațiuni",
                  it: "Aeroporti e Località Turistiche",
                  es: "Aeropuertos y Zonas Turísticas",
                  zh: "热门机场与度假胜地",
                  ka: "აეროპორტები და კურორტები",
                } as Record<SeoLang, string>)[lang]}
              </span>
            </h3>
            <div className="flex flex-wrap gap-1.5">
              {TOURIST_LANDMARKS.map((lm) => (
                <Link
                  key={lm.slug}
                  href={buildLandmarkPath(lang, lm.slug)}
                  onClick={() => {
                    document.getElementById("sonuclar")?.scrollIntoView({ behavior: "smooth" });
                  }}
                  className="px-2.5 py-1 rounded-lg bg-red-50/70 hover:bg-red-600 hover:text-white border border-red-200/80 text-xs font-bold text-red-900 transition-all"
                >
                  {lm.labels[lang] || lm.labels.tr}
                </Link>
              ))}
            </div>
          </div>

          <div className="pt-5 border-t border-gray-100">
            <h3 className="text-xs font-black text-gray-500 uppercase tracking-wider mb-2.5">
              {cityList.length} İl Nöbetçi Eczaneler
            </h3>
            <div className="flex flex-wrap gap-1.5">
              {cityList.map((c) => (
                <Link
                  key={c.slug}
                  href={buildLocalizedAreaPath(lang, c.slug)}
                  onClick={() => {
                    document.getElementById("sonuclar")?.scrollIntoView({ behavior: "smooth" });
                  }}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-semibold border transition-all ${
                    city === c.name
                      ? "bg-red-600 text-white border-red-600"
                      : "bg-gray-50 text-gray-600 border-gray-200 hover:text-red-700 hover:border-red-200"
                  }`}
                >
                  {lang === "tr" ? c.name : getLocalizedCityName(lang, c.slug, c.name)}
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Veri Kaynağı, Türkiye Saati Güncellemesi & Hata Bildirimi — Sayfa En Alt Bilgi Satırı */}
      {(() => {
        const trToday = getIstanbulDateIso();
        const trShift = getDutyShiftDateIso();
        const listDate = activeDayGroup?.date;
        const isFreshDate = !listDate || listDate === trToday || listDate === trShift;
        return (
          <section className="py-3.5 bg-slate-50 border-t border-slate-200/80">
            <div className="container max-w-6xl mx-auto px-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 text-[11px] text-slate-500">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <span>
                  <strong className="font-semibold text-slate-700">Veri Kaynağı:</strong>{" "}
                  {sourceMeta.url ? (
                    <a
                      href={sourceMeta.url}
                      target="_blank"
                      rel="noreferrer"
                      className="underline hover:text-red-700"
                    >
                      {sourceMeta.name}
                    </a>
                  ) : (
                    <span>{sourceMeta.name}</span>
                  )}
                </span>
                {listDate && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>
                      Nöbet Tarihi: <span className="font-mono font-semibold text-slate-700">{listDate}</span>{" "}
                      (Türkiye Saati · 09:00 devri)
                    </span>
                  </>
                )}
                {!isFreshDate && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-amber-700 font-semibold">
                      Liste tarihi bugünün nöbet devriyle eşleşmiyor olabilir; yola çıkmadan önce telefonla teyit edin.
                    </span>
                  </>
                )}
              </div>
              <Link
                href="/iletisim"
                className="font-semibold text-red-700 hover:underline whitespace-nowrap"
              >
                Hatalı bilgi / veri hatası bildir →
              </Link>
            </div>
          </section>
        );
      })()}

      {/* A4 Eczane Vitrin Çıktısı & PDF Modalı (Yalnızca Açıldığında Yüklenir) */}
      {posterOpen && (
        <Suspense fallback={null}>
          <PrintableDutyPosterModal
            open={posterOpen}
            onClose={() => setPosterOpen(false)}
            pharmacies={activePharmacies}
            city={city}
            district={district}
            dayLabel={translateDayLabel(activeDayGroup?.day) || "Bugün"}
            dutyDate={activeDayGroup?.date}
            userLocation={userLocation}
          />
        </Suspense>
      )}
    </main>
  );
}
