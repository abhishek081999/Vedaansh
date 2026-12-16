# Vedaansh — data model

**Store:** MongoDB Atlas via Mongoose (`src/lib/db/models/`)  
**Cache:** Upstash Redis (ephemeral calc / atlas / rate limits — not durable domain state)  
**Source of truth:** model files under `src/lib/db/models/`  
**Synced:** 2026-12-16 (`power` role; PaymentRequest, RemedyPractice, NumerologyReading, FeatureRequest and SocialPost documented)

---

## ER overview

```
User ──< Chart ──> ChartCache
  │
  ├──< KundaliMilan      (saved match; own save cap)
  ├──< LalKitabRemedy    (43-day upay tracker; Gold+)
  ├──< RemedyPractice    (planetary / Vastu remedy tracker; Gold+)
  ├──< NumerologyReading (saved numerology readings)
  ├──< PaymentRequest    (manual plan request; invoiced by admin)
  ├──< FeatureRequest    (public requests; voters are user ids)
  ├──< Client            (Platinum CRM; userId = consultant)
  ├──< Subscription      (billing lifecycle)
  ├──< AdminAuditLog     (adminId)
  └──< SocialPost        (createdBy; admin Social Studio)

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
| role | `user` \| `power` \| `admin` | Default `user`. `power` opens the study tools (Remedy Workbench, labs) on any plan; set from the admin user list. The last admin cannot be demoted |
| plan | `free` \| `gold` \| `platinum` | Default `free` |
| planExpiresAt | Date \| null | Past → effective free |
| expiryRemindersSent | string[] (optional) | Plan-expiry reminders already emailed, `<stage>:<expiry ISO>` (last 6). Index `{ plan: 1, planExpiresAt: 1 }` serves the daily job |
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

### RemedyPractice

Planetary remedy tracker (daily beej-mantra japa or weekly fast) and Vastu zone practices (Gold+).

| Field | Type | Notes |
|-------|------|-------|
| userId | ObjectId → User | Required, indexed |
| chartKey | string | Birth meta fingerprint (≤120) |
| practiceId | string | Catalogue id (≤32), e.g. a planet practice or `vastu.<zone>` |
| graha | string | Graha code |
| cadence | `daily` \| `weekly` | |
| weekday | number 0–6 \| null | For weekly fasts |
| startedAt | Date | |
| timeZone | string | IANA zone (default `UTC`); fixes where each day begins |
| days | boolean[] | Only today can be ticked; a missed practice day restarts the run |
| status | `active` \| `completed` \| `abandoned` | |

**Indexes:** `userId`; `{ userId, chartKey, status }`. Model: `src/lib/db/models/RemedyPractice.ts`.

---

### NumerologyReading

| Field | Type | Notes |
|-------|------|-------|
| userId | ObjectId → User | Required, indexed |
| label / personName | string | ≤120 |
| birthDate | string | |
| gender | `male` \| `female` \| `other` | |
| friendshipMode | `bphs` \| `indian` | |
| moolank / bhagyank | number 1–9 | |
| namank | number \| null | |

**Indexes:** `{ userId, createdAt:-1 }`. Model: `src/lib/db/models/NumerologyReading.ts`.

---

### PaymentRequest

A manual plan request: a failed checkout or a payment from outside India. Filed by the user (`/api/payment/request`) or by an admin on their behalf.

| Field | Type | Notes |
|-------|------|-------|
| userId | ObjectId → User | Required, indexed |
| email / name | string | Copied from the user |
| plan / interval | `gold` \| `platinum` · `monthly` \| `yearly` | |
| currency / country | `INR` \| `USD` · string | |
| method | `paypal` \| `wise` \| `upi` \| `bank` \| `other` | |
| reason | `checkout_failed` \| `international` \| `other` | |
| message / failureNote / adminNote | string | |
| status | `pending` \| `invoiced` \| `paid` \| `rejected` | Indexed |
| paidAmount / paidCurrency / transactionId | | Set when marked paid |
| subscriptionId | ObjectId → Subscription \| null | The plan it activated |
| resolvedBy / resolvedAt | string · Date | |

**Indexes:** `userId`; `status`; `{ status, createdAt:-1 }`. Model: `src/lib/db/models/PaymentRequest.ts`.

---

### FeatureRequest

| Field | Type | Notes |
|-------|------|-------|
| userId | ObjectId → User | Author, indexed |
| authorName / title / description | string | |
| category | enum | |
| voters | ObjectId[] | `select: false`; the list API returns only `hasVoted` / `isMine` |
| voteCount | number | |
| status | enum (default `open`) | Declined rows hidden from the public list |
| adminNote | string | |

**Indexes:** `{ status, voteCount:-1, createdAt:-1 }`. Model: `src/lib/db/models/FeatureRequest.ts`.

---

### SocialPost

Admin Social Studio schedule: `templateId`, `params`, `scheduledFor`, `format`, `status`, `caption`, `notes`, `eventRef`, `createdBy` (admin). **Indexes:** `{ scheduledFor, status }`. Model: `src/lib/db/models/SocialPost.ts`.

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
| Chart cache keys (`chartCacheKey`) | Hot calculated chart JSON (gzip when large). Current prefix `v27:chart:…` — bump `CHART_CACHE_VERSION` in `src/lib/redis.ts` when engine output changes |
| `panchang:v10:*` | Daily panchang JSON |
| `atlas:v2:search:*` / `atlas:v2:reverse:*` | Geocode / reverse |
| `horoscope:rashi-daily:v8:*` | Daily Moon-sign horoscope |
| `muhurta:m1days:*` / `muhurta:m1today:*` | Muhurta M1 month calendar and day card (7 days) |
| `eclipses:v1:*` | Eclipse list per UTC day |
| `tz:*` | Timezone lookups |
| `plan:v1:<userId>` | Plan + expiry, 60 s (`src/lib/services/userPlan.ts`) |
| Rate-limit buckets | Abuse control |

Admin cleanup (`CACHE_CLEANUP_PREFIXES`) clears chart, panchang, atlas, and horoscope namespaces. The chart list names v15–v24 and the current version; v25 and v26 keys are not listed but expire within 24 h. See `src/lib/redis.ts`.

---

## Ownership rules

1. Charts and clients are scoped by `userId` — APIs must never return another user’s rows.
2. Public charts: `isPublic` + `slug` only via `/api/chart/public`.
3. Effective plan: `User.plan` + `planExpiresAt` via `getEffectivePlan()` — expired paid → free behavior. `getEffectivePlanForUserId` caches the stored pair for 60 s in Redis (`plan:v1:<userId>`); every code path that writes `plan` / `planExpiresAt` calls `clearPlanCache(userId)`.
4. Account delete (`deleteUserAccount` in `src/lib/services/accountLifecycle.ts`) removes that user’s Chart, ChartCache, KundaliMilan, NumerologyReading, Client, Subscription, LalKitabRemedy, RemedyPractice, PaymentRequest and FeatureRequest rows, takes their id out of other requests' `voters` (and lowers `voteCount`), then the User document and Auth.js `accounts` / `sessions` / adapter `users` rows. Data export includes charts, clients, subscriptions, and saved Kundali Milan matches. `__tests__/security/accountDeletion.test.ts` fails if any model with a `userId` that refers to User is left out of account delete.

---

## Related

- API surface: [API.md](./API.md)
- Entitlements: [`SUBSCRIPTION_MATRIX.md`](../SUBSCRIPTION_MATRIX.md)
- Architecture: [SYSTEM_DESIGN.md](./SYSTEM_DESIGN.md)
