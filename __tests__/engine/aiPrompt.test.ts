import { describe, it, expect, beforeAll } from 'vitest'
import type { ChartOutput } from '@/types/astrology'
import { calculateChart } from '@/lib/engine/calculator'
import { buildAiPrompt } from '@/lib/engine/aiPrompt'
import { AI_TOPICS, renderReading } from '@/lib/engine/aiPromptTopics'

let chart: ChartOutput
const NOW = new Date('2026-11-19T00:00:00Z').getTime()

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

describe('buildAiPrompt', () => {
  it('includes every core calculation section', () => {
    const p = buildAiPrompt(chart, { plan: 'gold', now: NOW })
    for (const h of ['## 1. Birth details', '## 2. Lagna', '## 3. Planets', '## 4. Houses', '## 5. Strength', '## 6. Divisional charts', '## 7. Dashas', '## 8. Jaimini', '## 13. Detailed interpretation notes']) {
      expect(p).toContain(h)
    }
    expect(p).toContain('Aarav')
    expect(p).toContain('**Current Vimshottari:** Mahadasha Rahu')
    expect(p).not.toMatch(/undefined|NaN|\[object Object\]/)
  })

  it('works on a chart that went through JSON (dates as strings)', () => {
    const roundTripped = JSON.parse(JSON.stringify(chart)) as ChartOutput
    expect(buildAiPrompt(roundTripped, { plan: 'gold', now: NOW })).toBe(buildAiPrompt(chart, { plan: 'gold', now: NOW }))
  })

  it('gives Free only the short teaser, even when Full and topics are asked for', () => {
    const p = buildAiPrompt(chart, { plan: 'free', now: NOW, detail: 'full', topics: ['marriage'] })
    const short = buildAiPrompt(chart, { plan: 'gold', now: NOW, detail: 'short' })
    expect(p).not.toContain('Detailed interpretation notes')
    expect(p).not.toContain('## 3. Planets')
    expect(p).not.toContain('## Focus study:')
    expect(p).toContain('Gold unlocks the full prompt')
    expect(p.length).toBeLessThan(short.length + 400)
  })

  it('lets Free add only the Personality focus study', () => {
    const p = buildAiPrompt(chart, { plan: 'free', now: NOW, topics: ['personality', 'career', 'marriage'] })
    expect(p.match(/^## Focus: /gm)).toHaveLength(1)
    expect(p).toContain('## Focus: Personality')
    expect(p).not.toContain('## Focus: Career')
  })

  it('gives Gold and Platinum the full prompt with hub notes', () => {
    for (const plan of ['gold', 'platinum'] as const) {
      const p = buildAiPrompt(chart, { plan, now: NOW })
      expect(p).toContain('## 3. Planets')
      expect(p).toContain('Detailed interpretation notes')
    }
  })

  it('hides the name on request and asks for Hindi answers when lang=hi', () => {
    const p = buildAiPrompt(chart, { plan: 'free', now: NOW, hideName: true, lang: 'hi' })
    expect(p).not.toContain('Aarav')
    expect(p).toContain('Answer in Hindi')
  })

  it('adds a focus study for each chosen topic, with method, houses, vargas and dasha activation', () => {
    const p = buildAiPrompt(chart, { plan: 'gold', now: NOW, topics: [...AI_TOPICS] })
    expect(p.match(/^## Focus study: /gm)).toHaveLength(AI_TOPICS.length)
    expect(p).toContain('**Focus of this consultation:**')
    expect(p).toContain('### Method to follow')
    expect(p).toContain('**D10** Lagna')
    expect(p).toContain('**Dasha activation')
    expect(p).toContain('### Vedaansh reading: Career and profession reading')
    expect(p).toContain('### Vedaansh reading: Jaimini marriage (UL, DK)')
    expect(p).not.toMatch(/undefined|NaN|\[object Object\]/)
    // Generic questions are replaced by topic questions.
    expect(p).not.toContain('## Questions you can ask')
  })

  it('renderReading turns nested engine objects into readable bullets', () => {
    const out = renderReading({ id: 'x', title: 'Seventh lord', sign: 7, lord: 'Ve', notes: [{ title: 'A', text: 'Strong' }], tags: ['a', 'b'] })
    expect(out).toContain('**Seventh lord**')
    expect(out).toContain('Sign: Libra')
    expect(out).toContain('Lord: Venus')
    expect(out).toContain('Tags: a, b')
    expect(out).not.toContain('Id:')
  })

  it('renderReading shows nakshatra indices as names with 1-based numbers', () => {
    const out = renderReading({ title: 'Lord chain', lord: 'Ju', nakshatraIndices: [6, 15, 24] })
    expect(out).toContain('Nakshatras: Punarvasu (7), Vishakha (16), Purva Bhadra (25)')
    expect(out).not.toMatch(/6, 15, 24/)
  })

  it('includes graha drishti on planets, houses and house lords', () => {
    const p = buildAiPrompt(chart, { plan: 'gold', now: NOW, topics: ['career'] })
    expect(p).toContain('### Graha drishti (planetary aspects)')
    expect(p).toContain('| Lord aspected by |')
    expect(p).toContain('| House aspected by |')
    expect(p).toMatch(/Mutual aspects: /)
    expect(p).not.toContain('Rahu ↔ Ketu')
    // Saturn always aspects the 3rd, 7th and 10th from itself.
    const sat = chart.grahas.find((g) => g.id === 'Sa')!
    const from = ((sat.rashi - chart.lagnas.ascRashi + 12) % 12) + 1
    const expected = [3, 7, 10].map((o) => `H${((from - 1 + o - 1) % 12) + 1} `)
    const row = p.split('\n').find((l) => l.startsWith('| Saturn | H'))!
    for (const h of expected) expect(row).toContain(h)
  })

  it('quotes Shadbala in rupas against the BPHS minimum, not as a bare ratio', () => {
    const p = buildAiPrompt(chart, { plan: 'gold', now: NOW, topics: ['career'] })
    expect(p).toContain('### Shadbala (all values in rupas)')
    expect(p).toContain('| Total rupas | Minimum rupas | % of minimum |')
    expect(p).not.toContain('Shadbala ratio')
    expect(p).toMatch(/By total rupas: strongest \w+, weakest \w+\. By % of minimum: strongest \w+, weakest \w+\./)
    const me = chart.shadbala.planets.Me
    expect(p).toContain(`${me.total.toFixed(2)} of ${me.required.toFixed(2)} rupas (${Math.round((me.total / me.required) * 100)}%`)
  })

  it('wealth topic carries the finance desk reading for Gold, not for Free', () => {
    const gold = buildAiPrompt(chart, { plan: 'gold', now: NOW, topics: ['wealth'] })
    expect(gold).toContain('### Vedaansh reading: Finance and wealth desk')
    expect(gold).toMatch(/Earning power/)
    expect(gold).toMatch(/systems agree/)
    const hi = buildAiPrompt(chart, { plan: 'gold', now: NOW, topics: ['wealth'], lang: 'hi' })
    expect(hi).toMatch(/कमाने की शक्ति/)
    const free = buildAiPrompt(chart, { plan: 'free', now: NOW, topics: ['wealth'] })
    expect(free).not.toContain('Finance and wealth desk')
  })

  it('personality topic covers Lagna, the Moon as mind, Kemadruma and temperament balance', () => {
    const p = buildAiPrompt(chart, { plan: 'gold', now: NOW, topics: ['personality'] })
    expect(p).toContain('## Focus study: Personality and mind')
    expect(p).toContain('### Mind and temperament data')
    expect(p).toMatch(/\*\*Moon \(mind\):\*\* \w+ H\d+/)
    expect(p).toMatch(/\*\*Kemadruma yoga:\*\* (not present|present)/)
    expect(p).toMatch(/\*\*Element balance\*\* \(Lagna \+ 9 planets\): /)
    expect(p).toContain('### Vedaansh reading: Lagna character profile')
    expect(p).toContain('do not diagnose mental health conditions')
    expect(p).not.toMatch(/undefined|NaN|\[object Object\]/)
  })

  it('short prompt keeps the essentials in a few KB and drops long sections and readings', () => {
    const full = buildAiPrompt(chart, { plan: 'gold', now: NOW, topics: ['personality'] })
    const short = buildAiPrompt(chart, { plan: 'gold', now: NOW, topics: ['personality'], detail: 'short' })
    expect(short.length).toBeLessThan(15_000)
    expect(short.length * 5).toBeLessThan(full.length)
    expect(short).toContain('**Lagna:**')
    expect(short).toContain('**Current Vimshottari')
    expect(short).toContain('| H | Sign | Lord → house | Lord aspected by |')
    expect(short).toContain('## Focus: Personality and mind')
    expect(short).toContain('### Mind and temperament data')
    expect(short).not.toContain('### Vedaansh reading:')
    expect(short).not.toContain('Detailed interpretation notes')
    expect(short).not.toMatch(/undefined|NaN|\[object Object\]/)
    // Rahu/Ketu are always retrograde: not flagged.
    expect(short.split('\n').find((l) => l.startsWith('| Rahu |'))).not.toMatch(/\| R \|$/)
  })

  it('prints Bhava Chalit as houses, not as signs with D1 dignities', () => {
    const p = buildAiPrompt(chart, { plan: 'gold', now: NOW })
    const line = p.split('\n').find((l) => l.startsWith('- **Chalit**'))!
    expect(line).toBeTruthy()
    expect(line).toMatch(/Su H\d+/)
    expect(line).not.toMatch(/debilitated|exalted|moolatrikona|great_enemy/)
  })

  it('gives Health a reading block without naming diseases, and cuts no reading short', () => {
    const p = buildAiPrompt(chart, { plan: 'gold', now: NOW, topics: [...AI_TOPICS], detail: 'full' })
    expect(p).toContain('### Vedaansh reading: Nakshatra health indicators')
    const health = p.slice(p.indexOf('## Focus study: Health'), p.indexOf('## Focus study: Education'))
    expect(health).not.toMatch(/Primary diseases|Additional diseases|Karmic healing/i)
    expect(p).not.toContain('shortened to keep the prompt')
  })
})

