// ─────────────────────────────────────────────────────────────
//  src/app/api/readings/relationship/route.ts
//  POST /api/readings/relationship
//  Relationship & Marriage desk for a birth moment.
//  Free: hero + score teaser. Gold+: every section. Plan is read from MongoDB.
// ─────────────────────────────────────────────────────────────

import { z } from 'zod'
import { scanMarriageTransitWindows } from '@/lib/engine/marriageGocharScan'
import { buildRelationshipReading, type GocharWindows } from '@/lib/readings/relationship'
import { handleReadingRequest } from '@/lib/readings/handler'
import { auth } from '@/auth'
import { guardRoute, routeSecurityPresets } from '@/lib/security/presets'
import type { Rashi } from '@/types/astrology'

export const runtime = 'nodejs'

/** Ju–Sa marriage windows depend only on the ascendant, so keep one scan per ascendant per UTC day. */
const windowsCache = new Map<string, GocharWindows>()
function gocharWindowsFor(asc: Rashi, now: Date): GocharWindows {
  const day = now.toISOString().slice(0, 10)
  const key = `${day}:${asc}`
  let windows = windowsCache.get(key)
  if (!windows) {
    for (const k of windowsCache.keys()) if (!k.startsWith(day)) windowsCache.delete(k)
    windows = scanMarriageTransitWindows(asc, { now, years: 8 })
    windowsCache.set(key, windows)
  }
  return windows
}

export async function POST(req: Request) {
  const session = await auth()
  const userId = session?.user?.id
  const blocked = await guardRoute(req, routeSecurityPresets.readings(Boolean(userId)), { userId })
  if (blocked) return blocked
  return handleReadingRequest(req, userId, 'relationship', z.object({}).default({}), (chart, { plan, lang, now }) => {
    const asc = chart.lagnas?.ascRashi as Rashi | undefined
    const windows = plan !== 'free' && asc ? gocharWindowsFor(asc, now) : []
    return buildRelationshipReading(chart, { plan, lang, windows })
  })
}
