# Firestore Security Specification (`security_spec.md`)

## 1. Data Invariants
1. **Default-Deny Safety Net**: Every unlisted path under `/databases/{database}/documents` rejects all reads and writes.
2. **Verified Admin Gate**: Admin privileges (`isAdmin()`) require `request.auth != null` AND either an explicit `/admins/$(request.auth.uid)` document OR the bootstrapped admin email `msafakkus@gmail.com` with `request.auth.token.email_verified == true`. Unverified email claims or client custom claims are strictly rejected.
3. **Analytics Session Integrity**: Public visitors may only create a session matching the document `{sessionId}` (`^[a-zA-Z0-9_-]{1,128}$`), using server timestamp `createdAt == request.time` and `updatedAt == request.time`, and may only update `page`, `city`, `district`, `durationSeconds` (monotonic non-decreasing, capped at `86400`), and `updatedAt == request.time`. Public clients cannot read, list, or delete `/analytics_sessions`.
4. **PII Isolation on Contact Messages**: Visitors may submit `/contact_messages/{messageId}` only with `isRead == false` and `createdAt == request.time`, without extra shadow keys. Only `isAdmin()` can `get`, `list`, update `isRead`, or `delete` messages.
5. **Configuration & Mobile Distribution Hardening**:
   - `/site_settings/{settingId}` allows `get` only for allowlisted public IDs (`adsense_config`, `mobile_app_config`) and strictly denies `list`. Only `isAdmin()` can write, enforcing strict schema validation and `updatedAt == request.time`.
   - `/mobile_links/{linkId}` and `/mobile_files/{fileId}` allow bounded `list` (`request.query.limit <= 50`) and single-doc `get`, while all writes require `isAdmin()`, strict schema keys, and safe URL/path prefixes.
6. **Admin Directory Protection**: `/admins/{adminUid}` cannot be written, listed, or created via client SDKs to prevent self-assigned role escalation.

## 2. The "Dirty Dozen" Adversarial Payloads (Must All Return `PERMISSION_DENIED`)
1. **Shadow Field Injection on Analytics Create**: `/analytics_sessions/s_123` with extra `{ isAdmin: true }` -> rejected by `keys().hasOnly(...)`.
2. **Backdated / Forged Timestamp on Analytics Create**: `/analytics_sessions/s_123` with `createdAt: Timestamp(2020-01-01)` instead of `request.time` -> rejected by `incoming().createdAt == request.time`.
3. **Duration Decrease / Tampering on Analytics Update**: `/analytics_sessions/s_123` updating `durationSeconds` from `120` to `5` or modifying `createdAt` -> rejected.
4. **Public Scraping of Visitor Logs (`list`)**: Unauthenticated or non-admin user running `getDocs(collection(db, 'analytics_sessions'))` -> rejected by `isAdmin()`.
5. **PII Leak (`get`/`list`) on Contact Messages**: Non-admin user reading `/contact_messages/msg_1` -> rejected by `isAdmin()`.
6. **Pre-Marked Read Contact Submission**: Public visitor creating `/contact_messages/msg_2` with `isRead: true` -> rejected (`incoming().isRead == false`).
7. **Unverified Admin Email Spoof**: Signed-in token with `email: 'msafakkus@gmail.com'` and `email_verified: false` reading `/contact_messages` -> rejected by `email_verified == true`.
8. **Arbitrary Site Setting Write by Non-Admin**: Non-admin writing `/site_settings/adsense_config` -> rejected by `isAdmin()`.
9. **XSS / Non-HTTP URL Injection in Mobile Link**: Admin or attacker creating `/mobile_links/l_bad` with `url: "javascript:alert(1)"` -> rejected by `url.matches('^https?://.+')`.
10. **Oversized ID Poisoning (Denial of Wallet)**: Writing `/contact_messages/${'a'.repeat(200)}` -> rejected by `isValidId()` (`<= 128` chars & regex).
11. **Self-Assigned Admin Privilege Escalation**: Signed-in non-admin writing `/admins/{theirUid}` with `{ role: "admin" }` -> rejected (`allow write: if false`).
12. **Unbounded Public List Query on Mobile Links**: Querying `collection(db, 'mobile_links')` without `limit(<= 50)` -> rejected by `request.query.limit != null && request.query.limit <= 50`.
