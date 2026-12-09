// ─────────────────────────────────────────────────────────────
//  src/lib/seo/learnNakshatra.ts
//  Data for the public /learn/nakshatra pages: one URL slug per
//  star and the deep guide (already free in the Nakshatra lab)
//  plus the naming syllables of each pada.
// ─────────────────────────────────────────────────────────────
import type { AppLocale } from '@/i18n/config'
import { loadNakshatraDeepGuide, type NakshatraDeepGuide } from '@/lib/engine/nakshatraDeepGuide'
import { birthSyllable, type SyllableCell } from '@/lib/engine/nakshatraExtras'
import { NAKSHATRA_NAMES } from '@/types/astrology'

export const LEARN_NAKSHATRA_BASE = '/learn/nakshatra'

/** URL slug per star, index 0 (Ashwini) … 26 (Revati): "Purva Phalguni" → "purva-phalguni". */
export const NAKSHATRA_SLUGS: readonly string[] = NAKSHATRA_NAMES.map((n) =>
  n.toLowerCase().replace(/[^a-z]+/g, '-').replace(/^-|-$/g, ''),
)

export function nakshatraIndexFromSlug(slug: string): number | null {
  const i = NAKSHATRA_SLUGS.indexOf(slug)
  return i >= 0 ? i : null
}

export function learnNakshatraPath(index: number): string {
  return `${LEARN_NAKSHATRA_BASE}/${NAKSHATRA_SLUGS[((index % 27) + 27) % 27]}`
}

export type LearnNakshatra = {
  index: number
  slug: string
  /** English name, for URLs, schema and the English half of the title. */
  nameEn: string
  guide: NakshatraDeepGuide
  /** Naming syllable for padas 1–4. */
  syllables: SyllableCell[]
  prev: { index: number; slug: string }
  next: { index: number; slug: string }
}

export async function loadLearnNakshatra(slug: string, locale: AppLocale): Promise<LearnNakshatra | null> {
  const index = nakshatraIndexFromSlug(slug)
  if (index === null) return null
  const guide = await loadNakshatraDeepGuide(index, locale)
  if (!guide) return null
  const prev = (index + 26) % 27
  const next = (index + 1) % 27
  return {
    index,
    slug,
    nameEn: NAKSHATRA_NAMES[index],
    guide,
    syllables: [1, 2, 3, 4].map((p) => birthSyllable(index, p)),
    prev: { index: prev, slug: NAKSHATRA_SLUGS[prev] },
    next: { index: next, slug: NAKSHATRA_SLUGS[next] },
  }
}

/** All 27 guides in one locale, for the index page. */
export async function loadAllLearnNakshatras(locale: AppLocale): Promise<NakshatraDeepGuide[]> {
  const guides = await Promise.all(NAKSHATRA_SLUGS.map((_, i) => loadNakshatraDeepGuide(i, locale)))
  return guides.filter((g): g is NakshatraDeepGuide => g !== null)
}

/** Every prose string on a star page, for word-count checks. */
export function learnNakshatraText(g: NakshatraDeepGuide): string[] {
  return [
    g.keyword, g.coreEnergy, g.lagnaNotes,
    ...g.theory, ...g.deityNotes, ...g.rulerNotes, ...g.rashiNotes, ...g.symbolNotes,
    ...g.mythology, ...g.animalNotes, ...g.doshaNotes,
    ...g.keySignifications, ...g.coreCharacteristics, ...g.negativeTendencies,
    ...g.spiritualTechniques, ...g.specialNotes,
    ...g.padas.map((p) => p.summary),
    ...Object.values(g.planetEffects),
    ...Object.values(g.planetPadaResults).flat(),
    ...g.lifeProfile.professionGroups.flatMap((pg) => [pg.title, ...pg.items]),
    ...g.lifeProfile.health.issues, ...g.lifeProfile.health.rootCause, ...g.lifeProfile.health.guidance,
  ].filter((s): s is string => typeof s === 'string' && s.length > 0)
}
