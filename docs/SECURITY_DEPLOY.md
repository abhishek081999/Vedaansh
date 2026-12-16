# Vedaansh — production security deploy checklist

Use this before merging to `main` or after rotating secrets. CI already runs typecheck, lint, tests, `npm run security:check`, a production build (no secrets needed) and the dependency audit on deploy workflows.

## 1. Required environment (Render)

| Variable | Why |
|----------|-----|
| `UPSTASH_REDIS_REST_URL` + `UPSTASH_REDIS_REST_TOKEN` | Shared rate limits across instances. If Redis is missing, over quota, or down, limits fall back to a **per-instance in-memory counter** (strict buckets log an error so the gap is visible) |
| `AUTH_SECRET` | NextAuth session signing (rotate after incidents) |
| `AUTH_URL` | Must be `https://vedaansh.com` in production |
| `RAZORPAY_WEBHOOK_SECRET` | Webhooks return **503** if missing in production |
| `MONGODB_URI` | Atlas with IP allowlist + backups enabled |
| `CRON_SECRET` | Bearer secret for `/api/cron/*` (≥ 32 chars, `openssl rand -hex 32`). Same value as the `CRON_SECRET` GitHub Actions secret. Missing → cron routes answer 503 and no reminder emails go out |

Also set: `AUTH_GOOGLE_*`, `RAZORPAY_KEY_*`, `NEXT_PUBLIC_RAZORPAY_KEY_ID`, `RESEND_API_KEY`, `FROM_EMAIL`, `NEXT_PUBLIC_BASE_URL`.

Optional: `TRUSTED_IP_HEADER` — header used as the client IP for rate limits. Defaults to `cf-connecting-ip`, which Cloudflare (in front of both `vedaansh.com` and `*.onrender.com`) overwrites, so clients cannot spoof it. Set `x-forwarded-for` only on a host without Cloudflare; the rightmost hop is used. Never trust `x-real-ip`, `true-client-ip` or the leftmost `x-forwarded-for` entry. In production a request with no value in that header is not let through unlimited: all such requests share one bucket per route at 50× the normal limit (`UNKNOWN_IP_LIMIT_MULTIPLIER` in `src/lib/security/rateLimit.ts`), and the first one logs an error. Local dev stays unlimited.

Optional: `SECURITY_CONTACT_EMAIL` (defaults to `FROM_EMAIL`) for `/.well-known/security.txt`.

Staging: `CSRF_TRUSTED_ORIGINS=https://dev.vedaansh.com` if using a second origin.

## 2. Pre-deploy commands (local)

```bash
npm ci
npm run typecheck
npm run security:preflight   # Vitest security suite (`__tests__/security`)
npm run security:audit       # production deps only (must pass in CI; retries npm registry timeouts)
npm run security:audit:dev   # optional full tree including devDependencies
npm run build
```

`.npmrc` enables `legacy-peer-deps` for React 19 installs.

## 3. Post-deploy smoke tests

- [ ] `GET https://vedaansh.com/api/health` → `{ "status": "ok" }`
- [ ] `GET https://vedaansh.com/api/health/ready` → 200, `checks` all `ok`
- [ ] Sign in (Google + email/password)
- [ ] Calculate a chart (anonymous + logged in)
- [ ] Save chart (authenticated)
- [ ] Checkout flow opens Razorpay (test or live key as configured)
- [ ] Browser devtools → Console: **no CSP violations** on home, chart, pricing
- [ ] `/.well-known/security.txt` returns contact info

## 4. Log monitoring

Filter production logs for:

```
[security-event]
```

| Event | Meaning |
|-------|---------|
| `rate_limit_exceeded` | Rare for normal users; tune `src/lib/security/rateLimitPolicy.ts` if needed |
| `csrf_blocked` | Cross-origin POST without valid Origin/Referer |
| `body_too_large` | Oversized payload rejected (413) |
| `webhook_signature_invalid` | Bad Razorpay webhook call |
| `cron_auth_failed` | `/api/cron/*` called with a wrong bearer secret |
| `login_account_locked` | 10 failed password attempts for one email from one IP, or 100 from any IP / 15 min |
| `payment_verify_failed` | HMAC or payment verification issue |

## 5. Platform hardening (recommended)

- **Cloudflare** (or similar) WAF in front of `vedaansh.com`
- MongoDB Atlas: least-privilege DB user, network allowlist, alerts on auth failures
- Rotate `AUTH_SECRET` and Razorpay secrets on a schedule or after staff changes
- Run `npm run security:audit` after dependency bumps (CI reports high CVEs; does not block deploy)

## 6. Render memory (Standard / ~2 GB)

Security changes add **negligible** runtime RAM (Redis is external).

Heavy paths:

- `/api/chart/calculate` (Swiss Ephemeris) — **serialized to 1 concurrent calc** by default (`CHART_CALC_CONCURRENCY`)
- Chart Redis writes (~2MB JSON → gzip) are **queued** so multiple compressions cannot peak RAM
- After each calc, `cleanupEphemeris()` calls `swe_close()` then **re-sets** `EPHE_PATH` (close alone clears the path and forces slow Moshier fallback)
- `/api/chart/bulk-export` (batched, low concurrency)

`NODE_OPTIONS=--max-old-space-size=1536` in `render.yaml` leaves headroom on the Standard (2 GB) plan. If you drop back to 512 MB, lower the heap (e.g. 450) instead of raising it above instance RAM.

## 7. What is enforced in code

- `src/proxy.ts` (must stay in `src/`, or Next.js silently ignores it): auth gates, tier routes, admin routes, sign-in POST rate limit, **per-request CSP nonces**
- APIs: same-origin on mutating routes, Redis rate limits, body size caps, plan/admin DB checks
- Route lists live in `src/lib/security/proxyRules.ts` and match whole path segments. `/chart/[slug]`, `/api/subscription/*`, and the ACG, relocate, and varshaphal APIs are intentionally public.
- Payments: HMAC verify, shared idempotent activation (`src/lib/services/activation.ts`), refund and lost-dispute revocation, webhook replay dedupe (6h)
- Sessions: secure cookies in production, per-email login throttle

See `src/lib/security/` and [`docs/API.md`](./API.md) for implementation details.
