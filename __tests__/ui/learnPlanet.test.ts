import { describe, expect, it } from 'vitest'
import { LEARN_PLANETS, learnPlanetPath, learnPlanetText, loadLearnPlanet, planetFromSlug, planetSlug } from '@/lib/seo/learnPlanet'
import { staticPages } from '@/lib/seo/sitemapPages'

/** A page below this is thin content; every planet should clear it. */
const MIN_WORDS = { en: 550, hi: 650 } as const

const words = (parts: string[]) => parts.join(' ').split(/\s+/).filter(Boolean).length

describe('/learn/planet pages', () => {
  it('has 9 slugs that round-trip', () => {
    expect(LEARN_PLANETS).toHaveLength(9)
    for (const g of LEARN_PLANETS) expect(planetFromSlug(planetSlug(g))).toBe(g)
    expect(planetSlug('Sa')).toBe('saturn')
    expect(planetFromSlug('pluto')).toBeNull()
  })

  it.each(['en', 'hi'] as const)('every planet has text for all 12 houses and enough %s words', (locale) => {
    for (const g of LEARN_PLANETS) {
      const data = loadLearnPlanet(planetSlug(g), locale)!
      expect(data.houses).toHaveLength(12)
      expect(data.signs).toHaveLength(12)
      data.houses.forEach((h, i) => expect(h.text, `${g} house ${i + 1}`).toBeTruthy())
      expect(words(learnPlanetText(data)), `${locale} ${g}`).toBeGreaterThan(MIN_WORDS[locale])
    }
  })

  it('serves Hindi text on Hindi pages', () => {
    const data = loadLearnPlanet('saturn', 'hi')!
    expect(data.houses[6].text).toMatch(/[ऀ-ॿ]/)
    expect(data.signs[6].notes[0].text).toMatch(/[ऀ-ॿ]/)
  })

  it('gives classical dignities, aspects and nakshatras', () => {
    const sa = loadLearnPlanet('saturn', 'en')!
    expect([sa.exalted, sa.debilitated, sa.own, sa.digBala]).toEqual([7, 1, [10, 11], 7])
    expect(sa.aspects).toEqual([3, 7, 10])
    expect(sa.nakshatras).toEqual([7, 16, 25])
    const ra = loadLearnPlanet('rahu', 'en')!
    expect(ra.digBala).toBeNull()
    expect(ra.own).toEqual([])
    expect(ra.next).toBe('Ke')
    expect(loadLearnPlanet('ketu', 'en')!.next).toBe('Su')
  })

  it('lists the index and all 9 planets in the sitemap', () => {
    const paths = staticPages().map((p) => p.path)
    expect(paths).toContain('/learn/planet')
    expect(paths).toContain('/learn')
    LEARN_PLANETS.forEach((g) => expect(paths).toContain(learnPlanetPath(g)))
  })
})
