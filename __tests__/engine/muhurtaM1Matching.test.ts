// __tests__/engine/muhurtaM1Matching.test.ts — Muhurta M1 Chapter 6: matching for marriage
import { describe, it, expect } from 'vitest'
import { matchCharts, maitriPoints, vashyaGroup, NAK_NADI, NAK_GANA, NAK_YONI, YONI_POINTS } from '@/lib/engine/muhurtaM1'

const NAK = 360 / 27
/** Moon in nakshatra n, pada p. */
const at = (n: number, p = 2) => ({ moonLon: n * NAK + (p - 0.5) * NAK / 4 })
const koota = (m: ReturnType<typeof matchCharts>, k: string) => m.kootas.find(r => r.koota === k)!

describe('Chapter 6: koota matching', () => {
  it('has 27 stars in each table and a 14 × 14 yoni table', () => {
    expect(NAK_NADI).toHaveLength(27)
    expect(NAK_GANA).toHaveLength(27)
    expect(NAK_YONI).toHaveLength(27)
    expect(YONI_POINTS.every(r => r.length === 14)).toBe(true)
  })

  it('graha maitri follows the chapter\'s examples', () => {
    expect(maitriPoints('Me', 'Sa')).toBe(4) // one friendly, other neutral
    expect(maitriPoints('Ju', 'Sa')).toBe(3) // both neutral
    expect(maitriPoints('Mo', 'Me')).toBe(1) // one friendly, other hostile
    expect(maitriPoints('Mo', 'Ve')).toBe(0.5)
    expect(maitriPoints('Su', 'Ve')).toBe(0)
    expect(maitriPoints('Ma', 'Ma')).toBe(5)
  })

  it('vashya groups split Sagittarius and Capricorn at 15°', () => {
    expect(vashyaGroup(245)).toBe('human')
    expect(vashyaGroup(255)).toBe('quadruped')
    expect(vashyaGroup(275)).toBe('quadruped')
    expect(vashyaGroup(290)).toBe('water')
  })

  it('Nadi: Bharani and Chitra share Madhya nadi', () => {
    const m = matchCharts(at(1), at(13))
    expect(m.nadi.same).toBe(true)
    expect(koota(m, 'nadi').points).toBe(0)
  })

  it('Nadi exceptions: same rashi, other star; same star, other rashi; other pada', () => {
    // Gemini: Ardra and Punarvasu pada 1 (both Aadi).
    expect(matchCharts(at(5), at(6, 1)).nadi.exception).toBe('sameRashi')
    // Krittika pada 1 (Aries) and pada 2 (Taurus).
    expect(matchCharts(at(2, 1), at(2, 2)).nadi.exception).toBe('sameNakshatra')
    // Rohini pada 1 and 3 (both Taurus).
    expect(matchCharts(at(3, 1), at(3, 3)).nadi.exception).toBe('differentPada')
  })

  it('warns when the groom\'s star comes right after the bride\'s', () => {
    expect(matchCharts(at(6, 4), at(7)).adjacentStar).toBe(true)
    expect(matchCharts(at(7), at(6, 4)).adjacentStar).toBe(false)
  })

  it('Bhakoota notes: 2/12, 6/8 and 4/10', () => {
    // Bride Taurus 2nd from groom Aries: malefic (lords are not friends both ways).
    expect(matchCharts(at(4, 1), at(1)).bhakoota).toMatchObject({ relation: '2/12', dushta: true, note: 'bride2nd' })
    // Bride Aries 12th from groom Taurus: not malefic.
    expect(matchCharts(at(1), at(4, 1)).bhakoota).toMatchObject({ relation: '2/12', dushta: false, note: 'bride12th' })
    // Aries–Scorpio 6/8: same lord, harm removed.
    expect(matchCharts(at(1), at(16, 4)).bhakoota).toMatchObject({ relation: '6/8', dushta: false })
    // Taurus–Leo 4/10: lords are enemies.
    expect(matchCharts(at(4, 1), at(9)).bhakoota).toMatchObject({ relation: '4/10', dushta: true })
  })

  it('gana: groom Deva and bride Nara get 6; bride Deva and groom Nara 5', () => {
    expect(koota(matchCharts(at(1), at(0)), 'gana').points).toBe(6)
    expect(koota(matchCharts(at(0), at(1)), 'gana').points).toBe(5)
  })

  it('totals up to 36 and passes at 18', () => {
    const m = matchCharts(at(3, 1), at(3, 3))
    expect(m.max).toBe(36)
    expect(m.total).toBe(m.kootas.reduce((s, r) => s + r.points, 0))
    expect(m.pass).toBe(m.total >= 18)
  })

  it('varga and Stri-doora', () => {
    expect(matchCharts({ ...at(0), varga: 'mooshaka' }, { ...at(20), varga: 'vidaala' }).varga?.result).toBe('hostile')
    expect(matchCharts({ ...at(0), varga: 'simha' }, { ...at(20), varga: 'simha' }).varga?.result).toBe('same')
    expect(matchCharts(at(0), at(5)).striDoora.grade).toBe('bad')
    expect(matchCharts(at(0), at(22)).striDoora.grade).toBe('good')
  })
})
