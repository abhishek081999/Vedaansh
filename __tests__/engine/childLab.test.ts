// Child (Santaan) lab: the promise in four layers, the soul of the child,
// D7 child by child, beej / kshetra sphuta, fertility combinations, the
// class yogas, adoption, timing windows, a spouse chart, the notes library,
// and Hindi with no English leaks.

import { beforeAll, describe, expect, it } from 'vitest'
import type { ChartOutput } from '@/types/astrology'
import { calculateChart } from '@/lib/engine/calculator'
import { buildChildLab, childLabView } from '@/lib/engine/childLab'
import { CASES, CHILD_HOUSES, L5_IN, NAK_CHILD, NOTES, YOGA } from '@/lib/engine/childLab/knowledge'
import { LIBRARY_NOTES } from '@/lib/engine/childLab/notesLibrary'

const NOW = new Date('2026-12-12T06:00:00Z')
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
const ID_LIKE = /^[a-z0-9_-]+$|^\d{4}-\d{2}-\d{2}(T|$)/
const lon = (c: ChartOutput, id: string) => c.grahas.find(g => g.id === id)!.lonSidereal

describe('child lab: tables', () => {
  it('has an agenda for all 27 nakshatras and a reading for every 5th-lord house', () => {
    expect(NAK_CHILD).toHaveLength(27)
    for (let h = 1; h <= 12; h++) expect(L5_IN[h]).toBeTruthy()
  })
  it('keeps the class nakshatra groups', () => {
    for (const i of [7, 16, 25, 26]) expect(NAK_CHILD[i]!.group).toBe('blessing')
    for (const i of [8, 18, 5, 17, 1]) expect(NAK_CHILD[i]!.group).toBe('debt')
    for (const i of [12, 21, 11, 14]) expect(NAK_CHILD[i]!.group).toBe('neutral')
  })
  it('reads children from the odd D7 houses', () => {
    expect(CHILD_HOUSES).toEqual([1, 3, 5, 7, 9, 11])
  })
  it('cases are anonymised', () => {
    for (const c of CASES) expect(`${c.title.en} ${c.text.en}`).not.toMatch(/Prashant|Khushi|Richa|Abhishek|Anish|Preeti|Yashasvi|Tina|Ragini|Farah|Gandhi|Mysore|Jaipur|\b(19|20)\d\d\b/i)
  })
})

describe('child lab: reading', () => {
  for (const who of ['male', 'female'] as const) {
    it(`builds a full lab (${who})`, () => {
      const chart = who === 'male' ? male : female
      const lab = buildChildLab(chart, { now: NOW })
      expect(lab.gender).toBe(who)
      expect(lab.promise.factors.map(f => f.id)).toEqual(['h5', 'l5', 'Ju', 'Mo', 'Ve', 'Ma'])
      expect(lab.promise.layers.map(l => l.id)).toEqual(['D1', 'D9', 'D7', 'moon'])
      expect(['strong', 'good', 'delayed', 'heavy']).toContain(lab.promise.verdict)
      expect(lab.promise.chain).toHaveLength(3)
      expect(['rin', 'dharmik', 'moksha']).toContain(lab.soul.type)
      expect(lab.soul.naks.length).toBeGreaterThanOrEqual(2)
      expect(lab.children.rows.map(r => r.house)).toEqual([1, 3, 5, 7, 9, 11])
      expect(lab.yogas.blessing).toHaveLength(10)
      expect(lab.yogas.curse).toHaveLength(8)
      expect(lab.yogas.spirit).toHaveLength(9)
      expect(lab.remedies.some(r => r.id === 'Ju')).toBe(true)
      expect(lab.adoption.core).toHaveLength(4)
      expect(lab.timing.moment.periods.length).toBeGreaterThanOrEqual(2)
      expect(lab.overview.headline.length).toBeGreaterThanOrEqual(5)
      expect(lab.partner).toBeNull()
    })
  }

  it('gives the man the beej sphuta and the woman the kshetra sphuta', () => {
    expect(buildChildLab(male, { now: NOW }).fertility.sphuta.map(s => s.kind)).toEqual(['beej'])
    expect(buildChildLab(female, { now: NOW }).fertility.sphuta.map(s => s.kind)).toEqual(['kshetra'])
    expect(buildChildLab(male, { now: NOW }).fertility.female).toEqual([])
    expect(buildChildLab(female, { now: NOW }).fertility.male).toEqual([])
  })

  it('adds the sphuta longitudes and wraps them past 360°', () => {
    const b = buildChildLab(male, { now: NOW }).fertility.sphuta[0]!
    const sum = (lon(male, 'Su') + lon(male, 'Ve') + lon(male, 'Ju')) % 360
    expect(b.lon).toBeCloseTo(Math.round(sum * 10) / 10, 5)
    const k = buildChildLab(female, { now: NOW }).fertility.sphuta[0]!
    const ks = (lon(female, 'Mo') + lon(female, 'Ma') + lon(female, 'Ju')) % 360
    expect(k.lon).toBeCloseTo(Math.round(ks * 10) / 10, 5)
  })

  it('a yoga is met only when every condition holds (or any, for the either-or one)', () => {
    const y = buildChildLab(female, { now: NOW }).yogas
    for (const r of [...y.blessing, ...y.curse, ...y.spirit]) {
      if (r.id === 'c8') expect(r.met).toBe(r.conds.some(c => c.ok))
      else expect(r.met).toBe(r.conds.every(c => c.ok))
      expect(r.name).toBe(YOGA[r.id].en)
    }
  })

  it('finds timing windows between ages 18 and 50 with Jupiter in them', () => {
    const t = buildChildLab(male, { now: NOW }).timing
    expect(t.windows.length).toBeGreaterThan(0)
    for (const w of t.windows) {
      expect(w.ageFrom).toBeGreaterThanOrEqual(17.9)
      expect(w.ageTo).toBeLessThanOrEqual(51)
      expect(w.reasons.some(r => /Jupiter/.test(r))).toBe(true)
      expect(w.start <= w.end).toBe(true)
    }
  })

  it('reads a spouse chart and the couple together', () => {
    const lab = buildChildLab(male, { now: NOW, partner: female })
    expect(lab.partner?.gender).toBe('female')
    expect(lab.partner?.sphuta.map(s => s.kind)).toEqual(['kshetra'])
    expect(lab.partner?.couple.length).toBeGreaterThanOrEqual(1)
    expect(childLabView(male, female, NOW).partnerCharts.map(c => c.id)).toEqual(['D1', 'D9', 'D7'])
  })

  it('view carries D1, D9, D7 and a three-level dasha tree', () => {
    const v = childLabView(male, null, NOW)
    expect(v.charts.map(c => c.id)).toEqual(['D1', 'D9', 'D7'])
    expect(v.partnerCharts).toEqual([])
    expect(v.vimshottari[0]?.children?.[0]?.children?.[0]?.children ?? []).toEqual([])
    expect(v.currentMd).toBeTruthy()
  })
})

describe('child lab: notes library', () => {
  it('places every NOTES set exactly once', () => {
    const placed = Object.values(LIBRARY_NOTES).flat()
    expect([...placed].sort()).toEqual(NOTES.map(n => n.id).sort())
  })
  it('has unique section ids and well-formed tables', () => {
    const lib = buildChildLab(male, { now: NOW }).library
    expect(new Set(lib.map(s => s.id)).size).toBe(lib.length)
    for (const { blocks } of lib) {
      for (const b of blocks) if (b.kind === 'table') for (const r of b.rows) expect(r).toHaveLength(b.head.length)
    }
  })
})

describe('child lab: Hindi', () => {
  for (const who of ['male', 'female'] as const) {
    it(`has no English words in Hindi output (${who})`, () => {
      const chart = who === 'male' ? male : female
      const lab = buildChildLab(chart, { lang: 'hi', now: NOW, partner: who === 'male' ? female : male })
      // The partner's name is user data, not engine text.
      const leaks = collectStrings({ ...lab, partner: { ...lab.partner, name: '' } }).filter(s => LATIN_WORD.test(s) && !ID_LIKE.test(s))
      expect(leaks).toEqual([])
    })
  }
})
