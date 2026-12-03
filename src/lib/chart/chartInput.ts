// ─────────────────────────────────────────────────────────────
//  src/lib/chart/chartInput.ts
//  Birth-moment input accepted by /api/chart/calculate and the
//  /api/readings/* routes, and its conversion to a cache input.
// ─────────────────────────────────────────────────────────────

import { z } from 'zod'
import { DEFAULT_AYANAMSHA, type ChartSettings } from '@/types/astrology'
import { isValidTimeZone, UNKNOWN_TIMEZONE_MESSAGE, localToUTC } from '@/lib/validation/timezone'
import type { ChartCacheInput } from '@/lib/chart/chartCache'

export const DEFAULT_CHART_SETTINGS = {
  ayanamsha: DEFAULT_AYANAMSHA,
  houseSystem: 'whole_sign',
  nodeMode: 'true',
  karakaScheme: 7,
  gulikaMode: 'phaladipika',
  chartStyle: 'south',
  showDegrees: true,
  showNakshatra: false,
  showKaraka: false,
  showRetro: true,
} as const

export const ChartSettingsSchema = z.object({
  ayanamsha:    z.enum(['lahiri','true_chitra','true_revati','true_pushya','raman','usha_shashi','yukteshwar','krishnamurti','lahiri_vp285']).default(DEFAULT_AYANAMSHA),
  houseSystem:  z.enum(['whole_sign','placidus','equal','bhava_chalita']).default('whole_sign'),
  nodeMode:     z.enum(['mean','true']).default('true'),
  karakaScheme: z.union([z.literal(7), z.literal(8)]).default(7),
  gulikaMode:   z.enum(['begin','middle','end','phaladipika']).default('phaladipika'),
  chartStyle:   z.enum(['south','north','circle','bhava','bhava_chalita','sarvatobhadra']).default('south'),
  showDegrees:  z.boolean().default(true),
  showNakshatra:z.boolean().default(false),
  showKaraka:   z.boolean().default(false),
  showRetro:    z.boolean().default(true),
})

export const ChartInputSchema = z.object({
  name:      z.string().min(1, 'Name is required').max(100),
  birthDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Format: YYYY-MM-DD'),
  birthTime: z.string().regex(/^\d{2}:\d{2}(:\d{2})?$/, 'Format: HH:MM or HH:MM:SS'),
  birthPlace:z.string().min(1, 'Birth place is required').max(200),
  latitude:  z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  // IANA e.g. 'Asia/Kolkata'. A misspelt zone used to be read as UTC, shifting the chart by hours.
  timezone:  z.string().min(1, 'Timezone is required').refine(isValidTimeZone, UNKNOWN_TIMEZONE_MESSAGE),
  gender:    z.enum(['male', 'female', 'other']).default('male'),
  settings:  ChartSettingsSchema.default(DEFAULT_CHART_SETTINGS),
  prashnaNumber: z.number().min(1).max(249).optional(),
})

export type ChartInput = z.infer<typeof ChartInputSchema>

/** Cache input for a validated chart request, or null when the local time cannot be placed in UTC. */
export function toChartCacheInput(input: ChartInput): ChartCacheInput | null {
  const utc = localToUTC(input.birthDate, input.birthTime, input.timezone)
  if (!utc) return null
  return {
    name:       input.name,
    birthDate:  input.birthDate,
    birthTime:  input.birthTime,
    utcDate:    utc.utcDate,
    utcTime:    utc.utcTime,
    birthPlace: input.birthPlace,
    latitude:   input.latitude,
    longitude:  input.longitude,
    timezone:   input.timezone,
    gender:     input.gender,
    settings:   input.settings as ChartSettings,
    prashnaNumber: input.prashnaNumber,
  }
}
