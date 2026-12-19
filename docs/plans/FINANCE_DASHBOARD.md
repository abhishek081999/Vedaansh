# Finance & Wealth (Dhana) — dashboard plan

Status: **Phases 1–7 done** (2026-12-07). Engine in `src/lib/engine/finance/`; reading `src/lib/readings/finance.ts`; route `POST /api/readings/finance`; page `/finance` (`src/features/finance/`). Open items are listed under each phase's notes.

Phase 1 notes:
- D11 is `D11` in `vargas.ts` (Sanjay Rath's reckoning) but **not** in `VARGA_FUNCTIONS`: the 42-scheme count is tested and marketed. The cyclic count gives the same signs, so there is no second scheme. Add it to the chart payload in Phase 4 for the chart tab.
- Yogas built: Dhana (BPHS lord links), Lakshmi, Vasumati, Adhi, Sunapha / Anapha / Durudhura, Kemadruma (with bhanga), Chandra-Mangala, Mahabhagya, Shakata (with bhanga), Daridra (with bhanga and Viparita note).
- Open research: BPHS lagna-specific Dhana yogas (Sun in own sign in the 5th with the 11th condition, etc.) need checking against an edition before they go in. Chapter references are by topic, not number.
- English only so far; Hindi text in Phase 5.

Phase 2 notes (2026-12-06), tests in `__tests__/engine/financePhase2.test.ts`:
- `analyzeFinance(input)` / `analyzeFinanceForChart(chart)` return everything below plus the snapshot. Modules return `null` when an older saved chart lacks the data.
- Wealth lagnas (`lagnas.ts`): Indu (occupants rule, Phaladeepika / Uttara Kalamrita), Hora and Shree Lagna (modern), Bhrigu Bindu position for Phase 3. Each lists its money-period lords.
- Jaimini (`jaimini.ts`): 2nd / 11th / 12th from the AL, A11 and A12 from the AL, argala on the AL (existing `evaluateArgala`). Uses BPHS-corrected arudhas when the chart has them.
- Ashtakavarga (`ashtakavarga.ts`): BPHS prosperity rule (11 > 10, 12 < 11, 1 > 12), income vs expense gap, Jupiter's BAV in the 2nd and 11th.
- KP (`kp.ts`): sub-lords of cusps 2, 5, 6, 8, 11, 12 against the chart's four-level significators; 2/6/11 gain vs 5/8/12 loss, 5th cusp 2/5/11 vs 8/12 for speculation.
- Snapshot (`snapshot.ts`): six scores, each the sum of the cited factors it draws on, with per-score thresholds. Rechecked 2026-12-19 on 600 random charts (1945–2012, eight cities) and reset so each score lands near 15% strong / 35% supportive / 35% mixed / 15% weak; Protection keeps "no drain = supportive" and puts two serious drains (−4) in weak.

Phase 3 notes (2026-12-06), tests in `__tests__/engine/financePhase3.test.ts`:
- `analyzeFinanceForChart(chart, { now, sky, eclipses, annual })` adds `timeline`, `windows` and `year`; each is `null` when its input is missing.
- Timeline (`timeline.ts`): a dhana score per planet (lordship, placement, dignity, yogas, Indu / Hora / Shree Lagna; nodes act for their dispositor at half), then every Vimshottari antardasha for 20 years scored from both lords and their relation (6/8/12 apart spoils, kendra/trikona helps). Yogini (AD) and Chara (sign MD) run beside each period; `agree` counts the systems that see money. `current` and `nextPeak` (two or more agree).
- Windows (`windows.ts`, pure): 24 monthly rows from `sky.ts` samples (the 15th, noon UTC; the route calls `sampleMonthlySky`). Gochara from the Moon with vedha among the slow planets (`gocharRules.ts`), Sade Sati and Saturn 4th/8th, K. N. Rao's double transit on the 2nd / 11th or their lords, Jupiter and Saturn BAV and kakshya (prastara is rebuilt when a saved chart lacks it), every eclipse in the month on or opposite a money point, and the running period. Strong runs become peak windows, weak runs caution windows.
- Year (`varsha.ts`): Artha, Labha, Vanik, Vyapara sahams of the solar-return chart (lord's place, Tajika aspect to the saham, dignity) and the Muntha. The route builds the annual chart the way `chartCompute.buildVarshaphal` does.
- Open: Varsha-pati (year lord) and Mudda dasha are not read yet; eclipse weighting is ours (tagged vedaansh).

Phase 4 notes (2026-12-06), tests in `__tests__/engine/financeReading.test.ts` and `__tests__/ui/financeDesk.test.tsx`:
- Reading (`src/lib/readings/finance.ts`): Gold+ gets `analyzeFinanceForChart` whole plus `current`. Free gets houses, Hora and D11 with factors emptied, snapshot bands and headlines without lifts, drags or factors, yoga names and status without text, `current`; every other panel is `null`. Free payload is about 6 KB, Gold about 105 KB.
- Route: slow-planet samples (24 months) are cached per UTC day, ayanamsha and node mode; eclipses per UTC day (the sign does not depend on the place). The Varshaphal chart of the solar year running now is cast per request with `buildVarshaphal`; Free skips all three.
- D11 for the chart tab comes from the reading (`d11.planets`, `d11.lagna`), not the chart payload, so the 42-varga count is untouched. D2, D9 and D10 come from `chart.vargas` (Shodasha, every plan).
- Page: sticky `ChakraSelector` with varga tabs, lens chips (Dhana, Earning, Saving, Speculation, Debt; Gold adds Jaimini and Wealth lagnas), click-a-reading highlights its houses, house drawer (D1). Ten panels, each with a visual and a "Show data" table; Free sees the snapshot and yoga names and a gated sample for the other eight.
- Not yet: "Today's sky" transit overlay on the chart, D2 variant picker (Parivritti / Kasinath), help-centre topic (needs a screenshot).

## Goal

A dedicated `/finance` section (Hindi `/hi/finance`) that reads money the way Career reads profession: one desk that brings every classical and modern Vedic method for wealth into one place, each finding tagged with its source, and a timeline that says *when* money comes and goes.

Two halves:

| Half | Question it answers | Input | Cached |
|------|---------------------|-------|--------|
| **A. Personal wealth** | How does this person earn, save, gain, lose, and when? | Natal chart + dashas + today's sky | Per chart |
| **B. Market sky** (mundane) | What does the classical sky say about prices this month? | Sky only (same for everyone) | Per UTC day |

**Not a trading tool.** Half B is "market weather" by classical rules (Brihat Samhita Arghakanda, Teji-Mandi, SBC vedha), for sectors and commodities only. No buy/sell calls on named securities, no target prices (SEBI Research Analyst rules; also the classics do not support that precision). Every page carries a short disclaimer. Personal half never says "invest in X".

---

## 1. What already exists (reuse, do not rewrite)

| Piece | Where | Use in finance |
|-------|-------|----------------|
| Dhana yogas, Chandra-Mangala, Kemadruma | `engine/yogas.ts` (category `dhana`) | Starting set; extend (§2.1) |
| Nadi wealth timing (2/9/11 lords, Navamsha year, Jupiter on lord's degree) | `engine/nadi/wealth.ts` | Timing layer |
| Nadi property / vehicle | `engine/nadi/property.ts` | Assets tab |
| Hora Lagna, Shree Lagna, Indu Lagna, Bhrigu Bindu | `engine/specialLagnas.ts`, `astroDetailsDerived.ts` | Special-lagna panel |
| Arudhas (AL, A2, A11, A12, BPHS exceptions) | `engine/arudhas.ts` | Jaimini gains vs expenses |
| Argala, Chara dasha, Jaimini yogas | `engine/jaimini/*`, `dasha/chara.ts` | Jaimini timing |
| D2 (Parashara + Parivritti, Kasinath, Somanath, Raman) | `engine/vargas.ts` | Hora analysis (no analysis module yet) |
| Ashtakavarga + Kakshya | `ashtakavarga*.ts` | SAV 2/11/12 rule, Kakshya transits |
| Shadbala, Bhava bala, Vimsopaka | `shadbala.ts`, `bhavaBala.ts`, `vimsopaka.ts` | Strength of 2/11 lords |
| KP core + advanced | `kpCore.ts`, `kpAdvanced.ts` | Cuspal sub-lords of 2/6/11 vs 5/8/12 |
| Tajika Sahams (Artha, Labha …), Varshaphal | `tajikaSahams.ts`, `varshaphal.ts` | Year-of-money view |
| Vimshottari / Yogini / Chara + transit overlay | `dasha/*`, `transitDashaOverlay.ts` | Dhana-dasha timeline |
| Slow transit spans, double-transit pattern | `slowTransitSpans.ts`, `marriageGocharScan.ts` | Copy the marriage-window scanner for money windows |
| Eclipses, eclipse impact | `eclipses.ts`, `eclipseImpact.ts` | Market sky + personal 2/11 hits |
| SBC + use cases (`f*` finance cases, "Stock Market Entry") | `sarvatobhadra.ts`, `sbcUseCases.ts` | Commodity vedha |
| Maraka/Badhaka, Rina (karmic debt), Lal Kitab | `marakaBadhaka.ts`, `karmicDebt.ts`, `lalKitab/` | Loss & debt tab, remedies |
| Muhurta intents | `muhurtaIntents.ts` | Link "pick a date to invest / open account" |
| AI prompt topic `wealth` | `aiPromptTopics.ts` | Feed it the new reading |

Missing: **D11 (Rudramsha / Labhamsha)**, a **D2 analysis module**, a **wealth-yoga catalogue with cancellations**, a **money-window scanner**, and everything in Half B except SBC.

---

## 2. Methods, by source

Every rule is stored as data with `{ id, source, chapter, verse?, edition: 'classical' | 'commentary' | 'modern' }`, the same "rules are data" pattern as Lal Kitab (`docs/plans/LAL_KITAB.md`). The UI shows the source next to each finding.

### 2.1 Parashara (BPHS) and the classical texts

- **Dhana yogas by lagna** (BPHS Dhana Yoga chapter): lord combinations of 1, 2, 5, 9, 11 per ascendant; Sun/Moon/Mars… in own sign in 5th with the 11th condition.
- **Lakshmi, Mahabhagya, Vasumati** (benefics in upachayas from Lagna/Moon — Phaladeepika), **Adhi** (from Moon), **Shakata**, **Parvata**, **Kahala**, **Shrimanta / Kubera**-type yogas cited in Jataka Parijata and Saravali.
- **Nirdhana / Daridra yogas** (11th lord in 6/8/12; 2nd lord with dusthana lords; Jataka Parijata Daridra yogas) and **Kemadruma with every bhanga** (Kendra from Lagna/Moon, Moon aspected by Jupiter, etc.). A yoga shows as *present*, *cancelled (by rule X)*, or *weak (lord combust / debilitated / low Shadbala)*.
- **Bhava analysis** of 2 (stored wealth), 11 (gains), 5 (speculation, purva punya), 9 (fortune), 10 (earned), 4 (assets), 8 (inheritance, sudden), 12 (expense), 6 (debt, loans): lord placement, dignity, aspects, karakas (Jupiter = dhana karaka; Venus, Mercury for trade), Bhava bala.
- **D2 Hora** (BPHS Hora chapter): planets in Sun vs Moon hora — self-earned vs inherited/steady; the Kasinath and Parivritti variants already in `vargas.ts` shown as alternatives.
- **D11 Rudramsha / Labhamsha** (gains): new varga + analysis of 11th lord and benefics in it.
- **Indu Lagna (Dhana Lagna)** — Phaladeepika: kala values of 9th lords from Lagna and Moon; planets in and aspecting it, dasha of its occupant.
- **Ashtakavarga rules** (BPHS Ashtakavarga chapter): SAV 11 > 10 > 12 and 1 > 12 → prosperous; SAV in 2/11 vs 12; Jupiter's BAV in 2/11; Kakshya of transiting Jupiter and Saturn through 2/11.

### 2.2 Jaimini (Jaimini Sutras, modern: Sanjay Rath, Iranganti Rangacharya)

- **Arudha Lagna**: 11th from AL (gains, image of wealth) vs 12th from AL (expense); A11 vs A12 placement; benefics in 2nd from AL.
- **Shree Lagna** and **Hora Lagna** as wealth lagnas: occupants, lords, aspects.
- **Argala** on 2 and 11 (and Virodha-argala).
- **Amatyakaraka** (means of earning) — shared with career.
- **Chara dasha** periods of signs that hold AL's 11th, Hora Lagna, Shree Lagna.

### 2.3 Dasha timing (Parashara + modern practice)

- **Dhana-dasha score** for every Vimshottari MD/AD: lord's ownership of 2/5/9/11, placement, D2/D9/D11 dignity, Ashtakavarga of its sign, yoga participation, maraka-for-wealth (2nd from 12th).
- Yogini and Chara as second and third witnesses; a window shows how many systems agree.
- **Double transit** (K.N. Rao): Jupiter and Saturn both aspecting/occupying 2/11 or their lords during a supporting dasha → money window. Reuse `marriageGocharScan.ts` shape.
- **Nadi** timing from `nadi/wealth.ts` (Jupiter on lord's degree / Navamsha sign, Bhrigu Bindu).

### 2.4 KP (Krishnamurti Paddhati)

- 2nd, 6th, 11th cusp sub-lords signifying 2/6/11 → gains; 5/8/12 → speculation losses.
- 5th cusp sub-lord for speculation temperament (not a recommendation).
- Significator table for the running DBA.

### 2.5 Tajika (Varshaphal)

- Year's Artha and Labha saham with lords' strength, Muntha in 2/11, Varsha lord, Mudda dasha periods for the year → "this year in money".

### 2.6 Nadi and Lal Kitab

- Nadi wealth + property notes (existing).
- Lal Kitab: Jupiter/2nd-house "treasury" reading, blind/sleeping planet effects on money, money remedies with the existing 43-day tracker.

### 2.7 Market sky (Half B — mundane)

- **Brihat Samhita (Varahamihira) Arghakanda / Dravya-nishchaya**: planets in nakshatras and signs that raise or lower prices of grain, metals, cloth, oils etc. Rules as data, each with chapter/verse.
- **Teji-Mandi** (Indian trader tradition): weekday and nakshatra of Sankranti, Amavasya and Purnima; planetary stations, combustion and retrograde of Mercury/Venus/Jupiter; output a month calendar of "firm / soft / volatile" days per commodity group. Tagged `commentary`.
- **SBC vedha** of slow planets on commodity nakshatras and letters (extend `sbcUseCases.ts`).
- **Ingresses and big cycles**: Jupiter/Saturn sign change, Jupiter–Saturn conjunction, Rahu/Ketu axis shift, eclipses and the nakshatra they fall in.
- **Optional** later: national / exchange foundation charts (NSE, BSE, India 1947). Only with a documented time source.

---

## 3. Dashboard layout (`src/features/finance/`)

1. **Wealth snapshot** — six scores with "why" chips: Earning power, Saving (2nd), Gains (11th), Speculation risk (5/8), Debt & loss (6/8/12), Inheritance (8th). Each score lists the rules behind it.
2. **Wealth yogas** — present / cancelled / weak, grouped by text, with source line.
3. **Sources of income** — 2nd/10th/11th lords, D2 hora split, AmK, D10 link to Career, natural karakas → plain list of likely money channels.
4. **Special lagnas** — Hora, Indu, Shree, AL with 11th/12th from AL; small chart overlay (reuse `lagnaChartOverlay.ts`).
5. **Ashtakavarga wealth grid** — 2/10/11/12 SAV, prosperity rule verdict, Jupiter BAV.
6. **Money timeline** — next 20 years, Vimshottari ADs coloured by dhana score, Yogini/Chara agreement, current period card.
7. **Money windows (transits)** — next 24 months: double transit, Kakshya, eclipse hits on 2/11, Sade Sati overlap.
8. **This year** — Varshaphal Artha/Labha saham, Muntha.
9. **Debt & loss** — Daridra/Kemadruma, Rina, 6/8/12 periods, maraka-for-wealth windows, with remedies.
10. **KP view** — cusp sub-lord table for 2/5/6/8/11/12.
11. **Market sky** — month calendar + commodity table (Half B), disclaimer on top.
12. **Remedies & muhurta** — Lakshmi/Kubera/planet remedies (existing `planetaryRemedies`, Lal Kitab), link to muhurta intent "investment".

Visuals: shared `components/ui/viz` (score bars, timeline band, heat calendar). `PlanGate` teasers for locked tabs.

---

## 3a. The chart, visuals and data on every panel

Rule: **every reading on the page points at the chart.** Nothing is text-only. Each finding has three layers: the chart highlight, a visual, and the raw data table behind it (collapsible "Show data").

### The wealth chart (sticky, left column on desktop, top on mobile)

`ChakraSelector` (North / South / Circle, the user's saved style) with existing props, no new chart component:

| Chart control | What it shows |
|---------------|---------------|
| **Varga tabs**: D1 · D2 Hora · D9 · D10 · D11 Rudramsha · D4 · Chalit | The money-relevant divisional charts (D2 variants in a small dropdown: Parashara / Parivritti / Kasinath) |
| `highlightHouses` | Dhana houses 2, 5, 9, 11 in gold; 6, 8, 12 in muted red; changes with the panel being read |
| `lagnas` | Hora Lagna (HL), Indu Lagna (IL), Shree Lagna (SL), Bhrigu Bindu marked in the chart |
| `arudhas` | AL, A2, A11, A12 marked |
| `transitGrahas` | Toggle "Today's sky" to show current Jupiter / Saturn / Rahu on the chart |
| `onHouseClick` | Click a house → side drawer: its lord, occupants, aspects, SAV, KP sub-lord, all readings that use it |
| Lens chips | "Earning" (2/10/11), "Saving" (2/4), "Speculation" (5/8), "Debt" (6/8/12), "Jaimini" (AL+11/12), "Lagnas" (HL/IL/SL). One click re-colours the chart and filters the readings below |

Clicking any reading card highlights the houses and planets it is about. Clicking a planet in the chart scrolls to the readings that cite it.

### Visual per panel (shared `components/ui/viz`)

| Panel | Visual | Data table under it |
|-------|--------|---------------------|
| Wealth snapshot | `RadarChart` of the six scores + `Meter` per score | Each score's factors: rule, source, + / − weight |
| Wealth yogas | Card grid; present / cancelled / weak badges; yoga's planets lit in the chart | Yoga, planets, houses, condition met, cancellation rule, source |
| Sources of income | `BarList` of likely channels (karaka strength) + D2 Sun/Moon hora split as `SegmentRing` | 2/10/11 lords: sign, house, dignity, D9/D10/D11 position, Shadbala in rupas |
| Bhava strength | `BarList` for houses 2, 4, 5, 6, 8, 9, 10, 11, 12 (Bhava bala) | Lord, occupants, aspects, Bhava bala, SAV |
| Special lagnas | Chart with HL/IL/SL/AL marked + small cards | Longitude, sign, nakshatra, lord, occupants, aspecting planets |
| Ashtakavarga | `Heatmap` 12 signs × 8 (BAV rows + SAV) with 2/10/11/12 outlined; prosperity-rule verdict | Full BAV/SAV numbers, Kakshya lords |
| Money timeline | `TimelineBand` 20 years: Vimshottari MD/AD coloured by dhana score; two thin bands under it for Yogini and Chara agreement; "now" marker | Each period: lord, houses owned, placement, score, reasons |
| Money windows | `AreaChart` of a monthly "money weather" score for 24 months + `Heatmap` month grid; double-transit and eclipse markers | Month, Jupiter / Saturn sign and Kakshya, houses hit, dasha, verdict |
| This year (Varshaphal) | Varshaphal mini chart with Artha / Labha saham and Muntha marked | Saham longitudes, lords, strength (Tajika bala) |
| Debt & loss | `DivergingBarList` gains vs drains per house; risk periods on the timeline | Daridra / Kemadruma conditions, Rina, maraka-for-wealth periods |
| KP | Cusp table, sub-lord chain chips | Cusp, sign lord, star lord, sub lord, significations |
| Market sky | Month `Heatmap` (commodity group × day) + list of the month's ingresses, stations, eclipses | Date, event, nakshatra, rule, source |

All visuals in CSS vars (`var(--gold)` for gain, existing muted red for drain), work in light and dark, have text labels (not colour only) and a table equivalent for screen readers.

### Data the API must return for this

The reading includes, besides the text: the house list each finding uses (for `highlightHouses`), planet ids, the special-lagna and arudha positions for the selected varga, per-varga graha positions for D2 / D11 (the chart page already has D1/D9/D10), period rows for the timeline, monthly rows for windows, and the raw factor table behind every score. Free gets the chart with highlights, the snapshot radar and the yoga names; tables and the remaining panels are Gold (`PlanGate` teaser over the blurred visual).

## 4. Architecture (per AGENTS.md)

```
src/lib/engine/finance/          pure, no DB/React
  rules/*.ts                     rule catalogue as data (source, chapter, verse, edition)
  yogas.ts                       wealth + poverty yogas with bhanga
  bhava.ts                       2/4/5/6/8/9/10/11/12 analysis
  hora.ts  rudramsha.ts          D2 analysis, D11 analysis
  jaimini.ts                     AL 11/12, A11/A12, Shree/Hora/Indu, argala
  ashtakavarga.ts                SAV prosperity rule, Kakshya
  kp.ts                          cusp sub-lord verdicts
  timeline.ts                    dhana-dasha score, 3-system agreement
  windows.ts                     double transit + Kakshya + eclipse scanner
  varsha.ts                      Artha/Labha saham year view
  market/arghakanda.ts tejiMandi.ts sbcCommodity.ts calendar.ts
  snapshot.ts                    six scores from the above
  index.ts                       analyzeFinance(chart, opts)
src/lib/engine/locale/finance*.hi.ts   Hindi tables (overlay)
src/lib/engine/vargas.ts         + D11
src/lib/readings/finance.ts      buildFinanceReading(chart, {plan, lang, now, sky, spans}) + teaser redaction
src/app/api/readings/finance/route.ts       defineReadingRoute('finance', …)
src/app/api/readings/finance-market/route.ts  sky-only, Redis cache per UTC day
src/features/finance/            FinancePage, panels, queries.ts (useReading)
src/app/finance/page.tsx         re-export only
messages/{en,hi}/finance.json    + IntlScope namespace
scripts/readingBoundary.mjs      + finance engines (server-only)
```

- Reading built on the server; client imports engine **types** only.
- Slow spans cached per day exactly as the career route does.
- `aiPromptTopics.ts` `wealth` topic calls `analyzeFinance` for Gold.
- Nav entry next to Career; SEO intro (en + hi), guide page "Dhana yogas", sitemap, OG image.
- Chart PDF: a "Wealth" chapter (Gold), later.

## 5. Plans (proposal — update `SUBSCRIPTION_MATRIX.md`)

| Free | Gold | Platinum |
|------|------|----------|
| Snapshot scores (no "why"), yoga names, current period one-liner, market sky headline for today | Everything personal (all 12 panels), money windows, market sky month calendar, AI prompt wealth study | Clients CRM finance tab, PDF/email wealth chapter, bulk |

Gate in `requirePlanGate` / reading redaction; `__tests__` for redaction like `planetPanelsFree`.

## 6. Correctness

- **Golden charts**: 10+ charts checked against Jagannatha Hora / PyJHora for Hora, Indu, Shree Lagna, D2 variants, D11, arudhas, SAV, KP sub-lords. Store as fixtures in `__tests__/engine/finance/`.
- **Rule tests**: one test per yoga including its cancellation; Kemadruma bhanga cases.
- **Source audit**: every rule has a source; `edition: 'commentary'` shown with a badge. No rule without a citation ships.
- **No false precision**: scores are bands (strong / supportive / mixed / weak), not percentages; the snapshot always shows contrary factors.
- **Hindi**: HiLeak test (`__tests__/engine/financeHiLeak.test.ts`), i18n key parity.
- **Boundary**: `readingsClientBoundary` test passes; no Redis/Mongo in engine.

## 7. Phases

| # | Scope | Size |
|---|-------|------|
| 0 | Rule catalogue schema, source list, golden fixtures | S |
| 1 | D11 varga, D2 + D11 analysis, bhava 2/11/… analysis, wealth/poverty yogas with bhanga | L |
| 2 | Jaimini + special lagnas + Ashtakavarga + KP modules, snapshot scores | M |
| 3 | Dhana-dasha timeline, money-window scanner, Varshaphal year | M |
| 4 | Reading + route + page: wealth chart with varga tabs, lens chips, house drawer; panels 1–10 with visuals and data tables (§3a); plan gating; en messages | L |
| 5 | Hindi (locale tables, messages, SEO), AI prompt topic, nav, sitemap | M |
| 6 | Market sky: Arghakanda, Teji-Mandi, SBC commodity, calendar, cached route, panel 11 | L |
| 7 | Remedies/muhurta links, PDF chapter, CRM tab, docs (README, API, matrix, CHANGELOG) | S |

Phases 1–3 are engine only and independently testable; Phase 6 can run in parallel with 4–5.

## 8. Open decisions

1. Include Half B (market sky) in v1, or ship personal wealth first?
2. URL / name: `/finance` ("Finance & Wealth") vs `/wealth` vs `/dhana`.
3. Plan split in §5.

Phase 5 notes (2026-12-06), tests in `__tests__/engine/financeHiLeak.test.ts` and `__tests__/engine/aiPrompt.test.ts`:
- Every sentence the finance engine writes goes through `c.say.t(key, english, vars)` (`finance/say.ts`); Hindi templates live in `src/lib/engine/locale/finance.hi.ts` under the same keys. Planet and sign names, oblique ordinals ('दूसरे') and lists come out in the reader's language. Source chapter names (`refs[].where`) are swapped in a last pass (`FINANCE_WHERE_HI`). Ids, enums, weights and bands are the same in both languages (tested).
- `analyzeFinance(…, { lang })`, `analyzeMoneyYear(annual, lang)`, `buildSnapshot(x, say)`; the reading and route pass the request language.
- The HiLeak test checks three charts, Gold and Free, and that every static key has a Hindi template, so a new English sentence without Hindi fails.
- AI prompt: the `wealth` focus study carries a compact finance reading for Gold (snapshot with reasons, yogas, money houses, Hora, D11, wealth lagnas, Jaimini, Ashtakavarga, KP, 12-year money timeline), in the prompt's language.
- Sitemap: not added. `/finance` is a personal, `noindex` page like `/career` and `/chakras`; a public wealth guide would be the indexable entry point.

Phase 6 notes (2026-12-07), tests in `__tests__/engine/financeMarket.test.ts` (plus the HiLeak and desk render tests):
- Sources read: Brihat Samhita ch. 41 (Dravya-nishchaya) and ch. 42 (Arghakanda), N. Chidambaram Iyer's translation (wisdomlib; siva.sh cross-checked against the Sanskrit). Verse numbers in the data follow that translation; wisdomlib has no 42.5.
- `dravya.ts`: the articles of each sign (41.2–41.8) and the solar-month storage rules (42.2–42.12) as data. Articles sit in ten groups for the calendar; the grouping is ours.
- `market.ts` (pure):
  - Sign rule 41.9–41.13: Jupiter, Mercury and Venus counted from each sign by the text's houses; Sun, Mars and Saturn flourish the sign's articles from the 3rd, 6th, 10th and 11th, make them dear elsewhere. Own or exaltation sign counts 1.5, debilitation 0.5 (41.11–41.12 "powerful"). A benefic aspect on the sign +0.5, a malefic one −0.5 (41.13). Sign band at ±1.5, group band at ±1 (ours). The text leans to scarcity: on the 1st of each month of 2026, 37 of 144 sign readings come out plentiful and 56 scarce.
  - Lunation rule 42.14: Jupiter, Mercury or Venus with or aspecting the Moon → rise; Mars or Saturn with or aspecting the Sun → fall. 42.1: an eclipse within 36 h of the lunation → rise, and that lunation's storage rule is marked active (42.2–42.12 are conditional on the 42.1 omens).
  - Events: Sankranti and other sign changes, stations, combustion, lunations, eclipses. Stations, and Mercury, Venus or Jupiter going in or out of combustion, are flagged volatile after the Teji-Mandi tradition (`tejiMandi`, modern).
  - The Moon (too fast for a month view) and the nodes are not counted in the sign rule.
- `marketSky.ts` (server): 30 daily samples at 00:30 UTC (06:00 IST), lunations, ingresses and stations by bisection to the minute; combustion to the day. December 2026 checked: new moon 9 Dec 00:52 UTC, full moon 24 Dec 01:28 UTC, Dhanu Sankranti 16 Dec, Saturn direct 10 Dec, Jupiter retrograde 13 Dec.
- Reading: `market` on the finance reading (not a second route): the route samples it once per UTC day, ayanamsha and node mode. Free: headline and group bands; Gold: calendar, lunations with storage rule, events, sign table with factors.
- Page: panel 11 with today's group bars, a 30-day group × day heatmap (volatile days highlighted), lunation cards, events table, signs table and the factor table. Hindi in `finance.hi.ts` (`mkt.*`, `dravya.*`).
- Not done (no verified source yet): SBC commodity vedha (nakshatra → commodity tables), named Teji-Mandi verdicts by weekday and nakshatra of Sankranti / Amavasya, 42.13 (atimitra with the Sun or Moon in one sign conflicts with temporal friendship), national / exchange foundation charts.

Phase 7 notes (2026-12-07), tests in `__tests__/engine/financeRemedies.test.ts`, `__tests__/engine/financeChapter.test.ts` and the desk render test:
- Remedies (`finance/remedies.ts`, Gold+ in the reading): candidates are the lords of the 2nd, 11th, 5th and 9th, Jupiter (dhana karaka) and the running MD / AD lords when the period reads weak or mixed. Need from the money house band (weak 2, mixed 1), the lord in a dusthana (1), its own dignity (debilitated 2, great enemy 1, enemy 0.5) and combustion (1); high at 3, moderate at 1.5 (ours). Practices are the planet teachings in `planetaryRemedies.ts`. Muhurta: the first two peak windows as BUSINESS ranges for `/muhurta?purpose=&from=&to=`, else the next 30 days.
- Panel 12 (Remedies & muhurta): planet cards with roles, reasons and practices; muhurta range links; links to Lal Kitab, Dosha and the muhurta finder. Free sees the gate and the links.
- PDF: `src/lib/pdf/financeChapter.ts`, two pages after Gochar in the dossier (`ChartHtmlExtras.financeChapterHtml`), built by `chartExport.dossierHtml` for export, email and bulk ZIP. It uses the Gold reading without eclipses or the annual chart.
- CRM: `ClientFinance` tab on the client card (`useReadingFor`, the readings cache keyed by the client's birth details). "Add to remedies" writes a suggested remedy to the client record.
- Page tabs (same pill pattern as Lal Kitab): Overview (snapshot, yogas), Income (income, wealth lagnas), Timing (timeline, windows, year), Ashtakavarga & KP, Debt & loss, Market sky, Remedies. Overview, Income and Debt set the chart lens (dhana, earning, debt); a lock marks Gold tabs for Free. `FinanceDesk` takes `initialTab` (tests).
- Not done: Kubera / Lakshmi-specific practices (no sourced text in the remedy teachings yet), a help-centre topic, the "Today's sky" chart overlay, the D2 variant picker.
