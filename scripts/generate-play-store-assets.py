#!/usr/bin/env python3
"""
Generates complete Google Play Store multilingual metadata & localized graphic assets
for all 15 supported languages of Nöbetçi Eczanem (life.nobetcieczane.app), plus
Android res/values-<lang>/strings.xml files.

Google Play Strict Limits Enforced:
- title.txt <= 30 chars
- short_description.txt <= 80 chars
- full_description.txt <= 4000 chars
- changelogs/3.txt <= 500 chars
- icon.png: 512x512 PNG
- featureGraphic.png: 1024x500 PNG
- phoneScreenshots/*.png: 1080x1920 PNG (4 localized screens per language)
- sevenInchScreenshots/1_tablet.png & tenInchScreenshots/1_tablet.png: 1920x1200 PNG
"""

import os
import textwrap
from PIL import Image, ImageDraw, ImageFont

ROOT = "/home/antigravity/mskus/nobetci-eczanem"
META_ROOT = os.path.join(ROOT, "play-store-assets", "metadata", "android")
ANDROID_RES = os.path.join(ROOT, "android", "app", "src", "main", "res")
ICON_SRC = Image.open(os.path.join(ROOT, "client", "public", "pwa-512x512.png")).convert("RGBA")

FONT_DEJAVU_BOLD = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
FONT_DEJAVU_REG = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"
FONT_CJK_BOLD = "/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc"
FONT_CJK_REG = "/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc"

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
        ],
        "ui": {
            "open": "AÇIK 7/24",
            "call": "Ara",
            "route": "Yol Tarifi",
            "emergency": "ACİL SERVİS · 112",
            "search": "İlaç veya etken madde ara...",
            "dist1": "350 m",
            "dist2": "720 m",
            "dist3": "1.1 km",
        },
        "changelog": "v1.2.0: 15 dil desteği, Google AdMob & UMP gizlilik tercihi yönetimi, gelişmiş harita performansı ve canlı site senkronizasyonu eklendi.",
        "full": """Nöbetçi Eczanem ile Türkiye'nin 81 il ve 973 ilçesinde bugün açık olan nöbetçi eczaneleri saniyeler içinde bulun!

ÖNE ÇIKAN ÖZELLİKLER:
• 81 İl & 973 İlçe Canlı Liste: Güncel nöbetçi eczane adresleri, telefon numaraları ve nöbet saatleri.
• Tek Tıkla En Yakın Eczane (GPS): Konumunuza en yakın açık eczaneleri mesafeye göre sıralayın, haritada görün ve yol tarifi alın.
• 7/24 Acil Hastane & Sağlık Portalı: En yakın acil servisler, SGK katkı payı hesaplayıcı, polen/hava kalitesi indeksi, ilk yardım rehberi ve TİTCK bültenleri.
• 8.000+ İlaç Rehberi & 15 Dil Desteği: İlaç arama, etkileşim kontrolü ve turistler için uluslararası ilaç muadilleri rehberi.
• Gizlilik Odaklı: Üyelik gerektirmez, arka planda konum takibi yapmaz.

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
        ],
        "ui": {
            "open": "OPEN 24/7",
            "call": "Call",
            "route": "Directions",
            "emergency": "EMERGENCY · 112",
            "search": "Search medicine or ingredient...",
            "dist1": "350 m",
            "dist2": "720 m",
            "dist3": "1.1 km",
        },
        "changelog": "v1.2.0: Expanded to 15 languages, improved map performance, live website auto-sync, and Google UMP privacy consent controls.",
        "full": """Find open 24/7 on-duty pharmacies (Nöbetçi Eczane) across all 81 provinces and 973 districts of Turkey in seconds!

KEY FEATURES:
• Live 81-City Pharmacy Directory: Up-to-date addresses, phone numbers, and duty hours across Istanbul, Antalya, Ankara, Izmir, Bodrum, and all of Turkey.
• Nearest Pharmacy via GPS: Automatically sort open pharmacies by distance, view on the live map, and launch instant turn-by-turn directions.
• 24/7 Emergency Hospitals: Locate the nearest emergency rooms and health centers with 1-tap 112 dialing.
• Tourist Medicine Equivalents (15 Languages): Search 8,000+ medicines and find Turkish equivalents of international brands.
• Privacy-First: No account required, foreground-only GPS, zero background tracking.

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
        ],
        "ui": {
            "open": "24/7 OFFEN",
            "call": "Anrufen",
            "route": "Route",
            "emergency": "NOTAUFNAHME · 112",
            "search": "Medikament oder Wirkstoff...",
            "dist1": "350 m",
            "dist2": "720 m",
            "dist3": "1,1 km",
        },
        "changelog": "v1.2.0: 15 Sprachen, verbesserte Kartenleistung, automatische Live-Synchronisierung und Google UMP Datenschutzverwaltung.",
        "full": """Finden Sie in Sekunden geöffnete 24/7 Notdienst-Apotheken (Nöbetçi Eczane) in allen 81 Provinzen der Türkei (Antalya, Istanbul, Izmir, Side, Alanya, Bodrum u.v.m.)!

FUNKTIONEN:
• Aktuelle Notdienst-Liste (81 Provinzen): Adressen, Telefonnummern und Öffnungszeiten.
• GPS-Suche & Navigation: Nächste geöffnete Apotheke nach Entfernung sortiert mit direkter Routenführung.
• Notaufnahmen & Krankenhäuser: 24/7 Kliniken in Ihrer Nähe und direkter 112-Notruf.
• Medikamenten-Ratgeber für Urlauber: 8.000+ Arzneimittel und deutsche/türkische Wirkstoff-Äquivalente in 15 Sprachen.
• Datenschutz: Kein Konto erforderlich, kein Hintergrund-Tracking.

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
        ],
        "ui": {
            "open": "مفتوح 24/7",
            "call": "اتصال",
            "route": "الاتجاهات",
            "emergency": "طوارئ · 112",
            "search": "ابحث عن دواء أو مادة فعالة...",
            "dist1": "350 م",
            "dist2": "720 م",
            "dist3": "1.1 كم",
        },
        "changelog": "v1.2.0: دعم 15 لغة، تحسين أداء الخريطة، مزامنة فورية للبيانات، وإدارة تفضيلات الخصوصية Google UMP.",
        "full": """اعثر على أقرب صيدلية مناوبة مفتوحة على مدار 24 ساعة (Nöbetçi Eczane) في جميع ولايات تركيا الـ 81 خلال ثوانٍ!

المميزات الرئيسية:
• قائمة محدثة لـ 81 ولاية و973 منطقة: إسطنبول، أنطاليا، طرابزون، بورصة، أنقرة، إزمير وجميع المدن التركية.
• تحديد الموقع عبر GPS: ترتيب الصيدليات المفتوحة حسب الأقرب مع الخريطة والاتجاهات والاتصال المباشر.
• أقرب مستشفى وطوارئ 24/7: عرض المستشفيات القريبة وزر اتصال سريع برقم الطوارئ 112.
• دليل الأدوية والبدائل للسياح: أكثر من 8,000 دواء بـ 15 لغة.
• خصوصية كاملة: لا يتطلب إنشاء حساب ولا يتتبع موقعك في الخلفية.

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
        ],
        "ui": {
            "open": "ОТКРЫТО 24/7",
            "call": "Позвонить",
            "route": "Маршрут",
            "emergency": "СКОРАЯ · 112",
            "search": "Поиск лекарства...",
            "dist1": "350 м",
            "dist2": "720 м",
            "dist3": "1,1 км",
        },
        "changelog": "v1.2.0: Поддержка 15 языков, ускоренная карта, автоматическая синхронизация данных и настройки конфиденциальности Google UMP.",
        "full": """Найдите ближайшую круглосуточную дежурную аптеку (Nöbetçi Eczane) в 81 провинции Турции за считанные секунды!

ВОЗМОЖНОСТИ:
• Актуальные дежурные аптеки 24/7: Анталья, Аланья, Стамбул, Кемер, Бодрум, Измир, Анкара и вся Турция.
• Поиск по GPS и маршрут: Сортировка по расстоянию, карта и построение маршрута в 1 клик.
• Ближайшие больницы: Круглосуточные приёмные отделения и быстрый вызов 112.
• Аналоги лекарств в Турции: Справочник 8 000+ препаратов на 15 языках для туристов.
• Конфиденциальность: Без регистрации и без фонового отслеживания GPS.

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
        ],
        "ui": {
            "open": "OUVERT 24/7",
            "call": "Appeler",
            "route": "Itinéraire",
            "emergency": "URGENCES · 112",
            "search": "Rechercher un médicament...",
            "dist1": "350 m",
            "dist2": "720 m",
            "dist3": "1,1 km",
        },
        "changelog": "v1.2.0 : Support de 15 langues, carte optimisée, synchronisation en direct et gestion du consentement Google UMP.",
        "full": """Trouvez instantanément une pharmacie de garde ouverte 24h/24 (Nöbetçi Eczane) dans les 81 provinces de Turquie !

FONCTIONNALITÉS :
• Liste en direct (81 provinces) : Istanbul, Antalya, Izmir, Ankara, Bodrum et toute la Turquie.
• Carte GPS & Itinéraire : Classement par distance, itinéraire rapide et appel direct.
• Hôpitaux d'urgence 24/7 : Services d'urgence les plus proches et appel rapide 112.
• Guide des médicaments (15 langues) : Plus de 8 000 médicaments et équivalents pour voyageurs.
• Respect de la vie privée : Aucun compte requis, aucun suivi GPS en arrière-plan.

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
        ],
        "ui": {
            "open": "باز 24/7",
            "call": "تماس",
            "route": "مسیریابی",
            "emergency": "اورژانس · 112",
            "search": "جستجوی دارو...",
            "dist1": "350 متر",
            "dist2": "720 متر",
            "dist3": "1.1 کیلومتر",
        },
        "changelog": "v1.2.0: پشتیبانی از ۱۵ زبان، بهبود عملکرد نقشه، همگام‌سازی زنده و تنظیمات حریم خصوصی Google UMP.",
        "full": """نزدیک‌ترین داروخانه شبانه‌روزی باز (Nöbetçi Eczane) را در تمام ۸۱ استان ترکیه در چند ثانیه پیدا کنید!

امکانات کلیدی:
• فهرست زنده ۸۱ استان ترکیه: استانبول، آنتالیا، وان، ازمیر، آنکارا و سراسر ترکیه.
• مکان‌یابی GPS و مسیریابی: مرتب‌سازی بر اساس فاصله و تماس مستقیم.
• نزدیک‌ترین بیمارستان‌های اورژانس ۲۴ ساعته و شماره اضطراری 112.
• راهنمای ۸۰۰۰+ دارو و معادل دارویی مسافران به ۱۵ زبان.
• حفظ حریم خصوصی: بدون نیاز به ثبت‌نام و بدون ردیابی در پس‌زمینه.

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
        ],
        "ui": {
            "open": "24/7 OPEN",
            "call": "Bellen",
            "route": "Route",
            "emergency": "SPOED · 112",
            "search": "Zoek medicijn...",
            "dist1": "350 m",
            "dist2": "720 m",
            "dist3": "1,1 km",
        },
        "changelog": "v1.2.0: 15 talen ondersteuning, snellere kaart, automatische live-sync en Google UMP privacy-instellingen.",
        "full": """Vind binnen enkele seconden een 24/7 geopende dienstapotheek (Nöbetçi Eczane) in alle 81 provincies van Turkije!

BELANGRIJKSTE FUNCTIES:
• Actueel overzicht (81 provincies): Istanbul, Antalya, Alanya, Bodrum, Izmir en heel Turkije.
• GPS-kaart & Navigatie: Sorteer op afstand en start direct de route.
• 24/7 Ziekenhuizen & 112: Dichtstbijzijnde spoedeisende hulp binnen handbereik.
• Medicijngids in 15 talen: 8.000+ geneesmiddelen en internationale equivalenten.
• Privacyvriendelijk: Geen account nodig, geen GPS-tracking op de achtergrond.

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
        ],
        "ui": {
            "open": "OTWARTE 24/7",
            "call": "Zadzwoń",
            "route": "Trasa",
            "emergency": "SOR · 112",
            "search": "Szukaj leku...",
            "dist1": "350 m",
            "dist2": "720 m",
            "dist3": "1,1 km",
        },
        "changelog": "v1.2.0: Obsługa 15 języków, zoptymalizowana mapa, automatyczna synchronizacja i zgoda prywatności Google UMP.",
        "full": """Znajdź otwartą całodobową aptekę dyżurną (Nöbetçi Eczane) we wszystkich 81 prowincjach Turcji w kilka sekund!

FUNKCJE:
• Aktualna lista 24/7: Antalya, Alanya, Stambuł, Bodrum, Izmir i cała Turcja.
• Mapa GPS i Nawigacja: Sortowanie według odległości i szybkie wyznaczanie trasy.
• Najbliższe Szpitale: Całodobowe izby przyjęć i szybki numer 112.
• Poradnik Leków (15 języków): Ponad 8 000 leków i tureckie zamienniki dla turystów.
• Prywatność: Bez rejestracji i bez śledzenia w tle.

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
        ],
        "ui": {
            "open": "ВІДКРИТО 24/7",
            "call": "Подзвонити",
            "route": "Маршрут",
            "emergency": "ШВИДКА · 112",
            "search": "Пошук ліків...",
            "dist1": "350 м",
            "dist2": "720 м",
            "dist3": "1,1 км",
        },
        "changelog": "v1.2.0: Підтримка 15 мов, покращена карта, автоматична синхронізація та налаштування конфіденційності Google UMP.",
        "full": """Знайдіть найближчу цілодобову чергову аптеку (Nöbetçi Eczane) у всіх 81 провінціях Туреччини за секунди!

ОСНОВНІ МОЖЛИВОСТІ:
• Актуальний список 24/7: Анталія, Стамбул, Аланія, Бодрум, Ізмір та вся Туреччина.
• GPS-пошук і маршрут: Сортування за відстанню, жива карта та навігація.
• Найближчі лікарні: Відділення невідкладної допомоги та швидкий виклик 112.
• Довідник ліків (15 мов): Понад 8 000 препаратів та аналоги для туристів.
• Конфіденційність: Без реєстрації та без фонового відстеження.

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
        ],
        "ui": {
            "open": "DESCHIS 24/7",
            "call": "Sună",
            "route": "Traseu",
            "emergency": "URGENȚE · 112",
            "search": "Caută medicament...",
            "dist1": "350 m",
            "dist2": "720 m",
            "dist3": "1,1 km",
        },
        "changelog": "v1.2.0: Suport pentru 15 limbi, hartă optimizată, sincronizare live și gestionare consimțământ Google UMP.",
        "full": """Găsește instantaneu cea mai apropiată farmacie de gardă non-stop (Nöbetçi Eczane) în toate cele 81 de provincii ale Turciei!

FUNCȚIONALITĂȚI:
• Listă live 24/7: Istanbul, Antalya, Kusadasi, Bodrum, Izmir și toată Turcia.
• Hartă GPS & Navigație: Distanță exactă, traseu rapid și apel direct.
• Spitale de urgență 24/7: Cele mai apropiate unități și apel rapid 112.
• Ghid medicamente (15 limbi): Peste 8.000 de medicamente și echivalente pentru turiști.
• Confidențialitate: Fără cont și fără urmărire GPS în fundal.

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
        ],
        "ui": {
            "open": "APERTO 24/7",
            "call": "Chiama",
            "route": "Percorso",
            "emergency": "EMERGENZE · 112",
            "search": "Cerca farmaco...",
            "dist1": "350 m",
            "dist2": "720 m",
            "dist3": "1,1 km",
        },
        "changelog": "v1.2.0: Supporto per 15 lingue, mappa migliorata, sincronizzazione live e gestione consenso Google UMP.",
        "full": """Trova in pochi secondi una farmacia di turno aperta 24/7 (Nöbetçi Eczane) in tutte le 81 province della Turchia!

CARATTERISTICHE:
• Elenco aggiornato 24/7: Istanbul, Antalya, Izmir, Bodrum, Ankara e tutta la Turchia.
• Mappa GPS & Indicazioni: Ordina per distanza e avvia il navigatore in un tocco.
• Ospedali e Pronto Soccorso: Strutture di emergenza vicine e chiamata rapida 112.
• Guida Farmaci (15 lingue): Oltre 8.000 medicinali ed equivalenti per viaggiatori.
• Privacy: Nessun account richiesto, nessun tracciamento in background.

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
        ],
        "ui": {
            "open": "ABIERTO 24/7",
            "call": "Llamar",
            "route": "Ruta",
            "emergency": "URGENCIAS · 112",
            "search": "Buscar medicamento...",
            "dist1": "350 m",
            "dist2": "720 m",
            "dist3": "1,1 km",
        },
        "changelog": "v1.2.0: Soporte para 15 idiomas, mapa optimizado, sincronización en vivo y gestión de privacidad Google UMP.",
        "full": """Encuentra al instante una farmacia de guardia abierta 24 horas (Nöbetçi Eczane) en las 81 provincias de Turquía.

FUNCIONES PRINCIPALES:
• Directorio en vivo (81 provincias): Estambul, Antalya, Capadocia, Esmirna y toda Turquía.
• Mapa GPS y Navegación: Ordena por distancia, llama o abre indicaciones al instante.
• Hospitales de Urgencia 24/7: Centros cercanos y acceso directo al 112.
• Guía de Medicamentos (15 idiomas): Más de 8.000 fármacos y equivalentes para viajeros.
• Privacidad: Sin registro y sin rastreo GPS en segundo plano.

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
        ],
        "ui": {
            "open": "24小时营业",
            "call": "拨打电话",
            "route": "导航路线",
            "emergency": "急救 · 112",
            "search": "搜索药品名称或成分...",
            "dist1": "350 米",
            "dist2": "720 米",
            "dist3": "1.1 公里",
        },
        "changelog": "v1.2.0：支持15种语言，优化地图性能，支持数据实时自动同步与 Google UMP 隐私偏好管理。",
        "full": """数秒内查找土耳其全国81个省份、973个地区正在营业的24小时值班药房（Nöbetçi Eczane）！

核心功能：
• 81省实时值班药房列表：覆盖伊斯坦布尔、安塔利亚、卡帕多奇亚、伊兹密尔、安卡拉等全境地址与电话。
• GPS定位与一键导航：按距离自动排序，地图直观查看并一键开启导航。
• 附近24小时急救医院：快速定位急诊中心，支持一键拨打112急救电话。
• 8,000+药品指南与15语言支持：为赴土游客提供常用药成分及等效替代参考。
• 注重隐私：无需注册账号，绝不在后台追踪您的位置。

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
        ],
        "ui": {
            "open": "ღიაა 24/7",
            "call": "დარეკვა",
            "route": "მარშრუტი",
            "emergency": "სასწრაფო · 112",
            "search": "მოძებნეთ წამალი...",
            "dist1": "350 მ",
            "dist2": "720 მ",
            "dist3": "1.1 კმ",
        },
        "changelog": "v1.2.0: 15 ენის მხარდაჭერა, გაუმჯობესებული რუკა, ავტომატური სინქრონიზაცია და Google UMP კონფიდენციალურობის მართვა.",
        "full": """იპოვეთ უახლოესი 24/7 მორიგე აფთიაქი (Nöbetçi Eczane) თურქეთის 81-ვე პროვინციაში წამებში!

ძირითადი ფუნქციები:
• 81 პროვინციის განახლებული სია: სტამბოლი, ტრაპიზონი, ანტალია, ანკარა, იზმირი და მთელი თურქეთი.
• GPS რუკა და ნავიგაცია: მანძილის მიხედვით დალაგება და სწრაფი მარშრუტი.
• უახლოესი 24/7 საავადმყოფოები და 112 გადაუდებელი ზარი.
• 8 000+ მედიკამენტის გზამკვლევი 15 ენაზე მოგზაურებისთვის.
• კონფიდენციალურობა: რეგისტრაციისა და ფონური GPS თვალთვალის გარეშე.

პასუხისმგებლობის უარყოფა:
დამოუკიდებელი საინფორმაციო აპლიკაცია, რომელიც არ არის დაკავშირებული თურქეთის ჯანდაცვის სამინისტროსთან. არ ცვლის ექიმის კონსულტაციას. გადაუდებელ შემთხვევაში დარეკეთ 112-ზე.""",
    },
]


def load_font(size: int, bold: bool = True, cjk: bool = False):
    if cjk:
        path = FONT_CJK_BOLD if bold else FONT_CJK_REG
    else:
        path = FONT_DEJAVU_BOLD if bold else FONT_DEJAVU_REG
    return ImageFont.truetype(path, size)


def fit_font(draw, text: str, max_width: int, start_size: int, min_size: int = 18, bold: bool = True, cjk: bool = False, rtl: bool = False):
    size = start_size
    while size >= min_size:
        font = load_font(size, bold=bold, cjk=cjk)
        kwargs = {"font": font}
        if rtl:
            kwargs["direction"] = "rtl"
        bbox = draw.textbbox((0, 0), text, **kwargs)
        if (bbox[2] - bbox[0]) <= max_width:
            return font
        size -= 2
    return load_font(min_size, bold=bold, cjk=cjk)


def draw_text(draw, xy, text, font, fill, rtl=False, anchor=None):
    kwargs = {"font": font, "fill": fill}
    if anchor:
        kwargs["anchor"] = anchor
    if rtl:
        kwargs["direction"] = "rtl"
    draw.text(xy, text, **kwargs)


def make_gradient(w, h, top_rgb, bot_rgb):
    img = Image.new("RGB", (w, h), top_rgb)
    draw = ImageDraw.Draw(img)
    for y in range(h):
        t = y / max(1, h - 1)
        r = int(top_rgb[0] + (bot_rgb[0] - top_rgb[0]) * t)
        g = int(top_rgb[1] + (bot_rgb[1] - top_rgb[1]) * t)
        b = int(top_rgb[2] + (bot_rgb[2] - top_rgb[2]) * t)
        draw.line([(0, y), (w, y)], fill=(r, g, b))
    return img


def generate_feature_graphic(loc, out_path):
    w, h = 1024, 500
    img = make_gradient(w, h, (215, 25, 32), (145, 12, 18))
    draw = ImageDraw.Draw(img)
    rtl = loc["rtl"]
    cjk = loc["cjk"]

    # Subtle decorative circles
    draw.ellipse((-80, -80, 260, 260), fill=(230, 42, 49))
    draw.ellipse((780, 260, 1140, 620), fill=(125, 10, 15))

    # App icon card (rounded icon clipped cleanly)
    logo = ICON_SRC.resize((184, 184), Image.Resampling.LANCZOS)
    if rtl:
        draw.rounded_rectangle([(752, 148), (956, 352)], radius=38, fill=(255, 255, 255))
        img.paste(logo, (762, 158), logo)
        tx = 716
        anchor_title = "ra"
        max_text_w = 660
    else:
        draw.rounded_rectangle([(68, 148), (272, 352)], radius=38, fill=(255, 255, 255))
        img.paste(logo, (78, 158), logo)
        tx = 308
        anchor_title = "la"
        max_text_w = 660

    f_title = fit_font(draw, loc["title"], max_text_w, 42 if not cjk else 40, min_size=26, bold=True, cjk=cjk, rtl=rtl)
    f_sub = fit_font(draw, loc["fg_sub"], max_text_w, 23 if not cjk else 24, min_size=16, bold=False, cjk=cjk, rtl=rtl)
    f_badge = fit_font(draw, loc["badge"], 310, 21, min_size=15, bold=True, cjk=cjk, rtl=rtl)

    draw_text(draw, (tx, 152), loc["title"], f_title, (255, 255, 255), rtl=rtl, anchor=anchor_title)
    draw_text(draw, (tx, 224), loc["fg_sub"], f_sub, (255, 226, 228), rtl=rtl, anchor=anchor_title)

    # Pill badge
    badge_w = 340
    if rtl:
        bx1, bx2 = tx - badge_w, tx
    else:
        bx1, bx2 = tx, tx + badge_w
    draw.rounded_rectangle([(bx1, 290), (bx2, 344)], radius=16, fill=(255, 255, 255))
    draw_text(
        draw,
        ((bx1 + bx2) // 2, 317),
        loc["badge"],
        f_badge,
        (181, 18, 24),
        rtl=rtl,
        anchor="mm",
    )

    img.save(out_path, format="PNG", optimize=True)


def draw_phone_mockup(img, draw, loc, screen_idx):
    # Centered sleek Android phone frame (780 x 1340) inside 1080 x 1920
    px1, py1, px2, py2 = 150, 470, 930, 1830
    rtl = loc["rtl"]
    cjk = loc["cjk"]
    ui = loc["ui"]

    # Phone shadow + body
    draw.rounded_rectangle([(px1 - 14, py1 - 14), (px2 + 14, py2 + 14)], radius=64, fill=(15, 23, 42))
    draw.rounded_rectangle([(px1, py1), (px2, py2)], radius=52, fill=(248, 250, 252))

    # Top red app bar inside phone
    draw.rounded_rectangle([(px1, py1), (px2, py1 + 145)], radius=52, fill=(215, 25, 32))
    draw.rectangle([(px1, py1 + 90), (px2, py1 + 145)], fill=(215, 25, 32))
    # Camera punch hole
    draw.ellipse([(526, py1 + 22), (554, py1 + 50)], fill=(15, 23, 42))

    f_bar = load_font(30, bold=True, cjk=cjk)
    f_card_t = load_font(26, bold=True, cjk=cjk)
    f_card_s = load_font(20, bold=False, cjk=cjk)
    f_btn = load_font(20, bold=True, cjk=cjk)

    draw_text(draw, (540, py1 + 98), loc["app_name"], f_bar, (255, 255, 255), rtl=rtl, anchor="mm")

    y0 = py1 + 180
    if screen_idx == 0:
        # Live Pharmacy List Cards
        pharmacies = [
            ("Şifa Eczanesi", "Merkez Mah. Atatürk Cad. No:14", ui["dist1"]),
            ("Hayat Nöbetçi Eczanesi", "Cumhuriyet Bulv. No:82", ui["dist2"]),
            ("Anadolu Eczanesi", "İstiklal Sok. No:9", ui["dist3"]),
        ]
        for idx, (pname, addr, dist) in enumerate(pharmacies):
            cy1 = y0 + idx * 330
            cy2 = cy1 + 295
            draw.rounded_rectangle([(px1 + 32, cy1), (px2 - 32, cy2)], radius=26, fill=(255, 255, 255), outline=(226, 232, 240), width=3)
            # Open badge + distance
            draw.rounded_rectangle([(px1 + 58, cy1 + 26), (px1 + 265, cy1 + 68)], radius=12, fill=(220, 252, 231))
            draw_text(draw, (px1 + 161, cy1 + 47), ui["open"], f_btn, (22, 101, 52), rtl=rtl, anchor="mm")
            draw.rounded_rectangle([(px2 - 190, cy1 + 26), (px2 - 58, cy1 + 68)], radius=12, fill=(254, 226, 226))
            draw_text(draw, (px2 - 124, cy1 + 47), dist, f_btn, (185, 28, 28), rtl=rtl, anchor="mm")

            draw_text(draw, (px1 + 58, cy1 + 95), pname, f_card_t, (15, 23, 42), rtl=False, anchor="la")
            draw_text(draw, (px1 + 58, cy1 + 140), addr, f_card_s, (100, 116, 139), rtl=False, anchor="la")

            # Action buttons
            draw.rounded_rectangle([(px1 + 58, cy1 + 200), (px1 + 365, cy1 + 264)], radius=16, fill=(215, 25, 32))
            draw_text(draw, (px1 + 211, cy1 + 232), ui["route"], f_btn, (255, 255, 255), rtl=rtl, anchor="mm")
            draw.rounded_rectangle([(px1 + 385, cy1 + 200), (px2 - 58, cy1 + 264)], radius=16, fill=(241, 245, 249))
            draw_text(draw, ((px1 + 385 + px2 - 58) // 2, cy1 + 232), ui["call"], f_btn, (15, 23, 42), rtl=rtl, anchor="mm")

    elif screen_idx == 1:
        # Stylized Live GPS Map + Bottom Sheet
        mx1, my1, mx2, my2 = px1 + 28, y0, px2 - 28, py2 - 360
        draw.rounded_rectangle([(mx1, my1), (mx2, my2)], radius=28, fill=(224, 242, 254), outline=(186, 230, 253), width=3)
        # Map roads grid
        for rx in range(mx1 + 80, mx2, 130):
            draw.line([(rx, my1 + 10), (rx, my2 - 10)], fill=(255, 255, 255), width=10)
        for ry in range(my1 + 90, my2, 130):
            draw.line([(mx1 + 10, ry), (mx2 - 10, ry)], fill=(255, 255, 255), width=10)
        # Diagonal avenue
        draw.line([(mx1 + 30, my2 - 60), (mx2 - 40, my1 + 80)], fill=(254, 240, 138), width=16)

        # User GPS blue pulse dot
        ux, uy = 540, (my1 + my2) // 2 + 40
        draw.ellipse([(ux - 54, uy - 54), (ux + 54, uy + 54)], fill=(147, 197, 253))
        draw.ellipse([(ux - 22, uy - 22), (ux + 22, uy + 22)], fill=(37, 99, 235), outline=(255, 255, 255), width=6)

        # Pharmacy red pins ("E")
        for pin_x, pin_y in [(340, my1 + 180), (690, my1 + 260), (430, my2 - 140), (740, my2 - 190)]:
            draw.ellipse([(pin_x - 32, pin_y - 32), (pin_x + 32, pin_y + 32)], fill=(215, 25, 32), outline=(255, 255, 255), width=5)
            draw_text(draw, (pin_x, pin_y), "E", f_card_t, (255, 255, 255), anchor="mm")

        # Bottom sheet card
        by1, by2 = py2 - 335, py2 - 42
        draw.rounded_rectangle([(px1 + 28, by1), (px2 - 28, by2)], radius=28, fill=(255, 255, 255), outline=(226, 232, 240), width=3)
        draw.rounded_rectangle([(px1 + 58, by1 + 28), (px1 + 270, by1 + 70)], radius=12, fill=(220, 252, 231))
        draw_text(draw, (px1 + 164, by1 + 49), ui["open"], f_btn, (22, 101, 52), rtl=rtl, anchor="mm")
        draw.rounded_rectangle([(px2 - 190, by1 + 28), (px2 - 58, by1 + 70)], radius=12, fill=(254, 226, 226))
        draw_text(draw, (px2 - 124, by1 + 49), ui["dist1"], f_btn, (185, 28, 28), rtl=rtl, anchor="mm")
        draw_text(draw, (px1 + 58, by1 + 98), "Merkez Nöbetçi Eczanesi", f_card_t, (15, 23, 42), anchor="la")
        draw.rounded_rectangle([(px1 + 58, by1 + 185), (px2 - 58, by1 + 255)], radius=18, fill=(215, 25, 32))
        draw_text(draw, (540, by1 + 220), ui["route"], f_btn, (255, 255, 255), rtl=rtl, anchor="mm")

    elif screen_idx == 2:
        # 24/7 Emergency Hospitals & 112 Banner
        draw.rounded_rectangle([(px1 + 32, y0), (px2 - 32, y0 + 135)], radius=24, fill=(185, 28, 28))
        draw_text(draw, (540, y0 + 68), ui["emergency"], f_bar, (255, 255, 255), rtl=rtl, anchor="mm")
        hospitals = [
            ("Şehir Eğitim ve Araştırma Hastanesi", ui["dist1"]),
            ("Devlet Hastanesi Acil Servis", ui["dist2"]),
            ("Üniversite Tıp Fakültesi", ui["dist3"]),
        ]
        for idx, (hname, dist) in enumerate(hospitals):
            cy1 = y0 + 170 + idx * 290
            cy2 = cy1 + 255
            draw.rounded_rectangle([(px1 + 32, cy1), (px2 - 32, cy2)], radius=24, fill=(255, 255, 255), outline=(254, 202, 202), width=3)
            draw.rounded_rectangle([(px1 + 58, cy1 + 26), (px1 + 114, cy1 + 82)], radius=16, fill=(254, 226, 226))
            draw_text(draw, (px1 + 86, cy1 + 54), "+", f_bar, (215, 25, 32), anchor="mm")
            draw_text(draw, (px2 - 58, cy1 + 54), dist, f_btn, (185, 28, 28), rtl=rtl, anchor="rm")
            draw_text(draw, (px1 + 132, cy1 + 42), hname[:28], f_card_t, (15, 23, 42), anchor="la")
            draw.rounded_rectangle([(px1 + 58, cy1 + 165), (px2 - 58, cy1 + 228)], radius=16, fill=(15, 23, 42))
            draw_text(draw, (540, cy1 + 196), ui["route"], f_btn, (255, 255, 255), rtl=rtl, anchor="mm")

    else:
        # 8,000+ Medicine Guide & 15 Languages
        draw.rounded_rectangle([(px1 + 32, y0), (px2 - 32, y0 + 96)], radius=22, fill=(255, 255, 255), outline=(203, 213, 225), width=3)
        draw_text(draw, (540, y0 + 48), ui["search"], f_card_s, (100, 116, 139), rtl=rtl, anchor="mm")

        # Language pills
        langs = ["TR", "EN", "DE", "AR", "RU", "FR", "FA", "NL", "PL", "UK", "RO", "IT", "ES", "ZH", "KA"]
        for i, code in enumerate(langs):
            row = i // 5
            col = i % 5
            lx1 = px1 + 34 + col * 144
            ly1 = y0 + 128 + row * 68
            active = code.lower() == loc["code"]
            draw.rounded_rectangle(
                [(lx1, ly1), (lx1 + 130, ly1 + 54)],
                radius=14,
                fill=(215, 25, 32) if active else (255, 255, 255),
                outline=(215, 25, 32) if active else (226, 232, 240),
                width=2,
            )
            draw_text(draw, (lx1 + 65, ly1 + 27), code, f_btn, (255, 255, 255) if active else (30, 41, 59), anchor="mm")

        meds = [
            ("Parol 500 mg", "Paracetamol / Acetaminophen"),
            ("Majezik 100 mg", "Flurbiprofen · OTC / Rx"),
            ("Nurofen / Dolorex", "Ibuprofen / Diclofenac"),
        ]
        for idx, (mname, active_ing) in enumerate(meds):
            cy1 = y0 + 360 + idx * 210
            cy2 = cy1 + 180
            draw.rounded_rectangle([(px1 + 32, cy1), (px2 - 32, cy2)], radius=22, fill=(255, 255, 255), outline=(226, 232, 240), width=3)
            draw_text(draw, (px1 + 58, cy1 + 38), mname, f_card_t, (15, 23, 42), anchor="la")
            draw_text(draw, (px1 + 58, cy1 + 92), active_ing, f_card_s, (100, 116, 139), anchor="la")
            draw.rounded_rectangle([(px2 - 175, cy1 + 38), (px2 - 58, cy1 + 82)], radius=12, fill=(254, 243, 199))
            draw_text(draw, (px2 - 116, cy1 + 60), "TİTCK", f_btn, (146, 64, 14), anchor="mm")


def generate_phone_screenshot(loc, screen_idx, out_path):
    w, h = 1080, 1920
    img = make_gradient(w, h, (215, 25, 32), (120, 10, 16))
    draw = ImageDraw.Draw(img)
    rtl = loc["rtl"]
    cjk = loc["cjk"]
    headline, subtitle = loc["screens"][screen_idx]

    # Top brand badge
    draw.rounded_rectangle([(340, 74), (740, 134)], radius=30, fill=(255, 255, 255))
    f_badge = load_font(24, bold=True, cjk=cjk)
    draw_text(draw, (540, 104), loc["badge"], f_badge, (181, 18, 24), rtl=rtl, anchor="mm")

    # Headline & Subtitle (auto-fitted cleanly)
    f_head = fit_font(draw, headline, 980, 54 if not cjk else 50, min_size=30, bold=True, cjk=cjk, rtl=rtl)
    f_sub = load_font(30 if not cjk else 28, bold=False, cjk=cjk)
    draw_text(draw, (540, 215), headline, f_head, (255, 255, 255), rtl=rtl, anchor="mm")

    wrap_width = 24 if cjk else 38
    lines = textwrap.wrap(subtitle, width=wrap_width)[:2]
    for i, line in enumerate(lines):
        draw_text(draw, (540, 295 + i * 44), line, f_sub, (255, 226, 228), rtl=rtl, anchor="mm")

    draw_phone_mockup(img, draw, loc, screen_idx)
    img.save(out_path, format="PNG", optimize=True)


def generate_tablet_screenshot(loc, out_path):
    w, h = 1920, 1200
    img = make_gradient(w, h, (215, 25, 32), (130, 12, 18))
    draw = ImageDraw.Draw(img)
    rtl = loc["rtl"]
    cjk = loc["cjk"]
    ui = loc["ui"]

    f_title = load_font(56 if not cjk else 52, bold=True, cjk=cjk)
    f_sub = load_font(30, bold=False, cjk=cjk)
    f_card = load_font(28, bold=True, cjk=cjk)
    f_btn = load_font(22, bold=True, cjk=cjk)

    draw_text(draw, (960, 105), loc["title"], f_title, (255, 255, 255), rtl=rtl, anchor="mm")
    draw_text(draw, (960, 175), loc["fg_sub"], f_sub, (255, 226, 228), rtl=rtl, anchor="mm")

    # Tablet frame
    tx1, ty1, tx2, ty2 = 140, 240, 1780, 1130
    draw.rounded_rectangle([(tx1 - 16, ty1 - 16), (tx2 + 16, ty2 + 16)], radius=48, fill=(15, 23, 42))
    draw.rounded_rectangle([(tx1, ty1), (tx2, ty2)], radius=36, fill=(248, 250, 252))

    # Left column: Pharmacy list
    for i, (pname, dist) in enumerate([("Şifa Nöbetçi Eczanesi", ui["dist1"]), ("Hayat Eczanesi", ui["dist2"]), ("Anadolu Eczanesi", ui["dist3"])]):
        cy1 = ty1 + 45 + i * 265
        cy2 = cy1 + 235
        draw.rounded_rectangle([(tx1 + 40, cy1), (tx1 + 740, cy2)], radius=24, fill=(255, 255, 255), outline=(226, 232, 240), width=3)
        draw.rounded_rectangle([(tx1 + 65, cy1 + 26), (tx1 + 270, cy1 + 68)], radius=12, fill=(220, 252, 231))
        draw_text(draw, (tx1 + 167, cy1 + 47), ui["open"], f_btn, (22, 101, 52), rtl=rtl, anchor="mm")
        draw_text(draw, (tx1 + 710, cy1 + 47), dist, f_btn, (185, 28, 28), rtl=rtl, anchor="rm")
        draw_text(draw, (tx1 + 65, cy1 + 98), pname, f_card, (15, 23, 42), anchor="la")
        draw.rounded_rectangle([(tx1 + 65, cy1 + 158), (tx1 + 380, cy1 + 210)], radius=14, fill=(215, 25, 32))
        draw_text(draw, (tx1 + 222, cy1 + 184), ui["route"], f_btn, (255, 255, 255), rtl=rtl, anchor="mm")
        draw.rounded_rectangle([(tx1 + 400, cy1 + 158), (tx1 + 710, cy1 + 210)], radius=14, fill=(241, 245, 249))
        draw_text(draw, (tx1 + 555, cy1 + 184), ui["call"], f_btn, (15, 23, 42), rtl=rtl, anchor="mm")

    # Right column: Live Map
    mx1, my1, mx2, my2 = tx1 + 780, ty1 + 45, tx2 - 40, ty2 - 45
    draw.rounded_rectangle([(mx1, my1), (mx2, my2)], radius=28, fill=(224, 242, 254), outline=(186, 230, 253), width=3)
    for rx in range(mx1 + 100, mx2, 150):
        draw.line([(rx, my1 + 10), (rx, my2 - 10)], fill=(255, 255, 255), width=12)
    for ry in range(my1 + 100, my2, 150):
        draw.line([(mx1 + 10, ry), (mx2 - 10, ry)], fill=(255, 255, 255), width=12)
    draw.line([(mx1 + 40, my2 - 80), (mx2 - 40, my1 + 80)], fill=(254, 240, 138), width=18)
    ux, uy = (mx1 + mx2) // 2, (my1 + my2) // 2
    draw.ellipse([(ux - 54, uy - 54), (ux + 54, uy + 54)], fill=(147, 197, 253))
    draw.ellipse([(ux - 22, uy - 22), (ux + 22, uy + 22)], fill=(37, 99, 235), outline=(255, 255, 255), width=6)
    for px, py in [(mx1 + 190, my1 + 210), (mx2 - 200, my1 + 260), (mx1 + 260, my2 - 180), (mx2 - 170, my2 - 200)]:
        draw.ellipse([(px - 34, py - 34), (px + 34, py + 34)], fill=(215, 25, 32), outline=(255, 255, 255), width=5)
        draw_text(draw, (px, py), "E", f_card, (255, 255, 255), anchor="mm")

    img.save(out_path, format="PNG", optimize=True)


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
        "# Nöbetçi Eczanem — 15 Dil Google Play Mağaza Açıklamaları ve Görsel Kataloğu",
        "",
        "Her dil için Google Play Console karakter limitleri (`Başlık ≤ 30`, `Kısa Açıklama ≤ 80`, `Tam Açıklama ≤ 4000`, `Sürüm Notu ≤ 500`) ve zorunlu görsel ölçüleri (`512×512`, `1024×500`, `1080×1920`, `1920×1200`) otomatik doğrulanmıştır.",
        "",
        "| # | Dil | Google Play Locale | Başlık (≤30) | Kısa Açıklama (≤80) | Görseller |",
        "| :---: | :--- | :---: | :--- | :--- | :--- |",
    ]

    for idx, loc in enumerate(LOCALES, 1):
        # Enforce strict Google Play character limits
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

        # 1. Write Google Play / Fastlane metadata text files
        with open(os.path.join(base, "title.txt"), "w", encoding="utf-8") as f:
            f.write(loc["title"] + "\n")
        with open(os.path.join(base, "short_description.txt"), "w", encoding="utf-8") as f:
            f.write(loc["short"] + "\n")
        with open(os.path.join(base, "full_description.txt"), "w", encoding="utf-8") as f:
            f.write(loc["full"].strip() + "\n")
        with open(os.path.join(chg_dir, "3.txt"), "w", encoding="utf-8") as f:
            f.write(loc["changelog"] + "\n")

        # 2. Generate localized graphics
        ICON_SRC.resize((512, 512), Image.Resampling.LANCZOS).save(os.path.join(img_dir, "icon.png"), format="PNG", optimize=True)
        generate_feature_graphic(loc, os.path.join(img_dir, "featureGraphic.png"))
        for s_idx, s_name in enumerate(["1_pharmacies.png", "2_map.png", "3_hospitals.png", "4_medicines.png"]):
            generate_phone_screenshot(loc, s_idx, os.path.join(phone_dir, s_name))
        tab_path_7 = os.path.join(tab7_dir, "1_tablet.png")
        generate_tablet_screenshot(loc, tab_path_7)
        Image.open(tab_path_7).save(os.path.join(tab10_dir, "1_tablet.png"), format="PNG", optimize=True)

        # 3. Write Android localized res/values-<lang>/strings.xml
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
            f"| {idx} | {loc['name']} | `{loc['play_locale']}` | {loc['title']} ({len(loc['title'])}/30) | {loc['short']} ({len(loc['short'])}/80) | `metadata/android/{loc['play_locale']}/images/` |"
        )

    md_lines.extend(["", "---", "", "## Tüm Diller Detaylı Mağaza Metinleri", ""])
    for loc in LOCALES:
        md_lines.extend([
            f"### {loc['name']} (`{loc['play_locale']}`)",
            f"- **Uygulama Başlığı ({len(loc['title'])}/30):** `{loc['title']}`",
            f"- **Kısa Açıklama ({len(loc['short'])}/80):** {loc['short']}",
            f"- **Sürüm Notu (`v1.2.0`):** {loc['changelog']}",
            "- **Tam Açıklama:**",
            "",
            "```text",
            loc["full"].strip(),
            "```",
            "",
        ])

    with open(os.path.join(ROOT, "play-store-assets", "ALL_LANGUAGES_STORE_LISTING.md"), "w", encoding="utf-8") as f:
        f.write("\n".join(md_lines) + "\n")

    print(f"SUCCESS: Generated Google Play listings, 8 graphics/locale (120 images total), and 15 Android strings.xml files!")


if __name__ == "__main__":
    main()
