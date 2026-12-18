// ─────────────────────────────────────────────────────────────
//  src/lib/readings/bharatiya.ts
//  Bharatiya Jyotish chapter reading, as sent by
//  POST /api/readings/bharatiya.
//
//  Gold+: every topic with its teaching, every rule checked against the
//  chart, and the worked-out lines.
//  Free: the same outline — part and topic titles with how many rules the
//  chart meets — plus the "Body and appearance" part in full as a sample.
//  Other topics come with their rule text, notes and lines emptied.
//  Personal view, Free: the brief (three lines per tone), every area's
//  counts and strength band, the "Self and body" area in full (with its
//  reasons and timing), the running dasha's names and the planets'
//  placements; other lines, reasons, dates, summaries, remedies and the
//  timeline are left out.
// ─────────────────────────────────────────────────────────────

import type { EngineLang } from '@/lib/engine/lang'
import { readBharatiyaChapter, type BjChapterReading, type BjTopicOut } from '@/lib/engine/bharatiyaJyotish/rules'
import type { BjPersonal } from '@/lib/engine/bharatiyaJyotish/rules/personal'
import type { ChartOutput, UserPlan } from '@/types/astrology'

export type BharatiyaReadingResult = BjChapterReading & { full: boolean }

/** Part shown in full to Free visitors. */
export const BHARATIYA_FREE_PART = 'body'
/** Life area shown in full to Free visitors. */
export const BHARATIYA_FREE_AREA = 'self'

function teaserPersonal(p: BjPersonal): BjPersonal {
  return {
    ...p,
    areas: p.areas.map((a) => (a.id === BHARATIYA_FREE_AREA ? a : { ...a, lines: [], windows: [], summary: '', remedy: null, clashes: [], strength: { ...a.strength, factors: [] } })),
    dasha: p.dasha && { ...p.dasha, lines: [], notes: [] },
    planets: p.planets.map((g) => ({ ...g, lines: [], summary: '' })),
    timeline: [],
  }
}

function teaserTopic(t: BjTopicOut): BjTopicOut {
  return { ...t, intro: null, notes: [], derived: [], rules: t.rules.map((r) => ({ ...r, text: '', focus: undefined })) }
}

export function buildBharatiyaReading(chart: ChartOutput, ctx: { plan: UserPlan; lang: EngineLang; now?: Date }): BharatiyaReadingResult {
  const reading = readBharatiyaChapter(chart, ctx.lang, ctx.now)
  if (ctx.plan !== 'free') return { full: true, ...reading }
  return {
    full: false,
    personal: teaserPersonal(reading.personal),
    parts: reading.parts.map((p) => (p.id === BHARATIYA_FREE_PART ? p : { ...p, topics: p.topics.map(teaserTopic) })),
    totals: reading.totals,
  }
}
