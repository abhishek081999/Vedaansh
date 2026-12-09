// ─────────────────────────────────────────────────────────────
//  src/lib/seo/learnLagna.ts
//  Data for the public /learn/lagna pages: the ascendant character
//  profiles (already free in the chart workspace) by URL slug.
// ─────────────────────────────────────────────────────────────
import type { AppLocale } from '@/i18n/config'
import {
  getLagnaCharacterMethodNotes,
  getLagnaCharacterNote,
  getLagnaCharacterProfile,
  type LagnaCharacterProfile,
} from '@/lib/engine/lagnaCharacter'
import { SIGN_LORD_BY_RASHI } from '@/lib/engine/lordshipInterpretations'
import type { GrahaId, Rashi } from '@/types/astrology'
import { lagnaRashiFromSlug, lagnaSlug, LAGNA_RASHIS } from './learnLagnaPaths'

export { LEARN_LAGNA_BASE, lagnaRashiFromSlug, lagnaSlug, learnLagnaPath, LAGNA_RASHIS } from './learnLagnaPaths'

export type LearnLagna = {
  rashi: Rashi
  slug: string
  profile: LagnaCharacterProfile
  lord: GrahaId
  methodNotes: string[]
  note: string
  prev: Rashi
  next: Rashi
}

export function loadLearnLagna(slug: string, locale: AppLocale): LearnLagna | null {
  const rashi = lagnaRashiFromSlug(slug)
  if (rashi === null) return null
  const profile = getLagnaCharacterProfile(rashi, locale)
  if (!profile) return null
  return {
    rashi,
    slug: lagnaSlug(rashi),
    profile,
    lord: SIGN_LORD_BY_RASHI[rashi],
    methodNotes: getLagnaCharacterMethodNotes(locale),
    note: getLagnaCharacterNote(locale),
    prev: (rashi === 1 ? 12 : rashi - 1) as Rashi,
    next: (rashi === 12 ? 1 : rashi + 1) as Rashi,
  }
}

export function loadAllLearnLagnas(locale: AppLocale): LagnaCharacterProfile[] {
  return LAGNA_RASHIS.map((r) => getLagnaCharacterProfile(r, locale)).filter(
    (p): p is LagnaCharacterProfile => p !== null,
  )
}

/** Every prose string on an ascendant page, for word-count checks. */
export function learnLagnaText(p: LagnaCharacterProfile): string[] {
  return [
    p.intro,
    ...p.traits.flatMap((t) => [t.title, ...t.points]),
    ...Object.values(p.houses).flatMap((h) => [h.theme, ...h.points]),
    ...p.exceptions,
    ...p.readingNotes,
  ].filter((s) => s.length > 0)
}
