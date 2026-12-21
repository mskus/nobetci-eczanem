import { useEffect, useRef } from "react";
import { isNativeApp } from "@/lib/nativeAndroid";

declare global {
  interface Window {
    adsbygoogle?: Array<Record<string, unknown>>;
  }
}

interface AdSenseUnitProps {
  publisherId: string;
  slotId: string;
  format?: "auto" | "horizontal" | "vertical" | "rectangle";
  fullWidthResponsive?: boolean;
  className?: string;
  minHeight?: number;
}

/**
 * Real Google AdSense unit component that mounts <ins class="adsbygoogle">
 * and safely invokes adsbygoogle.push({}) exactly once per unit instance.
 * Automatically disabled inside native Android/iOS apps (which use Google AdMob SDK).
 */
export function AdSenseUnit({
  publisherId,
  slotId,
  format = "auto",
  fullWidthResponsive = true,
  className = "",
  minHeight = 90,
}: AdSenseUnitProps) {
  const insRef = useRef<HTMLModElement | null>(null);
  const pushedKeyRef = useRef<string>("");
  const native = isNativeApp();

  const cleanPub = publisherId.trim();
  const cleanSlot = slotId.replace(/\D/g, "");
  const unitKey = `${cleanPub}:${cleanSlot}:${format}`;

  useEffect(() => {
    if (native) return;
    if (!cleanPub || !cleanSlot || !insRef.current) return;
    if (pushedKeyRef.current === unitKey) return;

    pushedKeyRef.current = unitKey;
    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    } catch {
      // AdSense script may still be loading or blocked by user adblocker
    }
  }, [cleanPub, cleanSlot, unitKey, native]);

  if (native || !cleanPub || !cleanSlot) return null;

  return (
    <div
      className={`w-full overflow-hidden text-center ${className}`}
      style={{ minHeight: `${minHeight}px` }}
    >
      <ins
        ref={insRef}
        key={unitKey}
        className="adsbygoogle"
        style={{ display: "block", minHeight: `${minHeight}px` }}
        data-ad-client={cleanPub}
        data-ad-slot={cleanSlot}
        data-ad-format={format}
        data-full-width-responsive={fullWidthResponsive ? "true" : "false"}
      />
    </div>
  );
}
