// ─────────────────────────────────────────────────────────────
//  src/lib/engine/muhurtaM1/days.ts
//  Muhurta M1 — month calendar: which checks describe a stretch of
//  the day (a tithi / nakshatra segment) rather than one moment,
//  and the grade of a segment. Hora, muhurta, lagna, karana and
//  time-of-day rules are left to the single-moment checker.
// ─────────────────────────────────────────────────────────────

import type { M1Check, M1Group, M1Status } from './analyze'
import type { ActivityGroup } from './activityTables'

export interface M1DaySegment {
  start: number
  end: number
  /** Moment to open in the checker (middle of the piece), local date and time. */
  date: string
  time: string
  tithi: number
  nakshatra: number
  grade: M1Status
  good: M1Check | null
  bad: M1Check | null
  counts: { good: number; avoid: number; caution: number }
}

export interface M1Day {
  date: string
  vaar: number
  grade: M1Status
  segments: M1DaySegment[]
}

const DAY_GROUPS: readonly M1Group[] = ['tithi', 'nakshatra', 'tara', 'month', 'yogas', 'general', 'transit', 'samskara', 'marriage', 'activity', 'advanced']
/** Checks that depend on the hour (lagna, navamsha or time of day): left to the single-moment checker. */
const MOMENT_ONLY: readonly string[] = [
  'tithiShoonyaLagna', 'maharashtraBaana', 'baana', 'punyaKala', 'sankranti',
  // Chapter 5
  'samskaraLagnaSign', 'lagnaPreferred', 'movableLagna', 'maleLagna', 'beneficLagna', 'lagnaFromJanma',
  'samskaraBenefics', 'samskaraMalefics', 'houseNotEmpty', 'moonHouse', 'maleficInLagna', 'maleAspect',
  'moonOddNavamsha', 'beneficAspect', 'beneficInLagna', 'jupiterInLagna', 'upanayanaDusthana', 'upanayanaNavamsha',
  'moonOwnNavamsha', 'moonInLagna', 'swamiDayLagna', 'dayPart', 'daytime', 'firstNightHours', 'gandanta',
  'parighaHalf', 'samskaraStage', 'shuddhiEmphasis',
  // Chapter 6
  'kartari', 'ardhaYama', 'kulika', 'godhooli', 'marriageBadHouses', 'vishwaBala', 'lastNavamsha', 'movableLagnaNavamsha',
  'marriageNavamsha', 'lagnaShuddhi', 'combustLord', 'shadvarga', 'janma8', 'eventLagna', 'doshaCount', 'venusFront',
  // Chapters 7–11
  'activityLagna', 'activityNavamsha', 'activityVarga', 'activityBenefics', 'activityMalefics', 'activityHouseEmpty',
  'activityNoMalefics', 'activityWant', 'activityStrongHouses', 'activityDaytime', 'activityAfternoon', 'activityEarly',
  'deathNews', 'shuddhiNoChart', 'servantNoCharts', 'eighthFromMoon', 'sunHora', 'petAnimalNone',
  'rahuMukha', 'doorNeeded', 'directionNeeded', 'journeyPriority', 'pilgrimageExempt', 'journeyTradeHouses',
  'victoryYoga', 'doorMonth', 'vaarShoolaHora', 'nakShoolaMuhurta',
  // Chapters 12–13
  'activityNight', 'coronationRising', 'coronationStrong', 'coronationLords', 'coronationLagnaFromNatal',
  'coronationMoonDusthana', 'coronationNatalLagnaLord', 'coronationMuhurtaLagnaLord', 'coronationDashaLord',
  'kavachaFromMoon', 'beneficKarana', 'mintingAvastha', 'meetVargottama', 'marriedWomanClothes',
  'medicineAyu', 'rogaMuktaMars', 'treatyTaitila', 'treatyVenusAspect', 'shantiWhen',
  'digWellLagna', 'digWellVenus', 'digWellMoon', 'digWellMalefics', 'agnihotraYoga', 'agnihotraHouses',
  'agnihotraWeak', 'agnihotraWar', 'diseaseOnsetNote', 'diseaseSnakeBite',
  // Chapters 14–15
  'muhurtaSavLagna', 'muhurtaSavHouse', 'muhurtaSav11over10', 'muhurtaSavEighthStrongest',
  'muhurtaBav', 'muhurtaMutualBindu', 'natalStrongSavLagna', 'openingDasha', 'tajikIthashala',
  'abhijitMuhurta',
]
/** Ten-dosha checks that depend on the lagna (Jamitra counts from it). */
const MOMENT_DOSHAS: readonly string[] = ['jamitra']

export function dayLevelChecks(checks: M1Check[]): M1Check[] {
  return checks.filter(c => DAY_GROUPS.includes(c.group) && !MOMENT_ONLY.includes(c.id) && !c.window
    && !(c.id === 'dosha' && MOMENT_DOSHAS.includes(String(c.params?.dosha))))
}

/** The good yoga shown first on a calendar day, best first. */
const GOOD_ORDER = ['amritaSiddhi', 'sarvarthaSiddhi', 'siddhaYoga', 'raviYoga', 'anandadi', 'tripushkara', 'dwipushkara']

export function bestGood(checks: M1Check[]): M1Check | null {
  const good = checks.filter(c => c.status === 'good' && c.group === 'yogas')
  for (const id of GOOD_ORDER) {
    const hit = good.find(c => c.id === id)
    if (hit) return hit
  }
  return good[0] ?? null
}

/** The malefic shown first on a calendar day: a Chapter 3 one when there is one. */
export function worstBad(checks: M1Check[]): M1Check | null {
  const bad = checks.filter(c => c.status === 'avoid')
  return bad.find(c => c.group === 'yogas' || c.group === 'general') ?? bad[0] ?? null
}

export function gradeOf(checks: M1Check[]): M1Status {
  if (checks.some(c => c.status === 'avoid')) return 'avoid'
  if (checks.some(c => c.status === 'caution')) return 'caution'
  return checks.some(c => c.status === 'good') ? 'good' : 'info'
}

// ── One day ("Today"): the panchang runs and every work graded ──

export type M1WorkKind = 'activity' | 'samskara' | 'marriage'
export type M1WorkTopic = 'samskaras' | 'marriage' | ActivityGroup

export interface M1TodayWork {
  kind: M1WorkKind
  id: string
  topic: M1WorkTopic
  /** Grade of the day's best piece for this work. */
  grade: M1Status
  /** That piece, and the moment in it to open in the checker. */
  start: number
  end: number
  date: string
  time: string
  good: M1Check | null
  bad: M1Check | null
}

export interface M1TodayRun { value: number | string; start: number; end: number }

export type M1TodayResult = {
  date: string
  vaar: number
  sunrise: number
  sunset: number
  nextSunrise: number
  month: { lunar: number; solar: string; adhika: boolean; kshaya: boolean }
  tithis: M1TodayRun[]
  nakshatras: M1TodayRun[]
  yogas: M1TodayRun[]
  karanas: M1TodayRun[]
  /** The day's special yogas and day-wide rules (Chapter 3 and general), with the piece they hold in. */
  dayYogas: { check: M1Check; start: number; end: number }[]
  works: M1TodayWork[]
}
