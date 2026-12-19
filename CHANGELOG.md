# Changelog

All notable **user-facing** changes for Vedaansh (`jyotish-platform`).  
Format inspired by [Keep a Changelog](https://keepachangelog.com/). Version from `package.json`.

## Unreleased

## [2.8.0] — 2026-12-19

**Stack:** Next.js 16.5 · React 19.3 · Node ≥ 24 · `sweph` · MongoDB/Mongoose · NextAuth v5 · Upstash Redis · Razorpay  
**Default prices (INR):** Gold ₹168/mo · ₹1,443/yr · Platinum ₹336/mo · ₹2,888/yr (`pricing.ts`; BillingConfig may override)

### Added

- Bharatiya Jyotish (`/bharatiya-jyotish`, `/hi/bharatiya-jyotish`): a personal reading of the chart chapter by chapter, with a brief, every life area's counts and strength band, summaries, reasons, dasha timing with an antardasha timeline, remedies, clashes between results, and the houses and planets behind each result highlighted on the D1 chart. Free sees the brief, the area bands and the "Self and body" area in full; Gold opens every area. Its findings also appear as a section of the Interpretation hub, in the planet, house and rashi cards, and in the AI prompt
- 300 Yogas: all 300 classical combinations checked on every chart, each with its rule, result and a fuller meaning (English and Hindi). Shown under Yogas on every plan, as a "300 Yogas" section of the Interpretation hub (Gold), and one line per yoga in the full AI prompt
- Workspace cards: Coming up (the next dasha changes, Saturn, Jupiter and node sign changes, Sade Sati, Kantaka and Ashtama Shani edges, and eclipses for two years, with countdowns), Notes (chart notes on every plan), Chart Highlights (top findings and tone counts from the Interpretation hub; Free sees the first three), Jaimini snapshot (chara karakas, Karakamsha, Arudha Lagna, Upapada), Varshaphal snapshot (this year's Varsha Lagna, Muntha and Tajika yogas) and Quick Actions. Cards can be shown, hidden and reordered, and the choice is kept in your browser. Coming up and Notes are also on the phone dashboard
- Keyboard shortcuts on the chart workspace: `[` / `]` for the previous and next tab, `W` workspace, `S` save, `E` edit, `N` new chart, `C` share, `P` pin, and `?` for the list
- D2 Uma Shankar (Uma-Shambhu) hora: the Platinum varga suite now has 42 schemes
- Free previews of Gold features, built on the server: Muhurta M1 for today, numerology predictions and remedies, transit forecast, aspects, Nadi triggers and slow transits
- Plan renewal reminders: paid users get an email 7 days before their plan ends, again in the last 24 hours, and once after it ends (English or Hindi), each with a Renew button that opens checkout for the same plan and billing period. A matching banner shows at the top of the app, and the plan's card on `/pricing` offers Renew instead of "Current plan". Plans still do not renew automatically
- Readiness check `GET /api/health/ready` (MongoDB, Redis, chart queue) and an uptime workflow that probes it every 10 minutes

### Changed

- Landing page refined into one consistent system: larger, lighter headings, calmer background (only the hero wheel moves), warm hairline cards and a quieter About section. Copy is unchanged
- Large screens: text, spacing and controls grow on monitors 1600px and wider, the home and panchang columns are wider, and the varga charts grow to fill the space
- One type scale across the app (no text below 10px) and theme-aware good / caution / bad colours for Vastu scores, astrocartography compare, client alerts and errors
- Workspace cards and the app header restyled to match the landing page; Hindi headings use a Devanagari serif
- The PWA install banner waits longer so it does not cover the first screen

### Fixed

- The mobile drawer now opens above the workspace header and keeps focus inside it

## [2.7.0] — 2026-12-16

**Stack:** Next.js 16.5 · React 19.3 · Node ≥ 24 · `sweph` · MongoDB/Mongoose · NextAuth v5 · Upstash Redis · Razorpay  
**Default prices (INR):** Gold ₹168/mo · ₹1,443/yr · Platinum ₹336/mo · ₹2,888/yr (`pricing.ts`; BillingConfig may override)

### Added

- Muhurta M1 (`/muhurta`, Gold+): a new muhurta engine beside the existing finder (now M2, behind an M1 / M2 switch). It reads tithi, nakshatra, yoga, karana, vara and lagna for an activity, applies the activity's rules (samskaras, marriage, education, work, house, travel and more), flags vetoes and doshas, and shows a day card, a calendar with a legend, the balance of the verdict and the Moon phase. Includes Adhika masa handling, exemptions for religious work, Janma tara by type of work, and Agni Vasa for fire rituals
- Transit Overview (`/transit/overview`, now the Transit landing page): natal and transit planets on one chart, read from the Lagna and from the Moon, with upagrahas, plus the running Vimshottari dasha and where each dasha lord is transiting now
- Gochar reading, much deeper: Vedha for every planet including Rahu and Ketu, Vipareeta Vedha, Chandrabala and Tarabala good days, Kakshya timing and exact-degree passes for Jupiter and Saturn, the phase of a transit within its sign, double transit of house lords, combustion and planetary war, transits read from the Arudha and from the dasha lords, sensitive points (64th Navamsha and others), Jupiter and Saturn returns, special stars, and Murti by both methods, each labelled. Life areas are gated by the running dasha and weighed by natal strength
- Nadi transit triggers (`/transit/nadi`, Gold+): Bhrigu Nadi gochar windows (Saturn on natal Sun, Rahu/Ketu on natal Saturn, Saturn on natal Mars, the ~9-year node return), past and future, each with its likelihood, houses, natal promise from D1/D9/D6, timing and advice
- Bhrigu Saral Paddhati (BSP) years in the Nadi workspace and the Houses panel: the years in which each planet activates a house, with a confidence score from dasha, transits, Bhrigu Chakra and Ashtakavarga, ranked life events, likely three-month windows, a family view (bhavat bhavam), a divisional-chart check, and remedies for hard years. Mark past years as lived to calibrate the years ahead (kept in your browser). Also a "BSP years ahead" dashboard card, a BSP chapter in the chart PDF (English and Hindi), and a BSP table in the full AI prompt
- Prashna M1 Essentials: a tab per book chapter (sickness, traveller or missing person, marriage, children, dispute, karma, profession, chakras, dreshkana, timing, quick and miscellaneous questions), each with a verdict strip, rule groups and reference notes; class notes for missing-person questions sit beside the book chapter
- Prashna links: share a prashna chart as a link, save it to your charts, and find it again in a saved-prashna library. The prashna AI prompt now detects the kind of question from its text, or lets you choose it
- Relationship and Kundali Milan: a divisional-chart bond reading (D3, D4, D7, D9) for each partner and for the pair, with new artwork in the relationship panel
- Nakshatra guide: each of the 27 stars now has a life profile with grouped professions and health tendencies, causes and guidance
- Learn pages (`/learn`, `/hi/learn`), free and indexed: 27 nakshatra pages, 12 ascendant pages and 9 planet pages (each planet in every house and sign), with facts from the engine's tables, FAQs and links between them. The House Guide links each planet to its planet page. Guides and learn articles have a new reading layout with an "On this page" contents list
- Delete a saved chart from its card in My Charts
- Study tools for power users and admins (not indexed): Remedy Workbench (`/remedies`), Yogini Dasha Lab, Medical Astrology Lab, Profession Lab, Spiritual Lab, Rashi Yatra Lab, Marriage Lab and Child Lab, each with a notes library, in English and Hindi
- Admin: a `power` role that can be given to users from the admin user list (role badges and filter), and payment requests created by an admin on a user's behalf

- Nakshatra lab regrouped into five menu groups (Birth Star, Chakras, Transits, Timing, Guidance) with Kota Chakra, Life Journey, Slow Transits, Star Birthday, Latta, Ghatak, Name Letters, Star Lords, Sensitive Degrees, Gandmool, and Nadi Nakshatras
- Kota Chakra: natal fort with Swami, Kota Pala (Avakahada letter-class), preferred seats, dual-role notes, and 12th-from-Moon dasha caution; Gold unlocks live transit overlays on the fort
- Nakshatra APIs: `GET /api/nakshatra/moon-calendar` (public), `GET /api/nakshatra/returns` (Gold — star birthdays), `GET /api/nakshatra/slow-transits` (Gold — Sa/Ju/Ra/Ke nakshatra stays)
- Homepage explore and App Guide: Lal Kitab card/topic; Nakshatra copy covers Kota, Navtara, journey, and timing
- Interpretation hub on the chart workspace and public share: tone map, planet strip, house map, Shadbala radar/bars, and expandable theme cards (`InterpretationHub`)
- Free teaser for that hub: overview tone map + first three themes; Gold unlocks planets, houses, rashis, strength, transit, and dasha sections (`userPlan` / `planMeetsUiGate`)
- Hindi completion for remaining public surfaces: guides (16 articles), marketing/legal/account/clients/library, Ashtakavarga and Shadbala analysis, transit scrubber, public chart share, chart master PDF and user emails, search corpus, and route Open Graph images (`?lang=hi`)

### Changed

- Gold reading text (career, relationship and marriage, Kundali Milan, Interpretation hub, planet panels, Nakshatra profession and medical, AI prompt) is now built on the server, so Free accounts can no longer read it from the browser
- Faster paid pages: the plan check is cached for a minute and cleared as soon as a payment, refund or admin change updates the plan. The site now holds one database connection pool instead of two
- Pages that show the same data (today's transits, panchang, your account) load it once and share it, instead of each fetching its own copy. A few duplicate requests (daily horoscope, feature requests) are gone
- Payments outside India: checkouts in a currency other than INR show only PayPal (wallet and Pay Later, through Razorpay), so international cards no longer fail, and the PayPal window no longer opens blank
- Sitemap lists every page in English and Hindi with hreflang alternates, adds `/today`, the 12 horoscope sign pages, `/finance`, `/career`, `/relationship`, `/dosha` and `/chakras`, and gives a last-modified date only where one is real. Page titles and descriptions rewritten around free kundli and Vedic astrology
- The cookie banner and the app install banner no longer sit under the mobile bottom bar, and the install banner waits until cookie consent is given
- Prashna loads much faster: the page's script fell from about 2.2 MB to 375 KB. The Essentials tabs, the study sections and the Tajika card now load when opened, and the page can be cached for offline use again
- Framework updates: Next.js 16.5.2, React 19.3.1, Mongoose 9.13.6, next-intl 4.17.3, TanStack Query 5.108.7, Sentry, PostHog and Resend

### Fixed

- Deleting your account now also removes your remedy trackers (planetary, Vastu and Lal Kitab), manual payment requests and feature requests, and takes back your votes on other people's requests
- Transit: event dates follow your local time, and the Aspects text is plainer
- Marriage Lab: when the partner's chart cancels a caution it now softens it to a note, but no longer turns a strong "fail" into a mere warning
- Jaimini aspect charts no longer log an invalid SVG `height` error in the browser console
- Duplicate React keys when a chart has several yogas with the same name (e.g. multiple Raja Yogas) in the Interpretation hub overview

---

## [2.6.0]

**Stack:** Next.js 16.4 · React 19 · Node ≥ 24 · `sweph` · MongoDB/Mongoose · NextAuth v5 · Upstash Redis · Razorpay  
**Default prices (INR):** Gold ₹168/mo · ₹1,443/yr · Platinum ₹336/mo · ₹2,888/yr (`pricing.ts`; BillingConfig may override)

### Fixed

- Lal Kitab: the 43-day remedy tracker now follows the calendar in your time zone. Only today can be ticked, and a missed day restarts the run (also enforced by the server). Rahu and Ketu now have exaltation and debilitation houses, Gold locks no longer overlap short previews, and the "Open Birth Form" button is translated on Hindi pages
- Divisional charts: Parashara/PVR rules corrected for D5, D6, D8, D20, D24, D27, D81, D144 and several named variants; Vimsopaka now uses the same `vargas.ts` functions. Chart Redis cache key bumped to `v20` so stale varga maps miss; admin Cleanup now clears all chart versions plus panchang, atlas, and horoscope prefixes
- Numerology: full names totalling more than 52 now get a compound meaning (read on Cheiro's cycle, same root). Gold predictions and remedies are now built on the server, so free accounts can no longer read them from the browser
- Auth gates, Gold and Platinum page gates, the sign-in rate limit, and the CSP now run: `proxy.ts` moved to `src/proxy.ts`. Previously Next.js ignored it. Logged-out visitors to `/muhurta` now go to login, and XLSX export now requires Gold
- Birth location timezones come from offline boundary data. Places such as Dhaka, Lahore, Kabul, and coordinates around Lucknow were getting the wrong zone
- Payments: early renewals keep remaining days, refunds and lost disputes remove the plan, failed webhook deliveries are retried, and welcome emails and coupon counts no longer depend on which payment path finished first

### Added / live

- Finance & Wealth (`/finance`, `/hi/finance`): one desk for money in the birth chart. A wealth chart (D1, D2 Hora, D9, D10, D11 Rudramsha) with lenses for dhana, earning, saving, speculation, debt, Jaimini and the wealth lagnas, and seven tabs (Overview, Income, Timing, Ashtakavarga & KP, Debt & loss, Market sky, Remedies) of twelve panels, each with a visual and its data table and source: money snapshot (six bands with the reasons both ways), wealth and poverty yogas with how they formed and broke, sources of income, Indu / Hora / Shree Lagna, Ashtakavarga wealth grid, 20-year money timeline (Vimshottari with Yogini and Chara agreement), 24 months of money windows (gochara, double transit, kakshya, eclipses), this year's Varshaphal sahams and Muntha, debt and loss, KP cusp sub-lords, the market sky and money remedies. Free: the chart, the bands and headlines, yoga names, the running period and today's market headline; the rest on Gold+
- Market sky (finance desk): commodity weather for the next 30 days by Brihat Samhita — the articles of each sign and the planets counted from it (41.2–41.13), new and full moons (42.1, 42.14) with the solar-month storage rule (42.2–42.12), and the month's stations, combustions, Sankrantis and eclipses. Broad commodity groups only; not trading advice
- Money remedies and muhurta (finance desk, Gold+): the planets to strengthen for money (2nd, 11th, 5th and 9th lords, Jupiter, the running period lords) with their remedies, and links that open the muhurta finder on your peak money windows
- Wealth chapter in the chart PDF dossier (Gold+ export, Platinum email and bulk ZIP), in English and Hindi
- Clients CRM (Platinum): a finance tab on each client card with the money bands, wealth yogas, next strong period and window, and a one-click remedy for the client's record
- AI prompt: the wealth focus study now carries the finance reading (Gold+)

- Festival calendar export (`/panchang/calendar`): download a year of festivals, vrats, sankrantis and eclipses for your own place as an .ics file for Google Calendar, Apple Calendar or Outlook, in English or Hindi. With a chart loaded it can add your yearly tithi birthday (janma tithi)
- Eclipses tab in Transit (`/transit/eclipses`, Free): the next two years of solar and lunar eclipses read against your chart — house from Lagna and Moon, natal points within 5°, janma nakshatra and janma rashi, local visibility, contact times and sutak (none for penumbral eclipses)
- Planetary remedy tracker (Gold+): start a daily beej-mantra japa (21 or 40 days) or a weekly fast on the planet's weekday (7–21 weeks) from the Planets remedies panel and tick it off day by day. Days follow your time zone, and a missed practice day restarts the run (enforced by the server)
- Business & friendship compatibility (`/compare`, new tab): a 0–100 score for business partners or friends from the Moon-sign relation, tara both ways, sign-lord friendship, Lagna harmony, Mercury and wealth-house links (business) or gana, houses of friends and Jupiter/Venus warmth (friendship), less Saturn/Mars pressure

- Lal Kitab (`/lal-kitab`): Teva with house 1 as Aries, predictions, doshas, rin, remedies, Varshphal (120-year table), life timeline, Gold PDF export, saved 43-day remedy tracker, Teva check from life signs (±2h Lagna window), and an AI-prompt focus study
- AI prompt on the chart toolbar (✦ AI prompt): copies the whole chart as one Markdown prompt to paste into ChatGPT, Claude, Gemini or any AI. It carries birth settings, Lagna and special lagnas, planets, houses with lords, graha drishti (planet, house and house-lord aspects, conjunctions, mutual aspects), Shadbala in rupas against each planet's BPHS minimum, Vimsopaka, Ashtakavarga, vargas, dashas, Jaimini karakas and arudhas, yogas, janma panchang, and instructions that keep the AI on the calculated data. Copy, download as .md, and an option to leave out the name
- AI prompt length: Short (the essentials in about 4–10 KB, for AI chats that reject long messages) or Full (every calculation and reading)
- AI prompt focus studies: personality and mind (default), career, love life, marriage, wealth, health, education, children, spirituality, Lal Kitab. Each adds the classical method, key houses with lords and aspects, significators, the topic's divisional charts, and the Vimshottari periods in the next 12 years that activate it. Personality and mind adds Moon state and afflictions, a Kemadruma check, and element, modality and guna balance. Gold+ prompts also include the Interpretation hub notes and Vedaansh's engine readings for each topic
- Public Hindi (हिन्दी): the whole visitor-facing site under `/hi/...` — shell, tools, chart workspace, guides, account, clients CRM, library, legal, search, PDFs, user emails, and engine readings — with language switch, hreflang, and Hindi Open Graph where applicable. Admin and Social Studio stay English
- Hindi Panchang and Today's Reading: `/hi/panchang`, `/hi/panchang/calendar` and `/hi/today` including day predictions, Vishesh panchang, Dinman muhurtas, house-by-house predictions, dasha timeline and remedies, with Hindi SEO
- Numerology couple match: core-number harmony, a combined Lo Shu grid showing what each partner brings, and the relationship number — in Numerology → Compatibility and on the Kundali Milan match view
- Numerology business tool (Gold): business name, launch date, logo initial and GST / PAN / CIN / phone scored together, plus a launch-date finder
- Numerology year calendar (Gold): download a year of best and caution days as an .ics file, with the sunrise tithi and Rikta days flagged
- Numerology for CRM clients (Platinum): load a client into the numerology tool and save a snapshot note, with key remedies, to their record
- Numerology Name tab: name depth (karmic lessons, hidden passion, balance number), side-by-side spelling comparison, and Devanagari names with Katapayadi numbering and Indian-style transliteration. Grid tab: Pythagorean arrows of strength and weakness
- Ṣaṭpañcāśikā in Prashna is now a rule engine over all 56 ślokas: fourteen question types, each rule cited with the chart facts that fired it, a verdict weighted by planetary strength, the five timing methods kept separate, lost-item details, rules it could not judge listed with the reason, and a searchable śloka reference
- Ṣaṭpañcāśikā now answers 32 questions, grouped by theme: new ones include who took a lost item, where it is, whom the question is about, when a traveller returns, whether it is good to set out, and any of the twelve houses through śloka 1.3
- Prashna timing now covers every question about an event and shows approximate calendar dates. Methods the text gives for that question are marked as from the text, and borrowed ones as adapted
- Vedic Prashna is now a real reading (Gold+): ten matters, lagna lord, matter's lord, kāraka and Moon weighed by ṣaḍbala, Parashari links, Tajika ithasala, ishrafa, nakta, yamaya and kamboola with orbs, kartari, bhāva bala, and separate timing
- Prashna adds a time-sensitivity check showing whether the verdict holds a few minutes either side, casting for a past question, a planet table, and a hit-or-miss log in reading history
- Dashboard cards: doshas and afflictions, today's Panchang (Rahu Kalam, Abhijit), current transits with Sade Sati status, D9/D10/D7/D12 charts, remedies from the Moon nakshatra and running dasha lords, and a Gold relationship and career highlight. On phones these sit in Today, Yogas, and a new Insights tab
- Full chart workspace: Navagraha, vargas (plan-filtered), dashas, strengths, yogas, SBC, ACG, Vastu, Prashna, Jaimini, Nakshatra lab, Numerology
- Career and profession desk on the chart (Free preview; full reading on Gold+)
- Professional career method beside that reading: karma field, the joined pair, nakshatra behavior, then D10, in seven tabs
- Job, family, and venture questions inside that method: contractual or permanent service, property, job changes, father, child, and collapse
- Career reading tabs regrouped from fourteen to seven, each with a hint; the weak period label is now "Poor for career"
- Style and System divisions on that method: execution by sign, roles, the three karmas, the house-lord chain, and career triggers
- Education and Pattern divisions: the 4th, 5th, and 9th for study, two karmic themes at once, lineage, and the phase of the dasha
- Karma field division on that method: lagna and the 10th first, then the income houses, Dashamsha only after the birth chart
- Profile division after the field: the 10th lord’s element and nakshatra, Mercury’s two habits, uniform only when the 6th and 10th agree, and a post left in an 8th or 12th period
- Sector division between the field and the profile: the 5th–9th–Mars–10th circuit, a sector instead of a job title, and the father’s line kept apart from the father’s backing
- Disha division: the Sun’s half and the Moon’s half, and a compass for growth only when the house, the sign, and the planet agree
- Pipeline division: Mars through the Moon, authority against the system, and the initiating half kept apart from Disha’s achievement half
- Counsel division: the Moon and the 10th lord on Disha’s two halves, and whether a charge can be finished
- Demand division: a stay abroad as learning rather than settlement, and a venture only when clients and endurance agree
- Pillars division: the house, the planet, and the sign read together, and a Sun seat only bends when Rahu is on it
- Calling division: a visible 10th against a hidden 5th, and the subject read from the 2nd rather than the 5th
- Streams division: a joined pair names the stream, and Saturn either holds a service or makes service the hard room
- Gana division: the 10th lord’s nakshatra sets the behavior, and the Moon and Rahu are compared with it
- Panchang + calendar; Muhurta (Gold+); Compare / Ashtakoot / Porutham
- Auth: Google OAuth + credentials; verify email; forgot / reset password
- Subscriptions: Free / Gold / Platinum via Razorpay; coupons via BillingConfig
- Platinum: Client CRM, chart email, bulk ZIP export, white-label branding
- Public chart share links; PDF/HTML export (Gold+)
- PWA (Serwist); Android TWA packaging scripts
- Admin: users, charts, revenue, billing, audit, broadcast, Redis cleanup, Remotion reel studio
- Docs set under `docs/` (system design, API, data model, product, runbook, testing, ADRs)

### Known gaps

- Admin / Social Studio (and admin broadcast / payment-team emails) not translated; further locales beyond Hindi not started

### Also live on this version

These shipped in the current tree without a version bump:

- Relationship and marriage: a short preview on Free, the full reading on Gold and Platinum, extended divisionals on Platinum
- Kundali Milan match-making and married life: a short preview on Free; the full reading, All Sections, and print on Gold and Platinum
- Save a Kundali Milan from the match result (`/api/milan/save`, list, delete). My Charts has two sections: My Charts and Kundali Milan. Caps match chart saves (20 / 200 / unlimited)
- Gold marriage transit windows (`GET /api/marriage/gochar-windows`)
