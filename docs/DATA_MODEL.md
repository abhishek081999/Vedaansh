# Vedaansh — data model

**Store:** MongoDB Atlas via Mongoose (`src/lib/db/models/`)  
**Cache:** Upstash Redis (ephemeral calc / atlas / rate limits — not durable domain state)  
**Source of truth:** model files under `src/lib/db/models/`  
**Synced:** 2026-12-04 (no schema change; plan cache and shared connection pool noted)

---

## ER overview

```
User ──< Chart ──> ChartCache
  │
  ├──< KundaliMilan      (saved match; own save cap)
  ├──< LalKitabRemedy    (43-day upay tracker; Gold+)
  ├──< Client            (Platinum CRM; userId = consultant)
  ├──< Subscription      (billing lifecycle)
  └──< AdminAuditLog     (adminId)

BillingConfig          (singleton key: "default")
```

`Chart` and `ChartCache` are both defined in `src/lib/db/models/Chart.ts`.

---

## Collections

### User

| Field | Type | Notes |
|-------|------|-------|
| email | string | **unique**, lowercase |
| name, image | string / null | |
| role | `user` \| `admin` | Default `user` |
| plan | `free` \| `gold` \| `platinum` | Default `free` |
| planExpiresAt | Date \| null | Past → effective free |
| passwordHash | string \| null | `select: false` |
| oauthProvider / oauthId | google \| apple \| null | Compound index |
| emailVerified, verification*, reset* | tokens / dates | |
| devices[] | fingerprint, UA, lastSeen, ip | Cap ~3 in product logic |
| preferences | ayanamsha, chart style, houses, nodes, karaka, language, show* | |
| razorpayCustomerId | string \| null | |
| brandName / brandLogo | string \| null | Platinum white-label |
| defaultChartId | ObjectId → Chart \| null | |

**Indexes:** unique `email`; `{ oauthProvider, oauthId }`

---

### Chart

Birth data stored as **strings** for date/time precision (`YYYY-MM-DD`, `HH:MM:SS`).

| Field | Type | Notes |
|-------|------|-------|
| userId | ObjectId → User \| null | null = anonymous save |
| name, birthDate, birthTime, birthPlace | strings | |
| latitude, longitude, timezone | number / IANA | |
| gender | male \| female \| other | |
| settings | ChartSettings (Mixed) | |
| isPublic / isPersonal | boolean | Personal = own birth chart |
| slug | string \| null | **unique sparse** (public share) |
| notes[] | content + createdAt | |
| tags[] | string | |
| views, lastViewedAt | number / Date | |
| cachedDataId | ObjectId → ChartCache \| null | |

**Indexes:** `userId`; `isPersonal`; `{ userId, isPersonal }`; `{ userId, createdAt:-1 }`; `{ userId, tags }`; `{ isPublic, createdAt:-1 }`; text on `name` / `birthPlace` / `tags`; unique sparse `slug`

---

### KundaliMilan

A saved match. Birth details for both people are stored; the charts are recalculated when the match is opened.

| Field | Type | Notes |
|-------|------|-------|
| userId | ObjectId → User | Required |
| name | string | Default `Person A & Person B` |
| roleA / roleB | boy \| girl | Ashtakoot direction |
| ganaSchool | classical \| parampara | |
| gunaTotal | number | Score at save time, 0–36 |
| personA / personB | birth details | name, date, time, place, lat, lng, timezone, gender, settings |

**Indexes:** `{ userId, createdAt:-1 }`

Deleted with the user account. Counted on its own save cap (20 / 200 / unlimited), separate from natal charts.

---

### LalKitabRemedy

43-day Lal Kitab remedy progress (Gold+). One active remedy per planet per `chartKey`.

| Field | Type | Notes |
|-------|------|-------|
| userId | ObjectId → User | Required |
| chartId | ObjectId → Chart \| null | When the natal chart is saved |
| chartKey | string | Birth meta fingerprint for unsaved charts |
| upayId | string | Catalogue id (e.g. `Su.water`) |
| planet | string | Graha code |
| startedAt | Date | |
| timeZone | string | IANA zone saved at start (default `UTC`); fixes where each tracker day begins |
| days | boolean[] | Length = planned days (usually 43). Only today's day (calendar day in `timeZone`) can be ticked; a missed day forces a restart |
| status | `active` \| `completed` \| `abandoned` | |

**Indexes:** `{ userId, chartKey, status }`; `{ userId, chartId }`

Model: `src/lib/db/models/LalKitabRemedy.ts`.

---

### ChartCache

Separate from Chart so the chart document stays lean. Large `ChartOutput` blobs live here (and separately in Redis for hot calc). The Mongoose model is exported from `src/lib/db/models/Chart.ts`, not a separate file.

| Field | Type | Notes |
|-------|------|-------|
| chartId | ObjectId → Chart | |
| ayanamsha | string | |
| version | number | Default `20` (align with Redis `CHART_CACHE_VERSION`); Redis key prefix is the live invalidator |
| data | ChartOutput (Mixed) | Full calculated chart |
| expiresAt | Date | TTL index (`expireAfterSeconds: 0`) |

**Indexes:** `chartId`; `{ chartId, ayanamsha }`; TTL on `expiresAt`

---

### Client (Platinum CRM)

| Field | Type | Notes |
|-------|------|-------|
| userId | ObjectId → User | Consultant (required) |
| name, email?, phone?, gender? | | |
| birthDate/Time/Place, lat/lng, timezone | | Same pattern as Chart |
| tags[], notes[], remedies[] | CRM metadata | Note categories; remedy status |
| status | active \| inactive \| prospective | |
| lastSessionAt, nextSessionAt, totalSessions | | |
| preferredSettings | Partial ChartSettings | Per-client overrides |

**Indexes:** `userId`; text `name`/`email`/`tags`; `{ userId, lastSessionAt:-1 }`; `{ userId, createdAt:-1 }`

---

### Subscription

| Field | Type | Notes |
|-------|------|-------|
| userId | ObjectId → User | |
| plan | gold \| platinum | |
| provider | razorpay \| manual | Live checkout: Razorpay; manual = invoice recorded by an admin |
| providerSubscriptionId | string | **unique** |
| providerCustomerId, providerPlanId | string | |
| status | active \| cancelled \| expired \| past_due \| trialing \| pending \| refunded | |
| interval | monthly \| yearly | |
| currentPeriodStart / End | Date | |
| cancelAtPeriodEnd, cancelledAt | | |
| amount, currency | paise/cents; INR \| USD \| EUR | |
| grantedPlan | gold \| platinum \| null | Plan this payment set on the user. Null: plan left unchanged |
| planAppliedAt, couponCountedAt, welcomeEmailSentAt | Date | Activation steps done. Missing on older records |
| events[] | last ~10 payment events | IDs and amounts only |

**Indexes:** `userId`; unique `providerSubscriptionId`; `{ userId, status }`; `currentPeriodEnd`

---

### BillingConfig

Singleton admin-editable pricing / coupons.

| Field | Type | Notes |
|-------|------|-------|
| key | `'default'` | **unique** |
| offersEnabled | boolean | |
| prices | gold/platinum monthly/yearly + paise | Overrides defaults in `pricing.ts` |
| coupons[] | code, type percent\|fixed, limits, plans, intervals | |

---

### AdminAuditLog

| Field | Type | Notes |
|-------|------|-------|
| adminId | ObjectId → User | |
| adminEmail | string | |
| action | string | |
| targetType / targetId | string \| null | |
| metadata | Mixed | |
| createdAt | Date | No updatedAt |

**Indexes:** `adminId`; `action`; `{ createdAt:-1 }`

---

## Redis (not Mongo)

| Pattern | Purpose |
|---------|---------|
| Chart cache keys (`chartCacheKey`) | Hot calculated chart JSON (gzip when large). Current prefix `v20:chart:…` — bump `CHART_CACHE_VERSION` in `src/lib/redis.ts` when engine output changes |
| `panchang:v8:*` | Daily panchang JSON |
| `atlas:v2:search:*` / `atlas:v2:reverse:*` | Geocode / reverse |
| `horoscope:rashi-daily:v7:*` | Daily Moon-sign horoscope |
| `tz:*` | Timezone lookups |
| `plan:v1:<userId>` | Plan + expiry, 60 s (`src/lib/services/userPlan.ts`) |
| Rate-limit buckets | Abuse control |

Admin cleanup (`CACHE_CLEANUP_PREFIXES`) clears chart (all known versions), panchang, atlas, and horoscope namespaces. See `src/lib/redis.ts`.

---

## Ownership rules

1. Charts and clients are scoped by `userId` — APIs must never return another user’s rows.
2. Public charts: `isPublic` + `slug` only via `/api/chart/public`.
3. Effective plan: `User.plan` + `planExpiresAt` via `getEffectivePlan()` — expired paid → free behavior. `getEffectivePlanForUserId` caches the stored pair for 60 s in Redis (`plan:v1:<userId>`); every code path that writes `plan` / `planExpiresAt` calls `clearPlanCache(userId)`.
4. Account delete (`deleteUserAccount` in `src/lib/services/accountLifecycle.ts`) removes that user’s Chart, ChartCache, KundaliMilan, Client, and Subscription rows, then the User document and Auth.js `accounts` / `sessions` / adapter `users` rows. Data export includes charts, clients, subscriptions, and saved Kundali Milan matches.

---

## Related

- API surface: [API.md](./API.md)
- Entitlements: [`SUBSCRIPTION_MATRIX.md`](../SUBSCRIPTION_MATRIX.md)
- Architecture: [SYSTEM_DESIGN.md](./SYSTEM_DESIGN.md)
