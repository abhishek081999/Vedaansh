import { describe, expect, it } from 'vitest'
import {
  learnNakshatraPath,
  learnNakshatraText,
  loadLearnNakshatra,
  nakshatraIndexFromSlug,
  NAKSHATRA_SLUGS,
} from '@/lib/seo/learnNakshatra'
import { staticPages } from '@/lib/seo/sitemapPages'

/** A page below this is thin content; every star should clear it easily. */
const MIN_WORDS = { en: 800, hi: 700 } as const

const words = (parts: string[]) => parts.join(' ').split(/\s+/).filter(Boolean).length

describe('/learn/nakshatra pages', () => {
  it('has 27 unique, URL-safe slugs that round-trip', () => {
    expect(NAKSHATRA_SLUGS).toHaveLength(27)
    expect(new Set(NAKSHATRA_SLUGS).size).toBe(27)
    NAKSHATRA_SLUGS.forEach((slug, i) => {
      expect(slug).toMatch(/^[a-z]+(-[a-z]+)*$/)
      expect(nakshatraIndexFromSlug(slug)).toBe(i)
    })
    expect(NAKSHATRA_SLUGS[10]).toBe('purva-phalguni')
    expect(nakshatraIndexFromSlug('not-a-star')).toBeNull()
  })

  it.each(['en', 'hi'] as const)('every star has enough %s text to stand as a page', async (locale) => {
    for (const slug of NAKSHATRA_SLUGS) {
      const data = await loadLearnNakshatra(slug, locale)
      expect(data, slug).not.toBeNull()
      const g = data!.guide
      expect(g.padas, slug).toHaveLength(4)
      expect(data!.syllables.every((s) => s.latin && s.devanagari), slug).toBe(true)
      expect(words(learnNakshatraText(g)), `${locale} ${slug}`).toBeGreaterThan(MIN_WORDS[locale])
    }
  })

  it('serves Hindi text on Hindi pages', async () => {
    const data = await loadLearnNakshatra('rohini', 'hi')
    expect(data!.guide.name).toBe('रोहिणी')
    expect(data!.guide.coreEnergy).toMatch(/[ऀ-ॿ]/)
  })

  it('wraps prev/next around the zodiac', async () => {
    const first = await loadLearnNakshatra('ashwini', 'en')
    expect(first!.prev.slug).toBe('revati')
    expect(first!.next.slug).toBe('bharani')
  })

  it('lists the index and all 27 stars in the sitemap', () => {
    const paths = staticPages().map((p) => p.path)
    expect(paths).toContain('/learn/nakshatra')
    NAKSHATRA_SLUGS.forEach((_, i) => expect(paths).toContain(learnNakshatraPath(i)))
  })
})
