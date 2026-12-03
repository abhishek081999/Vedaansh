// ─────────────────────────────────────────────────────────────
//  src/lib/readings/career.ts
//  Career reading as sent by POST /api/readings/career.
//  Pure: the route passes in today's sky and the slow-planet spans.
//
//  Free gets a teaser cut to exactly what the locked panels show
//  (first sentences, no Gold sections). Gold+ gets the full desk,
//  method, change and transit readings.
// ─────────────────────────────────────────────────────────────

import { analyzeCareerChange, type CareerChangeAnalysis, type SlowSpan, type TransitPosition } from '@/lib/engine/careerChange'
import { analyzeCareerMethod, type CareerMethodAnalysis } from '@/lib/engine/careerMethod'
import {
  analyzeCareerProfession,
  readCareerTransits,
  type CareerProfessionAnalysis,
  type CareerScore,
  type CareerTransitReading,
} from '@/lib/engine/careerProfession'
import type { EngineLang } from '@/lib/engine/lang'
import type { ChartOutput, UserPlan } from '@/types/astrology'

export interface CareerDeskTeaser {
  headline: string
  summary: string
  verdict: string
  scores: CareerScore[]
}

export interface CareerChangeTeaser {
  stabilityLabel: string
  nowAnswer: string
}

export interface CareerMethodTeaser {
  headline: string
  dominant: CareerMethodAnalysis['dominant']
  factors: CareerMethodAnalysis['factors']
  questions: { id: string; title: string; answer: string }[]
  practice: { id: string; title: string; answer: string }[]
}

export interface CareerReadingFull {
  full: true
  desk: CareerProfessionAnalysis | null
  method: CareerMethodAnalysis | null
  change: CareerChangeAnalysis | null
  transits: CareerTransitReading
  sky: TransitPosition[]
}

export interface CareerReadingTeaser {
  full: false
  desk: CareerDeskTeaser | null
  method: CareerMethodTeaser | null
  changeTeaser: CareerChangeTeaser | null
}

export type CareerReading = CareerReadingFull | CareerReadingTeaser

/** Practice notes the free method panel shows. */
const FREE_PRACTICE_NOTES = new Set(['service', 'changes', 'father'])

export function firstSentence(text: string): string {
  const cut = text.split(/(?<=\.)\s/)[0] ?? text
  return cut.length > 180 ? `${cut.slice(0, 177).trim()}…` : cut
}

export function buildCareerReading(
  chart: ChartOutput,
  ctx: { plan: UserPlan; lang: EngineLang; now: Date; sky: TransitPosition[]; spans: SlowSpan[] },
): CareerReading {
  const { lang, now, sky, spans } = ctx
  const desk = analyzeCareerProfession(chart, now, lang)
  const method = analyzeCareerMethod(chart, now, lang)

  if (ctx.plan !== 'free') {
    return {
      full: true,
      desk,
      method,
      change: analyzeCareerChange(chart, now, lang, sky, spans),
      transits: readCareerTransits(chart, sky, lang),
      sky,
    }
  }

  const change = analyzeCareerChange(chart, now, lang)
  return {
    full: false,
    desk: desk && {
      headline: desk.headline,
      summary: desk.summary,
      verdict: desk.advanced.delivery.verdict,
      scores: desk.scores.map(s => ({ ...s, summary: firstSentence(s.summary) })),
    },
    method: method && {
      headline: method.headline,
      dominant: method.dominant,
      factors: method.factors.map(f => ({ ...f, reading: f.reading.split(/(?<=\.)\s/)[0] ?? f.reading })),
      questions: method.questions.map(q => ({ id: q.id, title: q.title, answer: q.answer })),
      practice: method.practice.notes
        .filter(n => FREE_PRACTICE_NOTES.has(n.id))
        .map(n => ({ id: n.id, title: n.title, answer: n.answer })),
    },
    changeTeaser: change && { stabilityLabel: change.stability.label, nowAnswer: change.now.answer },
  }
}
