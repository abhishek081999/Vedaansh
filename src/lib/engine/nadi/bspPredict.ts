// ─────────────────────────────────────────────────────────────
//  src/lib/engine/nadi/bspPredict.ts
//  BSP prediction layer. For each BSP year:
//   1. Confidence: do other methods point at the same houses in
//      the same window? Vimshottari MD/AD, Jupiter/Saturn transit,
//      Bhrigu Chakra (BCP) house, Sarvashtakavarga bindus, and
//      several BSP planets meeting in one year.
//   2. Events: house + planet + lordship rules turn the year's
//      activations into ranked life events with a likelihood.
//  Pure: dasha periods and transit spans are passed in.
// ─────────────────────────────────────────────────────────────

import type { Rashi } from '@/types/astrology'
import type { ClassicalGrahaId, HouseNumber } from '@/lib/engine/houseInterpretations'
import { bcpHouse } from '@/lib/engine/nadi/bcp'
import { nG, nJoin, nLang, nOrd, nR, nSay, type EngineLang } from '@/lib/engine/nadi/text'
import {
  buildBspReport,
  type BspActivation,
  type BspInput,
  type BspPlacement,
  type BspReport,
  type BspYear,
} from '@/lib/engine/nadi/bsp'

// ── Types ────────────────────────────────────────────────────

/** A Vimshottari period, flattened (1 = mahadasha, 2 = antardasha). */
export interface BspDashaPeriod {
  lord: string
  level: number
  start: string | Date
  end: string | Date
}

/** Sidereal sign span of a slow planet (shape of /api/transit/slow-spans). */
export interface BspTransitSpan {
  id: string
  rashi: Rashi
  start: string
  end: string
}

export type BspFactorId = 'dasha' | 'transit' | 'bcp' | 'ashtakavarga' | 'cluster'
export type BspFactorStatus = 'yes' | 'no' | 'unknown'
export type BspConfidenceLevel = 'high' | 'medium' | 'low'

export interface BspFactor {
  id: BspFactorId
  status: BspFactorStatus
  note: string
}

export interface BspConfidence {
  /** Agreeing factors over factors that could be checked. */
  agree: number
  checked: number
  /** 0–100 */
  score: number
  level: BspConfidenceLevel
  factors: BspFactor[]
}

export type BspEventId =
  | 'marriage' | 'child' | 'career' | 'jobChange' | 'residence'
  | 'education' | 'wealth' | 'travel' | 'health' | 'spiritual'

export interface BspEvent {
  id: BspEventId
  label: string
  /** 0–95 */
  pct: number
  reasons: string[]
  caution: boolean
}

export interface BspPredictedYear extends BspYear {
  confidence: BspConfidence
  events: BspEvent[]
}

export interface BspPrediction extends Omit<BspReport, 'years' | 'current' | 'next'> {
  years: BspPredictedYear[]
  current: BspPredictedYear | null
  next: BspPredictedYear | null
  /** Years ahead with high confidence, soonest first. */
  strongAhead: number[]
  hasDasha: boolean
  hasTransit: boolean
  hasAshtakavarga: boolean
}

export interface BspPredictInput extends BspInput {
  dashas?: readonly BspDashaPeriod[]
  transits?: readonly BspTransitSpan[]
  /** Sarvashtakavarga bindus, index 0 = Aries. */
  sav?: readonly number[]
}

// ── Event rules ──────────────────────────────────────────────

interface EventRule {
  id: BspEventId
  en: string
  hi: string
  /** Activated house → weight. */
  houses: Partial<Record<number, number>>
  /** Natural significators of the event. */
  planets: readonly ClassicalGrahaId[]
  /** Houses whose lord carries the event (lord implementing anything, or sitting in the activated house). */
  lords: readonly number[]
  /** Chara karaka codes that carry it. */
  karakas: readonly string[]
  arudhas: readonly string[]
  ages?: readonly [number, number]
  caution?: boolean
}

const EVENTS: readonly EventRule[] = [
  { id: 'marriage', en: 'Marriage or commitment', hi: 'विवाह या संबंध पक्का होना', houses: { 7: 3, 2: 1, 11: 1 }, planets: ['Ve', 'Ju'], lords: [7], karakas: ['DK'], arudhas: ['A7'], ages: [18, 50] },
  { id: 'child', en: 'Childbirth', hi: 'संतान जन्म', houses: { 5: 3, 11: 1, 9: 1, 7: 1 }, planets: ['Ju'], lords: [5], karakas: ['PiK'], arudhas: ['A5'], ages: [20, 48] },
  { id: 'career', en: 'Promotion or recognition at work', hi: 'पदोन्नति या कार्य में मान', houses: { 10: 3, 11: 2, 1: 1, 6: 1 }, planets: ['Su', 'Sa'], lords: [10, 11], karakas: ['AmK'], arudhas: ['A10', 'AL'], ages: [18, 65] },
  { id: 'jobChange', en: 'Job change or transfer', hi: 'नौकरी बदलना या स्थानांतरण', houses: { 10: 2, 6: 2, 3: 1, 12: 1 }, planets: ['Me', 'Ra', 'Ke'], lords: [10, 6], karakas: ['AmK'], arudhas: ['A6', 'A10'], ages: [18, 65] },
  { id: 'residence', en: 'Change of residence', hi: 'निवास परिवर्तन', houses: { 4: 3, 3: 1, 12: 1 }, planets: ['Me', 'Ra', 'Ma'], lords: [4, 3], karakas: ['MK'], arudhas: ['A4', 'A3'] },
  { id: 'education', en: 'Education, exams, a course', hi: 'शिक्षा, परीक्षा, पाठ्यक्रम', houses: { 5: 2, 4: 2, 9: 1, 2: 1 }, planets: ['Me', 'Ju', 'Ke'], lords: [5, 4], karakas: [], arudhas: ['A5', 'A4'], ages: [5, 32] },
  { id: 'wealth', en: 'Financial gain', hi: 'आर्थिक लाभ', houses: { 11: 3, 2: 2, 9: 1 }, planets: ['Ju', 'Ve'], lords: [2, 11], karakas: [], arudhas: ['A2', 'A11'] },
  { id: 'travel', en: 'Long travel or a foreign link', hi: 'लंबी यात्रा या विदेश संबंध', houses: { 12: 2, 9: 2, 3: 1 }, planets: ['Ra', 'Ke', 'Mo'], lords: [12, 9], karakas: [], arudhas: ['A12', 'A9'] },
  { id: 'health', en: 'Health, surgery or hospital', hi: 'स्वास्थ्य, शल्य या अस्पताल', houses: { 6: 2, 8: 2, 12: 1, 1: 1 }, planets: ['Sa', 'Ma', 'Ra', 'Ke'], lords: [6, 8], karakas: ['GK'], arudhas: ['A6', 'A8'], caution: true },
  { id: 'spiritual', en: 'Pilgrimage or spiritual turn', hi: 'तीर्थ या आध्यात्मिक मोड़', houses: { 9: 2, 12: 2, 5: 1 }, planets: ['Ke', 'Ju'], lords: [9], karakas: ['AK'], arudhas: ['A9', 'A12'] },
]

const SHARE = { full: 1, quarter: 0.25, sometimes: 0.5 } as const
const DRISHTI: Record<string, number[]> = { Ju: [5, 7, 9], Sa: [3, 7, 10] }

// ── Helpers ──────────────────────────────────────────────────

function iso(d: string | Date): string {
  return typeof d === 'string' ? d.slice(0, 10) : d.toISOString().slice(0, 10)
}

function overlaps(aStart: string, aEnd: string, bStart: string, bEnd: string): boolean {
  return aStart < bEnd && bStart < aEnd
}

function signOfHouse(asc: Rashi, house: number): Rashi {
  return ((((asc - 1 + house - 1) % 12) + 12) % 12 + 1) as Rashi
}

function monthLabel(isoDay: string, lang: EngineLang): string {
  const d = new Date(`${isoDay}T00:00:00Z`)
  return d.toLocaleDateString(lang === 'hi' ? 'hi-IN' : 'en-GB', { month: 'short', year: 'numeric', timeZone: 'UTC' })
}

function lordsOf(sign: Rashi): ClassicalGrahaId {
  const L: Record<number, ClassicalGrahaId> = { 1: 'Ma', 2: 'Ve', 3: 'Me', 4: 'Mo', 5: 'Su', 6: 'Me', 7: 'Ve', 8: 'Ma', 9: 'Ju', 10: 'Sa', 11: 'Sa', 12: 'Ju' }
  return L[sign]!
}

// ── Confidence ───────────────────────────────────────────────

function confidenceFor(
  year: BspYear,
  input: BspPredictInput,
  natalSign: Map<string, Rashi>,
  lang: EngineLang,
): BspConfidence {
  const full = year.activations.filter((a) => a.weight === 'full')
  const acts = full.length ? full : year.activations
  const houses = [...new Set(acts.map((a) => a.house))]
  const signs = new Set(acts.map((a) => a.sign))
  const factors: BspFactor[] = []

  // 1. Dasha
  if (input.dashas?.length) {
    const running = input.dashas
      .filter((d) => d.level <= 2 && overlaps(iso(d.start), iso(d.end), year.start, year.end))
    const hits: string[] = []
    for (const d of running) {
      const reasons = acts.filter((a) =>
        d.lord === a.planet || d.lord === a.houseLord || natalSign.get(d.lord) === a.sign)
      if (reasons.length) hits.push(d.lord)
    }
    const uniq = [...new Set(hits)].filter((l) => natalSign.has(l)) as ClassicalGrahaId[]
    factors.push(uniq.length
      ? {
          id: 'dasha',
          status: 'yes',
          note: nSay(
            lang,
            `${nJoin(uniq.map((l) => nG(l, 'en')), 'en')} dasha runs in this year and is tied to the activated house (as the BSP planet, its lord, or sitting there).`,
            `इस वर्ष ${nJoin(uniq.map((l) => nG(l, 'hi')), 'hi')} की दशा चलती है और सक्रिय भाव से जुड़ी है (BSP ग्रह, भाव स्वामी या वहाँ स्थित)।`,
          ),
        }
      : {
          id: 'dasha',
          status: 'no',
          note: nSay(lang, 'The running dasha lords do not touch the activated houses.', 'चल रही दशा के स्वामी सक्रिय भावों को नहीं छूते।'),
        })
  } else {
    factors.push({ id: 'dasha', status: 'unknown', note: nSay(lang, 'Dasha periods not available.', 'दशा अवधि उपलब्ध नहीं।') })
  }

  // 2. Transit of Jupiter / Saturn
  if (input.transits?.length) {
    const found: string[] = []
    for (const span of input.transits) {
      if (span.id !== 'Ju' && span.id !== 'Sa') continue
      if (!overlaps(span.start, span.end, year.start, year.end)) continue
      for (const sign of signs) {
        const count = ((sign - span.rashi + 12) % 12) + 1
        const on = count === 1
        const asp = DRISHTI[span.id]!.includes(count)
        if (!on && !asp) continue
        const from = span.start > year.start ? span.start : year.start
        const to = span.end < year.end ? span.end : year.end
        const when = `${monthLabel(from, lang)} – ${monthLabel(to, lang)}`
        found.push(on
          ? nSay(lang, `${nG(span.id as ClassicalGrahaId, 'en')} transits ${nR(sign, 'en')} (${when})`, `${nG(span.id as ClassicalGrahaId, 'hi')} ${nR(sign, 'hi')} में गोचर (${when})`)
          : nSay(lang, `${nG(span.id as ClassicalGrahaId, 'en')} aspects ${nR(sign, 'en')} from ${nR(span.rashi, 'en')} (${when})`, `${nG(span.id as ClassicalGrahaId, 'hi')} ${nR(span.rashi, 'hi')} से ${nR(sign, 'hi')} को देखता है (${when})`))
      }
    }
    factors.push(found.length
      ? { id: 'transit', status: 'yes', note: [...new Set(found)].slice(0, 3).join('; ') + (lang === 'hi' ? '।' : '.') }
      : { id: 'transit', status: 'no', note: nSay(lang, 'Neither Jupiter nor Saturn touches the activated signs in this year.', 'इस वर्ष न गुरु न शनि सक्रिय राशियों को छूते हैं।') })
  } else {
    factors.push({ id: 'transit', status: 'unknown', note: nSay(lang, 'Transit spans not loaded.', 'गोचर अवधि लोड नहीं हुई।') })
  }

  // 3. Bhrigu Chakra (BCP) house of the year
  const bcp = bcpHouse(year.year)
  factors.push(houses.includes(bcp)
    ? { id: 'bcp', status: 'yes', note: nSay(lang, `Bhrigu Chakra also opens the ${nOrd(bcp, 'en')} in year ${year.year}.`, `भृगु चक्र भी वर्ष ${year.year} में ${nOrd(bcp, 'hi')} भाव खोलता है।`) }
    : { id: 'bcp', status: 'no', note: nSay(lang, `Bhrigu Chakra opens the ${nOrd(bcp, 'en')} this year, a different house.`, `भृगु चक्र इस वर्ष ${nOrd(bcp, 'hi')} भाव खोलता है, अलग भाव।`) })

  // 4. Sarvashtakavarga bindus
  if (input.sav?.length === 12) {
    const rows = [...signs].map((s) => ({ s, b: input.sav![s - 1] ?? 0 }))
    const best = rows.reduce((a, b) => (b.b > a.b ? b : a))
    const txt = rows.map((r) => `${nR(r.s, lang)} ${r.b}`).join(', ')
    factors.push(best.b >= 28
      ? { id: 'ashtakavarga', status: 'yes', note: nSay(lang, `Sarvashtakavarga: ${txt}. 28 or more bindus lets the result come easily.`, `सर्वाष्टकवर्ग: ${txt}। 28 या अधिक बिंदु फल आसानी से देते हैं।`) }
      : { id: 'ashtakavarga', status: 'no', note: nSay(lang, `Sarvashtakavarga: ${txt}. Below 28 bindus the result needs effort.`, `सर्वाष्टकवर्ग: ${txt}। 28 से कम बिंदु पर फल परिश्रम माँगता है।`) })
  } else {
    factors.push({ id: 'ashtakavarga', status: 'unknown', note: nSay(lang, 'Ashtakavarga not available.', 'अष्टकवर्ग उपलब्ध नहीं।') })
  }

  // 5. Several BSP planets in one year
  factors.push(year.key
    ? { id: 'cluster', status: 'yes', note: nSay(lang, 'Several planets implement together: a turning-point year.', 'कई ग्रह साथ सक्रिय होते हैं: मोड़ का वर्ष।') }
    : { id: 'cluster', status: 'no', note: nSay(lang, 'A single planet implements this year.', 'इस वर्ष एक ही ग्रह सक्रिय होता है।') })

  const checked = factors.filter((f) => f.status !== 'unknown').length
  const agree = factors.filter((f) => f.status === 'yes').length
  const score = checked ? Math.round((agree / checked) * 100) : 0
  const level: BspConfidenceLevel = agree >= 3 && score >= 60 ? 'high' : agree >= 2 ? 'medium' : 'low'
  return { agree, checked, score, level, factors }
}

// ── Events ───────────────────────────────────────────────────

function eventsFor(
  year: BspYear,
  input: BspPredictInput,
  conf: BspConfidence,
  karakaOf: Map<string, ClassicalGrahaId>,
  lang: EngineLang,
): BspEvent[] {
  const lordOfHouse = (h: number) => lordsOf(signOfHouse(input.ascRashi, h))
  const out: BspEvent[] = []

  for (const rule of EVENTS) {
    let raw = 0
    const reasons: string[] = []
    const carriers = new Set<ClassicalGrahaId>([
      ...rule.planets,
      ...rule.lords.map(lordOfHouse),
      ...rule.karakas.map((k) => karakaOf.get(k)).filter((x): x is ClassicalGrahaId => x != null),
    ])

    for (const a of year.activations) {
      const share = SHARE[a.weight]
      const hw = rule.houses[a.house] ?? 0
      let part = 0
      if (hw) {
        part += hw
        reasons.push(nSay(lang, `${nG(a.planet, 'en')} activates the ${nOrd(a.house, 'en')} (${a.themes.slice(0, 2).join(', ')}).`, `${nG(a.planet, 'hi')} ${nOrd(a.house, 'hi')} भाव (${a.themes.slice(0, 2).join(', ')}) सक्रिय करता है।`))
      }
      const why = rule.lords.find((h) => lordOfHouse(h) === a.planet)
      // A natural significator counts only on a relevant house; a lord of the event's house always brings it.
      if (carriers.has(a.planet) && (hw > 0 || why != null)) {
        part += hw ? 1 : 0.5
        reasons.push(why
          ? nSay(lang, `${nG(a.planet, 'en')} is the ${nOrd(why, 'en')} lord, a key house for this.`, `${nG(a.planet, 'hi')} ${nOrd(why, 'hi')} का स्वामी है, इसका मुख्य भाव।`)
          : nSay(lang, `${nG(a.planet, 'en')} signifies this.`, `${nG(a.planet, 'hi')} इसका कारक है।`))
      }
      const inHouse = a.occupants.filter((id) => carriers.has(id))
      if (inHouse.length && hw) {
        part += 1
        reasons.push(nSay(lang, `${nJoin(inHouse.map((id) => nG(id, 'en')), 'en')} already sits in the ${nOrd(a.house, 'en')}.`, `${nJoin(inHouse.map((id) => nG(id, 'hi')), 'hi')} पहले से ${nOrd(a.house, 'hi')} भाव में है।`))
      }
      const aspecting = a.aspectedBy.filter((id) => carriers.has(id))
      if (aspecting.length && hw) {
        part += 0.5
        reasons.push(nSay(lang, `${nJoin(aspecting.map((id) => nG(id, 'en')), 'en')} aspects it.`, `${nJoin(aspecting.map((id) => nG(id, 'hi')), 'hi')} की दृष्टि है।`))
      }
      if (hw) {
        const ar = a.arudhas.filter((x) => rule.arudhas.includes(x))
        if (ar.length) {
          part += 0.5
          reasons.push(nSay(lang, `Arudha ${ar.join(', ')} falls there.`, `आरूढ़ ${ar.join(', ')} वहाँ पड़ता है।`))
        }
      }
      raw += part * share
    }
    if (raw <= 0) continue

    // Age (desh-kaal-patra): the BSP year is the person's running age.
    if (rule.ages) {
      const [lo, hi] = rule.ages
      if (year.year < lo || year.year > hi) raw *= 0.35
    }
    // Confidence lifts or lowers everything.
    raw *= 0.6 + (conf.score / 100) * 0.6
    if (rule.caution && year.tone === 'supportive') raw *= 0.7

    const pct = Math.min(95, Math.round(100 * (1 - Math.exp(-raw / 4))))
    if (pct < 15) continue
    out.push({
      id: rule.id,
      label: lang === 'hi' ? rule.hi : rule.en,
      pct,
      reasons: [...new Set(reasons)].slice(0, 4),
      caution: Boolean(rule.caution),
    })
  }
  return out.sort((a, b) => b.pct - a.pct).slice(0, 4)
}

// ── Build ────────────────────────────────────────────────────

export function buildBspPrediction(input: BspPredictInput): BspPrediction {
  const lang = nLang(input.lang)
  const base = buildBspReport(input)
  const natalSign = new Map<string, Rashi>()
  const karakaOf = new Map<string, ClassicalGrahaId>()
  for (const g of input.grahas) {
    natalSign.set(g.id, g.rashi)
    if (g.charaKaraka) karakaOf.set(g.charaKaraka, g.id as ClassicalGrahaId)
  }

  const years: BspPredictedYear[] = base.years.map((y) => {
    const confidence = confidenceFor(y, input, natalSign, lang)
    return { ...y, confidence, events: eventsFor(y, input, confidence, karakaOf, lang) }
  })

  return {
    ...base,
    years,
    current: years.find((y) => y.status === 'current') ?? null,
    next: years.find((y) => y.status === 'future') ?? null,
    strongAhead: years.filter((y) => y.status !== 'past' && y.confidence.level === 'high').map((y) => y.year),
    hasDasha: Boolean(input.dashas?.length),
    hasTransit: Boolean(input.transits?.length),
    hasAshtakavarga: input.sav?.length === 12,
  }
}

interface DashaLike { lord: string; level: number; start: string | Date; end: string | Date; children?: DashaLike[] }

/** Mahadasha + antardasha periods, flattened. */
export function flattenBspDashas(nodes: readonly DashaLike[] | undefined): BspDashaPeriod[] {
  const out: BspDashaPeriod[] = []
  for (const md of nodes ?? []) {
    out.push({ lord: md.lord, level: 1, start: md.start, end: md.end })
    for (const ad of md.children ?? []) out.push({ lord: ad.lord, level: 2, start: ad.start, end: ad.end })
  }
  return out
}

/** Convenience wrapper for a calculated chart. */
export function buildBspPredictionFromChart(
  chart: {
    meta: { birthDate: string }
    lagnas: { ascRashi: Rashi }
    grahas: readonly BspPlacement[]
    arudhas?: object
    dashas?: { vimshottari?: readonly DashaLike[] }
    ashtakavarga?: { sav?: readonly number[] }
  },
  opts: { now?: Date; lang?: EngineLang; transits?: readonly BspTransitSpan[] } = {},
): BspPrediction {
  const arudhas: Partial<Record<string, Rashi>> = {}
  for (const [k, v] of Object.entries(chart.arudhas ?? {})) {
    if (typeof v === 'number' && /^(AL|A\d{1,2})$/.test(k)) arudhas[k] = v as Rashi
  }
  return buildBspPrediction({
    ascRashi: chart.lagnas.ascRashi,
    grahas: chart.grahas,
    arudhas,
    birthDate: chart.meta.birthDate,
    now: opts.now,
    lang: opts.lang,
    dashas: flattenBspDashas(chart.dashas?.vimshottari),
    transits: opts.transits,
    sav: chart.ashtakavarga?.sav,
  })
}

/** Labels for the five confidence checks. */
export function bspFactorLabel(id: BspFactorId, lang: EngineLang = 'en'): string {
  const L: Record<BspFactorId, [string, string]> = {
    dasha: ['Dasha', 'दशा'],
    transit: ['Jupiter / Saturn transit', 'गुरु / शनि गोचर'],
    bcp: ['Bhrigu Chakra (BCP)', 'भृगु चक्र (BCP)'],
    ashtakavarga: ['Ashtakavarga', 'अष्टकवर्ग'],
    cluster: ['Several BSP planets', 'कई BSP ग्रह'],
  }
  return L[id][lang === 'hi' ? 1 : 0]
}

export type { BspActivation, HouseNumber }
