# Vedaansh — product brief

<!-- impeccable:product-schema 1 -->

**Product:** Vedic astrology (Jyotish) SaaS — charts, dashas, vargas, panchang, muhurta, CRM, admin  
**Version:** `jyotish-platform` 2.8.0 · Next.js 16.5.2 · live codebase over marketing copy  
**Synced:** 2026-12-19  
**Monetization:** `free` | `gold` | `platinum` — see [`SUBSCRIPTION_MATRIX.md`](../SUBSCRIPTION_MATRIX.md)

Default list prices (INR, code defaults; admin `BillingConfig` may override): Gold ₹168/mo · ₹1,443/yr · Platinum ₹336/mo · ₹2,888/yr (`src/lib/subscription/pricing.ts`).

---

## Platform

web

(Installable PWA and an Android TWA wrapper; both carry the web design language, so the platform stays `web`.)

---

## Positioning

What Vedaansh can claim that a rival astrology app cannot honestly copy:

- **Cited classical sources.** Every reading names the text it comes from (BPHS, Brihat Samhita, Phaladeepika, Brihat Jataka and others), never generic horoscope copy.
- **Many methods side by side.** Parashari, Jaimini, KP, Tajika, Nadi and Lal Kitab on one chart, all on Swiss Ephemeris positions.
- **Full Hindi.** The visitor-facing product, readings, PDFs and emails included, works in Hindi at `/hi/...`.
- **Tools for consultants.** Client CRM, email reports, bulk ZIP and white-label for people who read charts professionally.

---

## Operating Context

- **Design for the enthusiast on a phone first.** When needs clash, Free and Gold users in India checking their own chart, panchang and timing on a phone win (confirmed 2026-12-06).
- Practitioners study charts in depth on a laptop; Platinum consultants use the CRM and reports, sometimes live in a session. Their tools must still work, but not at the phone user's expense.
- Hindi and English visitors use the same pages; Devanagari text runs longer than English and must fit.
- Readings are interpretation, not advice: money, health and legal topics carry a disclaimer.

---

## 1. Who it’s for

| Persona | Need |
|---------|------|
| **Learner / enthusiast** | Free accurate birth chart, panchang, shareable links |
| **Serious practitioner** | Gold: exports, muhurta, relationship and marriage, career and profession, Kundali Milan match-making and married life, deeper UI panels, larger library |
| **Professional consultant** | Platinum: CRM, email reports, bulk ZIP, white-label branding |
| **Power user (role)** | Study tools written from the owner's classes: Remedy Workbench and the seven labs. Given by an admin; any plan |
| **Platform admin** | Users, roles, billing, manual payment requests, revenue, audit, broadcast, cleanup |

---

## 2. Core journeys

1. **Calculate** — enter birth data → `POST /api/chart/calculate` → interactive chart workspace.
2. **Save & organize** — chart library with tags/notes; plan save caps (20 / 200 / ∞).
3. **Match & keep** — Kundali Milan on `/compare`; save the pair (`POST /api/milan/save`). My Charts lists natal charts and saved matches under separate caps of the same size.
4. **Share** — toggle public → unique slug + OG metadata.
5. **Upgrade** — `/pricing` → Razorpay checkout → verify → plan refresh. Outside India (USD on): PayPal through Razorpay. If checkout fails, the user files a manual payment request and the team activates the plan from `/admin/payment-requests`.
6. **Muhurta (Gold+)** — M1 (default): pick the activity, read a moment's verdict, a day card and a month calendar (`/api/muhurta/m1*`). M2: the earlier window finder (timeline + report APIs). Marriage Ju–Sa windows: `GET /api/marriage/gochar-windows`.
7. **Read the chart** — Today, Interpretation hub, Bharatiya Jyotish, 300 Yogas, relationship and marriage, career and profession, finance and wealth, transit (Overview, gochar forecast, Nadi triggers), Nadi (incl. BSP years), Prashna (M1 Essentials, M2 classical), Jaimini, Lal Kitab, Nakshatra lab (Kota Chakra, Navtara, journey, timing), Numerology, Tattva. Free sees teasers; Gold unlocks the full readings listed in the matrix.
8. **Consult (Platinum)** — Clients CRM with notes, remedies, sessions.
9. **Learn** — free reference pages (`/learn`: nakshatras, ascendants, planets) and guides, linked from the chart workspace.
10. **Study (power role)** — Remedy Workbench (`/remedies`) and labs (`/yogini-lab`, `/medical-lab`, `/profession-lab`, `/spiritual-lab`, `/rashi-yatra`, `/marriage-lab`, `/child-lab`); not indexed.
11. **Admin** — manage users/plans/roles, billing config, payment requests, ops cleanup.

---

## 3. In scope (shipped)

- Swiss Ephemeris–backed natal / varga / dasha / strength engines
- North / South / SBC-style chart UIs; transit overlay
- Panchang + calendar; Kundali Milan (Ashtakoot, Porutham, and charts on Free; match-making, married life, All Sections, and print on Gold+). Saved matches live in My Charts
- Relationship and marriage (`/relationship`): preview on Free; full reading on Gold+; extended divisionals on Platinum
- Career and profession (`/career`): score preview on Free; full reading and the professional method on Gold+
- Today (`/today`), time scrubber (`/scrubber`), guides (`/guides`), learn pages (`/learn`: 27 nakshatras, 12 ascendants, 9 planets)
- Transit hub (`/transit/[tab]`): Overview (landing; `/roadmap` redirects to `/transit/roadmap`), Roadmap, Live, Moon Passages, Eclipses on Free; Forecast, Sade Sati, Aspects, Nadi triggers, Bi-wheel, Calendar on Gold+
- Finance & Wealth (`/finance`): preview on Free; full desk, market sky calendar and money remedies on Gold+
- Muhurta (`/muhurta`, Gold+): M1 engine and M2 finder
- Interpretation hub on the chart workspace and public `/chart/[slug]` (overview teaser on Free; full sections on Gold+, including Bharatiya Jyotish and 300 Yogas)
- Bharatiya Jyotish (`/bharatiya-jyotish`): personal reading by life area with reasons, dasha timing, remedies and chart focus; Free brief and the "Self and body" area, full on Gold+
- 300 Yogas under Yogas on every plan
- Chart workspace cards (Coming up, Notes, Chart Highlights, Jaimini and Varshaphal snapshots, Quick Actions) that can be shown, hidden and reordered, plus keyboard shortcuts
- Plan renewal reminders (email at 7 days, 24 hours and after expiry, in-app banner, Renew on `/pricing`); plans do not auto-renew
- AI prompt export on the chart toolbar: one Markdown prompt for ChatGPT / Claude / Gemini with all calculations and optional topic studies (personality and mind (default), career, love life, marriage, wealth, health, education, children, spirituality, Lal Kitab); Free gets data + method, Gold+ adds the hub notes and engine readings
- Lal Kitab (`/lal-kitab`): Teva, predictions, doshas, rin, remedies, Varshphal, timeline; Free teasers; Gold full reading, PDF export, and saved 43-day tracker
- Prashna (`/prashna`: M1 horary chart with Essentials tabs, share links and saved library; M2 Kerala / Vedic / KP on Gold+), Jaimini, Nadi (`/nadi`, incl. BSP years), ACG, Vastu, Numerology, Naamkaran, Tattva
- Study tools for the `power` role: Remedy Workbench and seven labs (Yogini, Medical, Profession, Spiritual, Rashi Yatra, Marriage, Child), EN + HI
- Nakshatra lab (`/nakshatra/[tab]`): five groups — Birth Star, Chakras (Navtara, Taramandal, Life Journey, Nadi Nakshatras), Transits (Slow Transits, Kota Chakra, Star Birthday), Timing (Best Days, Muhurta, Panchaka, Latta, Ghatak), Guidance (Compatibility, Career, Health, Remedies, Name Letters). Free core + Kota natal; Gold for profession/medical full, slow-transit API, star-birthday returns, and Kota transit overlay
- App Guide (`/help`) and homepage explore list every core journey, including Lal Kitab and the expanded Nakshatra lab
- Auth: Google OAuth + credentials; email verify / reset
- PWA (Serwist) + Android TWA packaging
- Admin Social Studio (`/admin/social`) for Instagram stills/carousels; Remotion CLI (`npm run reel:mp4`) for HQ Reels from a Remotion pack export
- Public Hindi (`/hi/...`): visitor UI, SEO, guides, chart PDF/emails, and engine readings (admin / Social Studio English)

---

## 4. Out of scope / reserved

| Item | Status |
|------|--------|
| Locales beyond Hindi | Sanskrit and other languages not started (prefs `language` field exists). Admin / Social Studio intentionally English |
| Apple OAuth | Enum reserved; Google is live |

---

## 5. Product principles

1. **Accuracy first** — engine purity; no DB/React in `src/lib/engine/**`.
2. **Show the source** — a reading without a classical reference or a stated Vedaansh weighting does not ship.
3. **Phone first, in both languages** — every surface is judged on a phone in English and in Hindi.
4. **Server enforces plans** — UI teasers are not security; API + proxy gate paid features.
5. **Fail closed on money/auth; fail open on Redis RL** — document Redis gap; never skip payment HMAC.
6. **Lean ops** — single Node service on Render; Redis for cache/RL only.

---

## 6. Success signals (product)

- Chart calculate + save work for free users without friction.
- Paid conversion path: pricing → checkout → plan reflects within session refresh.
- Gold muhurta and Platinum CRM stay unreachable for lower plans (403 / redirect).
- Public share links remain usable without login.

---

## Evidence on Hand

- Confirmed by the owner (2026-12-06): real testimonials, usage numbers, and press or partner mentions exist.
- None of them are in this repository yet. Use only material the owner supplies, with its source; never invent quotes, counts, ratings or logos.
- Real product output is always available as proof: charts, readings and PDFs generated by the engine.

---

## Related

- Entitlements: [`SUBSCRIPTION_MATRIX.md`](../SUBSCRIPTION_MATRIX.md)
- Architecture: [SYSTEM_DESIGN.md](./SYSTEM_DESIGN.md)
- API: [API.md](./API.md)
