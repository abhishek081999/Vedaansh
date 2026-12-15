// __tests__/engine/prashnaAiPrompt.test.ts
// Prashna M1 AI prompt: sections, question handling and length. Engine only.

import { beforeAll, describe, expect, it } from 'vitest'
import type { ChartOutput } from '@/types/astrology'
import { calculateChart } from '@/lib/engine/calculator'
import { buildPrashnaAiPrompt, resolvePrashnaKind, type PrashnaAiPromptOptions } from '@/lib/engine/prashnaAiPrompt'
import { detectQuestionKind } from '@/lib/engine/prashnaTopic'

let chart: ChartOutput
const AT = new Date('2026-11-22T16:00:00Z') // 21:30 IST
let base: PrashnaAiPromptOptions

beforeAll(async () => {
  chart = await calculateChart({
    name: 'Prashna',
    birthDate: '2026-11-22',
    birthTime: '21:30:00',
    utcDate: '2026-11-22',
    utcTime: '16:00:00',
    birthPlace: 'New Delhi',
    latitude: 28.61,
    longitude: 77.21,
    timezone: 'Asia/Kolkata',
    gender: 'male',
  })
  base = { at: AT, place: 'New Delhi, India', lat: 28.61, lng: 77.21, tz: 'Asia/Kolkata', hora: { lord: 'Sa', start: new Date('2026-11-22T15:40:00Z'), end: new Date('2026-11-22T16:45:00Z') } }
})

describe('buildPrashnaAiPrompt', () => {
  it('a missing-person question gets the class pointers and the 7th as karya bhava', () => {
    const p = buildPrashnaAiPrompt(chart, { ...base, plan: 'gold', question: 'My son is missing since yesterday. Will he come back?' })
    expect(p).toContain('## 2b. The matter asked: Missing person')
    expect(p).toContain('**Karya bhava:** house 7')
    expect(p).toContain('**Missing-person class pointers:**')
    expect(p).not.toMatch(/undefined|NaN|\[object/)
  })

  it('carries the question, the moment and every reading section', () => {
    const p = buildPrashnaAiPrompt(chart, { ...base, plan: 'gold', question: 'Will I get the job?' })
    expect(p).toContain('**Question:** Will I get the job?')
    expect(p).toContain('asked at night')
    expect(p).toContain('**Hora lord:** Saturn')
    for (const h of ['## 1. Question and moment', '## 2. Panchang', '## 3. Lagna', '## 4. Planets', '## 5. Houses', '## 6. Key connections', '## 8. Reference']) {
      expect(p, h).toContain(h)
    }
    expect(p).toContain('Avasthas')
    expect(p).toContain('Dhatu / mula / jeeva')
    expect(p).toContain('Now answer the question above')
    expect(p).not.toMatch(/undefined|NaN|\[object/)
  })

  it('withholds the question when asked, and asks for it when missing', () => {
    const hidden = buildPrashnaAiPrompt(chart, { ...base, question: 'Secret', hideQuestion: true })
    expect(hidden).not.toContain('Secret')
    expect(hidden).toContain('(withheld by the querent)')
    const none = buildPrashnaAiPrompt(chart, base)
    expect(none).toContain('(not stated)')
    expect(none).toContain('Ask the querent what the question is')
  })

  it('short drops the house reference and asks for Hindi when lang=hi', () => {
    const full = buildPrashnaAiPrompt(chart, { ...base, plan: 'platinum' })
    const short = buildPrashnaAiPrompt(chart, { ...base, plan: 'gold', detail: 'short', lang: 'hi' })
    expect(short).not.toContain('## 8. Reference')
    expect(short.length).toBeLessThan(full.length)
    expect(short).toContain('Answer in Hindi')
  })

  it('gives Free only the short prompt, even when Full is asked for', () => {
    const free = buildPrashnaAiPrompt(chart, { ...base, plan: 'free', detail: 'full' })
    expect(free).not.toContain('## 8. Reference')
    expect(free).toBe(buildPrashnaAiPrompt(chart, { ...base, plan: 'gold', detail: 'short' }))
  })

  it('reads the matter: karyesh, the lagnesh–karyesh pair, timing and the tally', () => {
    const p = buildPrashnaAiPrompt(chart, { ...base, plan: 'gold', question: 'Will I get the job?' })
    expect(p).toContain('## 2b. The matter asked: Job or interview')
    expect(p).toContain('**Karya bhava:** house 6')
    expect(p).toContain('**Tajika for the pair:**')
    expect(p).toContain('## 6e. Fitness to judge')
    expect(p).toContain('## 7b. Timing for the matter (karya bhava 6')
    expect(p).toMatch(/## 7c\. Testimony tally[\s\S]*\d+ for, \d+ against/)
    expect(p).toContain('**Verdict:**')
    expect(p).not.toMatch(/undefined|NaN|\[object/)
  })

  it('lets the caller pick the matter, or read none', () => {
    const m = buildPrashnaAiPrompt(chart, { ...base, plan: 'gold', question: 'Will I get the job?', kind: 'marriage' })
    expect(m).toContain('## 2b. The matter asked: Marriage')
    const g = buildPrashnaAiPrompt(chart, { ...base, plan: 'gold', question: 'Will I get the job?', kind: 'general' })
    expect(g).toContain('Not identified')
    expect(g).not.toContain('## 7c.')
  })

  it('never guesses the matter from a hidden question', () => {
    expect(resolvePrashnaKind({ question: 'Will I get the job?', hideQuestion: true })).toBeNull()
    expect(resolvePrashnaKind({ question: 'Will I get the job?', hideQuestion: true, kind: 'job' })).toBe('job')
  })

  it('short leaves out the timing windows', () => {
    const short = buildPrashnaAiPrompt(chart, { ...base, plan: 'gold', detail: 'short', question: 'Will I get the job?' })
    expect(short).toContain('## 2b. The matter asked')
    expect(short).not.toContain('## 7b.')
  })
})

describe('detectQuestionKind', () => {
  it.each([
    ['Will I get the job after this interview?', 'job'],
    ['When will I get married?', 'marriage'],
    ['मेरी शादी कब होगी?', 'marriage'],
    ['meri naukri kab lagegi', 'job'],
    ['Will I be able to sell my flat this month?', 'propertySale'],
    ['My phone was stolen, will I find it?', 'lost'],
    ['Will my mother recover after the surgery?', 'health'],
    ['Should I invest in this business deal?', 'investment'],
    ['Will I get transferred to Pune?', 'transfer'],
    ['क्या मुझे संतान होगी?', 'children'],
  ] as const)('%s → %s', (q, kind) => {
    expect(detectQuestionKind(q)).toBe(kind)
  })

  it('returns null for nothing it recognises', () => {
    expect(detectQuestionKind('')).toBeNull()
    expect(detectQuestionKind('What does the sky say?')).toBeNull()
  })
})
