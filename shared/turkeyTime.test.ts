import { describe, it, expect } from "vitest";
import {
  getIstanbulDateIso,
  getDutyShiftDateIso,
  normalizeTurkishPhone,
  escapeHtml,
  resolveCanonicalRedirect,
} from "./turkeyTime.js";

describe("turkeyTime & canonical utilities", () => {
  it("computes Istanbul calendar date around UTC midnight boundary (UTC+3)", () => {
    // 2026-12-18T22:30:00Z is already 2026-12-19 01:30 in Europe/Istanbul
    const utcLate = new Date("2026-12-18T22:30:00.000Z");
    expect(getIstanbulDateIso(utcLate)).toBe("2026-12-19");

    // 2026-12-18T20:59:59Z is 2026-12-18 23:59:59 in Europe/Istanbul
    const utcBeforeMidnightTr = new Date("2026-12-18T20:59:59.000Z");
    expect(getIstanbulDateIso(utcBeforeMidnightTr)).toBe("2026-12-18");
  });

  it("shifts duty shift date before 09:00 TRT to previous day", () => {
    // 08:30 TRT = 05:30 UTC on Dec 19 -> still Dec 18 shift
    const earlyMorningTr = new Date("2026-12-19T05:30:00.000Z");
    expect(getDutyShiftDateIso(earlyMorningTr)).toBe("2026-12-18");

    // 09:05 TRT = 06:05 UTC on Dec 19 -> new Dec 19 shift
    const afterHandoverTr = new Date("2026-12-19T06:05:00.000Z");
    expect(getDutyShiftDateIso(afterHandoverTr)).toBe("2026-12-19");
  });

  it("normalizes Turkish phone numbers and rejects invalid/empty values", () => {
    expect(normalizeTurkishPhone("0212 555 12 34")).toEqual({
      formatted: "0 (212) 555 12 34",
      telHref: "+902125551234",
      isValid: true,
    });
    expect(normalizeTurkishPhone("+90 532 111 22 33")).toEqual({
      formatted: "0 (532) 111 22 33",
      telHref: "+905321112233",
      isValid: true,
    });
    expect(normalizeTurkishPhone("4440112")).toEqual({
      formatted: "444 01 12",
      telHref: "4440112",
      isValid: true,
    });
    expect(normalizeTurkishPhone("78201").isValid).toBe(false);
    expect(normalizeTurkishPhone("---").isValid).toBe(false);
    expect(normalizeTurkishPhone("").isValid).toBe(false);
  });

  it("escapes untrusted HTML characters safely", () => {
    expect(escapeHtml(`<img src=x onerror="alert('xss')"> & ok`)).toBe(
      "&lt;img src=x onerror=&quot;alert(&#39;xss&#39;)&quot;&gt; &amp; ok"
    );
  });

  it("resolves single-hop 301 canonical redirects for www, http, uppercase, trailing slash, and duplicate aliases", () => {
    expect(
      resolveCanonicalRedirect({
        pathname: "/",
        host: "www.nobetcieczane.life",
        proto: "http",
      })
    ).toBe("https://nobetcieczane.life/");

    expect(
      resolveCanonicalRedirect({
        pathname: "/EN/",
        search: "?utm_source=test",
        host: "www.nobetcieczane.life",
        proto: "https",
      })
    ).toBe("https://nobetcieczane.life/en?utm_source=test");

    expect(
      resolveCanonicalRedirect({
        pathname: "/fr/pharmacie-de-garde-istanbul/",
        host: "www.nobetcieczane.life",
        proto: "http",
      })
    ).toBe("https://nobetcieczane.life/fr/istanbul-pharmacie-de-garde");

    expect(
      resolveCanonicalRedirect({
        pathname: "/deprem-takibi",
        host: "127.0.0.1:3000",
        proto: "http",
      })
    ).toBe("/deprem");

    // Canonical URL on localhost should not redirect
    expect(
      resolveCanonicalRedirect({
        pathname: "/en/antalya/dosemealti-pharmacy-on-duty",
        host: "127.0.0.1:3000",
        proto: "http",
      })
    ).toBeNull();

    expect(
      resolveCanonicalRedirect({
        pathname: "/index.html",
        host: "www.nobetcieczane.life",
        proto: "http",
      })
    ).toBe("https://nobetcieczane.life/");

    expect(
      resolveCanonicalRedirect({
        pathname: "/index.html",
        host: "127.0.0.1:3000",
        proto: "http",
      })
    ).toBe("/");

    // Canonical URL on production host should not redirect
    expect(
      resolveCanonicalRedirect({
        pathname: "/ar/gaziantep-saydaliya-munawaba",
        host: "nobetcieczane.life",
        proto: "https",
      })
    ).toBeNull();
  });
});
