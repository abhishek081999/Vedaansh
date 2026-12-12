// Remedy Workbench engine: gates, verdict, dasha activation, natal-vs-prashna
// karma check, deity layers, gem guard, Aries lens, and Hindi with no English leaks.

import { beforeAll, describe, expect, it } from 'vitest'
import type { ChartOutput, GrahaData } from '@/types/astrology'
import { calculateChart } from '@/lib/engine/calculator'
import { REMEDY_FOCUSES, buildRemedyWorkbench } from '@/lib/engine/remedyWorkbench'
import { ADITYAS, PLANET_KB, REMEDY_GRAHAS, SIGN_ELEMENT, SIGN_GUNA } from '@/lib/engine/remedyWorkbench/knowledge'
import { SIGN_DOMAINS, SIGN_PLANET_FORMS } from '@/lib/engine/remedyWorkbench/deities'
import { CASE_REMEDIES, gradeMantraDay } from '@/lib/engine/remedyWorkbench/mantra'
import { karanaIndex, mantraDayLimbs, type MantraDayLimbs } from '@/lib/engine/remedyWorkbench/mantraMuhurta'
import { aspectsSign } from '@/lib/engine/remedyWorkbench/util'
import { gemPair, gemView } from '@/lib/engine/remedyWorkbench/gems'

const NOW = new Date('2026-12-12T06:00:00Z')

let chart: ChartOutput
let prashna: ChartOutput

beforeAll(async () => {
  chart = await calculateChart({
    name: 'Test', birthDate: '1990-05-15', birthTime: '10:30', utcDate: '1990-05-15', utcTime: '05:00:00',
    birthPlace: 'New Delhi', latitude: 28.61, longitude: 77.21, timezone: 'Asia/Kolkata', gender: 'male',
  })
  prashna = await calculateChart({
    name: 'Prashna', birthDate: '2026-12-12', birthTime: '11:30', utcDate: '2026-12-12', utcTime: '06:00:00',
    birthPlace: 'New Delhi', latitude: 28.61, longitude: 77.21, timezone: 'Asia/Kolkata', gender: 'male',
  })
})

function collectStrings(x: unknown, out: string[] = []): string[] {
  if (typeof x === 'string') out.push(x)
  else if (Array.isArray(x)) x.forEach(v => collectStrings(v, out))
  else if (x && typeof x === 'object') Object.values(x).forEach(v => collectStrings(v, out))
  return out
}

const DEVANAGARI = /[ऀ-ॿ]/
const LATIN_WORD = /[A-Za-z]{4,}/
// Ids, enums (incl. direction ids like 'DOWN') and ISO dates stay English.
const ID_LIKE = /^[a-z_-]+$|^(E|SE|S|SW|W|NW|N|NE|UP|DOWN)$|^\d{4}-\d{2}-\d{2}(T|$)/

describe('remedy workbench: knowledge', () => {
  it('covers all nine grahas with the class japa counts and samidha', () => {
    expect(REMEDY_GRAHAS).toHaveLength(9)
    expect(REMEDY_GRAHAS.map(id => PLANET_KB[id].japa)).toEqual([7000, 11000, 10000, 9000, 19000, 16000, 23000, 18000, 17000])
    expect(PLANET_KB.Sa.samidha.en).toMatch(/Shami/)
    expect(PLANET_KB.Ra.samidha.en).toMatch(/Durva/)
  })

  it('uses the class avatar and Jaimini deity tables', () => {
    expect(PLANET_KB.Su.avatar.en).toBe('Rama')
    expect(PLANET_KB.Mo.avatar.en).toBe('Krishna')
    expect(PLANET_KB.Ma.avatar.en).toBe('Narasimha')
    expect(PLANET_KB.Sa.avatar.en).toBe('Kurma')
    expect(PLANET_KB.Ke.avatar.en).toBe('Matsya')
    expect(PLANET_KB.Ju.jaimini.en).toBe('Shiva')
    expect(PLANET_KB.Ra.jaimini.en).toBe('Durga')
    expect(PLANET_KB.Su.pratyadhi.en).toBe('Rudra')
  })

  it('never sends a puja to the South-West (Nairitya)', () => {
    for (const id of REMEDY_GRAHAS) expect(PLANET_KB[id].direction).not.toBe('SW')
  })

  it('maps sign element and guna', () => {
    expect([1, 5, 9].map(SIGN_ELEMENT)).toEqual(['fire', 'fire', 'fire'])
    expect([4, 8, 12].map(SIGN_ELEMENT)).toEqual(['water', 'water', 'water'])
    expect([1, 2, 3].map(SIGN_GUNA)).toEqual(['rajas', 'tamas', 'sattva'])
  })
})

describe('remedy workbench: diagnosis', () => {
  it('builds every focus with five gates and at most four targets', () => {
    for (const focus of REMEDY_FOCUSES) {
      const wb = buildRemedyWorkbench(chart, { focus, lang: 'en', now: NOW })
      expect(wb.gates.map(g => g.id)).toEqual(['promise', 'capability', 'activation', 'karma', 'guna'])
      expect(wb.targets.length).toBeGreaterThan(0)
      expect(wb.targets.length).toBeLessThanOrEqual(4)
      expect(['give', 'wait', 'endure', 'counsel']).toContain(wb.verdict.id)
      expect(wb.deityLayers.map(l => l.id)).toEqual(['ishta', 'atma', 'dharma', 'guru', 'palan', 'kula', 'gram', 'sthan', 'upasya', 'raksha', 'dasha', 'sankat', 'janma'])
    }
  })

  it('marks the running dasha lords as activated', () => {
    const wb = buildRemedyWorkbench(chart, { focus: 'general', lang: 'en', now: NOW })
    expect(wb.dasha.md).not.toBeNull()
    const md = wb.dasha.md!.lord
    const t = wb.targets.find(x => x.id === md)
    expect(t?.activated).toBe(true)
    expect(t?.roles.join(' ')).toMatch(/Mahadasha/)
  })

  it('flags the same-planet antardasha as a platform period and points past it', () => {
    const md = chart.dashas.vimshottari[0]!
    const first = md.children[0]!
    // Pick a moment inside MD-of-X / AD-of-X (the first antardasha of any mahadasha is its own).
    const at = new Date((new Date(first.start).getTime() + new Date(first.end).getTime()) / 2)
    const wb = buildRemedyWorkbench(chart, { focus: 'general', lang: 'en', now: at })
    expect(wb.dasha.platform).toBe(true)
    expect(wb.dasha.nextWindow?.start).toBe(new Date(first.end).toISOString().slice(0, 10))
    expect(wb.verdict.id === 'endure' || wb.verdict.id === 'counsel').toBe(true)
  })

  it('takes the target gem verdict from the gem desk; never "wear" from 3/6/8/12', () => {
    for (const focus of REMEDY_FOCUSES) {
      const wb = buildRemedyWorkbench(chart, { focus, lang: 'en', now: NOW })
      for (const t of wb.targets) {
        const row = wb.gems.rows.find(r => r.id === t.id)!
        expect(t.gem.allowed).toBe(row.status === 'wear' || (row.status === 'dasha' && row.dashaNow))
        if ([3, 6, 8, 12].includes(t.house)) expect(row.status).not.toBe('wear')
      }
    }
  })

  it('reads the Ishta devata from the 12th from Karakamsha', () => {
    const wb = buildRemedyWorkbench(chart, { focus: 'spiritual', lang: 'en', now: NOW })
    const ishta = wb.deityLayers.find(l => l.id === 'ishta')!
    expect(ishta.deity).toBeTruthy()
    expect(ishta.basis).toMatch(/Karakamsha/)
    expect(wb.deityLayers.find(l => l.id === 'kula')!.deity).toBeNull()
  })

  it('reads Ishta and Dharma from the 12th and 9th of Karakamsha in D9, Atma from the 12th of the AK in D1', () => {
    const wb = buildRemedyWorkbench(chart, { focus: 'spiritual', lang: 'en', now: NOW })
    const ak = chart.karakas.AK
    const d9 = chart.vargas.D9!
    const kk = d9.find(g => g.id === ak)!.rashi
    const sign = (n: number) => ['Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo', 'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces'][((n - 1) % 12 + 12) % 12]
    const layer = (id: string) => wb.deityLayers.find(l => l.id === id)!
    expect(layer('ishta').basis).toContain(`12th is ${sign(kk + 11)}`)
    expect(layer('dharma').basis).toContain(`9th is ${sign(kk + 8)}`)
    const akD1 = chart.grahas.find(g => g.id === ak)!.rashi
    expect(layer('atma').sign).toBe(sign(akD1 + 11))
    for (const id of ['ishta', 'atma', 'dharma', 'guru', 'palan', 'upasya', 'raksha']) {
      expect(layer(id).domain, id).toBeTruthy()
    }
  })

  it('compares natal and prashna only when a prashna is given', () => {
    expect(buildRemedyWorkbench(chart, { focus: 'health', lang: 'en', now: NOW }).karma).toBeNull()
    const wb = buildRemedyWorkbench(chart, { focus: 'health', lang: 'en', now: NOW, prashna, prashnaAt: NOW })
    expect(wb.karma).not.toBeNull()
    expect(wb.karma!.matches.length).toBeGreaterThanOrEqual(5)
    expect(['this_life', 'past_life', 'mixed']).toContain(wb.karma!.verdict)
    expect(wb.karma!.prashnaAt).toBe(NOW.toISOString())
  })

  it('a prashna that is the birth chart itself reads as this life\'s karma', () => {
    const wb = buildRemedyWorkbench(chart, { focus: 'health', lang: 'en', now: NOW, prashna: chart })
    expect(wb.karma!.verdict).toBe('this_life')
    expect(wb.verdict.id === 'endure' || wb.verdict.id === 'counsel').toBe(true)
  })

  it('shows the Aries lens only when Aries is occupied or rising', () => {
    const wb = buildRemedyWorkbench(chart, { focus: 'general', lang: 'en', now: NOW })
    const ariesOccupied = chart.grahas.some(g => ['Su', 'Mo', 'Ma', 'Me', 'Ju', 'Ve', 'Sa', 'Ra', 'Ke'].includes(g.id) && g.rashi === 1) || chart.lagnas.ascRashi === 1
    expect(Boolean(wb.aries)).toBe(ariesOccupied)

    const sunInAries: ChartOutput = {
      ...chart,
      grahas: chart.grahas.map((g): GrahaData => (g.id === 'Su' ? { ...g, rashi: 1 } : g)),
    }
    const lens = buildRemedyWorkbench(sunInAries, { focus: 'general', lang: 'en', now: NOW }).aries!
    expect(lens).toHaveLength(7)
    expect(lens.find(e => e.id === 'aryaman')!.focus).toBe(true)
    expect(buildRemedyWorkbench(sunInAries, { focus: 'general', lang: 'en', now: NOW }).lessons.join(' ')).toMatch(/Aryaman/)
  })
})

describe('remedy workbench: Adityas and reference', () => {
  it('keys the 12 Adityas to the Sun\'s sign, Aries = Aryaman (solar Vaishakha)', () => {
    expect(ADITYAS).toHaveLength(12)
    expect(ADITYAS[0].name.en).toBe('Aryaman')
    expect(ADITYAS[0].month.en).toBe('Vaishakha')
    expect(new Set(ADITYAS.map(a => a.name.en)).size).toBe(12)
  })

  it('names the natal Aditya and the current month\'s Aditya', () => {
    const sun = chart.grahas.find(g => g.id === 'Su')!
    const plain = buildRemedyWorkbench(chart, { focus: 'general', lang: 'en', now: NOW })
    expect(plain.aditya.natal.name).toBe(ADITYAS[sun.rashi - 1].name.en)
    expect(plain.aditya.current).toBeNull()

    const pSun = prashna.grahas.find(g => g.id === 'Su')!
    const withPrashna = buildRemedyWorkbench(chart, { focus: 'general', lang: 'en', now: NOW, prashna })
    expect(withPrashna.aditya.current!.name).toBe(ADITYAS[pSun.rashi - 1].name.en)

    const live = buildRemedyWorkbench(chart, { focus: 'general', lang: 'en', now: NOW, prashna, currentSunRashi: 1 })
    expect(live.aditya.current!.name).toBe('Aryaman')
  })

  it('carries avatars (Lagna = Kalki), belpatra rules and sources', () => {
    const r = buildRemedyWorkbench(chart, { focus: 'general', lang: 'en', now: NOW }).reference
    expect(r.avatars).toHaveLength(10)
    expect(r.avatars.at(-1)!.avatar).toMatch(/Kalki/)
    expect(r.adityas).toHaveLength(12)
    expect(r.belpatra.join(' ')).toMatch(/Monday/)
    expect(r.sources).toContain('Agni Purana')
    expect(r.verify).toMatch(/110/)
  })

  it('points health and past-karma readings to the Kota Chakra', () => {
    const kota = (focus: 'health' | 'career') => buildRemedyWorkbench(chart, { focus, lang: 'en', now: NOW }).lessons.some(l => /Kota Chakra/.test(l))
    expect(kota('health')).toBe(true)
    expect(kota('career')).toBe(false)
  })
})

describe('remedy workbench: deity forms and class checks', () => {
  it('has a spiritual field for all 12 signs and the taught Pisces forms', () => {
    expect(SIGN_DOMAINS).toHaveLength(12)
    expect(SIGN_DOMAINS[11]!.domain.en).toMatch(/Vaishnava/)
    expect(SIGN_PLANET_FORMS[12]!.Sa!.en).toMatch(/Badri Narayan/)
    expect(SIGN_PLANET_FORMS[3]!.Ke!.en).toMatch(/Neel Saraswati/)
    expect(SIGN_DOMAINS.filter(d => !d.taught).length).toBe(3)
  })

  it('uses the taught form when the planet sits in the sign, and marks other pairs derived', () => {
    const ak = chart.karakas.AK
    const kk = chart.vargas.D9!.find(g => g.id === ak)!.rashi
    const twelfth = ((kk + 10) % 12) + 1
    // Put Saturn alone in the Ishta sign of D9 → taught (Pisces) or derived otherwise.
    const d9 = chart.vargas.D9!.map(g => (g.id === 'Sa' ? { ...g, rashi: twelfth as typeof g.rashi } : g.rashi === twelfth ? { ...g, rashi: (((twelfth) % 12) + 1) as typeof g.rashi } : g))
    const moved = { ...chart, vargas: { ...chart.vargas, D9: d9 } }
    const ishta = buildRemedyWorkbench(moved, { focus: 'spiritual', lang: 'en', now: NOW }).deityLayers.find(l => l.id === 'ishta')!
    const sat = ishta.forms.find(f => f.planet === 'Saturn')!
    expect(sat).toBeTruthy()
    expect(sat.derived).toBe(!SIGN_PLANET_FORMS[twelfth]?.Sa)
  })

  it('gives an empty sign its aspects and lord', () => {
    const wb = buildRemedyWorkbench(chart, { focus: 'general', lang: 'en', now: NOW })
    const empty = wb.deityLayers.find(l => l.domain && l.forms.length === 0)
    if (empty) expect(empty.notes.join(' ')).toMatch(/Aspects: .*Lord /)
  })

  it('reports diksha vs jnana yoga with reasons', () => {
    const g = buildRemedyWorkbench(chart, { focus: 'spiritual', lang: 'en', now: NOW }).guru
    expect(['supported', 'mentor']).toContain(g.diksha)
    expect(g.notes[0]).toMatch(/9th lord/)
  })

  it('turns "give" into "balance first" when random remedies were done', () => {
    const plain = buildRemedyWorkbench(chart, { focus: 'career', lang: 'en', now: NOW })
    const prior = buildRemedyWorkbench(chart, { focus: 'career', lang: 'en', now: NOW, priorRemedies: true })
    if (plain.verdict.id === 'give') expect(prior.verdict.id).toBe('balance')
    else expect(prior.verdict.id).toBe(plain.verdict.id)
    expect(prior.lessons.join(' ')).toMatch(/balancing first/)
  })

  it('flags bandhan yoga when 2, 6, 8 and 12 are all occupied', () => {
    const asc = chart.lagnas.ascRashi
    const at = (h: number) => (((asc - 1 + h - 1) % 12) + 1) as typeof asc
    const placed: Record<string, number> = { Su: 2, Mo: 6, Ma: 8, Me: 12 }
    const bound = { ...chart, grahas: chart.grahas.map(g => (placed[g.id] ? { ...g, rashi: at(placed[g.id]!) } : { ...g, rashi: at(3) })) }
    expect(buildRemedyWorkbench(bound, { focus: 'general', lang: 'en', now: NOW }).lessons.join(' ')).toMatch(/Bandhan yoga/)
  })

  it('carries the new reference blocks', () => {
    const r = buildRemedyWorkbench(chart, { focus: 'general', lang: 'en', now: NOW }).reference
    expect(r.panchayatan).toHaveLength(5)
    expect(r.signDomains).toHaveLength(12)
    expect(r.signForms.length).toBeGreaterThan(40)
    expect(r.deityPrinciples.join(' ')).toMatch(/Mahavidya/)
    expect(r.steps).toHaveLength(9)
  })
})

const wrap12 = (n: number) => ((((n - 1) % 12) + 12) % 12) + 1
const en = (x: { en: string }) => x.en
const day = (o: Partial<MantraDayLimbs>): MantraDayLimbs => ({ date: '2026-12-14', vara: 1, tithi: 2, nakshatra: 0, yoga: 2, karana: 1, amanta: 8, ...o })

describe('remedy workbench: mantra class', () => {
  it('gives Rahu and Ketu only the 7th aspect', () => {
    expect(aspectsSign('Ra', 1, 7)).toBe(true)
    expect(aspectsSign('Ra', 1, 5)).toBe(false)
    expect(aspectsSign('Ke', 1, 9)).toBe(false)
    expect(aspectsSign('Ju', 1, 5)).toBe(true)
  })

  it('reads mantra fitness factor by factor', () => {
    const m = buildRemedyWorkbench(chart, { focus: 'spiritual', lang: 'en', now: NOW }).mantra
    const ids = m.patra.checks.map(c => c.id)
    for (const id of ['fifth', 'fifth_navamsha', 'ninth', 'twelfth', 'eighth', 'lagna', 'moon', 'saturn', 'jupiter_venus', 'speech', 'd20', 'dasha']) expect(ids).toContain(id)
    expect(['ready', 'build', 'not_now']).toContain(m.patra.verdict)
    expect(m.upasana?.upasana).toBeTruthy()
  })

  it('marks deity-name rashis 6/8/12 from the Moon', () => {
    const m = buildRemedyWorkbench(chart, { focus: 'general', lang: 'en', now: NOW }).mantra
    const moon = chart.grahas.find(g => g.id === 'Mo')!.rashi
    expect(m.akshara.rows).toHaveLength(12)
    expect(m.akshara.rows.filter(r => r.status === 'own')).toHaveLength(1)
    for (const k of [6, 8, 12]) expect(m.akshara.rows[wrap12(moon + k - 1) - 1]!.status).toBe('dusthana')
  })

  it('grades the start day by tithi, vara, nakshatra, yoga and karana', () => {
    expect(gradeMantraDay(day({}), en).grade).toBe('best')
    expect(gradeMantraDay(day({ yoga: 1 }), en).grade).toBe('good')
    expect(gradeMantraDay(day({ tithi: 4 }), en).grade).toBe('avoid')
    expect(gradeMantraDay(day({ tithi: 24 }), en).grade).toBe('avoid')
    expect(gradeMantraDay(day({ vara: 6 }), en).grade).toBe('avoid')
    expect(gradeMantraDay(day({ vara: 4, nakshatra: 7, tithi: 1 }), en).notes.join(' ')).toMatch(/Guru-Pushya/)
    const akshaya = gradeMantraDay(day({ amanta: 1, tithi: 3, vara: 6 }), en)
    expect(akshaya.grade).toBe('best')
    expect(akshaya.notes.join(' ')).toMatch(/Akshaya Tritiya/)
  })

  it('maps karanas from the half-tithi', () => {
    expect(karanaIndex(0)).toBe(0)
    expect(karanaIndex(6)).toBe(1)
    expect(karanaIndex(48)).toBe(1)
    expect(karanaIndex(342)).toBe(8)
    expect(karanaIndex(354)).toBe(10)
  })

  it('computes real panchang limbs at sunrise', () => {
    const d = mantraDayLimbs('2026-12-12', 28.61, 77.21, 'Asia/Kolkata', chart.meta.settings.ayanamsha)
    expect(d.vara).toBe(6)
    expect(d.tithi).toBeGreaterThanOrEqual(1)
    expect(d.tithi).toBeLessThanOrEqual(30)
    expect(d.nakshatra).toBeLessThan(27)
    expect(d.yoga).toBeLessThanOrEqual(27)
    const wb = buildRemedyWorkbench(chart, { focus: 'general', lang: 'en', now: NOW, mantraDays: [d] })
    expect(wb.mantra.days?.today?.date).toBe('2026-12-12')
  })

  it('lists remedy windows and the double transit on the 9th', () => {
    const ninth = wrap12(chart.lagnas.ascRashi + 8)
    const w = buildRemedyWorkbench(chart, { focus: 'general', lang: 'en', now: NOW, transitAt: () => ({ Ju: ninth, Sa: ninth }) }).windows
    expect(w.items.length).toBeLessThanOrEqual(6)
    for (const it of w.items) expect(it.doubleTransit).toBe(true)
    expect(w.notes.join(' ')).toMatch(/double transit/)
  })

  it('applies the class case rules', () => {
    const asc = chart.lagnas.ascRashi
    const moved = (id: string, rashi: number): ChartOutput => ({ ...chart, grahas: chart.grahas.map(g => (g.id === id ? { ...g, rashi } as GrahaData : g)) })
    expect(buildRemedyWorkbench(moved('Sa', wrap12(asc + 1)), { focus: 'general', lang: 'en', now: NOW }).lessons.join(' ')).toMatch(/fasting/)
    expect(buildRemedyWorkbench(moved('Ke', asc), { focus: 'general', lang: 'en', now: NOW }).lessons.join(' ')).toMatch(/Baglamukhi/)
    const ve = chart.grahas.find(g => g.id === 'Ve')!.rashi
    expect(buildRemedyWorkbench(moved('Ke', ve), { focus: 'general', lang: 'en', now: NOW }).lessons.join(' ')).toMatch(/come quickly and go quickly/)
    expect(CASE_REMEDIES.length).toBeGreaterThanOrEqual(14)
    const m = buildRemedyWorkbench(chart, { focus: 'general', lang: 'en', now: NOW }).mantra
    expect(m.patra.method.join(' ')).toMatch(/karakamsha/)
    expect(m.reference.siddhis.join(' ')).toMatch(/Anima/)
    const r = buildRemedyWorkbench(chart, { focus: 'general', lang: 'en', now: NOW }).reference
    expect(r.quick.join(' ')).toMatch(/right foot/)
    expect(r.counsel.join(' ')).toMatch(/Vashikaran only between husband and wife/)
  })
})

describe('remedy workbench: gem and daan class', () => {
  it('pairs gems as taught: an enemy on either side is a clash', () => {
    expect(gemPair('Su', 'Ve')).toBe('enemy')
    expect(gemPair('Me', 'Sa')).toBe('friend')
    expect(gemPair('Ju', 'Me')).toBe('enemy')
    expect(gemView('Mo', 'Su')).toBe('neutral')
    expect(gemView('Ma', 'Mo')).toBe('neutral')
    expect(gemView('Me', 'Su')).toBe('neutral')
    expect(gemPair('Ra', 'Ju')).toBe('enemy')
    expect(gemPair('Ke', 'Ve')).toBe('friend')
  })

  it('reads the gem desk from lordship and placement', () => {
    const wb = buildRemedyWorkbench(chart, { focus: 'general', lang: 'en', now: NOW })
    expect(wb.gems.rows.map(r => r.japa)).toEqual([7000, 11000, 10000, 8000, 19000, 11000, 23000, 18000, 7000])
    for (const r of wb.gems.rows) {
      if (r.id === 'Ra' || r.id === 'Ke') { expect(['node', 'dasha']).toContain(r.status); continue }
      const good = r.owns.some(h => [1, 5, 9].includes(h))
      const bad = !good && r.owns.some(h => [6, 8, 12].includes(h))
      if (bad) expect(r.status).toBe('avoid')
      if (good) expect(['wear', 'dasha']).toContain(r.status)
    }
    expect(wb.gems.rows.find(r => r.id === 'Ve')!.metal).toMatch(/Yellow gold/)
    expect(wb.gems.matrix.cells).toHaveLength(9)
    expect(wb.gems.notes.join(' ')).toMatch(/D1 only/)
    expect(wb.gems.method.join(' ')).toMatch(/108/)
  })

  it('cuts coral triangular only when Mars owns and sits in a trikona', () => {
    const asc = chart.lagnas.ascRashi
    const marsOwns = buildRemedyWorkbench(chart, { focus: 'general', lang: 'en', now: NOW }).gems.rows.find(r => r.id === 'Ma')!.owns
    const own = [1, 5, 9].find(h => marsOwns.includes(h))
    const moved = (rashi: number): ChartOutput => ({ ...chart, grahas: chart.grahas.map(g => (g.id === 'Ma' ? { ...g, rashi } as GrahaData : g)) })
    const shapeAt = (h: number) => buildRemedyWorkbench(moved(wrap12(asc + h - 1)), { focus: 'general', lang: 'en', now: NOW }).gems.rows.find(r => r.id === 'Ma')!.shape
    expect(shapeAt(2)).toMatch(/^Oval/)
    if (own) expect(shapeAt(own)).toMatch(/^Triangular/)
  })

  it('lists roots, baths, daan and the class reference', () => {
    const wb = buildRemedyWorkbench(chart, { focus: 'general', lang: 'en', now: NOW })
    expect(wb.upay.rows).toHaveLength(9)
    expect(wb.upay.rows.find(r => r.id === 'Ke')!.root).toMatch(/Ashwagandha/)
    expect(wb.upay.rows.find(r => r.id === 'Me')!.daan).toMatch(/kinnar/)
    expect(wb.upay.baths.length).toBeGreaterThanOrEqual(4)
    expect(wb.upay.daanRules.join(' ')).toMatch(/dakshina/)
    expect(wb.reference.shraps).toHaveLength(9)
    expect(wb.reference.clientRules.join(' ')).toMatch(/Never tell anyone the mantra/)
    expect(wb.reference.areas.join(' ')).toMatch(/Mars remedy/)
    expect(wb.reference.festival.join(' ')).toMatch(/7 parikramas/)
  })

  it('carries the mantra texts, planet mantras and notes-only items', () => {
    const wb = buildRemedyWorkbench(chart, { focus: 'general', lang: 'en', now: NOW })
    const ids = wb.texts.map(g => g.id)
    expect(ids).toEqual(['rashi', 'nakshatra', 'vedic', 'ganesha', 'shiva', 'karma', 'roots'])
    expect(wb.texts.find(g => g.id === 'rashi')!.items).toHaveLength(12)
    expect(wb.texts.flatMap(g => g.items).find(x => /Magha/.test(x.name))!.text).toMatch(/पितृभ्यः/)
    expect(wb.texts.flatMap(g => g.items).some(x => x.heard)).toBe(true)
    expect(wb.gems.rows.find(r => r.id === 'Sa')!.mantra.beej).toBe('ॐ शं शनैश्चराय नमः')
    expect(wb.gems.rows.find(r => r.id === 'Ra')!.mantra.namaskar).toMatch(/सिंहिकागर्भसम्भूतं/)
    expect(wb.gems.rows.find(r => r.id === 'Su')!.substitute).toMatch(/garnet/)
    expect(wb.gems.method.join(' ')).toMatch(/ashtadhatu is an alloy of eight metals/)
    expect(wb.reference.ladder).toHaveLength(6)
    expect(wb.reference.healthCases).toHaveLength(5)
    expect(wb.reference.comingTopics.length).toBeGreaterThan(0)
  })

  it('carries the 108-day vow, the health-reading lessons and the new case remedies', () => {
    const wb = buildRemedyWorkbench(chart, { focus: 'general', lang: 'en', now: NOW })
    expect(wb.reference.sankalpa.join(' ')).toMatch(/108 days/)
    expect(wb.reference.healthReading.join(' ')).toMatch(/D20/)
    expect(wb.reference.healthVargas).toHaveLength(7)
    expect(wb.reference.bodyMap).toHaveLength(8)
    expect(wb.reference.bodyMap.some(b => /Nerves/.test(b.body))).toBe(true)
    const cases = wb.reference.cases.map(c => c.problem + ' ' + c.remedy).join(' ')
    expect(cases).toMatch(/turmeric tilak/)
    expect(cases).toMatch(/Not Hanuman/)
    expect(cases).toMatch(/Vishnu Sahasranama/)
  })
})

describe('remedy workbench: Hindi', () => {
  it('keeps ids and numbers, translates text', () => {
    const en = buildRemedyWorkbench(chart, { focus: 'marriage', lang: 'en', now: NOW, prashna })
    const hi = buildRemedyWorkbench(chart, { focus: 'marriage', lang: 'hi', now: NOW, prashna })
    expect(hi.targets.map(t => [t.id, t.house, t.activated, t.practice.japa])).toEqual(en.targets.map(t => [t.id, t.house, t.activated, t.practice.japa]))
    expect(hi.verdict.id).toBe(en.verdict.id)
    expect(hi.gates.map(g => g.status)).toEqual(en.gates.map(g => g.status))
  })

  it('has no English leaks when lang=hi, for every focus', () => {
    const leaks: string[] = []
    for (const focus of REMEDY_FOCUSES) {
      const mantraDays = [day({}), day({ date: '2026-12-15', vara: 2, tithi: 23, amanta: 4, karana: 7 })]
      const hi = buildRemedyWorkbench(chart, { focus, lang: 'hi', now: NOW, prashna, mantraDays, transitAt: () => ({ Ju: 1, Sa: 1 }) })
      const all = collectStrings(hi)
      leaks.push(
        ...all.filter(s => !ID_LIKE.test(s)).filter(s => LATIN_WORD.test(s) && !DEVANAGARI.test(s)),
        ...all.filter(s => DEVANAGARI.test(s) && LATIN_WORD.test(s)),
      )
    }
    expect([...new Set(leaks)], `English leaks:\n${[...new Set(leaks)].join('\n')}`).toEqual([])
  })
})

describe('remedy workbench: remedies by problem', () => {
  it('lists the six problem areas with deities, giving rules and doshas', () => {
    const p = buildRemedyWorkbench(chart, { focus: 'general', lang: 'en', now: NOW }).problems
    expect(p.areas.map(a => a.id)).toEqual(['career', 'finance', 'property', 'marriage', 'health', 'legal'])
    const all = p.areas.flatMap(a => a.rows.map(r => `${r.deity} ${r.remedy}`)).join(' ')
    for (const re of [/Varaha/, /Dhanvantari/, /Katyayani/, /Vijaya Sukta/, /Mritasanjivani/, /Kubera/, /Kal Bhairav Ashtakam/]) expect(all).toMatch(re)
    expect(p.giving.join(' ')).toMatch(/42 days/)
    expect(p.direction.join(' ')).toMatch(/east/)
    expect(p.doshas.map(d => d.id)).toEqual(['pitru', 'matru', 'sarpa', 'guru', 'brahmin', 'stri'])
    expect(p.summary).toHaveLength(30)
    expect(p.summary.find(r => r.problem === 'Weak Rahu')!.deity).toBe('Shiva + Bhairav')
  })

  it('computes odd minimum days for every house from the chart', () => {
    const p = buildRemedyWorkbench(chart, { focus: 'general', lang: 'en', now: NOW }).problems
    expect(p.days.map(d => d.house)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12])
    for (const d of p.days) for (const n of d.days) expect(n % 2).toBe(1)
  })

  it('flags a weak Jupiter, lending, and doshas from placements', () => {
    const asc = chart.lagnas.ascRashi
    const sign = (h: number) => (((asc + h - 2) % 12) + 12) % 12 + 1
    const moved = {
      ...chart,
      grahas: chart.grahas.map(g =>
        g.id === 'Ju' ? { ...g, rashi: sign(6), isRetro: true }
        : g.id === 'Ra' ? { ...g, rashi: sign(5) }
        : g.id === 'Ve' ? { ...g, rashi: sign(5) }
        : g),
    } as typeof chart
    const p = buildRemedyWorkbench(moved, { focus: 'general', lang: 'en', now: NOW }).problems
    expect(p.jupiter.weak).toBe(true)
    expect(p.jupiter.note).toMatch(/108 days/)
    expect(p.lending).toMatch(/Jupiter/)
    expect(p.doshas.find(d => d.id === 'sarpa')!.level).not.toBe('clear')
    expect(p.doshas.find(d => d.id === 'stri')!.signs.join(' ')).toMatch(/Venus with Rahu/)
  })
})

describe('remedy workbench: notes', () => {
  it('gathers every class topic in one place', () => {
    const n = buildRemedyWorkbench(chart, { focus: 'general', lang: 'en', now: NOW }).notes
    expect(n.sections.map(s => s.id)).toEqual(['basics', 'giving', 'deities', 'signs', 'planets', 'mantra', 'texts', 'gems', 'problems', 'cases', 'doshas', 'chart', 'other'])
    const all = n.sections.flatMap(s => s.groups.flatMap(g => g.items)).join('\n')
    expect(n.count).toBe(n.sections.reduce((a, s) => a + s.groups.reduce((b, g) => b + g.items.length, 0), 0))
    for (const re of [/108 days/, /Varaha/, /Kanya pujan/, /Shiva \+ Bhairav/, /Aryaman/, /Belpatra|bel/i, /Ring finger/, /Mool shanti/, /42 days/, /Ketu in Ashlesha/, /by paksha/, /Bandhan yoga/, /Coral is triangular/]) expect(all).toMatch(re)
    for (const s of n.sections) for (const g of s.groups) expect(g.items.length).toBeGreaterThan(0)
  })

  it('does not depend on the chart', () => {
    const a = buildRemedyWorkbench(chart, { focus: 'general', lang: 'en', now: NOW }).notes
    const b = buildRemedyWorkbench(chart, { focus: 'health', lang: 'en', now: new Date('2027-06-01T00:00:00Z') }).notes
    expect(b).toEqual(a)
  })
})
