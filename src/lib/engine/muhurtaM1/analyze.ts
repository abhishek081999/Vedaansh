// ─────────────────────────────────────────────────────────────
//  src/lib/engine/muhurtaM1/analyze.ts
//  Muhurta M1 — checks one moment against the Chapter 2 rules
//  (tithi, nakshatra, tara, vaar, hora, yoga, karana / Bhadra,
//  month, ayana and lagna) and the Chapter 3 yogas and general
//  considerations (yogas.ts, general.ts). Returns ids, numbers and time windows
//  only; the UI turns ids into text. Pure: all astronomy (limb
//  start / end times, sunrise, lagna, planets) comes in as input.
// ─────────────────────────────────────────────────────────────

import type { GrahaId } from '@/types/astrology'
import {
  ABHIJIT, ABHIJIT_END_LON, ABHIJIT_START_LON, ANADHYAYA_FIXED, ANADHYAYA_TITHIS, BENEFICS,
  BHADRA_MOUTH_GHATIS, BHADRA_MOUTH_TAIL, BHADRA_TAIL_GHATIS, DAY_MUHURTA_LORDS, FIXED_KARANAS,
  GALGRAHA_TITHIS, GHATIS_PER_LIMB, HOMA_ACTIVITIES, KENDRA_TRIKONA_HOUSES, MALEFICS, MALEFIC_TARAS,
  MALEFIC_YOGA_GHATIS, MANUADI, NAKSHATRA_DETAILS, NAKSHATRA_GANDANTA, NAKSHATRA_MUKHA,
  NAKSHATRA_NATURE, NATURE_ALSO_ALLOWS, NATURE_LAGNA, NIGHT_MUHURTA_LORDS, PAKSHA_RANDHRA_GHATIS,
  PARVA_TITHIS, PRADOSHA_PRAHARAS, SECOND_TRIAD_AVOID_PART, SIRSHODAYA_SIGNS, SOLAR_MONTHS,
  TARAS, TARA_DONATION, TITHI_GANDANTA, UPACHAYA_HOUSES_FOR_MALEFICS, VAAR_NATURE, VAAR_QUALITY,
  VISHA_GHATI_LENGTH, VISHA_GHATI_START, YUGADI, agniVasa, bhadraLoka, horaLord, isUttarayana, karanaOf,
  pakshaNumber, pakshaStrength, signElement, signMobility, tithiGroup, tithiLord, tithiNature,
  type BhadraLoka, type Karana, type Mukha, type PakshaStrength, type SignElement,
  type M1Purpose, type SignMobility, type Tara, type TithiGroup, type TithiLord, type TithiNature, type WorkNature,
} from './tables'
import type { M1Region } from './regions'
import { yogaChecks } from './yogas'
import { generalChecks, type M1GeneralInput } from './general'
import { transitChecks, transitRows, type TransitPlanet, type TransitRow } from './transit'
import { samskaraChecks, type M1SamskaraInput } from './samskaras'
import { SAMSKARA_SPECS, type SamskaraId } from './samskaraTables'
import { marriageChecks, saptashalakaCheck, type M1MarriageInput } from './marriage'
import type { MarriageEventId } from './marriageTables'
import { activityChecks, activitySpec, type M1ActivityInput } from './activities'
import type { ActivityId } from './activityTables'
import { advancedChecks } from './advanced'
import { anandadiYoga, star28, type AnandadiYoga } from './yogaTables'

/** Samskaras for which the Janma tara is benefic (Ch 2): Upanayana, first feeding, tonsure. */
const JANMA_TARA_GOOD_SAMSKARAS: readonly SamskaraId[] = ['upanayana', 'annaprashana', 'chudakarana']

const NAK_SPAN = 360 / 27


/** A start / end span in epoch milliseconds. */
export interface Span { start: number; end: number }

export interface M1Input {
  /** The moment being judged (epoch ms). */
  at: number
  /** The Vedic day holding `at`: sunrise → sunset → next sunrise. */
  sunrise: number
  sunset: number
  nextSunrise: number
  /** Weekday of that sunrise, 0 = Sunday. */
  vaar: number
  /** Sidereal longitudes at `at`. */
  sunLon: number
  moonLon: number
  tithi: { number: number } & Span
  nakshatra: { index: number } & Span
  yoga: { number: number } & Span
  /** Current karana span and which half of the tithi it is (0 = first). */
  karana: Span & { half: 0 | 1 }
  /** Amanta lunar month (0 = Chaitra) and its kind. */
  month: { index: number; adhika: boolean; kshaya: boolean }
  /** The Sun changes sign during this Vedic day. */
  sankrantiDay: boolean
  /** Sidereal rising sign at `at` and planet signs (1–12). */
  lagnaSign: number
  /** `lon` (sidereal) is needed for transit strength and the samskara lagna rules. */
  planets: { id: GrahaId; sign: number; lon?: number; retro?: boolean }[]
  /** Birth nakshatra (0–26) for Tara; null when no chart. */
  natalNak: number | null
  /** Nature of the work being started; null = general auspicious work. */
  nature: WorkNature | null
  purposes: M1Purpose[]
  /** Chapter 3 regions the place is in (regional rules apply only there). */
  regions?: M1Region[]
  /** Chapter 3 general considerations; omitted when the caller has no such astronomy. */
  general?: M1GeneralInput
  /** Lagna's sidereal longitude and the span it rises in (lagna gandanta, navamsha). */
  lagnaLon?: number
  lagnaSpan?: Span | null
  /** Natal Moon's sign (1–12), for Chapter 4 transits; null when no chart. */
  natalMoonSign?: number | null
  /** Natal lagna sign (1–12), for coronation lagna-from-natal and lord strength. */
  natalLagnaSign?: number | null
  /** Running Vimshottari mahadasha lord at the muhurta moment (coronation). */
  dashaLord?: GrahaId | null
  /** The chart's Ashtakavarga bindus by sign (index 0 = Aries). */
  bav?: Partial<Record<TransitPlanet, readonly number[]>>
  /** Chapter 5: the samskara being timed. */
  samskara?: M1SamskaraInput | null
  /** Chapter 6: the marriage event being timed, with the bride's and groom's charts. */
  marriage?: M1MarriageInput | null
  /** Chapters 7–13: the activity being timed. */
  activity?: M1ActivityInput | null
}

export type M1Status = 'good' | 'info' | 'caution' | 'avoid'
export type M1Group = 'tithi' | 'nakshatra' | 'tara' | 'vaar' | 'yoga' | 'karana' | 'month' | 'lagna' | 'yogas' | 'general' | 'transit' | 'samskara' | 'marriage' | 'activity' | 'advanced'

export interface M1Check {
  id: string
  group: M1Group
  status: M1Status
  /** Values the message for this id may use. */
  params?: Record<string, string | number>
  /** The time span the rule speaks about, when it has one. */
  window?: Span
}

export interface M1Slot extends Span {
  /** Muhurta slot: ruling nakshatra (27 = Abhijit). Hora: ruling planet. */
  lord: number | GrahaId
  period: 'day' | 'night'
  /** 1-based position within its day or night half. */
  number: number
  current: boolean
}

export interface M1Analysis {
  verdict: Exclude<M1Status, 'info'>
  checks: M1Check[]
  /** The avoid check that matters most (index into checks) and when it lifts, if known. */
  blocker: { index: number; until: number | null } | null
  facts: {
    tithi: { number: number; paksha: 'shukla' | 'krishna'; pakshaNumber: number; group: TithiGroup; strength: PakshaStrength; lord: TithiLord; nature: TithiNature } & Span
    nakshatra: { index: number; nature: WorkNature; mukha: Mukha; stars: number; shape: string; deity: string; abhijit: boolean } & Span
    tara: { tara: Tara; triad: 1 | 2 | 3; count: number } | null
    vaar: { number: number; nature: WorkNature; quality: 'benefic' | 'partlyMalefic' | 'malefic' }
    hora: { lord: GrahaId; number: number } & Span
    yoga: { number: number; malefic: boolean } & Span
    karana: { name: Karana; fixed: boolean; bhadra: { loka: BhadraLoka } | null } & Span
    month: { lunar: number; solar: string; adhika: boolean; kshaya: boolean; uttarayana: boolean }
    lagna: { sign: number; mobility: SignMobility; male: boolean; sirshodaya: boolean; element: SignElement; houses: { id: GrahaId; house: number }[] }
    /** Sun's nakshatra (Abhijit counted) and the weekday + nakshatra yoga of the 28. */
    sun: { nakshatra: number; abhijit: boolean }
    yoga28: AnandadiYoga
    /** Chapter 4 transit from the natal Moon; null without a chart. */
    transit: TransitRow[] | null
    samskara: SamskaraId | null
    marriage: MarriageEventId | null
    activity: ActivityId | null
  }
  muhurtas: M1Slot[]
  horas: M1Slot[]
}

function inSpan(t: number, s: Span): boolean {
  return t >= s.start && t < s.end
}

function ghati(s: Span): number {
  return (s.end - s.start) / GHATIS_PER_LIMB
}

/** Work of `wanted` nature may start in a nakshatra / weekday of nature `have`. */
export function natureAllows(have: WorkNature, wanted: WorkNature): boolean {
  return have === wanted || NATURE_ALSO_ALLOWS[have].includes(wanted)
}

/** Tara from the birth nakshatra: count 1–27, triad 1–3. */
export function taraFor(natalNak: number, dayNak: number): { tara: Tara; triad: 1 | 2 | 3; count: number } {
  const count = ((dayNak - natalNak + 27) % 27) + 1
  return {
    tara: TARAS[(count - 1) % 9],
    triad: (Math.floor((count - 1) / 9) + 1) as 1 | 2 | 3,
    count,
  }
}

function slots(start: number, end: number, n: number, lordOf: (i: number) => number | GrahaId, period: 'day' | 'night', at: number): M1Slot[] {
  const len = (end - start) / n
  return Array.from({ length: n }, (_, i) => {
    const s = { start: start + i * len, end: start + (i + 1) * len }
    return { ...s, lord: lordOf(i), period, number: i + 1, current: inSpan(at, s) }
  })
}

const TRANSIT_ORDER = ['Su', 'Mo', 'Ma', 'Me', 'Ju', 'Ve', 'Sa', 'Ra', 'Ke'] as const

const BLOCKER_ORDER: M1Group[] = [
  'activity', 'marriage', 'samskara', 'tithi', 'nakshatra', 'tara', 'vaar', 'yoga', 'karana', 'month', 'lagna', 'yogas', 'general', 'transit', 'advanced',
]

export function analyzeMuhurtaM1(raw: M1Input): M1Analysis {
  // A samskara also counts as its purposes (e.g. Upanayana as education) for Chapters 2–3.
  const spec = raw.samskara ? SAMSKARA_SPECS[raw.samskara.id] : null
  // A wedding also counts as the 'marriage' purpose for Chapters 2–3.
  const act = raw.activity ? activitySpec(raw.activity) : null
  const extra = [...(spec?.purposes ?? []), ...(act?.purposes ?? []), ...(raw.marriage?.event === 'marriage' ? ['marriage' as const] : [])]
  const input: M1Input = extra.length ? { ...raw, purposes: [...new Set([...raw.purposes, ...extra])] } : raw
  const { at } = input
  const checks: M1Check[] = []
  const add = (c: M1Check) => checks.push(c)
  const scoped = (p: M1Purpose | M1Purpose[]) =>
    (Array.isArray(p) ? p : [p]).some(x => input.purposes.includes(x))

  // ── Tithi ──
  const t = input.tithi
  const pn = pakshaNumber(t.number)
  const tg = ghati(t)
  const group = tithiGroup(t.number)
  const strength = pakshaStrength(t.number)

  if (group === 'rikta') add({ id: 'tithiRikta', group: 'tithi', status: 'avoid' })
  add({ id: 'tithiStrength', group: 'tithi', status: strength === 'weak' ? 'caution' : strength === 'full' ? 'good' : 'info', params: { strength } })
  if (t.start > input.sunrise && t.end < input.nextSunrise) {
    add({ id: 'tithiKshaya', group: 'tithi', status: 'avoid', window: { start: t.start, end: t.end } })
  }
  if (t.start < input.sunrise && t.end > input.nextSunrise) {
    add({ id: 'tithiVriddhi', group: 'tithi', status: 'avoid', window: { start: t.start, end: t.end } })
  }
  const randhra = PAKSHA_RANDHRA_GHATIS[pn]
  if (randhra) {
    const w = { start: t.start, end: t.start + randhra * tg }
    add({ id: 'pakshaRandhra', group: 'tithi', status: inSpan(at, w) ? 'avoid' : 'info', params: { ghatis: randhra }, window: w })
  }
  if ((TITHI_GANDANTA.endOf as readonly number[]).includes(pn)) {
    const w = { start: t.end - TITHI_GANDANTA.ghatis * tg, end: t.end }
    if (inSpan(at, w)) add({ id: 'tithiGandanta', group: 'tithi', status: 'avoid', window: w })
  }
  if ((TITHI_GANDANTA.startOf as readonly number[]).includes(pn)) {
    const w = { start: t.start, end: t.start + TITHI_GANDANTA.ghatis * tg }
    if (inSpan(at, w)) add({ id: 'tithiGandanta', group: 'tithi', status: 'avoid', window: w })
  }
  if (PARVA_TITHIS.includes(t.number) || input.sankrantiDay) {
    add({ id: 'parva', group: 'tithi', status: 'avoid', params: { sankranti: input.sankrantiDay ? 1 : 0 } })
  }
  const eduStatus: M1Status = scoped('education') ? 'avoid' : 'info'
  if (GALGRAHA_TITHIS.includes(t.number)) add({ id: 'galgraha', group: 'tithi', status: eduStatus })
  if (
    ANADHYAYA_TITHIS.includes(t.number)
    || input.sankrantiDay
    || ANADHYAYA_FIXED.some(f => f.month === input.month.index && f.tithi === t.number)
  ) {
    add({ id: 'anadhyaya', group: 'tithi', status: eduStatus })
  }
  const praharas = PRADOSHA_PRAHARAS[pn]
  if (praharas) {
    const prahara = (input.nextSunrise - input.sunset) / 4
    if (t.end > input.sunset && t.end < input.sunset + praharas * prahara) {
      add({ id: 'pradosha', group: 'tithi', status: eduStatus, params: { praharas } })
    }
  }
  const yugadi = YUGADI.find(y => y.month === input.month.index && y.tithi === t.number)
  const manuadi = MANUADI.find(m => m.month === input.month.index && m.tithi === t.number)
  if (yugadi || manuadi) {
    const status: M1Status = scoped(['education', 'marriage', 'house', 'journey'])
      ? 'caution'
      : scoped('religious') ? 'good' : 'info'
    add({
      id: yugadi ? 'yugadi' : 'manuadi',
      group: 'tithi',
      status,
      params: { name: (yugadi ?? manuadi)!.id },
    })
  }

  // Agni vasa: any havan or homa needs Agni on the earth. It decides a fire offering
  // and is only a note for other religious work, which may or may not include one.
  const homa = !!raw.activity && HOMA_ACTIVITIES.includes(raw.activity.id)
  if (homa || scoped('religious')) {
    const av = agniVasa(t.number, input.vaar)
    add({
      id: 'agniVasa',
      group: 'tithi',
      status: av.loka === 'earth' ? (homa ? 'good' : 'info') : homa ? 'avoid' : 'info',
      params: { loka: av.loka, tithi: t.number, vaar: input.vaar + 1, sum: av.sum, remainder: av.remainder },
    })
  }

  // ── Nakshatra ──
  const nk = input.nakshatra
  const moonLon = ((input.moonLon % 360) + 360) % 360
  const abhijit = moonLon >= ABHIJIT_START_LON && moonLon < ABHIJIT_END_LON
  const nakNature = abhijit ? NAKSHATRA_NATURE[ABHIJIT] : NAKSHATRA_NATURE[nk.index]
  const details = NAKSHATRA_DETAILS[abhijit ? ABHIJIT : nk.index]
  const ng = ghati(nk)

  if (abhijit) add({ id: 'abhijitNakshatra', group: 'nakshatra', status: 'good' })
  if (input.nature) {
    const fits = natureAllows(nakNature, input.nature)
    add({ id: 'nakshatraNature', group: 'nakshatra', status: fits ? 'good' : 'caution', params: { have: nakNature, wanted: input.nature } })
  } else {
    add({ id: 'nakshatraNature', group: 'nakshatra', status: 'info', params: { have: nakNature } })
  }
  add({ id: 'mukha', group: 'nakshatra', status: 'info', params: { mukha: NAKSHATRA_MUKHA[nk.index] } })
  if ((NAKSHATRA_GANDANTA.endOf as readonly number[]).includes(nk.index)) {
    const w = { start: nk.end - NAKSHATRA_GANDANTA.ghatis * ng, end: nk.end }
    if (inSpan(at, w)) add({ id: 'nakshatraGandanta', group: 'nakshatra', status: 'avoid', window: w })
  }
  if ((NAKSHATRA_GANDANTA.startOf as readonly number[]).includes(nk.index)) {
    const w = { start: nk.start, end: nk.start + NAKSHATRA_GANDANTA.ghatis * ng }
    if (inSpan(at, w)) add({ id: 'nakshatraGandanta', group: 'nakshatra', status: 'avoid', window: w })
  }
  const visha = {
    start: nk.start + VISHA_GHATI_START[nk.index] * ng,
    end: nk.start + (VISHA_GHATI_START[nk.index] + VISHA_GHATI_LENGTH) * ng,
  }
  add({ id: 'vishaGhati', group: 'nakshatra', status: inSpan(at, visha) ? 'avoid' : 'info', window: visha })

  // ── Tara ──
  let tara: M1Analysis['facts']['tara'] = null
  if (input.natalNak != null) {
    tara = taraFor(input.natalNak, nk.index)
    const malefic = MALEFIC_TARAS.includes(tara.tara)
    let status: M1Status = 'good'
    const params: Record<string, string | number> = { tara: tara.tara, triad: tara.triad }
    if (malefic && tara.triad === 1) status = 'avoid'
    else if (malefic && tara.triad === 2) {
      const part = SECOND_TRIAD_AVOID_PART[tara.tara]!
      const degInNak = moonLon % NAK_SPAN
      const nowPart = Math.min(2, Math.floor(degInNak / (NAK_SPAN / 3)))
      params.part = part
      status = nowPart === part ? 'avoid' : 'caution'
    } else if (tara.tara === 'janma') {
      // Ch 2: good for Upanayana, first feeding, tonsure and coronation; barred for
      // conception, journeys and the marriage of two first-born children.
      const sk = input.samskara?.id
      const suits = (sk != null && JANMA_TARA_GOOD_SAMSKARAS.includes(sk)) || input.activity?.id === 'coronation'
      const barred = scoped('journey') || sk === 'garbhadhana' || sk === 'nisheka'
        || (input.marriage?.event === 'marriage' && input.marriage.eldestBoth)
      status = barred ? 'avoid' : suits ? 'good' : 'caution'
    }
    const donation = TARA_DONATION[tara.tara]
    if (donation && status !== 'good') params.donation = donation
    add({ id: 'tara', group: 'tara', status, params })
  }

  // ── Vaar and hora ──
  const vaarNature = VAAR_NATURE[input.vaar]
  const quality = VAAR_QUALITY[input.vaar]
  add({ id: 'vaarQuality', group: 'vaar', status: quality === 'malefic' ? 'caution' : quality === 'partlyMalefic' ? 'info' : 'good', params: { quality } })
  if (input.nature) {
    add({ id: 'vaarNature', group: 'vaar', status: natureAllows(vaarNature, input.nature) ? 'good' : 'info', params: { have: vaarNature, wanted: input.nature } })
  }
  const horas = [
    ...slots(input.sunrise, input.sunset, 12, i => horaLord(input.vaar, i), 'day', at),
    ...slots(input.sunset, input.nextSunrise, 12, i => horaLord(input.vaar, i + 12), 'night', at),
  ]
  const hora = horas.find(h => h.current) ?? horas[0]

  // ── Yoga ──
  const y = input.yoga
  const yogaGhatis = MALEFIC_YOGA_GHATIS[y.number]
  if (yogaGhatis) {
    const w = { start: y.start, end: y.start + yogaGhatis * ghati(y) }
    add({
      id: 'maleficYoga',
      group: 'yoga',
      status: inSpan(at, w) ? 'avoid' : 'caution',
      params: { ghatis: yogaGhatis, whole: yogaGhatis >= GHATIS_PER_LIMB ? 1 : 0 },
      window: w,
    })
  } else {
    add({ id: 'beneficYoga', group: 'yoga', status: 'good' })
  }

  // ── Karana and Bhadra ──
  const karana = karanaOf(t.number, input.karana.half)
  const fixed = FIXED_KARANAS.includes(karana)
  if (fixed) add({ id: 'fixedKarana', group: 'karana', status: 'avoid', params: { karana } })
  let bhadra: { loka: BhadraLoka } | null = null
  if (karana === 'vishti') {
    const moonRashi = Math.floor(moonLon / 30) + 1
    const loka = bhadraLoka(moonRashi)
    bhadra = { loka }
    // Ch 2: Bhadra suits yagna and Shiva–Parvati puja, so religious work is exempt.
    const bhadraOk = scoped('religious')
    add({
      id: 'bhadra', group: 'karana', status: loka === 'earth' && !bhadraOk ? 'avoid' : 'info',
      params: { loka, ...(bhadraOk ? { exempt: 1 } : {}) }, window: { start: input.karana.start, end: input.karana.end },
    })
    const mt = BHADRA_MOUTH_TAIL[t.number]
    if (mt) {
      const q = (input.karana.end - input.karana.start) / 4
      const g = ghati(t)
      const mouth = {
        start: input.karana.start + mt.mouthQuarter * q,
        end: input.karana.start + mt.mouthQuarter * q + BHADRA_MOUTH_GHATIS * g,
      }
      const tail = {
        start: input.karana.start + (mt.tailQuarter + 1) * q - BHADRA_TAIL_GHATIS * g,
        end: input.karana.start + (mt.tailQuarter + 1) * q,
      }
      add({ id: 'bhadraMouth', group: 'karana', status: inSpan(at, mouth) && !bhadraOk ? 'avoid' : 'info', window: mouth })
      add({ id: 'bhadraTail', group: 'karana', status: inSpan(at, tail) ? 'good' : 'info', window: tail })
    }
  } else if (!fixed) {
    add({ id: 'movableKarana', group: 'karana', status: 'good', params: { karana } })
  }

  // ── Month and ayana ──
  const sunRashi = Math.floor((((input.sunLon % 360) + 360) % 360) / 30) + 1
  const uttarayana = isUttarayana(sunRashi)
  // Ch 2 list of acts barred in Adhika / Kshaya masa, by purpose.
  // Samskaras up to Annaprashana are exempt (Ch 5); later ones are barred like the Ch 2 list.
  const masaStatus: M1Status = spec?.early ? 'info'
    : spec || act?.avoid?.includes('adhikaKshaya') || scoped(['education', 'marriage', 'house', 'digging', 'religious', 'pilgrimage', 'vows', 'deeksha']) ? 'avoid'
      // Routine work and government service are not barred (Ch 2).
      : 'info'
  if (input.month.adhika) add({ id: 'adhikaMasa', group: 'month', status: masaStatus })
  if (input.month.kshaya) add({ id: 'kshayaMasa', group: 'month', status: masaStatus })
  add({
    id: 'ayana', group: 'month',
    status: uttarayana ? 'good' : spec?.early ? 'info' : 'caution',
    params: { ayana: uttarayana ? 'uttarayana' : 'dakshinayana', ...(spec?.early && !uttarayana ? { exempt: 1 } : {}) },
  })

  // ── Lagna ──
  const lagna = input.lagnaSign
  const mobility = signMobility(lagna)
  const male = lagna % 2 === 1
  const houses = input.planets.map(p => ({ id: p.id, house: ((p.sign - lagna + 12) % 12) + 1 }))
  const want = input.nature ? NATURE_LAGNA[input.nature] : null
  if (want) {
    const fits = want === 'male' ? male : want === 'female' ? !male : mobility === want
    add({ id: 'lagnaNature', group: 'lagna', status: fits ? 'good' : 'caution', params: { want, mobility, gender: male ? 'male' : 'female' } })
  }
  const goodBenefics = houses.filter(h => BENEFICS.includes(h.id) && KENDRA_TRIKONA_HOUSES.includes(h.house)).map(h => h.id)
  const goodMalefics = houses.filter(h => MALEFICS.includes(h.id) && UPACHAYA_HOUSES_FOR_MALEFICS.includes(h.house)).map(h => h.id)
  add({ id: 'beneficsKendra', group: 'lagna', status: goodBenefics.length ? 'good' : 'info', params: { count: goodBenefics.length, list: goodBenefics.join(',') } })
  add({ id: 'maleficsUpachaya', group: 'lagna', status: goodMalefics.length ? 'good' : 'info', params: { count: goodMalefics.length, list: goodMalefics.join(',') } })
  add({ id: 'sirshodaya', group: 'lagna', status: SIRSHODAYA_SIGNS.includes(lagna) ? 'good' : 'info' })

  // ── Chapter 3 ──
  const sunLon = ((input.sunLon % 360) + 360) % 360
  const sunNak = Math.floor(sunLon / NAK_SPAN)
  const sunAbhijit = sunLon >= ABHIJIT_START_LON && sunLon < ABHIJIT_END_LON
  checks.push(...yogaChecks(input, { moonAbhijit: abhijit, sunNak, sunAbhijit }))
  if (input.general) checks.push(...generalChecks(input, input.general))

  // ── Chapter 4: transit from the natal Moon ──
  const withLon = input.planets.filter(p => p.lon != null && (TRANSIT_ORDER as readonly string[]).includes(p.id))
  const transit = input.natalMoonSign != null && withLon.length
    ? transitRows({
      planets: withLon.map(p => ({ id: p.id as TransitPlanet, lon: p.lon! })),
      natalMoonSign: input.natalMoonSign,
      shukla: input.tithi.number <= 15,
      bav: input.bav,
    })
    : null
  if (transit) checks.push(...transitChecks(transit, input.purposes, input.tithi.number))

  // ── Chapter 5: samskara ──
  if (input.samskara) {
    checks.push(...samskaraChecks(input, input.samskara, {
      transit,
      natalMoonSign: input.natalMoonSign ?? null,
      lagnaLon: input.lagnaLon ?? null,
      eclipseMaxima: input.general?.eclipses.map(e => e.max) ?? [],
    }))
  }

  // ── Chapters 7–13: activity ──
  if (input.activity) {
    checks.push(...activityChecks(input, input.activity, {
      transit,
      natalMoonSign: input.natalMoonSign ?? null,
      lagnaLon: input.lagnaLon ?? null,
      horaLord: hora.lord as GrahaId,
    }))
  }

  // ── Chapters 14–15: Ashtakavarga, opening dasha, Tajik, Abhijit ──
  checks.push(...advancedChecks(input))

  // ── Day map ──
  const muhurtas = [
    ...slots(input.sunrise, input.sunset, 15, i => DAY_MUHURTA_LORDS[i], 'day', at),
    ...slots(input.sunset, input.nextSunrise, 15, i => NIGHT_MUHURTA_LORDS[i], 'night', at),
  ]

  // ── Chapter 6: marriage, or the Saptashalaka vedha for all other work ──
  if (input.marriage) checks.push(...marriageChecks(input, input.marriage))
  if (!input.purposes.includes('marriage')) {
    const sapta = saptashalakaCheck(input)
    if (sapta) checks.push(sapta)
  }

  // A love marriage looks only at the Tripadi chakra (Ch 6); the rest is shown but not counted.
  const counted = input.marriage?.event === 'loveMarriage' ? checks.filter(c => c.group === 'marriage') : checks
  const verdict: M1Analysis['verdict'] = counted.some(c => c.status === 'avoid')
    ? 'avoid'
    : counted.some(c => c.status === 'caution') ? 'caution' : 'good'

  // The main reason to avoid: the work's own rules first, then the limbs in reading order.
  const blockerCheck = verdict === 'avoid'
    ? [...counted].filter(c => c.status === 'avoid').sort((a, b) => BLOCKER_ORDER.indexOf(a.group) - BLOCKER_ORDER.indexOf(b.group))[0]
    : undefined
  const lagnaEnd = input.lagnaSpan?.end ?? null
  const spanEnd: Partial<Record<M1Group, number | null>> = {
    tithi: t.end, nakshatra: nk.end, yoga: y.end, karana: input.karana.end, vaar: input.nextSunrise, lagna: lagnaEnd,
  }
  const until = blockerCheck
    ? blockerCheck.window
      ? (blockerCheck.window.end > input.at ? blockerCheck.window.end : null)
      : spanEnd[blockerCheck.group] ?? null
    : null
  const blocker = blockerCheck ? { index: checks.indexOf(blockerCheck), until } : null

  return {
    verdict,
    checks,
    blocker,
    facts: {
      tithi: {
        number: t.number,
        paksha: t.number <= 15 ? 'shukla' : 'krishna',
        pakshaNumber: pn,
        group,
        strength,
        lord: tithiLord(t.number),
        nature: tithiNature(t.number),
        start: t.start,
        end: t.end,
      },
      nakshatra: {
        index: nk.index,
        nature: nakNature,
        mukha: NAKSHATRA_MUKHA[nk.index],
        stars: details.stars,
        shape: details.shape,
        deity: details.deity,
        abhijit,
        start: nk.start,
        end: nk.end,
      },
      tara,
      vaar: { number: input.vaar, nature: vaarNature, quality },
      hora: { lord: hora.lord as GrahaId, number: horas.indexOf(hora) + 1, start: hora.start, end: hora.end },
      yoga: { number: y.number, malefic: !!yogaGhatis, start: y.start, end: y.end },
      karana: { name: karana, fixed, bhadra, start: input.karana.start, end: input.karana.end },
      month: {
        lunar: input.month.index,
        solar: SOLAR_MONTHS[sunRashi - 1],
        adhika: input.month.adhika,
        kshaya: input.month.kshaya,
        uttarayana,
      },
      lagna: {
        sign: lagna,
        mobility,
        male,
        sirshodaya: SIRSHODAYA_SIGNS.includes(lagna),
        element: signElement(lagna),
        houses,
      },
      sun: { nakshatra: sunNak, abhijit: sunAbhijit },
      yoga28: anandadiYoga(input.vaar, star28(nk.index, abhijit)),
      transit,
      samskara: input.samskara?.id ?? null,
      marriage: input.marriage?.event ?? null,
      activity: input.activity?.id ?? null,
    },
    muhurtas,
    horas,
  }
}
