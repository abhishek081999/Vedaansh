import { describe, expect, it } from 'vitest'
import {
  LAGNA_RASHIS,
  lagnaRashiFromSlug,
  lagnaSlug,
  learnLagnaPath,
  learnLagnaText,
  loadLearnLagna,
} from '@/lib/seo/learnLagna'
import { staticPages } from '@/lib/seo/sitemapPages'
import { RASHI_SLUGS } from '@/lib/engine/dailyRashiHoroscope'

/** A page below this is thin content; every sign should clear it easily. */
const MIN_WORDS = { en: 800, hi: 800 } as const

const words = (parts: string[]) => parts.join(' ').split(/\s+/).filter(Boolean).length

describe('/learn/lagna pages', () => {
  it('uses the same 12 slugs as /horoscope/[sign] and round-trips them', () => {
    expect(LAGNA_RASHIS).toHaveLength(12)
    for (const r of LAGNA_RASHIS) {
      expect(lagnaSlug(r)).toBe(RASHI_SLUGS[r])
      expect(lagnaRashiFromSlug(lagnaSlug(r))).toBe(r)
    }
    expect(lagnaRashiFromSlug('ophiuchus')).toBeNull()
  })

  it.each(['en', 'hi'] as const)('every ascendant has enough %s text to stand as a page', (locale) => {
    for (const r of LAGNA_RASHIS) {
      const data = loadLearnLagna(lagnaSlug(r), locale)
      expect(data, lagnaSlug(r)).not.toBeNull()
      expect(Object.keys(data!.profile.houses)).toHaveLength(12)
      expect(words(learnLagnaText(data!.profile)), `${locale} ${lagnaSlug(r)}`).toBeGreaterThan(MIN_WORDS[locale])
    }
  })

  it('serves Hindi text on Hindi pages', () => {
    const data = loadLearnLagna('aries', 'hi')!
    expect(data.profile.intro).toMatch(/[ऀ-ॿ]/)
    expect(data.profile.houses[7].signName).toBe('तुला')
  })

  it('gives the lagna lord and wraps prev/next', () => {
    const aries = loadLearnLagna('aries', 'en')!
    expect(aries.lord).toBe('Ma')
    expect(aries.prev).toBe(12)
    expect(aries.next).toBe(2)
  })

  it('lists the index and all 12 ascendants in the sitemap', () => {
    const paths = staticPages().map((p) => p.path)
    expect(paths).toContain('/learn/lagna')
    LAGNA_RASHIS.forEach((r) => expect(paths).toContain(learnLagnaPath(r)))
  })
})
