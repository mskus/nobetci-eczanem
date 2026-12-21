import { describe, it, expect } from "vitest";
import {
  sanitizeSearchTerm,
  sanitizePathname,
  extractReferrerDomain,
  extractSearchQueryFromReferrer,
  classifyTrafficSource,
  inferSearchIntentFromPath,
  buildAnalyticsReport,
  mergeSessionRecords,
  type AnalyticsSessionRecord,
} from "./analyticsSummary";

describe("KVKK-Compliant Analytics Summary Engine", () => {
  it("scrubs emails, phone numbers, TCKN, and URLs from search queries", () => {
    expect(sanitizeSearchTerm("parol 500mg")).toBe("parol 500mg");
    expect(sanitizeSearchTerm("iletişim ali@example.com parol")).toBe("iletişim parol");
    expect(sanitizeSearchTerm("0532 123 45 67 nöbetçi eczane")).toBe("nöbetçi eczane");
    expect(sanitizeSearchTerm("TC 12345678901 kadıköy")).toBe("TC kadıköy");
    expect(sanitizeSearchTerm("https://evil.example/foo?token=secret aspirin")).toBe("aspirin");
    expect(sanitizeSearchTerm("12345678901")).toBe("");
  });

  it("strips query parameters from pathnames and extracts only referrer hostname", () => {
    expect(sanitizePathname("/istanbul/kadikoy-nobetci-eczane?token=abc#top")).toBe(
      "/istanbul/kadikoy-nobetci-eczane"
    );
    expect(extractReferrerDomain("https://www.google.com.tr/search?q=nobetci+eczane", "nobetcieczane.life")).toBe(
      "google.com.tr"
    );
    expect(extractReferrerDomain("https://nobetcieczane.life/en", "nobetcieczane.life")).toBe("direct");
    expect(extractSearchQueryFromReferrer("https://yandex.com.tr/search/?text=kad%C4%B1k%C3%B6y+n%C3%B6bet%C3%A7i+eczane")).toBe(
      "kadıköy nöbetçi eczane"
    );
  });

  it("classifies traffic sources and infers SEO search intent from localized paths", () => {
    expect(classifyTrafficSource({ referrerDomain: "google.com.tr" })).toBe("google_organic");
    expect(classifyTrafficSource({ referrerDomain: "yandex.com.tr" })).toBe("yandex_organic");
    expect(classifyTrafficSource({ referrerDomain: "instagram.com" })).toBe("social");
    expect(classifyTrafficSource({ platform: "android_app" })).toBe("native_app");
    expect(classifyTrafficSource({ utmMedium: "cpc", utmSource: "google" })).toBe("paid_campaign");

    expect(inferSearchIntentFromPath("/istanbul/kadikoy-nobetci-eczane")).toBe("istanbul kadikoy nöbetçi eczane");
    expect(inferSearchIntentFromPath("/en/pharmacy-near-me")).toBe("pharmacy near me (EN)");
    expect(inferSearchIntentFromPath("/en-yakin-hastaneler")).toBe("en yakın hastaneler");
  });

  it("aggregates daily, weekly, monthly, language, device, search and hourly metrics accurately", () => {
    const fixedNow = Date.parse("2026-12-21T18:30:00.000Z"); // 21:30 Turkey time (night shift)
    const sessions: AnalyticsSessionRecord[] = [
      {
        sessionId: "ses_1",
        page: "/istanbul/kadikoy-nobetci-eczane",
        landingPage: "/istanbul/kadikoy-nobetci-eczane",
        city: "İstanbul",
        district: "Kadıköy",
        lang: "tr",
        browserLang: "tr-TR",
        deviceType: "mobile",
        browser: "Chrome",
        os: "Android",
        platform: "android_app",
        screenBucket: "xs",
        trafficSource: "native_app",
        referrerDomain: "direct",
        entrySearchTerm: "kadıköy nöbetçi eczane",
        entrySearchOrigin: "seo_landing",
        siteSearchTerm: "parol",
        pageCount: 3,
        durationSeconds: 120,
        timestamp: "2026-12-21T18:00:00.000Z", // today
      },
      {
        sessionId: "ses_2",
        page: "/en/pharmacy-near-me",
        landingPage: "/en/pharmacy-near-me",
        city: "Antalya",
        lang: "en",
        browserLang: "en-GB",
        deviceType: "desktop",
        browser: "Safari",
        os: "macOS",
        platform: "web",
        screenBucket: "lg",
        trafficSource: "google_organic",
        referrerDomain: "google.com",
        entrySearchTerm: "pharmacy near me antalya",
        entrySearchOrigin: "referrer_query",
        pageCount: 2,
        durationSeconds: 60,
        timestamp: "2026-12-18T10:00:00.000Z", // within 7d and this month
      },
      {
        sessionId: "ses_3",
        page: "/de/apotheke-in-der-naehe",
        landingPage: "/de/apotheke-in-der-naehe",
        city: "Muğla",
        lang: "de",
        browserLang: "de-DE",
        deviceType: "tablet",
        browser: "Safari",
        os: "iOS",
        platform: "pwa",
        screenBucket: "md",
        trafficSource: "yandex_organic",
        referrerDomain: "yandex.com.tr",
        pageCount: 1,
        durationSeconds: 45,
        timestamp: "2026-11-28T08:00:00.000Z", // within 30d, previous month
      },
    ];

    const allReport = buildAnalyticsReport(sessions, "all", fixedNow);
    expect(allReport.kvkkCompliant).toBe(true);
    expect(allReport.totalVisitors).toBe(3);
    expect(allReport.todayVisitors).toBe(1);
    expect(allReport.thisWeekVisitors).toBe(2);
    expect(allReport.thisMonthVisitors).toBe(2);
    expect(allReport.periodPageviews).toBe(6);
    expect(allReport.languages).toEqual({ tr: 1, en: 1, de: 1 });
    expect(allReport.devices).toEqual({ mobile: 1, desktop: 1, tablet: 1 });
    expect(allReport.osBreakdown).toEqual({ Android: 1, macOS: 1, iOS: 1 });
    expect(allReport.platforms).toEqual({ android_app: 1, web: 1, pwa: 1 });
    expect(allReport.dailyTrend).toHaveLength(14);
    expect(allReport.weeklyTrend.length).toBeGreaterThanOrEqual(7);
    expect(allReport.monthlyTrend).toHaveLength(6);
    expect(allReport.hourlyDistribution).toHaveLength(24);
    expect(allReport.siteSearches[0]).toEqual({ term: "parol", count: 1, origin: "site_search" });

    const todayReport = buildAnalyticsReport(sessions, "today", fixedNow);
    expect(todayReport.periodVisitors).toBe(1);
    expect(todayReport.totalVisitors).toBe(3); // global snapshot preserved
    expect(todayReport.languages).toEqual({ tr: 1 });
  });

  it("merges duplicate sessionIds without double counting", () => {
    const merged = mergeSessionRecords(
      [
        {
          sessionId: "ses_dup",
          page: "/",
          landingPage: "/istanbul-nobetci-eczane",
          deviceType: "mobile",
          durationSeconds: 30,
          pageCount: 1,
          timestamp: "2026-12-21T10:00:00.000Z",
        },
      ],
      [
        {
          sessionId: "ses_dup",
          page: "/en-yakin-eczane",
          city: "İstanbul",
          deviceType: "mobile",
          durationSeconds: 95,
          pageCount: 3,
          siteSearchTerm: "majezik",
          timestamp: "2026-12-21T10:02:00.000Z",
        },
      ]
    );
    expect(merged).toHaveLength(1);
    expect(merged[0].durationSeconds).toBe(95);
    expect(merged[0].pageCount).toBe(3);
    expect(merged[0].landingPage).toBe("/istanbul-nobetci-eczane");
    expect(merged[0].siteSearchTerm).toBe("majezik");
  });
});
