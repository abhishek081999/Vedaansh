// URL helpers for /learn/lagna, kept apart from the profile data so
// client components can link to the pages without loading it.
import { RASHI_NAMES, type Rashi } from '@/types/astrology'

export const LEARN_LAGNA_BASE = '/learn/lagna'

/** Rising signs in order, 1 = Aries … 12 = Pisces. */
export const LAGNA_RASHIS: Rashi[] = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]

/** URL slug per sign: 1 → "aries". Same slugs as /horoscope/[sign]. */
export function lagnaSlug(rashi: Rashi): string {
  return RASHI_NAMES[rashi].toLowerCase()
}

export function lagnaRashiFromSlug(slug: string): Rashi | null {
  return LAGNA_RASHIS.find((r) => lagnaSlug(r) === slug) ?? null
}

export function learnLagnaPath(rashi: Rashi): string {
  return `${LEARN_LAGNA_BASE}/${lagnaSlug(rashi)}`
}
