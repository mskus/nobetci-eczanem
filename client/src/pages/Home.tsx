import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation } from "wouter";
import { toTurkishSlug } from "@shared/turkeyDistricts";
import {
  TOURIST_GUIDE_PATHS,
  TOURIST_LANDMARKS,
  buildLandmarkPath,
  buildLocalizedAreaPath,
  detectLangFromPathname,
  getLocalizedCityName,
  getLocalizedDistrictName,
  parseLocalizedAreaPath,
} from "@shared/internationalSeo";
import NotFound from "@/pages/NotFound";
import {
  ArrowRight,
  Check,
  Clock3,
  Cross,
  MapPin,
  Navigation,
  Phone,
  Sparkles,
  AlertTriangle,
  Loader2,
  Layers,
  LocateFixed,
  Calculator,
  Wind,
  ShieldAlert,
  Pill,
  Droplets,
  HeartPulse,
  Share2,
  Maximize2,
  Minimize2,
  Compass,
  Building2,
  BookOpen,
  ThumbsUp,
  Search,
  HelpCircle,
  CheckCircle2,
  MessageCircle,
  Plane,
  Printer,
} from "lucide-react";
import { toast } from "sonner";
import { AdRail, MobileAd, ProminentLanguageBar, SectionHeading } from "@/components/SiteLayout";
import { RealLeafletMap } from "@/components/RealLeafletMap";
import { ShowPharmacistBanner } from "@/components/ShowPharmacistCard";
import { PrintableDutyPosterModal } from "@/components/PrintableDutyPosterModal";
import { SUPPORTED_LANGUAGES, updateMultilingualSEOMeta, useLanguage } from "@/lib/i18n";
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
  fetchNearbyPharmaciesAuto,
  buildPharmacyDirections,
  type RawPharmacy,
  type DayDutyGroup,
} from "@/lib/pharmacyService";

function formatCleanPhone(phoneStr?: string | null): string {
  if (!phoneStr) return "Telefon Et";
  const parts = phoneStr
    .split(/[\/,;]+/)
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length === 0) return "Telefon Et";

  return parts
    .map((part) => {
      const digits = part.replace(/[^0-9]/g, "");
      if (digits.length === 10) {
        return `0 (${digits.slice(0, 3)}) ${digits.slice(3, 6)} ${digits.slice(6, 8)} ${digits.slice(8, 10)}`;
      }
      if (digits.length === 11 && digits.startsWith("0")) {
        return `0 (${digits.slice(1, 4)}) ${digits.slice(4, 7)} ${digits.slice(7, 9)} ${digits.slice(9, 11)}`;
      }
      if (digits.length === 12 && digits.startsWith("90")) {
        const local = digits.slice(2);
        return `0 (${local.slice(0, 3)}) ${local.slice(3, 6)} ${local.slice(6, 8)} ${local.slice(8, 10)}`;
      }
      return part;
    })
    .join(" / ");
}

function getPrimaryTelHref(phoneStr?: string | null): string {
  if (!phoneStr) return "";
  const first = phoneStr.split(/[\/,;]+/)[0] || phoneStr;
  return first.replace(/[^0-9+]/g, "");
}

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

function InlineListAd({ index }: { index: number }) {
  const adContents = [
    {
      title: "En Yakın 7/24 Acil Hastane & ASM",
      subtitle:
        "Bulunduğunuz konuma en yakın devlet hastaneleri, şehir hastaneleri, aile sağlığı merkezleri (sağlık ocakları) ve sağlık kabinlerini haritada görüntüleyin.",
      tag: "ACİL SAĞLIK",
      cta: "En Yakın Hastaneleri Gör",
      link: "/en-yakin-hastane",
      highlight: "81 İl Doğrulanmış Hastane Haritası",
    },
    {
      title: "SGK İlaç Katkı Payı & Eşdeğer Farkı",
      subtitle:
        "Reçetenizdeki ilaçlar için çalışan (%20) ve emekli (%10) SGK katkı payını, muayene ücretini ve fiyat farkını saniyeler içinde hesaplayın.",
      tag: "HESAPLAMA ARACI",
      cta: "Katkı Payı Hesapla",
      link: "/sgk-katki-payi-hesaplayici",
      highlight: "Resmi SGK & MEDULA Kuralları",
    },
    {
      title: "İlaç Fiyatları, Barkod & Reçete Rehberi",
      subtitle:
        "Hangi ilaçlar reçetesiz (OTC) alınır? Ağrı kesiciler, antibiyotikler ve çocuk ateş düşürücü doz tablolarını inceleyin.",
      tag: "İLAÇ REHBERİ",
      cta: "İlaç Rehberini Aç",
      link: "/blog",
      highlight: "2026 Güncel TİTCK İlaç Listesi",
    },
    {
      title: "112 Acil & ALO 184 Sağlık Danışma",
      subtitle:
        "Hayati tehlike arz eden acil sağlık durumlarında vakit kaybetmeden 112 Acil Çağrı Merkezini, ilaç danışma için ALO 184 hattını arayınız.",
      tag: "ACİL ÇAĞRI",
      cta: "112 Acil Ara",
      link: "tel:112",
      highlight: "Ücretsiz 7/24 Resmi Çağrı Hattı",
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
              {ad.tag} · SAĞLIK SERVİSİ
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
}: {
  pharmacy: RawPharmacy;
  index: number;
  selected: boolean;
  onSelect: () => void;
  userLocation?: { latitude: number; longitude: number } | null;
}) {
  const { t } = useLanguage();
  const isAddressRejected =
    !pharmacy.address ||
    pharmacy.dataQuality?.status === "rejected" ||
    pharmacy.address.trim() === "";

  const cleanPhone = getPrimaryTelHref(pharmacy.phone);
  const displayPhone = formatCleanPhone(pharmacy.phone);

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
      pharmacy.location?.longitude &&
      isUserInSelectedCity(userLocation, pharmacy.city?.name || "")
    ) {
      return calculateDistanceKm(
        userLocation.latitude,
        userLocation.longitude,
        pharmacy.location.latitude,
        pharmacy.location.longitude
      );
    }
    return undefined;
  }, [pharmacy.distance, pharmacy.hasExactLocation, pharmacy.location, pharmacy.city, userLocation]);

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
                {pharmacy.district?.name || pharmacy.city?.name || ""}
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

      {/* Mobil Ergonomik Aksiyon Butonları (Tam Telefon Numarası + Tek Tık Aksiyonlar) */}
      <div className="mt-auto pt-2 space-y-2">
        <a
          className="w-full min-h-11 rounded-xl border border-red-200 bg-red-50/90 hover:bg-red-100 text-red-800 flex items-center justify-center gap-2 font-black text-sm sm:text-[15px] py-2.5 px-3 transition-colors tabular-nums text-center"
          href={cleanPhone ? `tel:${cleanPhone}` : undefined}
          onClick={(event) => {
            event.stopPropagation();
            if (!cleanPhone) event.preventDefault();
          }}
          title={displayPhone}
        >
          <Phone size={16} className="shrink-0 text-red-600" />
          <span className="break-words leading-tight">{displayPhone || t.callBtn}</span>
        </a>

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
            className="min-h-11 w-11 shrink-0 rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 flex items-center justify-center transition-colors"
            href={whatsappUrl}
            target="_blank"
            rel="noreferrer"
            onClick={(event) => event.stopPropagation()}
            title="WhatsApp ile Paylaş"
            aria-label="WhatsApp ile Paylaş"
          >
            <MessageCircle size={17} />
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

function InteractiveFAQSection() {
  const { lang, t } = useLanguage();
  const [activeCategory, setActiveCategory] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [helpfulVotes, setHelpfulVotes] = useState<Record<number, boolean>>({});

  // Dynamic Schema.org JSON-LD FAQPage structured data injection for Google, Yandex, Bing search engines
  useEffect(() => {
    if (!t.faqs || t.faqs.length === 0) return;

    const faqSchema = {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      "mainEntity": t.faqs.map((faq) => ({
        "@type": "Question",
        "name": faq.question,
        "acceptedAnswer": {
          "@type": "Answer",
          "text": faq.answer,
        },
      })),
    };

    let scriptTag = document.getElementById("faq-jsonld-schema") as HTMLScriptElement | null;
    if (!scriptTag) {
      scriptTag = document.createElement("script");
      scriptTag.id = "faq-jsonld-schema";
      scriptTag.type = "application/ld+json";
      document.head.appendChild(scriptTag);
    }
    scriptTag.textContent = JSON.stringify(faqSchema);

    return () => {
      const tag = document.getElementById("faq-jsonld-schema");
      if (tag) tag.remove();
    };
  }, [lang, t.faqs]);

  // Extract unique categories dynamically
  const categories = useMemo(() => {
    const set = new Set<string>();
    t.faqs.forEach((item) => {
      if (item.category) set.add(item.category);
    });
    return Array.from(set);
  }, [t.faqs]);

  const filteredFaqs = useMemo(() => {
    return t.faqs.filter((item) => {
      const matchesCat = activeCategory === "all" || item.category === activeCategory;
      const matchesSearch =
        searchQuery.trim() === "" ||
        item.question.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.answer.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (item.category && item.category.toLowerCase().includes(searchQuery.toLowerCase()));
      return matchesCat && matchesSearch;
    });
  }, [t.faqs, activeCategory, searchQuery]);

  const toggleHelpful = (idx: number) => {
    setHelpfulVotes((prev) => {
      const isCurrentlyHelpful = !prev[idx];
      if (isCurrentlyHelpful) {
        toast.success(
          lang === "tr"
            ? "Geri bildiriminiz için teşekkür ederiz!"
            : lang === "de"
            ? "Vielen Dank für Ihr Feedback!"
            : lang === "ar"
            ? "شكراً لك على تقييمك!"
            : lang === "ru"
            ? "Спасибо за ваш отзыв!"
            : "Thank you for your feedback!"
        );
      }
      return { ...prev, [idx]: isCurrentlyHelpful };
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="text-left space-y-2">
        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-red-50 text-red-700 font-extrabold text-xs border border-red-200">
          <HelpCircle size={14} className="text-red-600 shrink-0" />
          <span>SCHEMA.ORG JSON-LD FAQPAGE</span>
        </div>
        <h2 className="text-2xl sm:text-3xl font-black text-gray-900 leading-tight">
          {t.faqHeading}
        </h2>
        <p className="text-sm sm:text-base text-gray-600 max-w-3xl leading-relaxed">
          {t.faqSubheading}
        </p>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-gray-50 p-3 sm:p-4 rounded-2xl border border-gray-200">
        {/* Category Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 scrollbar-none min-w-0 flex-1">
          <button
            type="button"
            onClick={() => setActiveCategory("all")}
            className={`px-3 py-1.5 rounded-xl text-xs font-extrabold transition-all shrink-0 cursor-pointer ${
              activeCategory === "all"
                ? "bg-red-600 text-white shadow-xs"
                : "bg-white text-gray-700 hover:bg-gray-200 border border-gray-200"
            }`}
          >
            {lang === "tr"
              ? "Tümü"
              : lang === "de"
              ? "Alle"
              : lang === "ar"
              ? "الكل"
              : lang === "ru"
              ? "Все"
              : "All"}{" "}
            ({t.faqs.length})
          </button>
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setActiveCategory(cat)}
              className={`px-3 py-1.5 rounded-xl text-xs font-extrabold transition-all shrink-0 cursor-pointer ${
                activeCategory === cat
                  ? "bg-red-600 text-white shadow-xs"
                  : "bg-white text-gray-700 hover:bg-gray-200 border border-gray-200"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Search Input */}
        <div className="relative w-full sm:w-64 shrink-0">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={
              lang === "tr"
                ? "Soru veya konu ara..."
                : lang === "de"
                ? "Frage suchen..."
                : lang === "ar"
                ? "بحث عن سؤال..."
                : lang === "ru"
                ? "Поиск вопроса..."
                : "Search questions..."
            }
            className="w-full pl-9 pr-3 py-2 bg-white text-xs font-bold text-gray-900 border border-gray-300 rounded-xl focus:border-red-600 focus:ring-1 focus:ring-red-200 outline-none"
          />
        </div>
      </div>

      {/* Responsive Grid Layout of FAQ Items */}
      {filteredFaqs.length === 0 ? (
        <div className="p-8 text-center bg-gray-50 rounded-2xl border border-dashed border-gray-300">
          <HelpCircle size={32} className="mx-auto text-gray-400 mb-2" />
          <p className="text-sm font-bold text-gray-600">
            {lang === "tr" ? "Aradığınız kriterlere uygun soru bulunamadı." : "No matching questions found."}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5 items-stretch">
          {filteredFaqs.map((faq, idx) => {
            const isHelpful = !!helpfulVotes[idx];
            return (
              <article
                key={faq.question + idx}
                className="h-full flex flex-col justify-between p-5 rounded-2xl bg-slate-50/80 border border-slate-200 hover:border-red-300 hover:bg-white hover:shadow-md transition-all text-left"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2.5">
                    <span className="text-[10px] font-black uppercase tracking-wider text-red-700 bg-red-100/80 px-2 py-0.5 rounded-md border border-red-200">
                      {faq.category || "SSS"}
                    </span>
                    <span className="text-[11px] font-extrabold text-gray-400">#{idx + 1}</span>
                  </div>

                  <h3 className="text-base font-extrabold text-gray-900 leading-snug mb-2 flex items-start gap-2">
                    <CheckCircle2 size={18} className="text-red-600 shrink-0 mt-0.5" />
                    <span>{faq.question}</span>
                  </h3>

                  <p className="text-xs sm:text-sm text-gray-600 leading-relaxed pt-1 pl-6">
                    {faq.answer}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-200/80 flex items-center justify-between text-xs">
                  <span className="text-[11px] font-semibold text-slate-500">
                    {lang === "tr"
                      ? "Doğrulanmış Resmi Bilgi"
                      : lang === "de"
                      ? "Verifizierte Information"
                      : "Verified Official Info"}
                  </span>

                  <button
                    type="button"
                    onClick={() => toggleHelpful(idx)}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      isHelpful
                        ? "bg-emerald-100 text-emerald-800 border border-emerald-300"
                        : "bg-white hover:bg-slate-100 text-slate-700 border border-slate-200"
                    }`}
                  >
                    <ThumbsUp size={13} className={isHelpful ? "fill-emerald-700 text-emerald-700" : ""} />
                    <span>
                      {isHelpful
                        ? lang === "tr"
                          ? "Faydalı Bulundu"
                          : "Helpful"
                        : lang === "tr"
                        ? "Faydalı mı?"
                        : "Helpful?"}
                    </span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function Home() {
  const { lang, setLang, t } = useLanguage();
  const [location, setLocation] = useLocation();
  const [cityList] = useState<Array<{ name: string; slug: string }>>(() => getLocalCities());

  const routeResolution = useMemo(() => {
    const clean = (location || "/").replace(/\/+$/, "") || "/";
    if (["/", "/en", "/de", "/ru", "/ar"].includes(clean)) {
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
  const [selectedDayIndex, setSelectedDayIndex] = useState(1);
  const [mapExpanded, setMapExpanded] = useState(false);
  const [posterOpen, setPosterOpen] = useState(false);

  const [loading, setLoading] = useState(false);
  const [daysData, setDaysData] = useState<DayDutyGroup[]>([]);
  const [selectedPharmacy, setSelectedPharmacy] = useState(0);
  const [userLocation, setUserLocation] = useState<{ latitude: number; longitude: number } | null>(
    cachedLoc
  );
  const lastFetchedRouteKeyRef = useRef<string>("");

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

  const handleCityChange = (newCity: string) => {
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
    locOverride?: { latitude: number; longitude: number } | null
  ) => {
    setLoading(true);
    const candidateLoc = locOverride !== undefined ? locOverride : userLocation;

    let activeLoc: { latitude: number; longitude: number } | null = null;
    if (candidateLoc && isUserInSelectedCity(candidateLoc, targetCity)) {
      activeLoc = candidateLoc;
    } else {
      const coords = getDistrictCoordinates(targetCity, targetDistrict);
      activeLoc = { latitude: coords.lat, longitude: coords.lng };
    }

    try {
      const result = await fetchDutyPharmaciesAuto(targetCity, targetDistrict, activeLoc);
      if (result.success && result.days.length > 0) {
        setDaysData(result.days);
        const todayIdx = result.days.findIndex((d) => d.day === "Bugün");
        setSelectedDayIndex(todayIdx !== -1 ? todayIdx : 0);
        setSelectedPharmacy(0);
      } else {
        setDaysData([]);
        setSelectedDayIndex(0);
        setSelectedPharmacy(0);
      }
    } catch {
      setDaysData([]);
      setSelectedDayIndex(0);
      setSelectedPharmacy(0);
    } finally {
      setLoading(false);
    }
  };

  // Stabilize GPS Nearby with automatic city/district state sync
  const findNearby = async () => {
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

        try {
          const result = await fetchNearbyPharmaciesAuto(loc.latitude, loc.longitude);
          if (result.success && result.days.length > 0) {
            setDaysData(result.days);
            const todayIdx = result.days.findIndex((d) => d.day === "Bugün");
            setSelectedDayIndex(todayIdx !== -1 ? todayIdx : 0);
            setSelectedPharmacy(0);
          } else {
            await fetchPharmacies(detectedCity, detectedDistrict, loc);
          }
        } catch {
          await fetchPharmacies(detectedCity, detectedDistrict, loc);
        }
      } else {
        await fetchPharmacies(city, district, userLocation);
      }
    } catch {
      await fetchPharmacies(city, district, userLocation);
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
        setCity(targetCity);
        setDistrictList(getLocalDistricts(targetCity));
        setDistrict(targetDistrict);
        fetchPharmacies(targetCity, targetDistrict, userLocation);
      }
    }
  }, [routeResolution]);

  // Initial fetch & Auto GPS on homepage mount only (do NOT override explicit SEO city/district URLs)
  useEffect(() => {
    if (!routeResolution.valid) return;
    let mounted = true;

    const startKey = `${initialArea.city}|${initialArea.district}`;
    lastFetchedRouteKeyRef.current = startKey;
    fetchPharmacies(initialArea.city, initialArea.district, cachedLoc);

    if (!routeResolution.hasRouteParam) {
      requestGlobalLocation().then((loc) => {
        if (!mounted || !loc) return;
        setUserLocation(loc);
        const { city: detectedCity, district: detectedDistrict } = findNearestCityAndDistrict(
          loc.latitude,
          loc.longitude
        );
        setCity(detectedCity);
        const newDists = getLocalDistricts(detectedCity);
        setDistrictList(newDists);
        setDistrict(detectedDistrict);
        fetchPharmacies(detectedCity, detectedDistrict, loc);
      });
    }

    return () => {
      mounted = false;
    };
  }, []);

  const activeDayGroup = daysData[selectedDayIndex] || daysData[0];
  const activePharmacies = activeDayGroup?.pharmacies || [];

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
    scriptEl.textContent = JSON.stringify({
      "@context": "https://schema.org",
      "@type": "ItemList",
      name: `${areaTitle} Nöbetçi Eczaneleri`,
      numberOfItems: activePharmacies.length,
      itemListElement: activePharmacies.slice(0, 30).map((p, idx) => ({
        "@type": "ListItem",
        position: idx + 1,
        item: {
          "@type": "Pharmacy",
          name: p.name,
          telephone: p.phone || undefined,
          address: {
            "@type": "PostalAddress",
            streetAddress: p.address,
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
      })),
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
    <main>
      <section className="hero-section py-1.5 sm:py-3">
        <AdRail side="left" />
        <div className="hero-content container px-2 sm:px-4">
          <h1 className="text-base sm:text-2xl font-black mb-1 text-center leading-tight">
            {routeResolution.hasRouteParam ? (
              (() => {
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
              })()
            ) : (
              <>
                {t.heroTitlePrefix} <span>{t.heroTitleHighlight}</span> {t.heroTitleSuffix}
              </>
            )}
          </h1>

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
                  fetchPharmacies(city, district, userLocation);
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
            <div
              className={`mt-1.5 px-2.5 py-1.5 rounded-xl border text-[11px] sm:text-xs font-bold flex items-center justify-between gap-2 transition-all ${
                userLocation
                  ? "bg-emerald-50 border-emerald-300 text-emerald-800"
                  : "bg-amber-50 border-amber-300 text-amber-900"
              }`}
            >
              <div className="flex items-center gap-1.5 text-left min-w-0">
                {userLocation ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0 stroke-[3]" />
                    <span className="truncate">{t.locationListedStatus}</span>
                  </>
                ) : (
                  <>
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                    <span className="truncate">{t.locationFallbackStatus}</span>
                  </>
                )}
              </div>
              <button
                type="button"
                onClick={findNearby}
                className="shrink-0 underline font-extrabold hover:opacity-80 cursor-pointer"
              >
                {t.refreshGpsBtn}
              </button>
            </div>
          </div>
        </div>
        <AdRail side="right" />
      </section>

      <MobileAd />

      {/* Results Section */}
      <section className="results-section" id="sonuclar">
        <div className="container">
          {/* Results Header with Day Tabs on Top Right */}
          <div className="results-heading flex flex-col md:flex-row md:items-end justify-between gap-4 pb-2">
            <div>
              {/* Sıralama Rozeti */}
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-red-50 text-red-700 font-extrabold text-xs border border-red-200 mb-2">
                <MapPin className="w-3.5 h-3.5 text-red-600 shrink-0" />
                <span>{t.sortedByNearestBadge}</span>
              </div>

              <p className="eyebrow uppercase font-bold tracking-wider text-red-600">
                {city} {district !== "Tümü" ? `· ${district}` : `· ${t.allDistrictsText}`}
              </p>
              <h2 className="text-2xl sm:text-3xl font-black text-gray-900 mt-1">
                {t.dutyPharmaciesHeading}
              </h2>
            </div>

            {/* Dün / Bugün / Yarın Buttons + A4 Vitrin Çıktısı / PDF Butonu */}
            <div className="w-full md:w-auto flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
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

          {/* 5 Dilde "Eczacıya Göster" Anlık İletişim Kartı */}
          <div className="mt-4 mb-2">
            <ShowPharmacistBanner />
          </div>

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
          ) : (
            <div className="pharmacy-grid grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 items-stretch mt-4">
              {activePharmacies.map((pharmacy, index) => (
                <div key={pharmacy.id || pharmacy.name + index} className="contents">
                  <div id={`pharmacy-card-${index}`} className="h-full">
                    <PharmacyCard
                      pharmacy={pharmacy}
                      index={index}
                      selected={index === selectedPharmacy}
                      onSelect={() => setSelectedPharmacy(index)}
                      userLocation={userLocation}
                    />
                  </div>
                  {(index + 1) % 4 === 0 && (
                    <div className="h-full">
                      <InlineListAd index={Math.floor((index + 1) / 4)} />
                    </div>
                  )}
                </div>
              ))}
              <div className="h-full">
                <InlineListAd index={Math.floor(activePharmacies.length / 4) + 1} />
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Sağlık Portalı & İnteraktif Eczane Araçları (İhtiyaç Sırasına Göre Sıralı) */}
      <section
        className="py-10 sm:py-14 bg-gradient-to-b from-slate-50 to-white border-t border-slate-200"
        id="saglik-portali-araclari"
      >
        <div className="container max-w-6xl mx-auto px-4">
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-6 gap-4">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300 text-xs font-bold mb-2">
                <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                İHTİYAÇ SIRASINA GÖRE SAĞLIK PORTALI
              </div>
              <h2 className="text-2xl sm:text-3xl font-black text-slate-900">
                Türkiye Sağlık & İlaç Rehberi Portalı
              </h2>
              <p className="text-sm sm:text-base text-slate-600 mt-1 max-w-2xl">
                En çok ihtiyaç duyulan sırayla: 7/24 acil hastaneler, güncel ilaç fiyatları ve
                açıklamaları, SGK katkı payı hesaplama, acil ilk yardım ve ilaç etkileşim araçları.
              </p>
            </div>

            <Link
              href="/saglik-araclari"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-sm shadow-md transition-all shrink-0 self-start md:self-auto"
            >
              <span>Tüm Araçları Tek Ekranda Aç</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          {/* Mobil Tek Tıkla Tüm Araçlar ve Menüler Hızlı Izgarası */}
          <div className="mb-6 p-3 rounded-2xl bg-slate-900 text-white shadow-sm">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-black uppercase tracking-wider text-emerald-400">
                ⚡ Tek Tıkla Tüm Sağlık & İlaç Araçları (İhtiyaç Sırasıyla)
              </span>
              <span className="text-[10px] font-bold text-slate-300">Kaydırmasız Tam Liste</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <Link
                href="/en-yakin-hastane"
                className="p-2.5 rounded-xl bg-slate-800 hover:bg-red-600 text-white text-xs font-extrabold flex items-center gap-2 transition-colors border border-slate-700"
              >
                <span className="w-5 h-5 rounded-md bg-red-600 text-white text-[10px] font-black flex items-center justify-center shrink-0">
                  1
                </span>
                <span className="truncate">Acil Hastane & ASM</span>
              </Link>
              <Link
                href="/blog"
                className="p-2.5 rounded-xl bg-slate-800 hover:bg-emerald-600 text-white text-xs font-extrabold flex items-center gap-2 transition-colors border border-slate-700"
              >
                <span className="w-5 h-5 rounded-md bg-emerald-600 text-white text-[10px] font-black flex items-center justify-center shrink-0">
                  2
                </span>
                <span className="truncate">İlaç Fiyatları & Rehber</span>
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
                <span className="truncate">7/24 İlk Yardım</span>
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
                <span className="truncate">Token & Kota Raporu</span>
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {/* Öncelik 1: İlaç Fiyatları, Barkod & Açıklamalı İlaç Rehberi */}
            <Link
              href="/blog"
              className="group p-6 rounded-2xl bg-white border-2 border-emerald-200 hover:border-emerald-600 shadow-xs hover:shadow-md transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div className="w-12 h-12 rounded-xl bg-emerald-100 group-hover:bg-emerald-600 text-emerald-700 group-hover:text-white flex items-center justify-center transition-all">
                    <BookOpen className="w-6 h-6" />
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 text-[11px] font-black border border-emerald-200">
                    1. En Çok Aranan
                  </span>
                </div>
                <h3 className="text-base font-black text-slate-900 group-hover:text-emerald-700 transition-colors">
                  İlaç Fiyatları, Barkod & Kullanım Rehberi
                </h3>
                <p className="text-xs text-slate-600 mt-2 leading-relaxed">
                  110+ yaygın ilacın güncel eczane satış fiyatı (PSF), SGK katkı payı, ne işe
                  yaradığı, aç/tok kullanım talimatı ve reçete türü açıklamaları.
                </p>
              </div>
              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-emerald-700">
                <span>İlaç Fiyatlarını & Açıklamaları Aç</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </div>
            </Link>

            {/* Öncelik 2: SGK Katkı Payı */}
            <Link
              href="/sgk-katki-payi-hesaplayici"
              className="group p-6 rounded-2xl bg-white border border-slate-200 hover:border-emerald-500 shadow-xs hover:shadow-md transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div className="w-12 h-12 rounded-xl bg-emerald-100 group-hover:bg-emerald-600 text-emerald-700 group-hover:text-white flex items-center justify-center transition-all">
                    <Calculator className="w-6 h-6" />
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 text-[11px] font-black">
                    2. Öncelik
                  </span>
                </div>
                <h3 className="text-base font-bold text-slate-900 group-hover:text-emerald-700 transition-colors">
                  SGK Katkı Payı & Eşdeğer Farkı
                </h3>
                <p className="text-xs text-slate-600 mt-2 leading-relaxed">
                  Reçetenizdeki ilaçların çalışan (%20) veya emekli (%10) katkı payını, muayene
                  ücretini ve eşdeğer taban fiyat farkını anında hesaplayın.
                </p>
              </div>
              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-emerald-700">
                <span>Hesaplama Motoru</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </div>
            </Link>

            {/* Öncelik 3: 7/24 Acil İlk Yardım */}
            <Link
              href="/ilk-yardim"
              className="group p-6 rounded-2xl bg-white border border-slate-200 hover:border-rose-500 shadow-xs hover:shadow-md transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div className="w-12 h-12 rounded-xl bg-rose-100 group-hover:bg-rose-600 text-rose-700 group-hover:text-white flex items-center justify-center transition-all">
                    <HeartPulse className="w-6 h-6" />
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-rose-50 text-rose-700 text-[11px] font-black">
                    3. Acil Müdahale
                  </span>
                </div>
                <h3 className="text-base font-bold text-slate-900 group-hover:text-rose-700 transition-colors">
                  7/24 Acil İlk Yardım Rehberi
                </h3>
                <p className="text-xs text-slate-600 mt-2 leading-relaxed">
                  Heimlich manevrası, yanık ilk müdahalesi, kalp krizi belirtileri ve 114 UZEM
                  zehirlenme acil protokolleri.
                </p>
              </div>
              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-rose-700">
                <span>Acil Rehberi Aç</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </div>
            </Link>

            {/* Öncelik 4: İlaç & Besin Etkileşimi */}
            <Link
              href="/ilac-etkilesim"
              className="group p-6 rounded-2xl bg-white border border-slate-200 hover:border-indigo-500 shadow-xs hover:shadow-md transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div className="w-12 h-12 rounded-xl bg-indigo-100 group-hover:bg-indigo-600 text-indigo-700 group-hover:text-white flex items-center justify-center transition-all">
                    <Pill className="w-6 h-6" />
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 text-[11px] font-black">
                    4. Güvenli İlaç
                  </span>
                </div>
                <h3 className="text-base font-bold text-slate-900 group-hover:text-indigo-700 transition-colors">
                  İlaç-Besin Etkileşim Kontrolü
                </h3>
                <p className="text-xs text-slate-600 mt-2 leading-relaxed">
                  Ağrı kesici, antibiyotik veya tansiyon ilaçlarının alkol, greyfurt, süt ve kahve
                  ile etkileşim riskini tek tıkla sorgulayın.
                </p>
              </div>
              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-indigo-700">
                <span>Etkileşim Testi</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </div>
            </Link>

            {/* Öncelik 5: Kızılay Kan Bağışı */}
            <Link
              href="/kan-bagisi"
              className="group p-6 rounded-2xl bg-white border border-slate-200 hover:border-red-500 shadow-xs hover:shadow-md transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div className="w-12 h-12 rounded-xl bg-red-100 group-hover:bg-red-600 text-red-700 group-hover:text-white flex items-center justify-center transition-all">
                    <Droplets className="w-6 h-6" />
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 text-[11px] font-black">
                    5. Kan İhtiyacı
                  </span>
                </div>
                <h3 className="text-base font-bold text-slate-900 group-hover:text-red-700 transition-colors">
                  Kızılay Kan Bağışı & Uyumluluk
                </h3>
                <p className="text-xs text-slate-600 mt-2 leading-relaxed">
                  Kan grupları uyumluluk matrisi, kimden alınır kime verilir rehberi, bağış
                  kriterleri ve en yakın Kızılay kan merkezleri.
                </p>
              </div>
              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-red-700">
                <span>Kan Merkezleri & Matris</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </div>
            </Link>

            {/* Öncelik 6: TİTCK İlaç Geri Çekme & Hava/Polen */}
            <Link
              href="/titck-ilac-geri-cekme"
              className="group p-6 rounded-2xl bg-white border border-slate-200 hover:border-amber-500 shadow-xs hover:shadow-md transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div className="w-12 h-12 rounded-xl bg-amber-100 group-hover:bg-amber-600 text-amber-700 group-hover:text-white flex items-center justify-center transition-all">
                    <ShieldAlert className="w-6 h-6" />
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 text-[11px] font-black">
                    6. Resmi Duyuru
                  </span>
                </div>
                <h3 className="text-base font-bold text-slate-900 group-hover:text-amber-700 transition-colors">
                  TİTCK İlaç Geri Çekme & Polen Durumu
                </h3>
                <p className="text-xs text-slate-600 mt-2 leading-relaxed">
                  Sağlık Bakanlığı tarafından duyurulan ilaç toplatma kararları, etkilenen parti
                  numaraları ve 81 il hava kalitesi / polen indeksleri.
                </p>
              </div>
              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-amber-700">
                <span>Resmi Bülten Sorgula</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </div>
            </Link>
          </div>
        </div>
      </section>

      {/* SEO Rehber, Görsel Kart & Sıkça Sorulan Sorular (Google, Yandex, Bing) */}
      <section className="py-12 bg-white border-t border-gray-100" id="sikca-sorulan-sorular">
        <div className="container max-w-5xl">
          {/* Görsel Destekli SEO Tanıtım Kartı */}
          <div className="mb-10 rounded-2xl border border-red-100 bg-gradient-to-r from-red-50/70 via-white to-slate-50 p-5 sm:p-6 flex flex-col md:flex-row items-center gap-6 shadow-xs">
            <img
              src="/og-nobetci-eczanem.svg"
              alt="Nöbetçi Eczanem 81 İl Canlı Nöbetçi Eczane ve En Yakın Hastane Haritası"
              loading="lazy"
              width={320}
              height={168}
              className="w-full md:w-72 rounded-xl border border-red-200 shadow-xs shrink-0 object-cover"
            />
            <div className="space-y-2 text-left">
              <span className="text-[11px] font-black uppercase tracking-wider text-red-600">
                81 İL · 973 İLÇE KESİNTİSİZ SAĞLIK REHBERİ
              </span>
              <h2 className="text-lg sm:text-xl font-black text-slate-900">
                Türkiye'nin En Kapsamlı Nöbetçi Eczane, Acil Hastane ve İlaç Bilgi Platformu
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                Gece, hafta sonu veya resmi tatillerde açık olan nöbetçi eczaneleri, 7/24 acil
                servisi bulunan devlet/şehir hastanelerini ve aile sağlığı merkezlerini (ASM) tek
                ekranda bulun. TİTCK ilaç fiyatları, barkod sorgulama ve SGK katkı payı hesaplama
                araçlarıyla ihtiyacınız olan tüm resmi sağlık bilgilerine saniyeler içinde ulaşın.
              </p>
              <div className="pt-1 flex flex-wrap gap-2">
                <Link
                  href="/en-yakin-hastane"
                  className="inline-flex items-center gap-1 text-xs font-extrabold text-red-700 bg-red-100/80 hover:bg-red-200/80 px-3 py-1.5 rounded-lg"
                >
                  <Building2 size={13} /> En Yakın Hastaneler
                </Link>
                <Link
                  href="/tum-eczaneler"
                  className="inline-flex items-center gap-1 text-xs font-extrabold text-slate-700 bg-slate-200/70 hover:bg-slate-300/70 px-3 py-1.5 rounded-lg"
                >
                  <Cross size={13} /> Tüm Eczaneler Rehberi
                </Link>
                <Link
                  href="/blog"
                  className="inline-flex items-center gap-1 text-xs font-extrabold text-emerald-800 bg-emerald-100/80 hover:bg-emerald-200/80 px-3 py-1.5 rounded-lg"
                >
                  <BookOpen size={13} /> İlaç Fiyatları & Sağlık Yazıları
                </Link>
              </div>
            </div>
          </div>

          {/* Dedicated Multilingual Interactive FAQ Grid with Schema.org JSON-LD Structured Data */}
          <InteractiveFAQSection />

          {/* Seçili İlin Tüm İlçeleri (Crawlable Internal SEO Links in Active Language) */}
          {districtList.filter((d) => d !== "Tümü").length > 0 && (
            <div className="mt-10 pt-8 border-t border-gray-200">
              <h3 className="text-sm font-black text-gray-800 uppercase tracking-wider mb-3">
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
                        className={`px-2.5 py-1.5 rounded-lg text-xs font-bold border transition-all ${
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

          {/* Popüler İl & İlçe Nöbetçi Eczane Bağlantıları (Gerçek Crawl Edilebilir URL'ler) */}
          <div className="mt-8 pt-6 border-t border-gray-200">
            <h3 className="text-sm font-black text-gray-800 uppercase tracking-wider mb-4">
              Popüler İl & İlçe Nöbetçi Eczane Sorgulama
            </h3>
            <div className="flex flex-wrap gap-2">
              {[
                "İstanbul Kadıköy",
                "İstanbul Beşiktaş",
                "İstanbul Üsküdar",
                "İstanbul Bakırköy",
                "İstanbul Şişli",
                "İstanbul Fatih",
                "İstanbul Beyoğlu",
                "Ankara Çankaya",
                "Ankara Keçiören",
                "İzmir Konak",
                "İzmir Karşıyaka",
                "İzmir Çeşme",
                "Bursa Osmangazi",
                "Bursa Nilüfer",
                "Antalya Muratpaşa",
                "Antalya Alanya",
                "Antalya Kemer",
                "Antalya Manavgat",
                "Muğla Bodrum",
                "Muğla Marmaris",
                "Muğla Fethiye",
                "Aydın Kuşadası",
                "Trabzon Ortahisar",
                "Sakarya Sapanca",
              ].map((loc) => {
                const parts = loc.split(" ");
                const cName = parts[0];
                const dName = parts.slice(1).join(" ");
                const cSlug = toTurkishSlug(cName);
                const dSlug = toTurkishSlug(dName);
                const href = buildLocalizedAreaPath(lang, cSlug, dSlug);
                const label =
                  lang === "tr"
                    ? `${loc} Nöbetçi Eczane`
                    : `${getLocalizedCityName(lang, cSlug, cName)} · ${getLocalizedDistrictName(lang, cSlug, dSlug, dName)}`;
                return (
                  <Link
                    key={loc}
                    href={href}
                    onClick={() => {
                      document.getElementById("sonuclar")?.scrollIntoView({ behavior: "smooth" });
                    }}
                    className="px-3 py-1.5 rounded-lg bg-gray-100 hover:bg-red-50 hover:text-red-700 hover:border-red-300 border border-gray-200 text-xs font-bold text-gray-700 transition-all"
                  >
                    {label}
                  </Link>
                );
              })}
            </div>
          </div>

          {/* Popüler Semtler, Tatil Beldeleri & Havalimanları (120 Mikro-SEO Sayfası) */}
          <div className="mt-8 pt-6 border-t border-gray-200">
            <h3 className="text-sm font-black text-gray-800 uppercase tracking-wider mb-3 flex items-center gap-1.5">
              <Plane size={15} className="text-red-600" />
              <span>
                {lang === "tr"
                  ? "Popüler Semt, Tatil Beldesi & Havalimanı Nöbetçi Eczaneleri"
                  : lang === "de"
                  ? "Flughäfen, Urlaubsorte & beliebte Viertel – Notdienst-Apotheken"
                  : lang === "ru"
                  ? "Аэропорты, курорты и популярные районы — Дежурные аптеки"
                  : lang === "ar"
                  ? "المطارات والمنتجعات والأحياء الشهيرة — صيدليات مناوبة"
                  : "Airports, Resorts & Key Districts — 24/7 Duty Pharmacies"}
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
                  className="px-2.5 py-1.5 rounded-lg bg-red-50/70 hover:bg-red-600 hover:text-white border border-red-200/80 text-xs font-bold text-red-900 transition-all"
                >
                  {lm.labels[lang] || lm.labels.tr}
                </Link>
              ))}
            </div>
          </div>

          {/* 81 İl Tam Nöbetçi Eczane Dizin Bağlantıları (Google, Yandex & Bing Index) */}
          <div className="mt-8 pt-6 border-t border-gray-100">
            <h3 className="text-xs font-black text-gray-500 uppercase tracking-wider mb-3">
              81 İl Nöbetçi Eczane Rehberi (Tüm İller)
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
                  {lang === "tr"
                    ? `${c.name} Nöbetçi Eczane`
                    : getLocalizedCityName(lang, c.slug, c.name)}
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="how-section" id="nasil-calisir">
        <div className="container">
          <SectionHeading
            eyebrow="ÜÇ ADIMDA"
            title="İhtiyacınız olan eczaneyi bulun"
            description="Karmaşık menüler yok. Konumunuzu paylaşın veya şehir seçin, açık eczaneyi görün ve yola çıkın."
          />
          <div className="steps-grid">
            <div className="step-card">
              <span className="step-number">01</span>
              <span className="step-icon">
                <MapPin size={26} />
              </span>
              <h3>Şehir ve İlçe Seçin</h3>
              <p>
                Türkiye'nin 81 ilinden dilediğinizi seçin veya otomatik GPS konumunuzu kullanın.
              </p>
            </div>
            <div className="step-card">
              <span className="step-number">02</span>
              <span className="step-icon">
                <Cross size={26} />
              </span>
              <h3>Nöbetçi Eczaneleri Görün</h3>
              <p>
                Sabah 09:00'a kadar kesintisiz açık eczanelerin güncel adres ve telefonlarını
                inceleyin.
              </p>
            </div>
            <div className="step-card">
              <span className="step-number">03</span>
              <span className="step-icon">
                <Navigation size={26} />
              </span>
              <h3>Tek Tıkla Yol Tarifi</h3>
              <p>
                Telefon edin veya doğrudan Google Haritalar ile yol tarifini anında başlatın.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Update info section */}
      <section className="update-section">
        <div className="container update-box">
          <div className="update-icon">
            <Clock3 size={26} />
          </div>
          <div>
            <p className="eyebrow">VERİ VE KOTA GÜVENLİĞİ</p>
            <h2>Nöbetçi listeleri her sabah 09:00'da yenilenir.</h2>
            <p>
              Akıllı önbellek mimarimiz sayesinde aylık 200 sorgu kotası en verimli şekilde korunur
              ve tüm veriler anlık olarak servis edilir.
            </p>
          </div>
          <Link href="/veri-kaynaklari" className="button button-quiet">
            Veri ve Kota Detayları <ArrowRight size={19} />
          </Link>
        </div>
      </section>

      {/* Uluslararası Çok Dilli SEO Rehberi (Google, Yandex, Bing - TR / EN / AR / RU) */}
      <section
        className="py-10 bg-slate-900 text-white border-t border-slate-800"
        aria-label="Multilingual Pharmacy & Emergency Healthcare SEO Directory"
      >
        <div className="container max-w-6xl mx-auto px-4 space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-5">
            <div>
              <p className="text-xs font-black uppercase tracking-widest text-red-400">
                GLOBAL HEALTHCARE SEO · TR / EN / AR / RU
              </p>
              <h2 className="text-xl sm:text-2xl font-black text-white mt-1">
                {t.multilingualSeoHeading}
              </h2>
              <p className="text-xs sm:text-sm text-slate-300 mt-1 max-w-3xl">
                {t.multilingualSeoSub}
              </p>
            </div>
            <div className="notranslate flex flex-wrap gap-2">
              {SUPPORTED_LANGUAGES.map((l) => (
                <button
                  key={l.code}
                  type="button"
                  onClick={() => {
                    setLang(l.code);
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                  className={`px-3 py-2 rounded-xl text-xs font-black flex items-center gap-1.5 cursor-pointer transition-all ${
                    lang === l.code
                      ? "bg-red-600 text-white shadow-md"
                      : "bg-slate-800 text-slate-200 hover:bg-slate-700 border border-slate-700"
                  }`}
                >
                  <span>{l.flag}</span>
                  <span>{l.nativeName}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 text-left">
            {/* English SEO Card */}
            <article
              lang="en"
              dir="ltr"
              className="notranslate p-4 sm:p-5 rounded-2xl bg-slate-800/80 border border-slate-700 space-y-2.5 flex flex-col justify-between"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-black uppercase tracking-wider text-red-400">
                    ENGLISH · 24/7 PHARMACY
                  </span>
                  <Link
                    href="/en"
                    onClick={() => setLang("en")}
                    className="text-[10px] font-bold text-white bg-red-600/90 hover:bg-red-600 px-2 py-0.5 rounded"
                  >
                    English
                  </Link>
                </div>
                <h3 className="text-sm font-extrabold text-white">
                  Pharmacy on Duty in Turkey & Medicine Equivalents
                </h3>
                <p className="text-[11px] text-slate-300 leading-relaxed">
                  Verified 24/7 open <strong>Nöbetçi Eczane</strong> across Turkey, Google Maps
                  directions, and Turkish brand equivalents for Advil, Tylenol & Panadol.
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5 pt-2 border-t border-slate-700/80 text-[10px] font-bold">
                <Link href="/en/istanbul-pharmacy-on-duty" className="text-red-300 hover:text-white underline">Istanbul</Link>
                <Link href="/en/antalya-pharmacy-on-duty" className="text-red-300 hover:text-white underline">Antalya</Link>
                <Link href="/en/mugla/bodrum-pharmacy-on-duty" className="text-red-300 hover:text-white underline">Bodrum</Link>
                <Link href={TOURIST_GUIDE_PATHS.en} className="text-amber-300 hover:text-white underline">Medicine Guide</Link>
              </div>
            </article>

            {/* German SEO Card */}
            <article
              lang="de"
              dir="ltr"
              className="notranslate p-4 sm:p-5 rounded-2xl bg-slate-800/80 border border-slate-700 space-y-2.5 flex flex-col justify-between"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-black uppercase tracking-wider text-amber-400">
                    DEUTSCH · NOTDIENST-APOTHEKE
                  </span>
                  <Link
                    href="/de"
                    onClick={() => setLang("de")}
                    className="text-[10px] font-bold text-white bg-red-600/90 hover:bg-red-600 px-2 py-0.5 rounded"
                  >
                    Deutsch
                  </Link>
                </div>
                <h3 className="text-sm font-extrabold text-white">
                  24h Notdienst-Apotheken & Medikamenten-Ratgeber Türkei
                </h3>
                <p className="text-[11px] text-slate-300 leading-relaxed">
                  Geöffnete 24h Notdienst-Apotheken in Antalya, Alanya, Side, Kemer, Bodrum und
                  Istanbul sowie deutsche Medikamenten-Äquivalente.
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5 pt-2 border-t border-slate-700/80 text-[10px] font-bold">
                <Link href="/de/antalya-notdienst-apotheke" className="text-amber-300 hover:text-white underline">Antalya</Link>
                <Link href="/de/antalya/alanya-notdienst-apotheke" className="text-amber-300 hover:text-white underline">Alanya</Link>
                <Link href="/de/antalya/manavgat-notdienst-apotheke" className="text-amber-300 hover:text-white underline">Side</Link>
                <Link href={TOURIST_GUIDE_PATHS.de} className="text-red-300 hover:text-white underline">Medikamente</Link>
              </div>
            </article>

            {/* Arabic SEO Card */}
            <article
              lang="ar"
              dir="rtl"
              className="notranslate p-4 sm:p-5 rounded-2xl bg-slate-800/80 border border-slate-700 space-y-2.5 text-right flex flex-col justify-between"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-black uppercase tracking-wider text-emerald-400">
                    العربية · صيدلية مناوبة 24 ساعة
                  </span>
                  <Link
                    href="/ar"
                    onClick={() => setLang("ar")}
                    className="text-[10px] font-bold text-white bg-red-600/90 hover:bg-red-600 px-2 py-0.5 rounded"
                  >
                    العربية
                  </Link>
                </div>
                <h3 className="text-sm font-extrabold text-white">
                  أقرب صيدلية مناوبة في تركيا ودليل بدائل الأدوية
                </h3>
                <p className="text-[11px] text-slate-300 leading-relaxed">
                  ابحث عن أقرب صيدلية مناوبة مفتوحة الآن في إسطنبول، أنطاليا، طرابزون، بورصة وصبنجة
                  مع دليل بدائل الأدوية العالمية في تركيا.
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5 pt-2 border-t border-slate-700/80 text-[10px] font-bold">
                <Link href="/ar/istanbul-saydaliya-munawaba" className="text-emerald-300 hover:text-white underline">إسطنبول</Link>
                <Link href="/ar/trabzon-saydaliya-munawaba" className="text-emerald-300 hover:text-white underline">طرابزون</Link>
                <Link href="/ar/bursa-saydaliya-munawaba" className="text-emerald-300 hover:text-white underline">بورصة</Link>
                <Link href={TOURIST_GUIDE_PATHS.ar} className="text-amber-300 hover:text-white underline">بدائل الأدوية</Link>
              </div>
            </article>

            {/* Russian SEO Card */}
            <article
              lang="ru"
              dir="ltr"
              className="notranslate p-4 sm:p-5 rounded-2xl bg-slate-800/80 border border-slate-700 space-y-2.5 flex flex-col justify-between"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-black uppercase tracking-wider text-sky-400">
                    РУССКИЙ · ДЕЖУРНЫЕ АПТЕКИ
                  </span>
                  <Link
                    href="/ru"
                    onClick={() => setLang("ru")}
                    className="text-[10px] font-bold text-white bg-red-600/90 hover:bg-red-600 px-2 py-0.5 rounded"
                  >
                    Русский
                  </Link>
                </div>
                <h3 className="text-sm font-extrabold text-white">
                  Дежурные аптеки 24/7 и аналоги лекарств в Турции
                </h3>
                <p className="text-[11px] text-slate-300 leading-relaxed">
                  Круглосуточные дежурные аптеки в Анталье, Аланье, Кемере, Сиде и Стамбуле, а также
                  турецкие аналоги привычных лекарств.
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5 pt-2 border-t border-slate-700/80 text-[10px] font-bold">
                <Link href="/ru/antalya-dezhurnaya-apteka" className="text-sky-300 hover:text-white underline">Анталья</Link>
                <Link href="/ru/antalya/alanya-dezhurnaya-apteka" className="text-sky-300 hover:text-white underline">Аланья</Link>
                <Link href="/ru/antalya/kemer-dezhurnaya-apteka" className="text-sky-300 hover:text-white underline">Кемер</Link>
                <Link href={TOURIST_GUIDE_PATHS.ru} className="text-amber-300 hover:text-white underline">Аналоги лекарств</Link>
              </div>
            </article>
          </div>
        </div>
      </section>

      {/* Closing section */}
      <section className="closing-section">
        <div className="container closing-inner">
          <div>
            <p className="eyebrow">GÜVENİLİR VE SADE</p>
            <h2>Mahallenizdeki güvenilir eczanenin dijital hali.</h2>
          </div>
          <p>
            Nöbetçi Eczanem, ihtiyaç anında doğru bilgiye en kısa yoldan ulaşmanız için tasarlandı.
          </p>
          <div className="closing-mark">
            <Sparkles size={20} /> Her gün 81 ilde yanınızda
          </div>
        </div>
      </section>
      {/* A4 Eczane Vitrin Çıktısı & PDF Modalı */}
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
    </main>
  );
}
