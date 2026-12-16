# Vedaansh — testing strategy

**Synced:** 2026-12-16  
**Runner:** Vitest (`npm run test:engine` → `vitest run`, the full configured suite)  
**Suites:** `__tests__/engine/` (293 files), `__tests__/security/` (40), `__tests__/ui/` (35), `__tests__/admin/` (4), `__tests__/social/` (6); fixtures in `__tests__/fixtures/`. 378 files and 4,316 tests on 2026-12-16, about 40 s (verify with `find __tests__ -name '*.test.ts*' | wc -l`)  
**Rule:** Engine tests must **not** import redis / mongoose / next-auth (Windows Vitest segfault risk). See `__tests__/engine/phase2.test.ts` and `.cursor/rules/tests.mdc`.  
There is no `npm test` script.

---

## 1. Commands

| Command | What |
|---------|------|
| `npm run test:engine` | `vitest run` — full Vitest suite (engine, security, admin, and UI). The script name is historical |
| `npm run test:security` | Security unit tests only |
| `npm run security:check` / `security:preflight` | Alias → security tests |
| `npm run security:audit` | Production dep audit (`scripts/security-audit.mjs`, retries registry timeouts) |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run lint` | ESLint, zero warnings |
| `npm run test:watch` | Watch engine under `src/lib/engine` |
| `npm run test:mongo` | Connectivity script for Atlas |

**Before ship (local):**

```bash
npm ci
npm run typecheck
npm run lint
npm run security:preflight
npm run test:engine
npm run build
```

Production deploy checklist: [SECURITY_DEPLOY.md](./SECURITY_DEPLOY.md).

---

## 2. What each layer covers

| Layer | Location | Goal |
|-------|----------|------|
| **Engine** | `__tests__/engine/**` | Pure Jyotish math — dashas, yogas, muhurta, ashtakavarga, nakshatra (incl. Kota / returns / system), Lal Kitab, milan, interpretation hub aggregates (`interpretationHub.test.ts`), AI prompt builder (`aiPrompt.test.ts` — sections, topics, plan gating, drishti, Shadbala in rupas), etc. No I/O. |
| **Security** | `__tests__/security/**` | Rate limits, CSP, CSRF/origin, body limits, password policy, plan access, plan cache (`planCache.test.ts`), presets, tokens, login throttle, paid-reading client boundary (`readingsClientBoundary.test.ts`) |
| **Admin** | `__tests__/admin/**` | Admin guards, user/chart query helpers, role changes (incl. `power`; last admin cannot be demoted) |
| **Social** | `__tests__/social/**` | Social Studio templates and data |
| **Study tools** | `__tests__/engine/*Lab.test.ts`, `rashiYatra.test.ts`, `remedyWorkbench.test.ts` | Lab and workbench engines (Marriage Lab also checks Hindi output) |
| **Muhurta M1 / Prashna M1** | `__tests__/engine/muhurtaM1*.test.ts`, `prashna*.test.ts` | M1 chapters, day card, Essentials tabs, prashna links and AI prompt |
| **UI** | `__tests__/ui/**` | Design-system smoke; **i18n parity** (`i18n.test.ts` — every `messages/en` key exists in `hi` with matching placeholders/list lengths); search corpus Hindi smoke where present; **boundaries**: `sharedUiBoundary.test.ts` (shared UI never imports a feature), `noEffectFetch.test.ts` (no `useEffect` fetches data except the listed one-shot actions), `planetPanelsFree.test.tsx` (Free planet overviews read only `FREE_FIELDS`). Components that use query hooks need a `QueryClientProvider` in render tests (see `vastuTabs.test.tsx`) |
| **Engine HiLeak** | `__tests__/engine/*HiLeak.test.ts` | Hindi engine output has no unintended Latin; English output unchanged when `lang` omitted |

There is **no** full E2E browser suite in-repo today. Rely on manual smoke from the runbook after deploy.

---

## 3. Conventions

1. Prefer asserting **behavior** (outputs, status codes, gate results) over implementation details.
2. New engine modules: add Vitest coverage next to related `__tests__/engine/*` files.
3. New API routes: at minimum, security preset + plan gate covered by existing security tests or a focused unit test; do not skip `guardRoute`.
4. Do not pull Mongo/Redis into engine tests — keep the purity boundary.

---

## 4. Definition of done (feature)

- [ ] Typecheck + lint clean
- [ ] Engine/security tests relevant to change pass
- [ ] Plan gates match [`SUBSCRIPTION_MATRIX.md`](../SUBSCRIPTION_MATRIX.md)
- [ ] Manual smoke of touched user journey (calculate / save / paid path as applicable)
- [ ] Docs updated if API, model, ops, or i18n surface changed
- [ ] New UI strings have `messages/en` + `messages/hi` keys (parity test green); new engine prose takes `lang` with a `.hi.ts` overlay when user-visible

---

## Related

- [RUNBOOK.md](./RUNBOOK.md) — post-deploy smoke
- [CONTRIBUTING.md](../CONTRIBUTING.md) — PR quality bar
- [AGENTS.md](../AGENTS.md) — agent test rules
