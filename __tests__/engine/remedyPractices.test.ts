// Remedy practice catalogue and tracker calendar rules (pure).
import { VASTU_ZONES_8 } from '@/lib/engine/astroVastu'
import { describe, expect, it } from 'vitest'
import {
  describePractice,
  getRemedyPractice,
  practiceTrackerState,
  remedyPracticesFor,
  weeklyTrackerState,
  isVastuPractice,
  isChakraPractice,
  CHAKRA_PRACTICE_IDS,
  chakraPracticesFor,
  VASTU_PRACTICE_ZONES,
  vastuPracticesFor,
} from '@/lib/engine/remedyPractices'
import { REMEDY_GRAHAS } from '@/lib/engine/planetaryRemedies'
import { CHAKRA_ORDER, CHAKRA_STATIC } from '@/lib/engine/sevenChakras'

const tz = 'Asia/Kolkata'
const at = (ymd: string, hh = '10:00') => new Date(`${ymd}T${hh}:00+05:30`)

describe('catalogue', () => {
  it('offers a mantra for every planet and a weekday fast for the seven visible grahas', () => {
    for (const g of REMEDY_GRAHAS) {
      const list = remedyPracticesFor(g)
      expect(list.some((p) => p.kind === 'mantra' && p.mantra && p.count === 108)).toBe(true)
      expect(list.some((p) => p.kind === 'fast')).toBe(g !== 'Ra' && g !== 'Ke')
    }
    expect(getRemedyPractice('Sa.fast')?.weekday).toBe(6)
    expect(getRemedyPractice('Mo.fast')?.defaultLength).toBe(16)
    expect(getRemedyPractice('Ra.fast')).toBeNull()
  })

  it('defaults are always allowed lengths', () => {
    for (const g of REMEDY_GRAHAS) for (const p of remedyPracticesFor(g)) expect(p.lengths).toContain(p.defaultLength)
  })

  it('has Hindi titles and instructions without English', () => {
    for (const g of REMEDY_GRAHAS) {
      for (const p of remedyPracticesFor(g, 'hi')) {
        expect(p.title).not.toMatch(/[A-Za-z]/)
        expect(p.how).not.toMatch(/[A-Za-z]/)
      }
    }
    expect(describePractice(getRemedyPractice('Ju.fast')!, 'en').title).toBe('Thursday fast for Jupiter')
  })
})

describe('weekly tracker', () => {
  // 2026-11-22 is a Sunday; Saturday fasts start on 2026-11-28.
  const started = at('2026-11-22')
  const days = [false, false, false]

  it('waits for the first practice day', () => {
    const s = weeklyTrackerState(days, started, at('2026-11-25'), tz, 6)
    expect(s).toMatchObject({ practiceDay: false, todayIndex: 0, missed: false, canTick: false, nextDate: '2026-11-28' })
  })

  it('lets the practice day be ticked', () => {
    const s = weeklyTrackerState(days, started, at('2026-11-28'), tz, 6)
    expect(s).toMatchObject({ practiceDay: true, todayIndex: 0, canTick: true })
  })

  it('breaks the run when a practice day passes unticked', () => {
    const s = weeklyTrackerState(days, started, at('2026-11-30'), tz, 6)
    expect(s.missed).toBe(true)
    expect(s.nextDate).toBeNull()
  })

  it('moves to the next week once ticked', () => {
    const s = weeklyTrackerState([true, false, false], started, at('2026-12-02'), tz, 6)
    expect(s).toMatchObject({ missed: false, practiceDay: false, todayIndex: 1, nextDate: '2026-12-05' })
    expect(weeklyTrackerState([true, false, false], started, at('2026-12-05'), tz, 6).canTick).toBe(true)
  })

  it('counts a start on the practice weekday as week one', () => {
    const s = weeklyTrackerState(days, at('2026-11-28', '06:00'), at('2026-11-28', '21:00'), tz, 6)
    expect(s).toMatchObject({ practiceDay: true, todayIndex: 0, canTick: true })
  })

  it('is over after the last week', () => {
    const s = weeklyTrackerState([true, true, true], started, at('2026-12-20'), tz, 6)
    expect(s.over).toBe(true)
    expect(s.missed).toBe(false)
  })
})

describe('daily tracker', () => {
  it('follows the Lal Kitab day rules and gives the next date', () => {
    const s = practiceTrackerState({ cadence: 'daily' }, [true, false, false], at('2026-11-22'), at('2026-11-23'), tz)
    expect(s).toMatchObject({ todayIndex: 1, practiceDay: true, canTick: true, nextDate: '2026-11-23' })
    expect(practiceTrackerState({ cadence: 'daily' }, [false, false], at('2026-11-22'), at('2026-11-23'), tz).missed).toBe(true)
  })
})

describe('Vastu zone practices', () => {
  it('has one daily practice per zone that the API can resolve', () => {
    for (const z of VASTU_PRACTICE_ZONES) {
      const d = getRemedyPractice(`vastu.${z}`)
      expect(d).toMatchObject({ kind: 'vastu', cadence: 'daily', zone: z, count: 11, defaultLength: 21 })
      expect(d!.lengths).toContain(d!.defaultLength)
      expect(d!.id.length).toBeLessThanOrEqual(32)
    }
  })

  it('rulers match the Astro-Vastu zones', () => {
    for (const z of VASTU_ZONES_8) expect(getRemedyPractice(`vastu.${z.id}`)?.graha).toBe(z.ruling)
  })

  it('keeps zone order and describes in both languages', () => {
    const en = vastuPracticesFor(['SW', 'N'])
    expect(en.map(p => p.zone)).toEqual(['SW', 'N'])
    expect(en[0].title).toBe('South-West zone practice (Rahu)')
    const hi = vastuPracticesFor(['SE'], 'hi')[0]
    expect(hi.title).toContain('दक्षिण-पूर्व')
    expect(hi.how).not.toMatch(/[A-Za-z]{3,}/)
  })

  it('is not mixed into the planet lists', () => {
    for (const g of REMEDY_GRAHAS) expect(remedyPracticesFor(g).some(p => p.kind === 'vastu')).toBe(false)
    expect(isVastuPractice('vastu.NE')).toBe(true)
    expect(isVastuPractice('Ju.mantra')).toBe(false)
  })
})

describe('chakra practices', () => {
  it('has one daily 21/43-day practice per chakra that the API can resolve', () => {
    expect([...CHAKRA_PRACTICE_IDS]).toEqual([...CHAKRA_ORDER])
    for (const c of CHAKRA_PRACTICE_IDS) {
      const d = getRemedyPractice(`chakra.${c}`)
      expect(d).toMatchObject({ kind: 'chakra', cadence: 'daily', chakra: c, defaultLength: 21, lengths: [21, 43] })
      expect(d!.id.length).toBeLessThanOrEqual(32)
      expect(CHAKRA_STATIC[c].rulers).toContain(d!.graha)
    }
  })

  it('chants the bija 108 times; Sahasrara is 11 minutes of silence', () => {
    expect(getRemedyPractice('chakra.muladhara')).toMatchObject({ mantra: 'लं', count: 108 })
    const crown = getRemedyPractice('chakra.sahasrara')!
    expect(crown.mantra).toBeUndefined()
    expect(crown.count).toBe(11)
    expect(describePractice(crown, 'en').title).toBe('Sahasrara silent sitting')
  })

  it('keeps order, describes in both languages, and stays out of other lists', () => {
    expect(chakraPracticesFor(['anahata', 'muladhara']).map(p => p.chakra)).toEqual(['anahata', 'muladhara'])
    for (const p of chakraPracticesFor(CHAKRA_PRACTICE_IDS, 'hi')) {
      expect(p.title).not.toMatch(/[A-Za-z]/)
      expect(p.how).not.toMatch(/[A-Za-z]/)
    }
    for (const g of REMEDY_GRAHAS) expect(remedyPracticesFor(g).some(p => p.kind === 'chakra')).toBe(false)
    expect(isChakraPractice('chakra.ajna')).toBe(true)
    expect(isChakraPractice('vastu.NE')).toBe(false)
    expect(isVastuPractice('chakra.ajna')).toBe(false)
  })
})
