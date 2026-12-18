import { TURKEY_DISTRICTS, toTurkishSlug } from "../../shared/turkeyDistricts.js";
import {
  ALL_SEO_LANGS,
  FOREIGN_SEO_LANGS,
  HIGH_INTENT_HOME_PATHS,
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
  getLocalizedCityName,
  getLocalizedDistrictName,
  isHighIntentHomePath,
  isRtlLang,
  isSeoLang,
  isTouristGuidePath,
  parseLocalizedAreaPath,
  type SeoLang,
} from "../../shared/internationalSeo.js";
import { getOfficialChamberPharmacies } from "./officialChambersApi.js";
import { getEczaneAdresiDutyPharmacies } from "./eczaneAdresiApi.js";
import { buildAdSenseSsrHeadMarkup } from "./adminService.js";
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
    title: "En Yakın 7/24 Acil Hastane ve ASM Bul | Nöbetçi Eczanem",
    description:
      "Türkiye genelinde konumunuza en yakın devlet hastaneleri, şehir hastaneleri, 7/24 acil servisler ve Aile Sağlığı Merkezlerini (ASM) canlı haritada bulun.",
    h1: "En Yakın 7/24 Acil Hastane, Devlet Hastanesi ve Sağlık Ocağı (ASM)",
    lead: "GPS konumunuz veya il/ilçe seçiminize göre size en yakın acil servisleri, kamu hastanelerini ve Aile Sağlığı Merkezlerini mesafe sırasıyla görüntüleyin.",
    breadcrumbName: "En Yakın Hastane ve Acil Servis",
  },
  "/saglik-araclari": {
    title: "SGK Katkı Payı, İlaç Etkileşim & Sağlık Araçları | Nöbetçi Eczanem",
    description:
      "SGK reçete katkı payı hesaplayıcı, ilaç etkileşim kontrolü, hava kalitesi ve polen endeksi, Kızılay kan bağışı noktaları ve 7/24 acil ilk yardım rehberi.",
    h1: "Ücretsiz Online Sağlık Araçları ve Hesaplayıcılar",
    lead: "SGK ilaç katılım payı, ilaç-ilaç etkileşim kontrolü, TİTCK geri çekme duyuruları, hava kalitesi ve ilk yardım rehberine tek noktadan erişin.",
    breadcrumbName: "Sağlık Araçları",
  },
  "/sgk-katki-payi-hesaplayici": {
    title: "SGK İlaç Katkı Payı ve Muayene Ücreti Hesaplayıcı 2026",
    description:
      "Çalışan (%20) ve emekli (%10) SGK reçete ilaç katılım payı, muayene ücreti ve eczane ödenecek tutarını saniyeler içinde hesaplayın.",
    h1: "SGK İlaç Katkı Payı ve Reçete Ücreti Hesaplayıcı",
    lead: "Emekli ve çalışan hastalar için devlet, eğitim araştırma ve özel hastane muayene katılım payları ile ilaç katkı payını hesaplayın.",
    breadcrumbName: "SGK Katkı Payı Hesaplayıcı",
  },
  "/hava-kalitesi-polen": {
    title: "Canlı Hava Kalitesi (AQI) ve Polen Endeksi | Nöbetçi Eczanem",
    description:
      "Türkiye 81 il için anlık hava kalitesi indeksi (AQI), PM2.5, PM10 değerleri ve alerji/polen yoğunluğu tahminleri.",
    h1: "Canlı Hava Kalitesi (AQI) ve Polen Yoğunluğu Takibi",
    lead: "Astım ve alerji hastaları için güncel hava kalitesi, partikül değerleri ve polen uyarılarını anlık takip edin.",
    breadcrumbName: "Hava Kalitesi ve Polen",
  },
  "/titck-ilac-geri-cekme": {
    title: "TİTCK İlaç Geri Çekme Duyuruları | Nöbetçi Eczanem",
    description:
      "Sağlık Bakanlığı TİTCK tarafından yayımlanan güncel ilaç geri çekme, parti blokajı ve güvenli kullanım duyurularını takip edin.",
    h1: "TİTCK Güncel İlaç Geri Çekme ve Güvenlik Duyuruları",
    lead: "Türkiye İlaç ve Tıbbi Cihaz Kurumu (TİTCK) resmi geri çekme ve ürün güvenliği bildirimlerini inceleyin.",
    breadcrumbName: "TİTCK İlaç Geri Çekme",
  },
  "/ilac-etkilesim": {
    title: "İlaç Etkileşim Kontrol Aracı | Nöbetçi Eczanem",
    description:
      "Birlikte kullandığınız ilaçların olası etkileşim risklerini, dikkat edilmesi gereken etken madde uyarılarını hızlıca kontrol edin.",
    h1: "İlaç-İlaç Etkileşim Kontrol ve Güvenlik Rehberi",
    lead: "Kullandığınız ilaçların etken maddeleri arasındaki olası etkileşimleri inceleyin ve eczacınıza danışmadan ilaç değişikliği yapmayın.",
    breadcrumbName: "İlaç Etkileşim Kontrolü",
  },
  "/kan-bagisi": {
    title: "En Yakın Kızılay Kan Bağışı Noktaları | Nöbetçi Eczanem",
    description:
      "Türkiye genelinde en yakın Kızılay kan bağışı merkezleri, çalışma saatleri ve kan bağışı şartları hakkında güncel bilgiler.",
    h1: "Kızılay Kan Bağışı Merkezleri ve Bağış Rehberi",
    lead: "Size en yakın kan bağışı noktalarını, kan grubu uyumluluğunu ve bağış öncesi dikkat edilmesi gereken kuralları öğrenin.",
    breadcrumbName: "Kan Bağışı Noktaları",
  },
  "/ilk-yardim": {
    title: "Acil İlk Yardım Rehberi (112) | Nöbetçi Eczanem",
    description:
      "Zehirlenme, yanık, boğulma, kalp krizi, kırık ve kanama durumlarında 112 Acil gelene kadar uygulanması gereken hayat kurtarıcı ilk yardım adımları.",
    h1: "7/24 Acil İlk Yardım ve Müdahale Rehberi",
    lead: "Acil durumlarda 112'yi aradıktan sonra doğru ve güvenli ilk yardım adımlarını adım adım inceleyin.",
    breadcrumbName: "Acil İlk Yardım Rehberi",
  },
  "/blog": {
    title: "2026 Güncel İlaç Fiyatları ve Sağlık Rehberi | Nöbetçi Eczanem",
    description:
      "2026 güncel TİTCK ilaç fiyatları, reçete türleri, etken madde rehberi, SGK geri ödeme bilgileri ve uzman sağlık yazıları.",
    h1: "2026 Güncel İlaç Fiyatları, Etken Maddeler ve Sağlık Blogu",
    lead: "Sık aranan ilaçların güncel perakende satış fiyatlarını, reçete kategorilerini ve güvenli kullanım rehberlerini inceleyin.",
    breadcrumbName: "İlaç Fiyatları ve Rehber",
  },
  "/deprem": {
    title: "Son Depremler Canlı Takip (AFAD & Kandilli) | Nöbetçi Eczanem",
    description:
      "Türkiye ve yakın çevresindeki son depremler canlı listesi. AFAD ve Kandilli Rasathanesi anlık büyüklük, derinlik ve acil toplanma bilgileri.",
    h1: "Türkiye Son Depremler Canlı Takip Haritası",
    lead: "AFAD ve Kandilli kaynaklı anlık deprem verilerini, büyüklük ve konum bilgilerini canlı takip edin.",
    breadcrumbName: "Son Depremler",
  },
  "/deprem-takibi": {
    title: "Son Depremler Canlı Takip (AFAD & Kandilli) | Nöbetçi Eczanem",
    description:
      "Türkiye ve yakın çevresindeki son depremler canlı listesi. AFAD ve Kandilli Rasathanesi anlık büyüklük, derinlik ve acil toplanma bilgileri.",
    h1: "Türkiye Son Depremler Canlı Takip Haritası",
    lead: "AFAD ve Kandilli kaynaklı anlık deprem verilerini canlı harita üzerinde takip edin.",
    breadcrumbName: "Deprem Takibi",
  },
  "/veri-kaynaklari": {
    title: "Resmi Veri Kaynakları ve Güncelleme Politikası | Nöbetçi Eczanem",
    description:
      "Nöbetçi Eczanem verilerinin bölge eczacı odaları, e-Devlet ve TİTCK resmi kaynaklarından nasıl doğrulandığı ve güncellendiği hakkında bilgi.",
    h1: "Resmi Veri Kaynakları ve Doğrulama Politikası",
    lead: "Tüm nöbetçi eczane listeleri ilgili ilin resmi Eczacı Odası ve e-Devlet / TİTCK kayıtlarıyla günlük olarak senkronize edilir.",
    breadcrumbName: "Veri Kaynakları",
  },
  "/reklam-ver": {
    title: "Reklam ve İş Birliği | Nöbetçi Eczanem",
    description:
      "Türkiye genelinde 81 ilden acil sağlık ve nöbetçi eczane arayan kullanıcılara ulaşmak için Nöbetçi Eczanem reklam ve iş birliği seçenekleri.",
    h1: "Nöbetçi Eczanem Reklam ve İş Birliği",
    lead: "Sağlık sektörü markaları ve yerel işletmeler için yüksek görünürlüklü reklam alanları hakkında bilgi alın.",
    breadcrumbName: "Reklam Ver",
  },
  "/iletisim": {
    title: "İletişim ve Geri Bildirim | Nöbetçi Eczanem",
    description:
      "Nöbetçi Eczanem ekibiyle iletişime geçin. Eczane bilgisi düzeltme, öneri, teknik destek ve iş birliği taleplerinizi iletin.",
    h1: "İletişim – Nöbetçi Eczanem",
    lead: "Eczane adres/telefon güncellemesi, teknik geri bildirim veya iş birliği talepleriniz için bize yazın.",
    breadcrumbName: "İletişim",
  },
  "/hakkimizda": {
    title: "Hakkımızda ve Editoryal İlkeler | Nöbetçi Eczanem",
    description:
      "Nöbetçi Eczanem portalının misyonu, 6197 sayılı Kanun ve Bölge Eczacı Odaları üzerinden veri doğrulama süreci, editoryal ilkeler ve kurumsal iletişim.",
    h1: "Nöbetçi Eczanem Hakkında – Misyonumuz ve Editoryal İlkelerimiz",
    lead: "Türkiye geneli 81 il ve 973 ilçedeki resmi nöbetçi eczane listelerini, acil hastaneleri ve TİTCK ilaç rehberini ücretsiz ve doğrulanmış biçimde sunuyoruz.",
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
      "Nöbetçi eczane çalışma saatleri, gece ek ücret kuralları, SGK e-Reçete geçerliliği, reçetesiz antibiyotik yasağı ve acil tıbbi başvuru rehberi.",
    h1: "Sıkça Sorulan Sorulanlar ve Nöbetçi Eczane Rehberi",
    lead: "19:00–09:00 nöbet saatleri, pazar nöbeti, SGK katılım payı ve turist ilaç muadilleri hakkında en çok sorulan soruların yanıtları.",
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
    return new Date().toISOString().split("T")[0];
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
    en: "24/7 Pharmacies on Duty by City in Turkey",
    de: "24h Notdienst-Apotheken nach Städten in der Türkei",
    ru: "Дежурные аптеки по городам Турции (24/7)",
    ar: "صيدليات مناوبة حسب المدن في تركيا (24 ساعة)",
    fr: "Pharmacies de garde 24h/24 par ville en Turquie",
    fa: "داروخانه‌های شبانه‌روزی ترکیه بر اساس شهر (۲۴ ساعته)",
    nl: "24/7 Dienstapotheken per stad in Turkije",
    pl: "Apteki dyżurne w Turcji według miast (24/7)",
    uk: "Чергові аптеки по містах Туреччини (24/7)",
    ro: "Farmacii de gardă după orașe în Turcia (24/7)",
    it: "Farmacie di turno per città in Turchia (24h)",
    es: "Farmacias de guardia por ciudad en Turquía (24h)",
    zh: "土耳其各城市24小时值班药店",
    ka: "თურქეთის მორიგე აფთიაქები ქალაქების მიხედვით (24/7)",
  };
  const labelSuffix: Record<SeoLang, string> = {
    tr: "Nöbetçi Eczane",
    en: "Pharmacy on Duty",
    de: "Notdienst-Apotheke",
    ru: "Дежурная аптека",
    ar: "صيدلية مناوبة",
    fr: "Pharmacie de garde",
    fa: "داروخانه شبانه‌روزی",
    nl: "Dienstapotheek",
    pl: "Apteka dyżurna",
    uk: "Чергова аптека",
    ro: "Farmacie de gardă",
    it: "Farmacia di turno",
    es: "Farmacia de guardia",
    zh: "24小时值班药店",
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
    fa: "داروخانه شبانه‌روزی",
    nl: "Dienstapotheek",
    pl: "Apteka dyżurna",
    uk: "Чергова аптека",
    ro: "Farmacie de gardă",
    it: "Farmacia di turno",
    es: "Farmacia de guardia",
    zh: "24小时值班药店",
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
    en: "Turkey Pharmacy & Medicine Equivalents Guide",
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
  const langLinks = ALL_SEO_LANGS.map(
    (l) => `<a href="${LANG_HOME_PATHS[l]}">${l.toUpperCase()}</a>`
  ).join("\n    ");
  return `<nav aria-label="Main Navigation">
    <a href="${LANG_HOME_PATHS[lang]}">Nöbetçi Eczaneler</a>
    <a href="/en-yakin-hastane">En Yakın Hastane</a>
    <a href="/blog">İlaç Fiyatları ve Sağlık Rehberi</a>
    <a href="/saglik-araclari">Sağlık Araçları</a>
    <a href="${guideHref}">${escapeHtml(guideLabel[lang])}</a>
    <a href="/sss">SSS</a>
    <a href="/hakkimizda">Hakkımızda</a>
    ${langLinks}
  </nav>`;
}

function buildSsrFooterHtml(): string {
  return `<footer>
    <nav aria-label="Kurumsal ve Yasal Bağlantılar">
      <a href="/hakkimizda">Hakkımızda</a>
      <a href="/gizlilik-politikasi">Gizlilik Politikası</a>
      <a href="/cerez-politikasi">Çerez Politikası</a>
      <a href="/kullanim-kosullari">Kullanım Koşulları &amp; Tıbbi Sorumluluk Reddi</a>
      <a href="/sss">Sıkça Sorulan Sorular</a>
      <a href="/veri-kaynaklari">Veri Kaynakları</a>
      <a href="/iletisim">İletişim</a>
    </nav>
    <p>© 2026 Nöbetçi Eczanem · 6197 Sayılı Kanun ve TEB Esaslarına Uygun Bilgilendirme · destek@nobetcieczane.life</p>
  </footer>`;
}

function buildEditorialSectionSsrHtml(opts: {
  cityName?: string;
  districtName?: string | null;
  articleLimit?: number;
  faqLimit?: number;
}): string {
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
      const telHref = p.phone ? `tel:${p.phone.replace(/[^0-9+]/g, "")}` : "";
      const mapHref =
        p.lat && p.lng
          ? `https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lng}`
          : `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${p.name} ${p.address} ${p.district} ${p.city}`)}`;
      return `<article>
        <h3>${escapeHtml(p.name)}</h3>
        <p>${escapeHtml(p.district ? `${p.district}, ${p.city}` : p.city)} — ${escapeHtml(p.address)}</p>
        ${p.landmark ? `<p>${escapeHtml(p.landmark)}</p>` : ""}
        ${p.phone ? `<p><a href="${escapeHtml(telHref)}">${escapeHtml(p.phone)}</a></p>` : ""}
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

  // Sync 15-way hreflang links cleanly
  const hl: HreflangCluster = opts.hreflangs || buildDefaultHomeHreflangs();
  const hreflangMarkup = buildHreflangClusterHtml(hl);
  if (/<!--\s*SSR_HREFLANG_START\s*-->/.test(out)) {
    out = out.replace(
      /<!--\s*SSR_HREFLANG_START\s*-->[\s\S]*?<!--\s*SSR_HREFLANG_END\s*-->/,
      `<!-- SSR_HREFLANG_START -->\n    ${hreflangMarkup}\n    <!-- SSR_HREFLANG_END -->`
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

  // Inject live Google AdSense verification meta + script + safe verification meta tags on indexable content pages only
  if (!opts.robots?.includes("noindex")) {
    const adsenseHead = buildAdSenseSsrHeadMarkup();
    if (adsenseHead) {
      out = out.replace(/<\/head>/i, `    ${adsenseHead}\n  </head>`);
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
          ? `${localDistrict} Pharmacy Open Now – ${localCity} 24 Hour Pharmacy`
          : `${localCity} Pharmacy Open Now – 24 Hour Turkey Pharmacies`,
        description: `Official verified 24 hour pharmacy open now (Nöbetçi Eczane) in ${areaLabel}${countStr} for ${todayLabel}. Live Turkey pharmacies map, phone numbers & instant Google Maps directions.`,
        h1: `${areaLabel} – 24 Hour Pharmacy Open Now (Nöbetçi Eczane) · ${todayLabel}`,
        faqQ1: `Which 24 hour pharmacy is open now (Nöbetçi Eczane) in ${areaLabel}?`,
        faqA1: `Verified on-duty Turkey pharmacies in ${areaLabel} stay open all night from 19:00 until 09:00 the next morning, and 24 hours on Sundays and public holidays.`,
        faqQ2: `Can tourists buy medicine at a 24 hour pharmacy in ${areaLabel}?`,
        faqA2: `Yes, tourists can buy over-the-counter medicines (painkillers, cold, allergy, sunburn) directly at any open pharmacy in ${areaLabel}. Antibiotics strictly require a Turkish doctor's prescription.`,
      };
    case "de":
      return {
        title: localDistrict
          ? `Notdienst-Apotheke ${localDistrict} – ${localCity} 24h Offen`
          : `Notdienst-Apotheke ${localCity} – Heute 24h Geöffnet`,
        description: `Aktuelle 24h Notdienst-Apotheken (Nöbetçi Eczane) in ${areaLabel}${countStr} am ${todayLabel}. Interaktive Karte, Telefonnummern & Google Maps Route.`,
        h1: `${areaLabel} – 24h Notdienst-Apotheken (Nöbetçi Eczane) · ${todayLabel}`,
        faqQ1: `Wie lange sind Notdienst-Apotheken in ${areaLabel} geöffnet?`,
        faqA1: `Notdienst-Apotheken (Nöbetçi Eczane) in ${areaLabel} sind durchgehend von 19:00 Uhr bis 09:00 Uhr am nächsten Morgen sowie sonn- und feiertags 24 Stunden geöffnet.`,
        faqQ2: `Welche Medikamente bekommen Urlauber in Apotheken in ${areaLabel}?`,
        faqA2: `Schmerzmittel, Erkältungs-, Magen- und Allergiemittel sind rezeptfrei erhältlich. Antibiotika erfordern in der Türkei zwingend ein türkisches Arztrezept.`,
      };
    case "ru":
      return {
        title: localDistrict
          ? `Дежурная аптека ${localDistrict} (${localCity}) – 24/7 Сегодня`
          : `Дежурные аптеки ${localCity} – Открытые 24/7 Сегодня`,
        description: `Актуальные круглосуточные дежурные аптеки (Nöbetçi Eczane) в ${areaLabel}${countStr} на ${todayLabel}. Карта, адреса, телефоны и маршрут Google Maps.`,
        h1: `${areaLabel} – Дежурные круглосуточные аптеки (Nöbetçi Eczane) · ${todayLabel}`,
        faqQ1: `До скольки работают дежурные аптеки в ${areaLabel}?`,
        faqA1: `Дежурные аптеки (Nöbetçi Eczane) в ${areaLabel} работают без перерыва всю ночь с 19:00 до 09:00 утра, а по воскресеньям и праздникам — круглосуточно 24/7.`,
        faqQ2: `Можно ли туристам купить лекарства в аптеке в ${areaLabel}?`,
        faqA2: `Да, безрецептурные препараты (обезболивающие, от простуды, аллергии и желудка) продаются свободно. Антибиотики в Турции отпускаются строго по рецепту врача.`,
      };
    case "ar":
      return {
        title: arDistrictHybrid
          ? `${localCity} ${arDistrictHybrid} صيدلية مناوبة – صيدليات تركيا اون لاين 24 ساعة`
          : `${localCity} صيدلية مناوبة – صيدليات تركيا اون لاين مفتوحة الآن`,
        description: `صيدليات تركيا اون لاين: قائمة الصيدليات المناوبة المفتوحة الآن 24 ساعة في ${arDistrictHybrid ? `${localCity} ${arDistrictHybrid}` : localCity}${countStr} بتاريخ ${todayLabel}. خريطة مباشرة، أرقام الهاتف واتجاهات خرائط جوجل.`,
        h1: `${arDistrictHybrid ? `${localCity} ${arDistrictHybrid}` : localCity} صيدلية مناوبة مفتوحة الآن 24 ساعة – ${todayLabel}`,
        faqQ1: `ما هي ساعات عمل صيدلية مناوبة في ${arDistrictHybrid ? `${localCity} ${arDistrictHybrid}` : localCity}؟`,
        faqA1: `تعمل الصيدليات المناوبة (Nöbetçi Eczane) في ${arDistrictHybrid ? `${localCity} ${arDistrictHybrid}` : localCity} طوال الليل من 19:00 مساءً حتى 09:00 صباحاً، وتعمل 24 ساعة أيام الأحد والعطلات الرسمية عبر دليل صيدليات تركيا اون لاين.`,
        faqQ2: `كيف أجد أقرب صيدلية مناوبة في ${arDistrictHybrid ? `${localCity} ${arDistrictHybrid}` : localCity}؟`,
        faqA2: `يمكنك عبر موقع صيدليات تركيا اون لاين (Nöbetçi Eczanem) رؤية أقرب صيدلية مفتوحة الآن على الخريطة مع رقم الهاتف والاتجاهات المباشرة في خرائط جوجل.`,
      };
    case "fr":
      return {
        title: localDistrict
          ? `Pharmacie de Garde ${localDistrict} – ${localCity} Ouverte 24h/24`
          : `Pharmacie de Garde ${localCity} – Ouverte 24h/24 Aujourd'hui`,
        description: `Liste officielle des pharmacies de garde (Nöbetçi Eczane) ouvertes 24h/24 à ${areaLabel}${countStr} le ${todayLabel}. Carte GPS, numéros et itinéraire Google Maps.`,
        h1: `${areaLabel} – Pharmacie de Garde Ouverte 24h/24 · ${todayLabel}`,
        faqQ1: `Quels sont les horaires d'une pharmacie de garde à ${areaLabel} ?`,
        faqA1: `En Turquie, les pharmacies de garde (Nöbetçi Eczane) à ${areaLabel} sont ouvertes sans interruption de 19h00 à 09h00 et 24h/24 le dimanche et jours fériés.`,
        faqQ2: `Les touristes peuvent-ils acheter des médicaments sans ordonnance à ${areaLabel} ?`,
        faqA2: `Oui, les antalgiques (Parol/Doliprane, Ibuprofène), sirops et crèmes solaires sont en vente libre. Les antibiotiques exigent obligatoirement une ordonnance d'un médecin turc.`,
      };
    case "fa":
      return {
        title: localDistrict
          ? `داروخانه شبانه‌روزی ${localDistrict} (${localCity}) – باز ۲۴ ساعته`
          : `داروخانه شبانه‌روزی ${localCity} – لیست رسمی ۲۴ ساعته امروز`,
        description: `لیست رسمی داروخانه‌های شبانه‌روزی باز اکنون (Nöbetçi Eczane) در ${areaLabel}${countStr} در تاریخ ${todayLabel}. نقشه GPS زنده، شماره تماس و مسیریابی گوگل.`,
        h1: `${areaLabel} – داروخانه شبانه‌روزی باز ۲۴ ساعته (Nöbetçi Eczane) · ${todayLabel}`,
        faqQ1: `ساعات کاری داروخانه‌های شبانه‌روزی در ${areaLabel} چگونه است؟`,
        faqA1: `داروخانه‌های کشیک ترکیه در ${areaLabel} همه‌روزه از ساعت ۱۹:۰۰ تا ۰۹:۰۰ صبح روز بعد و در روزهای یکشنبه و تعطیلات رسمی به‌صورت ۲۴ ساعته باز هستند.`,
        faqQ2: `آیا گردشگران در ${areaLabel} می‌توانند بدون نسخه دارو بخرند؟`,
        faqA2: `بله، مسکن‌ها (Parol، ژلوفن)، داروهای سرماخوردگی و حساسیت بدون نسخه عرضه می‌شوند، اما آنتی‌بیوتیک‌ها فقط با نسخه پزشک در ترکیه تحویل داده می‌شوند.`,
      };
    case "nl":
      return {
        title: localDistrict
          ? `Dienstapotheek ${localDistrict} – ${localCity} 24/7 Open`
          : `Dienstapotheek ${localCity} – Vandaag 24 Uur Geopend`,
        description: `Officiële 24-uurs dienstapotheken (Nöbetçi Eczane) in ${areaLabel}${countStr} op ${todayLabel}. Live kaart, telefoonnummers en directe Google Maps route.`,
        h1: `${areaLabel} – 24-Uurs Dienstapotheek (Nöbetçi Eczane) · ${todayLabel}`,
        faqQ1: `Hoe laat is de dienstapotheek in ${areaLabel} geopend?`,
        faqA1: `Dienstapotheken in ${areaLabel} zijn geopend van 19:00 tot 09:00 de volgende ochtend en 24 uur per dag op zon- en feestdagen.`,
        faqQ2: `Kunnen toeristen medicijnen zonder recept kopen in ${areaLabel}?`,
        faqA2: `Ja, paracetamol (Parol), ibuprofen en allergie- of maagmiddelen zijn vrij verkrijgbaar. Antibiotica vereisen altijd een Turks recept.`,
      };
    case "pl":
      return {
        title: localDistrict
          ? `Apteka Dyżurna ${localDistrict} – ${localCity} Otwarta 24/7`
          : `Apteka Dyżurna ${localCity} – Otwarte Całodobowe Dziś`,
        description: `Oficjalna lista otwartych aptek dyżurnych 24/7 (Nöbetçi Eczane) w ${areaLabel}${countStr} na ${todayLabel}. Mapa na żywo, telefony i trasa Google Maps.`,
        h1: `${areaLabel} – Apteka Dyżurna Całodobowa (Nöbetçi Eczane) · ${todayLabel}`,
        faqQ1: `W jakich godzinach działają apteki dyżurne w ${areaLabel}?`,
        faqA1: `Apteki dyżurne (Nöbetçi Eczane) w ${areaLabel} są czynne bez przerwy od 19:00 do 09:00 rano oraz całodobowo w niedziele i święta.`,
        faqQ2: `Czy turyści mogą kupić leki bez recepty w ${areaLabel}?`,
        faqA2: `Tak, leki przeciwbólowe (Parol, Nurofen), na przeziębienie i alergię są dostępne bez recepty. Antybiotyki wymagają recepty tureckiego lekarza.`,
      };
    case "uk":
      return {
        title: localDistrict
          ? `Чергова аптека ${localDistrict} (${localCity}) – Відкрита 24/7`
          : `Чергова аптека ${localCity} – Цілодобові аптеки сьогодні`,
        description: `Актуальні цілодобові чергові аптеки (Nöbetçi Eczane) у ${areaLabel}${countStr} на ${todayLabel}. Жива карта, телефони та маршрут Google Maps.`,
        h1: `${areaLabel} – Цілодобова чергова аптека (Nöbetçi Eczane) · ${todayLabel}`,
        faqQ1: `Як працюють чергові аптеки у ${areaLabel}?`,
        faqA1: `Чергові аптеки в ${areaLabel} відкриті всю ніч з 19:00 до 09:00 ранку, а у неділю та свята працюють цілодобово 24/7.`,
        faqQ2: `Які ліки туристи можуть купити без рецепта у ${areaLabel}?`,
        faqA2: `Знеболювальні (Parol, Nurofen), препарати від застуди, алергії та шлунка продаються вільно. Антибіотики в Туреччині відпускаються лише за рецептом лікаря.`,
      };
    case "ro":
      return {
        title: localDistrict
          ? `Farmacie de Gardă ${localDistrict} – ${localCity} Non-Stop 24/7`
          : `Farmacie de Gardă ${localCity} – Farmacii Deschise Azi 24h`,
        description: `Lista oficială a farmaciilor de gardă non-stop (Nöbetçi Eczane) din ${areaLabel}${countStr} pentru ${todayLabel}. Hartă live, telefoane și rute Google Maps.`,
        h1: `${areaLabel} – Farmacie de Gardă Non-Stop (Nöbetçi Eczane) · ${todayLabel}`,
        faqQ1: `Care este programul farmaciilor de gardă în ${areaLabel}?`,
        faqA1: `Farmaciile de gardă din ${areaLabel} sunt deschise non-stop între 19:00 și 09:00 dimineața și 24/24 duminica și în sărbătorile legale.`,
        faqQ2: `Pot cumpăra turiștii medicamente fără rețetă în ${areaLabel}?`,
        faqA2: `Da, analgezicele (Parol, Nurofen), medicamentele de răceală și alergii sunt la liber. Antibioticele necesită rețetă de la un medic din Turcia.`,
      };
    case "it":
      return {
        title: localDistrict
          ? `Farmacia di Turno ${localDistrict} – ${localCity} Aperta 24 Ore`
          : `Farmacia di Turno ${localCity} – Aperte Oggi 24h`,
        description: `Elenco ufficiale delle farmacie di turno aperte 24 ore su 24 (Nöbetçi Eczane) a ${areaLabel}${countStr} il ${todayLabel}. Mappa GPS, telefono e indicazioni.`,
        h1: `${areaLabel} – Farmacia di Turno Aperta 24h (Nöbetçi Eczane) · ${todayLabel}`,
        faqQ1: `Quali sono gli orari delle farmacie di turno a ${areaLabel}?`,
        faqA1: `Le farmacie di turno a ${areaLabel} restano aperte tutta la notte dalle 19:00 alle 09:00 e 24 ore su 24 la domenica e nei giorni festivi.`,
        faqQ2: `I turisti possono acquistare farmaci senza ricetta a ${areaLabel}?`,
        faqA2: `Sì, antidolorifici (Parol/Tachipirina, Brufen), antinfiammatori e antistaminici sono da banco. Gli antibiotici richiedono sempre ricetta medica turca.`,
      };
    case "es":
      return {
        title: localDistrict
          ? `Farmacia de Guardia ${localDistrict} – ${localCity} 24 Horas`
          : `Farmacia de Guardia ${localCity} – Abiertas Hoy 24h`,
        description: `Lista oficial de farmacias de guardia abiertas 24 horas (Nöbetçi Eczane) en ${areaLabel}${countStr} para ${todayLabel}. Mapa en vivo, teléfonos y rutas.`,
        h1: `${areaLabel} – Farmacia de Guardia 24 Horas (Nöbetçi Eczane) · ${todayLabel}`,
        faqQ1: `¿Qué horario tienen las farmacias de guardia en ${areaLabel}?`,
        faqA1: `Las farmacias de guardia en ${areaLabel} atienden de forma continua de 19:00 a 09:00 y las 24 horas los domingos y festivos oficiales.`,
        faqQ2: `¿Pueden los turistas comprar medicamentos sin receta en ${areaLabel}?`,
        faqA2: `Sí, analgésicos (Parol, Ibuprofeno), antigripales y antialérgicos son de venta libre. Los antibióticos requieren receta médica emitida en Turquía.`,
      };
    case "zh":
      return {
        title: localDistrict
          ? `${localDistrict} 24小时值班药店 – ${localCity} 正在营业药店`
          : `${localCity} 24小时值班药店 – 今日营业药房地图`,
        description: `${todayLabel} ${areaLabel} 官方实时24小时值班药店（Nöbetçi Eczane）名单${countStr}。提供地图位置、电话与一键谷歌地图导航。`,
        h1: `${areaLabel} 24小时值班药店 (Nöbetçi Eczane) · ${todayLabel}`,
        faqQ1: `${areaLabel} 的24小时值班药店几点营业？`,
        faqA1: `${areaLabel} 的值班药店在工作日从晚上19:00连续营业至次日09:00，周日及法定节假日全天24小时营业。`,
        faqQ2: `游客在 ${areaLabel} 药店能买到哪些常用药？`,
        faqA2: `退烧止痛药（Parol 扑热息痛、布洛芬）、感冒药和抗过敏药无需处方；抗生素在土耳其必须凭当地医生处方购买。`,
      };
    case "ka":
      return {
        title: localDistrict
          ? `მორიგე აფთიაქი ${localDistrict} – ${localCity} 24 საათიანი`
          : `მორიგე აფთიაქი ${localCity} – დღეს ღია 24/7 აფთიაქები`,
        description: `${todayLabel} ${areaLabel} ოფიციალური 24-საათიანი მორიგე აფთიაქების სია${countStr}. ცოცხალი რუკა, ტელეფონის ნომრები და Google Maps მარშრუტი.`,
        h1: `${areaLabel} – 24 საათიანი მორიგე აფთიაქი (Nöbetçi Eczane) · ${todayLabel}`,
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
          : `${localCity} Nöbetçi Eczane – Bugün 7/24 Açık Eczaneler`,
        description: `${todayLabel} ${areaLabel} nöbetçi eczane resmi listesi${countStr}. En yakın nöbetçi eczane adres tarifi, telefon numarası ve tek tıkla Google Haritalar yol tarifi.`,
        h1: `${areaLabel} Nöbetçi Eczane Listesi – ${todayLabel} Bugün Açık Eczaneler`,
        faqQ1: `${areaLabel} nöbetçi eczaneleri saat kaça kadar açık?`,
        faqA1: `${areaLabel} nöbetçi eczaneleri akşam mesai bitiminden (19:00) ertesi sabah saat 09:00'a kadar kesintisiz açıktır. Pazar ve resmi tatillerde 24 saat hizmet verir.`,
        faqQ2: `${areaLabel} en yakın nöbetçi eczaneye nasıl gidilir?`,
        faqA2: `Sayfadaki canlı harita ve eczane kartlarındaki 'Yol Tarifi' butonuna tıklayarak ${areaLabel} nöbetçi eczanelerine Google Haritalar üzerinden anında ulaşabilirsiniz.`,
      };
  }
}

export async function renderSeoHtml(params: {
  rawHtml: string;
  pathname: string;
  queryLang?: string;
  citiesData: CityRecord[];
}): Promise<{ html: string; statusCode: number }> {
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
    const todayIso = new Date().toISOString().split("T")[0];
    const ssrHomePharmacies = await fetchSsrPharmaciesWithTimeout("İstanbul", "istanbul", undefined, 1200);

    const homeCopy: Record<SeoLang, { title: string; desc: string; h1: string }> = {
      tr: {
        title: "Nöbetçi Eczane – En Yakın 7/24 Açık Eczane | Nöbetçi Eczanem",
        desc: "Türkiye'nin 81 il ve 973 ilçesinde bugün açık nöbetçi eczane listesi. Konumunuza en yakın nöbetçi eczaneyi canlı haritada görün, adres tarifi alın ve tek tıkla arayın.",
        h1: "Nöbetçi Eczane – Türkiye 81 İl ve 973 İlçe Canlı Liste",
      },
      en: {
        title: "Pharmacy Near Me Open Now in Turkey – 24 Hour Pharmacy",
        desc: "Find a verified pharmacy near me open now (24 hour pharmacy / pharmacy on duty) across Turkey: Istanbul, Antalya, Alanya, Bodrum, Izmir & all 81 provinces with live GPS.",
        h1: "Pharmacy Near Me & 24 Hour Pharmacy Open Now in Turkey (Nöbetçi Eczane)",
      },
      de: {
        title: "Notdienst-Apotheke Türkei (Nöbetçi Eczane) – 24h Karte",
        desc: "Finden Sie die nächste geöffnete 24h Notdienst-Apotheke (Nöbetçi Eczane) in der Türkei: Antalya, Alanya, Side, Kemer, Istanbul, Bodrum & alle 81 Provinzen.",
        h1: "24h Notdienst-Apotheken in der Türkei (Nöbetçi Eczane) – Live-Karte",
      },
      ru: {
        title: "Дежурная аптека в Турции 24/7 (Nöbetçi Eczane) – Карта",
        desc: "Найдите ближайшую круглосуточную дежурную аптеку (Nöbetçi Eczane) в Анталье, Аланье, Кемере, Стамбуле, Бодруме, Сиде и всех 81 провинциях Турции.",
        h1: "Дежурные круглосуточные аптеки в Турции 24/7 (Nöbetçi Eczane)",
      },
      ar: {
        title: "أقرب صيدلية مناوبة من موقعي الآن | صيدليات تركيا اون لاين 24 ساعة",
        desc: "ابحث عن أقرب صيدلية مناوبة من موقعي الآن مفتوحة 24 ساعة في تركيا: إسطنبول، أنطاليا Kepez، الصيدليات المناوبة في أورفا اليوم، بورصة، طرابزون، صبنجة ويلوا.",
        h1: "أقرب صيدلية مناوبة من موقعي الآن – الصيدلية المناوبة اليوم في تركيا",
      },
      fr: {
        title: "Pharmacie de Garde Turquie 24h/24 (Nöbetçi Eczane) – Carte GPS",
        desc: "Trouvez la pharmacie de garde ouverte maintenant 24h/24 en Turquie : Istanbul, Antalya, Izmir, Bodrum, Cappadoce, Bursa et toutes les 81 provinces.",
        h1: "Pharmacies de Garde en Turquie 24h/24 (Nöbetçi Eczane) – Carte Live",
      },
      fa: {
        title: "داروخانه شبانه‌روزی ترکیه (Nöbetçi Eczane) – نقشه زنده ۲۴ ساعته",
        desc: "نزدیک‌ترین داروخانه شبانه‌روزی باز همین الان در استانبول، آنتالیا، آلانیا، ازمیر، ترابزون، وان و سراسر ترکیه با موقعیت‌یاب GPS و راهنمای داروها.",
        h1: "داروخانه شبانه‌روزی ۲۴ ساعته در ترکیه (Nöbetçi Eczane) – نقشه زنده",
      },
      nl: {
        title: "Dienstapotheek Turkije 24/7 Open (Nöbetçi Eczane) – Live Kaart",
        desc: "Vind de dichtstbijzijnde 24-uurs dienstapotheek in Turkije: Antalya, Alanya, Side, Lara, Kemer, Bodrum, Kusadasi & Istanbul met directe GPS-route.",
        h1: "24/7 Dienstapotheken in Turkije (Nöbetçi Eczane) – Live Kaart",
      },
      pl: {
        title: "Apteka Dyżurna Turcja 24/7 (Nöbetçi Eczane) – Mapa Na Żywo",
        desc: "Znajdź najbliższą całodobową aptekę dyżurną w Turcji: Antalya, Alanya, Side, Kemer, Bodrum, Stambuł i wszystkie 81 prowincji z nawigacją GPS.",
        h1: "Całodobowe Apteki Dyżurne w Turcji 24/7 (Nöbetçi Eczane)",
      },
      uk: {
        title: "Чергова аптека в Туреччині 24/7 (Nöbetçi Eczane) – Карта",
        desc: "Знайдіть найближчу цілодобову чергову аптеку в Анталії, Аланії, Кемері, Сіде, Стамбулі, Бодрумі та по всій Туреччині з GPS-навігацією.",
        h1: "Цілодобові чергові аптеки в Туреччині 24/7 (Nöbetçi Eczane)",
      },
      ro: {
        title: "Farmacie de Gardă Turcia Non-Stop 24/7 (Nöbetçi Eczane)",
        desc: "Găsește cea mai apropiată farmacie de gardă deschisă non-stop în Turcia: Antalya, Alanya, Belek, Side, Kemer, Istanbul, Bodrum și Kusadasi.",
        h1: "Farmacii de Gardă Non-Stop în Turcia 24/7 (Nöbetçi Eczane)",
      },
      it: {
        title: "Farmacia di Turno Turchia 24h (Nöbetçi Eczane) – Mappa GPS",
        desc: "Trova la farmacia di turno aperta adesso 24 ore su 24 in Turchia: Istanbul, Antalya, Bodrum, Smirne, Cappadocia e tutte le località turistiche.",
        h1: "Farmacie di Turno Aperte 24 Ore in Turchia (Nöbetçi Eczane)",
      },
      es: {
        title: "Farmacia de Guardia Turquía 24h (Nöbetçi Eczane) – Mapa en Vivo",
        desc: "Encuentra la farmacia de guardia abierta ahora 24 horas en Turquía: Estambul, Capadocia, Antalya, Esmirna, Bodrum y todas las 81 provincias.",
        h1: "Farmacias de Guardia 24 Horas en Turquía (Nöbetçi Eczane)",
      },
      zh: {
        title: "土耳其24小时值班药店查询 (Nöbetçi Eczane) – 实时GPS地图",
        desc: "即时查找土耳其伊斯坦布尔、卡帕多奇亚、安塔利亚、费特希耶及全国81省最近的24小时营业值班药房与常见药品对照指南。",
        h1: "土耳其24小时营业值班药店查询与实时地图 (Nöbetçi Eczane)",
      },
      ka: {
        title: "მორიგე აფთიაქი თურქეთში 24/7 (Nöbetçi Eczane) – ცოცხალი რუკა",
        desc: "იპოვეთ უახლოესი 24-საათიანი მორიგე აფთიაქი თურქეთში: ტრაპიზონი, სტამბოლი, ანტალია, რიზე, ბათუმთან ახლოს და მთელ თურქეთში GPS რუკით.",
        h1: "24 საათიანი მორიგე აფთიაქები თურქეთში (Nöbetçi Eczane)",
      },
    };

    const HIGH_INTENT_META_OVERRIDES: Record<string, { title: string; desc: string; h1: string }> = {
      "/en/pharmacy-near-me": {
        title: "Pharmacy Near Me Open Now in Turkey – Live 24 Hour Map",
        desc: "Find the closest pharmacy near me open right now across all 81 provinces of Turkey with instant GPS sorting, phone numbers, and directions.",
        h1: "Pharmacy Near Me Open Now – Live GPS Duty Pharmacies in Turkey",
      },
      "/en/24-hour-pharmacy": {
        title: "24 Hour Pharmacy Open Now in Turkey (Nöbetçi Eczane)",
        desc: "Official 24 hour pharmacy list in Turkey open overnight and on Sundays (Nöbetçi Eczane) in Istanbul, Antalya, Izmir, Ankara, Alanya & Bodrum.",
        h1: "24 Hour Pharmacy Open Now in Turkey – Verified Overnight Duty List",
      },
      "/en/pharmacy-on-duty-near-me": {
        title: "Pharmacy on Duty Near Me – 24/7 Open Turkey Pharmacies",
        desc: "Locate the nearest verified pharmacy on duty near me (Nöbetçi Eczane) anywhere in Turkey with real-time distances and one-tap Google Maps directions.",
        h1: "Pharmacy on Duty Near Me – Verified 24/7 Turkey Duty Pharmacies",
      },
      "/ar/aqrab-saydaliya-munawaba": {
        title: "أقرب صيدلية مناوبة من موقعي الآن – مفتوحة 24 ساعة في تركيا",
        desc: "خدمة تحديد الموقع الفوري لإيجاد أقرب صيدلية مناوبة مفتوحة الآن بالقرب من موقعي في إسطنبول، أورفا، أنطاليا، بورصة، طرابزون وجميع ولايات تركيا.",
        h1: "أقرب صيدلية مناوبة من موقعي الآن – صيدلية مناوبة مفتوحة 24 ساعة",
      },
      "/ar/saydaliya-munawaba": {
        title: "صيدلية مناوبة مفتوحة الآن بالقرب من موقعي اليوم – تركيا",
        desc: "دليل الصيدلية المناوبة اليوم في تركيا: الصيدليات المناوبة في أورفا، إسطنبول، أنطاليا، غازي عنتاب، بورصة وطرابزون مع خريطة مباشرة.",
        h1: "الصيدلية المناوبة اليوم – صيدلية مناوبة مفتوحة الآن بالقرب من موقعي",
      },
      "/fr/pharmacie-de-garde": homeCopy.fr,
      "/fr/pharmacie-ouverte-turquie": homeCopy.fr,
      "/fa/darookhaneh-shabaneh-roozi": homeCopy.fa,
      "/fa/nazdiktarin-darookhaneh": homeCopy.fa,
      "/nl/dienstapotheek-turkije": homeCopy.nl,
      "/nl/apotheek-in-de-buurt": homeCopy.nl,
      "/pl/apteka-dyzurna-turcja": homeCopy.pl,
      "/pl/apteka-calodobowa": homeCopy.pl,
      "/uk/cherhova-apteka-turechchyna": homeCopy.uk,
      "/uk/tsilodobova-apteka": homeCopy.uk,
      "/ro/farmacie-de-garda-turcia": homeCopy.ro,
      "/ro/farmacie-non-stop": homeCopy.ro,
      "/it/farmacia-di-turno-turchia": homeCopy.it,
      "/it/farmacia-aperta-ora": homeCopy.it,
      "/es/farmacia-de-guardia-turquia": homeCopy.es,
      "/es/farmacia-24-horas": homeCopy.es,
      "/zh/turkey-24h-pharmacy": homeCopy.zh,
      "/zh/pharmacy-near-me": homeCopy.zh,
      "/ka/morige-aftiaqi-turqeti": homeCopy.ka,
      "/ka/24-saatiani-aftiaqi": homeCopy.ka,
    };

    const meta = HIGH_INTENT_META_OVERRIDES[cleanPath] || homeCopy[lang];
    const canonicalPath = highIntentLang ? cleanPath : LANG_HOME_PATHS[lang];
    const canonicalUrl = `${SITE_ORIGIN}${canonicalPath}`;
    const hreflangs = buildDefaultHomeHreflangs();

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
              q: "كيف أجد أقرب صيدلية مناوبة من موقعي الآن مفتوحة 24 ساعة في تركيا؟",
              a: "افتح Nöbetçi Eczanem وفعّل إذن الموقع لعرض أقرب صيدلية مناوبة بالقرب من موقعك مفتوحة الآن مع المسافة والاتصال المباشر واتجاهات خرائط جوجل.",
            },
            {
              q: "أين أجد الصيدليات المناوبة في أورفا اليوم وإسطنبول وأنطاليا؟",
              a: "يمكنك اختيار الولاية مباشرة مثل أورفا (Şanlıurfa) أو إسطنبول أو أنطاليا لمعرفة الصيدلية المناوبة اليوم 24 ساعة مع التحديث اليومي الرسمي.",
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

    const homeGraph: unknown[] = [];
    if (homeFaqs.length > 0) {
      homeGraph.push({
        "@type": "FAQPage",
        mainEntity: homeFaqs.map((f) => ({
          "@type": "Question",
          name: f.q,
          acceptedAnswer: { "@type": "Answer", text: f.a },
        })),
      });
    }
    if (ssrHomePharmacies.length > 0) {
      homeGraph.push({
        "@type": "ItemList",
        name: meta.h1,
        numberOfItems: ssrHomePharmacies.length,
        itemListElement: ssrHomePharmacies.slice(0, 15).map((p, idx) => ({
          "@type": "ListItem",
          position: idx + 1,
          item: {
            "@type": "Pharmacy",
            name: p.name,
            telephone: p.phone || undefined,
            address: {
              "@type": "PostalAddress",
              streetAddress: p.address,
              addressLocality: p.district || "İstanbul",
              addressRegion: p.city || "İstanbul",
              addressCountry: "TR",
            },
          },
        })),
      });
    }

    const bodyHtml = `<main>
      <header>${buildCoreNavHtml(lang)}</header>
      <h1>${escapeHtml(meta.h1)}</h1>
      <p>${escapeHtml(meta.desc)}</p>
      <p>${escapeHtml(todayLabel)} · <a href="${TOURIST_GUIDE_PATHS[lang]}">${escapeHtml(homeCopy[lang].title)}</a> · <a href="/ar/sanliurfa-saydaliya-munawaba">الصيدليات المناوبة في أورفا</a></p>
      ${buildPharmacyListHtml(ssrHomePharmacies.slice(0, 15), "İstanbul", todayLabel, lang)}
      ${buildEditorialSectionSsrHtml({ cityName: "Türkiye", articleLimit: 3, faqLimit: 5 })}
      <section><ul>${topDistrictsHtml}</ul></section>
      ${buildCityLinksHtml(citiesData, lang)}
      ${buildSsrFooterHtml()}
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

  // 1b. High-Demand French SEO Landing Pages (pharmacie de garde istanbul / turquie / antalya / izmir / bursa / bodrum)
  const FRENCH_SEO_PAGES: Record<string, { cityName: string; citySlug: string; labelFr: string }> = {
    "/fr/pharmacie-de-garde-turquie": { cityName: "İstanbul", citySlug: "istanbul", labelFr: "Turquie" },
    "/fr/pharmacie-de-garde-istanbul": { cityName: "İstanbul", citySlug: "istanbul", labelFr: "Istanbul" },
    "/fr/pharmacie-de-garde-antalya": { cityName: "Antalya", citySlug: "antalya", labelFr: "Antalya" },
    "/fr/pharmacie-de-garde-izmir": { cityName: "İzmir", citySlug: "izmir", labelFr: "Izmir" },
    "/fr/pharmacie-de-garde-bursa": { cityName: "Bursa", citySlug: "bursa", labelFr: "Bursa" },
    "/fr/pharmacie-de-garde-bodrum": { cityName: "Muğla", citySlug: "mugla", labelFr: "Bodrum (Mugla)" },
  };
  const frMatch = FRENCH_SEO_PAGES[cleanPath];
  if (frMatch) {
    const todayFr = formatTodayForLang("fr");
    const pharmacies = await fetchSsrPharmaciesWithTimeout(frMatch.cityName, frMatch.citySlug, undefined, 2500);
    const title = `Pharmacie de Garde ${frMatch.labelFr} – Ouverte 24h/24 Aujourd'hui`;
    const description = `Liste officielle des pharmacies de garde (Nöbetçi Eczane) ouvertes 24h/24 à ${frMatch.labelFr} le ${todayFr}. Carte GPS en direct, téléphone et itinéraire Google Maps.`;
    const canonicalUrl = `${SITE_ORIGIN}${cleanPath}`;
    const frHreflangs: HreflangCluster = { xDefault: `${SITE_ORIGIN}/${frMatch.citySlug}-nobetci-eczane` };
    for (const l of ALL_SEO_LANGS) {
      frHreflangs[l] = `${SITE_ORIGIN}${buildLocalizedAreaPath(l, frMatch.citySlug)}`;
    }
    frHreflangs.fr = canonicalUrl;
    const graph: unknown[] = [
      {
        "@type": "WebPage",
        url: canonicalUrl,
        name: title,
        description,
        inLanguage: "fr-FR",
      },
      {
        "@type": "FAQPage",
        mainEntity: [
          {
            "@type": "Question",
            name: `Comment trouver une pharmacie de garde ouverte 24h/24 à ${frMatch.labelFr} ?`,
            acceptedAnswer: {
              "@type": "Answer",
              text: `Les pharmacies de garde (Nöbetçi Eczane) à ${frMatch.labelFr} restent ouvertes toute la nuit de 19h00 à 09h00 et 24h/24 le dimanche. Consultez la carte GPS en direct sur Nöbetçi Eczanem.`,
            },
          },
        ],
      },
      ...(pharmacies.length > 0
        ? [
            {
              "@type": "ItemList",
              name: title,
              numberOfItems: pharmacies.length,
              itemListElement: pharmacies.slice(0, 25).map((p, idx) => ({
                "@type": "ListItem",
                position: idx + 1,
                item: {
                  "@type": "Pharmacy",
                  name: p.name,
                  telephone: p.phone || undefined,
                  address: {
                    "@type": "PostalAddress",
                    streetAddress: p.address,
                    addressLocality: p.district || frMatch.cityName,
                    addressRegion: frMatch.cityName,
                    addressCountry: "TR",
                  },
                },
              })),
            },
          ]
        : []),
    ];

    const bodyHtml = `<main>
      <header>${buildCoreNavHtml("fr")}</header>
      <h1>Pharmacie de Garde ${escapeHtml(frMatch.labelFr)} – Ouverte Maintenant 24h/24 (${escapeHtml(todayFr)})</h1>
      <p>${escapeHtml(description)}</p>
      ${buildPharmacyListHtml(pharmacies, frMatch.labelFr, todayFr, "fr")}
      ${buildCityLinksHtml(citiesData, "fr")}
    </main>`;

    return {
      statusCode: 200,
      html: replaceMetaTags(rawHtml, {
        title,
        description,
        canonicalUrl,
        lang: "fr",
        hreflangs: frHreflangs,
        jsonLdGraph: graph,
        bodyHtml,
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
    const hreflangs: HreflangCluster = { xDefault: `${SITE_ORIGIN}${TOURIST_GUIDE_PATHS.en}` };
    for (const l of ALL_SEO_LANGS) {
      hreflangs[l] = `${SITE_ORIGIN}${TOURIST_GUIDE_PATHS[l]}`;
    }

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
        <thead><tr><th>Active Ingredient</th><th>International Brands</th><th>Turkish Pharmacy Equivalents</th><th>Notes</th></tr></thead>
        <tbody>${tableRows}</tbody>
      </table>
      ${buildCityLinksHtml(citiesData, guideLang)}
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

    // Build exact 15-way cross-language hreflang cluster for this exact city/district/landmark!
    const hreflangs: HreflangCluster = {
      xDefault: `${SITE_ORIGIN}${
        area.landmark
          ? buildLandmarkPath("tr", area.landmark.slug)
          : buildLocalizedAreaPath("tr", citySlug, distSlug)
      }`,
    };
    for (const l of ALL_SEO_LANGS) {
      hreflangs[l] = `${SITE_ORIGIN}${
        area.landmark
          ? buildLandmarkPath(l, area.landmark.slug)
          : buildLocalizedAreaPath(l, citySlug, distSlug)
      }`;
    }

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

    if (pharmacies.length > 0) {
      graph.push({
        "@type": "ItemList",
        name: copy.h1,
        numberOfItems: pharmacies.length,
        itemListElement: pharmacies.slice(0, 30).map((p, idx) => ({
          "@type": "ListItem",
          position: idx + 1,
          item: {
            "@type": "Pharmacy",
            name: p.name,
            url: canonicalUrl,
            telephone: p.phone || undefined,
            openingHoursSpecification: {
              "@type": "OpeningHoursSpecification",
              dayOfWeek: [
                "Monday",
                "Tuesday",
                "Wednesday",
                "Thursday",
                "Friday",
                "Saturday",
                "Sunday",
              ],
              opens: "00:00",
              closes: "23:59",
            },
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
        })),
      });
    }

    const bodyHtml = `<main>
      <header>${buildCoreNavHtml(lang)}</header>
      <h1>${escapeHtml(copy.h1)}</h1>
      <p>${escapeHtml(copy.description)}</p>
      ${buildPharmacyListHtml(pharmacies, areaLabel, todayLabel, lang)}
      ${buildEditorialSectionSsrHtml({
        cityName: area.city.name,
        districtName: area.district?.name || null,
        articleLimit: 2,
        faqLimit: 3,
      })}
      ${buildDistrictLinksHtml(area.city, lang)}
      ${buildCityLinksHtml(citiesData, lang)}
      ${buildSsrFooterHtml()}
    </main>`;

    return {
      statusCode: 200,
      html: replaceMetaTags(rawHtml, {
        title: copy.title,
        description: copy.description,
        canonicalUrl,
        lang,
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
      bodyHtml: notFoundHtml,
    }),
  };
}

export function generateDynamicSitemapXml(citiesData: CityRecord[]): string {
  const today = new Date().toISOString().split("T")[0];
  const entries: Array<{ loc: string; changefreq: string; priority: string }> = [
    // Multilingual homepages (All 15 Tourist Languages) + French high-demand pages
    ...ALL_SEO_LANGS.map((l) => ({
      loc: `${SITE_ORIGIN}${LANG_HOME_PATHS[l]}`,
      changefreq: "hourly",
      priority: l === "tr" ? "1.0" : "0.95",
    })),
    { loc: `${SITE_ORIGIN}/fr/pharmacie-de-garde-istanbul`, changefreq: "hourly", priority: "0.95" },
    { loc: `${SITE_ORIGIN}/fr/pharmacie-de-garde-turquie`, changefreq: "hourly", priority: "0.92" },
    { loc: `${SITE_ORIGIN}/fr/pharmacie-de-garde-antalya`, changefreq: "hourly", priority: "0.92" },
    { loc: `${SITE_ORIGIN}/fr/pharmacie-de-garde-izmir`, changefreq: "hourly", priority: "0.88" },
    { loc: `${SITE_ORIGIN}/fr/pharmacie-de-garde-bursa`, changefreq: "hourly", priority: "0.88" },
    { loc: `${SITE_ORIGIN}/fr/pharmacie-de-garde-bodrum`, changefreq: "hourly", priority: "0.88" },
    // High-intent multilingual search landing pages
    ...Object.keys(HIGH_INTENT_HOME_PATHS).map((p) => ({
      loc: `${SITE_ORIGIN}${p}`,
      changefreq: "hourly",
      priority: "0.95",
    })),
    { loc: `${SITE_ORIGIN}/en/tylenol-in-turkey`, changefreq: "weekly", priority: "0.92" },
    // Multilingual Tourist Pharmacy & Medicine Equivalents Guides (15 Languages)
    ...ALL_SEO_LANGS.map((l) => ({
      loc: `${SITE_ORIGIN}${TOURIST_GUIDE_PATHS[l]}`,
      changefreq: "weekly",
      priority: "0.9",
    })),
    // Core Turkish health portal pages
    { loc: `${SITE_ORIGIN}/en-yakin-hastane`, changefreq: "daily", priority: "0.9" },
    { loc: `${SITE_ORIGIN}/blog`, changefreq: "daily", priority: "0.85" },
    { loc: `${SITE_ORIGIN}/saglik-araclari`, changefreq: "weekly", priority: "0.8" },
    { loc: `${SITE_ORIGIN}/sgk-katki-payi-hesaplayici`, changefreq: "weekly", priority: "0.8" },
    { loc: `${SITE_ORIGIN}/hava-kalitesi-polen`, changefreq: "daily", priority: "0.75" },
    { loc: `${SITE_ORIGIN}/titck-ilac-geri-cekme`, changefreq: "daily", priority: "0.8" },
    { loc: `${SITE_ORIGIN}/ilac-etkilesim`, changefreq: "weekly", priority: "0.75" },
    { loc: `${SITE_ORIGIN}/kan-bagisi`, changefreq: "weekly", priority: "0.75" },
    { loc: `${SITE_ORIGIN}/ilk-yardim`, changefreq: "monthly", priority: "0.75" },
    { loc: `${SITE_ORIGIN}/deprem`, changefreq: "hourly", priority: "0.8" },
    { loc: `${SITE_ORIGIN}/veri-kaynaklari`, changefreq: "monthly", priority: "0.7" },
    { loc: `${SITE_ORIGIN}/hakkimizda`, changefreq: "monthly", priority: "0.7" },
    { loc: `${SITE_ORIGIN}/sss`, changefreq: "weekly", priority: "0.8" },
    { loc: `${SITE_ORIGIN}/gizlilik-politikasi`, changefreq: "monthly", priority: "0.5" },
    { loc: `${SITE_ORIGIN}/cerez-politikasi`, changefreq: "monthly", priority: "0.5" },
    { loc: `${SITE_ORIGIN}/kullanim-kosullari`, changefreq: "monthly", priority: "0.5" },
    { loc: `${SITE_ORIGIN}/reklam-ver`, changefreq: "monthly", priority: "0.5" },
    { loc: `${SITE_ORIGIN}/iletisim`, changefreq: "monthly", priority: "0.6" },
  ];

  // All 81 Turkish provinces + all 973 Turkish districts
  for (const c of citiesData) {
    const citySlug = toTurkishSlug(c.slug || c.name);
    entries.push({
      loc: `${SITE_ORIGIN}/${citySlug}-nobetci-eczane`,
      changefreq: "hourly",
      priority: "0.95",
    });

    const districts = TURKEY_DISTRICTS[citySlug] || [];
    for (const d of districts) {
      const distSlug = toTurkishSlug(d);
      entries.push({
        loc: `${SITE_ORIGIN}/${citySlug}/${distSlug}-nobetci-eczane`,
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
    <lastmod>${today}</lastmod>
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
