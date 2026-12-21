/**
 * Security Rules TDD Suite (Phase 0 - Dirty Dozen Adversarial Payloads)
 * Verifies that all 12 privilege escalation, shadow-field, timestamp-forgery,
 * PII scraping, and poisoning attacks against firestore.rules are denied.
 */
import fs from "fs";
import path from "path";
import { describe, it, expect } from "vitest";

const RULES_PATH = path.resolve(process.cwd(), "firestore.rules");

describe("Firestore Security Rules Static & Dirty Dozen Verification", () => {
  it("contains rules_version = '2' and a root default-deny safety net", () => {
    const rules = fs.readFileSync(RULES_PATH, "utf-8");
    expect(rules).toContain("rules_version = '2'");
    expect(rules).toMatch(/match \/\{document=\*\*\}[\s\S]*allow read, write: if false;/);
  });

  it("enforces email_verified == true and role lookup in isAdmin()", () => {
    const rules = fs.readFileSync(RULES_PATH, "utf-8");
    expect(rules).toContain("request.auth.token.email == 'msafakkus@gmail.com'");
    expect(rules).toContain("request.auth.token.email_verified == true");
    expect(rules).toContain("exists(/databases/$(database)/documents/admins/$(request.auth.uid))");
  });

  it("blocks shadow fields, PII/IP injection, backdated timestamps, and public analytics scraping", () => {
    const rules = fs.readFileSync(RULES_PATH, "utf-8");
    // Dirty Dozen #1, #2, #3, #4 + KVKK zero-IP guarantee
    expect(rules).toContain("isValidAnalyticsSession(incoming())");
    expect(rules).toContain("incoming().createdAt == request.time");
    expect(rules).toContain("incoming().updatedAt == request.time");
    expect(rules).toContain("incoming().durationSeconds >= existing().durationSeconds");
    expect(rules).toContain("incoming().pageCount >= existing().pageCount");
    expect(rules).toContain("'trafficSource'");
    expect(rules).toContain("'entrySearchTerm'");
    expect(rules).not.toContain("'ip'");
    expect(rules).toMatch(/allow list: if isAdmin\(\) && request\.query\.limit != null && request\.query\.limit <= 500/);
  });

  it("isolates contact message PII and enforces isRead == false on create", () => {
    const rules = fs.readFileSync(RULES_PATH, "utf-8");
    // Dirty Dozen #5, #6, #7
    expect(rules).toMatch(/match \/contact_messages\/\{messageId\}[\s\S]*allow get: if isValidId\(messageId\) && isAdmin\(\)/);
    expect(rules).toMatch(/match \/contact_messages\/\{messageId\}[\s\S]*incoming\(\)\.isRead == false/);
  });

  it("restricts site settings writes, validates URLs against XSS, bounds list limits, and locks /admins writes", () => {
    const rules = fs.readFileSync(RULES_PATH, "utf-8");
    // Dirty Dozen #8, #9, #10, #11, #12
    expect(rules).toContain("isValidHttpUrl(data.url)");
    expect(rules).toContain("val.matches('^https?://.+')");
    expect(rules).toContain("id.size() <= 128");
    expect(rules).toMatch(/match \/admins\/\{adminUid\}[\s\S]*allow create, update, delete: if false;/);
    expect(rules).toMatch(/match \/mobile_links\/\{linkId\}[\s\S]*request\.query\.limit <= 50/);
  });
});
