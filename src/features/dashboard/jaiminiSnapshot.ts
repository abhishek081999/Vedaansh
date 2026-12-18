// ─────────────────────────────────────────────────────────────
//  src/features/dashboard/jaiminiSnapshot.ts
//  Pure: the Jaimini essentials for the Workspace card — three chara
//  karakas, the Karakamsha (Atmakaraka's navamsha sign), Arudha Lagna
//  and Upapada — each with its sign and house from the Lagna.
// ─────────────────────────────────────────────────────────────

import type { ChartOutput, GrahaId, Rashi } from '@/types/astrology'

export type JaiminiRowId = 'AK' | 'AmK' | 'DK' | 'karakamsha' | 'AL' | 'UL'

export interface JaiminiRow {
  id: JaiminiRowId
  /** The karaka planet (karaka rows only). */
  graha?: GrahaId
  rashi: Rashi
  /** Whole-sign house from the natal Lagna. */
  house: number
  /** Karakamsha: classical planets in that sign in the D9. */
  d9Planets?: GrahaId[]
}

const CLASSICAL: GrahaId[] = ['Su', 'Mo', 'Ma', 'Me', 'Ju', 'Ve', 'Sa', 'Ra', 'Ke']

const houseFrom = (rashi: number, lagna: number) => ((rashi - lagna + 12) % 12) + 1

export function jaiminiSnapshot(chart: ChartOutput): JaiminiRow[] {
  const lagna = chart.lagnas?.ascRashi
  if (!lagna) return []
  const rows: JaiminiRow[] = []
  const signIn = (list: { id: GrahaId; rashi: Rashi }[] | undefined, id: GrahaId) => list?.find(g => g.id === id)?.rashi

  for (const id of ['AK', 'AmK', 'DK'] as const) {
    const graha = chart.karakas?.[id] as GrahaId | undefined
    const rashi = graha ? signIn(chart.grahas, graha) : undefined
    if (graha && rashi) rows.push({ id, graha, rashi, house: houseFrom(rashi, lagna) })
  }

  const ak = chart.karakas?.AK
  const d9 = chart.vargas?.D9
  const kk = ak ? signIn(d9, ak) : undefined
  if (kk) {
    rows.push({
      id: 'karakamsha',
      rashi: kk,
      house: houseFrom(kk, lagna),
      d9Planets: (d9 ?? []).filter(g => g.rashi === kk && CLASSICAL.includes(g.id)).map(g => g.id),
    })
  }

  const al = chart.arudhas?.AL
  if (al) rows.push({ id: 'AL', rashi: al, house: houseFrom(al, lagna) })
  const ul = chart.arudhas?.A12
  if (ul) rows.push({ id: 'UL', rashi: ul, house: houseFrom(ul, lagna) })
  return rows
}
