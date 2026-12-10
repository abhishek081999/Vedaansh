// ─────────────────────────────────────────────────────────────
//  src/lib/engine/muhurtaM1/advancedTables.ts
//  Muhurta M1 — Chapters 14–15 data: karyesha houses by purpose /
//  activity, SAV strength bands, opening Vimshottari from Moon.
//  Pure.
// ─────────────────────────────────────────────────────────────

import type { GrahaId } from '@/types/astrology'
import { NAKSHATRA_LORDS } from '@/types/astrology'
import { DASHA_SEQUENCE, VIMSHOTTARI_YEARS } from '@/lib/engine/dasha/vimshottari'
import type { ActivityId } from './activityTables'
import type { M1Purpose } from './tables'

/** Houses the activity “belongs” to (karyesha), for Ch 14 SAV / Tajik / dasha. */
export function karyeshaHouses(opts: {
  activity?: ActivityId | null
  purposes?: readonly M1Purpose[]
}): readonly number[] {
  const id = opts.activity
  if (id) {
    if (id === 'coronation' || id === 'meetKing' || id === 'meetAuthority' || id === 'applyJob' || id === 'govService') return [10]
    if (id === 'minting' || id === 'shop' || id === 'selling' || id === 'commerce' || id === 'journeyTrade') return [2, 10, 11]
    if (id.startsWith('edu') || id === 'adoptChild') return [5]
    if (id === 'grihaPravesha' || id === 'grihaPraveshaOld' || id === 'construction' || id === 'foundation'
      || id === 'khataDigging' || id === 'digWell' || id === 'land') return [4]
    if (id === 'journey' || id === 'journeyLong' || id === 'journeySea' || id === 'journeyForeign'
      || id === 'pilgrimage' || id === 'prasthana' || id === 'lawsuit' || id === 'armyCamp' || id === 'armyPlan') return [3, 9]
    if (id === 'puttalaDaha' || id === 'diseaseOnset' || id === 'takeMedicine' || id === 'rogaMuktaSnana') return [6, 8]
    if (id === 'shantiKarma' || id === 'agnihotra' || id === 'treaty') return [9]
    if (id === 'wearClothes' || id === 'kavacha' || id === 'divideProperty' || id === 'correspondence') return [2, 11]
    if (id === 'punishEnemy' || id === 'missiles') return [6]
    if (id === 'servant') return [6, 10]
  }
  const p = opts.purposes ?? []
  if (p.includes('marriage')) return [7]
  if (p.includes('house') || p.includes('digging') || p.includes('agriculture')) return [4]
  if (p.includes('education')) return [5]
  if (p.includes('service')) return [10]
  if (p.includes('journey') || p.includes('pilgrimage')) return [3, 9]
  if (p.includes('religious') || p.includes('vows') || p.includes('deeksha')) return [9]
  if (p.includes('lastRites')) return [8]
  return [10]
}

/** Business-style SAV: also want 11th stronger than 10th. */
export function wantsEleventhOverTenth(activity?: ActivityId | null): boolean {
  return !!activity && ['minting', 'shop', 'selling', 'commerce', 'journeyTrade'].includes(activity)
}

/** SAV points for a house: weak / medium / strong (book examples ~24 / 25 / 30+). */
export function savBand(points: number): 'weak' | 'medium' | 'strong' {
  if (points >= 30) return 'strong'
  if (points >= 25) return 'medium'
  return 'weak'
}

/** Opening MD / AD from muhurta Moon (ignore duration; Ch 14). */
export function openingDashaLords(moonLon: number): { maha: GrahaId; antara: GrahaId } {
  const NAK = 360 / 27
  const lon = ((moonLon % 360) + 360) % 360
  const nak = Math.floor(lon / NAK) % 27
  const maha = NAKSHATRA_LORDS[nak] as GrahaId
  const frac = (lon % NAK) / NAK
  const mahaYears = VIMSHOTTARI_YEARS[maha] ?? 10
  const elapsed = frac * mahaYears
  const start = DASHA_SEQUENCE.indexOf(maha as (typeof DASHA_SEQUENCE)[number])
  let t = 0
  for (let i = 0; i < 9; i++) {
    const lord = DASHA_SEQUENCE[(start + i) % 9] as GrahaId
    const dur = mahaYears * ((VIMSHOTTARI_YEARS[lord] ?? 10) / 120)
    if (elapsed < t + dur) return { maha, antara: lord }
    t += dur
  }
  return { maha, antara: maha }
}

/** Houses counted favourable for an opening dasha lord's placement. */
export const OPENING_DASHA_GOOD_HOUSES: readonly number[] = [1, 2, 3, 4, 5, 7, 9, 10, 11]
export const OPENING_DASHA_BAD_HOUSES: readonly number[] = [6, 8, 12]

/** Approximate mean speeds (°/day) for Tajik applying/separating. */
export const TAJIK_MEAN_SPEED: Record<string, number> = {
  Su: 1, Mo: 13.2, Ma: 0.5, Me: 1.2, Ju: 0.08, Ve: 1.1, Sa: 0.03,
}
