import fs from "fs";
import path from "path";
import { MEDICINES_DATABASE, type MedicineItem } from "../../client/src/lib/medicineData.js";

export interface PortalMedicineRecord {
  id: string;
  barcode: string;
  name: string;
  activeIngredient: string;
  category: string;
  prescriptionType: string;
  isOtc: boolean;
  isReimbursedBySGK: boolean;
  publicSalePrice: number | null;
  publicBasePrice: number | null;
  patientCopayEstimated: number | null;
  manufacturer: string;
  indications: string;
  usageInstructions: string;
  prescriptionWarning: string;
  atcCode?: string;
  usageRoute?: string;
  sgkEquivalentGroup?: string | null;
  sgkPublicNo?: string | null;
  source: "curated" | "titck-sgk-online";
}

const ILACLARDB_URL =
  "https://raw.githubusercontent.com/Tip-Atlasi-Projesi/ilaclardb/main/data/json/ilac.json";
const CACHE_DIR = path.resolve(process.cwd(), ".cache");
const CACHE_FILE = path.join(CACHE_DIR, "online_medicines_catalog_v1.json");
const CACHE_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours

// Common OTC active ingredients in Turkey (for labeling online records accurately)
const OTC_INGREDIENT_PATTERNS = [
  /^parasetamol$/i,
  /^parasetamol\s*\+\s*kafein$/i,
  /dekspantenol/i,
  /sodyum aljinat/i,
  /kalsiyum karbonat/i,
  /magnezyum hidroksit/i,
  /askorbik asit/i,
  /kolekalsiferol/i,
  /sodyum klorür/i,
  /oksimetazolin/i,
  /ksilometazolin/i,
  /benzidamin/i,
  /klorheksidin/i,
  /çinko oksit/i,
  /sarı kantaron/i,
  /ekinezya/i,
  /probiyotik|saccharomyces boulardii/i,
];

function cleanWhitespace(text?: string | null): string {
  return String(text || "")
    .replace(/\r?\n+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function formatTrTitle(input: string): string {
  const cleaned = cleanWhitespace(input);
  if (!cleaned) return "";
  return cleaned
    .split(" ")
    .map((word) => {
      if (/^(MG|ML|MCG|GR|G|IU|I\.U\.|TB|IV|IM|SC|XR|SR|MR|CR|DR|ER|PLUS|FORT|FORTE|DUO|MAX|PRO|OTC|SGK|A\.Ş\.|LTD\.|ŞTİ\.|SAN\.|TİC\.)$/i.test(word)) {
        return word.toLocaleUpperCase("tr-TR");
      }
      if (/^\d/.test(word)) return word.toLowerCase();
      const lower = word.toLocaleLowerCase("tr-TR");
      return lower.charAt(0).toLocaleUpperCase("tr-TR") + lower.slice(1);
    })
    .join(" ");
}

function normalizeNameKey(name: string): string {
  return cleanWhitespace(name)
    .toLocaleLowerCase("tr-TR")
    .replace(/[^a-z0-9çğıöşü]+/g, " ")
    .trim();
}

function mapCategoryFromAtc(rawCat1: string, rawCat2: string, rawCat3: string): string {
  const combined = `${rawCat1} ${rawCat2} ${rawCat3}`.toLocaleLowerCase("tr-TR");
  if (/analjezik|antipiretik|migren/.test(combined)) return "Ağrı Kesici & Ateş Düşürücü";
  if (/soğuk algınlığı|öksürük|nazal|dekonjestan/.test(combined)) return "Soğuk Algınlığı & Grip";
  if (/antibakteriyel|antibiyotik|antiviral|antifungal|antienfektif|parazit/.test(combined))
    return "Antibiyotik & Antiviral";
  if (/sindirim|mide|ülser|reflü|antiasit|laksatif|ishal|barsak|hepatit/.test(combined))
    return "Mide & Sindirim Sistemi";
  if (/antihistaminik|alerji/.test(combined)) return "Alerji & Antihistaminik";
  if (/kalp|damar|kardiyovasküler|hipertansiyon|tansiyon|lipid|kolesterol|beta blokör|diüretik|kan ve kan/.test(combined))
    return "Kalp, Tansiyon & Kolesterol";
  if (/diyabet|insülin|tiroid|endokrin|hormon|kortikosteroid|ürogenital|genitoüriner/.test(combined))
    return "Diyabet, Tiroid & Hormon";
  if (/vitamin|mineral|anemi|demir|kalsiyum|magnezyum/.test(combined))
    return "Vitamin, Mineral & Kan Yapıcı";
  if (/solunum|astım|bronkodilatör|obstrüktif/.test(combined)) return "Solunum, Astım & Öksürük";
  if (/dermatolojik|cilt|topikal|yara|yanık|egzama|akne/.test(combined))
    return "Cilt, Krem & Merhem";
  if (/duyu organ|oftalmolojik|göz|otolojik|kulak/.test(combined)) return "Göz, Kulak & Burun";
  if (/kas iskelet|antiromatik|antienflamatuar|kas gevşetici|gut|kemik/.test(combined))
    return "Kas Gevşetici & Romatizma";
  if (/sinir sistemi|psikoleptik|psikoanaleptik|antiepileptik|antidepresan|nöroloji|anestezik/.test(combined))
    return "Nöroloji & Psikiyatri";
  if (/antineoplastik|immün/.test(combined)) return "Onkoloji & İmmünoloji";
  return cleanWhitespace(rawCat1) && rawCat1 !== "Yok" ? cleanWhitespace(rawCat1) : "Diğer İlaçlar";
}

function mapPrescriptionInfo(rawRx: string, activeIngredient: string): {
  prescriptionType: string;
  isOtc: boolean;
} {
  const rx = cleanWhitespace(rawRx);
  if (/kırmızı/i.test(rx)) {
    return { prescriptionType: "Kırmızı Reçete (Narkotik)", isOtc: false };
  }
  if (/yeşil/i.test(rx)) {
    return { prescriptionType: "Yeşil Reçete (Kontrole Tabi)", isOtc: false };
  }
  if (/mor/i.test(rx)) {
    return { prescriptionType: "Mor Reçete (Kan Ürünü)", isOtc: false };
  }
  if (/turuncu/i.test(rx)) {
    return { prescriptionType: "Turuncu Reçete (Hemofili)", isOtc: false };
  }
  if (/reçetesiz/i.test(rx)) {
    return { prescriptionType: "Reçetesiz (OTC - Serbest)", isOtc: true };
  }
  const ing = cleanWhitespace(activeIngredient);
  if (ing && OTC_INGREDIENT_PATTERNS.some((p) => p.test(ing))) {
    return { prescriptionType: "Reçetesiz (OTC - Serbest)", isOtc: true };
  }
  return { prescriptionType: "Reçeteli (Normal Reçete)", isOtc: false };
}

function buildIndicationsSummary(
  activeIngredient: string,
  cat1: string,
  cat2: string,
  cat3: string,
  cat4: string,
  usageRoute: string
): string {
  const parts = [cat2, cat3, cat4]
    .map(cleanWhitespace)
    .filter((x) => x && x !== "Yok")
    .filter((val, idx, arr) => arr.findIndex((a) => a.toLowerCase() === val.toLowerCase()) === idx);

  const therapeuticText = parts.length > 0 ? parts.slice(0, 2).join(" · ") : cleanWhitespace(cat1);
  const ingText = cleanWhitespace(activeIngredient);
  const routeText = cleanWhitespace(usageRoute);

  if (ingText && therapeuticText && therapeuticText !== "Yok") {
    return `${therapeuticText} grubunda, ${ingText} etken maddeli${routeText ? ` (${routeText})` : ""} ilaç.`;
  }
  if (therapeuticText && therapeuticText !== "Yok") {
    return `${therapeuticText} tedavi grubunda kullanılan ruhsatlı ilaç.`;
  }
  if (ingText) {
    return `${ingText} etken maddeli${routeText ? ` ${routeText.toLowerCase()}` : ""} ruhsatlı beşeri tıbbi ürün.`;
  }
  return "TİTCK ruhsatlı beşeri tıbbi ürün.";
}

function convertCuratedToPortal(med: MedicineItem): PortalMedicineRecord {
  return {
    id: med.id,
    barcode: med.barcode,
    name: med.name,
    activeIngredient: med.activeIngredient,
    category: med.category,
    prescriptionType: med.prescriptionType,
    isOtc: med.prescriptionType.includes("Reçetesiz"),
    isReimbursedBySGK: med.isReimbursedBySGK,
    publicSalePrice: med.publicSalePrice,
    publicBasePrice: med.publicBasePrice,
    patientCopayEstimated: med.patientCopayEstimated,
    manufacturer: med.manufacturer,
    indications: med.indications,
    usageInstructions: med.usageInstructions,
    prescriptionWarning: med.prescriptionWarning,
    source: "curated",
  };
}

let memoryCatalog: {
  loadedAt: number;
  sourceLabel: string;
  items: PortalMedicineRecord[];
} | null = null;
let inflightPromise: Promise<{ sourceLabel: string; items: PortalMedicineRecord[] }> | null = null;

function mergeCuratedAndOnline(onlineRaw: any[]): PortalMedicineRecord[] {
  const curatedRecords = MEDICINES_DATABASE.map(convertCuratedToPortal);
  const seenBarcodes = new Set<string>();
  const seenNameKeys = new Set<string>();

  for (const c of curatedRecords) {
    if (c.barcode) seenBarcodes.add(c.barcode);
    seenNameKeys.add(normalizeNameKey(c.name));
  }

  const onlineRecords: PortalMedicineRecord[] = [];

  for (let i = 0; i < onlineRaw.length; i++) {
    const row = onlineRaw[i];
    const info = row?.["İlaç Bilgisi"] || {};
    const seller = row?.["Satıcı Bilgisi"] || {};
    const cat = row?.["Kategori Bilgisi"] || {};
    const sgk = row?.["SGK_Bilgisi"] || null;

    if (seller["Durumu"] && String(seller["Durumu"]).toLowerCase() !== "aktif") {
      continue;
    }

    const rawName = cleanWhitespace(info["İlaç Adı"]);
    if (!rawName) continue;

    const barcode = String(info["Barkod"] || "").trim();
    const nameKey = normalizeNameKey(rawName);
    if ((barcode && seenBarcodes.has(barcode)) || seenNameKeys.has(nameKey)) {
      continue;
    }
    if (barcode) seenBarcodes.add(barcode);
    seenNameKeys.add(nameKey);

    const activeIngredient = cleanWhitespace(info["Active_Ingredient"]) || "Belirtilmemiş";
    const usageRoute = cleanWhitespace(info["Kullanım_Yolu"]);
    const atcCode = cleanWhitespace(info["ATC Kodu"]);
    const manufacturer = formatTrTitle(seller["Firma Adı"] || "Ruhsatlı Üretici");
    const { prescriptionType, isOtc } = mapPrescriptionInfo(seller["Reçete Türü"], activeIngredient);
    const category = mapCategoryFromAtc(
      cat["Category_1"] || "",
      cat["Category_2"] || "",
      cat["Category_3"] || ""
    );

    const isReimbursedBySGK = Boolean(sgk);
    const sgkPublicNo = sgk?.["Kamu No"] ? String(sgk["Kamu No"]) : null;
    const sgkEquivalentGroup = sgk?.["Eşdeğer İlaç Grubu"]
      ? String(sgk["Eşdeğer İlaç Grubu"])
      : null;

    const indications = buildIndicationsSummary(
      activeIngredient,
      cat["Category_1"] || "",
      cat["Category_2"] || "",
      cat["Category_3"] || "",
      cat["Category_4"] || "",
      usageRoute
    );

    const usageInstructions = usageRoute
      ? `Uygulama yolu: ${usageRoute}. Doz ve kullanım sıklığı hekim reçetesi veya kutu içi kullanma talimatına göre belirlenir.`
      : "Doz ve kullanım şekli hekim reçetesi veya kutu içi kullanma talimatına göre belirlenir.";

    const prescriptionWarning = isOtc
      ? "Eczaneden reçetesiz temin edilebilir; kronik hastalığı veya düzenli ilaç kullanımı olanlar eczacıya danışmalıdır."
      : `${prescriptionType} kapsamındadır. Hekim önerisi olmadan kullanılmamalıdır.`;

    onlineRecords.push({
      id: barcode ? `tr-${barcode}` : `tr-idx-${i}`,
      barcode: barcode || "-",
      name: formatTrTitle(rawName),
      activeIngredient,
      category,
      prescriptionType,
      isOtc,
      isReimbursedBySGK,
      publicSalePrice: null,
      publicBasePrice: null,
      patientCopayEstimated: null,
      manufacturer,
      indications,
      usageInstructions,
      prescriptionWarning,
      atcCode: atcCode || undefined,
      usageRoute: usageRoute || undefined,
      sgkEquivalentGroup,
      sgkPublicNo,
      source: "titck-sgk-online",
    });
  }

  return [...curatedRecords, ...onlineRecords];
}

export async function getOnlineMedicinesCatalog(): Promise<{
  sourceLabel: string;
  items: PortalMedicineRecord[];
}> {
  if (memoryCatalog && Date.now() - memoryCatalog.loadedAt < CACHE_TTL_MS) {
    return { sourceLabel: memoryCatalog.sourceLabel, items: memoryCatalog.items };
  }

  // Try disk cache first for instant warm startup
  try {
    if (fs.existsSync(CACHE_FILE)) {
      const stat = fs.statSync(CACHE_FILE);
      if (Date.now() - stat.mtimeMs < CACHE_TTL_MS) {
        const parsed = JSON.parse(fs.readFileSync(CACHE_FILE, "utf-8"));
        if (Array.isArray(parsed.items) && parsed.items.length > 500) {
          memoryCatalog = {
            loadedAt: stat.mtimeMs,
            sourceLabel: parsed.sourceLabel || "TİTCK / SGK Online İlaç Veritabanı (TABİP)",
            items: parsed.items,
          };
          return { sourceLabel: memoryCatalog.sourceLabel, items: memoryCatalog.items };
        }
      }
    }
  } catch {
    // ignore corrupt disk cache
  }

  if (inflightPromise) return inflightPromise;

  inflightPromise = (async () => {
    try {
      const response = await fetch(ILACLARDB_URL, {
        headers: {
          Accept: "application/json",
          "User-Agent": "NobetciEczaneLife/1.0 (+https://nobetcieczane.life)",
        },
        signal: AbortSignal.timeout(15000),
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const onlineRaw = await response.json();
      if (!Array.isArray(onlineRaw) || onlineRaw.length === 0) {
        throw new Error("Empty online medicine payload");
      }

      const items = mergeCuratedAndOnline(onlineRaw);
      const sourceLabel = "Sağlık Bakanlığı TİTCK & SGK Açık İlaç API (TABİP)";

      memoryCatalog = {
        loadedAt: Date.now(),
        sourceLabel,
        items,
      };

      try {
        if (!fs.existsSync(CACHE_DIR)) fs.mkdirSync(CACHE_DIR, { recursive: true });
        fs.writeFileSync(
          CACHE_FILE,
          JSON.stringify({ sourceLabel, updatedAt: new Date().toISOString(), items }),
          "utf-8"
        );
      } catch {
        // disk cache optional
      }

      return { sourceLabel, items };
    } catch (err: any) {
      console.warn("Online medicine catalog fetch failed, serving curated set:", err?.message || err);
      const fallbackItems = MEDICINES_DATABASE.map(convertCuratedToPortal);
      return {
        sourceLabel: "Yerel TİTCK Referans Listesi",
        items: fallbackItems,
      };
    } finally {
      inflightPromise = null;
    }
  })();

  return inflightPromise;
}

export async function queryMedicinesCatalog(params: {
  q?: string;
  rx?: string;
  category?: string;
  sort?: string;
  page?: number;
  limit?: number;
}) {
  const { sourceLabel, items: allItems } = await getOnlineMedicinesCatalog();

  const totalAll = allItems.length;
  let otcTotal = 0;
  let sgkTotal = 0;
  let pricedTotal = 0;
  const catMap = new Map<string, number>();

  for (const m of allItems) {
    if (m.isOtc) otcTotal++;
    if (m.isReimbursedBySGK) sgkTotal++;
    if (m.publicSalePrice !== null) pricedTotal++;
    catMap.set(m.category, (catMap.get(m.category) || 0) + 1);
  }

  const q = cleanWhitespace(params.q).toLocaleLowerCase("tr-TR");
  const rxFilter = (params.rx || "all").toLowerCase();
  const catFilter = params.category && params.category !== "Tümü" ? params.category : "";
  const sort = params.sort || "default";

  let filtered = allItems.filter((med) => {
    if (rxFilter === "otc" && !med.isOtc) return false;
    if (rxFilter === "rx" && med.isOtc) return false;
    if (catFilter && med.category !== catFilter) return false;
    if (!q) return true;
    return (
      med.name.toLocaleLowerCase("tr-TR").includes(q) ||
      med.activeIngredient.toLocaleLowerCase("tr-TR").includes(q) ||
      med.indications.toLocaleLowerCase("tr-TR").includes(q) ||
      med.category.toLocaleLowerCase("tr-TR").includes(q) ||
      med.barcode.includes(q) ||
      (med.atcCode && med.atcCode.toLocaleLowerCase("tr-TR").includes(q))
    );
  });

  if (sort === "price-asc") {
    filtered = [...filtered].sort((a, b) => {
      if (a.publicSalePrice === null && b.publicSalePrice === null) return 0;
      if (a.publicSalePrice === null) return 1;
      if (b.publicSalePrice === null) return -1;
      return a.publicSalePrice - b.publicSalePrice;
    });
  } else if (sort === "price-desc") {
    filtered = [...filtered].sort((a, b) => {
      if (a.publicSalePrice === null && b.publicSalePrice === null) return 0;
      if (a.publicSalePrice === null) return 1;
      if (b.publicSalePrice === null) return -1;
      return b.publicSalePrice - a.publicSalePrice;
    });
  } else if (sort === "name-asc") {
    filtered = [...filtered].sort((a, b) => a.name.localeCompare(b.name, "tr"));
  }

  const limit = Math.min(100, Math.max(10, Number(params.limit) || 50));
  const page = Math.max(1, Number(params.page) || 1);
  const start = (page - 1) * limit;
  const pagedItems = filtered.slice(start, start + limit);

  const categories = Array.from(catMap.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([name, count]) => ({ name, count }));

  return {
    source: sourceLabel,
    total: filtered.length,
    page,
    limit,
    hasMore: start + pagedItems.length < filtered.length,
    stats: {
      total: totalAll,
      otc: otcTotal,
      rx: totalAll - otcTotal,
      sgk: sgkTotal,
      priced: pricedTotal,
    },
    categories,
    items: pagedItems,
  };
}
