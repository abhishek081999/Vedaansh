# ADR 0006 — Browser data through TanStack Query

**Status:** accepted  
**Date:** 2026-12

## Context

Around 69 components loaded data with `useEffect` + `fetch` + `useState`. Each handled loading, errors, cancellation and caching its own way. Pages that needed the same data (today's transits, panchang, the signed-in user) fetched it several times, and some kept private module or `sessionStorage` caches.

## Decision

All browser reads go through TanStack Query 5 (`QueryProvider` in the root layout):

- Area hooks in `src/features/<area>/queries.ts` with a key factory; hooks used by several areas in `src/lib/query/` (`transit`, `panchang`, `pricing`, `user`, `remedies`, `pagedList`, `atlas`).
- Requests use `apiFetch` (`src/lib/query/api.ts`), which throws `ApiError` with the status; 4xx is not retried.
- Every input is in the query key. "Now" is pinned with `useState(() => …)` so keys stay stable.
- Editable state (forms, pickers, admin edit screens) is seeded from a query by copying each new answer in during render, not in an effect.
- Writes update or invalidate the cached query.

Effects may fetch only for one-shot actions: email verification, plan refresh after payment, activation polling, coupon re-validation, URL auto-submit of the birth form, and `PlanSync`. `__tests__/ui/noEffectFetch.test.ts` lists them and fails on any other effect that fetches.

## Consequences

- Shared data is fetched once per key and reused across panels and pages.
- Components that use query hooks need a `QueryClientProvider` in render tests.
- The `sessionStorage` copies of `/api/user/me` and the personal-day panchang were removed. After a full reload, saved chart preferences arrive one request later.
