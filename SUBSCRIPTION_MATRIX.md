# Subscription Entitlements Matrix

Source-of-truth summary for **enforced** feature access by plan.

**Default list prices (INR)** from `src/lib/subscription/pricing.ts` (admin `BillingConfig` / `/pricing` may override):

| Plan | Monthly | Yearly |
|------|---------|--------|
| Gold | ₹168 | ₹1,443 |
| Platinum | ₹336 | ₹2,888 |

Canonical plan ids: `free` | `gold` | `platinum`.

| Feature | Free | Gold | Platinum | Enforced In |
| --- | --- | --- | --- | --- |
| Core chart calculation | Yes | Yes | Yes | `src/app/api/chart/calculate/route.ts` |
| Varga charts | 16 Shodashavarga | 16 Shodashavarga | Full 42-suite | `src/lib/engine/vargas.ts` (`PLATINUM_VARGAS`), `VargaSwitcher`, `filterChartVargasForPlan` |
| Save charts (library limit) | 20 | 200 | Unlimited | `src/lib/subscription/entitlements.ts`, `src/app/api/chart/save/route.ts`, `src/app/api/chart/bulk-import/route.ts` |
| Save Kundali Milan | 20 | 200 | Unlimited | `src/app/api/milan/save/route.ts` — separate cap, same numbers as chart saves. List and delete: `/api/milan/list`, `/api/milan/[id]`. Session is in the handler; these paths are not in `src/proxy.ts` `PROTECTED_API` |
| Public chart share links | Yes | Yes | Yes | `src/app/api/chart/public/route.ts`, `src/app/api/chart/toggle-public/route.ts` |
| Chart library search | Yes | Yes | Yes | `src/app/api/chart/search/route.ts` |
| Export chart (PDF/HTML) | No | Yes | Yes | `src/app/api/chart/export/route.ts`, `src/proxy.ts` (`/api/chart/export`) — includes Gochar Phala and Lal Kitab chapters |
| Lal Kitab (Teva, Learn, Nishaniyan, current-year Varshphal summary, 1 remedy) | Yes | Full reading + Teva check | Full reading + Teva check | UI: `LalKitabPanel` / `/lal-kitab` (`planMeetsUiGate`, Gold+ for gated tabs; Teva correction Gold) |
| Lal Kitab PDF export | No | Yes | Yes | `POST /api/lal-kitab/export` — `requirePlanGate('gold')`, `src/proxy.ts` |
| Astro-Vastu PDF report | No | Yes | Yes | `POST /api/vastu/export` — `requirePlanGate('gold')`, `src/proxy.ts` |
| Astro-Vastu household view (owner + up to 5 saved charts) | No | No | Yes | UI gate in `HouseholdView`; member charts via `GET /api/chart/list` + `POST /api/chart/calculate`, scored in the browser |
| Lal Kitab 43-day remedy tracker | No | Yes (saved) | Yes | `GET/POST /api/lal-kitab/remedies`, `PATCH/DELETE /api/lal-kitab/remedies/[id]` — Gold+ |
| Planetary remedy tracker (daily mantra japa, weekly fast) and Vastu zone practices (`vastu.<zone>`, daily 21/40 days) | Teaser | Yes (saved) | Yes | `GET/POST /api/remedies/practices`, `PATCH/DELETE /api/remedies/practices/[id]` — Gold+ |
| Festival & vrat calendar export (.ics), eclipse impact on chart, business & friendship compatibility | Yes | Yes | Yes | `GET /api/panchang/festivals`, `GET /api/transit/eclipses`; partner compatibility is computed in the browser |
| Export chart (XLSX) | No | Yes | Yes | `src/app/api/chart/export-xlsx/route.ts` (`requirePlanGate`), `src/proxy.ts` |
| Marriage gochar windows | No | Yes | Yes | `GET /api/marriage/gochar-windows` — `requirePlanGate('gold')`. Not listed in `src/proxy.ts` `GOLD_API` |
| Numerology predictions, remedies, advanced tools, PDF | Teaser: this year's personal-year theme and overview, today's colours and metal | Yes | Yes | `POST /api/numerology/premium` — signed in; plan from MongoDB, Free gets `{ preview: true, annual, wearToday }` only. Core numbers, grids, arrows, name depth, spelling comparison and Katapayadi stay free |
| Numerology year calendar (.ics with tithi) | No | Yes | Yes | `GET /api/numerology/calendar` — `requirePlanGate('gold')` |
| Business numerology + launch-date finder | No | Yes | Yes | Advanced Tools tab (UI gate; client-side calculator) |
| Save numerology to CRM client | No | No | Yes | `POST /api/numerology/save-to-client` — `requirePlanGate('platinum')` |
| Transit hub advanced (Forecast, Sade Sati, Aspects, Nadi triggers, Bi-wheel, Calendar) | Overview + Roadmap + Live Transit + Moon Passages + Eclipses; Forecast, Aspects, Nadi triggers and Calendar show a headline preview (headline + up to 2 lines); Sade Sati and Bi-wheel faded under PlanGate | Yes | Yes | UI: `TransitHub` PlanGate (Sade Sati, Bi-wheel), `TransitTeaser` in the four panels; API: `/api/transit/calendar`, `GET /api/transit/aspects`, `POST /api/transit/forecast`, `POST /api/transit/nadi-triggers` — signed in; plan from MongoDB, Free gets `{ preview, headline, lines }` (`src/lib/services/transitPreview.ts`); calendar `format=html` is Gold. Sade Sati API stays public for the free dashboard card. Moon Passages (`/transit/moon`, `POST /api/transit/moon`) is free like Live Transit |
| Bulk XLSX import | Yes* | Yes* | Yes* | `src/app/api/chart/bulk-import/route.ts` — subject to save limits, not plan tier in API |
| Email chart reports | No | No | Yes | `src/app/api/chart/send-email/route.ts` |
| Bulk ZIP export | No | No | Yes | `src/app/api/chart/bulk-export/route.ts` |
| Client CRM list/create | No | No | Yes | `src/app/api/clients/route.ts` |
| Client CRM item ops (GET/PATCH/POST/DELETE) | No | No | Yes | `src/app/api/clients/[id]/route.ts` |
| White-label brand fields | No | No | Yes | `src/app/api/user/me/route.ts`, `src/app/api/chart/public/route.ts`, export/email branding |
| Muhurta pages/APIs (M1 engine and M2 finder) | Page open to everyone, no sign-in. M1 for today: the day card at the place (limbs, day yogas, works graded good / care / avoid) and the moment check on today's date (verdict, checklist, matching, day map); controls and Essentials. All of Muhurta M2 (range search + 24h timeline; its printable report needs a free sign-in). The M1 month calendar and other dates (day card and moment check) shown locked | Yes | Yes | `/muhurta` is public. `src/proxy.ts`: `/api/muhurta/m1` (exact), `/m1/today` and `/api/muhurta/timeline` are open (`auth: false`, rate limited by IP); `/api/muhurta/report` is sign-in only; `/api/muhurta/m1/days` is Gold (`GOLD_API` + `plan: 'gold'`). The `/m1` and `/m1/today` handlers give Free and signed-out callers today ±1 day only (`assertFreeMuhurtaDay`). UI: `MuhurtaM1Panel`, `M1Today` (`canBrowse`) |
| Astrocartography map, lines, parans, yogatara parans, overlays, compare (raw activation score) | Yes | Yes | Yes | `src/app/api/chart/astrocartography/route.ts` (public, rate limited) |
| Astrocartography read through the chart (functional nature, dasha timing, relocated chart, solar return per place, couples) | Teaser | Yes | Yes | UI only: `src/lib/engine/acgChartProfile.ts` runs on the chart the user already holds; `AcgPlaceDrawer`, `AstroCartographyAnalysis`, `AcgCouplePanel` (`PlanGate`) |
| Astrocartography transit windows over a place | No | Yes | Yes | `src/app/api/chart/acg-transits/route.ts` (`requirePlanGate('gold')`), `src/proxy.ts` (`GOLD_API`) |
| Vimshottari MD/AD full interpretation (“More”) | Teaser only | Yes | Yes | UI: `DashaInterpretationPanel` (`userPlan` / Gold+) |
| Interpretation hub (overview, planets, houses, rashis, strength, transit, dasha) | Overview tone map + first 3 themes (also on public `/chart/[slug]`) | Yes | Yes | `POST /api/readings/interpretation` (plan from MongoDB; Free gets the preview only); public page builds the Free preview on the server |
| AI prompt export (copy chart as a prompt for ChatGPT / Claude / Gemini; topic studies incl. personality, career, marriage, love, wealth, health, education, children, spirituality) | Short prompt only (teaser: essentials + Personality & mind focus; other focus studies locked); Prashna prompt short only | Full prompt: every calculation, Interpretation hub notes, focus studies with Vedaansh engine readings per topic; Prashna full prompt with house reference | Yes | `POST /api/readings/ai-prompt` → `buildAiPrompt()` on the server (plan from MongoDB; Free forced to short). `buildPrashnaAiPrompt` still runs client-side |
| Tattva Prediction (trikona map, Agni/Artha/Vayu/Moksha, Active/Reactive spice, Moon gate, house×karaka×rashi composer) | Overview teaser (also on public `/chart/[slug]`) | Yes | Yes | UI: `TattvaPredictionPanel` / Core Analysis → Tattva; dasha strip in `DashaInterpretationPanel`; public tab teaser |
| Naamkaran (classical janma-naam — Moon pada, gender syllable parity, Karakamsha Ishta; Rashi naam and two-name on Gold; Shadbala/Navtara checks) | Moon-pada letter + syllable count | Yes | Yes | UI: `NaamkaranPanel` / Core Analysis → Naamkaran (`planMeetsUiGate`, Gold+) |
| Cosmic Weather full guidance | Labels + short lines | Yes | Yes | UI: `PersonalDayCard` (`userPlan` / Gold+) |
| Astro Vastu full analysis | Chart + compass preview | Yes | Yes | UI: `AstroVastuPanel` (`userPlan` / Gold+) |
| Sarvatobhadra Chakra full | Birth star + grid with today's transits; Life Advisor faded under PlanGate | Yes | Yes | UI: `sbc/page` (`userPlan` / Gold+); `SbcAdvisor` preview, `SbcCenterColumn` |
| Nakshatra core lab (Profile, Planets, Navtara, Taramandal, Life Journey, Best Days, Muhurta, Panchaka, Compat, Remedies, Name Letters, Gandmool, Ghatak, Nadi Nakshatras) | Yes | Yes | Yes | UI: `NakshatraPanel` tabs via `NAKSHATRA_GROUPS` in `navConfig.ts` |
| Nakshatra Profession full | Indicators + blueprint teaser | Yes | Yes | `POST /api/readings/nakshatra` `{ kind: 'profession' }` (plan from MongoDB); UI `NakshatraProfessionTab` |
| D10 Synthesis profession card (Dashamsa workspace) | Classical sources (Phaladeepika, D10 Mahatphala, D10 Lagna, Digpala); "part of Gold" line instead of the nakshatra formula | Plus the Nakshatra career formula and nakshatra / combo fields | Yes | Rest of the workspace is free and built in the browser; the nakshatra part comes from `POST /api/readings/nakshatra` `{ kind: 'dashamsa' }` |
| Nakshatra Medical full | Indicators + constitution teaser | Yes | Yes | `POST /api/readings/nakshatra` `{ kind: 'medical' }` (plan from MongoDB); UI `NakshatraMedicalTab` |
| Seven chakras (Planets workspace) | Birth-chart scores and states for all 7, pattern name, today's Moon chakra, one summary (weakest chakra), bija mantras, dosha and gland per chakra, Mahadasha rows of the lifetime dasha map | Plus transits and running dasha for any date, reasons behind every score, pattern text, full remedies (mantra, timing, asanas, pranayama, gemstone), D9 check per chakra, "what to watch" body notes, Antardashas in the dasha map, 21/43-day chakra practice tracker (`/api/remedies/practices`, `chakra.<id>`) | Yes | `POST /api/readings/chakras` `{ date? }` (plan from MongoDB; Free ignores `date`); UI `SevenChakrasPanel` |
| Finance & Wealth (`/finance`) | Wealth chart (D1, D2, D9, D10, D11) with lens highlights and house drawer, six snapshot bands and headlines (no reasons), wealth yoga names and status, running Vimshottari period, today's market-sky headline and commodity-group bands | Plus every reason and data table: yoga formation and cancellation, sources of income (money houses, D2 Hora, D11), Indu / Hora / Shree Lagna and Bhrigu Bindu, Jaimini AL, Ashtakavarga wealth grid, 20-year money timeline (Vimshottari with Yogini and Chara), 24 months of money windows (gochara, double transit, kakshya, eclipses), this year's Varshaphal sahams and Muntha, debt and loss, KP cusp sub-lords, market sky (30-day commodity calendar, new and full moons with the storage rule, sky events, signs and their articles), money remedies with muhurta date links; wealth chapter in the PDF dossier | Same as Gold, plus a finance tab on each CRM client card | `POST /api/readings/finance` (plan from MongoDB); UI `FinanceDesk` |
| Nakshatra Kota Chakra | Natal fort (Swami, Pala, seats) | Natal + live transit overlay | Same as Gold | UI: `NakshatraExtrasTab` Kota section (`planMeetsUiGate` for transit view) |
| Nakshatra Slow Transits | Current star and tara for Saturn, Jupiter, Rahu, Ketu; timeline and coming stays locked | Yes | Yes | UI: `NakshatraExtrasTab`; API: `GET /api/nakshatra/slow-transits` — signed in; plan from MongoDB, Free gets only the current stays (`preview: true`, `no-store`) |
| Nakshatra system / advanced | Special-star table (teaser) | Yes | Yes | UI: `NakshatraAdvancedTab` / system sections — special-star transits, star-lord chain, Latta, sensitive degrees, star birthday are Gold+; API: `GET /api/nakshatra/returns` (`requirePlanGate('gold')`) |
| Nakshatra moon calendar | Yes | Yes | Yes | API: `GET /api/nakshatra/moon-calendar` (public; feeds Best Days) |
| Planetary Energy Cycles | 2-cycle preview (short summary) | Yes | Yes | UI: `PlanetaryEnergyCyclesPanel` / `PlanetsWorkspace` (Gold+) |
| Moon Kalas & Manas | Active kala + primary manas overview | Full 16 kalas, 7 manas, past-life flags | Full | `POST /api/readings/planet` (Free: overview fields only); UI `MoonKalasManasPanel` / Planets → Moon tab |
| Sun · 12 Adityas | Primary Aditya + karakatva teaser | Full 12 Adityas, spiritual, afflictions | Full | `POST /api/readings/planet` (Free: overview fields only); UI `SunAdityasPanel` / Planets → Sun tab |
| Prashna M1 (horary chart, panchang, vargas, planets, dasha; Essentials tabs per book chapter with class notes; share link and saved-prashna library) | Yes (dasha to 4 levels) | Yes (dasha to 6 levels) | Yes | UI: `PrashnaM1Panel` (default view of `/prashna`) |
| Prashna M2 — Kerala / Vedic / KP | Satpanchasika only | Yes | Yes | UI: `PrashnaM2` (Gold+) |
| Relationship and marriage | D1 lagna chart and five score lines | Full reading, including the divisional bond reading (D3, D4, D7, D9) | Full reading, plus extended divisionals | UI: `RelationshipMarriagePanel` (`planMeetsUiGate`, Gold+) |
| Career and profession | D1 chart, five scores, and the five professional-method answers | Full reading, including the seven-step method | Full reading, including the seven-step method | UI: `CareerProfessionPanel` (`planMeetsUiGate`, Gold+) |
| Dosha & Upay (Shrap) | Flag severity teaser (present/watch counts) | Full Pitru/Matru/Sarpa/Guru/Brahmin/Stri desk, children focus, addiction signatures, lending risk, Jupiter remedy timing | Same as Gold | UI: `ShrapDoshaPanel` on `/dosha` (`planMeetsUiGate`, Gold+); dashboard flags via `getDoshaSnapshot` |
| Kundali Milan — Ashtakoot, Deep Milan, Porutham, dosha, charts, dasha, panchang | Yes | Yes | Yes | `src/app/compare/page.tsx` |
| Kundali Milan match-making | Headline, lagna, and summary | Steps, four pillars, division overlay | Same as Gold | UI: `MilanMatchMakingPanel` (Gold+) |
| Kundali Milan married life | Summary, Moon, 4th, 10th, and five scores | Cross-chart reading, houses, partner, separation, timing, divisional bond for each partner and the pair | Same as Gold | UI: `MilanMarriedLifePanel` (Gold+) |
| Kundali Milan All Sections and print | Locked button linking to plans | Yes | Yes | UI: `compare/page.tsx` (`fullMilan`, Gold+) |
| Bhrigu Saral Paddhati (BSP) years (Nadi workspace, Houses panel, dashboard card) | Yes | Yes | Yes | UI only (`BspTab`, engine `nadi/bsp.ts`, `bspPredict.ts`); lived-year marks stay in `localStorage`. The BSP chapter rides the Gold PDF export and the BSP table the full AI prompt |
| Learn pages (`/learn`: 27 nakshatras, 12 ascendants, 9 planets) | Yes | Yes | Yes | Public, indexed; built only from free guide text (Gold planet-panel readings stay server-only) |
| Study tools: Remedy Workbench and the seven labs (Yogini, Medical, Profession, Spiritual, Rashi Yatra, Marriage, Child) | Role `power` or `admin` | Role `power` or `admin` | Role `power` or `admin` | Not plan-gated: `/api/remedies/workbench` and `/api/study/*` check the MongoDB role (401 signed out, 403 otherwise); pages are `noindex` |

\*Bulk import is available to any authenticated user until the plan’s chart save cap is reached.

## Notes

- Paid plans automatically downgrade to Free behavior after `planExpiresAt` (`getEffectivePlan` in `entitlements.ts`). The stored plan is cached for 60 s in Redis; payment activation, revocation, admin edits and account deletion clear it, so a change applies on the next request.
- Plan names are canonicalized to: `free`, `gold`, `platinum`.
- Live checkout: Razorpay (`/api/payment/checkout`, `/api/payment/verify`, `/api/webhooks/razorpay`). With USD pricing on, non-INR checkouts show only PayPal (wallet and Pay Later) through Razorpay. A user whose checkout failed, or who pays from outside India, can file a manual request (`/api/payment/request`); admins can also file one for them, then invoice and activate it from `/admin/payment-requests`.
- Route lists for `src/proxy.ts` live in `src/lib/security/proxyRules.ts`. `/api/subscription/*` is public. Milan and marriage gochar gates live in the route handlers.
- Early renewals extend the current period. An upgrade starts immediately. Platinum users cannot buy Gold. Full refunds and lost disputes remove the plan.
- **Teaser routes** (`/api/muhurta/m1/today` — also open signed out, the four transit tabs, `/api/nakshatra/slow-transits`, `/api/numerology/premium`) are signed-in routes without `plan:`; the handler reads the plan from MongoDB (`isFreePlan`) and sends Free a trimmed preview. `__tests__/security/freeTeasers.test.ts`, `transitRoutes.test.ts` and `numerologyRoutes.test.ts` check what Free receives.
- The dashboard **Relationship & Career** card shows Free the server teaser of both readings (headline, scores, dominant planet).
- **Server-built readings** (`/api/readings/*`: career, relationship & marriage, Kundali Milan, Interpretation hub, planet panels Sun–Ketu, Nakshatra profession / medical, seven chakras, finance & wealth, AI prompt) read the plan from MongoDB and send Free only the teaser.
- **UI-only teasers** (Tattva, dasha “More”, planetary remedies / energy cycles, etc.) pass `userPlan` and use `planMeetsUiGate` / `PlanGate`. They do not have dedicated paid API routes — treat them as conversion surfaces; server gates still apply wherever an API exists for the same domain. Their full result is computed in the browser, so a determined visitor can read it: this is accepted (decided 2026-12-03) because they are built from teaching tables that free pages and Social Studio already ship. Planetary remedies, energy cycles and Lal Kitab were checked and stay in the browser for that reason. A reading whose Gold text is not already free elsewhere goes on the server (`/api/readings/*`).
