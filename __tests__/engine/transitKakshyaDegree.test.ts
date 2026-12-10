// Kakshya timing in the Forecast and exact-degree passes on the Aspects tab.

import { describe, expect, it } from 'vitest'
import { KAKSHYA_LORDS } from '@/lib/engine/ashtakavargaKakshya'
import { SWISSEPH_IDS, dateToJD, getPlanetPosition } from '@/lib/engine/ephemeris'
import { buildTransitForecast, murtiOf } from '@/lib/engine/transitForecast'
import { buildDegreeContacts, sensitivePoints } from '@/lib/engine/transitDegreePasses'
import type { Rashi } from '@/types/astrology'

const asOf = new Date('2026-01-01T12:00:00Z')
const table = (v: 0 | 1) => Object.fromEntries(KAKSHYA_LORDS.map(l => [l, Array(12).fill(v)]))

describe('kakshya timing', () => {
  const natal = { ascRashi: 1 as Rashi, moonRashi: 4 as Rashi }

  it('is empty without prastara', () => {
    const r = buildTransitForecast({ natal, asOf, months: 6 })
    expect(r.kakshya).toEqual([])
    expect(r.kakshyaNotes).toEqual([])
  })

  it('walks Jupiter and Saturn through 3°45′ parts with the right lords', () => {
    const r = buildTransitForecast({ natal: { ...natal, kakshya: { Ju: table(1), Sa: table(0) } }, asOf, months: 12 })
    const ju = r.kakshya.filter(s => s.planet === 'Ju')
    const sa = r.kakshya.filter(s => s.planet === 'Sa')
    expect(ju.length).toBeGreaterThan(1)
    expect(sa.length).toBeGreaterThan(1)
    for (const s of r.kakshya) {
      expect(s.lord).toBe(KAKSHYA_LORDS[s.kakshyaIndex])
      expect(s.toDeg - s.fromDeg).toBeCloseTo(3.75)
      expect(s.startIso <= s.endIso).toBe(true)
    }
    expect(ju.every(s => s.hasBindu)).toBe(true)
    expect(sa.every(s => !s.hasBindu)).toBe(true)
    expect(r.kakshyaNotes.find(n => n.startsWith('Jupiter'))).toMatch(/results can show now/)
    expect(r.kakshyaNotes.find(n => n.startsWith('Saturn'))).toMatch(/results wait/)
  })
})

describe('exact-degree passes', () => {
  /** Midpoint of Saturn's first retrograde arc after `from` — crossed three times. */
  function saturnLoopMidpoint(from: Date): number {
    const jd0 = dateToJD(from)
    let rx: number | null = null
    let prevRetro = getPlanetPosition(jd0, SWISSEPH_IDS.Sa, true).speed < 0
    for (let d = 1; d < 500; d += 1) {
      const pos = getPlanetPosition(jd0 + d, SWISSEPH_IDS.Sa, true)
      const retro = pos.speed < 0
      if (!prevRetro && retro) rx = pos.longitude
      if (prevRetro && !retro && rx != null) {
        const span = ((rx - pos.longitude) + 360) % 360
        return (pos.longitude + span / 2) % 360
      }
      prevRetro = retro
    }
    throw new Error('no Saturn loop found')
  }

  it('dates first contact, retrograde revisit and final pass of a Saturn loop', () => {
    const mid = saturnLoopMidpoint(asOf)
    const contacts = buildDegreeContacts({ natalLongitudes: { Mo: mid }, asOf, months: 24 })
    const sa = contacts.find(c => c.transitLord === 'Sa' && c.targetId === 'Mo' && c.relation === 'conjunction')
    expect(sa).toBeDefined()
    expect(sa!.passes.map(p => p.stage)).toEqual(['first', 'revisit', 'final'])
    expect(sa!.passes.map(p => p.motion)).toEqual(['direct', 'retrograde', 'direct'])
    expect(sa!.orbStartIso <= sa!.passes[0].dateIso).toBe(true)
    expect(sa!.passes[2].dateIso <= sa!.orbEndIso).toBe(true)
    expect(sa!.summary).toMatch(/3 times/)
  })

  it('gives the nodes conjunctions only and Saturn its 3rd / 7th / 10th aspects', () => {
    const contacts = buildDegreeContacts({
      natalLongitudes: { Lg: 15, Su: 130, Mo: 100, Ma: 280, Me: 140, Ju: 250, Ve: 170, Sa: 310, Ra: 40, Ke: 220 },
      asOf, months: 36,
    })
    expect(contacts.length).toBeGreaterThan(0)
    for (const c of contacts) {
      if (c.transitLord === 'Ra' || c.transitLord === 'Ke') expect(c.relation).toBe('conjunction')
      if (c.transitLord === 'Sa' && c.relation === 'aspect') expect([3, 7, 10]).toContain(c.aspectHouse)
      if (c.transitLord === 'Ju' && c.relation === 'aspect') expect([5, 7, 9]).toContain(c.aspectHouse)
    }
  })
})

describe('when results come in the sign', () => {
  it('marks Jupiter middle, Saturn / nodes end, Mars start, with dates inside the stay', () => {
    const r = buildTransitForecast({ natal: { ascRashi: 1 as Rashi, moonRashi: 4 as Rashi }, asOf, months: 24 })
    const expected = { Ju: 'middle', Sa: 'end', Ra: 'end', Ke: 'end', Ma: 'start' } as const
    for (const tr of r.tracks) {
      expect(tr.resultPhase).toBe(expected[tr.planet as keyof typeof expected])
      expect(tr.phaseNote).toMatch(/^Traditionally /)
      if (tr.peakStartIso) {
        expect(tr.peakStartIso >= tr.startIso && tr.peakEndIso! <= tr.endIso).toBe(true)
      }
    }
    // A full Mars stay inside the horizon always has its opening third dated.
    const fullMars = r.tracks.filter(tr => tr.planet === 'Ma' && tr.startIso > r.asOfIso && tr.endIso < r.endIso)
    expect(fullMars.length).toBeGreaterThan(0)
    // The stay starts on the ingress day; the daily noon walk may first see it a day later.
    const DAY = 86_400_000
    // A retrograde re-entry from the far end never reaches 0–10°, so only direct stays have it.
    const dated = fullMars.filter(tr => tr.peakStartIso)
    expect(dated.length).toBeGreaterThan(0)
    for (const tr of dated) {
      expect(Date.parse(tr.peakStartIso!) - Date.parse(tr.startIso)).toBeLessThanOrEqual(DAY)
    }
    const ingress = r.events.find(e => e.kind === 'ingress' && e.planet === 'Ju')
    if (ingress) expect(ingress.detail).toMatch(/in the middle of its stay/)
  })
})

describe('good days (Chandrabala + Tarabala)', () => {
  const natal = { ascRashi: 1 as Rashi, moonRashi: 4 as Rashi, moonNakshatra: 7 }

  it('rates 30 days and follows the classical rules', () => {
    const r = buildTransitForecast({ natal, asOf, months: 6 })
    expect(r.days).toHaveLength(30)
    for (const d of r.days) {
      expect(d.chandraGood).toBe([1, 3, 6, 7, 10, 11].includes(d.chandraHouse))
      expect(d.taraNumber).toBeGreaterThanOrEqual(1)
      if (d.verdict === 'good') {
        expect(d.chandraGood).toBe(true)
        expect(d.taraQuality).toBe('auspicious')
      }
      if (d.taraQuality === 'inauspicious' && !d.chandraGood) expect(d.verdict).toBe('avoid')
    }
    expect(r.daysSummary).toMatch(/next 30/)
  })

  it('falls back to Chandrabala alone without the birth star', () => {
    const r = buildTransitForecast({ natal: { ascRashi: 1 as Rashi, moonRashi: 4 as Rashi }, asOf, months: 6 })
    for (const d of r.days) {
      expect(d.taraNumber).toBeUndefined()
      expect(d.verdict).toBe(d.chandraGood ? 'good' : [4, 8, 12].includes(d.chandraHouse) ? 'avoid' : 'mixed')
    }
  })

  it('writes the day notes in Hindi', () => {
    const r = buildTransitForecast({ natal, asOf, months: 6, lang: 'hi' })
    expect(r.days[0].note).toMatch(/चंद्र .* में/)
    expect(r.daysSummary).not.toMatch(/[A-Za-z]{4,}/)
  })
})

describe('sensitive points', () => {
  it('derives Bhrigu Bindu, 22nd Drekkana, 64th Navamsha, Yogi and Avayogi from natal degrees', () => {
    const p = sensitivePoints({ Lg: 15, Su: 100, Mo: 200, Ra: 40 })
    expect(p.BB).toBeCloseTo(120) // midpoint from Rahu 40° to Moon 200°
    expect(p.Kh).toBeCloseTo(225) // Lagna + 210°
    expect(p.N64).toBeCloseTo(50) // Moon + 63 navamshas of 3°20′ (210°), wrapped
    expect(p.Yo).toBeCloseTo((100 + 200 + 93 + 1 / 3) % 360)
    expect(p.Av).toBeCloseTo((p.Yo! + 186 + 2 / 3) % 360)
  })

  it('reads slow grahas crossing them as conjunctions only, with their own text', () => {
    const contacts = buildDegreeContacts({ natalLongitudes: { Lg: 15, Su: 100, Mo: 200, Ra: 40 }, asOf, months: 36 })
    const hits = contacts.filter(c => c.sensitive)
    expect(hits.length).toBeGreaterThan(0)
    for (const c of hits) {
      expect(c.relation).toBe('conjunction')
      expect(c.summary).not.toMatch(/natal (Bhrigu|22nd|64th|Yogi|Avayogi)/)
      expect(c.summary).toMatch(/Bhrigu Bindu|22nd Drekkana|64th Navamsha|Yogi point|Avayogi point/)
    }
  })

  it('leaves the 64th Navamsha out without the Moon degree', () => {
    expect(sensitivePoints({ Lg: 15 }).N64).toBeUndefined()
  })

  it('dates Saturn over the 64th Navamsha from the Moon, in English and Hindi', () => {
    // Moon at 135° puts the 64th Navamsha at 345° (15° Pisces): Saturn crosses it in 2026,
    // backs over it retrograde, and makes the final pass in 2027.
    const when = new Date('2026-12-10T12:00:00Z')
    const en = buildDegreeContacts({ natalLongitudes: { Mo: 135 }, asOf: when, months: 24 })
    const hit = en.find(c => c.targetId === 'N64' && c.transitLord === 'Sa')!
    expect(hit.sensitive).toBe(true)
    expect(hit.relation).toBe('conjunction')
    expect(hit.natalPosition).toMatch(/15°00′ Pisces/)
    expect(hit.passes.length).toBeGreaterThan(0)
    expect(hit.passes.at(-1)!.dateIso.slice(0, 4)).toBe('2027')
    expect(hit.summary).toContain('64th Navamsha')
    const hi = buildDegreeContacts({ natalLongitudes: { Mo: 135 }, asOf: when, months: 24, lang: 'hi' })
    expect(hi.find(c => c.targetId === 'N64' && c.transitLord === 'Sa')!.summary).toContain('64वें नवांश')
  })
})

describe('Murti Nirnaya by the Moon', () => {
  it('maps the Moon house to the four metals', () => {
    expect([1, 6, 11].map(murtiOf)).toEqual(['gold', 'gold', 'gold'])
    expect([2, 5, 9].map(murtiOf)).toEqual(['silver', 'silver', 'silver'])
    expect([3, 7, 10].map(murtiOf)).toEqual(['copper', 'copper', 'copper'])
    expect([4, 8, 12].map(murtiOf)).toEqual(['iron', 'iron', 'iron'])
  })

  it('tags every sign change with a murti', () => {
    const r = buildTransitForecast({ natal: { ascRashi: 1 as Rashi, moonRashi: 4 as Rashi }, asOf, months: 24 })
    const ingress = r.events.filter(e => e.kind === 'ingress')
    expect(ingress.length).toBeGreaterThan(0)
    for (const e of ingress) {
      expect(e.murti).toBeDefined()
      expect(e.detail).toMatch(/Murti: (Gold|Silver|Copper|Iron)/)
    }
  })
})

describe('tara weights', () => {
  it('treats Janma as weak, Naidhana as worst and Param Mitra as best', () => {
    const r = buildTransitForecast({ natal: { ascRashi: 1 as Rashi, moonRashi: 4 as Rashi, moonNakshatra: 7 }, asOf, months: 6 })
    for (const d of r.days) {
      if (d.taraName === 'Vadha' && d.chandraGood) expect(d.verdict).toBe('avoid')
      if (d.taraName === 'Janma') expect(d.verdict).not.toBe('good')
      if (d.taraName === 'Ati-Mitra' && [4, 8, 12].includes(d.chandraHouse)) expect(d.verdict).toBe('mixed')
    }
  })
})
