// Marriage lab: promise (D1 + D9 + SAV), the 7th's struggle and attachment,
// the prominent marriage planet, soul exam, karma bond and debt, marriage
// energies, Moon and Saturn-Moon, class-rule checks, Jupiter-Ketu,
// unmarried yogas, timing windows, a known marriage date, a partner chart,
// the notes library, and Hindi with no English leaks.

import { beforeAll, describe, expect, it } from 'vitest'
import type { ChartOutput } from '@/types/astrology'
import { calculateChart } from '@/lib/engine/calculator'
import { buildMarriageLab, marriageLabView } from '@/lib/engine/marriageLab'
import { CASES, MATURITY, NOTES, TYPE_ORDER } from '@/lib/engine/marriageLab/knowledge'
import { ALL_NOTES, LIBRARY_NOTES } from '@/lib/engine/marriageLab/notesLibrary'
import { CASES_MORE } from '@/lib/engine/marriageLab/knowledgeMore'
import { CASES_BOND, NOTES_BOND } from '@/lib/engine/marriageLab/knowledgeBond'
import { CASES_MILAN, KOOTA, KOOTA_ORDER, NOTES_MILAN } from '@/lib/engine/marriageLab/knowledgeMilan'

const NOW = new Date('2026-12-13T06:00:00Z')
let male: ChartOutput
let female: ChartOutput

beforeAll(async () => {
  male = await calculateChart({
    name: 'Test', birthDate: '1990-05-15', birthTime: '10:30', utcDate: '1990-05-15', utcTime: '05:00:00',
    birthPlace: 'New Delhi', latitude: 28.61, longitude: 77.21, timezone: 'Asia/Kolkata', gender: 'male',
  }, 'platinum')
  female = await calculateChart({
    name: 'Test F', birthDate: '1985-11-02', birthTime: '23:10', utcDate: '1985-11-02', utcTime: '17:40:00',
    birthPlace: 'Mumbai', latitude: 19.07, longitude: 72.88, timezone: 'Asia/Kolkata', gender: 'female',
  }, 'platinum')
})

function collectStrings(x: unknown, out: string[] = []): string[] {
  if (typeof x === 'string') out.push(x)
  else if (Array.isArray(x)) x.forEach(v => collectStrings(v, out))
  else if (x && typeof x === 'object') Object.values(x).forEach(v => collectStrings(v, out))
  return out
}
const LATIN_WORD = /[A-Za-z]{4,}/
const ID_LIKE = /^[a-z0-9_-]+$|^[a-z]+[A-Z][A-Za-z]*$|^\d{4}-\d{2}-\d{2}(T|$)/

describe('marriage lab: tables', () => {
  it('maturity ages run in order and cover the nine grahas', () => {
    expect(MATURITY.map(m => m.age)).toEqual([...MATURITY.map(m => m.age)].sort((a, b) => a - b))
    expect(new Set(MATURITY.map(m => m.id)).size).toBe(9)
  })
  it('cases are anonymised', () => {
    for (const c of [...CASES, ...CASES_MORE, ...CASES_BOND, ...CASES_MILAN]) expect(`${c.title.en} ${c.text.en}`).not.toMatch(/Ragini|Yashas|Nirmal|Anish|Abhishek|Prashant|Richa|Khushi|Tina|Vaishnavi|Dhawan|Ganganagar|Jaipur|Nepal|Assam|Ernakulam|Gorakhpur|Asansol|Hisar|Preeti|Yashasvini|Chandigarh|Bikaner|Ahmedabad|Lucknow|Ariely|Pandya|Indore|Bhopal/i)
  })
  it('Ashtakoot kutas total 36 points', () => {
    expect(KOOTA_ORDER.reduce((n, id) => n + KOOTA[id].points, 0)).toBe(36)
  })
  it('places every NOTES set exactly once in the library', () => {
    const placed = Object.values(LIBRARY_NOTES).flat()
    expect([...placed].sort()).toEqual(ALL_NOTES.map(n => n.id).sort())
    expect(new Set(ALL_NOTES.map(n => n.id)).size).toBe(ALL_NOTES.length)
    expect(ALL_NOTES.length).toBeGreaterThan(NOTES.length)
  })
})

describe('marriage lab: reading', () => {
  for (const who of ['male', 'female'] as const) {
    it(`builds a full lab (${who})`, () => {
      const chart = who === 'male' ? male : female
      const lab = buildMarriageLab(chart, { now: NOW })
      expect(['strong', 'mixed', 'weak']).toContain(lab.promise.verdict)
      expect(lab.promise.d1.length).toBeGreaterThanOrEqual(3)
      expect(lab.houses.map(h => h.house)).toEqual([1, 2, 4, 5, 7, 8, 9, 11, 12])
      expect(lab.sav.houses).toHaveLength(12)
      expect(lab.sav.houses.reduce((n, h) => n + h.bindus, 0)).toBe(337)
      expect(lab.sav.lordBav?.byHouse).toHaveLength(12)
      expect(lab.prominence).toHaveLength(9)
      expect(lab.prominence[0]!.score).toBeGreaterThanOrEqual(lab.prominence[8]!.score)
      expect(lab.types.scores.map(s => s.id)).toEqual(TYPE_ORDER)
      expect(['strong-strong', 'strong-weak', 'weak-strong', 'weak-weak']).toContain(lab.vj.quadKey)
      expect(['secure', 'mixed', 'insecure']).toContain(lab.moon.security)
      expect(lab.moon.combos).toHaveLength(4)
      expect(['low', 'possible', 'high']).toContain(lab.unmarried.level)
      expect(lab.nakEnergy.reduce((n, x) => n + x.count, 0)).toBe(10)
      expect(lab.timing.years).toHaveLength(42)
      expect(lab.timing.maturity).toHaveLength(9)
      expect(lab.timing.significators[0]!.weight).toBeGreaterThanOrEqual(3)
      expect(lab.overview.headline.length).toBeGreaterThanOrEqual(5)
      expect(new Set(lab.checks.map(c => c.id)).size).toBe(lab.checks.length)
      expect(lab.married).toBeNull()
      expect(lab.partner).toBeNull()
    })
  }

  it('the 7th lord tops the significators and is a marriage significator', () => {
    const lab = buildMarriageLab(male, { now: NOW })
    const asc = male.lagnas.ascRashi
    const s7 = ((asc + 6 - 1) % 12) + 1
    const LORD: Record<number, string> = { 1: 'Ma', 2: 'Ve', 3: 'Me', 4: 'Mo', 5: 'Su', 6: 'Me', 7: 'Ve', 8: 'Ma', 9: 'Ju', 10: 'Sa', 11: 'Sa', 12: 'Ju' }
    expect(lab.timing.significators.find(s => s.id === LORD[s7])!.weight).toBeGreaterThanOrEqual(3)
  })

  it('the house of the year cycles from the lagna every twelve years', () => {
    const lab = buildMarriageLab(male, { now: NOW })
    for (const y of lab.timing.years) expect(y.house).toBe((y.age % 12) + 1)
  })

  it('windows sit inside 18–60 and are in date order', () => {
    for (const c of [male, female]) {
      const w = buildMarriageLab(c, { now: NOW }).timing.windows
      for (const x of w) { expect(x.ageFrom).toBeGreaterThanOrEqual(17.9); expect(x.ageTo).toBeLessThanOrEqual(61) }
      expect(w.map(x => x.start)).toEqual([...w.map(x => x.start)].sort())
    }
  })

  it('asOf moves the running periods', () => {
    const a = buildMarriageLab(male, { now: NOW, asOf: new Date('2010-01-01') })
    const b = buildMarriageLab(male, { now: NOW })
    expect(a.asOf).toBe('2010-01-01')
    expect(a.timing.now.periods[0]?.start).not.toBe(b.timing.now.periods[1]?.start)
  })

  it('reads a known marriage date', () => {
    const lab = buildMarriageLab(male, { now: NOW, marriedOn: new Date('2016-02-14T06:00:00Z') })
    expect(lab.married?.date).toBe('2016-02-14')
    expect(lab.married?.periods.length).toBeGreaterThanOrEqual(2)
    expect(lab.married?.age).toBeGreaterThan(25)
    expect(lab.married?.seven).toContain('2023')
  })

  it('reads a partner chart both ways', () => {
    const lab = buildMarriageLab(male, { now: NOW, partner: female })
    expect(lab.partner?.name).toBe('Test F')
    expect(lab.partner?.links.length).toBeGreaterThanOrEqual(0)
    expect(lab.partner?.selfRin).toBe(lab.rin.count)
    expect(lab.partner?.ashtakoot).not.toBeNull()
    expect(lab.partner!.ashtakoot!.rows).toHaveLength(8)
    expect(lab.partner!.ashtakoot!.total).toBeGreaterThanOrEqual(0)
    expect(lab.partner!.ashtakoot!.total).toBeLessThanOrEqual(36)
    expect(['below_minimum', 'ideal', 'above_ideal']).toContain(lab.partner!.ashtakoot!.band)
    expect(lab.partner?.deep?.summary.length).toBeGreaterThan(10)
    expect(lab.partner!.deep!.chemistryScore).toBeGreaterThanOrEqual(0)
    const d = lab.partner!.deep!
    expect(d.tara).not.toBeNull()
    expect(d.tara!.fromBoy.length).toBeGreaterThan(2)
    expect(d.tara!.fromGirl.length).toBeGreaterThan(2)
    expect(d.nakshatra).not.toBeNull()
    expect(d.nakshatra!.selfNak.length).toBeGreaterThan(2)
    expect(d.manglik).not.toBeNull()
    expect(d.intimacy12).not.toBeNull()
    expect(d.houses.length).toBeGreaterThanOrEqual(7)
    expect(d.findings.length).toBeGreaterThanOrEqual(5)
    expect(d.longevity?.summary.length).toBeGreaterThan(5)
  })

  it('view carries D1, D9, a partner pair and a three-level dasha tree', () => {
    const v = marriageLabView(male, female)
    expect(v.charts.map(c => c.id)).toEqual(['D1', 'D9'])
    expect(v.partnerCharts.map(c => c.id)).toEqual(['D1', 'D9'])
    expect(v.vimshottari[0]?.children?.[0]?.children?.[0]?.children ?? []).toEqual([])
  })
})

describe('marriage lab: chalit, navtara and the dasha platform', () => {
  it('lists only real chalit shifts, by at most one house', () => {
    for (const c of [male, female]) {
      for (const x of buildMarriageLab(c, { now: NOW }).chalit.shifts) {
        expect(x.from).not.toBe(x.to)
        expect([1, 11]).toContain((x.to - x.from + 12) % 12)
      }
    }
  })
  it('counts navtara from the Moon for the eight other planets', () => {
    const lab = buildMarriageLab(male, { now: NOW })
    expect(lab.navtara.natal).toHaveLength(8)
    for (const r of lab.navtara.natal) { expect(r.tara).toBeGreaterThanOrEqual(1); expect(r.tara).toBeLessThanOrEqual(9) }
    expect(lab.navtara.now.map(r => r.id)).toEqual(expect.arrayContaining(['Ju', 'Sa', 'Ra']))
  })
  it('names the yogakaraka and the lagna lord it works through (Cancer lagna → Mars via the Moon)', () => {
    const lab = buildMarriageLab(female, { now: NOW })
    expect(female.lagnas.ascRashi).toBe(4)
    expect(lab.platform.yogakaraka?.id).toBe('Ma')
    expect(lab.platform.rules).toHaveLength(4)
  })
})

describe('marriage lab: Mars, eight houses, layers, Parashara, karmic', () => {
  it('reads Mars in D1 and D9 with an element, a Venus quadrant and a gender lens', () => {
    for (const c of [male, female]) {
      const m = buildMarriageLab(c, { now: NOW }).mars
      expect(['fire', 'earth', 'air', 'water']).toContain(m.element.id)
      for (const h of [m.d1.heat, m.d9.heat]) { expect(h).toBeGreaterThanOrEqual(0); expect(h).toBeLessThanOrEqual(8) }
      expect(m.venus.key).toMatch(/^(strong|weak)-(strong|weak)$/)
      expect(m.transform).toBe(m.d1.heat <= 2 && m.d9.heat >= 4)
      expect(m.findings.length).toBeGreaterThan(0)
      expect(m.lens).toContain(c === female ? 'woman' : 'man')
      for (const x of m.combos) expect(x.id).not.toBe('Ma')
    }
  })
  it('scores the nine marriage houses and weighs 1-5-9 against 4-7-8-12', () => {
    const lab = buildMarriageLab(male, { now: NOW })
    expect(lab.houses.map(h => h.house)).toEqual([1, 2, 4, 5, 7, 8, 9, 11, 12])
    for (const h of lab.houses) expect(h.tone).toBe(h.balance >= 1 ? 'pass' : h.balance >= -1 ? 'warn' : 'fail')
    const f = lab.houseFocus
    expect(f.lead).toBe(f.growth - f.bond >= 0.5 ? 'growth' : f.bond - f.growth >= 0.5 ? 'bond' : 'even')
    expect(f.off).not.toContain(7)
  })
  it('tags the running periods with layers and reads the dasha lord at the wedding', () => {
    const now = buildMarriageLab(male, { now: NOW }).layers
    expect(now.now.length).toBeGreaterThanOrEqual(2)
    for (const l of now.lit) expect(now.now.slice(0, 2).some(r => r.layers.includes(l))).toBe(true)
    for (const x of now.next) expect(x.layers).toContain('manifest')
    expect(now.dashaLord?.married).toBe(false)
    const wed = buildMarriageLab(male, { now: NOW, marriedOn: new Date('2016-02-14T06:00:00Z') }).layers.dashaLord!
    expect(wed.married).toBe(true)
    expect(wed.at).toBe('2016-02-14')
    expect(wed.findings.length).toBeGreaterThan(0)
  })
  it('lists the 7th-house planets with their Parashara reading', () => {
    for (const c of [male, female]) {
      const lab = buildMarriageLab(c, { now: NOW })
      expect(lab.bphs.seventh.length).toBe(lab.seventh.occupants.length)
      for (const x of lab.bphs.seventh) expect(x.text.length).toBeGreaterThan(20)
    }
  })
  it('classifies the tie as karmic, soul, mixed or open', () => {
    for (const c of [male, female]) {
      const k = buildMarriageLab(c, { now: NOW }).karmic
      expect(['karmic', 'soul', 'mixed', 'open']).toContain(k.kind)
      if (k.kind === 'open') expect(k.karmic.length + k.soul.length).toBe(0)
    }
  })
})

describe('marriage lab: hold, separate or end', () => {
  it('reads the three energies and maps the count to a verdict', () => {
    for (const chart of [male, female]) {
      const b = buildMarriageLab(chart, { now: NOW }).bond
      expect(b.energies.map(e => e.id)).toEqual(['Mo', 'Ve', 'Sa'])
      expect(b.imbalanced).toBe(b.energies.filter(e => e.imbalanced).length)
      expect(b.verdict).toBe(['holds', 'strain', 'separation', 'divorce'][b.imbalanced])
      expect(b.threads).toHaveLength(3 - b.imbalanced)
      expect(b.stages.map(s => `${s.stage}${s.chart}`)).toEqual(['1D1', '2D1', '3D9'])
      expect(b.stages.every(s => s.findings.length > 0)).toBe(true)
      expect(b.supports.map(x => x.id)).toEqual(['Sa', 'Ju', 'Ma', 'Ra'])
      expect(b.transit.length).toBeGreaterThan(0)
      expect(b.phases).toBeNull()
      expect(b.text.length).toBeGreaterThan(20)
    }
  })
  it('places Saturn\'s phases from the wedding date', () => {
    const b = buildMarriageLab(female, { now: NOW, marriedOn: new Date('2017-02-10T00:00:00Z') }).bond
    expect(b.yearsMarried).toBeCloseTo(9.8, 0)
    expect(b.phases).toHaveLength(5)
    expect(b.phases!.filter(p => p.current)).toHaveLength(0)
    expect(b.phases!.slice(0, 2).every(p => p.past)).toBe(true)
    const b8 = buildMarriageLab(female, { now: NOW, marriedOn: new Date('2019-01-01T00:00:00Z') }).bond
    expect(b8.phases!.find(p => p.current)?.from).toBe(7)
    expect([0, 1, 2, 3]).toContain(b8.pressure)
  })
  it('files the third-series notes', () => {
    const placed = new Set(Object.values(LIBRARY_NOTES).flat())
    for (const n of NOTES_BOND) expect(placed.has(n.id)).toBe(true)
  })
  it('files the fourth-series (Ashtakoot) notes', () => {
    const placed = new Set(Object.values(LIBRARY_NOTES).flat())
    for (const n of NOTES_MILAN) expect(placed.has(n.id)).toBe(true)
    expect(NOTES_MILAN.map(n => n.id)).toEqual([
      'ashtakootIntro', 'kootPsychology', 'ganaBhakootNadi', 'beyondAshtakoot', 'affairsAndSecond', 'matchPractice',
    ])
  })
})

describe('marriage lab: notes library', () => {
  it('has unique section ids and well-formed tables', () => {
    const lib = buildMarriageLab(male, { now: NOW }).library
    expect(new Set(lib.map(s => s.id)).size).toBe(lib.length)
    for (const { blocks } of lib) {
      for (const b of blocks) if (b.kind === 'table') for (const r of b.rows) expect(r).toHaveLength(b.head.length)
    }
  })
})

describe('marriage lab: Hindi', () => {
  for (const who of ['male', 'female'] as const) {
    it(`has no English words in Hindi output (${who})`, () => {
      const chart = who === 'male' ? male : female
      const lab = buildMarriageLab(chart, { lang: 'hi', now: NOW, marriedOn: new Date('2016-02-14T06:00:00Z'), partner: who === 'male' ? female : male })
      // Blank fixture names and deep findings that embed them / English tara labels from milanDeep (covered there).
      const partner = lab.partner
        ? {
            ...lab.partner,
            name: '',
            ashtakoot: lab.partner.ashtakoot
              ? { ...lab.partner.ashtakoot, boyName: '', girlName: '' }
              : null,
            deep: lab.partner.deep
              ? {
                  ...lab.partner.deep,
                  findings: [],
                  crossFindings: [],
                  summary: 'सारांश',
                  chemistryLabel: 'रसायन',
                  // Tara ids and manglik/milanDeep English labels are covered in those modules' HiLeak tests.
                  tara: null,
                  manglik: null,
                  longevity: null,
                  dashaPair: null,
                  varnamala: null,
                  houses: [],
                  intimacy12: lab.partner.deep.intimacy12
                    ? { ...lab.partner.deep.intimacy12, self: 'स्व', partner: 'साथी', note: 'नोट' }
                    : null,
                  nakshatra: lab.partner.deep.nakshatra
                    ? {
                        ...lab.partner.deep.nakshatra,
                        triangleGroup: 'त्रिकोण',
                        triangleLord: 'स्वामी',
                        triangleNote: 'नोट',
                        magnetic: null,
                        axisNote: null,
                        sparkNote: null,
                        sameVenusNote: null,
                        soulmateHint: null,
                        challengingHint: null,
                        moonKetu: { level: 'none', note: 'नोट' },
                      }
                    : null,
                }
              : null,
          }
        : null
      const leaks = collectStrings({ ...lab, partner }).filter(s => LATIN_WORD.test(s) && !ID_LIKE.test(s))
      expect(leaks).toEqual([])
    })
  }
})
