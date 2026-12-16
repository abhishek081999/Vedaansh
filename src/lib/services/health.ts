// ─────────────────────────────────────────────────────────────
//  src/lib/services/health.ts
//  Readiness checks for GET /api/health/ready (uptime monitors).
//  /api/health stays a bare liveness probe for Render: if it
//  depended on MongoDB, an Atlas blip would restart a healthy app.
// ─────────────────────────────────────────────────────────────

import mongoose from 'mongoose'
import connectDB from '@/lib/db/mongodb'
import { getChartCalcQueueDepth } from '@/lib/engine/calculator'
import { redis } from '@/lib/redis'
import { userLimits } from '@/lib/security/rateLimitPolicy'

/** Each dependency gets this long before it counts as down. */
const CHECK_TIMEOUT_MS = 3_000
/** Answers are reused this long, so frequent probes cannot load the database. */
const CACHE_MS = 10_000

export type CheckState = 'ok' | 'down' | 'off' | 'busy'

export type Readiness = {
  status: 'ok' | 'fail'
  checks: { mongo: CheckState; redis: CheckState; chartQueue: CheckState }
  /** Time the checks took, in milliseconds. */
  tookMs: number
  checkedAt: string
}

function withTimeout<T>(work: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error('timeout')), ms)
  })
  return Promise.race([work, timeout]).finally(() => clearTimeout(timer))
}

async function checkMongo(): Promise<CheckState> {
  try {
    await withTimeout((async () => {
      await connectDB()
      const db = mongoose.connection.db
      if (!db) throw new Error('no db handle')
      await db.admin().command({ ping: 1 })
    })(), CHECK_TIMEOUT_MS)
    return 'ok'
  } catch {
    return 'down'
  }
}

async function checkRedis(): Promise<CheckState> {
  // Without Upstash the app runs on in-memory rate limits by design.
  if (!redis.isConfigured) return 'off'
  try {
    return (await withTimeout(redis.ping(), CHECK_TIMEOUT_MS)) ? 'ok' : 'down'
  } catch {
    return 'down'
  }
}

/** Busy at the depth where anonymous chart requests start being turned away. */
function checkChartQueue(): CheckState {
  return getChartCalcQueueDepth() >= userLimits.chartCalculateAnonMaxQueue ? 'busy' : 'ok'
}

async function runChecks(): Promise<Readiness> {
  const started = Date.now()
  const [mongo, redisState] = await Promise.all([checkMongo(), checkRedis()])
  const chartQueue = checkChartQueue()
  const failed = mongo === 'down' || redisState === 'down' || chartQueue === 'busy'
  return {
    status: failed ? 'fail' : 'ok',
    checks: { mongo, redis: redisState, chartQueue },
    tookMs: Date.now() - started,
    checkedAt: new Date().toISOString(),
  }
}

let cached: { at: number; result: Promise<Readiness> } | null = null

/** Runs the checks at most once per CACHE_MS; concurrent probes share one run. */
export function getReadiness(now: number = Date.now()): Promise<Readiness> {
  if (cached && now - cached.at < CACHE_MS) return cached.result
  const result = runChecks()
  cached = { at: now, result }
  return result
}

/** Tests only. */
export function resetReadinessCache(): void {
  cached = null
}
