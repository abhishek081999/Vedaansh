// ─────────────────────────────────────────────────────────────
//  src/lib/seo/learnPlanet.ts
//  Data for the public /learn/planet pages: one page per graha, built
//  only from text that is already free in the chart workspace's House
//  and Rashi guides (planet in each house and sign, with the BPHS /
//  Phaladeepika / Saravali notes). The Gold planet-panel readings
//  (scripts/readingBoundary.mjs) are deliberately not used here.
// ─────────────────────────────────────────────────────────────
import type { AppLocale } from '@/i18n/config'
import {
  classicalNotesInLang,
  classicalSourceLabel,
  getPlanetInHouseClassical,
  getPlanetInSignClassical,
  getSpecialAspectOverview,
} from '@/lib/engine/classicalInterpretations'
import { GRAHA_ASPECTS } from '@/lib/engine/aspects'
import { DEBILITATION_SIGN, EXALTATION_SIGN, MOOLATRIKONA_SIGN, OWN_SIGNS } from '@/lib/engine/dignity'
import { D3_DIGBALA_HOUSE } from '@/lib/engine/drekkanaAnalysis'
import { getPlanetInHouse, type ClassicalGrahaId } from '@/lib/engine/houseInterpretations'
import { SPECIAL_ASPECT_OVERVIEW_HI } from '@/lib/engine/locale/planetCard.hi'
import { getPlanetInSignInLang } from '@/lib/engine/rashiGuideLang'
import { NAKSHATRA_LORDS, type Rashi } from '@/types/astrology'
import { LEARN_PLANETS, planetFromSlug, planetSlug } from './learnPlanetPaths'

export { houseAnchor, LEARN_PLANET_BASE, LEARN_PLANETS, learnPlanetPath, planetFromSlug, planetSlug, signAnchor } from './learnPlanetPaths'

export type LearnNote = { source: string; text: string }
export type LearnPlacement = { text: string | null; notes: LearnNote[] }

export type LearnPlanet = {
  id: ClassicalGrahaId
  slug: string
  /** Index 0 = 1st house / Aries. */
  houses: LearnPlacement[]
  signs: LearnPlacement[]
  exalted: Rashi
  debilitated: Rashi
  own: Rashi[]
  moolatrikona: Rashi | null
  /** Houses counted from the planet that it aspects (always includes 7 for the seven visible grahas). */
  aspects: number[]
  aspectNote: string | null
  /** House of directional strength (BPHS dig bala); null for Rahu and Ketu. */
  digBala: number | null
  /** Nakshatra indices (0–26) this planet rules in Vimshottari. */
  nakshatras: number[]
  prev: ClassicalGrahaId
  next: ClassicalGrahaId
}

const TWELVE = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] as const

function notes(list: ReturnType<typeof getPlanetInHouseClassical>, locale: AppLocale): LearnNote[] {
  return classicalNotesInLang(list, locale).map((n) => ({ source: classicalSourceLabel(n.source, locale), text: n.text }))
}

export function loadLearnPlanet(slug: string, locale: AppLocale): LearnPlanet | null {
  const id = planetFromSlug(slug)
  if (!id) return null
  const i = LEARN_PLANETS.indexOf(id)
  const shadow = id === 'Ra' || id === 'Ke'
  const overview = getSpecialAspectOverview(id)[0]?.text ?? null
  return {
    id,
    slug: planetSlug(id),
    houses: TWELVE.map((h) => ({
      text: getPlanetInHouse(id, h, 'full', locale),
      notes: notes(getPlanetInHouseClassical(id, h), locale),
    })),
    signs: TWELVE.map((r) => ({
      text: getPlanetInSignInLang(id, r, 'full', locale),
      notes: notes(getPlanetInSignClassical(id, r), locale),
    })),
    exalted: EXALTATION_SIGN[id],
    debilitated: DEBILITATION_SIGN[id],
    own: OWN_SIGNS[id] ?? [],
    moolatrikona: MOOLATRIKONA_SIGN[id] ?? null,
    aspects: GRAHA_ASPECTS[id],
    aspectNote: overview && locale === 'hi' ? SPECIAL_ASPECT_OVERVIEW_HI[id] ?? overview : overview,
    digBala: shadow ? null : D3_DIGBALA_HOUSE[id] ?? null,
    nakshatras: NAKSHATRA_LORDS.flatMap((lord, n) => (lord === id ? [n] : [])),
    prev: LEARN_PLANETS[(i + LEARN_PLANETS.length - 1) % LEARN_PLANETS.length],
    next: LEARN_PLANETS[(i + 1) % LEARN_PLANETS.length],
  }
}

/** Every sentence the page prints from the engine; used for the thin-content test. */
export function learnPlanetText(p: LearnPlanet): string[] {
  const parts = (list: LearnPlacement[]) => list.flatMap((x) => [x.text ?? '', ...x.notes.map((n) => n.text)])
  return [...parts(p.houses), ...parts(p.signs), p.aspectNote ?? '']
}
