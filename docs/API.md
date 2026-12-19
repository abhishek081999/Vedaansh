# Vedaansh — API reference

**App:** `jyotish-platform` v2.8.0 · Next.js 16.5.2 App Router · **120** `route.ts` files · Node runtime for ephemeris routes

**Response shape:** `{ success: boolean, data?: unknown, error?: string }` (some routes vary slightly)  
**Security:** All routes except the uptime probe and NextAuth catch-all use `defineRoute` (directly or through its admin/readings wrappers). Each declares a security preset. Atlas counts upstream cache misses, not local answers; Razorpay verifies the signed raw body without a session.

**Plan truth:** MongoDB via `getEffectivePlan()` / `requirePlanGate()` — not JWT alone (cached 60 s in Redis under `plan:v1:<userId>`, cleared whenever the plan is written)  
**Full entitlements:** [`SUBSCRIPTION_MATRIX.md`](../SUBSCRIPTION_MATRIX.md)  
**UI-only teasers** (Tattva, Planetary remedies, energy cycles, Lal Kitab, Dosha & Upay) are not REST routes — see the matrix “UI:” rows; they gate in the client with `userPlan`. The Interpretation hub and AI prompt are server-built (`/api/readings/*`, below).  
**Browser clients** call these routes through TanStack Query hooks (`apiFetch`, `src/lib/query/`), never from a `useEffect`.  
**Synced:** 2026-12-16

---

## Conventions

| Concern | Behavior |
|---------|----------|
| Auth | Session cookie via NextAuth (`auth()`). Missing session → `401` when required. |
| Plan gate | Hard: `requirePlanGate(userId, 'gold' \| 'platinum')` → `403`. Soft: save limits / varga filtering without hard 403. |
| Admin | `requireAdmin()` — session + DB `role === 'admin'`. |
| CSRF | Mutating routes: same-origin Origin/Referer (see presets). |
| Redis down | Rate limits **fail open** (requests proceed). |
| Edge gates | `src/proxy.ts` also requires a session on `PROTECTED_API` prefixes, and blocks Gold page+API prefixes and admin. Platinum is enforced only in route handlers (`requirePlanGate`). |

**Plan legend:** — none · soft soft limit · **gold** / **platinum** hard gate · admin DB role

**Proxy prefixes (effective access can be stricter than the handler):**

| Prefix in `src/proxy.ts` | Effect |
|----------------------|--------|
| `PROTECTED_API` | Whole-segment prefixes in `src/lib/security/proxyRules.ts`. Includes `/api/chart/save`, `/api/chart/template`, `/api/user`, `/api/muhurta`, `/api/clients`, and payment checkout/verify |
| `GOLD_API` | `/api/muhurta`, `/api/chart/export`, `/api/chart/export-xlsx`, `/api/chart/acg-transits`, `/api/lal-kitab`, `/api/vastu/export`, `/api/remedies` |
| `GOLD_API` `/api/muhurta` | Muhurta timeline and report |
| Not in `PROTECTED_API` or `GOLD_API` | `/api/milan/*` (session in the handler); `/api/marriage/gochar-windows`; `/api/numerology/premium`, `/api/numerology/calendar`; `/api/nakshatra/returns` and `/api/nakshatra/slow-transits` (session + `requirePlanGate('gold')`); `/api/numerology/save-to-client` (`requirePlanGate('platinum')`) |

---

## Auth

| Method | Path | Auth | Plan | Notes |
|--------|------|------|------|-------|
| GET, POST | `/api/auth/[...nextauth]` | NextAuth | — | Auth.js handlers |
| POST | `/api/auth/signup` | no | — | Register |
| POST | `/api/auth/verify` | no | — | Verify token |
| GET | `/api/auth/verify-email` | no | — | Email link |
| POST | `/api/auth/forgot-password` | no | — | Send reset email |
| POST | `/api/auth/reset-password` | no | — | Set new password |
| GET | `/api/auth/refresh-plan` | yes | — | Sync effective plan into session |

---

## Chart

| Method | Path | Auth | Plan | Notes |
|--------|------|------|------|-------|
| POST | `/api/chart/calculate` | optional | soft (vargas) | Anon OK; Redis cache; `filterChartVargasForPlan` |
| POST | `/api/chart/save` | yes (proxy) | soft (save cap) | Handler still allows a null `userId` if the proxy is bypassed |
| GET | `/api/chart/list` | yes | — | Own charts |
| GET | `/api/chart/search` | yes | — | Own charts |
| GET | `/api/chart/[id]` | yes | — | Owner only |
| PATCH | `/api/chart/[id]` | yes | — | Owner only |
| DELETE | `/api/chart/delete` | yes | — | Owner + ChartCache cleanup |
| GET, POST, DELETE | `/api/chart/notes` | yes | — | Owner notes |
| POST | `/api/chart/toggle-public` | yes | — | Public slug |
| GET | `/api/chart/public` | no | — | Public by slug; Platinum branding |
| POST | `/api/chart/export` | yes | **gold** | PDF/HTML. Proxy prefix and route gate |
| GET | `/api/chart/export-xlsx` | yes | **gold** | `requirePlanGate` in handler, also in `GOLD_API` |
| POST | `/api/chart/bulk-export` | yes | **platinum** | ZIP |
| POST | `/api/chart/bulk-import` | yes | soft (save cap) | Batch import until the chart save cap |
| POST | `/api/chart/send-email` | yes | **platinum** | Email report |
| GET | `/api/chart/template` | yes (proxy) | — | XLSX import template. Handler does not call `auth()` |
| POST | `/api/chart/relocate` | no | — | Relocated houses. Public and rate limited |
| POST | `/api/chart/varshaphal` | no | — | Solar return. Public and rate limited |
| GET | `/api/chart/astrocartography` | no | — | ACG lines. Public and rate limited |

**Save caps (soft):** free 20 · gold 200 · platinum unlimited — `src/lib/subscription/entitlements.ts`. Kundali Milan uses the same numbers on its own counter.

---

## Kundali Milan library

Session is enforced in the handler. These paths are **not** in `src/proxy.ts` `PROTECTED_API`.

| Method | Path | Auth | Plan | Notes |
|--------|------|------|------|-------|
| POST | `/api/milan/save` | yes | soft (save cap) | Stores both birth records. Recalculated on open |
| GET | `/api/milan/list` | yes | — | Own matches. `page`, `limit` (max 50), `q` |
| GET | `/api/milan/[id]` | yes | — | Owner only |
| DELETE | `/api/milan/[id]` | yes | — | Owner only |

---

## Readings (server-built, plan-shaped)

Body: `{ birth: <same fields as /api/chart/calculate>, lang: 'en' | 'hi', options }`. Anonymous allowed (Free result). Plan read from MongoDB; preset `readings`.

| Method | Path | Notes |
|--------|------|-------|
| POST | `/api/readings/career` | Free: desk/method/change teaser. Gold+: full desk, method, change windows, transit reading |
| POST | `/api/readings/relationship` | Free: hero + score teaser. Gold+: every marriage-desk section, with Ju–Sa gochar windows |
| POST | `/api/readings/milan` | `options: { partner: <birth>, roleA, roleB }`. Free: married-life cards + match headline. Gold+: every Kundali Milan pair section, full match-making, muhurta search window |
| POST | `/api/readings/milan-report` | `options: { partner, roleA, roleB, ganaSchool }`. Gold+ only (403 `upgradeRequired` for Free): `{ html }` of the printable Milan report |
| POST | `/api/readings/interpretation` | Interpretation hub. Free: first overview cards in full, titles of the next two, id + tone for the rest (tab counts, tone ring). Gold+: every section with today's transits. The public `/chart/[slug]` page builds the Free version itself |
| POST | `/api/readings/planet` | `options: { planet: sun \| sun-houses \| moon \| mars \| mercury \| jupiter \| venus \| saturn \| rahu \| ketu }`. Planets workspace panels. Free: the analysis with only the overview's fields (`FREE_FIELDS` in `src/lib/readings/planets.ts`), other text emptied. Gold+: full analysis |
| POST | `/api/readings/nakshatra` | `options: { kind: 'profession' \| 'medical' \| 'dashamsa' }`. Nakshatra lab tabs: Free gets indicator cards + compact profile card, rest emptied; Gold+ the chart reading plus the 27-nakshatra library and reference tables. `dashamsa`: the nakshatra part of the D10 Synthesis profession card (career formula, indicator and combo fields) — `{ full, part }`, `part: null` for Free |
| POST | `/api/readings/chakras` | `options: { date?: 'YYYY-MM-DD' }`. Seven-chakra reading (`analyzeSevenChakras`): Gold+ gets birth + transit + Vimshottari dasha for `date` (default today) with reasons, pattern and remedies; Free gets the birth-chart scores, pattern title, today's Moon chakra and bija mantras only (`date` ignored). Each chakra also carries `navamsha` (D1 vs D9 verdict; `null` for Free) and `health` (dosha, gland, `watch`; `watch` empty for Free); `dashaMap` lists every Mahadasha with the chakras its lord activates (Antardashas Gold only) |
| POST | `/api/readings/finance` | `options: {}`. Finance & wealth desk (`analyzeFinanceForChart`, `src/lib/engine/finance/`). Gold+: snapshot with factors, wealth yogas, money houses, D2 Hora, D11, wealth lagnas, Jaimini, Ashtakavarga, KP, 20-year money timeline, 24 monthly money windows (slow-planet samples and eclipses cached per UTC day) and this year's Varshaphal (cast per request). `remedies` (Gold+): money planets to strengthen and muhurta ranges for the peak windows (`buildFinanceRemedies`). `market`: Brihat Samhita market sky for the next 30 days (`analyzeMarketSky`, sky sampled once per UTC day, ayanamsha and node mode). Free: house data, Hora and D11 positions, snapshot bands and headlines, yoga names and status (all reasons emptied), `current` period, `market` headline and group bands only; the other panels are `null` |
| POST | `/api/readings/bharatiya` | `options: {}`. Bharatiya Jyotish phalit chapter (`readBharatiyaChapter`, `src/lib/engine/bharatiyaJyotish/rules/`): 58 topics, every rule checked against the chart (`applies: true / false / null`), worked-out lines and the planet/house foundations. Free: titles and counts, the body part in full; other rule text, notes and lines emptied, foundations intro only |
| POST | `/api/readings/ai-prompt` | `options: { topics, hideName, detail }`. Free: short Personality teaser only |

## Remedy Workbench (power users + admins)

| Method | Path | Notes |
|--------|------|-------|
| POST | `/api/remedies/workbench` | Same body as readings; `options: { focus: general \| health \| marriage \| children \| career \| finance \| spiritual \| past_karma, prashna: 'now' \| { date, time } \| null, priorRemedies: boolean }`. Signed in (401); role `power` or `admin` read from MongoDB (403 otherwise), any plan. Builds `buildRemedyWorkbench` (`src/lib/engine/remedyWorkbench/`, server only): five gates (promise, capability, activation, karma origin vs a prashna cast at the birth place, guna), verdict (balance first when `priorRemedies`), thirteen deity levels (Ishta, Atma, Dharma, Guru, Palan … each read as sign field + planet form), diksha check, ranked target planets with graha / devata / avatar remedies, Aries lens, mantra class (patra checks over 5/9/12/8, lagna, Moon, Saturn, Jupiter + Venus, Mercury + 2nd, D9, D20 and dasha; sadhana yogas; strongest planet → upasana; deity-name akshara vs the Moon sign; start days graded from panchang limbs at sunrise at the birth place for the next 45 days), remedy windows (Jupiter / 9th / 5th-lord antardashas with a Jupiter + Saturn double-transit check on the 9th), chart-triggered case rules, gem desk (D1 only: 1/5/9 lords may wear, 6/8/12 lords avoid, 3/6/8/12 or 8th from its own house → only in its dasha; metal, finger, day and time, coral shape, japa count, friendly / enemy gem matrix and clashes), roots / herbal baths / daan for the nine grahas, planet namaskar / beej / tantric mantras, mantra and stotra texts from the classes (`texts`, unclear ones flagged `heard`), reference tables (quick remedies, class cases, counselling, handing over a remedy, remedy areas, Ganesha by purpose, Holika, nadis, shraps, remedies by effort, health cases, topics set for later classes), remedies by problem (`problems`: career, money, property, marriage, health and court cases with deity per problem; minimum remedy days per house from the nakshatra × house rule; Jupiter's hold on blessings; a lending warning; dosha indications from D1/D9/D7; the notes' summary table), and `notes`: every class teaching gathered by topic, with nothing chart-specific. Rahu and Ketu take only the 7th aspect here. UI: `/remedies` |
| POST | `/api/study/yogini` | Same body as readings; `options: { event: { date: YYYY-MM-DD, kind: marriage \| child \| leave_home \| short_travel \| far_travel \| foreign \| property \| health \| education \| career \| money \| sibling \| friendship } \| null }`. Signed in (401); role `power` or `admin` read from MongoDB (403 otherwise), any plan. Builds `buildYoginiLab` (`src/lib/engine/yoginiLab/`, server only): the class method for the yogini dasha — the 36-year phase by age picks the yogini's nakshatra (first, +8, +16), its sign becomes the lagna (a two-sign nakshatra is crossed in proportion through the dasha), the MD / AD planets are read from there (house, aspects, houses ruled; Rahu / Ketu with dispositor) — plus Vimshottari from the natal lagna, an event check per kind (houses needed, karakas) with a verdict (both / one / neither system), a life timeline split at phase and sign changes, the eight yogini cards from the notes, the 27-nakshatra table, class rules and anonymised examples, graha yuddha in the chart, and natural friendship. UI: `/yogini-lab` |
| POST | `/api/study/medical` | Same body as readings; `options: { asOf: YYYY-MM-DD \| null }` (the day to read dasha and transit for; default today). Signed in (401); role `power` or `admin` read from MongoDB (403 otherwise), any plan; the chart is loaded with every varga. Builds `buildMedicalLab` (`src/lib/engine/medicalLab/`, server only): the class method for medical astrology — karma nakshatras (Moon = mental, lagna = physical, 6th / 8th cusps = disease, running dasha lord) with deity, body parts and karmic healing; mukha nakshatras and the Sun-house zone; 22nd drekkana and 64th navamsha (from lagna and Moon, lord and occupants); mrityu bhaga, gandanta and Gulika; balarishta with its cancellations and the child age phases; about 80 classical combinations organ by organ, each with its logic and the matched chart facts; 22 organ systems scored from houses, karakas, body signs, combinations and karma nakshatras (high only with a dusthana link), each graded by `grade.ts` — the health perspective reversal (exalted or own-sign karaka = comfort and late diagnosis, debilitated = the will to fight, 1-5-9 = treatment, not escape), a severity ladder (mild, moderate, severe, life-threatening, with steps and the shifts that moved it), confirmation in D3 / D6 / D9 / D27 / D30, and a recovery outlook (likely / partial / hard, speed, whether it can be full); a planet table with D3 / D6 / D9 / D27 / D30; dosha and chakras; an antardasha health timeline (two years back, twelve ahead); and the as-of moment (MD / AD / PD with health roles, slow transits from lagna and Moon, Sade Sati, degree hits within 1°, tithi and the birth tithi lord trigger, Yogini and Chara periods). Returns `view` with D1, D3, D6, D9, D27, D30 and the Vimshottari tree to three levels. UI: `/medical-lab` Also returns `library`: the class notes in 16 sections of tables, mind maps, lists and cases (`notesLibrary.ts`), shown on the Notes tab. |
| POST | `/api/study/profession` | Same body as readings; `options: { asOf: YYYY-MM-DD \| null }` (the day to read dasha and transit for; default today). Signed in (401); role `power` or `admin` read from MongoDB (403 otherwise), any plan; the chart is loaded with every varga. Builds `buildProfessionLab` (`src/lib/engine/professionLab/`, server only) from the class notes: the method step by step (lagna and its lord, 10th and its lord, job (6th) against business (7th), skills (3rd, 5th) aligned with the 10th, income (2nd, 11th), supporting houses 4, 8, 9, 12, combinations, D10, timing); a planet table with a 0–10 strength (dignity, shadbala, vimsopaka, placement, D10 dignity), a career role score and rank, D10 placement and functional nature; taught combinations (tech, media, business, authority, technical, healing) and medical specialisations, each strong / moderate / trace with where it forms; avenues (speculation 5-8-11, foreign, government, sports, birthplace); bottom-middle-top checks; invisible indicators (Moon satisfaction, Saturn duration, parallel profession, Rahu across career systems); signs and elements; D1 against D10, D10 authority and specialists; karma layers (prarabdha, kriyamana, sanchita), D1 / D10 / karakamsha alignment, lagna lord / 10th lord / Moon direction, the 10th lord chain and final dispositor, karmic themes, badhaka; dual lordship activation and lord against karaka; family lineage (9-10-5); education; an antardasha timeline (twelve years back, fifteen ahead) tagged entry / growth / break / peak with 6-8-12 collapse flags, karmic loops, and the as-of moment (MD / AD / PD, slow transits, degree hits on the 10th lord, Sun and Saturn, dasha lord in its natal nakshatra, A10 / A8); politics (houses 1-4-5-7-9-10-11, Sun then Rahu, national 5-9-10-11 against local 2-4-6-12), business traits, client acquisition (7th and 11th lords), where effort leaks (10th lord in the 12th, 7th lord in the 6th), money flow, speculation on the 5th-8th-9th-11th; what the 10th joins (2nd, 11th, 6th, 7th, 1st, 5th for government, 5-9-10 fame, the 10-6-2-11 sync); profession recipes (pilot, cabin crew, chef, priest, astrologer, veterinarian, purohit, social service); three pillars (planet what, house where, sign how); likely professions (every signal pooled into ranked fields with reasons); the nakshatra layer (10th lord, Moon and Rahu nakshatras with gana, the nine class groups, pada navamsha style, where they meet, planet-in-nakshatra lines, a 27-row table); money roles (Saturn and service, commission, loans, job first or business now, property dealing and construction); Rahu against the Sun and Saturn's legacy; a strength summary (shadbala in rupas against the minimum, bhava bala, SAV bands for career houses, 10th lord BAV, and the class rules on points: 10th against 11th, the 6th's minimum of 24, job or business by points); class notes and anonymised cases. Returns `view` with D1, D2, D9, D10, D24, the Vimshottari tree to three levels, shadbala, bhava bala, vimsopaka and ashtakavarga. UI: `/profession-lab` |
| POST | `/api/study/spiritual` | Same body as readings; `options: { asOf: YYYY-MM-DD \| null }` (the day to read dasha and transit for; default today). Signed in (401); role `power` or `admin` read from MongoDB (403 otherwise), any plan; the chart is loaded with every varga. Builds `buildSpiritualLab` (`src/lib/engine/spiritualLab/`, server only) from the Adhyatma Jyotish class notes: the four trikonas (dharma 1-5-9, artha 2-6-10, kama 3-7-11, moksha 4-8-12) as one yantra with planets, lords, a door nakshatra per house and the heaviest trikona; the planetary ladder in class order (lagna, Sun, Moon, Ketu, Saturn, Mercury, Jupiter, Venus, Mars, Rahu) with each planet's place; the Moon (element, the soul's question by sign, where sadhana stalls, a clear-or-clouded sky from its combinations, Saturn / Rahu / Ketu / Sun / Mars with the Moon read ordinary and spiritual, karma left in it); Ketu (sign, past accomplishment by house, strong / weak by the class rules) and Rahu (incomplete memory by house, kama / artha / moksha strength with Jupiter or Mars support, Rahu in the 8th by sign, three decoding questions); class rules as checks (Sun-Moon-Ketu trikona moksha yoga, Jupiter strong or spent, retrograde Jupiter in the 9th, Jupiter on the Sun, Saturn and Rahu together, Mars towards adhyatma, Leo Mars, weak Moon with strong Mars, the fierce seeker, Mars-Venus); the 9th house of blessings; the ishta from the 5th then the 9th with BPHS avatars; lagna element and the end; mahadashas with their inner theme and Rahu-Venus periods; the as-of moment (MD / AD / PD, slow transits, Sade Sati phase and windows); the revisit homework over past Rahu, Saturn (and Sade Sati) and Ketu periods; the age-sixty Saturn and Jupiter returns; a notes library and anonymised cases. Returns `view` with D1, D9, D20 and the Vimshottari tree to three levels. UI: `/spiritual-lab` |
| POST | `/api/study/rashi-yatra` | Same body as readings; `options: { asOf: YYYY-MM-DD \| null }` (the day to compute age and the running stage for; default today). Signed in (401); role `power` or `admin` read from MongoDB (403 otherwise), any plan. Builds `buildRashiYatraLab` (`src/lib/engine/rashiYatra/`, server only) from the Rashi Yatra class: the twelve rashis as life stages on the Kalapurusha seven-year age arc (0-84) with mind / soul statements, theme and tendencies; the current age band, arc (self 1-4, society 5-8, return 9-12), lagna and Moon stages and birth dasha; planets in each stage with house from the lagna; how every planet delivers through its sign's stage; `detectYogas` grouped into Dhan, Raja (plus Rahu-Ketu Raja by the three class principles), Neech Bhang, Vipreet, Moon and other yogas with the class rules; a notes library. Returns `view` with the D1 grahas. UI: `/rashi-yatra` |
| POST | `/api/study/marriage` | Same body as readings; `options: { asOf: YYYY-MM-DD \| null, marriedOn: YYYY-MM-DD \| null, partner: ChartInput \| null }`. Signed in (401); role `power` or `admin` read from MongoDB (403 otherwise), any plan; both charts are loaded with every varga. Builds `buildMarriageLab` (`src/lib/engine/marriageLab/`, server only) from the marriage classes: promise before event (7th lord, 7th house, Venus, Jupiter's protection, 7th SAV vs 25/28, D9 7th lord, D9 7th, D9 Venus); the houses that hold a marriage; the 7th's struggle × attachment quadrant with the descendant nakshatra; sarvashtakavarga by house and the 7th lord's bhinnashtakavarga; the planet most prominent for marriage (D1, D9, BAV, karakas); the soul's exam (lagna lord vs 7th lord, karma-bond links, the 4th for a woman); karma debt (rin) patterns with how they close and the Rahu–Saturn trigger periods; the five marriage energies (Venus, Jupiter, Moon, Saturn, Rahu); Venus × Jupiter with the strong-Rahu overlay and what can steady it; the Moon (tie to the 7th, insecurity, self-sufficiency and its four combinations); Saturn-Moon (steadies or presses, love vs arranged, 28–35); class-rule checks (Mars and abuse, Mercury taunts, Ketu in the mangalya, identity marriage, kama lords in the 11th, Ketu-Venus, more than one tie, loud 5th / silent 7th, Jupiter or Saturn in Virgo, Venus set, Venus-Jupiter war, malefic in the 7th, 1-5-9 vs 3-6-11, obsession, the Saturn-Moon-Rahu trine); Jupiter-Ketu (link, level, who cuts whom, outcome); unmarried yogas; nakshatra-lord energy; bhava chalit shifts (equal bhavas with the lagna degree mid-1st); navtara from the Moon for every planet plus Jupiter, Saturn, Rahu and the top planet in transit; the dasha platform (yogakaraka delivering through the lagna lord's periods, Saturn preparing for Mercury and Ketu); timing (significator weights, ripening ages, the house of the year, a month-by-month scan of ages 18–60 for supporting dasha + Jupiter/Saturn double transit on the 7th or its lord + year house + Rahu over the 5th/7th, merged into windows; the as-of periods and whether Venus is set); a known marriage date (periods, double transit, year house, the seven- and ten-year marks, Venus periods after it); a partner chart (lagna, lord, D9, Moon, 7th, Ketu and Rahu links, debt on both sides); a notes library and anonymised cases. Returns `view` with D1, D9, the partner's D1/D9 and the Vimshottari tree to three levels. UI: `/marriage-lab` |
| POST | `/api/study/child` | Same body as readings; `options: { asOf: YYYY-MM-DD \| null, partner: ChartInput \| null }`. Signed in (401); role `power` or `admin` read from MongoDB (403 otherwise), any plan; both charts are loaded with every varga. Builds `buildChildLab` (`src/lib/engine/childLab/`, server only) from the santaan classes: the promise in four layers (D1 factors — the 5th, its lord, Jupiter, Moon, Venus, Mars; the D9 5th lord, D9 5th and Jupiter; the D7 lagna lord, Jupiter and the nodes; the 5th from the Moon), the 1-5-9 chain and delay signs; the soul of the child (rinanubandh / dharmik / mokshadayi weighed, planets in the 5th, the 5th lord by house, nakshatra agendas for the 5th, its lord, its occupants, Jupiter and the D7 lagna lord, karmic and lineage hints); each child from the odd D7 houses scored blessing / neutral / debt / transformational with the lord's saptamsha part; beej or kshetra sphuta (sum, sign, nakshatra and pada, odd/even sign and navamsha, D9 and D7); the planets of the body and the male, female and karmic infertility combinations; 10 blessing, 8 curse and 9 spirit yogas condition by condition with remedies by planet; adoption (the four classic conditions, D1/D7/D9 signs, the D9 5th lord's reason, age windows, a gender lean); timing (a month-by-month scan of ages 18–50 for a significator dasha plus Jupiter on the 5th, 9th, lagna or 5th lord, the Moon's involvement, merged into windows; the as-of periods and slow transits); an optional spouse chart (their promise, sphuta, combinations and couple notes); a notes library and anonymised cases. Returns `view` with D1, D9, D7, the spouse's D1/D9/D7 and the Vimshottari tree to three levels. UI: `/child-lab` |

---

## Planetary remedy tracker (Gold+)

| Method | Path | Auth | Plan | Notes |
|--------|------|------|------|-------|
| GET | `/api/remedies/practices?chartKey=` | yes | **gold** | Your beej-mantra japa and weekday-fast trackers for a chart |
| POST | `/api/remedies/practices` | yes | **gold** | Start a tracker. Body `chartKey`, `practiceId`, optional `length` (1–60), `timeZone` (sets where each day starts) |
| PATCH | `/api/remedies/practices/[id]` | yes | **gold** | Body `action`: `tick` / `untick` with `dayIndex` (0–59), `restart`, or `abandon`. Only today can be ticked; a missed practice day restarts the run |
| DELETE | `/api/remedies/practices/[id]` | yes | **gold** | Delete a tracker |

---

## Marriage

| Method | Path | Auth | Plan | Notes |
|--------|------|------|------|-------|
| GET | `/api/marriage/gochar-windows` | yes | **gold** | Ju–Sa window scan. `ascRashi` required, `years` 1–20. `requirePlanGate`; not in `src/proxy.ts` `GOLD_API` |

## Numerology

| Method | Path | Auth | Plan | Notes |
|--------|------|------|------|-------|
| POST | `/api/numerology/premium` | yes | **gold** | Numerology predictions + remedies. Body `birthDate`, optional `name`, `gender`, `system`, `today` (caller's local date). `userWrite` preset + `requirePlanGate`; free core numbers are computed client-side |
| GET | `/api/numerology/calendar` | yes | **gold** | Yearly `.ics` of personal-day ratings with the sunrise tithi. Query `birthDate`, `year`, `lat`, `lng`, `tz`, optional `include` (`highlights` / `all`), `name`. `muhurtaRead` preset |
| GET, POST | `/api/numerology/saved` | yes | — | List or save your numerology readings (`chartRead` / `chartWrite` presets); POST returns `readingId` |
| GET, DELETE | `/api/numerology/saved/[id]` | yes | — | Open or delete one saved reading (owner only; bad id → 400) |
| POST | `/api/numerology/save-to-client` | yes | **platinum** | Adds a numerology prediction note to a CRM client and, with `includeRemedies`, up to 5 urgent/important remedies. Body `clientId`, optional `name`, `includeRemedies`, `today`. Recomputed from the stored client. `clientsWrite` preset |

---

## User / account

| Method | Path | Auth | Plan | Notes |
|--------|------|------|------|-------|
| GET | `/api/user/me` | yes | — | Profile |
| PATCH | `/api/user/me` | yes | soft (Pt brand) | Prefs; white-label Platinum |
| GET, POST | `/api/user/default-chart` | yes | — | Personal default chart |
| GET | `/api/user/export` | yes | — | Account data export |
| DELETE | `/api/user/account` | yes | — | Delete account (admins blocked) |
| GET | `/api/user/subscription` | yes | — | Plan + subscription |
| POST | `/api/user/subscription/cancel` | yes | — | Cancel at period end |
| GET | `/api/user/plan-status` | yes | — | Renewal banner: `{ stage: null }`, or `{ stage: '7d' \| '1d' \| '0d', plan, expiresAt, daysLeft, renewPath, renewalOff }` when the paid plan ends within 7 days or ended in the last 3 (`src/lib/services/planExpiry.ts`) |

---

## Feature requests

| Method | Path | Auth | Plan | Notes |
|--------|------|------|------|-------|
| GET | `/api/feature-requests` | optional | — | List requests. Query `sort` (`top` \| `new`), `status` (declined hidden unless `all`). Signed in, each row has `hasVoted` and `isMine` |
| POST | `/api/feature-requests` | yes | — | Submit a request. `featureRequest` preset |
| POST, DELETE | `/api/feature-requests/[id]/vote` | yes | — | Add or remove your vote. `featureVote` preset; unknown id → 404 |

---

## Payment / subscription

| Method | Path | Auth | Plan | Notes |
|--------|------|------|------|-------|
| POST | `/api/payment/checkout` | yes | — | Create Razorpay order |
| POST | `/api/payment/verify` | yes | — | Verify payment + upgrade |
| POST | `/api/webhooks/razorpay` | HMAC | — | No session; signature required |
| POST | `/api/cron/plan-expiry` | Bearer `CRON_SECRET` | — | Daily job (`.github/workflows/plan-expiry.yml`): emails paid users whose plan ends within 7 days, within 1 day, or ended in the last 3 days; each stage once per paid period (`User.expiryRemindersSent`), skipped when renewal is turned off. Returns `{ checked, sent, skipped, failed, emailConfigured }`. 503 without the secret, 401 on a wrong one. `cron` preset |
| GET | `/api/subscription/pricing` | no | — | Public so the pricing page works logged out |
| POST | `/api/subscription/coupon/validate` | optional | — | Uses the session when present for new-user coupon rules |
| GET | `/api/payment/request` | yes | — | Your open manual payment request, so the pricing page can show its status |
| POST | `/api/payment/request` | yes | — | Ask the team to set up a paid plan by hand (failed checkout or paying from outside India). Body `plan` (`gold` \| `platinum`), `interval`, `currency` (`INR` \| `USD`, default USD), `country`, `method` (`paypal` \| `wise` \| `upi` \| `bank` \| `other`), `reason` (`checkout_failed` \| `international` \| `other`), `message`, `failureNote`. `paymentRequest` preset. The team invoices and activates from `/admin/payment-requests` |

Default list prices (INR): `src/lib/subscription/pricing.ts` — may be overridden by `BillingConfig` in Mongo. When the admin turns on USD pricing, non-INR checkouts go through Razorpay with PayPal only (wallet and Pay Later); the page's COOP is `same-origin-allow-popups` so the PayPal window can talk back.

---

## Muhurta (Gold+)

| Method | Path | Auth | Plan | Notes |
|--------|------|------|------|-------|
| GET | `/api/muhurta/timeline` | yes | **gold** | Timeline windows |
| POST | `/api/muhurta/report` | yes | **gold** | Report |
| GET | `/api/muhurta/m1` | yes | **gold** | Muhurta M1 verdict for one moment. Query `date`, `time`, `lat`, `lng`, `tz`; optional `purposes` (comma list of `education`, `marriage`, `house`, `journey`, `religious`, `service`, `digging`, `agriculture`, `vows`, `deeksha`, `pilgrimage`, `lastRites`), `nature` (`dhruva` … `tikshna`), and person inputs `natalNak`, `natalMoon`, `natalLagna`, `dashaLord`, … Engine `src/lib/engine/muhurtaM1/`, service `src/lib/services/muhurtaM1.ts` |
| GET | `/api/muhurta/m1/days` | yes | **gold** | Month calendar for M1: same query without `date` / `time`, plus `month` (`YYYY-MM`). Each day is cut at sunrise and at tithi / nakshatra ends (pieces under 20 min merged). Cached in Redis for 7 days per month, place and option set |
| GET | `/api/muhurta/m1/today` | yes | **gold** | M1 day card for `date`, place and person inputs |

Also gated in `src/proxy.ts` for `/muhurta` and `/api/muhurta`. `/muhurta` opens on M1; `?view=m2` (or any finder parameter) opens the older finder (M2), which uses the timeline and report routes.

---

## Astro-Vastu (Gold+)

| Method | Path | Auth | Plan | Notes |
|--------|------|------|------|-------|
| POST | `/api/vastu/export` | yes | **gold** | Printable Astro-Vastu HTML. Body `{ meta, home? }`; `home` = optional door, rooms, Ayadi size (Zod-validated) |

Also gated in `src/proxy.ts` (`PROTECTED_API` + `GOLD_API`).

---

## Lal Kitab (Gold+)

| Method | Path | Auth | Plan | Notes |
|--------|------|------|------|-------|
| GET | `/api/lal-kitab/remedies?chartKey=` | yes | **gold** | List trackers for a chart key |
| POST | `/api/lal-kitab/remedies` | yes | **gold** | Start a 43-day remedy (`upayId`, `chartKey`) |
| PATCH | `/api/lal-kitab/remedies/[id]` | yes | **gold** | `tick` / `untick` / `restart` / `abandon` |
| DELETE | `/api/lal-kitab/remedies/[id]` | yes | **gold** | Remove tracker |
| POST | `/api/lal-kitab/export` | yes | **gold** | Printable HTML report |

Also gated in `src/proxy.ts` (`PROTECTED_API` + `GOLD_API` for `/api/lal-kitab`). Chart PDF/email includes an optional Lal Kitab chapter via `buildLalKitabChapterHtml`.

---

## Clients CRM (Platinum)

| Method | Path | Auth | Plan | Notes |
|--------|------|------|------|-------|
| GET, POST | `/api/clients` | yes | **platinum** | List / create |
| GET, PATCH, POST, DELETE | `/api/clients/[id]` | yes | **platinum** | Item + notes/remedies |

---

## Ephemeris / tools (public)

| Method | Path | Auth | Plan | Notes |
|--------|------|------|------|-------|
| GET | `/api/health` | no | — | Liveness (Render health check). Never touches MongoDB or Redis |
| GET | `/api/health/ready` | no | — | Readiness for uptime monitors: `{ status: 'ok' \| 'fail', checks: { mongo, redis, chartQueue }, tookMs, checkedAt }`. 200 when MongoDB and Redis answer (Redis `off` when not configured) and the chart queue is below the anonymous shed depth; 503 otherwise. Answer reused for 10 s. `healthReady` preset |
| GET | `/api/panchang` | no | — | Daily panchang |
| GET | `/api/panchang/festivals` | no | — | A year of festivals, vrats, sankrantis and eclipses for a place. Query `year`, `lat`, `lng`, `tz`, `place`, `lang`, `kinds`, optional `birthTithi` + `birthMasa` (janma tithi birthday), `format` (`json` \| `ics`) |
| GET | `/api/horoscope/daily` | no | — | Daily sign horoscope. Query `date`, `sign`, `lang` (`en` \| `hi`) |
| GET | `/api/transit` | no | — | Personal timeline (`data`) and `currentPositions`. Defaults: `ascRashi=1`, `months=12` (1–24), today, English |
| GET | `/api/transit/eclipses` | no | — | Solar and lunar eclipses for `lat`, `lng`, `years` (1–3, default 2); cached daily |
| GET | `/api/transit/sade-sati` | no | — | Sade Sati / Kantaka / Ashtama from Moon |
| GET | `/api/transit/slow-spans` | no | — | Saturn / Jupiter / Rahu / Ketu sign spans for the next `years` (default 12, max 20); career change windows |
| GET | `/api/transit/aspects` | yes | gold | Gochara aspects + double/triple windows |
| GET | `/api/transit/moorthy` | no | — | Ju/Sa Moorthy Nirnaya (ingress weekday) |
| POST | `/api/transit/moon` | no | — | Moon passages over natal grahas / lagnas / upagrahas (72h + 27d) |
| POST | `/api/transit/forecast` | yes | gold | Predictive forecast: gochar + Vedha, BAV, MD/AD weighting, life-area scores, windows, ingress/station events (≤24 months) |
| GET | `/api/transit/calendar` | yes | gold | Monthly gochar calendar (`format=html` printable) |
| POST | `/api/transit/nadi-triggers` | yes | gold | Bhrigu Nadi gochar triggers: Saturn on natal Sun, Rahu/Ketu on natal Saturn, Saturn on natal Mars and the ~9-year node return, each window graded with the natal promise (D1/D9/D6). Body `ascRashi`, `natal` (graha positions), optional `asOf`, `backYears` (0–30), `aheadYears` (1–15), `lang`. Engine `nadiGocharTriggers.ts`; UI `/transit/nadi` |
| GET | `/api/transits/planets` | no | — | Nine sidereal planet positions at 06:00 UTC on `date` (default today). A valid `at` instant overrides that time |
| GET | `/api/nakshatra/moon-calendar` | no | — | Moon's nakshatra at ~06:00 local for each day of a month, plus star-change times. Query `year`, `month`, `tzOffset` (minutes east of UTC), `ayanamsha`. Feeds Nakshatra Best Days. `publicEphemeris` preset |
| GET | `/api/nakshatra/returns` | yes | **gold** | Vedic star birthdays (next 5 years) and monthly Janma-nakshatra returns (next 12 months). Query `birthNak` (0–26), `sunRashi` (1–12), `ayanamsha`. `muhurtaRead` preset |
| GET | `/api/nakshatra/slow-transits` | yes | **gold** | Saturn / Jupiter / Rahu / Ketu nakshatra stays from 1 Jan of last year through 5 years ahead (retro re-entries included). Query `ayanamsha`, `node` (`mean` \| `true`). Tara is applied in the browser from the birth star. `muhurtaRead` preset |
| GET | `/api/atlas/search` | no | — | Geocode (Photon / Open-Meteo / Nominatim + Redis) |

---

## Admin

Every handler uses `defineAdminRoute` with an admin security preset. The wrapper requires sign-in (401), validates declared inputs, and checks the MongoDB admin role before calling the service (403 for a non-admin with valid input). Malformed `[id]` parameters return 404. These routes are also gated in `src/proxy.ts`.

| Method | Path | Notes |
|--------|------|-------|
| GET | `/api/admin/stats` | Dashboard stats |
| GET, PATCH | `/api/admin/users` | List / mutate plan·role (`user` \| `power` \| `admin`; the last admin cannot be demoted) |
| GET | `/api/admin/users/[id]` | User detail |
| GET | `/api/admin/charts` | Chart list |
| DELETE | `/api/admin/charts/[id]` | Delete chart |
| GET | `/api/admin/audit` | Audit log, 30 a page. Filters: `action` (exact, or `user.*` for a group), `adminId`, `targetType`, `target` (a target id, or part of the email the entry is about), `from` / `to` (YYYY-MM-DD, India time, both days included). Also returns `facets`: every action, admin and target type in the log with counts |
| GET | `/api/admin/growth` | Growth trends: `?weeks=` 12, 26 or 52; weekly signups, first payments, lapsed paid plans and signups who paid (weeks start Monday, India time), each total against the weeks before |
| GET | `/api/admin/usage` | Feature usage: for saved charts, Kundali Milan, numerology, Lal Kitab and remedy trackers and the Client CRM, users per current plan, records saved and added in `?days=30` or `90`, tracker outcomes, and up to 30 users at 80% or more of their chart or match save limit |
| GET | `/api/admin/email` | Email report for `?days=7`, `30` or `90`: sends and failures by kind (from `EmailEvent`), the latest 50 failures with address and error, the last 20 announcements (from the audit log), and unsubscribe counts |
| POST | `/api/admin/jobs/plan-expiry` | Runs the daily plan-expiry reminder job now (dashboard "Run now"); same code and run record as `/api/cron/plan-expiry`, logged as `job.run` in the audit log. Safe to repeat: each reminder goes out once per paid period |
| GET | `/api/admin/payments` | Payments: `?days=` 7, 30 or 90, optional `kind` (a problem kind) and `page`. Checkouts started and paid, payments received per currency, problems from the PaymentEvent log (paginated), checkouts left unpaid an hour on (per user), refunds and lost disputes |
| GET | `/api/admin/security` | Security events: `?hours=` 24 or 168, optional `event`. Counts per hour and event, last seen, the 10 IPs behind most events, and the latest events with their details, from Redis (`src/lib/security/eventStore.ts`, kept 8 days). `stored: false` with `redisError` when Redis refuses |
| GET | `/api/admin/revenue` | Revenue |
| GET, PUT | `/api/admin/billing` | Prices / coupons |
| GET | `/api/admin/payment-requests` | Filter and paginate manual payment requests |
| POST | `/api/admin/payment-requests` | Create a request on a user's behalf (by email or id), e.g. a PayPal payment Razorpay marked failed. Body `user`, `plan`, `interval`, `currency`, `method`, `reason`, `failureNote`, `adminNote` |
| PATCH | `/api/admin/payment-requests/[id]` | Mark invoiced, paid or rejected |
| PATCH, DELETE | `/api/admin/feature-requests/[id]` | Moderate a feature request |
| GET | `/api/admin/social/data` | Build Social Studio data for a date and city |
| GET | `/api/admin/social/events` | List calendar events for a date range |
| GET, POST | `/api/admin/social/posts` | List or create scheduled posts |
| PATCH, DELETE | `/api/admin/social/posts/[id]` | Update or remove a scheduled post |
| POST | `/api/admin/broadcast` | Email blast |
| GET, POST | `/api/admin/cleanup` | Redis cache maintenance — targets `chart` (all known versions), `panchang`, `atlas`, `horoscope`, or `all` |

---

## Security presets

Defined in `src/lib/security/presets.ts`. Typical mapping:

| Preset family | Behavior |
|---------------|----------|
| `chartRead` / `chartWrite` / `chartHeavy` / `chartImport` | Chart RL; writes = same-origin + body cap |
| `userRead` / `userWrite` | Profile |
| `clientsRead` / `clientsWrite` | CRM |
| `publicEphemeris` / `muhurtaRead` | Public / muhurta RL |
| `adminRead` / `adminMutate` | Admin |
| `authSignup` / `authForgotPassword` / … | Strict auth write RL |
| `paymentCheckout` / `paymentVerify` | Payment RL |
| `webhook` / `health` / `healthReady` | Webhook / health RL |
| `cron` | Scheduled jobs: strict IP RL, small body cap, no same-origin check (bearer secret checked in the route) |

---

## Related

- Architecture: [SYSTEM_DESIGN.md](./SYSTEM_DESIGN.md)
- Deploy / secrets: [SECURITY_DEPLOY.md](./SECURITY_DEPLOY.md)
- Models: [DATA_MODEL.md](./DATA_MODEL.md)
