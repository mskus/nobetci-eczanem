import { TURKEY_DISTRICTS, toTurkishSlug } from "../../shared/turkeyDistricts.js";
import {
  ALL_SEO_LANGS,
  FOREIGN_SEO_LANGS,
  LANG_BCP47,
  LANG_HOME_PATHS,
  LANG_OG_LOCALE,
  TOURIST_CITY_NAMES,
  TOURIST_DISTRICTS,
  TOURIST_GUIDE_PATHS,
  TOURIST_LANDMARKS,
  TURKEY_MEDICINE_EQUIVALENTS,
  buildLandmarkPath,
  buildLocalizedAreaPath,
  isHighIntentHomePath,
  isRtlLang,
  isSeoLang,
  isTouristGuidePath,
  getLocalizedCityName,
  getLocalizedDistrictName,
  parseLocalizedAreaPath,
  type SeoLang,
} from "../../shared/internationalSeo.js";
import {
  CANONICAL_HIGH_INTENT_HOME_PATHS,
  STATIC_REVISION_DATE,
  getDutyShiftDateIso,
  getIstanbulDateIso,
  normalizeTurkishPhone,
} from "../../shared/turkeyTime.js";
import { getOfficialChamberPharmacies } from "./officialChambersApi.js";
import { getEczaneAdresiDutyPharmacies } from "./eczaneAdresiApi.js";
import {
  buildAdSenseSsrHeadMarkup,
  ensureFirestoreHydrated,
  getPublicAdSenseSsrPayload,
} from "./adminService.js";
import {
  HEALTH_EDITORIAL_GUIDES,
  PHARMACY_FAQ_ITEMS,
  buildRegionEditorialSummary,
} from "../../shared/editorialGuides.js";

export const SITE_ORIGIN = "https://nobetcieczane.life";
export const OG_IMAGE_URL = `${SITE_ORIGIN}/og-nobetci-eczanem.jpg`;
export const INDEXNOW_KEY = "nobetcieczanelife2026indexnowkey";

export interface CityRecord {
  name: string;
  slug: string;
}

interface SsrPharmacy {
  id?: string;
  name: string;
  address: string;
  phone: string;
  phone2?: string | null;
  district: string;
  city: string;
  lat: number | null;
  lng: number | null;
  landmark?: string | null;
  dutyHours?: string | null;
  sourceLabel?: string;
}

function toClientRawPharmacies(
  pharmacies: SsrPharmacy[],
  fallbackCityName: string,
  dateStr: string
) {
  return pharmacies.slice(0, 20).map((p, idx) => {
    const cName = p.city || fallbackCityName;
    const dName = p.district || "";
    const hasExact =
      typeof p.lat === "number" &&
      typeof p.lng === "number" &&
      !isNaN(p.lat) &&
      !isNaN(p.lng) &&
      p.lat !== 0 &&
      p.lng !== 0;
    return {
      id: p.id || `ssr-${toTurkishSlug(cName)}-${idx}`,
      name: p.name,
      address: p.address,
      landmark: p.landmark || null,
      addressDescription: null,
      phone: p.phone || "",
      phone2: p.phone2 || null,
      location: {
        latitude: hasExact ? p.lat : null,
        longitude: hasExact ? p.lng : null,
      },
      hasExactLocation: hasExact,
      mapsUrl: hasExact
        ? `https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lng}`
        : `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(
            `${p.name} ${p.address} ${dName} ${cName}`.trim()
          )}`,
      city: { name: cName, slug: toTurkishSlug(cName) },
      district: { name: dName, slug: toTurkishSlug(dName) },
      duty: { date: dateStr, isVerified: true },
      dutyHours: p.dutyHours || null,
      sourceLabel: p.sourceLabel || "Resmi Nöbetçi Eczane Listesi",
    };
  });
}

interface StaticPageMeta {
  title: string;
  description: string;
  h1: string;
  lead: string;
  breadcrumbName: string;
  noindex?: boolean;
}

const STATIC_ROUTES: Record<string, StaticPageMeta> = {
  "/en-yakin-hastane": {
    title: "En Yakın Hastane, Acil Servis ve ASM Bul | Nöbetçi Eczanem",
    description:
      "Türkiye genelinde konumunuza en yakın devlet hastaneleri, şehir hastaneleri, 7/24 acil servisler ve gündüz hizmet veren Aile Sağlığı Merkezlerini (ASM) haritada bulun.",
    h1: "En Yakın Hastane, Acil Servis ve Aile Sağlığı Merkezi (ASM)",
    lead: "GPS konumunuz veya il/ilçe seçiminize göre size en yakın acil servisleri, kamu hastanelerini ve Aile Sağlığı Merkezlerini OpenStreetMap verileriyle mesafe sırasıyla görüntüleyin.",
    breadcrumbName: "En Yakın Hastane ve Acil Servis",
  },
  "/saglik-araclari": {
    title: "SGK Katkı Payı, İlaç Etkileşim & Sağlık Araçları | Nöbetçi Eczanem",
    description:
      "Tahmini SGK reçete katkı payı hesaplayıcı, ilaç etkileşim kontrolü, hava kalitesi ve polen rehberi, Kızılay kan bağışı bilgileri ve acil ilk yardım rehberi.",
    h1: "Ücretsiz Sağlık Araçları ve Bilgilendirme Rehberleri",
    lead: "Tahmini SGK ilaç katılım payı, ilaç etkileşim kontrolü, TİTCK duyuru arşivi, hava kalitesi rehberi ve acil ilk yardım adımlarına tek noktadan erişin.",
    breadcrumbName: "Sağlık Araçları",
  },
  "/sgk-katki-payi-hesaplayici": {
    title: "Tahmini SGK İlaç Katkı Payı Hesaplayıcı (SUT Referansı)",
    description:
      "Çalışan (%20) ve emekli (%10) reçeteleri için 2024 SUT referans değerleriyle tahmini SGK ilaç katkı payı ve muayene katılım payını hesaplayın.",
    h1: "Tahmini SGK İlaç Katkı Payı ve Muayene Ücreti Hesaplayıcı",
    lead: "2024 Sağlık Uygulama Tebliği (SUT) referans tutarlarına göre tahmini hesaplama aracıdır; kesin ödeme tutarı eczane MEDULA sisteminde belirlenir.",
    breadcrumbName: "SGK Katkı Payı Hesaplayıcı",
  },
  "/hava-kalitesi-polen": {
    title: "Türkiye İlleri Hava Kalitesi (AQI) ve Polen Rehberi | Nöbetçi Eczanem",
    description:
      "Türkiye'deki başlıca iller için referans hava kalitesi indeksi (AQI), partikül rehberi ve mevsimsel alerji/polen dönemi bilgilendirmesi.",
    h1: "Türkiye İlleri Referans Hava Kalitesi (AQI) ve Polen Rehberi",
    lead: "Astım ve alerji hastaları için mevsimsel polen takibi ve Çevre Bakanlığı / WHO referans değerleri; anlık ölçüm için havaizleme.gov.tr kontrol edilmelidir.",
    breadcrumbName: "Hava Kalitesi ve Polen",
  },
  "/titck-ilac-geri-cekme": {
    title: "TİTCK İlaç Geri Çekme ve Güvenlik Rehberi | Nöbetçi Eczanem",
    description:
      "TİTCK geri çekme sınıflarını öğrenin, 2023–2024 arşiv referans duyurularını inceleyin ve güncel geri çekme listeleri için resmî TİTCK portalına ulaşın.",
    h1: "TİTCK İlaç Geri Çekme Sınıfları ve Duyuru Rehberi",
    lead: "İlaç geri çekme sınıflarının anlamını ve seçili arşiv referans duyurularını inceleyin; en güncel duyurular için titck.gov.tr/duyuru adresini kontrol edin.",
    breadcrumbName: "TİTCK İlaç Geri Çekme",
  },
  "/ilac-etkilesim": {
    title: "İlaç Etkileşim Kontrol Aracı | Nöbetçi Eczanem",
    description:
      "Sık kullanılan etken maddeler arasındaki bilinen etkileşim risklerini hızlıca inceleyin; kesin değerlendirme için hekiminize ve eczacınıza danışın.",
    h1: "İlaç-İlaç Etkileşim Kontrol ve Güvenlik Rehberi",
    lead: "Etken maddeler arasındaki bilinen olası etkileşimleri inceleyin; reçeteli ilaçlarınızı doktorunuza veya eczacınıza danışmadan değiştirmeyin.",
    breadcrumbName: "İlaç Etkileşim Kontrolü",
  },
  "/kan-bagisi": {
    title: "Kızılay Kan Bağışı Noktaları ve Şartları | Nöbetçi Eczanem",
    description:
      "Türk Kızılay kan bağışı merkezleri hakkında bilgi, kan grubu uyumluluğu ve kan bağışı öncesi temel uygunluk koşulları.",
    h1: "Kızılay Kan Bağışı Merkezleri ve Bağış Rehberi",
    lead: "Kan bağışı uygunluk koşullarını, kan grubu uyum tablosunu ve resmî Kızılay kanver.org randevu bilgilerini inceleyin.",
    breadcrumbName: "Kan Bağışı Noktaları",
  },
  "/ilk-yardim": {
    title: "Acil İlk Yardım Rehberi (112) | Nöbetçi Eczanem",
    description:
      "Zehirlenme, yanık, boğulma, kalp krizi, kırık ve kanama durumlarında 112 Acil gelene kadar uygulanması gereken temel ilk yardım adımları.",
    h1: "Acil İlk Yardım ve Müdahale Rehberi (112)",
    lead: "Acil durumlarda vakit kaybetmeden 112'yi aradıktan sonra temel ve güvenli ilk yardım adımlarını inceleyin.",
    breadcrumbName: "Acil İlk Yardım Rehberi",
  },
  "/blog": {
    title: "İlaç Rehberi, Etken Maddeler ve Sağlık Yazıları | Nöbetçi Eczanem",
    description:
      "TİTCK referans ilaç rehberi, reçete türleri, etken madde açıklamaları, SGK geri ödeme esasları ve nöbetçi eczane kullanım kılavuzları.",
    h1: "İlaç Rehberi, Etken Maddeler ve Sağlık Blogu",
    lead: "Sık aranan ilaçların etken maddelerini, reçete kategorilerini, güncel PSF doğrulama ilkelerini ve eczane kullanım rehberlerini inceleyin.",
    breadcrumbName: "İlaç Rehberi ve Sağlık",
  },
  "/deprem": {
    title: "Son Depremler Takip Portalı (AFAD Verisi) | Nöbetçi Eczanem",
    description:
      "T.C. İçişleri Bakanlığı AFAD resmi deprem bilgi servisi üzerinden Türkiye ve yakın çevresindeki son sarsıntıların büyüklük, derinlik ve konum verileri.",
    h1: "Türkiye Son Depremler Takip Haritası (AFAD)",
    lead: "AFAD resmî deprem servisine doğrudan bağlanan konum, büyüklük ve derinlik takip ekranı.",
    breadcrumbName: "Son Depremler",
  },
  "/veri-kaynaklari": {
    title: "Resmi Veri Kaynakları ve Güncelleme Politikası | Nöbetçi Eczanem",
    description:
      "Nöbetçi Eczanem verilerinin Bölge Eczacı Odaları, e-Devlet / TİTCK ve OpenStreetMap kaynaklarından nasıl doğrulandığı ve saat 09:00 nöbet devri hakkında bilgi.",
    h1: "Resmi Veri Kaynakları ve Doğrulama Politikası",
    lead: "Nöbetçi eczane listeleri ilgili ilin resmi Eczacı Odası ve e-Devlet / TİTCK kayıtlarıyla günlük saat 09:00 devrine göre senkronize edilir.",
    breadcrumbName: "Veri Kaynakları",
  },
  "/reklam-ver": {
    title: "Reklam ve İş Birliği | Nöbetçi Eczanem",
    description:
      "Nöbetçi Eczanem reklam, sponsorluk ve kurumsal iş birliği iletişim seçenekleri.",
    h1: "Nöbetçi Eczanem Reklam ve İş Birliği",
    lead: "Sağlık bilgilendirme portalımızdaki reklam ve kurumsal iş birliği olanakları hakkında bilgi alın.",
    breadcrumbName: "Reklam Ver",
  },
  "/iletisim": {
    title: "İletişim ve Hatalı Veri Bildirimi | Nöbetçi Eczanem",
    description:
      "Nöbetçi Eczanem ekibiyle iletişime geçin. Eczane adres/telefon düzeltme, hatalı nöbet kaydı bildirimi ve teknik destek taleplerinizi iletin.",
    h1: "İletişim ve Veri Düzeltme Bildirimi – Nöbetçi Eczanem",
    lead: "Eczane adres/telefon güncellemesi, hatalı kayıt bildirimi veya önerileriniz için bize doğrudan ulaşın.",
    breadcrumbName: "İletişim",
  },
  "/hakkimizda": {
    title: "Hakkımızda ve Editoryal İlkeler | Nöbetçi Eczanem",
    description:
      "Nöbetçi Eczanem portalının misyonu, 6197 sayılı Kanun ve Bölge Eczacı Odaları üzerinden veri doğrulama süreci, editoryal ekip ve iletişim bilgileri.",
    h1: "Nöbetçi Eczanem Hakkında – Misyonumuz ve Editoryal İlkelerimiz",
    lead: "Türkiye geneli 81 il ve 973 ilçedeki resmi nöbetçi eczane listelerini, acil hastaneleri ve TİTCK ilaç rehberini kaynak belirterek ücretsiz sunuyoruz.",
    breadcrumbName: "Hakkımızda",
  },
  "/gizlilik-politikasi": {
    title: "Gizlilik Politikası ve KVKK Aydınlatma Metni | Nöbetçi Eczanem",
    description:
      "Nöbetçi Eczanem gizlilik politikası, GPS konum verilerinin işlenmesi, KVKK hakları ve Google AdSense üçüncü taraf reklam çerezleri hakkında bilgilendirme.",
    h1: "Gizlilik Politikası ve Kişisel Verilerin Korunması (KVKK)",
    lead: "Konum izni yalnızca anlık mesafe hesabı için kullanılır; Google AdSense çerez tercihleri ve KVKK haklarınız hakkında açık bilgilendirme.",
    breadcrumbName: "Gizlilik Politikası",
  },
  "/cerez-politikasi": {
    title: "Çerez (Cookie) Politikası | Nöbetçi Eczanem",
    description:
      "Nöbetçi Eczanem web sitesinde kullanılan zorunlu teknik çerezler, oturum tercihleri ve Google AdSense reklam çerezleri politikası.",
    h1: "Çerez (Cookie) ve Yerel Depolama Politikası",
    lead: "Dil tercihi, konum önbelleği ve reklam ölçümü için kullanılan çerez kategorileri ile tarayıcı üzerinden yönetim yöntemleri.",
    breadcrumbName: "Çerez Politikası",
  },
  "/kullanim-kosullari": {
    title: "Kullanım Koşulları ve Tıbbi Sorumluluk Reddi | Nöbetçi Eczanem",
    description:
      "Nöbetçi Eczanem kullanım koşulları, nöbet çizelgesi değişiklikleri hakkında teyit uyarısı ve sağlık içeriklerine yönelik tıbbi sorumluluk reddi.",
    h1: "Kullanım Koşulları ve Tıbbi Sorumluluk Reddi",
    lead: "Sitedeki tüm sağlık ve ilaç rehberleri genel bilgilendirme amaçlıdır; tanı ve tedavi için hekiminize ve eczacınıza danışınız.",
    breadcrumbName: "Kullanım Koşulları",
  },
  "/sss": {
    title: "Nöbetçi Eczane Sıkça Sorulan Sorular ve Mevzuat Rehberi | Nöbetçi Eczanem",
    description:
      "Nöbetçi eczane çalışma saatleri (19:00–09:00), pazar nöbeti, SGK e-Reçete geçerliliği, reçetesiz antibiyotik yasağı ve telefonla teyit rehberi.",
    h1: "Sıkça Sorulan Sorular ve Nöbetçi Eczane Rehberi",
    lead: "19:00–09:00 gece nöbet saatleri, pazar nöbeti, SGK katılım payı ve turist ilaç muadilleri hakkında en çok sorulan soruların yanıtları.",
    breadcrumbName: "Sıkça Sorulan Sorular",
  },
  "/admin": {
    title: "Yönetim Paneli | Nöbetçi Eczanem",
    description: "Nöbetçi Eczanem yönetim paneli.",
    h1: "Yönetim Paneli",
    lead: "Yetkili erişim alanı.",
    breadcrumbName: "Yönetim",
    noindex: true,
  },
  "/yonetim-kapisi-2026": {
    title: "Yönetim Paneli | Nöbetçi Eczanem",
    description: "Nöbetçi Eczanem yönetim paneli.",
    h1: "Yönetim Paneli",
    lead: "Yetkili erişim alanı.",
    breadcrumbName: "Yönetim",
    noindex: true,
  },
};

function escapeHtml(input: string): string {
  return String(input || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function safeJsonLd(obj: unknown): string {
  return JSON.stringify(obj).replace(/<\/script/gi, "<\\/script");
}

function formatTodayForLang(lang: SeoLang): string {
  const localeMap: Record<SeoLang, string> = {
    tr: "tr-TR",
    en: "en-GB",
    de: "de-DE",
    ru: "ru-RU",
    ar: "ar-EG",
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
  try {
    return new Intl.DateTimeFormat(localeMap[lang] || "tr-TR", {
      timeZone: "Europe/Istanbul",
      day: "numeric",
      month: "long",
      year: "numeric",
    }).format(new Date());
  } catch {
    return getIstanbulDateIso();
  }
}

async function fetchSsrPharmaciesWithTimeout(
  cityName: string,
  citySlug: string,
  districtName?: string,
  timeoutMs = 2500
): Promise<SsrPharmacy[]> {
  const run = async (): Promise<SsrPharmacy[]> => {
    try {
      const chamberRes = await getOfficialChamberPharmacies(citySlug, districtName);
      if (chamberRes && chamberRes.pharmacies.length > 0) {
        return chamberRes.pharmacies.slice(0, 40).map((p: any, idx: number) => ({
          id: String(p.id || `ssr-ch-${citySlug}-${idx}`),
          name: String(p.name || "").trim(),
          address: String(p.address || "").trim(),
          phone: String(p.phone || "").trim(),
          phone2: p.phone2 || null,
          district: String(p.district?.name || districtName || "").trim(),
          city: String(p.city?.name || cityName).trim(),
          lat: typeof p.location?.latitude === "number" ? p.location.latitude : null,
          lng: typeof p.location?.longitude === "number" ? p.location.longitude : null,
          landmark: p.landmark || p.addressDescription || null,
          dutyHours: p.dutyHours || null,
          sourceLabel: chamberRes.sourceName || "Bölge Eczacı Odası Resmi Kaydı",
        }));
      }
    } catch {
      // fall through
    }

    try {
      const eaData = await getEczaneAdresiDutyPharmacies({
        city: citySlug,
        district: districtName,
        limit: 60,
      });
      const list = eaData.pharmacies || eaData.data || (Array.isArray(eaData) ? eaData : []);
      if (Array.isArray(list) && list.length > 0) {
        return list.slice(0, 40).map((item: any, idx: number) => {
          const rawName = String(item.name || item.eczane_adi || "").trim();
          const name = /eczanes[iı]/i.test(rawName) ? rawName : `${rawName} Eczanesi`;
          const lat = Number(item.lat ?? item.latitude ?? NaN);
          const lng = Number(item.lng ?? item.longitude ?? NaN);
          return {
            id: String(item.id || item.slug || `ssr-ea-${citySlug}-${idx}`),
            name,
            address: String(item.address || item.adres || "").trim(),
            phone: String(item.phone || item.telefon || "").trim(),
            phone2: null,
            district: String(item.district?.name || item.district || districtName || "").trim(),
            city: String(item.city?.name || item.city || cityName).trim(),
            lat: !isNaN(lat) && lat !== 0 ? lat : null,
            lng: !isNaN(lng) && lng !== 0 ? lng : null,
            landmark: item.landmark || item.adres_tarifi || null,
            dutyHours: null,
            sourceLabel: "e-Devlet / TİTCK Resmi Kayıtları",
          };
        });
      }
    } catch {
      // return empty safely
    }

    return [];
  };

  return await Promise.race([
    run(),
    new Promise<SsrPharmacy[]>((resolve) => setTimeout(() => resolve([]), timeoutMs)),
  ]);
}

function buildCityLinksHtml(citiesData: CityRecord[], lang: SeoLang): string {
  const list =
    lang === "tr"
      ? citiesData
      : citiesData.filter((c) => Boolean(TOURIST_CITY_NAMES[toTurkishSlug(c.slug || c.name)]));
  const headingMap: Record<SeoLang, string> = {
    tr: "81 İl Nöbetçi Eczane Rehberi",
    en: "Pharmacies on Duty by City in Turkey",
    de: "Notdienst-Apotheken nach Städten in der Türkei",
    ru: "Дежурные аптеки по городам Турции",
    ar: "صيدليات مناوبة حسب المدن في تركيا",
    fr: "Pharmacies de garde par ville en Turquie",
    fa: "داروخانه‌های کشیک ترکیه بر اساس شهر",
    nl: "Dienstapotheken per stad in Turkije",
    pl: "Apteki dyżurne w Turcji według miast",
    uk: "Чергові аптеки по містах Туреччини",
    ro: "Farmacii de gardă după orașe în Turcia",
    it: "Farmacie di turno per città in Turchia",
    es: "Farmacias de guardia por ciudad en Turquía",
    zh: "土耳其各城市值班药店查询",
    ka: "თურქეთის მორიგე აფთიაქები ქალაქების მიხედვით",
  };
  const labelSuffix: Record<SeoLang, string> = {
    tr: "Nöbetçi Eczane",
    en: "Pharmacy on Duty",
    de: "Notdienst-Apotheke",
    ru: "Дежурная аптека",
    ar: "صيدلية مناوبة",
    fr: "Pharmacie de garde",
    fa: "داروخانه کشیک",
    nl: "Dienstapotheek",
    pl: "Apteka dyżurna",
    uk: "Чергова аптека",
    ro: "Farmacie de gardă",
    it: "Farmacia di turno",
    es: "Farmacia de guardia",
    zh: "值班药店",
    ka: "მორიგე აფთიაქი",
  };

  const items = list
    .map((c) => {
      const href = buildLocalizedAreaPath(lang, c.slug);
      const localName = getLocalizedCityName(lang, c.slug, c.name);
      return `<li><a href="${escapeHtml(href)}">${escapeHtml(localName)} ${labelSuffix[lang]}</a></li>`;
    })
    .join("");

  return `<section aria-label="${escapeHtml(headingMap[lang])}"><h2>${escapeHtml(headingMap[lang])}</h2><ul>${items}</ul></section>`;
}

function buildDistrictLinksHtml(city: CityRecord, lang: SeoLang): string {
  const citySlug = toTurkishSlug(city.slug || city.name);
  const districts = TURKEY_DISTRICTS[citySlug] || [];
  if (districts.length === 0) return "";
  const localCity = getLocalizedCityName(lang, citySlug, city.name);
  const suffixMap: Record<SeoLang, string> = {
    tr: "Nöbetçi Eczane",
    en: "Pharmacy on Duty",
    de: "Notdienst-Apotheke",
    ru: "Дежурная аптека",
    ar: "صيدلية مناوبة",
    fr: "Pharmacie de garde",
    fa: "داروخانه کشیک",
    nl: "Dienstapotheek",
    pl: "Apteka dyżurna",
    uk: "Чергова аптека",
    ro: "Farmacie de gardă",
    it: "Farmacia di turno",
    es: "Farmacia de guardia",
    zh: "值班药店",
    ka: "მორიგე აფთიაქი",
  };
  const items = districts
    .map((d) => {
      const dSlug = toTurkishSlug(d);
      const href = buildLocalizedAreaPath(lang, citySlug, dSlug);
      const localDist = getLocalizedDistrictName(lang, citySlug, dSlug, d);
      return `<li><a href="${escapeHtml(href)}">${escapeHtml(localCity)} ${escapeHtml(localDist)} ${suffixMap[lang]}</a></li>`;
    })
    .join("");
  return `<section><h2>${escapeHtml(localCity)}</h2><ul>${items}</ul></section>`;
}

function buildCoreNavHtml(lang: SeoLang): string {
  const guideHref = TOURIST_GUIDE_PATHS[lang];
  const guideLabel: Record<SeoLang, string> = {
    tr: "Turist İlaç Muadilleri Rehberi",
    en: "Turkey Pharmacy & Medicine Guide",
    de: "Türkei Apotheken- & Medikamenten-Ratgeber",
    ru: "Аналоги лекарств и аптеки в Турции",
    ar: "دليل الصيدليات وبدائل الأدوية في تركيا",
    fr: "Guide Pharmacie & Médicaments en Turquie",
    fa: "راهنمای داروخانه و معادل داروها در ترکیه",
    nl: "Turkije Apotheek & Medicijnengids",
    pl: "Przewodnik po aptekach i zamiennikach leków w Turcji",
    uk: "Аптеки та аналоги ліків у Туреччині",
    ro: "Ghid Farmacii & Medicamente în Turcia",
    it: "Guida Farmacie e Farmaci in Turchia",
    es: "Guía de Farmacias y Medicamentos en Turquía",
    zh: "土耳其药店与常见药品对照指南",
    ka: "თურქეთის აფთიაქებისა და მედიკამენტების გზამკვლევი",
  };
  const homeLabels: Record<SeoLang, string> = {
    tr: "Nöbetçi Eczaneler",
    en: "On-Duty Pharmacies",
    de: "Notdienst-Apotheken",
    ru: "Дежурные аптеки",
    ar: "الصيدليات المناوبة",
    fr: "Pharmacies de garde",
    fa: "داروخانه‌های کشیک",
    nl: "Dienstapotheken",
    pl: "Apteki dyżurne",
    uk: "Чергові аптеки",
    ro: "Farmacii de gardă",
    it: "Farmacie di turno",
    es: "Farmacias de guardia",
    zh: "值班药店",
    ka: "მორიგე აფთიაქები",
  };
  const langLinks = ALL_SEO_LANGS.map(
    (l) => `<a href="${LANG_HOME_PATHS[l]}">${l.toUpperCase()}</a>`
  ).join("\n    ");
  if (lang === "tr") {
    return `<nav aria-label="Ana Menü">
      <a href="/">Nöbetçi Eczaneler</a>
      <a href="/en-yakin-hastane">En Yakın Hastane</a>
      <a href="/blog">İlaç Rehberi</a>
      <a href="/saglik-araclari">Sağlık Araçları</a>
      <a href="${guideHref}">${escapeHtml(guideLabel.tr)}</a>
      <a href="/sss">SSS</a>
      <a href="/hakkimizda">Hakkımızda</a>
      ${langLinks}
    </nav>`;
  }
  return `<nav aria-label="Main Navigation">
    <a href="${LANG_HOME_PATHS[lang]}">${escapeHtml(homeLabels[lang])}</a>
    <a href="${guideHref}">${escapeHtml(guideLabel[lang])}</a>
    ${langLinks}
  </nav>`;
}

function buildSsrFooterHtml(lang: SeoLang = "tr"): string {
  const disclaimerByLang: Record<SeoLang, string> = {
    tr: "© 2026 Nöbetçi Eczanem · 6197 Sayılı Kanun ve Bölge Eczacı Odaları Resmî Kayıtları · Hata bildirimi: /iletisim",
    en: "© 2026 Nöbetçi Eczanem · Data verified via Turkish Pharmacists' Chambers & e-Devlet/TİTCK · Shifts rotate daily at 09:00 TRT",
    de: "© 2026 Nöbetçi Eczanem · Offizielle Notdienst-Listen der türkischen Apothekerkammern & e-Devlet · Wechsel täglich um 09:00 TRT",
    ru: "© 2026 Nöbetçi Eczanem · Официальные списки аптек Турции (e-Devlet / TİTCK) · Смена дежурства ежедневно в 09:00 TRT",
    ar: "© 2026 Nöbetçi Eczanem · البيانات معتمدة من غرف الصيادلة التركية وبوابة الحكومة الإلكترونية · التحديث اليومي 09:00 صباحاً بتوقيت تركيا",
    fr: "© 2026 Nöbetçi Eczanem · Listes officielles des chambres des pharmaciens de Turquie & e-Devlet · Changement quotidien à 09h00 TRT",
    fa: "© 2026 Nöbetçi Eczanem · داده‌های رسمی اتاق‌های داروسازی ترکیه و دولت الکترونیک · تغییر کشیک روزانه ساعت ۰۹:۰۰ به‌وقت ترکیه",
    nl: "© 2026 Nöbetçi Eczanem · Officiële lijsten van Turkse apothekerskamers & e-Devlet · Dagelijkse wissel om 09:00 TRT",
    pl: "© 2026 Nöbetçi Eczanem · Oficjalne wykazy tureckich izb aptekarskich i e-Devlet · Zmiana dyżuru codziennie o 09:00 TRT",
    uk: "© 2026 Nöbetçi Eczanem · Офіційні списки аптечних палат Туреччини та e-Devlet · Зміна чергування щодня о 09:00 TRT",
    ro: "© 2026 Nöbetçi Eczanem · Liste oficiale ale camerelor farmaciștilor din Turcia & e-Devlet · Schimb zilnic la 09:00 TRT",
    it: "© 2026 Nöbetçi Eczanem · Elenchi ufficiali degli ordini dei farmacisti turchi & e-Devlet · Cambio turno giornaliero alle 09:00 TRT",
    es: "© 2026 Nöbetçi Eczanem · Listas oficiales de colegios de farmacéuticos de Turquía y e-Devlet · Cambio diario a las 09:00 TRT",
    zh: "© 2026 Nöbetçi Eczanem · 数据同步自土耳其药师公会与 e-Devlet/TİTCK 官方名录 · 每日土耳其时间 09:00 轮换更新",
    ka: "© 2026 Nöbetçi Eczanem · თურქეთის ფარმაცევტთა პალატებისა და e-Devlet-ის ოფიციალური სია · ცვლა იცვლება ყოველდღე 09:00 TRT-ზე",
  };
  if (lang !== "tr") {
    return `<footer>
      <nav aria-label="Footer">
        <a href="${TOURIST_GUIDE_PATHS[lang]}">${escapeHtml(LANG_HOME_PATHS[lang].toUpperCase())} Guide</a>
        <a href="/veri-kaynaklari">Data Sources</a>
        <a href="/iletisim">Report Error</a>
        <a href="/gizlilik-politikasi">Privacy Policy</a>
        <a href="/kullanim-kosullari">Medical Disclaimer</a>
      </nav>
      <p>${escapeHtml(disclaimerByLang[lang])}</p>
    </footer>`;
  }
  return `<footer>
    <nav aria-label="Kurumsal ve Yasal Bağlantılar">
      <a href="/hakkimizda">Hakkımızda</a>
      <a href="/gizlilik-politikasi">Gizlilik Politikası</a>
      <a href="/cerez-politikasi">Çerez Politikası</a>
      <a href="/kullanim-kosullari">Kullanım Koşulları &amp; Tıbbi Sorumluluk Reddi</a>
      <a href="/sss">Sıkça Sorulan Sorular</a>
      <a href="/veri-kaynaklari">Veri Kaynakları</a>
      <a href="/iletisim">Hatalı Bilgi Bildir / İletişim</a>
    </nav>
    <p>${escapeHtml(disclaimerByLang.tr)} · destek@nobetcieczane.life</p>
  </footer>`;
}

function buildEditorialSectionSsrHtml(opts: {
  lang?: SeoLang;
  cityName?: string;
  districtName?: string | null;
  articleLimit?: number;
  faqLimit?: number;
}): string {
  const lang = opts.lang || "tr";

  // Prevent Turkish editorial paragraphs from bleeding onto foreign-language pages
  if (lang !== "tr") {
    const localizedNotes = TURKEY_MEDICINE_EQUIVALENTS.slice(0, 4)
      .map(
        (m) => `<article>
          <h3>${escapeHtml(m.activeIngredient)} (${escapeHtml(m.turkishEquivalents.slice(0, 2).join(", "))})</h3>
          <p>${escapeHtml(m.notes[lang])}</p>
        </article>`
      )
      .join("");
    const antibioticRule = TURKEY_MEDICINE_EQUIVALENTS.find((x) => x.id === "antibiotics-rule");
    return `<section>
      ${localizedNotes}
      ${
        antibioticRule
          ? `<article><h3>${escapeHtml(antibioticRule.activeIngredient)}</h3><p>${escapeHtml(antibioticRule.notes[lang])}</p></article>`
          : ""
      }
    </section>`;
  }

  const region = opts.cityName
    ? buildRegionEditorialSummary(opts.cityName, opts.districtName)
    : null;
  const articles = HEALTH_EDITORIAL_GUIDES.slice(0, opts.articleLimit ?? 3);
  const faqs = PHARMACY_FAQ_ITEMS.slice(0, opts.faqLimit ?? 4);

  const regionHtml = region
    ? `<section>
        <h2>${escapeHtml(region.heading)}</h2>
        ${region.paragraphs.map((p) => `<p>${escapeHtml(p)}</p>`).join("")}
      </section>`
    : "";

  const articlesHtml = articles.length
    ? `<section>
        <h2>Eczane, Reçete ve Acil Sağlık Rehberleri</h2>
        ${articles
          .map(
            (a) => `<article>
              <h3>${escapeHtml(a.title)}</h3>
              ${a.paragraphs.map((p) => `<p>${escapeHtml(p)}</p>`).join("")}
              <ul>${a.keyTakeaways.map((k) => `<li>${escapeHtml(k)}</li>`).join("")}</ul>
            </article>`
          )
          .join("")}
      </section>`
    : "";

  const faqHtml = faqs.length
    ? `<section>
        <h2>Sıkça Sorulan Sorular</h2>
        ${faqs
          .map(
            (f) => `<article>
              <h3>${escapeHtml(f.question)}</h3>
              <p>${escapeHtml(f.answer)}</p>
            </article>`
          )
          .join("")}
      </section>`
    : "";

  return `${regionHtml}${articlesHtml}${faqHtml}`;
}

function buildPharmacyListHtml(
  pharmacies: SsrPharmacy[],
  areaLabel: string,
  todayLabel: string,
  lang: SeoLang
): string {
  const dirLabel: Record<SeoLang, string> = {
    tr: "Yol Tarifi Al",
    en: "Get Directions",
    de: "Route starten",
    ru: "Проложить маршрут",
    ar: "اتجاهات الخريطة",
    fr: "Itinéraire",
    fa: "مسیریابی روی نقشه",
    nl: "Routebeschrijving",
    pl: "Wyznacz trasę",
    uk: "Прокласти маршрут",
    ro: "Obține indicații",
    it: "Indicazioni stradali",
    es: "Cómo llegar",
    zh: "获取路线导航",
    ka: "მარშრუტის ნახვა",
  };
  if (pharmacies.length === 0) {
    return `<p>${escapeHtml(todayLabel)} · ${escapeHtml(areaLabel)}</p>`;
  }

  const cards = pharmacies
    .map((p) => {
      const normPhone = normalizeTurkishPhone(p.phone);
      const mapHref =
        p.lat && p.lng
          ? `https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lng}`
          : `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${p.name} ${p.address} ${p.district} ${p.city}`)}`;
      return `<article>
        <h3>${escapeHtml(p.name)}</h3>
        <p>${escapeHtml(p.district ? `${p.district}, ${p.city}` : p.city)} — ${escapeHtml(p.address)}</p>
        ${p.landmark ? `<p>${escapeHtml(p.landmark)}</p>` : ""}
        ${normPhone.isValid ? `<p><a href="tel:${escapeHtml(normPhone.telHref)}">${escapeHtml(normPhone.formatted)}</a></p>` : ""}
        <p><a href="${escapeHtml(mapHref)}" rel="nofollow noopener">${dirLabel[lang]}</a></p>
      </article>`;
    })
    .join("");

  return `<section>
    <h2>${escapeHtml(todayLabel)} – ${escapeHtml(areaLabel)} (${pharmacies.length})</h2>
    ${cards}
  </section>`;
}

type HreflangCluster = Partial<Record<SeoLang, string>> & {
  xDefault?: string;
};

function buildDefaultHomeHreflangs(): HreflangCluster {
  const cluster: HreflangCluster = { xDefault: `${SITE_ORIGIN}/` };
  for (const l of ALL_SEO_LANGS) {
    cluster[l] = `${SITE_ORIGIN}${LANG_HOME_PATHS[l]}`;
  }
  return cluster;
}

function buildHreflangClusterHtml(cluster: HreflangCluster): string {
  const lines: string[] = [];
  for (const l of ALL_SEO_LANGS) {
    const href = cluster[l];
    if (!href) continue;
    const hreflangAttr = l === "zh" ? "zh-Hans" : l;
    lines.push(`<link rel="alternate" hreflang="${hreflangAttr}" href="${escapeHtml(href)}" />`);
    if (l === "tr") {
      lines.push(`<link rel="alternate" hreflang="tr-TR" href="${escapeHtml(href)}" />`);
    }
  }
  if (lines.length === 0 && !cluster.xDefault) {
    return "";
  }
  const xDef = cluster.xDefault || cluster.tr || `${SITE_ORIGIN}/`;
  lines.push(`<link rel="alternate" hreflang="x-default" href="${escapeHtml(xDef)}" />`);
  return lines.join("\n    ");
}

function replaceMetaTags(
  html: string,
  opts: {
    title: string;
    description: string;
    canonicalUrl: string;
    lang: SeoLang;
    robots?: string;
    hreflangs?: HreflangCluster;
    jsonLdGraph?: unknown[];
    bodyHtml: string;
    ssrInitialPayload?: { date: string; pharmacies: unknown[] } | null;
  }
): string {
  const safeTitle = escapeHtml(opts.title);
  const safeDesc = escapeHtml(opts.description);
  const safeCanonical = escapeHtml(opts.canonicalUrl);
  const robotsVal =
    opts.robots || "index, follow, max-snippet:-1, max-image-preview:large, max-video-preview:-1";
  const dir = isRtlLang(opts.lang) ? "rtl" : "ltr";

  let out = html;

  out = out.replace(
    /<html\s+[^>]*>/i,
    `<html lang="${escapeHtml(opts.lang)}" dir="${dir}">`
  );

  out = out.replace(/^\s*<meta\s+name="keywords"[^>]*>\s*\r?\n?/gim, "");
  out = out.replace(/<title>[\s\S]*?<\/title>/i, `<title>${safeTitle}</title>`);
  out = out.replace(
    /<meta\s+name="title"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="title" content="${safeTitle}" />`
  );
  out = out.replace(
    /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="description" content="${safeDesc}" />`
  );
  out = out.replace(
    /<meta\s+name="robots"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="robots" content="${escapeHtml(robotsVal)}" />`
  );
  out = out.replace(
    /<meta\s+name="googlebot"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="googlebot" content="${escapeHtml(robotsVal)}" />`
  );
  out = out.replace(
    /<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/i,
    `<link rel="canonical" href="${safeCanonical}" />`
  );
  out = out.replace(
    /<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:url" content="${safeCanonical}" />`
  );
  out = out.replace(
    /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:title" content="${safeTitle}" />`
  );
  out = out.replace(
    /<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:description" content="${safeDesc}" />`
  );
  out = out.replace(
    /<meta\s+property="og:locale"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:locale" content="${LANG_OG_LOCALE[opts.lang]}" />`
  );
  out = out.replace(
    /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="twitter:title" content="${safeTitle}" />`
  );
  out = out.replace(
    /<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="twitter:description" content="${safeDesc}" />`
  );

  // Sync hreflang links cleanly (pass {} on single-language / 404 routes to strip default home cluster)
  const hl: HreflangCluster =
    opts.hreflangs !== undefined ? opts.hreflangs : buildDefaultHomeHreflangs();
  const hreflangMarkup = buildHreflangClusterHtml(hl);
  if (/<!--\s*SSR_HREFLANG_START\s*-->/.test(out)) {
    out = out.replace(
      /<!--\s*SSR_HREFLANG_START\s*-->[\s\S]*?<!--\s*SSR_HREFLANG_END\s*-->/,
      hreflangMarkup
        ? `<!-- SSR_HREFLANG_START -->\n    ${hreflangMarkup}\n    <!-- SSR_HREFLANG_END -->`
        : `<!-- SSR_HREFLANG_START --><!-- SSR_HREFLANG_END -->`
    );
  }

  if (opts.jsonLdGraph && opts.jsonLdGraph.length > 0) {
    const jsonLdBlock = `<script type="application/ld+json">${safeJsonLd({
      "@context": "https://schema.org",
      "@graph": opts.jsonLdGraph,
    })}</script>`;
    out = out.replace(
      /<!--\s*SSR_JSONLD_START\s*-->[\s\S]*?<!--\s*SSR_JSONLD_END\s*-->/,
      `<!-- SSR_JSONLD_START -->\n    ${jsonLdBlock}\n    <!-- SSR_JSONLD_END -->`
    );
  }

  // Inject live Google AdSense verification meta + script + safe SSR config payload on indexable content pages only
  if (!opts.robots?.includes("noindex")) {
    const adsenseHead = buildAdSenseSsrHeadMarkup();
    const ssrAdPayload = getPublicAdSenseSsrPayload();
    const ssrAdScript =
      ssrAdPayload.publisherId || ssrAdPayload.adsenseEnabled
        ? `<script>window.__SSR_ADSENSE_CONFIG__=${JSON.stringify(ssrAdPayload)
            .replace(/</g, "\\u003c")
            .replace(/\u2028/g, "\\u2028")
            .replace(/\u2029/g, "\\u2029")};</script>`
        : "";
    const headAdditions = [adsenseHead, ssrAdScript].filter(Boolean).join("\n    ");
    if (headAdditions) {
      out = out.replace(/<\/head>/i, `    ${headAdditions}\n  </head>`);
    }
  }

  if (out.includes("<!-- SSR_BODY -->")) {
    out = out.replace("<!-- SSR_BODY -->", opts.bodyHtml);
  } else {
    out = out.replace(/<div id="root"><\/div>/i, `<div id="root">${opts.bodyHtml}</div>`);
  }

  if (opts.ssrInitialPayload && opts.ssrInitialPayload.pharmacies.length > 0) {
    const serialized = JSON.stringify(opts.ssrInitialPayload)
      .replace(/</g, "\\u003c")
      .replace(/\u2028/g, "\\u2028")
      .replace(/\u2029/g, "\\u2029");
    const hydrationScript = `<script>window.__SSR_INITIAL_PHARMACIES__=${serialized};</script>`;
    out = out.replace(/<\/body>/i, `    ${hydrationScript}\n  </body>`);
  }

  return out;
}

function buildLocalizedAreaSeoCopy(
  lang: SeoLang,
  localCity: string,
  localDistrict: string | null,
  todayLabel: string,
  count: number,
  rawDistrictTr?: string | null
): { title: string; description: string; h1: string; faqQ1: string; faqA1: string; faqQ2: string; faqA2: string } {
  const areaLabel = localDistrict ? `${localDistrict}, ${localCity}` : localCity;
  const countStr = count > 0 ? ` (${count})` : "";
  const arDistrictHybrid =
    localDistrict && rawDistrictTr && rawDistrictTr !== localDistrict
      ? `${rawDistrictTr} (${localDistrict})`
      : localDistrict;

  switch (lang) {
    case "en":
      return {
        title: localDistrict
          ? `${localDistrict} Pharmacy Open Now – ${localCity} On-Duty List`
          : `${localCity} Pharmacy Open Now – Turkey On-Duty Pharmacies`,
        description: `Verified pharmacy on duty (Nöbetçi Eczane) in ${areaLabel}${countStr} for ${todayLabel}. Open overnight 19:00–09:00 & Sundays, with map, phone numbers, and Google Maps directions.`,
        h1: `${areaLabel} – Pharmacy Open Now (Nöbetçi Eczane) · ${todayLabel}`,
        faqQ1: `When is the on-duty pharmacy (Nöbetçi Eczane) in ${areaLabel} open?`,
        faqA1: `Verified on-duty Turkey pharmacies in ${areaLabel} stay open overnight from 19:00 until 09:00 the next morning, and 24 hours on Sundays and public holidays.`,
        faqQ2: `Can tourists buy medicine at an on-duty pharmacy in ${areaLabel}?`,
        faqA2: `Yes, tourists can buy over-the-counter medicines (painkillers, cold, allergy, sunburn) directly at any open pharmacy in ${areaLabel}. Antibiotics strictly require a Turkish doctor's prescription.`,
      };
    case "de":
      return {
        title: localDistrict
          ? `Notdienst-Apotheke ${localDistrict} (${localCity}) – Heute Offen`
          : `Notdienst-Apotheke ${localCity} – Aktuelle Dienstliste`,
        description: `Offizielle Notdienst-Apotheken (Nöbetçi Eczane) in ${areaLabel}${countStr} am ${todayLabel}. Geöffnet nachts 19:00–09:00 & sonntags 24h, mit Karte, Telefon & Google Maps Route.`,
        h1: `${areaLabel} – Notdienst-Apotheken (Nöbetçi Eczane) · ${todayLabel}`,
        faqQ1: `Wie lange sind Notdienst-Apotheken in ${areaLabel} geöffnet?`,
        faqA1: `Notdienst-Apotheken (Nöbetçi Eczane) in ${areaLabel} sind durchgehend von 19:00 Uhr bis 09:00 Uhr am nächsten Morgen sowie sonn- und feiertags 24 Stunden geöffnet.`,
        faqQ2: `Welche Medikamente bekommen Urlauber in Apotheken in ${areaLabel}?`,
        faqA2: `Schmerzmittel, Erkältungs-, Magen- und Allergiemittel sind rezeptfrei erhältlich. Antibiotika erfordern in der Türkei zwingend ein türkisches Arztrezept.`,
      };
    case "ru":
      return {
        title: localDistrict
          ? `Дежурная аптека ${localDistrict} (${localCity}) – Открыта сегодня`
          : `Дежурные аптеки ${localCity} – Официальный список сегодня`,
        description: `Актуальные дежурные аптеки (Nöbetçi Eczane) в ${areaLabel}${countStr} на ${todayLabel}. Ночной режим 19:00–09:00 и 24 часа в воскресенье. Карта, телефоны и Google Maps.`,
        h1: `${areaLabel} – Дежурные аптеки (Nöbetçi Eczane) · ${todayLabel}`,
        faqQ1: `До скольки работают дежурные аптеки в ${areaLabel}?`,
        faqA1: `Дежурные аптеки (Nöbetçi Eczane) в ${areaLabel} работают всю ночь с 19:00 до 09:00 утра, а по воскресеньям и праздникам — круглосуточно.`,
        faqQ2: `Можно ли туристам купить лекарства в аптеке в ${areaLabel}?`,
        faqA2: `Да, безрецептурные препараты (обезболивающие, от простуды, аллергии и желудка) продаются свободно. Антибиотики в Турции отпускаются строго по рецепту врача.`,
      };
    case "ar":
      return {
        title: arDistrictHybrid
          ? `${localCity} ${arDistrictHybrid} صيدلية مناوبة – مفتوحة الآن`
          : `${localCity} صيدلية مناوبة – القائمة الرسمية المفتوحة الآن`,
        description: `قائمة الصيدليات المناوبة الرسمية في ${arDistrictHybrid ? `${localCity} ${arDistrictHybrid}` : localCity}${countStr} بتاريخ ${todayLabel}. دوام ليلي 19:00–09:00 والأحد والعطل 24 ساعة مع الخريطة والهاتف.`,
        h1: `${arDistrictHybrid ? `${localCity} ${arDistrictHybrid}` : localCity} صيدلية مناوبة مفتوحة الآن – ${todayLabel}`,
        faqQ1: `ما هي ساعات عمل صيدلية مناوبة في ${arDistrictHybrid ? `${localCity} ${arDistrictHybrid}` : localCity}؟`,
        faqA1: `تعمل الصيدليات المناوبة (Nöbetçi Eczane) في ${arDistrictHybrid ? `${localCity} ${arDistrictHybrid}` : localCity} طوال الليل من 19:00 مساءً حتى 09:00 صباحاً، وتعمل 24 ساعة أيام الأحد والعطلات الرسمية.`,
        faqQ2: `كيف أجد أقرب صيدلية مناوبة في ${arDistrictHybrid ? `${localCity} ${arDistrictHybrid}` : localCity}؟`,
        faqA2: `يمكنك عبر Nöbetçi Eczanem رؤية أقرب صيدلية مناوبة على الخريطة مع رقم الهاتف والاتجاهات المباشرة في خرائط جوجل.`,
      };
    case "fr":
      return {
        title: localDistrict
          ? `Pharmacie de Garde ${localDistrict} – ${localCity} Aujourd'hui`
          : `Pharmacie de Garde ${localCity} – Liste Officielle`,
        description: `Liste officielle des pharmacies de garde (Nöbetçi Eczane) à ${areaLabel}${countStr} le ${todayLabel}. Ouvertes de 19h00 à 09h00 et 24h/24 le dimanche. Carte, téléphone et itinéraire.`,
        h1: `${areaLabel} – Pharmacie de Garde (Nöbetçi Eczane) · ${todayLabel}`,
        faqQ1: `Quels sont les horaires d'une pharmacie de garde à ${areaLabel} ?`,
        faqA1: `En Turquie, les pharmacies de garde (Nöbetçi Eczane) à ${areaLabel} sont ouvertes sans interruption de 19h00 à 09h00 et 24h/24 le dimanche et jours fériés.`,
        faqQ2: `Les touristes peuvent-ils acheter des médicaments sans ordonnance à ${areaLabel} ?`,
        faqA2: `Oui, les antalgiques (Parol/Doliprane, Ibuprofène), sirops et crèmes solaires sont en vente libre. Les antibiotiques exigent obligatoirement une ordonnance d'un médecin turc.`,
      };
    case "fa":
      return {
        title: localDistrict
          ? `داروخانه کشیک ${localDistrict} (${localCity}) – باز اکنون`
          : `داروخانه کشیک ${localCity} – لیست رسمی امروز`,
        description: `لیست رسمی داروخانه‌های کشیک (Nöbetçi Eczane) در ${areaLabel}${countStr} در تاریخ ${todayLabel}. فعالیت شبانه ۱۹:۰۰ تا ۰۹:۰۰ و یکشنبه‌ها ۲۴ ساعته همراه نقشه و شماره تماس.`,
        h1: `${areaLabel} – داروخانه کشیک (Nöbetçi Eczane) · ${todayLabel}`,
        faqQ1: `ساعات کاری داروخانه‌های کشیک در ${areaLabel} چگونه است؟`,
        faqA1: `داروخانه‌های کشیک ترکیه در ${areaLabel} همه‌روزه از ساعت ۱۹:۰۰ تا ۰۹:۰۰ صبح روز بعد و در روزهای یکشنبه و تعطیلات رسمی به‌صورت ۲۴ ساعته باز هستند.`,
        faqQ2: `آیا گردشگران در ${areaLabel} می‌توانند بدون نسخه دارو بخرند؟`,
        faqA2: `بله، مسکن‌ها (Parol، ژلوفن)، داروهای سرماخوردگی و حساسیت بدون نسخه عرضه می‌شوند، اما آنتی‌بیوتیک‌ها فقط با نسخه پزشک در ترکیه تحویل داده می‌شوند.`,
      };
    case "nl":
      return {
        title: localDistrict
          ? `Dienstapotheek ${localDistrict} – ${localCity} Vandaag Open`
          : `Dienstapotheek ${localCity} – Officiële Lijst Vandaag`,
        description: `Officiële dienstapotheken (Nöbetçi Eczane) in ${areaLabel}${countStr} op ${todayLabel}. Open van 19:00–09:00 en zondags 24 uur. Live kaart, telefoon & Google Maps route.`,
        h1: `${areaLabel} – Dienstapotheek (Nöbetçi Eczane) · ${todayLabel}`,
        faqQ1: `Hoe laat is de dienstapotheek in ${areaLabel} geopend?`,
        faqA1: `Dienstapotheken in ${areaLabel} zijn geopend van 19:00 tot 09:00 de volgende ochtend en 24 uur per dag op zon- en feestdagen.`,
        faqQ2: `Kunnen toeristen medicijnen zonder recept kopen in ${areaLabel}?`,
        faqA2: `Ja, paracetamol (Parol), ibuprofen en allergie- of maagmiddelen zijn vrij verkrijgbaar. Antibiotica vereisen altijd een Turks recept.`,
      };
    case "pl":
      return {
        title: localDistrict
          ? `Apteka Dyżurna ${localDistrict} – ${localCity} Dziś Otwarta`
          : `Apteka Dyżurna ${localCity} – Oficjalna Lista Dziś`,
        description: `Oficjalna lista aptek dyżurnych (Nöbetçi Eczane) w ${areaLabel}${countStr} na ${todayLabel}. Czynne 19:00–09:00 oraz w niedziele całodobowo. Mapa, telefony i trasa Google Maps.`,
        h1: `${areaLabel} – Apteka Dyżurna (Nöbetçi Eczane) · ${todayLabel}`,
        faqQ1: `W jakich godzinach działają apteki dyżurne w ${areaLabel}?`,
        faqA1: `Apteki dyżurne (Nöbetçi Eczane) w ${areaLabel} są czynne bez przerwy od 19:00 do 09:00 rano oraz całodobowo w niedziele i święta.`,
        faqQ2: `Czy turyści mogą kupić leki bez recepty w ${areaLabel}?`,
        faqA2: `Tak, leki przeciwbólowe (Parol, Nurofen), na przeziębienie i alergię są dostępne bez recepty. Antybiotyki wymagają recepty tureckiego lekarza.`,
      };
    case "uk":
      return {
        title: localDistrict
          ? `Чергова аптека ${localDistrict} (${localCity}) – Відкрита сьогодні`
          : `Чергова аптека ${localCity} – Офіційний список сьогодні`,
        description: `Актуальні чергові аптеки (Nöbetçi Eczane) у ${areaLabel}${countStr} на ${todayLabel}. Нічний графік 19:00–09:00 та цілодобово у неділю. Жива карта й телефони.`,
        h1: `${areaLabel} – Чергова аптека (Nöbetçi Eczane) · ${todayLabel}`,
        faqQ1: `Як працюють чергові аптеки у ${areaLabel}?`,
        faqA1: `Чергові аптеки в ${areaLabel} відкриті всю ніч з 19:00 до 09:00 ранку, а у неділю та свята працюють цілодобово.`,
        faqQ2: `Які ліки туристи можуть купити без рецепта у ${areaLabel}?`,
        faqA2: `Знеболювальні (Parol, Nurofen), препарати від застуди, алергії та шлунка продаються вільно. Антибіотики в Туреччині відпускаються лише за рецептом лікаря.`,
      };
    case "ro":
      return {
        title: localDistrict
          ? `Farmacie de Gardă ${localDistrict} – ${localCity} Deschisă Azi`
          : `Farmacie de Gardă ${localCity} – Lista Oficială Azi`,
        description: `Lista oficială a farmaciilor de gardă (Nöbetçi Eczane) din ${areaLabel}${countStr} pentru ${todayLabel}. Program nocturn 19:00–09:00 și non-stop duminica. Hartă live și telefoane.`,
        h1: `${areaLabel} – Farmacie de Gardă (Nöbetçi Eczane) · ${todayLabel}`,
        faqQ1: `Care este programul farmaciilor de gardă în ${areaLabel}?`,
        faqA1: `Farmaciile de gardă din ${areaLabel} sunt deschise între 19:00 și 09:00 dimineața și 24/24 duminica și în sărbătorile legale.`,
        faqQ2: `Pot cumpăra turiștii medicamente fără rețetă în ${areaLabel}?`,
        faqA2: `Da, analgezicele (Parol, Nurofen), medicamentele de răceală și alergii sunt la liber. Antibioticele necesită rețetă de la un medic din Turcia.`,
      };
    case "it":
      return {
        title: localDistrict
          ? `Farmacia di Turno ${localDistrict} – ${localCity} Aperta Oggi`
          : `Farmacia di Turno ${localCity} – Elenco Ufficiale Oggi`,
        description: `Elenco ufficiale delle farmacie di turno (Nöbetçi Eczane) a ${areaLabel}${countStr} il ${todayLabel}. Turno notturno 19:00–09:00 e domenica 24 ore. Mappa GPS e telefono.`,
        h1: `${areaLabel} – Farmacia di Turno (Nöbetçi Eczane) · ${todayLabel}`,
        faqQ1: `Quali sono gli orari delle farmacie di turno a ${areaLabel}?`,
        faqA1: `Le farmacie di turno a ${areaLabel} restano aperte tutta la notte dalle 19:00 alle 09:00 e 24 ore su 24 la domenica e nei giorni festivi.`,
        faqQ2: `I turisti possono acquistare farmaci senza ricetta a ${areaLabel}?`,
        faqA2: `Sì, antidolorifici (Parol/Tachipirina, Brufen), antinfiammatori e antistaminici sono da banco. Gli antibiotici richiedono sempre ricetta medica turca.`,
      };
    case "es":
      return {
        title: localDistrict
          ? `Farmacia de Guardia ${localDistrict} – ${localCity} Hoy`
          : `Farmacia de Guardia ${localCity} – Lista Oficial Hoy`,
        description: `Lista oficial de farmacias de guardia (Nöbetçi Eczane) en ${areaLabel}${countStr} para ${todayLabel}. Horario nocturno 19:00–09:00 y domingos 24 horas. Mapa, teléfonos y rutas.`,
        h1: `${areaLabel} – Farmacia de Guardia (Nöbetçi Eczane) · ${todayLabel}`,
        faqQ1: `¿Qué horario tienen las farmacias de guardia en ${areaLabel}?`,
        faqA1: `Las farmacias de guardia en ${areaLabel} atienden de forma continua de 19:00 a 09:00 y las 24 horas los domingos y festivos oficiales.`,
        faqQ2: `¿Pueden los turistas comprar medicamentos sin receta en ${areaLabel}?`,
        faqA2: `Sí, analgésicos (Parol, Ibuprofeno), antigripales y antialérgicos son de venta libre. Los antibióticos requieren receta médica emitida en Turquía.`,
      };
    case "zh":
      return {
        title: localDistrict
          ? `${localDistrict} 值班药店 – ${localCity} 今日营业药房`
          : `${localCity} 值班药店 – 今日官方值班药房地图`,
        description: `${todayLabel} ${areaLabel} 官方值班药店（Nöbetçi Eczane）名单${countStr}。夜间 19:00–09:00 及周日节假日全天值班，提供电话与谷歌地图导航。`,
        h1: `${areaLabel} 值班药店 (Nöbetçi Eczane) · ${todayLabel}`,
        faqQ1: `${areaLabel} 的值班药店几点营业？`,
        faqA1: `${areaLabel} 的值班药店在工作日从晚上19:00连续营业至次日09:00，周日及法定节假日全天24小时营业。`,
        faqQ2: `游客在 ${areaLabel} 药店能买到哪些常用药？`,
        faqA2: `退烧止痛药（Parol 扑热息痛、布洛芬）、感冒药和抗过敏药无需处方；抗生素在土耳其必须凭当地医生处方购买。`,
      };
    case "ka":
      return {
        title: localDistrict
          ? `მორიგე აფთიაქი ${localDistrict} – ${localCity} დღეს ღია`
          : `მორიგე აფთიაქი ${localCity} – ოფიციალური სია დღეს`,
        description: `${todayLabel} ${areaLabel} ოფიციალური მორიგე აფთიაქების სია${countStr}. ღამის ცვლა 19:00–09:00 და კვირას 24 საათი. რუკა, ტელეფონი და Google Maps.`,
        h1: `${areaLabel} – მორიგე აფთიაქი (Nöbetçi Eczane) · ${todayLabel}`,
        faqQ1: `რა საათებში მუშაობს მორიგე აფთიაქები ${areaLabel}-ში?`,
        faqA1: `თურქეთში მორიგე აფთიაქები ${areaLabel}-ში მუშაობს 19:00-დან დილის 09:00-მდე, ხოლო კვირას და უქმე დღეებში 24 საათი.`,
        faqQ2: `შეუძლიათ თუ არა ტურისტებს წამლების ყიდვა რეცეპტის გარეშე ${areaLabel}-ში?`,
        faqA2: `დიახ, ტკივილგამაყუჩებლები (Parol, Nurofen) და გაციების წამლები ურეცეპტოდ იყიდება, ხოლო ანტიბიოტიკებს თურქი ექიმის რეცეპტი სჭირდება.`,
      };
    case "tr":
    default:
      return {
        title: localDistrict
          ? `${localDistrict} Nöbetçi Eczane – ${localCity} Bugün Açık Eczaneler`
          : `${localCity} Nöbetçi Eczane – Bugünkü Resmi Nöbet Listesi`,
        description: `${todayLabel} ${areaLabel} nöbetçi eczane resmi listesi${countStr}. Saat 19:00–09:00 gece nöbeti, Pazar tam gün açık eczaneler, telefon numaraları ve harita yol tarifi.`,
        h1: `${areaLabel} Nöbetçi Eczane Listesi – ${todayLabel}`,
        faqQ1: `${areaLabel} nöbetçi eczaneleri saat kaça kadar açık?`,
        faqA1: `${areaLabel} nöbetçi eczaneleri hafta içi ve cumartesi akşam 19:00'dan ertesi sabah saat 09:00'a kadar, Pazar ve resmi tatillerde ise 24 saat hizmet verir.`,
        faqQ2: `${areaLabel} nöbetçi eczanesine gitmeden önce neye dikkat etmeliyim?`,
        faqA2: `Sayfadaki telefon bağlantısı veya yol tarifiyle gitmeden önce eczanenin güncel nöbet durumunu teyit etmeniz, gün içi acil çizelge değişikliklerine karşı önerilir.`,
      };
  }
}

export async function renderSeoHtml(params: {
  rawHtml: string;
  pathname: string;
  queryLang?: string;
  citiesData: CityRecord[];
}): Promise<{ html: string; statusCode: number }> {
  await ensureFirestoreHydrated().catch(() => {});
  const { rawHtml, citiesData } = params;
  const cleanPath = params.pathname.replace(/\/+$/, "") || "/";

  // 1. Homepage OR High-Intent Multilingual Search Landing Pages across all 15 tourist languages
  const highIntentLang = isHighIntentHomePath(cleanPath);
  const directLangHome = ALL_SEO_LANGS.find((l) => LANG_HOME_PATHS[l] === cleanPath && l !== "tr") || null;
  const homeLangMatch: SeoLang | null = highIntentLang
    ? highIntentLang
    : cleanPath === "/"
    ? isSeoLang(params.queryLang)
      ? params.queryLang
      : "tr"
    : directLangHome;

  if (homeLangMatch) {
    const lang = homeLangMatch;
    const todayLabel = formatTodayForLang(lang);
    const todayIso = getDutyShiftDateIso();
    const ssrHomePharmacies = await fetchSsrPharmaciesWithTimeout("İstanbul", "istanbul", undefined, 1200);
    const listedHomePharmacies = ssrHomePharmacies.slice(0, 15);

    const homeCopy: Record<SeoLang, { title: string; desc: string; h1: string }> = {
      tr: {
        title: "Nöbetçi Eczane – Bugün Açık Eczaneler | Nöbetçi Eczanem",
        desc: "Türkiye'nin 81 il ve 973 ilçesinde bugün açık nöbetçi eczaneler. Konuma göre en yakın açık eczane haritası, ilaç arama, tek tıkla telefon ve yol tarifi.",
        h1: "Nöbetçi Eczane – Türkiye 81 İl ve 973 İlçe Güncel Liste",
      },
      en: {
        title: "Pharmacy Near Me in Turkey – Official On-Duty Map (Nöbetçi Eczane)",
        desc: "Find a verified pharmacy near me open tonight in Turkey: Istanbul, Antalya, Alanya, Bodrum, Izmir & all 81 provinces. Overnight 19:00–09:00 & Sunday 24h duty schedule.",
        h1: "Pharmacy Near Me in Turkey – Live On-Duty Pharmacies (Nöbetçi Eczane)",
      },
      de: {
        title: "Notdienst-Apotheke Türkei (Nöbetçi Eczane) – Aktuelle Karte",
        desc: "Finden Sie eine geöffnete Notdienst-Apotheke in der Türkei: Antalya, Alanya, Side, Kemer, Istanbul, Bodrum & alle 81 Provinzen (19:00–09:00 & sonntags 24h).",
        h1: "Notdienst-Apotheken in der Türkei (Nöbetçi Eczane) – Aktuelle Karte",
      },
      ru: {
        title: "Дежурная аптека в Турции сегодня (Nöbetçi Eczane) – Карта",
        desc: "Открытые ночные дежурные аптеки (Nöbetçi Eczane) в Анталье, Аланье, Кемере, Сиде, Стамбуле и Бодруме. GPS-карта, часы 19:00–09:00 и аналоги лекарств.",
        h1: "Дежурные аптеки в Турции сегодня (Nöbetçi Eczane)",
      },
      ar: {
        title: "أقرب صيدلية مناوبة من موقعي الآن | دليل الصيدليات في تركيا",
        desc: "ابحث عن أقرب صيدلية مناوبة من موقعي الآن في تركيا: إسطنبول، أنطاليا (كيبيز)، شانلي أورفا، غازي عنتاب، بورصة وطرابزون مع أرقام الهاتف والخرائط.",
        h1: "أقرب صيدلية مناوبة من موقعي الآن – الصيدلية المناوبة اليوم في تركيا",
      },
      fr: {
        title: "Pharmacie de Garde Turquie (Nöbetçi Eczane) – Carte GPS",
        desc: "Trouvez la pharmacie de garde ouverte ce soir en Turquie : Istanbul, Antalya, Izmir, Bodrum, Cappadoce, Bursa et toutes les 81 provinces.",
        h1: "Pharmacies de Garde en Turquie (Nöbetçi Eczane) – Carte Live",
      },
      fa: {
        title: "داروخانه کشیک و شبانه‌روزی ترکیه (Nöbetçi Eczane) – نقشه زنده",
        desc: "نزدیک‌ترین داروخانه کشیک باز در استانبول، آنتالیا، آلانیا، ازمیر، ترابزون، وان و سراسر ترکیه با موقعیت‌یاب GPS و راهنمای داروها.",
        h1: "داروخانه‌های کشیک ترکیه (Nöbetçi Eczane) – نقشه زنده",
      },
      nl: {
        title: "Dienstapotheek Turkije (Nöbetçi Eczane) – Live Kaart",
        desc: "Vind de dichtstbijzijnde geopende dienstapotheek in Turkije: Antalya, Alanya, Side, Lara, Kemer, Bodrum, Kusadasi & Istanbul met GPS-route.",
        h1: "Dienstapotheken in Turkije (Nöbetçi Eczane) – Live Kaart",
      },
      pl: {
        title: "Apteka Dyżurna Turcja (Nöbetçi Eczane) – Mapa Na Żywo",
        desc: "Znajdź najbliższą otwartą aptekę dyżurną w Turcji: Antalya, Alanya, Side, Kemer, Bodrum, Stambuł i wszystkie 81 prowincji z nawigacją GPS.",
        h1: "Apteki Dyżurne w Turcji (Nöbetçi Eczane) – Aktualna Lista",
      },
      uk: {
        title: "Чергова аптека в Туреччині (Nöbetçi Eczane) – Карта",
        desc: "Знайдіть найближчу відкриту чергову аптеку в Анталії, Аланії, Кемері, Сіде, Стамбулі, Бодрумі та по всій Туреччині з GPS-навігацією.",
        h1: "Чергові аптеки в Туреччині (Nöbetçi Eczane)",
      },
      ro: {
        title: "Farmacie de Gardă Turcia (Nöbetçi Eczane) – Hartă Live",
        desc: "Găsește cea mai apropiată farmacie de gardă deschisă în Turcia: Antalya, Alanya, Belek, Side, Kemer, Istanbul, Bodrum și Kusadasi.",
        h1: "Farmacii de Gardă în Turcia (Nöbetçi Eczane)",
      },
      it: {
        title: "Farmacia di Turno Turchia (Nöbetçi Eczane) – Mappa GPS",
        desc: "Trova la farmacia di turno aperta adesso in Turchia: Istanbul, Antalya, Bodrum, Smirne, Cappadocia e tutte le località turistiche.",
        h1: "Farmacie di Turno in Turchia (Nöbetçi Eczane)",
      },
      es: {
        title: "Farmacia de Guardia Turquía (Nöbetçi Eczane) – Mapa en Vivo",
        desc: "Encuentra la farmacia de guardia abierta hoy en Turquía: Estambul, Capadocia, Antalya, Esmirna, Bodrum y todas las 81 provincias.",
        h1: "Farmacias de Guardia en Turquía (Nöbetçi Eczane)",
      },
      zh: {
        title: "土耳其值班药店查询 (Nöbetçi Eczane) – 实时GPS地图",
        desc: "即时查找土耳其伊斯坦布尔、卡帕多奇亚、安塔利亚、费特希耶及全国81省当前营业值班药房与常见药品对照指南。",
        h1: "土耳其值班药店查询与实时地图 (Nöbetçi Eczane)",
      },
      ka: {
        title: "მორიგე აფთიაქი თურქეთში (Nöbetçi Eczane) – ცოცხალი რუკა",
        desc: "იპოვეთ უახლოესი ღია მორიგე აფთიაქი თურქეთში: ტრაპიზონი, სტამბოლი, ანტალია, რიზე, ბათუმთან ახლოს და მთელ თურქეთში GPS რუკით.",
        h1: "მორიგე აფთიაქები თურქეთში (Nöbetçi Eczane)",
      },
    };

    const HIGH_INTENT_META_OVERRIDES: Record<string, { title: string; desc: string; h1: string }> = {
      "/en/pharmacy-near-me": {
        title: "Pharmacy Near Me Open Now in Turkey – Live Duty Map",
        desc: "Find the closest pharmacy near me open right now across all 81 provinces of Turkey with instant GPS sorting, phone numbers, and Google Maps directions.",
        h1: "Pharmacy Near Me Open Now – Live GPS Duty Pharmacies in Turkey",
      },
      "/en/24-hour-pharmacy": {
        title: "24 Hour & Overnight Duty Pharmacies in Turkey (Nöbetçi Eczane)",
        desc: "How overnight pharmacy shifts work in Turkey: regular shops open 09:00–19:00, while designated Nöbetçi Eczane cover 19:00–09:00 nights and 24 hours on Sundays & holidays.",
        h1: "Overnight & Sunday 24-Hour Duty Pharmacies in Turkey (Nöbetçi Eczane)",
      },
      "/en/pharmacy-on-duty-near-me": {
        title: "Pharmacy on Duty Near Me – Open Turkey Pharmacies Tonight",
        desc: "Locate the nearest verified pharmacy on duty near me (Nöbetçi Eczane) anywhere in Turkey with distances, verified phone numbers, and one-tap directions.",
        h1: "Pharmacy on Duty Near Me – Verified Turkey Duty Pharmacies",
      },
      "/ar/aqrab-saydaliya-munawaba": {
        title: "أقرب صيدلية مناوبة من موقعي الآن – تركيا",
        desc: "خدمة تحديد الموقع الفوري لإيجاد أقرب صيدلية مناوبة مفتوحة الآن بالقرب من موقعي في إسطنبول، شانلي أورفا، غازي عنتاب، أنطاليا، بورصة وجميع ولايات تركيا.",
        h1: "أقرب صيدلية مناوبة من موقعي الآن – خريطة الصيدليات المناوبة",
      },
      "/ar/saydaliya-munawaba": {
        title: "صيدلية مناوبة مفتوحة الآن بالقرب من موقعي اليوم – تركيا",
        desc: "دليل الصيدلية المناوبة اليوم في تركيا: الصيدليات المناوبة في غازي عنتاب، شانلي أورفا، إسطنبول، أنطاليا، بورصة وطرابزون مع خريطة مباشرة.",
        h1: "الصيدلية المناوبة اليوم – صيدلية مناوبة مفتوحة الآن بالقرب من موقعي",
      },
    };

    const isStandaloneHighIntent = Boolean(highIntentLang && HIGH_INTENT_META_OVERRIDES[cleanPath]);
    const meta = HIGH_INTENT_META_OVERRIDES[cleanPath] || homeCopy[lang];
    const canonicalPath = isStandaloneHighIntent ? cleanPath : LANG_HOME_PATHS[lang];
    const canonicalUrl = `${SITE_ORIGIN}${canonicalPath}`;
    // Reciprocal 15-way hreflang only on canonical LANG_HOME_PATHS; self-only on distinct high-intent English/Arabic pages
    const hreflangs: HreflangCluster = isStandaloneHighIntent
      ? { [lang]: canonicalUrl, xDefault: canonicalUrl }
      : buildDefaultHomeHreflangs();

    const topDistrictsHtml = TOURIST_DISTRICTS.slice(0, 24)
      .map((d) => {
        const href = buildLocalizedAreaPath(lang, d.citySlug, d.districtSlug);
        const cName = getLocalizedCityName(lang, d.citySlug, d.citySlug);
        const dName = lang === "tr" ? d.districtTr : d.labels[lang];
        return `<li><a href="${escapeHtml(href)}">${escapeHtml(cName)} – ${escapeHtml(dName)}</a></li>`;
      })
      .join("");

    const homeFaqs: Array<{ q: string; a: string }> =
      lang === "ar"
        ? [
            {
              q: "كيف أجد أقرب صيدلية مناوبة من موقعي الآن في تركيا؟",
              a: "افتح Nöbetçi Eczanem وفعّل إذن الموقع لعرض أقرب صيدلية مناوبة بالقرب من موقعك مع المسافة والاتصال المباشر واتجاهات خرائط جوجل.",
            },
            {
              q: "ما هي ساعات عمل الصيدلية المناوبة في غازي عنتاب وشانلي أورفا وإسطنبول؟",
              a: "تعمل الصيدليات المناوبة طوال الليل من الساعة 19:00 حتى 09:00 صباح اليوم التالي، و24 ساعة أيام الأحد والعطلات الرسمية.",
            },
          ]
        : lang !== "tr"
        ? [
            {
              q: homeCopy[lang].title,
              a: homeCopy[lang].desc,
            },
            {
              q: "What is the equivalent of Tylenol / Paracetamol in Turkey?",
              a: TURKEY_MEDICINE_EQUIVALENTS.find((x) => x.id === "paracetamol")!.notes[lang],
            },
          ]
        : [];

    const homeGraph: unknown[] = [
      {
        "@type": "WebSite",
        "@id": `${SITE_ORIGIN}/#website`,
        url: `${SITE_ORIGIN}/`,
        name: "Nöbetçi Eczanem",
        alternateName: ["Nöbetçi Eczane", "nobetcieczane.life"],
        description: meta.desc,
        inLanguage: LANG_BCP47[lang],
        potentialAction: {
          "@type": "SearchAction",
          target: {
            "@type": "EntryPoint",
            urlTemplate: `${SITE_ORIGIN}/{search_term_string}-nobetci-eczane`,
          },
          "query-input": "required name=search_term_string",
        },
      },
      {
        "@type": "WebApplication",
        "@id": `${SITE_ORIGIN}/#webapp`,
        name: "Nöbetçi Eczanem",
        url: canonicalUrl,
        applicationCategory: "HealthApplication",
        operatingSystem: "Web, Android, iOS",
        inLanguage: LANG_BCP47[lang],
        description: meta.desc,
        offers: {
          "@type": "Offer",
          price: "0",
          priceCurrency: "TRY",
        },
      },
    ];
    if (lang === "tr") {
      homeGraph.push({
        "@type": "FAQPage",
        mainEntity: [
          {
            "@type": "Question",
            name: "Nöbetçi eczaneler saat kaça kadar açık?",
            acceptedAnswer: {
              "@type": "Answer",
              text: "Türkiye'de nöbetçi eczaneler akşam mesai bitiminden (19:00) başlayarak ertesi sabah saat 09:00'a kadar kesintisiz açık kalır. Pazar ve resmi tatil günlerinde nöbet değişimi 09:00'da yapılır ve 24 saat hizmet verilir.",
            },
          },
          {
            "@type": "Question",
            name: "En yakın nöbetçi eczaneyi nasıl bulabilirim?",
            acceptedAnswer: {
              "@type": "Answer",
              text: "nobetcieczane.life üzerinden il ve ilçe seçerek veya GPS konum paylaşımını açarak size en yakın açık nöbetçi eczaneleri haritada görebilir, ilaç arayabilir, tek tıkla telefon edip yol tarifi alabilirsiniz.",
            },
          },
          {
            "@type": "Question",
            name: "Nöbetçi eczanede ilaç fiyat farkı veya gece ücreti alınır mı?",
            acceptedAnswer: {
              "@type": "Answer",
              text: "Hayır. TİTCK ve Sağlık Bakanlığı mevzuatına göre tüm eczanelerde ilaç fiyatları sabittir; nöbet saatlerinde ek gece tarifesi veya nöbet farkı alınmaz ve SGK e-reçeteleri geçerlidir.",
            },
          },
        ],
      });
    } else if (homeFaqs.length > 0) {
      homeGraph.push({
        "@type": "FAQPage",
        mainEntity: homeFaqs.map((f) => ({
          "@type": "Question",
          name: f.q,
          acceptedAnswer: { "@type": "Answer", text: f.a },
        })),
      });
    }
    if (listedHomePharmacies.length > 0) {
      homeGraph.push({
        "@type": "ItemList",
        name: meta.h1,
        numberOfItems: listedHomePharmacies.length,
        itemListElement: listedHomePharmacies.map((p, idx) => {
          const normPhone = normalizeTurkishPhone(p.phone);
          return {
            "@type": "ListItem",
            position: idx + 1,
            item: {
              "@type": "Pharmacy",
              name: p.name,
              ...(normPhone.isValid ? { telephone: normPhone.formatted } : {}),
              address: {
                "@type": "PostalAddress",
                streetAddress: p.address,
                addressLocality: p.district || "İstanbul",
                addressRegion: p.city || "İstanbul",
                addressCountry: "TR",
              },
            },
          };
        }),
      });
    }

    const arExtraLink =
      lang === "ar"
        ? ` · <a href="/ar/sanliurfa-saydaliya-munawaba">الصيدليات المناوبة في شانلي أورفا</a> · <a href="/ar/gaziantep-saydaliya-munawaba">صيدليات غازي عنتاب المناوبة</a>`
        : "";

    const bodyHtml = `<main>
      <header>${buildCoreNavHtml(lang)}</header>
      <h1>${escapeHtml(meta.h1)}</h1>
      <p>${escapeHtml(meta.desc)}</p>
      <p>${escapeHtml(todayLabel)} · <a href="${TOURIST_GUIDE_PATHS[lang]}">${escapeHtml(homeCopy[lang].title)}</a>${arExtraLink}</p>
      ${buildPharmacyListHtml(listedHomePharmacies, "İstanbul", todayLabel, lang)}
      ${buildEditorialSectionSsrHtml({ lang, cityName: "Türkiye", articleLimit: 3, faqLimit: 5 })}
      <section><ul>${topDistrictsHtml}</ul></section>
      ${buildCityLinksHtml(citiesData, lang)}
      ${buildSsrFooterHtml(lang)}
    </main>`;

    return {
      statusCode: 200,
      html: replaceMetaTags(rawHtml, {
        title: meta.title,
        description: meta.desc,
        canonicalUrl,
        lang,
        hreflangs,
        jsonLdGraph: homeGraph.length > 0 ? homeGraph : undefined,
        bodyHtml,
        ssrInitialPayload:
          ssrHomePharmacies.length > 0
            ? {
                date: todayIso,
                pharmacies: toClientRawPharmacies(ssrHomePharmacies, "İstanbul", todayIso),
              }
            : null,
      }),
    };
  }

  // 2. Multilingual Tourist Pharmacy & Medicine Equivalents Guide (All 15 Languages)
  const guideLang = isTouristGuidePath(cleanPath);
  if (guideLang) {
    const guideMeta: Record<SeoLang, { title: string; desc: string; h1: string; lead: string }> = {
      tr: {
        title: "Türkiye Turist Eczane ve Yabancı İlaç Muadilleri Rehberi",
        desc: "Yabancı turistler için Türkiye'deki eczanelerde Advil, Tylenol, Panadol, Voltaren, Bepanthen ve Augmentin muadilleri, reçete kuralları ve 7/24 nöbetçi eczane rehberi.",
        h1: "Türkiye Eczane ve Uluslararası İlaç Muadilleri Rehberi (15 Dil)",
        lead: "Türkiye'de sık aranan uluslararası ilaçların karşılıkları, reçetesiz alınabilecek ürünler ve antibiyotik reçete kuralları.",
      },
      en: {
        title: "Turkey Pharmacy Guide & Medicine Equivalents (Advil, Panadol)",
        desc: "Complete tourist guide to pharmacies in Turkey (Eczane): Turkish equivalents for Advil, Tylenol, Panadol, Voltaren, Imodium, Zyrtec, prescription rules & 24/7 Nöbetçi Eczane.",
        h1: "Turkey Pharmacy & Medicine Equivalents Guide for Tourists (2026)",
        lead: "Find Turkish pharmacy brand equivalents for common US/UK/EU medicines, learn strict Turkish antibiotic prescription laws, and locate 24/7 Nöbetçi Eczane.",
      },
      de: {
        title: "Apotheke in der Türkei: Medikamenten-Äquivalente & Ratgeber",
        desc: "Urlaubs-Ratgeber für Apotheken (Eczane) in der Türkei: Türkische Alternativen für Ibuprofen, Paracetamol, Voltaren, Bepanthen, Imodium, Rezeptpflicht & 24h Notdienst.",
        h1: "Türkei Apotheken- & Medikamenten-Ratgeber für Urlauber (2026)",
        lead: "Die wichtigsten türkischen Medikamenten-Äquivalente zu deutschen Marken, Rezeptpflicht für Antibiotika und 24h Notdienst-Apotheken.",
      },
      ru: {
        title: "Аптеки в Турции: аналоги лекарств (Нурофен, ТераФлю, Смекта)",
        desc: "Полный гид по аптекам Турции (Eczane): турецкие аналоги российских и европейских лекарств (Ибупрофен, Парацетамол, Энтерол, Вольтарен), рецепты и дежурные аптеки 24/7.",
        h1: "Аптеки в Турции и аналоги популярных лекарств для туристов (2026)",
        lead: "Список проверенных турецких аналогов привычных препаратов, правила покупки антибиотиков по рецепту и поиск дежурных аптек Nöbetçi Eczane.",
      },
      ar: {
        title: "دليل الصيدليات في تركيا وبدائل الأدوية (بنادول، بروفين، أوجمنتين)",
        desc: "الدليل الشامل للسياح في تركيا: بدائل الأدوية العربية والعالمية في صيدليات تركيا، قوانين المضادات الحيوية والوصفات الطبية، وكيفية إيجاد أقرب صيدلية مناوبة 24 ساعة.",
        h1: "دليل الصيدليات وبدائل الأدوية في تركيا للسياح والمقيمين (2026)",
        lead: "تعرف على أسماء بدائل الأدوية الشهيرة في الصيدليات التركية وقواعد صرف المضادات الحيوية والوصول لأقرب صيدلية مناوبة.",
      },
      fr: {
        title: "Pharmacies en Turquie : Équivalents de Médicaments & Guide",
        desc: "Guide complet des pharmacies en Turquie (Eczane) : équivalents turcs pour Doliprane, Advil, Fervex, Smecta, Voltaren, ordonnances et pharmacies de garde 24h/24.",
        h1: "Guide des Pharmacies et Équivalents de Médicaments en Turquie (2026)",
        lead: "Trouvez les équivalents turcs exacts de vos médicaments français/belges/suisses, les règles sur les antibiotiques et les pharmacies de garde.",
      },
      fa: {
        title: "راهنمای داروخانه در ترکیه و معادل داروها (تایلنول، ژلوفن، آنتی‌بیوتیک)",
        desc: "راهنمای کامل گردشگران در ترکیه: نام معادل ترکی داروهای معروف در داروخانه‌های ترکیه (استامینوفن، بروفن، سرماخوردگی، حساسیت)، قوانین نسخه و داروخانه شبانه‌روزی.",
        h1: "راهنمای داروخانه‌ها و معادل داروها در ترکیه برای مسافران (2026)",
        lead: "نام دقیق داروهای معادل در داروخانه‌های ترکیه (Eczane)، قوانین اکید نسخه برای آنتی‌بیوتیک‌ها و یافتن داروخانه شبانه‌روزی.",
      },
      nl: {
        title: "Apotheek in Turkije: Medicijn-Equivalenten & Gids (2026)",
        desc: "Complete vakantiegids voor apotheken in Turkije (Eczane): Turkse equivalenten voor Paracetamol, Ibuprofen, Otrivin, Imodium, receptregels & 24/7 dienstapotheek.",
        h1: "Turkije Apotheek & Medicijnen Gids voor Toeristen (2026)",
        lead: "Vind de Turkse namen voor Nederlandse/Belgische medicijnen, regels voor antibiotica op recept en 24-uurs dienstapotheken.",
      },
      pl: {
        title: "Apteka w Turcji: Zamienniki Leków i Przewodnik (Apap, Ibuprom)",
        desc: "Kompletny poradnik dla turystów w Turcji: tureckie zamienniki polskich leków (Paracetamol, Ibuprom, Theraflu, Stoperan, Voltaren), recepty i apteki dyżurne 24/7.",
        h1: "Apteki w Turcji i Zamienniki Popularnych Leków dla Turystów (2026)",
        lead: "Lista sprawdzonych tureckich odpowiedników polskich leków, zasady zakupu antybiotyków na receptę oraz mapa aptek dyżurnych.",
      },
      uk: {
        title: "Аптеки в Туреччині: аналоги ліків (Нурофен, Парацетамол, Ентерол)",
        desc: "Повний гід по аптеках Туреччини (Eczane): турецькі аналоги українських та європейських ліків, правила рецептів на антибіотики та чергові аптеки 24/7.",
        h1: "Аптеки в Туреччині та аналоги популярних ліків для туристів (2026)",
        lead: "Перевірені турецькі аналоги звичних ліків, суворі правила відпуску антибіотиків та пошук чергових аптек.",
      },
      ro: {
        title: "Farmacii în Turcia: Echivalente Medicamente (Nurofen, Paracetamol)",
        desc: "Ghid complet pentru turiști în Turcia: echivalente turcești pentru Nurofen, Paracetamol, Theraflu, Imodium, Voltaren, rețete antibiotice și farmacii de gardă 24/7.",
        h1: "Ghid Farmacii în Turcia și Echivalente Medicamente (2026)",
        lead: "Descoperă echivalentele exacte din farmaciile turcești, regulile stricte pentru antibiotice și farmaciile non-stop.",
      },
      it: {
        title: "Farmacie in Turchia: Equivalenti Farmaci (Tachipirina, Brufen)",
        desc: "Guida completa alle farmacie in Turchia (Eczane): equivalenti turchi di Tachipirina, Moment, Imodium, Voltaren, regole sulle ricette e farmacie di turno 24h.",
        h1: "Guida alle Farmacie e Farmaci Equivalenti in Turchia (2026)",
        lead: "Trova i nomi turchi dei principali farmaci italiani, la normativa sugli antibiotici con ricetta e le farmacie aperte 24 ore.",
      },
      es: {
        title: "Farmacias en Turquía: Equivalentes de Medicamentos (Gelocatil, Enantyum)",
        desc: "Guía turística completa de farmacias en Turquía (Eczane): equivalentes turcos de Paracetamol, Ibuprofeno, Enantyum, Fortasec, Voltaren, recetas y farmacias 24h.",
        h1: "Guía de Farmacias y Equivalentes de Medicamentos en Turquía (2026)",
        lead: "Encuentra los equivalentes exactos en Turquía para tus medicamentos habituales, normas sobre antibióticos y farmacias de guardia 24h.",
      },
      zh: {
        title: "土耳其药店与常见药品对照指南（泰诺/布洛芬/抗过敏药）",
        desc: "2026土耳其旅游药店全指南（Eczane）：扑热息痛 Parol、布洛芬、感冒冲剂、止泻益生菌、抗过敏药对照及24小时值班药店查询与处方规则。",
        h1: "土耳其药店与国际常用药品对照全指南 (2026)",
        lead: "快速查找土耳其本地常见非处方替代药品名称、抗生素处方严格规定以及附近24小时值班药房。",
      },
      ka: {
        title: "თურქეთის აფთიაქები და მედიკამენტების ანალოგები (Parol, Nurofen)",
        desc: "სრული გზამკვლევი ტურისტებისთვის თურქეთის აფთიაქებში (Eczane): პარაცეტამოლის, იბუპროფენის, გაციებისა და ალერგიის წამლების ანალოგები, რეცეპტის წესები და 24/7 მორიგე აფთიაქები.",
        h1: "თურქეთის აფთიაქებისა და მედიკამენტების ანალოგების გზამკვლევი (2026)",
        lead: "იპოვეთ ნაცნობი მედიკამენტების თურქული ანალოგები, გაეცანით ანტიბიოტიკების რეცეპტის წესებს და მორიგე აფთიაქების რუკას.",
      },
    };
    const isTylenolPage = cleanPath === "/en/tylenol-in-turkey";
    const m = isTylenolPage
      ? {
          title: "Tylenol in Turkey: What to Ask For (Parol 500mg & Minoset)",
          desc: "Looking for Tylenol in Turkey? Ask any Turkish pharmacy (Eczane) for Parol 500mg or Minoset (Paracetamol / Acetaminophen). Sold over-the-counter without prescription.",
          h1: "Tylenol in Turkey — Exact Pharmacy Equivalents (Parol & Minoset)",
          lead: "In Turkey, Tylenol (Acetaminophen / Paracetamol) is sold over-the-counter at every pharmacy (Eczane) under Parol 500mg, Minoset, and Calpol (children's syrup).",
        }
      : guideMeta[guideLang];
    const canonicalUrl = isTylenolPage
      ? `${SITE_ORIGIN}/en/tylenol-in-turkey`
      : `${SITE_ORIGIN}${TOURIST_GUIDE_PATHS[guideLang]}`;
    const hreflangs: HreflangCluster = isTylenolPage
      ? { en: canonicalUrl, xDefault: canonicalUrl }
      : (() => {
          const cluster: HreflangCluster = { xDefault: `${SITE_ORIGIN}${TOURIST_GUIDE_PATHS.en}` };
          for (const l of ALL_SEO_LANGS) {
            cluster[l] = `${SITE_ORIGIN}${TOURIST_GUIDE_PATHS[l]}`;
          }
          return cluster;
        })();

    const antibioticQuestionMap: Record<SeoLang, string> = {
      tr: "Türkiye'de reçetesiz antibiyotik alınabilir mi?",
      en: "Can I buy antibiotics without a prescription in Turkey?",
      de: "Kann man in der Türkei Antibiotika ohne Rezept kaufen?",
      ru: "Можно ли купить антибиотики в Турции без рецепта?",
      ar: "هل يمكن شراء المضادات الحيوية بدون وصفة طبية في تركيا؟",
      fr: "Peut-on acheter des antibiotiques sans ordonnance en Turquie ?",
      fa: "آیا می‌توان بدون نسخه در ترکیه آنتی‌بیوتیک خرید؟",
      nl: "Kan ik zonder recept antibiotica kopen in Turkije?",
      pl: "Czy w Turcji można kupić antybiotyki bez recepty?",
      uk: "Чи можна купити антибіотики в Туреччині без рецепта?",
      ro: "Pot cumpăra antibiotice fără rețetă în Turcia?",
      it: "Posso comprare antibiotici senza ricetta in Turchia?",
      es: "¿Se pueden comprar antibióticos sin receta en Turquía?",
      zh: "在土耳其没有处方可以买抗生素吗？",
      ka: "შეიძლება თუ არა თურქეთში ანტიბიოტიკების ყიდვა რეცეპტის გარეშე?",
    };

    const tableRows = TURKEY_MEDICINE_EQUIVALENTS.map(
      (item) => `<tr>
        <td><strong>${escapeHtml(item.activeIngredient)}</strong></td>
        <td>${escapeHtml(item.internationalNames)}</td>
        <td>${escapeHtml(item.turkishEquivalents.join(", "))}</td>
        <td>${escapeHtml(item.notes[guideLang])}</td>
      </tr>`
    ).join("");

    const graph: unknown[] = [
      {
        "@type": "MedicalWebPage",
        url: canonicalUrl,
        name: m.title,
        description: m.desc,
        inLanguage: LANG_BCP47[guideLang],
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Nöbetçi Eczanem", item: `${SITE_ORIGIN}${LANG_HOME_PATHS[guideLang]}` },
          { "@type": "ListItem", position: 2, name: m.h1, item: canonicalUrl },
        ],
      },
      {
        "@type": "FAQPage",
        mainEntity: [
          ...(isTylenolPage || guideLang === "en"
            ? [
                {
                  "@type": "Question",
                  name: "What is Tylenol called in Turkey and is it available without a prescription?",
                  acceptedAnswer: {
                    "@type": "Answer",
                    text: "Tylenol (Paracetamol / Acetaminophen) is called Parol 500mg or Minoset in Turkey, and it is sold over-the-counter without a prescription at any Eczane.",
                  },
                },
              ]
            : []),
          {
            "@type": "Question",
            name: antibioticQuestionMap[guideLang],
            acceptedAnswer: {
              "@type": "Answer",
              text: TURKEY_MEDICINE_EQUIVALENTS.find((x) => x.id === "antibiotics-rule")!.notes[guideLang],
            },
          },
        ],
      },
    ];

    const bodyHtml = `<main>
      <header>${buildCoreNavHtml(guideLang)}</header>
      <h1>${escapeHtml(m.h1)}</h1>
      <p>${escapeHtml(m.lead)}</p>
      <table>
        <thead><tr><th>Active Ingredient / Etken Madde</th><th>International Brands</th><th>Turkish Equivalents</th><th>Notes</th></tr></thead>
        <tbody>${tableRows}</tbody>
      </table>
      ${buildCityLinksHtml(citiesData, guideLang)}
      ${buildSsrFooterHtml(guideLang)}
    </main>`;

    return {
      statusCode: 200,
      html: replaceMetaTags(rawHtml, {
        title: m.title,
        description: m.desc,
        canonicalUrl,
        lang: guideLang,
        hreflangs,
        jsonLdGraph: graph,
        bodyHtml,
      }),
    };
  }

  // 3. Localized City, District, OR Landmark/Resort/Airport SEO Landing Page (All 15 Tourist Languages)
  const area = parseLocalizedAreaPath(cleanPath, citiesData);
  if (area) {
    const lang = area.lang;
    const citySlug = area.city.slug;
    const distSlug = area.district?.slug;
    const todayLabel = formatTodayForLang(lang);

    const localCity = area.landmark
      ? area.landmark.labels[lang]
      : getLocalizedCityName(lang, citySlug, area.city.name);
    const localDistrict = area.landmark
      ? null
      : area.district
      ? getLocalizedDistrictName(lang, citySlug, area.district.slug, area.district.name)
      : null;
    const areaLabel = localDistrict ? `${localDistrict}, ${localCity}` : localCity;

    const pharmacies = await fetchSsrPharmaciesWithTimeout(
      area.city.name,
      citySlug,
      area.district?.name,
      2500
    );

    const copy = buildLocalizedAreaSeoCopy(
      lang,
      localCity,
      localDistrict,
      todayLabel,
      pharmacies.length,
      area.district?.name || null
    );
    const canonicalPath = area.landmark
      ? buildLandmarkPath(lang, area.landmark.slug)
      : buildLocalizedAreaPath(lang, citySlug, distSlug);
    const canonicalUrl = `${SITE_ORIGIN}${canonicalPath}`;

    // Only emit full 15-way hreflang cluster when ALL 15 localized pages exist in the translated/sitemap set
    const hasMultilingualAreaCluster =
      Boolean(area.landmark) ||
      (distSlug
        ? TOURIST_DISTRICTS.some((d) => d.citySlug === citySlug && d.districtSlug === distSlug)
        : Boolean(TOURIST_CITY_NAMES[citySlug]));

    const hreflangs: HreflangCluster = hasMultilingualAreaCluster
      ? (() => {
          const cluster: HreflangCluster = {
            xDefault: `${SITE_ORIGIN}${
              area.landmark
                ? buildLandmarkPath("tr", area.landmark.slug)
                : buildLocalizedAreaPath("tr", citySlug, distSlug)
            }`,
          };
          for (const l of ALL_SEO_LANGS) {
            cluster[l] = `${SITE_ORIGIN}${
              area.landmark
                ? buildLandmarkPath(l, area.landmark.slug)
                : buildLocalizedAreaPath(l, citySlug, distSlug)
            }`;
          }
          return cluster;
        })()
      : lang === "tr"
      ? { tr: canonicalUrl, xDefault: canonicalUrl }
      : {};

    const areaRobots =
      !hasMultilingualAreaCluster && lang !== "tr" ? "noindex, follow" : undefined;

    const breadcrumbItems: any[] = [
      {
        "@type": "ListItem",
        position: 1,
        name: "Nöbetçi Eczanem",
        item: `${SITE_ORIGIN}${LANG_HOME_PATHS[lang]}`,
      },
      {
        "@type": "ListItem",
        position: 2,
        name: localCity,
        item: `${SITE_ORIGIN}${buildLocalizedAreaPath(lang, citySlug)}`,
      },
    ];
    if (localDistrict) {
      breadcrumbItems.push({
        "@type": "ListItem",
        position: 3,
        name: localDistrict,
        item: canonicalUrl,
      });
    }

    const graph: unknown[] = [
      {
        "@type": "BreadcrumbList",
        itemListElement: breadcrumbItems,
      },
      {
        "@type": "WebPage",
        url: canonicalUrl,
        name: copy.title,
        description: copy.description,
        inLanguage: LANG_BCP47[lang],
        isPartOf: { "@id": `${SITE_ORIGIN}/#website` },
      },
      {
        "@type": "FAQPage",
        mainEntity: [
          {
            "@type": "Question",
            name: copy.faqQ1,
            acceptedAnswer: { "@type": "Answer", text: copy.faqA1 },
          },
          {
            "@type": "Question",
            name: copy.faqQ2,
            acceptedAnswer: { "@type": "Answer", text: copy.faqA2 },
          },
        ],
      },
    ];

    const listedAreaPharmacies = pharmacies.slice(0, 30);
    if (listedAreaPharmacies.length > 0) {
      graph.push({
        "@type": "ItemList",
        name: copy.h1,
        numberOfItems: listedAreaPharmacies.length,
        itemListElement: listedAreaPharmacies.map((p, idx) => {
          const normPhone = normalizeTurkishPhone(p.phone);
          return {
            "@type": "ListItem",
            position: idx + 1,
            item: {
              "@type": "Pharmacy",
              name: p.name,
              ...(normPhone.isValid ? { telephone: normPhone.formatted } : {}),
              address: {
                "@type": "PostalAddress",
                streetAddress: p.address,
                addressLocality: p.district || area.city.name,
                addressRegion: area.city.name,
                addressCountry: "TR",
              },
              ...(p.lat && p.lng
                ? {
                    geo: {
                      "@type": "GeoCoordinates",
                      latitude: p.lat,
                      longitude: p.lng,
                    },
                  }
                : {}),
            },
          };
        }),
      });
    }

    const bodyHtml = `<main>
      <header>${buildCoreNavHtml(lang)}</header>
      <h1>${escapeHtml(copy.h1)}</h1>
      <p>${escapeHtml(copy.description)}</p>
      ${buildPharmacyListHtml(listedAreaPharmacies, areaLabel, todayLabel, lang)}
      ${buildEditorialSectionSsrHtml({
        lang,
        cityName: area.city.name,
        districtName: area.district?.name || null,
        articleLimit: 2,
        faqLimit: 3,
      })}
      ${buildDistrictLinksHtml(area.city, lang)}
      ${buildCityLinksHtml(citiesData, lang)}
      ${buildSsrFooterHtml(lang)}
    </main>`;

    return {
      statusCode: 200,
      html: replaceMetaTags(rawHtml, {
        title: copy.title,
        description: copy.description,
        canonicalUrl,
        lang,
        robots: areaRobots,
        hreflangs,
        jsonLdGraph: graph,
        bodyHtml,
      }),
    };
  }

  // 4. Static known Turkish subpages (rich editorial SSR HTML per route for AdSense & Googlebot parity)
  const staticPage = STATIC_ROUTES[cleanPath];
  if (staticPage) {
    const canonicalUrl = `${SITE_ORIGIN}${cleanPath}`;
    const graph: unknown[] = [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Nöbetçi Eczanem", item: `${SITE_ORIGIN}/` },
          { "@type": "ListItem", position: 2, name: staticPage.breadcrumbName, item: canonicalUrl },
        ],
      },
      {
        "@type": "WebPage",
        url: canonicalUrl,
        name: staticPage.title,
        description: staticPage.description,
        inLanguage: "tr-TR",
      },
    ];

    const routeRichBody = (() => {
      if (cleanPath === "/gizlilik-politikasi") {
        return `<section>
          <h2>Kişisel Veriler, GPS Konum İzni ve Google AdSense Çerez Politikası</h2>
          <p>Nöbetçi Eczanem ziyaretçilerinden üyelik veya kimlik bilgisi talep etmez. Konum izni verdiğinizde GPS koordinatlarınız yalnızca en yakın açık nöbetçi eczane ve hastanelerin mesafesini hesaplamak amacıyla kullanılır, üçüncü taraflarla paylaşılmaz veya ticari amaçla satılmaz.</p>
          <p>Sitemizde Google AdSense reklam teknolojileri kullanılabilmektedir. Google dahil üçüncü taraf tedarikçiler, kullanıcının bu web sitesine veya diğer web sitelerine yaptığı önceki ziyaretlere dayalı reklam sunmak amacıyla çerez kullanabilir. Kişiselleştirilmiş reklam tercihlerinizi Google Reklam Ayarları (adssettings.google.com) üzerinden dilediğiniz zaman yönetebilirsiniz.</p>
          <p>6698 sayılı Kişisel Verilerin Korunması Kanunu (KVKK) kapsamında iletişim formu aracılığıyla iletilen mesajlarınıza ilişkin bilgi ve silme talepleriniz için destek@nobetcieczane.life adresine başvurabilirsiniz.</p>
        </section>`;
      }
      if (cleanPath === "/cerez-politikasi") {
        return `<section>
          <h2>Zorunlu Teknik Kayıtlar ve Reklam Çerezleri</h2>
          <p>Dil seçimi (TR, EN, DE, RU, AR), son konum önbelleği ve oturum güvenliği için tarayıcı depolama kayıtları kullanılır. Ayrıca Google AdSense hizmeti sıklık sınırı ve geçersiz tıklama koruması amacıyla çerezlerden yararlanabilir. Tarayıcı gizlilik ayarlarınızdan çerezleri dilediğiniz zaman silebilir veya engelleyebilirsiniz.</p>
        </section>`;
      }
      if (cleanPath === "/kullanim-kosullari") {
        return `<section>
          <h2>Tıbbi Sorumluluk Reddi ve Nöbet Listesi Teyit Uyarısı</h2>
          <p>Portalda yer alan ilaç fiyatları, etken madde özetleri, SGK katılım payı hesaplamaları, etkileşim uyarıları ve ilk yardım bilgileri yalnızca genel bilgilendirme amaçlıdır ve hekim muayenesinin veya eczacı danışmanlığının yerini almaz. Acil durumlarda 112 Acil Çağrı Merkezi'ni arayınız. Bölge Eczacı Odaları kaynaklı nöbet çizelgelerinde gün içi değişiklik ihtimaline karşı gece saatlerinde gitmeden önce telefonla teyit almanız önerilir.</p>
        </section>`;
      }
      if (cleanPath === "/hakkimizda") {
        return `<section>
          <h2>Misyonumuz ve 6197 Sayılı Kanun Kapsamında Doğrulama</h2>
          <p>Nöbetçi Eczanem (nobetcieczane.life), Türkiye genelindeki 81 il ve 973 ilçede güncel nöbetçi eczane listelerini Bölge Eczacı Odaları ve e-Devlet/TİTCK resmi kayıtlarıyla eş zamanlı sunan bağımsız bir sağlık bilgilendirme portalıdır.</p>
          <p>Her sabah saat 09:00 nöbet devri ile önbellekler temizlenerek yeni günün resmi nöbet çizelgeleri yayına alınır. Portal ayrıca TİTCK ruhsatlı ilaç rehberi, SGK katkı payı hesaplayıcısı, acil hastane bulucu ve turist ilaç muadilleri rehberini ücretsiz sunar. İletişim: destek@nobetcieczane.life</p>
        </section>`;
      }
      if (cleanPath === "/sss") {
        return buildEditorialSectionSsrHtml({ articleLimit: 6, faqLimit: PHARMACY_FAQ_ITEMS.length });
      }
      if (cleanPath === "/blog") {
        return buildEditorialSectionSsrHtml({ articleLimit: HEALTH_EDITORIAL_GUIDES.length, faqLimit: 4 });
      }
      return buildEditorialSectionSsrHtml({ articleLimit: 3, faqLimit: 4 });
    })();

    const bodyHtml = staticPage.noindex
      ? `<main><h1>${escapeHtml(staticPage.h1)}</h1><p>${escapeHtml(staticPage.lead)}</p></main>`
      : `<main>
          <header>${buildCoreNavHtml("tr")}</header>
          <h1>${escapeHtml(staticPage.h1)}</h1>
          <p>${escapeHtml(staticPage.lead)}</p>
          ${routeRichBody}
          ${buildCityLinksHtml(citiesData, "tr")}
          ${buildSsrFooterHtml()}
        </main>`;

    return {
      statusCode: 200,
      html: replaceMetaTags(rawHtml, {
        title: staticPage.title,
        description: staticPage.description,
        canonicalUrl,
        lang: "tr",
        robots: staticPage.noindex ? "noindex, nofollow" : undefined,
        hreflangs: {},
        jsonLdGraph: graph,
        bodyHtml,
      }),
    };
  }

  // 5. Genuine HTTP 404 Not Found
  const notFoundHtml = `<main>
    <header>${buildCoreNavHtml("tr")}</header>
    <h1>Sayfa Bulunamadı (404)</h1>
    <p>Aradığınız nöbetçi eczane sayfası bulunamadı. Ana sayfaya dönerek 81 il ve 973 ilçeden seçim yapabilirsiniz.</p>
    <p><a href="/">Ana Sayfaya Dön</a></p>
    ${buildCityLinksHtml(citiesData, "tr")}
  </main>`;

  return {
    statusCode: 404,
    html: replaceMetaTags(rawHtml, {
      title: "Sayfa Bulunamadı (404) | Nöbetçi Eczanem",
      description:
        "Aradığınız sayfa bulunamadı. Türkiye 81 il canlı nöbetçi eczane listesi için ana sayfaya dönün.",
      canonicalUrl: `${SITE_ORIGIN}/`,
      lang: "tr",
      robots: "noindex, nofollow",
      hreflangs: {},
      bodyHtml: notFoundHtml,
    }),
  };
}

export function generateDynamicSitemapXml(citiesData: CityRecord[]): string {
  const liveDutyDate = getDutyShiftDateIso();
  const staticDate = STATIC_REVISION_DATE;
  const entries: Array<{ loc: string; lastmod: string; changefreq: string; priority: string }> = [
    // Canonical Multilingual homepages (All 15 Tourist Languages)
    ...ALL_SEO_LANGS.map((l) => ({
      loc: `${SITE_ORIGIN}${LANG_HOME_PATHS[l]}`,
      lastmod: liveDutyDate,
      changefreq: "hourly",
      priority: l === "tr" ? "1.0" : "0.95",
    })),
    // Distinct high-intent EN & AR search landing pages (all duplicate verbatim aliases 301-redirect)
    ...CANONICAL_HIGH_INTENT_HOME_PATHS.map((p) => ({
      loc: `${SITE_ORIGIN}${p}`,
      lastmod: liveDutyDate,
      changefreq: "hourly",
      priority: "0.92",
    })),
    {
      loc: `${SITE_ORIGIN}/en/tylenol-in-turkey`,
      lastmod: staticDate,
      changefreq: "weekly",
      priority: "0.9",
    },
    // Multilingual Tourist Pharmacy & Medicine Equivalents Guides (15 Languages)
    ...ALL_SEO_LANGS.map((l) => ({
      loc: `${SITE_ORIGIN}${TOURIST_GUIDE_PATHS[l]}`,
      lastmod: staticDate,
      changefreq: "weekly",
      priority: "0.9",
    })),
    // Core Turkish health portal pages
    { loc: `${SITE_ORIGIN}/en-yakin-hastane`, lastmod: staticDate, changefreq: "weekly", priority: "0.9" },
    { loc: `${SITE_ORIGIN}/blog`, lastmod: staticDate, changefreq: "weekly", priority: "0.85" },
    { loc: `${SITE_ORIGIN}/saglik-araclari`, lastmod: staticDate, changefreq: "weekly", priority: "0.8" },
    { loc: `${SITE_ORIGIN}/sgk-katki-payi-hesaplayici`, lastmod: staticDate, changefreq: "monthly", priority: "0.8" },
    { loc: `${SITE_ORIGIN}/hava-kalitesi-polen`, lastmod: staticDate, changefreq: "monthly", priority: "0.7" },
    { loc: `${SITE_ORIGIN}/titck-ilac-geri-cekme`, lastmod: staticDate, changefreq: "monthly", priority: "0.75" },
    { loc: `${SITE_ORIGIN}/ilac-etkilesim`, lastmod: staticDate, changefreq: "monthly", priority: "0.75" },
    { loc: `${SITE_ORIGIN}/kan-bagisi`, lastmod: staticDate, changefreq: "monthly", priority: "0.75" },
    { loc: `${SITE_ORIGIN}/ilk-yardim`, lastmod: staticDate, changefreq: "monthly", priority: "0.75" },
    { loc: `${SITE_ORIGIN}/deprem`, lastmod: liveDutyDate, changefreq: "hourly", priority: "0.8" },
    { loc: `${SITE_ORIGIN}/veri-kaynaklari`, lastmod: staticDate, changefreq: "monthly", priority: "0.7" },
    { loc: `${SITE_ORIGIN}/hakkimizda`, lastmod: staticDate, changefreq: "monthly", priority: "0.7" },
    { loc: `${SITE_ORIGIN}/sss`, lastmod: staticDate, changefreq: "weekly", priority: "0.8" },
    { loc: `${SITE_ORIGIN}/gizlilik-politikasi`, lastmod: staticDate, changefreq: "monthly", priority: "0.5" },
    { loc: `${SITE_ORIGIN}/cerez-politikasi`, lastmod: staticDate, changefreq: "monthly", priority: "0.5" },
    { loc: `${SITE_ORIGIN}/kullanim-kosullari`, lastmod: staticDate, changefreq: "monthly", priority: "0.5" },
    { loc: `${SITE_ORIGIN}/reklam-ver`, lastmod: staticDate, changefreq: "monthly", priority: "0.5" },
    { loc: `${SITE_ORIGIN}/iletisim`, lastmod: staticDate, changefreq: "monthly", priority: "0.6" },
  ];

  // All 81 Turkish provinces + all 973 Turkish districts
  for (const c of citiesData) {
    const citySlug = toTurkishSlug(c.slug || c.name);
    entries.push({
      loc: `${SITE_ORIGIN}/${citySlug}-nobetci-eczane`,
      lastmod: liveDutyDate,
      changefreq: "hourly",
      priority: "0.95",
    });

    const districts = TURKEY_DISTRICTS[citySlug] || [];
    for (const d of districts) {
      const distSlug = toTurkishSlug(d);
      entries.push({
        loc: `${SITE_ORIGIN}/${citySlug}/${distSlug}-nobetci-eczane`,
        lastmod: liveDutyDate,
        changefreq: "hourly",
        priority: "0.85",
      });
    }
  }

  // Top 36 Tourist & Expat Provinces in all 14 foreign languages
  for (const citySlug of Object.keys(TOURIST_CITY_NAMES)) {
    for (const lang of FOREIGN_SEO_LANGS) {
      entries.push({
        loc: `${SITE_ORIGIN}${buildLocalizedAreaPath(lang, citySlug)}`,
        lastmod: liveDutyDate,
        changefreq: "hourly",
        priority: "0.92",
      });
    }
  }

  // Top 63 Tourist & Expat Districts in all 14 foreign languages
  for (const d of TOURIST_DISTRICTS) {
    for (const lang of FOREIGN_SEO_LANGS) {
      entries.push({
        loc: `${SITE_ORIGIN}${buildLocalizedAreaPath(lang, d.citySlug, d.districtSlug)}`,
        lastmod: liveDutyDate,
        changefreq: "hourly",
        priority: "0.88",
      });
    }
  }

  // 24 High-Intent Resorts, Neighborhoods & Airports in all 15 languages
  for (const lm of TOURIST_LANDMARKS) {
    for (const lang of ALL_SEO_LANGS) {
      entries.push({
        loc: `${SITE_ORIGIN}${buildLandmarkPath(lang, lm.slug)}`,
        lastmod: liveDutyDate,
        changefreq: "hourly",
        priority: "0.9",
      });
    }
  }

  const seenLocs = new Set<string>();
  const uniqueEntries = entries.filter((e) => {
    if (seenLocs.has(e.loc)) return false;
    seenLocs.add(e.loc);
    return true;
  });

  const urlsXml = uniqueEntries
    .map(
      (e) => `  <url>
    <loc>${e.loc}</loc>
    <lastmod>${e.lastmod}</lastmod>
    <changefreq>${e.changefreq}</changefreq>
    <priority>${e.priority}</priority>
  </url>`
    )
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urlsXml}
</urlset>`;
}

export interface IndexNowEngineResult {
  engine: string;
  ok: boolean;
  status: number;
  detail?: string;
}

export async function submitIndexNowUrls(urls: string[]): Promise<{
  ok: boolean;
  status: number;
  submitted: number;
  submittedUrls: number;
  engines: IndexNowEngineResult[];
  message: string;
}> {
  // Strictly deduplicate and ensure every URL matches SITE_ORIGIN so IndexNow never rejects with 403/422
  const validUrls = Array.from(
    new Set(
      urls
        .map((u) => String(u || "").trim())
        .filter((u) => u.startsWith(`${SITE_ORIGIN}/`) || u === SITE_ORIGIN)
    )
  ).slice(0, 10000);

  const payload = {
    host: "nobetcieczane.life",
    key: INDEXNOW_KEY,
    keyLocation: `${SITE_ORIGIN}/${INDEXNOW_KEY}.txt`,
    urlList: validUrls,
  };

  const targets = [
    { name: "IndexNow Global", url: "https://api.indexnow.org/indexnow" },
    { name: "Bing", url: "https://www.bing.com/indexnow" },
    { name: "Yandex", url: "https://yandex.com/indexnow" },
  ];

  const engines: IndexNowEngineResult[] = await Promise.all(
    targets.map(async (target) => {
      try {
        const res = await fetch(target.url, {
          method: "POST",
          headers: {
            "Content-Type": "application/json; charset=utf-8",
            "User-Agent": "NobetciEczaneLife/1.0 (+https://nobetcieczane.life)",
          },
          body: JSON.stringify(payload),
          signal: AbortSignal.timeout(10000),
        });
        const text = await res.text().catch(() => "");
        return {
          engine: target.name,
          ok: res.status === 200 || res.status === 202,
          status: res.status,
          detail: text ? text.slice(0, 180) : undefined,
        };
      } catch (err: any) {
        return {
          engine: target.name,
          ok: false,
          status: 0,
          detail: err?.message || "Bağlantı hatası",
        };
      }
    })
  );

  const anyOk = engines.some((e) => e.ok);
  const primaryStatus = engines.find((e) => e.ok)?.status ?? engines[0]?.status ?? 500;
  const okCount = engines.filter((e) => e.ok).length;

  const message = anyOk
    ? `${validUrls.length} URL başarıyla ${okCount}/${engines.length} arama motoruna (Bing, Yandex, IndexNow) iletildi.`
    : `IndexNow doğrulaması reddedildi (HTTP ${primaryStatus}). ${SITE_ORIGIN}/${INDEXNOW_KEY}.txt dosyasının canlı sunucuda yayınlandığından emin olun.`;

  return {
    ok: anyOk,
    status: primaryStatus,
    submitted: validUrls.length,
    submittedUrls: validUrls.length,
    engines,
    message,
  };
}
