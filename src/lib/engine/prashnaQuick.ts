// ─────────────────────────────────────────────────────────────
//  src/lib/engine/prashnaQuick.ts
//  Miscellaneous / quick prashna techniques
//  (docs/research/prashna-quick-extract.md). Live analysis of the
//  cast chart: snapshot, hora (+ special acts), full nashta
//  (ayana→season→month→date→ishtkaal), inauspicious panchang
//  (visha/ushna, vaar yogas, sandhi, ekargala, bhadra, sankranti),
//  Chandra kriya/vela/avastha, Rahu–Ketu. Omens: lists + optional
//  querist inputs. Pure.
// ─────────────────────────────────────────────────────────────

import type { GrahaData, GrahaId, Rashi } from '@/types/astrology'
import { GRAHA_NAMES, NAKSHATRA_NAMES, RASHI_NAMES } from '@/types/astrology'
import { GRAHA_HI, NAKSHATRA_HI, RASHI_HI } from '@/i18n/jyotish'
import type { EngineLang } from './lang'
import { hasParasharaAspect } from './aspects'
import { D12 } from './vargas'
import { mobilityOf } from './prashnaPrinciples'
import { lagnaHora } from './prashnaChildren'
import { nakshatraLord } from './prashnaMook'
import {
  CHANDRA_AVASTHA, CHANDRA_KRIYA, CHANDRA_VELA, HORA_LORD_RESULT, HORA_THIRD,
  SNAPSHOT_ROWS, chandraText, snapshotResult, type MobCode,
} from './prashnaQuickTables'
import {
  AMRIT_NAK_BY_VAAR, DAGDHA_NAK_BY_VAAR, DAGDHA_TITHI_BY_VAAR, HORA_SPECIAL_ACTS,
  MONTH_BY_SUN, MRITYU_NAK_BY_VAAR, MRITYU_TITHI_GROUP_BY_VAAR, OMEN_AUSPICIOUS,
  OMEN_CHILDREN, OMEN_ILLNESS, OMEN_INAUSPICIOUS, OMEN_MARRIAGE, PLANET_SEASON_KEY,
  SARVARTHA_NAK_BY_VAAR, SIDDHI_TITHI_BY_VAAR, TITHI_GROUP, VISHA_NAK_START_GHATI,
  VISHA_TITHI_START_GHATI, VISHA_VAAR_START_GHATI, ekargalaNaks, fracToGhati,
  inVishaWindow, isBhadra, nashtaDaysElapsed, nashtaMonthSign, nearSankranti, ushnaHit,
} from './prashnaQuickExtra'

type T = { en: string; hi: string }
const t = (en: string, hi: string): T => ({ en, hi })

export type QuickTone = 'good' | 'mixed' | 'bad' | 'neutral'
export interface QuickItem { id: string; text: string; tone?: QuickTone }
export type QuickGroupId = 'snapshot' | 'hora' | 'nashta' | 'timing' | 'moon' | 'nodes' | 'omens'
export interface QuickGroup { id: QuickGroupId; title: string; items: QuickItem[] }

export interface QuickChart {
  ascRashi: Rashi
  ascDegree: number
  grahas: GrahaData[]
  /** Weekday 0=Sun … 6=Sat when known. */
  vara?: number
  /** Tithi 1–30. */
  tithi?: number
  /** Nakshatra index 0–26. */
  nakshatra?: number
  /** Yoga number 1–27. */
  yoga?: number
  /** Karana name (lowercase ascii id or display). */
  karana?: string
  /** Running hora lord at the query. */
  horaLord?: GrahaId
  /** Fraction 0–1 through the current hora (for thirds). */
  horaFrac?: number
  /** Optional omen inputs from the querist. */
  omen?: {
    direction?: 'E' | 'S' | 'W' | 'N' | 'SE' | 'SW' | 'NW' | 'NE'
    limb?: 'head' | 'mouth' | 'neck' | 'chest' | 'nose' | 'eyes' | 'arms' | 'legs' | 'internal' | 'external' | 'bigToe' | 'toe' | 'shanks' | 'navel' | 'heart' | 'thumb' | 'fingers' | 'stomach'
  }
  /** Elapsed fraction 0–1 through the current tithi (from Sun–Moon elongation when omitted). */
  tithiFrac?: number
  /** Elapsed fraction 0–1 through the Moon's nakshatra (from Moon lon when omitted). */
  nakFrac?: number
  /** Elapsed fraction 0–1 from sunrise through the Hindu day (≈24h) when known. */
  dayFrac?: number
}

export interface QuickReading {
  groups: QuickGroup[]
  snapshot: { n: number; text: string; tone: QuickTone } | null
  hora: { lord: GrahaId; text: string; third: number | null; thirdText: string | null; specialAct: string | null; tone: QuickTone } | null
  moon: { kriya: number; vela: number; avastha: number; kriyaText: string; velaText: string; avasthaText: string }
  timing: { flags: string[]; score: number; verdict: 'clear' | 'caution' | 'heavy'; favour: string[] }
  nodes: { verdict: 'harsh' | 'softened' | 'mild' | 'clear'; for: number; against: number }
  nashta: {
    ayana: 'uttara' | 'dakshina'
    seasonPlanet: GrahaId
    season: string
    jupiterSign: Rashi
    yearHint: string
    month: string | null
    monthSign: Rashi | null
    dayOfMonth: number | null
    sunDeg: number | null
    ishtkaal: string | null
  }
  grave: number
}

const SIGN_LORD: GrahaId[] = ['Ma', 'Ve', 'Me', 'Mo', 'Su', 'Me', 'Ve', 'Ma', 'Ju', 'Sa', 'Sa', 'Ju']
const lordOf = (r: Rashi): GrahaId => SIGN_LORD[r - 1]
const houseFrom = (from: Rashi, sign: Rashi) => ((sign - from + 12) % 12) + 1
const nth = (from: Rashi, n: number): Rashi => (((from - 1 + n - 1) % 12 + 12) % 12 + 1) as Rashi
const NINE: GrahaId[] = ['Su', 'Mo', 'Ma', 'Me', 'Ju', 'Ve', 'Sa', 'Ra', 'Ke']
const MALEFIC = new Set<GrahaId>(['Su', 'Ma', 'Sa', 'Ra', 'Ke'])
const BEN = new Set<GrahaId>(['Ju', 'Ve', 'Me', 'Mo'])
const KENDRA = [1, 4, 7, 10]
const TRIKONA = [1, 5, 9]
const DUSTHA = [6, 8, 12]
const NAK_SPAN = 360 / 27
const MOB_CODE: Record<ReturnType<typeof mobilityOf>, MobCode> = { movable: 'M', fixed: 'F', dual: 'D' }

const TIKSHNA_NAK = new Set([1, 2, 5, 8, 9, 10, 15, 17, 18, 19, 24]) // Bharani…P.Bhadra (0-based)
const BAD_YOGA = new Set([1, 6, 9, 10, 13, 15, 17, 19, 27]) // Vishkumbha…Vaidhriti numbers 1-based
const FIXED_KARANA = new Set(['shakuni', 'chatushpad', 'chatushpada', 'nag', 'naga', 'kintughna', 'kimstughna'])
const SEASON: Partial<Record<GrahaId, T>> = {
  Su: t('Grishma (summer)', 'ग्रीष्म'), Mo: t('Varsha (rains)', 'वर्षा'), Ma: t('Grishma (summer)', 'ग्रीष्म'),
  Me: t('Sharad (autumn)', 'शरद'), Ju: t('Hemant (early winter)', 'हेमंत'), Ve: t('Vasanta (spring)', 'वसंत'),
  Sa: t('Shishir (late winter)', 'शिशिर'),
}
const SWAP: Partial<Record<GrahaId, GrahaId>> = { Ma: 'Me', Me: 'Ma', Mo: 'Ve', Ve: 'Mo', Ju: 'Sa', Sa: 'Ju' }

const N = (g: GrahaId, lang: EngineLang) => (lang === 'hi' ? GRAHA_HI[g] ?? g : GRAHA_NAMES[g] ?? g)
const S = (r: Rashi, lang: EngineLang) => (lang === 'hi' ? RASHI_HI[r] : RASHI_NAMES[r])
const NK = (i: number, lang: EngineLang) => (lang === 'hi' ? NAKSHATRA_HI[((i % 27) + 27) % 27] : NAKSHATRA_NAMES[((i % 27) + 27) % 27])
const P = (x: T, lang: EngineLang) => (lang === 'hi' ? x.hi : x.en)

const SNAP_TONE = (n: number): QuickTone => {
  const good = new Set([1, 4, 6, 11, 12, 17, 19, 21, 23, 24, 25, 26])
  const bad = new Set([2, 3, 5, 7, 8, 9, 14, 15, 16, 20, 22, 27])
  if (good.has(n)) return 'good'
  if (bad.has(n)) return 'bad'
  return 'mixed'
}
const HORA_TONE: Partial<Record<GrahaId, QuickTone>> = { Su: 'mixed', Mo: 'good', Ma: 'bad', Me: 'good', Ju: 'good', Ve: 'good', Sa: 'bad' }

/** Elapsed degrees inside the Moon's nakshatra → 1-based kriya/vela/avastha. */
export function chandraParts(moonLon: number) {
  const lon = ((moonLon % 360) + 360) % 360
  const elapsed = lon % NAK_SPAN
  const kriya = Math.min(60, Math.floor(elapsed / (NAK_SPAN / 60)) + 1)
  const vela = Math.min(36, Math.floor(elapsed / (NAK_SPAN / 36)) + 1)
  const avastha = Math.min(12, Math.floor(elapsed / (NAK_SPAN / 12)) + 1)
  return { elapsed, kriya, vela, avastha }
}

/** Dagdha tithi for the Sun's sign (1–12) → tithi number in both pakshas (1–15). */
export function dagdhaTithiForSun(sunRashi: Rashi): number {
  // Odd sign +5, even +2, mod 12 (1–12); maps to even tithis except 14.
  const add = sunRashi % 2 === 1 ? 5 : 2
  let tithi = ((sunRashi - 1 + add) % 12) + 1
  if (tithi === 0) tithi = 12
  return tithi
}

function omenLimb(dir: NonNullable<QuickChart['omen']>['direction'], limb: NonNullable<QuickChart['omen']>['limb'], lang: EngineLang): T | null {
  if (!dir || !limb) return null
  const table: Record<string, Partial<Record<string, T>>> = {
    E: { head: t('Gain of money', 'धन लाभ'), mouth: t('Gain of cows / prosperity', 'गोधन / समृद्धि'), neck: t('Gain of vehicles', 'यान लाभ'), chest: t('Gain of ornaments', 'आभूषण लाभ') },
    S: { head: t('Arrival of relatives', 'कुटुंब आगमन'), mouth: t('Destruction of enemies', 'शत्रु नाश'), neck: t('Gain of money', 'धन लाभ'), chest: t('Gain of good progeny', 'उत्तम संतान') },
    W: { head: t('Gain of knowledge', 'ज्ञान लाभ'), mouth: t('Gain of friends', 'मित्र लाभ'), neck: t('Gain of cows', 'गोधन'), chest: t('Gain of vehicles', 'यान लाभ') },
    N: { head: t('Gain of ornaments', 'आभूषण लाभ'), mouth: t('Gain of friends', 'मित्र लाभ'), neck: t('Gain of good progeny', 'उत्तम संतान'), chest: t('Gain of elephants / grandeur', 'गज / वैभव लाभ') },
    SE: { nose: t('Danger to life', 'प्राण संकट'), eyes: t('Fear of troubles', 'कष्ट भय'), arms: t('Not keeping one\'s word', 'वचन भंग'), legs: t('Ruin of family', 'कुल नाश'), neck: t('Neutral / no marked effect', 'निष्पक्ष / विशेष फल नहीं'), chest: t('Neutral / no marked effect', 'निष्पक्ष / विशेष फल नहीं') },
    SW: { nose: t('Loss of money', 'धन हानि'), eyes: t('Sickness', 'रोग'), arms: t('Loss of children', 'संतान हानि'), legs: t('Danger', 'संकट'), chest: t('Neutral / no marked effect', 'निष्पक्ष / विशेष फल नहीं') },
    NW: { nose: t('Fear from weapons', 'शस्त्र भय'), eyes: t('Sickness of wife', 'पत्नी रोग'), arms: t('Disputes', 'विवाद'), legs: t('Harm to cattle', 'पशु हानि'), head: t('Neutral / no marked effect', 'निष्पक्ष / विशेष फल नहीं') },
    NE: { nose: t('Loss of teeth', 'दंत हानि'), eyes: t('Death indication — counsel only', 'मृत्यु संकेत — केवल परामर्श'), arms: t('Danger to children', 'संतान संकट'), legs: t('Sickness of relations', 'कुटुंब रोग'), mouth: t('Neutral / no marked effect', 'निष्पक्ष / विशेष फल नहीं') },
  }
  const thief: Partial<Record<string, T>> = {
    internal: t('Thief belonging to the family', 'परिवार का चोर'),
    external: t('Thief is an outsider', 'बाहरी चोर'),
    bigToe: t('Male servant', 'पुरुष सेवक'),
    toe: t('Maid servant', 'स्त्री सेविका'),
    shanks: t('Labourer or messenger', 'श्रमिक या दूत'),
    navel: t('Own sister', 'स्वयं की बहन'),
    heart: t('Wife', 'पत्नी'),
    thumb: t('Son', 'पुत्र'),
    fingers: t('Daughter', 'पुत्री'),
    stomach: t('Mother', 'माता'),
    head: t('Father', 'पिता'),
  }
  // Prefer direction×limb; else theft-limb mapping when no cardinal pair.
  return table[dir]?.[limb] ?? (['E', 'S', 'W', 'N'].includes(dir) ? null : thief[limb] ?? null) ?? thief[limb] ?? null
}

export function readQuick(c: QuickChart, lang: EngineLang = 'en'): QuickReading {
  const hi = lang === 'hi'
  const L = (en: string, h: string) => (hi ? h : en)
  const asc = c.ascRashi
  const ascLon = ((c.ascDegree % 360) + 360) % 360
  const ascDeg = ascLon % 30
  const G = new Map(c.grahas.filter(g => NINE.includes(g.id)).map(g => [g.id, g]))
  const nine = NINE.map(id => G.get(id)).filter((g): g is GrahaData => !!g)
  const house = (g: GrahaData) => houseFrom(asc, g.rashi)
  const su = G.get('Su'), mo = G.get('Mo'), ju = G.get('Ju'), ra = G.get('Ra'), ke = G.get('Ke')
  const elong = su && mo ? Math.min(Math.abs(mo.lonSidereal - su.lonSidereal), 360 - Math.abs(mo.lonSidereal - su.lonSidereal)) : 180
  const isMal = (x: GrahaData): boolean => MALEFIC.has(x.id) || (x.id === 'Me' && nine.some(y => y.rashi === x.rashi && MALEFIC.has(y.id))) || (x.id === 'Mo' && elong < 12)
  const isBen = (x: GrahaData) => !isMal(x)
  const aspects = (g: GrahaData, sign: Rashi) => hasParasharaAspect(g.rashi, g.id, sign)
  const pac = (a: GrahaData, b: GrahaData) => a.id !== b.id && (a.rashi === b.rashi || aspects(a, b.rashi) || aspects(b, a.rashi))
  const ll = G.get(lordOf(asc))
  let grave = 0

  const groups: QuickGroup[] = []
  const group = (id: QuickGroupId, title: T) => { const g: QuickGroup = { id, title: P(title, lang), items: [] }; groups.push(g); return g.items }

  // ── Snapshot ──
  const sn = group('snapshot', t('Snapshot (Lagna–Sun–Moon)', 'स्नैपशॉट (लग्न–सूर्य–चंद्र)'))
  let snapshot: QuickReading['snapshot'] = null
  if (su && mo) {
    const code = { lagna: MOB_CODE[mobilityOf(asc)], sun: MOB_CODE[mobilityOf(su.rashi)], moon: MOB_CODE[mobilityOf(mo.rashi)] }
    const row = snapshotResult(code.lagna, code.sun, code.moon, lang)
    if (row) {
      const tone = SNAP_TONE(row.n)
      snapshot = { n: row.n, text: row.text, tone }
      sn.push({ id: 'row', tone, text: L(`Row ${row.n} (${code.lagna}/${code.sun}/${code.moon}): ${row.text}`, `पंक्ति ${row.n} (${code.lagna}/${code.sun}/${code.moon}): ${row.text}`) })
    }
  } else sn.push({ id: 'none', tone: 'neutral', text: L('Sun and Moon needed for the snapshot.', 'स्नैपशॉट हेतु सूर्य और चंद्र आवश्यक।') })

  // ── Hora ──
  const ho = group('hora', t('Hora (kaal hora)', 'होरा (काल होरा)'))
  let hora: QuickReading['hora'] = null
  if (c.horaLord) {
    const lord = c.horaLord
    const res = HORA_LORD_RESULT[lord]
    const tone = HORA_TONE[lord] ?? 'neutral'
    const third = c.horaFrac != null ? Math.min(3, Math.floor(c.horaFrac * 3) + 1) : null
    const thirdT = third && HORA_THIRD[lord] ? P(HORA_THIRD[lord][third - 1], lang) : null
    const actT = HORA_SPECIAL_ACTS[lord]
    const specialAct = actT ? P(actT, lang) : null
    hora = { lord, text: res ? P(res, lang) : '', third, thirdText: thirdT, specialAct, tone }
    ho.push({ id: 'lord', tone, text: L(`Running hora of ${N(lord, lang)}: ${res ? P(res, lang) : '—'}.`, `चल होरा ${N(lord, lang)} की: ${res ? P(res, lang) : '—'}।`) })
    if (specialAct) ho.push({ id: 'act', tone: tone === 'bad' ? 'bad' : 'neutral', text: L(`Special act for this hora: ${specialAct}.`, `इस होरा का विशेष कर्म: ${specialAct}।`) })
    if (thirdT) ho.push({ id: 'third', tone: 'neutral', text: L(`Hora third ${third}: ${thirdT}`, `होरा तृतीयांश ${third}: ${thirdT}`) })
    const hg = G.get(lord)
    if (hg) {
      ho.push({ id: 'place', tone: isMal(hg) ? 'mixed' : 'neutral', text: L(`${N(lord, lang)} (hora lord) in ${S(hg.rashi, lang)}, house ${house(hg)}.`, `होरा स्वामी ${N(lord, lang)} ${S(hg.rashi, lang)} में, भाव ${house(hg)}।`) })
      if (isMal(hg) && DUSTHA.includes(house(hg))) { ho.push({ id: 'dust', tone: 'bad', text: L('Hora lord in a dusthana: the hora anxiety is sharper.', 'होरा स्वामी दुःस्थान में: होरा की चिंता तीक्ष्ण।') }); grave++ }
    }
  } else ho.push({ id: 'none', tone: 'neutral', text: L('Cast with sunrise/sunset to fix the running hora.', 'चल होरा हेतु सूर्योदय/सूर्यास्त सहित कुंडली बनाएँ।') })

  // ── Nashta ──
  const na = group('nashta', t('Nashta jataka pointers', 'नष्ट जातक संकेत'))
  const horaHalf = lagnaHora(asc, ascDeg)
  const ayana = horaHalf === 'Su' ? 'uttara' as const : 'dakshina' as const
  const drek = Math.min(2, Math.floor(ascDeg / 10))
  // Dreshkona lord of Lagna: +0 / +4 / +8 signs from the Lagna for the three thirds.
  let seasonPlanet = lordOf((((asc - 1 + drek * 4) % 12) + 1) as Rashi)
  // Spring/summer seasons conflict with Dakshinayana; rains/autumn/winter with Uttarayana. Sun never swaps.
  const springSummer = new Set<GrahaId>(['Ma', 'Ve'])
  const rainsWinter = new Set<GrahaId>(['Mo', 'Ju', 'Sa', 'Me'])
  let swapped = false
  if (seasonPlanet !== 'Su') {
    if ((ayana === 'dakshina' && springSummer.has(seasonPlanet)) || (ayana === 'uttara' && rainsWinter.has(seasonPlanet))) {
      const alt = SWAP[seasonPlanet]
      if (alt) { seasonPlanet = alt; swapped = true }
    }
  }
  const moD12 = mo ? (D12(mo.lonSidereal) as Rashi) : asc
  const yearHint = L(
    `Moon's dwadashamsha sign ${S(moD12, lang)}: Jupiter was in that sign in the birth year (pick the 12-year span matching the stated age).`,
    `चंद्र द्वादशांश राशि ${S(moD12, lang)}: जन्म वर्ष में गुरु उस राशि में (कथित आयु के 12-वर्ष चक्र में चुनें)।`,
  )
  na.push({ id: 'ayana', tone: 'neutral', text: L(`Lagna in the ${horaHalf === 'Su' ? 'Sun' : 'Moon'}'s hora: ${ayana === 'uttara' ? 'Uttarayana' : 'Dakshinayana'} birth.`, `लग्न ${horaHalf === 'Su' ? 'सूर्य' : 'चंद्र'} होरा में: ${ayana === 'uttara' ? 'उत्तरायण' : 'दक्षिणायन'} जन्म।`) })
  const seasonT = SEASON[seasonPlanet] ?? t('Season from dreshkona lord', 'द्रेष्काणेश से ऋतु')
  na.push({ id: 'season', tone: 'neutral', text: L(`Dreshkona lord ${N(seasonPlanet, lang)}: ${P(seasonT, lang)}${swapped ? ' (swapped for ayana conflict)' : ''}.`, `द्रेष्काणेश ${N(seasonPlanet, lang)}: ${P(seasonT, lang)}${swapped ? ' (अयन विरोध पर परिवर्तन)' : ''}।`) })
  na.push({ id: 'year', tone: 'neutral', text: yearHint })
  const withinDrek = ascDeg % 10
  const seasonKey = PLANET_SEASON_KEY[seasonPlanet]
  const monthSign = seasonKey ? nashtaMonthSign(seasonKey, withinDrek) : null
  const monthName = monthSign != null && MONTH_BY_SUN[monthSign] ? P(MONTH_BY_SUN[monthSign], lang) : null
  const daysElapsed = nashtaDaysElapsed(withinDrek)
  const dayOfMonth = Math.min(30, Math.max(1, Math.round(daysElapsed)))
  const sunDegApprox = Math.min(29.999, daysElapsed)
  const ishtTotalMin = Math.round(sunDegApprox * 48)
  const ishtH = Math.floor(ishtTotalMin / 60)
  const ishtM = ishtTotalMin % 60
  const ishtkaal = L(`${ishtH}h ${ishtM}m after sunrise`, `सूर्योदय से ${ishtH} घं ${ishtM} मि`)
  if (monthName && monthSign != null) {
    na.push({ id: 'month', tone: 'neutral', text: L(`Month: ${monthName} (Sun in ${S(monthSign, lang)}; ${withinDrek < 5 ? 'first' : 'second'} half of the dreshkona).`, `मास: ${monthName} (सूर्य ${S(monthSign, lang)} में; द्रेष्काण का ${withinDrek < 5 ? 'पूर्व' : 'उत्तर'} अर्ध)।`) })
  }
  na.push({ id: 'date', tone: 'neutral', text: L(`Date pointer: about day ${dayOfMonth} of that solar month (Sun ≈ ${sunDegApprox.toFixed(1)}°).`, `तिथि संकेत: उस सौर मास का लगभग दिन ${dayOfMonth} (सूर्य ≈ ${sunDegApprox.toFixed(1)}°)।`) })
  na.push({ id: 'isht', tone: 'neutral', text: L(`Ishtkaal pointer: ${ishtkaal} (Sun degrees × 48 minutes). Add local sunrise for clock time.`, `इष्टकाल संकेत: ${ishtkaal} (सूर्य अंश × 48 मिनट)। स्थानीय सूर्योदय जोड़ें।`) })
  const nashta: QuickReading['nashta'] = {
    ayana, seasonPlanet, season: P(seasonT, lang), jupiterSign: moD12, yearHint,
    month: monthName, monthSign, dayOfMonth, sunDeg: sunDegApprox, ishtkaal,
  }

  // ── Timing / inauspicious ──
  const tm = group('timing', t('Inauspicious moment flags', 'अशुभ क्षण संकेत'))
  const flags: string[] = []
  const favour: string[] = []
  let score = 0
  // Fracs: prefer explicit; else derive from Sun–Moon / Moon lon.
  const elongArc = su && mo
    ? ((mo.lonSidereal - su.lonSidereal) % 360 + 360) % 360
    : null
  const tithiFrac = c.tithiFrac ?? (elongArc != null ? (elongArc % 12) / 12 : undefined)
  const nakFrac = c.nakFrac ?? (mo ? ((((mo.lonSidereal % 360) + 360) % 360) % NAK_SPAN) / NAK_SPAN : undefined)
  const dayFrac = c.dayFrac
  const tithiGh = tithiFrac != null ? fracToGhati(tithiFrac) : null
  const nakGh = nakFrac != null ? fracToGhati(nakFrac) : null
  const dayGh = dayFrac != null ? fracToGhati(dayFrac) : null
  const tithiNum = c.tithi
  const t15 = tithiNum != null ? ((tithiNum - 1) % 15) + 1 : null
  const nakIdx = c.nakshatra ?? (mo ? Math.floor((((mo.lonSidereal % 360) + 360) % 360) / NAK_SPAN) : null)

  if (tithiNum != null && t15 != null) {
    if ([4, 9, 14].includes(t15)) { flags.push(L(`Rikta tithi ${tithiNum}`, `रिक्त तिथि ${tithiNum}`)); score += 2; tm.push({ id: 'rikta', tone: 'bad', text: L(`Rikta tithi (${tithiNum}): unfavourable for the query.`, `रिक्त तिथि (${tithiNum}): प्रश्न हेतु प्रतिकूल।`) }) }
    if ([8, 13].includes(t15)) { flags.push(L(`Ashtami/Trayodashi ${tithiNum}`, `अष्टमी/त्रयोदशी ${tithiNum}`)); score += 1; tm.push({ id: '8-13', tone: 'mixed', text: L(`Tithi ${tithiNum} (ashtami/trayodashi): caution for prashna.`, `तिथि ${tithiNum} (अष्टमी/त्रयोदशी): प्रश्न में सावधानी।`) }) }
    if (su) {
      const dag = dagdhaTithiForSun(su.rashi)
      if (t15 === dag) { flags.push(L('Dagdha tithi (Sun sign)', 'दग्ध तिथि (सूर्य राशि)')); score += 2; tm.push({ id: 'dagdha', tone: 'bad', text: L(`Dagdha tithi with the Sun in ${S(su.rashi, lang)}.`, `सूर्य ${S(su.rashi, lang)} में दग्ध तिथि।`) }) }
    }
    if (tithiGh != null) {
      const vs = VISHA_TITHI_START_GHATI[t15]
      if (vs != null && inVishaWindow(vs, tithiGh)) {
        flags.push(L('Visha ghati of tithi', 'तिथि विष घटी')); score += 2
        tm.push({ id: 'visha-tithi', tone: 'bad', text: L(`Visha ghatis of this tithi (after ${vs} ghatis, next 4): query is poisoned.`, `इस तिथि की विष घटियाँ (${vs} घटी बाद, अगली 4): प्रश्न विषैला।`) })
      }
      if (tithiGh < 1 || tithiGh >= 59) {
        flags.push(L('Tithi sandhi', 'तिथि संधि')); score += 1
        tm.push({ id: 'sandhi-tithi', tone: 'mixed', text: L('Tithi sandhi (first/last ghati): junction is harsh for prashna.', 'तिथि संधि (आदि/अंत घटी): प्रश्न हेतु कठोर।') })
      }
    }
    if (tithiFrac != null && isBhadra(tithiNum, tithiFrac)) {
      flags.push(L('Bhadra (Vishti half)', 'भद्रा (विष्टि अर्ध)')); score += 2
      tm.push({ id: 'bhadra', tone: 'bad', text: L('Bhadra (Vishti half of this tithi): failure for ordinary queries; favourable only for fights, disputes or theft the querist wishes to enter.', 'भद्रा (इस तिथि का विष्टि अर्ध): साधारण प्रश्न में विफलता; केवल युद्ध/विवाद/चोरी प्रवेश हेतु अनुकूल।') })
    }
  }
  if (nakIdx != null) {
    if (TIKSHNA_NAK.has(nakIdx)) { flags.push(L(`Tikshna/ugra/mishra star ${NK(nakIdx, lang)}`, `तीक्ष्ण/उग्र/मिश्र नक्षत्र ${NK(nakIdx, lang)}`)); score += 1; tm.push({ id: 'tikshna', tone: 'mixed', text: L(`${NK(nakIdx, lang)} is tikshna, ugra or mishra: harsh for gentle queries.`, `${NK(nakIdx, lang)} तीक्ष्ण, उग्र या मिश्र: मृदु प्रश्नों हेतु कठोर।`) }) }
    const pada = mo ? Math.min(4, Math.floor((mo.lonSidereal % NAK_SPAN) / (NAK_SPAN / 4)) + 1) : 1
    const gandanta = ([0, 9, 18].includes(nakIdx) && pada === 1) || ([8, 17, 26].includes(nakIdx) && pada === 4)
    if (gandanta) { flags.push(L('Nakshatra gandanta', 'नक्षत्र गंडांत')); score += 2; tm.push({ id: 'gandanta', tone: 'bad', text: L('Moon in nakshatra gandanta: inauspicious for the query.', 'चंद्र नक्षत्र गंडांत में: प्रश्न हेतु अशुभ।') }); grave++ }
    if (nakGh != null) {
      const vs = VISHA_NAK_START_GHATI[nakIdx]
      if (vs != null && inVishaWindow(vs, nakGh)) {
        flags.push(L('Visha ghati of nakshatra', 'नक्षत्र विष घटी')); score += 2
        tm.push({ id: 'visha-nak', tone: 'bad', text: L(`Visha ghatis of ${NK(nakIdx, lang)} (after ${vs} ghatis, next 4).`, `${NK(nakIdx, lang)} की विष घटियाँ (${vs} घटी बाद, अगली 4)।`) })
      }
      if (ushnaHit(nakIdx, nakGh)) {
        flags.push(L('Ushna ghati', 'उष्ण घटी')); score += 2
        tm.push({ id: 'ushna', tone: 'bad', text: L('Ushna ghatis of this nakshatra: violent nature of results if Lagna/karyesha are also afflicted.', 'इस नक्षत्र की उष्ण घटियाँ: लग्न/कार्येश पीड़ित हों तो फल उग्र।') })
      }
      if (nakGh < 1 || nakGh >= 59) {
        flags.push(L('Nakshatra sandhi', 'नक्षत्र संधि')); score += 1
        tm.push({ id: 'sandhi-nak', tone: 'mixed', text: L('Nakshatra sandhi (first/last ghati).', 'नक्षत्र संधि (आदि/अंत घटी)।') })
      }
    }
  }
  // Rashi / navamsha sandhi from Lagna degree
  if (ascDeg < 0.5 || ascDeg > 29.5) {
    flags.push(L('Rashi sandhi', 'राशि संधि')); score += 1
    tm.push({ id: 'sandhi-rashi', tone: 'mixed', text: L('Lagna near rashi sandhi (~2 minutes of rising): junction is harsh.', 'लग्न राशि संधि के निकट (~2 मिनट उदय): संधि कठोर।') })
  }
  const navWithin = ascDeg % (30 / 9)
  if (navWithin < 0.1 || navWithin > 30 / 9 - 0.1) {
    flags.push(L('Navamsha sandhi', 'नवमांश संधि')); score += 1
    tm.push({ id: 'sandhi-nav', tone: 'mixed', text: L('Lagna near navamsha sandhi (~24 seconds of rising).', 'लग्न नवमांश संधि के निकट (~24 सेकंड उदय)।') })
  }
  if (su) {
    const sunDeg = ((su.lonSidereal % 360) + 360) % 360 % 30
    if (nearSankranti(sunDeg)) {
      flags.push(L('Sankranti window', 'संक्रांति खिड़की')); score += 2
      tm.push({ id: 'sankranti', tone: 'bad', text: L('Within ~16 ghatis of solar ingress: inauspicious for prashna (propitiation window).', 'सूर्य संक्रांति के ~16 घटी भीतर: प्रश्न अशुभ (शांति काल)।') })
    }
    if (nakIdx != null) {
      const eka = ekargalaNaks(su.lonSidereal)
      if (eka.has(nakIdx)) {
        flags.push(L('Ekargala nakshatra', 'एकार्गला नक्षत्र')); score += 2
        tm.push({ id: 'ekargala', tone: 'bad', text: L(`${NK(nakIdx, lang)} is ekargala from the Sun: inauspicious for prashna.`, `${NK(nakIdx, lang)} सूर्य से एकार्गला: प्रश्न हेतु अशुभ।`) })
      }
    }
  }
  if (c.yoga != null && BAD_YOGA.has(c.yoga)) {
    flags.push(L(`Malefic yoga ${c.yoga}`, `पाप योग ${c.yoga}`)); score += 1
    tm.push({ id: 'yoga', tone: 'bad', text: L(`Yoga ${c.yoga} is among the inauspicious set (Vyatipata/Vaidhriti especially).`, `योग ${c.yoga} अशुभ समूह में (विशेषकर व्यतीपात/वैधृति)।`) })
    // Alternate ekargala: malefic yoga + odd count Sun→Moon nak
    if (su && mo) {
      const sn = Math.floor((((su.lonSidereal % 360) + 360) % 360) / NAK_SPAN)
      const mn = Math.floor((((mo.lonSidereal % 360) + 360) % 360) / NAK_SPAN)
      const diff = ((mn - sn + 27) % 27) + 1
      if (diff % 2 === 1) {
        flags.push(L('Ekargala (yoga rule)', 'एकार्गला (योग नियम)')); score += 1
        tm.push({ id: 'ekargala-yoga', tone: 'bad', text: L('Malefic yoga with odd Sun-to-Moon nakshatra count: alternate ekargala.', 'पाप योग में सूर्य→चंद्र नक्षत्र गिनती विषम: वैकल्पिक एकार्गला।') })
      }
    }
  }
  if (c.karana) {
    const k = c.karana.toLowerCase()
    if (FIXED_KARANA.has(k) || k.includes('vishti') || k.includes('bhadra')) {
      const kLabel = k.includes('vishti') || k.includes('bhadra')
        ? t('Vishti', 'विष्टि')
        : t('fixed karana', 'स्थिर करण')
      flags.push(L(`Karana ${P(kLabel, 'en')}`, `करण ${P(kLabel, 'hi')}`)); score += 2
      tm.push({ id: 'karana', tone: 'bad', text: L(`Karana (${P(kLabel, 'en')}): fixed or Vishti — unfavourable for prashna.`, `करण (${P(kLabel, 'hi')}): स्थिर या विष्टि — प्रश्न हेतु प्रतिकूल।`) })
    }
  }
  if (c.vara != null) {
    const v = c.vara
    const malDays = new Set([0, 2, 6])
    if (malDays.has(v)) tm.push({ id: 'vaar', tone: 'mixed', text: L('Weekday lord is harsh for gentle acts; fine for ugra queries.', 'वार स्वामी मृदु कर्म हेतु कठोर; उग्र प्रश्नों हेतु ठीक।') })
    if (dayGh != null) {
      const vs = VISHA_VAAR_START_GHATI[v]
      if (vs != null && inVishaWindow(vs, dayGh)) {
        flags.push(L('Visha ghati of weekday', 'वार विष घटी')); score += 2
        tm.push({ id: 'visha-vaar', tone: 'bad', text: L(`Visha ghatis of this weekday (after ${vs} ghatis from sunrise, next 4).`, `इस वार की विष घटियाँ (सूर्योदय से ${vs} घटी बाद, अगली 4)।`) })
      }
    }
    if (t15 != null) {
      if (DAGDHA_TITHI_BY_VAAR[v] === t15) {
        flags.push(L('Vaar–tithi dagdha', 'वार–तिथि दग्ध')); score += 2
        tm.push({ id: 'vaar-dag-t', tone: 'bad', text: L('Dagdha yoga of weekday and tithi.', 'वार और तिथि का दग्ध योग।') })
      }
      const grp = MRITYU_TITHI_GROUP_BY_VAAR[v]
      if (grp && TITHI_GROUP[grp]?.has(t15)) {
        flags.push(L('Vaar–tithi mrityu', 'वार–तिथि मृत्यु')); score += 2
        const grpL: Record<string, T> = { nanda: t('Nanda', 'नंदा'), bhadra: t('Bhadra', 'भद्रा'), jaya: t('Jaya', 'जया'), rikta: t('Rikta', 'रिक्त'), purna: t('Purna', 'पूर्णा') }
        tm.push({ id: 'vaar-mri-t', tone: 'bad', text: L(`Mrityu yoga: this weekday with ${P(grpL[grp] ?? t(grp, grp), lang)} tithi group.`, `मृत्यु योग: इस वार के साथ ${P(grpL[grp] ?? t(grp, grp), lang)} तिथि समूह।`) })
      }
      const sid = SIDDHI_TITHI_BY_VAAR[v]
      if (sid?.has(t15)) {
        favour.push(L('Siddhi yoga', 'सिद्धि योग'))
        tm.push({ id: 'siddhi', tone: 'good', text: L('Siddhi yoga of weekday and tithi: favourable for the query.', 'वार–तिथि सिद्धि योग: प्रश्न अनुकूल।') })
      }
    }
    if (nakIdx != null) {
      if (DAGDHA_NAK_BY_VAAR[v] === nakIdx) {
        flags.push(L('Vaar–nakshatra dagdha', 'वार–नक्षत्र दग्ध')); score += 2
        tm.push({ id: 'vaar-dag-n', tone: 'bad', text: L(`Dagdha yoga: this weekday with ${NK(nakIdx, lang)}.`, `दग्ध योग: इस वार के साथ ${NK(nakIdx, lang)}।`) })
      }
      if (MRITYU_NAK_BY_VAAR[v] === nakIdx) {
        flags.push(L('Vaar–nakshatra mrityu', 'वार–नक्षत्र मृत्यु')); score += 2
        tm.push({ id: 'vaar-mri-n', tone: 'bad', text: L(`Mrityu yoga: this weekday with ${NK(nakIdx, lang)}.`, `मृत्यु योग: इस वार के साथ ${NK(nakIdx, lang)}।`) })
      }
      if (AMRIT_NAK_BY_VAAR[v] === nakIdx) {
        favour.push(L('Amrita siddhi', 'अमृत सिद्धि'))
        tm.push({ id: 'amrit', tone: 'good', text: L(`Amrita siddhi: this weekday with ${NK(nakIdx, lang)}.`, `अमृत सिद्धि: इस वार के साथ ${NK(nakIdx, lang)}।`) })
      }
      if (SARVARTHA_NAK_BY_VAAR[v]?.has(nakIdx)) {
        favour.push(L('Sarvartha siddhi', 'सर्वार्थ सिद्धि'))
        tm.push({ id: 'sarvartha', tone: 'good', text: L(`Sarvartha siddhi: this weekday with ${NK(nakIdx, lang)}.`, `सर्वार्थ सिद्धि: इस वार के साथ ${NK(nakIdx, lang)}।`) })
      }
    }
  }
  if (!tm.length) tm.push({ id: 'clear', tone: 'good', text: L('No sharp inauspicious panchang flag from the available limbs.', 'उपलब्ध अंगों से कोई तीक्ष्ण अशुभ पंचांग संकेत नहीं।') })
  const timingVerdict: QuickReading['timing']['verdict'] = score >= 4 ? 'heavy' : score >= 2 ? 'caution' : 'clear'

  // ── Moon parts ──
  const mn = group('moon', t('Moon techniques', 'चंद्र तकनीकें'))
  const parts = mo ? chandraParts(mo.lonSidereal) : { kriya: 1, vela: 1, avastha: 1, elapsed: 0 }
  const kriyaText = chandraText(CHANDRA_KRIYA, parts.kriya, lang)
  const velaText = chandraText(CHANDRA_VELA, parts.vela, lang)
  const avasthaText = chandraText(CHANDRA_AVASTHA, parts.avastha, lang)
  if (mo) {
    mn.push({ id: 'nak', tone: 'neutral', text: L(`Moon in ${NK(Math.floor((((mo.lonSidereal % 360) + 360) % 360) / NAK_SPAN), lang)}, elapsed ${parts.elapsed.toFixed(2)}°.`, `चंद्र ${NK(Math.floor((((mo.lonSidereal % 360) + 360) % 360) / NAK_SPAN), lang)} में, व्यतीत ${parts.elapsed.toFixed(2)}°।`) })
    mn.push({ id: 'kriya', tone: 'neutral', text: L(`Chandra kriya ${parts.kriya}: ${kriyaText}`, `चंद्र क्रिया ${parts.kriya}: ${kriyaText}`) })
    mn.push({ id: 'vela', tone: 'neutral', text: L(`Chandra vela ${parts.vela}: ${velaText}`, `चंद्र वेला ${parts.vela}: ${velaText}`) })
    mn.push({ id: 'avastha', tone: 'neutral', text: L(`Chandra avastha ${parts.avastha}: ${avasthaText}`, `चंद्र अवस्था ${parts.avastha}: ${avasthaText}`) })
  } else mn.push({ id: 'none', tone: 'neutral', text: L('Moon required.', 'चंद्र आवश्यक।') })
  const moonOut = { kriya: parts.kriya, vela: parts.vela, avastha: parts.avastha, kriyaText, velaText, avasthaText }

  // ── Nodes ──
  const nd = group('nodes', t('Rahu and Ketu', 'राहु और केतु'))
  let nPro = 0, nCon = 0
  const nodeHit = (node: GrahaData | undefined, label: string, labelHi: string) => {
    if (!node) return
    const h = house(node)
    if (DUSTHA.includes(h)) { nCon += 2; nd.push({ id: `${node.id}-dust`, tone: 'bad', text: L(`${label} in the ${h}th (dusthana): stronger malefic lean.`, `${labelHi} ${h}वें (दुःस्थान) में: पाप झुकाव प्रबल।`) }) }
    else if ([3, 11].includes(h)) { nCon += 1; nd.push({ id: `${node.id}-up`, tone: 'mixed', text: L(`${label} in the ${h}th: middling malefic lean.`, `${labelHi} ${h}वें में: मध्यम पाप झुकाव।`) }) }
    else if (KENDRA.includes(h) || TRIKONA.includes(h)) { nCon += 0; nd.push({ id: `${node.id}-kt`, tone: 'mixed', text: L(`${label} in kendra/trikona: least harsh by house group, still weigh aspects.`, `${labelHi} केंद्र/त्रिकोण में: भाव समूह से न्यूनतम कठोर, दृष्टि फिर भी तौलें।`) }) }
    const dual = mobilityOf(node.rashi) === 'dual'
    if (dual) { nPro += 1; nd.push({ id: `${node.id}-dual`, tone: 'good', text: L(`${label} in a dual sign (Mercury/Jupiter owned): less harmful.`, `${labelHi} द्विस्वभाव राशि में (बुध/गुरु स्वामित्व): कम हानिकारक।`) }) }
    if (ju && aspects(ju, node.rashi) && ju.rashi !== node.rashi) { nPro += 2; nd.push({ id: `${node.id}-ju`, tone: 'good', text: L(`Jupiter aspects ${label} without conjunction: malevolence reduces.`, `गुरु ${labelHi} पर युति के बिना दृष्टि: पाप कम।`) }) }
    if (ju && ju.rashi === node.rashi) { nCon += 1; nd.push({ id: `${node.id}-ju-conj`, tone: 'bad', text: L(`Jupiter conjunct ${label}: Jupiter itself loses benevolence.`, `गुरु ${labelHi} युति: गुरु स्वयं शुभता खोए।`) }) }
    const targets = [ll, mo].filter((x): x is GrahaData => !!x)
    for (const tg of targets) {
      const close = Math.abs(tg.degree - node.degree) < 1 && tg.rashi === node.rashi
      const conj = pac(tg, node)
      const nakLord = nakshatraLord(tg.nakshatraIndex)
      if (conj || nakLord === node.id || close) {
        nCon += close ? 3 : 2
        nd.push({ id: `${node.id}-${tg.id}`, tone: 'bad', text: L(`${label} influences ${N(tg.id, lang)} by conjunction, star-lordship or close degrees${close ? ' (within 1°)' : ''}.`, `${labelHi} ${N(tg.id, lang)} को युति, नक्षत्र स्वामित्व या निकट अंश से प्रभावित${close ? ' (1° के भीतर)' : ''}।`) })
        if (close) grave++
        if (isBen(tg)) nd.push({ id: `${node.id}-${tg.id}-ben`, tone: 'mixed', text: L('That influence falls on a benefic: benevolence suffers.', 'यह प्रभाव शुभ पर: शुभता घटे।') })
        else nd.push({ id: `${node.id}-${tg.id}-mal`, tone: 'bad', text: L('That influence falls on a malefic: malevolence aggravates.', 'यह प्रभाव पाप पर: पापता बढ़े।') })
      }
    }
    if (aspects(node, asc) || house(node) === 1) {
      nCon += 2
      nd.push({ id: `${node.id}-lagna`, tone: 'bad', text: L(`${label} on the Lagna: malefic impact on the querist.`, `${labelHi} लग्न पर: प्रश्नकर्ता पर पाप प्रभाव।`) })
    }
  }
  nodeHit(ra, 'Rahu', 'राहु')
  nodeHit(ke, 'Ketu', 'केतु')
  if (!nd.length) nd.push({ id: 'clear', tone: 'good', text: L('No sharp Rahu–Ketu affliction flagged.', 'कोई तीक्ष्ण राहु–केतु पीड़ा नहीं।') })
  const nodesVerdict: QuickReading['nodes']['verdict'] =
    nCon >= nPro + 3 ? 'harsh' : nPro >= nCon + 2 ? 'softened' : nCon > 0 ? 'mild' : 'clear'

  // ── Omens (optional + reference line) ──
  const om = group('omens', t('Omens (optional inputs)', 'शकुन (वैकल्पिक इनपुट)'))
  if (c.omen?.direction || c.omen?.limb) {
    const hit = omenLimb(c.omen.direction, c.omen.limb, lang)
    if (hit) om.push({ id: 'live', tone: 'mixed', text: L(`From direction/limb: ${P(hit, lang)}`, `दिशा/अंग से: ${P(hit, lang)}`) })
    else om.push({ id: 'partial', tone: 'neutral', text: L('Set both direction and limb for the anga table, or a theft-limb alone.', 'अंग तालिका हेतु दिशा और अंग दोनों दें, या केवल चोरी-अंग।') })
  } else {
    om.push({ id: 'hint', tone: 'neutral', text: L('East/North/North-East and forenoon favour the query; burial grounds, crossroads, South/South-West and night work against it. Use the Omens tab for the full tables.', 'पूर्व/उत्तर/ईशान और पूर्वाह्न प्रश्न अनुकूल; श्मशान, चौराहा, दक्षिण/नैरृत्य और रात्रि प्रतिकूल। पूरी तालिकाएँ शकुन टैब में।') })
  }

  return {
    groups,
    snapshot,
    hora,
    moon: moonOut,
    timing: { flags, score, verdict: timingVerdict, favour },
    nodes: { verdict: nodesVerdict, for: nPro, against: nCon },
    nashta,
    grave,
  }
}

// ── Reference sections ────────────────────────────────────────

export interface QuickSection { id: string; title: string; rows?: Array<{ term: string; text: string }>; points?: string[] }
interface RawSection { id: string; title: T; rows?: Array<{ term: T; text: T }>; points?: T[] }

const SECTIONS: RawSection[] = [
  {
    id: 'scope', title: t('What this panel covers', 'यह पैनल क्या पढ़ता है'),
    points: [
      t('Seven quick techniques: snapshot, hora, omens, nashta jataka, inauspicious panchang moments, Moon kriya/vela/avastha, and Rahu–Ketu.', 'सात त्वरित तकनीकें: स्नैपशॉट, होरा, शकुन, नष्ट जातक, अशुभ पंचांग क्षण, चंद्र क्रिया/वेला/अवस्था, और राहु–केतु।'),
      t('Live checks now include visha/ushna ghatis, vaar yogas, sandhi, ekargala, bhadra, sankranti, hora special acts, and full nashta month–date–ishtkaal.', 'जीवंत जाँच में अब विष/उष्ण घटी, वार योग, संधि, एकार्गला, भद्रा, संक्रांति, होरा विशेष कर्म, और पूर्ण नष्ट मास–दिन–इष्टकाल भी हैं।'),
      t('The Analysis tab is the live prediction for the cast chart. Other tabs hold the full tables and notes.', 'विश्लेषण टैब बनाई कुंडली का जीवंत फल है। अन्य टैब में पूरी तालिकाएँ और नोट्स हैं।'),
    ],
  },
  {
    id: 'snapshot', title: t('Snapshot method', 'स्नैपशॉट विधि'),
    points: [
      t('Read only the mobility of Lagna, Sun and Moon (movable / fixed / dual). The 27 combinations give a fast yes/no lean.', 'केवल लग्न, सूर्य, चंद्र की गति (चर / स्थिर / द्विस्वभाव)। 27 योग त्वरित हाँ/नहीं झुकाव दें।'),
      ...SNAPSHOT_ROWS.slice(0, 9).map(r => t(`#${r.n} ${r.lagna}/${r.sun}/${r.moon}: ${r.result.en}`, `#${r.n} ${r.lagna}/${r.sun}/${r.moon}: ${r.result.hi}`)),
      t('See the Snapshot tab for all 27 rows.', 'सभी 27 पंक्तियाँ स्नैपशॉट टैब में देखें।'),
    ],
  },
  {
    id: 'hora', title: t('Hora', 'होरा'),
    points: [
      t('Day from sunrise to next sunrise; 12 day horas from dinmaan, 12 night horas from ratrimaan. First hora is the weekday lord.', 'दिन सूर्योदय से अगले सूर्योदय तक; दिनमान से 12 दिन होरा, रात्रिमान से 12 रात्रि होरा। पहली होरा वारेश की।'),
      t('Sun: obstacles but good for accumulation. Moon: wealth. Mars: illness (good for fights). Mercury: learning and wealth. Jupiter: prosperity, marriage. Venus: marriage/travel. Saturn: failure and loss.', 'सूर्य: बाधा पर संचय अच्छा। चंद्र: धन। मंगल: रोग (युद्ध में अच्छा)। बुध: विद्या-धन। गुरु: समृद्धि, विवाह। शुक्र: विवाह/यात्रा। शनि: विफलता-हानि।'),
      t('Special acts by hora: Sun—gains/accumulation; Moon/Mercury—any work; Mars—war/dispute; Jupiter—marriage; Venus—travel; Saturn—avoid.', 'होरा विशेष कर्म: सूर्य—लाभ/संचय; चंद्र/बुध—कोई भी काम; मंगल—युद्ध/विवाद; गुरु—विवाह; शुक्र—यात्रा; शनि—त्याज्य।'),
      t('Each hora splits into three equal parts for finer query-nature and mook hints.', 'प्रत्येक होरा तीन समान भागों में — सूक्ष्म प्रश्न स्वभाव और मूक संकेत हेतु।'),
    ],
  },
  {
    id: 'omens', title: t('Omens', 'शकुन'),
    points: [
      t('Five classes: earth (bhaum), sky (antariksha), dreams, body (anga/samudrika), miscellaneous.', 'पाँच वर्ग: भूमि (भौम), आकाश (अंतरिक्ष), स्वप्न, अंग (सामुद्रिक), विविध।'),
      t('Favourable place: under trees, flowers, pleasing ground, East/North/NE, forenoon. Avoid burial grounds, crossroads, dirty places, South/SW, night and twilights.', 'अनुकूल स्थान: वृक्ष, पुष्प, रम्य भूमि, पूर्व/उत्तर/ईशान, पूर्वाह्न। श्मशान, चौराहा, मलिन, दक्षिण/नैरृत्य, रात्रि और संध्या से बचें।'),
      t('Anga lakshan: internal limb → family thief; external → outsider; and the limb–direction gain/loss table in Analysis when you enter both.', 'अंग लक्षण: आंतरिक अंग → पारिवारिक चोर; बाह्य → बाहरी; विश्लेषण में दिशा–अंग तालिका जब दोनों दें।'),
      t('Auspicious and inauspicious omen lists, plus illness / marriage / children topic omens, are in the Omens tab.', 'शुभ–अशुभ शकुन सूचियाँ तथा रोग / विवाह / संतान विषय शकुन शकुन टैब में हैं।'),
    ],
  },
  {
    id: 'nashta', title: t('Nashta jataka', 'नष्ट जातक'),
    points: [
      t('Year: Moon\'s dwadashamsha sign = Jupiter\'s sign at birth (12-year span by age). Ayana: first Lagna hora → Uttarayana; second → Dakshinayana.', 'वर्ष: चंद्र द्वादशांश = जन्म में गुरु राशि (आयु से 12-वर्ष)। अयन: लग्न पहली होरा → उत्तरायण; दूसरी → दक्षिणायन।'),
      t('Season from Lagna dreshkona lord. If it contradicts ayana, swap Mars↔Mercury, Moon↔Venus, Jupiter↔Saturn (Sun never swaps).', 'ऋतु लग्न द्रेष्काणेश से। अयन विरोध पर मंगल↔बुध, चंद्र↔शुक्र, गुरु↔शनि (सूर्य नहीं बदलता)।'),
      t('Month: first half of the dreshkona → first solar month of the season; second half → second. Date: 1° of dreshkona ≈ 3 days; 20′ ≈ 1 day.', 'मास: द्रेष्काण पूर्वार्ध → ऋतु का पहला सौर मास; उत्तरार्ध → दूसरा। दिन: द्रेष्काण का 1° ≈ 3 दिन; 20′ ≈ 1 दिन।'),
      t('Ishtkaal: approximate Sun degrees in that month × 48 minutes, then add local sunrise for clock time.', 'इष्टकाल: उस मास में सूर्य के अनुमानित अंश × 48 मिनट, फिर स्थानीय सूर्योदय जोड़ें।'),
    ],
  },
  {
    id: 'timing', title: t('Inauspicious moments', 'अशुभ क्षण'),
    points: [
      t('Rikta tithis 4/9/14; also ashtami and trayodashi; dagdha tithis from the Sun\'s sign; tikshna/ugra/mishra nakshatras; nakshatra gandanta.', 'रिक्त 4/9/14; अष्टमी-त्रयोदशी; सूर्य राशि से दग्ध तिथि; तीक्ष्ण/उग्र/मिश्र नक्षत्र; नक्षत्र गंडांत।'),
      t('Malefic yogas include Vishkumbha, Atiganda, Shula, Ganda, Vyaghat, Vajra, Vyatipata, Parigha, Vaidhriti. Fixed karanas and Vishti are harsh.', 'पाप योग: विष्कंभ आदि; व्यतीपात-वैधृति विशेष। स्थिर करण और विष्टि कठोर।'),
      t('Visha ghatis (4 after listed starts) for tithi, nakshatra and weekday; ushna ghatis by nakshatra groups.', 'विष घटियाँ (सूचीबद्ध आरंभ के बाद 4) तिथि, नक्षत्र और वार हेतु; नक्षत्र समूहों से उष्ण घटियाँ।'),
      t('Vaar–tithi and vaar–nakshatra dagdha/mrityu yogas; favour Siddhi, Amrita and Sarvartha siddhi combinations.', 'वार–तिथि और वार–नक्षत्र दग्ध/मृत्यु योग; सिद्धि, अमृत और सर्वार्थ सिद्धि अनुकूल।'),
      t('Bhadra = Vishti halves (1st of 8/15/22/29; 2nd of 4/11/18/25). Sandhi: tithi/nak first–last ghati; rashi ~2 min; navamsha ~24 s; sunrise/sunset/midnight.', 'भद्रा = विष्टि अर्ध (8/15/22/29 का पूर्व; 4/11/18/25 का उत्तर)। संधि: तिथि/नक्ष आदि–अंत घटी; राशि ~2 मि; नवमांश ~24 से; उदय/अस्त/मध्यरात्रि।'),
      t('Ekargala from (360° − Sun) / 13°20′ base nak plus 2/7/10/11/14/16/18/20th. Sankranti: ~16 ghatis either side of solar ingress.', 'एकार्गला (360° − सूर्य) / 13°20′ मूल नक्षत्र तथा 2/7/10/11/14/16/18/20वें से। संक्रांति: सूर्य प्रवेश के दोनों ओर ~16 घटी।'),
    ],
  },
  {
    id: 'moon', title: t('Moon kriya, vela, avastha', 'चंद्र क्रिया, वेला, अवस्था'),
    points: [
      t('Split the Moon\'s nakshatra (13°20′) into 60 / 36 / 12 equal parts. The elapsed part number is the kriya, vela or avastha.', 'चंद्र नक्षत्र (13°20′) को 60 / 36 / 12 समान भागों में बाँटें। व्यतीत भाग संख्या क्रिया, वेला या अवस्था है।'),
      t('All 60 + 36 + 12 result lines are in the Moon tab and fire live in Analysis.', 'सभी 60 + 36 + 12 फल पंक्तियाँ चंद्र टैब में हैं और विश्लेषण में जीवंत चलती हैं।'),
    ],
  },
  {
    id: 'nodes', title: t('Rahu and Ketu', 'राहु और केतु'),
    points: [
      t('Influence on Lagna, Lagna lord, Moon or karyesha by conjunction, star lordship or close degrees. Benefics lose grace; malefics worsen.', 'लग्न, लग्नेश, चंद्र या कार्येश पर युति, नक्षत्रेश या निकट अंश। शुभ कृपा खोएँ; पाप बढ़ें।'),
      t('House harshness: 6/8/12 > 3/11 > kendra/trikona. Dual signs and Jupiter aspect (not conjunction) soften. The house just left behind suffers.', 'भाव कठोरता: 6/8/12 > 3/11 > केंद्र/त्रिकोण। द्विस्वभाव और गुरु दृष्टि (युति नहीं) नरम। ठीक पीछे छूटा भाव पीड़ित।'),
    ],
  },
]

export function quickSections(lang: EngineLang = 'en'): QuickSection[] {
  return SECTIONS.map(s => ({
    id: s.id,
    title: P(s.title, lang),
    ...(s.rows ? { rows: s.rows.map(r => ({ term: P(r.term, lang), text: P(r.text, lang) })) } : {}),
    ...(s.points ? { points: s.points.map(p => P(p, lang)) } : {}),
  }))
}

export { SNAPSHOT_ROWS, CHANDRA_KRIYA, CHANDRA_VELA, CHANDRA_AVASTHA, HORA_LORD_RESULT, HORA_THIRD, snapshotResult }
export {
  OMEN_AUSPICIOUS, OMEN_INAUSPICIOUS, OMEN_ILLNESS, OMEN_MARRIAGE, OMEN_CHILDREN,
  HORA_SPECIAL_ACTS, VISHA_TITHI_START_GHATI, VISHA_NAK_START_GHATI, VISHA_VAAR_START_GHATI,
  DAGDHA_TITHI_BY_VAAR, DAGDHA_NAK_BY_VAAR, MRITYU_NAK_BY_VAAR, AMRIT_NAK_BY_VAAR,
} from './prashnaQuickExtra'
