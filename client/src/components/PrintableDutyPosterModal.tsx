import { useEffect, useMemo, useState } from "react";
import QRCode from "qrcode";
import { jsPDF } from "jspdf";
import {
  FileDown,
  Loader2,
  MapPin,
  Printer,
  SortAsc,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { buildPharmacyDirections, type RawPharmacy } from "@/lib/pharmacyService";
import {
  calculateDistanceKm,
  formatDistance,
  getDistrictCoordinates,
  isUserInSelectedCity,
} from "@/lib/turkeyGeoData";
import { buildLocalizedAreaPath } from "@shared/internationalSeo";
import { toTurkishSlug } from "@shared/turkeyDistricts";

interface PrintableDutyPosterModalProps {
  open: boolean;
  onClose: () => void;
  pharmacies: RawPharmacy[];
  city: string;
  district: string;
  dayLabel: string;
  dutyDate?: string;
  userLocation?: { latitude: number; longitude: number } | null;
}

export function formatPosterPhones(phoneStr?: string | null): string {
  if (!phoneStr) return "Telefon Bilgisi Yok";
  const parts = phoneStr
    .split(/[\/,;]+/)
    .map((p) => p.trim())
    .filter(Boolean);

  const formatted = parts.map((part) => {
    const digits = part.replace(/[^0-9]/g, "");
    if (digits.length === 10) {
      return `0 (${digits.slice(0, 3)}) ${digits.slice(3, 6)} ${digits.slice(6, 8)} ${digits.slice(8, 10)}`;
    }
    if (digits.length === 11 && digits.startsWith("0")) {
      return `0 (${digits.slice(1, 4)}) ${digits.slice(4, 7)} ${digits.slice(7, 9)} ${digits.slice(9, 11)}`;
    }
    if (digits.length === 12 && digits.startsWith("90")) {
      const local = digits.slice(2);
      return `0 (${local.slice(0, 3)}) ${local.slice(3, 6)} ${local.slice(6, 8)} ${local.slice(8, 10)}`;
    }
    return part;
  });

  return formatted.join(" / ");
}

function formatDateTr(isoDate?: string): { startText: string; endText: string } {
  const base = isoDate ? new Date(`${isoDate}T12:00:00`) : new Date();
  const valid = !Number.isNaN(base.getTime()) ? base : new Date();
  const next = new Date(valid.getTime() + 86400000);

  const fmt = (d: Date) => {
    const dd = String(d.getDate()).padStart(2, "0");
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const yyyy = d.getFullYear();
    const dayName = d
      .toLocaleDateString("tr-TR", { weekday: "long" })
      .toLocaleUpperCase("tr-TR");
    return `${dd}.${mm}.${yyyy} ${dayName}`;
  };

  return {
    startText: `${fmt(valid)} - 18:30`,
    endText: `${fmt(next)} - 08:30`,
  };
}

function wrapCanvasLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let current = words[0];

  for (let i = 1; i < words.length; i++) {
    const candidate = `${current} ${words[i]}`;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      lines.push(current);
      current = words[i];
    }
  }
  lines.push(current);
  return lines;
}

export function PrintableDutyPosterModal({
  open,
  onClose,
  pharmacies,
  city,
  district,
  dayLabel,
  dutyDate,
  userLocation,
}: PrintableDutyPosterModalProps) {
  const [sortMode, setSortMode] = useState<"nearest" | "district">("nearest");
  const [maxItems, setMaxItems] = useState<number>(0); // 0 = all
  const [qrDataUrl, setQrDataUrl] = useState<string>("");
  const [exportingPdf, setExportingPdf] = useState(false);

  const sharePageUrl = useMemo(() => {
    const cSlug = toTurkishSlug(city);
    const dSlug = district && district !== "Tümü" ? toTurkishSlug(district) : undefined;
    return `https://nobetcieczane.life${buildLocalizedAreaPath("tr", cSlug, dSlug)}`;
  }, [city, district]);

  useEffect(() => {
    if (!open) return;
    QRCode.toDataURL(sharePageUrl, {
      width: 240,
      margin: 1,
      color: { dark: "#111827", light: "#ffffff" },
    })
      .then((url) => setQrDataUrl(url))
      .catch(() => {});
  }, [open, sharePageUrl]);

  const enrichedPharmacies = useMemo(() => {
    const fallbackCenter = getDistrictCoordinates(city, district);
    const activeOrigin =
      userLocation && isUserInSelectedCity(userLocation, city)
        ? userLocation
        : { latitude: fallbackCenter.lat, longitude: fallbackCenter.lng };

    const withDist = pharmacies.map((p) => {
      let dist = p.distance;
      if (
        dist === undefined &&
        p.hasExactLocation &&
        p.location?.latitude &&
        p.location?.longitude
      ) {
        dist = calculateDistanceKm(
          activeOrigin.latitude,
          activeOrigin.longitude,
          p.location.latitude,
          p.location.longitude
        );
      }
      const dir = buildPharmacyDirections(
        p.address || "",
        p.landmark,
        p.addressDescription,
        p.district?.name,
        p.city?.name || city
      );
      return {
        raw: p,
        distanceKm: dist,
        cleanAddress: dir.cleanAddress.toLocaleUpperCase("tr-TR"),
        landmarkText: dir.landmarkText ? dir.landmarkText.toLocaleUpperCase("tr-TR") : "",
        phoneText: formatPosterPhones(p.phone),
        districtName: (p.district?.name || district || city).toLocaleUpperCase("tr-TR"),
      };
    });

    const sortedByDist = [...withDist].sort((a, b) => {
      const da = a.distanceKm ?? Number.POSITIVE_INFINITY;
      const db = b.distanceKm ?? Number.POSITIVE_INFINITY;
      if (da !== db) return da - db;
      return a.raw.name.localeCompare(b.raw.name, "tr");
    });

    const sliced = maxItems > 0 ? sortedByDist.slice(0, maxItems) : sortedByDist;

    if (sortMode === "district") {
      return [...sliced].sort((a, b) => {
        const dc = a.districtName.localeCompare(b.districtName, "tr");
        if (dc !== 0) return dc;
        const da = a.distanceKm ?? Number.POSITIVE_INFINITY;
        const db = b.distanceKm ?? Number.POSITIVE_INFINITY;
        return da - db;
      });
    }
    return sliced;
  }, [pharmacies, userLocation, city, district, sortMode, maxItems]);

  const districtGroups = useMemo(() => {
    const map = new Map<string, typeof enrichedPharmacies>();
    for (const item of enrichedPharmacies) {
      const key = item.districtName || "MERKEZ";
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(item);
    }
    return Array.from(map.entries());
  }, [enrichedPharmacies]);

  const { startText, endText } = useMemo(() => formatDateTr(dutyDate), [dutyDate]);
  const areaHeaderTitle = useMemo(() => {
    const cUp = city.toLocaleUpperCase("tr-TR");
    const dUp =
      district && district !== "Tümü" ? district.toLocaleUpperCase("tr-TR") : "MERKEZ / TÜM İLÇELER";
    const dayUp = (dayLabel || "BUGÜN").toLocaleUpperCase("tr-TR");
    return `${cUp} ${dUp} ${dayUp} NÖBETÇİ ECZANELER`;
  }, [city, district, dayLabel]);

  const handleDownloadPdf = async () => {
    if (enrichedPharmacies.length === 0) return;
    setExportingPdf(true);
    try {
      const W = 1654; // Crisp A4 200 DPI
      const H = 2339;
      const PAD_X = 64;
      const HEADER_H = 190;
      const FOOTER_H = 185;
      const COLS = 3;
      const COL_GAP = 22;
      const ROW_GAP = 14;
      const COL_W = (W - PAD_X * 2 - COL_GAP * (COLS - 1)) / COLS;
      const FONT = '"Plus Jakarta Sans", "Segoe UI", Arial, sans-serif';

      // Load QR image once if available
      let qrImg: HTMLImageElement | null = null;
      if (qrDataUrl) {
        qrImg = await new Promise<HTMLImageElement | null>((resolve) => {
          const img = new Image();
          img.onload = () => resolve(img);
          img.onerror = () => resolve(null);
          img.src = qrDataUrl;
        });
      }

      // Build sequential card items (with optional district banner headers when sortMode === 'district')
      type CardData = {
        rank: number;
        name: string;
        districtName: string;
        distanceLabel: string | null;
        address: string;
        landmark: string;
        phone: string;
      };

      const cards: CardData[] = enrichedPharmacies.map((item, idx) => ({
        rank: idx + 1,
        name: item.raw.name.toLocaleUpperCase("tr-TR"),
        districtName: item.districtName,
        distanceLabel:
          item.distanceKm !== undefined ? formatDistance(item.distanceKm) : null,
        address: item.cleanAddress,
        landmark: item.landmarkText,
        phone: item.phoneText,
      }));

      // Measure card heights accurately on a temp canvas
      const measureCanvas = document.createElement("canvas");
      measureCanvas.width = W;
      measureCanvas.height = 400;
      const mCtx = measureCanvas.getContext("2d")!;

      const cardLayouts = cards.map((card) => {
        const innerW = COL_W - 24;
        mCtx.font = `800 22px ${FONT}`;
        const titleText =
          sortMode === "nearest" ? `#${card.rank} · ${card.name}` : card.name;
        const titleLines = wrapCanvasLines(mCtx, titleText, innerW - (card.distanceLabel ? 72 : 0));

        mCtx.font = `600 16px ${FONT}`;
        const addrLines = wrapCanvasLines(mCtx, card.address, innerW);

        mCtx.font = `600 15px ${FONT}`;
        const lmLines = card.landmark
          ? wrapCanvasLines(mCtx, `(${card.landmark})`, innerW)
          : [];

        const height =
          (sortMode === "district" ? 42 : 24) +
          titleLines.length * 26 +
          6 +
          (sortMode === "nearest" ? 20 : 4) +
          addrLines.length * 21 +
          (lmLines.length > 0 ? lmLines.length * 19 + 4 : 0) +
          10 +
          26 +
          16;

        return { card, titleLines, addrLines, lmLines, height };
      });

      // Paginate into pages cleanly (3 columns left-to-right row flow or balanced columns)
      const BODY_TOP = HEADER_H + 16;
      const BODY_BOTTOM = H - FOOTER_H - 18;
      const MAX_BODY_H = BODY_BOTTOM - BODY_TOP;

      const pages: Array<typeof cardLayouts> = [];
      let currentPage: typeof cardLayouts = [];
      let colHeights = [0, 0, 0];

      // Maintain top-to-bottom rank order across rows of 3 cards for easy nearest scanning
      for (let i = 0; i < cardLayouts.length; ) {
        const row = cardLayouts.slice(i, i + COLS);
        const rowMaxH = Math.max(...row.map((r) => r.height));
        const currentMaxY = Math.max(...colHeights);

        if (currentPage.length > 0 && currentMaxY + rowMaxH > MAX_BODY_H) {
          pages.push(currentPage);
          currentPage = [];
          colHeights = [0, 0, 0];
          continue;
        }

        row.forEach((item, colIdx) => {
          currentPage.push(item);
          colHeights[colIdx] = currentMaxY + rowMaxH + ROW_GAP;
        });
        i += row.length;
      }
      if (currentPage.length > 0) pages.push(currentPage);

      const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });

      pages.forEach((pageCards, pageIdx) => {
        if (pageIdx > 0) pdf.addPage();
        const canvas = document.createElement("canvas");
        canvas.width = W;
        canvas.height = H;
        const ctx = canvas.getContext("2d")!;

        // White paper background
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, W, H);

        // Outer subtle red top trim
        ctx.fillStyle = "#d71920";
        ctx.fillRect(0, 0, W, 10);

        // Header Left: Site link
        ctx.fillStyle = "#111827";
        ctx.font = `800 20px ${FONT}`;
        ctx.fillText("nobetcieczane.life", PAD_X, 64);
        ctx.fillStyle = "#4b5563";
        ctx.font = `600 15px ${FONT}`;
        ctx.fillText("81 İl Canlı Nöbetçi Eczane Rehberi", PAD_X, 90);

        // Header Right: Date & Duty Hours
        ctx.textAlign = "right";
        ctx.fillStyle = "#111827";
        ctx.font = `800 16px ${FONT}`;
        ctx.fillText(`BAŞLANGIÇ: ${startText}`, W - PAD_X, 62);
        ctx.fillText(`BİTİŞ: ${endText}`, W - PAD_X, 90);

        // Header Center Title
        ctx.textAlign = "center";
        ctx.fillStyle = "#003399";
        ctx.font = `900 32px ${FONT}`;
        ctx.fillText(areaHeaderTitle, W / 2, 134);

        ctx.fillStyle = "#b91c1c";
        ctx.font = `800 18px ${FONT}`;
        const subLine =
          sortMode === "nearest"
            ? `KONUMA GÖRE EN YAKINDAN UZAĞA SIRALI LİSTE · SAYFA ${pageIdx + 1}/${pages.length}`
            : `İLÇELERE GÖRE NÖBETÇİ ECZANE LİSTESİ · SAYFA ${pageIdx + 1}/${pages.length}`;
        ctx.fillText(subLine, W / 2, 166);

        // Divider hairline
        ctx.textAlign = "left";
        ctx.strokeStyle = "#cbd5e1";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(PAD_X, HEADER_H);
        ctx.lineTo(W - PAD_X, HEADER_H);
        ctx.stroke();

        // Draw Cards row by row (aligned uniform rows)
        let cursorY = BODY_TOP;
        for (let r = 0; r < pageCards.length; r += COLS) {
          const rowItems = pageCards.slice(r, r + COLS);
          const rowH = Math.max(...rowItems.map((it) => it.height));

          rowItems.forEach((item, colIdx) => {
            const x = PAD_X + colIdx * (COL_W + COL_GAP);
            const y = cursorY;

            // Card box
            ctx.fillStyle = "#ffffff";
            ctx.fillRect(x, y, COL_W, rowH);
            ctx.strokeStyle = "#94a3b8";
            ctx.lineWidth = 1.5;
            ctx.strokeRect(x, y, COL_W, rowH);

            // Top district bar in district-grouped PDF mode
            let textY = y + 30;
            const textX = x + 14;
            const centerColX = x + COL_W / 2;

            if (sortMode === "district") {
              ctx.fillStyle = "#64748b";
              ctx.fillRect(x, y, COL_W, 24);
              ctx.fillStyle = "#ffffff";
              ctx.font = `900 13px ${FONT}`;
              ctx.textAlign = "center";
              ctx.fillText(item.card.districtName, centerColX, y + 17);
              textY = y + 48;
            }

            // Distance badge top-right inside box (in nearest mode)
            if (sortMode === "nearest" && item.card.distanceLabel) {
              ctx.fillStyle = "#fef2f2";
              ctx.fillRect(x + COL_W - 86, y + 6, 80, 24);
              ctx.strokeStyle = "#fecaca";
              ctx.lineWidth = 1;
              ctx.strokeRect(x + COL_W - 86, y + 6, 80, 24);
              ctx.fillStyle = "#b91c1c";
              ctx.font = `800 14px ${FONT}`;
              ctx.textAlign = "center";
              ctx.fillText(item.card.distanceLabel, x + COL_W - 46, y + 23);
            }

            // Pharmacy Name (Red, Centered)
            ctx.textAlign = "center";
            ctx.fillStyle = "#c8102e";
            ctx.font = `900 21px ${FONT}`;
            item.titleLines.forEach((line) => {
              ctx.fillText(
                line,
                sortMode === "nearest" && item.card.distanceLabel
                  ? textX + (COL_W - 96) / 2
                  : centerColX,
                textY
              );
              textY += 26;
            });

            if (sortMode === "nearest") {
              ctx.fillStyle = "#475569";
              ctx.font = `700 14px ${FONT}`;
              ctx.fillText(item.card.districtName, centerColX, textY);
              textY += 20;
            } else {
              textY += 4;
            }

            // Address lines
            ctx.fillStyle = "#111827";
            ctx.font = `600 15px ${FONT}`;
            item.addrLines.forEach((line) => {
              ctx.fillText(line, centerColX, textY);
              textY += 21;
            });

            // Landmark description
            if (item.lmLines.length > 0) {
              textY += 2;
              ctx.fillStyle = "#334155";
              ctx.font = `600 14px ${FONT}`;
              item.lmLines.forEach((line) => {
                ctx.fillText(line, centerColX, textY);
                textY += 19;
              });
            }

            // Full Phone Number at bottom of card (bold, completely unclipped)
            ctx.fillStyle = "#0f172a";
            ctx.font = `900 18px ${FONT}`;
            ctx.fillText(`Tel: ${item.card.phone}`, centerColX, y + rowH - 16);
          });

          cursorY += rowH + ROW_GAP;
        }

        // Footer Divider
        const footerY = H - FOOTER_H;
        ctx.textAlign = "left";
        ctx.strokeStyle = "#cbd5e1";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(PAD_X, footerY);
        ctx.lineTo(W - PAD_X, footerY);
        ctx.stroke();

        // QR Code Left
        if (qrImg) {
          ctx.drawImage(qrImg, PAD_X, footerY + 20, 125, 125);
        }
        ctx.fillStyle = "#334155";
        ctx.font = `700 13px ${FONT}`;
        ctx.fillText("Canlı harita için QR okutun", PAD_X, footerY + 162);

        // Center Banner
        ctx.fillStyle = "#1e3a8a";
        ctx.fillRect(W / 2 - 235, footerY + 38, 470, 88);
        ctx.fillStyle = "#ffffff";
        ctx.textAlign = "center";
        ctx.font = `900 22px ${FONT}`;
        ctx.fillText("NÖBETÇİ ECZANE BULMANIN", W / 2, footerY + 76);
        ctx.font = `900 26px ${FONT}`;
        ctx.fillText("EN KOLAY YOLU", W / 2, footerY + 110);

        // Right Brand Mark
        ctx.textAlign = "right";
        ctx.fillStyle = "#d71920";
        ctx.font = `900 34px ${FONT}`;
        ctx.fillText("NÖBETÇİ ECZANEM", W - PAD_X, footerY + 78);
        ctx.fillStyle = "#111827";
        ctx.font = `800 22px ${FONT}`;
        ctx.fillText("https://nobetcieczane.life", W - PAD_X, footerY + 114);

        const imgData = canvas.toDataURL("image/jpeg", 0.94);
        pdf.addImage(imgData, "JPEG", 0, 0, 210, 297);
      });

      const fileSlug = `${toTurkishSlug(city)}${
        district && district !== "Tümü" ? `-${toTurkishSlug(district)}` : ""
      }-nobetci-eczaneler.pdf`;
      pdf.save(fileSlug);
      toast.success("PDF vitrin çıktısı başarıyla indirildi!");
    } catch (err: any) {
      toast.error(err?.message || "PDF oluşturulurken bir hata oluştu.");
    } finally {
      setExportingPdf(false);
    }
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/75 flex items-start justify-center p-2 sm:p-5 overflow-y-auto printable-modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="Nöbetçi Eczane PDF ve Vitrin Çıktısı"
    >
      <div className="w-full max-w-5xl bg-slate-100 rounded-2xl shadow-2xl border border-slate-300 overflow-hidden my-auto printable-modal-shell">
        {/* Control Bar (Hidden when printing) */}
        <div className="no-print bg-slate-900 text-white px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base sm:text-lg font-black flex items-center gap-2">
              <Printer size={18} className="text-red-400" />
              <span>Nöbetçi Eczane A4 Vitrin Çıktısı &amp; PDF</span>
            </h2>
            <p className="text-xs text-slate-300 mt-0.5">
              Eczane camı, otel resepsiyonu veya evde kullanım için konumdan en yakından uzağa ya da ilçe gruplu PDF çıktısı alın.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer"
            aria-label="Kapat"
          >
            <X size={20} />
          </button>
        </div>

        {/* Options & Actions Bar */}
        <div className="no-print bg-white border-b border-slate-200 px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center p-1 rounded-xl bg-slate-100 border border-slate-200">
              <button
                type="button"
                onClick={() => setSortMode("nearest")}
                className={`px-3 py-1.5 rounded-lg text-xs font-extrabold flex items-center gap-1.5 cursor-pointer transition-all ${
                  sortMode === "nearest"
                    ? "bg-red-600 text-white shadow-xs"
                    : "text-slate-700 hover:text-slate-950"
                }`}
              >
                <MapPin size={13} />
                <span>En Yakından Uzağa</span>
              </button>
              <button
                type="button"
                onClick={() => setSortMode("district")}
                className={`px-3 py-1.5 rounded-lg text-xs font-extrabold flex items-center gap-1.5 cursor-pointer transition-all ${
                  sortMode === "district"
                    ? "bg-red-600 text-white shadow-xs"
                    : "text-slate-700 hover:text-slate-950"
                }`}
              >
                <SortAsc size={13} />
                <span>İlçelere Göre Gruplu</span>
              </button>
            </div>

            <select
              value={maxItems}
              onChange={(e) => setMaxItems(Number(e.target.value))}
              aria-label="Eczane sayısı limiti"
              className="!w-auto !min-h-9 !py-1.5 !px-3 !pr-8 text-xs font-extrabold rounded-xl border border-slate-300 bg-white text-slate-800 cursor-pointer"
            >
              <option value={0}>Tümü ({pharmacies.length} Eczane)</option>
              {pharmacies.length > 9 && <option value={9}>En Yakın 9 Eczane</option>}
              {pharmacies.length > 18 && <option value={18}>En Yakın 18 Eczane (1 Sayfa A4)</option>}
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadPdf}
              disabled={exportingPdf}
              className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white font-black text-xs sm:text-sm flex items-center gap-2 shadow-sm cursor-pointer transition-all"
            >
              {exportingPdf ? <Loader2 size={15} className="animate-spin" /> : <FileDown size={15} />}
              <span>{exportingPdf ? "PDF Hazırlanıyor..." : "PDF İndir (.pdf)"}</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-black text-white font-black text-xs sm:text-sm flex items-center gap-2 shadow-sm cursor-pointer transition-all"
            >
              <Printer size={15} />
              <span>Yazdır (A4)</span>
            </button>
          </div>
        </div>

        {/* Printable A4 Sheet Preview */}
        <div className="p-3 sm:p-6 overflow-x-auto">
          <div
            id="printable-duty-poster-sheet"
            className="bg-white mx-auto shadow-md border border-slate-300 p-5 sm:p-7 text-slate-900"
            style={{ maxWidth: "980px" }}
          >
            {/* Poster Top Accent */}
            <div className="h-1.5 w-full bg-red-600 mb-4 rounded-xs" />

            {/* Poster Header (mirrors official pharmacy board poster structure) */}
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 border-b border-slate-300 pb-4 mb-5">
              <div className="text-left">
                <p className="text-xs font-black text-slate-900">nobetcieczane.life</p>
                <p className="text-[11px] font-semibold text-slate-500">
                  81 İl Canlı Nöbetçi Eczane Rehberi
                </p>
              </div>

              <div className="text-center flex-1">
                <h3 className="text-lg sm:text-xl font-black text-blue-900 tracking-tight leading-snug">
                  {areaHeaderTitle}
                </h3>
                <p className="text-[11px] font-extrabold text-red-700 mt-0.5">
                  {sortMode === "nearest"
                    ? "KONUMA GÖRE EN YAKINDAN UZAĞA SIRALI LİSTE"
                    : "İLÇELERE GÖRE GRUPLANMIŞ NÖBETÇİ ECZANE LİSTESİ"}
                </p>
              </div>

              <div className="text-left sm:text-right text-[10px] font-extrabold text-slate-800 space-y-0.5 shrink-0">
                <p>BAŞLANGIÇ: {startText}</p>
                <p>BİTİŞ: {endText}</p>
              </div>
            </div>

            {/* Poster Body */}
            {sortMode === "district" ? (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-start">
                {districtGroups.map(([distName, items]) => (
                  <div key={distName} className="space-y-2.5">
                    <div className="bg-slate-500 text-white text-center font-black text-xs py-1.5 px-2 tracking-wider uppercase">
                      {distName}
                    </div>
                    {items.map((item, idx) => (
                      <div
                        key={item.raw.id || item.raw.name + idx}
                        className="border border-slate-400 p-2.5 text-center space-y-1 bg-white break-inside-avoid"
                      >
                        <div className="flex items-center justify-center gap-1.5 flex-wrap">
                          <h4 className="text-sm font-black text-red-700 leading-tight">
                            {item.raw.name.toLocaleUpperCase("tr-TR")}
                          </h4>
                          {item.distanceKm !== undefined && (
                            <span className="text-[10px] font-black text-red-800 bg-red-50 border border-red-200 px-1.5 py-0.2">
                              {formatDistance(item.distanceKm)}
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] font-bold text-slate-900 leading-snug">
                          {item.cleanAddress}
                        </p>
                        {item.landmarkText && (
                          <p className="text-[10px] font-semibold text-slate-700 leading-snug">
                            ({item.landmarkText})
                          </p>
                        )}
                        <p className="text-xs font-black text-slate-950 pt-0.5 tabular-nums">
                          Tel: {item.phoneText}
                        </p>
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {enrichedPharmacies.map((item, idx) => (
                  <div
                    key={item.raw.id || item.raw.name + idx}
                    className="border border-slate-400 p-3 text-center flex flex-col justify-between bg-white break-inside-avoid"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-2 border-b border-slate-200 pb-1 mb-1">
                        <span className="text-[11px] font-black text-slate-700">
                          #{idx + 1} · {item.districtName}
                        </span>
                        {item.distanceKm !== undefined && (
                          <span className="text-[10px] font-black text-red-700">
                            {formatDistance(item.distanceKm)}
                          </span>
                        )}
                      </div>
                      <h4 className="text-sm font-black text-red-700 leading-snug">
                        {item.raw.name.toLocaleUpperCase("tr-TR")}
                      </h4>
                      <p className="text-[11px] font-bold text-slate-900 leading-snug">
                        {item.cleanAddress}
                      </p>
                      {item.landmarkText && (
                        <p className="text-[10px] font-semibold text-slate-700 leading-snug">
                          ({item.landmarkText})
                        </p>
                      )}
                    </div>
                    <p className="text-xs font-black text-slate-950 pt-2 mt-2 border-t border-slate-200 tabular-nums">
                      Tel: {item.phoneText}
                    </p>
                  </div>
                ))}
              </div>
            )}

            {/* Poster Bottom Strip (QR Code + Slogan + Brand) */}
            <div className="mt-6 pt-4 border-t border-slate-300 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                {qrDataUrl && (
                  <img
                    src={qrDataUrl}
                    alt="Canlı harita QR kodu"
                    width={76}
                    height={76}
                    className="w-19 h-19 border border-slate-300 p-1 bg-white"
                  />
                )}
                <div className="text-left text-[11px] text-slate-700 font-bold leading-snug">
                  <p className="text-slate-950 font-black">Canlı Haritada Gör</p>
                  <p>Kameranızla QR okutarak</p>
                  <p>en yakın eczaneye yol tarifi alın.</p>
                </div>
              </div>

              <div className="bg-blue-900 text-white px-5 py-2.5 text-center shadow-xs">
                <p className="text-[11px] font-black tracking-wide">NÖBETÇİ ECZANE BULMANIN</p>
                <p className="text-sm font-black tracking-wider">EN KOLAY YOLU</p>
              </div>

              <div className="text-center sm:text-right">
                <div className="inline-flex items-center gap-2">
                  <span className="w-8 h-8 rounded-lg bg-red-600 text-white font-black text-lg flex items-center justify-center">
                    E
                  </span>
                  <div className="text-left leading-none">
                    <p className="text-base font-black text-red-600">NÖBETÇİ ECZANEM</p>
                    <p className="text-xs font-extrabold text-slate-900 mt-0.5">
                      nobetcieczane.life
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
