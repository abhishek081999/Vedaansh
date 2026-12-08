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
import { DEBILITATION_SIGN, EXALTATION_SIGN, OWN_SIGNS } from '@/lib/engine/dignity'
import { getPlanetRemedyTeaching } from '@/lib/engine/planetaryRemedies'
import { nG, nJoin, nLang, nNom, nOrd, nR, nSay, type EngineLang } from '@/lib/engine/nadi/text'
import {
  bspHouseThemes,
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

export type BspMarital = 'single' | 'married'
export type BspWork = 'student' | 'employed' | 'business' | 'homemaker' | 'retired'

/** The person's present situation (desh, kaal, patra). Applied to the running and future years only. */
export interface BspLifeProfile {
  marital?: BspMarital | null
  /** Number of children, null = not given. */
  children?: number | null
  work?: BspWork | null
}

export interface BspVargaPlacement {
  id: string
  rashi: Rashi
}

export type BspVargaVerdict = 'strong' | 'weak' | 'neutral'

export interface BspVargaCheck {
  chart: string
  verdict: BspVargaVerdict
  note: string
}

export interface BspEvent {
  id: BspEventId
  label: string
  /** 0–95 */
  pct: number
  reasons: string[]
  caution: boolean
  /** Divisional chart check for this event, when that chart is available. */
  varga?: BspVargaCheck
  /** How the person's situation changed the reading. */
  adjusted: string[]
}

export type BspRelative = 'father' | 'mother' | 'spouse' | 'child1' | 'child2' | 'youngerSibling' | 'elderSibling'

export interface BspFamilyRead {
  relative: BspRelative
  label: string
  score: number
  /** The activated house counted from the relative's own house. */
  house: HouseNumber
  lines: string[]
  caution: boolean
}

export interface BspMonth {
  /** YYYY-MM-DD, first day of the month window. */
  start: string
  score: number
  notes: string[]
}

export interface BspTiming {
  months: BspMonth[]
  /** Best three-month window, or null when nothing in the year points at the activated signs. */
  window: { from: string; to: string; label: string } | null
}

export interface BspRemedy {
  planet: ClassicalGrahaId
  name: string
  lines: string[]
}

export type BspOutcome = 'yes' | 'partly' | 'no'

/** A lived BSP year the user marked. */
export interface BspFeedback {
  year: number
  outcome: BspOutcome
  event?: BspEventId | null
}

export interface BspCalibration {
  marked: number
  /** Marked years whose predicted events came true (yes = 1, partly = 0.5), 0–100. */
  hitRate: number
  byPlanet: { planet: ClassicalGrahaId; hits: number; total: number; factor: number }[]
  note: string
}

export interface BspLagnaFit {
  ascRashi: Rashi
  score: number
  current: boolean
}

export interface BspPredictedYear extends BspYear {
  confidence: BspConfidence
  events: BspEvent[]
  family: BspFamilyRead[]
  timing: BspTiming
  remedies: BspRemedy[]
  feedback?: BspFeedback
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
  hasProfile: boolean
  /** Divisional charts that were available for the event check. */
  vargasUsed: string[]
  calibration: BspCalibration | null
  /** Lagna check against the marked years: this lagna and the signs either side. */
  lagnaFit: BspLagnaFit[] | null
  /** Set when a neighbouring lagna fits the lived events clearly better. */
  lagnaHint: string | null
}

export interface BspPredictInput extends BspInput {
  dashas?: readonly BspDashaPeriod[]
  transits?: readonly BspTransitSpan[]
  /** Sarvashtakavarga bindus, index 0 = Aries. */
  sav?: readonly number[]
  profile?: BspLifeProfile
  /** Divisional placements by chart name (D9, D10, D7, D4, D24). */
  vargas?: Partial<Record<string, readonly BspVargaPlacement[]>>
  vargaLagnas?: Partial<Record<string, Rashi>>
  /** Lived years the user marked; used to learn which planets deliver in this chart. */
  feedback?: readonly BspFeedback[]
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
    ? { id: 'bcp', status: 'yes', note: nSay(lang, `Bhrigu Chakra also opens the ${nOrd(bcp, 'en')} in year ${year.year}.`, `भृगु चक्र भी वर्ष ${year.year} में ${nNom(bcp)} भाव खोलता है।`) }
    : { id: 'bcp', status: 'no', note: nSay(lang, `Bhrigu Chakra opens the ${nOrd(bcp, 'en')} this year, a different house.`, `भृगु चक्र इस वर्ष ${nNom(bcp)} भाव खोलता है, जो अलग भाव है।`) })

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
    const contributors = new Set<ClassicalGrahaId>()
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
      if (part > 0) contributors.add(a.planet)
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

    // The person's situation (only for the running year and later).
    let label = lang === 'hi' ? rule.hi : rule.en
    const adjusted: string[] = []
    if (input.profile && year.status !== 'past') {
      const adj = profileAdjust(rule.id, input.profile, year, lang)
      raw *= adj.factor
      if (adj.label) label = adj.label
      adjusted.push(...adj.notes)
    }

    // Divisional chart of the event.
    const varga = vargaCheck(rule.id, [...contributors], input, lang)
    if (varga) raw *= varga.verdict === 'strong' ? 1.2 : varga.verdict === 'weak' ? 0.75 : 1

    const pct = Math.min(95, Math.round(100 * (1 - Math.exp(-raw / 4))))
    if (pct < 15) continue
    out.push({
      id: rule.id,
      label,
      pct,
      reasons: [...new Set(reasons)].slice(0, 4),
      caution: Boolean(rule.caution),
      varga: varga ?? undefined,
      adjusted,
    })
  }
  return out.sort((a, b) => b.pct - a.pct).slice(0, 4)
}


// ── Life situation (desh, kaal, patra) ───────────────────────

function profileAdjust(
  id: BspEventId,
  p: BspLifeProfile,
  year: BspYear,
  lang: EngineLang,
): { factor: number; notes: string[]; label?: string } {
  const notes: string[] = []
  let factor = 1
  let label: string | undefined
  const married = p.marital === 'married'
  const single = p.marital === 'single'
  const kids = typeof p.children === 'number' ? p.children : null
  const touches7 = year.activations.some((a) => a.house === 7 && a.weight === 'full')

  if (id === 'marriage' && married) {
    factor *= 0.45
    label = nSay(lang, 'Spouse or partnership matter', 'जीवनसाथी या साझेदारी का विषय')
    notes.push(nSay(lang, 'Already married: the 7th is read as the spouse, a partnership or a contract.', 'पहले से विवाहित: सातवाँ भाव जीवनसाथी, साझेदारी या अनुबंध के रूप में पढ़ा जाता है।'))
  }
  if (id === 'child') {
    if (single) {
      factor *= 0.5
      notes.push(nSay(lang, 'Not married: childbirth is less likely; read it as a matter about children or creative work.', 'अविवाहित: संतान जन्म कम संभावित; इसे संतान या सृजन से जुड़ा विषय पढ़ें।'))
    } else if (married && kids === 0) {
      factor *= 1.15
      notes.push(nSay(lang, 'Married without children: a first child is read directly.', 'विवाहित, संतान नहीं: पहली संतान सीधे पढ़ी जाती है।'))
    } else if (married && kids === 1 && touches7) {
      factor *= 1.15
      notes.push(nSay(lang, 'One child already: the 7th is also the house of the second child.', 'एक संतान पहले से: सातवाँ भाव दूसरी संतान का भी है।'))
    } else if (kids != null && kids >= 2) {
      factor *= 0.6
      notes.push(nSay(lang, 'Two or more children: read as an event in the children’s lives rather than a birth.', 'दो या अधिक संतान: जन्म के बजाय संतान के जीवन की घटना पढ़ें।'))
    }
  }
  const work = p.work
  const WORK: Partial<Record<BspWork, Partial<Record<BspEventId, number>>>> = {
    student: { education: 1.3, career: 0.6, jobChange: 0.5 },
    retired: { career: 0.3, jobChange: 0.2, education: 0.5, spiritual: 1.3, health: 1.15 },
    homemaker: { career: 0.6, jobChange: 0.5, residence: 1.1 },
    business: { jobChange: 1 },
  }
  const f = work ? WORK[work]?.[id] : undefined
  if (f != null && f !== 1) {
    factor *= f
    notes.push(nSay(lang, `Adjusted for the present work: ${work}.`, `वर्तमान कार्य के अनुसार समायोजित: ${WORK_HI[work!]}।`))
  }
  if (id === 'jobChange' && work === 'business') {
    label = nSay(lang, 'Business change or expansion', 'व्यापार में परिवर्तन या विस्तार')
    notes.push(nSay(lang, 'In business: a job change is read as a change in the business.', 'व्यापार में: नौकरी परिवर्तन को व्यापार का परिवर्तन पढ़ें।'))
  }
  return { factor, notes, label }
}

const WORK_HI: Record<BspWork, string> = {
  student: 'विद्यार्थी', employed: 'नौकरी', business: 'व्यापार', homemaker: 'गृहस्थी', retired: 'सेवानिवृत्त',
}

// ── Divisional chart check ───────────────────────────────────

const EVENT_VARGA: Partial<Record<BspEventId, string>> = {
  marriage: 'D9', child: 'D7', career: 'D10', jobChange: 'D10', residence: 'D4', education: 'D24',
}

function vargaCheck(
  id: BspEventId,
  planets: readonly ClassicalGrahaId[],
  input: BspPredictInput,
  lang: EngineLang,
): BspVargaCheck | null {
  const chart = EVENT_VARGA[id]
  if (!chart || !planets.length) return null
  const rows = input.vargas?.[chart]
  const asc = input.vargaLagnas?.[chart]
  if (!rows?.length) return null
  let total = 0
  const parts: string[] = []
  for (const pid of planets) {
    const g = rows.find((r) => r.id === pid)
    if (!g) continue
    let sc = 0
    let dig = ''
    if (EXALTATION_SIGN[pid] === g.rashi) { sc += 1; dig = nSay(lang, 'exalted', 'उच्च') }
    else if (OWN_SIGNS[pid]?.includes(g.rashi)) { sc += 1; dig = nSay(lang, 'own sign', 'स्वराशि') }
    else if (DEBILITATION_SIGN[pid] === g.rashi) { sc -= 1; dig = nSay(lang, 'debilitated', 'नीच') }
    let where = ''
    if (asc) {
      const h = ((g.rashi - asc + 12) % 12) + 1
      if ([1, 4, 5, 7, 9, 10].includes(h)) sc += 0.5
      if ([6, 8, 12].includes(h)) sc -= 0.5
      where = nSay(lang, `${nOrd(h, 'en')} from the ${chart} lagna`, `${chart} लग्न से ${nNom(h)} भाव`)
    }
    total += sc
    const bits = [nR(g.rashi, lang), dig, where].filter(Boolean).join(', ')
    parts.push(`${nG(pid, lang)}: ${bits}`)
  }
  if (!parts.length) return null
  const avg = total / parts.length
  const verdict: BspVargaVerdict = avg >= 0.75 ? 'strong' : avg <= -0.5 ? 'weak' : 'neutral'
  const tail = verdict === 'strong'
    ? nSay(lang, 'The divisional chart supports it.', 'वर्ग कुंडली इसका समर्थन करती है।')
    : verdict === 'weak'
      ? nSay(lang, 'The divisional chart is weak for it: delay or a partial result.', 'वर्ग कुंडली इसके लिए कमज़ोर है: विलंब या आंशिक फल।')
      : nSay(lang, 'The divisional chart is neutral.', 'वर्ग कुंडली तटस्थ है।')
  return { chart, verdict, note: `${chart} · ${parts.join('; ')}${lang === 'hi' ? '।' : '.'} ${tail}` }
}

// ── Family view (bhavat bhavam) ──────────────────────────────

interface RelativeRule {
  id: BspRelative
  en: string
  hi: string
  house: number
  karakas: readonly ClassicalGrahaId[]
  charaKaraka?: string
  minAge?: number
}

const RELATIVES: readonly RelativeRule[] = [
  { id: 'father', en: 'Father', hi: 'पिता', house: 9, karakas: ['Su'], charaKaraka: 'PK' },
  { id: 'mother', en: 'Mother', hi: 'माता', house: 4, karakas: ['Mo'], charaKaraka: 'MK' },
  { id: 'spouse', en: 'Spouse', hi: 'जीवनसाथी', house: 7, karakas: ['Ve'], charaKaraka: 'DK', minAge: 18 },
  { id: 'child1', en: 'First child', hi: 'पहली संतान', house: 5, karakas: ['Ju'], charaKaraka: 'PiK', minAge: 20 },
  { id: 'child2', en: 'Second child', hi: 'दूसरी संतान', house: 7, karakas: ['Ju'], minAge: 22 },
  { id: 'youngerSibling', en: 'Younger sibling', hi: 'छोटे भाई-बहन', house: 3, karakas: ['Ma'], charaKaraka: 'BK' },
  { id: 'elderSibling', en: 'Elder sibling', hi: 'बड़े भाई-बहन', house: 11, karakas: ['Ju'] },
]

const GOOD_FROM = new Set([1, 2, 4, 5, 7, 9, 10, 11])
const HARD_FROM = new Set([6, 8, 12])
const MALEFIC = new Set<ClassicalGrahaId>(['Sa', 'Ma', 'Ra', 'Ke'])

function familyFor(
  year: BspYear,
  input: BspPredictInput,
  karakaOf: Map<string, ClassicalGrahaId>,
  lang: EngineLang,
): BspFamilyRead[] {
  const lordOfHouse = (h: number) => lordsOf(signOfHouse(input.ascRashi, h))
  const p = input.profile
  const out: BspFamilyRead[] = []
  for (const rel of RELATIVES) {
    if (rel.minAge && year.year < rel.minAge) continue
    if (year.status !== 'past' && p) {
      if ((rel.id === 'child1' || rel.id === 'child2') && p.marital === 'single' && !p.children) continue
      if (rel.id === 'child2' && p.children === 0) continue
    }
    const karakas = new Set<ClassicalGrahaId>(rel.karakas)
    const ck = rel.charaKaraka ? karakaOf.get(rel.charaKaraka) : undefined
    if (ck) karakas.add(ck)
    const relLord = lordOfHouse(rel.house)
    const name = lang === 'hi' ? rel.hi : rel.en

    let best: { score: number; house: HouseNumber; lines: string[]; caution: boolean } | null = null
    for (const a of year.activations) {
      const share = SHARE[a.weight]
      const from = (((a.house - rel.house + 12) % 12) + 1) as HouseNumber
      let score = 0
      const lines: string[] = []
      if (from === 1) {
        score += 3
        lines.push(nSay(lang, `${nG(a.planet, 'en')} activates the ${nOrd(a.house, 'en')}, the ${name.toLowerCase()}’s own house.`, `${nG(a.planet, 'hi')} ${nOrd(a.house, 'hi')} भाव सक्रिय करता है, जो ${name} का अपना भाव है।`))
      } else {
        const th = bspHouseThemes(from, lang).slice(0, 2).join(', ')
        if (GOOD_FROM.has(from) || HARD_FROM.has(from)) score += 1
        lines.push(nSay(lang, `Counted from the ${nOrd(rel.house, 'en')}, the activated ${nOrd(a.house, 'en')} is their ${nOrd(from, 'en')}: ${th}.`, `${nOrd(rel.house, 'hi')} भाव से गिनने पर सक्रिय ${nNom(a.house)} भाव उनका ${nNom(from)} भाव है: ${th}।`))
      }
      if (karakas.has(a.planet)) {
        score += 2
        lines.push(nSay(lang, `${nG(a.planet, 'en')} is the karaka of the ${name.toLowerCase()}.`, `${nG(a.planet, 'hi')} ${name} का कारक है।`))
      }
      if (a.planet === relLord) {
        score += 1.5
        lines.push(nSay(lang, `${nG(a.planet, 'en')} rules the ${nOrd(rel.house, 'en')}, their house.`, `${nG(a.planet, 'hi')} ${nOrd(rel.house, 'hi')} भाव का स्वामी है, उनका भाव।`))
      }
      score *= share
      const caution = HARD_FROM.has(from) && (MALEFIC.has(a.planet) || a.tone === 'challenging')
      if (!best || score > best.score) best = { score, house: from, lines, caution }
    }
    if (best && best.score >= 3) {
      out.push({ relative: rel.id, label: name, score: Math.round(best.score * 10) / 10, house: best.house, lines: best.lines, caution: best.caution })
    }
  }
  return out.sort((a, b) => b.score - a.score).slice(0, 3)
}


// ── Month timing ─────────────────────────────────────────────

function addMonths(isoDay: string, n: number): string {
  const d = new Date(`${isoDay}T00:00:00Z`)
  d.setUTCMonth(d.getUTCMonth() + n)
  return d.toISOString().slice(0, 10)
}

/** Sidereal (Lahiri) sign of the Sun on a date, to within about a day: it enters Aries near 14 April. */
export function bspSunSign(isoDay: string): Rashi {
  const d = new Date(`${isoDay}T12:00:00Z`)
  const startOfYear = Date.UTC(d.getUTCFullYear(), 0, 1)
  const doy = Math.floor((d.getTime() - startOfYear) / 86_400_000)
  const offset = (doy - 103 + 365) % 365
  return (Math.min(11, Math.floor(offset / 30.44)) + 1) as Rashi
}

function timingFor(
  year: BspYear,
  input: BspPredictInput,
  natalSign: Map<string, Rashi>,
  lang: EngineLang,
): BspTiming {
  const full = year.activations.filter((a) => a.weight === 'full')
  const acts = full.length ? full : year.activations
  const signs = new Set(acts.map((a) => a.sign))
  const tied = (lord: string) => acts.some((a) => lord === a.planet || lord === a.houseLord || natalSign.get(lord) === a.sign)
  const months: BspMonth[] = []
  for (let i = 0; i < 12; i++) {
    const start = addMonths(year.start, i)
    const end = addMonths(year.start, i + 1)
    const mid = addMonths(start, 0).slice(0, 8) + '15'
    let score = 0
    const notes: string[] = []
    const sun = bspSunSign(mid)
    if (signs.has(sun)) {
      score += 1
      notes.push(nSay(lang, `Sun in ${nR(sun, 'en')}`, `सूर्य ${nR(sun, 'hi')} में`))
    }
    for (const span of input.transits ?? []) {
      if ((span.id !== 'Ju' && span.id !== 'Sa') || !(span.start <= mid && mid < span.end)) continue
      for (const sign of signs) {
        const count = ((sign - span.rashi + 12) % 12) + 1
        if (count === 1 || DRISHTI[span.id]!.includes(count)) {
          score += span.id === 'Ju' ? 1.5 : 1
          notes.push(count === 1
            ? nSay(lang, `${nG(span.id as ClassicalGrahaId, 'en')} in ${nR(sign, 'en')}`, `${nG(span.id as ClassicalGrahaId, 'hi')} ${nR(sign, 'hi')} में`)
            : nSay(lang, `${nG(span.id as ClassicalGrahaId, 'en')} aspects ${nR(sign, 'en')}`, `${nG(span.id as ClassicalGrahaId, 'hi')} की ${nR(sign, 'hi')} पर दृष्टि`))
          break
        }
      }
    }
    for (const d of input.dashas ?? []) {
      if (d.level < 2 || d.level > 3) continue
      const ds = iso(d.start)
      const de = iso(d.end)
      if (!(ds <= mid && mid < de) || !tied(d.lord) || !natalSign.has(d.lord)) continue
      score += d.level === 2 ? 1.5 : 1
      const kind = d.level === 2 ? nSay(lang, 'antardasha', 'अंतर्दशा') : nSay(lang, 'pratyantar', 'प्रत्यंतर')
      notes.push(`${nG(d.lord as ClassicalGrahaId, lang)} ${kind}`)
      if (ds >= start && ds < end) score += 0.5
    }
    months.push({ start, score, notes })
  }
  let best = -1
  let at = 0
  for (let i = 0; i + 2 < months.length; i++) {
    const sum = months[i]!.score + months[i + 1]!.score + months[i + 2]!.score
    if (sum > best) { best = sum; at = i }
  }
  if (best <= 0) return { months, window: null }
  const from = months[at]!.start
  const to = addMonths(months[at + 2]!.start, 1)
  const fmt = (x: string) => monthLabel(x, lang)
  return {
    months,
    window: {
      from,
      to,
      label: nSay(lang, `Most likely ${fmt(from)} – ${fmt(addMonths(to, -1))}`, `सबसे संभावित ${fmt(from)} – ${fmt(addMonths(to, -1))}`),
    },
  }
}

// ── Remedies for hard years ──────────────────────────────────

function remediesFor(year: BspYear, events: readonly BspEvent[], lang: EngineLang): BspRemedy[] {
  const hard = year.tone === 'challenging' || events.some((e) => e.caution && e.pct >= 40)
  if (!hard) return []
  const planets = [...new Set(
    year.activations
      .filter((a) => a.weight === 'full' && (a.tone === 'challenging' || ['Sa', 'Ma', 'Ra', 'Ke'].includes(a.planet)))
      .map((a) => a.planet),
  )].slice(0, 2)
  return planets.map((planet) => {
    const t = getPlanetRemedyTeaching(planet, lang)
    const lines = [t.spiritual[0], t.donation[0], t.behavioral[0]].filter((x): x is string => Boolean(x))
    return { planet, name: t.name, lines }
  })
}

// ── Learning from lived years ────────────────────────────────

const OUTCOME_SCORE: Record<BspOutcome, number> = { yes: 1, partly: 0.5, no: 0 }

function calibrate(years: BspPredictedYear[], feedback: readonly BspFeedback[], lang: EngineLang): BspCalibration | null {
  const marked = feedback.filter((f) => years.some((y) => y.year === f.year && y.status === 'past'))
  if (!marked.length) return null
  const per = new Map<ClassicalGrahaId, { hits: number; total: number }>()
  let hit = 0
  for (const f of marked) {
    const y = years.find((x) => x.year === f.year)!
    let score = OUTCOME_SCORE[f.outcome]
    // A named event that the reading did not rank in its top three counts half.
    if (f.event && f.outcome !== 'no' && !y.events.slice(0, 3).some((e) => e.id === f.event)) score *= 0.5
    hit += score
    for (const p of new Set(y.activations.filter((a) => a.weight === 'full').map((a) => a.planet))) {
      const row = per.get(p) ?? { hits: 0, total: 0 }
      row.hits += score
      row.total += 1
      per.set(p, row)
    }
  }
  const byPlanet = [...per.entries()].map(([planet, r]) => ({
    planet,
    hits: Math.round(r.hits * 10) / 10,
    total: r.total,
    factor: Math.round((0.7 + 0.6 * (r.hits / r.total)) * 100) / 100,
  })).sort((a, b) => b.factor - a.factor)
  const hitRate = Math.round((hit / marked.length) * 100)
  const strong = byPlanet.filter((p) => p.factor >= 1.1).map((p) => p.planet)
  const weak = byPlanet.filter((p) => p.factor <= 0.85).map((p) => p.planet)
  const bits = [nSay(lang, `${marked.length} lived years marked; ${hitRate}% matched.`, `${marked.length} बीते वर्ष चिह्नित; ${hitRate}% मेल खाए।`)]
  if (strong.length) bits.push(nSay(lang, `${nJoin(strong.map((p) => nG(p, 'en')), 'en')} delivered on time, so their coming years are raised.`, `${nJoin(strong.map((p) => nG(p, 'hi')), 'hi')} ने समय पर फल दिया, इसलिए उनके आगे के वर्ष बढ़ाए गए।`))
  if (weak.length) bits.push(nSay(lang, `${nJoin(weak.map((p) => nG(p, 'en')), 'en')} did not deliver, so their coming years are lowered.`, `${nJoin(weak.map((p) => nG(p, 'hi')), 'hi')} ने फल नहीं दिया, इसलिए उनके आगे के वर्ष घटाए गए।`))
  return { marked: marked.length, hitRate, byPlanet, note: bits.join(' ') }
}

function applyCalibration(years: BspPredictedYear[], cal: BspCalibration, lang: EngineLang): void {
  const factorOf = new Map(cal.byPlanet.map((p) => [p.planet, p]))
  for (const y of years) {
    if (y.status === 'past') continue
    const learned = [...new Set(y.activations.filter((a) => a.weight === 'full').map((a) => a.planet))]
      .map((p) => factorOf.get(p))
      .filter((x): x is NonNullable<typeof x> => x != null)
    if (!learned.length) continue
    const f = learned.reduce((n, p) => n + p.factor, 0) / learned.length
    if (Math.abs(f - 1) < 0.05) continue
    const note = nSay(
      lang,
      `Learned from your lived years: ${learned.map((p) => `${nG(p.planet, 'en')} ${p.hits}/${p.total}`).join(', ')}.`,
      `आपके बीते वर्षों से सीखा: ${learned.map((p) => `${nG(p.planet, 'hi')} ${p.hits}/${p.total}`).join(', ')}।`,
    )
    for (const e of y.events) {
      e.pct = Math.max(15, Math.min(95, Math.round(e.pct * f)))
      e.adjusted.push(note)
    }
    y.events.sort((a, b) => b.pct - a.pct)
  }
}

function lagnaFitFor(input: BspPredictInput, feedback: readonly BspFeedback[], lang: EngineLang): { fit: BspLagnaFit[]; hint: string | null } | null {
  const named = feedback.filter((f) => f.event && f.outcome !== 'no')
  if (named.length < 3) return null
  const asc = input.ascRashi
  const options = [((asc + 10) % 12) + 1, asc, (asc % 12) + 1] as Rashi[]
  const fit = options.map((a) => {
    const r = buildBspPrediction({ ...input, ascRashi: a, feedback: undefined, profile: undefined, lang })
    let score = 0
    for (const f of named) {
      const y = r.years.find((x) => x.year === f.year)
      const rank = y?.events.findIndex((e) => e.id === f.event) ?? -1
      if (rank >= 0 && rank < 3) score += OUTCOME_SCORE[f.outcome] * (rank === 0 ? 1.5 : 1)
    }
    return { ascRashi: a, score: Math.round(score * 10) / 10, current: a === asc }
  })
  const here = fit.find((f) => f.current)!.score
  const better = fit.filter((f) => !f.current && f.score >= here + 1.5).sort((a, b) => b.score - a.score)[0]
  const hint = better
    ? nSay(
        lang,
        `Your lived events fit a ${nR(better.ascRashi, 'en')} lagna better (${better.score} vs ${here}). Check the birth time: it may be near the lagna boundary.`,
        `आपकी बीती घटनाएँ ${nR(better.ascRashi, 'hi')} लग्न से अधिक मेल खाती हैं (${better.score} बनाम ${here})। जन्म समय जाँचें: यह लग्न की सीमा के पास हो सकता है।`,
      )
    : null
  return { fit, hint }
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
    const events = eventsFor(y, input, confidence, karakaOf, lang)
    return {
      ...y,
      confidence,
      events,
      family: familyFor(y, input, karakaOf, lang),
      timing: timingFor(y, input, natalSign, lang),
      remedies: remediesFor(y, events, lang),
      feedback: input.feedback?.find((f) => f.year === y.year),
    }
  })

  const feedback = input.feedback ?? []
  const calibration = feedback.length ? calibrate(years, feedback, lang) : null
  if (calibration) applyCalibration(years, calibration, lang)
  const fit = feedback.length ? lagnaFitFor(input, feedback, lang) : null

  return {
    ...base,
    years,
    current: years.find((y) => y.status === 'current') ?? null,
    next: years.find((y) => y.status === 'future') ?? null,
    strongAhead: years.filter((y) => y.status !== 'past' && y.confidence.level === 'high').map((y) => y.year),
    hasDasha: Boolean(input.dashas?.length),
    hasTransit: Boolean(input.transits?.length),
    hasAshtakavarga: input.sav?.length === 12,
    hasProfile: Boolean(input.profile && (input.profile.marital || input.profile.work || input.profile.children != null)),
    vargasUsed: Object.keys(input.vargas ?? {}).filter((k) => (input.vargas?.[k]?.length ?? 0) > 0),
    calibration,
    lagnaFit: fit?.fit ?? null,
    lagnaHint: fit?.hint ?? null,
  }
}

interface DashaLike { lord: string; level: number; start: string | Date; end: string | Date; children?: DashaLike[] }

/** Mahadasha, antardasha and pratyantardasha periods, flattened. */
export function flattenBspDashas(nodes: readonly DashaLike[] | undefined): BspDashaPeriod[] {
  const out: BspDashaPeriod[] = []
  for (const md of nodes ?? []) {
    out.push({ lord: md.lord, level: 1, start: md.start, end: md.end })
    for (const ad of md.children ?? []) {
      out.push({ lord: ad.lord, level: 2, start: ad.start, end: ad.end })
      for (const pd of ad.children ?? []) out.push({ lord: pd.lord, level: 3, start: pd.start, end: pd.end })
    }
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
    vargas?: Partial<Record<string, readonly BspVargaPlacement[]>>
    vargaLagnas?: Partial<Record<string, Rashi>>
  },
  opts: {
    now?: Date
    lang?: EngineLang
    transits?: readonly BspTransitSpan[]
    profile?: BspLifeProfile
    feedback?: readonly BspFeedback[]
  } = {},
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
    profile: opts.profile,
    feedback: opts.feedback,
    vargas: pickVargas(chart.vargas),
    vargaLagnas: chart.vargaLagnas,
  })
}

function pickVargas(v: Partial<Record<string, readonly BspVargaPlacement[]>> | undefined) {
  const out: Partial<Record<string, readonly BspVargaPlacement[]>> = {}
  for (const k of new Set(Object.values(EVENT_VARGA))) if (v?.[k!]?.length) out[k!] = v[k!]
  return out
}

/** Label of an event type in the given language. */
export function bspEventLabel(id: BspEventId, lang: EngineLang = 'en'): string {
  const r = EVENTS.find((e) => e.id === id)!
  return lang === 'hi' ? r.hi : r.en
}

/** Every event type, in display order. */
export const BSP_EVENT_IDS: readonly BspEventId[] = EVENTS.map((e) => e.id)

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
