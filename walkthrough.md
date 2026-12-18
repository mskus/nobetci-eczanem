# Security Summary

**Reviewed Files**: 22
**Issues Resolved**: 4

### Issues Resolved
| Area | File | Line | What Was Happening | Impact | Status | How It Was Fixed |
|---|---|---|---|---|---|---|
| Exposed API Key Fallback | `server/services/rapidApi.ts` | 3 | A hardcoded RapidAPI key literal was embedded as a fallback constant in source code. | High | Fixed | Removed the hardcoded credential so the service strictly reads `process.env.RAPIDAPI_KEY` and returns HTTP 503 if unset. |
| Missing Auth on Sync Trigger | `server/index.ts` | 1487 | `POST /api/mobile/v1/notify-update` allowed unauthenticated callers to trigger mobile sync revisions whenever `MOBILE_SYNC_WEBHOOK_SECRET` was unset. | Medium | Fixed | Enforced server-side authentication requiring either a verified admin Bearer token or constant-time verification of `x-sync-secret` against `MOBILE_SYNC_WEBHOOK_SECRET`. |
| Unvalidated Origin Header | `server/index.ts` | 1361 | `resolveRequestOrigin` read `host` and `x-forwarded-proto` headers directly without strict format validation when generating mobile bootstrap URLs. | Medium | Fixed | Restricted protocols to `http`/`https` and validated `host` against a strict hostname/port allowlist pattern, falling back to the canonical domain. |
| Unvalidated Route Parameter & Error Leakage | `server/index.ts` | 1682 | `/api/eczaneadresi/eczane/:slug` forwarded arbitrary path parameters upstream, and several public handlers returned raw `err.message` strings on HTTP 500. | Low | Fixed | Added strict alphanumeric/hyphen/underscore validation (`1–120` chars) on `:slug` and sanitized public 500 responses while logging full errors only on the server. |

### Safeguards Verified
| Area | File | How It's Protected |
|---|---|---|
| Database Access Control & Rules | `firestore.rules` | Public reads are restricted to non-sensitive `site_settings` and `mobile_links`; analytics & contact submissions validate schemas, types, and `request.time`; admin writes/reads require verified Firebase Admin authentication (`email_verified == true`) and query limits. |
| Admin Authentication & Storage | `server/services/adminService.ts` | Admin passwords use salted `scrypt` hashing (`timingSafeEqual`), brute-force login rate limiting, short-lived HMAC-SHA256 Bearer tokens, and optional AES-256-GCM at-rest encryption when `ADMIN_ENCRYPTION_KEY` is configured. |
| File Upload & Download Confinement | `server/services/adminService.ts` | Mobile file uploads enforce an allowlist of extensions, 50 MB size limit, sanitized names, and `path.resolve` boundary checks (`baseDir + path.sep`) paired with `Content-Disposition: attachment` and `X-Content-Type-Options: nosniff`. |
| SSR & Client Rendering Safety | `server/services/seoRenderer.ts` | All dynamic text in SSR HTML is escaped (`escapeHtml`), JSON-LD and `window.__SSR_INITIAL_PHARMACIES__` payloads escape `<` (`\u003c`), and admin AdSense/verification head tags strictly allowlist specific metadata names and valid `ca-pub-*` publisher IDs. |
| Dependencies | `package.json` | Direct dependencies `zod`, `express` (`4.22.3`), and `axios` (`1.22.0`) were updated via package installation during this review. |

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

### 2. Unauthenticated Mobile Sync Trigger Blocked (`server/index.ts`)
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
| 2 | `verifyAdminSessionToken` returns `null` and `webhookAuthorized` evaluates to `false` at `server/index.ts:1498` | Both auth checks fail |
| 3 | `if (!adminPayload && !webhookAuthorized)` returns `res.status(401)` before `bumpMobileRevision` runs | **Handled Safely — State unchanged** |

#### Conclusion
**Fix Verified** - Only authenticated admins or requests bearing a valid configured webhook secret can trigger mobile sync updates.

---

### 3. Host / Origin Header Validation (`server/index.ts`)
#### Summary
| Field | Value |
|---|---|
| Issue Type | Untrusted Header Injection |
| Impact | Medium |
| Affected File | `server/index.ts:1361` |
| Test Scenario | Request to `GET /api/mobile/v1/bootstrap` with forged `Host: evil.example/path` and `X-Forwarded-Proto: javascript` |

#### How It Was Fixed
Restricted `rawProto` in `resolveRequestOrigin` strictly to `"http"` or `"https"` and verified `host` matches `^[a-zA-Z0-9.-]+(?::\d{1,5})?$`, falling back to `SITE_ORIGIN`.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Forged `Host` and `X-Forwarded-Proto` arrive at `/api/mobile/v1/bootstrap` | Enters `resolveRequestOrigin(req)` |
| 2 | Protocol check coerces non-`http` scheme to `"https"` and regex fails on `/` in `host` at `server/index.ts:1368` | Validation fails |
| 3 | Returns `SITE_ORIGIN` (`https://nobetcieczane.life`) | **Handled Safely — Malformed origin discarded** |

#### Conclusion
**Fix Verified** - Mobile bootstrap and OpenAPI manifests only emit validated hostnames and `http`/`https` schemes.

---

### 4. Route Slug Validation (`server/index.ts`)
#### Summary
| Field | Value |
|---|---|
| Issue Type | Unvalidated Path Parameter |
| Impact | Low |
| Affected File | `server/index.ts:1682` |
| Test Scenario | Request to `GET /api/eczaneadresi/eczane/..%2F..%2Fadmin` |

#### How It Was Fixed
Added an explicit allowlist regex `/^[a-zA-Z0-9_-]{1,120}$/` check at the route entry before calling `getEczaneAdresiDetail(slug)` and replaced raw exception messages with a static error string.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Request with traversal characters enters `/api/eczaneadresi/eczane/:slug` | Extracted into `slug` |
| 2 | `/^[a-zA-Z0-9_-]{1,120}$/.test(slug)` evaluates to `false` at `server/index.ts:1683` | Rejected at boundary |
| 3 | Responds HTTP `400` without making any upstream fetch | **Handled Safely — Upstream request prevented** |

#### Conclusion
**Fix Verified** - Only well-formed pharmacy slugs are accepted by the detail endpoint.
