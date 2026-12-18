// ─────────────────────────────────────────────────────────────
//  src/lib/engine/bharatiyaJyotish/rules/focus.ts
//  The houses and planets a met rule is about, read from its English
//  text, so the chart can show them: planets named, house lords
//  ("the 7th lord", "the lagna lord"), houses ("the 10th", "houses 1, 4"),
//  signs and the lagna. In "either/or" lists only the houses where the
//  rule's planets actually sit are kept.
// ─────────────────────────────────────────────────────────────

import type { Rashi } from '@/types/astrology'
import type { BjGraha } from '../common'
import type { RCtx } from './ctx'

export interface BjFocus {
  houses: number[]
  planets: BjGraha[]
}

const PLANET_WORD: [RegExp, BjGraha][] = [
  [/\bSun\b/, 'Su'], [/\bMoon\b/, 'Mo'], [/\bMars\b/, 'Ma'], [/\bMercury\b/, 'Me'], [/\bJupiter\b/, 'Ju'],
  [/\bVenus\b/, 'Ve'], [/\bSaturn\b/, 'Sa'], [/\bRahu\b/, 'Ra'], [/\bKetu\b/, 'Ke'],
]
const SIGNS = ['Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo', 'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces']

const ORD = String.raw`(\d{1,2})(?:st|nd|rd|th)`
const LORD_RE = new RegExp(String.raw`\b${ORD}(?:\s+and\s+\d{1,2}(?:st|nd|rd|th))*\s+lords?\b`, 'g')
const LORD_OF_RE = new RegExp(String.raw`\blords?\s+of\s+the\s+${ORD}`, 'g')
// Two or more houses joined by commas / "or" / "and": an either-or list.
const LIST_RE = /\b(?:houses?\s+)?((?:\d{1,2}(?:st|nd|rd|th)?(?:,\s*|\s+or\s+|\s+and\s+)){1,}\d{1,2}(?:st|nd|rd|th)?)\b/g
const SINGLE_RE = new RegExp(String.raw`\b(?:the\s+)?${ORD}\b(?!\s+(?:and\s+\d{1,2}(?:st|nd|rd|th)\s+)?lords?)|\bhouse\s+(\d{1,2})\b`, 'g')

const valid = (n: number) => n >= 1 && n <= 12

export function ruleFocus(x: RCtx, en: string): BjFocus {
  const planets = new Set<BjGraha>()
  const houses = new Set<number>()
  for (const [re, g] of PLANET_WORD) if (re.test(en) && x.h(g) > 0) planets.add(g)

  // House lords: the house itself and where its lord sits.
  const lordHouses = new Set<number>()
  for (const m of en.matchAll(LORD_RE)) {
    for (const n of m[0].match(/\d{1,2}/g) ?? []) lordHouses.add(Number(n))
  }
  for (const m of en.matchAll(LORD_OF_RE)) lordHouses.add(Number(m[1]))
  if (/\blagna lords?\b|\blord of the lagna\b/i.test(en)) lordHouses.add(1)
  for (const h of lordHouses) if (valid(h)) {
    houses.add(h)
    const l = x.lord(h)
    if (x.h(l) > 0) planets.add(l)
  }

  const occupied = new Set([...planets].map((g) => x.h(g)).filter(valid))

  // Either-or lists: keep only houses where the rule's planets are.
  // Positions counted from a planet ("the 8th from the Moon") are not houses: drop them first.
  const text = en.replace(LORD_RE, ' ').replace(LORD_OF_RE, ' ')
    .replace(/\b(?:\d{1,2}(?:st|nd|rd|th)?(?:,\s*|\s+or\s+|\s+and\s+))*\d{1,2}(?:st|nd|rd|th)\s+from\b/g, ' ')
  let rest = text
  for (const m of text.matchAll(LIST_RE)) {
    const nums = (m[1].match(/\d{1,2}/g) ?? []).map(Number).filter(valid)
    for (const n of nums) if (occupied.has(n)) houses.add(n)
    rest = rest.replace(m[0], ' ')
  }
  for (const m of rest.matchAll(SINGLE_RE)) {
    const n = Number(m[1] ?? m[2])
    if (valid(n)) houses.add(n)
  }
  if (/\blagna\b/i.test(rest.replace(/lagna lords?/gi, ''))) houses.add(1)

  // Signs: the house that sign falls in, when a planet of the rule is there (or the rule names none).
  SIGNS.forEach((name, i) => {
    if (!new RegExp(`\\b${name}\\b`).test(en)) return
    const h = (((i + 1) - x.asc + 12) % 12) + 1
    if (planets.size === 0 || occupied.has(h) || [...planets].some((g) => x.s(g) === ((i + 1) as Rashi))) houses.add(h)
  })

  for (const h of occupied) houses.add(h)
  return { houses: [...houses].sort((a, b) => a - b), planets: [...planets] }
}
