import { useEffect, useMemo, useState } from "react";
import { Link } from "wouter";
import {
  AlertTriangle,
  ArrowRight,
  Clock3,
  Globe2,
  MapPin,
  PhoneCall,
  Pill,
  Search,
  ShieldCheck,
} from "lucide-react";
import {
  LANG_HOME_PATHS,
  TOURIST_CITY_NAMES,
  TOURIST_DISTRICTS,
  TOURIST_LANDMARKS,
  TURKEY_MEDICINE_EQUIVALENTS,
  buildLandmarkPath,
  buildLocalizedAreaPath,
  getLocalizedCityName,
  isTouristGuidePath,
  type SeoLang,
} from "@shared/internationalSeo";
import { ProminentLanguageBar } from "@/components/SiteLayout";
import { ShowPharmacistBanner } from "@/components/ShowPharmacistCard";
import { useLanguage } from "@/lib/i18n";

const GUIDE_COPY: Record<
  SeoLang,
  {
    badge: string;
    title: string;
    subtitle: string;
    searchPlaceholder: string;
    allCat: string;
    catLabels: Record<string, string>;
    otcLabel: string;
    rxLabel: string;
    intlBrandsLabel: string;
    trEquivLabel: string;
    tipsTitle: string;
    tips: Array<{ title: string; body: string }>;
    destinationsTitle: string;
    destinationsSub: string;
    openMapBtn: string;
    disclaimer: string;
  }
> = {
  tr: {
    badge: "ULUSLARARASI TURİST & ZİYARETÇİ SAĞLIK REHBERİ",
    title: "Türkiye Eczane ve Yabancı İlaç Muadilleri Rehberi",
    subtitle:
      "Türkiye'yi ziyaret eden yabancı misafirler için Advil, Tylenol, Panadol, Voltaren, Bepanthen, Zyrtec ve Imodium gibi yaygın ilaçların Türkiye'deki karşılıkları ve eczane kuralları.",
    searchPlaceholder: "İlaç veya etken madde ara (örn. Advil, Ibuprofen, Panadol, Voltaren)...",
    allCat: "Tümü",
    catLabels: {
      pain: "Ağrı & Ateş",
      cold: "Soğuk Algınlığı",
      stomach: "Mide & İshal",
      allergy: "Alerji",
      firstaid: "Yanık & Kas",
      prescription: "Reçete Kuralları",
    },
    otcLabel: "Eczanede Reçetesiz",
    rxLabel: "Sadece Doktor Reçetesi",
    intlBrandsLabel: "Uluslararası İsimler",
    trEquivLabel: "Türkiye'deki Muadilleri",
    tipsTitle: "Türkiye'de Eczane Kullanımı Hakkında Bilmeniz Gerekenler",
    tips: [
      {
        title: "Kırmızı 'E' Tabelası ve Çalışma Saatleri",
        body: "Normal eczaneler Pazartesi–Cumartesi 09:00–19:00 arası açıktır. Akşam 19:00 sonrası ve Pazar günleri Nöbetçi Eczaneler 24 saat kesintisiz hizmet verir.",
      },
      {
        title: "Antibiyotikler Kesinlikle Reçetelidir",
        body: "Sağlık Bakanlığı düzenlemesi gereği Türkiye'de antibiyotikler reçetesiz satılmaz. En yakın hastane acil servisinden e-reçete alınmalıdır.",
      },
      {
        title: "Acil Ambulans (112) ve Fatura",
        body: "Türkiye'de 112 Acil Ambulans ücretsizdir. Seyahat sağlık sigortanız için eczaneden kaşeli fatura ve reçete kopyası isteyebilirsiniz.",
      },
    ],
    destinationsTitle: "Popüler Turizm Bölgeleri 7/24 Nöbetçi Eczaneler",
    destinationsSub: "Doğrudan ilgili şehir veya tatil beldesinin canlı nöbetçi eczane listesine gidin.",
    openMapBtn: "Canlı Nöbetçi Eczane Haritasını Aç",
    disclaimer:
      "Bu rehber bilgilendirme amaçlıdır. İlaç kullanmadan önce mutlaka eczacıya veya doktora danışın.",
  },
  en: {
    badge: "TURKEY TOURIST PHARMACY GUIDE · 2026",
    title: "Turkey Pharmacy Guide & International Medicine Equivalents",
    subtitle:
      "Need medicine while traveling in Istanbul, Antalya, Alanya, Bodrum, or Izmir? Find exact Turkish pharmacy (Eczane) brand equivalents for Advil, Tylenol, Panadol, Imodium, Zyrtec & Voltaren.",
    searchPlaceholder: "Search medicine or brand (e.g. Advil, Ibuprofen, Tylenol, Voltaren, Imodium)...",
    allCat: "All",
    catLabels: {
      pain: "Pain & Fever",
      cold: "Cold & Flu",
      stomach: "Stomach & Travel",
      allergy: "Allergy",
      firstaid: "Sunburn & Muscle",
      prescription: "Prescription Rules",
    },
    otcLabel: "Over-the-Counter (OTC)",
    rxLabel: "Turkish Prescription Required",
    intlBrandsLabel: "International Brands",
    trEquivLabel: "Ask for in Turkey (Eczane)",
    tipsTitle: "Essential Tips for Visiting a Pharmacy (Eczane) in Turkey",
    tips: [
      {
        title: "Look for the Red 'E' Sign & Nöbetçi Eczane",
        body: "Regular Turkish pharmacies open Mon–Sat 09:00–19:00. After 19:00 and on Sundays/holidays, designated 24/7 duty pharmacies (Nöbetçi Eczane) stay open all night with no night surcharge.",
      },
      {
        title: "Antibiotics Strictly Require a Prescription",
        body: "By Turkish Ministry of Health law, pharmacies cannot sell antibiotics without a Turkish doctor's prescription. Visit a nearby hospital emergency room (Acil Servis) if needed.",
      },
      {
        title: "Free 112 Ambulance & Travel Insurance Receipts",
        body: "Dial 112 for free emergency ambulance nationwide. Ask the pharmacist for a stamped receipt (Fatura) if you plan to claim reimbursement from travel insurance.",
      },
    ],
    destinationsTitle: "Find 24/7 Open Pharmacies in Top Turkish Destinations",
    destinationsSub: "Live verified on-duty pharmacy lists with phone numbers and Google Maps directions.",
    openMapBtn: "Open Live 24/7 Pharmacy Map",
    disclaimer:
      "Informational guide only. Always verify dosage, allergies, and contraindications with a licensed pharmacist or doctor.",
  },
  de: {
    badge: "TÜRKEI APOTHEKEN-RATGEBER FÜR URLAUBER · 2026",
    title: "Apotheke in der Türkei (Eczane) & Medikamenten-Äquivalente",
    subtitle:
      "Urlaub in Antalya, Alanya, Side, Kemer, Bodrum oder Istanbul? Finden Sie sofort die passenden türkischen Alternativen zu Ibuprofen, Paracetamol, Voltaren, Bepanthen, Perenterol & ACC.",
    searchPlaceholder: "Medikament suchen (z. B. Ibuprofen, Voltaren, Bepanthen, Perenterol, ACC)...",
    allCat: "Alle",
    catLabels: {
      pain: "Schmerz & Fieber",
      cold: "Erkältung",
      stomach: "Magen & Durchfall",
      allergy: "Allergie",
      firstaid: "Sonnenbrand & Gel",
      prescription: "Rezeptpflicht",
    },
    otcLabel: "Rezeptfrei erhältlich",
    rxLabel: "Streng Rezeptpflichtig",
    intlBrandsLabel: "Deutsche / Int. Marken",
    trEquivLabel: "Türkische Apotheken-Marken",
    tipsTitle: "Wichtige Tipps für Apotheken (Eczane) in der Türkei",
    tips: [
      {
        title: "Rotes 'E'-Schild & 24h Notdienst (Nöbetçi Eczane)",
        body: "Reguläre Öffnungszeiten: Mo–Sa 09:00–19:00 Uhr. Nachts (19:00–09:00) sowie sonn- und feiertags übernehmen Notdienst-Apotheken (Nöbetçi Eczane) ohne Nachtzuschlag.",
      },
      {
        title: "Antibiotika nur mit türkischem Arztrezept",
        body: "Antibiotika werden in türkischen Apotheken gesetzlich nicht ohne ärztliches Rezept abgegeben. Bei Bedarf zuerst einen Hotelarzt oder eine Klinik (Acil Servis) aufsuchen.",
      },
      {
        title: "Notruf 112 & Quittung für Reiseversicherung",
        body: "Der Rettungsdienst 112 ist kostenlos. Verlangen Sie für Ihre Auslandskrankenversicherung eine abgestempelte Quittung (Fatura) in der Apotheke.",
      },
    ],
    destinationsTitle: "24h Notdienst-Apotheken in beliebten Urlaubsregionen",
    destinationsSub: "Direkt zur tagesaktuellen Liste geöffneter Notdienst-Apotheken mit Routenplaner.",
    openMapBtn: "Live-Karte der Notdienst-Apotheken öffnen",
    disclaimer:
      "Nur zur allgemeinen Information. Lassen Sie sich vor der Einnahme immer von einem Apotheker oder Arzt beraten.",
  },
  ru: {
    badge: "ГИД ПО АПТЕКАМ ТУРЦИИ ДЛЯ ТУРИСТОВ · 2026",
    title: "Аптеки в Турции (Eczane) и аналоги популярных лекарств",
    subtitle:
      "Отдыхаете в Анталье, Аланье, Кемере, Сиде, Белеке, Бодруме или Стамбуле? Узнайте точные турецкие аналоги Нурофена, Парацетамола, ТераФлю, Энтерола, Вольтарена и Бепантена.",
    searchPlaceholder: "Поиск лекарства (напр. Ибупрофен, Нурофен, ТераФлю, Энтерол, Вольтарен)...",
    allCat: "Все",
    catLabels: {
      pain: "Боль и жар",
      cold: "Простуда",
      stomach: "Желудок и диарея",
      allergy: "Аллергия",
      firstaid: "Ожоги и травмы",
      prescription: "Рецепты",
    },
    otcLabel: "Без рецепта",
    rxLabel: "Строго по рецепту врача",
    intlBrandsLabel: "Привычные названия",
    trEquivLabel: "Аналоги в аптеках Турции",
    tipsTitle: "Важно знать об аптеках (Eczane) в Турции",
    tips: [
      {
        title: "Красная вывеска «E» и дежурные аптеки 24/7",
        body: "Обычные аптеки работают Пн–Сб с 09:00 до 19:00. Ночью (19:00–09:00), по воскресеньям и праздникам работают дежурные аптеки Nöbetçi Eczane без ночных наценок.",
      },
      {
        title: "Антибиотики — строго по рецепту турецкого врача",
        body: "По закону Минздрава Турции антибиотики без рецепта (e-Reçete) не продаются. При необходимости обратитесь к врачу по страховке или в Acil Servis.",
      },
      {
        title: "Скорая помощь 112 и чек для страховки",
        body: "Номер бесплатной скорой помощи — 112. Попросите в аптеке чек с печатью (Fatura) для возмещения по туристической страховке.",
      },
    ],
    destinationsTitle: "Круглосуточные дежурные аптеки на курортах Турции",
    destinationsSub: "Актуальные списки открытых сегодня дежурных аптек с телефонами и маршрутом.",
    openMapBtn: "Открыть живую карту дежурных аптек",
    disclaimer:
      "Информация носит справочный характер. Перед применением препаратов проконсультируйтесь с врачом или фармацевтом.",
  },
  ar: {
    badge: "دليل الصيدليات للسياح والمقيمين في تركيا · 2026",
    title: "دليل الصيدليات في تركيا (Eczane) وبدائل الأدوية العالمية",
    subtitle:
      "تزور إسطنبول، أنطاليا، بورصة، طرابزون، صبنجة أو يلوا؟ تعرف فوراً على بدائل البنادول، البروفين، الفولتارين، الزيرتك، الإيموديوم وقوانين صرف الأدوية في الصيدليات التركية.",
    searchPlaceholder: "ابحث عن دواء أو مادة فعالة (مثل: Panadol، بنادول، Advil، بروفين، Voltaren)...",
    allCat: "الكل",
    catLabels: {
      pain: "المسكنات والحرارة",
      cold: "البرد والإنفلونزا",
      stomach: "المعدة والإسهال",
      allergy: "الحساسية",
      firstaid: "الحروق والعضلات",
      prescription: "قوانين الوصفات",
    },
    otcLabel: "متوفر بدون وصفة",
    rxLabel: "يتطلب وصفة طبيب تركي",
    intlBrandsLabel: "الأسماء الشائعة",
    trEquivLabel: "البديل في صيدليات تركيا",
    tipsTitle: "معلومات أساسية عن الصيدليات (Eczane) في تركيا",
    tips: [
      {
        title: "علامة (E) الحمراء والصيدليات المناوبة 24 ساعة",
        body: "تعمل الصيدليات العادية من الإثنين إلى السبت (09:00 – 19:00). بعد الساعة 19:00 وأيام الأحد والعطلات تعمل الصيدليات المناوبة (Nöbetçi Eczane) دون أي رسوم إضافية.",
      },
      {
        title: "المضادات الحيوية ممنوعة بدون وصفة طبية",
        body: "وفقاً لقانون وزارة الصحة التركية لا تُصرف المضادات الحيوية نهائياً بدون وصفة طبيب داخل تركيا. يرجى مراجعة أقرب طوارئ (Acil Servis) عند الحاجة.",
      },
      {
        title: "الإسعاف المجاني 112 وفاتورة التأمين",
        body: "رقم الإسعاف الطارئ المجاني في تركيا هو 112. يمكنك طلب فاتورة مختومة (Fatura) من الصيدلية لتقديمها لتأمين السفر.",
      },
    ],
    destinationsTitle: "أقرب صيدلية مناوبة 24 ساعة في أهم المدن التركية",
    destinationsSub: "قوائم محدثة يومياً مع أرقام الهواتف والاتجاهات عبر خرائط جوجل.",
    openMapBtn: "فتح خريطة الصيدليات المناوبة المباشرة",
    disclaimer:
      "هذا الدليل للتوعية فقط. يُرجى دائماً استشارة الصيدلي أو الطبيب قبل تناول أي دواء.",
  },
};

export default function TouristMedicineGuide() {
  const { lang, setLang } = useLanguage();
  const [query, setQuery] = useState("");
  const [selectedCat, setSelectedCat] = useState<string>("all");

  // Sync language with guide URL path when landing directly on /en/..., /de/..., /ru/..., /ar/...
  useEffect(() => {
    const pathLang = isTouristGuidePath(window.location.pathname);
    if (pathLang && pathLang !== lang) {
      setLang(pathLang);
    }
  }, []);

  const copy = GUIDE_COPY[lang] || GUIDE_COPY.en;
  const isRtl = lang === "ar";

  const isTylenolLanding =
    typeof window !== "undefined" &&
    window.location.pathname.replace(/\/+$/, "") === "/en/tylenol-in-turkey";

  useEffect(() => {
    document.title = isTylenolLanding
      ? "Tylenol in Turkey: What to Ask For (Parol & Minoset) | Nöbetçi Eczanem"
      : `${copy.title} | Nöbetçi Eczanem`;
    const descEl = document.querySelector('meta[name="description"]');
    if (descEl) {
      descEl.setAttribute(
        "content",
        isTylenolLanding
          ? "Looking for Tylenol in Turkey? Ask any Turkish pharmacy (Eczane) for Parol 500mg or Minoset (Paracetamol / Acetaminophen) over-the-counter without prescription."
          : copy.subtitle
      );
    }
  }, [copy, isTylenolLanding]);

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    return TURKEY_MEDICINE_EQUIVALENTS.filter((item) => {
      if (selectedCat !== "all" && item.category !== selectedCat) return false;
      if (!q) return true;
      const hay = [
        item.activeIngredient,
        item.internationalNames,
        item.turkishEquivalents.join(" "),
        item.notes[lang],
      ]
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });
  }, [query, selectedCat, lang]);

  const featuredCities = ["istanbul", "antalya", "mugla", "izmir", "bursa", "trabzon", "yalova", "sanliurfa", "aydin", "ankara", "nevsehir"];
  const featuredDistricts = TOURIST_DISTRICTS.filter((d) =>
    [
      "alanya",
      "kemer",
      "manavgat",
      "serik",
      "bodrum",
      "marmaris",
      "fethiye",
      "fatih",
      "beyoglu",
      "sisli",
      "kusadasi",
      "cesme",
      "osmangazi",
      "nilufer",
      "ortahisar",
      "sapanca",
    ].includes(d.districtSlug)
  );

  return (
    <main dir={isRtl ? "rtl" : "ltr"} className="min-h-screen bg-slate-50 pb-16">
      {/* Hero Header */}
      <section className="bg-gradient-to-br from-red-700 via-red-600 to-rose-700 text-white py-8 sm:py-12">
        <div className="container max-w-6xl mx-auto px-4 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider bg-white/15 px-3 py-1 rounded-md border border-white/25">
              <Globe2 size={14} /> {copy.badge}
            </span>
            <div dir="ltr">
              <ProminentLanguageBar />
            </div>
          </div>

          <h1 className="text-2xl sm:text-4xl font-black leading-tight max-w-4xl">
            {copy.title}
          </h1>
          <p className="text-sm sm:text-base text-red-50/95 max-w-3xl leading-relaxed">
            {copy.subtitle}
          </p>

          <div className="flex flex-wrap gap-3 pt-1">
            <Link
              href={LANG_HOME_PATHS[lang]}
              className="inline-flex items-center gap-2 bg-white text-red-700 hover:bg-red-50 font-extrabold text-sm px-5 py-2.5 rounded-xl shadow-md transition-all"
            >
              <MapPin size={16} />
              <span>{copy.openMapBtn}</span>
              <ArrowRight size={15} />
            </Link>
            <a
              href="tel:112"
              className="inline-flex items-center gap-2 bg-red-900/50 hover:bg-red-900/70 text-white font-bold text-sm px-4 py-2.5 rounded-xl border border-white/25 transition-all"
            >
              <PhoneCall size={15} />
              <span>112 Emergency</span>
            </a>
          </div>
        </div>
      </section>

      {/* Search + Category Filter + Equivalents Grid */}
      <section className="container max-w-6xl mx-auto px-4 -mt-5">
        <div className="bg-white rounded-2xl shadow-lg border border-slate-200 p-4 sm:p-6 space-y-4">
          <div className="relative">
            <Search
              size={18}
              className={`absolute top-1/2 -translate-y-1/2 text-slate-400 ${
                isRtl ? "right-3.5" : "left-3.5"
              }`}
            />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={copy.searchPlaceholder}
              className={`w-full py-3 rounded-xl border border-slate-300 bg-slate-50 focus:bg-white focus:border-red-500 focus:outline-none text-sm font-medium text-slate-900 ${
                isRtl ? "pr-11 pl-4" : "pl-11 pr-4"
              }`}
            />
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setSelectedCat("all")}
              className={`px-3 py-1.5 rounded-lg text-xs font-extrabold border transition-all cursor-pointer ${
                selectedCat === "all"
                  ? "bg-red-600 text-white border-red-600"
                  : "bg-slate-100 text-slate-700 border-slate-200 hover:border-red-300"
              }`}
            >
              {copy.allCat} ({TURKEY_MEDICINE_EQUIVALENTS.length})
            </button>
            {Object.entries(copy.catLabels).map(([catKey, label]) => (
              <button
                key={catKey}
                type="button"
                onClick={() => setSelectedCat(catKey)}
                className={`px-3 py-1.5 rounded-lg text-xs font-extrabold border transition-all cursor-pointer ${
                  selectedCat === catKey
                    ? "bg-red-600 text-white border-red-600"
                    : "bg-slate-100 text-slate-700 border-slate-200 hover:border-red-300"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Tylenol in Turkey Direct Answer Callout */}
        {isTylenolLanding && (
          <div className="mt-5 rounded-2xl border-2 border-emerald-500 bg-emerald-50 p-5 shadow-md">
            <p className="text-xs font-black uppercase tracking-wider text-emerald-800">
              QUICK ANSWER · TYLENOL IN TURKEY
            </p>
            <h2 className="text-xl sm:text-2xl font-black text-emerald-950 mt-1">
              Ask any Turkish Pharmacy (Eczane) for: Parol 500mg or Minoset
            </h2>
            <p className="text-sm font-medium text-emerald-900 mt-2 leading-relaxed">
              The exact active ingredient in Tylenol (Acetaminophen / Paracetamol 500mg) is sold
              over-the-counter without a prescription at every pharmacy in Turkey under the brand
              names <strong>Parol</strong>, <strong>Minoset</strong>, or{" "}
              <strong>Calpol</strong> (syrup for children).
            </p>
          </div>
        )}

        {/* Interactive 5-Language Show Pharmacist Card */}
        <div className="mt-5">
          <ShowPharmacistBanner />
        </div>

        {/* Medicine Equivalent Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-6">
          {filteredItems.map((item) => (
            <article
              key={item.id}
              className={`bg-white rounded-2xl border p-5 shadow-xs space-y-3 ${
                item.prescriptionRequired
                  ? "border-amber-300 bg-amber-50/30"
                  : "border-slate-200"
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2">
                  <span className="p-2 rounded-lg bg-red-50 text-red-600">
                    <Pill size={18} />
                  </span>
                  <h2 className="text-base font-black text-slate-900">
                    {item.activeIngredient}
                  </h2>
                </div>
                <span
                  className={`shrink-0 text-[11px] font-black px-2.5 py-1 rounded-md border ${
                    item.prescriptionRequired
                      ? "bg-amber-100 text-amber-900 border-amber-300"
                      : "bg-emerald-50 text-emerald-800 border-emerald-200"
                  }`}
                >
                  {item.prescriptionRequired ? copy.rxLabel : copy.otcLabel}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div className="bg-slate-50 rounded-xl p-3 border border-slate-200/80">
                  <p className="text-[10px] font-black uppercase tracking-wider text-slate-500 mb-1">
                    {copy.intlBrandsLabel}
                  </p>
                  <p className="text-xs font-semibold text-slate-700 leading-relaxed">
                    {item.internationalNames}
                  </p>
                </div>
                <div className="bg-red-50/70 rounded-xl p-3 border border-red-200/80">
                  <p className="text-[10px] font-black uppercase tracking-wider text-red-700 mb-1">
                    {copy.trEquivLabel}
                  </p>
                  <p className="text-xs font-extrabold text-red-900 leading-relaxed">
                    {item.turkishEquivalents.join(" · ")}
                  </p>
                </div>
              </div>

              <p className="text-xs text-slate-600 leading-relaxed pt-1">
                {item.notes[lang]}
              </p>
            </article>
          ))}
        </div>

        {/* Practical Turkey Pharmacy Tips */}
        <section className="mt-10 bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-xs">
          <h2 className="text-lg sm:text-xl font-black text-slate-900 mb-5 flex items-center gap-2">
            <ShieldCheck size={22} className="text-red-600" />
            <span>{copy.tipsTitle}</span>
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {copy.tips.map((tip, idx) => (
              <div
                key={idx}
                className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2"
              >
                <div className="flex items-center gap-2 text-red-700 font-black text-sm">
                  {idx === 0 ? <Clock3 size={16} /> : idx === 1 ? <AlertTriangle size={16} /> : <PhoneCall size={16} />}
                  <h3>{tip.title}</h3>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">{tip.body}</p>
              </div>
            ))}
          </div>
          <p className="mt-5 text-[11px] text-slate-500 border-t border-slate-100 pt-3">
            {copy.disclaimer}
          </p>
        </section>

        {/* Direct Multilingual City & Resort On-Duty Pharmacy Links */}
        <section className="mt-8 bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-xs space-y-5">
          <div>
            <h2 className="text-lg sm:text-xl font-black text-slate-900">
              {copy.destinationsTitle}
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 mt-1">{copy.destinationsSub}</p>
          </div>

          <div className="flex flex-wrap gap-2">
            {featuredCities.map((slug) => {
              const name = getLocalizedCityName(lang, slug, TOURIST_CITY_NAMES[slug]?.en || slug);
              return (
                <Link
                  key={slug}
                  href={buildLocalizedAreaPath(lang, slug)}
                  className="px-3.5 py-2 rounded-xl bg-red-50 hover:bg-red-600 hover:text-white text-red-800 border border-red-200 text-xs font-extrabold transition-all"
                >
                  {name}
                </Link>
              );
            })}
          </div>

          <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100">
            {featuredDistricts.map((d) => {
              const cName = getLocalizedCityName(lang, d.citySlug, d.citySlug);
              const dName = lang === "tr" ? d.districtTr : d.labels[lang];
              return (
                <Link
                  key={`${d.citySlug}-${d.districtSlug}`}
                  href={buildLocalizedAreaPath(lang, d.citySlug, d.districtSlug)}
                  className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-red-50 hover:text-red-700 hover:border-red-300 text-slate-700 border border-slate-200 text-xs font-bold transition-all"
                >
                  {dName} ({cName})
                </Link>
              );
            })}
          </div>

          <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100">
            {TOURIST_LANDMARKS.map((lm) => (
              <Link
                key={lm.slug}
                href={buildLandmarkPath(lang, lm.slug)}
                className="px-3 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-600 hover:text-white text-amber-900 border border-amber-200 text-xs font-bold transition-all"
              >
                {lm.labels[lang] || lm.labels.en}
              </Link>
            ))}
          </div>
        </section>
      </section>
    </main>
  );
}
