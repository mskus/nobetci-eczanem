import { getCache, setCache } from "./cacheService.js";
import { toTurkishSlug, TURKEY_DISTRICTS } from "../../shared/turkeyDistricts.js";

const BROWSER_HEADERS = {
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
  Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
  "Accept-Language": "tr-TR,tr;q=0.9,en-US;q=0.8,en;q=0.7",
};

export interface OfficialChamberPharmacy {
  id: string;
  name: string;
  address: string;
  landmark?: string | null;
  addressDescription?: string | null;
  phone: string;
  phone2?: string | null;
  location: {
    latitude: number | null;
    longitude: number | null;
  };
  hasExactLocation: boolean;
  mapsUrl?: string;
  city: {
    name: string;
    slug: string;
  };
  district: {
    name: string;
    slug: string;
  };
  duty: {
    date: string;
    isVerified: boolean;
  };
  dutyHours?: string | null;
  sourceLabel?: string;
}

export interface OfficialChamberResult {
  city: { name: string; slug: string };
  date: string;
  sourceName: string;
  sourceUrl: string;
  pharmacies: OfficialChamberPharmacy[];
  wasCacheHit: boolean;
}

function getIstanbulTodayDate(): string {
  const now = new Date();
  const trTime = new Date(now.getTime() + 3 * 60 * 60 * 1000);
  // Before 08:30 TR time, previous day's duty pharmacies are still on duty
  if (trTime.getUTCHours() < 8 || (trTime.getUTCHours() === 8 && trTime.getUTCMinutes() < 30)) {
    trTime.setUTCDate(trTime.getUTCDate() - 1);
  }
  return trTime.toISOString().split("T")[0];
}

function getShortCacheExpiry(minutes = 30): string {
  const now = new Date();
  const shortExp = new Date(now.getTime() + minutes * 60 * 1000);
  // Also cap at next 08:35 TR (05:35 UTC) duty transition
  const nextDuty = new Date(now);
  nextDuty.setUTCHours(5, 35, 0, 0);
  if (now >= nextDuty) {
    nextDuty.setUTCDate(nextDuty.getUTCDate() + 1);
  }
  return (shortExp < nextDuty ? shortExp : nextDuty).toISOString();
}

function decodeHtmlEntities(str: string): string {
  return str
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&#(\d+);/g, (_m, dec) => String.fromCharCode(Number(dec)))
    .replace(/\s+/g, " ")
    .trim();
}

function toTitleCaseTr(input: string): string {
  return input
    .trim()
    .split(/\s+/)
    .map((word) => {
      if (!word) return "";
      const lower = word.toLocaleLowerCase("tr-TR");
      return lower.charAt(0).toLocaleUpperCase("tr-TR") + lower.slice(1);
    })
    .join(" ");
}

function resolveCanonicalDistrict(
  citySlug: string,
  rawDistrict: string,
  fallbackAddress = ""
): {
  districtName: string;
  districtSlug: string;
  subArea: string | null;
} {
  const cleaned = decodeHtmlEntities(rawDistrict).trim();
  const knownDistricts = TURKEY_DISTRICTS[citySlug] || [];

  // Handle patterns like "OSMANGAZİ - DEMİRTAŞ", "MERKEZ-ODUNPAZARI", "MUDANYA - GÜZELYALI"
  const parts = cleaned
    .split(/\s*[-/]\s*/)
    .map((p) => p.trim())
    .filter(Boolean);

  // Check every part for an exact known district match (e.g. "MERKEZ-ODUNPAZARI" -> "Odunpazarı")
  for (let i = 0; i < parts.length; i++) {
    const pSlug = toTurkishSlug(parts[i]);
    const exact = knownDistricts.find((d) => toTurkishSlug(d) === pSlug);
    if (exact) {
      const otherParts = parts.filter((_, idx) => idx !== i && toTurkishSlug(parts[idx]) !== "merkez");
      const subArea = otherParts.length > 0 ? toTitleCaseTr(otherParts.join(" - ")) : null;
      return { districtName: exact, districtSlug: toTurkishSlug(exact), subArea };
    }
  }

  // Fallback substring match against rawDistrict
  const fullSlug = toTurkishSlug(cleaned);
  if (fullSlug) {
    const partial = knownDistricts.find(
      (d) => fullSlug.includes(toTurkishSlug(d)) || toTurkishSlug(d).includes(fullSlug)
    );
    if (partial) {
      const subArea =
        parts.length > 1
          ? toTitleCaseTr(
              parts.filter((p) => !toTurkishSlug(p).includes(toTurkishSlug(partial))).join(" - ")
            ) || null
          : null;
      return { districtName: partial, districtSlug: toTurkishSlug(partial), subArea };
    }
  }

  // Fallback: detect district name from address string if rawDistrict was a sub-area like "ESKİ GALERİA ARKASI"
  const addrSlug = toTurkishSlug(fallbackAddress);
  if (addrSlug) {
    const addrMatch = knownDistricts.find((d) => {
      const ds = toTurkishSlug(d);
      return ds.length >= 3 && addrSlug.includes(ds);
    });
    if (addrMatch) {
      const subArea = cleaned && toTurkishSlug(cleaned) !== toTurkishSlug(addrMatch)
        ? toTitleCaseTr(cleaned)
        : null;
      return { districtName: addrMatch, districtSlug: toTurkishSlug(addrMatch), subArea };
    }
  }

  // If city has a "Merkez" district and nothing matched, use "Merkez"
  if (knownDistricts.includes("Merkez")) {
    return {
      districtName: "Merkez",
      districtSlug: "merkez",
      subArea: cleaned && toTurkishSlug(cleaned) !== "merkez" ? toTitleCaseTr(cleaned) : null,
    };
  }

  const display = toTitleCaseTr(parts[0] || knownDistricts[0] || "Merkez");
  return { districtName: display, districtSlug: toTurkishSlug(display), subArea: null };
}

function splitAddressAndLandmark(
  rawAddrHtml: string,
  subArea?: string | null,
  explicitLandmark?: string | null
): {
  address: string;
  landmark: string | null;
} {
  const text = decodeHtmlEntities(
    rawAddrHtml.replace(/<br\s*\/?>/gi, " ").replace(/<[^>]+>/g, " ")
  );

  let landmark: string | null = explicitLandmark ? decodeHtmlEntities(explicitLandmark) : null;
  const parenMatches = Array.from(text.matchAll(/\(([^)]+)\)/g));
  const nonNumericParens = parenMatches
    .map((m) => m[1].trim())
    .filter((content) => content.length > 3 && !/^\d+$/.test(content));

  let address = text;
  if (nonNumericParens.length > 0) {
    const parenText = nonNumericParens.join(" · ");
    landmark = landmark ? `${landmark} · ${parenText}` : parenText;
    for (const p of nonNumericParens) {
      address = address.replace(`(${p})`, "");
    }
  }

  address = address
    .replace(/\(\s*\)/g, "")
    .replace(/\s+,/g, ",")
    .replace(/,\s*,/g, ",")
    .replace(/\s+/g, " ")
    .trim();

  if (subArea && !landmark) {
    landmark = `${subArea} Bölgesi`;
  } else if (
    subArea &&
    landmark &&
    !landmark.toLocaleLowerCase("tr-TR").includes(subArea.toLocaleLowerCase("tr-TR"))
  ) {
    landmark = `${subArea} · ${landmark}`;
  }

  return { address, landmark };
}

function normalizePharmacyDisplayName(rawName: string): string {
  const clean = decodeHtmlEntities(rawName)
    .replace(/^\d+\s*[-.)]\s*/, "")
    .trim();
  const title = toTitleCaseTr(clean);
  if (/eczanes[iı]/i.test(title)) {
    return title;
  }
  return `${title} Eczanesi`;
}

function extractLatLng(block: string): {
  lat: number | null;
  lng: number | null;
  hasExactLocation: boolean;
} {
  const decoded = block.replace(/%2C/gi, ",").replace(/&amp;/gi, "&");
  const mapMatch = decoded.match(
    /(?:maps\?q=|maps\/dir\/[^"']*|destination=|ll=)\s*([0-9]{2}\.[0-9]+)\s*,\s*([0-9]{2}\.[0-9]+)/i
  );
  const lat = mapMatch ? Number(mapMatch[1]) : null;
  const lng = mapMatch ? Number(mapMatch[2]) : null;
  const hasExactLocation =
    lat !== null &&
    lng !== null &&
    !isNaN(lat) &&
    !isNaN(lng) &&
    lat >= 35 &&
    lat <= 43 &&
    lng >= 25 &&
    lng <= 45;
  return {
    lat: hasExactLocation ? lat : null,
    lng: hasExactLocation ? lng : null,
    hasExactLocation,
  };
}

function buildMapsUrl(
  hasExactLocation: boolean,
  lat: number | null,
  lng: number | null,
  name: string,
  address: string,
  districtName: string,
  cityName: string
): string {
  if (hasExactLocation && lat !== null && lng !== null) {
    return `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;
  }
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(
    `${name} ${address} ${districtName} ${cityName}`.trim()
  )}`;
}

async function fetchHtml(url: string, encoding: "utf-8" | "windows-1254" = "utf-8"): Promise<string> {
  const origin = new URL(url).origin;
  const res = await fetch(url, {
    headers: { ...BROWSER_HEADERS, Referer: `${origin}/` },
    signal: AbortSignal.timeout(3000),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} from ${url}`);
  if (encoding === "windows-1254") {
    const buf = await res.arrayBuffer();
    return new TextDecoder("windows-1254").decode(buf);
  }
  return res.text();
}

/**
 * Reusable parser for Turkish Eczacı Odaları using the standard Oben Teknoloji card layout
 * (<div class=" col-md-10"> ... <h3|h4><strong>NAME</strong> - DISTRICT</h3|h4> ... fa-home ... tel: ... maps?q=)
 * Works for: Eskişehir, Edirne, Malatya, Muş, Batman, Kocaeli, Mersin, Muğla, Balıkesir, Sakarya, Tekirdağ, Diyarbakır.
 */
function parseObenChamberHtml(
  html: string,
  cityName: string,
  citySlug: string,
  sourceName: string,
  sourceUrl: string
): OfficialChamberResult {
  const todayDate = getIstanbulTodayDate();
  const pharmacies: OfficialChamberPharmacy[] = [];

  // Split by col-md-10 card containers
  const parts = html.split(/<div\s+class=["'][^"']*col-md-10[^"']*["'][^>]*>/i);
  let idx = 0;

  for (let i = 1; i < parts.length; i++) {
    const chunk = parts[i];
    // Cap chunk at end of card (before next card container or closing section)
    const endIdx = chunk.search(/<div\s+class=["'][^"']*(?:col-md-6|col-sm-6|col-md-12\s+nobetci|row\s+nobetci)[^"']*["']/i);
    const block = endIdx > 0 ? chunk.slice(0, endIdx) : chunk.slice(0, 2200);

    // Must contain a pharmacy title inside h3 or h4
    const hMatch = block.match(/<h[34][^>]*>([\s\S]*?)<\/h[34]>/i);
    if (!hMatch) continue;

    const hInner = hMatch[1];
    const strongMatch = hInner.match(/<strong>([\s\S]*?)<\/strong>/i);
    const rawNameCandidate = strongMatch
      ? decodeHtmlEntities(strongMatch[1].replace(/<[^>]+>/g, ""))
      : decodeHtmlEntities(hInner.replace(/<[^>]+>/g, ""));

    if (!/eczane/i.test(rawNameCandidate)) continue;

    // Extract district from heading after "</strong> - " or "<i class='fa fa-arrow-right'>"
    let rawDistrict = "";
    const afterStrong = strongMatch
      ? hInner.slice((strongMatch.index || 0) + strongMatch[0].length)
      : "";
    const dashDistrict = decodeHtmlEntities(afterStrong.replace(/<[^>]+>/g, ""))
      .replace(/^[\s\-–—:]+/, "")
      .trim();
    if (dashDistrict) {
      rawDistrict = dashDistrict;
    } else {
      const arrowDist = block.match(/fa-arrow-right[^>]*><\/i>([\s\S]*?)<br/i);
      if (arrowDist) {
        rawDistrict = decodeHtmlEntities(arrowDist[1].replace(/<[^>]+>/g, ""));
      }
    }

    // Extract address after fa-home icon
    const addrMatch = block.match(
      /fa-home[^>]*><\/i>([\s\S]*?)(?:<br\s*\/?>\s*(?:<i[^>]*fa-(?:phone|map-marker|arrows)|<a[^>]*href=["']tel:)|<i[^>]*fa-(?:phone|map-marker|arrows)|<\/p>)/i
    );
    const rawAddrHtml = addrMatch ? addrMatch[1] : "";

    // Extract optional explicit landmark (Kocaeli uses fa-map-marker text line; Mersin uses fa-arrows line)
    let explicitLandmark: string | null = null;
    const arrowsMatch = block.match(/fa-arrows[^>]*><\/i>([\s\S]*?)<br/i);
    if (arrowsMatch) {
      const lm = decodeHtmlEntities(arrowsMatch[1].replace(/<[^>]+>/g, ""));
      if (lm.length > 2) explicitLandmark = lm;
    } else {
      const markerTextMatch = block.match(
        /<i\s+class=["']fa fa-map-marker["'][^>]*><\/i>\s*([^<\n][\s\S]*?)<br/i
      );
      if (markerTextMatch) {
        const lm = decodeHtmlEntities(markerTextMatch[1].replace(/<[^>]+>/g, ""));
        if (lm.length > 2 && !/haritada|tıklayınız/i.test(lm)) {
          explicitLandmark = lm;
        }
      }
    }

    const plainAddrForDist = decodeHtmlEntities(
      rawAddrHtml.replace(/<br\s*\/?>/gi, " ").replace(/<[^>]+>/g, " ")
    );
    const { districtName, districtSlug, subArea } = resolveCanonicalDistrict(
      citySlug,
      rawDistrict,
      plainAddrForDist
    );

    const { address, landmark } = splitAddressAndLandmark(rawAddrHtml, subArea, explicitLandmark);

    // Extract phones
    const phoneLinks = Array.from(block.matchAll(/href=["']tel:([^"']+)["']/gi)).map((m) =>
      decodeHtmlEntities(m[1]).trim()
    );
    const phone1 = phoneLinks[0] || "";
    const phone2 = phoneLinks[1] && phoneLinks[1] !== phone1 ? phoneLinks[1] : null;

    // Extract exact GPS coords
    const { lat, lng, hasExactLocation } = extractLatLng(block);

    // Optional duty hours badge (e.g. Malatya "24 SAAT AÇIK!" or Kayseri/Bursa red span)
    const timeMatch = block.match(/<span\s+class=["'](?:red|main-color)["'][^>]*>([\s\S]*?)<\/span>/i);
    const dutyHours = timeMatch
      ? decodeHtmlEntities(timeMatch[1].replace(/<[^>]+>/g, "")) || null
      : null;

    const displayName = normalizePharmacyDisplayName(rawNameCandidate);
    idx++;
    pharmacies.push({
      id: `eo-${citySlug}-${toTurkishSlug(rawNameCandidate)}-${districtSlug}-${idx}`,
      name: displayName,
      address,
      landmark,
      addressDescription: landmark,
      phone: phone1,
      phone2,
      location: { latitude: lat, longitude: lng },
      hasExactLocation,
      mapsUrl: buildMapsUrl(hasExactLocation, lat, lng, displayName, address, districtName, cityName),
      city: { name: cityName, slug: citySlug },
      district: { name: districtName, slug: districtSlug },
      duty: { date: todayDate, isVerified: true },
      dutyHours,
      sourceLabel: sourceName,
    });
  }

  if (pharmacies.length === 0) {
    throw new Error(`${sourceName} parser returned 0 pharmacies`);
  }

  return {
    city: { name: cityName, slug: citySlug },
    date: todayDate,
    sourceName,
    sourceUrl,
    pharmacies,
    wasCacheHit: false,
  };
}

/**
 * 1. Bursa Eczacı Odası (https://www.beo.org.tr/nobetci-eczaneler)
 */
async function fetchBursaBEO(): Promise<OfficialChamberResult> {
  const url = "https://www.beo.org.tr/nobetci-eczaneler";
  const html = await fetchHtml(url);
  const todayDate = getIstanbulTodayDate();
  const pharmacies: OfficialChamberPharmacy[] = [];

  const cardRegex = /<div class="col-md-12 nobetci">([\s\S]*?)<hr\s*\/?>/gi;
  let match: RegExpExecArray | null;
  let idx = 0;

  while ((match = cardRegex.exec(html)) !== null) {
    const block = match[1];
    const titleMatch = block.match(/<h4[^>]*>[\s\S]*?<strong>([\s\S]*?)<\/strong>\s*-\s*([\s\S]*?)<\/h4>/i);
    if (!titleMatch) continue;

    const rawName = decodeHtmlEntities(titleMatch[1].replace(/<[^>]+>/g, ""));
    const rawDistrict = decodeHtmlEntities(titleMatch[2].replace(/<[^>]+>/g, ""));
    const { districtName, districtSlug, subArea } = resolveCanonicalDistrict("bursa", rawDistrict);

    const addrMatch = block.match(/fa-home[^>]*><\/i>([\s\S]*?)<br\s*\/?>\s*<i[^>]*fa-phone/i);
    const { address, landmark } = splitAddressAndLandmark(addrMatch ? addrMatch[1] : "", subArea);

    const phoneLinks = Array.from(block.matchAll(/href="tel:([^"]+)"/gi)).map((m) =>
      decodeHtmlEntities(m[1]).trim()
    );
    const phoneSectionMatch = block.match(/fa-phone[^>]*><\/i>([\s\S]*?)<br\s*\/?>/i);
    let phone1 = phoneLinks[0] || "";
    let phone2: string | null = phoneLinks[1] || null;
    if (phoneSectionMatch) {
      const phonePlain = decodeHtmlEntities(phoneSectionMatch[1].replace(/<[^>]+>/g, ""));
      const parts = phonePlain.split("/").map((s) => s.trim()).filter(Boolean);
      if (!phone1 && parts[0]) phone1 = parts[0];
      if (!phone2 && parts[1]) phone2 = parts[1];
    }

    const { lat, lng, hasExactLocation } = extractLatLng(block);
    const timeMatch = block.match(/<span class="red">([\s\S]*?)<\/span>/i);
    const dutyHours = timeMatch
      ? decodeHtmlEntities(timeMatch[1].replace(/<[^>]+>/g, ""))
      : null;

    const displayName = normalizePharmacyDisplayName(rawName);
    idx++;
    pharmacies.push({
      id: `beo-bursa-${toTurkishSlug(rawName)}-${districtSlug}-${idx}`,
      name: displayName,
      address,
      landmark,
      addressDescription: landmark,
      phone: phone1,
      phone2,
      location: { latitude: lat, longitude: lng },
      hasExactLocation,
      mapsUrl: buildMapsUrl(hasExactLocation, lat, lng, displayName, address, districtName, "Bursa"),
      city: { name: "Bursa", slug: "bursa" },
      district: { name: districtName, slug: districtSlug },
      duty: { date: todayDate, isVerified: true },
      dutyHours,
      sourceLabel: "Bursa Eczacı Odası (beo.org.tr)",
    });
  }

  if (pharmacies.length === 0) throw new Error("BEO parser returned 0 pharmacies");

  return {
    city: { name: "Bursa", slug: "bursa" },
    date: todayDate,
    sourceName: "Bursa Eczacı Odası (beo.org.tr)",
    sourceUrl: url,
    pharmacies,
    wasCacheHit: false,
  };
}

/**
 * 2. İzmir Eczacı Odası (https://www.izmireczaciodasi.org.tr/nobetci-eczaneler)
 */
async function fetchIzmirIEO(): Promise<OfficialChamberResult> {
  const url = "https://www.izmireczaciodasi.org.tr/nobetci-eczaneler";
  const html = await fetchHtml(url);
  const todayDate = getIstanbulTodayDate();
  const pharmacies: OfficialChamberPharmacy[] = [];

  const cardRegex = /<div class="col col_10_of_12">([\s\S]*?)<\/div>/gi;
  let match: RegExpExecArray | null;
  let idx = 0;

  while ((match = cardRegex.exec(html)) !== null) {
    const block = match[1];
    const titleMatch = block.match(/<strong>([\s\S]*?)<\/strong>/i);
    if (!titleMatch) continue;

    const fullTitle = decodeHtmlEntities(titleMatch[1].replace(/<[^>]+>/g, ""));
    if (!/eczane/i.test(fullTitle)) continue;

    const dashIdx = fullTitle.lastIndexOf("-");
    const rawName = dashIdx > 0 ? fullTitle.slice(0, dashIdx).trim() : fullTitle;
    const rawDistrict = dashIdx > 0 ? fullTitle.slice(dashIdx + 1).trim() : "Konak";
    const { districtName, districtSlug, subArea } = resolveCanonicalDistrict("izmir", rawDistrict);

    const addrMatch = block.match(/fa-home main-color[^>]*><\/i>([\s\S]*?)<br\s*\/?>\s*<i[^>]*fa-phone/i);
    const { address, landmark } = splitAddressAndLandmark(addrMatch ? addrMatch[1] : "", subArea);

    const phoneMatch = block.match(/href="tel:([^"]+)"/i);
    const phone = phoneMatch ? decodeHtmlEntities(phoneMatch[1]).trim() : "";

    const { lat, lng, hasExactLocation } = extractLatLng(block);
    const displayName = normalizePharmacyDisplayName(rawName);

    idx++;
    pharmacies.push({
      id: `izmir-eo-${toTurkishSlug(rawName)}-${districtSlug}-${idx}`,
      name: displayName,
      address,
      landmark,
      addressDescription: landmark,
      phone,
      phone2: null,
      location: { latitude: lat, longitude: lng },
      hasExactLocation,
      mapsUrl: buildMapsUrl(hasExactLocation, lat, lng, displayName, address, districtName, "İzmir"),
      city: { name: "İzmir", slug: "izmir" },
      district: { name: districtName, slug: districtSlug },
      duty: { date: todayDate, isVerified: true },
      dutyHours: null,
      sourceLabel: "İzmir Eczacı Odası (izmireczaciodasi.org.tr)",
    });
  }

  if (pharmacies.length === 0) throw new Error("Izmir EO parser returned 0 pharmacies");

  return {
    city: { name: "İzmir", slug: "izmir" },
    date: todayDate,
    sourceName: "İzmir Eczacı Odası (izmireczaciodasi.org.tr)",
    sourceUrl: url,
    pharmacies,
    wasCacheHit: false,
  };
}

/**
 * 3. Kayseri Eczacı Odası (https://www.kayserieo.org.tr/nobetci-eczaneler)
 */
async function fetchKayseriKEO(): Promise<OfficialChamberResult> {
  const url = "https://www.kayserieo.org.tr/nobetci-eczaneler";
  const html = await fetchHtml(url);
  const todayDate = getIstanbulTodayDate();
  const pharmacies: OfficialChamberPharmacy[] = [];

  const cardRegex = /<h4 class="red border"><strong>([\s\S]*?)<\/strong><\/h4>([\s\S]*?)<\/p>/gi;
  let match: RegExpExecArray | null;
  let idx = 0;

  while ((match = cardRegex.exec(html)) !== null) {
    const rawName = decodeHtmlEntities(match[1].replace(/<[^>]+>/g, ""));
    const block = match[2];

    const distMatch = block.match(/fa-arrow-right[^>]*><\/i>([\s\S]*?)<br\s*\/?>/i);
    const rawDistrict = distMatch ? decodeHtmlEntities(distMatch[1].replace(/<[^>]+>/g, "")) : "Melikgazi";
    const { districtName, districtSlug, subArea } = resolveCanonicalDistrict("kayseri", rawDistrict);

    const addrMatch = block.match(/fa-home[^>]*><\/i>([\s\S]*?)<br\s*\/?>/i);
    const { address, landmark } = splitAddressAndLandmark(addrMatch ? addrMatch[1] : "", subArea);

    const phoneMatch = block.match(/href="tel:([^"]+)"/i);
    const phone = phoneMatch ? decodeHtmlEntities(phoneMatch[1]).trim() : "";

    const { lat, lng, hasExactLocation } = extractLatLng(block);
    const timeMatch = block.match(/<span class="main-color">([\s\S]*?)<\/span>/i);
    const dutyHours = timeMatch
      ? decodeHtmlEntities(timeMatch[1].replace(/<[^>]+>/g, "").replace(/nöbetçidir\.?/i, ""))
      : null;

    const displayName = normalizePharmacyDisplayName(rawName);
    idx++;
    pharmacies.push({
      id: `kayseri-eo-${toTurkishSlug(rawName)}-${districtSlug}-${idx}`,
      name: displayName,
      address,
      landmark,
      addressDescription: landmark,
      phone,
      phone2: null,
      location: { latitude: lat, longitude: lng },
      hasExactLocation,
      mapsUrl: buildMapsUrl(hasExactLocation, lat, lng, displayName, address, districtName, "Kayseri"),
      city: { name: "Kayseri", slug: "kayseri" },
      district: { name: districtName, slug: districtSlug },
      duty: { date: todayDate, isVerified: true },
      dutyHours,
      sourceLabel: "Kayseri Eczacı Odası (kayserieo.org.tr)",
    });
  }

  if (pharmacies.length === 0) throw new Error("Kayseri EO parser returned 0 pharmacies");

  return {
    city: { name: "Kayseri", slug: "kayseri" },
    date: todayDate,
    sourceName: "Kayseri Eczacı Odası (kayserieo.org.tr)",
    sourceUrl: url,
    pharmacies,
    wasCacheHit: false,
  };
}

/**
 * 4. Aydın Eczacı Odası (https://www.aydineczaciodasi.org.tr/nobetci-eczaneler)
 */
async function fetchAydinAEO(): Promise<OfficialChamberResult> {
  const url = "https://www.aydineczaciodasi.org.tr/nobetci-eczaneler";
  const html = await fetchHtml(url, "windows-1254");
  const todayDate = getIstanbulTodayDate();
  const pharmacies: OfficialChamberPharmacy[] = [];

  const cardRegex = /<div class="nine columns top-1">([\s\S]*?)<\/div>/gi;
  let match: RegExpExecArray | null;
  let idx = 0;

  while ((match = cardRegex.exec(html)) !== null) {
    const block = match[1];
    const nameMatch = block.match(/<i class="icon-user-md"><\/i>([\s\S]*?)<\/strong>/i);
    if (!nameMatch) continue;
    const rawName = decodeHtmlEntities(nameMatch[1].replace(/<[^>]+>/g, ""));

    const addrMatch = block.match(/<i class="icon-home"><\/i>([\s\S]*?)<br/i);
    const { address, landmark } = splitAddressAndLandmark(addrMatch ? addrMatch[1] : "");

    const phoneMatch = block.match(/<i class="icon-phone"><\/i>([\s\S]*?)<br/i);
    const phone = phoneMatch ? decodeHtmlEntities(phoneMatch[1].replace(/<[^>]+>/g, "")) : "";

    const { lat, lng, hasExactLocation } = extractLatLng(block);

    const beforeHtml = html.slice(Math.max(0, match.index - 1500), match.index);
    const headingMatches = Array.from(beforeHtml.matchAll(/<h[2345][^>]*>([\s\S]*?)<\/h[2345]>/gi));
    const lastHeading =
      headingMatches.length > 0
        ? decodeHtmlEntities(headingMatches[headingMatches.length - 1][1].replace(/<[^>]+>/g, ""))
        : "";

    const { districtName, districtSlug } = resolveCanonicalDistrict(
      "aydin",
      lastHeading,
      address
    );

    const displayName = normalizePharmacyDisplayName(rawName);
    idx++;
    pharmacies.push({
      id: `aydin-eo-${toTurkishSlug(rawName)}-${districtSlug}-${idx}`,
      name: displayName,
      address,
      landmark,
      addressDescription: landmark,
      phone,
      phone2: null,
      location: { latitude: lat, longitude: lng },
      hasExactLocation,
      mapsUrl: buildMapsUrl(hasExactLocation, lat, lng, displayName, address, districtName, "Aydın"),
      city: { name: "Aydın", slug: "aydin" },
      district: { name: districtName, slug: districtSlug },
      duty: { date: todayDate, isVerified: true },
      dutyHours: null,
      sourceLabel: "Aydın Eczacı Odası (aydineczaciodasi.org.tr)",
    });
  }

  if (pharmacies.length === 0) throw new Error("Aydin EO parser returned 0 pharmacies");

  return {
    city: { name: "Aydın", slug: "aydin" },
    date: todayDate,
    sourceName: "Aydın Eczacı Odası (aydineczaciodasi.org.tr)",
    sourceUrl: url,
    pharmacies,
    wasCacheHit: false,
  };
}

/**
 * 5. Adana Eczacı Odası (https://www.adanaeo.org.tr/nobetci-eczaneler)
 */
async function fetchAdanaAEO(): Promise<OfficialChamberResult> {
  const url = "https://www.adanaeo.org.tr/nobetci-eczaneler";
  const html = await fetchHtml(url);
  const todayDate = getIstanbulTodayDate();
  const pharmacies: OfficialChamberPharmacy[] = [];

  // Split sections by district headers: "SEYHAN BUGÜN NÖBETÇİ ECZANELER"
  const sectionRegex = /([A-ZÇĞİÖŞÜ\s]+?)\s+BUGÜN\s+NÖBETÇİ\s+ECZANELER/gi;
  const headings: Array<{ district: string; index: number }> = [];
  let hMatch: RegExpExecArray | null;
  while ((hMatch = sectionRegex.exec(html)) !== null) {
    const cleanDist = decodeHtmlEntities(hMatch[1].replace(/<[^>]+>/g, "")).trim();
    if (cleanDist && cleanDist.length < 30 && !/ADANA/i.test(cleanDist)) {
      headings.push({ district: cleanDist, index: hMatch.index });
    }
  }

  const cardRegex = /<div class="col-md-12 nobetci">([\s\S]*?)<hr\s*\/?>/gi;
  let match: RegExpExecArray | null;
  let idx = 0;

  while ((match = cardRegex.exec(html)) !== null) {
    const block = match[1];
    const nameMatch = block.match(/<h4[^>]*><strong>([\s\S]*?)<\/strong><\/h4>/i);
    if (!nameMatch) continue;

    const rawName = decodeHtmlEntities(nameMatch[1].replace(/<[^>]+>/g, ""));
    if (!/eczane/i.test(rawName)) continue;

    // Find closest preceding district heading
    let currentHeading = "Seyhan";
    for (const h of headings) {
      if (h.index < match.index) currentHeading = h.district;
      else break;
    }

    const addrMatch = block.match(/fa-home[^>]*><\/i>([\s\S]*?)<br\s*\/?>/i);
    const { districtName, districtSlug, subArea } = resolveCanonicalDistrict(
      "adana",
      currentHeading,
      addrMatch ? addrMatch[1] : ""
    );
    const { address, landmark } = splitAddressAndLandmark(addrMatch ? addrMatch[1] : "", subArea);

    const phoneLinks = Array.from(block.matchAll(/href="tel:([^"]+)"/gi)).map((m) =>
      decodeHtmlEntities(m[1]).trim()
    );
    const phone1 = phoneLinks[0] || "";
    const phone2 = phoneLinks[1] && phoneLinks[1] !== phone1 ? phoneLinks[1] : null;
    const { lat, lng, hasExactLocation } = extractLatLng(block);
    const displayName = normalizePharmacyDisplayName(rawName);

    idx++;
    pharmacies.push({
      id: `adana-eo-${toTurkishSlug(rawName)}-${districtSlug}-${idx}`,
      name: displayName,
      address,
      landmark,
      addressDescription: landmark,
      phone: phone1,
      phone2,
      location: { latitude: lat, longitude: lng },
      hasExactLocation,
      mapsUrl: buildMapsUrl(hasExactLocation, lat, lng, displayName, address, districtName, "Adana"),
      city: { name: "Adana", slug: "adana" },
      district: { name: districtName, slug: districtSlug },
      duty: { date: todayDate, isVerified: true },
      dutyHours: null,
      sourceLabel: "Adana Eczacı Odası (adanaeo.org.tr)",
    });
  }

  if (pharmacies.length === 0) throw new Error("Adana EO parser returned 0 pharmacies");

  return {
    city: { name: "Adana", slug: "adana" },
    date: todayDate,
    sourceName: "Adana Eczacı Odası (adanaeo.org.tr)",
    sourceUrl: url,
    pharmacies,
    wasCacheHit: false,
  };
}

/**
 * 6. Antalya Eczacı Odası (https://www.antalyaeo.org.tr/tr/nobetci-eczaneler)
 */
async function fetchAntalyaAEO(): Promise<OfficialChamberResult> {
  const url = "https://www.antalyaeo.org.tr/tr/nobetci-eczaneler";
  const html = await fetchHtml(url);
  const todayDate = getIstanbulTodayDate();
  const pharmacies: OfficialChamberPharmacy[] = [];

  const sections = html.split(/<div\s+class="ilce">/i);
  let idx = 0;

  for (let i = 1; i < sections.length; i++) {
    const sec = sections[i];
    const distMatch = sec.match(/<div\s+class="ilcebas">[\s\S]*?<span>([\s\S]*?)<\/span>/i);
    const rawDistrict = distMatch ? decodeHtmlEntities(distMatch[1].replace(/<[^>]+>/g, "")) : "Muratpaşa";
    const { districtName, districtSlug, subArea } = resolveCanonicalDistrict("antalya", rawDistrict);

    const cardParts = sec.split(/<div\s+class="nesne row nobetciDiv[^"]*">/i);
    for (let j = 1; j < cardParts.length; j++) {
      const card = cardParts[j];
      const telLinks = Array.from(card.matchAll(/<a\s+href="tel:([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi));
      if (telLinks.length === 0) continue;

      const rawName = decodeHtmlEntities(telLinks[0][2].replace(/<[^>]+>/g, ""));
      if (!/eczane/i.test(rawName)) continue;

      const phone = decodeHtmlEntities(telLinks[0][1]).trim();
      const addrMatch = card.match(/class="nadres"[^>]*>([\s\S]*?)<\/a>/i);
      const rawAddr = addrMatch ? addrMatch[1].replace(/<img[^>]*>/gi, "") : "";
      const { address, landmark } = splitAddressAndLandmark(rawAddr, subArea);
      const { lat, lng, hasExactLocation } = extractLatLng(card);
      const displayName = normalizePharmacyDisplayName(rawName);

      idx++;
      pharmacies.push({
        id: `antalya-eo-${toTurkishSlug(rawName)}-${districtSlug}-${idx}`,
        name: displayName,
        address,
        landmark,
        addressDescription: landmark,
        phone,
        phone2: null,
        location: { latitude: lat, longitude: lng },
        hasExactLocation,
        mapsUrl: buildMapsUrl(hasExactLocation, lat, lng, displayName, address, districtName, "Antalya"),
        city: { name: "Antalya", slug: "antalya" },
        district: { name: districtName, slug: districtSlug },
        duty: { date: todayDate, isVerified: true },
        dutyHours: null,
        sourceLabel: "Antalya Eczacı Odası (antalyaeo.org.tr)",
      });
    }
  }

  if (pharmacies.length === 0) throw new Error("Antalya EO parser returned 0 pharmacies");

  return {
    city: { name: "Antalya", slug: "antalya" },
    date: todayDate,
    sourceName: "Antalya Eczacı Odası (antalyaeo.org.tr)",
    sourceUrl: url,
    pharmacies,
    wasCacheHit: false,
  };
}

/**
 * 7. Samsun Eczacı Odası (https://www.samsuneczaciodasi.org.tr/nobetci-eczaneler)
 */
async function fetchSamsunSEO(): Promise<OfficialChamberResult> {
  const url = "https://www.samsuneczaciodasi.org.tr/nobetci-eczaneler";
  const html = await fetchHtml(url);
  const todayDate = getIstanbulTodayDate();
  const pharmacies: OfficialChamberPharmacy[] = [];

  const cards = html.split(/class="nobet-card"/i);
  let idx = 0;

  for (let i = 1; i < cards.length; i++) {
    const block = cards[i].slice(0, 1800);
    const nameMatch = block.match(/class="nobet-card-name"[^>]*>([\s\S]*?)<\/span>/i);
    if (!nameMatch) continue;

    const rawName = decodeHtmlEntities(nameMatch[1].replace(/<[^>]+>/g, ""));
    const distMatch = block.match(/class="nobet-card-ilce"[^>]*>([\s\S]*?)<\/span>/i);
    const rawDistrict = distMatch ? decodeHtmlEntities(distMatch[1].replace(/<[^>]+>/g, "")) : "İlkadım";
    const { districtName, districtSlug, subArea } = resolveCanonicalDistrict("samsun", rawDistrict);

    const addrMatch = block.match(/fa-house[^>]*><\/i>\s*<span>([\s\S]*?)<\/span>/i);
    const { address, landmark } = splitAddressAndLandmark(addrMatch ? addrMatch[1] : "", subArea);

    const phoneMatch = block.match(/href="tel:([^"]+)"/i);
    const phone = phoneMatch ? decodeHtmlEntities(phoneMatch[1]).trim() : "";

    const { lat, lng, hasExactLocation } = extractLatLng(block);
    const displayName = normalizePharmacyDisplayName(rawName);

    idx++;
    pharmacies.push({
      id: `samsun-eo-${toTurkishSlug(rawName)}-${districtSlug}-${idx}`,
      name: displayName,
      address,
      landmark,
      addressDescription: landmark,
      phone,
      phone2: null,
      location: { latitude: lat, longitude: lng },
      hasExactLocation,
      mapsUrl: buildMapsUrl(hasExactLocation, lat, lng, displayName, address, districtName, "Samsun"),
      city: { name: "Samsun", slug: "samsun" },
      district: { name: districtName, slug: districtSlug },
      duty: { date: todayDate, isVerified: true },
      dutyHours: null,
      sourceLabel: "Samsun Eczacı Odası (samsuneczaciodasi.org.tr)",
    });
  }

  if (pharmacies.length === 0) throw new Error("Samsun EO parser returned 0 pharmacies");

  return {
    city: { name: "Samsun", slug: "samsun" },
    date: todayDate,
    sourceName: "Samsun Eczacı Odası (samsuneczaciodasi.org.tr)",
    sourceUrl: url,
    pharmacies,
    wasCacheHit: false,
  };
}

/**
 * 8. Gaziantep + Kilis Eczacı Odası (https://www.gaziantepeo.org.tr/nobetci-eczaneler)
 */
async function fetchGaziantepOrKilis(targetSlug: "gaziantep" | "kilis"): Promise<OfficialChamberResult> {
  const url = "https://www.gaziantepeo.org.tr/nobetci-eczaneler";
  const html = await fetchHtml(url);
  const todayDate = getIstanbulTodayDate();

  const targetName = targetSlug === "kilis" ? "Kilis" : "Gaziantep";
  const sourceName = "Gaziantep Eczacı Odası (gaziantepeo.org.tr)";
  const pharmacies: OfficialChamberPharmacy[] = [];

  const rowRegex = /<tr[^>]*>([\s\S]*?)<\/tr>/gi;
  let match: RegExpExecArray | null;
  let currentIsKilis = false;
  let currentDistrictHeader = targetSlug === "kilis" ? "Merkez" : "Şahinbey";
  let idx = 0;

  while ((match = rowRegex.exec(html)) !== null) {
    const row = match[1];
    const headerMatch = row.match(/class="ilce-baslik"[^>]*>([\s\S]*?)(?:<small|<\/td>)/i);
    if (headerMatch) {
      const heading = decodeHtmlEntities(headerMatch[1].replace(/<[^>]+>/g, ""))
        .replace(/NÖBETÇİ ECZANELER.*/i, "")
        .trim();
      currentIsKilis = /k[iİ]l[iİ]s|elbeyl[iİ]|musabeyl[iİ]|polatel[iİ]/i.test(heading);
      currentDistrictHeader = heading.replace(/k[iİ]l[iİ]s\s*/i, "").trim() || "Merkez";
      continue;
    }

    if ((targetSlug === "kilis" && !currentIsKilis) || (targetSlug === "gaziantep" && currentIsKilis)) {
      continue;
    }

    const cells = Array.from(row.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/gi)).map((m) => m[1]);
    if (cells.length < 2) continue;

    const rawName = decodeHtmlEntities(cells[0].replace(/<[^>]+>/g, ""));
    if (!/eczane/i.test(rawName)) continue;

    const detailHtml = cells[1];
    const phoneMatch = detailHtml.match(/Telefon\s*:\s*([0-9\s\-+]+)/i);
    const phone = phoneMatch ? phoneMatch[1].replace(/\s+/g, " ").trim() : "";

    const boldDistMatch = detailHtml.match(/<b>([\s\S]*?)<\/b>/i);
    const rawDist = boldDistMatch
      ? decodeHtmlEntities(boldDistMatch[1].replace(/<[^>]+>/g, ""))
      : currentDistrictHeader;

    const addrPart = detailHtml
      .replace(/<br\s*\/?>\s*Telefon\s*:[\s\S]*/i, "")
      .replace(/\/\s*<b>[\s\S]*?<\/b>/i, "");

    const { districtName, districtSlug, subArea } = resolveCanonicalDistrict(targetSlug, rawDist);
    const { address, landmark } = splitAddressAndLandmark(addrPart, subArea);
    const displayName = normalizePharmacyDisplayName(rawName);

    idx++;
    pharmacies.push({
      id: `gaziantep-eo-${targetSlug}-${toTurkishSlug(rawName)}-${districtSlug}-${idx}`,
      name: displayName,
      address,
      landmark,
      addressDescription: landmark,
      phone,
      phone2: null,
      location: { latitude: null, longitude: null },
      hasExactLocation: false,
      mapsUrl: buildMapsUrl(false, null, null, displayName, address, districtName, targetName),
      city: { name: targetName, slug: targetSlug },
      district: { name: districtName, slug: districtSlug },
      duty: { date: todayDate, isVerified: true },
      dutyHours: null,
      sourceLabel: sourceName,
    });
  }

  if (pharmacies.length === 0) throw new Error(`Gaziantep EO parser returned 0 for ${targetSlug}`);

  return {
    city: { name: targetName, slug: targetSlug },
    date: todayDate,
    sourceName,
    sourceUrl: url,
    pharmacies,
    wasCacheHit: false,
  };
}

/**
 * 9. Van + Bitlis + Hakkari — 43. Bölge Van Eczacı Odası (https://www.vaneczaciodasi.org.tr/nobetci-eczaneler)
 */
async function fetchVanRegion(targetSlug: "van" | "bitlis" | "hakkari"): Promise<OfficialChamberResult> {
  const url = "https://www.vaneczaciodasi.org.tr/nobetci-eczaneler";
  const html = await fetchHtml(url);
  const todayDate = getIstanbulTodayDate();

  const cityMeta: Record<string, string> = { van: "Van", bitlis: "Bitlis", hakkari: "Hakkari" };
  const targetName = cityMeta[targetSlug];
  const sourceName = "43. Bölge Van Eczacı Odası (vaneczaciodasi.org.tr)";

  // Find section markers: "Van'da Bugün Nöbetçi Eczaneler", "Bitlis'de ...", "Hakkari'de ..."
  const vanIdx = html.search(/Van['’]da\s+Bugün\s+Nöbetçi/i);
  const bitlisIdx = html.search(/Bitlis['’](?:de|te)\s+Bugün\s+Nöbetçi/i);
  const hakkariIdx = html.search(/Hakkari['’]de\s+Bugün\s+Nöbetçi/i);

  let sectionHtml = html;
  if (targetSlug === "van" && vanIdx >= 0) {
    sectionHtml = html.slice(vanIdx, bitlisIdx > vanIdx ? bitlisIdx : undefined);
  } else if (targetSlug === "bitlis" && bitlisIdx >= 0) {
    sectionHtml = html.slice(bitlisIdx, hakkariIdx > bitlisIdx ? hakkariIdx : undefined);
  } else if (targetSlug === "hakkari" && hakkariIdx >= 0) {
    sectionHtml = html.slice(hakkariIdx);
  }

  const pharmacies: OfficialChamberPharmacy[] = [];
  const cards = sectionHtml.split(/<div\s+class="col-md-12 nobetci">/i);
  let idx = 0;

  for (let i = 1; i < cards.length; i++) {
    const block = cards[i].slice(0, 1800);
    const titleMatch = block.match(/<strong>([\s\S]*?)<br\s*\/?>\s*<small>([\s\S]*?)<\/small>\s*<\/strong>/i);
    if (!titleMatch) continue;

    const rawName = decodeHtmlEntities(titleMatch[1].replace(/<[^>]+>/g, ""));
    const rawDistrict = decodeHtmlEntities(titleMatch[2].replace(/<[^>]+>/g, ""));
    if (!/eczane/i.test(rawName)) continue;

    const { districtName, districtSlug, subArea } = resolveCanonicalDistrict(targetSlug, rawDistrict);
    const addrMatch = block.match(/fa-home[^>]*><\/i>([\s\S]*?)<br/i);
    const { address, landmark } = splitAddressAndLandmark(addrMatch ? addrMatch[1] : "", subArea);

    const phoneMatch = block.match(/href="tel:([^"]+)"/i);
    const phone = phoneMatch ? decodeHtmlEntities(phoneMatch[1]).trim() : "";
    const { lat, lng, hasExactLocation } = extractLatLng(block);
    const displayName = normalizePharmacyDisplayName(rawName);

    idx++;
    pharmacies.push({
      id: `van-eo-${targetSlug}-${toTurkishSlug(rawName)}-${districtSlug}-${idx}`,
      name: displayName,
      address,
      landmark,
      addressDescription: landmark,
      phone,
      phone2: null,
      location: { latitude: lat, longitude: lng },
      hasExactLocation,
      mapsUrl: buildMapsUrl(hasExactLocation, lat, lng, displayName, address, districtName, targetName),
      city: { name: targetName, slug: targetSlug },
      district: { name: districtName, slug: districtSlug },
      duty: { date: todayDate, isVerified: true },
      dutyHours: null,
      sourceLabel: sourceName,
    });
  }

  if (pharmacies.length === 0) throw new Error(`Van EO parser returned 0 for ${targetSlug}`);

  return {
    city: { name: targetName, slug: targetSlug },
    date: todayDate,
    sourceName,
    sourceUrl: url,
    pharmacies,
    wasCacheHit: false,
  };
}

/**
 * 10. Artvin — 18. Bölge Trabzon Eczacı Odası (https://www.trabzoneczaciodasi.org.tr/nobet-karti)
 */
const ARTVIN_TRABZON_EO_DISTRICTS: Array<{ id: string; name: string }> = [
  { id: "1152", name: "Merkez" },
  { id: "1145", name: "Ardanuç" },
  { id: "1147", name: "Arhavi" },
  { id: "1202", name: "Borçka" },
  { id: "1395", name: "Hopa" },
  { id: "1828", name: "Murgul" },
  { id: "1653", name: "Şavşat" },
  { id: "1736", name: "Yusufeli" },
  { id: "2104", name: "Kemalpaşa" },
];

async function fetchArtvinTrabzonEO(): Promise<OfficialChamberResult> {
  const url = "https://www.trabzoneczaciodasi.org.tr/nobet-karti";
  const todayDate = getIstanbulTodayDate();
  const sourceName = "18. Bölge Trabzon Eczacı Odası (trabzoneczaciodasi.org.tr)";
  const pharmacies: OfficialChamberPharmacy[] = [];

  const responses = await Promise.allSettled(
    ARTVIN_TRABZON_EO_DISTRICTS.map(async (dist) => {
      const res = await fetch(url, {
        method: "POST",
        headers: {
          ...BROWSER_HEADERS,
          "Content-Type": "application/x-www-form-urlencoded",
          Referer: "https://www.trabzoneczaciodasi.org.tr/nobetci-eczaneler",
        },
        body: `tarih=${encodeURIComponent(todayDate)}&ilcesi=${dist.id}`,
        signal: AbortSignal.timeout(3000),
      });
      if (!res.ok) return { dist, html: "" };
      return { dist, html: await res.text() };
    })
  );

  let idx = 0;
  for (const r of responses) {
    if (r.status !== "fulfilled" || !r.value.html) continue;
    const { dist, html } = r.value;
    const cardRegex = /<div class="eczane">([\s\S]*?)<\/div>\s*<\/div>/gi;
    // Simpler: split by <div class="eczane">
    const cards = html.split(/<div\s+class="eczane">/i);
    for (let i = 1; i < cards.length; i++) {
      const block = cards[i].slice(0, 1200);
      const nameMatch = block.match(/<div\s+class="adi">([\s\S]*?)<\/div>/i);
      if (!nameMatch) continue;
      const rawName = decodeHtmlEntities(nameMatch[1].replace(/<[^>]+>/g, ""));
      if (!rawName) continue;

      const addrMatch = block.match(/<div\s+class="adres">([\s\S]*?)<\/div>/i);
      const rawAddr = addrMatch ? addrMatch[1] : "";
      const telMatch = block.match(/<div\s+class="tel">([\s\S]*?)<\/div>/i);
      const phone = telMatch
        ? decodeHtmlEntities(telMatch[1].replace(/<[^>]+>/g, "").replace(/^TEL\s*:\s*/i, ""))
        : "";

      const { address, landmark } = splitAddressAndLandmark(rawAddr);
      const displayName = normalizePharmacyDisplayName(rawName);
      const districtSlug = toTurkishSlug(dist.name);
      idx++;
      pharmacies.push({
        id: `trabzon-eo-artvin-${toTurkishSlug(rawName)}-${districtSlug}-${idx}`,
        name: displayName,
        address,
        landmark,
        addressDescription: landmark,
        phone,
        phone2: null,
        location: { latitude: null, longitude: null },
        hasExactLocation: false,
        mapsUrl: buildMapsUrl(false, null, null, displayName, address, dist.name, "Artvin"),
        city: { name: "Artvin", slug: "artvin" },
        district: { name: dist.name, slug: districtSlug },
        duty: { date: todayDate, isVerified: true },
        dutyHours: null,
        sourceLabel: sourceName,
      });
    }
    void cardRegex;
  }

  if (pharmacies.length === 0) throw new Error("Trabzon EO Artvin parser returned 0 pharmacies");

  return {
    city: { name: "Artvin", slug: "artvin" },
    date: todayDate,
    sourceName,
    sourceUrl: "https://www.trabzoneczaciodasi.org.tr/nobetci-eczaneler",
    pharmacies,
    wasCacheHit: false,
  };
}

/**
 * Helper factory for Oben-template chambers
 */
function makeObenFetcher(
  cityName: string,
  citySlug: string,
  sourceName: string,
  url: string
): () => Promise<OfficialChamberResult> {
  return async () => {
    const html = await fetchHtml(url);
    return parseObenChamberHtml(html, cityName, citySlug, sourceName, url);
  };
}

const CHAMBER_FETCHERS: Record<string, () => Promise<OfficialChamberResult>> = {
  // Custom-layout chambers
  bursa: fetchBursaBEO,
  izmir: fetchIzmirIEO,
  kayseri: fetchKayseriKEO,
  aydin: fetchAydinAEO,
  adana: fetchAdanaAEO,
  antalya: fetchAntalyaAEO,
  samsun: fetchSamsunSEO,
  gaziantep: () => fetchGaziantepOrKilis("gaziantep"),
  kilis: () => fetchGaziantepOrKilis("kilis"),
  van: () => fetchVanRegion("van"),
  bitlis: () => fetchVanRegion("bitlis"),
  hakkari: () => fetchVanRegion("hakkari"),
  artvin: fetchArtvinTrabzonEO,

  // Standard Oben Teknoloji chambers (all verified HTTP 200 with exact GPS coords)
  eskisehir: makeObenFetcher(
    "Eskişehir",
    "eskisehir",
    "Eskişehir Eczacı Odası (eskisehireo.org.tr)",
    "https://www.eskisehireo.org.tr/eskisehir-nobetci-eczaneler"
  ),
  edirne: makeObenFetcher(
    "Edirne",
    "edirne",
    "Edirne Eczacı Odası (edirneeo.org.tr)",
    "https://www.edirneeo.org.tr/nobetci-eczaneler"
  ),
  malatya: makeObenFetcher(
    "Malatya",
    "malatya",
    "Malatya Eczacı Odası (malatyaeczaciodasi.org.tr)",
    "https://www.malatyaeczaciodasi.org.tr/nobetci-eczaneler"
  ),
  mus: makeObenFetcher(
    "Muş",
    "mus",
    "45. Bölge Batman-Muş Eczacı Odası (batmaneczaciodasi.org.tr)",
    "https://www.batmaneczaciodasi.org.tr/nobetci-eczaneler/49"
  ),
  batman: makeObenFetcher(
    "Batman",
    "batman",
    "45. Bölge Batman Eczacı Odası (batmaneczaciodasi.org.tr)",
    "https://www.batmaneczaciodasi.org.tr/nobetci-eczaneler/72"
  ),
  kocaeli: makeObenFetcher(
    "Kocaeli",
    "kocaeli",
    "Kocaeli Eczacı Odası (kocaelieo.org.tr)",
    "https://www.kocaelieo.org.tr/nobetci-eczaneler"
  ),
  mersin: makeObenFetcher(
    "Mersin",
    "mersin",
    "Mersin Eczacı Odası (mersineczaciodasi.org.tr)",
    "https://www.mersineczaciodasi.org.tr/nobetci-eczaneler"
  ),
  mugla: makeObenFetcher(
    "Muğla",
    "mugla",
    "Muğla Eczacı Odası (muglaeczaciodasi.org.tr)",
    "https://www.muglaeczaciodasi.org.tr/nobetci-eczaneler"
  ),
  balikesir: makeObenFetcher(
    "Balıkesir",
    "balikesir",
    "Balıkesir Eczacı Odası (balikesireczaciodasi.org.tr)",
    "https://www.balikesireczaciodasi.org.tr/nobetci-eczaneler"
  ),
  sakarya: makeObenFetcher(
    "Sakarya",
    "sakarya",
    "Sakarya Eczacı Odası (seo.org.tr)",
    "https://www.seo.org.tr/nobetci-eczaneler"
  ),
  tekirdag: makeObenFetcher(
    "Tekirdağ",
    "tekirdag",
    "Tekirdağ Eczacı Odası (teo.org.tr)",
    "https://www.teo.org.tr/nobetci-eczaneler"
  ),
  diyarbakir: makeObenFetcher(
    "Diyarbakır",
    "diyarbakir",
    "Diyarbakır Eczacı Odası (diyarbakireo.org.tr)",
    "https://www.diyarbakireo.org.tr/nobetci-eczaneler"
  ),
};

export function hasOfficialChamberFetcher(citySlugOrName: string): boolean {
  const slug = toTurkishSlug(citySlugOrName);
  return slug in CHAMBER_FETCHERS;
}

const inFlightChamberFetches = new Map<string, Promise<OfficialChamberResult | null>>();

/**
 * Fetches live verified on-duty pharmacies directly from official Turkish Eczacı Odaları.
 * Uses request coalescing and a 10-minute negative cache when an upstream chamber times out or blocks.
 */
export async function getOfficialChamberPharmacies(
  citySlugOrName: string,
  district?: string
): Promise<OfficialChamberResult | null> {
  const citySlug = toTurkishSlug(citySlugOrName);
  const fetcher = CHAMBER_FETCHERS[citySlug];
  if (!fetcher) return null;

  const cacheKey = `chamber:${citySlug}`;
  const failKey = `chamber-fail:${citySlug}`;
  let data = getCache<OfficialChamberResult>(cacheKey);
  let wasCacheHit = true;

  if (!data) {
    if (getCache<boolean>(failKey)) {
      return null;
    }

    wasCacheHit = false;
    let pending = inFlightChamberFetches.get(citySlug);
    if (!pending) {
      pending = (async () => {
        try {
          const fresh = await fetcher();
          if (fresh && fresh.pharmacies.length > 0) {
            setCache(cacheKey, fresh, getShortCacheExpiry(30));
            return fresh;
          }
        } catch (err: any) {
          console.warn(
            `Official chamber fetch skipped (${citySlug}):`,
            err?.message || err
          );
        }
        // Short 10-min circuit-breaker so dead/blocked chamber hosts don't stall every request
        setCache(failKey, true, new Date(Date.now() + 10 * 60 * 1000).toISOString());
        return null;
      })().finally(() => {
        inFlightChamberFetches.delete(citySlug);
      });
      inFlightChamberFetches.set(citySlug, pending);
    }

    data = await pending;
    if (!data) return null;
  }

  const districtSlug =
    district && district !== "Tümü" && toTurkishSlug(district) !== "tumu"
      ? toTurkishSlug(district)
      : "";

  const filtered = districtSlug
    ? data.pharmacies.filter((p) => {
        const pSlug = toTurkishSlug(p.district.slug || p.district.name);
        return pSlug === districtSlug || pSlug.includes(districtSlug) || districtSlug.includes(pSlug);
      })
    : data.pharmacies;

  return {
    ...data,
    pharmacies: filtered,
    wasCacheHit,
  };
}
