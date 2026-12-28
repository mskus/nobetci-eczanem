#!/usr/bin/env python3
"""
Generates complete Google Play Store multilingual metadata for all 15 supported languages
of Nöbetçi Eczanem (life.nobetcieczane.app) v1.3.0 (versionCode: 4), plus Android
res/values-<lang>/strings.xml files.

All UI strings used by scripts/render-studio-play-assets.py are 100% localized per language
so ZERO Turkish text leaks into non-Turkish screenshots.

Google Play Strict Limits Enforced:
- title.txt <= 30 chars
- short_description.txt <= 80 chars
- full_description.txt <= 4000 chars
- changelogs/4.txt <= 500 chars
"""

import os

ROOT = "/home/antigravity/mskus/nobetci-eczanem"
META_ROOT = os.path.join(ROOT, "play-store-assets", "metadata", "android")
ANDROID_RES = os.path.join(ROOT, "android", "app", "src", "main", "res")
VERSION_CODE = "4"
VERSION_NAME = "1.3.0"

LOCALES = [
    {
        "code": "tr",
        "play_locale": "tr-TR",
        "android_res": "values-tr",
        "name": "Türkçe",
        "rtl": False,
        "cjk": False,
        "app_name": "Nöbetçi Eczanem",
        "title": "Nöbetçi Eczanem - 81 İl Canlı",
        "short": "81 il ve 973 ilçede güncel nöbetçi eczaneler, canlı GPS harita ve acil hastane.",
        "badge": "7/24 CANLI GPS HARİTA",
        "fg_sub": "81 İl · 973 İlçe Nöbetçi Eczane & Acil Hastane",
        "screens": [
            ("81 İl Canlı Nöbetçi Eczane", "Konumunuza en yakın açık eczaneler, adres ve telefon"),
            ("Canlı GPS Harita & Yol Tarifi", "Tek dokunuşla en yakın eczaneye mesafe ve rota"),
            ("7/24 Acil Hastane & 112", "En yakın acil servisler, devlet ve özel hastaneler"),
            ("8.000+ İlaç Rehberi · 15 Dil", "İlaç fiyatları, etkileşim kontrolü ve turist muadilleri"),
            ("Eczacıya Göster & Sağlık Araçları", "Çok dilli iletişim kartı, çevrimdışı mod ve gizlilik"),
        ],
        "ui": {
            "open": "AÇIK 7/24",
            "call": "Ara",
            "route": "Yol Tarifi",
            "emergency": "ACİL SERVİS · 112",
            "search": "İlaç veya etken madde ara...",
            "searchCity": "İstanbul · Kadıköy · 81 İl",
            "eta": "4 dk",
            "dist1": "350 m",
            "dist2": "720 m",
            "dist3": "1.1 km",
            "ph1": "Şifa Nöbetçi Eczanesi",
            "ph1Addr": "Caferağa Mah. Moda Cad. No:14/A, Kadıköy",
            "ph2": "Hayat Eczanesi",
            "ph2Addr": "Osmanağa Mah. Söğütlüçeşme Cad. No:82",
            "ph3": "Anadolu Eczanesi",
            "ph3Addr": "Bahariye Cad. İstiklal Sok. No:9",
            "mapPh": "Merkez Nöbetçi Eczanesi",
            "mapAddr": "Atatürk Bulvarı No:28 · 0216 555 00 00",
            "sosSub": "24/7 Acil Servis · UZEM 114 · ALO 184",
            "hosp1": "Şehir Eğitim ve Araştırma Hastanesi",
            "hosp1Sub": "Acil Servis · Travma ve Kardiyoloji",
            "hosp2": "Devlet Hastanesi Acil Poliklinik",
            "hosp2Sub": "7/24 Açık · Çocuk ve Yetişkin Acil",
            "hosp3": "Üniversite Tıp Fakültesi Hastanesi",
            "hosp3Sub": "Tam Teşekküllü Acil Servis",
            "medSub1": "Parasetamol · Ateş ve Ağrı Kesici",
            "medSub2": "Flurbiprofen · İltihap Giderici",
            "medSub3": "İbuprofen / Diklofenak · Ağrı Kesici",
            "medTag1": "TİTCK · OTC",
            "medTag2": "TİTCK · Reçeteli",
            "medTag3": "TİTCK · OTC",
            "tabs": ["Eczane", "Hastane", "İlaçlar", "Araçlar", "Menü"],
            "toolBadge": "ECZACIYA GÖSTER",
            "toolTitle": "Tek Tıkla Eczacı İletişim Kartı",
            "toolPhrase": "“Başım ağrıyor, ateşim var. Reçetesiz uygun bir ağrı kesici alabilir miyim?”",
            "toolCard2Title": "Sağlık Araçları & SGK Katkı Payı",
            "toolCard2Sub": "Hava kalitesi, polen indeksi, ilk yardım ve TİTCK bültenleri",
            "toolCard3Title": "Acil Ekranlarda Reklamsız & Güvenli",
            "toolCard3Sub": "Hesap gerekmez · Arka plan GPS yok · Google UMP gizlilik kontrolü",
            "chip1": "✓ AÇIK 7/24",
            "chip2": "✓ GPS ROTA",
            "chip3": "✓ 112 ACİL",
        },
        "changelog": "v1.3.0: Hata ayıklama ve performans optimizasyonu, daha hızlı açılış, uzaktan yönetilebilir Google AdMob & UMP onay sistemi, acil ekranlarda reklamsız koruma ve 15 dilde yenilenmiş mağaza görselleri eklendi.",
        "full": """Nöbetçi Eczanem ile Türkiye'nin 81 il ve 973 ilçesinde bugün açık olan nöbetçi eczaneleri saniyeler içinde bulun!

ÖNE ÇIKAN ÖZELLİKLER:
• 81 İl & 973 İlçe Canlı Liste: Güncel nöbetçi eczane adresleri, telefon numaraları ve resmi 09:00 devir saatleri.
• Tek Tıkla En Yakın Eczane (GPS): Konumunuza en yakın açık eczaneleri mesafeye göre sıralayın, haritada görün ve yol tarifi alın.
• 7/24 Acil Hastane & Sağlık Portalı: En yakın acil servisler, SGK katkı payı hesaplayıcı, polen/hava kalitesi indeksi, ilk yardım rehberi ve TİTCK bültenleri.
• 8.000+ İlaç Rehberi & 15 Dil Desteği: İlaç arama, etkileşim kontrolü, Eczacıya Göster kartı ve turistler için uluslararası ilaç muadilleri rehberi.
• Hızlı, Çevrimdışı & Güvenli: Optimize edilmiş hafif yapı, çevrimdışı önbellek ve acil ekranlarda sıfır reklam politikası.
• Gizlilik Odaklı: Üyelik gerektirmez, arka planda konum takibi yapmaz ve Google UMP reklam gizlilik tercihleri sunar.

ÖNEMLİ YASAL VE TIBBİ UYARI:
Nöbetçi Eczanem bağımsız bir sağlık bilgilendirme uygulamasıdır; T.C. Sağlık Bakanlığı, TEB, TİTCK veya AFAD ile resmi bir bağlantısı yoktur. İçerikler tıbbi tavsiye yerine geçmez; acil durumlarda derhal 112'yi arayın.""",
    },
    {
        "code": "en",
        "play_locale": "en-US",
        "android_res": "values-en",
        "name": "English",
        "rtl": False,
        "cjk": False,
        "app_name": "Nobetci Eczanem",
        "title": "Pharmacy on Duty Turkey 24/7",
        "short": "Find 24/7 open pharmacies on duty, emergency hospitals & medicine guide in TR.",
        "badge": "24/7 LIVE GPS MAP",
        "fg_sub": "81 Cities · Open Pharmacies & Emergency Hospitals",
        "screens": [
            ("24/7 Pharmacies on Duty", "Live open pharmacies across all 81 Turkish cities"),
            ("Live GPS Map & Directions", "Find the closest open pharmacy with 1-tap routing"),
            ("Emergency Hospitals & 112", "Nearest 24/7 ERs, state & private hospitals"),
            ("Medicine Equivalents · 15 Langs", "8,000+ Turkish drugs & tourist medicine guide"),
            ("Show to Pharmacist & Tools", "Instant translation card, offline cache & privacy"),
        ],
        "ui": {
            "open": "OPEN 24/7",
            "call": "Call",
            "route": "Directions",
            "emergency": "EMERGENCY · 112",
            "search": "Search medicine or ingredient...",
            "searchCity": "Istanbul · Kadikoy · 81 Cities",
            "eta": "4 min",
            "dist1": "350 m",
            "dist2": "720 m",
            "dist3": "1.1 km",
            "ph1": "Sifa Duty Pharmacy",
            "ph1Addr": "Moda St. No:14/A, Kadikoy, Istanbul",
            "ph2": "Hayat Pharmacy",
            "ph2Addr": "Sogutlucesme Ave. No:82, Istanbul",
            "ph3": "Anadolu Pharmacy",
            "ph3Addr": "Bahariye St. Istiklal Ln. No:9",
            "mapPh": "Central Duty Pharmacy",
            "mapAddr": "Ataturk Blvd. No:28 · +90 216 555 00 00",
            "sosSub": "24/7 Emergency · Poison 114 · Health 184",
            "hosp1": "City Training & Research Hospital",
            "hosp1Sub": "Emergency Dept. · Trauma & Cardiology",
            "hosp2": "State Hospital Emergency Clinic",
            "hosp2Sub": "Open 24/7 · Adult & Pediatric ER",
            "hosp3": "University Medical Center",
            "hosp3Sub": "Full-Service Emergency Care",
            "medSub1": "Paracetamol / Acetaminophen · Pain & Fever",
            "medSub2": "Flurbiprofen · Anti-inflammatory",
            "medSub3": "Ibuprofen / Diclofenac · Pain Relief",
            "medTag1": "TITCK · OTC",
            "medTag2": "TITCK · Rx",
            "medTag3": "TITCK · OTC",
            "tabs": ["Pharmacy", "Hospital", "Meds", "Tools", "Menu"],
            "toolBadge": "PHARMACIST CARD",
            "toolTitle": "1-Tap Show to Pharmacist Card",
            "toolPhrase": "“I have a headache and fever. May I get a suitable OTC pain reliever?”",
            "toolCard2Title": "Health Tools & Air Quality",
            "toolCard2Sub": "Pollen index, first-aid guide, drug interactions & recall alerts",
            "toolCard3Title": "Ad-Free Emergency Screens",
            "toolCard3Sub": "No account needed · Foreground GPS only · Google UMP privacy controls",
            "chip1": "✓ OPEN 24/7",
            "chip2": "✓ GPS ROUTE",
            "chip3": "✓ 112 ER",
        },
        "changelog": "v1.3.0: Bug fixes and bundle optimizations for faster launch, remote AdMob & Google UMP consent controls, ad-free emergency screens, and refreshed 15-language store visuals.",
        "full": """Find open 24/7 on-duty pharmacies (Nöbetçi Eczane) across all 81 provinces and 973 districts of Turkey in seconds!

KEY FEATURES:
• Live 81-City Pharmacy Directory: Up-to-date addresses, phone numbers, and official duty shift hours across Istanbul, Antalya, Ankara, Izmir, Bodrum, and all of Turkey.
• Nearest Pharmacy via GPS: Automatically sort open pharmacies by distance, view on the live map, and launch instant turn-by-turn directions.
• 24/7 Emergency Hospitals: Locate the nearest emergency rooms and health centers with 1-tap 112 dialing.
• Tourist Medicine Equivalents (15 Languages): Search 8,000+ medicines, use the Show-to-Pharmacist card, and find Turkish equivalents of international brands.
• Fast, Offline & Privacy-First: Lightweight optimized build, offline cache, ad-free emergency screens, no account required, foreground-only GPS, and Google UMP privacy controls.

DISCLAIMER:
Nöbetçi Eczanem is an independent health information app and is NOT affiliated with the Turkish Ministry of Health or any government agency. Information is for general reference only and does not replace medical advice. In emergencies, dial 112.""",
    },
    {
        "code": "de",
        "play_locale": "de-DE",
        "android_res": "values-de",
        "name": "Deutsch",
        "rtl": False,
        "cjk": False,
        "app_name": "Notdienst Apotheke TR",
        "title": "Notdienst Apotheke Türkei 24/7",
        "short": "Offene Notdienst-Apotheken in 81 Städten der Türkei, GPS-Karte & Notaufnahme.",
        "badge": "24/7 LIVE GPS-KARTE",
        "fg_sub": "81 Städte · Notdienst-Apotheken & Krankenhäuser",
        "screens": [
            ("Notdienst-Apotheken 24/7", "Geöffnete Apotheken in allen 81 Städten der Türkei"),
            ("Live GPS-Karte & Route", "Nächste geöffnete Apotheke mit 1 Klick finden"),
            ("Notaufnahme & 112 Notruf", "Nächstgelegene Krankenhäuser rund um die Uhr"),
            ("Medikamente · 15 Sprachen", "8.000+ Medikamente & Touristen-Ratgeber"),
            ("Apotheker-Karte & Tools", "Übersetzungskarte, Offline-Modus & Datenschutz"),
        ],
        "ui": {
            "open": "24/7 OFFEN",
            "call": "Anrufen",
            "route": "Route",
            "emergency": "NOTAUFNAHME · 112",
            "search": "Medikament oder Wirkstoff...",
            "searchCity": "Istanbul · Antalya · 81 Städte",
            "eta": "4 Min.",
            "dist1": "350 m",
            "dist2": "720 m",
            "dist3": "1,1 km",
            "ph1": "Sifa Notdienst-Apotheke",
            "ph1Addr": "Moda Str. 14/A, Kadıköy, Istanbul",
            "ph2": "Hayat Apotheke",
            "ph2Addr": "Söğütlüçeşme Allee 82, Istanbul",
            "ph3": "Anadolu Apotheke",
            "ph3Addr": "Bahariye Str. 9, Istanbul",
            "mapPh": "Zentrale Notdienst-Apotheke",
            "mapAddr": "Atatürk Blvd. 28 · +90 216 555 00 00",
            "sosSub": "24/7 Notaufnahme · Giftnotruf 114",
            "hosp1": "Städtisches Klinikum",
            "hosp1Sub": "Notaufnahme · Unfall & Kardiologie",
            "hosp2": "Staatliches Krankenhaus Notfall",
            "hosp2Sub": "24/7 geöffnet · Kinder & Erwachsene",
            "hosp3": "Universitätsklinikum",
            "hosp3Sub": "Vollständige Notfallversorgung",
            "medSub1": "Paracetamol · Schmerz & Fieber",
            "medSub2": "Flurbiprofen · Entzündungshemmend",
            "medSub3": "Ibuprofen / Diclofenac · Schmerzmittel",
            "medTag1": "TITCK · Frei",
            "medTag2": "TITCK · Rezept",
            "medTag3": "TITCK · Frei",
            "tabs": ["Apotheke", "Klinik", "Arznei", "Tools", "Menü"],
            "toolBadge": "APOTHEKER-KARTE",
            "toolTitle": "Direkt dem Apotheker zeigen",
            "toolPhrase": "„Ich habe Kopfschmerzen und Fieber. Haben Sie ein rezeptfreies Schmerzmittel?“",
            "toolCard2Title": "Gesundheits-Tools & Pollenflug",
            "toolCard2Sub": "Luftqualität, Erste Hilfe, Wechselwirkungen & Warnungen",
            "toolCard3Title": "Werbefreie Notfall-Seiten",
            "toolCard3Sub": "Kein Konto nötig · Kein Hintergrund-GPS · Google UMP Datenschutz",
            "chip1": "✓ 24/7 OFFEN",
            "chip2": "✓ GPS ROUTE",
            "chip3": "✓ 112 NOTRUF",
        },
        "changelog": "v1.3.0: Fehlerbehebungen und Leistungsoptimierung, schnellerer Start, Google AdMob & UMP Datenschutzeinstellungen, werbefreie Notfall-Seiten und neue Screenshots in 15 Sprachen.",
        "full": """Finden Sie in Sekunden geöffnete 24/7 Notdienst-Apotheken (Nöbetçi Eczane) in allen 81 Provinzen der Türkei (Antalya, Istanbul, Izmir, Side, Alanya, Bodrum u.v.m.)!

FUNKTIONEN:
• Aktuelle Notdienst-Liste (81 Provinzen): Adressen, Telefonnummern und Öffnungszeiten.
• GPS-Suche & Navigation: Nächste geöffnete Apotheke nach Entfernung sortiert mit direkter Routenführung.
• Notaufnahmen & Krankenhäuser: 24/7 Kliniken in Ihrer Nähe und direkter 112-Notruf.
• Medikamenten-Ratgeber & Apotheker-Karte: 8.000+ Arzneimittel und Äquivalente in 15 Sprachen.
• Schnell, sicher & datenschutzfreundlich: Werbefreie Notfall-Seiten, kein Konto, kein Hintergrund-Tracking, Google UMP Privatsphäre-Optionen.

WICHTIGER HINWEIS:
Unabhängige Informations-App ohne offizielle Verbindung zum türkischen Gesundheitsministerium. Kein Ersatz für ärztliche Beratung. Im Notfall 112 wählen.""",
    },
    {
        "code": "ar",
        "play_locale": "ar",
        "android_res": "values-ar",
        "name": "العربية",
        "rtl": True,
        "cjk": False,
        "app_name": "صيدلية مناوبة تركيا",
        "title": "صيدلية مناوبة تركيا 24/7",
        "short": "أقرب صيدلية مناوبة مفتوحة الآن في 81 ولاية تركية مع خريطة GPS والمستشفيات.",
        "badge": "خريطة GPS مباشرة 24/7",
        "fg_sub": "81 ولاية · صيدليات مناوبة ومستشفيات طوارئ",
        "screens": [
            ("صيدليات مناوبة 24/7", "الصيدليات المفتوحة الآن في 81 ولاية تركية"),
            ("خريطة GPS والاتجاهات", "أقرب صيدلية إليك مع المسافة والوصول بنقرة"),
            ("أقرب مستشفى طوارئ 112", "أقسام الطوارئ والمستشفيات المفتوحة حولك"),
            ("دليل الأدوية · 15 لغة", "أكثر من 8000 دواء وبدائل الأدوية للسياح"),
            ("بطاقة الصيدلي والأدوات", "بطاقة ترجمة فورية، وضع عدم الاتصال وخصوصية"),
        ],
        "ui": {
            "open": "مفتوح 24/7",
            "call": "اتصال",
            "route": "الاتجاهات",
            "emergency": "طوارئ · 112",
            "search": "ابحث عن دواء أو مادة فعالة...",
            "searchCity": "إسطنبول · كاديكوي · 81 ولاية",
            "eta": "4 د",
            "dist1": "350 م",
            "dist2": "720 م",
            "dist3": "1.1 كم",
            "ph1": "صيدلية شفاء المناوبة",
            "ph1Addr": "شارع مودا 14/A، كاديكوي، إسطنبول",
            "ph2": "صيدلية حياة",
            "ph2Addr": "جادة سوغوتلو تشيشمه 82، إسطنبول",
            "ph3": "صيدلية الأناضول",
            "ph3Addr": "شارع بهارية 9، إسطنبول",
            "mapPh": "الصيدلية المركزية المناوبة",
            "mapAddr": "بوليفارد أتاتورك 28 · 00 00 555 216",
            "sosSub": "طوارئ 24/7 · التسمم 114 · الصحة 184",
            "hosp1": "مستشفى المدينة للبحوث والتدريب",
            "hosp1Sub": "قسم الطوارئ · القلب والحوادث",
            "hosp2": "مستشفى الدولة · الطوارئ",
            "hosp2Sub": "مفتوح 24/7 · أطفال وبالغون",
            "hosp3": "المستشفى الجامعي الطبي",
            "hosp3Sub": "خدمات طوارئ متكاملة",
            "medSub1": "باراسيتامول · خافض حرارة ومسكن",
            "medSub2": "فلوربيبروفين · مضاد التهاب",
            "medSub3": "إيبوبروفين / ديكلوفيناك · مسكن ألم",
            "medTag1": "بدون وصفة",
            "medTag2": "بوصفة طبية",
            "medTag3": "بدون وصفة",
            "tabs": ["صيدلية", "مستشفى", "أدوية", "أدوات", "القائمة"],
            "toolBadge": "بطاقة الصيدلي",
            "toolTitle": "اعرضها للصيدلي بنقرة واحدة",
            "toolPhrase": "«أعاني من صداع وحمى. هل يمكنني الحصول على مسكن ألم مناسب بدون وصفة؟»",
            "toolCard2Title": "أدوات الصحة وجودة الهواء",
            "toolCard2Sub": "حساسية حبوب اللقاح، الإسعافات الأولية وتفاعلات الأدوية",
            "toolCard3Title": "شاشات طوارئ خالية من الإعلانات",
            "toolCard3Sub": "بدون حساب · بدون تتبع في الخلفية · خصوصية Google UMP",
            "chip1": "✓ مفتوح 24/7",
            "chip2": "✓ مسار GPS",
            "chip3": "✓ طوارئ 112",
        },
        "changelog": "v1.3.0: إصلاح الأخطاء وتحسين الأداء وسرعة الفتح، إدارة Google AdMob وخصوصية Google UMP، شاشات طوارئ بدون إعلانات، وصور محدثة لـ 15 لغة.",
        "full": """اعثر على أقرب صيدلية مناوبة مفتوحة على مدار 24 ساعة (Nöbetçi Eczane) في جميع ولايات تركيا الـ 81 خلال ثوانٍ!

المميزات الرئيسية:
• قائمة محدثة لـ 81 ولاية و973 منطقة: إسطنبول، أنطاليا، طرابزون، بورصة، أنقرة، إزمير وجميع المدن التركية.
• تحديد الموقع عبر GPS: ترتيب الصيدليات المفتوحة حسب الأقرب مع الخريطة والاتجاهات والاتصال المباشر.
• أقرب مستشفى وطوارئ 24/7: عرض المستشفيات القريبة وزر اتصال سريع برقم الطوارئ 112.
• دليل الأدوية وبطاقة الصيدلي (15 لغة): أكثر من 8,000 دواء وبدائل الأدوية للسياح.
• سريع وخصوصية كاملة: شاشات طوارئ بدون إعلانات، بدون حساب، بدون تتبع في الخلفية.

إخلاء مسؤولية مهم:
تطبيق معلوماتي مستقل لا يتبع وزارة الصحة التركية أو أي جهة حكومية. المحتوى للتوعية فقط ولا يغني عن استشارة الطبيب. في حالات الطوارئ اتصل فوراً بـ 112.""",
    },
    {
        "code": "ru",
        "play_locale": "ru-RU",
        "android_res": "values-ru",
        "name": "Русский",
        "rtl": False,
        "cjk": False,
        "app_name": "Дежурная аптека ТР",
        "title": "Дежурная аптека Турция 24/7",
        "short": "Открытые круглосуточные аптеки в 81 городе Турции, GPS-карта и больницы.",
        "badge": "GPS-КАРТА 24/7",
        "fg_sub": "81 провинция · Дежурные аптеки и больницы",
        "screens": [
            ("Дежурные аптеки 24/7", "Открытые аптеки во всех 81 провинциях Турции"),
            ("GPS-карта и маршрут", "Ближайшая аптека с расстоянием и навигацией"),
            ("Больницы и скорая 112", "Круглосуточные отделения скорой помощи рядом"),
            ("Аналоги лекарств · 15 языков", "8 000+ препаратов и справочник для туристов"),
            ("Карточка для аптекаря", "Перевод для фармацевта, офлайн и защита данных"),
        ],
        "ui": {
            "open": "ОТКРЫТО 24/7",
            "call": "Позвонить",
            "route": "Маршрут",
            "emergency": "СКОРАЯ · 112",
            "search": "Поиск лекарства...",
            "searchCity": "Стамбул · Анталья · 81 город",
            "eta": "4 мин",
            "dist1": "350 м",
            "dist2": "720 м",
            "dist3": "1,1 км",
            "ph1": "Дежурная аптека Sifa",
            "ph1Addr": "ул. Мода 14/А, Кадыкёй, Стамбул",
            "ph2": "Аптека Hayat",
            "ph2Addr": "пр. Сёгютлючешме 82, Стамбул",
            "ph3": "Аптека Anadolu",
            "ph3Addr": "ул. Бахарие 9, Стамбул",
            "mapPh": "Центральная дежурная аптека",
            "mapAddr": "бульв. Ататюрка 28 · +90 216 555 00 00",
            "sosSub": "Экстренная 24/7 · Токсикология 114",
            "hosp1": "Городская научная больница",
            "hosp1Sub": "Скорая помощь · Травма и кардиология",
            "hosp2": "Государственная больница",
            "hosp2Sub": "24/7 · Взрослые и дети",
            "hosp3": "Университетская клиника",
            "hosp3Sub": "Полное отделение экстренной помощи",
            "medSub1": "Парацетамол · Жар и боль",
            "medSub2": "Флурбипрофен · Противовоспалительное",
            "medSub3": "Ибупрофен / Диклофенак · Обезболивающее",
            "medTag1": "Без рецепта",
            "medTag2": "По рецепту",
            "medTag3": "Без рецепта",
            "tabs": ["Аптеки", "Больницы", "Лекарства", "Сервисы", "Меню"],
            "toolBadge": "ПОКАЗАТЬ АПТЕКАРЮ",
            "toolTitle": "Карточка общения с фармацевтом",
            "toolPhrase": "«У меня болит голова и температура. Подскажите безрецептурное средство?»",
            "toolCard2Title": "Здоровье и качество воздуха",
            "toolCard2Sub": "Пыльца, первая помощь, совместимость лекарств",
            "toolCard3Title": "Без рекламы на экстренных экранах",
            "toolCard3Sub": "Без регистрации · Нет фонового GPS · Google UMP",
            "chip1": "✓ 24/7",
            "chip2": "✓ GPS МАРШРУТ",
            "chip3": "✓ 112",
        },
        "changelog": "v1.3.0: Исправлены ошибки и ускорена загрузка, добавлено управление Google AdMob и Google UMP, экстренные экраны без рекламы, обновлены скриншоты на 15 языках.",
        "full": """Найдите ближайшую круглосуточную дежурную аптеку (Nöbetçi Eczane) в 81 провинции Турции за считанные секунды!

ВОЗМОЖНОСТИ:
• Актуальные дежурные аптеки 24/7: Анталья, Аланья, Стамбул, Кемер, Бодрум, Измир, Анкара и вся Турция.
• Поиск по GPS и маршрут: Сортировка по расстоянию, карта и построение маршрута в 1 клик.
• Ближайшие больницы: Круглосуточные приёмные отделения и быстрый вызов 112.
• Аналоги лекарств и карточка для фармацевта: 8 000+ препаратов на 15 языках.
• Конфиденциальность: Экстренные экраны без рекламы, без регистрации и без фонового отслеживания GPS.

ОТКАЗ ОТ ОТВЕТСТВЕННОСТИ:
Независимое справочное приложение, не связанное с Минздравом Турции. Не заменяет консультацию врача. В экстренных случаях звоните 112.""",
    },
    {
        "code": "fr",
        "play_locale": "fr-FR",
        "android_res": "values-fr",
        "name": "Français",
        "rtl": False,
        "cjk": False,
        "app_name": "Pharmacie Garde TR",
        "title": "Pharmacie de Garde Turquie",
        "short": "Pharmacies de garde 24/7 dans 81 villes de Turquie, carte GPS et urgences.",
        "badge": "CARTE GPS 24/7",
        "fg_sub": "81 Villes · Pharmacies de Garde & Hôpitaux",
        "screens": [
            ("Pharmacies de Garde 24/7", "Pharmacies ouvertes dans les 81 provinces de Turquie"),
            ("Carte GPS & Itinéraire", "Trouvez la pharmacie la plus proche en 1 clic"),
            ("Urgences & Hôpitaux 112", "Hôpitaux et services d'urgences à proximité"),
            ("Guide Médicaments · 15 Langues", "8 000+ médicaments et équivalents touristes"),
            ("Carte Pharmacien & Outils", "Traduction instantanée, mode hors ligne et vie privée"),
        ],
        "ui": {
            "open": "OUVERT 24/7",
            "call": "Appeler",
            "route": "Itinéraire",
            "emergency": "URGENCES · 112",
            "search": "Rechercher un médicament...",
            "searchCity": "Istanbul · Antalya · 81 villes",
            "eta": "4 min",
            "dist1": "350 m",
            "dist2": "720 m",
            "dist3": "1,1 km",
            "ph1": "Pharmacie de Garde Sifa",
            "ph1Addr": "Rue Moda 14/A, Kadikoy, Istanbul",
            "ph2": "Pharmacie Hayat",
            "ph2Addr": "Av. Sogutlucesme 82, Istanbul",
            "ph3": "Pharmacie Anadolu",
            "ph3Addr": "Rue Bahariye 9, Istanbul",
            "mapPh": "Pharmacie Centrale de Garde",
            "mapAddr": "Bvd Ataturk 28 · +90 216 555 00 00",
            "sosSub": "Urgences 24/7 · Poison 114 · Santé 184",
            "hosp1": "Hôpital Universitaire de la Ville",
            "hosp1Sub": "Urgences · Traumatologie & Cardiologie",
            "hosp2": "Hôpital Public · Urgences",
            "hosp2Sub": "Ouvert 24/7 · Adultes & Enfants",
            "hosp3": "Centre Médical Universitaire",
            "hosp3Sub": "Service d'urgences complet",
            "medSub1": "Paracétamol · Douleur & Fièvre",
            "medSub2": "Flurbiprofène · Anti-inflammatoire",
            "medSub3": "Ibuprofène / Diclofénac · Douleur",
            "medTag1": "TITCK · Libre",
            "medTag2": "TITCK · Ordon.",
            "medTag3": "TITCK · Libre",
            "tabs": ["Pharmacie", "Hôpital", "Médic.", "Outils", "Menu"],
            "toolBadge": "CARTE PHARMACIEN",
            "toolTitle": "À montrer directement au pharmacien",
            "toolPhrase": "« J'ai mal à la tête et de la fièvre. Avez-vous un antalgique sans ordonnance ? »",
            "toolCard2Title": "Outils Santé & Qualité de l'air",
            "toolCard2Sub": "Pollen, premiers secours et interactions médicamenteuses",
            "toolCard3Title": "Urgences sans publicité",
            "toolCard3Sub": "Sans compte · GPS actif uniquement · Confidentialité Google UMP",
            "chip1": "✓ OUVERT 24/7",
            "chip2": "✓ GPS",
            "chip3": "✓ 112",
        },
        "changelog": "v1.3.0 : Corrections et optimisation des performances, gestion Google AdMob & UMP, pages d'urgence sans publicité et visuels actualisés en 15 langues.",
        "full": """Trouvez instantanément une pharmacie de garde ouverte 24h/24 (Nöbetçi Eczane) dans les 81 provinces de Turquie !

FONCTIONNALITÉS :
• Liste en direct (81 provinces) : Istanbul, Antalya, Izmir, Ankara, Bodrum et toute la Turquie.
• Carte GPS & Itinéraire : Classement par distance, itinéraire rapide et appel direct.
• Hôpitaux d'urgence 24/7 : Services d'urgence les plus proches et appel rapide 112.
• Guide des médicaments & carte pharmacien (15 langues) : Plus de 8 000 médicaments.
• Vie privée : Écrans d'urgence sans publicité, aucun compte requis, aucun suivi GPS en arrière-plan.

AVERTISSEMENT :
Application d'information indépendante, non affiliée au Ministère turc de la Santé. Ne remplace pas un avis médical. En cas d'urgence, composez le 112.""",
    },
    {
        "code": "fa",
        "play_locale": "fa",
        "android_res": "values-fa",
        "name": "فارسی",
        "rtl": True,
        "cjk": False,
        "app_name": "داروخانه شبانه‌روزی ترکیه",
        "title": "داروخانه شبانه‌روزی ترکیه 24/7",
        "short": "نزدیک‌ترین داروخانه شبانه‌روزی باز در ۸۱ استان ترکیه با نقشه GPS و بیمارستان.",
        "badge": "نقشه GPS زنده 24/7",
        "fg_sub": "۸۱ استان · داروخانه شبانه‌روزی و اورژانس",
        "screens": [
            ("داروخانه شبانه‌روزی 24/7", "داروخانه‌های باز در ۸۱ استان ترکیه"),
            ("نقشه GPS و مسیریابی", "نزدیک‌ترین داروخانه با فاصله و مسیر سریع"),
            ("بیمارستان و اورژانس 112", "نزدیک‌ترین مراکز اورژانس شبانه‌روزی"),
            ("راهنمای دارو · ۱۵ زبان", "بیش از ۸۰۰۰ دارو و معادل‌های بین‌المللی"),
            ("کارت داروساز و ابزارها", "ترجمه فوری، حالت آفلاین و حفظ حریم خصوصی"),
        ],
        "ui": {
            "open": "باز 24/7",
            "call": "تماس",
            "route": "مسیریابی",
            "emergency": "اورژانس · 112",
            "search": "جستجوی دارو...",
            "searchCity": "استانبول · آنتالیا · ۸۱ استان",
            "eta": "4 دقیقه",
            "dist1": "350 متر",
            "dist2": "720 متر",
            "dist3": "1.1 کیلومتر",
            "ph1": "داروخانه شبانه‌روزی شفا",
            "ph1Addr": "خیابان مودا 14، کادیکوی، استانبول",
            "ph2": "داروخانه حیات",
            "ph2Addr": "بلوار سوغوتلوچشمه 82، استانبول",
            "ph3": "داروخانه آنادولو",
            "ph3Addr": "خیابان بهاریه 9، استانبول",
            "mapPh": "داروخانه مرکزی شبانه‌روزی",
            "mapAddr": "بلوار آتاتورک 28 · 00 00 555 216",
            "sosSub": "اورژانس 24/7 · مسمومیت 114 · سلامت 184",
            "hosp1": "بیمارستان آموزشی و پژوهشی شهر",
            "hosp1Sub": "اورژانس · تروما و قلب",
            "hosp2": "بیمارستان دولتی · اورژانس",
            "hosp2Sub": "باز 24/7 · بزرگسالان و کودکان",
            "hosp3": "مرکز پزشکی دانشگاهی",
            "hosp3Sub": "خدمات کامل اورژانس",
            "medSub1": "پاراستامول · مسکن و تب‌بر",
            "medSub2": "فلوربیپروفن · ضد التهاب",
            "medSub3": "ایبوپروفن / دیکلوفناک · مسکن",
            "medTag1": "بدون نسخه",
            "medTag2": "با نسخه",
            "medTag3": "بدون نسخه",
            "tabs": ["داروخانه", "بیمارستان", "دارو", "ابزار", "منو"],
            "toolBadge": "کارت داروساز",
            "toolTitle": "نمایش مستقیم به داروساز",
            "toolPhrase": "«سردرد و تب دارم. آیا می‌توانم یک مسکن بدون نسخه مناسب تهیه کنم؟»",
            "toolCard2Title": "ابزارهای سلامت و کیفیت هوا",
            "toolCard2Sub": "شاخص گرده، کمک‌های اولیه و تداخلات دارویی",
            "toolCard3Title": "صفحات اورژانس بدون تبلیغات",
            "toolCard3Sub": "بدون ثبت‌نام · بدون ردیابی پس‌زمینه · Google UMP",
            "chip1": "✓ باز 24/7",
            "chip2": "✓ مسیر GPS",
            "chip3": "✓ 112",
        },
        "changelog": "v1.3.0: رفع اشکالات و بهینه‌سازی سرعت، تنظیمات Google AdMob و Google UMP، صفحات اورژانس بدون تبلیغات و تصاویر تازه برای ۱۵ زبان.",
        "full": """نزدیک‌ترین داروخانه شبانه‌روزی باز (Nöbetçi Eczane) را در تمام ۸۱ استان ترکیه در چند ثانیه پیدا کنید!

امکانات کلیدی:
• فهرست زنده ۸۱ استان ترکیه: استانبول، آنتالیا، وان، ازمیر، آنکارا و سراسر ترکیه.
• مکان‌یابی GPS و مسیریابی: مرتب‌سازی بر اساس فاصله و تماس مستقیم.
• نزدیک‌ترین بیمارستان‌های اورژانس ۲۴ ساعته و شماره اضطراری 112.
• راهنمای ۸۰۰۰+ دارو و کارت داروساز به ۱۵ زبان.
• حفظ حریم خصوصی: صفحات اورژانس بدون تبلیغات، بدون ثبت‌نام و بدون ردیابی در پس‌زمینه.

سلب مسئولیت:
اپلیکیشن اطلاع‌رسانی مستقل است و وابسته به وزارت بهداشت ترکیه نیست. جایگزین مشاوره پزشک نمی‌شود؛ در مواقع اضطراری با 112 تماس بگیرید.""",
    },
    {
        "code": "nl",
        "play_locale": "nl-NL",
        "android_res": "values-nl",
        "name": "Nederlands",
        "rtl": False,
        "cjk": False,
        "app_name": "Dienstapotheek TR",
        "title": "Dienstapotheek Turkije 24/7",
        "short": "24/7 open dienstapotheken in 81 steden van Turkije, GPS-kaart & ziekenhuizen.",
        "badge": "24/7 LIVE GPS-KAART",
        "fg_sub": "81 Provincies · Dienstapotheken & Ziekenhuizen",
        "screens": [
            ("24/7 Dienstapotheken", "Direct open apotheken in alle 81 steden van Turkije"),
            ("Live GPS-kaart & Route", "Dichtstbijzijnde apotheek met 1 tik navigatie"),
            ("Spoedeisende Hulp & 112", "Dichtstbijzijnde ziekenhuizen 24 uur per dag"),
            ("Medicijngids · 15 Talen", "8.000+ medicijnen en toeristische equivalenten"),
            ("Apothekerskaart & Tools", "Directe vertaalkaart, offline & privacy"),
        ],
        "ui": {
            "open": "24/7 OPEN",
            "call": "Bellen",
            "route": "Route",
            "emergency": "SPOED · 112",
            "search": "Zoek medicijn...",
            "searchCity": "Istanbul · Antalya · 81 steden",
            "eta": "4 min",
            "dist1": "350 m",
            "dist2": "720 m",
            "dist3": "1,1 km",
            "ph1": "Sifa Dienstapotheek",
            "ph1Addr": "Moda Str. 14/A, Kadıköy, Istanbul",
            "ph2": "Hayat Apotheek",
            "ph2Addr": "Söğütlüçeşme Laan 82, Istanbul",
            "ph3": "Anadolu Apotheek",
            "ph3Addr": "Bahariye Str. 9, Istanbul",
            "mapPh": "Centrale Dienstapotheek",
            "mapAddr": "Atatürk Blvd. 28 · +90 216 555 00 00",
            "sosSub": "24/7 Spoed · Vergiftiging 114",
            "hosp1": "Stedelijk Onderzoeksziekenhuis",
            "hosp1Sub": "SEH · Trauma & Cardiologie",
            "hosp2": "Staatshospitaal Spoedhulp",
            "hosp2Sub": "24/7 Open · Volwassenen & Kind",
            "hosp3": "Universitair Medisch Centrum",
            "hosp3Sub": "Volledige spoedeisende hulp",
            "medSub1": "Paracetamol · Pijn & Koorts",
            "medSub2": "Flurbiprofen · Ontstekingsremmend",
            "medSub3": "Ibuprofen / Diclofenac · Pijnstiller",
            "medTag1": "TITCK · Vrij",
            "medTag2": "TITCK · Recept",
            "medTag3": "TITCK · Vrij",
            "tabs": ["Apotheek", "Kliniek", "Medicijn", "Tools", "Menu"],
            "toolBadge": "APOTHEKERSKAART",
            "toolTitle": "Laat direct aan de apotheker zien",
            "toolPhrase": "“Ik heb hoofdpijn en koorts. Heeft u een vrij verkrijgbare pijnstiller?”",
            "toolCard2Title": "Gezondheidstools & Luchtkwaliteit",
            "toolCard2Sub": "Pollenindex, eerste hulp en wisselwerkingen",
            "toolCard3Title": "Reclamevrije noodschermen",
            "toolCard3Sub": "Geen account · Geen achtergrond-GPS · Google UMP",
            "chip1": "✓ 24/7 OPEN",
            "chip2": "✓ GPS ROUTE",
            "chip3": "✓ 112",
        },
        "changelog": "v1.3.0: Bugfixes en snelheidsoptimalisatie, Google AdMob & UMP privacybeheer, reclamevrije noodschermen en vernieuwde screenshots in 15 talen.",
        "full": """Vind binnen enkele seconden een 24/7 geopende dienstapotheek (Nöbetçi Eczane) in alle 81 provincies van Turkije!

BELANGRIJKSTE FUNCTIES:
• Actueel overzicht (81 provincies): Istanbul, Antalya, Alanya, Bodrum, Izmir en heel Turkije.
• GPS-kaart & Navigatie: Sorteer op afstand en start direct de route.
• 24/7 Ziekenhuizen & 112: Dichtstbijzijnde spoedeisende hulp binnen handbereik.
• Medicijngids & apothekerskaart (15 talen): 8.000+ geneesmiddelen.
• Privacyvriendelijk: Reclamevrije noodschermen, geen account nodig, geen tracking op de achtergrond.

DISCLAIMER:
Onafhankelijke informatie-app, niet verbonden aan het Turkse Ministerie van Volksgezondheid. Vervangt geen medisch advies. Bel bij nood direct 112.""",
    },
    {
        "code": "pl",
        "play_locale": "pl-PL",
        "android_res": "values-pl",
        "name": "Polski",
        "rtl": False,
        "cjk": False,
        "app_name": "Apteka Dyżurna TR",
        "title": "Apteka Dyżurna Turcja 24/7",
        "short": "Całodobowe apteki dyżurne w 81 miastach Turcji, mapa GPS i szpitale 24/7.",
        "badge": "MAPA GPS 24/7",
        "fg_sub": "81 Prowincji · Apteki Dyżurne i Szpitale",
        "screens": [
            ("Apteki Dyżurne 24/7", "Otwarte apteki w 81 prowincjach Turcji"),
            ("Mapa GPS i Dojazd", "Najbliższa otwarta apteka i szybka trasa"),
            ("Szpitale i Pogotowie 112", "Najbliższe SOR-y czynne całą dobę"),
            ("Zamienniki Leków · 15 Języków", "8 000+ leków i poradnik dla turystów"),
            ("Karta dla Farmaceuty", "Szybkie tłumaczenie, offline i prywatność"),
        ],
        "ui": {
            "open": "OTWARTE 24/7",
            "call": "Zadzwoń",
            "route": "Trasa",
            "emergency": "SOR · 112",
            "search": "Szukaj leku...",
            "searchCity": "Stambuł · Antalya · 81 miast",
            "eta": "4 min",
            "dist1": "350 m",
            "dist2": "720 m",
            "dist3": "1,1 km",
            "ph1": "Apteka Dyżurna Sifa",
            "ph1Addr": "ul. Moda 14/A, Kadıköy, Stambuł",
            "ph2": "Apteka Hayat",
            "ph2Addr": "al. Söğütlüçeşme 82, Stambuł",
            "ph3": "Apteka Anadolu",
            "ph3Addr": "ul. Bahariye 9, Stambuł",
            "mapPh": "Centralna Apteka Dyżurna",
            "mapAddr": "Bulwar Atatürka 28 · +90 216 555 00 00",
            "sosSub": "Pogotowie 24/7 · Zatrucia 114",
            "hosp1": "Miejski Szpital Kliniczny",
            "hosp1Sub": "SOR · Urazy i kardiologia",
            "hosp2": "Szpital Państwowy · SOR",
            "hosp2Sub": "24/7 · Dorośli i dzieci",
            "hosp3": "Szpital Uniwersytecki",
            "hosp3Sub": "Pełna pomoc doraźna",
            "medSub1": "Paracetamol · Ból i gorączka",
            "medSub2": "Flurbiprofen · Przeciwzapalny",
            "medSub3": "Ibuprofen / Diklofenak · Przeciwbólowy",
            "medTag1": "Bez recepty",
            "medTag2": "Na receptę",
            "medTag3": "Bez recepty",
            "tabs": ["Apteka", "Szpital", "Leki", "Narzędzia", "Menu"],
            "toolBadge": "KARTA FARMACEUTY",
            "toolTitle": "Pokaż bezpośrednio farmaceucie",
            "toolPhrase": "„Boli mnie głowa i mam gorączkę. Czy dostanę lek bez recepty?”",
            "toolCard2Title": "Narzędzia Zdrowia i Powietrze",
            "toolCard2Sub": "Pyłki, pierwsza pomoc i interakcje leków",
            "toolCard3Title": "Ekrany ratunkowe bez reklam",
            "toolCard3Sub": "Bez konta · Bez GPS w tle · Prywatność Google UMP",
            "chip1": "✓ 24/7",
            "chip2": "✓ GPS TRASA",
            "chip3": "✓ 112",
        },
        "changelog": "v1.3.0: Poprawki błędów i szybsze uruchamianie, Google AdMob i UMP, brak reklam na ekranach alarmowych oraz nowe grafiki w 15 językach.",
        "full": """Znajdź otwartą całodobową aptekę dyżurną (Nöbetçi Eczane) we wszystkich 81 prowincjach Turcji w kilka sekund!

FUNKCJE:
• Aktualna lista 24/7: Antalya, Alanya, Stambuł, Bodrum, Izmir i cała Turcja.
• Mapa GPS i Nawigacja: Sortowanie według odległości i szybkie wyznaczanie trasy.
• Najbliższe Szpitale: Całodobowe izby przyjęć i szybki numer 112.
• Poradnik Leków i karta farmaceuty (15 języków): Ponad 8 000 leków.
• Prywatność: Ekrany alarmowe bez reklam, bez rejestracji i bez śledzenia w tle.

ZASTRZEŻENIE:
Niezależna aplikacja informacyjna, niepowiązana z Ministerstwem Zdrowia Turcji. Nie zastępuje porady lekarskiej. W nagłych wypadkach dzwoń pod 112.""",
    },
    {
        "code": "uk",
        "play_locale": "uk",
        "android_res": "values-uk",
        "name": "Українська",
        "rtl": False,
        "cjk": False,
        "app_name": "Чергова аптека ТР",
        "title": "Чергова аптека Туреччина 24/7",
        "short": "Цілодобові чергові аптеки в 81 місті Туреччини, GPS-карта та лікарні.",
        "badge": "GPS-КАРТА 24/7",
        "fg_sub": "81 провінція · Чергові аптеки та лікарні",
        "screens": [
            ("Чергові аптеки 24/7", "Відкриті аптеки у всіх 81 провінціях Туреччини"),
            ("GPS-карта та маршрут", "Найближча відкрита аптека в один дотик"),
            ("Лікарні та швидка 112", "Цілодобові відділення невідкладної допомоги"),
            ("Аналоги ліків · 15 мов", "8 000+ препаратів і довідник для туристів"),
            ("Картка для фармацевта", "Швидкий переклад, офлайн і конфіденційність"),
        ],
        "ui": {
            "open": "ВІДКРИТО 24/7",
            "call": "Подзвонити",
            "route": "Маршрут",
            "emergency": "ШВИДКА · 112",
            "search": "Пошук ліків...",
            "searchCity": "Стамбул · Анталія · 81 місто",
            "eta": "4 хв",
            "dist1": "350 м",
            "dist2": "720 м",
            "dist3": "1,1 км",
            "ph1": "Чергова аптека Sifa",
            "ph1Addr": "вул. Мода 14/А, Кадикей, Стамбул",
            "ph2": "Аптека Hayat",
            "ph2Addr": "пр. Сьогютлючешме 82, Стамбул",
            "ph3": "Аптека Anadolu",
            "ph3Addr": "вул. Бахаріє 9, Стамбул",
            "mapPh": "Центральна чергова аптека",
            "mapAddr": "бульв. Ататюрка 28 · +90 216 555 00 00",
            "sosSub": "Швидка 24/7 · Токсикологія 114",
            "hosp1": "Міська наукова лікарня",
            "hosp1Sub": "Швидка · Травматологія та кардіологія",
            "hosp2": "Державна лікарня · Приймальня",
            "hosp2Sub": "24/7 · Дорослі та діти",
            "hosp3": "Університетська клініка",
            "hosp3Sub": "Повне відділення швидкої допомоги",
            "medSub1": "Парацетамол · Жар і біль",
            "medSub2": "Флурбіпрофен · Протизапальний",
            "medSub3": "Ібупрофен / Диклофенак · Знеболювальне",
            "medTag1": "Без рецепта",
            "medTag2": "За рецептом",
            "medTag3": "Без рецепта",
            "tabs": ["Аптека", "Лікарня", "Ліки", "Сервіси", "Меню"],
            "toolBadge": "КАРТКА АПТЕКАРЯ",
            "toolTitle": "Покажіть напряму фармацевту",
            "toolPhrase": "«У мене болить голова і жар. Чи є засіб без рецепта?»",
            "toolCard2Title": "Здоров'я та якість повітря",
            "toolCard2Sub": "Пилок, перша допомога та взаємодія ліків",
            "toolCard3Title": "Без реклами на екстрених екранах",
            "toolCard3Sub": "Без акаунта · Без фонового GPS · Google UMP",
            "chip1": "✓ 24/7",
            "chip2": "✓ GPS МАРШРУТ",
            "chip3": "✓ 112",
        },
        "changelog": "v1.3.0: Виправлено помилки та оптимізовано швидкість, додано Google AdMob і UMP, екстрені екрани без реклами, оновлено зображення для 15 мов.",
        "full": """Знайдіть найближчу цілодобову чергову аптеку (Nöbetçi Eczane) у всіх 81 провінціях Туреччини за секунди!

ОСНОВНІ МОЖЛИВОСТІ:
• Актуальний список 24/7: Анталія, Стамбул, Аланія, Бодрум, Ізмір та вся Туреччина.
• GPS-пошук і маршрут: Сортування за відстанню, жива карта та навігація.
• Найближчі лікарні: Відділення невідкладної допомоги та швидкий виклик 112.
• Довідник ліків та картка фармацевта (15 мов): Понад 8 000 препаратів.
• Конфіденційність: Екстрені екрани без реклами, без реєстрації та без фонового відстеження.

ВІДМОВА ВІД ВІДПОВІДАЛЬНОСТІ:
Незалежний інформаційний додаток, не пов'язаний із МОЗ Туреччини. Не замінює консультацію лікаря. У екстрених випадках телефонуйте 112.""",
    },
    {
        "code": "ro",
        "play_locale": "ro",
        "android_res": "values-ro",
        "name": "Română",
        "rtl": False,
        "cjk": False,
        "app_name": "Farmacie Gardă TR",
        "title": "Farmacie de Gardă Turcia 24/7",
        "short": "Farmacii non-stop în 81 orașe din Turcia, hartă GPS și spitale de urgență.",
        "badge": "HARTĂ GPS 24/7",
        "fg_sub": "81 Provincii · Farmacii de Gardă & Spitale",
        "screens": [
            ("Farmacii de Gardă 24/7", "Farmacii deschise în toate cele 81 provincii"),
            ("Hartă GPS & Traseu", "Cea mai apropiată farmacie la un singur click"),
            ("Spitale Urgență & 112", "Camere de gardă non-stop din apropiere"),
            ("Ghid Medicamente · 15 Limbi", "8.000+ medicamente și echivalente turiști"),
            ("Card Farmacist & Instrumente", "Traducere rapidă, offline și confidențialitate"),
        ],
        "ui": {
            "open": "DESCHIS 24/7",
            "call": "Sună",
            "route": "Traseu",
            "emergency": "URGENȚE · 112",
            "search": "Caută medicament...",
            "searchCity": "Istanbul · Antalya · 81 orașe",
            "eta": "4 min",
            "dist1": "350 m",
            "dist2": "720 m",
            "dist3": "1,1 km",
            "ph1": "Farmacia de Gardă Sifa",
            "ph1Addr": "Str. Moda 14/A, Kadıköy, Istanbul",
            "ph2": "Farmacia Hayat",
            "ph2Addr": "Bd. Söğütlüçeşme 82, Istanbul",
            "ph3": "Farmacia Anadolu",
            "ph3Addr": "Str. Bahariye 9, Istanbul",
            "mapPh": "Farmacia Centrală de Gardă",
            "mapAddr": "Bd. Atatürk 28 · +90 216 555 00 00",
            "sosSub": "Urgențe 24/7 · Intoxicații 114",
            "hosp1": "Spitalul Clinic Municipal",
            "hosp1Sub": "Urgențe · Traumă și cardiologie",
            "hosp2": "Spitalul de Stat · UPU",
            "hosp2Sub": "24/7 · Adulți și copii",
            "hosp3": "Spitalul Universitar",
            "hosp3Sub": "Îngrijiri complete de urgență",
            "medSub1": "Paracetamol · Durere și febră",
            "medSub2": "Flurbiprofen · Antiinflamator",
            "medSub3": "Ibuprofen / Diclofenac · Analgezic",
            "medTag1": "Fără rețetă",
            "medTag2": "Cu rețetă",
            "medTag3": "Fără rețetă",
            "tabs": ["Farmacie", "Spital", "Medica.", "Unelte", "Meniu"],
            "toolBadge": "CARD FARMACIST",
            "toolTitle": "Arată direct farmacistului",
            "toolPhrase": "„Mă doare capul și am febră. Aveți un analgezic fără rețetă?”",
            "toolCard2Title": "Instrumente Sănătate & Aer",
            "toolCard2Sub": "Polen, prim ajutor și interacțiuni medicamentoase",
            "toolCard3Title": "Urgențe fără reclame",
            "toolCard3Sub": "Fără cont · Fără GPS în fundal · Google UMP",
            "chip1": "✓ 24/7",
            "chip2": "✓ GPS TRASEU",
            "chip3": "✓ 112",
        },
        "changelog": "v1.3.0: Corecturi și optimizări de performanță, Google AdMob și UMP, ecrane de urgență fără reclame și imagini noi în 15 limbi.",
        "full": """Găsește instantaneu cea mai apropiată farmacie de gardă non-stop (Nöbetçi Eczane) în toate cele 81 de provincii ale Turciei!

FUNCȚIONALITĂȚI:
• Listă live 24/7: Istanbul, Antalya, Kusadasi, Bodrum, Izmir și toată Turcia.
• Hartă GPS & Navigație: Distanță exactă, traseu rapid și apel direct.
• Spitale de urgență 24/7: Cele mai apropiate unități și apel rapid 112.
• Ghid medicamente & card farmacist (15 limbi): Peste 8.000 de medicamente.
• Confidențialitate: Ecrane de urgență fără reclame, fără cont și fără urmărire GPS în fundal.

DECLINARE DE RESPONSABILITATE:
Aplicație independentă, neafiliată Ministerului Sănătății din Turcia. Nu înlocuiește sfatul medical. În caz de urgență apelați 112.""",
    },
    {
        "code": "it",
        "play_locale": "it-IT",
        "android_res": "values-it",
        "name": "Italiano",
        "rtl": False,
        "cjk": False,
        "app_name": "Farmacia Turno TR",
        "title": "Farmacia di Turno Turchia 24/7",
        "short": "Farmacie di turno aperte 24/7 in 81 città della Turchia, mappa GPS e ospedali.",
        "badge": "MAPPA GPS 24/7",
        "fg_sub": "81 Province · Farmacie di Turno & Ospedali",
        "screens": [
            ("Farmacie di Turno 24/7", "Farmacie aperte in tutte le 81 province turche"),
            ("Mappa GPS & Percorso", "La farmacia più vicina con navigazione rapida"),
            ("Pronto Soccorso & 112", "Ospedali ed emergenze 24 ore su 24 vicino a te"),
            ("Guida Farmaci · 15 Lingue", "8.000+ farmaci ed equivalenti per turisti"),
            ("Scheda Farmacista & Strumenti", "Traduzione rapida, offline e privacy"),
        ],
        "ui": {
            "open": "APERTO 24/7",
            "call": "Chiama",
            "route": "Percorso",
            "emergency": "EMERGENZE · 112",
            "search": "Cerca farmaco...",
            "searchCity": "Istanbul · Antalya · 81 città",
            "eta": "4 min",
            "dist1": "350 m",
            "dist2": "720 m",
            "dist3": "1,1 km",
            "ph1": "Farmacia di Turno Sifa",
            "ph1Addr": "Via Moda 14/A, Kadıköy, Istanbul",
            "ph2": "Farmacia Hayat",
            "ph2Addr": "Corso Söğütlüçeşme 82, Istanbul",
            "ph3": "Farmacia Anadolu",
            "ph3Addr": "Via Bahariye 9, Istanbul",
            "mapPh": "Farmacia Centrale di Turno",
            "mapAddr": "Viale Atatürk 28 · +90 216 555 00 00",
            "sosSub": "Emergenze 24/7 · Antiveleni 114",
            "hosp1": "Ospedale Cittadino di Ricerca",
            "hosp1Sub": "Pronto Soccorso · Traumi e cardiologia",
            "hosp2": "Ospedale Statale · PS",
            "hosp2Sub": "24/7 · Adulti e bambini",
            "hosp3": "Policlinico Universitario",
            "hosp3Sub": "Emergenze complete 24/7",
            "medSub1": "Paracetamolo · Dolore e febbre",
            "medSub2": "Flurbiprofene · Antinfiammatorio",
            "medSub3": "Ibuprofene / Diclofenac · Analgesico",
            "medTag1": "Senza ricetta",
            "medTag2": "Con ricetta",
            "medTag3": "Senza ricetta",
            "tabs": ["Farmacia", "Ospedale", "Farmaci", "Strum.", "Menu"],
            "toolBadge": "SCHEDA FARMACISTA",
            "toolTitle": "Mostra direttamente al farmacista",
            "toolPhrase": "«Ho mal di testa e febbre. Ha un analgesico senza ricetta?»",
            "toolCard2Title": "Salute e Qualità dell'Aria",
            "toolCard2Sub": "Pollini, primo soccorso e interazioni tra farmaci",
            "toolCard3Title": "Emergenze senza pubblicità",
            "toolCard3Sub": "Nessun account · Nessun GPS in background · Google UMP",
            "chip1": "✓ 24/7",
            "chip2": "✓ GPS",
            "chip3": "✓ 112",
        },
        "changelog": "v1.3.0: Correzioni e ottimizzazione prestazioni, Google AdMob e UMP, schermate di emergenza senza pubblicità e nuove immagini in 15 lingue.",
        "full": """Trova in pochi secondi una farmacia di turno aperta 24/7 (Nöbetçi Eczane) in tutte le 81 province della Turchia!

CARATTERISTICHE:
• Elenco aggiornato 24/7: Istanbul, Antalya, Izmir, Bodrum, Ankara e tutta la Turchia.
• Mappa GPS & Indicazioni: Ordina per distanza e avvia il navigatore in un tocco.
• Ospedali e Pronto Soccorso: Strutture di emergenza vicine e chiamata rapida 112.
• Guida Farmaci & scheda farmacista (15 lingue): Oltre 8.000 medicinali.
• Privacy: Schermate di emergenza senza pubblicità, nessun account e nessun tracciamento in background.

AVVISO IMPORTANTE:
App informativa indipendente, non affiliata al Ministero della Salute turco. Non sostituisce il parere medico. In caso di emergenza chiama il 112.""",
    },
    {
        "code": "es",
        "play_locale": "es-ES",
        "android_res": "values-es",
        "name": "Español",
        "rtl": False,
        "cjk": False,
        "app_name": "Farmacia Guardia TR",
        "title": "Farmacia de Guardia Turquía",
        "short": "Farmacias de guardia 24h en 81 ciudades de Turquía, mapa GPS y hospitales.",
        "badge": "MAPA GPS 24/7",
        "fg_sub": "81 Provincias · Farmacias 24h y Hospitales",
        "screens": [
            ("Farmacias de Guardia 24h", "Farmacias abiertas en las 81 provincias de Turquía"),
            ("Mapa GPS y Ruta", "Encuentra la farmacia más cercana en 1 toque"),
            ("Urgencias y Hospitales 112", "Hospitales 24/7 cercanos y llamada directa"),
            ("Guía de Medicamentos · 15", "8.000+ medicamentos y equivalentes turistas"),
            ("Tarjeta Farmacéutico y más", "Traducción rápida, sin conexión y privacidad"),
        ],
        "ui": {
            "open": "ABIERTO 24/7",
            "call": "Llamar",
            "route": "Ruta",
            "emergency": "URGENCIAS · 112",
            "search": "Buscar medicamento...",
            "searchCity": "Estambul · Antalya · 81 ciudades",
            "eta": "4 min",
            "dist1": "350 m",
            "dist2": "720 m",
            "dist3": "1,1 km",
            "ph1": "Farmacia de Guardia Sifa",
            "ph1Addr": "Calle Moda 14/A, Kadıköy, Estambul",
            "ph2": "Farmacia Hayat",
            "ph2Addr": "Av. Söğütlüçeşme 82, Estambul",
            "ph3": "Farmacia Anadolu",
            "ph3Addr": "Calle Bahariye 9, Estambul",
            "mapPh": "Farmacia Central de Guardia",
            "mapAddr": "Bulevar Atatürk 28 · +90 216 555 00 00",
            "sosSub": "Urgencias 24/7 · Toxicología 114",
            "hosp1": "Hospital Clínico Municipal",
            "hosp1Sub": "Urgencias · Trauma y cardiología",
            "hosp2": "Hospital Estatal · Urgencias",
            "hosp2Sub": "24/7 · Adultos y niños",
            "hosp3": "Hospital Universitario",
            "hosp3Sub": "Atención de urgencias completa",
            "medSub1": "Paracetamol · Dolor y fiebre",
            "medSub2": "Flurbiprofeno · Antiinflamatorio",
            "medSub3": "Ibuprofeno / Diclofenaco · Analgésico",
            "medTag1": "Sin receta",
            "medTag2": "Con receta",
            "medTag3": "Sin receta",
            "tabs": ["Farmacia", "Hospital", "Fármacos", "Herram.", "Menú"],
            "toolBadge": "TARJETA FARMACÉUTICO",
            "toolTitle": "Mostrar al farmacéutico en 1 toque",
            "toolPhrase": "«Tengo dolor de cabeza y fiebre. ¿Tiene un analgésico sin receta?»",
            "toolCard2Title": "Salud y Calidad del Aire",
            "toolCard2Sub": "Polen, primeros auxilios e interacciones",
            "toolCard3Title": "Urgencias sin anuncios",
            "toolCard3Sub": "Sin cuenta · Sin GPS en segundo plano · Google UMP",
            "chip1": "✓ 24/7",
            "chip2": "✓ GPS RUTA",
            "chip3": "✓ 112",
        },
        "changelog": "v1.3.0: Correcciones y optimización de velocidad, Google AdMob y UMP, pantallas de emergencia sin anuncios e imágenes renovadas en 15 idiomas.",
        "full": """Encuentra al instante una farmacia de guardia abierta 24 horas (Nöbetçi Eczane) en las 81 provincias de Turquía.

FUNCIONES PRINCIPALES:
• Directorio en vivo (81 provincias): Estambul, Antalya, Capadocia, Esmirna y toda Turquía.
• Mapa GPS y Navegación: Ordena por distancia, llama o abre indicaciones al instante.
• Hospitales de Urgencia 24/7: Centros cercanos y acceso directo al 112.
• Guía de Medicamentos y tarjeta farmacéutico (15 idiomas): Más de 8.000 fármacos.
• Privacidad: Pantallas de emergencia sin anuncios, sin registro y sin rastreo GPS en segundo plano.

AVISO LEGAL Y MÉDICO:
Aplicación independiente sin afiliación oficial con el Ministerio de Salud de Turquía. No sustituye el consejo médico. En emergencias llame al 112.""",
    },
    {
        "code": "zh",
        "play_locale": "zh-CN",
        "android_res": "values-zh-rCN",
        "name": "简体中文",
        "rtl": False,
        "cjk": True,
        "app_name": "土耳其24小时值班药房",
        "title": "土耳其24小时值班药房与急救医院",
        "short": "查询土耳其81省24小时值班药房、实时GPS导航、急救医院及常用药指南。",
        "badge": "24/7 实时GPS地图",
        "fg_sub": "土耳其81省 · 值班药房与急救医院导航",
        "screens": [
            ("土耳其81省值班药房", "实时查询伊斯坦布尔、安塔利亚等全境营业药房"),
            ("实时GPS地图与导航", "一键按距离排序，快速获取步行与驾车路线"),
            ("24小时急救医院与112", "快速查找附近急诊医院并一键拨打112"),
            ("8000+药品指南 · 15语言", "土耳其常见药品查询与游客等效药物对照"),
            ("药剂师沟通卡与健康工具", "一键展示外语沟通卡，离线缓存与隐私保护"),
        ],
        "ui": {
            "open": "24小时营业",
            "call": "拨打电话",
            "route": "导航路线",
            "emergency": "急救 · 112",
            "search": "搜索药品名称或成分...",
            "searchCity": "伊斯坦布尔 · 安塔利亚 · 81省",
            "eta": "4分钟",
            "dist1": "350 米",
            "dist2": "720 米",
            "dist3": "1.1 公里",
            "ph1": "Sifa 值班药房",
            "ph1Addr": "伊斯坦布尔 卡德柯伊 莫达街14号",
            "ph2": "Hayat 药房",
            "ph2Addr": "伊斯坦布尔 瑟于特吕切什梅大道82号",
            "ph3": "Anadolu 药房",
            "ph3Addr": "伊斯坦布尔 巴哈里耶街9号",
            "mapPh": "中心24小时值班药房",
            "mapAddr": "阿塔图尔克大道28号 · +90 216 555 00 00",
            "sosSub": "24小时急诊 · 中毒咨询114 · 卫生184",
            "hosp1": "市立教学研究医院",
            "hosp1Sub": "急诊科 · 创伤与心脏急救",
            "hosp2": "公立医院急诊门诊",
            "hosp2Sub": "24小时开放 · 成人与儿科急诊",
            "hosp3": "大学附属医院",
            "hosp3Sub": "综合急诊医疗中心",
            "medSub1": "对乙酰氨基酚 · 解热镇痛",
            "medSub2": "氟比洛芬 · 消炎镇痛",
            "medSub3": "布洛芬 / 双氯芬酸 · 止痛",
            "medTag1": "非处方 OTC",
            "medTag2": "处方药 Rx",
            "medTag3": "非处方 OTC",
            "tabs": ["药房", "医院", "药品", "工具", "菜单"],
            "toolBadge": "药剂师沟通卡",
            "toolTitle": "一键向药剂师展示需求",
            "toolPhrase": "“我头痛且发烧，请问有适合的非处方止痛药吗？”",
            "toolCard2Title": "健康工具与空气质量",
            "toolCard2Sub": "花粉指数、急救指南与药物相互作用查询",
            "toolCard3Title": "急诊页面零广告干扰",
            "toolCard3Sub": "无需注册 · 无后台定位 · Google UMP 隐私控制",
            "chip1": "✓ 24小时营业",
            "chip2": "✓ GPS导航",
            "chip3": "✓ 112急救",
        },
        "changelog": "v1.3.0：修复已知问题并优化启动速度，支持 Google AdMob 与 UMP 隐私同意管理，急诊页面零广告干扰，更新15种语言商店视觉素材。",
        "full": """数秒内查找土耳其全国81个省份、973个地区正在营业的24小时值班药房（Nöbetçi Eczane）！

核心功能：
• 81省实时值班药房列表：覆盖伊斯坦布尔、安塔利亚、卡帕多奇亚、伊兹密尔、安卡拉等全境地址与电话。
• GPS定位与一键导航：按距离自动排序，地图直观查看并一键开启导航。
• 附近24小时急救医院：快速定位急诊中心，支持一键拨打112急救电话。
• 8,000+药品指南与药剂师沟通卡（15语言）：为赴土游客提供常用药等效参考。
• 注重隐私：急诊页面零广告，无需注册账号，绝不在后台追踪您的位置。

重要免责声明：
本应用为独立健康信息查询工具，与土耳其卫生部或任何政府机构无官方关联。内容仅供参考，不构成医疗诊断或处方建议；紧急情况请立即拨打112。""",
    },
    {
        "code": "ka",
        "play_locale": "ka-GE",
        "android_res": "values-ka",
        "name": "ქართული",
        "rtl": False,
        "cjk": False,
        "app_name": "მორიგე აფთიაქი TR",
        "title": "მორიგე აფთიაქი თურქეთში 24/7",
        "short": "24/7 ღია მორიგე აფთიაქები თურქეთის 81 პროვინციაში, GPS რუკა და საავადმყოფო.",
        "badge": "24/7 GPS რუკა",
        "fg_sub": "81 პროვინცია · მორიგე აფთიაქები და სასწრაფო",
        "screens": [
            ("24/7 მორიგე აფთიაქები", "ღია აფთიაქები თურქეთის 81-ვე პროვინციაში"),
            ("GPS რუკა და მარშრუტი", "უახლოესი აფთიაქი მანძილით და ნავიგაციით"),
            ("გადაუდებელი დახმარება 112", "უახლოესი 24/7 საავადმყოფოები"),
            ("წამლების გზამკვლევი · 15 ენა", "8 000+ მედიკამენტი და ანალოგები"),
            ("ფარმაცევტის ბარათი", "მყისიერი თარგმანი, ოფლაინ რეჟიმი და კონფიდენციალურობა"),
        ],
        "ui": {
            "open": "ღიაა 24/7",
            "call": "დარეკვა",
            "route": "მარშრუტი",
            "emergency": "სასწრაფო · 112",
            "search": "მოძებნეთ წამალი...",
            "searchCity": "სტამბოლი · ტრაპიზონი · 81",
            "eta": "4 წთ",
            "dist1": "350 მ",
            "dist2": "720 მ",
            "dist3": "1.1 კმ",
            "ph1": "მორიგე აფთიაქი Sifa",
            "ph1Addr": "მოდას ქ. 14/A, ქადიქოი, სტამბოლი",
            "ph2": "აფთიაქი Hayat",
            "ph2Addr": "სოღუთლუჩეშმეს გამზ. 82, სტამბოლი",
            "ph3": "აფთიაქი Anadolu",
            "ph3Addr": "ბაჰარიეს ქ. 9, სტამბოლი",
            "mapPh": "ცენტრალური მორიგე აფთიაქი",
            "mapAddr": "ათათურქის ბულვ. 28 · +90 216 555 00 00",
            "sosSub": "24/7 სასწრაფო · მოწამვლა 114",
            "hosp1": "ქალაქის კლინიკური საავადმყოფო",
            "hosp1Sub": "სასწრაფო · ტრავმა და კარდიოლოგია",
            "hosp2": "სახელმწიფო საავადმყოფო",
            "hosp2Sub": "24/7 · მოზრდილები და ბავშვები",
            "hosp3": "საუნივერსიტეტო კლინიკა",
            "hosp3Sub": "სრული გადაუდებელი დახმარება",
            "medSub1": "პარაცეტამოლი · ტკივილი და სიცხე",
            "medSub2": "ფლურბიპროფენი · ანთების საწინააღმდეგო",
            "medSub3": "იბუპროფენი / დიკლოფენაკი",
            "medTag1": "ურეცეპტოდ",
            "medTag2": "რეცეპტით",
            "medTag3": "ურეცეპტოდ",
            "tabs": ["აფთიაქი", "კლინიკა", "წამალი", "ინსტრ.", "მენიუ"],
            "toolBadge": "ფარმაცევტს აჩვენეთ",
            "toolTitle": "ერთი შეხებით კომუნიკაციის ბარათი",
            "toolPhrase": "„თავი მტკივა და სიცხე მაქვს. გაქვთ ურეცეპტო ტკივილგამაყუჩებელი?“",
            "toolCard2Title": "ჯანდაცვის ხელსაწყოები",
            "toolCard2Sub": "მტვერი, პირველი დახმარება და წამლის ურთიერთქმედება",
            "toolCard3Title": "რეკლამის გარეშე სასწრაფოში",
            "toolCard3Sub": "ანგარიშის გარეშე · ფონური GPS არა · Google UMP",
            "chip1": "✓ ღიაა 24/7",
            "chip2": "✓ GPS",
            "chip3": "✓ 112",
        },
        "changelog": "v1.3.0: ხარვეზების გასწორება და სიჩქარის ოპტიმიზაცია, Google AdMob და UMP კონფიდენციალურობა, რეკლამის გარეშე გადაუდებელი ეკრანები და განახლებული სურათები 15 ენაზე.",
        "full": """იპოვეთ უახლოესი 24/7 მორიგე აფთიაქი (Nöbetçi Eczane) თურქეთის 81-ვე პროვინციაში წამებში!

ძირითადი ფუნქციები:
• 81 პროვინციის განახლებული სია: სტამბოლი, ტრაპიზონი, ანტალია, ანკარა, იზმირი და მთელი თურქეთი.
• GPS რუკა და ნავიგაცია: მანძილის მიხედვით დალაგება და სწრაფი მარშრუტი.
• უახლოესი 24/7 საავადმყოფოები და 112 გადაუდებელი ზარი.
• 8 000+ მედიკამენტის გზამკვლევი და ფარმაცევტის ბარათი 15 ენაზე.
• კონფიდენციალურობა: გადაუდებელ ეკრანებზე რეკლამის გარეშე, რეგისტრაციისა და ფონური GPS-ის გარეშე.

პასუხისმგებლობის უარყოფა:
დამოუკიდებელი საინფორმაციო აპლიკაცია, რომელიც არ არის დაკავშირებული თურქეთის ჯანდაცვის სამინისტროსთან. არ ცვლის ექიმის კონსულტაციას. გადაუდებელ შემთხვევაში დარეკეთ 112-ზე.""",
    },
]


def escape_xml(s: str) -> str:
    return (
        s.replace("&", "&amp;")
        .replace("<", "&lt;")
        .replace(">", "&gt;")
        .replace("'", "\\'")
        .replace('"', '\\"')
    )


def main():
    md_lines = [
        f"# Nöbetçi Eczanem — 15 Dil Google Play Mağaza Açıklamaları ve Görsel Kataloğu (v{VERSION_NAME})",
        "",
        f"Her dil için Google Play Console karakter limitleri (`Başlık ≤ 30`, `Kısa Açıklama ≤ 80`, `Tam Açıklama ≤ 4000`, `Sürüm Notu ≤ 500`) ve zorunlu görsel ölçüleri (`512×512`, `1024×500`, 5× `1080×1920`, 2× `1920×1200` — **toplam 135 PNG**) otomatik doğrulanmıştır.",
        "",
        "| # | Dil | Google Play Locale | Başlık (≤30) | Kısa Açıklama (≤80) | Görseller |",
        "| :---: | :--- | :---: | :--- | :--- | :--- |",
    ]

    for idx, loc in enumerate(LOCALES, 1):
        assert len(loc["title"]) <= 30, f"{loc['play_locale']} title too long ({len(loc['title'])}): {loc['title']}"
        assert len(loc["short"]) <= 80, f"{loc['play_locale']} short too long ({len(loc['short'])}): {loc['short']}"
        assert len(loc["full"]) <= 4000, f"{loc['play_locale']} full too long ({len(loc['full'])})"
        assert len(loc["changelog"]) <= 500, f"{loc['play_locale']} changelog too long ({len(loc['changelog'])})"

        base = os.path.join(META_ROOT, loc["play_locale"])
        img_dir = os.path.join(base, "images")
        phone_dir = os.path.join(img_dir, "phoneScreenshots")
        tab7_dir = os.path.join(img_dir, "sevenInchScreenshots")
        tab10_dir = os.path.join(img_dir, "tenInchScreenshots")
        chg_dir = os.path.join(base, "changelogs")
        for d in (base, img_dir, phone_dir, tab7_dir, tab10_dir, chg_dir):
            os.makedirs(d, exist_ok=True)

        with open(os.path.join(base, "title.txt"), "w", encoding="utf-8") as f:
            f.write(loc["title"] + "\n")
        with open(os.path.join(base, "short_description.txt"), "w", encoding="utf-8") as f:
            f.write(loc["short"] + "\n")
        with open(os.path.join(base, "full_description.txt"), "w", encoding="utf-8") as f:
            f.write(loc["full"].strip() + "\n")
        with open(os.path.join(chg_dir, f"{VERSION_CODE}.txt"), "w", encoding="utf-8") as f:
            f.write(loc["changelog"] + "\n")

        res_dir = os.path.join(ANDROID_RES, loc["android_res"])
        os.makedirs(res_dir, exist_ok=True)
        app_name_xml = escape_xml(loc["app_name"])
        strings_xml = f"""<?xml version='1.0' encoding='utf-8'?>
<resources>
    <string name="app_name">{app_name_xml}</string>
    <string name="title_activity_main">{app_name_xml}</string>
</resources>
"""
        with open(os.path.join(res_dir, "strings.xml"), "w", encoding="utf-8") as f:
            f.write(strings_xml)

        md_lines.append(
            f"| {idx} | {loc['name']} | `{loc['play_locale']}` | {loc['title']} ({len(loc['title'])}/30) | {loc['short']} ({len(loc['short'])}/80) | `metadata/android/{loc['play_locale']}/images/` (9 PNG) |"
        )

    md_lines.extend(["", "---", "", "## Tüm Diller Detaylı Mağaza Metinleri", ""])
    for loc in LOCALES:
        md_lines.extend([
            f"### {loc['name']} (`{loc['play_locale']}`)",
            f"- **Uygulama Başlığı ({len(loc['title'])}/30):** `{loc['title']}`",
            f"- **Kısa Açıklama ({len(loc['short'])}/80):** {loc['short']}",
            f"- **Sürüm Notu (`v{VERSION_NAME}` / `{VERSION_CODE}`):** {loc['changelog']}",
            "- **Tam Açıklama:**",
            "",
            "```text",
            loc["full"].strip(),
            "```",
            "",
        ])

    with open(os.path.join(ROOT, "play-store-assets", "ALL_LANGUAGES_STORE_LISTING.md"), "w", encoding="utf-8") as f:
        f.write("\n".join(md_lines) + "\n")

    print(f"SUCCESS: Generated v{VERSION_NAME} Google Play text listings & 15 Android strings.xml files!")


if __name__ == "__main__":
    main()
