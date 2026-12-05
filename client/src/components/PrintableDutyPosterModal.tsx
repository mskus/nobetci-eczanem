import { useEffect, useMemo, useState } from "react";
import QRCode from "qrcode";
import { jsPDF } from "jspdf";
import { FileDown, Loader2, MapPin, Printer, X } from "lucide-react";
import { toast } from "sonner";
import {
  buildPharmacyDirections,
  fetchNearest26PharmaciesAuto,
  type RawPharmacy,
} from "@/lib/pharmacyService";
import {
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

function buildCompactMapsUrl(p: RawPharmacy): string {
  if (p.hasExactLocation && p.location?.latitude && p.location?.longitude) {
    const lat = Number(p.location.latitude).toFixed(6);
    const lng = Number(p.location.longitude).toFixed(6);
    return `https://maps.google.com/?q=${lat},${lng}`;
  }
  const query = `${p.name} ${p.district?.name || ""} ${p.city?.name || ""}`.trim();
  return `https://maps.google.com/?q=${encodeURIComponent(query)}`;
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
  maxWidth: number,
  maxLines?: number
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
      if (maxLines && lines.length >= maxLines - 1) {
        // Pack remainder on final allowed line
        const rest = [current, ...words.slice(i + 1)].join(" ");
        let trimmed = rest;
        while (trimmed.length > 3 && ctx.measureText(`${trimmed}…`).width > maxWidth) {
          trimmed = trimmed.slice(0, -1).trimEnd();
        }
        lines.push(rest === trimmed ? trimmed : `${trimmed}…`);
        return lines;
      }
    }
  }
  lines.push(current);
  return maxLines ? lines.slice(0, maxLines) : lines;
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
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
  const [loadingNearest, setLoadingNearest] = useState(false);
  const [nearest26, setNearest26] = useState<RawPharmacy[]>([]);
  const [resolvedDate, setResolvedDate] = useState<string | undefined>(dutyDate);
  const [portalQrDataUrl, setPortalQrDataUrl] = useState<string>("");
  const [pharmacyQrMap, setPharmacyQrMap] = useState<Record<string, string>>({});
  const [exportingPdf, setExportingPdf] = useState(false);

  const anchorCoords = useMemo(() => {
    if (userLocation && isUserInSelectedCity(userLocation, city)) {
      return {
        latitude: userLocation.latitude,
        longitude: userLocation.longitude,
        label: "GPS Konumunuz",
      };
    }
    const fallback = getDistrictCoordinates(city, district);
    return {
      latitude: fallback.lat,
      longitude: fallback.lng,
      label: district && district !== "Tümü" ? `${district}, ${city}` : city,
    };
  }, [userLocation, city, district]);

  const sharePageUrl = useMemo(() => {
    const cSlug = toTurkishSlug(city);
    const dSlug = district && district !== "Tümü" ? toTurkishSlug(district) : undefined;
    return `https://nobetcieczane.life${buildLocalizedAreaPath("tr", cSlug, dSlug)}`;
  }, [city, district]);

  // Fetch nearest 26 pharmacies across city/district boundaries when modal opens
  useEffect(() => {
    if (!open) return;
    let active = true;
    setLoadingNearest(true);

    fetchNearest26PharmaciesAuto(
      anchorCoords.latitude,
      anchorCoords.longitude,
      pharmacies
    )
      .then((res) => {
        if (!active) return;
        setNearest26(res.pharmacies.slice(0, 26));
        setResolvedDate(res.date || dutyDate);
      })
      .catch(() => {
        if (!active) return;
        setNearest26(pharmacies.slice(0, 26));
      })
      .finally(() => {
        if (active) setLoadingNearest(false);
      });

    return () => {
      active = false;
    };
  }, [open, anchorCoords.latitude, anchorCoords.longitude, pharmacies, dutyDate]);

  // Generate portal QR code
  useEffect(() => {
    if (!open) return;
    QRCode.toDataURL(sharePageUrl, {
      width: 220,
      margin: 1,
      errorCorrectionLevel: "M",
      color: { dark: "#111827", light: "#ffffff" },
    })
      .then((url) => setPortalQrDataUrl(url))
      .catch(() => {});
  }, [open, sharePageUrl]);

  const posterItems = useMemo(() => {
    return nearest26.slice(0, 26).map((p, idx) => {
      const dir = buildPharmacyDirections(
        p.address || "",
        p.landmark,
        p.addressDescription,
        p.district?.name,
        p.city?.name || city
      );
      const key = p.id || `${p.name}-${idx}`;
      const cityLabel = (p.city?.name || city).toLocaleUpperCase("tr-TR");
      const distLabel = (p.district?.name || "").toLocaleUpperCase("tr-TR");
      const areaLabel = distLabel && distLabel !== cityLabel ? `${distLabel} / ${cityLabel}` : cityLabel;

      return {
        key,
        rank: idx + 1,
        raw: p,
        name: p.name.toLocaleUpperCase("tr-TR"),
        areaLabel,
        distanceLabel: p.distance !== undefined ? formatDistance(p.distance) : null,
        cleanAddress: dir.cleanAddress.toLocaleUpperCase("tr-TR"),
        landmarkText: dir.landmarkText ? dir.landmarkText.toLocaleUpperCase("tr-TR") : "",
        phoneText: formatPosterPhones(p.phone),
        mapsUrl: buildCompactMapsUrl(p),
      };
    });
  }, [nearest26, city]);

  // Generate crisp per-pharmacy Google Maps QR codes
  useEffect(() => {
    if (!open || posterItems.length === 0) return;
    let active = true;

    Promise.all(
      posterItems.map(async (item) => {
        try {
          const dataUrl = await QRCode.toDataURL(item.mapsUrl, {
            width: 140,
            margin: 1,
            errorCorrectionLevel: "M",
            color: { dark: "#111827", light: "#ffffff" },
          });
          return [item.key, dataUrl] as const;
        } catch {
          return [item.key, ""] as const;
        }
      })
    ).then((entries) => {
      if (!active) return;
      const nextMap: Record<string, string> = {};
      for (const [k, v] of entries) {
        if (v) nextMap[k] = v;
      }
      setPharmacyQrMap(nextMap);
    });

    return () => {
      active = false;
    };
  }, [open, posterItems]);

  const { startText, endText } = useMemo(
    () => formatDateTr(resolvedDate || dutyDate),
    [resolvedDate, dutyDate]
  );

  const areaHeaderTitle = useMemo(() => {
    const locUp = anchorCoords.label.toLocaleUpperCase("tr-TR");
    const dayUp = (dayLabel || "BUGÜN").toLocaleUpperCase("tr-TR");
    return `${locUp} · EN YAKIN ${posterItems.length} NÖBETÇİ ECZANE (${dayUp})`;
  }, [anchorCoords.label, dayLabel, posterItems.length]);

  const handleDownloadPdf = async () => {
    if (posterItems.length === 0) return;
    setExportingPdf(true);
    try {
      // Single crisp 200 DPI A4 sheet: 3 columns x 9 rows = 27 cells (26 nearest pharmacies + 1 portal QR cell)
      const W = 1654;
      const H = 2339;
      const PAD_X = 42;
      const HEADER_H = 138;
      const FOOTER_H = 66;
      const COLS = 3;
      const ROWS = 9;
      const COL_GAP = 12;
      const ROW_GAP = 10;
      const COL_W = (W - PAD_X * 2 - COL_GAP * (COLS - 1)) / COLS;
      const BODY_TOP = HEADER_H + 12;
      const BODY_BOTTOM = H - FOOTER_H - 12;
      const ROW_H = (BODY_BOTTOM - BODY_TOP - ROW_GAP * (ROWS - 1)) / ROWS;
      const FONT = '"Plus Jakarta Sans", "Segoe UI", Arial, sans-serif';

      // Preload all QR images
      const [portalQrImg, cardQrImgs] = await Promise.all([
        portalQrDataUrl ? loadImage(portalQrDataUrl) : Promise.resolve(null),
        Promise.all(
          posterItems.map(async (it) => {
            const url = pharmacyQrMap[it.key];
            if (!url) return [it.key, null] as const;
            const img = await loadImage(url);
            return [it.key, img] as const;
          })
        ),
      ]);
      const qrImgLookup = new Map(cardQrImgs);

      const canvas = document.createElement("canvas");
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext("2d")!;

      // White paper background
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, W, H);

      // Top red accent trim
      ctx.fillStyle = "#d71920";
      ctx.fillRect(0, 0, W, 10);

      // Header Left
      ctx.textAlign = "left";
      ctx.fillStyle = "#111827";
      ctx.font = `900 18px ${FONT}`;
      ctx.fillText("nobetcieczane.life", PAD_X, 46);
      ctx.fillStyle = "#475569";
      ctx.font = `700 13px ${FONT}`;
      ctx.fillText("81 İl Canlı Nöbetçi Eczane", PAD_X, 68);

      // Header Right
      ctx.textAlign = "right";
      ctx.fillStyle = "#111827";
      ctx.font = `800 14px ${FONT}`;
      ctx.fillText(`BAŞLANGIÇ: ${startText}`, W - PAD_X, 46);
      ctx.fillText(`BİTİŞ: ${endText}`, W - PAD_X, 68);

      // Header Center Title
      ctx.textAlign = "center";
      ctx.fillStyle = "#003399";
      ctx.font = `900 26px ${FONT}`;
      ctx.fillText(areaHeaderTitle, W / 2, 102);

      ctx.fillStyle = "#b91c1c";
      ctx.font = `800 14px ${FONT}`;
      ctx.fillText(
        "İL VE İLÇE SINIRI OLMAKSIZIN KONUMDAN EN YAKINDAN UZAĞA SIRALI · HER ECZANENİN YANINDA HARİTA QR KODU",
        W / 2,
        125
      );

      // Header divider
      ctx.strokeStyle = "#cbd5e1";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(PAD_X, HEADER_H);
      ctx.lineTo(W - PAD_X, HEADER_H);
      ctx.stroke();

      // Draw all 26 cards in 3x9 grid
      posterItems.forEach((item, index) => {
        const row = Math.floor(index / COLS);
        const col = index % COLS;
        const x = PAD_X + col * (COL_W + COL_GAP);
        const y = BODY_TOP + row * (ROW_H + ROW_GAP);

        // Card border & background
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(x, y, COL_W, ROW_H);
        ctx.strokeStyle = "#94a3b8";
        ctx.lineWidth = 1.5;
        ctx.strokeRect(x, y, COL_W, ROW_H);

        // Top mini strip: #rank + area (left) and distance (right)
        ctx.fillStyle = "#f8fafc";
        ctx.fillRect(x + 1, y + 1, COL_W - 2, 26);
        ctx.strokeStyle = "#e2e8f0";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x, y + 27);
        ctx.lineTo(x + COL_W, y + 27);
        ctx.stroke();

        ctx.textAlign = "left";
        ctx.fillStyle = "#334155";
        ctx.font = `800 12.5px ${FONT}`;
        ctx.fillText(`#${item.rank} · ${item.areaLabel}`, x + 10, y + 18);

        if (item.distanceLabel) {
          ctx.textAlign = "right";
          ctx.fillStyle = "#b91c1c";
          ctx.font = `900 13px ${FONT}`;
          ctx.fillText(item.distanceLabel, x + COL_W - 10, y + 18);
        }

        // Pharmacy Name (Red, Left aligned above address/QR split)
        ctx.textAlign = "left";
        ctx.fillStyle = "#c8102e";
        ctx.font = `900 18px ${FONT}`;
        const nameLines = wrapCanvasLines(ctx, item.name, COL_W - 20, 1);
        ctx.fillText(nameLines[0] || item.name, x + 10, y + 50);

        // Middle Split: Address & Landmark (Left) + Small Google Maps QR Code (Right)
        const qrSize = 98;
        const qrX = x + COL_W - qrSize - 10;
        const qrY = y + 58;
        const addrMaxW = COL_W - qrSize - 28;

        ctx.fillStyle = "#111827";
        ctx.font = `700 13.5px ${FONT}`;
        const addrLines = wrapCanvasLines(ctx, item.cleanAddress, addrMaxW, 4);
        let textY = y + 72;
        addrLines.forEach((line) => {
          ctx.fillText(line, x + 10, textY);
          textY += 17.5;
        });

        if (item.landmarkText && textY < y + ROW_H - 42) {
          ctx.fillStyle = "#475569";
          ctx.font = `600 12px ${FONT}`;
          const maxLmLines = textY < y + ROW_H - 58 ? 2 : 1;
          const lmLines = wrapCanvasLines(ctx, `(${item.landmarkText})`, addrMaxW, maxLmLines);
          lmLines.forEach((line) => {
            ctx.fillText(line, x + 10, textY);
            textY += 15.5;
          });
        }

        // Draw Small Maps QR next to address
        const cardQr = qrImgLookup.get(item.key);
        if (cardQr) {
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(qrX - 2, qrY - 2, qrSize + 4, qrSize + 4);
          ctx.strokeStyle = "#cbd5e1";
          ctx.lineWidth = 1;
          ctx.strokeRect(qrX - 2, qrY - 2, qrSize + 4, qrSize + 4);
          ctx.drawImage(cardQr, qrX, qrY, qrSize, qrSize);

          ctx.textAlign = "center";
          ctx.fillStyle = "#1e3a8a";
          ctx.font = `800 10.5px ${FONT}`;
          ctx.fillText("Harita QR", qrX + qrSize / 2, qrY + qrSize + 13);
        }

        // Bottom Full Phone Bar
        const phoneBarY = y + ROW_H - 30;
        ctx.strokeStyle = "#e2e8f0";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x + 8, phoneBarY);
        ctx.lineTo(x + COL_W - 8, phoneBarY);
        ctx.stroke();

        ctx.textAlign = "left";
        ctx.fillStyle = "#0f172a";
        ctx.font = `900 15.5px ${FONT}`;
        ctx.fillText(`Tel: ${item.phoneText}`, x + 10, y + ROW_H - 10);
      });

      // Slot #27 (bottom-right cell when <= 26 items): Portal Brand & Live Map QR Card
      if (posterItems.length <= 26) {
        const slotIdx = 26;
        const row = Math.floor(slotIdx / COLS);
        const col = slotIdx % COLS;
        const x = PAD_X + col * (COL_W + COL_GAP);
        const y = BODY_TOP + row * (ROW_H + ROW_GAP);

        ctx.fillStyle = "#0f172a";
        ctx.fillRect(x, y, COL_W, ROW_H);

        // Red vertical brand bar inside dark tile
        ctx.fillStyle = "#d71920";
        ctx.fillRect(x, y, COL_W, 8);

        if (portalQrImg) {
          const pQrSize = 118;
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(x + 16, y + (ROW_H - pQrSize) / 2, pQrSize + 8, pQrSize + 8);
          ctx.drawImage(portalQrImg, x + 20, y + (ROW_H - pQrSize) / 2 + 4, pQrSize, pQrSize);
        }

        const copyX = x + 154;
        ctx.textAlign = "left";
        ctx.fillStyle = "#f87171";
        ctx.font = `900 13px ${FONT}`;
        ctx.fillText("7/24 CANLI HARİTA & GPS", copyX, y + 60);

        ctx.fillStyle = "#ffffff";
        ctx.font = `900 24px ${FONT}`;
        ctx.fillText("NÖBETÇİ ECZANEM", copyX, y + 96);

        ctx.fillStyle = "#cbd5e1";
        ctx.font = `700 14px ${FONT}`;
        ctx.fillText("Kameranızla QR okutun,", copyX, y + 128);
        ctx.fillText("en yakın eczaneye tek tıkla", copyX, y + 148);
        ctx.fillText("yol tarifi alın.", copyX, y + 168);

        ctx.fillStyle = "#38bdf8";
        ctx.font = `900 16px ${FONT}`;
        ctx.fillText("nobetcieczane.life", copyX, y + 200);
      }

      // Slim Footer Strip
      const footerY = H - FOOTER_H;
      ctx.strokeStyle = "#cbd5e1";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(PAD_X, footerY);
      ctx.lineTo(W - PAD_X, footerY);
      ctx.stroke();

      ctx.textAlign = "left";
      ctx.fillStyle = "#475569";
      ctx.font = `700 13px ${FONT}`;
      ctx.fillText(
        "Her eczane kartındaki QR kodunu telefon kameranızla okutarak Google Haritalar yol tarifini anında açabilirsiniz.",
        PAD_X,
        footerY + 38
      );

      ctx.textAlign = "right";
      ctx.fillStyle = "#d71920";
      ctx.font = `900 16px ${FONT}`;
      ctx.fillText("nobetcieczane.life · 112 ACİL", W - PAD_X, footerY + 38);

      const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
      const imgData = canvas.toDataURL("image/jpeg", 0.94);
      pdf.addImage(imgData, "JPEG", 0, 0, 210, 297);

      const fileSlug = `${toTurkishSlug(anchorCoords.label)}-en-yakin-26-nobetci-eczane.pdf`;
      pdf.save(fileSlug);
      toast.success("En yakın 26 nöbetçi eczane PDF vitrin çıktısı indirildi!");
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
      aria-label="Nöbetçi Eczane A4 Vitrin Çıktısı & PDF"
    >
      <div className="w-full max-w-6xl bg-slate-100 rounded-2xl shadow-2xl border border-slate-300 overflow-hidden my-auto printable-modal-shell">
        {/* Control Bar (Hidden when printing) */}
        <div className="no-print bg-slate-900 text-white px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base sm:text-lg font-black flex items-center gap-2">
              <Printer size={18} className="text-red-400" />
              <span>Nöbetçi Eczane A4 Vitrin Çıktısı &amp; PDF (En Yakın 26 Eczane)</span>
            </h2>
            <p className="text-xs text-slate-300 mt-0.5">
              Şehir ve ilçe sınırı olmaksızın konumdan en yakından uzağa 26 nöbetçi eczane — her adresin yanında Google Haritalar QR kodu ile.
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

        {/* Action Bar */}
        <div className="no-print bg-white border-b border-slate-200 px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-700">
            <MapPin size={15} className="text-red-600 shrink-0" />
            <span>
              Merkez Konum: <strong className="text-slate-950">{anchorCoords.label}</strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Listelenen: <strong className="text-red-700">{posterItems.length} / 26 Eczane</strong>
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadPdf}
              disabled={exportingPdf || loadingNearest || posterItems.length === 0}
              className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white font-black text-xs sm:text-sm flex items-center gap-2 shadow-sm cursor-pointer transition-all"
            >
              {exportingPdf ? <Loader2 size={15} className="animate-spin" /> : <FileDown size={15} />}
              <span>{exportingPdf ? "PDF Hazırlanıyor..." : "Tek Sayfa A4 PDF İndir"}</span>
            </button>
            <button
              type="button"
              disabled={loadingNearest || posterItems.length === 0}
              onClick={() => window.print()}
              className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-black disabled:opacity-60 text-white font-black text-xs sm:text-sm flex items-center gap-2 shadow-sm cursor-pointer transition-all"
            >
              <Printer size={15} />
              <span>Yazdır (A4)</span>
            </button>
          </div>
        </div>

        {/* Printable A4 Sheet Preview */}
        <div className="p-3 sm:p-5 overflow-x-auto">
          {loadingNearest ? (
            <div className="bg-white rounded-xl border border-slate-300 p-16 text-center space-y-3">
              <Loader2 size={36} className="animate-spin text-red-600 mx-auto" />
              <p className="text-sm font-black text-slate-900">
                Konumdan en yakın 26 nöbetçi eczane ve Harita QR kodları hazırlanıyor...
              </p>
              <p className="text-xs text-slate-500">
                Şehir ve ilçe sınırlarına bakılmaksızın en yakın açık eczaneler sıralanıyor.
              </p>
            </div>
          ) : (
            <div
              id="printable-duty-poster-sheet"
              className="bg-white mx-auto shadow-md border border-slate-300 p-4 sm:p-6 text-slate-900"
              style={{ maxWidth: "1060px" }}
            >
              {/* Poster Top Accent */}
              <div className="h-1.5 w-full bg-red-600 mb-3 rounded-xs" />

              {/* Poster Header */}
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2 border-b border-slate-300 pb-3 mb-4">
                <div className="text-left">
                  <p className="text-xs font-black text-slate-900">nobetcieczane.life</p>
                  <p className="text-[11px] font-semibold text-slate-500">
                    81 İl Canlı Nöbetçi Eczane Rehberi
                  </p>
                </div>

                <div className="text-center flex-1">
                  <h3 className="text-base sm:text-lg font-black text-blue-900 tracking-tight leading-snug">
                    {areaHeaderTitle}
                  </h3>
                  <p className="text-[10px] sm:text-[11px] font-extrabold text-red-700 mt-0.5">
                    İL VE İLÇE SINIRI OLMAKSIZIN KONUMDAN EN YAKINDAN UZAĞA SIRALI · HER ADRESİN YANINDA HARİTA QR KODU
                  </p>
                </div>

                <div className="text-left sm:text-right text-[10px] font-extrabold text-slate-800 space-y-0.5 shrink-0">
                  <p>BAŞLANGIÇ: {startText}</p>
                  <p>BİTİŞ: {endText}</p>
                </div>
              </div>

              {/* 26 Nearest Pharmacies Grid (3 columns x 9 rows + Brand QR Tile) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {posterItems.map((item) => (
                  <div
                    key={item.key}
                    className="border border-slate-400 bg-white flex flex-col justify-between break-inside-avoid"
                  >
                    {/* Card Top Strip */}
                    <div className="bg-slate-50 border-b border-slate-200 px-2.5 py-1 flex items-center justify-between gap-1.5">
                      <span className="text-[10px] font-black text-slate-700 truncate">
                        #{item.rank} · {item.areaLabel}
                      </span>
                      {item.distanceLabel && (
                        <span className="text-[10px] font-black text-red-700 shrink-0 tabular-nums">
                          {item.distanceLabel}
                        </span>
                      )}
                    </div>

                    {/* Card Middle: Name + Address/Landmark (left) & Small Maps QR (right) */}
                    <div className="p-2.5 flex items-start justify-between gap-2 flex-1">
                      <div className="min-w-0 flex-1 text-left space-y-1">
                        <h4 className="text-xs sm:text-[13px] font-black text-red-700 leading-tight">
                          {item.name}
                        </h4>
                        <p className="text-[10.5px] font-bold text-slate-900 leading-snug break-words">
                          {item.cleanAddress}
                        </p>
                        {item.landmarkText && (
                          <p className="text-[9.5px] font-semibold text-slate-600 leading-snug break-words">
                            ({item.landmarkText})
                          </p>
                        )}
                      </div>

                      {pharmacyQrMap[item.key] && (
                        <a
                          href={item.mapsUrl}
                          target="_blank"
                          rel="noreferrer"
                          title={`${item.name} Google Haritalar QR`}
                          className="shrink-0 flex flex-col items-center gap-0.5"
                        >
                          <img
                            src={pharmacyQrMap[item.key]}
                            alt={`${item.name} Harita QR`}
                            width={62}
                            height={62}
                            className="w-[62px] h-[62px] border border-slate-300 p-0.5 bg-white"
                          />
                          <span className="text-[8.5px] font-extrabold text-blue-900 leading-none">
                            Harita QR
                          </span>
                        </a>
                      )}
                    </div>

                    {/* Card Bottom: Full Unclipped Phone */}
                    <div className="px-2.5 py-1.5 border-t border-slate-200 text-left">
                      <p className="text-[11px] font-black text-slate-950 tabular-nums leading-tight">
                        Tel: {item.phoneText}
                      </p>
                    </div>
                  </div>
                ))}

                {/* 27th Cell: Portal Brand & Live Map QR */}
                {posterItems.length <= 26 && (
                  <div className="bg-slate-900 text-white border border-slate-900 p-3 flex items-center gap-3 break-inside-avoid">
                    {portalQrDataUrl && (
                      <img
                        src={portalQrDataUrl}
                        alt="Nöbetçi Eczanem Canlı Harita QR"
                        width={76}
                        height={76}
                        className="w-19 h-19 bg-white p-1 shrink-0"
                      />
                    )}
                    <div className="text-left space-y-1 min-w-0">
                      <p className="text-[9.5px] font-black uppercase tracking-wider text-red-400">
                        7/24 CANLI HARİTA &amp; GPS
                      </p>
                      <p className="text-sm font-black text-white leading-tight">
                        NÖBETÇİ ECZANEM
                      </p>
                      <p className="text-[10px] text-slate-300 leading-snug">
                        QR okutarak canlı haritada en yakın açık eczaneye yol tarifi alın.
                      </p>
                      <p className="text-[11px] font-black text-sky-400">nobetcieczane.life</p>
                    </div>
                  </div>
                )}
              </div>

              {/* Footer Line */}
              <div className="mt-4 pt-2.5 border-t border-slate-300 flex flex-col sm:flex-row items-center justify-between gap-2 text-[10px] font-bold text-slate-600">
                <span>
                  Her eczane kartındaki Harita QR kodunu telefon kameranızla okutarak Google Haritalar yol tarifini anında başlatabilirsiniz.
                </span>
                <span className="font-black text-red-700 shrink-0">
                  nobetcieczane.life · 112 ACİL
                </span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
