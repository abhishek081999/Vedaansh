// __tests__/engine/prashnaMissingKind.test.ts
// The missing-person question kind: detection from the question text, the checklist, and the AI prompt lines.

import { describe, expect, it } from 'vitest'
import { detectQuestionKind } from '@/lib/engine/prashnaTopic'
import { QUESTION_KINDS, buildQuestionChecklist, type QuestionChartInput } from '@/lib/engine/prashnaQuestions'
import type { GrahaData, GrahaId, Rashi } from '@/types/astrology'

const LATIN_WORD = /[A-Za-z]{4,}/

const g = (id: GrahaId, rashi: Rashi, degree = 10): GrahaData =>
  ({ id, rashi, degree, lonSidereal: (rashi - 1) * 30 + degree, speed: 1, isRetro: false, isCombust: false, dignity: 'neutral' } as unknown as GrahaData)

// Aries lagna (movable); the 7th lord Venus sits in the lagna.
const chart: QuestionChartInput = {
  ascRashi: 1,
  grahas: [g('Su', 5), g('Mo', 4), g('Ma', 10), g('Me', 6), g('Ju', 9), g('Ve', 1), g('Sa', 11), g('Ra', 3), g('Ke', 9)],
}

describe('missing-person question kind', () => {
  it('a person who is missing is not read as a lost item', () => {
    expect(detectQuestionKind('My son is missing since Monday, will he come back?')).toBe('missing')
    expect(detectQuestionKind('My daughter ran away from home')).toBe('missing')
    expect(detectQuestionKind('मेरा भाई लापता है, कब लौटेगा?')).toBe('missing')
    expect(detectQuestionKind('beta ghar se bhag gaya')).toBe('missing')
  })

  it('a missing thing is still a lost item', () => {
    expect(detectQuestionKind('My phone is missing, will I find it?')).toBe('lost')
    expect(detectQuestionKind('मेरी अंगूठी खो गई')).toBe('lost')
  })

  it('checklist: 7th lord is the karyesha; movable lagna and 7th lord in the lagna are noted', () => {
    expect(QUESTION_KINDS.some(q => q.id === 'missing')).toBe(true)
    const c = buildQuestionChecklist(chart, 'missing')
    expect(c.karyesha.id).toBe('Ve')
    const text = c.notes.map(n => n.text).join(' ')
    expect(text).toMatch(/Movable lagna/)
    expect(text).toMatch(/7th lord in the lagna/)
  })

  it('Hindi checklist has no English words', () => {
    const c = buildQuestionChecklist(chart, 'missing', 'hi')
    for (const s of [c.label, ...c.notes.map(n => n.text), ...c.houses.map(h => h.role), ...c.karakas.map(k => k.role)]) {
      expect(s).not.toMatch(LATIN_WORD)
    }
  })
})
