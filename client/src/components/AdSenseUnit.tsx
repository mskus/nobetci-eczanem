import { useEffect, useRef, useState } from "react";
import { useLocation } from "wouter";
import { extractAdSlotId, isAdExcludedPath, normalizeClientPublisherId } from "@/lib/adsenseService";
import { isNativeApp } from "@/lib/nativeAndroid";

declare global {
  interface Window {
    adsbygoogle?: Array<Record<string, unknown>>;
  }
}

export type AdUnitStatus = "idle" | "filled" | "unfilled";

interface AdSenseUnitProps {
  publisherId: string;
  slotId: string;
  format?: "auto" | "horizontal" | "vertical" | "rectangle" | "fluid";
  layout?: "in-article";
  fullWidthResponsive?: boolean;
  className?: string;
  minHeight?: number;
  width?: number;
  eager?: boolean;
  showLabel?: boolean;
  label?: string;
  onStatusChange?: (status: AdUnitStatus) => void;
}

/**
 * Production-grade Google AdSense unit:
 * - Automatically disabled inside native Android/iOS apps (which use Google AdMob SDK)
 * - Skips excluded admin/error/legal routes automatically
 * - Validates strict 8-12 digit slot IDs (rejects invalid/Auto-Ads script fragments)
 * - Verifies real container width (> 100px) before pushing (eliminates availableWidth=0 TagErrors)
 * - Auto-collapses cleanly when Google marks data-ad-status="unfilled" OR fails to render within 4.5s
 *   (zero empty gray boxes while AdSense approval is pending or on preview/adblocked sessions)
 * - Reveals the "Reklam" label only once an ad is actually filled
 */
export function AdSenseUnit({
  publisherId,
  slotId,
  format = "auto",
  layout,
  fullWidthResponsive = true,
  className = "",
  minHeight = 90,
  width,
  eager = false,
  showLabel = true,
  label = "Reklam",
  onStatusChange,
}: AdSenseUnitProps) {
  const [location] = useLocation();
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const insRef = useRef<HTMLModElement | null>(null);
  const pushedKeyRef = useRef<string>("");
  const native = isNativeApp();

  const [inView, setInView] = useState<boolean>(eager);
  const [adStatus, setAdStatus] = useState<AdUnitStatus>("idle");

  const cleanPub = normalizeClientPublisherId(publisherId);
  const cleanSlot = extractAdSlotId(slotId);
  const excluded = native || isAdExcludedPath(location);
  const unitKey = `${location}:${cleanPub}:${cleanSlot}:${format}:${layout || ""}`;

  // Notify parent container when status changes so outer card chrome collapses cleanly
  useEffect(() => {
    if (excluded || !cleanPub || !cleanSlot) {
      onStatusChange?.("unfilled");
      return;
    }
    onStatusChange?.(adStatus);
  }, [adStatus, excluded, cleanPub, cleanSlot, onStatusChange]);

  // Reset state on route/unit change
  useEffect(() => {
    setAdStatus("idle");
    if (eager) {
      setInView(true);
    } else {
      setInView(false);
    }
  }, [unitKey, eager]);

  // Lazy trigger near viewport so below-the-fold ads achieve higher Active View viewability & fast LCP
  useEffect(() => {
    if (eager || inView || excluded || !cleanPub || !cleanSlot) return;
    const node = wrapperRef.current;
    if (!node) return;
    if (typeof IntersectionObserver === "undefined") {
      setInView(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setInView(true);
          observer.disconnect();
        }
      },
      { rootMargin: "320px 0px" }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [eager, inView, excluded, cleanPub, cleanSlot, unitKey]);

  // Observe Google's data-ad-status attribute + rendered iframe height, with unfilled fallback timeout
  useEffect(() => {
    if (excluded || !cleanPub || !cleanSlot) return;
    const ins = insRef.current;
    if (!ins) return;

    const evaluateFill = () => {
      const status = ins.getAttribute("data-ad-status");
      if (status === "unfilled") {
        setAdStatus("unfilled");
        return "unfilled";
      }
      if (status === "filled") {
        setAdStatus("filled");
        return "filled";
      }
      const iframe = ins.querySelector("iframe");
      if (iframe && iframe.getBoundingClientRect().height > 10) {
        setAdStatus("filled");
        return "filled";
      }
      return "idle";
    };

    evaluateFill();

    let mo: MutationObserver | null = null;
    if (typeof MutationObserver !== "undefined") {
      mo = new MutationObserver(() => {
        evaluateFill();
      });
      mo.observe(ins, {
        attributes: true,
        childList: true,
        subtree: true,
        attributeFilter: ["data-ad-status", "style"],
      });
    }

    // If AdSense does not fill within 4.5s after entering viewport (unapproved site, adblocker, no fill), collapse cleanly
    let fallbackTimer: number | null = null;
    if (inView) {
      fallbackTimer = window.setTimeout(() => {
        if (evaluateFill() === "idle") {
          setAdStatus("unfilled");
        }
      }, 4500);
    }

    return () => {
      mo?.disconnect();
      if (fallbackTimer !== null) window.clearTimeout(fallbackTimer);
    };
  }, [unitKey, excluded, cleanPub, cleanSlot, inView]);

  // Safely push to adsbygoogle once visible AND container has a real measurable width
  useEffect(() => {
    if (excluded || !inView || !cleanPub || !cleanSlot) return;
    const ins = insRef.current;
    const wrapper = wrapperRef.current;
    if (!ins || !wrapper) return;
    if (pushedKeyRef.current === unitKey) return;
    if (ins.getAttribute("data-adsbygoogle-status")) {
      pushedKeyRef.current = unitKey;
      return;
    }

    let cancelled = false;
    let resizeObserver: ResizeObserver | null = null;
    let rafId = 0;

    const attemptPush = () => {
      if (cancelled) return false;
      if (pushedKeyRef.current === unitKey) return true;
      const measuredWidth = wrapper.offsetWidth || ins.offsetWidth;
      if (measuredWidth < 100) return false;
      if (ins.getAttribute("data-adsbygoogle-status")) {
        pushedKeyRef.current = unitKey;
        return true;
      }

      pushedKeyRef.current = unitKey;
      try {
        (window.adsbygoogle = window.adsbygoogle || []).push({});
      } catch {
        // AdSense script blocked by user adblocker or already initialized
      }
      return true;
    };

    rafId = window.requestAnimationFrame(() => {
      if (!attemptPush() && typeof ResizeObserver !== "undefined") {
        resizeObserver = new ResizeObserver(() => {
          if (attemptPush()) {
            resizeObserver?.disconnect();
          }
        });
        resizeObserver.observe(wrapper);
      }
    });

    return () => {
      cancelled = true;
      if (rafId) window.cancelAnimationFrame(rafId);
      resizeObserver?.disconnect();
    };
  }, [excluded, inView, cleanPub, cleanSlot, unitKey]);

  if (excluded || !cleanPub || !cleanSlot || adStatus === "unfilled") {
    return null;
  }

  const insStyle: React.CSSProperties = width
    ? { display: "inline-block", width: `${width}px`, height: `${minHeight}px` }
    : { display: "block", width: "100%", minHeight: adStatus === "filled" ? `${minHeight}px` : "1px" };

  return (
    <div
      ref={wrapperRef}
      className={`ad-slot-shell w-full overflow-hidden text-center ${className}`}
      data-ad-wrapper-status={adStatus}
    >
      {showLabel && adStatus === "filled" && (
        <span className="block text-[9px] font-semibold uppercase tracking-widest text-slate-400 leading-none mb-1 select-none">
          {label}
        </span>
      )}
      <div
        className="w-full flex items-center justify-center overflow-hidden"
        style={adStatus === "filled" ? { minHeight: `${minHeight}px` } : undefined}
      >
        <ins
          ref={insRef}
          key={unitKey}
          className="adsbygoogle"
          style={insStyle}
          data-ad-client={cleanPub}
          data-ad-slot={cleanSlot}
          data-ad-format={layout === "in-article" ? "fluid" : format}
          {...(layout === "in-article" ? { "data-ad-layout": "in-article" } : {})}
          {...(!width ? { "data-full-width-responsive": fullWidthResponsive ? "true" : "false" } : {})}
        />
      </div>
    </div>
  );
}
