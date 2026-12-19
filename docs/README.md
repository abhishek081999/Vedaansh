# Vedaansh — documentation index

**Source of truth:** live code (`package.json`, `src/`, `src/proxy.ts`, `render.yaml`). Prefer code when docs disagree.  
**Synced:** 2026-12-19 against `jyotish-platform` v2.8.0 (Next.js 16.5.2, React 19.3.1, Zod 4.6.7). Default prices: Gold ₹168 / Platinum ₹336. Public Hindi i18n is complete (admin / Social Studio English). Nakshatra lab (Kota Chakra, slow transits, returns), Lal Kitab, Interpretation hub Free teaser, and AI prompt export documented in [`SUBSCRIPTION_MATRIX.md`](../SUBSCRIPTION_MATRIX.md) and [`API.md`](./API.md). Architecture pass (Dec 2026): server-built paid readings, `defineRoute` + services, feature folders, TanStack Query for browser data, Redis plan cache and one MongoDB pool — see [SYSTEM_DESIGN.md](./SYSTEM_DESIGN.md) and ADRs 0005–0006. v2.7.0 adds Muhurta M1, Transit Overview and Nadi triggers, BSP years, Prashna M1 Essentials and links, `/learn` pages, manual payment requests, and the `power` role with its study tools (Remedy Workbench, seven labs); every route is in [API.md](./API.md) and every collection in [DATA_MODEL.md](./DATA_MODEL.md). v2.8.0 adds Bharatiya Jyotish (`/bharatiya-jyotish`, `POST /api/readings/bharatiya`), 300 Yogas, customisable workspace cards, plan renewal reminders (`/api/user/plan-status`, `/api/cron/plan-expiry`), the `/api/health/ready` probe, server-built Free previews of Gold features, and the 42nd varga (D2 Uma Shankar).

| Doc | Purpose |
|-----|---------|
| [SYSTEM_DESIGN.md](./SYSTEM_DESIGN.md) | Architecture, layers, request flows |
| [API.md](./API.md) | REST inventory — auth, plans, response shape |
| [DATA_MODEL.md](./DATA_MODEL.md) | Mongo collections, indexes, relations |
| [PRODUCT.md](./PRODUCT.md) | Personas, journeys, scope |
| [RUNBOOK.md](./RUNBOOK.md) | Ops: health, incidents, common failures |
| [TESTING.md](./TESTING.md) | Test strategy and commands |
| [SECURITY_DEPLOY.md](./SECURITY_DEPLOY.md) | Production security checklist |
| [adr/](./adr/) | Architecture Decision Records |

**Repo root (also keep current):**

| File | Purpose |
|------|---------|
| [../README.md](../README.md) | Product overview, features, setup |
| [../AGENTS.md](../AGENTS.md) | Conventions for humans + coding agents (includes Hindi / i18n) |
| [../SUBSCRIPTION_MATRIX.md](../SUBSCRIPTION_MATRIX.md) | Enforced entitlements by plan |
| [../CHANGELOG.md](../CHANGELOG.md) | User-facing release notes |
| [../CONTRIBUTING.md](../CONTRIBUTING.md) | Branch, PR, quality bar |
| [../.env.example](../.env.example) | Environment variable reference |
