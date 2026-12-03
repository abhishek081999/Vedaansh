import { z } from 'zod'
import { RouteError } from '@/lib/api/errors'
import { buildMoonTransitReport } from '@/lib/engine/moonTransitAnalysis'
import type { ChartOutput, GrahaId, Rashi } from '@/types/astrology'

const GrahaSchema = z.object({
  id: z.string().min(2).max(2),
  lonSidereal: z.number().finite(),
  rashi: z.number().int().min(1).max(12),
  nakshatraIndex: z.number().int().min(0).max(26),
  speed: z.number().finite().optional(),
})

export const MoonTransitBodySchema = z.object({
  natal: z.object({
    grahas: z.array(GrahaSchema).min(1).max(20),
    lagnas: z.object({
      ascDegree: z.number().finite(),
      ascRashi: z.number().int().min(1).max(12),
      horaLagna: z.number().finite().optional(),
      ghatiLagna: z.number().finite().optional(),
      bhavaLagna: z.number().finite().optional(),
      vighatiLagna: z.number().finite().optional(),
      pranapada: z.number().finite().optional(),
      sriLagna: z.number().finite().optional(),
      varnadaLagna: z.number().finite().optional(),
      induLagna: z.number().finite().optional(),
      bhriguBindu: z.number().finite().optional(),
    }),
    arudhas: z.object({ AL: z.number().int().min(1).max(12).optional() }).optional(),
    upagrahas: z.record(z.string(), z.object({
      name: z.string().optional(),
      lonSidereal: z.number().finite(),
      rashi: z.number().int().min(1).max(12),
    })).optional(),
  }),
  moonLon: z.number().finite(),
  moonSpeedDegPerDay: z.number().finite().positive().optional(),
  now: z.string().datetime().optional(),
  lang: z.enum(['en', 'hi']).optional(),
})

export function getMoonTransits(input: z.output<typeof MoonTransitBodySchema>) {
  const { natal: raw, moonLon, moonSpeedDegPerDay, now, lang } = input
  const natal = {
    grahas: raw.grahas.map(g => ({
      ...g,
      id: g.id as GrahaId,
      rashi: g.rashi as Rashi,
    })),
    lagnas: {
      ascDegree: raw.lagnas.ascDegree,
      ascRashi: raw.lagnas.ascRashi as Rashi,
      ascDegreeInRashi: raw.lagnas.ascDegree % 30,
      horaLagna: raw.lagnas.horaLagna ?? 0,
      ghatiLagna: raw.lagnas.ghatiLagna ?? 0,
      bhavaLagna: raw.lagnas.bhavaLagna ?? 0,
      vighatiLagna: raw.lagnas.vighatiLagna ?? 0,
      pranapada: raw.lagnas.pranapada ?? 0,
      sriLagna: raw.lagnas.sriLagna ?? 0,
      varnadaLagna: raw.lagnas.varnadaLagna ?? 0,
      induLagna: raw.lagnas.induLagna ?? 0,
      bhriguBindu: raw.lagnas.bhriguBindu ?? 0,
      cusps: [],
    },
    arudhas: raw.arudhas?.AL ? { AL: raw.arudhas.AL as Rashi } : undefined,
    upagrahas: Object.fromEntries(
      Object.entries(raw.upagrahas ?? {}).map(([k, u]) => [
        k,
        {
          id: k,
          name: u.name ?? k,
          lonSidereal: u.lonSidereal,
          rashi: u.rashi as Rashi,
          rashiName: '',
          degree: u.lonSidereal % 30,
          nakshatraName: '',
          pada: 1,
        },
      ]),
    ),
  } as unknown as ChartOutput

  const data = buildMoonTransitReport({
    natal,
    moonLon,
    moonSpeedDegPerDay,
    now: now ? new Date(now) : new Date(),
    lang: lang ?? 'en',
  })

  if (!data) throw new RouteError(400, 'Natal Moon required')
  return { data }
}
