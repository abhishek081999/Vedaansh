// ─────────────────────────────────────────────────────────────
//  src/lib/engine/chartPayload.ts
//  What a cached chart holds and what each plan is sent.
//  Pure — no DB/Redis/React, safe in the browser.
// ─────────────────────────────────────────────────────────────

import type { ChartOutput, DashaNode, UserPlan } from '@/types/astrology'
import { filterChartVargasForPlan } from './vargas'

/**
 * Dasha trees the browser rebuilds from grahas + lagnas + meta
 * (`hydrateCharaDashas`, run by ChartProvider and the export paths).
 * Together they are ~2 MB of a ~4 MB chart, so they stay out of the
 * Redis cache and the API response.
 */
export const CLIENT_REBUILT_DASHAS = [
  'chara', 'chara_fe', 'mandook', 'sthir', 'navamsha', 'brahma', 'kalachakra',
] as const

/** Vimshottari depth a Free chart is sent (Maha → Sukshma). Paid plans get the full tree. */
export const FREE_VIMSHOTTARI_DEPTH = 4

type DashaMap = ChartOutput['dashas']

/** Drops the dasha trees the client rebuilds itself. */
export function stripClientRebuiltDashas<T extends { dashas?: DashaMap }>(chart: T): T {
  if (!chart?.dashas) return chart
  const dashas = { ...chart.dashas } as Record<string, DashaNode[]>
  for (const key of CLIENT_REBUILT_DASHAS) dashas[key] = []
  return { ...chart, dashas: dashas as DashaMap }
}

/** Copy of a dasha tree cut below `maxLevel` (1 = Maha only). */
export function trimDashaDepth(nodes: DashaNode[] | undefined, maxLevel: number): DashaNode[] {
  if (!nodes?.length) return []
  return nodes.map((node) => ({
    ...node,
    children: node.level < maxLevel ? trimDashaDepth(node.children, maxLevel) : [],
  }))
}

/**
 * The cache always holds the Platinum chart (all vargas, full Vimshottari,
 * Ashtottari), so whoever fills it first cannot decide what other plans see.
 * This cuts it down for the viewer's plan.
 */
export function shapeChartForPlan<T extends Pick<ChartOutput, 'dashas'> & {
  vargas?: Record<string, unknown>
  vargaLagnas?: Record<string, unknown>
}>(chart: T, plan: UserPlan): T {
  const withVargas = filterChartVargasForPlan(chart, plan)
  if (plan !== 'free' || !withVargas.dashas) return withVargas
  return {
    ...withVargas,
    dashas: {
      ...withVargas.dashas,
      vimshottari: trimDashaDepth(withVargas.dashas.vimshottari, FREE_VIMSHOTTARI_DEPTH),
      ashtottari: [],
    },
  }
}
