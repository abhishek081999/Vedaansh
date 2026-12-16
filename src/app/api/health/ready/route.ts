// ─────────────────────────────────────────────────────────────
//  GET /api/health/ready — readiness for uptime monitors
//  200 when MongoDB and Redis answer and the chart queue is short;
//  503 otherwise, with which check failed. Render's own health
//  check stays on /api/health (liveness only).
//  Logic: src/lib/services/health.ts
// ─────────────────────────────────────────────────────────────

import { NextResponse } from 'next/server'
import { defineRoute } from '@/lib/api/defineRoute'
import { routeSecurityPresets } from '@/lib/security/presets'
import { getReadiness } from '@/lib/services/health'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export const GET = defineRoute(
  {
    tag: 'health/ready',
    security: routeSecurityPresets.healthReady(),
    auth: false,
    skipSession: true,
  },
  async () => {
    const ready = await getReadiness()
    return NextResponse.json(ready, {
      status: ready.status === 'ok' ? 200 : 503,
      headers: { 'Cache-Control': 'no-store, max-age=0' },
    })
  },
)
