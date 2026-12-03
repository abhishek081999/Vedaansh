import { z } from 'zod'
import { RouteError } from '@/lib/api/errors'
import { generateVastuHTML } from '@/lib/pdf/vastuHtml'
import { ENTRANCE_DIRECTIONS, HOME_ZONES, ROOM_IDS } from '@/lib/engine/astroVastu'
import { printableChart, printableResponse } from '@/lib/services/printableChart'
import type { UserPlan } from '@/types/astrology'

const homeSchema = z.object({
  facing: z.enum(ENTRANCE_DIRECTIONS).optional(),
  rooms: z.partialRecord(z.enum(ROOM_IDS), z.array(z.enum(HOME_ZONES)).max(HOME_ZONES.length)).optional(),
  ayadi: z.object({
    length: z.number().positive().max(10_000),
    breadth: z.number().positive().max(10_000),
    unit: z.enum(['ft', 'm']),
  }).optional(),
}).strict()

export async function exportVastu(userId: string, plan: UserPlan, body: unknown, req: Request) {
  const home = homeSchema.safeParse(body && typeof body === 'object' && 'home' in body ? body.home ?? {} : {})
  if (!home.success) {
    throw new RouteError(400, 'Invalid home details.')
  }
  const { chart, branding, lang } = await printableChart(userId, plan, body, req)
  return printableResponse(generateVastuHTML(chart, { branding, lang, home: home.data }), chart.meta.name, 'vastu')
}
