import { TURKEY_DISTRICTS, toTurkishSlug } from "./turkeyDistricts.js";

export type SeoLang = "tr" | "en" | "de" | "ru" | "ar";
export type ForeignSeoLang = "en" | "de" | "ru" | "ar";

export const FOREIGN_SEO_LANGS: ForeignSeoLang[] = ["en", "de", "ru", "ar"];
export const ALL_SEO_LANGS: SeoLang[] = ["tr", "en", "de", "ru", "ar"];

export const LANG_AREA_SUFFIX: Record<SeoLang, string> = {
  tr: "nobetci-eczane",
  en: "pharmacy-on-duty",
  de: "notdienst-apotheke",
  ru: "dezhurnaya-apteka",
  ar: "saydaliya-munawaba",
};

export const TOURIST_GUIDE_PATHS: Record<SeoLang, string> = {
  tr: "/turist-ilac-muadilleri-rehberi",
  en: "/en/turkey-pharmacy-medicine-guide",
  de: "/de/tuerkei-apotheke-medikamente-ratgeber",
  ru: "/ru/apteki-i-analogi-lekarstv-v-turtsii",
  ar: "/ar/dalil-alsaydaliyat-wa-badail-aladwiya-turkiya",
};

export const LANG_HOME_PATHS: Record<SeoLang, string> = {
  tr: "/",
  en: "/en",
  de: "/de",
  ru: "/ru",
  ar: "/ar",
};

export interface LocalizedLabelMap {
  en: string;
  de: string;
  ru: string;
  ar: string;
}

// High-traffic tourist & expat provinces in Turkey (28 provinces)
export const TOURIST_CITY_NAMES: Record<string, LocalizedLabelMap> = {
  istanbul: { en: "Istanbul", de: "Istanbul", ru: "Стамбул", ar: "إسطنبول" },
  antalya: { en: "Antalya", de: "Antalya", ru: "Анталья", ar: "أنطاليا" },
  izmir: { en: "Izmir", de: "Izmir", ru: "Измир", ar: "إزمير" },
  ankara: { en: "Ankara", de: "Ankara", ru: "Анкара", ar: "أنقرة" },
  mugla: { en: "Mugla", de: "Mugla", ru: "Мугла", ar: "موغلا" },
  bursa: { en: "Bursa", de: "Bursa", ru: "Бурса", ar: "بورصة" },
  aydin: { en: "Aydin", de: "Aydin", ru: "Айдын", ar: "أيدين" },
  trabzon: { en: "Trabzon", de: "Trabzon", ru: "Трабзон", ar: "طرابزون" },
  yalova: { en: "Yalova", de: "Yalova", ru: "Ялова", ar: "يلوا" },
  sakarya: { en: "Sakarya", de: "Sakarya", ru: "Сакарья", ar: "سكاريا" },
  kocaeli: { en: "Kocaeli", de: "Kocaeli", ru: "Коджаэли", ar: "كوجالي" },
  mersin: { en: "Mersin", de: "Mersin", ru: "Мерсин", ar: "مرسين" },
  adana: { en: "Adana", de: "Adana", ru: "Адана", ar: "أضنة" },
  nevsehir: { en: "Nevsehir (Cappadocia)", de: "Nevsehir (Kappadokien)", ru: "Невшехир (Каппадокия)", ar: "نيفشهير (كابادوكيا)" },
  denizli: { en: "Denizli (Pamukkale)", de: "Denizli (Pamukkale)", ru: "Денизли (Памуккале)", ar: "دنيزلي (باموكالي)" },
  balikesir: { en: "Balikesir", de: "Balikesir", ru: "Балыкесир", ar: "باليكسير" },
  canakkale: { en: "Canakkale", de: "Canakkale", ru: "Чанаккале", ar: "جناق قلعة" },
  edirne: { en: "Edirne", de: "Edirne", ru: "Эдирне", ar: "أدرنة" },
  tekirdag: { en: "Tekirdag", de: "Tekirdag", ru: "Текирдаг", ar: "تكيرداغ" },
  gaziantep: { en: "Gaziantep", de: "Gaziantep", ru: "Газиантеп", ar: "غازي عنتاب" },
  konya: { en: "Konya", de: "Konya", ru: "Конья", ar: "قونيا" },
  kayseri: { en: "Kayseri", de: "Kayseri", ru: "Кайсери", ar: "قيصري" },
  samsun: { en: "Samsun", de: "Samsun", ru: "Самсун", ar: "سامسون" },
  rize: { en: "Rize", de: "Rize", ru: "Ризе", ar: "ريزا" },
  ordu: { en: "Ordu", de: "Ordu", ru: "Орду", ar: "أوردو" },
  hatay: { en: "Hatay", de: "Hatay", ru: "Хатай", ar: "هاتاي" },
  eskisehir: { en: "Eskisehir", de: "Eskisehir", ru: "Эскишехир", ar: "إسكي شهير" },
  isparta: { en: "Isparta", de: "Isparta", ru: "Ыспарта", ar: "إسبارطة" },
  sanliurfa: { en: "Sanliurfa (Urfa)", de: "Sanliurfa (Urfa)", ru: "Шанлыурфа (Урфа)", ar: "أورفا (شانلي أورفا)" },
  mardin: { en: "Mardin", de: "Mardin", ru: "Мардин", ar: "ماردين" },
  diyarbakir: { en: "Diyarbakir", de: "Diyarbakir", ru: "Диярбакыр", ar: "ديار بكر" },
  van: { en: "Van", de: "Van", ru: "Ван", ar: "فان" },
  erzurum: { en: "Erzurum", de: "Erzurum", ru: "Эрзурум", ar: "أرضروم" },
  malatya: { en: "Malatya", de: "Malatya", ru: "Малатья", ar: "ملاطية" },
  kahramanmaras: { en: "Kahramanmaras", de: "Kahramanmaras", ru: "Кахраманмараш", ar: "كهرمان مرعش" },
  afyonkarahisar: { en: "Afyonkarahisar", de: "Afyonkarahisar", ru: "Афьонкарахисар", ar: "أفيون قره حصار" },
};

// High-traffic tourist & expat districts (62 districts) with localized names
export const TOURIST_DISTRICTS: Array<{
  citySlug: string;
  districtTr: string;
  districtSlug: string;
  labels: LocalizedLabelMap;
}> = [
  // Istanbul
  { citySlug: "istanbul", districtTr: "Fatih", districtSlug: "fatih", labels: { en: "Fatih (Sultanahmet)", de: "Fatih (Sultanahmet)", ru: "Фатих (Султанахмет)", ar: "الفاتح (السلطان أحمد)" } },
  { citySlug: "istanbul", districtTr: "Beyoğlu", districtSlug: "beyoglu", labels: { en: "Beyoglu (Taksim)", de: "Beyoglu (Taksim)", ru: "Бейоглу (Таксим)", ar: "بيوغلو (تقسيم)" } },
  { citySlug: "istanbul", districtTr: "Şişli", districtSlug: "sisli", labels: { en: "Sisli", de: "Sisli", ru: "Шишли", ar: "شيشلي" } },
  { citySlug: "istanbul", districtTr: "Beşiktaş", districtSlug: "besiktas", labels: { en: "Besiktas", de: "Besiktas", ru: "Бешикташ", ar: "بشكتاش" } },
  { citySlug: "istanbul", districtTr: "Kadıköy", districtSlug: "kadikoy", labels: { en: "Kadikoy", de: "Kadikoy", ru: "Кадыкёй", ar: "كاديكوي" } },
  { citySlug: "istanbul", districtTr: "Üsküdar", districtSlug: "uskudar", labels: { en: "Uskudar", de: "Uskudar", ru: "Ускюдар", ar: "أسكودار" } },
  { citySlug: "istanbul", districtTr: "Bakırköy", districtSlug: "bakirkoy", labels: { en: "Bakirkoy", de: "Bakirkoy", ru: "Бакыркёй", ar: "باكيركوي" } },
  { citySlug: "istanbul", districtTr: "Sarıyer", districtSlug: "sariyer", labels: { en: "Sariyer", de: "Sariyer", ru: "Сарыер", ar: "ساريير" } },
  { citySlug: "istanbul", districtTr: "Başakşehir", districtSlug: "basaksehir", labels: { en: "Basaksehir", de: "Basaksehir", ru: "Башакшехир", ar: "باشاك شهير" } },
  { citySlug: "istanbul", districtTr: "Esenyurt", districtSlug: "esenyurt", labels: { en: "Esenyurt", de: "Esenyurt", ru: "Эсеньюрт", ar: "إسنيورت" } },
  { citySlug: "istanbul", districtTr: "Beylikdüzü", districtSlug: "beylikduzu", labels: { en: "Beylikduzu", de: "Beylikduzu", ru: "Бейликдюзю", ar: "بيليك دوزو" } },
  { citySlug: "istanbul", districtTr: "Ataşehir", districtSlug: "atasehir", labels: { en: "Atasehir", de: "Atasehir", ru: "Аташехир", ar: "أتاشهير" } },
  { citySlug: "istanbul", districtTr: "Pendik", districtSlug: "pendik", labels: { en: "Pendik", de: "Pendik", ru: "Пендик", ar: "بنديك" } },
  { citySlug: "istanbul", districtTr: "Bahçelievler", districtSlug: "bahcelievler", labels: { en: "Bahcelievler", de: "Bahcelievler", ru: "Бахчелиэвлер", ar: "باهتشيلي إيفلار" } },
  { citySlug: "istanbul", districtTr: "Avcılar", districtSlug: "avcilar", labels: { en: "Avcilar", de: "Avcilar", ru: "Авджылар", ar: "أفجلار" } },
  { citySlug: "istanbul", districtTr: "Kağıthane", districtSlug: "kagithane", labels: { en: "Kagithane", de: "Kagithane", ru: "Кягытхане", ar: "كاغيت هانه" } },
  // Antalya (Top DE/RU/EN/AR hub)
  { citySlug: "antalya", districtTr: "Alanya", districtSlug: "alanya", labels: { en: "Alanya", de: "Alanya", ru: "Аланья", ar: "ألانيا" } },
  { citySlug: "antalya", districtTr: "Kemer", districtSlug: "kemer", labels: { en: "Kemer", de: "Kemer", ru: "Кемер", ar: "كيمير" } },
  { citySlug: "antalya", districtTr: "Manavgat", districtSlug: "manavgat", labels: { en: "Manavgat (Side)", de: "Manavgat (Side)", ru: "Манавгат (Сиде)", ar: "مانافغات (سيدي)" } },
  { citySlug: "antalya", districtTr: "Serik", districtSlug: "serik", labels: { en: "Serik (Belek)", de: "Serik (Belek)", ru: "Серик (Белек)", ar: "سيريك (بيليك)" } },
  { citySlug: "antalya", districtTr: "Muratpaşa", districtSlug: "muratpasa", labels: { en: "Muratpasa (Lara)", de: "Muratpasa (Lara)", ru: "Муратпаша (Лара)", ar: "مراد باشا (لارا)" } },
  { citySlug: "antalya", districtTr: "Konyaaltı", districtSlug: "konyaalti", labels: { en: "Konyaalti", de: "Konyaalti", ru: "Коньяалты", ar: "كونيالتي" } },
  { citySlug: "antalya", districtTr: "Kaş", districtSlug: "kas", labels: { en: "Kas (Kalkan)", de: "Kas (Kalkan)", ru: "Каш (Калкан)", ar: "كاش" } },
  { citySlug: "antalya", districtTr: "Kepez", districtSlug: "kepez", labels: { en: "Kepez", de: "Kepez", ru: "Кепез", ar: "كيبيز" } },
  { citySlug: "antalya", districtTr: "Gazipaşa", districtSlug: "gazipasa", labels: { en: "Gazipasa", de: "Gazipasa", ru: "Газипаша", ar: "غازي باشا" } },
  { citySlug: "antalya", districtTr: "Kumluca", districtSlug: "kumluca", labels: { en: "Kumluca", de: "Kumluca", ru: "Кумлуджа", ar: "كوملوجا" } },
  // Mugla (Bodrum, Marmaris, Fethiye)
  { citySlug: "mugla", districtTr: "Bodrum", districtSlug: "bodrum", labels: { en: "Bodrum", de: "Bodrum", ru: "Бодрум", ar: "بودروم" } },
  { citySlug: "mugla", districtTr: "Marmaris", districtSlug: "marmaris", labels: { en: "Marmaris", de: "Marmaris", ru: "Мармарис", ar: "مارماريس" } },
  { citySlug: "mugla", districtTr: "Fethiye", districtSlug: "fethiye", labels: { en: "Fethiye (Oludeniz)", de: "Fethiye (Oludeniz)", ru: "Фетхие (Олюдениз)", ar: "فتحية" } },
  { citySlug: "mugla", districtTr: "Datça", districtSlug: "datca", labels: { en: "Datca", de: "Datca", ru: "Датча", ar: "داتشا" } },
  { citySlug: "mugla", districtTr: "Ortaca", districtSlug: "ortaca", labels: { en: "Ortaca (Dalyan)", de: "Ortaca (Dalyan)", ru: "Ортаджа (Дальян)", ar: "أورتاجا" } },
  { citySlug: "mugla", districtTr: "Dalaman", districtSlug: "dalaman", labels: { en: "Dalaman", de: "Dalaman", ru: "Даламан", ar: "دالامان" } },
  { citySlug: "mugla", districtTr: "Milas", districtSlug: "milas", labels: { en: "Milas", de: "Milas", ru: "Милас", ar: "ميلاس" } },
  // Aydin
  { citySlug: "aydin", districtTr: "Kuşadası", districtSlug: "kusadasi", labels: { en: "Kusadasi", de: "Kusadasi", ru: "Кушадасы", ar: "كوشاداسي" } },
  { citySlug: "aydin", districtTr: "Didim", districtSlug: "didim", labels: { en: "Didim (Altinkum)", de: "Didim (Altinkum)", ru: "Дидим", ar: "ديديم" } },
  // Izmir
  { citySlug: "izmir", districtTr: "Çeşme", districtSlug: "cesme", labels: { en: "Cesme (Alacati)", de: "Cesme (Alacati)", ru: "Чешме (Алачаты)", ar: "تشيشمي" } },
  { citySlug: "izmir", districtTr: "Konak", districtSlug: "konak", labels: { en: "Konak", de: "Konak", ru: "Конак", ar: "كوناك" } },
  { citySlug: "izmir", districtTr: "Karşıyaka", districtSlug: "karsiyaka", labels: { en: "Karsiyaka", de: "Karsiyaka", ru: "Каршияка", ar: "كارشياكا" } },
  { citySlug: "izmir", districtTr: "Bornova", districtSlug: "bornova", labels: { en: "Bornova", de: "Bornova", ru: "Борнова", ar: "بورنوفا" } },
  { citySlug: "izmir", districtTr: "Urla", districtSlug: "urla", labels: { en: "Urla", de: "Urla", ru: "Урла", ar: "أورلا" } },
  { citySlug: "izmir", districtTr: "Seferihisar", districtSlug: "seferihisar", labels: { en: "Seferihisar", de: "Seferihisar", ru: "Сеферихисар", ar: "سيفري حصار" } },
  { citySlug: "izmir", districtTr: "Selçuk", districtSlug: "selcuk", labels: { en: "Selcuk (Ephesus)", de: "Selcuk (Ephesos)", ru: "Сельчук (Эфес)", ar: "سلجوق (أفسس)" } },
  // Bursa (Top AR & TR hub)
  { citySlug: "bursa", districtTr: "Osmangazi", districtSlug: "osmangazi", labels: { en: "Osmangazi", de: "Osmangazi", ru: "Османгази", ar: "عثمان غازي" } },
  { citySlug: "bursa", districtTr: "Nilüfer", districtSlug: "nilufer", labels: { en: "Nilufer", de: "Nilufer", ru: "Нилюфер", ar: "نيلوفر" } },
  { citySlug: "bursa", districtTr: "Yıldırım", districtSlug: "yildirim", labels: { en: "Yildirim", de: "Yildirim", ru: "Йылдырым", ar: "يلدريم" } },
  { citySlug: "bursa", districtTr: "Mudanya", districtSlug: "mudanya", labels: { en: "Mudanya", de: "Mudanya", ru: "Муданья", ar: "مودانيا" } },
  // Trabzon & Black Sea (Top AR hub)
  { citySlug: "trabzon", districtTr: "Ortahisar", districtSlug: "ortahisar", labels: { en: "Ortahisar (Trabzon Center)", de: "Ortahisar", ru: "Ортахисар", ar: "أورتاهيسار (مركز طرابزون)" } },
  { citySlug: "trabzon", districtTr: "Çaykara", districtSlug: "caykara", labels: { en: "Caykara (Uzungol)", de: "Caykara (Uzungol)", ru: "Чайкара (Узунгёль)", ar: "تشايكارا (أوزنجول)" } },
  { citySlug: "trabzon", districtTr: "Akçaabat", districtSlug: "akcaabat", labels: { en: "Akcaabat", de: "Akcaabat", ru: "Акчаабат", ar: "أكشابات" } },
  { citySlug: "trabzon", districtTr: "Yomra", districtSlug: "yomra", labels: { en: "Yomra", de: "Yomra", ru: "Йомра", ar: "يومرا" } },
  // Sakarya & Yalova (Top AR hub)
  { citySlug: "sakarya", districtTr: "Sapanca", districtSlug: "sapanca", labels: { en: "Sapanca", de: "Sapanca", ru: "Сапанджа", ar: "صبنجة" } },
  { citySlug: "yalova", districtTr: "Merkez", districtSlug: "merkez", labels: { en: "Yalova Center", de: "Yalova Zentrum", ru: "Ялова Центр", ar: "مركز يلوا" } },
  { citySlug: "yalova", districtTr: "Termal", districtSlug: "termal", labels: { en: "Termal", de: "Termal", ru: "Термаль", ar: "تيرمال" } },
  { citySlug: "yalova", districtTr: "Çınarcık", districtSlug: "cinarcik", labels: { en: "Cinarcik", de: "Cinarcik", ru: "Чынарджык", ar: "تشينارجيك" } },
  // Cappadocia & Pamukkale & Mersin & Ankara
  { citySlug: "nevsehir", districtTr: "Ürgüp", districtSlug: "urgup", labels: { en: "Urgup (Cappadocia)", de: "Urgup (Kappadokien)", ru: "Ургюп (Каппадокия)", ar: "أورغوب (كابادوكيا)" } },
  { citySlug: "nevsehir", districtTr: "Avanos", districtSlug: "avanos", labels: { en: "Avanos", de: "Avanos", ru: "Аванос", ar: "أفانوس" } },
  { citySlug: "denizli", districtTr: "Pamukkale", districtSlug: "pamukkale", labels: { en: "Pamukkale", de: "Pamukkale", ru: "Памуккале", ar: "باموكالي" } },
  { citySlug: "ankara", districtTr: "Çankaya", districtSlug: "cankaya", labels: { en: "Cankaya", de: "Cankaya", ru: "Чанкая", ar: "تشانكايا" } },
  { citySlug: "ankara", districtTr: "Keçiören", districtSlug: "kecioren", labels: { en: "Kecioren", de: "Kecioren", ru: "Кечиорен", ar: "كيتشي أورين" } },
  { citySlug: "mersin", districtTr: "Mezitli", districtSlug: "mezitli", labels: { en: "Mezitli", de: "Mezitli", ru: "Мезитли", ar: "ميزيتلي" } },
  { citySlug: "mersin", districtTr: "Yenişehir", districtSlug: "yenisehir", labels: { en: "Yenisehir", de: "Yenisehir", ru: "Енишехир", ar: "يني شهير" } },
  { citySlug: "balikesir", districtTr: "Ayvalık", districtSlug: "ayvalik", labels: { en: "Ayvalik", de: "Ayvalik", ru: "Айвалык", ar: "أيفاليك" } },
  // Sanliurfa (Urfa), Gaziantep, Adana, Konya (High Arabic & regional search demand)
  { citySlug: "sanliurfa", districtTr: "Haliliye", districtSlug: "haliliye", labels: { en: "Haliliye (Urfa Center)", de: "Haliliye (Urfa Zentrum)", ru: "Халилие (Урфа)", ar: "خليلية (أورفا)" } },
  { citySlug: "sanliurfa", districtTr: "Eyyübiye", districtSlug: "eyyubiye", labels: { en: "Eyyubiye", de: "Eyyübiye", ru: "Эйюбие", ar: "أيوبيه (أورفا)" } },
  { citySlug: "sanliurfa", districtTr: "Karaköprü", districtSlug: "karakopru", labels: { en: "Karakopru", de: "Karaköprü", ru: "Каракёпрю", ar: "قره كوبرو" } },
  { citySlug: "gaziantep", districtTr: "Şahinbey", districtSlug: "sahinbey", labels: { en: "Sahinbey", de: "Sahinbey", ru: "Шахинбей", ar: "شاهين بيه" } },
  { citySlug: "gaziantep", districtTr: "Şehitkamil", districtSlug: "sehitkamil", labels: { en: "Sehitkamil", de: "Sehitkamil", ru: "Шехиткамиль", ar: "شهيد كامل" } },
  { citySlug: "adana", districtTr: "Seyhan", districtSlug: "seyhan", labels: { en: "Seyhan", de: "Seyhan", ru: "Сейхан", ar: "سيهان" } },
  { citySlug: "konya", districtTr: "Selçuklu", districtSlug: "selcuklu", labels: { en: "Selcuklu", de: "Selcuklu", ru: "Сельчуклу", ar: "سلجوقلو" } },
];

export function isForeignSeoLang(val?: string | null): val is ForeignSeoLang {
  return val === "en" || val === "de" || val === "ru" || val === "ar";
}

export function getLocalizedCityName(lang: SeoLang, citySlug: string, turkishName: string): string {
  if (lang === "tr") return turkishName;
  const entry = TOURIST_CITY_NAMES[toTurkishSlug(citySlug)];
  if (entry) return entry[lang];
  return turkishName;
}

export function getLocalizedDistrictName(
  lang: SeoLang,
  citySlug: string,
  districtSlug: string,
  turkishName: string
): string {
  if (lang === "tr") return turkishName;
  const cSlug = toTurkishSlug(citySlug);
  const dSlug = toTurkishSlug(districtSlug);
  const match = TOURIST_DISTRICTS.find((d) => d.citySlug === cSlug && d.districtSlug === dSlug);
  if (match) return match.labels[lang];
  return turkishName;
}

export function buildLocalizedAreaPath(
  lang: SeoLang,
  citySlug: string,
  districtSlug?: string | null
): string {
  const cSlug = toTurkishSlug(citySlug);
  const suffix = LANG_AREA_SUFFIX[lang];
  const prefix = lang === "tr" ? "" : `/${lang}`;
  if (districtSlug) {
    const dSlug = toTurkishSlug(districtSlug);
    return `${prefix}/${cSlug}/${dSlug}-${suffix}`;
  }
  return `${prefix}/${cSlug}-${suffix}`;
}

export function detectLangFromPathname(pathname: string): SeoLang | null {
  const clean = (pathname || "/").replace(/\/+$/, "") || "/";
  if (clean === "/en" || clean.startsWith("/en/")) return "en";
  if (clean === "/de" || clean.startsWith("/de/")) return "de";
  if (clean === "/ru" || clean.startsWith("/ru/")) return "ru";
  if (clean === "/ar" || clean.startsWith("/ar/")) return "ar";
  return null;
}

export function isTouristGuidePath(pathname: string): SeoLang | null {
  const clean = (pathname || "/").replace(/\/+$/, "") || "/";
  if (clean === "/en/tylenol-in-turkey") return "en";
  for (const lang of ALL_SEO_LANGS) {
    if (TOURIST_GUIDE_PATHS[lang] === clean) return lang;
  }
  return null;
}

export const HIGH_INTENT_HOME_PATHS: Record<string, SeoLang> = {
  "/en/pharmacy-near-me": "en",
  "/en/24-hour-pharmacy": "en",
  "/en/pharmacy-on-duty-near-me": "en",
  "/ar/aqrab-saydaliya-munawaba": "ar",
  "/ar/saydaliya-munawaba": "ar",
};

export function isHighIntentHomePath(pathname: string): SeoLang | null {
  const clean = (pathname || "/").replace(/\/+$/, "") || "/";
  return HIGH_INTENT_HOME_PATHS[clean] || null;
}

export interface TouristLandmark {
  slug: string;
  citySlug: string;
  cityTr: string;
  districtTr: string;
  districtSlug: string;
  labels: Record<SeoLang, string>;
}

// 24 High-Intent Resorts, Neighborhoods & Airports in Turkey (5 languages = 120 micro-landing pages)
export const TOURIST_LANDMARKS: TouristLandmark[] = [
  {
    slug: "istanbul-havalimani",
    citySlug: "istanbul",
    cityTr: "İstanbul",
    districtTr: "Arnavutköy",
    districtSlug: "arnavutkoy",
    labels: {
      tr: "İstanbul Havalimanı (IST)",
      en: "Istanbul Airport (IST)",
      de: "Flughafen Istanbul (IST)",
      ru: "Аэропорт Стамбул (IST)",
      ar: "مطار إسطنبول (IST)",
    },
  },
  {
    slug: "sabiha-gokcen-havalimani",
    citySlug: "istanbul",
    cityTr: "İstanbul",
    districtTr: "Pendik",
    districtSlug: "pendik",
    labels: {
      tr: "Sabiha Gökçen Havalimanı (SAW)",
      en: "Sabiha Gokcen Airport (SAW)",
      de: "Flughafen Sabiha Gökçen (SAW)",
      ru: "Аэропорт Сабиха Гёкчен (SAW)",
      ar: "مطار صبيحة كوكجن (SAW)",
    },
  },
  {
    slug: "taksim",
    citySlug: "istanbul",
    cityTr: "İstanbul",
    districtTr: "Beyoğlu",
    districtSlug: "beyoglu",
    labels: {
      tr: "Taksim",
      en: "Taksim Square, Istanbul",
      de: "Taksim, Istanbul",
      ru: "Таксим, Стамбул",
      ar: "تقسيم، إسطنبول",
    },
  },
  {
    slug: "sultanahmet",
    citySlug: "istanbul",
    cityTr: "İstanbul",
    districtTr: "Fatih",
    districtSlug: "fatih",
    labels: {
      tr: "Sultanahmet",
      en: "Sultanahmet, Istanbul",
      de: "Sultanahmet, Istanbul",
      ru: "Султанахмет, Стамбул",
      ar: "السلطان أحمد، إسطنبول",
    },
  },
  {
    slug: "nisantasi",
    citySlug: "istanbul",
    cityTr: "İstanbul",
    districtTr: "Şişli",
    districtSlug: "sisli",
    labels: {
      tr: "Nişantaşı",
      en: "Nisantasi, Istanbul",
      de: "Nisantasi, Istanbul",
      ru: "Нишанташи, Стамбул",
      ar: "نيشانتاشي، إسطنبول",
    },
  },
  {
    slug: "moda-kadikoy",
    citySlug: "istanbul",
    cityTr: "İstanbul",
    districtTr: "Kadıköy",
    districtSlug: "kadikoy",
    labels: {
      tr: "Moda Kadıköy",
      en: "Moda Kadikoy, Istanbul",
      de: "Moda Kadikoy, Istanbul",
      ru: "Мода Кадыкёй, Стамбул",
      ar: "مودا كاديكوي، إسطنبول",
    },
  },
  {
    slug: "antalya-havalimani",
    citySlug: "antalya",
    cityTr: "Antalya",
    districtTr: "Muratpaşa",
    districtSlug: "muratpasa",
    labels: {
      tr: "Antalya Havalimanı (AYT)",
      en: "Antalya Airport (AYT)",
      de: "Flughafen Antalya (AYT)",
      ru: "Аэропорт Анталья (AYT)",
      ar: "مطار أنطاليا (AYT)",
    },
  },
  {
    slug: "lara",
    citySlug: "antalya",
    cityTr: "Antalya",
    districtTr: "Muratpaşa",
    districtSlug: "muratpasa",
    labels: {
      tr: "Lara, Antalya",
      en: "Lara Beach, Antalya",
      de: "Lara, Antalya",
      ru: "Лара, Анталья",
      ar: "لارا، أنطاليا",
    },
  },
  {
    slug: "belek",
    citySlug: "antalya",
    cityTr: "Antalya",
    districtTr: "Serik",
    districtSlug: "serik",
    labels: {
      tr: "Belek, Antalya",
      en: "Belek, Antalya",
      de: "Belek, Antalya",
      ru: "Белек, Анталья",
      ar: "بيليك، أنطاليا",
    },
  },
  {
    slug: "side",
    citySlug: "antalya",
    cityTr: "Antalya",
    districtTr: "Manavgat",
    districtSlug: "manavgat",
    labels: {
      tr: "Side, Antalya",
      en: "Side, Antalya",
      de: "Side, Antalya",
      ru: "Сиде, Анталья",
      ar: "سيدي، أنطاليا",
    },
  },
  {
    slug: "konakli",
    citySlug: "antalya",
    cityTr: "Antalya",
    districtTr: "Alanya",
    districtSlug: "alanya",
    labels: {
      tr: "Konaklı, Alanya",
      en: "Konakli, Alanya",
      de: "Konakli, Alanya",
      ru: "Конаклы, Аланья",
      ar: "كوناكلي، ألانيا",
    },
  },
  {
    slug: "mahmutlar",
    citySlug: "antalya",
    cityTr: "Antalya",
    districtTr: "Alanya",
    districtSlug: "alanya",
    labels: {
      tr: "Mahmutlar, Alanya",
      en: "Mahmutlar, Alanya",
      de: "Mahmutlar, Alanya",
      ru: "Махмутлар, Аланья",
      ar: "محموتلار، ألانيا",
    },
  },
  {
    slug: "kalkan",
    citySlug: "antalya",
    cityTr: "Antalya",
    districtTr: "Kaş",
    districtSlug: "kas",
    labels: {
      tr: "Kalkan, Kaş",
      en: "Kalkan, Antalya",
      de: "Kalkan, Antalya",
      ru: "Калкан, Анталья",
      ar: "كالكان، أنطاليا",
    },
  },
  {
    slug: "oludeniz",
    citySlug: "mugla",
    cityTr: "Muğla",
    districtTr: "Fethiye",
    districtSlug: "fethiye",
    labels: {
      tr: "Ölüdeniz, Fethiye",
      en: "Oludeniz, Fethiye",
      de: "Ölüdeniz, Fethiye",
      ru: "Олюдениз, Фетхие",
      ar: "أولودينيز، فتحية",
    },
  },
  {
    slug: "gumbet-bodrum",
    citySlug: "mugla",
    cityTr: "Muğla",
    districtTr: "Bodrum",
    districtSlug: "bodrum",
    labels: {
      tr: "Gümbet, Bodrum",
      en: "Gumbet, Bodrum",
      de: "Gümbet, Bodrum",
      ru: "Гюмбет, Бодрум",
      ar: "غومبيت، بودروم",
    },
  },
  {
    slug: "yalikavak",
    citySlug: "mugla",
    cityTr: "Muğla",
    districtTr: "Bodrum",
    districtSlug: "bodrum",
    labels: {
      tr: "Yalıkavak, Bodrum",
      en: "Yalikavak, Bodrum",
      de: "Yalikavak, Bodrum",
      ru: "Ялыкавак, Бодрум",
      ar: "ياليكافاك، بودروم",
    },
  },
  {
    slug: "icmeler",
    citySlug: "mugla",
    cityTr: "Muğla",
    districtTr: "Marmaris",
    districtSlug: "marmaris",
    labels: {
      tr: "İçmeler, Marmaris",
      en: "Icmeler, Marmaris",
      de: "Icmeler, Marmaris",
      ru: "Ичмелер, Мармарис",
      ar: "إيسميلير، مارماريس",
    },
  },
  {
    slug: "dalaman-havalimani",
    citySlug: "mugla",
    cityTr: "Muğla",
    districtTr: "Dalaman",
    districtSlug: "dalaman",
    labels: {
      tr: "Dalaman Havalimanı (DLM)",
      en: "Dalaman Airport (DLM)",
      de: "Flughafen Dalaman (DLM)",
      ru: "Аэропорт Даламан (DLM)",
      ar: "مطار دالامان (DLM)",
    },
  },
  {
    slug: "bodrum-havalimani",
    citySlug: "mugla",
    cityTr: "Muğla",
    districtTr: "Milas",
    districtSlug: "milas",
    labels: {
      tr: "Milas-Bodrum Havalimanı (BJV)",
      en: "Bodrum Airport (BJV)",
      de: "Flughafen Bodrum (BJV)",
      ru: "Аэропорт Бодрум (BJV)",
      ar: "مطار بودروم (BJV)",
    },
  },
  {
    slug: "alacati",
    citySlug: "izmir",
    cityTr: "İzmir",
    districtTr: "Çeşme",
    districtSlug: "cesme",
    labels: {
      tr: "Alaçatı, Çeşme",
      en: "Alacati, Cesme",
      de: "Alacati, Cesme",
      ru: "Алачаты, Чешме",
      ar: "ألاتشاتي، تشيشمي",
    },
  },
  {
    slug: "izmir-havalimani",
    citySlug: "izmir",
    cityTr: "İzmir",
    districtTr: "Gaziemir",
    districtSlug: "gaziemir",
    labels: {
      tr: "İzmir Havalimanı (ADB)",
      en: "Izmir Airport (ADB)",
      de: "Flughafen Izmir (ADB)",
      ru: "Аэропорт Измир (ADB)",
      ar: "مطار إزمير (ADB)",
    },
  },
  {
    slug: "uzungol",
    citySlug: "trabzon",
    cityTr: "Trabzon",
    districtTr: "Çaykara",
    districtSlug: "caykara",
    labels: {
      tr: "Uzungöl, Trabzon",
      en: "Uzungol, Trabzon",
      de: "Uzungöl, Trabzon",
      ru: "Узунгёль, Трабзон",
      ar: "أوزنجول، طرابزون",
    },
  },
  {
    slug: "goreme-kapadokya",
    citySlug: "nevsehir",
    cityTr: "Nevşehir",
    districtTr: "Merkez",
    districtSlug: "merkez",
    labels: {
      tr: "Göreme, Kapadokya",
      en: "Goreme, Cappadocia",
      de: "Göreme, Kappadokien",
      ru: "Гёреме, Каппадокия",
      ar: "غوريم، كابادوكيا",
    },
  },
  {
    slug: "uludag",
    citySlug: "bursa",
    cityTr: "Bursa",
    districtTr: "Osmangazi",
    districtSlug: "osmangazi",
    labels: {
      tr: "Uludağ, Bursa",
      en: "Uludag, Bursa",
      de: "Uludag, Bursa",
      ru: "Улудаг, Бурса",
      ar: "أولوداغ، بورصة",
    },
  },
];

export function buildLandmarkPath(lang: SeoLang, landmarkSlug: string): string {
  const suffix = LANG_AREA_SUFFIX[lang];
  const prefix = lang === "tr" ? "" : `/${lang}`;
  return `${prefix}/${landmarkSlug}-${suffix}`;
}

export interface ParsedLocalizedArea {
  lang: SeoLang;
  city: { name: string; slug: string };
  district?: { name: string; slug: string };
  landmark?: TouristLandmark;
}

export function parseLocalizedAreaPath(
  pathname: string,
  citiesData: Array<{ name: string; slug: string }>
): ParsedLocalizedArea | null {
  const clean = (pathname || "/").replace(/\/+$/, "") || "/";
  if (clean === "/") return null;

  const segments = clean.split("/").filter(Boolean);
  let lang: SeoLang = "tr";
  let rest = segments;

  // High-demand French SEO landing routes: /fr/pharmacie-de-garde-istanbul, /fr/pharmacie-de-garde-antalya, etc.
  if (segments[0] === "fr") {
    const frSlug = segments[1] || "pharmacie-de-garde-istanbul";
    const cityKey = frSlug
      .replace(/^pharmacie-de-garde-/, "")
      .replace(/^turquie$/, "istanbul")
      .replace(/^bodrum$/, "mugla");
    const matchedCity =
      citiesData.find((c) => toTurkishSlug(c.slug || c.name) === cityKey) ||
      citiesData.find((c) => toTurkishSlug(c.slug || c.name) === "istanbul");
    if (matchedCity) {
      return {
        lang: "en",
        city: { name: matchedCity.name, slug: toTurkishSlug(matchedCity.slug || matchedCity.name) },
      };
    }
  }

  if (segments.length >= 2 && isForeignSeoLang(segments[0])) {
    lang = segments[0];
    rest = segments.slice(1);
  }

  const suffix = `-${LANG_AREA_SUFFIX[lang]}`;

  // Pattern A: /<citySlug>-<suffix> OR /<landmarkSlug>-<suffix>
  if (rest.length === 1 && rest[0].endsWith(suffix)) {
    const rawSlug = rest[0].slice(0, -suffix.length);
    const matchedCity = citiesData.find((c) => toTurkishSlug(c.slug || c.name) === rawSlug);
    if (matchedCity) {
      return { lang, city: { name: matchedCity.name, slug: toTurkishSlug(matchedCity.slug || matchedCity.name) } };
    }
    const matchedLandmark = TOURIST_LANDMARKS.find((l) => l.slug === rawSlug);
    if (matchedLandmark) {
      return {
        lang,
        city: { name: matchedLandmark.cityTr, slug: matchedLandmark.citySlug },
        district: { name: matchedLandmark.districtTr, slug: matchedLandmark.districtSlug },
        landmark: matchedLandmark,
      };
    }
    return null;
  }

  // Pattern B: /<citySlug>/<districtSlug>-<suffix> or /<lang>/<citySlug>/<districtSlug>-<suffix>
  if (rest.length === 2 && rest[1].endsWith(suffix)) {
    const rawCitySlug = rest[0];
    const rawDistrictSlug = rest[1].slice(0, -suffix.length);
    const matchedCity = citiesData.find((c) => toTurkishSlug(c.slug || c.name) === rawCitySlug);
    if (!matchedCity) return null;

    const citySlug = toTurkishSlug(matchedCity.slug || matchedCity.name);
    const districts = TURKEY_DISTRICTS[citySlug] || [];
    const matchedDistrict = districts.find((d) => toTurkishSlug(d) === rawDistrictSlug);
    if (matchedDistrict) {
      return {
        lang,
        city: { name: matchedCity.name, slug: citySlug },
        district: { name: matchedDistrict, slug: toTurkishSlug(matchedDistrict) },
      };
    }
    return null;
  }

  return null;
}

export interface MedicineEquivalentItem {
  id: string;
  category: "pain" | "cold" | "stomach" | "allergy" | "firstaid" | "prescription";
  activeIngredient: string;
  internationalNames: string;
  turkishEquivalents: string[];
  prescriptionRequired: boolean;
  notes: Record<SeoLang, string>;
}

export const TURKEY_MEDICINE_EQUIVALENTS: MedicineEquivalentItem[] = [
  {
    id: "ibuprofen",
    category: "pain",
    activeIngredient: "Ibuprofen (400mg / 600mg)",
    internationalNames: "Advil, Nurofen, Motrin, Ibu-ratiopharm, Dolormin, Ибупрофен, بروفين",
    turkishEquivalents: ["Nurofen", "Brufen", "Dolven (şurup/syrup)", "Advil Liqui-Gels"],
    prescriptionRequired: false,
    notes: {
      tr: "Ağrı kesici, ateş düşürücü ve iltihap giderici. Mide hassasiyeti olanlar tok karnına kullanmalıdır.",
      en: "Pain reliever, fever reducer & anti-inflammatory. Take with food; available over the counter at Turkish pharmacies.",
      de: "Schmerz- und Fiebermittel (entzündungshemmend). Nach dem Essen einnehmen; in türkischen Apotheken rezeptfrei erhältlich.",
      ru: "Обезболивающее, жаропонижающее и противовоспалительное средство. Принимать после еды; продаётся без рецепта.",
      ar: "مسكن للألم وخافض للحرارة ومضاد للالتهاب. يُؤخذ بعد الطعام ومتوفر في صيدليات تركيا بدون وصفة.",
    },
  },
  {
    id: "paracetamol",
    category: "pain",
    activeIngredient: "Paracetamol / Acetaminophen (500mg) — Tylenol Equivalent",
    internationalNames: "Tylenol, Panadol, Ben-u-ron, Doliprane, Парацетамол, بنادول / تايلينول / أدول",
    turkishEquivalents: ["Parol (500mg)", "Minoset", "Vermidon", "Calpol (çocuk/kids)"],
    prescriptionRequired: false,
    notes: {
      tr: "Baş ağrısı ve ateş için en yaygın ağrı kesicidir. Parol ve Minoset, ABD'deki Tylenol ve Panadol'un Türkiye'deki birebir muadilidir.",
      en: "Looking for Tylenol in Turkey? Ask any Turkish pharmacy for 'Parol' or 'Minoset' (Paracetamol/Acetaminophen 500mg). Available over-the-counter without a prescription.",
      de: "Standardmittel gegen Kopfschmerzen und Fieber. Parol und Minoset sind die gängigsten Paracetamol-Marken (Tylenol / Panadol) in der Türkei.",
      ru: "Базовое средство от головной боли и температуры. Parol и Minoset — популярные турецкие аналоги Панадола и Тайленола (Tylenol).",
      ar: "مسكن آمن للصداع والحرارة. بارول (Parol) ومينوسيت هما البديل الأشهر للبنادول وتايلينول (Tylenol) في صيدليات تركيا بدون وصفة.",
    },
  },
  {
    id: "dexketoprofen",
    category: "pain",
    activeIngredient: "Dexketoprofen (25mg)",
    internationalNames: "Enantyum, Keral, Sympal, Дексалгин (Dexalgin), ديكسكيتوبروفين",
    turkishEquivalents: ["Arveles", "Dexofen", "Majezik (Flurbiprofen)"],
    prescriptionRequired: false,
    notes: {
      tr: "Diş ağrısı, migren ve kas-eklem ağrılarında sık tercih edilen hızlı etkili ağrı kesici.",
      en: "Fast-acting NSAID widely used in Turkey for toothache, migraine, and acute muscle pain (Arveles).",
      de: "Schnell wirksames Schmerzmittel (z. B. Arveles) bei Zahnschmerzen, Migräne und Muskelschmerzen.",
      ru: "Быстродействующий аналог Дексалгина (Arveles) при зубной боли, мигрени и мышечных болях.",
      ar: "مسكن سريع المفعول (Arveles) لآلام الأسنان والصداع النصفي وآلام العضلات.",
    },
  },
  {
    id: "cold-flu",
    category: "cold",
    activeIngredient: "Paracetamol + Phenylephrine / Chlorpheniramine",
    internationalNames: "Theraflu, Grippostad, Wick MediNait, Teraflu, ТераФлю, فلوتاب / كونجستال",
    turkishEquivalents: ["Tylol Hot", "Nurofen Cold & Flu", "A-Ferin", "Theraflu Forte"],
    prescriptionRequired: false,
    notes: {
      tr: "Soğuk algınlığı, burun akıntısı ve kırgınlık belirtilerini hafifletmek için sıcak içecek veya tablet formları bulunur.",
      en: "Multi-symptom cold & flu relief sachets (Tylol Hot) and tablets (A-Ferin / Theraflu Forte).",
      de: "Kombinationspräparate gegen Erkältung und Grippe als Heißgetränk (Tylol Hot) oder Tabletten (A-Ferin).",
      ru: "Порошки и таблетки от простуды и гриппа: Tylol Hot (аналог ТераФлю) и A-Ferin.",
      ar: "أدوية نزلات البرد والإنفلونزا: مشروب ساخن (Tylol Hot) أو أقراص (A-Ferin) لتخفيف الاحتقان والحرارة.",
    },
  },
  {
    id: "nasal-spray",
    category: "cold",
    activeIngredient: "Xylometazoline / Oxymetazoline Nasal Spray",
    internationalNames: "Otrivin, Nasivin, Snup, Снуп / Тизин / Отривин, أوتريفين",
    turkishEquivalents: ["Otrivine", "Iliadin", "Okyanus Suyu (Sterimar / Sinomarin)"],
    prescriptionRequired: false,
    notes: {
      tr: "Burun tıkanıklığı açıcı sprey. 5 günden uzun süre kesintisiz kullanılmamalıdır.",
      en: "Fast nasal decongestant sprays (Otrivine, Iliadin) plus isotonic seawater sprays (Sterimar).",
      de: "Abschwellende Nasensprays (Otrivine, Iliadin) sowie Meerwasser-Nasensprays (Sterimar).",
      ru: "Сосудосуживающие спреи от заложенности носа (Otrivine, Iliadin) и морская вода (Sterimar).",
      ar: "بخاخات فتح احتقان الأنف السريعة (Otrivine و Iliadin) وبخاخات ماء البحر (Sterimar).",
    },
  },
  {
    id: "cough-mucolytic",
    category: "cold",
    activeIngredient: "Acetylcysteine (ACC) / Hedera Helix",
    internationalNames: "ACC Akut, Fluimucil, Prospan, АЦЦ / Флуимуцил / Проспан, أستيل سيستين",
    turkishEquivalents: ["Asist Plus (600mg)", "NAC 600", "Prospan Şurup"],
    prescriptionRequired: false,
    notes: {
      tr: "Balgam söktürücü efervesan tabletler ve bitkisel öksürük şurupları.",
      en: "Mucolytic effervescent tablets for phlegm (Asist / NAC 600) and herbal cough syrup (Prospan).",
      de: "Schleimlöser wie ACC (Asist, NAC 600) sowie pflanzlicher Hustensaft (Prospan).",
      ru: "Муколитики (аналог АЦЦ — Asist и NAC 600) и растительный сироп от кашля (Prospan).",
      ar: "مذيب للبلغم فوار (Asist / NAC 600) وشراب السعال العشبي (Prospan).",
    },
  },
  {
    id: "diarrhea",
    category: "stomach",
    activeIngredient: "Loperamide / Saccharomyces boulardii / ORS",
    internationalNames: "Imodium, Perenterol, Smecta, Enterofuryl, Имодиум / Энтерол, إيموديوم",
    turkishEquivalents: ["Lopermid", "Reflor (Probiyotik)", "Ge-Oral (Sıvı/Elektrolit)"],
    prescriptionRequired: false,
    notes: {
      tr: "Seyahat ishalinde probiyotik (Reflor) ve elektrolit tozu (Ge-Oral) ilk tercihtir; yüksek ateş varsa doktora başvurun.",
      en: "For traveler's diarrhea: Reflor (probiotic yeast, same as Perenterol/Enterol), Ge-Oral electrolytes, and Lopermid (Imodium).",
      de: "Bei Reisedurchfall: Reflor (wie Perenterol), Ge-Oral Elektrolyte und Lopermid (wie Imodium).",
      ru: "При диарее путешественников: Reflor (аналог Энтерола), Ge-Oral (аналог Регидрона) и Lopermid (Имодиум).",
      ar: "لإسهال السفر: Reflor (بروبيوتيك)، أكياس أملاح الجفاف Ge-Oral، و Lopermid (بديل إيموديوم).",
    },
  },
  {
    id: "heartburn",
    category: "stomach",
    activeIngredient: "Alginate / Pantoprazole / Esomeprazole",
    internationalNames: "Gaviscon, Rennie, Nexium, Pantoprazol, Омез / Гевискон, جافيسكون / نيكسيوم",
    turkishEquivalents: ["Gaviscon", "Rennie", "Talcid", "Nexium / Pulcet / Lansor"],
    prescriptionRequired: false,
    notes: {
      tr: "Mide yanması, reflü ve hazımsızlık için şurup veya çiğneme tabletleri.",
      en: "Heartburn, acid reflux & stomach protection: Gaviscon, Rennie, Talcid, and PPIs like Nexium/Pulcet.",
      de: "Gegen Sodbrennen und Reflux: Gaviscon, Rennie, Talcid sowie Pantoprazol (Pulcet / Nexium).",
      ru: "От изжоги и рефлюкса: Gaviscon, Rennie, Talcid, а также Nexium и Pulcet (пантопразол).",
      ar: "لحرقة المعدة والارتجاع: جافيسكون (Gaviscon) وريني (Rennie) ومثبطات الحموضة مثل Nexium و Pulcet.",
    },
  },
  {
    id: "allergy",
    category: "allergy",
    activeIngredient: "Cetirizine / Desloratadine / Loratadine",
    internationalNames: "Zyrtec, Claritin, Aerius, Cetirizin, Зодак / Зиртек / Цетрин, زيرتك / كلاريتين",
    turkishEquivalents: ["Zyrtec", "Allerset", "Aerius", "Claritine"],
    prescriptionRequired: false,
    notes: {
      tr: "Mevsimsel alerji, güneş alerjisi ve böcek ısırığı kaşıntısı için antihistaminikler.",
      en: "Non-drowsy antihistamines for pollen, sun allergy, and insect bites (Zyrtec, Allerset, Aerius).",
      de: "Antihistaminika gegen Heuschnupfen, Sonnenallergie und Insektenstiche (Zyrtec, Allerset, Aerius).",
      ru: "Антигистаминные от аллергии, сыпи и укусов насекомых (Zyrtec, Allerset, Aerius — аналоги Зиртека и Эриуса).",
      ar: "مضادات الحساسية لحساسية الشمس والغبار ولدغات الحشرات (Zyrtec، Allerset، Aerius).",
    },
  },
  {
    id: "sunburn-skin",
    category: "firstaid",
    activeIngredient: "Dexpanthenol / Centella / Antihistamine Gel",
    internationalNames: "Bepanthen, Fenistil Gel, Panthenol, Бепантен / Фенистил, بيبانثين / فنستيل",
    turkishEquivalents: ["Bepanthol / Bepanthen", "Stilex Jel (böcek/yanık)", "Silverdin (güneş yanığı)", "Madecassol"],
    prescriptionRequired: false,
    notes: {
      tr: "Güneş yanığı, hafif cilt tahrişi ve sivrisinek ısırıkları için soğutucu ve onarıcı kremler.",
      en: "Sunburn, minor burns & mosquito bites: Bepanthol, Stilex Gel (like Fenistil), Silverdin cream, and Madecassol.",
      de: "Bei Sonnenbrand und Mückenstichen: Bepanthol, Stilex Gel (wie Fenistil), Silverdin und Madecassol.",
      ru: "От солнечных ожогов и укусов комаров: Bepanthol, Stilex Gel (аналог Фенистила), Silverdin и Madecassol.",
      ar: "لحروق الشمس ولدغات البعوض: كريم Bepanthol وجل Stilex (بديل فنستيل) وكريم Silverdin.",
    },
  },
  {
    id: "muscle-gel",
    category: "firstaid",
    activeIngredient: "Diclofenac Diethylamine Gel",
    internationalNames: "Voltaren Emulgel, Diclo-Gel, Вольтарен Эмульгель, فولتارين جل",
    turkishEquivalents: ["Voltaren Emulgel", "Diclomec Jel", "Fastjel (Ketoprofen)"],
    prescriptionRequired: false,
    notes: {
      tr: "Burkulma, bel-boyun tutulması ve kas ağrıları için haricen sürülen ağrı kesici jel.",
      en: "Topical anti-inflammatory gel for sprains, back pain, and sports injuries (Voltaren, Diclomec).",
      de: "Schmerzgel gegen Verstauchungen, Rückenschmerzen und Prellungen (Voltaren, Diclomec).",
      ru: "Обезболивающий гель при растяжениях, болях в спине и суставах (Voltaren Emulgel, Diclomec).",
      ar: "جل موضعي لآلام العضلات والمفاصل والالتواءات (Voltaren Emulgel و Diclomec).",
    },
  },
  {
    id: "antibiotics-rule",
    category: "prescription",
    activeIngredient: "Antibiotics (Amoxicillin, Azithromycin, Ciprofloxacin)",
    internationalNames: "Augmentin, Amoxil, Zithromax, Амоксиклав / Аугментин, أوجمنتين / مضاد حيوي",
    turkishEquivalents: ["Augmentin", "Klamoks", "Azitro", "Cipro (Sadece Doktor Reçetesi ile)"],
    prescriptionRequired: true,
    notes: {
      tr: "Türkiye'de antibiyotikler Sağlık Bakanlığı yasası gereği kesinlikle reçetesiz satılmaz. Acil servis veya doktordan e-reçete alınmalıdır.",
      en: "STRICT RULE IN TURKEY: Antibiotics CANNOT be sold without a Turkish doctor's prescription. Visit a nearby emergency clinic (Acil Servis) or doctor first.",
      de: "WICHTIGE REGEL IN DER TÜRKEI: Antibiotika sind streng rezeptpflichtig und werden nicht ohne türkisches Arztrezept abgegeben. Bitte zuerst eine Klinik/Notaufnahme aufsuchen.",
      ru: "ВАЖНОЕ ПРАВИЛО В ТУРЦИИ: Антибиотики строго по рецепту турецкого врача (e-Reçete). Без рецепта в аптеке их не продадут — обратитесь к врачу или в Acil Servis.",
      ar: "قاعدة إلزامية في تركيا: يُمنع صرف المضادات الحيوية نهائياً بدون وصفة طبية من طبيب داخل تركيا. يرجى مراجعة أقرب طوارئ (Acil Servis) أولاً.",
    },
  },
];
