# Security Summary

**Reviewed Files**: 31
**Issues Resolved**: 7

### Issues Resolved
| Area | File | Line | What Was Happening | Impact | Status | How It Was Fixed |
|---|---|---|---|---|---|---|
| Exposed API Key Fallback | `server/services/rapidApi.ts` | 3 | A hardcoded RapidAPI key literal was embedded as a fallback constant in source code. | High | Fixed | Removed the hardcoded credential so the service strictly reads `process.env.RAPIDAPI_KEY` and returns HTTP 503 if unset. |
| Missing Auth on Sync Trigger | `server/index.ts` | 1487 | `POST /api/mobile/v1/notify-update` allowed unauthenticated callers to trigger mobile sync revisions whenever `MOBILE_SYNC_WEBHOOK_SECRET` was unset. | Medium | Fixed | Enforced server-side authentication requiring either a verified admin Bearer token or constant-time verification of `x-sync-secret` against `MOBILE_SYNC_WEBHOOK_SECRET`. |
| Unvalidated Origin Header | `server/index.ts` | 1361 | `resolveRequestOrigin` read `host` and `x-forwarded-proto` headers directly without strict format validation when generating mobile bootstrap URLs. | Medium | Fixed | Restricted protocols to `http`/`https` and validated `host` against a strict hostname/port allowlist pattern, falling back to `https://nobetcieczane.life`. |
| Unauthenticated Admin Metadata Disclosure | `server/index.ts` | 1666 | `GET /api/admin/auth/status` returned `secretRoute`, `encryptionAtRest`, and `lastLoginAt` to unauthenticated callers. | Medium | Fixed | Restricted unauthenticated responses to only `{ configured, mode }`; full status metadata now requires a valid admin Bearer token. |
| Hidden Admin Route Advertised Publicly | `client/src/components/SiteLayout.tsx`, `client/public/robots.txt`, `server/index.ts` | 636, 3, 277 | The private admin URL was linked in the public site footer and listed verbatim in `robots.txt`. | Low | Fixed | Removed the public footer link and generalized `robots.txt` rules to `Disallow: /yonetim` while preserving `noindex, nofollow` on the route. |
| Repository Environment & Workflow Hygiene | `.env.example`, `.gitignore`, `.github/workflows/deploy.yml`, `deploy.yml` | 4, 12, 42 | `.env.example` pointed to an old `github.io` origin, `.gitignore` only excluded four specific `.env.*.local` names, and a stale duplicate root `deploy.yml` lacked typecheck/test gates. | Low | Fixed | Updated origins to `https://nobetcieczane.life`, blocked all `.env.*` files (except `.env.example`), removed the stale root `deploy.yml`, and fixed `npm test` CI discovery. |
| Unvalidated Route Parameter & Error Leakage | `server/index.ts` | 1650 | `/api/eczaneadresi/eczane/:slug` forwarded arbitrary path parameters upstream, and several public handlers returned raw `err.message` strings on HTTP 500. | Low | Fixed | Added strict alphanumeric/hyphen/underscore validation (`1–120` chars) on `:slug` and sanitized public 500 responses while logging full errors only on the server. |

### Safeguards Verified
| Area | File | How It's Protected |
|---|---|---|
| Repository Secret Hygiene | `.gitignore`, `.env.example`, `server/services/` | Full repository scan confirmed zero hardcoded private API keys, passwords, keystores, or `.env` files in tracked source; `firebase-applet-config.json` contains only Firebase's standard public web client config governed by Firestore Security Rules. |
| Database Access Control & Rules | `firestore.rules` | Public reads are restricted to non-sensitive `site_settings` and `mobile_links`; analytics & contact submissions validate schemas, types, and `request.time`; admin writes/reads require verified Firebase Admin authentication (`email_verified == true`) and query limits. |
| Admin Authentication & Storage | `server/services/adminService.ts` | Admin passwords use salted `scrypt` hashing (`timingSafeEqual`), brute-force login rate limiting, short-lived HMAC-SHA256 Bearer tokens, and optional AES-256-GCM at-rest encryption when `ADMIN_ENCRYPTION_KEY` is configured. |
| HTTP Security Headers & CORS | `server/index.ts` | Sets `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, and `Permissions-Policy: geolocation=(self), camera=(), microphone=()`, and excludes `/api/admin*` and `/api/contact/messages*` from wildcard CORS with `Cache-Control: no-store`. |
| File Upload & Download Confinement | `server/services/adminService.ts` | Mobile file uploads enforce an allowlist of extensions, 50 MB size limit, sanitized names, and `path.resolve` boundary checks (`baseDir + path.sep`) paired with `Content-Disposition: attachment` and `X-Content-Type-Options: nosniff`. |
| SSR & Client Rendering Safety | `server/services/seoRenderer.ts` | All dynamic text in SSR HTML is escaped (`escapeHtml`), JSON-LD and `window.__SSR_INITIAL_PHARMACIES__` payloads escape `<` (`\u003c`), and admin AdSense/verification head tags strictly allowlist specific metadata names and valid `ca-pub-*` publisher IDs. |

## PoC Verification

### 1. Hardcoded Credential Removal (`server/services/rapidApi.ts`)
#### Summary
| Field | Value |
|---|---|
| Issue Type | Exposed Credential Fallback |
| Impact | High |
| Affected File | `server/services/rapidApi.ts:5` |
| Test Scenario | Requesting `GET /api/rapidapi/pharmacies-on-duty/cities` with `RAPIDAPI_KEY` unset |

#### How It Was Fixed
Deleted the hardcoded key constant from `server/services/rapidApi.ts` and updated `getApiKey()` to throw a structured `503` error whenever `process.env.RAPIDAPI_KEY` is empty or missing.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Request enters `GET /api/rapidapi/pharmacies-on-duty/cities` in `server/index.ts` | Calls `getRapidApiCities()` |
| 2 | `getApiKey()` checks `process.env.RAPIDAPI_KEY?.trim()` at `server/services/rapidApi.ts:6` | Finds no environment variable |
| 3 | Throws `{ status: 503, message: "RAPIDAPI_KEY ortam değişkeni tanımlı değil." }` | **Handled Safely — No secret in source or outbound headers** |

#### Conclusion
**Fix Verified** - The RapidAPI service no longer contains any embedded credential and refuses requests cleanly until an environment secret is configured.

---

### 2. Unauthenticated Admin Metadata Disclosure Blocked (`server/index.ts`)
#### Summary
| Field | Value |
|---|---|
| Issue Type | Sensitive Metadata Exposure |
| Impact | Medium |
| Affected File | `server/index.ts:1666` |
| Test Scenario | Unauthenticated `GET /api/admin/auth/status` without an `Authorization: Bearer` header |

#### How It Was Fixed
Updated `GET /api/admin/auth/status` to verify the admin Bearer session token before including `secretRoute`, `encryptionAtRest`, or `lastLoginAt`. Unauthenticated callers only receive `{ success: true, configured, mode }`.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Unauthenticated `GET` arrives at `/api/admin/auth/status` | Calls `extractBearerToken(req)` and `verifyAdminSessionToken` |
| 2 | `isAuthed` evaluates to `false` at `server/index.ts:1668` | Enters public minimal-response branch |
| 3 | Returns `{ success: true, configured, mode }` without `secretRoute` or `lastLoginAt` | **Handled Safely — Admin route and login timestamp hidden** |

#### Conclusion
**Fix Verified** - Unauthenticated visitors can no longer enumerate the private admin path or inspect last login timestamps via the status API.

---

### 3. Hidden Admin Route Disclosure Removed (`SiteLayout.tsx`, `robots.txt`, `server/index.ts`)
#### Summary
| Field | Value |
|---|---|
| Issue Type | Private Route Enumeration |
| Impact | Low |
| Affected File | `client/src/components/SiteLayout.tsx:633`, `client/public/robots.txt:8`, `server/index.ts:277` |
| Test Scenario | Crawling the public footer HTML and `GET /robots.txt` to discover the hidden admin panel path |

#### How It Was Fixed
Removed the public footer link to the admin route in `SiteLayout.tsx` and replaced exact path rules in both static and dynamic `robots.txt` files with the generic prefix `Disallow: /yonetim`.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Visitor or bot fetches homepage HTML and `GET /robots.txt` | Parses footer links and `Disallow` entries |
| 2 | Footer renders only legal and contact links (`SiteLayout.tsx:621-635`); `robots.txt` returns `Disallow: /yonetim` | Exact admin slug is absent from both outputs |
| 3 | Direct visits to the admin route still receive `noindex, nofollow` from `seoRenderer.ts` | **Handled Safely — Private path not advertised or indexed** |

#### Conclusion
**Fix Verified** - Automated crawlers and casual visitors are no longer handed the exact hidden admin URL via public navigation or `robots.txt`.

---

### 4. Unauthenticated Mobile Sync Trigger Blocked (`server/index.ts`)
#### Summary
| Field | Value |
|---|---|
| Issue Type | Missing Authentication Check |
| Impact | Medium |
| Affected File | `server/index.ts:1487` |
| Test Scenario | Unauthenticated `POST /api/mobile/v1/notify-update` without Bearer token or `x-sync-secret` |

#### How It Was Fixed
Updated `POST /api/mobile/v1/notify-update` to check both `verifyAdminSessionToken(extractBearerToken(req))` and constant-time comparison (`crypto.timingSafeEqual`) against `process.env.MOBILE_SYNC_WEBHOOK_SECRET`, rejecting requests if neither succeeds.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Unauthenticated `POST` arrives at `/api/mobile/v1/notify-update` | Handler evaluates credentials |
| 2 | `verifyAdminSessionToken` returns `null` and `webhookAuthorized` evaluates to `false` | Both auth checks fail |
| 3 | Returns `res.status(401)` before `bumpMobileRevision` runs | **Handled Safely — State unchanged** |

#### Conclusion
**Fix Verified** - Only authenticated admins or requests bearing a valid configured webhook secret can trigger mobile sync updates.
