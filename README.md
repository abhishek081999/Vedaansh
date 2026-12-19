# Vedaansh — Vedic Jyotish Platform

> **Next.js 16 · TypeScript · MongoDB · Mongoose · NextAuth.js v5 · sweph**  
> **Free · Gold (₹168/mo · ₹1,443/yr) · Platinum (₹336/mo · ₹2,888/yr)**  
> Default list prices from `src/lib/subscription/pricing.ts` (admin `BillingConfig` may override).

A full-featured Vedic astrology (Jyotish) web platform in TypeScript: arc-second ephemeris, dashas, divisional charts, Ashtakavarga, Shadbala, muhurta, SVG chakras — powered by Swiss Ephemeris via the **`sweph`** npm package.

**Status:** v2.8.0 live. Public Hindi (`/hi/...`) is complete; admin / Social Studio stay English. Remaining: further locales.

**Docs:** [`docs/README.md`](./docs/README.md) — system design, API, data model, product, runbook, testing, ADRs. When versions disagree, trust `package.json` and live code.

---

## Tech Stack

| Layer | Technology | Version (from `package.json`) |
|---|---|---|
| Framework | Next.js (App Router) | 16.5.2 |
| UI | React | 19.3.1 |
| Language | TypeScript | ^5.4.5 · Node ≥ 24 |
| Ephemeris | sweph (Swiss Ephemeris) | ^2.10.4 |
| Database | MongoDB Atlas + Mongoose | driver ^7.10.0 / Mongoose 9.13.6 |
| Auth | NextAuth.js v5 | ^5.0.0-beta.32 |
| Cache / rate limits | @upstash/redis | ^1.38.0 |
| Geo / Atlas | Photon + Open-Meteo / Nominatim + Redis + `tz-lookup` | — |
| Styling | Custom CSS + Tailwind | ^4.1.11 |
| Validation | Zod | 4.6.7 |
| Payments | Razorpay (live) | ^2.9.6 |
| Video / Reels | Remotion 4 | ^4.0.548 |
| Email | Resend | ^6.45.0 |
| Testing | Vitest | ^4.1.8 |
| Deploy | Render (`render.yaml`) | see [docs/SECURITY_DEPLOY.md](docs/SECURITY_DEPLOY.md) |
| Edge / gates | `src/proxy.ts` | Auth, plan routes, CSP nonces |

---

## Subscription Tiers

Canonical plans: `free` | `gold` | `platinum`. Enforcement matrix: [`SUBSCRIPTION_MATRIX.md`](./SUBSCRIPTION_MATRIX.md).

### Free

| Feature | Detail |
|---|---|
| **Chart styles** | North Indian, South Indian, Sarvatobhadra — transit overlay |
| **Grahas** | Navagraha with DMS, nakshatra, pada, dignity, combustion, avastha |
| **Vargas** | 16 Shodashavarga in UI (engine has full 42; Platinum unlocks full suite) |
| **Dashas** | Vimshottari, Yogini, Kalachakra, Chara/Jaimini, Ashtottari |
| **Strengths** | Arudhas, Shadbala, Vimsopaka, Ashtakavarga, yogas |
| **Panchang** | Daily + monthly calendar; timings (Choghadiya, Rahu Kalam, etc.) |
| **Tools** | Kundali Milan (Ashtakoot, dosha, charts), relationship and marriage preview, career and profession preview, finance and wealth preview (bands, yoga names, today's market sky), match-making and married-life preview, Interpretation hub teaser (overview + 3 themes), AI prompt export (all calculations + topic methods), Tattva overview teaser, Prashna M1 (horary chart, book-chapter Essentials, share links) and Satpanchasika, Jaimini, Nadi (chart, positions, houses, dasha, BSP years), Lal Kitab (Teva, overview, signs-in-life checker, one remedy), ACG, Vastu preview, Nakshatra lab (birth star, Navtara, Kota natal, timing teasers), Numerology, Naamkaran overview |
| **Library** | Save up to **20** charts and **20** Kundali Milan matches (separate caps); public share; notes; JHD/SJS import; location search |

### Gold — ₹168/month or ₹1,443/year

Everything in Free, plus:

| Feature | Detail |
|---|---|
| **Chart library** | Save up to **200** charts and **200** Kundali Milan matches |
| **PDF / HTML export** | `/api/chart/export` (also gated in `src/proxy.ts`); the dossier includes a wealth chapter |
| **Finance & Wealth** | Full `/finance` desk: every reason and data table, money timeline, money windows, Varshaphal year, KP, the 30-day market sky calendar, and money remedies with muhurta dates |
| **Muhurta** | Full `/muhurta` + `/api/muhurta/*` (Gold+): M1 activity engine (day card, month calendar, vetoes and doshas) and the M2 finder |
| **Transit (gochar)** | Forecast, Sade Sati, Aspects, Nadi transit triggers (`/transit/nadi`), Bi-wheel and Calendar; Overview, Roadmap, Live Transit, Moon Passages and Eclipses stay free |
| **AI prompt (full)** | Chart AI prompt also carries Interpretation hub notes and Vedaansh engine readings per topic (career, marriage, love, personality, wealth D4, spirituality) |
| **UI depth** | Full Interpretation hub (planets, houses, rashis, strength charts, transit, dasha), full dasha “More”, Cosmic Weather, Vastu, SBC, Prashna Kerala/Vedic/KP, Nakshatra profession/medical, Kota transit overlay, slow transits, star birthdays, planetary panels, relationship and marriage, career and profession, Tattva (full), Naamkaran (full), Kundali Milan match-making, married life, All Sections, and print (see matrix) |

### Platinum — ₹336/month or ₹2,888/year

Everything in Gold, plus:

| Feature | Detail |
|---|---|
| **Vargas** | Full **42**-suite |
| **Library** | Unlimited chart and Kundali Milan saves |
| **White-label** | `brandName` / `brandLogo` on public share + exports |
| **Client CRM** | `/clients` + `/api/clients`; each client card has a finance tab (money bands, wealth yogas, next strong period, one-click remedy) |
| **Email charts** | `/api/chart/send-email` |
| **Bulk ZIP export** | `/api/chart/bulk-export` |

Bulk XLSX import is available to any authenticated user until the plan save cap is reached.

---

## Highlights (v2.8.x)

- Bharatiya Jyotish (`/bharatiya-jyotish`): a personal reading by life area with reasons, dasha timing, remedies and the chart houses behind each result (Free brief; full on Gold+)
- 300 Yogas: every chart checked against 300 classical combinations, with rule, result and meaning (all plans; hub section on Gold+)
- Workspace cards you can show, hide and reorder: Coming up, Notes, Chart Highlights, Jaimini and Varshaphal snapshots, Quick Actions; keyboard shortcuts (`?`)
- 42 varga schemes on Platinum, with D2 Uma Shankar hora
- Muhurta M1 (`/muhurta`, Gold+): a new activity-by-activity muhurta engine with a day card and month calendar; the earlier finder stays as M2
- Transit Overview (`/transit/overview`) and a deeper gochar reading (Vedha for all planets, Vipareeta Vedha, Kakshya, Chandrabala / Tarabala, Arudha and dasha-lord views); Nadi transit triggers (Gold+)
- Bhrigu Saral Paddhati (BSP) years in Nadi and Houses, with likely months, a family view and calibration from lived years
- Prashna M1: horary chart with Essentials tabs for each book chapter, class notes, share links and a saved-prashna library
- Learn pages (`/learn`): 27 nakshatras, 12 ascendants and 9 planets, in English and Hindi
- Study tools for the `power` role and admins: Remedy Workbench and seven labs (Yogini, Medical, Profession, Spiritual, Rashi Yatra, Marriage, Child)
- Sarvatobhadra Chakra, Prashna, Jaimini, Nadi Astrology, KP significators, Vastu, ACG, Naamkaran (name prediction)
- Nakshatra lab (`/nakshatra`): Kota Chakra (Swami / Pala), Life Journey, Slow Transits, Star Birthday, Latta, Ghatak, Name Letters, Navtara, Taramandal, Best Days, and guidance tabs
- Lal Kitab (`/lal-kitab`): Teva, 108 planet-in-house readings, doshas, rin, remedies and finder, Varshphal, 35-year cycle, Teva correction, 43-day tracker (Free teasers; full on Gold+)
- Saved Kundali Milan library on My Charts (same 20 / 200 / unlimited caps as natal charts)
- Relationship and marriage, career and profession (Free preview; full reading on Gold+)
- Finance & Wealth (`/finance`): wealth chart with D2 / D11 and lenses, money snapshot, wealth yogas with cancellations, money houses, Indu / Hora / Shree Lagna, Jaimini, Ashtakavarga, KP, 20-year money timeline, 24 months of money windows, Varshaphal sahams, Brihat Samhita market sky, and money remedies (Free preview; full on Gold+)
- Interpretation hub (Free overview teaser; full multi-section reading on Gold+)
- AI prompt export: copy any chart as one Markdown prompt for ChatGPT, Claude or Gemini — calculations, graha drishti, Shadbala in rupas, dashas, plus topic studies (personality and mind (default), career, love life, marriage, wealth, health, education, children, spirituality, Lal Kitab). Free: data + method; Gold+: engine readings too
- Social Studio (admin Instagram packs) + Remotion CLI for HQ Reels
- Cosmic roadmap `/roadmap` and time scrubber `/scrubber`
- PWA (Serwist) + Android TWA packaging
- Atlas via Photon / Open-Meteo / Nominatim + Redis (not local SQLite)
- Admin: users, charts, revenue, billing, audit, broadcast, cleanup

---

## Calculation engine

Pure TypeScript under `src/lib/engine/` (265 top-level modules, 779 files in all, plus folders such as `dasha/`, `finance/`, `jaimini/`, `nadi/`, `lalKitab/`, `muhurtaM1/`, `numerology/`, `remedyWorkbench/` and the study labs `childLab/`, `marriageLab/`, `medicalLab/`, `professionLab/`, `rashiYatra/`, `spiritualLab/`, `yoginiLab/`). No React / Mongo / Redis / NextAuth imports. Orchestrator: `calculateChart()` → `ChartOutput`.

| Area | Examples |
|---|---|
| Time / space | JD, sunrise, timezone |
| Ephemeris | `sweph` wrapper, ayanamsha, sidereal, nodes, upagrahas |
| Houses / structure | Whole sign / Placidus / etc., vargas, arudhas, karakas |
| Strength | Shadbala, bhava bala, vimsopaka, ashtakavarga |
| Time lords | Vimshottari, Yogini, Kalachakra, Chara, Ashtottari |
| Extras | Yogas, KP, SBC, muhurta, gandanta, pushkara, ACG, nakshatra (Kota, returns, slow stays), Lal Kitab, finance (`finance/`: money houses, wealth yogas, timeline, windows, market sky) |

Detailed module inventory lives in git history / code; prefer reading `src/lib/engine/` and `__tests__/engine/`. Architecture: [`docs/SYSTEM_DESIGN.md`](./docs/SYSTEM_DESIGN.md).

---

## Project structure

```
Vedaansh/
├── src/
│   ├── app/                 # App Router pages + api/
│   ├── features/            # Feature UI by area (panels, page components, queries)
│   ├── components/          # Shared UI: ui/, providers/, seo/
│   ├── hooks/               # Small shared React hooks
│   ├── lib/engine/          # Pure Jyotish math
│   ├── lib/api/             # defineRoute — shared route wrapper
│   ├── lib/services/        # Route business logic + all Mongoose model access
│   ├── lib/readings/        # Server-built paid readings
│   ├── lib/query/           # TanStack Query hooks + apiFetch for browser data
│   ├── lib/security/        # guardRoute, rate limits, plan gates, CSP
│   ├── lib/subscription/    # Entitlements + pricing
│   ├── lib/db/models/       # User, Chart (+ ChartCache), KundaliMilan, Client, Subscription, PaymentRequest, RemedyPractice, …
│   ├── lib/atlas|pdf|reel/  # Location, PDF, Remotion helpers
│   └── types/astrology.ts   # Domain types
├── __tests__/               # engine, security, admin, ui
├── docs/                    # Full documentation set
├── ephe/                    # Swiss Ephemeris .se1 files
├── remotion/                # Reel compositions
├── render.yaml              # Render deploy
├── AGENTS.md                # Agent conventions
├── SUBSCRIPTION_MATRIX.md
├── CONTRIBUTING.md
└── CHANGELOG.md
```

---

## API routes

**116** `route.ts` files (141 method handlers) under `src/app/api/`. Full inventory (auth, plan gates, methods): [`docs/API.md`](./docs/API.md).

Notable:

| Route | Notes |
|---|---|
| `POST /api/chart/calculate` | Optional auth; Redis cache; plan filters vargas |
| `POST /api/chart/save` | Session required by `src/proxy.ts`; soft save-cap by plan |
| `POST /api/milan/save` · `GET /api/milan/list` · `GET/DELETE /api/milan/[id]` | Saved Kundali Milan; same caps as charts |
| `GET /api/marriage/gochar-windows` | **Gold+** (route gate; not in `src/proxy.ts` `GOLD_API`) |
| `POST /api/chart/export` | **Gold+** |
| `POST /api/chart/send-email` | **Platinum** |
| `POST /api/chart/bulk-export` | **Platinum** |
| `GET/POST /api/muhurta/*` | **Gold+** (includes M1: `/api/muhurta/m1`, `/m1/days`, `/m1/today`) |
| `POST /api/transit/nadi-triggers` | **Gold+** |
| `POST /api/remedies/workbench` · `POST /api/study/*` | Role `power` or `admin` (MongoDB), any plan |
| `GET/POST /api/clients` | **Platinum** |
| `POST /api/payment/checkout` · `verify` · `webhooks/razorpay` | Razorpay |
| `GET /api/health` | Liveness |

Routes use `defineRoute` (`src/lib/api/defineRoute.ts`): session → `guardRoute` (rate limit) → auth → Zod → `requirePlanGate` (MongoDB, cached 60 s in Redis) → a service in `src/lib/services/` → `{ success, error }`. Paid reading text is built on the server (`/api/readings/*`). Browser code reads these routes through TanStack Query hooks.

---

## Environment

```bash
cp .env.example .env.local
```

Critical: `MONGODB_URI`, `AUTH_SECRET`, `AUTH_URL` (use `http://localhost:3000` locally), `EPHE_PATH=./ephe`, Upstash Redis (production rate limits), `RAZORPAY_*`, `RESEND_API_KEY`, `NEXT_PUBLIC_BASE_URL`.

Full table and production checklist: [`.env.example`](./.env.example), [`docs/SECURITY_DEPLOY.md`](./docs/SECURITY_DEPLOY.md), [`docs/RUNBOOK.md`](./docs/RUNBOOK.md).

---

## Install & run

**Requirements:** Node.js ≥ 24.

```bash
npm ci
cp .env.example .env.local   # fill values
# Place Swiss Ephemeris .se1 files in ./ephe/
npm run dev                  # http://localhost:3000
```

| Command | Purpose |
|---|---|
| `npm run typecheck` | `tsc --noEmit` |
| `npm run lint` | ESLint, zero warnings |
| `npm run test:engine` | Full Vitest suite (`vitest run`) |
| `npm run test:security` / `security:preflight` | Security unit tests |
| `npm run build` / `npm start` | Production |
| `npm run remotion:studio` | Reel editor |
| `npm run test:mongo` | Atlas connectivity |

Testing strategy: [`docs/TESTING.md`](./docs/TESTING.md). Contributing: [`CONTRIBUTING.md`](./CONTRIBUTING.md).

---

## Development roadmap

| Phase | Status |
|---|---|
| 1–10 Engine → Free → Gold → Platinum → SBC / ecosystem | Complete (v2.6.0) |
| Muhurta M1, Prashna M1, gochar depth, BSP, learn pages, study tools | Shipped (v2.7.0) |
| Bharatiya Jyotish, 300 Yogas, workspace cards, renewal reminders, Free previews of Gold features | Shipped (v2.8.0) |

### Remaining

- [x] Public Hindi (`/hi/...` — UI, SEO, guides, PDF/emails, engine readings). Admin / Social Studio stay English; further locales (Sanskrit, etc.) not started

---

## The golden rule

Validate → test → build UI → ship. Wrong degrees or dasha dates destroy trust. Do not ship UI for a calculation until engine tests for that path pass.

---

## License

Private project — all rights reserved.

---

*Jyotisha — The Eye of the Vedas*  
*v2.8.0 · Prefer [`docs/`](./docs/) for architecture and ops · [Vedaansh](https://github.com/abhishek081999/Vedaansh)*
