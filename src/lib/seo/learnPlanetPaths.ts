// URL helpers for /learn/planet, kept apart from the reading text so
// client components can link to the pages without loading it.
import { GRAHA_NAMES } from '@/types/astrology'
import type { ClassicalGrahaId } from '@/lib/engine/houseInterpretations'

export const LEARN_PLANET_BASE = '/learn/planet'

export const LEARN_PLANETS: ClassicalGrahaId[] = ['Su', 'Mo', 'Ma', 'Me', 'Ju', 'Ve', 'Sa', 'Ra', 'Ke']

/** "Sa" → "saturn". */
export function planetSlug(id: ClassicalGrahaId): string {
  return GRAHA_NAMES[id].toLowerCase()
}

export function planetFromSlug(slug: string): ClassicalGrahaId | null {
  return LEARN_PLANETS.find((g) => planetSlug(g) === slug) ?? null
}

export function learnPlanetPath(id: ClassicalGrahaId): string {
  return `${LEARN_PLANET_BASE}/${planetSlug(id)}`
}

/** In-page anchors, so a search for "Saturn in 7th house" can land on that section. */
export const houseAnchor = (house: number) => `house-${house}`
export const signAnchor = (signSlug: string) => `sign-${signSlug}`
