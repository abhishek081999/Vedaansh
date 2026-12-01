import { Redis } from '@upstash/redis'

export type RateLimitConfig = {
  bucket: string
  limit: number
  windowSeconds: number
  keySuffix?: string
  /**
   * When true, log loudly if Redis is missing or unhealthy. Limits are then
   * enforced per instance in memory rather than switched off.
   */
  strict?: boolean
}

export type RateLimitResult = {
  allowed: boolean
  limit: number
  remaining: number
  retryAfterSeconds: number
}

let redisClient: Redis | null = null

const RATE_LIMIT_REDIS_TIMEOUT_MS = 1_000

/**
 * INCR + TTL repair in one round trip. Always ensures a TTL: if `expire` was ever
 * lost (or a concurrent request raced past count 1) the counter would otherwise
 * stick forever and permanently 429 the IP — that once blanked panchang/rashifal.
 * Returns [count, ttlSeconds].
 */
const INCR_WITH_TTL_SCRIPT = `
local count = redis.call('INCR', KEYS[1])
local ttl = redis.call('TTL', KEYS[1])
if ttl < 0 then
  redis.call('EXPIRE', KEYS[1], ARGV[1])
  ttl = tonumber(ARGV[1])
end
return {count, ttl}
`

function getRedisClient(): Redis | null {
  if (redisClient) return redisClient
  const url = process.env.UPSTASH_REDIS_REST_URL
  const token = process.env.UPSTASH_REDIS_REST_TOKEN
  if (!url || !token) return null
  // A rate-limit check sits in front of every guarded request: fail over to the
  // in-memory limiter fast instead of retrying a slow Redis.
  redisClient = new Redis({
    url,
    token,
    retry: false,
    signal: () => AbortSignal.timeout(RATE_LIMIT_REDIS_TIMEOUT_MS),
  })
  return redisClient
}

/**
 * Client IP for rate-limit keys.
 *
 * Only a header set by our own edge is trusted. Production (vedaansh.com and
 * *.onrender.com) is served through Cloudflare, which overwrites
 * `cf-connecting-ip` with the real visitor address, so a client cannot spoof it.
 * Headers like `true-client-ip`, `x-real-ip` and the left end of
 * `x-forwarded-for` are client-controlled and are ignored.
 *
 * `TRUSTED_IP_HEADER` overrides the header (e.g. `x-forwarded-for` on a host
 * without Cloudflare). For `x-forwarded-for` the rightmost entry is used,
 * because that is the one the nearest trusted proxy appended.
 */
export function getClientIp(request: Request): string {
  const header = (process.env.TRUSTED_IP_HEADER || 'cf-connecting-ip').trim().toLowerCase()
  const value = request.headers.get(header)
  if (!value) return 'unknown'

  if (header === 'x-forwarded-for') {
    const hops = value.split(',').map(v => v.trim()).filter(Boolean)
    return hops[hops.length - 1] || 'unknown'
  }

  return value.split(',')[0].trim() || 'unknown'
}

// ── In-process fallback limiter ───────────────────────────────
// Used when Redis is missing, over quota or erroring, so a flood that knocks
// Redis over does not also switch every limit off. Per instance only, and
// capped in size so a spray of keys cannot exhaust memory.

type MemoryEntry = { count: number; resetAt: number }

const MEMORY_MAX_KEYS = 20_000
const memoryStore = new Map<string, MemoryEntry>()

function sweepMemoryStore(now: number): void {
  for (const [key, entry] of memoryStore) {
    if (entry.resetAt <= now) memoryStore.delete(key)
  }
  // Still full of live keys: drop the oldest inserted ones.
  if (memoryStore.size >= MEMORY_MAX_KEYS) {
    const excess = memoryStore.size - MEMORY_MAX_KEYS + 1
    let removed = 0
    for (const key of memoryStore.keys()) {
      memoryStore.delete(key)
      if (++removed >= excess) break
    }
  }
}

function enforceMemoryRateLimit(key: string, config: RateLimitConfig): RateLimitResult {
  const now = Date.now()
  let entry = memoryStore.get(key)
  if (!entry || entry.resetAt <= now) {
    if (!entry && memoryStore.size >= MEMORY_MAX_KEYS) sweepMemoryStore(now)
    entry = { count: 0, resetAt: now + config.windowSeconds * 1000 }
    memoryStore.set(key, entry)
  }
  entry.count += 1
  return {
    allowed: entry.count <= config.limit,
    limit: config.limit,
    remaining: Math.max(0, config.limit - entry.count),
    retryAfterSeconds: Math.max(0, Math.ceil((entry.resetAt - now) / 1000)),
  }
}

/** Test hook — clears the in-process fallback counters. */
export function resetMemoryRateLimitsForTests(): void {
  memoryStore.clear()
}

function allowResult(config: RateLimitConfig): RateLimitResult {
  return {
    allowed: true,
    limit: config.limit,
    remaining: config.limit,
    retryAfterSeconds: 0,
  }
}

let warnedUnknownIp = false

/**
 * Requests with no client IP all land in one bucket, so it needs room for
 * many real visitors at once while still stopping a brute-force run.
 */
export const UNKNOWN_IP_LIMIT_MULTIPLIER = 50

function isProductionEnv(): boolean {
  return process.env.NODE_ENV === 'production'
}

function warnStrictUnavailable(bucket: string, reason: string): void {
  if (!isProductionEnv()) return
  console.error(`[rate-limit] ${reason} (bucket: ${bucket}). Using the in-memory fallback limiter.`)
}

export async function enforceRateLimit(
  request: Request,
  config: RateLimitConfig,
): Promise<RateLimitResult> {
  const ip = getClientIp(request)

  // Cannot attribute traffic: local dev, or a request that skipped the edge.
  // In production these share one bucket per route with a much higher limit,
  // so a missing header (wrong TRUSTED_IP_HEADER, a host change, the origin
  // reached directly) cannot switch every limit off — including login.
  let limitConfig = config
  if (ip === 'unknown') {
    if (!isProductionEnv()) return allowResult(config)
    if (!warnedUnknownIp) {
      warnedUnknownIp = true
      console.error('[rate-limit] No client IP in the trusted header — check TRUSTED_IP_HEADER. Unattributed requests share one bucket per route.')
    }
    limitConfig = { ...config, limit: config.limit * UNKNOWN_IP_LIMIT_MULTIPLIER }
  }

  const key = `rl:${limitConfig.bucket}:${ip}${limitConfig.keySuffix ? `:${limitConfig.keySuffix}` : ''}`

  const client = getRedisClient()
  if (!client) {
    if (limitConfig.strict) {
      warnStrictUnavailable(limitConfig.bucket, 'UPSTASH_REDIS_* is not configured')
    }
    return enforceMemoryRateLimit(key, limitConfig)
  }

  try {
    const [current, ttl] = await client.eval<[number], [number, number]>(
      INCR_WITH_TTL_SCRIPT,
      [key],
      [limitConfig.windowSeconds],
    )
    const remaining = Math.max(0, limitConfig.limit - current)
    return {
      allowed: current <= limitConfig.limit,
      limit: limitConfig.limit,
      remaining,
      retryAfterSeconds: Math.max(0, ttl),
    }
  } catch (err) {
    const msg = (typeof err === 'object' && err !== null ? (err as { message?: string }).message : '') || ''

    // Redis at capacity (free-tier quota) or unreachable — fall back to the
    // per-instance limiter so limits still hold without bricking sign-in.
    if (msg.includes('quota exceeded')) {
      if (limitConfig.strict) {
        warnStrictUnavailable(limitConfig.bucket, 'Redis quota exceeded')
      }
      return enforceMemoryRateLimit(key, limitConfig)
    }

    const isTransient =
      msg.includes('refused') ||
      msg.includes('failed') ||
      msg.includes('terminated') ||
      msg.includes('timeout')

    if (isTransient) {
      console.warn(`[rate-limit] Network issue: ${msg.split(',')[0]} (bucket: ${limitConfig.bucket})`)
    } else {
      console.warn('[rate-limit] error:', err)
    }

    if (limitConfig.strict) {
      warnStrictUnavailable(limitConfig.bucket, 'Redis request failed')
    }
    return enforceMemoryRateLimit(key, limitConfig)
  }
}
