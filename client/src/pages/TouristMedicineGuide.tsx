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
import { InContentAd } from "@/components/SiteLayout";
import { trackSiteSearch } from "@/lib/analyticsTracker";
import {
  LANG_HOME_PATHS,
  TOURIST_CITY_NAMES,
  TOURIST_DISTRICTS,
  TOURIST_LANDMARKS,
  TURKEY_MEDICINE_EQUIVALENTS,
  buildLandmarkPath,
  buildLocalizedAreaPath,
  getLocalizedCityName,
  isRtlLang,
  isTouristGuidePath,
  type SeoLang,
} from "@shared/internationalSeo";
import { ProminentLanguageBar } from "@/components/SiteLayout";
import { ShowPharmacistBanner } from "@/components/ShowPharmacistCard";
import { useLanguage } from "@/lib/i18n";

interface GuideCopyShape {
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

const GUIDE_COPY: Record<SeoLang, GuideCopyShape> = {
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
        body: "Обычные аптеки работают Пн–Сб с 09:00 до 19:00. Ночью (19:00–09:00), по воскресникам и праздникам работают дежурные аптеки Nöbetçi Eczane без ночных наценок.",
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
  fr: {
    badge: "GUIDE PHARMACIE TURQUIE POUR VOYAGEURS · 2026",
    title: "Pharmacies en Turquie (Eczane) & Équivalents des Médicaments",
    subtitle:
      "En séjour à Istanbul, Antalya, Bodrum ou en Cappadoce ? Trouvez les équivalents turcs exacts du Doliprane, Advil, Smecta, Imodium, Biafine et Voltaren, ainsi que les pharmacies de garde 24h/24.",
    searchPlaceholder: "Rechercher un médicament (ex: Doliprane, Advil, Voltaren, Imodium)...",
    allCat: "Tous",
    catLabels: {
      pain: "Douleur & Fièvre",
      cold: "Rhume & Toux",
      stomach: "Estomac & Voyage",
      allergy: "Allergie",
      firstaid: "Soleil & Muscles",
      prescription: "Ordonnance",
    },
    otcLabel: "Sans ordonnance",
    rxLabel: "Ordonnance médicale requise",
    intlBrandsLabel: "Marques habituelles",
    trEquivLabel: "Équivalents en Turquie",
    tipsTitle: "Conseils essentiels pour les pharmacies (Eczane) en Turquie",
    tips: [
      {
        title: "Enseigne « E » rouge & Garde 24h/24 (Nöbetçi Eczane)",
        body: "Ouverture standard du lundi au samedi (09h–19h). La nuit (19h–09h) et le dimanche, les pharmacies de garde assurent le service 24h/24 sans majoration de prix.",
      },
      {
        title: "Antibiotiques : ordonnance obligatoire",
        body: "La loi turque interdit la vente d'antibiotiques sans ordonnance d'un médecin exerçant en Turquie. Consultez un médecin ou les urgences (Acil Servis) si nécessaire.",
      },
      {
        title: "Urgences 112 & Facture pour assurance",
        body: "Le 112 est gratuit pour les urgences médicales. Demandez une facture tamponnée (Fatura) pour le remboursement par votre assurance voyage.",
      },
    ],
    destinationsTitle: "Pharmacies de garde 24h/24 par destination",
    destinationsSub: "Listes officielles actualisées avec téléphone et itinéraire GPS.",
    openMapBtn: "Ouvrir la carte des pharmacies de garde",
    disclaimer:
      "Guide purement informatif. Demandez toujours l'avis du pharmacien ou d'un médecin avant la prise d'un traitement.",
  },
  fa: {
    badge: "راهنمای داروخانه‌های ترکیه برای مسافران ایرانی · ۲۰۲۶",
    title: "راهنمای داروخانه‌ها (Eczane) و معادل داروها در ترکیه",
    subtitle:
      "در استانبول، آنتالیا، وان، ترابزون یا بدروم هستید؟ نام دقیق معادل استامینوفن، ژلوفن، کلداستاپ، دیفن‌هیدرامین، پماد سوختگی و قوانین نسخه در داروخانه‌های ترکیه را اینجا ببینید.",
    searchPlaceholder: "جستجوی نام دارو یا ماده موثر (مثلاً ژلوفن، استامینوفن، Tylenol، Voltaren)...",
    allCat: "همه",
    catLabels: {
      pain: "درد و تب",
      cold: "سرماخوردگی",
      stomach: "معده و گوارش",
      allergy: "آلرژی",
      firstaid: "سوختگی و عضلات",
      prescription: "قوانین نسخه",
    },
    otcLabel: "بدون نیاز به نسخه",
    rxLabel: "فقط با نسخه پزشک ترک",
    intlBrandsLabel: "نام‌های رایج",
    trEquivLabel: "معادل در داروخانه‌های ترکیه",
    tipsTitle: "نکات ضروری درباره داروخانه‌های ترکیه (Eczane)",
    tips: [
      {
        title: "تابلوی قرمز «E» و داروخانه‌های شبانه‌روزی کشیک",
        body: "داروخانه‌های عادی دوشنبه تا شنبه از ۰۹:۰۰ تا ۱۹:۰۰ باز هستند. پس از ساعت ۱۹ و روزهای یکشنبه، داروخانه‌های کشیک (Nöbetçi Eczane) به صورت ۲۴ ساعته بدون هزینه اضافه خدمات می‌دهند.",
      },
      {
        title: "فروش آنتی‌بیوتیک بدون نسخه ممنوع است",
        body: "طبق قوانین وزارت بهداشت ترکیه، آنتی‌بیوتیک‌ها بدون نسخه پزشک داخل ترکیه عرضه نمی‌شوند. در صورت نیاز به اورژانس بیمارستان (Acil Servis) مراجعه کنید.",
      },
      {
        title: "اورژانس رایگان ۱۱۲ و فاکتور بیمه",
        body: "شماره آمبولانس اورژانس رایگان در سراسر ترکیه ۱۱۲ است. برای بیمه مسافرتی از داروخانه فاکتور مهرشده (Fatura) بگیرید.",
      },
    ],
    destinationsTitle: "داروخانه‌های شبانه‌روزی ۲۴ ساعته در شهرهای توریستی",
    destinationsSub: "لیست زنده و تاییدشده به همراه شماره تلفن و مسیریابی روی نقشه گوگل.",
    openMapBtn: "مشاهده نقشه زنده داروخانه‌های شبانه‌روزی",
    disclaimer:
      "این راهنما صرفاً جنبه اطلاع‌رسانی دارد. پیش از مصرف دارو حتماً با داروساز یا پزشک مشورت کنید.",
  },
  nl: {
    badge: "APOTHEEKGIDS TURKIJE VOOR REIZIGERS · 2026",
    title: "Apotheek in Turkije (Eczane) & Medicijn-equivalenten",
    subtitle:
      "Op vakantie in Antalya, Alanya, Side, Bodrum of Istanbul? Vind direct de Turkse apotheekmerken voor Paracetamol, Ibuprofen, Voltaren, Imodium, Bepanthen en Zyrtec.",
    searchPlaceholder: "Zoek medicijn of merknaam (bijv. Paracetamol, Ibuprofen, Voltaren)...",
    allCat: "Alle",
    catLabels: {
      pain: "Pijn & Koorts",
      cold: "Verkoudheid",
      stomach: "Maag & Darmen",
      allergy: "Allergie",
      firstaid: "Zon & Spieren",
      prescription: "Receptregels",
    },
    otcLabel: "Zonder recept (OTC)",
    rxLabel: "Turks recept verplicht",
    intlBrandsLabel: "Bekende merknamen",
    trEquivLabel: "Vraag in Turkije (Eczane)",
    tipsTitle: "Belangrijke tips voor apotheken (Eczane) in Turkije",
    tips: [
      {
        title: "Rode 'E'-bord & 24/7 Dienstapotheken",
        body: "Reguliere openingstijden: ma–za 09:00–19:00 uur. 's Nachts (19:00–09:00) en op zon-/feestdagen zijn dienstapotheken (Nöbetçi Eczane) 24 uur open zonder nachttoeslag.",
      },
      {
        title: "Antibiotica strikt op recept",
        body: "Turkse apotheken mogen wettelijk geen antibiotica verstrekken zonder recept van een Turkse arts. Bezoek hiervoor eerst een arts of spoedkliniek (Acil Servis).",
      },
      {
        title: "Gratis noodnummer 112 & Reisverzekering",
        body: "Bel 112 voor een gratis ambulance. Vraag in de apotheek om een gestempelde bon (Fatura) voor uw reisverzekering.",
      },
    ],
    destinationsTitle: "24/7 Dienstapotheken in populaire Turkse regio's",
    destinationsSub: "Direct overzicht van geopende dienstapotheken met telefoonnummer en route.",
    openMapBtn: "Open live kaart met dienstapotheken",
    disclaimer:
      "Alleen ter informatie. Overleg bij twijfel of allergieën altijd met een apotheker of arts.",
  },
  pl: {
    badge: "PRZEWODNIK PO APTEKACH W TURCJI · 2026",
    title: "Apteka w Turcji (Eczane) i polskie zamienniki leków",
    subtitle:
      "Wypoczywasz w Alanyi, Antalyi, Side, Kemer, Bodrum lub Stambule? Sprawdź dokładne tureckie odpowiedniki Apapu, Ibupromu, Theraflu, Enterolu, Voltarenu i Zyrtecu.",
    searchPlaceholder: "Szukaj leku (np. Ibuprofen, Paracetamol, Enterol, Voltaren, Imodium)...",
    allCat: "Wszystkie",
    catLabels: {
      pain: "Ból i gorączka",
      cold: "Przeziębienie",
      stomach: "Żołądek i biegunka",
      allergy: "Alergia",
      firstaid: "Oparzenia i mięśnie",
      prescription: "Zasady recept",
    },
    otcLabel: "Bez recepty",
    rxLabel: "Wymagana turecka recepta",
    intlBrandsLabel: "Znane nazwy",
    trEquivLabel: "Odpowiedniki w Turcji",
    tipsTitle: "Najważniejsze zasady korzystania z aptek (Eczane) w Turcji",
    tips: [
      {
        title: "Czerwone logo «E» i całodobowe apteki dyżurne",
        body: "Zwykłe apteki działają pn.–sob. 09:00–19:00. W nocy (19:00–09:00) oraz w niedziele dyżurują apteki Nöbetçi Eczane bez dodatkowych opłat nocnych.",
      },
      {
        title: "Antybiotyki wyłącznie na receptę",
        body: "Zgodnie z tureckim prawem apteki nie sprzedają antybiotyków bez recepty od lokalnego lekarza (e-Reçete). Skorzystaj z ubezpieczenia lub Acil Servis.",
      },
      {
        title: "Pogotowie 112 i faktura dla ubezpieczyciela",
        body: "Bezpłatny numer alarmowy to 112. Poproś w aptece o fakturę z pieczątką (Fatura) do zwrotu kosztów z ubezpieczenia turystycznego.",
      },
    ],
    destinationsTitle: "Całodobowe apteki dyżurne w kurortach Turcji",
    destinationsSub: "Zweryfikowane listy otwartych dziś aptek z telefonami i nawigacją.",
    openMapBtn: "Otwórz żywą mapę aptek dyżurnych",
    disclaimer:
      "Poradnik ma charakter informacyjny. Przed zażyciem leku skonsultuj się z farmaceutą lub lekarzem.",
  },
  uk: {
    badge: "ДОВІДНИК АПТЕК ТУРЕЧЧИНИ ДЛЯ ТУРИСТІВ · 2026",
    title: "Аптеки в Туреччині (Eczane) та аналоги ліків",
    subtitle:
      "Відпочиваєте в Анталії, Кемері, Аланії, Сіде, Бодрумі чи Стамбулі? Знайдіть точні турецькі аналоги Нурофену, Парацетамолу, ТераФлю, Ентеролу, Вольтарену та Бепантену.",
    searchPlaceholder: "Пошук ліків (напр. Ібупрофен, Парацетамол, ТераФлю, Ентерол)...",
    allCat: "Усі",
    catLabels: {
      pain: "Біль і жар",
      cold: "Застуда",
      stomach: "Шлунок і діарея",
      allergy: "Алергія",
      firstaid: "Опіки та м'язи",
      prescription: "Правила рецептів",
    },
    otcLabel: "Без рецепта",
    rxLabel: "Тільки за рецептом лікаря",
    intlBrandsLabel: "Звичні назви",
    trEquivLabel: "Аналоги в Туреччині",
    tipsTitle: "Важливо знати про турецькі аптеки (Eczane)",
    tips: [
      {
        title: "Червона вивіска «E» та чергові аптеки 24/7",
        body: "Звичайні аптеки відкриті Пн–Сб з 09:00 до 19:00. Вночі (19:00–09:00), у неділю та свята працюють чергові аптеки Nöbetçi Eczane без нічних націнок.",
      },
      {
        title: "Антибіотики — суворо за рецептом",
        body: "За законом Туреччини антибіотики не продаються без рецепта турецького лікаря (e-Reçete). За потреби зверніться до лікаря по страховці або в Acil Servis.",
      },
      {
        title: "Швидка 112 і чек для страховки",
        body: "Безкоштовний виклик швидкої — 112. Попросіть в аптеці чек із печаткою (Fatura) для страхової компанії.",
      },
    ],
    destinationsTitle: "Цілодобові чергові аптеки на курортах Туреччини",
    destinationsSub: "Актуальний список відкритих аптек із номерами телефонів і маршрутом.",
    openMapBtn: "Відкрити живу карту чергових аптек",
    disclaimer:
      "Довідкова інформація. Перед прийомом ліків обов'язково проконсультуйтеся з фармацевтом чи лікарем.",
  },
  ro: {
    badge: "GHID FARMACII TURCIA PENTRU TURIȘTI · 2026",
    title: "Farmacii în Turcia (Eczane) și echivalente medicamente",
    subtitle:
      "În vacanță în Antalya, Alanya, Side, Bodrum sau Istanbul? Găsește echivalentele turcești pentru Nurofen, Paracetamol, Theraflu, Enterol, Imodium și Voltaren.",
    searchPlaceholder: "Caută medicament (ex: Ibuprofen, Paracetamol, Enterol, Voltaren)...",
    allCat: "Toate",
    catLabels: {
      pain: "Durere și febră",
      cold: "Răceală",
      stomach: "Stomac și diaree",
      allergy: "Alergii",
      firstaid: "Arsuri și mușchi",
      prescription: "Reguli rețetă",
    },
    otcLabel: "Fără rețetă",
    rxLabel: "Necesită rețetă din Turcia",
    intlBrandsLabel: "Denumiri cunoscute",
    trEquivLabel: "Echivalente în Turcia",
    tipsTitle: "Sfaturi esențiale despre farmaciile (Eczane) din Turcia",
    tips: [
      {
        title: "Semnul roșu «E» și farmacii de gardă 24/7",
        body: "Program normal: Luni–Sâmbătă 09:00–19:00. Noaptea (19:00–09:00) și duminica sunt deschise farmaciile de gardă (Nöbetçi Eczane) fără taxă suplimentară.",
      },
      {
        title: "Antibioticele se eliberează doar cu rețetă",
        body: "Conform legii din Turcia, antibioticele nu pot fi cumpărate fără rețetă de la un medic turc. Mergeți la medic sau la urgențe (Acil Servis) dacă este nevoie.",
      },
      {
        title: "Urgențe 112 și factură pentru asigurare",
        body: "Numărul gratuit pentru ambulanță este 112. Solicitați farmacistului o chitanță ștampilată (Fatura) pentru asigurarea de călătorie.",
      },
    ],
    destinationsTitle: "Farmacii de gardă 24/7 în destinațiile populare din Turcia",
    destinationsSub: "Liste actualizate zilnic cu numere de telefon și indicații Google Maps.",
    openMapBtn: "Deschide harta live a farmaciilor de gardă",
    disclaimer:
      "Ghid informativ. Consultați întotdeauna farmacistul sau medicul înainte de administrarea medicamentelor.",
  },
  it: {
    badge: "GUIDA FARMACIE TURCHIA PER VIAGGIATORI · 2026",
    title: "Farmacie in Turchia (Eczane) ed Equivalenti dei Medicinali",
    subtitle:
      "In viaggio a Istanbul, Cappadocia, Antalya o Bodrum? Scopri gli equivalenti turchi di Tachipirina, Brufen, Voltaren, Imodium, Bepanthen e Zyrtec e le farmacie di turno 24/7.",
    searchPlaceholder: "Cerca farmaco (es. Tachipirina, Ibuprofene, Voltaren, Imodium)...",
    allCat: "Tutti",
    catLabels: {
      pain: "Dolore e Febbre",
      cold: "Raffreddore",
      stomach: "Stomaco e Viaggio",
      allergy: "Allergia",
      firstaid: "Sole e Muscoli",
      prescription: "Ricetta Medica",
    },
    otcLabel: "Senza ricetta",
    rxLabel: "Ricetta medica turca obbligatoria",
    intlBrandsLabel: "Nomi internazionali",
    trEquivLabel: "Chiedi in Turchia (Eczane)",
    tipsTitle: "Consigli utili per le farmacie (Eczane) in Turchia",
    tips: [
      {
        title: "Insegna rossa «E» e turno notturno 24 ore",
        body: "Orario regolare: lun–sab 09:00–19:00. Di notte (19:00–09:00) e nei giorni festivi restano aperte le farmacie di turno (Nöbetçi Eczane) senza sovrapprezzo.",
      },
      {
        title: "Antibiotici solo con ricetta medica",
        body: "Per legge gli antibiotici non sono venduti senza ricetta di un medico turco. In caso di bisogno rivolgiti a un medico o al pronto soccorso (Acil Servis).",
      },
      {
        title: "Emergenze 112 e ricevuta assicurazione",
        body: "Chiama il 112 per l'ambulanza gratuita. Chiedi in farmacia una ricevuta timbrata (Fatura) per la tua assicurazione sanitaria di viaggio.",
      },
    ],
    destinationsTitle: "Farmacie di turno 24/7 nelle principali mete della Turchia",
    destinationsSub: "Elenchi aggiornati con numeri di telefono e indicazioni Google Maps.",
    openMapBtn: "Apri mappa live farmacie di turno",
    disclaimer:
      "Solo a scopo informativo. Verifica sempre posologia ed eventuali allergie con un farmacista o medico.",
  },
  es: {
    badge: "GUÍA DE FARMACIAS EN TURQUÍA PARA TURISTAS · 2026",
    title: "Farmacias en Turquía (Eczane) y Equivalencias de Medicamentos",
    subtitle:
      "¿Viajas a Estambul, Capadocia, Antalya o Izmir? Consulta los equivalentes exactos en Turquía de Paracetamol, Ibuprofeno, Enantyum, Fortasec, Almax y Voltaren.",
    searchPlaceholder: "Buscar medicamento (ej. Ibuprofeno, Paracetamol, Enantyum, Voltaren)...",
    allCat: "Todos",
    catLabels: {
      pain: "Dolor y Fiebre",
      cold: "Resfriado",
      stomach: "Estómago y Diarrea",
      allergy: "Alergia",
      firstaid: "Sol y Músculos",
      prescription: "Recetas",
    },
    otcLabel: "Sin receta",
    rxLabel: "Requiere receta médica turca",
    intlBrandsLabel: "Nombres habituales",
    trEquivLabel: "Equivalente en Turquía",
    tipsTitle: "Consejos clave para acudir a una farmacia (Eczane) en Turquía",
    tips: [
      {
        title: "Letrero rojo «E» y Farmacias de Guardia 24h",
        body: "Horario habitual: lun–sáb de 09:00 a 19:00. De noche (19:00–09:00) y festivos atienden las farmacias de guardia (Nöbetçi Eczane) sin recargo nocturno.",
      },
      {
        title: "Los antibióticos exigen receta médica",
        body: "Por ley sanitaria turca, no se venden antibióticos sin receta emitida por un médico en Turquía. Acude a un médico o a urgencias (Acil Servis) si los necesitas.",
      },
      {
        title: "Ambulancia 112 y factura para el seguro",
        body: "El 112 es gratuito para emergencias en todo el país. Solicita una factura sellada (Fatura) en la farmacia para tu seguro de viaje.",
      },
    ],
    destinationsTitle: "Farmacias de guardia 24h en destinos turísticos de Turquía",
    destinationsSub: "Listados verificados en tiempo real con teléfono y ruta en Google Maps.",
    openMapBtn: "Abrir mapa en vivo de farmacias de guardia",
    disclaimer:
      "Guía meramente informativa. Consulta siempre con el farmacéutico o un médico antes de tomar cualquier medicamento.",
  },
  zh: {
    badge: "土耳其游客药房与常备药指南 · 2026",
    title: "土耳其药店 (Eczane) 与常见药品对照指南",
    subtitle:
      "正在伊斯坦布尔、卡帕多奇亚、安塔利亚或博德鲁姆旅行？快速查询泰诺、布洛芬、退烧药、腹泻药、过敏药及外伤药膏在土耳其药店的确切替代品牌与购药规则。",
    searchPlaceholder: "搜索药品或成分（如 Ibuprofen 布洛芬, Tylenol 泰诺, Voltaren 扶他林）...",
    allCat: "全部",
    catLabels: {
      pain: "退烧与止痛",
      cold: "感冒与咳嗽",
      stomach: "肠胃与腹泻",
      allergy: "抗过敏",
      firstaid: "晒伤与扭伤",
      prescription: "处方规定",
    },
    otcLabel: "非处方可直接购买",
    rxLabel: "须凭土耳其医生处方",
    intlBrandsLabel: "常见通用名称",
    trEquivLabel: "土耳其药店同款药名",
    tipsTitle: "在土耳其药店 (Eczane) 购药须知",
    tips: [
      {
        title: "红底白字「E」标志与24小时值班药店",
        body: "普通药店周一至周六 09:00–19:00 营业。夜间（19:00–09:00）及周日节假日由值班药店（Nöbetçi Eczane）全天候营业且不加收服务费。",
      },
      {
        title: "抗生素严禁无处方购买",
        body: "根据土耳其卫生部法规，药店绝对不能无处方售卖消炎抗生素。如需使用请先前往附近医院急诊（Acil Servis）挂号开具处方。",
      },
      {
        title: "免费急救 112 与旅游保险发票",
        body: "全国免费急救电话为 112。如需旅游医疗保险报销，请向药剂师索取盖章收据（Fatura）。",
      },
    ],
    destinationsTitle: "土耳其热门旅游城市 24 小时值班药店导航",
    destinationsSub: "点击直达当地今日营业值班药店名单、电话及地图路线。",
    openMapBtn: "打开实时24小时值班药店地图",
    disclaimer:
      "本指南仅供参考，用药前请务必向执业药剂师或医生确认剂量与过敏史。",
  },
  ka: {
    badge: "თურქეთის აფთიაქების გზამკვლევი ტურისტებისთვის · 2026",
    title: "აფთიაქი თურქეთში (Eczane) და წამლების ანალოგები",
    subtitle:
      "მოგზაურობთ სტამბოლში, ტრაპიზონში, ანტალიაში ან ბოდრუმში? იხილეთ პარაცეტამოლის, იბუპროფენის, ნუროფენის, ტერაფლუს, იმოდიუმისა და ვოლტარენის ზუსტი თურქული ანალოგები.",
    searchPlaceholder: "მოძებნეთ წამალი (მაგ. Ibuprofen, Paracetamol, Voltaren, Imodium)...",
    allCat: "ყველა",
    catLabels: {
      pain: "ტკივილი და სიცხე",
      cold: "გაციება",
      stomach: "კუჭი და დიარეა",
      allergy: "ალერგია",
      firstaid: "დამწვრობა და კუნთები",
      prescription: "რეცეპტის წესები",
    },
    otcLabel: "ურეცეპტოდ (OTC)",
    rxLabel: "მხოლოდ თურქი ექიმის რეცეპტით",
    intlBrandsLabel: "ცნობილი სახელწოდებები",
    trEquivLabel: "ანალოგი თურქეთში (Eczane)",
    tipsTitle: "მნიშვნელოვანი რჩევები თურქეთის აფთიაქების შესახებ",
    tips: [
      {
        title: "წითელი «E» ნიშანი და 24/7 მორიგე აფთიაქები",
        body: "ჩვეულებრივი აფთიაქები ღიაა ორშ–შაბ 09:00–19:00. ღამით (19:00–09:00) და კვირაობით მორიგე აფთიაქები (Nöbetçi Eczane) მუშაობენ 24 საათის განმავლობაში დამატებითი გადასახადის გარეშე.",
      },
      {
        title: "ანტიბიოტიკები მკაცრად რეცეპტით გაიცემა",
        body: "თურქეთის კანონმდებლობით ანტიბიოტიკები არ იყიდება თურქი ექიმის რეცეპტის გარეშე. საჭიროების შემთხვევაში მიმართეთ კლინიკას ან სასწრაფოს (Acil Servis).",
      },
      {
        title: "უფასო სასწრაფო 112 და დაზღვევის ჩეკი",
        body: "უფასო სასწრაფო დახმარების ნომერია 112. სამოგზაურო დაზღვევისთვის აფთიაქში მოითხოვეთ ბეჭდიანი ფაქტურა (Fatura).",
      },
    ],
    destinationsTitle: "24/7 მორიგე აფთიაქები თურქეთის პოპულარულ ქალაქებში",
    destinationsSub: "დღეს ღია მორიგე აფთიაქების სია ტელეფონებითა და Google Maps მარშრუტით.",
    openMapBtn: "მორიგე აფთიაქების ცოცხალი რუკის გახსნა",
    disclaimer:
      "გზამკვლევი მხოლოდ საინფორმაციოა. წამლის მიღებამდე აუცილებლად გაიარეთ კონსულტაცია ფარმაცევტთან ან ექიმთან.",
  },
};

export default function TouristMedicineGuide() {
  const { lang, setLang } = useLanguage();
  const [query, setQuery] = useState("");
  const [selectedCat, setSelectedCat] = useState<string>("all");

  useEffect(() => {
    const pathLang = isTouristGuidePath(window.location.pathname);
    if (pathLang && pathLang !== lang) {
      setLang(pathLang);
    }
  }, []);

  const copy = GUIDE_COPY[lang] || GUIDE_COPY.en;
  const isRtl = isRtlLang(lang);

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

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length >= 2) {
      trackSiteSearch(trimmed, `Medicine(${lang.toUpperCase()})`);
    }
  }, [query, lang]);

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    return TURKEY_MEDICINE_EQUIVALENTS.filter((item) => {
      if (selectedCat !== "all" && item.category !== selectedCat) return false;
      if (!q) return true;
      const hay = [
        item.activeIngredient,
        item.internationalNames,
        item.turkishEquivalents.join(" "),
        item.notes[lang] || item.notes.en,
      ]
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });
  }, [query, selectedCat, lang]);

  const featuredCities = [
    "istanbul",
    "antalya",
    "mugla",
    "izmir",
    "bursa",
    "trabzon",
    "yalova",
    "sanliurfa",
    "aydin",
    "ankara",
    "nevsehir",
  ];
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

        <div className="mt-5">
          <ShowPharmacistBanner />
        </div>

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
                {item.notes[lang] || item.notes.en}
              </p>
            </article>
          ))}
        </div>

        <InContentAd className="mt-8" />

        <section className="mt-8 bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-xs">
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
          <div className="mt-5 text-[11px] text-slate-500 border-t border-slate-100 pt-3 space-y-1">
            <p>{copy.disclaimer}</p>
            <p className="text-slate-600 font-medium">
              Editorial Review: Nöbetçi Eczanem Health Editorial Team · Last reviewed: 2026-12-18 ·
              References: Turkish Pharmacists&apos; Association (TEB) &amp; TİTCK.
            </p>
          </div>
        </section>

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
