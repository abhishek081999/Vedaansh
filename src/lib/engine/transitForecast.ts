// ─────────────────────────────────────────────────────────────
//  src/lib/engine/transitForecast.ts
//  Predictive transit forecast — scores each sampled date by
//  gochar-from-Moon (with Vedha), Bhinna/Sarva Ashtakavarga,
//  Vimshottari MD/AD activation and Ju/Sa double transit on
//  houses from Lagna. Produces an overall "transit weather" curve,
//  six life-area tracks, favourable / caution windows, slow-planet
//  sign tracks and ingress / station events.
// ─────────────────────────────────────────────────────────────

import {
  SWISSEPH_IDS,
  dateToJD,
  jdToDate,
  getPlanetPosition,
  signOf,
  ketuLongitude,
} from '@/lib/engine/ephemeris'
import { transitRelationToSign } from '@/lib/engine/aspects'
import {
  evaluateGochar,
  houseFrom,
  type GocharPlanet,
  type GocharStatus,
} from '@/lib/engine/gocharRules'
import { fill, type EngineLang } from '@/lib/engine/lang'
import { gName, rName } from '@/lib/engine/divisionalLang'
import { TRANSIT_FORECAST_HI } from '@/lib/engine/locale/transitForecast.hi'
import { GRAHA_NAMES, RASHI_NAMES, type Dignity, type GrahaId, type Rashi } from '@/types/astrology'
import {
  FORECAST_AREAS,
  forecastAreaLabel,
  type ForecastAreaDef,
  type ForecastAreaId,
} from '@/lib/engine/transitForecastAreas'
import { buildForecastPredictions, type ForecastPredictions } from '@/lib/engine/transitPredictions'
import { moorthyMetalFromMoonHouse, type MoorthyMetal } from '@/lib/engine/moorthyNirnaya'
import { NAKSHATRA_HI } from '@/i18n/jyotish'
import { NAKSHATRA_NAMES } from '@/types/astrology'
import { houseTopics } from '@/lib/engine/transitHouseText'
import { isoDateInZone } from '@/lib/engine/zoneDate'
import { KAKSHYA_LORDS, KAKSHYA_SPAN_DEG, kakshyaIndexFromDegree, type KakshyaLord } from '@/lib/engine/ashtakavargaKakshya'

// ── Public types ─────────────────────────────────────────────

export {
  FORECAST_AREAS,
  forecastAreaLabel,
  type ForecastAreaDef,
  type ForecastAreaId,
} from '@/lib/engine/transitForecastAreas'

export interface ForecastDashaSpan {
  md: GrahaId
  ad: GrahaId
  startIso: string
  endIso: string
}

export interface ForecastNatal {
  ascRashi: Rashi
  moonRashi: Rashi
  /** Bhinnashtakavarga bindus per planet, 12 values Aries-first. */
  bav?: Partial<Record<GocharPlanet, number[]>>
  /** Sarvashtakavarga, 12 values Aries-first. */
  sav?: number[]
  dashas?: ForecastDashaSpan[]
  /** Natal sign of each graha — lets a double transit count via the house lord. */
  natalRashis?: Partial<Record<GrahaId, Rashi>>
  /** Natal dignity of each graha — a strong natal planet gives fuller good transits and softer bad ones. */
  natalDignity?: Partial<Record<GrahaId, Dignity>>
  /**
   * Prastara (contributor-level BAV) for Jupiter and Saturn: for each kakshya
   * lord, 12 values Aries-first, 1 where that lord gave a bindu.
   */
  kakshya?: Partial<Record<KakshyaPlanet, Partial<Record<KakshyaLord, number[]>>>>
  /** Natal Moon nakshatra (0–26), for Tarabala. */
  moonNakshatra?: number
  /** Arudha Lagna sign (Jaimini), for the image / outer-world view. */
  arudhaRashi?: Rashi
  /** Birth date (YYYY-MM-DD): a return needs most of a cycle of life behind it. */
  birthIso?: string
}

export type ViewpointTone = 'supportive' | 'caution' | 'mixed'

export interface ViewpointLine {
  planet: GocharPlanet
  house: number
  tone: ViewpointTone
  text: string
}

/** Slow transits read from another reference point (Arudha Lagna, Mahadasha lord). */
export interface ForecastViewpoint {
  id: 'arudha' | 'dashaLord' | 'stars'
  title: string
  intro: string
  lines: ViewpointLine[]
}

export type DayVerdict = 'good' | 'mixed' | 'avoid'

/** One day of Moon strength: Chandrabala (Moon's house from natal Moon) and Tarabala (its star from your birth star). */
export interface ForecastDay {
  dateIso: string
  moonRashi: Rashi
  /** House of the transiting Moon counted from the natal Moon. */
  chandraHouse: number
  chandraGood: boolean
  /** 1–9; only when the birth nakshatra is known. */
  taraNumber?: number
  taraName?: string
  taraQuality?: 'auspicious' | 'inauspicious' | 'neutral'
  verdict: DayVerdict
  note: string
}

export type KakshyaPlanet = 'Ju' | 'Sa'

/** One 3°45′ kakshya stretch of a slow graha's transit. */
export interface ForecastKakshyaSegment {
  planet: KakshyaPlanet
  rashi: Rashi
  signName: string
  /** 0–7 within the sign. */
  kakshyaIndex: number
  lord: KakshyaLord
  lordName: string
  /** The kakshya lord gave a bindu in this planet's BAV for the sign: results can show. */
  hasBindu: boolean
  fromDeg: number
  toDeg: number
  startIso: string
  endIso: string
  houseFromLagna: number
}

export interface ForecastSampleInput {
  signs: Partial<Record<GocharPlanet, Rashi>>
  md?: GrahaId
  ad?: GrahaId
  /** Grahas too close to the Sun to give full results. */
  combust?: Partial<Record<GocharPlanet, boolean>>
}

export type DashaRole = 'MD' | 'AD' | 'MD+AD'

export interface ForecastDriver {
  planet: GocharPlanet
  planetName: string
  sign: Rashi
  signName: string
  houseFromMoon: number
  houseFromLagna: number
  status: GocharStatus
  vedhaBy?: GocharPlanet
  bindus?: number
  dashaRole?: DashaRole
  /** Signed share of the overall score, −1…+1. */
  impact: number
  text: string
}

export interface AreaReading {
  id: ForecastAreaId
  label: string
  /** 0–100, 50 = neutral. */
  score: number
  /** 0–100 — how strongly the area is being "switched on". */
  activation: number
  doubleTransit: boolean
  /** False when neither running dasha lord rules or occupies the area's houses (results muted). */
  dashaLinked?: boolean
  notes: string[]
}

export interface ForecastSampleResult {
  overall: number
  drivers: ForecastDriver[]
  areas: AreaReading[]
}

export interface ForecastPoint {
  dateIso: string
  overall: number
  md?: GrahaId
  ad?: GrahaId
  areas: Record<ForecastAreaId, { score: number; activation: number; doubleTransit: boolean }>
}

export type ForecastWindowKind = 'favourable' | 'caution'

export interface ForecastWindow {
  kind: ForecastWindowKind
  startIso: string
  endIso: string
  peak: number
  avg: number
  leadArea: ForecastAreaId
  leadAreaLabel: string
  drivers: string[]
  summary: string
}

export interface ForecastTrackSegment {
  planet: GocharPlanet
  rashi: Rashi
  signName: string
  startIso: string
  endIso: string
  houseFromLagna: number
  houseFromMoon: number
  favourable: boolean
  bindus?: number
  /** Traditional part of the stay in which this graha gives its results. */
  resultPhase: ResultPhase
  /** Dates (within the forecast) when the graha is in that part of the sign. */
  peakStartIso?: string
  peakEndIso?: string
  /** Plain note on when in this stay the results are said to come. */
  phaseNote: string
}

export type ResultPhase = 'start' | 'middle' | 'end' | 'throughout'

/**
 * When in its stay a graha gives results (Phaladeepika tradition): Sun and Mars
 * at the beginning, Jupiter and Venus in the middle, Moon and Saturn at the end,
 * Mercury throughout. Rahu and Ketu follow Saturn.
 */
export const RESULT_PHASE: Record<GocharPlanet, ResultPhase> = {
  Su: 'start', Ma: 'start', Ju: 'middle', Ve: 'middle', Mo: 'end', Sa: 'end', Ra: 'end', Ke: 'end', Me: 'throughout',
}

export type Murti = 'gold' | 'silver' | 'copper' | 'iron'

const MURTI_OF_METAL: Record<MoorthyMetal, Murti> = { swarna: 'gold', rajata: 'silver', tamra: 'copper', loha: 'iron' }

/** Phaladeepika: Moon 1/6/11 gold, 2/5/9 silver, 3/7/10 copper, 4/8/12 iron (from the natal Moon). Same rule as the bi-wheel's Moorthy. */
export function murtiOf(moonHouse: number): Murti {
  return MURTI_OF_METAL[moorthyMetalFromMoonHouse(moonHouse)]
}

const MURTI_EN: Record<Murti, string> = {
  gold: 'Gold (Swarna) — very good',
  silver: 'Silver (Rajata) — good',
  copper: 'Copper (Tamra) — moderate',
  iron: 'Iron (Loha) — difficult',
}

export type ForecastEventKind = 'ingress' | 'retrograde' | 'direct' | 'dasha' | 'combust' | 'war' | 'return' | 'star'

export interface ForecastEvent {
  dateIso: string
  planet: GrahaId
  kind: ForecastEventKind
  label: string
  detail: string
  tone: 'supportive' | 'caution' | 'mixed'
  /** Murti Nirnaya for a sign change: the transiting Moon's house from the natal Moon. */
  murti?: Murti
}

export interface AreaOutlook {
  id: ForecastAreaId
  label: string
  now: number
  avg: number
  trend: 'rising' | 'falling' | 'steady'
  bestWindow?: { startIso: string; endIso: string; avg: number }
  nextDoubleTransitIso?: string
  notes: string[]
}

export interface TransitForecastReport {
  asOfIso: string
  endIso: string
  stepDays: number
  now: ForecastSampleResult & { md?: GrahaId; ad?: GrahaId }
  trend30: number
  points: ForecastPoint[]
  windows: ForecastWindow[]
  areaOutlooks: AreaOutlook[]
  tracks: ForecastTrackSegment[]
  events: ForecastEvent[]
  headline: string
  method: string[]
  /** Written predictions: overview, per area, month by month, per window. */
  predictions: ForecastPredictions
  /** Jupiter / Saturn kakshya stretches (only when prastara was sent). */
  kakshya: ForecastKakshyaSegment[]
  /** Plain lines on the current kakshya of Jupiter and Saturn. */
  kakshyaNotes: string[]
  /** Next 30 days by Chandrabala + Tarabala. */
  days: ForecastDay[]
  /** One plain line naming the best days and the days to go easy. */
  daysSummary: string
  /** The slow transits now, read from the Arudha Lagna and from the Mahadasha lord. */
  viewpoints: ForecastViewpoint[]
}

// ── Constants ────────────────────────────────────────────────

export const FORECAST_GRAHAS: readonly GocharPlanet[] = ['Su', 'Ma', 'Me', 'Ju', 'Ve', 'Sa', 'Ra', 'Ke']

/** Slow grahas dominate long-range forecasts; fast ones only colour weeks. */
const WEIGHTS: Record<GocharPlanet, number> = {
  Su: 1, Mo: 0, Ma: 1.5, Me: 0.8, Ju: 3, Ve: 1, Sa: 3, Ra: 2, Ke: 1.5,
}

const TRACK_GRAHAS: readonly GocharPlanet[] = ['Ju', 'Sa', 'Ra', 'Ke', 'Ma']
const STATION_GRAHAS: readonly GocharPlanet[] = ['Ju', 'Sa', 'Ma', 'Me', 'Ve']

/** Combustion orbs from the Sun (Surya Siddhanta); Mercury and Venus are closer when retrograde. */
const COMBUST_ORB: Partial<Record<GocharPlanet, { direct: number; retro: number }>> = {
  Ma: { direct: 17, retro: 17 },
  Me: { direct: 14, retro: 12 },
  Ju: { direct: 11, retro: 11 },
  Ve: { direct: 10, retro: 8 },
  Sa: { direct: 15, retro: 15 },
}
export const COMBUST_FACTOR = 0.6
/** Combustion events are listed for these (Mercury combusts too often to list). */
const COMBUST_EVENT_GRAHAS: readonly GocharPlanet[] = ['Ju', 'Sa', 'Ma', 'Ve']
const WAR_GRAHAS: readonly GocharPlanet[] = ['Ma', 'Me', 'Ju', 'Ve', 'Sa']
/** Graha yuddha: two of Mars–Saturn within 1° of longitude. */
const WAR_ORB = 1

export function isCombust(p: GocharPlanet, sunLon: number, lon: number, retro: boolean): boolean {
  const orb = COMBUST_ORB[p]
  if (!orb) return false
  const gap = Math.abs(((lon - sunLon + 540) % 360) - 180)
  return gap <= (retro ? orb.retro : orb.direct)
}
const UPACHAYA = new Set([3, 6, 10, 11])

const SIGN_LORD: Record<Rashi, GrahaId> = {
  1: 'Ma', 2: 'Ve', 3: 'Me', 4: 'Mo', 5: 'Su', 6: 'Me',
  7: 'Ve', 8: 'Ma', 9: 'Ju', 10: 'Sa', 11: 'Sa', 12: 'Ju',
}

const DAY_MS = 24 * 60 * 60 * 1000

// ── Helpers ──────────────────────────────────────────────────

function clamp(v: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, v))
}

function ordinal(n: number, lang: EngineLang = 'en'): string {
  if (lang === 'hi') return TRANSIT_FORECAST_HI.ordinal[n] ?? String(n)
  const s = ['th', 'st', 'nd', 'rd']
  const v = n % 100
  return `${n}${s[(v - 20) % 10] ?? s[v] ?? s[0]}`
}

function planetLabel(id: GrahaId, lang: EngineLang): string {
  return lang === 'hi' ? gName(id, 'hi') : GRAHA_NAMES[id]
}

function signLabel(rashi: Rashi, lang: EngineLang): string {
  return lang === 'hi' ? rName(rashi, 'hi') : RASHI_NAMES[rashi]
}

export function signOfHouse(ascRashi: Rashi, house: number): Rashi {
  return ((((ascRashi - 1) + (house - 1)) % 12) + 1) as Rashi
}

function utcNoon(d: Date): Date {
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 12, 0, 0))
}

function toIsoDate(d: Date): string {
  return d.toISOString().slice(0, 10)
}

/** "4 Feb 2027" (en) / Hindi equivalent — for prose; ISO stays in data fields. */
function fmtDay(iso: string, lang: EngineLang): string {
  return new Intl.DateTimeFormat(lang === 'hi' ? 'hi-IN' : 'en-IN', {
    day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC',
  }).format(new Date(`${iso}T12:00:00Z`))
}

function dashaRoleOf(p: GrahaId, md?: GrahaId, ad?: GrahaId): DashaRole | undefined {
  if (md === p && ad === p) return 'MD+AD'
  if (md === p) return 'MD'
  if (ad === p) return 'AD'
  return undefined
}

function dashaMultiplier(role?: DashaRole): number {
  if (role === 'MD+AD') return 1.8
  if (role === 'MD') return 1.6
  if (role === 'AD') return 1.35
  return 1
}

/**
 * Bhinnashtakavarga bindus in the transited sign, −1…+1. Four or more
 * bindus support the transit (4 mildly, 8 fully); three or fewer weaken it.
 */
export function bavValue(bindus: number): number {
  return bindus >= 4 ? clamp(0.25 + (bindus - 4) * 0.1875, 0, 1) : clamp((bindus - 4) / 4, -1, 0)
}

const STRONG_DIGNITY = new Set<Dignity>(['exalted', 'moolatrikona', 'own'])
const WEAK_DIGNITY = new Set<Dignity>(['debilitated', 'great_enemy'])

/**
 * Natal strength: a graha strong in the birth chart gives fuller good
 * transits and softer bad ones; a weak one the reverse. −1…+1 in, out.
 */
export function natalStrengthAdjust(value: number, dignity?: Dignity): number {
  if (!dignity) return value
  if (STRONG_DIGNITY.has(dignity)) return clamp(value > 0 ? value * 1.2 : value * 0.75, -1, 1)
  if (WEAK_DIGNITY.has(dignity)) return clamp(value > 0 ? value * 0.75 : value * 1.2, -1, 1)
  return value
}

/** Malefics whose Janma / Ashtama / Vyaya transits count as severe. Jupiter is a benefic: never severe. */
const SEVERE_GRAHAS = new Set<GocharPlanet>(['Sa', 'Ra', 'Ke', 'Ma'])

/** Exaltation and own signs — a graha there does less harm from a bad house. */
const DIGNIFIED_SIGNS: Record<GocharPlanet, readonly number[]> = {
  Su: [1, 5], Mo: [2, 4], Ma: [1, 8, 10], Me: [3, 6], Ju: [4, 9, 12],
  Ve: [2, 7, 12], Sa: [7, 10, 11], Ra: [], Ke: [],
}

/**
 * Gochar value −1…+1. Malefics have only three favourable houses, so a plain
 * ±1 skews every chart negative: ordinary unfavourable houses count −0.45 and
 * only malefics in Janma / Ashtama / Vyaya (1, 8, 12 from Moon) — plus
 * Saturn's Ardhashtama (4th) — count as severe. Jupiter in the 8th / 12th
 * sits between the two. A graha in its own or exaltation sign has the
 * penalty halved.
 */
export function gocharValue(p: GocharPlanet, status: GocharStatus, houseFromMoon: number, sign?: Rashi): number {
  if (status === 'favourable') return 1
  if (status === 'vedha') return 0
  const severe = SEVERE_GRAHAS.has(p) && (houseFromMoon === 1 || houseFromMoon === 8 || houseFromMoon === 12 || (p === 'Sa' && houseFromMoon === 4))
  // Jupiter is weakest in the 8th and 12th from Moon: heavier than its other bad houses, lighter than a malefic's.
  const jupiterWeak = p === 'Ju' && (houseFromMoon === 8 || houseFromMoon === 12)
  const penalty = severe ? -0.9 : jupiterWeak ? -0.7 : -0.45
  return sign != null && DIGNIFIED_SIGNS[p].includes(sign) ? penalty / 2 : penalty
}

function statusLabel(s: GocharStatus, lang: EngineLang = 'en', vedhaBy?: GocharPlanet, vipareetaBy?: GocharPlanet): string {
  if (lang === 'hi') {
    const H = TRANSIT_FORECAST_HI.status
    if (s === 'favourable') return H.favourable
    if (s === 'vedha') {
      return fill(H.vedha, { planet: vedhaBy ? planetLabel(vedhaBy, lang) : H.vedhaFallback })
    }
    if (vipareetaBy) return fill(H.vipareeta, { planet: planetLabel(vipareetaBy, lang) })
    return H.challenging
  }
  if (s === 'favourable') return 'favourable'
  if (s === 'vedha') return `blocked by ${vedhaBy ? GRAHA_NAMES[vedhaBy] : 'Vedha'}`
  if (vipareetaBy) return `challenging, but eased by ${GRAHA_NAMES[vipareetaBy]} (Vipareeta Vedha)`
  return 'challenging'
}

// ── Pure scoring ─────────────────────────────────────────────

/**
 * Score a single moment from transit signs. Pure — no ephemeris.
 * Overall: weighted gochar-from-Moon (Vedha aware) blended with BAV bindus,
 * amplified for the running MD/AD lords. Areas: Ju/Sa/nodes/Mars influence
 * on the area's houses from Lagna, SAV baseline and house-lord dasha.
 */
export function scoreForecastSample(
  natal: ForecastNatal,
  sample: ForecastSampleInput,
  lang: EngineLang = 'en',
): ForecastSampleResult {
  const { signs, md, ad, combust } = sample
  const hi = lang === 'hi'
  const H = TRANSIT_FORECAST_HI

  const housesFromMoon: Partial<Record<GocharPlanet, number>> = {}
  for (const p of FORECAST_GRAHAS) {
    const s = signs[p]
    if (s) housesFromMoon[p] = houseFrom(s, natal.moonRashi)
  }

  let num = 0
  let den = 0
  const raw: Array<Omit<ForecastDriver, 'impact'> & { contrib: number }> = []

  for (const p of FORECAST_GRAHAS) {
    const sign = signs[p]
    if (!sign) continue
    const ev = evaluateGochar(p, housesFromMoon)
    if (!ev) continue
    // Vipareeta Vedha cancels the bad results: neutral, like an ordinary Vedha.
    const g = ev.vipareetaBy ? 0 : gocharValue(p, ev.status, ev.houseFromMoon, sign)
    const bindus = natal.bav?.[p]?.[sign - 1]
    const blended = bindus != null ? 0.6 * g + 0.4 * bavValue(bindus) : g
    const dignity = natal.natalDignity?.[p]
    const isCombust = combust?.[p] === true
    // A combust graha loses strength: both its good and bad results shrink.
    const v = natalStrengthAdjust(blended, dignity) * (isCombust ? COMBUST_FACTOR : 1)
    const role = dashaRoleOf(p, md, ad)
    const wm = WEIGHTS[p] * dashaMultiplier(role)
    num += wm * v
    den += wm

    const pName = planetLabel(p, lang)
    const sName = signLabel(sign, lang)
    const parts = hi
      ? [
          fill(H.driver.line, {
            planet: pName,
            sign: sName,
            house: ordinal(ev.houseFromMoon, lang),
            status: statusLabel(ev.status, lang, ev.vedhaBy, ev.vipareetaBy),
          }),
        ]
      : [
          `${GRAHA_NAMES[p]} in ${RASHI_NAMES[sign]} — ${ordinal(ev.houseFromMoon)} from Moon (${statusLabel(ev.status, 'en', ev.vedhaBy, ev.vipareetaBy)})`,
        ]
    if (isCombust) parts.push(hi ? H.driver.combust : 'combust (close to the Sun, weaker)')
    if (bindus != null) {
      if (hi) {
        const qual = bindus >= 5 ? H.driver.strong : bindus === 4 ? H.driver.good : H.driver.weak
        parts.push(fill(H.driver.bindus, { n: bindus, qual }))
      } else {
        parts.push(`${bindus} BAV bindus${bindus >= 5 ? ' (strong)' : bindus === 4 ? ' (good)' : ' (weak)'}`)
      }
    }
    if (role) {
      parts.push(hi ? fill(H.driver.dashaAmp, { role }) : `${role} lord — results amplified`)
    }
    if (dignity && (STRONG_DIGNITY.has(dignity) || WEAK_DIGNITY.has(dignity))) {
      const strong = STRONG_DIGNITY.has(dignity)
      parts.push(hi ? (strong ? H.driver.natalStrong : H.driver.natalWeak) : strong ? 'strong in your birth chart' : 'weak in your birth chart')
    }

    raw.push({
      planet: p,
      planetName: pName,
      sign,
      signName: sName,
      houseFromMoon: ev.houseFromMoon,
      houseFromLagna: houseFrom(sign, natal.ascRashi),
      status: ev.status,
      vedhaBy: ev.vedhaBy,
      bindus,
      dashaRole: role,
      contrib: wm * v,
      text: `${parts.join('; ')}.`,
    })
  }

  const overallRaw = den > 0 ? num / den : 0
  const overall = Math.round(50 + 50 * Math.tanh(1.4 * overallRaw))
  const drivers: ForecastDriver[] = raw
    .map(({ contrib, ...d }) => ({ ...d, impact: den > 0 ? Math.round((contrib / den) * 1000) / 1000 : 0 }))
    .sort((a, b) => Math.abs(b.impact) - Math.abs(a.impact))

  const areas = FORECAST_AREAS.map(def => scoreArea(def, natal, signs, overallRaw, md, ad, lang))
  return { overall, drivers, areas }
}

function scoreArea(
  def: ForecastAreaDef,
  natal: ForecastNatal,
  signs: Partial<Record<GocharPlanet, Rashi>>,
  overallRaw: number,
  md?: GrahaId,
  ad?: GrahaId,
  lang: EngineLang = 'en',
): AreaReading {
  let actSum = 0
  let toneSum = 0
  let wtSum = 0
  let doubleTransit = false
  const notes: string[] = []
  const hi = lang === 'hi'
  const N = TRANSIT_FORECAST_HI.notes

  const houses = [
    ...def.primary.map(h => ({ h, wt: 1, primary: true })),
    ...def.secondary.map(h => ({ h, wt: 0.55, primary: false })),
  ]

  for (const { h, wt, primary } of houses) {
    const hs = signOfHouse(natal.ascRashi, h)
    const upachaya = UPACHAYA.has(h)
    let act = 0
    let tone = 0

    const ju = signs.Ju ? transitRelationToSign(signs.Ju, 'Ju', hs) : null
    const sa = signs.Sa ? transitRelationToSign(signs.Sa, 'Sa', hs) : null

    if (ju) {
      act += ju === 'conjunction' ? 1 : 0.8
      tone += ju === 'conjunction' ? 1 : 0.8
      if (primary) {
        notes.push(
          hi
            ? fill(ju === 'conjunction' ? N.juTransit : N.juAspect, {
                house: ordinal(h, lang),
                sign: signLabel(hs, lang),
              })
            : `Jupiter ${ju === 'conjunction' ? 'transits' : 'aspects'} the ${ordinal(h)} (${RASHI_NAMES[hs]})`,
        )
      }
    }
    if (sa) {
      act += sa === 'conjunction' ? 1 : 0.7
      tone += upachaya ? (sa === 'conjunction' ? 0.4 : 0.3) : (sa === 'conjunction' ? -0.7 : -0.5)
      if (primary) {
        const effect = upachaya
          ? (hi ? N.saUpachaya : 'slow, earned growth')
          : (hi ? N.saPressure : 'pressure and restructuring')
        notes.push(
          hi
            ? fill(sa === 'conjunction' ? N.saTransit : N.saAspect, {
                house: ordinal(h, lang),
                effect,
              })
            : `Saturn ${sa === 'conjunction' ? 'transits' : 'aspects'} the ${ordinal(h)} — ${effect}`,
        )
      }
    }
    // K.N. Rao: Jupiter and Saturn must each influence the house or its natal lord.
    const houseLord = SIGN_LORD[hs]
    const lordSign = natal.natalRashis?.[houseLord]
    const juLord = !ju && signs.Ju && lordSign ? transitRelationToSign(signs.Ju, 'Ju', lordSign) : null
    const saLord = !sa && signs.Sa && lordSign ? transitRelationToSign(signs.Sa, 'Sa', lordSign) : null
    if ((ju || juLord) && (sa || saLord) && primary) {
      doubleTransit = true
      act += 0.6
      const viaLord = Boolean(juLord || saLord)
      notes.push(
        hi
          ? viaLord
            ? fill(N.doubleLord, { house: ordinal(h, lang), planet: planetLabel(houseLord, lang) })
            : fill(N.double, { house: ordinal(h, lang) })
          : viaLord
            ? `Double transit (Jupiter + Saturn) on the ${ordinal(h)} house or its lord ${GRAHA_NAMES[houseLord]} — event-ready`
            : `Double transit (Jupiter + Saturn) on the ${ordinal(h)} — event-ready`,
      )
    }
    for (const node of ['Ra', 'Ke'] as const) {
      if (signs[node] === hs) {
        act += 0.6
        tone += upachaya ? 0.3 : -0.5
        if (primary) {
          notes.push(
            hi
              ? fill(N.node, {
                  planet: planetLabel(node, lang),
                  house: ordinal(h, lang),
                  effect: node === 'Ra' ? N.raEffect : N.keEffect,
                })
              : `${GRAHA_NAMES[node]} over the ${ordinal(h)} — ${node === 'Ra' ? 'amplified, restless' : 'detaching, karmic'}`,
          )
        }
      }
    }
    const ma = signs.Ma ? transitRelationToSign(signs.Ma, 'Ma', hs) : null
    if (ma) {
      act += 0.4
      tone += upachaya ? 0.3 : -0.4
    }

    const savBindus = natal.sav?.[hs - 1]
    if (savBindus != null) tone += clamp((savBindus - 28) / 12, -1, 1) * 0.6

    const lord = SIGN_LORD[hs]
    if (md === lord) {
      act += 0.6
      tone += 0.15
      if (primary) {
        notes.push(
          hi
            ? fill(N.mdLord, { house: ordinal(h, lang), planet: planetLabel(lord, lang) })
            : `${ordinal(h)} lord ${GRAHA_NAMES[lord]} runs the Mahadasha`,
        )
      }
    } else if (ad === lord) {
      act += 0.4
      tone += 0.1
      if (primary) {
        notes.push(
          hi
            ? fill(N.adLord, { house: ordinal(h, lang), planet: planetLabel(lord, lang) })
            : `${ordinal(h)} lord ${GRAHA_NAMES[lord]} runs the Antardasha`,
        )
      }
    }

    actSum += wt * act
    toneSum += wt * tone
    wtSum += wt
  }

  const toneAvg = wtSum > 0 ? toneSum / wtSum : 0
  const rawScore = 50 + 50 * Math.tanh(toneAvg + 0.35 * overallRaw)
  // Dasha decides, transit triggers: an area the running dasha lords do not
  // rule or occupy shows its transits more mildly.
  const dashaLinked = md ? areaTouchedByDasha(def, natal, md, ad) : undefined
  if (dashaLinked === false) {
    notes.push(
      hi
        ? fill(N.dashaQuiet, { lords: [md, ad].filter((x): x is GrahaId => Boolean(x)).map(x => planetLabel(x, lang)).join(' / ') })
        : `Your running dasha (${[md, ad].filter(Boolean).map(x => GRAHA_NAMES[x as GrahaId]).join(' / ')}) does not involve this area, so its transits show up more mildly.`,
    )
  }
  const score = Math.round(clamp(dashaLinked === false ? 50 + (rawScore - 50) * 0.65 : rawScore, 0, 100))
  const activation = Math.round(clamp((actSum / Math.max(wtSum, 1)) / 1.6 * 100 + (doubleTransit ? 15 : 0), 0, 100))

  return {
    id: def.id,
    label: forecastAreaLabel(def.id, lang),
    score,
    activation,
    doubleTransit,
    dashaLinked,
    notes,
  }
}

/** True when the MD or AD lord rules, or natally occupies, one of the area's houses. */
function areaTouchedByDasha(def: ForecastAreaDef, natal: ForecastNatal, md: GrahaId, ad?: GrahaId): boolean {
  const lords = [md, ad].filter((x): x is GrahaId => Boolean(x))
  for (const h of [...def.primary, ...def.secondary]) {
    const hs = signOfHouse(natal.ascRashi, h)
    for (const l of lords) {
      if (SIGN_LORD[hs] === l) return true
      if (natal.natalRashis?.[l] === hs) return true
    }
  }
  return false
}

// ── Ephemeris sampling ───────────────────────────────────────

interface Snapshot {
  signs: Record<GocharPlanet, Rashi>
  retro: Record<GocharPlanet, boolean>
  combust: Partial<Record<GocharPlanet, boolean>>
}

function combustAt(jd: number): Partial<Record<GocharPlanet, boolean>> {
  const sun = getPlanetPosition(jd, SWISSEPH_IDS.Su, true).longitude
  const out: Partial<Record<GocharPlanet, boolean>> = {}
  for (const p of Object.keys(COMBUST_ORB) as GocharPlanet[]) {
    const pos = getPlanetPosition(jd, SWISSEPH_IDS[p as keyof typeof SWISSEPH_IDS], true)
    out[p] = isCombust(p, sun, pos.longitude, pos.speed < 0)
  }
  return out
}

function positionAt(p: GocharPlanet, jd: number): { sign: Rashi; retro: boolean } {
  if (p === 'Ke') {
    const ra = getPlanetPosition(jd, SWISSEPH_IDS.Ra, true)
    return { sign: signOf(ketuLongitude(ra.longitude)) as Rashi, retro: true }
  }
  const pos = getPlanetPosition(jd, SWISSEPH_IDS[p as keyof typeof SWISSEPH_IDS], true)
  return { sign: signOf(pos.longitude) as Rashi, retro: p === 'Ra' ? true : pos.speed < 0 }
}

function snapshotAt(jd: number): Snapshot {
  const signs = {} as Record<GocharPlanet, Rashi>
  const retro = {} as Record<GocharPlanet, boolean>
  for (const p of FORECAST_GRAHAS) {
    const { sign, retro: r } = positionAt(p, jd)
    signs[p] = sign
    retro[p] = r
  }
  return { signs, retro, combust: combustAt(jd) }
}

/** Bisect the moment a predicate flips between two JDs. */
function bisectJd(lo: number, hi: number, same: (jd: number) => boolean): number {
  let a = lo
  let b = hi
  for (let i = 0; i < 18; i += 1) {
    const mid = (a + b) / 2
    if (same(mid)) a = mid
    else b = mid
  }
  return b
}

function dashaAt(spans: ForecastDashaSpan[] | undefined, iso: string): { md?: GrahaId; ad?: GrahaId } {
  if (!spans?.length) return {}
  const hit = spans.find(s => s.startIso <= iso && iso < s.endIso)
  return hit ? { md: hit.md, ad: hit.ad } : {}
}

function percentile(sorted: number[], q: number): number {
  if (sorted.length === 0) return 50
  const idx = clamp(Math.round((sorted.length - 1) * q), 0, sorted.length - 1)
  return sorted[idx]
}

function smooth(values: number[]): number[] {
  return values.map((_, i) => {
    const a = values[Math.max(0, i - 1)]
    const b = values[i]
    const c = values[Math.min(values.length - 1, i + 1)]
    return (a + 2 * b + c) / 4
  })
}

interface Run { start: number; end: number }

function runsWhere(values: number[], pred: (v: number) => boolean, minLen: number): Run[] {
  const out: Run[] = []
  let start = -1
  for (let i = 0; i <= values.length; i += 1) {
    const ok = i < values.length && pred(values[i])
    if (ok && start < 0) start = i
    if (!ok && start >= 0) {
      if (i - start >= minLen) out.push({ start, end: i - 1 })
      start = -1
    }
  }
  return out
}

function avgOf(values: number[], run: Run): number {
  let s = 0
  for (let i = run.start; i <= run.end; i += 1) s += values[i]
  return s / (run.end - run.start + 1)
}

export interface BuildTransitForecastInput {
  natal: ForecastNatal
  asOf?: Date
  months?: number
  lang?: EngineLang
  /** Viewer's IANA zone for ingress / station dates; UTC when omitted. */
  tz?: string
}

export function buildTransitForecast(input: BuildTransitForecastInput): TransitForecastReport {
  const { natal } = input
  const lang = input.lang ?? 'en'
  const tz = input.tz
  const months = clamp(Math.round(input.months ?? 12), 1, 24)
  const stepDays = months <= 6 ? 2 : months <= 12 ? 3 : 5
  const start = utcNoon(input.asOf ?? new Date())
  const end = new Date(start)
  end.setUTCMonth(end.getUTCMonth() + months)
  const startJd = dateToJD(start)
  const endJd = dateToJD(end)
  const H = TRANSIT_FORECAST_HI

  const points: ForecastPoint[] = []
  const snaps: Array<{ jd: number; iso: string; snap: Snapshot }> = []
  let nowResult: ForecastSampleResult | null = null
  let nowDasha: { md?: GrahaId; ad?: GrahaId } = {}

  for (let jd = startJd; jd <= endJd + 1e-6; jd += stepDays) {
    const iso = toIsoDate(jdToDate(jd))
    const snap = snapshotAt(jd)
    const dasha = dashaAt(natal.dashas, iso)
    const res = scoreForecastSample(natal, { signs: snap.signs, combust: snap.combust, ...dasha }, lang)
    if (!nowResult) {
      nowResult = res
      nowDasha = dasha
    }
    snaps.push({ jd, iso, snap })
    points.push({
      dateIso: iso,
      overall: res.overall,
      md: dasha.md,
      ad: dasha.ad,
      areas: Object.fromEntries(
        res.areas.map(a => [a.id, { score: a.score, activation: a.activation, doubleTransit: a.doubleTransit }]),
      ) as ForecastPoint['areas'],
    })
  }

  const now = { ...(nowResult as ForecastSampleResult), ...nowDasha }

  // ── Events: ingresses + stations (bisected), dasha changes ──
  const events: ForecastEvent[] = []
  for (let i = 1; i < snaps.length; i += 1) {
    const prev = snaps[i - 1]
    const cur = snaps[i]
    for (const p of TRACK_GRAHAS) {
      if (p === 'Ke') continue // mirrored by Rahu
      if (prev.snap.signs[p] !== cur.snap.signs[p]) {
        const from = prev.snap.signs[p]
        const jd = bisectJd(prev.jd, cur.jd, x => positionAt(p, x).sign === from)
        const to = cur.snap.signs[p]
        events.push(ingressEvent(p, jd, to, natal, cur.snap.signs, lang, tz))
        if (p === 'Ra') {
          const keTo = cur.snap.signs.Ke
          events.push(ingressEvent('Ke', jd, keTo, natal, cur.snap.signs, lang, tz))
        }
      }
    }
    for (const p of STATION_GRAHAS) {
      if (prev.snap.retro[p] !== cur.snap.retro[p]) {
        const wasRetro = prev.snap.retro[p]
        const jd = bisectJd(prev.jd, cur.jd, x => positionAt(p, x).retro === wasRetro)
        const sign = positionAt(p, jd).sign
        const hL = houseFrom(sign, natal.ascRashi)
        const pName = planetLabel(p, lang)
        const sName = signLabel(sign, lang)
        const houseOrd = ordinal(hL, lang)
        events.push({
          dateIso: isoDateInZone(jdToDate(jd), tz),
          planet: p,
          kind: wasRetro ? 'direct' : 'retrograde',
          label:
            lang === 'hi'
              ? fill(wasRetro ? H.station.labelDirect : H.station.labelRetro, { planet: pName })
              : `${GRAHA_NAMES[p]} stations ${wasRetro ? 'direct' : 'retrograde'}`,
          detail:
            lang === 'hi'
              ? fill(wasRetro ? H.station.detailDirect : H.station.detailRetro, {
                  planet: pName,
                  sign: sName,
                  house: houseOrd,
                  topics: houseTopics(hL, lang),
                })
              : wasRetro
                ? `${GRAHA_NAMES[p]} moves forward again in ${RASHI_NAMES[sign]}, your ${ordinal(hL)} house. Delayed matters of ${houseTopics(hL)} start moving.`
                : `${GRAHA_NAMES[p]} turns retrograde in ${RASHI_NAMES[sign]}, your ${ordinal(hL)} house. Review matters of ${houseTopics(hL)}; revisit and re-plan rather than force decisions.`,
          tone: wasRetro ? 'supportive' : 'mixed',
        })
      }
    }
  }
  for (let i = 1; i < points.length; i += 1) {
    const a = points[i - 1]
    const b = points[i]
    if (b.ad && (a.ad !== b.ad || a.md !== b.md)) {
      const span = natal.dashas?.find(s => s.md === b.md && s.ad === b.ad && s.startIso <= b.dateIso && b.dateIso < s.endIso)
      const mdName = planetLabel((b.md as GrahaId) ?? b.ad, lang)
      const adName = planetLabel(b.ad, lang)
      events.push({
        dateIso: span?.startIso.slice(0, 10) ?? b.dateIso,
        planet: b.ad,
        kind: 'dasha',
        label:
          lang === 'hi'
            ? fill(H.dasha.label, { md: mdName, ad: adName })
            : `${GRAHA_NAMES[b.md as GrahaId] ?? b.md} / ${GRAHA_NAMES[b.ad] ?? b.ad} begins`,
        detail:
          lang === 'hi'
            ? fill(H.dasha.detail, { md: mdName, ad: adName })
            : `Vimshottari Antardasha of ${GRAHA_NAMES[b.ad] ?? b.ad} under ${GRAHA_NAMES[b.md as GrahaId] ?? b.md} Mahadasha — transits of these two lords now carry the most weight.`,
        tone: 'mixed',
      })
    }
  }
  const starSpans = specialStarSpans(startJd, endJd, natal.moonNakshatra)
  events.push(
    ...starEvents(starSpans, lang, tz),
    ...combustEvents(snaps, natal, lang, tz),
    ...warEvents(startJd, endJd, natal, lang, tz),
    ...returnEvents(snaps, natal, lang, tz),
  )
  events.sort((a, b) => a.dateIso.localeCompare(b.dateIso))

  // ── Tracks: slow-planet sign segments ──
  const tracks: ForecastTrackSegment[] = []
  for (const p of TRACK_GRAHAS) {
    const changes = events
      .filter(e => e.planet === p && e.kind === 'ingress')
      .map(e => e.dateIso)
    const bounds = [toIsoDate(start), ...changes, toIsoDate(end)]
    for (let i = 0; i < bounds.length - 1; i += 1) {
      if (bounds[i + 1] <= bounds[i]) continue
      const midJd = (dateToJD(new Date(`${bounds[i]}T12:00:00Z`)) + dateToJD(new Date(`${bounds[i + 1]}T12:00:00Z`))) / 2
      const rashi = positionAt(p, midJd).sign
      const hM = houseFrom(rashi, natal.moonRashi)
      tracks.push({
        planet: p,
        rashi,
        signName: signLabel(rashi, lang),
        startIso: bounds[i],
        endIso: bounds[i + 1],
        houseFromLagna: houseFrom(rashi, natal.ascRashi),
        houseFromMoon: hM,
        favourable: evaluateGochar(p, { [p]: hM })?.status === 'favourable',
        bindus: natal.bav?.[p]?.[rashi - 1],
        ...resultPhaseOf(p, rashi, bounds[i], bounds[i + 1], lang, i === 0 || i === bounds.length - 2),
      })
    }
  }
  // Ingress details carry the "when results come" note for the new stay.
  for (const ev of events) {
    if (ev.kind !== 'ingress') continue
    const tr = tracks.find(x => x.planet === ev.planet && x.startIso === ev.dateIso)
    if (tr) ev.detail = `${ev.detail} ${tr.phaseNote}`
  }

  // ── Windows on the smoothed overall curve ──
  const overall = smooth(points.map(p => p.overall))
  const sorted = [...overall].sort((a, b) => a - b)
  const hiThr = Math.max(55, percentile(sorted, 0.75))
  const loThr = Math.min(45, percentile(sorted, 0.25))
  const minLen = Math.max(2, Math.round(10 / stepDays))

  const buildWindow = (kind: ForecastWindowKind, run: Run): ForecastWindow => {
    const avg = avgOf(overall, run)
    const slice = points.slice(run.start, run.end + 1)
    const peakIdx = run.start + slice.reduce(
      (best, p, i) => ((kind === 'favourable' ? p.overall > slice[best].overall : p.overall < slice[best].overall) ? i : best),
      0,
    )
    const peakPoint = points[peakIdx]
    const areaAvg = FORECAST_AREAS.map(def => ({
      def,
      v: slice.reduce((s, p) => s + p.areas[def.id].score, 0) / slice.length,
    })).sort((a, b) => (kind === 'favourable' ? b.v - a.v : a.v - b.v))
    const lead = areaAvg[0].def
    const leadLabel = forecastAreaLabel(lead.id, lang)
    const peakSnap = snaps[peakIdx].snap
    const peakScore = scoreForecastSample(
      natal,
      { signs: peakSnap.signs, md: peakPoint.md, ad: peakPoint.ad },
      lang,
    )
    const drivers = peakScore.drivers
      .filter(d => (kind === 'favourable' ? d.impact > 0 : d.impact < 0))
      .slice(0, 3)
      .map(d =>
        lang === 'hi'
          ? fill(H.driverShort, { planet: d.planetName, house: ordinal(d.houseFromMoon, lang) })
          : `${d.planetName} (${ordinal(d.houseFromMoon)} from your Moon sign)`,
      )
    const summary =
      lang === 'hi'
        ? fill(kind === 'favourable' ? H.window.fav : H.window.caution, {
            drivers: drivers.join(', ') || (kind === 'favourable' ? H.window.balanced : H.window.mixed),
            area: leadLabel,
          })
        : kind === 'favourable'
          ? `A supportive stretch, helped by ${drivers.join(', ') || 'balanced transits'}; ${lead.label.toLowerCase()} benefits most.`
          : `A pressured stretch, driven by ${drivers.join(', ') || 'mixed transits'}; take ${lead.label.toLowerCase()} decisions slowly.`
    return {
      kind,
      startIso: points[run.start].dateIso,
      endIso: points[run.end].dateIso,
      peak: peakPoint.overall,
      avg: Math.round(avg),
      leadArea: lead.id,
      leadAreaLabel: leadLabel,
      drivers,
      summary,
    }
  }

  const fav = runsWhere(overall, v => v >= hiThr, minLen)
    .sort((a, b) => avgOf(overall, b) - avgOf(overall, a))
    .slice(0, 4)
    .map(r => buildWindow('favourable', r))
  const caution = runsWhere(overall, v => v <= loThr, minLen)
    .sort((a, b) => avgOf(overall, a) - avgOf(overall, b))
    .slice(0, 4)
    .map(r => buildWindow('caution', r))
  const windows = [...fav, ...caution].sort((a, b) => a.startIso.localeCompare(b.startIso))

  // ── Area outlooks ──
  const idx30 = Math.min(points.length - 1, Math.round(30 / stepDays))
  const areaOutlooks: AreaOutlook[] = FORECAST_AREAS.map(def => {
    const series = smooth(points.map(p => p.areas[def.id].score))
    const avg = series.reduce((s, v) => s + v, 0) / Math.max(1, series.length)
    const sortedA = [...series].sort((a, b) => a - b)
    const thr = Math.max(56, percentile(sortedA, 0.75))
    const best = runsWhere(series, v => v >= thr, minLen).sort((a, b) => avgOf(series, b) - avgOf(series, a))[0]
    const nowArea = now.areas.find(a => a.id === def.id) as AreaReading
    const delta = series[idx30] - series[0]
    const dt = points.find(p => p.dateIso > points[0].dateIso && p.areas[def.id].doubleTransit)
    return {
      id: def.id,
      label: forecastAreaLabel(def.id, lang),
      now: nowArea.score,
      avg: Math.round(avg),
      trend: delta >= 3 ? 'rising' : delta <= -3 ? 'falling' : 'steady',
      bestWindow: best
        ? { startIso: points[best.start].dateIso, endIso: points[best.end].dateIso, avg: Math.round(avgOf(series, best)) }
        : undefined,
      nextDoubleTransitIso: nowArea.doubleTransit ? points[0].dateIso : dt?.dateIso,
      notes: nowArea.notes,
    }
  })

  const trend30 = points[idx30].overall - points[0].overall
  const headline = buildHeadline(now, trend30, windows, areaOutlooks, toIsoDate(start), lang)

  const core: Omit<TransitForecastReport, 'predictions' | 'kakshya' | 'kakshyaNotes' | 'days' | 'daysSummary' | 'viewpoints'> = {
    asOfIso: toIsoDate(start),
    endIso: toIsoDate(end),
    stepDays,
    now,
    trend30,
    points,
    windows,
    areaOutlooks,
    tracks,
    events: events.slice(0, 80),
    headline,
    method: lang === 'hi' ? [...H.method] : [
      'Gochara from the natal Moon with classical Vedha and Vipareeta Vedha (BPHS / Phaladeepika tables).',
      'Each transit blended with the planet’s Bhinnashtakavarga bindus in the transited sign (4 good, 5+ strong, 3 or fewer weak).',
      'Running Vimshottari Mahadasha / Antardasha lords weigh 1.35–1.8× — transits deliver what dashas promise; life areas the dasha lords do not rule or occupy show their transits more mildly.',
      'A graha strong in the birth chart (exalted, moolatrikona, own sign) gives fuller good transits and softer bad ones; a debilitated one the reverse.',
      'Other viewpoints: the slow transits are also read from the Arudha Lagna (your image, Jaimini) and from the birth sign of the Mahadasha lord. Shown as notes; the curve stays Moon-based.',
      'Combustion: Mars, Mercury, Jupiter, Venus and Saturn within their classical orb of the Sun lose part of their strength (good and bad results both shrink).',
      'Special stars: Saturn, Rahu, Ketu or Mars on the Janma (1st), Karma (10th), Sanghatika (16th), Samudayika (18th), Vainashika (22nd) or Manasa (25th) star from your birth star is listed as a warning. The Nakshatra lab counts Vainashika as the 23rd by default (Nadi scheme).',
      'Returns: Jupiter (about every 12 years) and Saturn (about every 29½ years) coming back to their birth sign are listed as events.',
      'Planetary war: when two of Mars, Mercury, Jupiter, Venus and Saturn come within 1°, the one further north wins and the other is weakened for a few days. A graha combust at the time takes no part.',
      'Murti Nirnaya: when a slow graha changes sign, the transiting Moon 1st, 6th or 11th from your Moon makes it gold (very good), 2nd, 5th or 9th silver, 3rd, 7th or 10th copper, 4th, 8th or 12th iron (difficult). Shown as a note.',
      'Good days: the Moon counted from your natal Moon (Chandrabala: 1, 3, 6, 7, 10, 11 good; 4, 8, 12 weak) together with its star counted from your birth star (Tarabala: Sampat, Kshema, Sadhaka and Mitra good, Ati-Mitra / Param Mitra best; Janma, Vipat and Pratyari weak, Vadha / Naidhana worst).',
      'When results come (one traditional view): Sun and Mars at the beginning of a sign, Jupiter and Venus in the middle, Moon, Saturn, Rahu and Ketu towards the end, Mercury throughout. Shown as a note; it does not change the scores.',
      'Kakshya timing: each sign is split into eight 3°45′ parts ruled by Saturn, Jupiter, Mars, Sun, Venus, Mercury, Moon and Lagna. Jupiter and Saturn deliver while they pass a part whose lord gave a bindu.',
      'Life areas read houses from Lagna: Jupiter/Saturn transit or aspect, double transit on the house or its natal lord, nodes, Mars, SAV of the house sign and house-lord dasha.',
      'Saturn, nodes and Mars count as growth in upachaya houses (3, 6, 10, 11) and as pressure elsewhere.',
    ],
  }
  const kakshya = buildKakshyaSegments(natal, startJd, endJd, lang)
  const days = buildMoonDays(natal, start, lang, tz)
  return {
    ...core,
    predictions: buildForecastPredictions(core, lang),
    kakshya,
    kakshyaNotes: kakshyaNotesFor(kakshya, lang),
    days,
    daysSummary: daysSummaryOf(days, lang),
    viewpoints: [
      ...buildViewpoints(natal, snaps[0]?.snap.signs ?? {}, now.md, lang),
      ...starViewpoint(starSpans.filter(s => s.startJd <= startJd), lang),
    ],
  }
}

const KAKSHYA_PLANETS: readonly KakshyaPlanet[] = ['Ju', 'Sa']

/** Chandrabala: Moon in these houses from the natal Moon is good; 4 / 8 / 12 is weak. */
const CHANDRA_GOOD = new Set([1, 3, 6, 7, 10, 11])
const CHANDRA_BAD = new Set([4, 8, 12])
const TARA_ORDER = ['Janma', 'Sampat', 'Vipat', 'Kshema', 'Pratyari', 'Sadhaka', 'Vadha', 'Mitra', 'Ati-Mitra'] as const
type TaraKey = (typeof TARA_ORDER)[number]
const TARA_QUALITY: Record<TaraKey, 'auspicious' | 'inauspicious' | 'neutral'> = {
  Janma: 'inauspicious', Sampat: 'auspicious', Vipat: 'inauspicious', Kshema: 'auspicious', Pratyari: 'inauspicious',
  Sadhaka: 'auspicious', Vadha: 'inauspicious', Mitra: 'auspicious', 'Ati-Mitra': 'auspicious',
}
/** Tara weight: Naidhana (Vadha) is the worst and Param Mitra (Ati-Mitra) the best; Janma is mildly weak. */
const TARA_WEIGHT: Record<TaraKey, number> = {
  Janma: -1, Sampat: 1, Vipat: -1, Kshema: 1, Pratyari: -1, Sadhaka: 1, Vadha: -2, Mitra: 1, 'Ati-Mitra': 2,
}
const TARA_GIST_EN: Record<TaraKey, string> = {
  Janma: 'your birth star — go gently, mind your health',
  Sampat: 'gains',
  Vipat: 'obstacles',
  Kshema: 'well-being',
  Pratyari: 'opposition',
  Sadhaka: 'effort succeeds',
  Vadha: 'Naidhana, the hardest star — no new starts',
  Mitra: 'friendly help',
  'Ati-Mitra': 'Param Mitra, the best star — strong support',
}
const DAYS_AHEAD = 30
const NAK_SPAN = 360 / 27

/** Moon strength for each of the next 30 days, read at midday UTC. */
function buildMoonDays(natal: ForecastNatal, asOf: Date, lang: EngineLang, tz?: string): ForecastDay[] {
  const D = TRANSIT_FORECAST_HI.days
  const base = Date.UTC(asOf.getUTCFullYear(), asOf.getUTCMonth(), asOf.getUTCDate(), 12)
  const birthNak = natal.moonNakshatra
  const out: ForecastDay[] = []
  for (let i = 0; i < DAYS_AHEAD; i += 1) {
    const at = new Date(base + i * 86_400_000)
    const lon = getPlanetPosition(dateToJD(at), SWISSEPH_IDS.Mo, true).longitude
    const moonRashi = signOf(lon) as Rashi
    const chandraHouse = houseFrom(moonRashi, natal.moonRashi)
    const chandraGood = CHANDRA_GOOD.has(chandraHouse)
    let score = chandraGood ? 1 : CHANDRA_BAD.has(chandraHouse) ? -1 : 0
    let tara: TaraKey | undefined
    if (birthNak != null) {
      const dayNak = Math.floor((((lon % 360) + 360) % 360) / NAK_SPAN) % 27
      tara = TARA_ORDER[((dayNak - birthNak + 27) % 27) % 9]
      score += TARA_WEIGHT[tara]
    }
    // Without the birth star, Chandrabala alone decides.
    const verdict: DayVerdict = birthNak == null
      ? (chandraGood ? 'good' : CHANDRA_BAD.has(chandraHouse) ? 'avoid' : 'mixed')
      : chandraGood && TARA_WEIGHT[tara!] > 0 ? 'good' : score <= -1 ? 'avoid' : 'mixed'
    const sign = signLabel(moonRashi, lang)
    const note = lang === 'hi'
      ? fill(tara ? D.noteTara : D.note, {
          sign, nth: ordinal(chandraHouse, lang),
          bala: chandraGood ? D.balaGood : CHANDRA_BAD.has(chandraHouse) ? D.balaWeak : '',
          tara: tara ? D.tara[tara] : '', gist: tara ? D.gist[tara] : '',
        })
      : `Moon in ${sign} (${ordinal(chandraHouse)} from your Moon sign${chandraGood ? ', good Chandrabala' : CHANDRA_BAD.has(chandraHouse) ? ', weak Chandrabala' : ''})${tara ? ` · ${tara} tara: ${TARA_GIST_EN[tara]}` : ''}.`
    out.push({
      dateIso: isoDateInZone(at, tz),
      moonRashi,
      chandraHouse,
      chandraGood,
      ...(tara ? { taraNumber: TARA_ORDER.indexOf(tara) + 1, taraName: lang === 'hi' ? D.tara[tara] : tara, taraQuality: TARA_QUALITY[tara] } : {}),
      verdict,
      note,
    })
  }
  return out
}

function daysSummaryOf(days: ForecastDay[], lang: EngineLang): string {
  const D = TRANSIT_FORECAST_HI.days
  const list = (v: DayVerdict) => days.filter(d => d.verdict === v).slice(0, 6).map(d => fmtDay(d.dateIso, lang))
  const good = list('good')
  const avoid = list('avoid')
  if (lang === 'hi') {
    return [
      good.length ? fill(D.best, { list: good.join(', ') }) : D.noBest,
      avoid.length ? fill(D.easy, { list: avoid.join(', ') }) : '',
    ].filter(Boolean).join(' ')
  }
  return [
    good.length ? `Best days for starting things in the next 30: ${good.join(', ')}.` : 'No day in the next 30 has both good Chandrabala and good Tarabala.',
    avoid.length ? `Go easy on: ${avoid.join(', ')}.` : '',
  ].filter(Boolean).join(' ')
}

function lonAt(p: KakshyaPlanet, jd: number): number {
  return getPlanetPosition(jd, SWISSEPH_IDS[p], true).longitude
}

function kakshyaLordName(lord: KakshyaLord, lang: EngineLang): string {
  if (lord === 'As') return lang === 'hi' ? TRANSIT_FORECAST_HI.kakshya.lagna : 'Lagna'
  return planetLabel(lord, lang)
}

/** "3°45′" for a degree within the sign. */
function dm(deg: number): string {
  const d = Math.floor(deg + 1e-9)
  const m = Math.round((deg - d) * 60)
  return m === 60 ? `${d + 1}°00′` : `${d}°${String(m).padStart(2, '0')}′`
}

/** Daily walk of Jupiter and Saturn through 3°45′ kakshyas (retrograde re-entries kept). */
function buildKakshyaSegments(natal: ForecastNatal, startJd: number, endJd: number, lang: EngineLang): ForecastKakshyaSegment[] {
  const out: ForecastKakshyaSegment[] = []
  for (const p of KAKSHYA_PLANETS) {
    const table = natal.kakshya?.[p]
    if (!table) continue
    let cur: ForecastKakshyaSegment | null = null
    for (let jd = startJd; jd <= endJd + 1e-6; jd += 1) {
      const lon = lonAt(p, jd)
      const rashi = signOf(lon) as Rashi
      const idx = kakshyaIndexFromDegree(((lon % 30) + 30) % 30)
      const iso = toIsoDate(jdToDate(jd))
      if (cur && cur.rashi === rashi && cur.kakshyaIndex === idx) {
        cur.endIso = iso
        continue
      }
      if (cur) {
        cur.endIso = iso
        out.push(cur)
      }
      const lord: KakshyaLord = KAKSHYA_LORDS[idx]
      cur = {
        planet: p,
        rashi,
        signName: signLabel(rashi, lang),
        kakshyaIndex: idx,
        lord,
        lordName: kakshyaLordName(lord, lang),
        hasBindu: (table[lord]?.[rashi - 1] ?? 0) === 1,
        fromDeg: idx * KAKSHYA_SPAN_DEG,
        toDeg: (idx + 1) * KAKSHYA_SPAN_DEG,
        startIso: iso,
        endIso: iso,
        houseFromLagna: houseFrom(rashi, natal.ascRashi),
      }
    }
    if (cur) out.push(cur)
  }
  return out
}

function kakshyaNotesFor(segments: ForecastKakshyaSegment[], lang: EngineLang): string[] {
  const K = TRANSIT_FORECAST_HI.kakshya
  const out: string[] = []
  for (const p of KAKSHYA_PLANETS) {
    const segs = segments.filter(s => s.planet === p)
    const now = segs[0]
    if (!now) continue
    const pName = planetLabel(p, lang)
    const range = `${dm(now.fromDeg)}–${dm(now.toDeg)}`
    const end = fmtDay(now.endIso, lang)
    const next = now.hasBindu ? undefined : segs.find((s, i) => i > 0 && s.hasBindu)
    if (lang === 'hi') {
      let line = fill(now.hasBindu ? K.nowGood : K.nowWait, { planet: pName, sign: now.signName, lord: now.lordName, range, end })
      if (next) line += fill(K.next, { start: fmtDay(next.startIso, lang), lord: next.lordName })
      out.push(line)
    } else {
      let line = now.hasBindu
        ? `${pName} is in the ${now.lordName} kakshya of ${now.signName} (${range}) until ${end}. ${now.lordName} gave a bindu here, so ${pName}'s results can show now.`
        : `${pName} is in the ${now.lordName} kakshya of ${now.signName} (${range}) until ${end}. ${now.lordName} gave no bindu here, so ${pName}'s results wait.`
      if (next) line += ` Next active stretch: from ${fmtDay(next.startIso, 'en')} (${next.lordName} kakshya).`
      out.push(line)
    }
  }
  return out
}

const VIEW_PLANETS: readonly GocharPlanet[] = ['Ju', 'Sa', 'Ra', 'Ke']
/** From the Arudha Lagna: benefics help from kendras / trikonas / 2nd / 11th, malefics from 3rd / 6th / 11th. */
const AL_JU_GOOD = new Set([1, 2, 4, 5, 7, 9, 10, 11])
const AL_MALEFIC_GOOD = new Set([3, 6, 11])
const AL_MALEFIC_HARD = new Set([1, 7, 8, 12])

function buildViewpoints(
  natal: ForecastNatal,
  signs: Partial<Record<GocharPlanet, Rashi>>,
  md: GrahaId | undefined,
  lang: EngineLang,
): ForecastViewpoint[] {
  const V = TRANSIT_FORECAST_HI.viewpoint
  const hi = lang === 'hi'
  const out: ForecastViewpoint[] = []

  if (natal.arudhaRashi) {
    const al = natal.arudhaRashi
    const lines: ViewpointLine[] = []
    for (const p of VIEW_PLANETS) {
      const s = signs[p]
      if (!s) continue
      const house = houseFrom(s, al)
      const tone: ViewpointTone = p === 'Ju'
        ? (AL_JU_GOOD.has(house) ? 'supportive' : 'mixed')
        : AL_MALEFIC_GOOD.has(house) ? 'supportive' : AL_MALEFIC_HARD.has(house) ? 'caution' : 'mixed'
      const pName = planetLabel(p, lang)
      const topics = houseTopics(house, lang)
      const text = hi
        ? fill(V.alLine[tone], { planet: pName, ord: ordinal(house, lang), topics })
        : `${pName} is ${ordinal(house)} from your Arudha Lagna (${topics}): ${
            tone === 'supportive'
              ? (p === 'Ju' ? 'it lifts how others see you and brings goodwill.' : 'it helps you push through and earn recognition.')
              : tone === 'caution'
                ? 'it can dent your image or bring public setbacks; act with care.'
                : 'a mild influence on your image.'}`
      lines.push({ planet: p, house, tone, text })
    }
    out.push({
      id: 'arudha',
      title: hi ? fill(V.alTitle, { sign: signLabel(al, lang) }) : `From your Arudha Lagna (${signLabel(al, 'en')})`,
      intro: hi ? V.alIntro : 'The Arudha Lagna shows your image: how events look from outside and how others see you (Jaimini).',
      lines,
    })
  }

  // The Moon's own dasha would only repeat the main (Moon-based) view.
  const mdSign = md && md !== 'Mo' ? natal.natalRashis?.[md] : undefined
  if (md && mdSign) {
    const houses: Partial<Record<GocharPlanet, number>> = {}
    for (const p of FORECAST_GRAHAS) {
      const s = signs[p]
      if (s) houses[p] = houseFrom(s, mdSign)
    }
    const mdName = planetLabel(md, lang)
    const lines: ViewpointLine[] = []
    for (const p of VIEW_PLANETS) {
      const ev = evaluateGochar(p, houses)
      if (!ev) continue
      const tone: ViewpointTone = ev.status === 'favourable' ? 'supportive' : ev.status === 'vedha' || ev.vipareetaBy ? 'mixed' : 'caution'
      const pName = planetLabel(p, lang)
      const status = statusLabel(ev.status, lang, ev.vedhaBy, ev.vipareetaBy)
      const text = hi
        ? fill(V.mdLine[tone], { planet: pName, ord: ordinal(ev.houseFromMoon, lang), lord: mdName, status })
        : `${pName} is ${ordinal(ev.houseFromMoon)} from your dasha lord ${mdName}: ${status}${
            tone === 'supportive' ? ', so it helps this dasha deliver what it promises.'
              : tone === 'caution' ? ', so this dasha\'s promise meets friction now.'
                : '.'}`
      lines.push({ planet: p, house: ev.houseFromMoon, tone, text })
    }
    out.push({
      id: 'dashaLord',
      title: hi ? fill(V.mdTitle, { lord: mdName, sign: signLabel(mdSign, lang) }) : `From your Mahadasha lord (${mdName} in ${signLabel(mdSign, 'en')})`,
      intro: hi ? V.mdIntro : 'The same gochar rules, counted from the birth sign of the planet whose Mahadasha is running.',
      lines,
    })
  }
  return out
}

// ── Special stars counted from the birth star (malefics in transit) ──

/** The six special stars of the gochar texts, counted from the birth star (1 = Janma). Vainashika = 22nd here. */
export const SPECIAL_TRANSIT_STARS = [
  { id: 'janma', count: 1 },
  { id: 'karma', count: 10 },
  { id: 'sanghatika', count: 16 },
  { id: 'samudaya', count: 18 },
  { id: 'vainashika', count: 22 },
  { id: 'manasa', count: 25 },
] as const
export type SpecialTransitStar = (typeof SPECIAL_TRANSIT_STARS)[number]['id']

const STAR_MALEFICS: readonly GocharPlanet[] = ['Sa', 'Ra', 'Ke', 'Ma']

const STAR_EN: Record<SpecialTransitStar, { name: string; theme: string }> = {
  janma: { name: 'Janma (birth) star', theme: 'body, health and energy' },
  karma: { name: 'Karma star', theme: 'work, career and duties' },
  sanghatika: { name: 'Sanghatika star', theme: 'groups, partners and conflicts' },
  samudaya: { name: 'Samudayika star', theme: 'prosperity and standing in your community' },
  vainashika: { name: 'Vainashika star', theme: 'losses and danger' },
  manasa: { name: 'Manasa star', theme: 'mind and peace of mind' },
}

export interface SpecialStarSpan {
  planet: GocharPlanet
  star: SpecialTransitStar
  count: number
  nakshatraIndex: number
  startJd: number
  endJd: number
  /** False when the span runs past the end of the forecast. */
  ends: boolean
}

function nakOfLon(lon: number): number {
  return Math.floor((((lon % 360) + 360) % 360) / (360 / 27)) % 27
}

/** Spans when Saturn, Rahu, Ketu or Mars sits on one of the six special stars (daily steps). */
export function specialStarSpans(startJd: number, endJd: number, birthNak?: number): SpecialStarSpan[] {
  if (birthNak == null) return []
  const byNak = new Map<number, (typeof SPECIAL_TRANSIT_STARS)[number]>()
  for (const s of SPECIAL_TRANSIT_STARS) byNak.set((birthNak + s.count - 1) % 27, s)
  const out: SpecialStarSpan[] = []
  for (const p of STAR_MALEFICS) {
    let open: SpecialStarSpan | null = null
    let prevJd = startJd
    let prevNak = -1
    for (let jd = startJd; jd <= endJd + 1e-6; jd += 1) {
      const nak = nakOfLon(siderealLon(p, jd))
      if (open && nak !== open.nakshatraIndex) {
        open.endJd = bisectJd(prevJd, jd, x => nakOfLon(siderealLon(p, x)) === open!.nakshatraIndex)
        out.push(open)
        open = null
      }
      const star = byNak.get(nak)
      if (!open && star) {
        const s0: number = jd === startJd || prevNak === nak ? jd : bisectJd(prevJd, jd, x => nakOfLon(siderealLon(p, x)) === prevNak)
        open = { planet: p, star: star.id, count: star.count, nakshatraIndex: nak, startJd: s0, endJd: endJd, ends: false }
      }
      prevJd = jd
      prevNak = nak
    }
    if (open) out.push({ ...open, endJd, ends: false })
  }
  for (const s of out) if (s.endJd < endJd) s.ends = true
  return out.sort((a, b) => a.startJd - b.startJd)
}

function starName(s: SpecialTransitStar, lang: EngineLang): string {
  return lang === 'hi' ? TRANSIT_FORECAST_HI.star.name[s] : STAR_EN[s].name
}

function nakLabel(i: number, lang: EngineLang): string {
  return lang === 'hi' ? (NAKSHATRA_HI[i] ?? NAKSHATRA_NAMES[i]) : NAKSHATRA_NAMES[i]
}

function starTone(s: SpecialTransitStar): 'caution' | 'mixed' {
  return s === 'vainashika' || s === 'sanghatika' || s === 'janma' ? 'caution' : 'mixed'
}

function starEvents(spans: SpecialStarSpan[], lang: EngineLang, tz?: string): ForecastEvent[] {
  const S = TRANSIT_FORECAST_HI.star
  return spans.map(sp => {
    const pName = planetLabel(sp.planet, lang)
    const end = fmtDay(isoDateInZone(jdToDate(sp.endJd), tz), lang)
    const vars = { planet: pName, star: starName(sp.star, lang), nak: nakLabel(sp.nakshatraIndex, lang), n: String(sp.count), end, theme: S.theme[sp.star] }
    return {
      dateIso: isoDateInZone(jdToDate(sp.startJd), tz),
      planet: sp.planet,
      kind: 'star' as const,
      label: lang === 'hi' ? fill(S.label, vars) : `${GRAHA_NAMES[sp.planet]} on your ${STAR_EN[sp.star].name}`,
      detail: lang === 'hi'
        ? fill(sp.ends ? S.detail : S.detailOpen, vars)
        : `${sp.ends ? `Until ${end}` : 'For the rest of this forecast'}, ${GRAHA_NAMES[sp.planet]} moves through ${NAKSHATRA_NAMES[sp.nakshatraIndex]}, the ${ordinal(sp.count)} star from your birth star. A malefic here is a classical warning for ${STAR_EN[sp.star].theme}${sp.star === 'vainashika' ? ' — the strongest of these warnings' : ''}. Read it with your dasha; the Nakshatra lab has the detail.`,
      tone: starTone(sp.star),
    }
  })
}

/** The malefics on a special star today, as a viewpoint section (empty when none). */
function starViewpoint(active: SpecialStarSpan[], lang: EngineLang): ForecastViewpoint[] {
  if (!active.length) return []
  const S = TRANSIT_FORECAST_HI.star
  const hi = lang === 'hi'
  return [{
    id: 'stars',
    title: hi ? S.viewTitle : 'On your special stars',
    intro: hi ? S.viewIntro : 'Malefics now on the special stars counted from your birth star (Janma 1st, Karma 10th, Sanghatika 16th, Samudayika 18th, Vainashika 22nd, Manasa 25th).',
    lines: active.map(sp => {
      const vars = { planet: planetLabel(sp.planet, lang), star: starName(sp.star, lang), nak: nakLabel(sp.nakshatraIndex, lang), n: String(sp.count), theme: S.theme[sp.star] }
      return {
        planet: sp.planet,
        house: sp.count,
        tone: starTone(sp.star),
        text: hi
          ? fill(S.viewLine, vars)
          : `${GRAHA_NAMES[sp.planet]} is on your ${STAR_EN[sp.star].name} (${NAKSHATRA_NAMES[sp.nakshatraIndex]}, ${ordinal(sp.count)} from your birth star): take care with ${STAR_EN[sp.star].theme}.`,
      }
    }),
  }]
}

const RETURN_YEARS: Record<'Ju' | 'Sa', string> = { Ju: '12', Sa: '29½' }
/**
 * How far back to look for the first entry of the same return. A return with
 * retrograde loops can span ~20 months (Jupiter) or ~3½ years (Saturn); the
 * previous return is 12 / 29½ years away, so these cannot reach it.
 */
const RETURN_LOOKBACK_DAYS: Record<'Ju' | 'Sa', number> = { Ju: 1000, Sa: 2000 }
/** Minimum age (years) for a stay in the birth sign to count as a return, not the birth stay itself. */
const RETURN_MIN_AGE: Record<'Ju' | 'Sa', number> = { Ju: 10, Sa: 25 }

/** "Jan 2027" (en) / Hindi equivalent. */
function fmtMonth(jd: number, lang: EngineLang): string {
  return new Intl.DateTimeFormat(lang === 'hi' ? 'hi-IN' : 'en-IN', { month: 'short', year: 'numeric', timeZone: 'UTC' }).format(jdToDate(jd))
}

/** Start of a stay in `home` that began before `jd` (within the lookback), or null. */
function returnBeganJd(p: 'Ju' | 'Sa', home: Rashi, jd: number): number | null {
  for (let x = jd - RETURN_LOOKBACK_DAYS[p]; x < jd - 5; x += 5) if (positionAt(p, x).sign === home) return x
  return null
}

/**
 * Jupiter and Saturn returns: the first entry into the natal sign in the
 * forecast (a return already under way on the first day is listed from that
 * day). Retrograde re-entries are left to the ordinary ingress events.
 */
function returnEvents(
  snaps: Array<{ jd: number; snap: Snapshot }>,
  natal: ForecastNatal,
  lang: EngineLang,
  tz?: string,
): ForecastEvent[] {
  const R = TRANSIT_FORECAST_HI.returnEv
  const out: ForecastEvent[] = []
  if (!snaps.length) return out
  for (const p of ['Ju', 'Sa'] as const) {
    const home = natal.natalRashis?.[p]
    if (!home) continue
    const ongoing = snaps[0].snap.signs[p] === home
    let jd: number | null = ongoing ? snaps[0].jd : null
    for (let i = 1; i < snaps.length && jd == null; i += 1) {
      if (snaps[i - 1].snap.signs[p] !== home && snaps[i].snap.signs[p] === home) {
        const from = snaps[i - 1].snap.signs[p]
        jd = bisectJd(snaps[i - 1].jd, snaps[i].jd, x => positionAt(p, x).sign === from)
      }
    }
    if (jd == null) continue
    if (natal.birthIso) {
      const birthJd = dateToJD(new Date(`${natal.birthIso}T12:00:00Z`))
      if (jd - birthJd < RETURN_MIN_AGE[p] * 365.25) continue
    }
    const began = returnBeganJd(p, home, jd)
    // An entry after an earlier stay in the same sign is a retrograde revisit of that return.
    const revisit = !ongoing && began != null
    const hL = houseFrom(home, natal.ascRashi)
    const pName = planetLabel(p, lang)
    const sName = signLabel(home, lang)
    const since = began != null ? fmtMonth(began, lang) : fmtMonth(jd, lang)
    const vars = { planet: pName, sign: sName, years: RETURN_YEARS[p], ord: ordinal(hL, lang), topics: houseTopics(hL, lang), since }
    const cycle = p === 'Ju'
      ? (lang === 'hi' ? fill(R.cycleJu, vars) : `A new ${RETURN_YEARS.Ju}-year cycle of growth begins: plan what you want to build in the years ahead, especially around your ${ordinal(hL)} house (${houseTopics(hL)}).`)
      : (lang === 'hi' ? fill(R.cycleSa, vars) : `A life-stage test of maturity: duties grow, and what is not working falls away, especially around your ${ordinal(hL)} house (${houseTopics(hL)}). Steady effort now sets the next ${RETURN_YEARS.Sa} years.`)
    out.push({
      dateIso: isoDateInZone(jdToDate(jd), tz),
      planet: p,
      kind: 'return',
      label: lang === 'hi'
        ? fill(revisit ? R.labelRevisit : ongoing ? R.labelOngoing : R.label, vars)
        : `${GRAHA_NAMES[p]} return${revisit ? ' (retrograde revisit)' : ongoing ? ' (under way)' : ''}`,
      detail: lang === 'hi'
        ? (revisit ? fill(R.detailRevisit, vars) : fill(ongoing ? R.detailOngoing : R.detail, vars) + ' ' + cycle)
        : revisit
          ? `${GRAHA_NAMES[p]} goes back into ${RASHI_NAMES[home]}, its birth sign, for another pass of the return that began in ${since}. What started then comes up again to be finished, especially around your ${ordinal(hL)} house (${houseTopics(hL)}).`
          : ongoing
            ? `${GRAHA_NAMES[p]} has been back in ${RASHI_NAMES[home]}, the sign it held at your birth, since ${since}; it returns about every ${RETURN_YEARS[p]} years. ${cycle}`
            : `${GRAHA_NAMES[p]} comes back to ${RASHI_NAMES[home]}, the sign it held at your birth, as it does about every ${RETURN_YEARS[p]} years. ${cycle}`,
      tone: p === 'Ju' ? 'supportive' : 'mixed',
    })
  }
  return out
}

/** Combustion spells of Jupiter, Saturn, Mars and Venus (start dated, end in the text). */
function combustEvents(
  snaps: Array<{ jd: number; snap: Snapshot }>,
  natal: ForecastNatal,
  lang: EngineLang,
  tz?: string,
): ForecastEvent[] {
  const C = TRANSIT_FORECAST_HI.combust
  const out: ForecastEvent[] = []
  const flag = (p: GocharPlanet, jd: number) => combustAt(jd)[p] === true
  for (const p of COMBUST_EVENT_GRAHAS) {
    // A spell already running on the first day is listed from that day.
    let startJd: number | null = snaps[0]?.snap.combust[p] === true ? snaps[0].jd : null
    for (let i = 1; i < snaps.length; i += 1) {
      const was = snaps[i - 1].snap.combust[p] === true
      const is = snaps[i].snap.combust[p] === true
      if (!was && is) startJd = bisectJd(snaps[i - 1].jd, snaps[i].jd, x => !flag(p, x))
      const ends = was && !is
      const last = i === snaps.length - 1 && is
      if ((ends || last) && startJd != null) {
        const endJd = ends ? bisectJd(snaps[i - 1].jd, snaps[i].jd, x => flag(p, x)) : snaps[i].jd
        const startIso = isoDateInZone(jdToDate(startJd), tz)
        const endIso = isoDateInZone(jdToDate(endJd), tz)
        const sign = snaps[i - 1].snap.signs[p]
        const hL = houseFrom(sign, natal.ascRashi)
        const pName = planetLabel(p, lang)
        out.push({
          dateIso: startIso,
          planet: p,
          kind: 'combust',
          label: lang === 'hi' ? fill(C.label, { planet: pName }) : `${GRAHA_NAMES[p]} combust (close to the Sun)`,
          detail: lang === 'hi'
            ? fill(ends ? C.detail : C.detailOpen, { planet: pName, end: fmtDay(endIso, lang), ord: ordinal(hL, lang), topics: houseTopics(hL, lang) })
            : `${ends ? `Until ${fmtDay(endIso, 'en')}` : 'For the rest of this forecast'}, ${GRAHA_NAMES[p]} is too close to the Sun to give its full results, good or bad. Matters of your ${ordinal(hL)} house (${houseTopics(hL)}) move more slowly.`,
          tone: 'mixed',
        })
        startJd = null
      }
    }
  }
  return out
}

/** Graha yuddha among Mars–Saturn: dated at the closest approach, winner by northern latitude. */
function warEvents(startJd: number, endJd: number, natal: ForecastNatal, lang: EngineLang, tz?: string): ForecastEvent[] {
  const W = TRANSIT_FORECAST_HI.war
  const out: ForecastEvent[] = []
  const pos = (p: GocharPlanet, jd: number) => getPlanetPosition(jd, SWISSEPH_IDS[p as keyof typeof SWISSEPH_IDS], true)
  const gap = (a: number, b: number) => Math.abs(((a - b + 540) % 360) - 180)
  for (let i = 0; i < WAR_GRAHAS.length; i += 1) {
    for (let j = i + 1; j < WAR_GRAHAS.length; j += 1) {
      const a = WAR_GRAHAS[i]
      const b = WAR_GRAHAS[j]
      let best: { jd: number; gap: number } | null = null
      for (let jd = startJd; jd <= endJd + 1e-6; jd += 1) {
        const g = gap(pos(a, jd).longitude, pos(b, jd).longitude)
        // A graha hidden by the Sun (combust) takes no part in a war.
        if (g <= WAR_ORB && !hiddenBySun(a, b, jd)) {
          if (!best || g < best.gap) best = { jd, gap: g }
        } else if (best) {
          out.push(warEvent(a, b, best.jd))
          best = null
        }
      }
      if (best) out.push(warEvent(a, b, best.jd))
    }
  }
  return out

  function hiddenBySun(a: GocharPlanet, b: GocharPlanet, jd: number): boolean {
    const c = combustAt(jd)
    return c[a] === true || c[b] === true
  }

  function warEvent(a: GocharPlanet, b: GocharPlanet, jd: number): ForecastEvent {
    const pa = pos(a, jd)
    const pb = pos(b, jd)
    const winner = pa.latitude >= pb.latitude ? a : b
    const loser = winner === a ? b : a
    const sign = signOf(pa.longitude) as Rashi
    const hL = houseFrom(sign, natal.ascRashi)
    const wName = planetLabel(winner, lang)
    const lName = planetLabel(loser, lang)
    return {
      dateIso: isoDateInZone(jdToDate(jd), tz),
      planet: loser,
      kind: 'war',
      label: lang === 'hi'
        ? fill(W.label, { a: planetLabel(a, lang), b: planetLabel(b, lang) })
        : `Planetary war: ${GRAHA_NAMES[a]} and ${GRAHA_NAMES[b]}`,
      detail: lang === 'hi'
        ? fill(W.detail, { winner: wName, loser: lName, ord: ordinal(hL, lang), topics: houseTopics(hL, lang) })
        : `${GRAHA_NAMES[a]} and ${GRAHA_NAMES[b]} meet within 1° in your ${ordinal(hL)} house (${houseTopics(hL)}). ${GRAHA_NAMES[winner]} wins (further north); ${GRAHA_NAMES[loser]} is weakened for a few days, so its transit results soften.`,
      tone: 'mixed',
    }
  }
}

function siderealLon(p: GocharPlanet, jd: number): number {
  if (p === 'Ke') return ketuLongitude(getPlanetPosition(jd, SWISSEPH_IDS.Ra, true).longitude)
  return getPlanetPosition(jd, SWISSEPH_IDS[p as keyof typeof SWISSEPH_IDS], true).longitude
}

/**
 * The thirds of a sign in the order a graha crosses them: 0–10° first for
 * direct movers, 20–30° first for the always-retrograde nodes.
 */
function resultPhaseOf(
  p: GocharPlanet,
  rashi: Rashi,
  startIso: string,
  endIso: string,
  lang: EngineLang,
  /** The stay runs past the forecast's start or end. */
  clipped: boolean,
): Pick<ForecastTrackSegment, 'resultPhase' | 'peakStartIso' | 'peakEndIso' | 'phaseNote'> {
  const phase = RESULT_PHASE[p]
  const pName = planetLabel(p, lang)
  const R = TRANSIT_FORECAST_HI.resultPhase
  if (phase === 'throughout') {
    return { resultPhase: phase, phaseNote: lang === 'hi' ? fill(R.throughout, { planet: pName }) : `Traditionally ${pName} gives its results throughout its stay in a sign.` }
  }
  const want = phase === 'start' ? 0 : phase === 'middle' ? 1 : 2
  const nodes = p === 'Ra' || p === 'Ke'
  const jd0 = dateToJD(new Date(`${startIso}T12:00:00Z`))
  const jd1 = dateToJD(new Date(`${endIso}T12:00:00Z`))
  let first: string | undefined
  let last: string | undefined
  let lo = 30
  let hi = 0
  for (let jd = jd0; jd <= jd1 + 1e-6; jd += 1) {
    const lon = siderealLon(p, jd)
    if ((signOf(lon) as Rashi) !== rashi) continue
    const inSign = ((lon % 30) + 30) % 30
    lo = Math.min(lo, inSign)
    hi = Math.max(hi, inSign)
    const third = Math.min(2, Math.floor((((lon % 30) + 30) % 30) / 10))
    if ((nodes ? 2 - third : third) !== want) continue
    const iso = toIsoDate(jdToDate(jd))
    first ??= iso
    last = iso
  }
  const part = lang === 'hi' ? R.part[phase] : phase === 'start' ? 'at the beginning' : phase === 'middle' ? 'in the middle' : 'towards the end'
  if (!first || !last) {
    return {
      resultPhase: phase,
      phaseNote: lang === 'hi'
        ? clipped
          ? fill(R.outside, { planet: pName, part })
          : fill(R.missed, { planet: pName, part, lo: Math.floor(lo), hi: Math.ceil(hi) })
        : clipped
          ? `Traditionally ${pName} gives its results ${part} of its stay in a sign; that part falls outside this forecast.`
          : `Traditionally ${pName} gives its results ${part} of its stay in a sign. In this stretch it only covers ${Math.floor(lo)}°–${Math.ceil(hi)}°, so its results here are lighter; they come when it reaches that part.`,
    }
  }
  const range = fmtRangeDays(first, last, lang)
  return {
    resultPhase: phase,
    peakStartIso: first,
    peakEndIso: last,
    phaseNote: lang === 'hi'
      ? fill(R.window, { planet: pName, part, range })
      : `Traditionally ${pName} gives its results ${part} of its stay in a sign: here about ${range}.`,
  }
}

function fmtRangeDays(a: string, b: string, lang: EngineLang): string {
  return a === b ? fmtDay(a, lang) : `${fmtDay(a, lang)} – ${fmtDay(b, lang)}`
}

function ingressEvent(
  p: GocharPlanet,
  jd: number,
  to: Rashi,
  natal: ForecastNatal,
  signs: Partial<Record<GocharPlanet, Rashi>>,
  lang: EngineLang = 'en',
  tz?: string,
): ForecastEvent {
  const hM = houseFrom(to, natal.moonRashi)
  const hL = houseFrom(to, natal.ascRashi)
  const ev = evaluateGochar(p, { ...Object.fromEntries(
    Object.entries(signs).map(([k, s]) => [k, houseFrom(s as Rashi, natal.moonRashi)]),
  ), [p]: hM })
  const status = ev?.status ?? 'unfavourable'
  const bindus = natal.bav?.[p]?.[to - 1]
  const H = TRANSIT_FORECAST_HI.ingress
  const pName = planetLabel(p, lang)
  const sName = signLabel(to, lang)
  const moonHouse = houseFrom(signOf(getPlanetPosition(jd, SWISSEPH_IDS.Mo, true).longitude) as Rashi, natal.moonRashi)
  const murti = murtiOf(moonHouse)
  const murtiText = lang === 'hi'
    ? fill(TRANSIT_FORECAST_HI.murti.line, { murti: TRANSIT_FORECAST_HI.murti.kind[murti], nth: ordinal(moonHouse, lang) })
    : ` Murti: ${MURTI_EN[murti]} (the Moon was ${ordinal(moonHouse)} from your Moon sign at the change).`
  return {
    murti,
    dateIso: isoDateInZone(jdToDate(jd), tz),
    planet: p,
    kind: 'ingress',
    label:
      lang === 'hi'
        ? fill(H.label, { planet: pName, sign: sName })
        : `${GRAHA_NAMES[p]} enters ${RASHI_NAMES[to]}`,
    detail:
      lang === 'hi'
        ? fill(H.detail, {
            hL: ordinal(hL, lang),
            hM: ordinal(hM, lang),
            topics: houseTopics(hL, lang),
            status: statusLabel(status, lang, ev?.vedhaBy, ev?.vipareetaBy),
            bindus: bindus != null ? fill(H.bindus, { n: bindus }) : '',
          }) + murtiText
        : `Moves into your ${ordinal(hL)} house (${houseTopics(hL)}). From your Moon sign it is the ${ordinal(hM)}: ${statusLabel(status, 'en', ev?.vedhaBy, ev?.vipareetaBy)}${bindus != null ? `, ${bindus}/8 Ashtakavarga points` : ''}.${murtiText}`,
    tone: status === 'favourable' ? 'supportive' : status === 'vedha' || ev?.vipareetaBy ? 'mixed' : 'caution',
  }
}

function buildHeadline(
  now: ForecastSampleResult,
  trend30: number,
  windows: ForecastWindow[],
  outlooks: AreaOutlook[],
  asOfIso: string,
  lang: EngineLang = 'en',
): string {
  if (lang === 'hi') {
    const HL = TRANSIT_FORECAST_HI.headline
    const mood =
      now.overall >= 62 ? HL.mood.supportive
        : now.overall >= 54 ? HL.mood.mild
          : now.overall > 46 ? HL.mood.balanced
            : now.overall > 38 ? HL.mood.testing
              : HL.mood.pressure
    const lead = now.drivers[0]
    const leadText = lead
      ? fill(lead.impact >= 0 ? HL.leadPos : HL.leadNeg, {
          planet: lead.planetName,
          house: ordinal(lead.houseFromMoon, lang),
        })
      : HL.leadNone
    const dir = trend30 >= 4 ? HL.dirUp : trend30 <= -4 ? HL.dirDown : HL.dirSteady
    const nextFav = windows.find(w => w.kind === 'favourable' && w.endIso >= asOfIso)
    const bestArea = [...outlooks].sort((a, b) => (b.bestWindow?.avg ?? 0) - (a.bestWindow?.avg ?? 0))[0]
    let tail = ''
    if (nextFav) {
      tail = nextFav.startIso <= asOfIso
        ? fill(HL.strongRunning, { end: fmtDay(nextFav.endIso, lang) })
        : fill(HL.strongNext, { start: fmtDay(nextFav.startIso, lang), end: fmtDay(nextFav.endIso, lang) })
    } else if (bestArea?.bestWindow) {
      tail = fill(HL.bestArea, {
        area: bestArea.label,
        start: fmtDay(bestArea.bestWindow.startIso, lang),
        end: fmtDay(bestArea.bestWindow.endIso, lang),
      })
    }
    return fill(HL.core, { mood, score: now.overall, lead: leadText, dir, tail })
  }

  const mood = now.overall >= 62 ? 'Supportive phase' : now.overall >= 54 ? 'Mildly supportive phase'
    : now.overall > 46 ? 'Balanced phase' : now.overall > 38 ? 'Testing phase' : 'High-pressure phase'
  const lead = now.drivers[0]
  const leadText = lead
    ? `${lead.planetName} (${ordinal(lead.houseFromMoon)} from your Moon sign) ${lead.impact >= 0 ? 'helps most' : 'weighs most'}`
    : 'no single transit dominates'
  const dir = trend30 >= 4 ? 'improving over the next month' : trend30 <= -4 ? 'tightening over the next month' : 'steady over the next month'
  const nextFav = windows.find(w => w.kind === 'favourable' && w.endIso >= asOfIso)
  const bestArea = [...outlooks].sort((a, b) => (b.bestWindow?.avg ?? 0) - (a.bestWindow?.avg ?? 0))[0]
  const tail = nextFav
    ? nextFav.startIso <= asOfIso
      ? ` A strong stretch runs until ${fmtDay(nextFav.endIso, 'en')}.`
      : ` Next strong stretch: ${fmtDay(nextFav.startIso, 'en')} – ${fmtDay(nextFav.endIso, 'en')}.`
    : bestArea?.bestWindow
      ? ` Best stretch ahead for ${bestArea.label.toLowerCase()}: ${fmtDay(bestArea.bestWindow.startIso, 'en')} – ${fmtDay(bestArea.bestWindow.endIso, 'en')}.`
      : ''
  return `${mood} (${now.overall}/100) — ${leadText}; ${dir}.${tail}`
}

/** Approximate days between ISO dates (for UI positioning). */
export function daysBetweenIso(a: string, b: string): number {
  return (Date.parse(`${b}T12:00:00Z`) - Date.parse(`${a}T12:00:00Z`)) / DAY_MS
}
