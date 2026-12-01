// ─────────────────────────────────────────────────────────────
//  src/lib/engine/chartPayload.ts
//  What a cached chart holds and what each plan is sent.
//  Pure — no DB/Redis/React, safe in the browser.
// ─────────────────────────────────────────────────────────────

import type { ChartOutput, DashaNode, UserPlan } from '@/types/astrology'
import { filterChartVargasForPlan } from './vargas'

/**
 * Dasha trees the browser rebuilds from grahas + lagnas + meta
 * (`hydrateCharaDashas` / `hydrateMoonDashas`, run by ChartProvider and the
 * export paths). Together they are ~2.3 MB of a ~4 MB chart, so they stay out
 * of the Redis cache and the API response.
 */
export const CLIENT_REBUILT_DASHAS = [
  'chara', 'chara_fe', 'mandook', 'sthir', 'navamsha', 'brahma', 'kalachakra', 'yogini',
] as const

/** Vimshottari depth a Free chart is sent (Maha → Sukshma). Paid plans get the full tree. */
export const FREE_VIMSHOTTARI_DEPTH = 4

/**
 * Vimshottari depth kept in the cache and the API response (Maha → Pratyantar).
 * Sukshma for every branch is ~1 MB of a ~2 MB chart; the browser rebuilds the
 * full tree from the Moon's longitude (`hydrateMoonDashas`).
 */
export const CACHED_VIMSHOTTARI_DEPTH = 3

type DashaMap = ChartOutput['dashas']

/** Drops the dasha trees the client rebuilds itself and cuts Vimshottari to `CACHED_VIMSHOTTARI_DEPTH`. */
export function stripClientRebuiltDashas<T extends { dashas?: DashaMap }>(chart: T): T {
  if (!chart?.dashas) return chart
  const dashas = { ...chart.dashas } as Record<string, DashaNode[]>
  for (const key of CLIENT_REBUILT_DASHAS) dashas[key] = []
  dashas.vimshottari = trimDashaDepth(dashas.vimshottari, CACHED_VIMSHOTTARI_DEPTH)
  return { ...chart, dashas: dashas as DashaMap }
}

/** True when the Vimshottari tree reaches Sukshma (level 4), i.e. it is not the cut-down API tree. */
export function hasFullVimshottari(nodes: DashaNode[] | undefined): boolean {
  let level: DashaNode[] | undefined = nodes
  for (let depth = 1; depth < 4; depth++) {
    level = level?.[0]?.children
    if (!level?.length) return false
  }
  return true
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
    // The API sends Vimshottari to Pratyantar only; this keeps the browser's rebuild at the Free depth.
    vimshottariDepth: FREE_VIMSHOTTARI_DEPTH,
    dashas: {
      ...withVargas.dashas,
      vimshottari: trimDashaDepth(withVargas.dashas.vimshottari, FREE_VIMSHOTTARI_DEPTH),
      ashtottari: [],
    },
  }
}
