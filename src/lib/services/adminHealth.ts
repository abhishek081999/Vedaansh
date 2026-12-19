// ─────────────────────────────────────────────────────────────
//  src/lib/services/adminHealth.ts
//  System health for the admin dashboard: the readiness checks
//  plus whether email, payments and ephemeris files are set up,
//  and how the last scheduled job went. Never returns secrets,
//  only whether each one is set.
// ─────────────────────────────────────────────────────────────

import fs from 'fs'
import path from 'path'
import { getReadiness, type CheckState } from '@/lib/services/health'
import { isEmailConfigured } from '@/lib/email'
import { getLastCronRun, type CronRun } from '@/lib/services/cronRuns'
import { securityRedis } from '@/lib/security/eventStore'

/** Files the engine needs for full-precision positions (it falls back to Moshier without them). */
const EPHE_FILES = ['sepl_18.se1', 'semo_18.se1', 'seas_18.se1']

export type AdminHealth = {
  mongo: CheckState
  redis: CheckState
  /** Why Redis is down when PING works but writes do not (e.g. Upstash's request quota is used up). */
  redisError?: string
  chartQueue: CheckState
  email: 'ok' | 'off'
  razorpay: 'ok' | 'off' | 'partial'
  ephemeris: { state: 'ok' | 'down'; missing: string[] }
  planExpiryJob: { redisOff: boolean; lastRun: CronRun | null }
}

function ephemerisState(): AdminHealth['ephemeris'] {
  const dir = process.env.EPHE_PATH ? path.resolve(process.env.EPHE_PATH) : path.resolve(process.cwd(), 'ephe')
  const missing = EPHE_FILES.filter((f) => {
    try {
      return !fs.existsSync(path.join(dir, f))
    } catch {
      return true
    }
  })
  return { state: missing.length ? 'down' : 'ok', missing }
}

function razorpayState(): AdminHealth['razorpay'] {
  const parts = [process.env.RAZORPAY_KEY_ID, process.env.RAZORPAY_KEY_SECRET, process.env.RAZORPAY_WEBHOOK_SECRET]
  const set = parts.filter(Boolean).length
  return set === parts.length ? 'ok' : set === 0 ? 'off' : 'partial'
}

/**
 * Upstash answers PING even when it refuses every write (request quota used up),
 * so the admin check also writes one short-lived key. Admin dashboard only: the
 * public readiness probe stays a PING, so uptime monitors do not spend quota.
 */
async function redisWriteError(): Promise<string | null> {
  const client = securityRedis()
  if (!client) return null
  try {
    await client.set('ops:health:write-probe', '1', { ex: 60 })
    return null
  } catch (err) {
    return (err instanceof Error ? err.message : 'Write failed').slice(0, 200)
  }
}

export async function getAdminHealth(): Promise<AdminHealth> {
  const [ready, lastRun, writeError] = await Promise.all([
    getReadiness(),
    getLastCronRun('plan-expiry'),
    redisWriteError(),
  ])
  return {
    mongo: ready.checks.mongo,
    redis: ready.checks.redis === 'ok' && writeError ? 'down' : ready.checks.redis,
    ...(writeError ? { redisError: writeError } : {}),
    chartQueue: ready.checks.chartQueue,
    email: isEmailConfigured() ? 'ok' : 'off',
    razorpay: razorpayState(),
    ephemeris: ephemerisState(),
    planExpiryJob: { redisOff: ready.checks.redis === 'off', lastRun },
  }
}
