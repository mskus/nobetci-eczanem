import { describe, expect, it } from "vitest";
import {
  GOOGLE_TEST_BANNER_ID,
  GOOGLE_TEST_INTERSTITIAL_ID,
  isAdFreeRoute,
  normalizeAdMobUnitId,
  resolveRuntimeAdMobConfig,
  shouldTriggerInterstitial,
} from "./admobService";

describe("admobService helpers", () => {
  it("blocks ads on emergency, legal, error, and admin routes", () => {
    expect(isAdFreeRoute("/en-yakin-hastane")).toBe(true);
    expect(isAdFreeRoute("/ilk-yardim")).toBe(true);
    expect(isAdFreeRoute("/deprem")).toBe(true);
    expect(isAdFreeRoute("/deprem-takibi")).toBe(true);
    expect(isAdFreeRoute("/gizlilik-politikasi")).toBe(true);
    expect(isAdFreeRoute("/privacy-policy")).toBe(true);
    expect(isAdFreeRoute("/kullanim-kosullari")).toBe(true);
    expect(isAdFreeRoute("/terms")).toBe(true);
    expect(isAdFreeRoute("/cerez-politikasi")).toBe(true);
    expect(isAdFreeRoute("/yonetim-kapisi-2026")).toBe(true);
    expect(isAdFreeRoute("/admin/settings")).toBe(true);
    expect(isAdFreeRoute("/404")).toBe(true);

    expect(isAdFreeRoute("/")).toBe(false);
    expect(isAdFreeRoute("/istanbul-nobetci-eczane")).toBe(false);
    expect(isAdFreeRoute("/blog")).toBe(false);
    expect(isAdFreeRoute("/en/pharmacy-near-me")).toBe(false);
  });

  it("validates AdMob ad unit IDs strictly", () => {
    expect(normalizeAdMobUnitId("ca-app-pub-7609934234911329/1234567890")).toBe(
      "ca-app-pub-7609934234911329/1234567890"
    );
    expect(normalizeAdMobUnitId("ca-app-pub-7609934234911329~1234567890")).toBe("");
    expect(normalizeAdMobUnitId("invalid")).toBe("");
    expect(normalizeAdMobUnitId("")).toBe("");
  });

  it("falls back safely to Google test IDs with testMode=true when unconfigured", () => {
    const resolved = resolveRuntimeAdMobConfig(null, {
      bannerId: "",
      interstitialId: "",
      testMode: "false",
    });
    expect(resolved.androidBannerId).toBe(GOOGLE_TEST_BANNER_ID);
    expect(resolved.androidInterstitialId).toBe(GOOGLE_TEST_INTERSTITIAL_ID);
    expect(resolved.testMode).toBe(true);
    expect(resolved.enabled).toBe(true);
  });

  it("prefers valid remote AdMob config over build-time env overrides", () => {
    const resolved = resolveRuntimeAdMobConfig(
      {
        enabled: true,
        androidBannerId: "ca-app-pub-7609934234911329/1111111111",
        androidInterstitialId: "ca-app-pub-7609934234911329/2222222222",
        interstitialEnabled: true,
        interstitialCooldownSec: 60, // clamped to >= 120
        testMode: false,
      },
      {
        bannerId: "ca-app-pub-7609934234911329/9999999999",
        testMode: "true",
      }
    );
    expect(resolved.androidBannerId).toBe("ca-app-pub-7609934234911329/1111111111");
    expect(resolved.androidInterstitialId).toBe("ca-app-pub-7609934234911329/2222222222");
    expect(resolved.interstitialEnabled).toBe(true);
    expect(resolved.interstitialCooldownSec).toBe(120);
    expect(resolved.testMode).toBe(false);
  });

  it("enforces navigation count, cooldown, and route safety for interstitials", () => {
    const baseState = {
      initialized: true,
      enabled: true,
      interstitialEnabled: true,
      interstitialReady: true,
      nonEmergencyNavCount: 3,
      lastShownAtMs: 0,
      cooldownSec: 240,
    };

    expect(shouldTriggerInterstitial(baseState, 500_000, "/blog")).toBe(true);
    expect(shouldTriggerInterstitial({ ...baseState, interstitialEnabled: false }, 500_000, "/blog")).toBe(false);
    expect(shouldTriggerInterstitial({ ...baseState, nonEmergencyNavCount: 2 }, 500_000, "/blog")).toBe(false);
    expect(shouldTriggerInterstitial(baseState, 500_000, "/en-yakin-hastane")).toBe(false);
    expect(shouldTriggerInterstitial(baseState, 500_000, "/")).toBe(false);
    expect(
      shouldTriggerInterstitial({ ...baseState, lastShownAtMs: 400_000 }, 500_000, "/blog")
    ).toBe(false);
    expect(
      shouldTriggerInterstitial({ ...baseState, lastShownAtMs: 200_000 }, 500_000, "/blog")
    ).toBe(true);
  });
});
