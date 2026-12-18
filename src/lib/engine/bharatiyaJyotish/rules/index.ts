// ─────────────────────────────────────────────────────────────
//  src/lib/engine/bharatiyaJyotish/rules/index.ts
//  The whole of chapter 3 (book pages 386–519) as rule topics,
//  and the reading that checks every rule against one chart.
//  Pages 347–385 (planets, houses, signs, aspects, dignity,
//  conjunctions) are read by ../reading.ts and sent alongside.
//  Server only: listed in scripts/readingBoundary.mjs.
// ─────────────────────────────────────────────────────────────

import type { ChartOutput } from '@/types/astrology'
import type { EngineLang } from '../../lang'
import { bi, pick, type Bi } from '../common'
import { ARISHTA, ARISHTA_BHANG, COMFORT_COURAGE_SERVICE, DEAF_MUTE, EYES, GAND_MOOL, JARAJ } from './arishta'
import { ADOPTION_LEARNING, FOURTH_LORD, HOME, LIVELIHOOD_TOPIC, SIBLINGS, THIRD_LORD } from './bhava34'
import { CHILDREN, DISEASE, ENEMIES, FIFTH_LORD, INTELLECT, SIXTH_LORD } from './bhava56'
import { MARRIAGE, MARRIAGE_TIME, SEVENTH_LORD, WIFE_DEATH, WIVES } from './bhava7'
import { AYU_METHODS, AYU_YOGAS, EIGHTH_LORD, JAIMINI_AYU, LONGEVITY, MARAKA } from './bhava8'
import { BHAGYA, ELEVENTH_LORD, KARMA, LABHA, NINTH_LORD, TENTH_LORD, TWELFTH_LORD, VYAYA } from './bhava912'
import { BIRTH_SETTING, BODY_BUILD, LIMBS, LOOKS, MARKS } from './body'
import { buildRCtx, bjFullChartFromOutput, type BjFullChart, type BjPart, type BjRule, type BjTopic, type RCtx } from './ctx'
import { ruleFocus, type BjFocus } from './focus'
import { FOUNDATION_TOPICS } from './foundations'
import { ANTARDASHA, DASHA_BY_SIGN, DASHA_GENERAL } from './dasha'
import { TWELVE_LAGNAS, VARGA_CHARTS } from './lagnaVarga'
import { NABHASA, NAMED_RAJA, NAMED_YOGAS } from './namedYogas'
import { buildPersonal, type BjPersonal } from './personal'
import { RAJA_YOGA } from './rajyoga'
import { LAGNA_LORD, MONEY_MISC, SECOND_LORD, WEALTH } from './wealth'
import { WIDOWHOOD, WOMEN } from './women'

export type { BjFullChart, BjPart, BjRule, BjTopic } from './ctx'

/** Every topic of the chapter, in book order. */
export const BJ_TOPICS: BjTopic[] = [
  ...FOUNDATION_TOPICS,
  BODY_BUILD, LOOKS, LIMBS, MARKS, BIRTH_SETTING,
  ARISHTA, GAND_MOOL, ARISHTA_BHANG, JARAJ, DEAF_MUTE, EYES, COMFORT_COURAGE_SERVICE,
  RAJA_YOGA, NAMED_RAJA, NABHASA, NAMED_YOGAS,
  LAGNA_LORD, WEALTH, MONEY_MISC, SECOND_LORD,
  SIBLINGS, LIVELIHOOD_TOPIC, THIRD_LORD, HOME, ADOPTION_LEARNING, FOURTH_LORD,
  INTELLECT, CHILDREN, FIFTH_LORD, ENEMIES, DISEASE, SIXTH_LORD,
  MARRIAGE, WIVES, MARRIAGE_TIME, WIFE_DEATH, SEVENTH_LORD,
  LONGEVITY, MARAKA, JAIMINI_AYU, AYU_METHODS, AYU_YOGAS, EIGHTH_LORD,
  BHAGYA, NINTH_LORD, KARMA, TENTH_LORD, LABHA, ELEVENTH_LORD, VYAYA, TWELFTH_LORD,
  TWELVE_LAGNAS, VARGA_CHARTS,
  DASHA_BY_SIGN, DASHA_GENERAL, ANTARDASHA,
  WOMEN, WIDOWHOOD,
]

/** Parts of the chapter, in the order the page shows them. */
export const BJ_PARTS: { id: BjPart; title: Bi }[] = [
  { id: 'basics', title: bi('Planets, houses and signs', 'ग्रह, भाव और राशि') },
  { id: 'body', title: bi('Body and appearance', 'शरीर और रूप') },
  { id: 'birth', title: bi('Circumstances of birth', 'जन्म की परिस्थिति') },
  { id: 'arishta', title: bi('Arishta, senses and early life', 'अरिष्ट, इंद्रियाँ और बाल्यकाल') },
  { id: 'yoga', title: bi('Raja yogas and named yogas', 'राजयोग और नामित योग') },
  { id: 'wealth', title: bi('Wealth, gains and expense', 'धन, लाभ और व्यय') },
  { id: 'bhava', title: bi('The houses', 'भाव विचार') },
  { id: 'career', title: bi('Work, livelihood and status', 'कर्म, आजीविका और पद') },
  { id: 'life', title: bi('Span of life', 'आयु विचार') },
  { id: 'other', title: bi('Lagnas, varga charts and dashas', 'लग्न, वर्ग कुंडली और दशा') },
  { id: 'women', title: bi('A woman\'s horoscope', 'स्त्रीजातक') },
]

export interface BjRuleOut {
  id: string
  text: string
  tone: 'good' | 'bad' | 'mixed'
  /** true / false when the chart decides it; null for reference-only rules or ones that do not apply to this chart. */
  applies: boolean | null
  /** For met rules: the houses and planets the rule is about, to show on the chart. */
  focus?: BjFocus
}

export interface BjTopicOut {
  id: string
  part: BjPart
  title: string
  intro: string | null
  notes: string[]
  rules: BjRuleOut[]
  /** Chart-specific lines worked out from the topic's tables. */
  derived: string[]
  /** Rules the chart decides, and how many of them hold. */
  checked: number
  hits: number
}

export interface BjPartOut {
  id: BjPart
  title: string
  topics: BjTopicOut[]
}

export interface BjChapterReading {
  /** The chart read for its owner: brief, life areas, running dasha, planets. */
  personal: BjPersonal
  parts: BjPartOut[]
  totals: { topics: number; rules: number; checked: number; hits: number }
}

function safe<T>(fn: () => T, fallback: T): T {
  try {
    return fn()
  } catch {
    return fallback
  }
}

function readTopic(t: BjTopic, x: RCtx, lang: EngineLang): BjTopicOut {
  const L = (b: Bi) => pick(b, lang)
  const womenOnly = t.part === 'women' && !x.female
  const rules = t.rules.map((r): BjRuleOut => {
    const applies = r.test && !womenOnly ? safe(() => r.test!(x), null) : null
    const out: BjRuleOut = { id: r.id, text: L(r.text), tone: r.tone ?? 'mixed', applies }
    if (applies === true) out.focus = safe(() => ruleFocus(x, r.text.en), undefined)
    return out
  })
  const checked = rules.filter((r) => r.applies !== null).length
  return {
    id: t.id,
    part: t.part,
    title: L(t.title),
    intro: t.intro ? L(t.intro) : null,
    notes: (t.notes ?? []).map(L),
    rules,
    derived: womenOnly || !t.derive ? [] : safe(() => t.derive!(x).map(L), []),
    checked,
    hits: rules.filter((r) => r.applies === true).length,
  }
}

/** Every rule of the chapter checked against one chart. */
export function readBharatiyaChapter(chart: ChartOutput, lang: EngineLang = 'en', now: Date = new Date()): BjChapterReading {
  return readBharatiyaChapterFor(bjFullChartFromOutput(chart, now), lang)
}

/** The same, for a chart already in the chapter's own shape (tests, other engines). */
export function readBharatiyaChapterFor(full: BjFullChart, lang: EngineLang = 'en'): BjChapterReading {
  const x = buildRCtx(full, lang)
  const topics = BJ_TOPICS.map((t) => readTopic(t, x, lang))
  const parts = BJ_PARTS.map((p) => ({ id: p.id, title: pick(p.title, lang), topics: topics.filter((t) => t.part === p.id) }))
    .filter((p) => p.topics.length > 0)
  return {
    personal: buildPersonal(x, topics, lang),
    parts,
    totals: {
      topics: topics.length,
      rules: topics.reduce((n, t) => n + t.rules.length, 0),
      checked: topics.reduce((n, t) => n + t.checked, 0),
      hits: topics.reduce((n, t) => n + t.hits, 0),
    },
  }
}
