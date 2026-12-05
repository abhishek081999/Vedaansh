// Seven-chakra engine: mapping, scoring bounds, transit and dasha effects,
// pattern, Moon-of-the-day, remedies, and Hindi output with no English leaks.

import { beforeAll, describe, expect, it } from 'vitest'
import type { ChartOutput } from '@/types/astrology'
import { calculateChart } from '@/lib/engine/calculator'
import {
  CHAKRA_ORDER,
  CHAKRA_STATIC,
  analyzeSevenChakras,
  chakraForSign,
  runningDashaLords,
  type ChakraTransitGraha,
} from '@/lib/engine/sevenChakras'
import { wholeSignHouseSign } from '@/lib/engine/houses'

const AT = new Date('2026-12-05T06:00:00Z')

const TRANSIT: ChakraTransitGraha[] = [
  { id: 'Su', rashi: 8 },
  { id: 'Mo', rashi: 2 },
  { id: 'Ma', rashi: 9 },
  { id: 'Me', rashi: 8 },
  { id: 'Ju', rashi: 4 },
  { id: 'Ve', rashi: 7 },
  { id: 'Sa', rashi: 12, isRetro: false },
  { id: 'Ra', rashi: 11 },
  { id: 'Ke', rashi: 5 },
]

let chart: ChartOutput

beforeAll(async () => {
  chart = await calculateChart({
    name: 'Aarav',
    birthDate: '1990-05-15',
    birthTime: '10:30',
    utcDate: '1990-05-15',
    utcTime: '05:00:00',
    birthPlace: 'New Delhi',
    latitude: 28.61,
    longitude: 77.21,
    timezone: 'Asia/Kolkata',
    gender: 'male',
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
// Ids and enums (chakra ids, reason codes, dignities like great_enemy) and ISO dates stay English.
const ID_LIKE = /^[a-z_-]+$|^\d{4}-\d{2}-\d{2}T/

describe('seven chakras: mapping', () => {
  it('uses the tantric sign ladder, each sign in exactly one lower chakra', () => {
    expect(CHAKRA_STATIC.muladhara.rulers).toEqual(['Sa'])
    expect(CHAKRA_STATIC.svadhisthana.rulers).toEqual(['Ju'])
    expect(CHAKRA_STATIC.manipura.rulers).toEqual(['Ma'])
    expect(CHAKRA_STATIC.anahata.rulers).toEqual(['Ve'])
    expect(CHAKRA_STATIC.vishuddha.rulers).toEqual(['Me'])
    expect(CHAKRA_STATIC.ajna.rulers).toEqual(['Su', 'Mo'])
    const signs = CHAKRA_ORDER.filter(id => id !== 'sahasrara').flatMap(id => CHAKRA_STATIC[id].signs)
    expect([...signs].sort((a, b) => a - b)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12])
  })

  it('maps the Moon sign to its chakra', () => {
    expect(chakraForSign(10)).toBe('muladhara')
    expect(chakraForSign(12)).toBe('svadhisthana')
    expect(chakraForSign(8)).toBe('manipura')
    expect(chakraForSign(2)).toBe('anahata')
    expect(chakraForSign(6)).toBe('vishuddha')
    expect(chakraForSign(4)).toBe('ajna')
  })
})

describe('seven chakras: natal reading', () => {
  it('returns seven chakras in order with scores in 0–100 and reasons', () => {
    const r = analyzeSevenChakras(chart, { at: AT })
    expect(r.chakras.map(c => c.id)).toEqual([...CHAKRA_ORDER])
    for (const c of r.chakras) {
      expect(c.natal).toBeGreaterThanOrEqual(0)
      expect(c.natal).toBeLessThanOrEqual(100)
      expect(c.total).toBeGreaterThanOrEqual(0)
      expect(c.total).toBeLessThanOrEqual(100)
      expect(c.transitDelta).toBe(0)
      expect(c.reasons.length).toBeGreaterThan(0)
      expect(c.summary.length).toBeGreaterThan(10)
    }
    expect(r.hasTransit).toBe(false)
    expect(r.moonToday).toBeNull()
    expect(r.mappingSource).toMatch(/Light on Life/)
  })

  it('natal score equals 50 plus the natal reason deltas (clamped)', () => {
    const r = analyzeSevenChakras(chart, { at: AT })
    for (const c of r.chakras) {
      const sum = c.reasons.filter(x => x.source === 'natal').reduce((s, x) => s + x.delta, 0)
      expect(c.natal).toBe(Math.round(Math.min(100, Math.max(0, 50 + sum))))
    }
  })

  it('seats Sahasrara in the natal 12th sign with Ketu and the Lagna lord', () => {
    const r = analyzeSevenChakras(chart, { at: AT })
    const crown = r.chakras.find(c => c.id === 'sahasrara')!
    expect(crown.signs).toEqual([wholeSignHouseSign(chart.lagnas.ascRashi, 12)])
    expect(crown.rulers[0]).toBe('Ke')
  })

  it('quotes Shadbala in rupas against the BPHS minimum', () => {
    const r = analyzeSevenChakras(chart, { at: AT })
    const sb = r.chakras.flatMap(c => c.reasons).find(x => x.code === 'ruler-shadbala')
    expect(sb?.text).toMatch(/rupas of Shadbala against the BPHS minimum of \d/)
  })
})

describe('seven chakras: transit and dasha', () => {
  it('adds transit reasons and the Moon of the day', () => {
    const r = analyzeSevenChakras(chart, { at: AT, transit: TRANSIT })
    expect(r.hasTransit).toBe(true)
    expect(r.chakras.some(c => c.transitDelta !== 0)).toBe(true)
    for (const c of r.chakras) expect(Math.abs(c.transitDelta)).toBeLessThanOrEqual(25)
    expect(r.moonToday?.chakraId).toBe('anahata') // Moon in Taurus
    expect(r.moonToday?.text).toMatch(/Taurus/)
  })

  it('Jupiter transiting a chakra sign lifts it; Saturn there drains it', () => {
    const base = analyzeSevenChakras(chart, { at: AT, transit: [] })
    const withJu = analyzeSevenChakras(chart, { at: AT, transit: [{ id: 'Ju', rashi: 2 }] })
    const withSa = analyzeSevenChakras(chart, { at: AT, transit: [{ id: 'Sa', rashi: 2 }] })
    const heart = (x: typeof base) => x.chakras.find(c => c.id === 'anahata')!.transitDelta
    expect(heart(base)).toBe(0)
    expect(heart(withJu)).toBeGreaterThan(0)
    expect(heart(withSa)).toBeLessThan(0)
  })

  it('boosts the chakra the running Mahadasha lord activates (nodes via their natal sign)', () => {
    const lords = runningDashaLords(chart, AT)
    expect(lords.maha).not.toBeNull()
    const r = analyzeSevenChakras(chart, { at: AT })
    const natalSign = chart.grahas.find(g => g.id === lords.maha)!.rashi
    const isNode = lords.maha === 'Ra' || lords.maha === 'Ke'
    const hit = r.chakras.filter(c =>
      c.rulers.includes(lords.maha!) || (isNode && c.id !== 'sahasrara' && c.signs.includes(natalSign)))
    expect(hit.length).toBeGreaterThan(0)
    for (const c of hit) {
      const d = c.reasons.find(x => x.code === 'dasha-maha')
      expect(d?.delta).toBe(8)
    }
    for (const c of r.chakras.filter(x => !hit.includes(x))) {
      expect(c.reasons.some(x => x.code === 'dasha-maha')).toBe(false)
    }
  })
})

describe('seven chakras: pattern and remedies', () => {
  it('names a pattern and its weakest and strongest chakra', () => {
    const r = analyzeSevenChakras(chart, { at: AT, transit: TRANSIT })
    const totals = r.chakras.map(c => c.total)
    expect(r.chakras.find(c => c.id === r.pattern.weakest)!.total).toBe(Math.min(...totals))
    expect(r.chakras.find(c => c.id === r.pattern.strongest)!.total).toBe(Math.max(...totals))
    expect(r.pattern.title.length).toBeGreaterThan(3)
  })

  it('orders remedies weakest first with bija, timing and practice', () => {
    const r = analyzeSevenChakras(chart, { at: AT, transit: TRANSIT })
    expect(r.remedies).toHaveLength(7)
    expect(r.remedies[0].chakraId).toBe(r.pattern.weakest)
    const root = r.remedies.find(x => x.chakraId === 'muladhara')!
    expect(root.bija).toBe('LAM')
    expect(root.weekdays).toEqual([6])
    expect(root.timing).toMatch(/Saturday/)
    expect(r.remedies.find(x => x.chakraId === 'sahasrara')!.timing).toMatch(/Brahma muhurta/)
  })
})

describe('seven chakras: v2 (D9 check, body links, dasha map)', () => {
  it('compares each non-node ruler in D1 and D9 and names a verdict', () => {
    const r = analyzeSevenChakras(chart, { at: AT })
    const d9 = chart.vargas.D9
    for (const c of r.chakras) {
      if (!c.navamsha) {
        expect(c.rulers.every(g => g === 'Ra' || g === 'Ke')).toBe(true)
        continue
      }
      expect(['firm', 'hollow', 'hidden', 'fragile', 'steady']).toContain(c.navamsha.verdict)
      expect(c.navamsha.text.length).toBeGreaterThan(20)
      for (const x of c.navamsha.rulers) {
        const v = d9.find(g => g.id === x.graha)!
        expect(x.d9Rashi).toBe(v.rashi)
        expect(x.d9).toBe(v.dignity)
        expect(x.vargottama).toBe(v.rashi === chart.grahas.find(g => g.id === x.graha)!.rashi)
      }
    }
    // Ajna has two rulers, both read.
    expect(r.chakras.find(c => c.id === 'ajna')!.navamsha!.rulers.map(x => x.graha)).toEqual(['Su', 'Mo'])
  })

  it('scores D9 as a natal reason, at most one per ruler', () => {
    const r = analyzeSevenChakras(chart, { at: AT })
    for (const c of r.chakras) {
      const d9 = c.reasons.filter(x => x.code === 'ruler-navamsha' || x.code === 'ruler-vargottama')
      expect(d9.every(x => x.source === 'natal')).toBe(true)
      expect(new Set(d9.map(x => x.graha)).size).toBe(d9.length)
    }
  })

  it('links each chakra to a dosha by its element', () => {
    const r = analyzeSevenChakras(chart, { at: AT })
    const dosha = Object.fromEntries(r.chakras.map(c => [c.id, c.health.dosha]))
    expect(dosha).toEqual({
      muladhara: 'kapha', svadhisthana: 'kapha', manipura: 'pitta', anahata: 'vata',
      vishuddha: 'vata', ajna: 'pitta', sahasrara: 'vata',
    })
    for (const c of r.chakras) expect(c.health.watch.length).toBeGreaterThan(10)
  })

  it('maps every Mahadasha and Antardasha to the chakras its lord activates', () => {
    const r = analyzeSevenChakras(chart, { at: AT })
    expect(r.dashaMap.length).toBe(chart.dashas.vimshottari.length)
    expect(r.dashaMap.filter(m => m.current)).toHaveLength(1)
    const lords = runningDashaLords(chart, AT)
    const cur = r.dashaMap.find(m => m.current)!
    expect(cur.lord).toBe(lords.maha)
    expect(cur.antars.find(a => a.current)?.lord).toBe(lords.antar)
    for (const m of r.dashaMap) {
      expect(m.antars.length).toBeGreaterThan(0)
      // Planet lords activate the chakras they rule.
      const ruled = CHAKRA_ORDER.filter(id => CHAKRA_STATIC[id].rulers.includes(m.lord))
      for (const id of ruled) expect(m.chakras).toContain(id)
    }
    // Ketu always reaches the crown.
    expect(r.dashaMap.find(m => m.lord === 'Ke')!.chakras).toContain('sahasrara')
    // The running Mahadasha's chakras are the ones that got the +8.
    const boosted = r.chakras.filter(c => c.reasons.some(x => x.code === 'dasha-maha')).map(c => c.id)
    expect(cur.chakras).toEqual(boosted)
  })
})

describe('seven chakras: Hindi', () => {
  it('keeps ids and numbers, translates every text field', () => {
    const en = analyzeSevenChakras(chart, { at: AT, transit: TRANSIT })
    const hi = analyzeSevenChakras(chart, { at: AT, transit: TRANSIT, lang: 'hi' })
    expect(hi.chakras.map(c => [c.id, c.natal, c.total, c.state])).toEqual(
      en.chakras.map(c => [c.id, c.natal, c.total, c.state]),
    )
    expect(hi.pattern.id).toBe(en.pattern.id)
    expect(hi.chakras[0].name).toBe('मूलाधार')
    expect(hi.remedies.find(x => x.chakraId === 'muladhara')!.bija).toBe('लं')
  })

  it('has no English leaks when lang=hi', () => {
    const hi = analyzeSevenChakras(chart, { at: AT, transit: TRANSIT, lang: 'hi' })
    const leaks = collectStrings(hi)
      .filter(s => !ID_LIKE.test(s))
      .filter(s => LATIN_WORD.test(s) && !DEVANAGARI.test(s))
      .concat(collectStrings(hi).filter(s => DEVANAGARI.test(s) && /[A-Za-z]{4,}/.test(s)))
    expect([...new Set(leaks)], `English leaks:\n${leaks.join('\n')}`).toEqual([])
  })

  it('omitted lang equals lang=en', () => {
    const a = analyzeSevenChakras(chart, { at: AT, transit: TRANSIT })
    const b = analyzeSevenChakras(chart, { at: AT, transit: TRANSIT, lang: 'en' })
    expect(a).toEqual(b)
  })
})
