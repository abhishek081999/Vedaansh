# Vedaansh — operations runbook

**Deploy:** Render (Singapore) · health `/api/health` (liveness) and `/api/health/ready` (readiness) · config `render.yaml`  
**Security checklist:** [SECURITY_DEPLOY.md](./SECURITY_DEPLOY.md)  
**Architecture:** [SYSTEM_DESIGN.md](./SYSTEM_DESIGN.md)

---

## 1. Health & smoke

| Check | Expect |
|-------|--------|
| `GET /api/health` | `{ "status": "ok" }` (or equivalent healthy payload) |
| `GET /api/health/ready` | 200 with `checks.mongo`, `checks.redis` and `checks.chartQueue` all `ok` (`redis: off` locally without Upstash) |
| Sign-in | Google + email/password |
| Chart calculate | Anon + logged-in |
| Chart save | Authenticated (proxy requires a session) |
| Kundali Milan save | Authenticated; appears under My Charts |
| Pricing / checkout | Razorpay modal opens; with USD on, a non-INR checkout shows PayPal and its window is not blank |
| Muhurta M1 (Gold account) | `/muhurta` opens on M1; day card and month calendar load |
| Study tools (power account) | `/remedies` and one lab load; a plain user gets 403 from `/api/study/*` |
| CSP | No console CSP violations on home, chart, pricing |
| `/.well-known/security.txt` | Contact present |

Local Mongo probe: `npm run test:mongo`

### Liveness vs readiness

- **`/api/health`** — liveness. Render's health check points here (`render.yaml`). It never touches MongoDB or Redis, so an Atlas or Upstash blip does not make Render restart a healthy app.
- **`/api/health/ready`** — readiness, for uptime monitors. 503 when MongoDB is unreachable (3 s timeout), configured Redis does not answer `PING`, or the chart queue is at the depth where anonymous chart requests are shed (`chartCalculateAnonMaxQueue`). The body names the failing check. Answers are reused for 10 s.

### Uptime alerts

1. **GitHub Actions (built in):** `.github/workflows/uptime.yml` probes `/api/health/ready` every 10 minutes and fails after 3 tries a minute apart. GitHub emails the failure to whoever last edited the workflow's schedule; others can turn on Actions notifications under *Settings → Notifications*. GitHub can delay scheduled runs, so this is a safety net.
2. **Dedicated monitor (recommended):** add an HTTP monitor in UptimeRobot or Better Stack on `https://vedaansh.com/api/health/ready`, 1–5 minute interval, alert on any non-200, with email and phone/WhatsApp alerts.
3. Set the repository variable `SITE_URL` to probe another host (defaults to `https://vedaansh.com`).

### Plan-expiry reminders

`.github/workflows/plan-expiry.yml` calls `POST /api/cron/plan-expiry` daily at 09:00 IST with `Authorization: Bearer $CRON_SECRET`.

| Stage | When | Email |
|-------|------|-------|
| `7d` | Plan ends within 7 days | "ends in N days" + Renew |
| `1d` | Ends within 24 hours | "ends in less than 24 hours" + Renew |
| `0d` | Ended in the last 3 days | "has ended" + Renew |

- Each stage is sent once per paid period: the key `<stage>:<expiry>` is claimed in `User.expiryRemindersSent` before sending and released if Resend fails, so the next run retries. A renewal moves the expiry and starts the stages over.
- Users who turned renewal off on `/account` (`Subscription.cancelAtPeriodEnd`) get no emails; the in-app banner still shows and can be dismissed.
- Renew links go to `/pricing?plan=<plan>&interval=<interval>&renew=1`, which opens checkout for that plan straight away (after sign-in if needed). Renewing an active plan adds the new period after the current one ends.
- Setup: set `CRON_SECRET` on Render **and** as a GitHub Actions secret (same value). Run the workflow by hand from the Actions tab to test; the JSON answer shows `checked / sent / skipped / failed`.
- Scheduled workflows run only from the default branch (`main`).

---

## 2. Common failures

### App won’t start / build fails

1. Node ≥ 24 (`package.json` engines).
2. `npm ci` (`.npmrc` uses `legacy-peer-deps` for React 19).
3. `EPHE_PATH=./ephe` and ephemeris files present.
4. `npm run typecheck` then `npm run build`.

### Login broken locally

- `AUTH_URL` must be `http://localhost:3000` in `.env.local` — production URL breaks cookies on localhost.
- `AUTH_SECRET` set.
- Google: redirect URI `http://localhost:3000/api/auth/callback/google`.

### MongoDB connection (`querySrv ECONNREFUSED`)

- Prefer `MONGODB_URI` (`mongodb+srv://…`).
- Windows in development: the app resolves the SRV record itself through public DNS servers and connects to the hosts directly (`src/lib/db/mongoClient.ts`). Elsewhere the driver resolves SRV and process DNS is untouched.
- Still failing (any OS or network): set `MONGODB_URI_DIRECT` to Atlas standard connection string (see `.env.example`).
- One pool: NextAuth and raw collection access use Mongoose's client (`src/lib/db/rawMongo.ts`); size it with `maxPoolSize` in `src/lib/db/mongodb.ts`.
- Atlas IP allowlist must include your IP / Render egress.

### Charts slow or OOM on Render

| Cause | Mitigation |
|-------|------------|
| Concurrent Swiss Ephemeris | Default `CHART_CALC_CONCURRENCY` serializes calc |
| Large Redis gzip writes | Queued chart-cache writes |
| Slow readings (event loop blocked) | Engines format dates with the cached formatters in `src/lib/engine/dateFormat.ts`, not `toLocaleDateString(…, options)` inside loops (that rebuilt an `Intl` formatter per call: relationship and Milan readings went from 300–430 ms to ~30 ms). Gold readings now finish in ≤ 55 ms, so there is no worker pool; reconsider one only if a profile shows a reading over ~100 ms. |
| Heap vs RAM | Standard plan: `NODE_OPTIONS=--max-old-space-size=1536` in `render.yaml` (2 GB). Do **not** hardcode a lower `--max-old-space-size` in `npm start` — CLI flags override `NODE_OPTIONS` and can OOM under chart load. On 512 MB only, set heap ≤450 via `NODE_OPTIONS`. |

After calc, `cleanupEphemeris()` must re-set `EPHE_PATH` after `swe_close()` or fallback becomes slow Moshier.

### Rate limits not applying

- Missing/broken `UPSTASH_REDIS_REST_URL` + `UPSTASH_REDIS_REST_TOKEN` → limits **fail open**.
- Production should always have Redis; monitor logs for rate-limit errors when Redis is unhealthy.

### Razorpay webhook failures

- Missing `RAZORPAY_WEBHOOK_SECRET` in production → **503**.
- Invalid signature → logged as `webhook_signature_invalid`.
- Replay dedupe window ~6h. An event is marked seen only after it succeeds, so retries of failed deliveries are processed.
- Subscribe the webhook to `payment.captured`, `payment.failed`, `refund.processed`, and `payment.dispute.lost` in the Razorpay dashboard. `payment.failed` changes nothing for the user; it only fills the failed attempts on `/admin/payments`.
- A full refund or lost dispute marks the Subscription `refunded` and removes the plan. `payment_revoke_plan_kept` means a later purchase or admin change owns the plan, so review it by hand.

### Payments verify fail

- Check `payment_verify_failed` in logs.
- Confirm `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` match mode (test vs live) and `NEXT_PUBLIC_RAZORPAY_KEY_ID`.

### Email not sending

- `RESEND_API_KEY`, `FROM_EMAIL` set and domain verified in Resend.
- Auth verify / forgot-password / Platinum chart email all use Resend.

### Plan shows wrong tier

1. User hits `/api/auth/refresh-plan` or re-login.
2. Check Mongo `User.plan` + `planExpiresAt` — past expiry → free via `getEffectivePlan()`.
3. The server caches the stored plan for 60 s (`plan:v1:<userId>` in Redis). Code that writes the plan clears it; after a manual edit in Atlas, wait a minute or delete that key.
4. Do not trust JWT alone for entitlements.

### Pricing request returns 401 while signed out

`/api/subscription/pricing` and `/api/subscription/coupon/validate` are public, so the pricing page works logged out.

### CSRF / origin blocked (`csrf_blocked`)

- Writes require same-origin Origin/Referer.
- Staging second origin: `CSRF_TRUSTED_ORIGINS=https://dev.vedaansh.com` (comma-separated).

### Admin access denied

- Session + Mongo `role === 'admin'` required (`requireAdmin`).
- Proxy also gates `/admin` and `/api/admin`.

### Study tool returns 403

- Remedy Workbench and the labs need Mongo `role` `power` or `admin` (any plan). Give the role from the admin user list; the last admin cannot be demoted.

### Manual payment requests

- A user whose checkout failed, or who pays from outside India, files a request (`POST /api/payment/request`). An admin can also file one for them (PayPal payment that Razorpay marked failed).
- Work them in `/admin/payment-requests`: send a PayPal invoice, Wise or UPI details, mark `invoiced`, then `paid` with the amount and transaction id to activate the plan.

---

## 3. Log signals

Filter production logs for `[security-event]`. The same events are kept in Redis for 8 days and shown on `/admin/security` (counts per hour, the IPs behind most of them, the latest 100 of each). Payment problems are on `/admin/payments`. If Redis refuses writes (Upstash's request quota used up), both pages and the dashboard's Redis row say so; the console line is still written.

| Event | Meaning |
|-------|---------|
| `rate_limit_exceeded` | Abuse or need policy tune (`rateLimitPolicy.ts`) |
| `csrf_blocked` | Cross-origin mutating request |
| `body_too_large` | 413 oversized body |
| `webhook_signature_invalid` | Bad Razorpay webhook |
| `login_failed` | A wrong password (email domain and IP only) |
| `login_account_locked` | 10 failed passwords for one email from one IP, or 100 from any IP / 15 min |
| `payment_verify_failed` | HMAC / payment verify issue |

---

## 4. Maintenance actions

| Action | How |
|--------|-----|
| Redis / cache cleanup | Admin UI or `POST /api/admin/cleanup` |
| Invalidate chart calc cache after engine formula changes | Bump `CHART_CACHE_VERSION` in `src/lib/redis.ts` (currently `27`) so old Redis entries miss; add the old prefix to `CACHE_CLEANUP_PREFIXES.chart` so admin Cleanup also wipes it (v25 and v26 are missing today; they expire within 24 h) |
| Billing prices / coupons | Admin billing (`/api/admin/billing`) |
| User plan or role override | Admin users PATCH (`user` / `power` / `admin`) |
| Rotate secrets | New `AUTH_SECRET`, Razorpay secrets; redeploy; re-auth users after AUTH_SECRET rotate |
| Dependency CVE scan | `npm run security:audit` |

---

## 5. Rollback

1. Redeploy previous Render deploy / image.
2. Confirm `/api/health`.
3. Spot-check login + chart calculate + checkout open.
4. If schema-breaking Mongo change shipped: restore Atlas backup before app rollback if needed (prefer forward-compatible migrations).

---

## 6. Escalation checklist

- [ ] Health endpoint
- [ ] Mongo Atlas status + connection string
- [ ] Upstash Redis status
- [ ] Render metrics (CPU, RAM, OOM)
- [ ] Razorpay dashboard (payments / webhooks)
- [ ] Resend dashboard (bounces / API errors)
- [ ] Security-event log volume spike

---

## Related

- [SECURITY_DEPLOY.md](./SECURITY_DEPLOY.md)
- [API.md](./API.md)
- [TESTING.md](./TESTING.md)
