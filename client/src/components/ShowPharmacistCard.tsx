import { useState } from "react";
import {
  AlertTriangle,
  Check,
  Languages,
  MessageSquareText,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  X,
} from "lucide-react";
import { isRtlLang } from "@shared/internationalSeo";
import { useLanguage, type SupportedLang } from "@/lib/i18n";

interface SymptomOption {
  id: string;
  labels: Record<SupportedLang, string>;
  turkishForPharmacist: string;
}

const SYMPTOMS: SymptomOption[] = [
  {
    id: "fever",
    labels: {
      tr: "Yüksek ateş ve üşüme",
      en: "High fever & chills",
      de: "Hohes Fieber & Schüttelfrost",
      ru: "Высокая температура и озноб",
      ar: "حمى مرتفعة وقشعريرة",
      fr: "Forte fièvre et frissons",
      fa: "تب بالا و لرز",
      nl: "Hoge koorts & rillingen",
      pl: "Wysoka gorączka i dreszcze",
      uk: "Висока температура та озноб",
      ro: "Febră mare și frisoane",
      it: "Febbre alta e brividi",
      es: "Fiebre alta y escalofríos",
      zh: "高烧与寒战",
      ka: "მაღალი სიცხე და შემცივნება",
    },
    turkishForPharmacist: "Yüksek ateş ve üşüme şikayetim var. Bana nasıl yardımcı olabilirsiniz?",
  },
  {
    id: "toothache",
    labels: {
      tr: "Şiddetli diş ağrısı",
      en: "Severe toothache",
      de: "Starke Zahnschmerzen",
      ru: "Сильная зубная боль",
      ar: "ألم شديد في الأسنان",
      fr: "Violent mal de dents",
      fa: "دندان‌درد شدید",
      nl: "Hevige kiespijn",
      pl: "Silny ból zęba",
      uk: "Сильний зубний біль",
      ro: "Durere severă de dinți",
      it: "Forte mal di denti",
      es: "Dolor de muelas intenso",
      zh: "剧烈牙痛",
      ka: "ძლიერი კბილის ტკივილი",
    },
    turkishForPharmacist: "Şiddetli diş ağrım var. Bana nasıl yardımcı olabilirsiniz?",
  },
  {
    id: "headache",
    labels: {
      tr: "Baş ağrısı / Migren",
      en: "Headache / Migraine",
      de: "Kopfschmerzen / Migräne",
      ru: "Головная боль / Мигрень",
      ar: "صداع / شقيقة",
      fr: "Mal de tête / Migraine",
      fa: "سردرد / میگرن",
      nl: "Hoofdpijn / Migraine",
      pl: "Ból głowy / Migrena",
      uk: "Головний біль / Мігрень",
      ro: "Durere de cap / Migrenă",
      it: "Mal di testa / Emicrania",
      es: "Dolor de cabeza / Migraña",
      zh: "头痛 / 偏头痛",
      ka: "თავის ტკივილი / შაკიკი",
    },
    turkishForPharmacist: "Baş ağrısı / migren şikayetim var. Yardımcı olabilir misiniz?",
  },
  {
    id: "cold",
    labels: {
      tr: "Soğuk algınlığı, burun tıkanıklığı, boğaz ağrısı",
      en: "Cold, blocked nose & sore throat",
      de: "Erkältung, verstopfte Nase & Halsschmerzen",
      ru: "Простуда, насморк и боль в горле",
      ar: "نزلة برد، احتقان الأنف والتهاب الحلق",
      fr: "Rhume, nez bouché et mal de gorge",
      fa: "سرماخوردگی، گرفتگی بینی و گلودرد",
      nl: "Verkoudheid, verstopte neus & keelpijn",
      pl: "Przeziębienie, zatkany nos i ból gardła",
      uk: "Застуда, нежить і біль у горлі",
      ro: "Răceală, nas înfundat și durere în gât",
      it: "Raffreddore, naso chiuso e mal di gola",
      es: "Resfriado, nariz tapada y dolor de garganta",
      zh: "感冒、鼻塞、喉咙痛",
      ka: "გაციება, გაჭედილი ცხვირი და ყელის ტკივილი",
    },
    turkishForPharmacist: "Soğuk algınlığı, burun tıkanıklığı ve boğaz ağrım var. Yardımcı olabilir misiniz?",
  },
  {
    id: "diarrhea",
    labels: {
      tr: "İshal, mide bulantısı / rahatsızlığı",
      en: "Diarrhea, nausea / upset stomach",
      de: "Durchfall, Übelkeit / Magenverstimmung",
      ru: "Диарея, тошнота / расстройство желудка",
      ar: "إسهال، غثيان / اضطراب المعدة",
      fr: "Diarrhée, nausées / maux d'estomac",
      fa: "اسهال، حالت تهوع / دل‌درد",
      nl: "Diarree, misselijkheid / maagklachten",
      pl: "Biegunka, nudności / rozstrój żołądka",
      uk: "Діарея, нудота / розлад шлунка",
      ro: "Diaree, greață / deranjament stomacal",
      it: "Diarrea, nausea / mal di stomaco",
      es: "Diarrea, náuseas / malestar estomacal",
      zh: "腹泻、恶心 / 胃部不适",
      ka: "დიარეა, გულისრევა / კუჭის აშლილობა",
    },
    turkishForPharmacist: "İshal ve mide bulantısı şikayetim var. Durumuma göre ne tavsiye edersiniz?",
  },
  {
    id: "heartburn",
    labels: {
      tr: "Mide yanması / Reflü",
      en: "Heartburn / Acid reflux",
      de: "Sodbrennen / Reflux",
      ru: "Изжога / боль в желудке",
      ar: "حرقة المعدة / ارتجاع المريء",
      fr: "Brûlures d'estomac / Reflux",
      fa: "سوزش معده / رفلاکس",
      nl: "Maagzuur / Reflux",
      pl: "Zgaga / Refluks żołądkowy",
      uk: "Печія / біль у шлунку",
      ro: "Arsuri la stomac / Reflux",
      it: "Bruciore di stomaco / Reflusso",
      es: "Acidez de estómago / Reflujo",
      zh: "胃灼热 / 反酸",
      ka: "გულძმარვა / რეფლუქსი",
    },
    turkishForPharmacist: "Mide yanması ve reflü şikayetim var. Yardımcı olabilir misiniz?",
  },
  {
    id: "sunburn",
    labels: {
      tr: "Güneş yanığı / Sivrisinek ısırığı",
      en: "Sunburn / Mosquito & insect bites",
      de: "Sonnenbrand / Mückenstiche",
      ru: "Солнечный ожог / укусы насекомых",
      ar: "حروق الشمس / لدغات البعوض والحشرات",
      fr: "Coup de soleil / Piqûres d'insectes",
      fa: "آفتاب‌سوختگی / نیش پشه و حشرات",
      nl: "Zonnebrand / Muggenbeten",
      pl: "Oparzenie słoneczne / Ukąszenia owadów",
      uk: "Сонячний опік / укуси комах",
      ro: "Arsură solară / Înțepături de insecte",
      it: "Scottatura solare / Punture di insetti",
      es: "Quemadura solar / Picaduras de insectos",
      zh: "晒伤 / 蚊虫叮咬",
      ka: "მზის დამწვრობა / მწერების ნაკბენი",
    },
    turkishForPharmacist: "Güneş yanığı veya böcek ısırığı şikayetim var. Yardımcı olabilir misiniz?",
  },
  {
    id: "allergy",
    labels: {
      tr: "Alerji, döküntü ve kaşıntı",
      en: "Allergy, skin rash & itching",
      de: "Allergie, Hautausschlag & Juckreiz",
      ru: "Аллергия, сыпь и зуд",
      ar: "حساسية، طفح جلدي وحكة",
      fr: "Allergie, éruption cutanée et démangeaisons",
      fa: "آلرژی، کهیر و خارش پوست",
      nl: "Allergie, huiduitslag & jeuk",
      pl: "Alergia, wysypka i świąd skóry",
      uk: "Алергія, висип та свербіж",
      ro: "Alergie, erupție cutanată și mâncărime",
      it: "Allergia, eruzione cutanea e prurito",
      es: "Alergia, sarpullido y picor",
      zh: "过敏、皮疹与皮肤瘙痒",
      ka: "ალერგია, გამონაყარი და ქავილი",
    },
    turkishForPharmacist: "Alerji, ciltte döküntü ve kaşıntı şikayetim var. Yardımcı olabilir misiniz?",
  },
  {
    id: "sprain",
    labels: {
      tr: "Kas ağrısı / Ayak burkulması",
      en: "Muscle pain / Ankle sprain",
      de: "Muskelschmerzen / Verstauchung",
      ru: "Боль в мышцах / растяжение",
      ar: "ألم عضلات / التواء الكاحل",
      fr: "Douleur musculaire / Entorse",
      fa: "درد عضلانی / رگ‌به‌رگ شدن مچ پا",
      nl: "Spierpijn / Verstuikte enkel",
      pl: "Ból mięśni / Skręcenie kostki",
      uk: "Біль у м'язах / розтягнення",
      ro: "Dureri musculare / Entorsă",
      it: "Dolore muscolare / Distorsione",
      es: "Dolor muscular / Esguince",
      zh: "肌肉酸痛 / 脚踝扭伤",
      ka: "კუნთების ტკივილი / კოჭის დაჭიმვა",
    },
    turkishForPharmacist: "Kas ağrısı veya burkulma şikayetim var. Yardımcı olabilir misiniz?",
  },
  {
    id: "child",
    labels: {
      tr: "Çocuğumun ateşi / ağrısı var",
      en: "My child has fever / pain",
      de: "Mein Kind hat Fieber / Schmerzen",
      ru: "У ребёнка температура / боль",
      ar: "طفلي يعاني من حمى / ألم",
      fr: "Mon enfant a de la fièvre / douleur",
      fa: "کودکم تب یا درد دارد",
      nl: "Mijn kind heeft koorts / pijn",
      pl: "Moje dziecko ma gorączkę / ból",
      uk: "У дитини температура / біль",
      ro: "Copilul meu are febră / dureri",
      it: "Mio figlio ha febbre / dolore",
      es: "Mi hijo tiene fiebre / dolor",
      zh: "我的孩子发烧 / 疼痛",
      ka: "ჩემს შვილს აქვს სიცხე / ტკივილი",
    },
    turkishForPharmacist: "Çocuğumun ateşi / ağrısı var. Doktora veya acile gitmemiz gerekir mi, nasıl yardımcı olabilirsiniz?",
  },
  {
    id: "eye-ear",
    labels: {
      tr: "Göz kızarıklığı / Kulak ağrısı",
      en: "Red eye / Ear pain (swimming)",
      de: "Gerötete Augen / Ohrenschmerzen",
      ru: "Покраснение глаз / боль в ухе",
      ar: "احمرار العين / ألم الأذن",
      fr: "Yeux rouges / Douleur à l'oreille",
      fa: "قرمزی چشم / گوش‌درد (پس از شنا)",
      nl: "Rode ogen / Oorpijn",
      pl: "Zaczerwienione oczy / Ból ucha",
      uk: "Почервоніння очей / біль у вусі",
      ro: "Ochi roșii / Durere de ureche",
      it: "Occhi arrossati / Mal d'orecchio",
      es: "Ojos rojos / Dolor de oído",
      zh: "眼睛发红 / 游泳后耳痛",
      ka: "თვალის სიწითლე / ყურის ტკივილი",
    },
    turkishForPharmacist: "Göz tahrişi veya deniz/havuz sonrası kulak ağrısı şikayetim var. Yardımcı olabilir misiniz?",
  },
  {
    id: "lens-wound",
    labels: {
      tr: "Küçük yara bakımı / pansuman ihtiyacı",
      en: "Minor wound care / bandage needed",
      de: "Kleine Wundversorgung / Pflaster benötigt",
      ru: "Обработка небольшой раны / пластырь",
      ar: "العناية بجرح بسيط / ضمادة",
      fr: "Soin petite plaie / Pansement",
      fa: "پانسمان زخم سطحی / چسب زخم",
      nl: "Kleine wondverzorging / pleister",
      pl: "Opatrunek małej rany / plaster",
      uk: "Обробка невеликої рани / пластир",
      ro: "Îngrijire rană mică / pansament",
      it: "Piccola ferita / Cerotti e garze",
      es: "Cuidado de herida leve / Vendas",
      zh: "轻微伤口处理 / 创可贴纱布",
      ka: "მცირე ჭრილობის მოვლა / სახვევი",
    },
    turkishForPharmacist: "Küçük bir yara/kesik pansumanı için malzeme arıyorum. Yardımcı olabilir misiniz?",
  },
];

interface SafetyFlag {
  id: string;
  labels: Record<SupportedLang, string>;
  turkishWarning: string;
}

const SAFETY_FLAGS: SafetyFlag[] = [
  {
    id: "pregnant",
    labels: {
      tr: "Hamileyim",
      en: "I am pregnant",
      de: "Ich bin schwanger",
      ru: "Я беременна",
      ar: "أنا حامل",
      fr: "Je suis enceinte",
      fa: "باردار هستم",
      nl: "Ik ben zwanger",
      pl: "Jestem w ciąży",
      uk: "Я вагітна",
      ro: "Sunt însărcinată",
      it: "Sono incinta",
      es: "Estoy embarazada",
      zh: "我已怀孕",
      ka: "ორსულად ვარ",
    },
    turkishWarning: "DİKKAT: Hasta HAMİLEDİR.",
  },
  {
    id: "breastfeeding",
    labels: {
      tr: "Emziriyorum",
      en: "Breastfeeding",
      de: "Ich stille",
      ru: "Грудное вскармливание",
      ar: "مرضعة",
      fr: "J'allaite",
      fa: "شیرده هستم",
      nl: "Ik geef borstvoeding",
      pl: "Karmię piersią",
      uk: "Годую грудьми",
      ro: "Alăptez",
      it: "Allatto al seno",
      es: "Estoy amamantando",
      zh: "正在哺乳期",
      ka: "ძუძუთი ვკვებავ",
    },
    turkishWarning: "DİKKAT: Hasta EMZİRMEKTEDİR.",
  },
  {
    id: "allergy-drug",
    labels: {
      tr: "İlaç / Penisilin alerjim var",
      en: "Drug / Penicillin allergy",
      de: "Medikamenten-/Penicillin-Allergie",
      ru: "Аллергия на лекарства / пенициллин",
      ar: "لدي حساسية من الأدوية / البنسلين",
      fr: "Allergie médicaments / pénicilline",
      fa: "حساسیت دارویی / پنی‌سیلین دارم",
      nl: "Medicijn- / penicilline-allergie",
      pl: "Uczulenie na leki / penicylinę",
      uk: "Алергія на ліки / пеніцилін",
      ro: "Alergie la medicamente / penicilină",
      it: "Allergia a farmaci / penicillina",
      es: "Alergia a medicamentos / penicilina",
      zh: "对药物 / 青霉素过敏",
      ka: "წამალზე / პენიცილინზე ალერგია მაქვს",
    },
    turkishWarning: "DİKKAT: Hastanın İLAÇ / PENİSİLİN ALERJİSİ vardır.",
  },
  {
    id: "child-patient",
    labels: {
      tr: "Hasta çocuktur",
      en: "Patient is a child",
      de: "Patient ist ein Kind",
      ru: "Пациент — ребёнок",
      ar: "المريض طفل",
      fr: "Le patient est un enfant",
      fa: "بیمار کودک است",
      nl: "Patiënt is een kind",
      pl: "Pacjentem jest dziecko",
      uk: "Пацієнт — дитина",
      ro: "Pacientul este un copil",
      it: "Il paziente è un bambino",
      es: "El paciente es un niño",
      zh: "患者是儿童",
      ka: "პაციენტი ბავშვია",
    },
    turkishWarning: "DİKKAT: Hasta ÇOCUKTUR (yaş ve kilo bilgisini sorunuz).",
  },
  {
    id: "receipt",
    labels: {
      tr: "Seyahat sigortası için fatura istiyorum",
      en: "Need stamped receipt for travel insurance",
      de: "Quittung (Fatura) für Reiseversicherung",
      ru: "Нужен чек с печатью для страховки",
      ar: "أحتاج فاتورة مختومة لتأمين السفر",
      fr: "Facture tamponnée pour assurance",
      fa: "فاکتور مُهرشده برای بیمه مسافرتی می‌خواهم",
      nl: "Factuur met stempel voor reisverzekering",
      pl: "Faktura z pieczątką dla ubezpieczenia",
      uk: "Потрібен чек з печаткою для страховки",
      ro: "Am nevoie de factură ștampilată",
      it: "Serve fattura timbrata per assicurazione",
      es: "Necesito factura sellada para el seguro",
      zh: "需要盖章收据用于旅游保险报销",
      ka: "სამოგზაურო დაზღვევისთვის ბეჭდიანი ჩეკი მჭირდება",
    },
    turkishWarning: "NOT: Seyahat sağlık sigortası için kaşeli fatura/fiş rica ediyorum.",
  },
];

interface UiCopyShape {
  triggerTitle: string;
  triggerSub: string;
  triggerBtn: string;
  modalTitle: string;
  modalSub: string;
  step1: string;
  step2: string;
  showBtn: string;
  backBtn: string;
  resetBtn: string;
  selectAtLeastOne: string;
  introTranslated: string;
}

const UI_COPY: Record<SupportedLang, UiCopyShape> = {
  tr: {
    triggerTitle: "Eczacıya Göster Kartı (15 Dilde)",
    triggerSub: "Yabancı misafirler için şikayeti kendi dilinde seçip eczacıya büyük Türkçe metinle gösterme kartı.",
    triggerBtn: "Eczacıya Göster Kartını Aç",
    modalTitle: "Eczacıya Göster — Acil İletişim Kartı",
    modalSub: "Şikayetinizi seçin, eczacıya göstermek için büyük Türkçe metin kartı oluşturalım.",
    step1: "1. Şikayet veya İhtiyacınızı Seçin",
    step2: "2. Önemli Sağlık Uyarıları (İsteğe Bağlı)",
    showBtn: "Eczacıya Göster (Büyük Ekran)",
    backBtn: "Seçime Dön",
    resetBtn: "Temizle",
    selectAtLeastOne: "Lütfen en az bir seçenek işaretleyin.",
    introTranslated: "Merhaba, Türkçe konuşamıyorum. Aşağıdaki şikayetlerim için yardımcı olabilir misiniz?",
  },
  en: {
    triggerTitle: "Show Pharmacist Card (Instant Turkish Translation)",
    triggerSub: "Don't speak Turkish at a night pharmacy? Tap your symptoms and show a clear, large Turkish card to the pharmacist.",
    triggerBtn: "Open Show Pharmacist Card",
    modalTitle: "Show to Turkish Pharmacist",
    modalSub: "Tap your symptoms & safety notes below, then show the large Turkish screen to the pharmacist.",
    step1: "1. Select Symptoms or Needed Items",
    step2: "2. Important Safety Alerts (Optional)",
    showBtn: "Show Turkish Card to Pharmacist",
    backBtn: "Edit Selection",
    resetBtn: "Clear",
    selectAtLeastOne: "Please select at least one symptom or item.",
    introTranslated: "Hello, I don't speak Turkish. Could you please help me with the symptoms below?",
  },
  de: {
    triggerTitle: "Apotheker-Zeigekarte (Sofort auf Türkisch)",
    triggerSub: "Kein Türkisch in der Notdienst-Apotheke? Beschwerden auswählen und dem Apotheker groß auf Türkisch zeigen.",
    triggerBtn: "Apotheker-Karte öffnen",
    modalTitle: "Dem türkischen Apotheker zeigen",
    modalSub: "Wählen Sie Ihre Beschwerden aus – wir erstellen eine klare türkische Karte zum Vorzeigen.",
    step1: "1. Beschwerden oder Bedarf wählen",
    step2: "2. Wichtige Hinweise (Optional)",
    showBtn: "Türkische Karte jetzt anzeigen",
    backBtn: "Auswahl ändern",
    resetBtn: "Leeren",
    selectAtLeastOne: "Bitte mindestens eine Option wählen.",
    introTranslated: "Hallo, ich spreche kein Türkisch. Können Sie mir bei den folgenden Beschwerden helfen?",
  },
  ru: {
    triggerTitle: "Карточка «Показать фармацевту» (на турецком)",
    triggerSub: "Не говорите по-турецки в ночной аптеке? Выберите симптомы и покажите крупный текст на турецком фармацевту.",
    triggerBtn: "Открыть карточку для аптеки",
    modalTitle: "Показать турецкому фармацевту",
    modalSub: "Отметьте симптомы и важные предупреждения — экран покажет понятный текст на турецком.",
    step1: "1. Выберите симптомы или что нужно",
    step2: "2. Важные предупреждения (необязательно)",
    showBtn: "Показать карточку на турецком",
    backBtn: "Изменить выбор",
    resetBtn: "Сбросить",
    selectAtLeastOne: "Выберите хотя бы один пункт.",
    introTranslated: "Здравствуйте, я не говорю по-турецки. Не могли бы вы помочь с указанными ниже симптомами?",
  },
  ar: {
    triggerTitle: "بطاقة «اعرضها للصيدلي» (ترجمة فورية للتركية)",
    triggerSub: "لا تتحدث التركية في الصيدلية المناوبة؟ اختر الأعراض واعرض شاشة كبيرة باللغة التركية للصيدلي فوراً.",
    triggerBtn: "فتح بطاقة الصيدلي",
    modalTitle: "اعرض هذه البطاقة للصيدلي التركي",
    modalSub: "اختر الأعراض والتنبيهات المهمة لنعرضها بخط كبير وواضح باللغة التركية للصيدلي.",
    step1: "1. اختر الأعراض أو الاحتياج",
    step2: "2. تنبيهات صحية مهمة (اختياري)",
    showBtn: "عرض البطاقة باللغة التركية للصيدلي",
    backBtn: "تعديل الاختيار",
    resetBtn: "مسح",
    selectAtLeastOne: "يرجى اختيار عرض واحد على الأقل.",
    introTranslated: "مرحباً، لا أتحدث التركية. هل يمكنك مساعدتي بخصوص الأعراض التالية؟",
  },
  fr: {
    triggerTitle: "Carte « Montrer au pharmacien » (Traduction turque)",
    triggerSub: "Vous ne parlez pas turc ? Sélectionnez vos symptômes et montrez une grande carte claire en turc au pharmacien.",
    triggerBtn: "Ouvrir la carte pharmacien",
    modalTitle: "Montrer au pharmacien turc",
    modalSub: "Cochez vos symptômes et alertes ci-dessous pour afficher le texte en turc.",
    step1: "1. Sélectionnez vos symptômes ou besoins",
    step2: "2. Alertes importantes (Facultatif)",
    showBtn: "Afficher la carte en turc",
    backBtn: "Modifier",
    resetBtn: "Effacer",
    selectAtLeastOne: "Veuillez sélectionner au moins une option.",
    introTranslated: "Bonjour, je ne parle pas turc. Pouvez-vous m'aider pour les symptômes ci-dessous ?",
  },
  fa: {
    triggerTitle: "کارت «نمایش به داروساز» (ترجمه فوری ترکی)",
    triggerSub: "در داروخانه شبانه‌روزی ترکی بلد نیستید؟ علائم خود را انتخاب کنید تا متن درشت و واضح ترکی را به داروساز نشان دهید.",
    triggerBtn: "باز کردن کارت داروساز",
    modalTitle: "نمایش به داروساز ترک",
    modalSub: "علائم و هشدارهای مهم را انتخاب کنید تا پیام واضح به زبان ترکی ساخته شود.",
    step1: "۱. علائم یا نیاز خود را انتخاب کنید",
    step2: "۲. هشدارهای مهم پزشکی (اختیاری)",
    showBtn: "نمایش کارت ترکی به داروساز",
    backBtn: "ویرایش انتخاب",
    resetBtn: "پاک کردن",
    selectAtLeastOne: "لطفاً حداقل یک مورد را انتخاب کنید.",
    introTranslated: "سلام، من ترکی صحبت نمی‌کنم. آیا می‌توانید در مورد علائم زیر به من کمک کنید؟",
  },
  nl: {
    triggerTitle: "Toon aan Apotheker-kaart (Direct in het Turks)",
    triggerSub: "Spreekt u geen Turks? Tik uw klachten aan en toon een duidelijk groot Turks scherm aan de apotheker.",
    triggerBtn: "Apotheker-kaart openen",
    modalTitle: "Toon aan de Turkse apotheker",
    modalSub: "Kies uw klachten en meldingen hieronder voor een duidelijke Turkse tekst.",
    step1: "1. Kies uw klachten of benodigdheden",
    step2: "2. Belangrijke waarschuwingen (Optioneel)",
    showBtn: "Toon Turkse kaart aan apotheker",
    backBtn: "Selectie wijzigen",
    resetBtn: "Wissen",
    selectAtLeastOne: "Selecteer ten minste één optie.",
    introTranslated: "Hallo, ik spreek geen Turks. Kunt u mij helpen met onderstaande klachten?",
  },
  pl: {
    triggerTitle: "Karta «Pokaż farmaceucie» (Po turecku)",
    triggerSub: "Nie mówisz po turecku w aptece dyżurnej? Wybierz objawy i pokaż farmaceucie wyraźny tekst po turecku.",
    triggerBtn: "Otwórz kartę dla apteki",
    modalTitle: "Pokaż tureckiemu farmaceucie",
    modalSub: "Zaznacz objawy i ostrzeżenia poniżej, aby wyświetlić czytelny komunikat po turecku.",
    step1: "1. Wybierz objawy lub potrzebny środek",
    step2: "2. Ważne ostrzeżenia (Opcjonalnie)",
    showBtn: "Pokaż kartę po turecku",
    backBtn: "Zmień wybór",
    resetBtn: "Wyczyść",
    selectAtLeastOne: "Wybierz co najmniej jedną opcję.",
    introTranslated: "Dzień dobry, nie mówię po turecku. Czy może mi Pan/Pani pomóc z poniższymi objawami?",
  },
  uk: {
    triggerTitle: "Картка «Показати фармацевту» (турецькою)",
    triggerSub: "Не знаєте турецької в нічній аптеці? Оберіть симптоми та покажіть фармацевту великий текст турецькою мовою.",
    triggerBtn: "Відкрити картку для аптеки",
    modalTitle: "Показати турецькому фармацевту",
    modalSub: "Позначте симптоми та важливі застереження, щоб показати зрозумілий текст турецькою.",
    step1: "1. Оберіть симптоми або що потрібно",
    step2: "2. Важливі застереження (необов'язково)",
    showBtn: "Показати картку турецькою",
    backBtn: "Змінити вибір",
    resetBtn: "Скинути",
    selectAtLeastOne: "Оберіть принаймні один пункт.",
    introTranslated: "Вітаю, я не розмовляю турецькою. Чи могли б ви допомогти із зазначеними нижче симптомами?",
  },
  ro: {
    triggerTitle: "Card «Arată farmacistului» (Traducere în turcă)",
    triggerSub: "Nu vorbiți turcă la farmacia de gardă? Alegeți simptomele și arătați farmacistului un mesaj clar în turcă.",
    triggerBtn: "Deschide cardul pentru farmacist",
    modalTitle: "Arată farmacistului turc",
    modalSub: "Bifează simptomele și atenționările pentru a afișa textul mare în limba turcă.",
    step1: "1. Alege simptomele sau produsul necesar",
    step2: "2. Atenționări importante (Opțional)",
    showBtn: "Arată cardul în turcă",
    backBtn: "Modifică selecția",
    resetBtn: "Șterge",
    selectAtLeastOne: "Te rugăm să selectezi cel puțin o opțiune.",
    introTranslated: "Bună ziua, nu vorbesc limba turcă. Mă puteți ajuta cu simptomele de mai jos?",
  },
  it: {
    triggerTitle: "Scheda «Mostra al farmacista» (In turco)",
    triggerSub: "Non parli turco in farmacia di turno? Seleziona i sintomi e mostra al farmacista un testo grande in turco.",
    triggerBtn: "Apri scheda per farmacista",
    modalTitle: "Mostra al farmacista turco",
    modalSub: "Seleziona i tuoi sintomi e le note importanti qui sotto per generare il testo in turco.",
    step1: "1. Seleziona sintomi o necessità",
    step2: "2. Avvertenze importanti (Opzionale)",
    showBtn: "Mostra scheda in turco",
    backBtn: "Modifica scelta",
    resetBtn: "Cancella",
    selectAtLeastOne: "Seleziona almeno un'opzione.",
    introTranslated: "Salve, non parlo turco. Può aiutarmi con i seguenti sintomi?",
  },
  es: {
    triggerTitle: "Tarjeta «Mostrar al farmacéutico» (En turco)",
    triggerSub: "¿No hablas turco en la farmacia de guardia? Toca tus síntomas y muestra un texto grande en turco al farmacéutico.",
    triggerBtn: "Abrir tarjeta para farmacia",
    modalTitle: "Mostrar al farmacéutico turco",
    modalSub: "Selecciona tus síntomas y avisos médicos para mostrar el mensaje claro en turco.",
    step1: "1. Selecciona tus síntomas o necesidad",
    step2: "2. Avisos de seguridad (Opcional)",
    showBtn: "Mostrar tarjeta en turco",
    backBtn: "Editar selección",
    resetBtn: "Limpiar",
    selectAtLeastOne: "Por favor selecciona al menos una opción.",
    introTranslated: "Hola, no hablo turco. ¿Podría ayudarme con los siguientes síntomas?",
  },
  zh: {
    triggerTitle: "“给药剂师看”紧急沟通卡（即时转土耳其语）",
    triggerSub: "在夜间值班药店不会说土耳其语？点选您的症状，直接向药剂师展示大号清晰的土耳其语说明。",
    triggerBtn: "打开药房沟通卡",
    modalTitle: "向土耳其药剂师展示",
    modalSub: "点选以下症状和注意事项，系统将生成大号土耳其语文字方便对方阅读。",
    step1: "1. 选择您的症状或需要购买的物品",
    step2: "2. 重要用药安全提示（可选）",
    showBtn: "向药剂师展示土耳其语卡片",
    backBtn: "修改选择",
    resetBtn: "清空",
    selectAtLeastOne: "请至少选择一项。",
    introTranslated: "您好，我不会说土耳其语，请问您能针对以下症状提供帮助吗？",
  },
  ka: {
    triggerTitle: "ბარათი «აჩვენეთ ფარმაცევტს» (თურქულ ენაზე)",
    triggerSub: "არ საუბრობთ თურქულად მორიგე აფთიაქში? აირჩიეთ სიმპტომები და აჩვენეთ ფარმაცევტს დიდი თურქული ტექსტი.",
    triggerBtn: "ფარმაცევტის ბარათის გახსნა",
    modalTitle: "აჩვენეთ თურქ ფარმაცევტს",
    modalSub: "მონიშნეთ სიმპტომები და მნიშვნელოვანი გაფრთხილებები, რომ ეკრანზე გამოჩნდეს მკაფიო თურქული ტექსტი.",
    step1: "1. აირჩიეთ სიმპტომები ან საჭიროება",
    step2: "2. მნიშვნელოვანი გაფრთხილებები (არასავალდებულო)",
    showBtn: "თურქული ბარათის ჩვენება",
    backBtn: "შეცვლა",
    resetBtn: "გასუფთავება",
    selectAtLeastOne: "გთხოვთ აირჩიოთ მინიმუმ ერთი პუნქტი.",
    introTranslated: "გამარჯობა, თურქულად ვერ ვსაუბრობ. შეგიძლიათ დამეხმაროთ ქვემოთ ჩამოთვლილ სიმპტომებზე?",
  },
};

export function ShowPharmacistBanner() {
  const { lang } = useLanguage();
  const [open, setOpen] = useState(false);
  const [selectedSymptoms, setSelectedSymptoms] = useState<string[]>([]);
  const [selectedFlags, setSelectedFlags] = useState<string[]>([]);
  const [showTurkishCard, setShowTurkishCard] = useState(false);

  const copy = UI_COPY[lang] || UI_COPY.en;
  const isRtl = isRtlLang(lang);

  const toggleSymptom = (id: string) => {
    setSelectedSymptoms((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const toggleFlag = (id: string) => {
    setSelectedFlags((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const chosenSymptomObjs = SYMPTOMS.filter((s) => selectedSymptoms.includes(s.id));
  const chosenFlagObjs = SAFETY_FLAGS.filter((f) => selectedFlags.includes(f.id));

  return (
    <>
      <div
        dir={isRtl ? "rtl" : "ltr"}
        className="rounded-2xl bg-gradient-to-r from-red-600 via-rose-600 to-red-700 text-white p-4 sm:p-5 shadow-md border border-red-500 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
      >
        <div className="flex items-start gap-3">
          <div className="p-2.5 rounded-xl bg-white/15 shrink-0">
            <Languages size={22} className="text-white" />
          </div>
          <div>
            <h3 className="text-sm sm:text-base font-black text-white flex items-center gap-1.5">
              <span>{copy.triggerTitle}</span>
            </h3>
            <p className="text-xs text-red-50/95 mt-0.5 leading-relaxed max-w-2xl">
              {copy.triggerSub}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            setShowTurkishCard(false);
            setOpen(true);
          }}
          className="shrink-0 inline-flex items-center justify-center gap-2 bg-white hover:bg-red-50 text-red-700 font-black text-xs sm:text-sm px-4 py-2.5 rounded-xl shadow-sm cursor-pointer transition-all whitespace-nowrap"
        >
          <MessageSquareText size={16} className="shrink-0" />
          <span>{copy.triggerBtn}</span>
        </button>
      </div>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-3 sm:p-5 overflow-y-auto"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-2xl rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden my-auto">
            <div
              dir={isRtl ? "rtl" : "ltr"}
              className="bg-red-600 text-white px-5 py-4 flex items-center justify-between gap-3"
            >
              <div>
                <h2 className="text-base sm:text-lg font-black">{copy.modalTitle}</h2>
                <p className="text-xs text-red-100 mt-0.5">{copy.modalSub}</p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="p-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white cursor-pointer"
                aria-label="Close"
              >
                <X size={20} />
              </button>
            </div>

            {!showTurkishCard ? (
              <div dir={isRtl ? "rtl" : "ltr"} className="p-4 sm:p-6 space-y-5 max-h-[75vh] overflow-y-auto">
                <div>
                  <h3 className="text-xs font-black uppercase tracking-wider text-slate-500 mb-2.5">
                    {copy.step1}
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {SYMPTOMS.map((s) => {
                      const active = selectedSymptoms.includes(s.id);
                      return (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => toggleSymptom(s.id)}
                          className={`p-3 rounded-xl border text-xs font-bold flex items-center justify-between gap-2 transition-all cursor-pointer ${
                            isRtl ? "text-right" : "text-left"
                          } ${
                            active
                              ? "bg-red-50 border-red-600 text-red-900 ring-1 ring-red-500"
                              : "bg-slate-50 border-slate-200 text-slate-800 hover:border-red-300"
                          }`}
                        >
                          <span>{s.labels[lang] || s.labels.en}</span>
                          {active && <Check size={15} className="text-red-600 shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <h3 className="text-xs font-black uppercase tracking-wider text-slate-500 mb-2.5">
                    {copy.step2}
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {SAFETY_FLAGS.map((f) => {
                      const active = selectedFlags.includes(f.id);
                      return (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => toggleFlag(f.id)}
                          className={`px-3 py-2 rounded-xl border text-xs font-extrabold flex items-center gap-1.5 transition-all cursor-pointer ${
                            active
                              ? "bg-amber-100 border-amber-500 text-amber-950"
                              : "bg-white border-slate-300 text-slate-700 hover:border-amber-400"
                          }`}
                        >
                          <ShieldAlert size={14} className={active ? "text-amber-700" : "text-slate-400"} />
                          <span>{f.labels[lang] || f.labels.en}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-200">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedSymptoms([]);
                      setSelectedFlags([]);
                    }}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-slate-800 cursor-pointer"
                  >
                    <RotateCcw size={14} /> {copy.resetBtn}
                  </button>
                  <button
                    type="button"
                    disabled={selectedSymptoms.length === 0}
                    onClick={() => setShowTurkishCard(true)}
                    className={`inline-flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-black transition-all ${
                      selectedSymptoms.length === 0
                        ? "bg-slate-200 text-slate-400 cursor-not-allowed"
                        : "bg-red-600 hover:bg-red-700 text-white shadow-md cursor-pointer"
                    }`}
                  >
                    <Sparkles size={16} />
                    <span>{copy.showBtn}</span>
                  </button>
                </div>
              </div>
            ) : (
              <div
                dir="ltr"
                className="p-5 sm:p-7 space-y-5 bg-white max-h-[80vh] overflow-y-auto"
              >
                <div className="p-4 rounded-xl bg-red-50 border-2 border-red-200 space-y-1.5">
                  <p
                    lang="tr"
                    translate="no"
                    className="notranslate text-xs font-black uppercase tracking-wider text-red-600"
                  >
                    ECZACIYA NOT · TURİST / YABANCI HASTA
                  </p>
                  <p
                    lang="tr"
                    translate="no"
                    className="notranslate text-lg sm:text-2xl font-black text-slate-900 leading-snug"
                  >
                    Merhaba, Türkçe konuşamıyorum. Aşağıdaki şikayetlerim için yardımcı olabilir misiniz?
                  </p>
                  <p
                    translate="yes"
                    dir={isRtl ? "rtl" : "ltr"}
                    className="text-[11px] sm:text-xs font-medium text-slate-600 leading-snug"
                  >
                    {copy.introTranslated}
                  </p>
                </div>

                <div className="space-y-2.5">
                  {chosenSymptomObjs.map((s) => (
                    <div
                      key={s.id}
                      className="p-4 rounded-xl bg-slate-50 border border-slate-300 space-y-1"
                    >
                      <p
                        lang="tr"
                        translate="no"
                        className="notranslate text-base sm:text-lg font-extrabold text-slate-900 leading-snug"
                      >
                        • {s.turkishForPharmacist}
                      </p>
                      <p
                        translate="yes"
                        dir={isRtl ? "rtl" : "ltr"}
                        className="text-[11px] sm:text-xs font-medium text-slate-500 pl-3 leading-snug"
                      >
                        {s.labels[lang] || s.labels.en}
                      </p>
                    </div>
                  ))}
                </div>

                {chosenFlagObjs.length > 0 && (
                  <div className="space-y-2">
                    {chosenFlagObjs.map((f) => (
                      <div
                        key={f.id}
                        className="p-3.5 rounded-xl bg-amber-100 border-2 border-amber-400 text-amber-950 flex items-start gap-2"
                      >
                        <AlertTriangle size={20} className="text-amber-700 shrink-0 mt-0.5" />
                        <div className="space-y-0.5 flex-1">
                          <p
                            lang="tr"
                            translate="no"
                            className="notranslate font-black text-sm sm:text-base leading-snug"
                          >
                            {f.turkishWarning}
                          </p>
                          <p
                            translate="yes"
                            dir={isRtl ? "rtl" : "ltr"}
                            className="text-[11px] font-semibold text-amber-900/80 leading-snug"
                          >
                            {f.labels[lang] || f.labels.en}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex items-center justify-between gap-3 pt-4 border-t border-slate-200">
                  <button
                    type="button"
                    translate="yes"
                    onClick={() => setShowTurkishCard(false)}
                    className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-extrabold text-xs sm:text-sm cursor-pointer"
                  >
                    {copy.backBtn}
                  </button>
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    className="px-5 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white font-black text-xs sm:text-sm cursor-pointer"
                  >
                    Tamam / OK
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
