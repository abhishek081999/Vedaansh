// ─────────────────────────────────────────────────────────────
//  src/lib/engine/nadiGocharTriggers.ts
//  Bhrigu Nadi gochar triggers: a slow transit graha touching a
//  specific natal graha, read with Nadi aspects (same sign, trines
//  5/9, the 7th) plus Saturn's own 3rd/10th and Rahu's "2nd" (the
//  sign behind it, the way Rahu moves).
//
//  Rules taught in the gochar lectures:
//    Sa → natal Su   career-defining, mentor, father/elders, government
//    Ra → natal Sa   karmic shocks: family death rites, hospital
//    Ke → natal Sa   career churn: desk/department change, authority friction
//    Sa → natal Ma   stress, surgery, relocation, redo, legal, delays
//    Ra → natal Ra/Ke  node return / reversal, a new life chapter (~9 yr)
//
//  Each window says whether the natal chart already promises the pair
//  (a bond in D1 / D9 / D6), whether the target is afflicted, and whether
//  Saturn re-entered the sign retrograde (touched, left, came back), which
//  the lectures treat as the moment the result is delivered.
//  Pure: ephemeris only, no DB/React.
// ─────────────────────────────────────────────────────────────

import { dateToJD, jdToDate } from '@/lib/engine/ephemeris'
import { buildPlanetSignTimeline } from '@/lib/engine/transitAspects'
import { houseFrom } from '@/lib/engine/gocharRules'
import { fill, type EngineLang } from '@/lib/engine/lang'
import { gName, rName } from '@/lib/engine/divisionalLang'
import { NADI_GOCHAR_HI } from '@/lib/engine/locale/nadiGocharTriggers.hi'
import type { GrahaId, Rashi } from '@/types/astrology'

export type NadiRuleId = 'sa-su' | 'ra-sa' | 'ke-sa' | 'sa-ma' | 'node-return'
export type NadiRelation = 'conjunction' | 'trine' | 'opposition' | 'third' | 'tenth' | 'second'
export type NadiPromise = 'strong' | 'present' | 'weak'
export type NadiWindowStatus = 'past' | 'current' | 'upcoming'
export type NadiTone = 'mixed' | 'caution'
export type NadiLikelihood = 'likely' | 'possible' | 'unlikely'

/** Plain-language reading for one window, built from rule, house, promise and timing. */
export interface NadiPrediction {
  headline: string
  likelihood: NadiLikelihood
  likelihoodLabel: string
  /** Reading sentences, in order: how it acts, where it shows, promise, care, timing. */
  lines: string[]
  advice: string
}

export interface NadiNatalGraha {
  rashi: Rashi
  /** Navamsha sign. */
  d9?: Rashi
  /** Shashthamsha sign. */
  d6?: Rashi
}

export interface NadiGocharInput {
  ascRashi: Rashi
  natal: Partial<Record<GrahaId, NadiNatalGraha>>
  asOf?: Date
  /** Years before asOf to scan (post-mortem of past events). Default 12, max 30. */
  backYears?: number
  /** Years after asOf to scan. Default 6, max 15. */
  aheadYears?: number
  lang?: EngineLang
}

export interface NadiRuleInfo {
  id: NadiRuleId
  transit: GrahaId
  target: GrahaId
  tone: NadiTone
  title: string
  method: string
  themes: string[]
  promise: NadiPromise
  promiseLabel: string
  /** Vargas where the natal pair already bonds, e.g. ['D1', 'D9']. */
  promiseVargas: string[]
  targetAfflicted: boolean
}

export interface NadiTriggerWindow {
  id: string
  ruleId: NadiRuleId
  transit: GrahaId
  target: GrahaId
  relation: NadiRelation
  relationLabel: string
  transitSign: Rashi
  transitSignName: string
  houseFromLagna: number
  startIso: string
  endIso: string
  status: NadiWindowStatus
  /** Saturn entered this sign moving backwards, after already touching the target. */
  retroReturn: boolean
  /** 1–5: relation weight + natal promise + affliction + retro return. */
  intensity: number
  title: string
  detail: string
  prediction: NadiPrediction
}

export interface NadiGocharReport {
  asOfIso: string
  windowStartIso: string
  windowEndIso: string
  rules: NadiRuleInfo[]
  windows: NadiTriggerWindow[]
  summary: string
}

// ── Rule definitions ────────────────────────────────────────

interface RuleDef {
  id: NadiRuleId
  transit: 'Sa' | 'Ra' | 'Ke'
  /** Natal grahas this rule watches. */
  targets: GrahaId[]
  tone: NadiTone
}

const RULES: RuleDef[] = [
  { id: 'sa-su', transit: 'Sa', targets: ['Su'], tone: 'mixed' },
  { id: 'ra-sa', transit: 'Ra', targets: ['Sa'], tone: 'caution' },
  { id: 'ke-sa', transit: 'Ke', targets: ['Sa'], tone: 'caution' },
  { id: 'sa-ma', transit: 'Sa', targets: ['Ma'], tone: 'caution' },
  { id: 'node-return', transit: 'Ra', targets: ['Ra', 'Ke'], tone: 'mixed' },
]

export const NADI_GOCHAR_EN = {
  relation: {
    conjunction: 'over it (conjunction)',
    trine: 'trine (5/9)',
    opposition: '7th aspect',
    third: '3rd aspect',
    tenth: '10th aspect',
    second: "Rahu's 2nd (sign behind)",
  } as Record<NadiRelation, string>,
  promise: {
    strong: 'Strong natal promise',
    present: 'Natal promise present',
    weak: 'No natal bond',
  } as Record<NadiPromise, string>,
  rules: {
    'sa-su': {
      title: 'Saturn transiting natal Sun',
      method:
        'Bhrigu Nadi: when Saturn (karma) touches the natal Sun (soul, king) by conjunction, trine, 7th or its own 3rd/10th aspect, the career is made or broken. A retrograde return onto the Sun is when the result arrives.',
      themes: [
        'Career-defining turn: position, rise, or a major change',
        'A mentor or senior appears who will back you later',
        "An event for the father or an elder of the family",
        'Government, legal work, or meetings with influential people',
        "Visits to Lord Shiva's temples; temple or cow-service work",
      ],
    },
    'ra-sa': {
      title: 'Rahu transiting natal Saturn',
      method:
        'Saturn and Rahu are both karmic planets. When Rahu touches natal Saturn by trine, 7th, or its 2nd (the sign behind it, the way Rahu moves), sudden karmic events come. Stronger when natal Saturn is already afflicted.',
      themes: [
        "An elder's health or death rites in the family",
        'Hospitalisation or worry over a chronic illness',
        'An old debt or unfinished karma surfaces suddenly',
        'Guard against deception, rumours or scandal at work',
      ],
    },
    'ke-sa': {
      title: 'Ketu transiting natal Saturn',
      method:
        'Ketu cuts, changes and detaches. When it touches natal Saturn (karma) by conjunction, trine or 7th, the flow of work breaks or turns. With a natal Saturn-Ketu bond, expect about three such downturns in a life.',
      themes: [
        'Change of job, department, desk or office',
        'Friction with seniors over authority',
        'Disenchantment with work; a break or a trip helps',
        'Avoid rash, headless decisions',
      ],
    },
    'sa-ma': {
      title: 'Saturn transiting natal Mars',
      method:
        'Saturn and Mars are natural enemies. When Saturn touches natal Mars by conjunction, trine, 7th or its 3rd/10th aspect, stress and events rise. The outcome can still turn good later.',
      themes: [
        'Stress and temper; keep the mind cool',
        'Surgery, injury, or a cut from a metal object',
        'Shifting home or office, renovation',
        'Having to redo the same work',
        'Authorities, police or legal notices',
        'Delays; care when buying land or property',
      ],
    },
    'node-return': {
      title: 'Rahu-Ketu return / reversal',
      method:
        'Rahu-Ketu is the karmic axis. When transit Rahu reaches natal Rahu or natal Ketu (about every 9 years), a new chapter of life opens.',
      themes: [
        'A new life chapter: change of direction, work or relationships',
        'Matters of the natal Rahu-Ketu houses switch on',
        'The more afflicted the axis, the bigger the change',
      ],
    },
  } as Record<NadiRuleId, { title: string; method: string; themes: string[] }>,
  likelihood: {
    likely: 'Likely to manifest',
    possible: 'May manifest',
    unlikely: 'Mostly felt, not seen',
  } as Record<NadiLikelihood, string>,
  /** Areas of life by house, used for headline and "where it shows". */
  area: [
    '',
    'self, health and life direction',
    'family, money and speech',
    'effort, siblings and short trips',
    'home, mother, property and peace of mind',
    'children, studies and creative work',
    'health, debts, disputes and service',
    'partner, marriage and public dealings',
    'sudden events, research and hidden matters',
    'father, guru, fortune and long travel',
    'career, status and authority',
    'gains, network and elder siblings',
    'expenses, foreign places, hospitals and rest',
  ],
  headline: {
    'sa-su': 'A defining career phase, felt through {area}',
    'ra-sa': 'A karmic jolt around {area}',
    'ke-sa': 'Work breaks and turns around {area}',
    'sa-ma': 'Pressure and rework around {area}',
    'node-return': 'A new chapter opens around {area}',
  } as Record<NadiRuleId, string>,
  how: {
    conjunction: '{transit} sits right on natal {target}, so the effect is direct and strong.',
    trine: '{transit} works on natal {target} by trine, so events come through circumstances around you rather than head-on.',
    opposition: '{transit} faces natal {target} from the 7th, so it comes through other people: bosses, partners or rivals.',
    third: "Saturn's 3rd aspect on natal {target} asks for effort and courage; results come from pushing.",
    tenth: "Saturn's 10th aspect on natal {target} brings it through work, duty and authority.",
    second: "Rahu's backward reach onto natal {target} acts through family, money and speech.",
  } as Record<NadiRelation, string>,
  where: 'Transit {transit} moves through your {house} house ({transitArea}); natal {target} sits in your {natalHouse} house, so the result shows in matters of {targetArea}.',
  whereSame: 'Transit {transit} moves through your {house} house, where natal {target} sits, so the result shows in matters of {targetArea}.',
  whereNode: 'Transit Rahu returns to your {house} house ({transitArea}); the opposite house ({oppArea}) changes with it.',
  promiseLine: {
    strong: 'Your chart already links {transit} and {target} in {vargas}, so expect a concrete event, not just a mood.',
    present: 'The pair is linked only in {vargas}, so the event comes, but in a milder or partial form.',
    weak: 'There is no {transit}–{target} link in D1, D9 or D6, so this period is felt more than seen; small events at most.',
    node: 'Everyone carries the Rahu-Ketu axis, so a node return always turns a page; how big depends on the axis houses.',
  },
  afflicted: 'Natal {target} is already under a malefic, so take extra care with health, temper and disputes.',
  timing: {
    retro: 'This is the retrograde return: the matter set up on the first pass is delivered now.',
    retroLater: 'This first pass sets things up; the result lands on the retrograde return from {date}.',
    past: 'Look back at {start} – {end}: if an event of this kind happened, the reading holds for your chart.',
    current: 'Active now, until {end}.',
    upcoming: 'Prepare from {start}; it runs until {end}.',
  },
  advice: {
    'sa-su': 'Serve elders and mentors, keep dealings with authority clean, and visit a Shiva temple.',
    'ra-sa': "Look after elders' health, keep papers and debts in order, and avoid shortcuts.",
    'ke-sa': 'Do not quit or switch on impulse; a short break or pilgrimage clears the head.',
    'sa-ma': 'Keep your temper, drive and work with care, and double-check property and legal papers.',
    'node-return': 'Begin the new chapter on purpose and let go of what has run its course.',
  } as Record<NadiRuleId, string>,
  windowTitle: '{transit} in {sign}: {relation} natal {target}',
  windowDetail: 'Transit {transit} in the {house} house from Lagna ({sign}); {relation} natal {target}.',
  retroReturn: 'Retrograde return: it touched, left, and came back; this is when it delivers.',
  summaryNow: 'Active now: {list}.',
  summaryNone: 'No Nadi gochar trigger is active right now.',
  summaryNext: 'Next: {title} from {date}.',
}

function text(lang: EngineLang) {
  return lang === 'hi' ? NADI_GOCHAR_HI : NADI_GOCHAR_EN
}

// ── Relations ───────────────────────────────────────────────

/**
 * Relation from a graha in `fromSign` onto `targetSign` (Nadi + own aspects).
 * Rahu/Ketu are counted the same way; Rahu alone adds its backward "2nd".
 */
export function nadiRelation(fromSign: Rashi, planet: GrahaId, targetSign: Rashi): NadiRelation | null {
  const h = houseFrom(targetSign, fromSign)
  if (h === 1) return 'conjunction'
  if (h === 5 || h === 9) return 'trine'
  if (h === 7) return 'opposition'
  if (planet === 'Sa' && h === 3) return 'third'
  if (planet === 'Sa' && h === 10) return 'tenth'
  if (planet === 'Ra' && h === 12) return 'second'
  return null
}

const RELATION_WEIGHT: Record<NadiRelation, number> = {
  conjunction: 3,
  opposition: 2,
  trine: 2,
  third: 1,
  tenth: 1,
  second: 1,
}

const MALEFICS: GrahaId[] = ['Sa', 'Ma', 'Ra', 'Ke']

function bonded(a: Rashi | undefined, aId: GrahaId, b: Rashi | undefined, bId: GrahaId): boolean {
  if (a == null || b == null) return false
  return nadiRelation(a, aId, b) != null || nadiRelation(b, bId, a) != null
}

function natalPromise(rule: RuleDef, natal: NadiGocharInput['natal']): string[] {
  if (rule.id === 'node-return') return []
  const p = natal[rule.transit]
  const target = rule.targets[0]
  const t = natal[target]
  if (!p || !t) return []
  const out: string[] = []
  if (bonded(p.rashi, rule.transit, t.rashi, target)) out.push('D1')
  if (bonded(p.d9, rule.transit, t.d9, target)) out.push('D9')
  if (bonded(p.d6, rule.transit, t.d6, target)) out.push('D6')
  return out
}

function promiseLevel(rule: RuleDef, vargas: string[]): NadiPromise {
  // The node axis is always "promised": everyone has one.
  if (rule.id === 'node-return') return 'present'
  if (vargas.length >= 2) return 'strong'
  if (vargas.length === 1) return 'present'
  return 'weak'
}

/** Target shares a sign with, or sits 7th from, a malefic other than itself. */
function isAfflicted(target: GrahaId, natal: NadiGocharInput['natal']): boolean {
  const t = natal[target]
  if (!t) return false
  return MALEFICS.some(m => {
    if (m === target) return false
    if ((target === 'Ra' && m === 'Ke') || (target === 'Ke' && m === 'Ra')) return false
    const r = natal[m]?.rashi
    if (r == null) return false
    const h = houseFrom(t.rashi, r)
    return h === 1 || h === 7
  })
}

// ── Timeline ────────────────────────────────────────────────

interface Segment {
  rashi: Rashi
  startJd: number
  endJd: number
  retroEntry: boolean
}

function nextSign(r: Rashi): Rashi {
  return ((r % 12) + 1) as Rashi
}

function opposite(r: Rashi): Rashi {
  return (((r + 5) % 12) + 1) as Rashi
}

/** Saturn/Rahu sign spans; a direct planet entering from the next sign entered retrograde. */
function segmentsFor(pid: 'Sa' | 'Ra', start: Date, end: Date): Segment[] {
  const raw = buildPlanetSignTimeline(pid, start, end)
  return raw.map((s, i) => ({
    ...s,
    retroEntry: pid === 'Sa' && i > 0 && raw[i - 1].rashi === nextSign(s.rashi),
  }))
}

function isoOf(jd: number): string {
  return jdToDate(jd).toISOString().slice(0, 10)
}

function clampYears(v: number | undefined, def: number, max: number): number {
  if (v == null || !Number.isFinite(v)) return def
  return Math.max(0, Math.min(max, Math.round(v)))
}

const ORD_EN = ['', '1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th', '9th', '10th', '11th', '12th']
const ORD_HI = ['', 'पहले', 'दूसरे', 'तीसरे', 'चौथे', 'पाँचवें', 'छठे', 'सातवें', 'आठवें', 'नौवें', 'दसवें', 'ग्यारहवें', 'बारहवें']

function likelihoodOf(promise: NadiPromise, relation: NadiRelation, retroReturn: boolean, ruleId: NadiRuleId): NadiLikelihood {
  if (ruleId === 'node-return') return 'likely'
  if (promise === 'strong') return relation === 'third' || relation === 'second' ? 'possible' : 'likely'
  if (promise === 'present') return relation === 'conjunction' || retroReturn ? 'likely' : 'possible'
  return relation === 'conjunction' || retroReturn ? 'possible' : 'unlikely'
}

interface PredictionCtx {
  lang: EngineLang
  rule: RuleDef
  target: GrahaId
  relation: NadiRelation
  house: number
  natalHouse: number
  promise: NadiPromise
  vargas: string[]
  afflicted: boolean
  retroReturn: boolean
  /** Start of a later retrograde return onto the same target from the same sign. */
  retroLaterIso: string | null
  status: NadiWindowStatus
  startIso: string
  endIso: string
}

function buildPrediction(c: PredictionCtx): NadiPrediction {
  const T = text(c.lang)
  const g = (id: GrahaId) => gName(id, c.lang)
  const ord = (h: number) => (c.lang === 'hi' ? ORD_HI[h] : ORD_EN[h])
  const vars = { transit: g(c.rule.transit), target: g(c.target) }
  const lines: string[] = []

  if (c.rule.id === 'node-return') {
    lines.push(fill(T.whereNode, {
      house: ord(c.house),
      transitArea: T.area[c.house],
      oppArea: T.area[((c.house + 5) % 12) + 1],
    }))
    lines.push(T.promiseLine.node)
  } else {
    lines.push(fill(T.how[c.relation], vars))
    lines.push(fill(c.house === c.natalHouse ? T.whereSame : T.where, {
      ...vars,
      house: ord(c.house),
      transitArea: T.area[c.house],
      natalHouse: ord(c.natalHouse),
      targetArea: T.area[c.natalHouse],
    }))
    lines.push(fill(T.promiseLine[c.promise], { ...vars, vargas: c.vargas.join(', ') }))
    if (c.afflicted && c.rule.tone === 'caution') lines.push(fill(T.afflicted, vars))
  }

  if (c.retroReturn) lines.push(T.timing.retro)
  else if (c.retroLaterIso) lines.push(fill(T.timing.retroLater, { date: c.retroLaterIso }))
  lines.push(fill(T.timing[c.status], { start: c.startIso, end: c.endIso }))

  const likelihood = likelihoodOf(c.promise, c.relation, c.retroReturn, c.rule.id)
  // The headline names the house the result shows in: natal target's house for
  // planet rules, the transit house for the node return.
  const areaHouse = c.rule.id === 'node-return' ? c.house : c.natalHouse
  return {
    headline: fill(T.headline[c.rule.id], { area: T.area[areaHouse] }),
    likelihood,
    likelihoodLabel: T.likelihood[likelihood],
    lines,
    advice: T.advice[c.rule.id],
  }
}

// ── Main ────────────────────────────────────────────────────

export function analyzeNadiGocharTriggers(input: NadiGocharInput): NadiGocharReport {
  const lang = input.lang ?? 'en'
  const T = text(lang)
  const asOf = input.asOf ?? new Date()
  const back = clampYears(input.backYears, 12, 30)
  const ahead = clampYears(input.aheadYears, 6, 15)
  const start = new Date(asOf)
  start.setUTCFullYear(start.getUTCFullYear() - back)
  const end = new Date(asOf)
  end.setUTCFullYear(end.getUTCFullYear() + Math.max(1, ahead))
  const nowJd = dateToJD(asOf)

  const saturn = segmentsFor('Sa', start, end)
  const rahu = segmentsFor('Ra', start, end)
  const ketu: Segment[] = rahu.map(s => ({ ...s, rashi: opposite(s.rashi), retroEntry: false }))
  const byPlanet: Record<'Sa' | 'Ra' | 'Ke', Segment[]> = { Sa: saturn, Ra: rahu, Ke: ketu }

  const g = (id: GrahaId) => gName(id, lang)

  const rules: NadiRuleInfo[] = []
  const windows: NadiTriggerWindow[] = []

  for (const rule of RULES) {
    const targets = rule.targets.filter(id => input.natal[id] != null)
    if (!targets.length) continue
    const vargas = natalPromise(rule, input.natal)
    const promise = promiseLevel(rule, vargas)
    const afflicted = targets.some(id => isAfflicted(id, input.natal))
    const copy = T.rules[rule.id]
    rules.push({
      id: rule.id,
      transit: rule.transit,
      target: targets[0],
      tone: rule.tone,
      title: copy.title,
      method: copy.method,
      themes: [...copy.themes],
      promise,
      promiseLabel: T.promise[promise],
      promiseVargas: vargas,
      targetAfflicted: afflicted,
    })

    for (const target of targets) {
      const targetSign = input.natal[target]!.rashi
      const natalHouse = houseFrom(targetSign, input.ascRashi)
      const segs = byPlanet[rule.transit]
      for (let si = 0; si < segs.length; si++) {
        const seg = segs[si]
        // Node return counts only the transit node landing on the natal node.
        const relation =
          rule.id === 'node-return'
            ? (seg.rashi === targetSign ? 'conjunction' : null)
            : nadiRelation(seg.rashi, rule.transit, targetSign)
        if (!relation) continue

        const status: NadiWindowStatus =
          seg.endJd <= nowJd ? 'past' : seg.startJd > nowJd ? 'upcoming' : 'current'
        const retroReturn = seg.retroEntry
        const intensity = Math.max(
          1,
          Math.min(
            5,
            RELATION_WEIGHT[relation] +
              (promise === 'strong' ? 2 : promise === 'present' ? 1 : 0) +
              (afflicted && rule.tone === 'caution' ? 1 : 0) +
              (retroReturn ? 1 : 0) -
              1,
          ),
        )
        const house = houseFrom(seg.rashi, input.ascRashi)
        const sign = rName(seg.rashi, lang)
        const relLabel = T.relation[relation]
        const startIso = isoOf(seg.startJd)
        const endIso = isoOf(seg.endJd)
        // A direct first pass whose sign Saturn re-enters retrograde soon after.
        const later = !retroReturn
          ? segs.slice(si + 1, si + 4).find(s => s.rashi === seg.rashi && s.retroEntry)
          : undefined
        const prediction = buildPrediction({
          lang, rule, target, relation, house, natalHouse, promise, vargas, afflicted,
          retroReturn,
          retroLaterIso: later ? isoOf(later.startJd) : null,
          status, startIso, endIso,
        })
        windows.push({
          id: `${rule.id}-${target}-${startIso}`,
          ruleId: rule.id,
          transit: rule.transit,
          target,
          relation,
          relationLabel: relLabel,
          transitSign: seg.rashi,
          transitSignName: sign,
          houseFromLagna: house,
          startIso,
          endIso,
          status,
          retroReturn,
          intensity,
          title: fill(T.windowTitle, { transit: g(rule.transit), sign, relation: relLabel, target: g(target) }),
          detail:
            fill(T.windowDetail, {
              transit: g(rule.transit),
              house: lang === 'hi' ? ORD_HI[house] : ORD_EN[house],
              sign,
              relation: relLabel,
              target: g(target),
            }) + (retroReturn ? ` ${T.retroReturn}` : ''),
          prediction,
        })
      }
    }
  }

  windows.sort((a, b) => a.startIso.localeCompare(b.startIso) || b.intensity - a.intensity)

  const current = windows.filter(w => w.status === 'current')
  const next = windows.find(w => w.status === 'upcoming')
  const parts: string[] = []
  if (current.length) parts.push(fill(T.summaryNow, { list: current.map(w => w.title).join('; ') }))
  else parts.push(T.summaryNone)
  if (next) parts.push(fill(T.summaryNext, { title: next.title, date: next.startIso }))

  return {
    asOfIso: asOf.toISOString().slice(0, 10),
    windowStartIso: start.toISOString().slice(0, 10),
    windowEndIso: end.toISOString().slice(0, 10),
    rules,
    windows,
    summary: parts.join(' '),
  }
}
