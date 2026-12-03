# ADR 0005 — Paid reading text built on the server

**Status:** accepted  
**Date:** 2026-12

## Context

Gold reading text (career, relationship and marriage, Kundali Milan, Interpretation hub, planet panels, Nakshatra profession and medical, the AI prompt) used to be built in the browser from the calculated chart. The engine code and its prose shipped in the client bundle, so a Free visitor could produce the full Gold text without paying. A UI gate with `userPlan` hid it but did not protect it.

## Decision

Build paid reading text only on the server. `POST /api/readings/*` (`src/lib/readings/`) takes the birth details, reads the plan from MongoDB, and returns the Free teaser or the full reading. Client panels call `useReading(topic, chart)` and import engine **types** only.

`scripts/readingBoundary.mjs` lists the server-only engines. ESLint `no-restricted-imports` blocks direct imports, and `__tests__/security/readingsClientBoundary.test.ts` blocks indirect ones from any `'use client'` file. Planet panels share one route; Free keeps only `FREE_FIELDS` (`__tests__/ui/planetPanelsFree.test.tsx`).

Deliberately left in the browser as UI-only teasers: Planetary remedies, energy cycles, Lal Kitab, Dosha & Upay, Tattva (their text is already free elsewhere).

## Consequences

- Gold text cannot be read from the bundle; the plan check is the same one every paid API uses.
- A reading costs a request. `useReading` caches it by chart and plan through TanStack Query.
- Moving another engine server-side means adding it to `readingBoundary.mjs` and a topic to `/api/readings/*`.
