import { z } from 'zod'
import { scanMarriageTransitWindows } from '@/lib/engine/marriageGocharScan'
import type { Rashi } from '@/types/astrology'

export const MarriageWindowsQuerySchema = z.object({
  ascRashi: z.coerce.number().int().min(1).max(12),
  years: z.coerce.number().int().min(1).max(20).optional(),
})

export function getMarriageWindows(input: z.output<typeof MarriageWindowsQuerySchema>) {
  const windows = scanMarriageTransitWindows(input.ascRashi as Rashi, {
    years: input.years ?? 8,
  })
  return { data: { windows } }
}
