import { useEffect, useRef, useState } from "react";
import { useLocation } from "wouter";
import { extractAdSlotId, isAdExcludedPath, normalizeClientPublisherId } from "@/lib/adsenseService";
import { isNativeApp } from "@/lib/nativeAndroid";

declare global {
  interface Window {
    adsbygoogle?: Array<Record<string, unknown>>;
  }
}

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
}

/**
 * Production-grade Google AdSense unit:
 * - Automatically disabled inside native Android/iOS apps (which use Google AdMob SDK)
 * - Skips excluded admin/error/legal routes automatically
 * - Waits until near viewport (IntersectionObserver) unless eager=true (better LCP & Active View RPM)
 * - Verifies real container width (> 100px) before pushing (eliminates availableWidth=0 TagErrors)
 * - Auto-collapses cleanly when Google marks data-ad-status="unfilled" (zero empty boxes)
 * - Cleanly keys per SPA route transition so navigation never reuses filled <ins> nodes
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
}: AdSenseUnitProps) {
  const [location] = useLocation();
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const insRef = useRef<HTMLModElement | null>(null);
  const pushedKeyRef = useRef<string>("");
  const native = isNativeApp();

  const [inView, setInView] = useState<boolean>(eager);
  const [adStatus, setAdStatus] = useState<"idle" | "filled" | "unfilled">("idle");

  const cleanPub = normalizeClientPublisherId(publisherId);
  const cleanSlot = extractAdSlotId(slotId);
  const excluded = native || isAdExcludedPath(location);
  const unitKey = `${location}:${cleanPub}:${cleanSlot}:${format}:${layout || ""}`;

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

  // Observe Google's data-ad-status attribute to collapse unfilled slots smoothly
  useEffect(() => {
    if (excluded) return;
    const ins = insRef.current;
    if (!ins || typeof MutationObserver === "undefined") return;

    const syncStatus = () => {
      const status = ins.getAttribute("data-ad-status");
      if (status === "unfilled") {
        setAdStatus("unfilled");
      } else if (status === "filled") {
        setAdStatus("filled");
      }
    };

    syncStatus();
    const mo = new MutationObserver(syncStatus);
    mo.observe(ins, { attributes: true, attributeFilter: ["data-ad-status"] });
    return () => mo.disconnect();
  }, [unitKey, excluded]);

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
    : { display: "block", width: "100%", minHeight: `${minHeight}px` };

  return (
    <div
      ref={wrapperRef}
      className={`ad-slot-shell w-full overflow-hidden text-center ${className}`}
      data-ad-wrapper-status={adStatus}
    >
      {showLabel && (
        <span className="block text-[9px] font-semibold uppercase tracking-widest text-slate-400 leading-none mb-1 select-none">
          {label}
        </span>
      )}
      <div
        className="w-full flex items-center justify-center overflow-hidden"
        style={{ minHeight: `${minHeight}px` }}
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
