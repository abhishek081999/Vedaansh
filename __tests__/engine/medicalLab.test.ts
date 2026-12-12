// Medical Astrology lab: the class arithmetic (22nd drekkana, 64th navamsha,
// mukha table), combinations with evidence, organ-system levels, timing, the
// child age phases, and Hindi with no English leaks.

import { beforeAll, describe, expect, it } from 'vitest'
import type { ChartOutput } from '@/types/astrology'
import { calculateChart } from '@/lib/engine/calculator'
import { buildMedicalLab, medicalLabView, _internal as labInternal } from '@/lib/engine/medicalLab'
import { RULE_IDS } from '@/lib/engine/medicalLab/rules'
import { NAK_MUKHA, SYSTEMS, SYSTEM_IDS, NAK_SYSTEMS } from '@/lib/engine/medicalLab/knowledge'
import { _internal } from '@/lib/engine/medicalLab/special'
import { houseOf } from '@/lib/engine/remedyWorkbench/util'

const NOW = new Date('2026-12-12T06:00:00Z')
let male: ChartOutput
let female: ChartOutput
let child: ChartOutput

beforeAll(async () => {
  male = await calculateChart({
    name: 'Test', birthDate: '1990-05-15', birthTime: '10:30', utcDate: '1990-05-15', utcTime: '05:00:00',
    birthPlace: 'New Delhi', latitude: 28.61, longitude: 77.21, timezone: 'Asia/Kolkata', gender: 'male',
  }, 'platinum')
  female = await calculateChart({
    name: 'Test F', birthDate: '1985-11-02', birthTime: '23:10', utcDate: '1985-11-02', utcTime: '17:40:00',
    birthPlace: 'Mumbai', latitude: 19.07, longitude: 72.88, timezone: 'Asia/Kolkata', gender: 'female',
  }, 'platinum')
  child = await calculateChart({
    name: 'Child', birthDate: '2021-03-10', birthTime: '08:00', utcDate: '2021-03-10', utcTime: '02:30:00',
    birthPlace: 'Jaipur', latitude: 26.91, longitude: 75.79, timezone: 'Asia/Kolkata', gender: 'male',
  }, 'platinum')
})

function collectStrings(x: unknown, out: string[] = []): string[] {
  if (typeof x === 'string') out.push(x)
  else if (Array.isArray(x)) x.forEach(v => collectStrings(v, out))
  else if (x && typeof x === 'object') Object.values(x).forEach(v => collectStrings(v, out))
  return out
}
const LATIN_WORD = /[A-Za-z]{4,}/
const ID_LIKE = /^[a-z_-]+$|^\d{4}-\d{2}-\d{2}(T|$)/

describe('medical lab: class arithmetic', () => {
  it('carries the lagna degree into the 8th house for the 22nd drekkana', () => {
    const { drekSign } = _internal
    // Aries lagna: 0–10° stays in Scorpio (8th), 10–20° goes to the 5th from it (Pisces), 20–30° to the 9th (Cancer).
    expect(drekSign(5 + 210)).toBe(8)
    expect(drekSign(15 + 210)).toBe(12)
    expect(drekSign(25 + 210)).toBe(4)
  })

  it('counts the 64th navamsha from the sign 8th from the Moon', () => {
    const { navSign } = _internal
    // Moon at Aries 1°: 8th = Scorpio (fixed → count from its 9th, Cancer), first navamsha → Cancer.
    expect(navSign(1 + 210)).toBe(4)
    // Moon at Taurus 1° (fixed sign): 8th = Sagittarius (dual → count from its 5th, Aries), first navamsha → Aries.
    expect(navSign(31 + 210)).toBe(1)
  })

  it('is always the 4th from the D9 Moon (the class shortcut)', () => {
    for (const chart of [male, female, child]) {
      const lab = buildMedicalLab(chart, { now: NOW })
      const n64 = lab.special.find(p => p.id === 'navamsha-moon')!
      const d9Moon = chart.vargas.D9!.find(g => g.id === 'Mo')!.rashi
      expect(houseOf(n64.sign, d9Moon)).toBe(4)
      const d22 = lab.special.find(p => p.id === 'drekkana-lagna')!
      const fromEighth = houseOf(d22.sign, ((chart.lagnas.ascRashi + 6) % 12) + 1)
      expect([1, 5, 9]).toContain(fromEighth)
    }
  })

  it('has nine nakshatras of each mukha and a system list for each nakshatra', () => {
    for (const m of ['urdhva', 'tiryak', 'adho']) expect(NAK_MUKHA.filter(x => x === m)).toHaveLength(9)
    expect(NAK_SYSTEMS).toHaveLength(27)
    for (const s of NAK_SYSTEMS.flat()) expect(SYSTEM_IDS).toContain(s)
    expect(SYSTEMS.map(s => s.id).sort()).toEqual([...SYSTEM_IDS].sort())
  })
})

describe('medical lab: reading', () => {
  it('builds every section with evidence behind each combination', () => {
    const lab = buildMedicalLab(male, { now: NOW })
    expect(lab.planets).toHaveLength(9)
    expect(lab.houses).toHaveLength(12)
    expect(lab.karma.map(k => k.id)).toEqual(expect.arrayContaining(['moon', 'lagna', 'sixth', 'eighth', 'dasha']))
    expect(lab.ruleTotals.checked).toBeGreaterThan(60)
    for (const r of lab.rules) {
      expect(r.evidence.length).toBeGreaterThan(0)
      expect(r.logic.length).toBeGreaterThan(20)
    }
    expect(lab.overview.resistance).toBeGreaterThanOrEqual(0)
    expect(lab.overview.resistance).toBeLessThanOrEqual(10)
    expect(lab.notes.cases.length).toBeGreaterThan(3)
  })

  it('keeps female-only systems and rules out of a male chart', () => {
    const m = buildMedicalLab(male, { now: NOW })
    expect(m.systems.some(s => s.id === 'breast')).toBe(false)
    expect(m.rules.some(r => r.id === 'breast' || r.id === 'pcod')).toBe(false)
    const f = buildMedicalLab(female, { now: NOW })
    expect(f.systems.some(s => s.id === 'breast')).toBe(true)
  })

  it('marks a system high only past the threshold, and sorts by score', () => {
    for (const chart of [male, female, child]) {
      const lab = buildMedicalLab(chart, { now: NOW })
      for (let i = 1; i < lab.systems.length; i++) expect(lab.systems[i - 1]!.score).toBeGreaterThanOrEqual(lab.systems[i]!.score)
      for (const s of lab.systems) {
        if (s.level === 'high' && s.severity.level !== 'critical') expect(s.score).toBeGreaterThanOrEqual(7.5)
        if (s.level === 'low') expect(s.score).toBeLessThan(3.5)
        if (s.severity.level === 'critical') expect(s.level).toBe('high')
      }
    }
  })

  it('grades every system: perspective, severity ladder, varga confirmation, recovery', () => {
    for (const chart of [male, female, child]) {
      const lab = buildMedicalLab(chart, { now: NOW })
      for (const s of lab.systems) {
        expect(s.severity.steps.map(x => x.rung)).toEqual(['mild', 'moderate', 'severe', 'critical'])
        // Each rung needs the one below it.
        const met = s.severity.steps.map(x => x.met)
        for (let i = 1; i < met.length; i++) if (met[i]) expect(met[i - 1]).toBe(true)
        if (s.severity.steps[3]!.met) {
          expect(s.active).toBe(true)
          expect(s.vargaConfirm.confirmed).toBeGreaterThanOrEqual(2)
        }
        expect(s.vargaConfirm.total).toBe(5)
        expect(s.vargaConfirm.checks.map(v => v.varga)).toEqual(['D3', 'D6', 'D9', 'D27', 'D30'])
        for (const v of s.vargaConfirm.checks) if (v.confirmed) expect(v.evidence.length).toBeGreaterThan(0)
        expect(['good', 'partial', 'hard']).toContain(s.recovery.outlook)
        expect(['fast', 'steady', 'slow']).toContain(s.recovery.speed)
        expect(s.recovery.text.length).toBeGreaterThan(10)
        // Reversal: a strong karaka is never listed as protection.
        expect(s.protection.some(p => /karaka .* strong/.test(p))).toBe(false)
      }
    }
  })

  it('reads an exalted or own-sign karaka as comfort and late diagnosis, a debilitated one as the will to fight', () => {
    for (const chart of [male, female, child]) {
      const lab = buildMedicalLab(chart, { now: NOW })
      for (const s of lab.systems) {
        for (const k of SYSTEMS.find(x => x.id === s.id)!.karakas) {
          const p = lab.planets.find(x => x.id === k)
          if (!p || k === 'Ra' || k === 'Ke') continue
          if (['exalted', 'own', 'moolatrikona'].includes(p.dignityId)) expect(s.perspective.some(n => n.startsWith(p.name) && n.includes('found late'))).toBe(true)
          if (p.dignityId === 'debilitated') expect(s.perspective.some(n => n.startsWith(p.name) && n.includes('fight'))).toBe(true)
        }
      }
    }
  })

  it('builds the notes library: every section has blocks, tables are rectangular, all 27 nakshatras and every combination listed', () => {
    const lab = buildMedicalLab(female, { now: NOW })
    const ids = lab.library.map(s => s.id)
    expect(ids).toEqual(['method', 'body', 'systems', 'nakshatras', 'perspective', 'severity', 'vargas', 'combinations', 'cancer', 'children', 'special', 'timing', 'ayurveda', 'remedies', 'counsel', 'cases'])
    for (const s of lab.library) {
      expect(s.title).toBeTruthy()
      expect(s.blocks.length).toBeGreaterThan(0)
      for (const b of s.blocks) {
        if (b.kind === 'table') for (const r of b.rows) expect(r.length).toBe(b.head.length)
        if (b.kind === 'mindmap') expect(b.branches.length).toBeGreaterThan(1)
      }
    }
    const nak = lab.library.find(s => s.id === 'nakshatras')!.blocks[0]!
    expect(nak.kind === 'table' && nak.rows.length).toBe(27)
    const combos = lab.library.find(s => s.id === 'combinations')!.blocks.reduce((n, b) => n + (b.kind === 'table' ? b.rows.length : 0), 0)
    expect(combos).toBe(RULE_IDS.length)
    expect(lab.library.some(s => s.blocks.some(b => b.kind === 'mindmap'))).toBe(true)
  })

  it('checks the combinations added from the later classes', () => {
    for (const id of ['coma', 'brain-tumour', 'fever-brain', 'anxiety-heart', 'developmental']) expect(RULE_IDS).toContain(id)
  })

  it('maps tithi lords (Ashtami and Amavasya Rahu, Purnima Saturn) and reads the birth tithi lord', () => {
    const { tithiLordOf } = labInternal
    expect(tithiLordOf(1)).toBe('Su')
    expect(tithiLordOf(8)).toBe('Ra')
    expect(tithiLordOf(15)).toBe('Sa')
    expect(tithiLordOf(23)).toBe('Ra')
    expect(tithiLordOf(30)).toBe('Ra')
    for (const chart of [male, female, child]) {
      const tl = buildMedicalLab(chart, { now: NOW }).moment.tithiLord!
      expect(tl.lordId).toBe(tithiLordOf(chart.panchang.tithi.number))
      if (tl.trigger) expect(tl.afflicted).toBe(true)
    }
  })

  it('reads cancer stage from Saturn\'s strength and speed from Jupiter\'s strength (class rule)', () => {
    for (const chart of [male, female, child]) {
      const hit = buildMedicalLab(chart, { now: NOW }).rules.find(r => r.id === 'cancer')
      if (!hit) continue
      expect(hit.evidence.some(e => e.includes('slow growth, treatment responds'))).toBe(false)
    }
  })

  it('times the health timeline around the as-of date and reads that day', () => {
    const asOf = new Date('2031-03-01T06:00:00Z')
    const lab = buildMedicalLab(male, { now: NOW, asOf })
    expect(lab.asOf).toBe('2031-03-01')
    expect(lab.moment.date).toBe('2031-03-01')
    expect(lab.moment.periods.length).toBe(3)
    expect(lab.timeline.filter(r => r.current)).toHaveLength(1)
    expect(lab.timeline[0]!.start < '2031-03-01').toBe(true)
    expect(lab.moment.transits.map(x => x.id)).toEqual(['Sa', 'Ju', 'Ra', 'Ke', 'Ma'])
    expect(lab.moment.tithi.number).toBeGreaterThanOrEqual(1)
  })

  it('gives the child age phase under 12 (mother, father, own karma)', () => {
    const lab = buildMedicalLab(child, { now: NOW })
    expect(lab.balarishta.phase?.age).toBeCloseTo(5.8, 0)
    expect(lab.balarishta.phase?.text).toContain('father')
    expect(buildMedicalLab(male, { now: NOW }).balarishta.phase).toBeNull()
  })

  it('returns the six health charts and a three-level dasha tree', () => {
    const v = medicalLabView(male)
    expect(v.charts.map(c => c.id)).toEqual(['D1', 'D3', 'D6', 'D9', 'D27', 'D30'])
    const depth = (n: { children: unknown[] }[]): number => (n.length ? 1 + depth(n[0]!.children as { children: unknown[] }[]) : 0)
    expect(depth(v.vimshottari)).toBe(3)
  })

  it('is deterministic', () => {
    const a = buildMedicalLab(female, { now: NOW })
    const b = buildMedicalLab(female, { now: NOW })
    expect(JSON.stringify(a)).toBe(JSON.stringify(b))
  })
})

describe('medical lab: Hindi', () => {
  it.each(['male', 'female', 'child'] as const)('has no English leaks when lang=hi (%s)', (who) => {
    const chart = who === 'male' ? male : who === 'female' ? female : child
    const lab = buildMedicalLab(chart, { lang: 'hi', now: NOW })
    const leaks = collectStrings(lab).filter(s => LATIN_WORD.test(s) && !ID_LIKE.test(s))
    expect(leaks).toEqual([])
  })
})
