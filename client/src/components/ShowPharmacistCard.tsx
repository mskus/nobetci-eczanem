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
    },
    turkishWarning: "NOT: Seyahat sağlık sigortası için kaşeli fatura/fiş rica ediyorum.",
  },
];

const UI_COPY: Record<
  SupportedLang,
  {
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
> = {
  tr: {
    triggerTitle: "Eczacıya Göster Kartı (5 Dilde)",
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
};

export function ShowPharmacistBanner() {
  const { lang } = useLanguage();
  const [open, setOpen] = useState(false);
  const [selectedSymptoms, setSelectedSymptoms] = useState<string[]>([]);
  const [selectedFlags, setSelectedFlags] = useState<string[]>([]);
  const [showTurkishCard, setShowTurkishCard] = useState(false);

  const copy = UI_COPY[lang] || UI_COPY.en;
  const isRtl = lang === "ar";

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
          className="shrink-0 inline-flex items-center justify-center gap-2 bg-white hover:bg-red-50 text-red-700 font-black text-xs sm:text-sm px-4 py-2.5 rounded-xl shadow-sm cursor-pointer transition-all"
        >
          <MessageSquareText size={16} />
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
            {/* Modal Header */}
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
                          <span>{s.labels[lang]}</span>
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
                          <span>{f.labels[lang]}</span>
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
              /* High-contrast Turkish Pharmacist Reading Screen (always LTR Turkish and protected from auto-translate, with subtle translated line below) */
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
                        {s.labels[lang]}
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
                            {f.labels[lang]}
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
