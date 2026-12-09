// URL helpers for /learn/nakshatra, kept apart from the guide data so
// client components can link to the pages without loading it.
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
