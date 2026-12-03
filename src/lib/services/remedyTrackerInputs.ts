import { z } from 'zod'

export const TrackerQuerySchema = z.object({
  chartKey: z.string().trim().min(1).transform(key => key.slice(0, 120)),
})

export const TrackerPatchSchema = z.discriminatedUnion('action', [
  z.object({ action: z.literal('tick'), dayIndex: z.number().int().min(0).max(59) }),
  z.object({ action: z.literal('untick'), dayIndex: z.number().int().min(0).max(59) }),
  z.object({ action: z.literal('restart') }),
  z.object({ action: z.literal('abandon') }),
])
