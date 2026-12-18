import { TURKEY_DISTRICTS, toTurkishSlug } from "./turkeyDistricts.js";

export type ForeignSeoLang =
  | "en"
  | "de"
  | "ru"
  | "ar"
  | "fr"
  | "fa"
  | "nl"
  | "pl"
  | "uk"
  | "ro"
  | "it"
  | "es"
  | "zh"
  | "ka";

export type SeoLang = "tr" | ForeignSeoLang;

export const FOREIGN_SEO_LANGS: ForeignSeoLang[] = [
  "en",
  "de",
  "ru",
  "ar",
  "fr",
  "fa",
  "nl",
  "pl",
  "uk",
  "ro",
  "it",
  "es",
  "zh",
  "ka",
];

export const ALL_SEO_LANGS: SeoLang[] = ["tr", ...FOREIGN_SEO_LANGS];

export const PRIMARY_SEO_LANGS: SeoLang[] = ["tr", "en", "de", "ar", "ru"];

export function isRtlLang(lang?: string | null): boolean {
  return lang === "ar" || lang === "fa";
}

export const LANG_OG_LOCALE: Record<SeoLang, string> = {
  tr: "tr_TR",
  en: "en_US",
  de: "de_DE",
  ru: "ru_RU",
  ar: "ar_SA",
  fr: "fr_FR",
  fa: "fa_IR",
  nl: "nl_NL",
  pl: "pl_PL",
  uk: "uk_UA",
  ro: "ro_RO",
  it: "it_IT",
  es: "es_ES",
  zh: "zh_CN",
  ka: "ka_GE",
};

export const LANG_BCP47: Record<SeoLang, string> = {
  tr: "tr-TR",
  en: "en-US",
  de: "de-DE",
  ru: "ru-RU",
  ar: "ar-SA",
  fr: "fr-FR",
  fa: "fa-IR",
  nl: "nl-NL",
  pl: "pl-PL",
  uk: "uk-UA",
  ro: "ro-RO",
  it: "it-IT",
  es: "es-ES",
  zh: "zh-CN",
  ka: "ka-GE",
};

export const LANG_AREA_SUFFIX: Record<SeoLang, string> = {
  tr: "nobetci-eczane",
  en: "pharmacy-on-duty",
  de: "notdienst-apotheke",
  ru: "dezhurnaya-apteka",
  ar: "saydaliya-munawaba",
  fr: "pharmacie-de-garde",
  fa: "darookhaneh-shabaneh-roozi",
  nl: "dienstapotheek",
  pl: "apteka-dyzurna",
  uk: "cherhova-apteka",
  ro: "farmacie-de-garda",
  it: "farmacia-di-turno",
  es: "farmacia-de-guardia",
  zh: "24h-pharmacy",
  ka: "morige-aftiaqi",
};

export const TOURIST_GUIDE_PATHS: Record<SeoLang, string> = {
  tr: "/turist-ilac-muadilleri-rehberi",
  en: "/en/turkey-pharmacy-medicine-guide",
  de: "/de/tuerkei-apotheke-medikamente-ratgeber",
  ru: "/ru/apteki-i-analogi-lekarstv-v-turtsii",
  ar: "/ar/dalil-alsaydaliyat-wa-badail-aladwiya-turkiya",
  fr: "/fr/guide-pharmacie-medicaments-turquie",
  fa: "/fa/rahnama-darookhaneh-va-daru-dar-turkiye",
  nl: "/nl/apotheek-en-medicijnen-gids-turkije",
  pl: "/pl/apteka-i-zamienniki-lekow-turcja",
  uk: "/uk/apteki-ta-analohy-likiv-turechchyna",
  ro: "/ro/ghid-farmacie-medicamente-turcia",
  it: "/it/guida-farmacie-medicinali-turchia",
  es: "/es/guia-farmacias-medicamentos-turquia",
  zh: "/zh/turkey-pharmacy-medicine-guide",
  ka: "/ka/turqeti-aftiaqi-da-tsamlebis-gzamkvlevi",
};

export const LANG_HOME_PATHS: Record<SeoLang, string> = {
  tr: "/",
  en: "/en",
  de: "/de",
  ru: "/ru",
  ar: "/ar",
  fr: "/fr",
  fa: "/fa",
  nl: "/nl",
  pl: "/pl",
  uk: "/uk",
  ro: "/ro",
  it: "/it",
  es: "/es",
  zh: "/zh",
  ka: "/ka",
};

export type LocalizedLabelMap = Record<ForeignSeoLang, string>;

type CompactOverrideMap = Partial<Record<ForeignSeoLang, string>>;

function makeLabels(en: string, overrides: CompactOverrideMap = {}): LocalizedLabelMap {
  return {
    en,
    de: overrides.de ?? en,
    ru: overrides.ru ?? en,
    ar: overrides.ar ?? en,
    fr: overrides.fr ?? en,
    fa: overrides.fa ?? overrides.ar ?? en,
    nl: overrides.nl ?? en,
    pl: overrides.pl ?? en,
    uk: overrides.uk ?? overrides.ru ?? en,
    ro: overrides.ro ?? en,
    it: overrides.it ?? en,
    es: overrides.es ?? en,
    zh: overrides.zh ?? en,
    ka: overrides.ka ?? en,
  };
}

// High-traffic tourist & expat provinces in Turkey (36 provinces across all 14 foreign languages)
export const TOURIST_CITY_NAMES: Record<string, LocalizedLabelMap> = {
  istanbul: makeLabels("Istanbul", {
    ru: "Стамбул",
    ar: "إسطنبول",
    fa: "استانبول",
    pl: "Stambuł",
    uk: "Стамбул",
    es: "Estambul",
    zh: "伊斯坦布尔",
    ka: "სტამბოლი",
  }),
  antalya: makeLabels("Antalya", {
    ru: "Анталья",
    ar: "أنطاليا",
    fa: "آنتالیا",
    uk: "Анталія",
    zh: "安塔利亚",
    ka: "ანტალია",
  }),
  izmir: makeLabels("Izmir", {
    ru: "Измир",
    ar: "إزمير",
    fa: "ازمیر",
    uk: "Ізмір",
    es: "Esmirna",
    zh: "伊兹密尔",
    ka: "იზმირი",
  }),
  ankara: makeLabels("Ankara", {
    ru: "Анкара",
    ar: "أنقرة",
    fa: "آنکارا",
    uk: "Анкара",
    zh: "安卡拉",
    ka: "ანკარა",
  }),
  mugla: makeLabels("Mugla", {
    ru: "Мугла",
    ar: "موغلا",
    fa: "موغلا",
    uk: "Мугла",
    zh: "穆拉",
    ka: "მუღლა",
  }),
  bursa: makeLabels("Bursa", {
    ru: "Бурса",
    ar: "بورصة",
    fa: "بورسا",
    uk: "Бурса",
    zh: "布尔萨",
    ka: "ბურსა",
  }),
  aydin: makeLabels("Aydin", {
    ru: "Айдын",
    ar: "أيدين",
    fa: "آیدین",
    uk: "Айдин",
    zh: "艾登",
    ka: "აიდინი",
  }),
  trabzon: makeLabels("Trabzon", {
    ru: "Трабзон",
    ar: "طرابزون",
    fa: "ترابزون",
    uk: "Трабзон",
    zh: "特拉布宗",
    ka: "ტრაპიზონი",
  }),
  yalova: makeLabels("Yalova", {
    ru: "Ялова",
    ar: "يلوا",
    fa: "یالووا",
    uk: "Ялова",
    zh: "亚洛瓦",
    ka: "იალოვა",
  }),
  sakarya: makeLabels("Sakarya", {
    ru: "Сакарья",
    ar: "سكاريا",
    fa: "ساکاریا",
    uk: "Сакар'я",
    zh: "萨卡里亚",
    ka: "საქარია",
  }),
  kocaeli: makeLabels("Kocaeli", {
    ru: "Коджаэли",
    ar: "كوجالي",
    fa: "قوجاایلی",
    uk: "Коджаелі",
    zh: "科贾埃利",
    ka: "ქოჯაელი",
  }),
  mersin: makeLabels("Mersin", {
    ru: "Мерсин",
    ar: "مرسين",
    fa: "مرسین",
    uk: "Мерсін",
    zh: "梅尔辛",
    ka: "მერსინი",
  }),
  adana: makeLabels("Adana", {
    ru: "Адана",
    ar: "أضنة",
    fa: "آدانا",
    uk: "Адана",
    zh: "阿达纳",
    ka: "ადანა",
  }),
  nevsehir: makeLabels("Nevsehir (Cappadocia)", {
    de: "Nevsehir (Kappadokien)",
    fr: "Nevsehir (Cappadoce)",
    nl: "Nevsehir (Cappadocië)",
    pl: "Nevsehir (Kapadocja)",
    ro: "Nevsehir (Capadocia)",
    it: "Nevsehir (Cappadocia)",
    es: "Nevsehir (Capadocia)",
    ru: "Невшехир (Каппадокия)",
    uk: "Невшехір (Каппадокія)",
    ar: "نيفشهير (كابادوكيا)",
    fa: "نوشهیر (کاپادوکیه)",
    zh: "内夫谢希尔（卡帕多奇亚）",
    ka: "ნევშეჰირი (კაპადოკია)",
  }),
  denizli: makeLabels("Denizli (Pamukkale)", {
    ru: "Денизли (Памуккале)",
    uk: "Денізлі (Памуккале)",
    ar: "دنيزلي (باموكالي)",
    fa: "دنیزلی (پاموک‌کاله)",
    zh: "代尼兹利（棉花堡）",
    ka: "დენიზლი (პამუკალე)",
  }),
  balikesir: makeLabels("Balikesir", {
    ru: "Балыкесир",
    uk: "Баликесір",
    ar: "باليكسير",
    fa: "بالیکسیر",
    zh: "巴勒克埃西尔",
    ka: "ბალიქესირი",
  }),
  canakkale: makeLabels("Canakkale", {
    ru: "Чанаккале",
    uk: "Чанаккале",
    ar: "جناق قلعة",
    fa: "چاناق‌قلعه",
    zh: "恰纳卡莱",
    ka: "ჩანაქკალე",
  }),
  edirne: makeLabels("Edirne", {
    ru: "Эдирне",
    uk: "Едірне",
    ar: "أدرنة",
    fa: "ادیرنه",
    zh: "埃迪尔内",
    ka: "ედირნე",
  }),
  tekirdag: makeLabels("Tekirdag", {
    ru: "Текирдаг",
    uk: "Текірдаг",
    ar: "تكيرداغ",
    fa: "تکیرداغ",
    zh: "泰基尔达",
    ka: "თექირდაღი",
  }),
  gaziantep: makeLabels("Gaziantep", {
    ru: "Газиантеп",
    uk: "Газіантеп",
    ar: "غازي عنتاب",
    fa: "غازی‌عینتاب",
    zh: "加济安泰普",
    ka: "გაზიანთეფი",
  }),
  konya: makeLabels("Konya", {
    ru: "Конья",
    uk: "Конья",
    ar: "قونيا",
    fa: "قونیه",
    zh: "科尼亚",
    ka: "კონია",
  }),
  kayseri: makeLabels("Kayseri", {
    ru: "Кайсери",
    uk: "Кайсері",
    ar: "قيصري",
    fa: "قیصریه",
    zh: "开塞利",
    ka: "კაისერი",
  }),
  samsun: makeLabels("Samsun", {
    ru: "Самсун",
    uk: "Самсун",
    ar: "سامسون",
    fa: "سامسون",
    zh: "萨姆松",
    ka: "სამსუნი",
  }),
  rize: makeLabels("Rize", {
    ru: "Ризе",
    uk: "Різе",
    ar: "ريزا",
    fa: "ریزه",
    zh: "里泽",
    ka: "რიზე",
  }),
  ordu: makeLabels("Ordu", {
    ru: "Орду",
    uk: "Орду",
    ar: "أوردو",
    fa: "اردو",
    zh: "奥尔杜",
    ka: "ორდუ",
  }),
  hatay: makeLabels("Hatay", {
    ru: "Хатай",
    uk: "Хатай",
    ar: "هاتاي",
    fa: "هاتای",
    zh: "哈塔伊",
    ka: "ჰათაი",
  }),
  eskisehir: makeLabels("Eskisehir", {
    ru: "Эскишехир",
    uk: "Ескішехір",
    ar: "إسكي شهير",
    fa: "اسکی‌شهر",
    zh: "埃斯基谢希尔",
    ka: "ესქიშეჰირი",
  }),
  isparta: makeLabels("Isparta", {
    ru: "Ыспарта",
    uk: "Испарта",
    ar: "إسبارطة",
    fa: "اسپارتا",
    zh: "伊斯帕尔塔",
    ka: "ისპარტა",
  }),
  sanliurfa: makeLabels("Sanliurfa (Urfa)", {
    ru: "Шанлыурфа (Урфа)",
    uk: "Шанлиурфа (Урфа)",
    ar: "أورفا (شانلي أورفا)",
    fa: "شانلی‌اورفا (اورفا)",
    zh: "尚勒乌尔法",
    ka: "შანლიურფა",
  }),
  mardin: makeLabels("Mardin", {
    ru: "Мардин",
    uk: "Мардін",
    ar: "ماردين",
    fa: "ماردین",
    zh: "马尔丁",
    ka: "მარდინი",
  }),
  diyarbakir: makeLabels("Diyarbakir", {
    ru: "Диярбакыр",
    uk: "Діярбакир",
    ar: "ديار بكر",
    fa: "دیاربکر",
    zh: "迪亚巴克尔",
    ka: "დიარბაქირი",
  }),
  van: makeLabels("Van", {
    ru: "Ван",
    uk: "Ван",
    ar: "فان",
    fa: "وان",
    zh: "凡城",
    ka: "ვანი",
  }),
  erzurum: makeLabels("Erzurum", {
    ru: "Эрзурум",
    uk: "Ерзурум",
    ar: "أرضروم",
    fa: "ارزروم",
    zh: "埃尔祖鲁姆",
    ka: "ერზურუმი",
  }),
  malatya: makeLabels("Malatya", {
    ru: "Малатья",
    uk: "Малатья",
    ar: "ملاطية",
    fa: "ملطیه",
    zh: "马拉蒂亚",
    ka: "მალათია",
  }),
  kahramanmaras: makeLabels("Kahramanmaras", {
    ru: "Кахраманмараш",
    uk: "Кахраманмараш",
    ar: "كهرمان مرعش",
    fa: "قهرمان‌مرعش",
    zh: "卡赫拉曼马拉什",
    ka: "ქაჰრამანმარაში",
  }),
  afyonkarahisar: makeLabels("Afyonkarahisar", {
    ru: "Афьонкарахисар",
    uk: "Афйонкарахісар",
    ar: "أفيون قره حصار",
    fa: "افیون‌قره‌حصار",
    zh: "阿菲永卡拉希萨尔",
    ka: "აფიონყარაჰისარი",
  }),
};

// High-traffic tourist & expat districts (63 districts) with localized names across all 14 foreign languages
export const TOURIST_DISTRICTS: Array<{
  citySlug: string;
  districtTr: string;
  districtSlug: string;
  labels: LocalizedLabelMap;
}> = [
  // Istanbul
  {
    citySlug: "istanbul",
    districtTr: "Fatih",
    districtSlug: "fatih",
    labels: makeLabels("Fatih (Sultanahmet)", {
      ru: "Фатих (Султанахмет)",
      uk: "Фатіх (Султанахмет)",
      ar: "الفاتح (السلطان أحمد)",
      fa: "فاتح (سلطان‌احمد)",
      zh: "法蒂赫（苏丹艾哈迈德）",
      ka: "ფათიჰი (სულთანაჰმეტი)",
    }),
  },
  {
    citySlug: "istanbul",
    districtTr: "Beyoğlu",
    districtSlug: "beyoglu",
    labels: makeLabels("Beyoglu (Taksim)", {
      ru: "Бейоглу (Таксим)",
      uk: "Бейоглу (Таксім)",
      ar: "بيوغلو (تقسيم)",
      fa: "بی‌اوغلو (تکسیم)",
      zh: "贝伊奥卢（塔克西姆）",
      ka: "ბეიოღლუ (თაქსიმი)",
    }),
  },
  { citySlug: "istanbul", districtTr: "Şişli", districtSlug: "sisli", labels: makeLabels("Sisli", { ru: "Шишли", uk: "Шішлі", ar: "شيشلي", fa: "شیشلی", zh: "希什利", ka: "შიშლი" }) },
  { citySlug: "istanbul", districtTr: "Beşiktaş", districtSlug: "besiktas", labels: makeLabels("Besiktas", { ru: "Бешикташ", uk: "Бешикташ", ar: "بشكتاش", fa: "بشیکتاش", zh: "贝西克塔什", ka: "ბეშიქთაში" }) },
  { citySlug: "istanbul", districtTr: "Kadıköy", districtSlug: "kadikoy", labels: makeLabels("Kadikoy", { ru: "Кадыкёй", uk: "Кадикьой", ar: "كاديكوي", fa: "کادیکوی", zh: "卡德柯伊", ka: "ქადიქოი" }) },
  { citySlug: "istanbul", districtTr: "Üsküdar", districtSlug: "uskudar", labels: makeLabels("Uskudar", { ru: "Ускюдар", uk: "Ускюдар", ar: "أسكودار", fa: "اسکودار", zh: "于斯屈达尔", ka: "უსქუდარი" }) },
  { citySlug: "istanbul", districtTr: "Bakırköy", districtSlug: "bakirkoy", labels: makeLabels("Bakirkoy", { ru: "Бакыркёй", uk: "Бакиркьой", ar: "باكيركوي", fa: "باکرکوی", zh: "巴克尔柯伊", ka: "ბაქირქოი" }) },
  { citySlug: "istanbul", districtTr: "Sarıyer", districtSlug: "sariyer", labels: makeLabels("Sariyer", { ru: "Сарыер", uk: "Сариєр", ar: "ساريير", fa: "ساری‌یر", zh: "萨勒耶尔", ka: "სარიერი" }) },
  { citySlug: "istanbul", districtTr: "Başakşehir", districtSlug: "basaksehir", labels: makeLabels("Basaksehir", { ru: "Башакшехир", uk: "Башакшехір", ar: "باشاك شهير", fa: "باشاک‌شهیر", zh: "巴沙克谢希尔", ka: "ბაშაქშეჰირი" }) },
  { citySlug: "istanbul", districtTr: "Esenyurt", districtSlug: "esenyurt", labels: makeLabels("Esenyurt", { ru: "Эсеньюрт", uk: "Есеньюрт", ar: "إسنيورت", fa: "اسنیورت", zh: "埃森尤尔特", ka: "ესენიურთი" }) },
  { citySlug: "istanbul", districtTr: "Beylikdüzü", districtSlug: "beylikduzu", labels: makeLabels("Beylikduzu", { ru: "Бейликдюзю", uk: "Бейлікдюзю", ar: "بيليك دوزو", fa: "بیلیک‌دوزو", zh: "贝伊利克杜祖", ka: "ბეილიქდუზუ" }) },
  { citySlug: "istanbul", districtTr: "Ataşehir", districtSlug: "atasehir", labels: makeLabels("Atasehir", { ru: "Аташехир", uk: "Аташехір", ar: "أتاشهير", fa: "آتاشهیر", zh: "阿塔谢希尔", ka: "ათაშეჰირი" }) },
  { citySlug: "istanbul", districtTr: "Pendik", districtSlug: "pendik", labels: makeLabels("Pendik", { ru: "Пендик", uk: "Пендік", ar: "بنديك", fa: "پندیک", zh: "彭迪克", ka: "ფენდიქი" }) },
  { citySlug: "istanbul", districtTr: "Bahçelievler", districtSlug: "bahcelievler", labels: makeLabels("Bahcelievler", { ru: "Бахчелиэвлер", uk: "Бахчеліевлер", ar: "باهتشيلي إيفلار", fa: "باهچلی‌اولر", zh: "巴赫切利埃夫莱尔" }) },
  { citySlug: "istanbul", districtTr: "Avcılar", districtSlug: "avcilar", labels: makeLabels("Avcilar", { ru: "Авджылар", uk: "Авджилар", ar: "أفجلار", fa: "آوجیلار", zh: "阿夫哲拉尔" }) },
  { citySlug: "istanbul", districtTr: "Kağıthane", districtSlug: "kagithane", labels: makeLabels("Kagithane", { ru: "Кягытхане", uk: "Кягитхане", ar: "كاغيت هانه", fa: "کاغیت‌خانه", zh: "卡厄特哈内" }) },
  // Antalya
  { citySlug: "antalya", districtTr: "Alanya", districtSlug: "alanya", labels: makeLabels("Alanya", { ru: "Аланья", uk: "Аланія", ar: "ألانيا", fa: "آلانیا", zh: "阿拉尼亚", ka: "ალანია" }) },
  { citySlug: "antalya", districtTr: "Kemer", districtSlug: "kemer", labels: makeLabels("Kemer", { ru: "Кемер", uk: "Кемер", ar: "كيمير", fa: "کمر", zh: "凯梅尔", ka: "ქემერი" }) },
  { citySlug: "antalya", districtTr: "Manavgat", districtSlug: "manavgat", labels: makeLabels("Manavgat (Side)", { ru: "Манавгат (Сиде)", uk: "Манавгат (Сіде)", ar: "مانافغات (سيدي)", fa: "ماناوگات (سیده)", zh: "马纳夫加特（西代）", ka: "მანავგათი (სიდე)" }) },
  { citySlug: "antalya", districtTr: "Serik", districtSlug: "serik", labels: makeLabels("Serik (Belek)", { ru: "Серик (Белек)", uk: "Серік (Белек)", ar: "سيريك (بيليك)", fa: "سریک (بلک)", zh: "塞里克（贝莱克）", ka: "სერიქი (ბელექი)" }) },
  { citySlug: "antalya", districtTr: "Muratpaşa", districtSlug: "muratpasa", labels: makeLabels("Muratpasa (Lara)", { ru: "Муратпаша (Лара)", uk: "Муратпаша (Лара)", ar: "مراد باشا (لارا)", fa: "مرادپاشا (لارا)", zh: "穆拉特帕夏（拉拉）", ka: "მურათფაშა (ლარა)" }) },
  { citySlug: "antalya", districtTr: "Konyaaltı", districtSlug: "konyaalti", labels: makeLabels("Konyaalti", { ru: "Коньяалты", uk: "Коньяалти", ar: "كونيالتي", fa: "کونیالتی", zh: "科尼亚阿尔特", ka: "ქონიაალთი" }) },
  { citySlug: "antalya", districtTr: "Kaş", districtSlug: "kas", labels: makeLabels("Kas (Kalkan)", { ru: "Каш (Калкан)", uk: "Каш (Калкан)", ar: "كاش", fa: "کاش (کالکان)", zh: "卡什", ka: "ქაში" }) },
  { citySlug: "antalya", districtTr: "Kepez", districtSlug: "kepez", labels: makeLabels("Kepez", { ru: "Кепез", uk: "Кепез", ar: "كيبيز", fa: "کپز", zh: "凯佩兹", ka: "ქეფეზი" }) },
  { citySlug: "antalya", districtTr: "Gazipaşa", districtSlug: "gazipasa", labels: makeLabels("Gazipasa", { ru: "Газипаша", uk: "Газіпаша", ar: "غازي باشا", fa: "غازی‌پاشا", zh: "加济帕夏" }) },
  { citySlug: "antalya", districtTr: "Kumluca", districtSlug: "kumluca", labels: makeLabels("Kumluca", { ru: "Кумлуджа", uk: "Кумлуджа", ar: "كوملوجا", fa: "کوملوجا", zh: "库姆卢贾" }) },
  // Mugla
  { citySlug: "mugla", districtTr: "Bodrum", districtSlug: "bodrum", labels: makeLabels("Bodrum", { ru: "Бодрум", uk: "Бодрум", ar: "بودروم", fa: "بدروم", zh: "博德鲁姆", ka: "ბოდრუმი" }) },
  { citySlug: "mugla", districtTr: "Marmaris", districtSlug: "marmaris", labels: makeLabels("Marmaris", { ru: "Мармарис", uk: "Мармарис", ar: "مارماريس", fa: "مارماریس", zh: "马尔马里斯", ka: "მარმარისი" }) },
  { citySlug: "mugla", districtTr: "Fethiye", districtSlug: "fethiye", labels: makeLabels("Fethiye (Oludeniz)", { ru: "Фетхие (Олюдениз)", uk: "Фетхіє (Олюденіз)", ar: "فتحية", fa: "فتحیه (اولودنیز)", zh: "费特希耶（厄吕代尼兹）", ka: "ფეთჰიე" }) },
  { citySlug: "mugla", districtTr: "Datça", districtSlug: "datca", labels: makeLabels("Datca", { ru: "Датча", uk: "Датча", ar: "داتشا", fa: "داتچا", zh: "达特恰" }) },
  { citySlug: "mugla", districtTr: "Ortaca", districtSlug: "ortaca", labels: makeLabels("Ortaca (Dalyan)", { ru: "Ортаджа (Дальян)", uk: "Ортаджа (Дальян)", ar: "أورتاجا", fa: "اورتاجا (دالیان)", zh: "奥尔塔贾" }) },
  { citySlug: "mugla", districtTr: "Dalaman", districtSlug: "dalaman", labels: makeLabels("Dalaman", { ru: "Даламан", uk: "Даламан", ar: "دالامان", fa: "دالامان", zh: "达拉曼" }) },
  { citySlug: "mugla", districtTr: "Milas", districtSlug: "milas", labels: makeLabels("Milas", { ru: "Милас", uk: "Мілас", ar: "ميلاس", fa: "میلاس", zh: "米拉斯" }) },
  // Aydin
  { citySlug: "aydin", districtTr: "Kuşadası", districtSlug: "kusadasi", labels: makeLabels("Kusadasi", { ru: "Кушадасы", uk: "Кушадаси", ar: "كوشاداسي", fa: "کوش‌آداسی", zh: "库萨达斯", ka: "ქუშადასი" }) },
  { citySlug: "aydin", districtTr: "Didim", districtSlug: "didim", labels: makeLabels("Didim (Altinkum)", { ru: "Дидим", uk: "Дідім", ar: "ديديم", fa: "دیدیم", zh: "迪迪姆" }) },
  // Izmir
  { citySlug: "izmir", districtTr: "Çeşme", districtSlug: "cesme", labels: makeLabels("Cesme (Alacati)", { ru: "Чешме (Алачаты)", uk: "Чешме (Алачати)", ar: "تشيشمي", fa: "چشمه (آلاچاتی)", zh: "切什梅", ka: "ჩეშმე" }) },
  { citySlug: "izmir", districtTr: "Konak", districtSlug: "konak", labels: makeLabels("Konak", { ru: "Конак", uk: "Конак", ar: "كوناك", fa: "کوناک", zh: "科纳克" }) },
  { citySlug: "izmir", districtTr: "Karşıyaka", districtSlug: "karsiyaka", labels: makeLabels("Karsiyaka", { ru: "Каршияка", uk: "Каршияка", ar: "كارشياكا", fa: "کارشی‌یاکا", zh: "卡尔舍亚卡" }) },
  { citySlug: "izmir", districtTr: "Bornova", districtSlug: "bornova", labels: makeLabels("Bornova", { ru: "Борнова", uk: "Борнова", ar: "بورنوفا", fa: "بورنووا", zh: "博尔诺瓦" }) },
  { citySlug: "izmir", districtTr: "Urla", districtSlug: "urla", labels: makeLabels("Urla", { ru: "Урла", uk: "Урла", ar: "أورلا", fa: "اورلا", zh: "乌尔拉" }) },
  { citySlug: "izmir", districtTr: "Seferihisar", districtSlug: "seferihisar", labels: makeLabels("Seferihisar", { ru: "Сеферихисар", uk: "Сеферіхісар", ar: "سيفري حصار", fa: "سفری‌حصار", zh: "塞费里希萨尔" }) },
  {
    citySlug: "izmir",
    districtTr: "Selçuk",
    districtSlug: "selcuk",
    labels: makeLabels("Selcuk (Ephesus)", {
      de: "Selcuk (Ephesos)",
      fr: "Selcuk (Éphèse)",
      it: "Selcuk (Efeso)",
      es: "Selcuk (Éfeso)",
      pl: "Selcuk (Efez)",
      ro: "Selcuk (Efes)",
      ru: "Сельчук (Эфес)",
      uk: "Сельчук (Ефес)",
      ar: "سلجوق (أفسس)",
      fa: "سلجوک (افسوس)",
      zh: "塞尔丘克（以弗所）",
    }),
  },
  // Bursa
  { citySlug: "bursa", districtTr: "Osmangazi", districtSlug: "osmangazi", labels: makeLabels("Osmangazi", { ru: "Османгази", uk: "Османгазі", ar: "عثمان غازي", fa: "عثمان‌غازی", zh: "奥斯曼加齐" }) },
  { citySlug: "bursa", districtTr: "Nilüfer", districtSlug: "nilufer", labels: makeLabels("Nilufer", { ru: "Нилюфер", uk: "Нілюфер", ar: "نيلوفر", fa: "نیلوفر", zh: "尼吕费尔" }) },
  { citySlug: "bursa", districtTr: "Yıldırım", districtSlug: "yildirim", labels: makeLabels("Yildirim", { ru: "Йылдырым", uk: "Йилдирим", ar: "يلدريم", fa: "یلدریم", zh: "耶尔德勒姆" }) },
  { citySlug: "bursa", districtTr: "Mudanya", districtSlug: "mudanya", labels: makeLabels("Mudanya", { ru: "Муданья", uk: "Муданья", ar: "مودانيا", fa: "مودانیا", zh: "穆达尼亚" }) },
  // Trabzon
  { citySlug: "trabzon", districtTr: "Ortahisar", districtSlug: "ortahisar", labels: makeLabels("Ortahisar (Trabzon Center)", { ru: "Ортахисар", uk: "Ортахісар", ar: "أورتاهيسار (مركز طرابزون)", fa: "اورتاحصار (مرکز ترابزون)", zh: "奥尔塔希萨尔", ka: "ორთაჰისარი" }) },
  { citySlug: "trabzon", districtTr: "Çaykara", districtSlug: "caykara", labels: makeLabels("Caykara (Uzungol)", { ru: "Чайкара (Узунгёль)", uk: "Чайкара (Узунгьоль)", ar: "تشايكارا (أوزنجول)", fa: "چایکارا (اوزون‌گول)", zh: "柴卡拉（乌宗湖）", ka: "ჩაიქარა (უზუნგოლი)" }) },
  { citySlug: "trabzon", districtTr: "Akçaabat", districtSlug: "akcaabat", labels: makeLabels("Akcaabat", { ru: "Акчаабат", uk: "Акчаабат", ar: "أكشابات", fa: "آکچاآباد", zh: "阿克恰阿巴特", ka: "აქჩააბათი" }) },
  { citySlug: "trabzon", districtTr: "Yomra", districtSlug: "yomra", labels: makeLabels("Yomra", { ru: "Йомра", uk: "Йомра", ar: "يومرا", fa: "یومرا", zh: "约姆拉", ka: "იომრა" }) },
  // Sakarya & Yalova
  { citySlug: "sakarya", districtTr: "Sapanca", districtSlug: "sapanca", labels: makeLabels("Sapanca", { ru: "Сапанджа", uk: "Сапанджа", ar: "صبنجة", fa: "ساپانجا", zh: "萨潘贾" }) },
  {
    citySlug: "yalova",
    districtTr: "Merkez",
    districtSlug: "merkez",
    labels: makeLabels("Yalova Center", {
      de: "Yalova Zentrum",
      fr: "Yalova Centre",
      nl: "Yalova Centrum",
      es: "Yalova Centro",
      it: "Yalova Centro",
      ro: "Yalova Centru",
      ru: "Ялова Центр",
      uk: "Ялова Центр",
      ar: "مركز يلوا",
      fa: "مرکز یالووا",
      zh: "亚洛瓦市中心",
    }),
  },
  { citySlug: "yalova", districtTr: "Termal", districtSlug: "termal", labels: makeLabels("Termal", { ru: "Термаль", uk: "Термаль", ar: "تيرمال", fa: "ترمال", zh: "泰尔马尔" }) },
  { citySlug: "yalova", districtTr: "Çınarcık", districtSlug: "cinarcik", labels: makeLabels("Cinarcik", { ru: "Чынарджык", uk: "Чинарджик", ar: "تشينارجيك", fa: "چینارجیک", zh: "彻纳尔哲克" }) },
  // Cappadocia & Pamukkale & Mersin & Ankara
  {
    citySlug: "nevsehir",
    districtTr: "Ürgüp",
    districtSlug: "urgup",
    labels: makeLabels("Urgup (Cappadocia)", {
      de: "Urgup (Kappadokien)",
      fr: "Urgup (Cappadoce)",
      pl: "Urgup (Kapadocja)",
      ro: "Urgup (Capadocia)",
      it: "Urgup (Cappadocia)",
      es: "Urgup (Capadocia)",
      ru: "Ургюп (Каппадокия)",
      uk: "Ургюп (Каппадокія)",
      ar: "أورغوب (كابادوكيا)",
      fa: "اورگوپ (کاپادوکیه)",
      zh: "于尔居普（卡帕多奇亚）",
    }),
  },
  { citySlug: "nevsehir", districtTr: "Avanos", districtSlug: "avanos", labels: makeLabels("Avanos", { ru: "Аванос", uk: "Аванос", ar: "أفانوس", fa: "آوانوس", zh: "阿瓦诺斯" }) },
  { citySlug: "denizli", districtTr: "Pamukkale", districtSlug: "pamukkale", labels: makeLabels("Pamukkale", { ru: "Памуккале", uk: "Памуккале", ar: "باموكالي", fa: "پاموک‌کاله", zh: "棉花堡" }) },
  { citySlug: "ankara", districtTr: "Çankaya", districtSlug: "cankaya", labels: makeLabels("Cankaya", { ru: "Чанкая", uk: "Чанкая", ar: "تشانكايا", fa: "چانکایا", zh: "昌卡亚" }) },
  { citySlug: "ankara", districtTr: "Keçiören", districtSlug: "kecioren", labels: makeLabels("Kecioren", { ru: "Кечиорен", uk: "Кечіорен", ar: "كيتشي أورين", fa: "کچی‌اورن", zh: "凯奇厄伦" }) },
  { citySlug: "mersin", districtTr: "Mezitli", districtSlug: "mezitli", labels: makeLabels("Mezitli", { ru: "Мезитли", uk: "Мезітлі", ar: "ميزيتلي", fa: "مزیتلی", zh: "梅济特利" }) },
  { citySlug: "mersin", districtTr: "Yenişehir", districtSlug: "yenisehir", labels: makeLabels("Yenisehir", { ru: "Енишехир", uk: "Єнішіхір", ar: "يني شهير", fa: "ینی‌شهیر", zh: "耶尼谢希尔" }) },
  { citySlug: "balikesir", districtTr: "Ayvalık", districtSlug: "ayvalik", labels: makeLabels("Ayvalik", { ru: "Айвалык", uk: "Айвалик", ar: "أيفاليك", fa: "آیوالیک", zh: "艾瓦勒克" }) },
  // Urfa, Gaziantep, Adana, Konya
  { citySlug: "sanliurfa", districtTr: "Haliliye", districtSlug: "haliliye", labels: makeLabels("Haliliye (Urfa Center)", { de: "Haliliye (Urfa Zentrum)", ru: "Халилие (Урфа)", uk: "Халіліє (Урфа)", ar: "خليلية (أورفا)", fa: "خلیلیه (اورفا)", zh: "哈利利耶（乌尔法）" }) },
  { citySlug: "sanliurfa", districtTr: "Eyyübiye", districtSlug: "eyyubiye", labels: makeLabels("Eyyubiye", { ru: "Эйюбие", uk: "Ейюбіє", ar: "أيوبيه (أورفا)", fa: "ایوبیه", zh: "埃尤比耶" }) },
  { citySlug: "sanliurfa", districtTr: "Karaköprü", districtSlug: "karakopru", labels: makeLabels("Karakopru", { de: "Karaköprü", ru: "Каракёпрю", uk: "Каракьопрю", ar: "قره كوبرو", fa: "قره‌کوپرو", zh: "卡拉科普吕" }) },
  { citySlug: "gaziantep", districtTr: "Şahinbey", districtSlug: "sahinbey", labels: makeLabels("Sahinbey", { ru: "Шахинбей", uk: "Шахінбей", ar: "شاهين بيه", fa: "شاهین‌بی", zh: "沙欣贝伊" }) },
  { citySlug: "gaziantep", districtTr: "Şehitkamil", districtSlug: "sehitkamil", labels: makeLabels("Sehitkamil", { ru: "Шехиткамиль", uk: "Шехіткаміль", ar: "شهيد كامل", fa: "شهیدکامل", zh: "谢希特卡米尔" }) },
  { citySlug: "adana", districtTr: "Seyhan", districtSlug: "seyhan", labels: makeLabels("Seyhan", { ru: "Сейхан", uk: "Сейхан", ar: "سيهان", fa: "سیحان", zh: "塞伊汉" }) },
  { citySlug: "konya", districtTr: "Selçuklu", districtSlug: "selcuklu", labels: makeLabels("Selcuklu", { ru: "Сельчуклу", uk: "Сельчуклу", ar: "سلجوقلو", fa: "سلجوقلو", zh: "塞尔柱克卢" }) },
];

export function isForeignSeoLang(val?: string | null): val is ForeignSeoLang {
  return Boolean(val && (FOREIGN_SEO_LANGS as string[]).includes(val));
}

export function isSeoLang(val?: string | null): val is SeoLang {
  return Boolean(val && (ALL_SEO_LANGS as string[]).includes(val));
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
  for (const l of FOREIGN_SEO_LANGS) {
    if (clean === `/${l}` || clean.startsWith(`/${l}/`)) return l;
  }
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
  // English high-search queries
  "/en/pharmacy-near-me": "en",
  "/en/24-hour-pharmacy": "en",
  "/en/pharmacy-on-duty-near-me": "en",
  // Arabic high-search queries
  "/ar/aqrab-saydaliya-munawaba": "ar",
  "/ar/saydaliya-munawaba": "ar",
  // French high-search queries
  "/fr/pharmacie-de-garde": "fr",
  "/fr/pharmacie-ouverte-turquie": "fr",
  // Persian (Farsi) high-search queries
  "/fa/darookhaneh-shabaneh-roozi": "fa",
  "/fa/nazdiktarin-darookhaneh": "fa",
  // Dutch high-search queries
  "/nl/dienstapotheek-turkije": "nl",
  "/nl/apotheek-in-de-buurt": "nl",
  // Polish high-search queries
  "/pl/apteka-dyzurna-turcja": "pl",
  "/pl/apteka-calodobowa": "pl",
  // Ukrainian high-search queries
  "/uk/cherhova-apteka-turechchyna": "uk",
  "/uk/tsilodobova-apteka": "uk",
  // Romanian high-search queries
  "/ro/farmacie-de-garda-turcia": "ro",
  "/ro/farmacie-non-stop": "ro",
  // Italian high-search queries
  "/it/farmacia-di-turno-turchia": "it",
  "/it/farmacia-aperta-ora": "it",
  // Spanish high-search queries
  "/es/farmacia-de-guardia-turquia": "es",
  "/es/farmacia-24-horas": "es",
  // Chinese high-search queries
  "/zh/turkey-24h-pharmacy": "zh",
  "/zh/pharmacy-near-me": "zh",
  // Georgian high-search queries
  "/ka/morige-aftiaqi-turqeti": "ka",
  "/ka/24-saatiani-aftiaqi": "ka",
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

function makeLandmarkLabels(
  tr: string,
  en: string,
  overrides: CompactOverrideMap = {}
): Record<SeoLang, string> {
  return {
    tr,
    ...makeLabels(en, overrides),
  };
}

// 24 High-Intent Resorts, Neighborhoods & Airports in Turkey (15 languages = 360 micro-landing pages)
export const TOURIST_LANDMARKS: TouristLandmark[] = [
  {
    slug: "istanbul-havalimani",
    citySlug: "istanbul",
    cityTr: "İstanbul",
    districtTr: "Arnavutköy",
    districtSlug: "arnavutkoy",
    labels: makeLandmarkLabels("İstanbul Havalimanı (IST)", "Istanbul Airport (IST)", {
      de: "Flughafen Istanbul (IST)",
      fr: "Aéroport d'Istanbul (IST)",
      nl: "Luchthaven Istanbul (IST)",
      pl: "Lotnisko Stambuł (IST)",
      ro: "Aeroportul Istanbul (IST)",
      it: "Aeroporto di Istanbul (IST)",
      es: "Aeropuerto de Estambul (IST)",
      ru: "Аэропорт Стамбул (IST)",
      uk: "Аеропорт Стамбул (IST)",
      ar: "مطار إسطنبول (IST)",
      fa: "فرودگاه استانبول (IST)",
      zh: "伊斯坦布尔机场 (IST)",
      ka: "სტამბოლის აეროპორტი (IST)",
    }),
  },
  {
    slug: "sabiha-gokcen-havalimani",
    citySlug: "istanbul",
    cityTr: "İstanbul",
    districtTr: "Pendik",
    districtSlug: "pendik",
    labels: makeLandmarkLabels("Sabiha Gökçen Havalimanı (SAW)", "Sabiha Gokcen Airport (SAW)", {
      de: "Flughafen Sabiha Gökçen (SAW)",
      fr: "Aéroport Sabiha Gökçen (SAW)",
      nl: "Luchthaven Sabiha Gökçen (SAW)",
      pl: "Lotnisko Sabiha Gökçen (SAW)",
      ro: "Aeroportul Sabiha Gökçen (SAW)",
      it: "Aeroporto Sabiha Gökçen (SAW)",
      es: "Aeropuerto Sabiha Gökçen (SAW)",
      ru: "Аэропорт Сабиха Гёкчен (SAW)",
      uk: "Аеропорт Сабіха Гьокчен (SAW)",
      ar: "مطار صبيحة كوكجن (SAW)",
      fa: "فرودگاه سابیها گوکچن (SAW)",
      zh: "萨比哈·格克琴机场 (SAW)",
      ka: "საბიჰა გოქჩენის აეროპორტი (SAW)",
    }),
  },
  {
    slug: "taksim",
    citySlug: "istanbul",
    cityTr: "İstanbul",
    districtTr: "Beyoğlu",
    districtSlug: "beyoglu",
    labels: makeLandmarkLabels("Taksim", "Taksim Square, Istanbul", {
      de: "Taksim, Istanbul",
      fr: "Place Taksim, Istanbul",
      nl: "Taksimplein, Istanbul",
      pl: "Plac Taksim, Stambuł",
      ro: "Piața Taksim, Istanbul",
      it: "Piazza Taksim, Istanbul",
      es: "Plaza Taksim, Estambul",
      ru: "Таксим, Стамбул",
      uk: "Таксім, Стамбул",
      ar: "تقسيم، إسطنبول",
      fa: "میدان تکسیم، استانبول",
      zh: "塔克西姆广场，伊斯坦布尔",
      ka: "თაქსიმი, სტამბოლი",
    }),
  },
  {
    slug: "sultanahmet",
    citySlug: "istanbul",
    cityTr: "İstanbul",
    districtTr: "Fatih",
    districtSlug: "fatih",
    labels: makeLandmarkLabels("Sultanahmet", "Sultanahmet, Istanbul", {
      es: "Sultanahmet, Estambul",
      pl: "Sultanahmet, Stambuł",
      ru: "Султанахмет, Стамбул",
      uk: "Султанахмет, Стамбул",
      ar: "السلطان أحمد، إسطنبول",
      fa: "سلطان‌احمد، استانبول",
      zh: "苏丹艾哈迈德区，伊斯坦布尔",
      ka: "სულთანაჰმეტი, სტამბოლი",
    }),
  },
  {
    slug: "nisantasi",
    citySlug: "istanbul",
    cityTr: "İstanbul",
    districtTr: "Şişli",
    districtSlug: "sisli",
    labels: makeLandmarkLabels("Nişantaşı", "Nisantasi, Istanbul", {
      es: "Nisantasi, Estambul",
      pl: "Nisantasi, Stambuł",
      ru: "Нишанташи, Стамбул",
      uk: "Нішанташі, Стамбул",
      ar: "نيشانتاشي، إسطنبول",
      fa: "نیشانتاشی، استانبول",
      zh: "尼尚塔什，伊斯坦布尔",
      ka: "ნიშანთაში, სტამბოლი",
    }),
  },
  {
    slug: "moda-kadikoy",
    citySlug: "istanbul",
    cityTr: "İstanbul",
    districtTr: "Kadıköy",
    districtSlug: "kadikoy",
    labels: makeLandmarkLabels("Moda Kadıköy", "Moda Kadikoy, Istanbul", {
      es: "Moda Kadikoy, Estambul",
      ru: "Мода Кадыкёй, Стамбул",
      uk: "Мода Кадикьой, Стамбул",
      ar: "مودا كاديكوي، إسطنبول",
      fa: "مودا کادیکوی، استانبول",
      zh: "莫达 卡德柯伊，伊斯坦布尔",
      ka: "მოდა ქადიქოი, სტამბოლი",
    }),
  },
  {
    slug: "antalya-havalimani",
    citySlug: "antalya",
    cityTr: "Antalya",
    districtTr: "Muratpaşa",
    districtSlug: "muratpasa",
    labels: makeLandmarkLabels("Antalya Havalimanı (AYT)", "Antalya Airport (AYT)", {
      de: "Flughafen Antalya (AYT)",
      fr: "Aéroport d'Antalya (AYT)",
      nl: "Luchthaven Antalya (AYT)",
      pl: "Lotnisko Antalya (AYT)",
      ro: "Aeroportul Antalya (AYT)",
      it: "Aeroporto di Antalya (AYT)",
      es: "Aeropuerto de Antalya (AYT)",
      ru: "Аэропорт Анталья (AYT)",
      uk: "Аеропорт Анталія (AYT)",
      ar: "مطار أنطاليا (AYT)",
      fa: "فرودگاه آنتالیا (AYT)",
      zh: "安塔利亚机场 (AYT)",
      ka: "ანტალიის აეროპორტი (AYT)",
    }),
  },
  {
    slug: "lara",
    citySlug: "antalya",
    cityTr: "Antalya",
    districtTr: "Muratpaşa",
    districtSlug: "muratpasa",
    labels: makeLandmarkLabels("Lara, Antalya", "Lara Beach, Antalya", {
      de: "Lara, Antalya",
      fr: "Lara, Antalya",
      ru: "Лара, Анталья",
      uk: "Лара, Анталія",
      ar: "لارا، أنطاليا",
      fa: "لارا، آنتالیا",
      zh: "拉拉海滩，安塔利亚",
    }),
  },
  {
    slug: "belek",
    citySlug: "antalya",
    cityTr: "Antalya",
    districtTr: "Serik",
    districtSlug: "serik",
    labels: makeLandmarkLabels("Belek, Antalya", "Belek, Antalya", {
      ru: "Белек, Анталья",
      uk: "Белек, Анталія",
      ar: "بيليك، أنطاليا",
      fa: "بلک، آنتالیا",
      zh: "贝莱克，安塔利亚",
    }),
  },
  {
    slug: "side",
    citySlug: "antalya",
    cityTr: "Antalya",
    districtTr: "Manavgat",
    districtSlug: "manavgat",
    labels: makeLandmarkLabels("Side, Antalya", "Side, Antalya", {
      ru: "Сиде, Анталья",
      uk: "Сіде, Анталія",
      ar: "سيدي، أنطاليا",
      fa: "سیده، آنتالیا",
      zh: "西代，安塔利亚",
    }),
  },
  {
    slug: "konakli",
    citySlug: "antalya",
    cityTr: "Antalya",
    districtTr: "Alanya",
    districtSlug: "alanya",
    labels: makeLandmarkLabels("Konaklı, Alanya", "Konakli, Alanya", {
      ru: "Конаклы, Аланья",
      uk: "Конакли, Аланія",
      ar: "كوناكلي، ألانيا",
      fa: "کوناکلی، آلانیا",
      zh: "科纳克勒，阿拉尼亚",
    }),
  },
  {
    slug: "mahmutlar",
    citySlug: "antalya",
    cityTr: "Antalya",
    districtTr: "Alanya",
    districtSlug: "alanya",
    labels: makeLandmarkLabels("Mahmutlar, Alanya", "Mahmutlar, Alanya", {
      ru: "Махмутлар, Аланья",
      uk: "Махмутлар, Аланія",
      ar: "محموتلار، ألانيا",
      fa: "محموتلار، آلانیا",
      zh: "马赫穆特拉尔，阿拉尼亚",
    }),
  },
  {
    slug: "kalkan",
    citySlug: "antalya",
    cityTr: "Antalya",
    districtTr: "Kaş",
    districtSlug: "kas",
    labels: makeLandmarkLabels("Kalkan, Kaş", "Kalkan, Antalya", {
      ru: "Калкан, Анталья",
      uk: "Калкан, Анталія",
      ar: "كالكان، أنطاليا",
      fa: "کالکان، آنتالیا",
      zh: "卡尔坎，安塔利亚",
    }),
  },
  {
    slug: "oludeniz",
    citySlug: "mugla",
    cityTr: "Muğla",
    districtTr: "Fethiye",
    districtSlug: "fethiye",
    labels: makeLandmarkLabels("Ölüdeniz, Fethiye", "Oludeniz, Fethiye", {
      de: "Ölüdeniz, Fethiye",
      ru: "Олюдениз, Фетхие",
      uk: "Олюденіз, Фетхіє",
      ar: "أولودينيز، فتحية",
      fa: "اولودنیز، فتحیه",
      zh: "厄吕代尼兹，费特希耶",
    }),
  },
  {
    slug: "gumbet-bodrum",
    citySlug: "mugla",
    cityTr: "Muğla",
    districtTr: "Bodrum",
    districtSlug: "bodrum",
    labels: makeLandmarkLabels("Gümbet, Bodrum", "Gumbet, Bodrum", {
      de: "Gümbet, Bodrum",
      ru: "Гюмбет, Бодрум",
      uk: "Гюмбет, Бодрум",
      ar: "غومبيت، بودروم",
      fa: "گومبت، بدروم",
      zh: "居姆贝特，博德鲁姆",
    }),
  },
  {
    slug: "yalikavak",
    citySlug: "mugla",
    cityTr: "Muğla",
    districtTr: "Bodrum",
    districtSlug: "bodrum",
    labels: makeLandmarkLabels("Yalıkavak, Bodrum", "Yalikavak, Bodrum", {
      ru: "Ялыкавак, Бодрум",
      uk: "Яликавак, Бодрум",
      ar: "ياليكافاك، بودروم",
      fa: "یالیکاواک، بدروم",
      zh: "亚勒卡瓦克，博德鲁姆",
    }),
  },
  {
    slug: "icmeler",
    citySlug: "mugla",
    cityTr: "Muğla",
    districtTr: "Marmaris",
    districtSlug: "marmaris",
    labels: makeLandmarkLabels("İçmeler, Marmaris", "Icmeler, Marmaris", {
      ru: "Ичмелер, Мармарис",
      uk: "Ічмелер, Мармарис",
      ar: "إيسميلير، مارماريس",
      fa: "ایچملر، مارماریس",
      zh: "伊丘梅莱尔，马尔马里斯",
    }),
  },
  {
    slug: "dalaman-havalimani",
    citySlug: "mugla",
    cityTr: "Muğla",
    districtTr: "Dalaman",
    districtSlug: "dalaman",
    labels: makeLandmarkLabels("Dalaman Havalimanı (DLM)", "Dalaman Airport (DLM)", {
      de: "Flughafen Dalaman (DLM)",
      fr: "Aéroport de Dalaman (DLM)",
      nl: "Luchthaven Dalaman (DLM)",
      pl: "Lotnisko Dalaman (DLM)",
      ro: "Aeroportul Dalaman (DLM)",
      it: "Aeroporto di Dalaman (DLM)",
      es: "Aeropuerto de Dalaman (DLM)",
      ru: "Аэропорт Даламан (DLM)",
      uk: "Аеропорт Даламан (DLM)",
      ar: "مطار دالامان (DLM)",
      fa: "فرودگاه دالامان (DLM)",
      zh: "达拉曼机场 (DLM)",
    }),
  },
  {
    slug: "bodrum-havalimani",
    citySlug: "mugla",
    cityTr: "Muğla",
    districtTr: "Milas",
    districtSlug: "milas",
    labels: makeLandmarkLabels("Milas-Bodrum Havalimanı (BJV)", "Bodrum Airport (BJV)", {
      de: "Flughafen Bodrum (BJV)",
      fr: "Aéroport de Bodrum (BJV)",
      nl: "Luchthaven Bodrum (BJV)",
      pl: "Lotnisko Bodrum (BJV)",
      ro: "Aeroportul Bodrum (BJV)",
      it: "Aeroporto di Bodrum (BJV)",
      es: "Aeropuerto de Bodrum (BJV)",
      ru: "Аэропорт Бодрум (BJV)",
      uk: "Аеропорт Бодрум (BJV)",
      ar: "مطار بودروم (BJV)",
      fa: "فرودگاه بدروم (BJV)",
      zh: "博德鲁姆机场 (BJV)",
    }),
  },
  {
    slug: "alacati",
    citySlug: "izmir",
    cityTr: "İzmir",
    districtTr: "Çeşme",
    districtSlug: "cesme",
    labels: makeLandmarkLabels("Alaçatı, Çeşme", "Alacati, Cesme", {
      ru: "Алачаты, Чешме",
      uk: "Алачати, Чешме",
      ar: "ألاتشاتي، تشيشمي",
      fa: "آلاچاتی، چشمه",
      zh: "阿拉恰特，切什梅",
    }),
  },
  {
    slug: "izmir-havalimani",
    citySlug: "izmir",
    cityTr: "İzmir",
    districtTr: "Gaziemir",
    districtSlug: "gaziemir",
    labels: makeLandmarkLabels("İzmir Havalimanı (ADB)", "Izmir Airport (ADB)", {
      de: "Flughafen Izmir (ADB)",
      fr: "Aéroport d'Izmir (ADB)",
      nl: "Luchthaven Izmir (ADB)",
      pl: "Lotnisko Izmir (ADB)",
      ro: "Aeroportul Izmir (ADB)",
      it: "Aeroporto di Izmir (ADB)",
      es: "Aeropuerto de Esmirna (ADB)",
      ru: "Аэропорт Измир (ADB)",
      uk: "Аеропорт Ізмір (ADB)",
      ar: "مطار إزمير (ADB)",
      fa: "فرودگاه ازمیر (ADB)",
      zh: "伊兹密尔机场 (ADB)",
    }),
  },
  {
    slug: "uzungol",
    citySlug: "trabzon",
    cityTr: "Trabzon",
    districtTr: "Çaykara",
    districtSlug: "caykara",
    labels: makeLandmarkLabels("Uzungöl, Trabzon", "Uzungol, Trabzon", {
      de: "Uzungöl, Trabzon",
      ru: "Узунгёль, Трабзон",
      uk: "Узунгьоль, Трабзон",
      ar: "أوزنجول، طرابزون",
      fa: "اوزون‌گول، ترابزون",
      zh: "乌宗湖，特拉布宗",
      ka: "უზუნგოლი, ტრაპიზონი",
    }),
  },
  {
    slug: "goreme-kapadokya",
    citySlug: "nevsehir",
    cityTr: "Nevşehir",
    districtTr: "Merkez",
    districtSlug: "merkez",
    labels: makeLandmarkLabels("Göreme, Kapadokya", "Goreme, Cappadocia", {
      de: "Göreme, Kappadokien",
      fr: "Göreme, Cappadoce",
      nl: "Göreme, Cappadocië",
      pl: "Göreme, Kapadocja",
      ro: "Göreme, Capadocia",
      it: "Göreme, Cappadocia",
      es: "Göreme, Capadocia",
      ru: "Гёреме, Каппадокия",
      uk: "Гьореме, Каппадокія",
      ar: "غوريم، كابادوكيا",
      fa: "گورمه، کاپادوکیه",
      zh: "格雷梅，卡帕多奇亚",
      ka: "გორემე, კაპადოკია",
    }),
  },
  {
    slug: "uludag",
    citySlug: "bursa",
    cityTr: "Bursa",
    districtTr: "Osmangazi",
    districtSlug: "osmangazi",
    labels: makeLandmarkLabels("Uludağ, Bursa", "Uludag, Bursa", {
      ru: "Улудаг, Бурса",
      uk: "Улудаг, Бурса",
      ar: "أولوداغ، بورصة",
      fa: "اولوداغ، بورسا",
      zh: "乌鲁达山，布尔萨",
    }),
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

  // Backward compatible high-demand French SEO landing routes: /fr/pharmacie-de-garde-istanbul, /fr/pharmacie-de-garde-antalya, etc.
  if (segments[0] === "fr" && segments.length === 2 && segments[1].startsWith("pharmacie-de-garde-")) {
    const cityKey = segments[1]
      .replace(/^pharmacie-de-garde-/, "")
      .replace(/^turquie$/, "istanbul")
      .replace(/^bodrum$/, "mugla");
    const matchedCity =
      citiesData.find((c) => toTurkishSlug(c.slug || c.name) === cityKey) ||
      citiesData.find((c) => toTurkishSlug(c.slug || c.name) === "istanbul");
    if (matchedCity) {
      return {
        lang: "fr",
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
    internationalNames: "Advil, Nurofen, Motrin, Ibu-ratiopharm, Spidifen, Ibuprom, Ибупрофен, بروفين, ژلوفن",
    turkishEquivalents: ["Nurofen", "Brufen", "Dolven (şurup/syrup)", "Advil Liqui-Gels"],
    prescriptionRequired: false,
    notes: {
      tr: "Ağrı kesici, ateş düşürücü ve iltihap giderici. Mide hassasiyeti olanlar tok karnına kullanmalıdır.",
      en: "Pain reliever, fever reducer & anti-inflammatory. Take with food; available over the counter at Turkish pharmacies.",
      de: "Schmerz- und Fiebermittel (entzündungshemmend). Nach dem Essen einnehmen; in türkischen Apotheken rezeptfrei erhältlich.",
      ru: "Обезболивающее, жаропонижающее и противовоспалительное средство. Принимать после еды; продаётся без рецепта.",
      ar: "مسكن للألم وخافض للحرارة ومضاد للالتهاب. يُؤخذ بعد الطعام ومتوفر في صيدليات تركيا بدون وصفة.",
      fr: "Antalgique, antipyrétique et anti-inflammatoire (Advil / Nurofen). À prendre au cours d'un repas ; sans ordonnance en Turquie.",
      fa: "مسکن، تب‌بر و ضدالتهاب (معادل ژلوفن و بروفن). بعد از غذا مصرف شود و بدون نسخه در داروخانه‌های ترکیه موجود است.",
      nl: "Pijnstiller, koortsverlager en ontstekingsremmer. Innemen met voedsel; zonder recept verkrijgbaar in Turkse apotheken.",
      pl: "Lek przeciwbólowy, przeciwgorączkowy i przeciwzapalny (Ibuprom / Nurofen). Przyjmować po posiłku; bez recepty.",
      uk: "Знеболювальний, жарознижувальний та протизапальний засіб (Ібупрофен / Нурофен). Приймати після їжі; без рецепта.",
      ro: "Analgezic, antipiretic și antiinflamator (Nurofen / Ibalgin). Se administrează după masă; fără rețetă în Turcia.",
      it: "Antidolorifico, antipiretico e antinfiammatorio (Moment / Brufen). Assumere a stomaco pieno; senza ricetta.",
      es: "Analgésico, antipirético y antiinflamatorio (Espidifen / Neobrufen). Tomar con alimentos; sin receta en Turquía.",
      zh: "止痛、退烧、抗炎药（布洛芬 / 芬必得同类）。建议饭后服用，在土耳其药店可非处方购买。",
      ka: "ტკივილგამაყუჩებელი, სიცხის დამწევი და ანთების საწინააღმდეგო საშუალება. მიიღეთ ჭამის შემდეგ; გაიცემა ურეცეპტოდ.",
    },
  },
  {
    id: "paracetamol",
    category: "pain",
    activeIngredient: "Paracetamol / Acetaminophen (500mg) — Tylenol Equivalent",
    internationalNames: "Tylenol, Panadol, Doliprane, Apap, Efferalgan, Tachipirina, Парацетамол, بنادول, استامینوفن",
    turkishEquivalents: ["Parol (500mg)", "Minoset", "Vermidon", "Calpol (çocuk/kids)"],
    prescriptionRequired: false,
    notes: {
      tr: "Baş ağrısı ve ateş için en yaygın ağrı kesicidir. Parol ve Minoset, ABD'deki Tylenol ve Panadol'un Türkiye'deki birebir muadilidir.",
      en: "Looking for Tylenol in Turkey? Ask any Turkish pharmacy for 'Parol' or 'Minoset' (Paracetamol/Acetaminophen 500mg). Available over-the-counter without a prescription.",
      de: "Standardmittel gegen Kopfschmerzen und Fieber. Parol und Minoset sind die gängigsten Paracetamol-Marken (Tylenol / Panadol) in der Türkei.",
      ru: "Базовое средство от головной боли и температуры. Parol и Minoset — популярные турецкие аналоги Панадола и Тайленола (Tylenol).",
      ar: "مسكن آمن للصداع والحرارة. بارول (Parol) ومينوسيت هما البديل الأشهر للبنادول وتايلينول (Tylenol) في صيدليات تركيا بدون وصفة.",
      fr: "Équivalent exact du Doliprane, Dafalgan et Efferalgan. Demandez « Parol 500mg » ou « Minoset » sans ordonnance.",
      fa: "معادل دقیق استامینوفن، پانادول و تایلنول. در داروخانه‌های ترکیه نام «Parol» یا «Minoset» را بدون نیاز به نسخه بخواهید.",
      nl: "Het Turkse equivalent van Paracetamol en Panadol. Vraag bij elke apotheek zonder recept naar 'Parol' of 'Minoset'.",
      pl: "Dokładny odpowiednik Apapu i Panadolu (Paracetamol 500 mg). W Turcji dostępny bez recepty pod nazwą Parol lub Minoset.",
      uk: "Прямий аналог Парацетамолу та Панадолу. У турецькій аптеці запитайте «Parol» або «Minoset» — продається без рецепта.",
      ro: "Echivalentul exact al Paracetamolului și Panadolului. Cereți în farmacii «Parol 500mg» sau «Minoset» fără rețetă.",
      it: "Equivalente esatto di Tachipirina ed Efferalgan (Paracetamolo 500mg). Chiedete in farmacia 'Parol' o 'Minoset' senza ricetta.",
      es: "Equivalente exacto de Gelocatil, Efferalgan o Tylenol (Paracetamol 500 mg). Pida «Parol» o «Minoset» sin receta.",
      zh: "扑热息痛 / 对乙酰氨基酚（泰诺 Tylenol / 必理通同类）。在土耳其药店直接购买 Parol 或 Minoset，无需处方。",
      ka: "პარაცეტამოლისა და პანადოლის ზუსტი ანალოგი. თურქეთის აფთიაქებში მოითხოვეთ «Parol» ან «Minoset» ურეცეპტოდ.",
    },
  },
  {
    id: "dexketoprofen",
    category: "pain",
    activeIngredient: "Dexketoprofen (25mg)",
    internationalNames: "Enantyum, Keral, Ketesse, Dexalgin, Дексалгин, ديكسكيتوبروفين",
    turkishEquivalents: ["Arveles", "Dexofen", "Majezik (Flurbiprofen)"],
    prescriptionRequired: false,
    notes: {
      tr: "Diş ağrısı, migren ve kas-eklem ağrılarında sık tercih edilen hızlı etkili ağrı kesici.",
      en: "Fast-acting NSAID widely used in Turkey for toothache, migraine, and acute muscle pain (Arveles).",
      de: "Schnell wirksames Schmerzmittel (z. B. Arveles) bei Zahnschmerzen, Migräne und Muskelschmerzen.",
      ru: "Быстродействующий аналог Дексалгина (Arveles) при зубной боли, мигрени и мышечных болях.",
      ar: "مسكن سريع المفعول (Arveles) لآلام الأسنان والصداع النصفي وآلام العضلات.",
      fr: "Anti-inflammatoire rapide (Ketesse / Arveles) idéal contre les maux de dents, migraines et douleurs musculaires.",
      fa: "مسکن سریع‌الاثر (Arveles) بسیار رایج در ترکیه برای دندان‌درد، میگرن و دردهای عضلانی.",
      nl: "Snelwerkende pijnstiller (Arveles) bij kiespijn, migraine en acute spierpijn.",
      pl: "Szybko działający lek przeciwbólowy (odpowiednik Dexak — Arveles) na ból zęba, migrenę i mięśnie.",
      uk: "Швидкодіючий аналог Дексалгіну (Arveles) при зубному болю, мігрені та болю у м'язах.",
      ro: "Analgezic cu acțiune rapidă (echivalent Tador / Enantyum — Arveles) pentru dureri de dinți și migrene.",
      it: "Antidolorifico rapido (equivalente Enantyum — Arveles) per mal di denti, emicrania e dolori muscolari.",
      es: "Analgésico rápido (equivalente exacto a Enantyum — Arveles) para dolor dental, migraña y muscular.",
      zh: "快速起效止痛药（右酮洛芬 Arveles），常用于牙痛、偏头痛及急性肌肉酸痛。",
      ka: "სწრაფი მოქმედების ტკივილგამაყუჩებელი (დექსალგინის ანალოგი — Arveles) კბილისა და თავის ტკივილისთვის.",
    },
  },
  {
    id: "cold-flu",
    category: "cold",
    activeIngredient: "Paracetamol + Phenylephrine / Chlorpheniramine",
    internationalNames: "Theraflu, Grippostad, Fervex, Coldrex, Tachifludec, ТераФлю, فلوتاب / سرماخوردگی",
    turkishEquivalents: ["Tylol Hot", "Nurofen Cold & Flu", "A-Ferin", "Theraflu Forte"],
    prescriptionRequired: false,
    notes: {
      tr: "Soğuk algınlığı, burun akıntısı ve kırgınlık belirtilerini hafifletmek için sıcak içecek veya tablet formları bulunur.",
      en: "Multi-symptom cold & flu relief sachets (Tylol Hot) and tablets (A-Ferin / Theraflu Forte).",
      de: "Kombinationspräparate gegen Erkältung und Grippe als Heißgetränk (Tylol Hot) oder Tabletten (A-Ferin).",
      ru: "Порошки и таблетки от простуды и гриппа: Tylol Hot (аналог ТераФлю) и A-Ferin.",
      ar: "أدوية نزلات البرد والإنفلونزا: مشروب ساخن (Tylol Hot) أو أقراص (A-Ferin) لتخفيف الاحتقان والحرارة.",
      fr: "Sachets chauds (type Fervex) et comprimés contre le rhume et la grippe : Tylol Hot et A-Ferin.",
      fa: "ساشه‌های نوشیدنی گرم (Tylol Hot، مشابه کلداستاپ) و قرص‌های سرماخوردگی و آنفولانزا (A-Ferin).",
      nl: "Warme drank-zakjes en tabletten tegen verkoudheid en griep: Tylol Hot en A-Ferin.",
      pl: "Saszetki rozgrzewające (odpowiednik Theraflu / Fervex — Tylol Hot) oraz tabletki na przeziębienie A-Ferin.",
      uk: "Гарячі напої та таблетки від застуди й грипу: Tylol Hot (аналог ТераФлю / Фервекс) та A-Ferin.",
      ro: "Plicuri cu băutură caldă (echivalent Theraflu / Fervex — Tylol Hot) și comprimate pentru răceală A-Ferin.",
      it: "Bustine calde (tipo Tachifludec / Zerinol) e compresse per raffreddore e influenza: Tylol Hot e A-Ferin.",
      es: "Sobres calientes (tipo Frenadol — Tylol Hot) y comprimidos antigripales (A-Ferin).",
      zh: "复方感冒冲剂与片剂（类似泰诺感冒片/日夜百服咛）：Tylol Hot 热饮粉剂及 A-Ferin 片剂。",
      ka: "გაციებისა და გრიპის ცხელი სასმელები (Tylol Hot — ტერაფლუს ანალოგი) და ტაბლეტები A-Ferin.",
    },
  },
  {
    id: "nasal-spray",
    category: "cold",
    activeIngredient: "Xylometazoline / Oxymetazoline Nasal Spray",
    internationalNames: "Otrivin, Nasivin, Actifed, Rinazina, Отривин, أوتريفين",
    turkishEquivalents: ["Otrivine", "Iliadin", "Okyanus Suyu (Sterimar / Sinomarin)"],
    prescriptionRequired: false,
    notes: {
      tr: "Burun tıkanıklığı açıcı sprey. 5 günden uzun süre kesintisiz kullanılmamalıdır.",
      en: "Fast nasal decongestant sprays (Otrivine, Iliadin) plus isotonic seawater sprays (Sterimar).",
      de: "Abschwellende Nasensprays (Otrivine, Iliadin) sowie Meerwasser-Nasensprays (Sterimar).",
      ru: "Сосудосуживающие спреи от заложенности носа (Otrivine, Iliadin) и морская вода (Sterimar).",
      ar: "بخاخات فتح احتقان الأنف السريعة (Otrivine و Iliadin) وبخاخات ماء البحر (Sterimar).",
      fr: "Sprays décongestionnants (Otrivine, Iliadin) et sprays à l'eau de mer (Stérimar).",
      fa: "اسپری‌های سریع بازکننده گرفتگی بینی (Otrivine، Iliadin) و اسپری آب دریا (Sterimar).",
      nl: "Neussprays tegen verstopte neus (Otrivine, Iliadin) en zoutwater-neussprays (Sterimar).",
      pl: "Krople i spraye udrażniające nos (Otrivine, Iliadin) oraz woda morska (Sterimar).",
      uk: "Судинозвужувальні спреї від закладеності носа (Otrivine, Iliadin) та морська вода (Sterimar).",
      ro: "Spray-uri decongestionante nazale (Otrivine, Iliadin) și apă de mare (Sterimar).",
      it: "Spray decongestionanti nasali (Otrivine, Iliadin) e spray all'acqua di mare (Sterimar).",
      es: "Sprays descongestionantes nasales (Otrivine, Iliadin) y agua de mar isotónica (Sterimar).",
      zh: "快速通鼻喷雾（Otrivine、Iliadin）及生理海盐水洗鼻喷雾（Sterimar）。",
      ka: "ცხვირის გაჭედვის საწინააღმდეგო სპრეები (Otrivine, Iliadin) და ზღვის წყალი (Sterimar).",
    },
  },
  {
    id: "cough-mucolytic",
    category: "cold",
    activeIngredient: "Acetylcysteine (ACC) / Hedera Helix",
    internationalNames: "ACC Akut, Fluimucil, Mucomyst, Prospan, АЦЦ / Флуимуцил, أستيل سيستين",
    turkishEquivalents: ["Asist Plus (600mg)", "NAC 600", "Prospan Şurup"],
    prescriptionRequired: false,
    notes: {
      tr: "Balgam söktürücü efervesan tabletler ve bitkisel öksürük şurupları.",
      en: "Mucolytic effervescent tablets for phlegm (Asist / NAC 600) and herbal cough syrup (Prospan).",
      de: "Schleimlöser wie ACC (Asist, NAC 600) sowie pflanzlicher Hustensaft (Prospan).",
      ru: "Муколитики (аналог АЦЦ — Asist и NAC 600) и растительный сироп от кашля (Prospan).",
      ar: "مذيب للبلغم فوار (Asist / NAC 600) وشراب السعال العشبي (Prospan).",
      fr: "Fluidifiants bronchiques (équivalent Fluimucil / Exomuc : Asist, NAC 600) et sirop Prospan.",
      fa: "قرص جوشان خلط‌آور (معادل ACC / فلوموسیل: Asist و NAC 600) و شربت گیاهی سرفه Prospan.",
      nl: "Slijmoplossers (Asist / NAC 600, zoals Fluimucil) en plantaardige hoestsiroop (Prospan).",
      pl: "Tabletki musujące wykrztuśne (odpowiednik ACC — Asist, NAC 600) i syrop ziołowy Prospan.",
      uk: "Муколітики (аналог АЦЦ — Asist, NAC 600) та рослинний сироп від кашлю Prospan.",
      ro: "Mucolitice efervescente (echivalent ACC — Asist, NAC 600) și sirop natural de tuse Prospan.",
      it: "Mucolitici effervescenti (equivalente Fluimucil — Asist, NAC 600) e sciroppo per la tosse Prospan.",
      es: "Mucolíticos efervescentes (equivalente Flumil — Asist, NAC 600) y jarabe herbal Prospan.",
      zh: "化痰泡腾片（乙酰半胱氨酸 Asist / NAC 600）与植物止咳糖浆（Prospan）。",
      ka: "ნახველის გამათხიერებელი შუშხუნა ტაბლეტები (Asist / NAC 600) და ხველის სიროფი Prospan.",
    },
  },
  {
    id: "diarrhea",
    category: "stomach",
    activeIngredient: "Loperamide / Saccharomyces boulardii / ORS",
    internationalNames: "Imodium, Perenterol, Smecta, Enterol, Имодиум / Энтерол, إيموديوم",
    turkishEquivalents: ["Lopermid", "Reflor (Probiyotik)", "Ge-Oral (Sıvı/Elektrolit)"],
    prescriptionRequired: false,
    notes: {
      tr: "Seyahat ishalinde probiyotik (Reflor) ve elektrolit tozu (Ge-Oral) ilk tercihtir; yüksek ateş varsa doktora başvurun.",
      en: "For traveler's diarrhea: Reflor (probiotic yeast, same as Perenterol/Enterol), Ge-Oral electrolytes, and Lopermid (Imodium).",
      de: "Bei Reisedurchfall: Reflor (wie Perenterol), Ge-Oral Elektrolyte und Lopermid (wie Imodium).",
      ru: "При диарее путешественников: Reflor (аналог Энтерола), Ge-Oral (аналог Регидрона) и Lopermid (Имодиум).",
      ar: "لإسهال السفر: Reflor (بروبيوتيك)، أكياس أملاح الجفاف Ge-Oral، و Lopermid (بديل إيموديوم).",
      fr: "Diarrhée du voyageur : Reflor (équivalent Ultra-Levure), Ge-Oral (sels réhydratation) et Lopermid (Imodium).",
      fa: "برای اسهال مسافرتی: پروبیوتیک Reflor، پودر سرم خوراکی Ge-Oral و قرص Lopermid (معادل لوپرامید).",
      nl: "Bij reizigersdiarree: Reflor (probiotica), Ge-Oral ORS-elektrolyten en Lopermid (Imodium).",
      pl: "Na biegunkę podróżnych: Reflor (odpowiednik Enterol), elektrolity Ge-Oral oraz Lopermid (Stoperan / Imodium).",
      uk: "При діареї мандрівників: Reflor (аналог Ентеролу), регідрант Ge-Oral та Lopermid (Імодіум).",
      ro: "Pentru diareea călătorului: Reflor (echivalent Enterol), săruri Ge-Oral și Lopermid (Imodium).",
      it: "Diarrea del viaggiatore: Reflor (equivalente Codex), elettroliti Ge-Oral e Lopermid (Imodium).",
      es: "Diarrea del viajero: Reflor (probiótico), suero oral Ge-Oral y Lopermid (Fortasec / Imodium).",
      zh: "旅行腹泻常用：Reflor（布拉氏酵母菌益生菌）、Ge-Oral 口服补液盐及 Lopermid（易蒙停）。",
      ka: "მოგზაურთა დიარეისთვის: Reflor (ენტეროლის ანალოგი), Ge-Oral ელექტროლიტები და Lopermid (იმოდიუმი).",
    },
  },
  {
    id: "heartburn",
    category: "stomach",
    activeIngredient: "Alginate / Pantoprazole / Esomeprazole",
    internationalNames: "Gaviscon, Rennie, Nexium, Omeprazole, Омез / Гевискон, جافيسكون / نيكسيوم",
    turkishEquivalents: ["Gaviscon", "Rennie", "Talcid", "Nexium / Pulcet / Lansor"],
    prescriptionRequired: false,
    notes: {
      tr: "Mide yanması, reflü ve hazımsızlık için şurup veya çiğneme tabletleri.",
      en: "Heartburn, acid reflux & stomach protection: Gaviscon, Rennie, Talcid, and PPIs like Nexium/Pulcet.",
      de: "Gegen Sodbrennen und Reflux: Gaviscon, Rennie, Talcid sowie Pantoprazol (Pulcet / Nexium).",
      ru: "От изжоги и рефлюкса: Gaviscon, Rennie, Talcid, а также Nexium и Pulcet (пантопразол).",
      ar: "لحرقة المعدة والارتجاع: جافيسكون (Gaviscon) وريني (Rennie) ومثبطات الحموضة مثل Nexium و Pulcet.",
      fr: "Brûlures d'estomac et reflux : Gaviscon, Rennie, Talcid et protecteurs gastriques (Nexium / Pulcet).",
      fa: "برای سوزش معده و رفلاکس: شربت یا قرص جویدنی Gaviscon، Rennie و داروهایی مانند Nexium و Pulcet.",
      nl: "Tegen maagzuur en reflux: Gaviscon, Rennie, Talcid en maagbeschermers zoals Nexium of Pulcet.",
      pl: "Na zgagę i refluks: Gaviscon, Rennie, Talcid oraz inhibitory pompy protonowej (Nexium / Pulcet).",
      uk: "Від печії та рефлюксу: Gaviscon, Rennie, Talcid, а також Nexium та Pulcet.",
      ro: "Pentru arsuri la stomac și reflux: Gaviscon, Rennie, Talcid și Nexium / Pulcet.",
      it: "Contro acidità e reflusso: Gaviscon, Rennie, Talcid e gastroprotettori come Nexium o Pulcet.",
      es: "Acidez y reflujo: Gaviscon, Rennie, Talcid y protectores gástricos como Nexium o Pulcet.",
      zh: "胃灼热、反酸及护胃药物：Gaviscon（嘉胃斯康）、Rennie 咀嚼片及 Nexium（耐信）。",
      ka: "გულძმარვისა და რეფლუქსისთვის: Gaviscon, Rennie, Talcid და კუჭის დამცავები (Nexium / Pulcet).",
    },
  },
  {
    id: "allergy",
    category: "allergy",
    activeIngredient: "Cetirizine / Desloratadine / Loratadine",
    internationalNames: "Zyrtec, Claritin, Aerius, Fenistil, Зодак / Зиртек, زيرتك / كلاريتين",
    turkishEquivalents: ["Zyrtec", "Allerset", "Aerius", "Claritine"],
    prescriptionRequired: false,
    notes: {
      tr: "Mevsimsel alerji, güneş alerjisi ve böcek ısırığı kaşıntısı için antihistaminikler.",
      en: "Non-drowsy antihistamines for pollen, sun allergy, and insect bites (Zyrtec, Allerset, Aerius).",
      de: "Antihistaminika gegen Heuschnupfen, Sonnenallergie und Insektenstiche (Zyrtec, Allerset, Aerius).",
      ru: "Антигистаминные от аллергии, сыпи и укусов насекомых (Zyrtec, Allerset, Aerius — аналоги Зиртека и Эриуса).",
      ar: "مضادات الحساسية لحساسية الشمس والغبار ولدغات الحشرات (Zyrtec، Allerset، Aerius).",
      fr: "Antihistaminiques contre les allergies au pollen, au soleil et aux piqûres : Zyrtec, Allerset, Aerius.",
      fa: "آنتی‌هیستامین‌های بدون خواب‌آلودگی برای حساسیت فصلی، آفتاب و نیش حشرات (Zyrtec، Allerset، Aerius).",
      nl: "Antihistaminica tegen hooikoorts, zonneallergie en insectenbeten (Zyrtec, Allerset, Aerius).",
      pl: "Leki przeciwhistaminowe na alergię, uczulenie na słońce i ukąszenia (Zyrtec, Allerset, Aerius).",
      uk: "Антигістамінні засоби від алергії та укусів комах (Zyrtec, Allerset, Aerius).",
      ro: "Antihistaminice pentru alergii solare, polen și înțepături de insecte (Zyrtec, Allerset, Aerius).",
      it: "Antistaminici per allergie stagionali, solari e punture d'insetto (Zyrtec, Allerset, Aerius).",
      es: "Antihistamínicos para alergia solar, polen y picaduras (Zyrtec, Allerset, Aerius).",
      zh: "抗过敏药（仙特明 Zyrtec、开瑞坦 Claritine、地氯雷他定 Aerius），适用于花粉、日光疹和蚊虫叮咬。",
      ka: "ანტიჰისტამინური პრეპარატები ალერგიისა და მწერების ნაკბენისთვის (Zyrtec, Allerset, Aerius).",
    },
  },
  {
    id: "sunburn-skin",
    category: "firstaid",
    activeIngredient: "Dexpanthenol / Centella / Antihistamine Gel",
    internationalNames: "Bepanthen, Fenistil Gel, Biafine, Panthenol, Бепантен / Фенистил, بيبانثين",
    turkishEquivalents: ["Bepanthol / Bepanthen", "Stilex Jel (böcek/yanık)", "Silverdin (güneş yanığı)", "Madecassol"],
    prescriptionRequired: false,
    notes: {
      tr: "Güneş yanığı, hafif cilt tahrişi ve sivrisinek ısırıkları için soğutucu ve onarıcı kremler.",
      en: "Sunburn, minor burns & mosquito bites: Bepanthol, Stilex Gel (like Fenistil), Silverdin cream, and Madecassol.",
      de: "Bei Sonnenbrand und Mückenstichen: Bepanthol, Stilex Gel (wie Fenistil), Silverdin und Madecassol.",
      ru: "От солнечных ожогов и укусов комаров: Bepanthol, Stilex Gel (аналог Фенистила), Silverdin и Madecassol.",
      ar: "لحروق الشمس ولدغات البعوض: كريم Bepanthol وجل Stilex (بديل فنستيل) وكريم Silverdin.",
      fr: "Coups de soleil et piqûres : Bepanthol, gel Stilex (type Apaisyl / Fenistil), crème Silverdin et Madecassol.",
      fa: "برای آفتاب‌سوختگی، سوختگی خفیف و گزش حشرات: کرم Bepanthol، ژل Stilex، کرم Silverdin و Madecassol.",
      nl: "Bij zonnebrand en muggenbeten: Bepanthol, Stilex Gel (zoals Azaron/Fenistil), Silverdin en Madecassol.",
      pl: "Na oparzenia słoneczne i ukąszenia komarów: Bepanthol, żel Stilex (jak Fenistil), Silverdin i Madecassol.",
      uk: "Від сонячних опіків та укусів комарів: Bepanthol, Stilex Gel (аналог Феністилу), Silverdin та Madecassol.",
      ro: "Arsuri solare și mușcături de țânțari: Bepanthol, gel Stilex (similar Fenistil), Silverdin și Madecassol.",
      it: "Scottature solari e punture di zanzara: Bepanthol, Stilex Gel (simile a Fenistil), Silverdin e Madecassol.",
      es: "Quemaduras solares y picaduras: Bepanthol, gel Stilex (tipo Fenistil), crema Silverdin y Madecassol.",
      zh: "晒伤、轻度烫伤与蚊虫叮咬舒缓药膏：Bepanthol 修复霜、Stilex 止痒凝胶及 Silverdin 烫伤膏。",
      ka: "მზის დამწვრობისა და კოღოს ნაკბენისთვის: Bepanthol, Stilex Gel, Silverdin და Madecassol.",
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
      fr: "Gel anti-inflammatoire pour entorses et douleurs musculaires (Voltaren Emulgel, Diclomec).",
      fa: "ژل ضدالتهاب موضعی برای رگ‌به‌رگ شدن، کمردرد و درد عضلات (Voltaren Emulgel و Diclomec).",
      nl: "Pijnstillende gel voor verstuikingen, rugpijn en spierpijn (Voltaren Emulgel, Diclomec).",
      pl: "Żel przeciwbólowy na skręcenia i bóle mięśniowe (Voltaren Emulgel, Diclomec).",
      uk: "Знеболювальний гель при розтягненнях та болях у спині й суглобах (Voltaren Emulgel, Diclomec).",
      ro: "Gel antiinflamator pentru entorse, dureri de spate și musculare (Voltaren Emulgel, Diclomec).",
      it: "Gel antinfiammatorio per distorsioni, mal di schiena e dolori muscolari (Voltaren Emulgel, Diclomec).",
      es: "Gel antiinflamatorio tópico para esguinces y lumbalgia (Voltaren Emulgel, Diclomec).",
      zh: "外用消炎止痛凝胶（扶他林 Voltaren Emulgel / Diclomec），用于扭伤、腰背与肌肉酸痛。",
      ka: "გარეგანი ტკივილგამაყუჩებელი გელი დაჭიმულობისა და კუნთების ტკივილისთვის (Voltaren Emulgel, Diclomec).",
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
      fr: "RÈGLE STRICTE EN TURQUIE : Les antibiotiques ne sont JAMAIS délivrés sans ordonnance d'un médecin turc. Consultez d'abord un médecin ou les urgences (Acil Servis).",
      fa: "قانون الزامی در ترکیه: آنتی‌بیوتیک‌ها به هیچ وجه بدون نسخه پزشک داخل ترکیه فروخته نمی‌شوند. ابتدا به پزشک یا اورژانس (Acil Servis) مراجعه کنید.",
      nl: "STRENGE REGEL IN TURKIJE: Antibiotica worden wettelijk NIET verkocht zonder recept van een Turkse arts. Bezoek eerst een arts of spoedeisende hulp (Acil Servis).",
      pl: "ŚCISŁA ZASADA W TURCJI: Antybiotyki są wydawane WYŁĄCZNIE na receptę tureckiego lekarza (e-Reçete). Najpierw odwiedź lekarza lub szpitalny oddział ratunkowy (Acil Servis).",
      uk: "СУВОРЕ ПРАВИЛО В ТУРЕЧЧИНІ: Антибіотики не продаються без рецепта турецького лікаря (e-Reçete). Спочатку зверніться до лікаря або відділення невідкладної допомоги (Acil Servis).",
      ro: "REGULĂ STRICTĂ ÎN TURCIA: Antibioticele NU se eliberează fără rețetă emisă de un medic din Turcia. Prezentați-vă mai întâi la un medic sau la urgențe (Acil Servis).",
      it: "REGOLA OBBLIGATORIA IN TURCHIA: Gli antibiotici NON possono essere venduti senza ricetta di un medico turco. Rivolgiti prima a un medico o al pronto soccorso (Acil Servis).",
      es: "NORMA ESTRICTA EN TURQUÍA: Los antibióticos NO se venden sin receta de un médico turco. Acude primero a un médico o a urgencias (Acil Servis).",
      zh: "土耳其严格规定：抗生素必须凭土耳其医生开具的处方购买，药店严禁无处方售卖。请先前往医院急诊（Acil Servis）或诊所就诊。",
      ka: "მკაცრი წესი თურქეთში: ანტიბიოტიკები ურეცეპტოდ არ გაიცემა. აუცილებელია თურქი ექიმის ელექტრონული რეცეპტი — მიმართეთ ექიმს ან გადაუდებელ დახმარებას (Acil Servis).",
    },
  },
];
