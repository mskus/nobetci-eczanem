import React, { createContext, useContext, useEffect, useState } from "react";
import {
  ALL_SEO_LANGS,
  LANG_HOME_PATHS,
  TOURIST_CITY_NAMES,
  TOURIST_DISTRICTS,
  TOURIST_GUIDE_PATHS,
  buildLandmarkPath,
  buildLocalizedAreaPath,
  detectLangFromPathname,
  isHighIntentHomePath,
  isRtlLang,
  isSeoLang,
  isTouristGuidePath,
  parseLocalizedAreaPath,
  type SeoLang,
} from "@shared/internationalSeo";
import { getLocalCities } from "@/lib/pharmacyService";

export type SupportedLang = SeoLang;

export interface LangOption {
  code: SupportedLang;
  label: string;
  nativeName: string;
  shortLabel: string;
  flag: string;
  flagCode: string;
  flagUrl: string;
  locale: string;
  dir: "ltr" | "rtl";
}

export const SUPPORTED_LANGUAGES: LangOption[] = [
  {
    code: "tr",
    label: "Turkish",
    nativeName: "Türkçe",
    shortLabel: "TR",
    flag: "🇹🇷",
    flagCode: "tr",
    flagUrl: "https://flagcdn.com/w40/tr.png",
    locale: "tr_TR",
    dir: "ltr",
  },
  {
    code: "en",
    label: "English",
    nativeName: "English",
    shortLabel: "GB",
    flag: "🇬🇧",
    flagCode: "gb",
    flagUrl: "https://flagcdn.com/w40/gb.png",
    locale: "en_US",
    dir: "ltr",
  },
  {
    code: "de",
    label: "German",
    nativeName: "Deutsch",
    shortLabel: "DE",
    flag: "🇩🇪",
    flagCode: "de",
    flagUrl: "https://flagcdn.com/w40/de.png",
    locale: "de_DE",
    dir: "ltr",
  },
  {
    code: "ar",
    label: "Arabic",
    nativeName: "العربية",
    shortLabel: "SA",
    flag: "🇸🇦",
    flagCode: "sa",
    flagUrl: "https://flagcdn.com/w40/sa.png",
    locale: "ar_SA",
    dir: "rtl",
  },
  {
    code: "ru",
    label: "Russian",
    nativeName: "Русский",
    shortLabel: "RU",
    flag: "🇷🇺",
    flagCode: "ru",
    flagUrl: "https://flagcdn.com/w40/ru.png",
    locale: "ru_RU",
    dir: "ltr",
  },
  // Top 10 Additional Tourist Languages Visiting Turkey
  {
    code: "fr",
    label: "French",
    nativeName: "Français",
    shortLabel: "FR",
    flag: "🇫🇷",
    flagCode: "fr",
    flagUrl: "https://flagcdn.com/w40/fr.png",
    locale: "fr_FR",
    dir: "ltr",
  },
  {
    code: "fa",
    label: "Persian",
    nativeName: "فارسی",
    shortLabel: "IR",
    flag: "🇮🇷",
    flagCode: "ir",
    flagUrl: "https://flagcdn.com/w40/ir.png",
    locale: "fa_IR",
    dir: "rtl",
  },
  {
    code: "nl",
    label: "Dutch",
    nativeName: "Nederlands",
    shortLabel: "NL",
    flag: "🇳🇱",
    flagCode: "nl",
    flagUrl: "https://flagcdn.com/w40/nl.png",
    locale: "nl_NL",
    dir: "ltr",
  },
  {
    code: "pl",
    label: "Polish",
    nativeName: "Polski",
    shortLabel: "PL",
    flag: "🇵🇱",
    flagCode: "pl",
    flagUrl: "https://flagcdn.com/w40/pl.png",
    locale: "pl_PL",
    dir: "ltr",
  },
  {
    code: "uk",
    label: "Ukrainian",
    nativeName: "Українська",
    shortLabel: "UA",
    flag: "🇺🇦",
    flagCode: "ua",
    flagUrl: "https://flagcdn.com/w40/ua.png",
    locale: "uk_UA",
    dir: "ltr",
  },
  {
    code: "ro",
    label: "Romanian",
    nativeName: "Română",
    shortLabel: "RO",
    flag: "🇷🇴",
    flagCode: "ro",
    flagUrl: "https://flagcdn.com/w40/ro.png",
    locale: "ro_RO",
    dir: "ltr",
  },
  {
    code: "it",
    label: "Italian",
    nativeName: "Italiano",
    shortLabel: "IT",
    flag: "🇮🇹",
    flagCode: "it",
    flagUrl: "https://flagcdn.com/w40/it.png",
    locale: "it_IT",
    dir: "ltr",
  },
  {
    code: "es",
    label: "Spanish",
    nativeName: "Español",
    shortLabel: "ES",
    flag: "🇪🇸",
    flagCode: "es",
    flagUrl: "https://flagcdn.com/w40/es.png",
    locale: "es_ES",
    dir: "ltr",
  },
  {
    code: "zh",
    label: "Chinese",
    nativeName: "中文",
    shortLabel: "CN",
    flag: "🇨🇳",
    flagCode: "cn",
    flagUrl: "https://flagcdn.com/w40/cn.png",
    locale: "zh_CN",
    dir: "ltr",
  },
  {
    code: "ka",
    label: "Georgian",
    nativeName: "ქართული",
    shortLabel: "GE",
    flag: "🇬🇪",
    flagCode: "ge",
    flagUrl: "https://flagcdn.com/w40/ge.png",
    locale: "ka_GE",
    dir: "ltr",
  },
];

const STORAGE_KEY = "nobetci_eczanem_lang_v1";

export function detectInitialLanguage(): SupportedLang {
  if (typeof window === "undefined") return "tr";

  try {
    const pathLang = detectLangFromPathname(window.location.pathname);
    if (pathLang) return pathLang;
    const guideLang = isTouristGuidePath(window.location.pathname);
    if (guideLang) return guideLang;
  } catch {
    // ignore
  }

  try {
    const params = new URLSearchParams(window.location.search);
    const urlLang = params.get("lang")?.toLowerCase();
    if (isSeoLang(urlLang)) {
      localStorage.setItem(STORAGE_KEY, urlLang);
      return urlLang;
    }
  } catch {
    // ignore
  }

  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (isSeoLang(saved)) {
      return saved;
    }
  } catch {
    // ignore
  }

  try {
    const browserLangs =
      navigator.languages && navigator.languages.length > 0
        ? navigator.languages
        : [navigator.language || "tr"];

    for (const raw of browserLangs) {
      const prefix = raw.toLowerCase().split("-")[0];
      if (isSeoLang(prefix)) return prefix;
    }
  } catch {
    // ignore
  }

  return "tr";
}

export interface UITranslations {
  brandTop: string;
  brandSub: string;
  navDutyPharmacies: string;
  navLiveBadge: string;
  navNearestHospital: string;
  navEmergencyBadge: string;
  navDrugGuide: string;
  navPricesBadge: string;
  navHealthPortal: string;
  navToolsBadge: string;
  navAllPharmacies: string;
  navHealthInTurkey: string;
  navTokenData: string;
  navFirstAid: string;
  navSgkCalc: string;
  navDrugInteraction: string;
  navBloodDonation: string;
  navDrugRecall: string;
  navAirPollen: string;
  mobileBottomDuty: string;
  mobileBottomHospital: string;
  mobileBottomDrugs: string;
  mobileBottomTools: string;
  mobileBottomAllMenu: string;
  langBarTitle: string;
  heroTitlePrefix: string;
  heroTitleHighlight: string;
  heroTitleSuffix: string;
  mapExpand: string;
  mapCollapse: string;
  selectCityLabel: string;
  selectDistrictLabel: string;
  allDistrictsOption: string;
  showDutyPharmaciesBtn: string;
  locationListedStatus: string;
  locationFallbackStatus: string;
  locationNotSortedTitle: string;
  locationManualAreaStatus: string;
  refreshGpsBtn: string;
  sortedByNearestBadge: string;
  allDistrictsText: string;
  dutyPharmaciesHeading: string;
  dayYesterday: string;
  dayToday: string;
  dayTomorrow: string;
  dutyPharmacyBadge: string;
  callBtn: string;
  directionsBtn: string;
  shareBtn: string;
  addressDirectionTag: string;
  yourLocationPopup: string;
  seoTitleTemplate: (area: string) => string;
  seoDescTemplate: (area: string) => string;
  seoKeywords: string;
  multilingualSeoHeading: string;
  multilingualSeoSub: string;
  faqHeading: string;
  faqSubheading: string;
  faqs: Array<{ category: string; question: string; answer: string }>;
}

export const UI_DICTIONARY: Record<SupportedLang, UITranslations> = {
  tr: {
    brandTop: "Nöbetçi",
    brandSub: "Eczanem",
    navDutyPharmacies: "Nöbetçi Eczaneler",
    navLiveBadge: "CANLI",
    navNearestHospital: "En Yakın Hastane",
    navEmergencyBadge: "7/24 ACİL",
    navDrugGuide: "İlaç Rehberi",
    navPricesBadge: "FİYATLAR",
    navHealthPortal: "Sağlık Portalı",
    navToolsBadge: "ARAÇLAR",
    navAllPharmacies: "Tüm Eczaneler",
    navHealthInTurkey: "Türkiye'de Sağlık",
    navTokenData: "Token & Veri",
    navFirstAid: "7/24 Acil İlk Yardım",
    navSgkCalc: "SGK Katkı Hesapla",
    navDrugInteraction: "İlaç Etkileşim Testi",
    navBloodDonation: "Kızılay Kan Bağışı",
    navDrugRecall: "İlaç Toplatma (TİTCK)",
    navAirPollen: "Hava & Polen Riski",
    mobileBottomDuty: "Nöbetçi",
    mobileBottomHospital: "Hastane",
    mobileBottomDrugs: "İlaç Rehberi",
    mobileBottomTools: "Araçlar",
    mobileBottomAllMenu: "Tüm Menü",
    langBarTitle: "Dil Seçimi:",
    heroTitlePrefix: "En Yakın",
    heroTitleHighlight: "Nöbetçi Eczaneyi",
    heroTitleSuffix: "Bul",
    mapExpand: "Haritayı Büyüt",
    mapCollapse: "Küçült",
    selectCityLabel: "1. Şehir (İl) Seçin:",
    selectDistrictLabel: "2. İlçe Seçin:",
    allDistrictsOption: "Tüm İlçeler",
    showDutyPharmaciesBtn: "Nöbetçi Eczaneleri Göster",
    locationListedStatus: "Konuma göre listelendi.",
    locationFallbackStatus: "Konum bilgisi alınamadı — varsayılan / seçili bölge listeleniyor.",
    locationNotSortedTitle: "DİKKAT: Konuma göre listelenmedi",
    locationManualAreaStatus: "Cihaz konum izni aktif değil veya manuel bölge seçildi. Size en yakın nöbetçi eczaneleri görmek için GPS izni verin.",
    refreshGpsBtn: "GPS Konumumu Kullan",
    sortedByNearestBadge: "En yakından en uzağa göre sıralandı",
    allDistrictsText: "TÜM İLÇELER",
    dutyPharmaciesHeading: "Nöbetçi Eczaneler",
    dayYesterday: "Dün",
    dayToday: "Bugün",
    dayTomorrow: "Yarın",
    dutyPharmacyBadge: "NÖBETÇİ ECZANE",
    callBtn: "Ara",
    directionsBtn: "Yol Tarifi",
    shareBtn: "Paylaş",
    addressDirectionTag: "TARİF",
    yourLocationPopup: "Sizin Konumunuz",
    seoTitleTemplate: (area: string) =>
      `${area} Nöbetçi Eczaneler (Bugün Açık) · En Yakın Eczane Bul | Nöbetçi Eczanem`,
    seoDescTemplate: (area: string) =>
      `${area} bölgesinde şu anda açık olan nöbetçi eczaneler, adres tarifleri, telefon numaraları ve harita yol tarifi. 81 il canlı nöbetçi eczane ve 7/24 acil hastane rehberi.`,
    seoKeywords:
      "nöbetçi eczane, en yakın nöbetçi eczane, bugün açık eczane, gece açık eczane, en yakın hastane, ilaç fiyatları 2026",
    multilingualSeoHeading: "Uluslararası Ziyaretçi & Turist Sağlık Rehberi (15 Dil)",
    multilingualSeoSub:
      "Türkiye'deki turistler, yabancı uyruklu sakinler ve uluslararası ziyaretçiler için 15 dilde 7/24 açık nöbetçi eczane ve acil hastane erişimi.",
    faqHeading: "Sıkça Sorulan Sorular (SSS)",
    faqSubheading: "Nöbetçi eczaneler, acil servisler, SGK ilaç katkı payları ve resmi sağlık hizmetleri hakkında merak edilenler.",
    faqs: [
      {
        category: "Nöbetçi Eczane",
        question: "Nöbetçi eczaneler saat kaça kadar açık kalır?",
        answer: "Türkiye'de nöbetçi eczaneler akşam mesai bitiminden (19:00) başlayarak ertesi sabah saat 09:00'a kadar kesintisiz açık kalır. Pazar günleri ve resmi tatillerde ise tam 24 saat boyunca hizmet verir.",
      },
      {
        category: "Fiyat & Ücret",
        question: "Nöbetçi eczanelerde gece ekstra ilaç fiyat farkı alınır mı?",
        answer: "Hayır. Nöbetçi eczanelerde gece, hafta sonu veya tatil günlerinde ekstra bir 'nöbet hizmet ücreti' veya fiyat farkı alınmaz. İlaç perakende satış fiyatları TİTCK ve SGK tarafından belirlenen resmi fiyatlardır.",
      },
      {
        category: "Konum & GPS",
        question: "Konumuma en yakın nöbetçi eczane ve acil hastane nasıl bulunur?",
        answer: "Nöbetçi Eczanem ana sayfasında cihazınızın GPS konumunu onayladığınızda, bulunduğunuz noktaya en yakın nöbetçi eczaneler ve 7/24 acil hastaneler metre bazında hesaplanarak en yakından en uzağa doğru sıralanır.",
      },
      {
        category: "Reçete & İlaç",
        question: "Reçetesiz ilaçlar nöbetçi eczaneden satın alınabilir mi?",
        answer: "Reçetesiz satılmasına izin verilen ağrı kesici, vitamin, takviye gıda ve kişisel bakım ürünleri nöbetçi eczanelerden 7/24 temin edilebilir. Ancak kırmızı/yeşil reçeteli ilaçlar ve antibiyotikler doktor reçetesi gerektirir.",
      },
      {
        category: "SGK & Ödeme",
        question: "SGK ilaç katkı payı çalışan ve emeklilerde yüzde kaçtır?",
        answer: "Sosyal Güvenlik Kurumu (SGK) kapsamında aktif çalışan sigortalılardan ve bakmakla yükümlü oldukları kişilerden %20, emekli, dul ve yetim aylığı alan vatandaşlarımızdan ise %10 oranında ilaç katılım payı alınır.",
      },
      {
        category: "Acil Hastane",
        question: "Acil servis ve Aile Sağlığı Merkezleri (ASM) 7/24 açık mıdır?",
        answer: "Devlet hastaneleri, şehir hastaneleri ve eğitim araştırma hastanelerinin acil servisleri 7/24 kesintisiz hizmet verir. Aile Sağlığı Merkezleri (sağlık ocakları) ise hafta içi 08:00 - 17:00 saatleri arasında hizmet sunar.",
      },
    ],
  },
  en: {
    brandTop: "Duty",
    brandSub: "Pharmacy TR",
    navDutyPharmacies: "Duty Pharmacies",
    navLiveBadge: "LIVE",
    navNearestHospital: "Nearest Hospital",
    navEmergencyBadge: "24/7 ER",
    navDrugGuide: "Medicine Guide",
    navPricesBadge: "PRICES",
    navHealthPortal: "Health Portal",
    navToolsBadge: "TOOLS",
    navAllPharmacies: "All Pharmacies",
    navHealthInTurkey: "Health in Turkey",
    navTokenData: "API & Data",
    navFirstAid: "24/7 First Aid Guide",
    navSgkCalc: "Co-Pay Calculator",
    navDrugInteraction: "Drug Interaction Check",
    navBloodDonation: "Red Crescent Blood",
    navDrugRecall: "Drug Recalls (TITCK)",
    navAirPollen: "Air & Pollen Index",
    mobileBottomDuty: "Duty Map",
    mobileBottomHospital: "Hospital",
    mobileBottomDrugs: "Medicines",
    mobileBottomTools: "Tools",
    mobileBottomAllMenu: "Menu",
    langBarTitle: "Language:",
    heroTitlePrefix: "Find Nearest",
    heroTitleHighlight: "Pharmacy on Duty",
    heroTitleSuffix: "Now",
    mapExpand: "Expand Map",
    mapCollapse: "Shrink Map",
    selectCityLabel: "1. Select Province (City):",
    selectDistrictLabel: "2. Select District:",
    allDistrictsOption: "All Districts",
    showDutyPharmaciesBtn: "Show Pharmacies on Duty",
    locationListedStatus: "Sorted by your GPS location.",
    locationFallbackStatus: "GPS location unavailable — showing default / selected city.",
    locationNotSortedTitle: "WARNING: Not sorted by your GPS location",
    locationManualAreaStatus: "Location access is off or a manual city was chosen. Enable GPS to rank closest open pharmacies to you.",
    refreshGpsBtn: "Use My GPS",
    sortedByNearestBadge: "Sorted from nearest to farthest",
    allDistrictsText: "ALL DISTRICTS",
    dutyPharmaciesHeading: "Pharmacies on Duty",
    dayYesterday: "Yesterday",
    dayToday: "Today",
    dayTomorrow: "Tomorrow",
    dutyPharmacyBadge: "ON-DUTY PHARMACY",
    callBtn: "Call",
    directionsBtn: "Directions",
    shareBtn: "Share",
    addressDirectionTag: "LANDMARK",
    yourLocationPopup: "Your Location",
    seoTitleTemplate: (area: string) =>
      `${area} Pharmacy on Duty · Open Night & Holiday Pharmacies`,
    seoDescTemplate: (area: string) =>
      `Find open on-duty pharmacies (Nöbetçi Eczane) in ${area}, Turkey. Live map, directions, verified phone numbers, and duty hours (19:00–09:00).`,
    seoKeywords:
      "pharmacy on duty turkey, open pharmacy near me istanbul, pharmacy antalya, night pharmacy ankara izmir, emergency hospital turkey, medicine prices turkey",
    multilingualSeoHeading: "On-Duty Pharmacies & Emergency Healthcare in Turkey (15 Languages)",
    multilingualSeoSub:
      "Instant GPS locator for tourists, expats, and residents across all 81 provinces of Turkey.",
    faqHeading: "Frequently Asked Questions (FAQ)",
    faqSubheading: "Everything you need to know about 24/7 duty pharmacies, emergency hospitals, and healthcare in Turkey.",
    faqs: [
      {
        category: "Duty Pharmacy",
        question: "What hours are on-duty pharmacies open in Turkey?",
        answer: "On-duty pharmacies (Nöbetçi Eczane) in Turkey operate continuously from 19:00 (7 PM) in the evening until 09:00 (9 AM) the following morning on weekdays and Saturdays. On Sundays and public holidays, they stay open for a full 24 hours.",
      },
      {
        category: "Prices & Fees",
        question: "Is there an extra night fee at duty pharmacies?",
        answer: "No. Official medicine prices in Turkey are fixed nationwide by the Ministry of Health (TITCK). Duty pharmacies do not charge any extra night service fee or surcharge.",
      },
      {
        category: "GPS Location",
        question: "How do I find the nearest open pharmacy or emergency hospital?",
        answer: "Enable GPS location on Nöbetçi Eczanem, and our system will instantly calculate walking and driving distances to the closest open duty pharmacies and 24/7 hospital emergency rooms.",
      },
      {
        category: "Prescriptions",
        question: "Can I buy over-the-counter medicine without a Turkish prescription?",
        answer: "Yes, common over-the-counter medicines such as pain relievers, cold medications, vitamins, and first-aid supplies can be purchased directly. Antibiotics and controlled medications require a doctor's prescription.",
      },
      {
        category: "Insurance & Co-Pay",
        question: "How does prescription co-payment work under SGK insurance?",
        answer: "Under Turkish SGK social security, active employees pay a 20% medicine co-payment fee, while retirees pay 10%, which is deducted directly from their pension or collected at the pharmacy.",
      },
      {
        category: "Emergency Care",
        question: "Which hospitals in Turkey have 24/7 Emergency Rooms (ER)?",
        answer: "All state hospitals (Devlet Hastanesi), city hospitals (Şehir Hastanesi), and university training hospitals have 24/7 ER units. In medical emergencies, dial 112 for free 24/7 ambulance response.",
      },
    ],
  },
  ar: {
    brandTop: "صيدلية",
    brandSub: "مناوبة تركيا",
    navDutyPharmacies: "الصيدليات المناوبة",
    navLiveBadge: "مباشر",
    navNearestHospital: "أقرب مستشفى",
    navEmergencyBadge: "طوارئ 24/7",
    navDrugGuide: "دليل وأسعار الأدوية",
    navPricesBadge: "الأسعار",
    navHealthPortal: "البوابة الصحية",
    navToolsBadge: "أدوات",
    navAllPharmacies: "جميع الصيدليات",
    navHealthInTurkey: "الصحة في تركيا",
    navTokenData: "البيانات",
    navFirstAid: "الإسعافات الأولية 24/7",
    navSgkCalc: "حاسبة التأمين الصحي",
    navDrugInteraction: "فحص تفاعل الأدوية",
    navBloodDonation: "التبرع بالدم (الهلال الأحمر)",
    navDrugRecall: "سحب الأدوية (TİTCK)",
    navAirPollen: "جودة الهواء وحبوب اللقاح",
    mobileBottomDuty: "المناوبة",
    mobileBottomHospital: "مستشفى",
    mobileBottomDrugs: "الأدوية",
    mobileBottomTools: "أدوات",
    mobileBottomAllMenu: "القائمة",
    langBarTitle: "اللغة:",
    heroTitlePrefix: "اعثر على أقرب",
    heroTitleHighlight: "صيدلية مناوبة مفتوحة",
    heroTitleSuffix: "الآن",
    mapExpand: "تكبير الخريطة",
    mapCollapse: "تصغير الخريطة",
    selectCityLabel: "1. اختر المدينة (الولاية):",
    selectDistrictLabel: "2. اختر المنطقة (الحي):",
    allDistrictsOption: "جميع المناطق",
    showDutyPharmaciesBtn: "عرض الصيدليات المناوبة المفتوحة",
    locationListedStatus: "تم الترتيب حسب موقعك الحالي.",
    locationFallbackStatus: "تعذر تحديد موقع GPS — يتم عرض المدينة المحددة أو الافتراضية.",
    locationNotSortedTitle: "تنبيه: القائمة غير مرتبة حسب موقعك الحالي",
    locationManualAreaStatus: "إذن الموقع غير مفعل أو تم اختيار المدينة يدوياً. اضغط لتفعيل GPS وعرض أقرب صيدلية مناوبة لموقعك.",
    refreshGpsBtn: "تفعيل موقعي GPS",
    sortedByNearestBadge: "مرتبة من الأقرب إلى الأبعد",
    allDistrictsText: "جميع المناطق",
    dutyPharmaciesHeading: "الصيدليات المناوبة المفتوحة",
    dayYesterday: "أمس",
    dayToday: "اليوم",
    dayTomorrow: "غداً",
    dutyPharmacyBadge: "صيدلية مناوبة مفتوحة",
    callBtn: "اتصال",
    directionsBtn: "الاتجاهات",
    shareBtn: "مشاركة",
    addressDirectionTag: "وصف العنوان",
    yourLocationPopup: "موقعك الحالي",
    seoTitleTemplate: (area: string) =>
      `صيدلية مناوبة في ${area} · الصيدليات المفتوحة اليوم في تركيا`,
    seoDescTemplate: (area: string) =>
      `ابحث عن الصيدليات المناوبة المفتوحة اليوم في ${area}، تركيا. خريطة مباشرة، أرقام الهواتف، اتجاهات الطريق ومواعيد المناوبة.`,
    seoKeywords:
      "صيدلية مناوبة تركيا, أقرب صيدلية مفتوحة اسطنبول, صيدلية أنطاليا, صيدلية ليلية تركيا, أقرب مستشفى طوارئ تركيا, أسعار الأدوية في تركيا",
    multilingualSeoHeading: "دليل الصيدليات المناوبة ومستشفيات الطوارئ في تركيا (15 لغة)",
    multilingualSeoSub:
      "خدمة تحديد الموقع الفوري للسياح والمقيمين في جميع ولايات تركيا الـ 81 على مدار الساعة.",
    faqHeading: "الأسئلة الشائعة (FAQ)",
    faqSubheading: "كل ما تحتاج معرفته عن الصيدليات المناوبة، مستشفيات الطوارئ والرعاية الصحية في تركيا.",
    faqs: [
      {
        category: "الصيدلية المناوبة",
        question: "ما هي ساعات عمل الصيدليات المناوبة في تركيا؟",
        answer: "تعمل الصيدليات المناوبة (Nöbetçi Eczane) في تركيا من الساعة 19:00 مساءً حتى الساعة 09:00 صباح اليوم التالي في أيام العمل. وفي أيام الأحد والعطلات الرسمية تعمل على مدار 24 ساعة كاملة.",
      },
      {
        category: "الأسعار والرسوم",
        question: "هل تفرض رسوم إضافية ليلية في الصيدليات المناوبة؟",
        answer: "لا. أسعار الأدوية في تركيا محددة رسمياً من وزارة الصحة (TİTCK)، ولا تفرض الصيدليات المناوبة أي رسوم إضافية على الخدمة الليلية.",
      },
      {
        category: "تحديد الموقع GPS",
        question: "كيف أجد أقرب صيدلية مفتوحة أو مستشفى طوارئ؟",
        answer: "قم بتفعيل خدمة GPS على موقعنا ليتم حساب المسافة الدقيقة وأقصر الطرق إلى أقرب صيدلية مناوبة ومستشفى طوارئ يعمل 24/7.",
      },
      {
        category: "الوصفات الطبية",
        question: "هل يمكن شراء الأدوية بدون وصفة طبية؟",
        answer: "يمكن شراء مسكنات الألم، الفيتامينات، ومستلزمات الإسعافات الأولية بدون وصفة. بينما تتطلب المضادات الحيوية والأدوية الخاضعة للرقابة وصفة طبيب.",
      },
      {
        category: "التأمين الصحي SGK",
        question: "كم تبلغ نسبة المساهمة الدوائية في التأمين الصحي التركي؟",
        answer: "يدفع الموظفون الخاضعون للتأمين الصحي (SGK) نسبة 20% كحصة مشاركة للأدوية، بينما يدفع المتقاعدون نسبة 10% فقط.",
      },
      {
        category: "طوارئ المستشفيات",
        question: "ما هي المستشفيات التي تضم أقسام طوارئ تعمل 24/7؟",
        answer: "جميع المستشفيات الحكومية ومستشفيات المدن والجامعات تضم أقسام طوارئ تعمل 24/7. في الحالات الطارئة اتصل برقم الإسعاف المجاني 112.",
      },
    ],
  },
  ru: {
    brandTop: "Дежурная",
    brandSub: "Аптека TR",
    navDutyPharmacies: "Дежурные аптеки",
    navLiveBadge: "ОНЛАЙН",
    navNearestHospital: "Ближайшая больница",
    navEmergencyBadge: "24/7 СКОРАЯ",
    navDrugGuide: "Справочник лекарств",
    navPricesBadge: "ЦЕНЫ",
    navHealthPortal: "Портал здоровья",
    navToolsBadge: "СЕРВИСЫ",
    navAllPharmacies: "Все аптеки",
    navHealthInTurkey: "Медицина в Турции",
    navTokenData: "API и данные",
    navFirstAid: "Первая помощь 24/7",
    navSgkCalc: "Калькулятор SGK",
    navDrugInteraction: "Совместимость лекарств",
    navBloodDonation: "Донорство крови",
    navDrugRecall: "Отзыв лекарств (TİTCK)",
    navAirPollen: "Воздух и пыльца",
    mobileBottomDuty: "Аптеки",
    mobileBottomHospital: "Больницы",
    mobileBottomDrugs: "Лекарства",
    mobileBottomTools: "Сервисы",
    mobileBottomAllMenu: "Меню",
    langBarTitle: "Язык:",
    heroTitlePrefix: "Найти ближайшую",
    heroTitleHighlight: "дежурную аптеку",
    heroTitleSuffix: "сейчас",
    mapExpand: "Увеличить карту",
    mapCollapse: "Свернуть",
    selectCityLabel: "1. Выберите город (ил):",
    selectDistrictLabel: "2. Выберите район:",
    allDistrictsOption: "Все районы",
    showDutyPharmaciesBtn: "Показать дежурные аптеки",
    locationListedStatus: "Отсортировано по вашей геопозиции.",
    locationFallbackStatus: "Доступ к GPS отсутствует — показан выбранный или стандартный регион.",
    locationNotSortedTitle: "ВНИМАНИЕ: Список не отсортирован по GPS",
    locationManualAreaStatus: "Геолокация отключена или регион выбран вручную. Нажмите кнопку, чтобы найти ближайшие к вам аптеки.",
    refreshGpsBtn: "Включить GPS",
    sortedByNearestBadge: "От ближайшей к самой дальней",
    allDistrictsText: "ВСЕ РАЙОНЫ",
    dutyPharmaciesHeading: "Дежурные аптеки (Открыто 24/7)",
    dayYesterday: "Вчера",
    dayToday: "Сегодня",
    dayTomorrow: "Завтра",
    dutyPharmacyBadge: "ДЕЖУРНАЯ АПТЕКА",
    callBtn: "Позвонить",
    directionsBtn: "Маршрут",
    shareBtn: "Поделиться",
    addressDirectionTag: "ОРИЕНТИР",
    yourLocationPopup: "Ваше местоположение",
    seoTitleTemplate: (area: string) =>
      `Дежурная аптека ${area} (Открыто сейчас 24/7) · Ближайшая аптека в Турции`,
    seoDescTemplate: (area: string) =>
      `Круглосуточные дежурные аптеки (Nöbetçi Eczane) в регионе ${area}, Турция. Онлайн-карта GPS, маршруты проезда, телефоны и ближайшие больницы скорой помощи.`,
    seoKeywords:
      "дежурная аптека турция, круглосуточная аптека анталья, открытая аптека стамбул, ближайшая аптека рядом, скорая помощь больница турция, цены на лекарства в турции",
    multilingualSeoHeading: "Круглосуточные дежурные аптеки и больницы в Турции (15 языков)",
    multilingualSeoSub:
      "Мгновенный поиск открытых аптек и отделений скорой помощи по GPS для туристов и жителей во всех 81 провинциях Турции.",
    faqHeading: "Часто задаваемые вопросы (FAQ)",
    faqSubheading: "Всё о круглосуточных дежурных аптеках, больницах скорой помощи и медицине в Турции.",
    faqs: [
      {
        category: "Дежурная аптека",
        question: "В каком режиме работают дежурные аптеки в Турции?",
        answer: "Дежурные аптеки (Nöbetçi Eczane) в Турции работают с 19:00 вечера до 09:00 утра следующего дня по будням и субботам. В воскресенье и праздничные дни они работают непрерывно 24 часа.",
      },
      {
        category: "Цены и сборы",
        question: "Берется ли дополнительная плата за ночное обслуживание?",
        answer: "Нет. Цены на лекарства в Турции строго регулируются Министерством здравоохранения (TITCK). В дежурных аптеках нет никаких ночных наценок.",
      },
      {
        category: "Геолокация GPS",
        question: "Как найти ближайшую открытую аптеку или больницу?",
        answer: "Включите геолокацию GPS на сайте Nöbetçi Eczanem, и система автоматически рассчитает маршрут до ближайшей дежурной аптеки и отделения скорой помощи.",
      },
      {
        category: "Рецепты",
        question: "Можно ли купить лекарства без рецепта врача?",
        answer: "Обезболивающие, витамины, средства от простуды и перевязочные материалы продаются без рецепта. Антибиотики и рецептурные препараты требуют назначения врача.",
      },
      {
        category: "Страховка SGK",
        question: "Каков размер доплаты за лекарства по страховке SGK?",
        answer: "По государственной страховке SGK работающие граждане оплачивают 20% от стоимости препаратов, а пенсионеры — 10%.",
      },
      {
        category: "Скорая помощь",
        question: "Какие больницы в Турции принимают круглосуточно?",
        answer: "Все государственные больницы (Devlet Hastanesi) и университетские клиники имеют круглосуточные отделения скорой помощи (Acil). Бесплатный номер скорой — 112.",
      },
    ],
  },
  de: {
    brandTop: "Bereitschafts",
    brandSub: "Apotheke TR",
    navDutyPharmacies: "Notdienst-Apotheken",
    navLiveBadge: "LIVE",
    navNearestHospital: "Nächstes Krankenhaus",
    navEmergencyBadge: "24/7 NOTFALL",
    navDrugGuide: "Medikamenten-Ratgeber",
    navPricesBadge: "PREISE",
    navHealthPortal: "Gesundheitsportal",
    navToolsBadge: "RECHNER",
    navAllPharmacies: "Alle Apotheken",
    navHealthInTurkey: "Gesundheit in der Türkei",
    navTokenData: "API & Daten",
    navFirstAid: "24/7 Erste Hilfe",
    navSgkCalc: "Zuzahlungsrechner",
    navDrugInteraction: "Wechselwirkungs-Check",
    navBloodDonation: "Blutspende (Roter Halbmond)",
    navDrugRecall: "Arzneimittel-Rückrufe",
    navAirPollen: "Luft & Pollen-Index",
    mobileBottomDuty: "Notdienst",
    mobileBottomHospital: "Spital",
    mobileBottomDrugs: "Medikamente",
    mobileBottomTools: "Rechner",
    mobileBottomAllMenu: "Menü",
    langBarTitle: "Sprache:",
    heroTitlePrefix: "Nächste",
    heroTitleHighlight: "Notdienst-Apotheke",
    heroTitleSuffix: "finden",
    mapExpand: "Karte vergrößern",
    mapCollapse: "Verkleinern",
    selectCityLabel: "1. Provinz (Stadt) wählen:",
    selectDistrictLabel: "2. Bezirk wählen:",
    allDistrictsOption: "Alle Bezirke",
    showDutyPharmaciesBtn: "Notdienst-Apotheken anzeigen",
    locationListedStatus: "Nach Ihrem GPS-Standort sortiert.",
    locationFallbackStatus: "GPS nicht verfügbar — ausgewählte oder Standard-Region wird angezeigt.",
    locationNotSortedTitle: "ACHTUNG: Nicht nach Ihrem GPS-Standort sortiert",
    locationManualAreaStatus: "Standortfreigabe fehlt oder Stadt manuell gewählt. Aktivieren Sie GPS für die nächstgelegenen Apotheken.",
    refreshGpsBtn: "Mein GPS nutzen",
    sortedByNearestBadge: "Von der nächstgelegenen zur entferntesten sortiert",
    allDistrictsText: "ALLE BEZIRKE",
    dutyPharmaciesHeading: "Notdienst-Apotheken (24h geöffnet)",
    dayYesterday: "Gestern",
    dayToday: "Heute",
    dayTomorrow: "Morgen",
    dutyPharmacyBadge: "NOTDIENST-APOTHEKE",
    callBtn: "Anrufen",
    directionsBtn: "Route",
    shareBtn: "Teilen",
    addressDirectionTag: "ORIENTIERUNG",
    yourLocationPopup: "Ihr Standort",
    seoTitleTemplate: (area: string) =>
      `${area} Notdienst-Apotheke (Heute 24h geöffnet) · Nächste offene Apotheke Türkei`,
    seoDescTemplate: (area: string) =>
      `Offene 24h Notdienst-Apotheken (Nöbetçi Eczane) in ${area}, Türkei. Live GPS-Karte, Routenplaner, Telefonnummern und Notfall-Krankenhäuser.`,
    seoKeywords:
      "notdienst apotheke türkei, offene apotheke istanbul antalya, 24 stunden apotheke alanya bodrum, krankenhaus notaufnahme türkei, medikamente preise türkei",
    multilingualSeoHeading: "24/7 Notdienst-Apotheken & Notfallmedizin in der Türkei (15 Sprachen)",
    multilingualSeoSub:
      "Sofortiger GPS-Finder für Urlauber, Expats und Einwohner in allen 81 Provinzen der Türkei.",
    faqHeading: "Häufig gestellte Fragen (FAQ)",
    faqSubheading: "Wichtige Informationen über Notdienst-Apotheken, Krankenhäuser und Gesundheitsversorgung in der Türkei.",
    faqs: [
      {
        category: "Notdienst-Apotheke",
        question: "Wie lange haben Notdienst-Apotheken in der Türkei geöffnet?",
        answer: "Notdienst-Apotheken (Nöbetçi Eczane) in der Türkei sind werktags von 19:00 Uhr abends bis 09:00 Uhr morgens durchgehend geöffnet. An Sonn- und Feiertagen haben sie volle 24 Stunden geöffnet.",
      },
      {
        category: "Preise & Gebühren",
        question: "Fällt in der Nacht ein Aufpreis in der Notdienst-Apotheke an?",
        answer: "Nein. Arzneimittelpreise in der Türkei sind gesetzlich festgelegt. Es wird kein Nacht- oder Feiertagszuschlag erhoben.",
      },
      {
        category: "GPS & Standort",
        question: "Wie finde ich die nächste offene Apotheke oder Notaufnahme?",
        answer: "Aktivieren Sie Ihren GPS-Standort auf Nöbetçi Eczanem, um sofort die nächstgelegene Notdienst-Apotheke sowie Notaufnahmen in Ihrer Nähe mit Routenplaner anzuzeigen.",
      },
      {
        category: "Rezepte",
        question: "Kann man rezeptfreie Medikamente ohne Rezept kaufen?",
        answer: "Ja, rezeptfreie Medikamente wie Schmerzmittel, Erkältungspräparate, Vitamine und Verbandszeug können direkt gekauft werden. Antibiotika erfordern ein ärztliches Rezept.",
      },
      {
        category: "Krankenversicherung",
        question: "Wie hoch ist die Zuzahlung bei der türkischen SGK-Versicherung?",
        answer: "Bei der türkischen Sozialversicherung (SGK) zahlen Erwerbstätige 20% Zuzahlung für Medikamente, während Rentner 10% zahlen.",
      },
      {
        category: "Notfallmedizin",
        question: "Welche Krankenhäuser haben eine 24/7 Notaufnahme?",
        answer: "Alle staatlichen Krankenhäuser (Devlet Hastanesi) und Universitätskliniken verfügen über 24/7 Notaufnahmen. Im Notfall wählen Sie die kostenlose Notrufnummer 112.",
      },
    ],
  },
  fr: {
    brandTop: "Pharmacie",
    brandSub: "de Garde TR",
    navDutyPharmacies: "Pharmacies de garde",
    navLiveBadge: "EN DIRECT",
    navNearestHospital: "Hôpital le plus proche",
    navEmergencyBadge: "URGENCES 24h",
    navDrugGuide: "Guide médicaments",
    navPricesBadge: "PRIX",
    navHealthPortal: "Portail Santé",
    navToolsBadge: "OUTILS",
    navAllPharmacies: "Toutes les pharmacies",
    navHealthInTurkey: "Santé en Turquie",
    navTokenData: "API & Données",
    navFirstAid: "Premiers secours 24h/24",
    navSgkCalc: "Calculateur SGK",
    navDrugInteraction: "Interactions médicamenteuses",
    navBloodDonation: "Don du sang (Croissant-Rouge)",
    navDrugRecall: "Rappels de médicaments",
    navAirPollen: "Qualité de l'air & pollen",
    mobileBottomDuty: "De garde",
    mobileBottomHospital: "Hôpital",
    mobileBottomDrugs: "Médicaments",
    mobileBottomTools: "Outils",
    mobileBottomAllMenu: "Menu",
    langBarTitle: "Langue :",
    heroTitlePrefix: "Trouver la",
    heroTitleHighlight: "pharmacie de garde",
    heroTitleSuffix: "ouverte",
    mapExpand: "Agrandir la carte",
    mapCollapse: "Réduire",
    selectCityLabel: "1. Choisir la ville :",
    selectDistrictLabel: "2. Choisir le quartier :",
    allDistrictsOption: "Tous les quartiers",
    showDutyPharmaciesBtn: "Afficher les pharmacies de garde",
    locationListedStatus: "Trié selon votre position GPS.",
    locationFallbackStatus: "GPS indisponible — ville sélectionnée ou par défaut affichée.",
    locationNotSortedTitle: "ATTENTION : Non trié par votre position GPS",
    locationManualAreaStatus: "L'accès GPS est désactivé ou une ville a été choisie manuellement. Activez le GPS pour voir les pharmacies les plus proches.",
    refreshGpsBtn: "Utiliser mon GPS",
    sortedByNearestBadge: "Trié de la plus proche à la plus éloignée",
    allDistrictsText: "TOUS LES QUARTIERS",
    dutyPharmaciesHeading: "Pharmacies de garde (Ouvertes 24h/24)",
    dayYesterday: "Hier",
    dayToday: "Aujourd'hui",
    dayTomorrow: "Demain",
    dutyPharmacyBadge: "PHARMACIE DE GARDE",
    callBtn: "Appeler",
    directionsBtn: "Itinéraire",
    shareBtn: "Partager",
    addressDirectionTag: "REPÈRE",
    yourLocationPopup: "Votre position",
    seoTitleTemplate: (area: string) =>
      `Pharmacie de Garde ${area} (Ouverte 24h/24) · Turquie En Direct`,
    seoDescTemplate: (area: string) =>
      `Trouvez les pharmacies de garde ouvertes 24h/24 (Nöbetçi Eczane) à ${area}, Turquie. Carte GPS en direct, numéros de téléphone et itinéraires Google Maps.`,
    seoKeywords:
      "pharmacie de garde turquie, pharmacie ouverte istanbul antalya, pharmacie de nuit bodrum izmir, urgences hopital turquie, doliprane equivalent turquie",
    multilingualSeoHeading: "Pharmacies de garde 24h/24 et urgences en Turquie (15 langues)",
    multilingualSeoSub:
      "Localisation GPS instantanée pour voyageurs et résidents dans les 81 provinces de Turquie.",
    faqHeading: "Questions Fréquentes (FAQ)",
    faqSubheading: "Tout savoir sur les pharmacies de garde, les équivalents Doliprane et les urgences en Turquie.",
    faqs: [
      {
        category: "Pharmacie de garde",
        question: "Quels sont les horaires des pharmacies de garde en Turquie ?",
        answer: "Les pharmacies de garde (Nöbetçi Eczane) ouvrent sans interruption de 19h00 à 09h00 le lendemain en semaine, et 24h/24 les dimanches et jours fériés.",
      },
      {
        category: "Tarifs",
        question: "Y a-t-il un supplément de nuit dans les pharmacies de garde ?",
        answer: "Non. Les prix des médicaments en Turquie sont réglementés par l'État. Aucun tarif de nuit supplémentaire n'est facturé.",
      },
      {
        category: "Médicaments",
        question: "Quel est l'équivalent du Doliprane ou de l'Advil en Turquie ?",
        answer: "Pour le paracétamol (Doliprane), demandez « Parol 500mg » ou « Minoset ». Pour l'ibuprofène (Advil), demandez « Nurofen » ou « Brufen ». Les antibiotiques exigent une ordonnance médicale turque.",
      },
      {
        category: "Urgences",
        question: "Quel numéro appeler en cas d'urgence médicale en Turquie ?",
        answer: "Composez le 112 pour joindre gratuitement les ambulances et secours d'urgence 24h/24 dans toute la Turquie.",
      },
    ],
  },
  fa: {
    brandTop: "داروخانه",
    brandSub: "شبانه روزی ترکیه",
    navDutyPharmacies: "داروخانه‌های کشیک",
    navLiveBadge: "زنده",
    navNearestHospital: "نزدیک‌ترین بیمارستان",
    navEmergencyBadge: "اورژانس ۲۴/۷",
    navDrugGuide: "راهنمای دارو و قیمت",
    navPricesBadge: "قیمت‌ها",
    navHealthPortal: "پورتال سلامت",
    navToolsBadge: "ابزارها",
    navAllPharmacies: "همه داروخانه‌ها",
    navHealthInTurkey: "بهداشت در ترکیه",
    navTokenData: "داده‌ها",
    navFirstAid: "کمک‌های اولیه ۲۴ ساعته",
    navSgkCalc: "محاسبه بیمه SGK",
    navDrugInteraction: "تداخل دارویی",
    navBloodDonation: "اهدای خون هلال احمر",
    navDrugRecall: "فراخوان دارویی",
    navAirPollen: "کیفیت هوا و آلرژی",
    mobileBottomDuty: "داروخانه",
    mobileBottomHospital: "بیمارستان",
    mobileBottomDrugs: "داروها",
    mobileBottomTools: "ابزارها",
    mobileBottomAllMenu: "منو",
    langBarTitle: "زبان:",
    heroTitlePrefix: "پیدا کردن نزدیک‌ترین",
    heroTitleHighlight: "داروخانه شبانه‌روزی",
    heroTitleSuffix: "باز",
    mapExpand: "بزرگ‌نمایی نقشه",
    mapCollapse: "کوچک‌نمایی",
    selectCityLabel: "۱. انتخاب شهر (استان):",
    selectDistrictLabel: "۲. انتخاب منطقه:",
    allDistrictsOption: "همه مناطق",
    showDutyPharmaciesBtn: "نمایش داروخانه‌های شبانه‌روزی",
    locationListedStatus: "بر اساس موقعیت GPS شما مرتب شد.",
    locationFallbackStatus: "موقعیت GPS در دسترس نیست — شهر انتخابی نمایش داده می‌شود.",
    locationNotSortedTitle: "توجه: بر اساس موقعیت مکانی شما مرتب نشده است",
    locationManualAreaStatus: "دسترسی GPS فعال نیست یا شهر به صورت دستی انتخاب شده است. برای یافتن نزدیک‌ترین داروخانه، GPS را فعال کنید.",
    refreshGpsBtn: "استفاده از GPS من",
    sortedByNearestBadge: "مرتب‌شده از نزدیک‌ترین به دورترین",
    allDistrictsText: "همه مناطق",
    dutyPharmaciesHeading: "داروخانه‌های کشیک و شبانه‌روزی (باز ۲۴/۷)",
    dayYesterday: "دیروز",
    dayToday: "امروز",
    dayTomorrow: "فردا",
    dutyPharmacyBadge: "داروخانه شبانه‌روزی",
    callBtn: "تماس",
    directionsBtn: "مسیریابی",
    shareBtn: "اشتراک‌گذاری",
    addressDirectionTag: "نشانی دقیق",
    yourLocationPopup: "موقعیت شما",
    seoTitleTemplate: (area: string) =>
      `داروخانه شبانه‌روزی ${area} (باز اکنون ۲۴ ساعته) · نزدیک‌ترین داروخانه در ترکیه`,
    seoDescTemplate: (area: string) =>
      `لیست زنده داروخانه‌های شبانه‌روزی و کشیک (Nöbetçi Eczane) باز در ${area} ترکیه. نقشه GPS، شماره تماس، مسیریابی گوگل و نزدیک‌ترین بیمارستان اورژانس.`,
    seoKeywords:
      "داروخانه شبانه روزی استانبول, داروخانه کشیک ترکیه, نزدیکترین داروخانه در استانبول آنتالیا وان, معادل ژلوفن و استامینوفن در ترکیه",
    multilingualSeoHeading: "راهنمای داروخانه‌های شبانه‌روزی و اورژانس در ترکیه (۱۵ زبان)",
    multilingualSeoSub:
      "مسیریاب آنی GPS برای مسافران ایرانی و گردشگران در تمام ۸۱ استان ترکیه.",
    faqHeading: "سوالات متداول (FAQ)",
    faqSubheading: "همه چیز درباره ساعات کاری داروخانه‌های کشیک، قوانین نسخه و معادل داروها در ترکیه.",
    faqs: [
      {
        category: "داروخانه کشیک",
        question: "ساعات کاری داروخانه‌های شبانه‌روزی ترکیه چگونه است؟",
        answer: "داروخانه‌های عادی دوشنبه تا شنبه از ۹ صبح تا ۷ عصر باز هستند. داروخانه‌های کشیک (Nöbetçi Eczane) از ساعت ۱۹:۰۰ تا ۹ صبح روز بعد و در روزهای یکشنبه و تعطیلات به صورت ۲۴ ساعته فعالند.",
      },
      {
        category: "دارو و نسخه",
        question: "آیا می‌توان بدون نسخه پزشک آنتی‌بیوتیک از داروخانه ترکیه خرید؟",
        answer: "خیر. طبق قانون وزارت بهداشت ترکیه، فروش آنتی‌بیوتیک بدون نسخه پزشک ترک ممنوع است؛ اما مسکن‌ها (مانند Parol و Nurofen) و داروهای سرماخوردگی بدون نسخه عرضه می‌شوند.",
      },
      {
        category: "اورژانس",
        question: "شماره تماس اورژانس و آمبولانس در ترکیه چیست؟",
        answer: "در مواقع اضطراری در سراسر ترکیه می‌توانید به صورت رایگان با شماره ۱۱۲ تماس بگیرید.",
      },
    ],
  },
  nl: {
    brandTop: "Dienst",
    brandSub: "Apotheek TR",
    navDutyPharmacies: "Dienstapotheken",
    navLiveBadge: "LIVE",
    navNearestHospital: "Dichtstbijzijnde ziekenhuis",
    navEmergencyBadge: "24/7 SPOED",
    navDrugGuide: "Medicijnengids",
    navPricesBadge: "PRIJZEN",
    navHealthPortal: "Gezondheidsportaal",
    navToolsBadge: "TOOLS",
    navAllPharmacies: "Alle apotheken",
    navHealthInTurkey: "Zorg in Turkije",
    navTokenData: "API & Data",
    navFirstAid: "24/7 Eerste Hulp",
    navSgkCalc: "Eigen bijdrage calculator",
    navDrugInteraction: "Interactiecontrole",
    navBloodDonation: "Bloeddonatie",
    navDrugRecall: "Terugroepacties (TITCK)",
    navAirPollen: "Lucht & Pollenindex",
    mobileBottomDuty: "Apotheek",
    mobileBottomHospital: "Ziekenhuis",
    mobileBottomDrugs: "Medicijnen",
    mobileBottomTools: "Tools",
    mobileBottomAllMenu: "Menu",
    langBarTitle: "Taal:",
    heroTitlePrefix: "Vind de dichtstbijzijnde",
    heroTitleHighlight: "dienstapotheek",
    heroTitleSuffix: "nu open",
    mapExpand: "Kaart vergroten",
    mapCollapse: "Verkleinen",
    selectCityLabel: "1. Kies provincie (stad):",
    selectDistrictLabel: "2. Kies wijk/district:",
    allDistrictsOption: "Alle districten",
    showDutyPharmaciesBtn: "Toon dienstapotheken",
    locationListedStatus: "Gesorteerd op uw GPS-locatie.",
    locationFallbackStatus: "GPS niet beschikbaar — geselecteerde regio wordt getoond.",
    locationNotSortedTitle: "LET OP: Niet gesorteerd op uw GPS-locatie",
    locationManualAreaStatus: "Locatietoegang staat uit of stad is handmatig gekozen. Schakel GPS in voor de dichtstbijzijnde apotheken.",
    refreshGpsBtn: "Gebruik mijn GPS",
    sortedByNearestBadge: "Gesorteerd van dichtstbijzijnde naar verste",
    allDistrictsText: "ALLE DISTRICTEN",
    dutyPharmaciesHeading: "Dienstapotheken (24/7 Open)",
    dayYesterday: "Gisteren",
    dayToday: "Vandaag",
    dayTomorrow: "Morgen",
    dutyPharmacyBadge: "DIENSTAPOTHEEK",
    callBtn: "Bellen",
    directionsBtn: "Route",
    shareBtn: "Delen",
    addressDirectionTag: "HERKENNINGSPUNT",
    yourLocationPopup: "Uw locatie",
    seoTitleTemplate: (area: string) =>
      `Dienstapotheek ${area} (Nu 24u Geopend) · Apotheek Turkije`,
    seoDescTemplate: (area: string) =>
      `Vind geopende 24/7 dienstapotheken (Nöbetçi Eczane) in ${area}, Turkije. Live GPS-kaart, telefoonnummers en directe Google Maps-route.`,
    seoKeywords:
      "dienstapotheek turkije, open apotheek antalya alanya bodrum, 24 uurs apotheek istanbul, medicijnen kopen turkije",
    multilingualSeoHeading: "24/7 Dienstapotheken & Spoedeisende Hulp in Turkije (15 talen)",
    multilingualSeoSub:
      "Directe GPS-zoeker voor Nederlandse en Belgische reizigers in alle 81 provincies van Turkije.",
    faqHeading: "Veelgestelde vragen (FAQ)",
    faqSubheading: "Alles over openingstijden, recepten en medicijnvervangers in Turkse apotheken.",
    faqs: [
      {
        category: "Openingstijden",
        question: "Hoe laat zijn dienstapotheken in Turkije open?",
        answer: "Reguliere apotheken sluiten om 19:00 uur. Dienstapotheken (Nöbetçi Eczane) zijn doorlopend open van 19:00 tot 09:00 uur de volgende ochtend en 24 uur per dag op zon- en feestdagen.",
      },
      {
        category: "Recepten",
        question: "Kan ik zonder recept pijnstillers of antibiotica kopen?",
        answer: "Paracetamol (Parol) en Ibuprofen (Nurofen) zijn vrij verkrijgbaar. Antibiotica vereisen in Turkije strikt een recept van een Turkse arts.",
      },
      {
        category: "Noodnummer",
        question: "Wat is het gratis alarmnummer in Turkije?",
        answer: "Bel 112 voor gratis spoedeisende ambulancehulp in heel Turkije.",
      },
    ],
  },
  pl: {
    brandTop: "Apteka",
    brandSub: "Dyżurna TR",
    navDutyPharmacies: "Apteki dyżurne",
    navLiveBadge: "NA ŻYWO",
    navNearestHospital: "Najbliższy szpital",
    navEmergencyBadge: "24/7 SOR",
    navDrugGuide: "Przewodnik po lekach",
    navPricesBadge: "CENY",
    navHealthPortal: "Portal zdrowia",
    navToolsBadge: "NARZĘDZIA",
    navAllPharmacies: "Wszystkie apteki",
    navHealthInTurkey: "Zdrowie w Turcji",
    navTokenData: "API i dane",
    navFirstAid: "Pierwsza pomoc 24/7",
    navSgkCalc: "Kalkulator SGK",
    navDrugInteraction: "Interakcje leków",
    navBloodDonation: "Krwiodawstwo",
    navDrugRecall: "Wycofania leków",
    navAirPollen: "Powietrze i pyłki",
    mobileBottomDuty: "Apteki",
    mobileBottomHospital: "Szpital",
    mobileBottomDrugs: "Leki",
    mobileBottomTools: "Narzędzia",
    mobileBottomAllMenu: "Menu",
    langBarTitle: "Język:",
    heroTitlePrefix: "Znajdź najbliższą",
    heroTitleHighlight: "aptekę dyżurną",
    heroTitleSuffix: "teraz",
    mapExpand: "Powiększ mapę",
    mapCollapse: "Zwiń",
    selectCityLabel: "1. Wybierz miasto (prowincję):",
    selectDistrictLabel: "2. Wybierz dzielnicę:",
    allDistrictsOption: "Wszystkie dzielnice",
    showDutyPharmaciesBtn: "Pokaż apteki dyżurne",
    locationListedStatus: "Posortowano według Twojej lokalizacji GPS.",
    locationFallbackStatus: "Brak sygnału GPS — pokazano wybrane lub domyślne miasto.",
    locationNotSortedTitle: "UWAGA: Lista nie jest posortowana według GPS",
    locationManualAreaStatus: "Lokalizacja GPS wyłączona lub miasto wybrano ręcznie. Włącz GPS, aby zobaczyć najbliższe otwarte apteki.",
    refreshGpsBtn: "Użyj mojego GPS",
    sortedByNearestBadge: "Od najbliższej do najdalszej",
    allDistrictsText: "WSZYSTKIE DZIELNICE",
    dutyPharmaciesHeading: "Apteki dyżurne (Otwarte 24/7)",
    dayYesterday: "Wczoraj",
    dayToday: "Dzisiaj",
    dayTomorrow: "Jutro",
    dutyPharmacyBadge: "APTEKA DYŻURNA",
    callBtn: "Zadzwoń",
    directionsBtn: "Trasa",
    shareBtn: "Udostępnij",
    addressDirectionTag: "PUNKT OR.",
    yourLocationPopup: "Twoja lokalizacja",
    seoTitleTemplate: (area: string) =>
      `Apteka dyżurna ${area} (Otwarta 24h dzisiaj) · Turcja Na Żywo`,
    seoDescTemplate: (area: string) =>
      `Aktualne całodobowe apteki dyżurne (Nöbetçi Eczane) w regionie ${area}, Turcja. Mapa GPS na żywo, numery telefonów i dojazd w Google Maps.`,
    seoKeywords:
      "apteka dyżurna turcja, otwarta apteka alanya antalya side bodrum, całodobowa apteka istambuł, zamienniki leków w turcji",
    multilingualSeoHeading: "Całodobowe apteki dyżurne i szpitale w Turcji (15 języków)",
    multilingualSeoSub:
      "Natychmiastowa lokalizacja GPS dla turystów z Polski we wszystkich 81 prowincjach Turcji.",
    faqHeading: "Często zadawane pytania (FAQ)",
    faqSubheading: "Wszystko o godzinach pracy aptek dyżurnych, lekach bez recepty i numerze alarmowym w Turcji.",
    faqs: [
      {
        category: "Godziny pracy",
        question: "W jakich godzinach działają apteki dyżurne w Turcji?",
        answer: "Apteki dyżurne (Nöbetçi Eczane) pracują nieprzerwanie od 19:00 wieczorem do 09:00 rano w dni powszednie oraz przez całą dobę (24h) w niedziele i święta.",
      },
      {
        category: "Recepty i leki",
        question: "Czy w Turcji można kupić leki bez recepty?",
        answer: "Leki przeciwbólowe (Parol, Nurofen), na przeziębienie i biegunkę są dostępne bez recepty. Antybiotyki wydawane są wyłącznie na receptę tureckiego lekarza.",
      },
      {
        category: "Numer alarmowy",
        question: "Jaki jest bezpłatny numer pogotowia w Turcji?",
        answer: "W nagłych przypadkach medycznych zadzwoń pod bezpłatny numer 112.",
      },
    ],
  },
  uk: {
    brandTop: "Чергова",
    brandSub: "Аптека TR",
    navDutyPharmacies: "Чергові аптеки",
    navLiveBadge: "НАЖИВО",
    navNearestHospital: "Найближча лікарня",
    navEmergencyBadge: "24/7 ШВИДКА",
    navDrugGuide: "Довідник ліків",
    navPricesBadge: "ЦІНИ",
    navHealthPortal: "Портал здоров'я",
    navToolsBadge: "СЕРВІСИ",
    navAllPharmacies: "Усі аптеки",
    navHealthInTurkey: "Медицина в Туреччині",
    navTokenData: "API та дані",
    navFirstAid: "Перша допомога 24/7",
    navSgkCalc: "Калькулятор SGK",
    navDrugInteraction: "Взаємодія ліків",
    navBloodDonation: "Донорство крові",
    navDrugRecall: "Відкликання ліків",
    navAirPollen: "Повітря та пилок",
    mobileBottomDuty: "Аптеки",
    mobileBottomHospital: "Лікарня",
    mobileBottomDrugs: "Ліки",
    mobileBottomTools: "Сервіси",
    mobileBottomAllMenu: "Меню",
    langBarTitle: "Мова:",
    heroTitlePrefix: "Знайти найближчу",
    heroTitleHighlight: "чергову аптеку",
    heroTitleSuffix: "зараз",
    mapExpand: "Збільшити карту",
    mapCollapse: "Згорнути",
    selectCityLabel: "1. Оберіть місто (провінцію):",
    selectDistrictLabel: "2. Оберіть район:",
    allDistrictsOption: "Усі райони",
    showDutyPharmaciesBtn: "Показати чергові аптеки",
    locationListedStatus: "Відсортовано за вашою геолокацією GPS.",
    locationFallbackStatus: "Доступ до GPS відсутній — показано обране або стандартне місто.",
    locationNotSortedTitle: "УВАГА: Список не відсортовано за GPS",
    locationManualAreaStatus: "Геолокація вимкнена або регіон обрано вручну. Увімкніть GPS, щоб знайти найближчі відкриті аптеки.",
    refreshGpsBtn: "Увімкнути GPS",
    sortedByNearestBadge: "Від найближчої до найдальшої",
    allDistrictsText: "УСІ РАЙОНИ",
    dutyPharmaciesHeading: "Чергові аптеки (Відкрито 24/7)",
    dayYesterday: "Вчора",
    dayToday: "Сьогодні",
    dayTomorrow: "Завтра",
    dutyPharmacyBadge: "ЧЕРГОВА АПТЕКА",
    callBtn: "Зателефонувати",
    directionsBtn: "Маршрут",
    shareBtn: "Поділитися",
    addressDirectionTag: "ОРІЄНТИР",
    yourLocationPopup: "Ваше розташування",
    seoTitleTemplate: (area: string) =>
      `Чергова аптека ${area} (Відкрито зараз 24/7) · Найближча аптека в Туреччині`,
    seoDescTemplate: (area: string) =>
      `Цілодобові чергові аптеки (Nöbetçi Eczane) у регіоні ${area}, Туреччина. Жива карта GPS, телефони та швидкий маршрут у Google Maps.`,
    seoKeywords:
      "чергова аптека туреччина, цілодобова аптека анталія кемер аланія, аптека стамбул 24/7, аналоги ліків в туреччині",
    multilingualSeoHeading: "Цілодобові чергові аптеки та лікарні в Туреччині (15 мов)",
    multilingualSeoSub:
      "Миттєвий пошук найближчих аптек та лікарень по GPS у всіх 81 провінціях Туреччини.",
    faqHeading: "Часті запитання (FAQ)",
    faqSubheading: "Усе про графік роботи чергових аптек, рецепти та невідкладну допомогу в Туреччині.",
    faqs: [
      {
        category: "Графік роботи",
        question: "Як працюють чергові аптеки в Туреччині?",
        answer: "Чергові аптеки (Nöbetçi Eczane) працюють без перерви з 19:00 вечора до 09:00 ранку в будні та цілодобово 24/7 у неділю та святкові дні.",
      },
      {
        category: "Рецепти",
        question: "Чи можна купити ліки без рецепта в Туреччині?",
        answer: "Знеболювальні (Parol, Nurofen), засоби від застуди та діареї продаються вільно. Антибіотики відпускаються виключно за рецептом турецького лікаря.",
      },
      {
        category: "Швидка допомога",
        question: "Який номер швидкої допомоги в Туреччині?",
        answer: "Безкоштовний єдиний номер швидкої медичної допомоги по всій Туреччині — 112.",
      },
    ],
  },
  ro: {
    brandTop: "Farmacie",
    brandSub: "de Gardă TR",
    navDutyPharmacies: "Farmacii de gardă",
    navLiveBadge: "LIVE",
    navNearestHospital: "Cel mai apropiat spital",
    navEmergencyBadge: "URGENȚE 24/7",
    navDrugGuide: "Ghid medicamente",
    navPricesBadge: "PREȚURI",
    navHealthPortal: "Portal Sănătate",
    navToolsBadge: "INSTRUMENTE",
    navAllPharmacies: "Toate farmaciile",
    navHealthInTurkey: "Sănătate în Turcia",
    navTokenData: "API & Date",
    navFirstAid: "Prim ajutor 24/7",
    navSgkCalc: "Calculator SGK",
    navDrugInteraction: "Interacțiuni medicamente",
    navBloodDonation: "Donare sânge",
    navDrugRecall: "Retrageri medicamente",
    navAirPollen: "Aer și polen",
    mobileBottomDuty: "Farmacii",
    mobileBottomHospital: "Spital",
    mobileBottomDrugs: "Medicamente",
    mobileBottomTools: "Unelte",
    mobileBottomAllMenu: "Meniu",
    langBarTitle: "Limbă:",
    heroTitlePrefix: "Găsește cea mai apropiată",
    heroTitleHighlight: "farmacie de gardă",
    heroTitleSuffix: "acum",
    mapExpand: "Mărește harta",
    mapCollapse: "Micșorează",
    selectCityLabel: "1. Alege orașul (provincia):",
    selectDistrictLabel: "2. Alege sectorul / zona:",
    allDistrictsOption: "Toate zonele",
    showDutyPharmaciesBtn: "Arată farmaciile de gardă",
    locationListedStatus: "Sortat după locația ta GPS.",
    locationFallbackStatus: "GPS indisponibil — se afișează zona selectată.",
    locationNotSortedTitle: "ATENȚIE: Lista nu este sortată după GPS",
    locationManualAreaStatus: "Accesul GPS este oprit sau orașul a fost ales manual. Activează GPS pentru cele mai apropiate farmacii.",
    refreshGpsBtn: "Folosește GPS-ul meu",
    sortedByNearestBadge: "Sortat de la cea mai apropiată la cea mai îndepărtată",
    allDistrictsText: "TOATE ZONELE",
    dutyPharmaciesHeading: "Farmacii de gardă (Deschise Non-Stop 24/7)",
    dayYesterday: "Ieri",
    dayToday: "Astăzi",
    dayTomorrow: "Mâine",
    dutyPharmacyBadge: "FARMACIE DE GARDĂ",
    callBtn: "Sună",
    directionsBtn: "Traseu",
    shareBtn: "Distribuie",
    addressDirectionTag: "REPER",
    yourLocationPopup: "Locația ta",
    seoTitleTemplate: (area: string) =>
      `Farmacie de gardă ${area} (Deschisă 24/7 Astăzi) · Turcia Live`,
    seoDescTemplate: (area: string) =>
      `Găsește farmacii de gardă non-stop (Nöbetçi Eczane) în ${area}, Turcia. Hartă GPS live, numere de telefon și indicații Google Maps.`,
    seoKeywords:
      "farmacie de garda turcia, farmacie non stop antalya alanya istanbul bodrum, echivalente medicamente turcia",
    multilingualSeoHeading: "Farmacii de gardă 24/7 și urgențe medicale în Turcia (15 limbi)",
    multilingualSeoSub:
      "Localizare GPS rapidă pentru turiștii români în toate cele 81 de provincii ale Turciei.",
    faqHeading: "Întrebări frecvente (FAQ)",
    faqSubheading: "Programul farmaciilor de gardă, medicamente fără rețetă și urgențe medicale în Turcia.",
    faqs: [
      {
        category: "Program",
        question: "Care este programul farmaciilor de gardă în Turcia?",
        answer: "Farmaciile de gardă (Nöbetçi Eczane) sunt deschise continuu de la ora 19:00 până la 09:00 dimineața în timpul săptămânii, iar duminica și de sărbători funcționează non-stop 24 de ore.",
      },
      {
        category: "Rețete",
        question: "Pot cumpăra medicamente fără rețetă?",
        answer: "Analgezicele (Parol, Nurofen) și medicamentele de răceală se vând fără rețetă. Antibioticele necesită obligatoriu rețetă de la un medic din Turcia.",
      },
      {
        category: "Urgențe",
        question: "Care este numărul gratuit de urgență în Turcia?",
        answer: "Pentru ambulanță și urgențe medicale apelați gratuit 112.",
      },
    ],
  },
  it: {
    brandTop: "Farmacia",
    brandSub: "di Turno TR",
    navDutyPharmacies: "Farmacie di turno",
    navLiveBadge: "LIVE",
    navNearestHospital: "Ospedale più vicino",
    navEmergencyBadge: "24/7 PRONTO SOCC.",
    navDrugGuide: "Guida ai farmaci",
    navPricesBadge: "PREZZI",
    navHealthPortal: "Portale Salute",
    navToolsBadge: "STRUMENTI",
    navAllPharmacies: "Tutte le farmacie",
    navHealthInTurkey: "Sanità in Turchia",
    navTokenData: "API e dati",
    navFirstAid: "Primo soccorso 24/7",
    navSgkCalc: "Calcolatore SGK",
    navDrugInteraction: "Interazioni farmaci",
    navBloodDonation: "Donazione sangue",
    navDrugRecall: "Ritiri farmaci",
    navAirPollen: "Aria e polline",
    mobileBottomDuty: "Di turno",
    mobileBottomHospital: "Ospedale",
    mobileBottomDrugs: "Farmaci",
    mobileBottomTools: "Strumenti",
    mobileBottomAllMenu: "Menu",
    langBarTitle: "Lingua:",
    heroTitlePrefix: "Trova la",
    heroTitleHighlight: "farmacia di turno",
    heroTitleSuffix: "più vicina",
    mapExpand: "Espandi mappa",
    mapCollapse: "Riduci",
    selectCityLabel: "1. Seleziona città (provincia):",
    selectDistrictLabel: "2. Seleziona distretto:",
    allDistrictsOption: "Tutti i distretti",
    showDutyPharmaciesBtn: "Mostra farmacie di turno",
    locationListedStatus: "Ordinate in base alla tua posizione GPS.",
    locationFallbackStatus: "GPS non disponibile — visualizzata la città selezionata.",
    locationNotSortedTitle: "ATTENZIONE: Non ordinato per posizione GPS",
    locationManualAreaStatus: "Accesso GPS disattivato o città scelta manualmente. Attiva il GPS per trovare le farmacie più vicine.",
    refreshGpsBtn: "Usa il mio GPS",
    sortedByNearestBadge: "Dalla più vicina alla più lontana",
    allDistrictsText: "TUTTI I DISTRETTI",
    dutyPharmaciesHeading: "Farmacie di turno (Aperte 24/7)",
    dayYesterday: "Ieri",
    dayToday: "Oggi",
    dayTomorrow: "Domani",
    dutyPharmacyBadge: "FARMACIA DI TURNO",
    callBtn: "Chiama",
    directionsBtn: "Indicazioni",
    shareBtn: "Condividi",
    addressDirectionTag: "RIFERIMENTO",
    yourLocationPopup: "La tua posizione",
    seoTitleTemplate: (area: string) =>
      `Farmacia di turno ${area} (Aperta ora 24h) · Turchia Live`,
    seoDescTemplate: (area: string) =>
      `Trova le farmacie di turno aperte 24/7 (Nöbetçi Eczane) a ${area}, Turchia. Mappa GPS in tempo reale, telefoni e indicazioni Google Maps.`,
    seoKeywords:
      "farmacia di turno turchia, farmacia aperta istanbul antalya cappadocia, equivalenti tachipirina turchia",
    multilingualSeoHeading: "Farmacie di turno 24/7 e pronto soccorso in Turchia (15 lingue)",
    multilingualSeoSub:
      "Localizzatore GPS istantaneo per viaggiatori italiani in tutte le 81 province della Turchia.",
    faqHeading: "Domande frequenti (FAQ)",
    faqSubheading: "Orari delle farmacie di turno, equivalenti dei farmaci e numero di emergenza in Turchia.",
    faqs: [
      {
        category: "Orari",
        question: "Quali sono gli orari delle farmacie di turno in Turchia?",
        answer: "Le farmacie di turno (Nöbetçi Eczane) restano aperte tutta la notte dalle 19:00 alle 09:00 del mattino successivo nei giorni feriali e 24 ore su 24 la domenica e nei festivi.",
      },
      {
        category: "Farmaci",
        question: "Qual è l'equivalente di Tachipirina o Moment in Turchia?",
        answer: "Per la Tachipirina chiedi «Parol 500mg» o «Minoset» senza ricetta. Per gli antibiotici è invece obbligatoria la ricetta di un medico turco.",
      },
      {
        category: "Emergenze",
        question: "Qual è il numero gratuito per le emergenze mediche in Turchia?",
        answer: "Chiama il 112 per l'ambulanza gratuita attiva 24 ore su 24.",
      },
    ],
  },
  es: {
    brandTop: "Farmacia",
    brandSub: "de Guardia TR",
    navDutyPharmacies: "Farmacias de guardia",
    navLiveBadge: "EN VIVO",
    navNearestHospital: "Hospital más cercano",
    navEmergencyBadge: "URGENCIAS 24H",
    navDrugGuide: "Guía de medicamentos",
    navPricesBadge: "PRECIOS",
    navHealthPortal: "Portal de Salud",
    navToolsBadge: "HERRAMIENTAS",
    navAllPharmacies: "Todas las farmacias",
    navHealthInTurkey: "Salud en Turquía",
    navTokenData: "API y datos",
    navFirstAid: "Primeros auxilios 24h",
    navSgkCalc: "Calculadora SGK",
    navDrugInteraction: "Interacciones médicas",
    navBloodDonation: "Donación de sangre",
    navDrugRecall: "Alertas de medicamentos",
    navAirPollen: "Aire y polen",
    mobileBottomDuty: "De guardia",
    mobileBottomHospital: "Hospital",
    mobileBottomDrugs: "Medicinas",
    mobileBottomTools: "Utilidades",
    mobileBottomAllMenu: "Menú",
    langBarTitle: "Idioma:",
    heroTitlePrefix: "Encuentra la",
    heroTitleHighlight: "farmacia de guardia",
    heroTitleSuffix: "más cercana",
    mapExpand: "Ampliar mapa",
    mapCollapse: "Reducir",
    selectCityLabel: "1. Elige ciudad (provincia):",
    selectDistrictLabel: "2. Elige distrito:",
    allDistrictsOption: "Todos los distritos",
    showDutyPharmaciesBtn: "Mostrar farmacias de guardia",
    locationListedStatus: "Ordenado según tu ubicación GPS.",
    locationFallbackStatus: "GPS no disponible — mostrando la ciudad seleccionada.",
    locationNotSortedTitle: "ATENCIÓN: No ordenado por tu GPS",
    locationManualAreaStatus: "El permiso de ubicación está desactivado o elegiste una ciudad manualmente. Activa el GPS para ver las farmacias más cercanas.",
    refreshGpsBtn: "Usar mi GPS",
    sortedByNearestBadge: "Ordenado de más cercana a más lejana",
    allDistrictsText: "TODOS LOS DISTRITOS",
    dutyPharmaciesHeading: "Farmacias de guardia (Abiertas 24h)",
    dayYesterday: "Ayer",
    dayToday: "Hoy",
    dayTomorrow: "Mañana",
    dutyPharmacyBadge: "FARMACIA DE GUARDIA",
    callBtn: "Llamar",
    directionsBtn: "Cómo llegar",
    shareBtn: "Compartir",
    addressDirectionTag: "REFERENCIA",
    yourLocationPopup: "Tu ubicación",
    seoTitleTemplate: (area: string) =>
      `Farmacia de guardia ${area} (Abierta 24 horas hoy) · Turquía`,
    seoDescTemplate: (area: string) =>
      `Encuentra farmacias de guardia abiertas 24 horas (Nöbetçi Eczane) en ${area}, Turquía. Mapa GPS en directo, teléfonos e indicaciones en Google Maps.`,
    seoKeywords:
      "farmacia de guardia turquia, farmacia abierta estambul capadocia antalya, equivalencias medicamentos turquia",
    multilingualSeoHeading: "Farmacias de guardia 24h y urgencias en Turquía (15 idiomas)",
    multilingualSeoSub:
      "Localizador GPS instantáneo para viajeros hispanohablantes en las 81 provincias de Turquía.",
    faqHeading: "Preguntas frecuentes (FAQ)",
    faqSubheading: "Horarios de farmacias de guardia, medicamentos sin receta y emergencias en Turquía.",
    faqs: [
      {
        category: "Horarios",
        question: "¿Qué horario tienen las farmacias de guardia en Turquía?",
        answer: "Las farmacias de guardia (Nöbetçi Eczane) abren de forma continua de 19:00 a 09:00 del día siguiente entre semana, y las 24 horas los domingos y festivos.",
      },
      {
        category: "Medicamentos",
        question: "¿Qué pedir como equivalente de Paracetamol o Ibuprofeno en Turquía?",
        answer: "Para Paracetamol pide «Parol 500mg» y para Ibuprofeno pide «Nurofen» sin receta. Los antibióticos requieren obligatoriamente receta de un médico turco.",
      },
      {
        category: "Emergencias",
        question: "¿Cuál es el teléfono gratuito de ambulancias en Turquía?",
        answer: "Marca el 112 para recibir atención médica de urgencia gratuita las 24 horas.",
      },
    ],
  },
  zh: {
    brandTop: "土耳其",
    brandSub: "24小时值班药店",
    navDutyPharmacies: "值班药店",
    navLiveBadge: "实时",
    navNearestHospital: "最近医院急诊",
    navEmergencyBadge: "24/7 急诊",
    navDrugGuide: "用药与价格指南",
    navPricesBadge: "参考价",
    navHealthPortal: "健康工具",
    navToolsBadge: "工具",
    navAllPharmacies: "全部药店",
    navHealthInTurkey: "土耳其就医指南",
    navTokenData: "数据来源",
    navFirstAid: "24/7 急救指南",
    navSgkCalc: "医保自付计算",
    navDrugInteraction: "药物相互作用",
    navBloodDonation: "红新月献血点",
    navDrugRecall: "药品召回公告",
    navAirPollen: "空气与花粉指数",
    mobileBottomDuty: "值班药店",
    mobileBottomHospital: "医院",
    mobileBottomDrugs: "用药指南",
    mobileBottomTools: "工具",
    mobileBottomAllMenu: "菜单",
    langBarTitle: "语言：",
    heroTitlePrefix: "查找附近",
    heroTitleHighlight: "24小时营业值班药店",
    heroTitleSuffix: "",
    mapExpand: "放大地图",
    mapCollapse: "缩小",
    selectCityLabel: "1. 选择城市（省份）：",
    selectDistrictLabel: "2. 选择区域：",
    allDistrictsOption: "全部区域",
    showDutyPharmaciesBtn: "显示值班药店",
    locationListedStatus: "已按您的 GPS 位置由近及远排序。",
    locationFallbackStatus: "未获取到 GPS 定位 — 当前显示默认或选定城市。",
    locationNotSortedTitle: "提示：当前未按您的 GPS 定位排序",
    locationManualAreaStatus: "未开启定位权限或已手动选择城市。请开启 GPS 以查看离您最近的夜间值班药店。",
    refreshGpsBtn: "使用我的 GPS",
    sortedByNearestBadge: "按距离从近到远排序",
    allDistrictsText: "全部区域",
    dutyPharmaciesHeading: "夜间与假日值班药店（24小时营业）",
    dayYesterday: "昨天",
    dayToday: "今天",
    dayTomorrow: "明天",
    dutyPharmacyBadge: "24小时值班药店",
    callBtn: "拨打电话",
    directionsBtn: "地图导航",
    shareBtn: "分享",
    addressDirectionTag: "地标指引",
    yourLocationPopup: "您的当前位置",
    seoTitleTemplate: (area: string) =>
      `${area} 24小时值班药店（今日营业）· 土耳其附近药店导航`,
    seoDescTemplate: (area: string) =>
      `实时查询土耳其 ${area} 今日夜间及假日24小时值班药店（Nöbetçi Eczane），提供GPS实时地图、电话与一键谷歌地图导航。`,
    seoKeywords:
      "土耳其24小时药店, 伊斯坦布尔值班药店, 安塔利亚卡帕多奇亚药店, 土耳其买药攻略, 土耳其泰诺布洛芬替代药",
    multilingualSeoHeading: "土耳其81省24小时值班药店与急诊指南（15种语言）",
    multilingualSeoSub:
      "为中国游客与在土华人提供实时GPS定位的24小时营业药店与常用药品对照指南。",
    faqHeading: "常见问题 (FAQ)",
    faqSubheading: "了解土耳其值班药店营业时间、非处方药对照及急救电话。",
    faqs: [
      {
        category: "营业时间",
        question: "土耳其值班药店（Nöbetçi Eczane）何时营业？",
        answer: "常规药店周一至周六 09:00–19:00 营业。晚上19:00至次日09:00，以及周日和法定节假日，由指定值班药店全天24小时不间断营业且不加收夜间费用。",
      },
      {
        category: "药品与处方",
        question: "在土耳其旅游不用处方可以买什么药？",
        answer: "退烧止痛药（如 Parol 对乙酰氨基酚、Nurofen 布洛芬）、感冒冲剂（Tylol Hot）和肠胃药可直接购买。抗生素在土耳其必须凭土耳其医生处方购买。",
      },
      {
        category: "紧急救援",
        question: "土耳其免费急救电话是多少？",
        answer: "发生紧急医疗状况请拨打土耳其全国免费急救电话 112。",
      },
    ],
  },
  ka: {
    brandTop: "მორიგე",
    brandSub: "აფთიაქი TR",
    navDutyPharmacies: "მორიგე აფთიაქები",
    navLiveBadge: "ლაივი",
    navNearestHospital: "უახლოესი საავადმყოფო",
    navEmergencyBadge: "24/7 სასწრაფო",
    navDrugGuide: "წამლების გზამკვლევი",
    navPricesBadge: "ფასები",
    navHealthPortal: "ჯანმრთელობის პორტალი",
    navToolsBadge: "ინსტრუმენტები",
    navAllPharmacies: "ყველა აფთიაქი",
    navHealthInTurkey: "ჯანდაცვა თურქეთში",
    navTokenData: "მონაცემები",
    navFirstAid: "პირველი დახმარება 24/7",
    navSgkCalc: "დაზღვევის კალკულატორი",
    navDrugInteraction: "წამლების შეთავსება",
    navBloodDonation: "სისხლის დონაცია",
    navDrugRecall: "წამლის ამოღება",
    navAirPollen: "ჰაერი და მტვერი",
    mobileBottomDuty: "აფთიაქი",
    mobileBottomHospital: "კლინიკა",
    mobileBottomDrugs: "წამლები",
    mobileBottomTools: "სერვისები",
    mobileBottomAllMenu: "მენიუ",
    langBarTitle: "ენა:",
    heroTitlePrefix: "იპოვეთ უახლოესი",
    heroTitleHighlight: "მორიგე აფთიაქი",
    heroTitleSuffix: "ახლა",
    mapExpand: "რუკის გაშლა",
    mapCollapse: "დაკეცვა",
    selectCityLabel: "1. აირჩიეთ ქალაქი (პროვინცია):",
    selectDistrictLabel: "2. აირჩიეთ უბანი/რაიონი:",
    allDistrictsOption: "ყველა რაიონი",
    showDutyPharmaciesBtn: "მორიგე აფთიაქების ნახვა",
    locationListedStatus: "დალაგებულია თქვენი GPS მდებარეობის მიხედვით.",
    locationFallbackStatus: "GPS მდებარეობა მიუწვდომელია — ნაჩვენებია არჩეული ქალაქი.",
    locationNotSortedTitle: "ყურადღება: სია არ არის დალაგებული GPS-ით",
    locationManualAreaStatus: "GPS წვდომა გამორთულია ან ქალაქი ხელითაა არჩეული. ჩართეთ GPS უახლოესი აფთიაქების სანახავად.",
    refreshGpsBtn: "ჩემი GPS-ის გამოყენება",
    sortedByNearestBadge: "უახლოესიდან შორს მყოფისკენ",
    allDistrictsText: "ყველა რაიონი",
    dutyPharmaciesHeading: "მორიგე აფთიაქები (ღიაა 24/7)",
    dayYesterday: "გუშინ",
    dayToday: "დღეს",
    dayTomorrow: "ხვალ",
    dutyPharmacyBadge: "მორიგე აფთიაქი",
    callBtn: "დარეკვა",
    directionsBtn: "მარშრუტი",
    shareBtn: "გაზიარება",
    addressDirectionTag: "მინიშნება",
    yourLocationPopup: "თქვენი მდებარეობა",
    seoTitleTemplate: (area: string) =>
      `მორიგე აფთიაქი ${area} (ღიაა 24/7 დღეს) · თურქეთი`,
    seoDescTemplate: (area: string) =>
      `თურქეთის ${area} რეგიონში დღეს ღია 24-საათიანი მორიგე აფთიაქები (Nöbetçi Eczane), ცოცხალი GPS რუკა, ტელეფონის ნომრები და Google Maps მარშრუტი.`,
    seoKeywords:
      "მორიგე აფთიაქი თურქეთი, 24 საათიანი აფთიაქი ტრაპიზონი სტამბოლი ანტალია, წამლები თურქეთში",
    multilingualSeoHeading: "24/7 მორიგე აფთიაქები და გადაუდებელი დახმარება თურქეთში (15 ენაზე)",
    multilingualSeoSub:
      "მყისიერი GPS ძიება ქართველი მოგზაურებისთვის თურქეთის ყველა 81 პროვინციაში.",
    faqHeading: "ხშირად დასმული კითხვები (FAQ)",
    faqSubheading: "მორიგე აფთიაქების სამუშაო საათები, წამლების ანალოგები და სასწრაფო დახმარება თურქეთში.",
    faqs: [
      {
        category: "სამუშაო საათები",
        question: "რომელ საათებში მუშაობენ მორიგე აფთიაქები თურქეთში?",
        answer: "მორიგე აფთიაქები (Nöbetçi Eczane) სამუშაო დღეებში ღიაა საღამოს 19:00-დან დილის 09:00-მდე, ხოლო კვირასა და უქმე დღეებში — უწყვეტად 24 საათის განმავლობაში.",
      },
      {
        category: "რეცეპტი და წამლები",
        question: "შეიძლება თუ არა ანტიბიოტიკის შეძენა ურეცეპტოდ თურქეთში?",
        answer: "არა. თურქეთში ანტიბიოტიკები გაიცემა მხოლოდ თურქი ექიმის რეცეპტით. ტკივილგამაყუჩებლები (Parol, Nurofen) და გაციების წამლები თავისუფლად იყიდება.",
      },
      {
        category: "სასწრაფო 112",
        question: "რა ნომერზე დავრეკოთ სასწრაფო სამედიცინო დახმარებისთვის?",
        answer: "უფასო სასწრაფო დახმარების ნომერი მთელ თურქეთში არის 112.",
      },
    ],
  },
};

// Synchronize Google Website Translator cookie + widget for full automatic translation of long-form pages/blogs
function syncGoogleTranslateEngine(targetLang: SupportedLang) {
  if (typeof window === "undefined" || typeof document === "undefined") return;

  try {
    const gtLang = targetLang === "zh" ? "zh-CN" : targetLang;
    const cookieValue = targetLang === "tr" ? "" : `/tr/${gtLang}`;
    const hostname = window.location.hostname;

    if (targetLang === "tr") {
      document.cookie = "googtrans=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;";
      document.cookie = `googtrans=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/; domain=${hostname};`;
      document.cookie = `googtrans=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/; domain=.${hostname};`;
    } else {
      document.cookie = `googtrans=${cookieValue}; path=/; SameSite=Lax`;
      document.cookie = `googtrans=${cookieValue}; path=/; domain=${hostname}; SameSite=Lax`;
    }

    if (!document.getElementById("google_translate_element_hidden")) {
      const holder = document.createElement("div");
      holder.id = "google_translate_element_hidden";
      holder.style.display = "none";
      document.body.appendChild(holder);
    }

    const win = window as unknown as Record<string, unknown>;
    if (!document.getElementById("google-translate-script")) {
      win.googleTranslateElementInit = () => {
        try {
          const g = (
            window as unknown as {
              google?: {
                translate?: {
                  TranslateElement?: new (opts: Record<string, unknown>, id: string) => unknown;
                };
              };
            }
          ).google;
          if (g?.translate?.TranslateElement) {
            new g.translate.TranslateElement(
              {
                pageLanguage: "tr",
                includedLanguages: "tr,en,ar,ru,de,fr,fa,nl,pl,uk,ro,it,es,zh-CN,ka",
                autoDisplay: false,
              },
              "google_translate_element_hidden"
            );
          }
        } catch {
          // ignore
        }
      };

      const script = document.createElement("script");
      script.id = "google-translate-script";
      script.src =
        "https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit";
      script.async = true;
      document.body.appendChild(script);
    }

    const triggerSelect = () => {
      const select = document.querySelector(".goog-te-combo") as HTMLSelectElement | null;
      if (select) {
        if (select.value !== gtLang) {
          select.value = gtLang;
          select.dispatchEvent(new Event("change"));
        }
        return true;
      }
      return false;
    };

    if (!triggerSelect()) {
      let attempts = 0;
      const timer = setInterval(() => {
        attempts++;
        if (triggerSelect() || attempts > 20) {
          clearInterval(timer);
        }
      }, 300);
    }
  } catch {
    // ignore
  }
}

export function updateMultilingualSEOMeta(lang: SupportedLang, areaText = "Türkiye 81 İl") {
  if (typeof document === "undefined") return;
  const dict = UI_DICTIONARY[lang] || UI_DICTIONARY.tr;
  const langMeta = SUPPORTED_LANGUAGES.find((l) => l.code === lang) || SUPPORTED_LANGUAGES[0];

  const cleanOrigin =
    window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1"
      ? "https://nobetcieczane.life"
      : window.location.origin;
  const cleanPathname = (window.location.pathname || "/").replace(/\/+$/, "") || "/";
  const canonicalUrl = `${cleanOrigin}${cleanPathname}`;

  const parsed = parseLocalizedAreaPath(cleanPathname, getLocalCities());
  const isLangHome = ALL_SEO_LANGS.some((l) => LANG_HOME_PATHS[l] === cleanPathname);
  const isHighIntent = Boolean(isHighIntentHomePath(cleanPathname));
  const isTylenolPage = cleanPathname === "/en/tylenol-in-turkey";
  const isGuideCluster = Boolean(isTouristGuidePath(cleanPathname)) && !isTylenolPage;

  // Always strip obsolete meta keywords
  document.querySelector('meta[name="keywords"]')?.remove();

  const canonicalEl = document.querySelector('link[rel="canonical"]');
  if (canonicalEl) canonicalEl.setAttribute("href", canonicalUrl);

  const setMeta = (selector: string, content: string) => {
    const el = document.querySelector(selector);
    if (el) el.setAttribute("content", content);
  };

  // On Turkish-only static tool/blog/legal routes, keep document lang tr and page-specific metadata
  if (!isLangHome && !isHighIntent && !isGuideCluster && !isTylenolPage && !parsed) {
    document.documentElement.lang = "tr";
    document.documentElement.dir = "ltr";
    document.querySelectorAll('link[rel="alternate"][hreflang]').forEach((el) => el.remove());
    return;
  }

  document.documentElement.lang = lang === "zh" ? "zh-CN" : lang;
  document.documentElement.dir = isRtlLang(lang) ? "rtl" : "ltr";

  // High-intent standalone pages (/en/pharmacy-near-me, /ar/saydaliya-munawaba, /en/tylenol-in-turkey)
  // keep SSR title/desc and self-only hreflang instead of expanding to the 15-language cluster
  if (isHighIntent || isTylenolPage) {
    const selfCode = lang === "zh" ? "zh-Hans" : lang;
    document.querySelectorAll('link[rel="alternate"][hreflang]').forEach((el) => {
      if (el.getAttribute("hreflang") !== selfCode) el.remove();
    });
    let selfEl = document.querySelector(
      `link[rel="alternate"][hreflang="${selfCode}"]`
    ) as HTMLLinkElement | null;
    if (!selfEl) {
      selfEl = document.createElement("link");
      selfEl.rel = "alternate";
      selfEl.hreflang = selfCode;
      document.head.appendChild(selfEl);
    }
    selfEl.href = canonicalUrl;
    return;
  }

  if (isLangHome || parsed) {
    const title = dict.seoTitleTemplate(areaText);
    const desc = dict.seoDescTemplate(areaText);
    document.title = title;
    setMeta('meta[name="title"]', title);
    setMeta('meta[name="description"]', desc);
    setMeta('meta[property="og:url"]', canonicalUrl);
    setMeta('meta[property="og:title"]', title);
    setMeta('meta[property="og:description"]', desc);
    setMeta('meta[property="og:locale"]', langMeta.locale);
    setMeta('meta[name="twitter:title"]', title);
    setMeta('meta[name="twitter:description"]', desc);
  }

  // Sync reciprocal hreflang cluster aligned with SSR & sitemap
  const desired = new Map<string, string>();
  const hasMultilingualAreaCluster =
    parsed &&
    (Boolean(parsed.landmark) ||
      (parsed.district
        ? TOURIST_DISTRICTS.some(
            (d) => d.citySlug === parsed.city.slug && d.districtSlug === parsed.district!.slug
          )
        : Boolean(TOURIST_CITY_NAMES[parsed.city.slug])));

  if (parsed && !hasMultilingualAreaCluster) {
    if (lang === "tr") {
      desired.set("tr", canonicalUrl);
      desired.set("tr-TR", canonicalUrl);
      desired.set("x-default", canonicalUrl);
    }
  } else {
    for (const target of ALL_SEO_LANGS) {
      const hreflangCode = target === "zh" ? "zh-Hans" : target;
      let targetPath: string | null = null;
      if (isLangHome) {
        targetPath = LANG_HOME_PATHS[target];
      } else if (isGuideCluster) {
        targetPath = TOURIST_GUIDE_PATHS[target];
      } else if (parsed) {
        targetPath = parsed.landmark
          ? buildLandmarkPath(target, parsed.landmark.slug)
          : buildLocalizedAreaPath(target, parsed.city.slug, parsed.district?.slug);
      }
      if (targetPath) {
        desired.set(hreflangCode, `${cleanOrigin}${targetPath}`);
      }
    }
    const trUrl = desired.get("tr");
    const enUrl = desired.get("en");
    if (trUrl) {
      desired.set("tr-TR", trUrl);
      desired.set("x-default", isGuideCluster ? enUrl || trUrl : trUrl);
    }
  }

  document.querySelectorAll('link[rel="alternate"][hreflang]').forEach((el) => {
    const code = el.getAttribute("hreflang") || "";
    if (!desired.has(code)) el.remove();
  });

  desired.forEach((href, hreflangCode) => {
    let linkEl = document.querySelector(
      `link[rel="alternate"][hreflang="${hreflangCode}"]`
    ) as HTMLLinkElement | null;
    if (!linkEl) {
      linkEl = document.createElement("link");
      linkEl.rel = "alternate";
      linkEl.hreflang = hreflangCode;
      document.head.appendChild(linkEl);
    }
    linkEl.href = href;
  });
}

interface LanguageContextValue {
  lang: SupportedLang;
  setLang: (newLang: SupportedLang) => void;
  t: UITranslations;
}

const LanguageContext = createContext<LanguageContextValue>({
  lang: "tr",
  setLang: () => {},
  t: UI_DICTIONARY.tr,
});

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<SupportedLang>(() => detectInitialLanguage());

  const setLang = (newLang: SupportedLang) => {
    setLangState(newLang);
    try {
      localStorage.setItem(STORAGE_KEY, newLang);
      const currentPath = window.location.pathname.replace(/\/+$/, "") || "/";
      let targetPath: string | null = null;

      const isCurrentHomeLike =
        ALL_SEO_LANGS.some((l) => LANG_HOME_PATHS[l] === currentPath) ||
        Boolean(isHighIntentHomePath(currentPath));

      if (isCurrentHomeLike) {
        targetPath = LANG_HOME_PATHS[newLang];
      } else if (isTouristGuidePath(currentPath)) {
        targetPath = TOURIST_GUIDE_PATHS[newLang];
      } else {
        const parsed = parseLocalizedAreaPath(currentPath, getLocalCities());
        if (parsed) {
          targetPath = parsed.landmark
            ? buildLandmarkPath(newLang, parsed.landmark.slug)
            : buildLocalizedAreaPath(newLang, parsed.city.slug, parsed.district?.slug);
        }
      }

      if (targetPath && targetPath !== currentPath) {
        window.history.pushState(null, "", targetPath);
        window.dispatchEvent(new PopStateEvent("popstate"));
      } else {
        const url = new URL(window.location.href);
        url.searchParams.delete("lang");
        window.history.replaceState({}, "", url.toString());
      }
    } catch {
      // ignore
    }
    updateMultilingualSEOMeta(newLang);
  };

  useEffect(() => {
    const syncFromPath = () => {
      const pathLang =
        detectLangFromPathname(window.location.pathname) ||
        isTouristGuidePath(window.location.pathname);
      if (pathLang && pathLang !== lang) {
        setLangState(pathLang);
      }
    };
    window.addEventListener("popstate", syncFromPath);
    return () => window.removeEventListener("popstate", syncFromPath);
  }, [lang]);

  useEffect(() => {
    updateMultilingualSEOMeta(lang);
  }, [lang]);

  return (
    <LanguageContext.Provider value={{ lang, setLang, t: UI_DICTIONARY[lang] || UI_DICTIONARY.tr }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}
