// ─────────────────────────────────────────────────────────────
//  src/lib/services/cronRuns.ts
//  Last run of each scheduled job, kept in Redis for the admin
//  dashboard. Without Redis nothing is kept and the dashboard says so.
// ─────────────────────────────────────────────────────────────

import { redis } from '@/lib/redis'

export type CronJob = 'plan-expiry'

export type CronRun = {
  at: string
  ok: boolean
  tookMs: number
  /** The job's own result on success, the error message on failure. */
  result?: Record<string, unknown>
  error?: string
}

const key = (job: CronJob) => `ops:cron:${job}:last`
const KEEP_SECONDS = 60 * 24 * 60 * 60

/** Runs `work`, records how it went, and returns or rethrows its outcome. */
export async function recordCronRun<T extends Record<string, unknown>>(job: CronJob, work: () => Promise<T>): Promise<T> {
  const started = Date.now()
  try {
    const result = await work()
    await save(job, { at: new Date(started).toISOString(), ok: true, tookMs: Date.now() - started, result })
    return result
  } catch (err) {
    const error = err instanceof Error ? err.message : String(err)
    await save(job, { at: new Date(started).toISOString(), ok: false, tookMs: Date.now() - started, error: error.slice(0, 300) })
    throw err
  }
}

async function save(job: CronJob, run: CronRun) {
  if (!redis.isConfigured) return
  try {
    await redis.set(key(job), run, KEEP_SECONDS)
  } catch {
    // The job's own outcome matters more than the record of it.
  }
}

export async function getLastCronRun(job: CronJob): Promise<CronRun | null> {
  if (!redis.isConfigured) return null
  try {
    return await redis.get<CronRun>(key(job))
  } catch {
    return null
  }
}
