// Profession lab: the class method (lagna → 10th → job/business → skills →
// income → D10 → timing), the combination matcher, dignity in the D10, the
// rupa-based strength table, timing phases, and Hindi with no English leaks.

import { beforeAll, describe, expect, it } from 'vitest'
import type { ChartOutput } from '@/types/astrology'
import { calculateChart } from '@/lib/engine/calculator'
import { buildProfessionLab, dignityIn, professionLabView } from '@/lib/engine/professionLab'
import { CASES, COMBOS, MEDICAL_COMBOS, METHOD, NAK_CAREER, NAK_GANA, NOTES, PLANET_ROLE, RECIPES } from '@/lib/engine/professionLab/knowledge'
import { LIBRARY_NOTES } from '@/lib/engine/professionLab/notesLibrary'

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

describe('profession lab: tables', () => {
  it('reads dignity in any sign', () => {
    expect(dignityIn('Su', 1)).toBe('exalted')
    expect(dignityIn('Sa', 1)).toBe('debilitated')
    expect(dignityIn('Ma', 8)).toBe('own')
    expect(dignityIn('Ju', 9)).toBe('moolatrikona')
    expect(dignityIn('Su', 10)).toBe('enemy')
    expect(dignityIn('Mo', 3)).toBe('friend')
  })

  it('has unique combination ids and a role for each of the nine', () => {
    const ids = [...COMBOS, ...MEDICAL_COMBOS].map(c => c.id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const id of ['Su', 'Mo', 'Ma', 'Me', 'Ju', 'Ve', 'Sa', 'Ra', 'Ke'] as const) expect(PLANET_ROLE[id].role.en).toBeTruthy()
  })
})

describe('profession lab: chart reading', () => {
  it('walks the method in the taught order', () => {
    const lab = buildProfessionLab(male, { now: NOW })
    expect(lab.structure.map(s => s.id)).toEqual(METHOD.map(m => m.id))
    expect(lab.structure.find(s => s.id === 'lagna')!.findings.length).toBeGreaterThan(0)
    expect(lab.structure.find(s => s.id === 'karma')!.findings.length).toBeGreaterThan(0)
  })

  it('ranks all nine planets and keeps power within 0–10', () => {
    const lab = buildProfessionLab(female, { now: NOW })
    expect(lab.planets).toHaveLength(9)
    expect(new Set(lab.planets.map(p => p.rank)).size).toBe(9)
    for (const p of lab.planets) { expect(p.power).toBeGreaterThanOrEqual(0); expect(p.power).toBeLessThanOrEqual(10) }
    expect(lab.overview.topRoles).toHaveLength(3)
  })

  it('quotes shadbala in rupas against the required minimum, never for the nodes', () => {
    const lab = buildProfessionLab(male, { now: NOW })
    const sun = lab.strength.planets.find(p => p.id === 'Su')!
    expect(sun.rupas).toBeGreaterThan(0)
    expect(sun.required).toBeGreaterThan(0)
    expect(lab.strength.planets.find(p => p.id === 'Ra')!.rupas).toBeNull()
    expect(lab.strength.houses.map(h => h.house)).toContain(10)
  })

  it('gives a job or business verdict with reasons on both sides', () => {
    const { workMode } = buildProfessionLab(male, { now: NOW })
    expect(['job', 'business', 'job-then-business', 'both']).toContain(workMode.verdict)
    expect(workMode.jobReasons.length).toBeGreaterThan(0)
    expect(workMode.businessReasons.length).toBeGreaterThan(0)
  })

  it('only reports combinations whose planets are actually joined', () => {
    for (const chart of [male, female]) {
      const lab = buildProfessionLab(chart, { now: NOW })
      for (const c of [...lab.combos, ...lab.medical.combos]) expect(['strong', 'moderate', 'weak']).toContain(c.level)
    }
  })

  it('reads the D10 and the three karma layers', () => {
    const lab = buildProfessionLab(female, { now: NOW })
    expect(['both-strong', 'd1-strong', 'd10-strong', 'both-weak', 'mixed']).toContain(lab.d10.verdict)
    expect(lab.d10.specialists).toHaveLength(3)
    expect(lab.karma.layers.map(l => l.id)).toEqual(['prarabdha', 'kriyamana', 'sanchita'])
    expect(lab.karma.direction.pairs).toHaveLength(3)
  })

  it('tags timeline periods with a phase and marks the current one', () => {
    const lab = buildProfessionLab(male, { now: NOW })
    expect(lab.timeline.length).toBeGreaterThan(5)
    expect(lab.timeline.filter(r => r.current)).toHaveLength(1)
    for (const r of lab.timeline) expect(['entry', 'growth', 'break', 'peak', 'steady']).toContain(r.phase)
    expect(lab.moment.periods.length).toBeGreaterThanOrEqual(2)
    expect(lab.moment.transits.length).toBeGreaterThan(0)
  })

  it('reads another moment when asOf is given', () => {
    const lab = buildProfessionLab(male, { now: NOW, asOf: new Date('2010-06-01T06:00:00Z') })
    expect(lab.asOf).toBe('2010-06-01')
    expect(lab.timeline.find(r => r.current)!.start <= '2010-06-01').toBe(true)
  })

  it('checks the 8th, Jupiter and the planet that drops and lifts', () => {
    for (const chart of [male, female]) {
      const lab = buildProfessionLab(chart, { now: NOW })
      expect(lab.turns.map(x => x.id)).toEqual(['eighth', 'jupiter', 'job-loss', 'drop-lift'])
      expect(lab.flow.slice(0, 3).map(x => x.id)).toEqual(['circuit', 'mars-saturn', 'pattern'])
      for (const id of ['halves', 'mars-role', 'responsibility']) expect(lab.flow.some(x => x.id === id)).toBe(true)
      expect(lab.stages.map(x => x.id).filter(id => id !== 'first-earning')).toEqual(['sixth', 'relocate', 'third-period'])
      expect(lab.stages.some(x => x.id === 'first-earning')).toBe(true)
      for (const id of ['side-income', 'income-channels']) expect(lab.avenues.some(x => x.id === id)).toBe(true)
      for (const x of lab.stages) expect(x.text.length).toBeGreaterThan(20)
      expect(lab.dharma.map(x => x.id)).toEqual(['union', 'speech', 'renounce', 'dharma-income', 'temple'])
      expect(lab.sectors.length).toBe(8)
      expect(lab.sectors.every(x => x.id.startsWith('sector-'))).toBe(true)
      expect(lab.classical.every(x => x.id.startsWith('book-'))).toBe(true)
      for (const id of ['third', 'practice', 'land']) expect(lab.avenues.some(x => x.id === id)).toBe(true)
      expect(lab.family.some(x => x.id === 'lineage-line')).toBe(true)
      for (const x of [...lab.flow, ...lab.dharma, ...lab.sectors]) expect(x.text.length).toBeGreaterThan(20)
      for (const x of lab.turns) expect(x.text.length).toBeGreaterThan(20)
    }
  })

  it('reads the nakshatra class: 10th lord, Moon and Rahu, gana, group, pada', () => {
    expect(NAK_CAREER).toHaveLength(27)
    expect(NAK_GANA).toHaveLength(27)
    // Every nakshatra but Krittika sits in exactly one of the nine groups.
    expect(NAK_CAREER.filter(k => !k.group).length).toBe(1)
    expect(NAK_CAREER[2]!.group).toBeNull()
    // Gana is the classical one, as in koota matching (Swati Deva, Dhanishtha and Shatabhisha Rakshasa).
    expect([NAK_GANA[14], NAK_GANA[22], NAK_GANA[23], NAK_GANA[25]]).toEqual(['dev', 'rakshasa', 'rakshasa', 'manushya'])
    for (const chart of [male, female]) {
      const lab = buildProfessionLab(chart, { now: NOW })
      const n = lab.nakshatras
      expect(n.reads.slice(0, 3).map(r => r.id)).toEqual(['tenth', 'moon', 'rahu'])
      const moon = chart.grahas.find(g => g.id === 'Mo')!
      expect(n.reads[1]!.pada).toBe(moon.pada)
      // The pada's navamsha sign: Ashwini pada 1 is Aries, every nakshatra spans 2¼ signs of navamsha.
      const nav = Math.floor(moon.lonSidereal / (30 / 9)) % 12
      expect(n.reads[1]!.padaSign).toBe(['Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo', 'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces'][nav])
      expect(n.meet.id).toBe('nak-meet')
      expect(n.table).toHaveLength(27)
      expect(n.table.flatMap(r => r.here).length).toBe(9)
      for (const id of ['saturn-service', 'commission', 'loans', 'job-first', 'property-deal']) expect(lab.avenues.some(x => x.id === id)).toBe(true)
      // A child's name: never a 3rd, 5th or 7th tara from the birth star among the usable stars.
      const name = lab.family.find(x => x.id === 'child-name')!
      expect(name.text).toMatch(/Moon \(birth star\): /)
      // The birth star is tara 1, always usable; anything listed to avoid names its bad tara.
      expect(name.text.split('Take the sound from: ')[1]!.split('.')[0]).toContain('Moon (birth star)')
      const avoid = name.text.includes('Avoid: ') ? name.text.split('Avoid: ')[1]!.split('. ')[0]!.split('; ') : []
      for (const x of avoid) expect(x).toMatch(/\((Vipat|Pratyari|Naidhana)\)$/)
    }
  })

  it('reads the later classes: politics, business, the 10th\'s links, recipes, pillars and points', () => {
    for (const chart of [male, female]) {
      const lab = buildProfessionLab(chart, { now: NOW })
      for (const id of ['speculation', 'politics', 'politics-level', 'business-traits', 'client-acquisition', 'effort-leak', 'income-flow']) expect(lab.avenues.some(x => x.id === id)).toBe(true)
      expect(lab.tenthLinks.map(x => x.id)).toEqual(['ten-two', 'ten-eleven', 'ten-six', 'ten-seven', 'ten-one', 'two-eleven', 'five-ten', 'fame', 'sync'])
      expect(lab.recipes.map(x => x.id)).toEqual(RECIPES.map(r => `recipe-${r.id}`))
      for (const x of lab.recipes) expect(x.text).toMatch(/^\d+% /)
      expect(lab.strength.rules.map(x => x.id)).toEqual(['work-pay', 'sixth-points', 'job-business-points'])
      for (const id of ['rahu-override', 'saturn-legacy']) expect(lab.indicators.some(x => x.id === id)).toBe(true)
      const L10 = lab.overview.tenthLord.split(' · ')[0]
      expect(lab.pillars.some(p => p.name === L10 && p.why.includes('10th lord'))).toBe(true)
      for (const p of lab.pillars) { expect(p.house).toBeGreaterThanOrEqual(1); expect(p.field.length).toBeGreaterThan(5); expect(p.how.length).toBeGreaterThan(5) }
    }
  })

  it('ranks the likely professions from every signal', () => {
    for (const chart of [male, female]) {
      const lab = buildProfessionLab(chart, { now: NOW })
      const v = lab.professions
      expect(v.picks.length).toBeGreaterThanOrEqual(3)
      expect(v.picks.length).toBeLessThanOrEqual(6)
      expect(v.picks[0]!.score).toBe(100)
      expect(v.picks[0]!.level).toBe('strong')
      for (let i = 1; i < v.picks.length; i++) expect(v.picks[i]!.score).toBeLessThanOrEqual(v.picks[i - 1]!.score)
      expect(new Set(v.picks.map(p => p.id)).size).toBe(v.picks.length)
      for (const p of v.picks) { expect(p.why.length).toBeGreaterThan(0); expect(p.examples.length).toBeGreaterThan(10) }
      // The 10th lord always counts toward the top fields.
      const L10 = lab.overview.tenthLord.split(' · ')[0]!
      expect(v.picks.some(p => p.why.some(w => w.includes(`10th lord ${L10}`)))).toBe(true)
      expect(lab.overview.headline.some(h => h.startsWith('Likely fields:'))).toBe(true)
    }
  })

  it('ships every notes section', () => {
    const lab = buildProfessionLab(male, { now: NOW })
    expect(lab.notes.sections.map(s => s.id)).toEqual(NOTES.map(n => n.id))
    expect(lab.notes.cases.length).toBeGreaterThan(3)
  })

  it('puts every class teaching in the notes library, with key notes, mind maps and tables', () => {
    // Every NOTES section is placed in exactly one library section.
    const placed = Object.values(LIBRARY_NOTES).flat()
    expect([...placed].sort()).toEqual(NOTES.map(n => n.id).sort())
    for (const lang of ['en', 'hi'] as const) {
      const lab = buildProfessionLab(male, { now: NOW, lang })
      const lib = lab.library
      expect(lib[0]!.id).toBe('key')
      const all = JSON.stringify(lib)
      for (const n of NOTES) for (const item of n.items) expect(all).toContain(JSON.stringify(item[lang]).slice(1, -1))
      for (const x of CASES) expect(all).toContain(JSON.stringify(x.title[lang]).slice(1, -1))
      const blocks = lib.flatMap(s => s.blocks)
      expect(blocks.filter(b => b.kind === 'mindmap').length).toBeGreaterThanOrEqual(10)
      const nak = blocks.find(b => b.kind === 'table' && b.rows.length === 27)
      expect(nak).toBeTruthy()
      for (const b of blocks) if (b.kind === 'table') for (const r of b.rows) expect(r).toHaveLength(b.head.length)
      expect(new Set(lib.map(s => s.id)).size).toBe(lib.length)
    }
  })

  it('builds the view with charts, dasha and strength data', () => {
    const v = professionLabView(male, NOW)
    expect(v.charts.map(c => c.id)).toContain('D10')
    expect(v.vimshottari.length).toBe(9)
    expect(v.vimshottari[0]!.children![0]!.children![0]!.children).toEqual([])
    expect(v.shadbala).not.toBeNull()
    expect(v.ashtakavarga).not.toBeNull()
    expect(v.currentMd).toBeTruthy()
  })
})

describe('profession lab: Hindi', () => {
  it.each(['male', 'female'] as const)('has no English leaks when lang=hi (%s)', (who) => {
    const lab = buildProfessionLab(who === 'male' ? male : female, { lang: 'hi', now: NOW })
    const leaks = collectStrings(lab).filter(s => LATIN_WORD.test(s) && !ID_LIKE.test(s))
    expect(leaks).toEqual([])
  })
})
