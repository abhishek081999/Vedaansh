# AGENTS.md — Vedaansh

Context for coding agents working in this repo. **Trust live code over docs** when they disagree — verify stack in `package.json`, plans in `pricing.ts` / `entitlements.ts`, routes in `src/app/api/`.

## What this is

**Vedaansh** (`jyotish-platform` v2.8.0) is a Vedic astrology (Jyotish) web app: birth charts, dashas, vargas, panchang, muhurta, Kundali Milan, relationship and marriage, career and profession, prashna, Jaimini, Nadi, Lal Kitab, Nakshatra lab (Kota Chakra and related), SBC, astrocartography, client CRM, and admin tools. Calculations use **Swiss Ephemeris** via the `sweph` npm package. Stack pin: Next.js 16.5.2, React 19.3.1, Zod 4.6.7.

## Stack (verify in `package.json`)

| Layer | Technology |
|-------|------------|
| Framework | Next.js 16.5.2 App Router (`src/app/`) |
| Language | TypeScript 5.4+, Node ≥ 24 |
| Ephemeris | `sweph` — files in `./ephe` (`EPHE_PATH`) |
| Database | MongoDB Atlas + Mongoose (`src/lib/db/`) |
| Auth | NextAuth.js v5 (`src/app/api/auth/`) |
| Cache / rate limits | Upstash Redis (`@upstash/redis`) |
| Validation | Zod 4.6.7 |
| Browser data | TanStack Query 5 (`src/lib/query/`, `QueryProvider` in the root layout) |
| Payments | Razorpay (live); manual invoices recorded by admin |
| Email | Resend |
| Video | Social Studio browser MP4 + Remotion CLI (`remotion/`, `npm run reel:mp4`) |
| Tests | Vitest (`__tests__/`) |
| Deploy | Render — see `docs/SECURITY_DEPLOY.md`, `render.yaml` |

## Key directories

```
src/
  app/              # Pages + API routes (App Router)
  app/api/          # REST handlers — security-first (see rule: nextjs-api)
  features/         # Feature UI by area (home, charts, planets, dasha, chakra, panchang, prashna, nakshatra, milan, sbc, pricing, account, admin, …); app/**/page.tsx re-exports only
  components/       # Shared only (test-enforced): ui/, providers/, seo/
  components/ui/    # Shared building blocks: primitives, patterns, viz, layout, errors, app chrome
  lib/engine/       # Pure astrology math — no DB/React (see rule: engine)
  lib/api/          # defineRoute (+ defineAdminRoute) — shared route wrappers
  lib/services/     # Route business logic (Mongo + engine), e.g. clients.ts
  lib/security/     # Route guards, rate limits, plan gates, CSRF
  lib/subscription/ # Entitlements, pricing
  lib/db/models/    # User, Chart (+ ChartCache), KundaliMilan, Client, Subscription, BillingConfig, AdminAuditLog, PaymentRequest, PaymentEvent, EmailEvent, RemedyPractice, LalKitabRemedy, NumerologyReading, FeatureRequest, SocialPost
  types/astrology.ts # Core domain types (GrahaId, Rashi, ChartOutput)
__tests__/engine/   # Pure engine tests
__tests__/security/ # Security unit tests
.cursor/rules/      # Cursor agent rules (read before large changes)
```

## Subscription tiers

Canonical plan names: `free` | `gold` | `platinum`.

| Plan | Chart saves | Default price (INR) | Notable gates |
|------|-------------|---------------------|---------------|
| Free | 20 charts and 20 Kundali Milan matches | — | Core chart, panchang, public share, Milan preview, Interpretation hub teaser, AI prompt (short teaser), Lal Kitab Teva/overview teasers, Nakshatra core lab + Kota natal. Teasers on Gold features: Muhurta M1 for today (day card and moment check; `/muhurta` needs no sign-in) and Muhurta M2 in full, transit tab headlines, current slow-planet stars, numerology year theme |
| Gold | 200 charts and 200 Kundali Milan matches | ₹168/mo · ₹1,443/yr | PDF/HTML export, muhurta M1 calendar and other dates (`/api/muhurta/m1/days`), Nadi transit triggers and the advanced transit tabs, Prashna M2 (Kerala / Vedic / KP), full Interpretation hub, relationship and marriage, career and profession, Kundali Milan match-making and married life, marriage gochar windows, full AI prompt (Full length, focus studies, hub notes + topic engine readings), Lal Kitab full reading + PDF + 43-day tracker, Nakshatra profession/medical, Kota transit overlay, star birthdays, slow transits |
| Platinum | Unlimited charts and Kundali Milan matches | ₹336/mo · ₹2,888/yr | Email charts (incl. Lal Kitab chapter), bulk ZIP, client CRM, white-label, full 42 vargas |

Prices: `src/lib/subscription/pricing.ts` (admin `BillingConfig` may override).

**Enforcement:** `getEffectivePlan()` reads MongoDB (not JWT). API routes use `requirePlanGate()` from `src/lib/security/planAccess.ts`. Full matrix: [`SUBSCRIPTION_MATRIX.md`](./SUBSCRIPTION_MATRIX.md).

Expired paid plans downgrade to free via `planExpiresAt` in `src/lib/subscription/entitlements.ts`.

**Roles** (separate from plans): `user` | `power` | `admin` (`src/lib/security/roles.ts`, read from MongoDB). Admins can give the `power` role from the admin user list. `power` and `admin`, on any plan, get the study tools: Remedy Workbench (`/remedies`, `/api/remedies/workbench`) and the labs (`/yogini-lab`, `/medical-lab`, `/profession-lab`, `/spiritual-lab`, `/rashi-yatra`, `/marriage-lab`, `/child-lab`; `/api/study/*`). They are built on the server, not indexed, and written from the owner's class notes (EN + HI).

**M1 / M2 switches:** `/muhurta` and Prashna each have an M1 (new engine, default) and M2 (the earlier tool). Muhurta M1 (`/api/muhurta/m1*`, Gold) reuses only base astronomy, never the M2 rule engines. Prashna M1 book chapters live in the Essentials tabs; class material lives in `prashnaTajikaGuide.ts` and per-topic class files such as `prashnaMissingClass.ts`.

## Commands

```bash
npm run dev              # Next dev (webpack)
npm run build            # Production build
npm run typecheck        # tsc --noEmit
npm run lint             # ESLint, zero warnings
npm run test:engine      # vitest run — full suite (engine, security, admin, ui)
npm run test:security    # Vitest — security tests only
npm run remotion:studio  # Reel video editor
```

## Environment

Copy `.env.example` → `.env.local`. Critical vars:

- `MONGODB_URI`, `AUTH_SECRET`, `AUTH_URL`
- `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` (enables rate limits; rate limits fail open if Redis is down)
- `EPHE_PATH=./ephe`
- `RAZORPAY_*`, `RESEND_API_KEY`

Production checklist: `docs/SECURITY_DEPLOY.md`.

## Agent conventions

### Cursor rules (`.cursor/rules/`)

| Rule | Scope |
|------|-------|
| `core-doctrine.mdc` | Always — research-first, autonomous execution |
| `graphify.mdc` | Always — query `graphify-out/` before broad codebase exploration |
| `nextjs-api.mdc` | `src/app/api/**` |
| `engine.mdc` | `src/lib/engine/**` |
| `react-ui.mdc` | `src/components/**`, `src/features/**` |
| `tests.mdc` | `__tests__/**` |

### Knowledge graph (graphify)

Installed CLI: `graphify` (`graphifyy` on PyPI). Outputs live in `graphify-out/` (gitignored). Prefer:

- `graphify query "…"` / `graphify path "A" "B"` / `graphify explain "X"` before broad Grep/Read exploration
- `graphify-out/wiki/index.md` for wiki-style navigation
- `graphify update .` after code changes (AST-only; post-commit hook also rebuilds)
- Full rebuild skill: `/graphify .` (docs/images need `GEMINI_API_KEY` for semantic pass)

### Critical patterns

1. **API routes** — use `defineRoute` (`src/lib/api/defineRoute.ts`: session, guard, auth, Zod, plan gate, errors), or one of the two wrappers built on it: `defineAdminRoute` (`src/lib/api/defineAdminRoute.ts`, every `/api/admin/*` route: adds the MongoDB `role=admin` check, 403 otherwise) and `defineReadingRoute` (`src/lib/readings/handler.ts`, every `/api/readings/*` route: optional auth, `readings()` rate-limit preset, shared birth-details body, plan from MongoDB). Both run the full `defineRoute` chain, so these routes are guarded: do not rewrite them to plain `defineRoute`. `__tests__/security/routeGuardCoverage.test.ts` accepts exactly these three. Logic and **all Mongoose model access** live in `src/lib/services/` (ESLint blocks `@/lib/db/models` / `connectDB` elsewhere). Exempt: `/api/health`, NextAuth catch-all. See `.cursor/rules/nextjs-api.mdc`.
2. **Engine** — Pure functions; sidereal longitudes via `getAyanamsha` + `toSidereal`; types from `@/types/astrology`; GrahaId codes (`Su`, `Mo`, …).
3. **UI** — browser data goes through TanStack Query, not `useEffect` + `fetch` + `useState`: per-feature hooks in `src/features/<area>/queries.ts` (and `calculateQuery.ts` for `/api/chart/calculate`), shared ones in `src/lib/query/` (`transit`, `panchang`, `pricing`, `user` for `/api/user/me`, `remedies`, `pagedList`, `atlas`), all calling `apiFetch` (`src/lib/query/api.ts`, throws `ApiError` with the status). Put every input in the query key; pin "now" with `useState(() => …)`. To seed editable state (forms, chart pickers) from a query, copy the new answer in during render, not in an effect. Effects may only run one-shot actions (verify-email token, plan refresh after payment, coupon re-validation, URL auto-submit, `PlanSync`); `__tests__/ui/noEffectFetch.test.ts` fails on any other effect that fetches. Natal chart state: `useChart()` from `ChartProvider`. Chart calculate: `useFetchCalculatedChart` / `useCalculateChart` (deduped cache). Paid readings: `useReading`. `'use client'` when using hooks; CSS vars (`var(--gold)`, `var(--surface-2)`); `userPlan` prop for visual gating (API must enforce too). Prefer shared viz (`src/components/ui/viz`) and `PlanGate` for Gold teasers.
4. **Tests** — Engine tests must not import redis/mongoose/next-auth (Windows Vitest segfault risk). See `__tests__/engine/phase2.test.ts`.

### Hindi / i18n

**Status (2026-11-10):** Public visitor-facing UI, SEO, guides, library, clients CRM, chart PDF/emails, and engine readings are Hindi. Operator-only English remains: admin, Social Studio, and admin broadcast / payment-team emails. Chart-wheel glyphs may keep Latin abbreviations (`Su`, `Ar`). Live prashna uses `VedicPrashnaPanel`. Further locales (Sanskrit, etc.) are not started.

**Conventions**

- **URLs:** English is unprefixed (`/panchang`), Hindi is `/hi/panchang`. Pages do **not** live under `app/[locale]`: `src/proxy.ts` strips `/hi`, rewrites to the same page and passes the locale in the `x-vedaansh-locale` header. `NEXT_LOCALE` cookie keeps a Hindi visitor in Hindi on unprefixed links.
- **Navigation:** import `Link`, `usePathname`, `useRouter` from `@/i18n/navigation`, never from `next/link` / `next/navigation`. `usePathname()` returns the path without `/hi`.
- **Text:** `messages/{en,hi}/<namespace>.json` (namespaces in `src/i18n/messages.ts`, ~39 pairs). Use `useTranslations('ns.section')` and keep ids/hrefs in code. Missing Hindi keys fall back to English; `__tests__/ui/i18n.test.ts` fails on key, placeholder, or list-length mismatch.
- **Client bundles:** root layout ships only `ROOT_CLIENT_NAMESPACES`. Feature pages wrap client panels in `<IntlScope namespaces={[...]}>`.
- **Jyotish terms:** `src/i18n/jyotish.ts` is the single glossary. Pure — the engine may import it. Use `termHi()` / `masaHi()` (months clash with nakshatras).
- **SEO:** Hindi intros in `src/lib/seo/intro-content.hi.ts`; guides in `src/lib/seo/guides.hi.ts`; search corpus in `src/lib/seo/search-index.hi.ts`. Translated pages use `localizeMetadata` + hreflang; OG images take `?lang=hi` (Devanagari font in `og-template`).
- **Engine text:** optional `lang: EngineLang` (`src/lib/engine/lang.ts`, default `'en'`). Hindi tables in `src/lib/engine/locale/*.hi.ts`; `overlay()` / `phraseHi` swap strings only — ids/enums/numbers stay English. Compare on `id` / label enums, never display text. HiLeak tests under `__tests__/engine/*HiLeak.test.ts`.
- **PDF / email:** chart dossier `generateChartHTML(lang)` + `chartHtml.hi.ts`; Milan / muhurta / numerology HTML similarly. User emails via `emailLocale.ts`. Locale from `x-vedaansh-locale`, `NEXT_LOCALE` cookie, or `user.language`.

### Domain types

- `GrahaId`: `'Su' | 'Mo' | 'Ma' | 'Me' | 'Ju' | 'Ve' | 'Sa' | 'Ra' | 'Ke' | …`
- `Rashi`: `1`–`12` (Aries = 1)
- `UserPlan`: `'free' | 'gold' | 'platinum'`
- Main orchestrator: `calculateChart()` in `src/lib/engine/calculator.ts` → `ChartOutput`
- Interpretation hub: pure `buildInterpretationHub()` in `src/lib/engine/interpretationHub.ts`, shaped per plan by `buildInterpretationReading()` (`src/lib/readings/interpretation.ts`); UI `InterpretationHub` fetches `/api/readings/interpretation` (public chart page passes a server-built `preview`)
- Paid readings (`/api/readings/*`, `src/lib/readings/`): Gold reading text is built on the server, never in the browser. Client panels call `useReading(topic, chart)` and import engine **types** only (ESLint `no-restricted-imports` enforces this for moved engines). Moved so far: career, relationship & marriage, Kundali Milan (pair reading + printable report), Interpretation hub, planet panels (Sun–Ketu), Nakshatra profession / medical (and the nakshatra part of the D10 Synthesis card), seven chakras (`sevenChakras.ts`), AI prompt. Deliberately left in the browser as UI-only teasers: Planetary remedies, energy cycles, Lal Kitab, Dosha & Upay, Tattva (their text is already free elsewhere; see `SUBSCRIPTION_MATRIX.md`). Planet panels share one route: Free gets the same result shape with only `FREE_FIELDS` kept (`redactForTeaser`); `__tests__/ui/planetPanelsFree.test.tsx` fails if a Free overview reads a field that is not kept — add it to `FREE_FIELDS` when you change an overview. The server-only list lives in `scripts/readingBoundary.mjs`: add each newly moved engine there. ESLint blocks direct imports, and `__tests__/security/readingsClientBoundary.test.ts` blocks indirect ones from any `'use client'` file.
- AI prompt: pure `buildAiPrompt(chart, { plan, lang, topics, hideName, detail })` (`detail: 'short'` = compact few-KB prompt) in `src/lib/engine/aiPrompt.ts`; topic studies in `aiPromptTopics.ts`; built on the server by `POST /api/readings/ai-prompt` (plan from MongoDB); UI `AiPromptButton` on the chart toolbar. Shadbala is always quoted in rupas vs the BPHS minimum, never as a bare ratio

### Do not

- Add React/DB/Redis imports to `src/lib/engine/**` (ESLint enforces it: the engine may import only `@/lib/engine/**`, `@/types/astrology` and `@/i18n/jyotish` from the app)
- Skip route security on new endpoints
- Trust README/doc version numbers blindly — check `package.json`
- Commit `.env` or secrets

## Further reading

- [`docs/README.md`](./docs/README.md) — documentation index
- [`README.md`](./README.md) — feature list and engine module inventory
- [`SUBSCRIPTION_MATRIX.md`](./SUBSCRIPTION_MATRIX.md) — enforced entitlements by plan
- [`docs/SYSTEM_DESIGN.md`](./docs/SYSTEM_DESIGN.md) — architecture
- [`docs/API.md`](./docs/API.md) — REST inventory
- [`docs/DATA_MODEL.md`](./docs/DATA_MODEL.md) — Mongo collections
- [`docs/PRODUCT.md`](./docs/PRODUCT.md) — product brief
- [`docs/RUNBOOK.md`](./docs/RUNBOOK.md) — operations
- [`docs/TESTING.md`](./docs/TESTING.md) — test strategy
- [`docs/SECURITY_DEPLOY.md`](./docs/SECURITY_DEPLOY.md) — production security
- [`docs/adr/`](./docs/adr/) — architecture decisions
- [`CONTRIBUTING.md`](./CONTRIBUTING.md) — PR / quality bar
- [`CHANGELOG.md`](./CHANGELOG.md) — release notes

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
