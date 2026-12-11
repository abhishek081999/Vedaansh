// ─────────────────────────────────────────────────────────────
//  src/lib/engine/prashnaSickness.ts
//  Roga praśna: sickness, disease and recovery of the patient, from the
//  book chapter "Sickness, Disease and Recovery of Patient" (ch. 7,
//  pp. 149–190, docs/research/prashna-sickness-extract.md). Reads the
//  cast chart for: the four kendras (doctor, treatment, disease, patient),
//  the seat of the disease (houses, rising sign, dreshkana), early or
//  delayed recovery, grave combinations, retrograde and nodal pointers,
//  timing of onset and cure, the planet behind the disease, the specific
//  disease combinations, the trisphuta and the five sutras as body
//  elements. Every rule is a pointer; the verdict is a tally. Pure.
// ─────────────────────────────────────────────────────────────

import type { GrahaData, GrahaId, Rashi } from '@/types/astrology'
import { GRAHA_NAMES, NAKSHATRA_NAMES, RASHI_NAMES } from '@/types/astrology'
import { GRAHA_HI, NAKSHATRA_HI, RASHI_HI } from '@/i18n/jyotish'
import type { EngineLang } from './lang'
import { hasParasharaAspect } from './aspects'
import { TAJIKA_SEVEN, tajikaLink } from './tajika'
import { mookStrength, nakshatraLord, signEntry } from './prashnaMook'
import { navamshaSign } from './prashnaTheft'
import { fiveSutras, panchadha, riseOf, mobilityOf, isNocturnal, SUTRA_TONE, type Mobility, type SutraId } from './prashnaPrinciples'
import { calcArudha } from './arudhas'
import { arudhaFromNumber108 } from './prashnaArudhaEssentials'

type T = { en: string; hi: string }
const t = (en: string, hi: string): T => ({ en, hi })

export type SicknessTone = 'good' | 'mixed' | 'bad' | 'neutral'
export interface SicknessItem { id: string; text: string; tone?: SicknessTone }
export type SicknessGroupId = 'kendras' | 'seat' | 'recovery' | 'delay' | 'retro' | 'grave' | 'subtle' | 'timing' | 'cause' | 'specific' | 'trisphuta' | 'sutras'
export interface SicknessGroup { id: SicknessGroupId; title: string; items: SicknessItem[] }

export interface SicknessChart {
  ascRashi: Rashi
  /** Sidereal ascendant, 0–360. */
  ascDegree: number
  grahas: GrahaData[]
  /** Navamsha sign of each planet. */
  d9?: Partial<Record<GrahaId, Rashi>>
  /** Asked between sunrise and sunset. */
  isDay?: boolean
  /** Lunar fortnight at the query. */
  paksha?: 'shukla' | 'krishna'
  /** Sidereal longitude of Mandi (Maandi / Gulika), for the trisphuta and onset. */
  mandiLon?: number
  /** The patient's birth nakshatra (0-based) and pada (1–4), when known: enables the birth-star checks. */
  birthNakshatra?: number
  birthPada?: number
  /** Weekday the illness began (0 Sunday … 6 Saturday) and its tithi (1–30), for Varaha Mihira's danger rule. */
  onsetWeekday?: number
  onsetTithi?: number
  /** House (1–12) of the body part the querist touched while asking. */
  touchedHouse?: number
  /** The number 1–108 the querist gave, for the Arudha and the navamsha sutra. */
  arudhaNumber?: number
  /** The chart is cast for a wedding moment (specific combination No. 28). */
  weddingChart?: boolean
}

export type SeatZone = 'head' | 'trunk' | 'lower'

export interface SicknessReading {
  groups: SicknessGroup[]
  recovery: { verdict: 'likely' | 'doubtful' | 'unlikely'; for: number; against: number }
  /** Combinations the chapter lists for danger to life. Read with care; never alone. */
  grave: number
  /** Movable: the state changes soon; fixed: it stays; dual: by the rising degree. */
  lagnaState: 'change' | 'status-quo' | 'dual-change' | 'dual-status-quo'
  /** Lagna lord and 6th lord by sign: movable fast, fixed prolonged, dual in between. */
  duration: 'short' | 'medium' | 'long' | 'mixed'
  diagnosis: 'correct' | 'other' | 'doubtful'
  seat: { dreshkana: SeatZone; bySign: SeatZone; signMethod: 'mobility' | 'look' | 'rising' }
  /** Body houses pointed to by the first method, most pointers first. */
  seatHouses: number[]
  /** Onset nakshatra (0-based) by the Lagna-to-Moon count. */
  onsetNakshatra: number | null
  /** Each planet's place in the 36-dreshkana body chart, counted from the rising dreshkana. */
  bodyChart: Array<{ id: GrahaId; n: number; part: string }>
}

// ── Basic tables ──────────────────────────────────────────────

const SIGN_LORD: GrahaId[] = ['Ma', 'Ve', 'Me', 'Mo', 'Su', 'Me', 'Ve', 'Ma', 'Ju', 'Sa', 'Sa', 'Ju']
const lordOf = (r: Rashi): GrahaId => SIGN_LORD[r - 1]
const houseFrom = (from: Rashi, sign: Rashi) => ((sign - from + 12) % 12) + 1
const nth = (from: Rashi, n: number): Rashi => (((from - 1 + n - 1) % 12 + 12) % 12 + 1) as Rashi
const NINE: GrahaId[] = ['Su', 'Mo', 'Ma', 'Me', 'Ju', 'Ve', 'Sa', 'Ra', 'Ke']
const MALEFIC = new Set<GrahaId>(['Su', 'Ma', 'Sa', 'Ra', 'Ke'])
const KENDRA = [1, 4, 7, 10]
const TRIKONA = [1, 5, 9]
const DEBIL: Partial<Record<GrahaId, Rashi>> = { Su: 7, Mo: 8, Ma: 4, Me: 12, Ju: 10, Ve: 6, Sa: 1 }
const STRONG_DIG = new Set(['exalted', 'moolatrikona', 'own'])
const SLOW = new Set<GrahaId>(['Ju', 'Sa', 'Ra', 'Ke'])

const N = (g: GrahaId, lang: EngineLang) => (lang === 'hi' ? GRAHA_HI[g] ?? g : GRAHA_NAMES[g] ?? g)
const S = (r: Rashi, lang: EngineLang) => (lang === 'hi' ? RASHI_HI[r] : RASHI_NAMES[r])
const P = (x: T, lang: EngineLang) => (lang === 'hi' ? x.hi : x.en)
const NK = (i: number, lang: EngineLang) => { const k = ((i % 27) + 27) % 27; return lang === 'hi' ? NAKSHATRA_HI[k] : NAKSHATRA_NAMES[k] }
const list = (ids: GrahaId[], lang: EngineLang) => ids.map(g => N(g, lang)).join(', ')
const norm = (x: number) => ((x % 360) + 360) % 360
const nakOf = (lon: number) => Math.floor(norm(lon) / (360 / 27))

/** Body parts of each house (method 1). */
export const HOUSE_BODY: T[] = [
  t('head, brain, nerve centre', 'सिर, मस्तिष्क, तंत्रिका केंद्र'),
  t('face, throat, neck, gullet, eyes', 'चेहरा, गला, गर्दन, ग्रासनली, आँखें'),
  t('shoulders, upper chest, lungs, breath, nerves, arms', 'कंधे, ऊपरी छाती, फेफड़े, श्वास, नसें, भुजाएँ'),
  t('breasts, upper digestive tract', 'स्तन, ऊपरी पाचन तंत्र'),
  t('heart, blood, circulation, back', 'हृदय, रक्त, रक्त संचार, पीठ'),
  t('lower digestive system, intestines, bowels, waist, liver', 'निचला पाचन तंत्र, आँतें, मलाशय, कमर, यकृत'),
  t('abdominal cavity, kidneys', 'उदर गुहा, गुर्दे'),
  t('sexual organs, secretions, rectum, bladder, spine', 'जननांग, स्राव तंत्र, गुदा, मूत्राशय, रीढ़'),
  t('thighs, hips, arteries', 'जाँघें, कूल्हे, धमनियाँ'),
  t('knees, bones, joints', 'घुटने, हड्डियाँ, जोड़'),
  t('shanks, ankles, breath', 'पिंडलियाँ, टखने, श्वास'),
  t('feet, lymphatic system, eyes', 'पैर, लसीका तंत्र, आँखें'),
]

export const houseBodyLabel = (h: number, lang: EngineLang = 'en') => P(HOUSE_BODY[(((h - 1) % 12) + 12) % 12], lang)

const ZONE_T: Record<SeatZone, T> = {
  head: t('above the neck', 'गर्दन से ऊपर'),
  trunk: t('between the neck and the waist', 'गर्दन और कमर के बीच'),
  lower: t('below the waist', 'कमर से नीचे'),
}
export const seatZoneLabel = (z: SeatZone, lang: EngineLang = 'en') => P(ZONE_T[z], lang)

/**
 * The Sun's sign and its trines look down; the 12th from it and trines look up;
 * the 2nd and trines look sideways. The 3rd, 7th and 11th from the Sun are not
 * classed by the chapter: null.
 */
export type Look = 'up' | 'side' | 'down'
export function lookOf(sign: Rashi, sunSign: Rashi): Look | null {
  const d = (houseFrom(sunSign, sign) - 1) % 4
  return d === 0 ? 'down' : d === 1 ? 'side' : d === 3 ? 'up' : null
}
const LOOK_ZONE: Record<Look, SeatZone> = { up: 'head', side: 'trunk', down: 'lower' }
const MOB_ZONE: Record<Mobility, SeatZone> = { movable: 'head', fixed: 'trunk', dual: 'lower' }
const RISE_ZONE = { shirsho: 'head', ubhayo: 'trunk', prishto: 'lower' } as const

/** Diseases of each planet, in brief. */
const PLANET_DISEASE: Record<GrahaId, T> = {
  Su: t('fever, internal heat, headaches, eye, heart, bile, stomach, skin and bone troubles; falls, burns, weapons', 'ज्वर, आंतरिक ताप, सिरदर्द, नेत्र, हृदय, पित्त, पेट, त्वचा और हड्डी के रोग; गिरना, जलना, शस्त्र'),
  Mo: t('cold and cough, phlegm, diarrhoea, indigestion, anaemia, blood impurity, jaundice; mind and emotions; danger from water', 'सर्दी-खाँसी, कफ, दस्त, अपच, रक्ताल्पता, रक्त दोष, पीलिया; मन और भावनाएँ; जल से भय'),
  Ma: t('blood disorders, bilious fever, blood pressure, wounds, ulcers, tumours, injury, surgery; fire and weapons', 'रक्त विकार, पित्त ज्वर, रक्तचाप, घाव, फोड़े, गाँठें, चोट, शल्य; अग्नि और शस्त्र'),
  Me: t('speech and thinking, nerves, skin (scabies, white patches), nose and throat, typhoid, pneumonia', 'वाणी और विचार, नसें, त्वचा (खुजली, सफ़ेद दाग), नाक और गला, मोतीझरा, निमोनिया'),
  Ju: t('diabetes, phlegm, liver, fat, intestinal disorders, tumours, ear, fever, chronic illness', 'मधुमेह, कफ, यकृत, चर्बी, आँतों के रोग, गाँठें, कान, ज्वर, पुराने रोग'),
  Ve: t('eyes, urinary tract, sexual and hormonal troubles, swelling, abscess, rheumatic pain, fainting', 'नेत्र, मूत्र मार्ग, यौन और हार्मोन संबंधी कष्ट, सूजन, फोड़ा, आमवात दर्द, मूर्च्छा'),
  Sa: t('wind and phlegm, nerves, paralysis, legs and joints, blockages (arteries, urinary tract), acidity, chronic illness', 'वात और कफ, नसें, लकवा, पैर और जोड़, रुकावटें (धमनियाँ, मूत्र मार्ग), अम्लता, पुराने रोग'),
  Ra: t('poisoning, contamination, sores, burning pain, wind, sudden falls; ailments hard to cure', 'विष, संक्रमण, घाव, जलन वाला दर्द, वात, अचानक गिरना; कठिनाई से ठीक होने वाले रोग'),
  Ke: t('illness hard to diagnose, infections, viruses, epidemics, deafness; surgery', 'कठिनाई से पहचाने जाने वाले रोग, संक्रमण, विषाणु, महामारी, बहरापन; शल्य'),
} as Record<GrahaId, T>

/** Ayurvedic dosha of each planet. */
const PLANET_DOSHA: Partial<Record<GrahaId, T>> = {
  Su: t('pitta', 'पित्त'), Mo: t('kapha, some vata', 'कफ, कुछ वात'), Ma: t('pitta', 'पित्त'),
  Me: t('all three doshas', 'तीनों दोष'), Ju: t('kapha', 'कफ'), Ve: t('vata and kapha', 'वात और कफ'), Sa: t('vata, some kapha', 'वात, कुछ कफ'),
}

/** Varaha Mihira: days to cure by the nakshatra the illness began in (0-based). */
const CURE_DAYS: Array<{ naks: number[]; days: number | 'prolonged' | 'grave' }> = [
  { naks: [4, 20], days: 30 },
  { naks: [9], days: 20 },
  { naks: [12, 15, 22], days: 15 },
  { naks: [1, 13, 21, 23], days: 11 },
  { naks: [0, 2, 18], days: 9 },
  { naks: [6, 7, 11, 25, 3], days: 7 },
  { naks: [16, 26], days: 'prolonged' },
  { naks: [5, 8, 10, 14, 17, 19, 24], days: 'grave' },
]
export function cureDays(nak: number): number | 'prolonged' | 'grave' {
  return CURE_DAYS.find(r => r.naks.includes(((nak % 27) + 27) % 27))!.days
}

/** Onset nakshatra: count from the Lagna's nakshatra to the Moon's, then as many again from the Moon's. */
export function onsetNakshatra(lagnaNak: number, moonNak: number): number {
  const count = ((moonNak - lagnaNak + 27) % 27) + 1
  return (moonNak + count - 1) % 27
}

const SUTRA_BODY: Record<SutraId, { lord: GrahaId; element: T; body: T }> = {
  samanya: { lord: 'Me', element: t('earth', 'पृथ्वी'), body: t('bones, hair, skin, flesh', 'हड्डियाँ, बाल, त्वचा, मांस') },
  adhipati: { lord: 'Ve', element: t('water', 'जल'), body: t('blood, body fluids, phlegm, sweat', 'रक्त, शरीर के द्रव, कफ, पसीना') },
  navamsha: { lord: 'Ma', element: t('fire', 'अग्नि'), body: t('vigour, complexion, thirst, hunger, sleep', 'ओज, वर्ण, प्यास, भूख, नींद') },
  nakshatra: { lord: 'Sa', element: t('air', 'वायु'), body: t('trembling, paralysis, throbbing', 'कंपन, लकवा, धड़कन') },
  maha: { lord: 'Ju', element: t('ether', 'आकाश'), body: t('fears, old age, affections', 'भय, वृद्धावस्था, स्नेह') },
}
const SUTRA_NAME: Record<SutraId, T> = {
  samanya: t('Ordinary sutra', 'सामान्य सूत्र'), adhipati: t('Ownership sutra', 'अधिपति सूत्र'),
  navamsha: t('Navamsha sutra', 'नवांश सूत्र'), nakshatra: t('Nakshatra sutra', 'नक्षत्र सूत्र'), maha: t('Maha sutra', 'महासूत्र'),
}
const SUTRA_VERDICT = { jeeva: t('jeeva: good health, recovery', 'जीव: स्वास्थ्य, स्वस्थ होना'), roga: t('roga: the illness grows', 'रोग: रोग बढ़ता है'), mrityu: t('mrityu: suffering like death', 'मृत्यु: मृत्यु तुल्य कष्ट') }
const TIME_T = { past: t('past', 'भूत'), present: t('present', 'वर्तमान'), future: t('future', 'भविष्य') }

const TRISPHUTA_RESULT: T[] = [
  t('quarrels within three days, with danger', 'तीन दिन में कलह, संकट सहित'),
  t('a brahmin arrives', 'एक ब्राह्मण आता है'),
  t('fear of fire', 'अग्नि भय'),
  t('loss of belongings', 'वस्तुओं की हानि'),
  t('a wounded, sick or beaten person arrives', 'घायल, रोगी या पराजित व्यक्ति आता है'),
  t('a snake is seen soon', 'शीघ्र साँप दिखता है'),
  t('a renowned brahmin arrives', 'प्रसिद्ध ब्राह्मण आता है'),
  t('loss of livestock', 'पशुधन की हानि'),
  t('arrival or death of a relative or neighbour', 'संबंधी या पड़ोसी का आगमन या मृत्यु'),
]

/** Dreshkana zone and side of a degree in the Lagna. */
export function dreshkanaZone(deg: number): SeatZone {
  return deg < 10 ? 'head' : deg < 20 ? 'trunk' : 'lower'
}

/** The 36-dreshkana body chart: three parts per house, the 2nd–6th on the right, the 8th–12th mirrored on the left. */
const BODY36: T[][] = [
  [t('head', 'सिर'), t('neck', 'गर्दन'), t('pelvis', 'श्रोणि')],
  [t('eye', 'आँख'), t('shoulder', 'कंधा'), t('genitals', 'जननांग')],
  [t('ear', 'कान'), t('arm', 'भुजा'), t('testicle or ovary', 'अंडकोष या अंडाशय')],
  [t('nostril', 'नथुना'), t('side of the body', 'शरीर का पार्श्व'), t('thigh', 'जाँघ')],
  [t('cheek', 'गाल'), t('heart', 'हृदय'), t('knee', 'घुटना')],
  [t('jaw', 'जबड़ा'), t('stomach', 'पेट'), t('ankle', 'टखना')],
  [t('mouth', 'मुँह'), t('navel', 'नाभि'), t('feet', 'पैर')],
]
/** Body part of dreshkana n (1–36) counted from the rising one, with its side. */
export function bodyPart36(n: number, lang: EngineLang = 'en'): string {
  const k = ((n - 1) % 36 + 36) % 36
  const h = Math.floor(k / 3) + 1, d = k % 3
  const part = P(BODY36[(h <= 7 ? h : 14 - h) - 1][d], lang)
  if (h >= 2 && h <= 6) return lang === 'hi' ? `दायाँ ${part}` : `right ${part}`
  if (h >= 8) return lang === 'hi' ? `बायाँ ${part}` : `left ${part}`
  return part
}
/** Dreshkana number (1–36) of a longitude, counted from the rising dreshkana. */
export const dreshkanaNumber = (lon: number, ascLon: number) => ((Math.floor(norm(lon) / 10) - Math.floor(norm(ascLon) / 10) + 36) % 36) + 1
const d3Sign = (k: number): Rashi => nth((Math.floor(k / 3) + 1) as Rashi, (k % 3) * 4 + 1)
const d12Sign = (k: number): Rashi => nth((Math.floor(k / 12) + 1) as Rashi, (k % 12) + 1)

// ── Reading ───────────────────────────────────────────────────

export function readSickness(c: SicknessChart, lang: EngineLang = 'en'): SicknessReading {
  const hi = lang === 'hi'
  const L = (en: string, h: string) => (hi ? h : en)
  const asc = c.ascRashi
  const ascLon = norm(c.ascDegree)
  const ascDeg = ascLon % 30
  const navLagna = navamshaSign(ascLon)
  const G = new Map(c.grahas.filter(g => NINE.includes(g.id)).map(g => [g.id, g]))
  const nine = NINE.map(id => G.get(id)).filter((g): g is GrahaData => !!g)
  const seven = nine.filter(g => TAJIKA_SEVEN.includes(g.id))
  const house = (g: GrahaData) => houseFrom(asc, g.rashi)
  const su = G.get('Su'), mo = G.get('Mo'), ma = G.get('Ma'), me = G.get('Me'), ju = G.get('Ju'), ve = G.get('Ve'), sa = G.get('Sa'), ra = G.get('Ra'), ke = G.get('Ke')
  const elong = su && mo ? Math.min(Math.abs(mo.lonSidereal - su.lonSidereal), 360 - Math.abs(mo.lonSidereal - su.lonSidereal)) : 180
  /** The Sun as lord of the 5th or 9th (Aries, Sagittarius Lagna) is read as a trikona lord, as the author does. */
  const sunTrikona = [5, 9].includes(houseFrom(asc, 5))
  /** Natural malefics, Mercury joined by a malefic, and the Moon near amavasya (within 12° of the Sun, the chapter's new-moon query). */
  const isMal = (x: GrahaData): boolean => (MALEFIC.has(x.id) && !(x.id === 'Su' && sunTrikona)) || (x.id === 'Me' && nine.some(y => y.rashi === x.rashi && MALEFIC.has(y.id))) || (x.id === 'Mo' && elong < 12)
  const isBen = (x: GrahaData) => !isMal(x)
  const lordH = (h: number) => lordOf(nth(asc, h))
  const gl = (h: number) => G.get(lordH(h))
  const strength = (g: GrahaData) => mookStrength(g, asc, c.d9?.[g.id])
  const aspects = (g: GrahaData, sign: Rashi) => hasParasharaAspect(g.rashi, g.id, sign)
  const onSign = (sign: Rashi, except?: GrahaId) => nine.filter(x => x.id !== except && (x.rashi === sign || aspects(x, sign)))
  const aspectOn = (sign: Rashi, except?: GrahaId) => nine.filter(x => x.id !== except && x.rashi !== sign && aspects(x, sign))
  const pac = (a: GrahaData, b: GrahaData) => a.id !== b.id && (a.rashi === b.rashi || aspects(a, b.rashi) || aspects(b, a.rashi))
  const link = (a?: GrahaData, b?: GrahaData) => (a && b && a.id !== b.id && TAJIKA_SEVEN.includes(a.id) && TAJIKA_SEVEN.includes(b.id) ? tajikaLink(a, b) : null)
  const ith = (a?: GrahaData, b?: GrahaData) => link(a, b)?.type === 'ithasala'
  const ish = (a?: GrahaData, b?: GrahaData) => link(a, b)?.type === 'ishrafa'
  /** The planet's closest Tajika contact (ithsala or ishraf), by the gap in degrees. */
  const closest = (a?: GrahaData) => {
    if (!a) return undefined
    return seven.map(x => ({ x, l: link(a, x) })).filter(o => o.l && o.l.type !== 'none').sort((p, q) => p.l!.gap - q.l!.gap)[0]?.x
  }
  const malOn = (g: GrahaData) => onSign(g.rashi, g.id).filter(isMal)
  const benOn = (g: GrahaData) => onSign(g.rashi, g.id).filter(isBen)
  /** Debilitated, combust, joined by a malefic, or under two or more malefic influences. */
  const afflicted = (g: GrahaData) => DEBIL[g.id] === g.rashi || g.isCombust || nine.some(x => x.id !== g.id && x.rashi === g.rashi && isMal(x)) || malOn(g).length >= 2
  const inH = (h: number) => nine.filter(g => house(g) === h)
  const signH = (h: number) => nth(asc, h)
  const malOnH = (h: number) => onSign(signH(h)).filter(isMal)
  const benOnH = (h: number) => onSign(signH(h)).filter(isBen)
  const hN = (h: number) => L(`house ${h}`, `भाव ${h}`)
  const hL = (g?: GrahaData) => (g ? house(g) : 0)
  const groups: SicknessGroup[] = []
  const group = (id: SicknessGroupId, title: T) => { const g: SicknessGroup = { id, title: P(title, lang), items: [] }; groups.push(g); return g.items }

  const lagNak = nakOf(ascLon)
  const given = c.arudhaNumber != null ? arudhaFromNumber108(c.arudhaNumber) : null
  const dayKnown = c.onsetWeekday != null && c.onsetTithi != null
  const malDay = c.onsetWeekday != null && [0, 2, 6].includes(((c.onsetWeekday % 7) + 7) % 7)
  const malTithi = c.onsetTithi != null && [4, 6, 8, 9, 12, 14].includes(((c.onsetTithi - 1) % 15 + 15) % 15 + 1)
  const onset = mo ? onsetNakshatra(lagNak, nakOf(mo.lonSidereal)) : null
  // Birth star: the start of the birth pada stands for the birth Moon.
  const bNak = c.birthNakshatra != null ? ((c.birthNakshatra % 27) + 27) % 27 : null
  const birthLon = bNak != null ? bNak * (40 / 3) + (((c.birthPada ?? 1) - 1) % 4) * (10 / 3) + 0.01 : null
  const natalMoon = birthLon != null ? ((Math.floor(birthLon / 30) + 1) as Rashi) : null
  /** Tara from the birth star: 3 vipat, 5 pratyari, 7 vadha are the bad ones. */
  const tara = (n: number) => (bNak == null ? 0 : (((n - bNak + 27) % 27) % 9) + 1)
  const badTara = (n: number) => [3, 5, 7].includes(tara(n))
  const TARA_T: Record<number, T> = { 3: t('vipat', 'विपत्'), 5: t('pratyari', 'प्रत्यरि'), 7: t('vadha', 'वध') }
  const ll = gl(1), l4 = gl(4), l7 = gl(7), l10 = gl(10), l12 = gl(12)
  // Aries, Taurus, Libra, Scorpio: the Lagna lord is also the 6th or 8th lord; the chapter judges that role through the other trik lords, so it is not read twice.
  const l6 = gl(6)?.id === ll?.id ? undefined : gl(6), l8 = gl(8)?.id === ll?.id ? undefined : gl(8)
  let pro = 0, con = 0, grave = 0
  const tally = (tone: SicknessTone, w = 1) => { if (tone === 'good') pro += w; else if (tone === 'bad') con += w }

  // ── 1. The four kendras ──
  const k = group('kendras', t('Doctor, treatment, disease, patient', 'चिकित्सक, उपचार, रोग, रोगी'))
  const kp = (id: string, tone: SicknessTone, en: string, h: string, w = 1) => { k.push({ id, tone, text: L(en, h) }); tally(tone, w) }
  const mal1 = inH(1).filter(isMal), ben1 = inH(1).filter(isBen)
  if (mal1.length) {
    if (c.isDay === false) kp('night-malefic-1', 'good', `Malefic in the Lagna (${list(mal1.map(g => g.id), lang)}) at a night query: by the rule, it saves the patient.`, `रात्रि प्रश्न में लग्न में पाप ग्रह (${list(mal1.map(g => g.id), lang)}): नियमानुसार रोगी बचता है।`)
    else kp('malefic-1', 'bad', `Malefic in the Lagna (${list(mal1.map(g => g.id), lang)}): the doctor errs in diagnosis or judgement; this doctor may not cure it.`, `लग्न में पाप ग्रह (${list(mal1.map(g => g.id), lang)}): चिकित्सक के निदान या निर्णय में भूल; यह चिकित्सक शायद ठीक न कर सके।`)
  }
  if (ben1.length && !malOnH(1).length) kp('diagnosis-right', 'good', `Benefic in the Lagna (${list(ben1.map(g => g.id), lang)}) with no malefic on it: the diagnosis is right.`, `लग्न में शुभ ग्रह (${list(ben1.map(g => g.id), lang)}), उस पर पाप प्रभाव नहीं: निदान सही है।`)
  const ben4 = inH(4).filter(isBen), mal4 = inH(4).filter(isMal), mal4On = malOnH(4)
  if (ben4.length) kp('ben-4', 'good', `Benefic in the 4th (${list(ben4.map(g => g.id), lang)}): the right medicine.`, `चौथे में शुभ ग्रह (${list(ben4.map(g => g.id), lang)}): सही औषधि।`)
  if (mal4.length && aspectOn(signH(4)).some(x => isMal(x) && !mal4.includes(x))) kp('fake-medicine', 'bad', 'Malefic in the 4th aspected by another malefic: a double affliction, spurious or fake medicine.', 'चौथे में पाप ग्रह पर दूसरे पाप ग्रह की दृष्टि: दोहरी पीड़ा, नकली या घटिया औषधि।')
  else if (mal4On.length) kp('wrong-medicine', 'bad', `The 4th afflicted (${list(mal4On.map(g => g.id), lang)}): wrong medicine may be given.`, `चौथा भाव पीड़ित (${list(mal4On.map(g => g.id), lang)}): गलत औषधि दी जा सकती है।`)
  const mal7 = inH(7).filter(isMal), mal7On = malOnH(7)
  if (mal4.length && mal7.length) kp('complications', 'bad', 'Malefics in both the 4th and 7th: complications arise.', 'चौथे और सातवें दोनों में पाप ग्रह: जटिलताएँ उठती हैं।')
  if (mal7On.length) kp('complicated', 'bad', `The 7th afflicted (${list(mal7On.map(g => g.id), lang)}): a complicated disease.`, `सातवाँ भाव पीड़ित (${list(mal7On.map(g => g.id), lang)}): जटिल रोग।`)
  const mal10On = malOnH(10)
  if (mal10On.length) kp('patient-fault', 'bad', `The 10th afflicted (${list(mal10On.map(g => g.id), lang)}): the patient's own conduct makes it worse.`, `दसवाँ भाव पीड़ित (${list(mal10On.map(g => g.id), lang)}): रोगी के अपने आचरण से रोग बढ़ता है।`)
  if (l10 && DEBIL[l10.id] === l10.rashi) kp('l10-debil', 'bad', `10th lord ${N(l10.id, lang)} debilitated: the patient's will to get well is weak.`, `दशमेश ${N(l10.id, lang)} नीच: रोगी की ठीक होने की इच्छा कमज़ोर।`)
  if (![1, 4, 7, 10].some(h => malOnH(h).length)) kp('kendras-clear', 'good', 'No malefic on the Lagna, 4th, 7th or 10th: good for a cure.', 'लग्न, चौथे, सातवें, दसवें पर कोई पाप प्रभाव नहीं: रोग मुक्ति के लिए शुभ।', 2)
  const friendly = (a?: GrahaData, b?: GrahaData) => {
    if (!a || !b || a.id === b.id) return 'same' as const
    const ab = panchadha(a.id, b.id, a.rashi, b.rashi), ba = panchadha(b.id, a.id, b.rashi, a.rashi)
    return ab === 'enemy' || ba === 'enemy' ? 'enemy' as const : ab === 'friend' && ba === 'friend' ? 'friend' as const : 'neutral' as const
  }
  if (ll && l10 && ll.id !== l10.id) {
    if (ith(ll, l10) || friendly(ll, l10) === 'friend') kp('ll-l10', 'good', `Lagna lord and 10th lord ${ith(ll, l10) ? 'in ithsala' : 'friends'}: the treatment suits the disease.`, `लग्नेश और दशमेश ${ith(ll, l10) ? 'में इत्थशाल' : 'मित्र'}: उपचार रोग के अनुकूल।`, ith(ll, l10) ? 2 : 1)
    else if (ish(ll, l10)) kp('ll-l10-ishraf', 'bad', 'Lagna lord and 10th lord in ishraf: the disease grows (the author marks this for testing).', 'लग्नेश और दशमेश में ईशराफ: रोग बढ़ता है (लेखक इसे परीक्षण योग्य मानते हैं)।')
    else if (friendly(ll, l10) === 'enemy') kp('ll-l10-enemy', 'bad', 'Lagna lord and 10th lord at enmity: the disease aggravates.', 'लग्नेश और दशमेश में शत्रुता: रोग बढ़ता है।')
  }
  if (l4 && l7 && l4.id !== l7.id) {
    if (ith(l4, l7) || friendly(l4, l7) === 'friend') kp('l4-l7', 'good', `4th lord and 7th lord ${ith(l4, l7) ? 'in ithsala' : 'friends'}: an early cure.`, `चतुर्थेश और सप्तमेश ${ith(l4, l7) ? 'में इत्थशाल' : 'मित्र'}: शीघ्र रोग मुक्ति।`)
    else if (friendly(l4, l7) === 'enemy') kp('l4-l7-enemy', 'bad', '4th lord and 7th lord at enmity: the disease aggravates.', 'चतुर्थेश और सप्तमेश में शत्रुता: रोग बढ़ता है।')
  }
  if (l10 && l7 && l10.id !== l7.id && (pac(l10, l7) || ith(l10, l7) || Math.abs(l10.degree - l7.degree) <= 1))
    kp('l10-l7', 'bad', `10th lord ${N(l10.id, lang)} (patient) tied to 7th lord ${N(l7.id, lang)} (disease): hard to cure.`, `दशमेश ${N(l10.id, lang)} (रोगी) सप्तमेश ${N(l7.id, lang)} (रोग) से जुड़ा: रोग कठिनाई से जाता है।`)

  // ── 2. Seat of the disease ──
  const se = group('seat', t('Seat of the disease', 'रोग का स्थान'))
  // Method 1: pointers to houses.
  const pts = new Map<number, string[]>()
  const point = (h: number, why: string) => pts.set(h, [...(pts.get(h) ?? []), why])
  for (let h = 1; h <= 12; h++) {
    const lord = gl(h)
    if (malOnH(h).length && lord && malOn(lord).length) point(h, L('house and lord afflicted', 'भाव और स्वामी पीड़ित'))
    else if (inH(h).some(isMal) && h !== 1) point(h, L('malefic in it', 'उसमें पाप ग्रह'))
  }
  if (ll && afflicted(ll)) point(house(ll), L('afflicted Lagna lord', 'पीड़ित लग्नेश'))
  if (mo && afflicted(mo)) point(house(mo), L('afflicted Moon', 'पीड़ित चंद्र'))
  if (l6 && malOn(l6).length) point(house(l6), L('6th lord under malefics', 'पाप प्रभाव में षष्ठेश'))
  if (c.touchedHouse && c.touchedHouse >= 1 && c.touchedHouse <= 12) point(c.touchedHouse, L('part touched while asking', 'प्रश्न करते समय छुआ अंग'))
  if (given) point(houseFrom(asc, given.sign), L(`the Arudha ${S(given.sign, lang)}`, `आरूढ़ ${S(given.sign, lang)}`))
  const seatHouses = [...pts.entries()].sort((a, b) => b[1].length - a[1].length || a[0] - b[0]).map(([h]) => h)
  for (const h of seatHouses.slice(0, 4)) se.push({ id: `house-${h}`, tone: 'neutral', text: L(`${hN(h)}: ${P(HOUSE_BODY[h - 1], lang)} (${pts.get(h)!.join('; ')}).`, `${hN(h)}: ${P(HOUSE_BODY[h - 1], lang)} (${pts.get(h)!.join('; ')})।`) })
  // Method 2: rising sign.
  const sunWeak = !!su && su.rashi === 7 && su.degree < 10 / 3
  const same = mobilityOf(asc) === mobilityOf(navLagna)
  const look = su ? lookOf(asc, su.rashi) : null
  const signMethod: SicknessReading['seat']['signMethod'] = sunWeak ? 'rising' : same || !look ? 'mobility' : 'look'
  const bySign: SeatZone = signMethod === 'rising' ? RISE_ZONE[riseOf(asc)] : signMethod === 'mobility' ? MOB_ZONE[mobilityOf(asc)] : LOOK_ZONE[look!]
  const why = signMethod === 'rising' ? L('the Sun is weak (Libra, first navamsha), so read the rising type', 'सूर्य निर्बल (तुला, प्रथम नवांश), इसलिए उदय प्रकार देखें')
    : signMethod === 'mobility' ? L(`Lagna and its navamsha ${S(navLagna, lang)} share their nature, so read movable, fixed or dual`, `लग्न और उसका नवांश ${S(navLagna, lang)} एक स्वभाव के, इसलिए चर, स्थिर या द्विस्वभाव देखें`)
    : L(`Lagna and navamsha ${S(navLagna, lang)} differ, so read the Lagna's look from the Sun`, `लग्न और नवांश ${S(navLagna, lang)} भिन्न, इसलिए सूर्य से लग्न की दृष्टि दिशा देखें`)
  se.push({ id: 'by-sign', tone: 'neutral', text: L(`By the rising sign: ${P(ZONE_T[bySign], lang)} (${why}).`, `लग्न राशि से: ${P(ZONE_T[bySign], lang)} (${why})।`) })
  // Method 3: dreshkana, with the side.
  const dz = dreshkanaZone(ascDeg)
  se.push({ id: 'dreshkana', tone: 'neutral', text: L(`Lagna at ${ascDeg.toFixed(1)}° is in dreshkana ${Math.floor(ascDeg / 10) + 1}: ${P(ZONE_T[dz], lang)}. Degrees already risen (0–${ascDeg.toFixed(0)}°) are the left side; the rest are the right.`, `लग्न ${ascDeg.toFixed(1)}° पर द्रेष्काण ${Math.floor(ascDeg / 10) + 1} में: ${P(ZONE_T[dz], lang)}। उदित अंश (0–${ascDeg.toFixed(0)}°) बायाँ पक्ष; शेष दायाँ।`) })
  const sideOf = (g: GrahaData): 'left' | 'right' | null => {
    const h = house(g)
    if (h === 1) return g.degree < ascDeg ? 'left' : 'right'
    if (h === 7) return g.degree < ascDeg ? 'right' : 'left'
    return null
  }
  const sideT = { left: t('left side', 'बायाँ पक्ष'), right: t('right side', 'दायाँ पक्ष') }
  const bodyChart = nine.map(g => { const n = dreshkanaNumber(g.lonSidereal, ascLon); return { id: g.id, n, part: bodyPart36(n, lang) } })
  const role = (g: GrahaData) => [house(g) === 6 && L('in the 6th', 'छठे में'), g.id === gl(6)?.id && L('6th lord', 'षष्ठेश'), house(g) === 8 && L('in the 8th', 'आठवें में'), g.id === gl(8)?.id && L('8th lord', 'अष्टमेश')].filter(Boolean).join(', ')
  for (const g of nine.filter(x => role(x))) {
    const b = bodyChart.find(x => x.id === g.id)!
    se.push({ id: `d36-${g.id}`, tone: 'neutral', text: L(`${N(g.id, lang)} (${role(g)}) in dreshkana ${b.n} from the rising one: ${b.part}.`, `${N(g.id, lang)} (${role(g)}) उदित द्रेष्काण से ${b.n}वें द्रेष्काण में: ${b.part}।`) })
  }
  if (l6 && malOn(l6).length && sideOf(l6)) se.push({ id: 'side-l6', tone: 'neutral', text: L(`Afflicted 6th lord ${N(l6.id, lang)} in ${hN(house(l6))} at ${l6.degree.toFixed(1)}°: the ${P(sideT[sideOf(l6)!], lang)}.`, `पीड़ित षष्ठेश ${N(l6.id, lang)} ${hN(house(l6))} में ${l6.degree.toFixed(1)}° पर: ${P(sideT[sideOf(l6)!], lang)}।`) })

  // ── 3. Early recovery ──
  const r = group('recovery', t('Early recovery', 'शीघ्र स्वस्थ होना'))
  const rp = (id: string, en: string, h: string, w = 1) => { r.push({ id, tone: 'good', text: L(en, h) }); pro += w }
  const benKT = nine.filter(g => isBen(g) && (KENDRA.includes(house(g)) || TRIKONA.includes(house(g))))
  const benAsp1 = aspectOn(asc).filter(isBen)
  const hem1 = inH(2).some(isBen) && inH(12).some(isBen) && !inH(2).some(isMal) && !inH(12).some(isMal)
  if (benKT.length) rp('ben-kt', `Benefics in kendras or trikonas (${list(benKT.map(g => g.id), lang)}).`, `केंद्र या त्रिकोण में शुभ ग्रह (${list(benKT.map(g => g.id), lang)})।`, Math.min(benKT.length, 3))
  if (benAsp1.length) rp('ben-asp-1', `Benefics aspect the Lagna (${list(benAsp1.map(g => g.id), lang)}).`, `लग्न पर शुभ दृष्टि (${list(benAsp1.map(g => g.id), lang)})।`)
  if (hem1) rp('shubha-kartari-1', 'Benefics on both sides of the Lagna (shubha kartari).', 'लग्न के दोनों ओर शुभ ग्रह (शुभ कर्तरी)।')
  const strong1 = inH(1).filter(g => isBen(g) && strength(g) >= 1)
  if (strong1.length) rp('strong-ben-1', `Strong benefic in the Lagna (${list(strong1.map(g => g.id), lang)}).`, `लग्न में बली शुभ ग्रह (${list(strong1.map(g => g.id), lang)})।`, 2)
  if (ll && strength(ll) >= 1 && benOn(ll).length && benOnH(1).length) rp('lagna-ll-strong', 'Lagna and Lagna lord strong and under benefic aspect: a fast cure.', 'लग्न और लग्नेश बली और शुभ प्रभाव में: शीघ्र रोग मुक्ति।')
  const ben36 = nine.filter(g => isBen(g) && [3, 6, 9, 11].includes(house(g)))
  if (ben36.length) rp('ben-3-6-9-11', `Benefics in 3, 6, 9 or 11 (${list(ben36.map(g => g.id), lang)}).`, `3, 6, 9 या 11 में शुभ ग्रह (${list(ben36.map(g => g.id), lang)})।`)
  if (mo && [3, 6, 10, 11].includes(house(mo)) && benOn(mo).length) rp('moon-upachaya', `Moon in ${hN(house(mo))} (upachaya) under benefic influence.`, `चंद्र ${hN(house(mo))} (उपचय) में शुभ प्रभाव में।`)
  if (ll && KENDRA.includes(house(ll)) && STRONG_DIG.has(ll.dignity)) rp('ll-kendra-strong', `Lagna lord ${N(ll.id, lang)} strong (own, exalted or moolatrikona) in a kendra: a fast recovery, nothing untoward.`, `लग्नेश ${N(ll.id, lang)} बली (स्वराशि, उच्च या मूलत्रिकोण) केंद्र में: शीघ्र स्वस्थ, कोई अनहोनी नहीं।`, 2)
  const ben68 = nine.filter(g => isBen(g) && [6, 8].includes(house(g)))
  if (ben68.length) rp('ben-6-8', `Benefics in the 6th or 8th (${list(ben68.map(g => g.id), lang)}): a speedy recovery.`, `छठे या आठवें में शुभ ग्रह (${list(ben68.map(g => g.id), lang)}): शीघ्र स्वस्थ।`)
  if (ll && mo && ll.id !== 'Mo' && ith(ll, mo) && KENDRA.includes(house(mo)) && benOn(mo).length) rp('ll-moon-kendra', 'Lagna lord in ithsala with the Moon, and the Moon in a kendra under benefics.', 'लग्नेश का चंद्र से इत्थशाल, और चंद्र शुभ प्रभाव में केंद्र में।')
  if (ll && mo && KENDRA.includes(house(ll)) && KENDRA.includes(house(mo)) && benOn(ll).length && benOn(mo).length && !(l7?.isRetro) && !(l7 && [su, l8].some(x => x && x.id !== l7.id && pac(x, l7))))
    rp('ll-moon-kendras', 'Lagna lord and Moon in kendras under benefics, with the 7th lord direct and free of the Sun and 8th lord.', 'लग्नेश और चंद्र केंद्र में शुभ प्रभाव में, सप्तमेश मार्गी और सूर्य व अष्टमेश से मुक्त।')
  if (ll && l8 && ll.id !== l8.id && strength(ll) > strength(l8)) rp('ll-gt-l8', 'Lagna lord stronger than the 8th lord.', 'लग्नेश अष्टमेश से बली।')
  if (ll && TRIKONA.includes(house(ll)) && house(ll) !== 1 && benOnH(9).length) rp('ll-trikona-9', 'Lagna lord in a trikona, the 9th under benefic aspect.', 'लग्नेश त्रिकोण में, नवम पर शुभ प्रभाव।')
  if (mo) {
    if (STRONG_DIG.has(mo.dignity) && seven.some(x => x.id !== 'Mo' && isBen(x) && ith(mo, x))) rp('moon-strong-ith', 'Strong Moon (own or exalted) in ithsala with a benefic.', 'बली चंद्र (स्वराशि या उच्च) का शुभ ग्रह से इत्थशाल।')
    if (mobilityOf(mo.rashi) !== 'fixed' && benOnH(1).length && ll && benOn(ll).length) rp('moon-mobile', 'Moon in a movable or dual sign, Lagna and Lagna lord under benefic aspect.', 'चंद्र चर या द्विस्वभाव राशि में, लग्न और लग्नेश शुभ प्रभाव में।')
    if (mo.rashi === 4 && [4, 10].includes(house(mo))) rp('moon-own-4-10', `Moon in its own sign in ${hN(house(mo))}.`, `चंद्र स्वराशि में ${hN(house(mo))} में।`)
    if (benOn(mo).length && ll && seven.some(x => x.id !== ll.id && isBen(x) && ith(ll, x))) rp('moon-ben-ll-ith', 'Moon under benefics and the Lagna lord in ithsala with a benefic.', 'चंद्र शुभ प्रभाव में और लग्नेश का शुभ ग्रह से इत्थशाल।')
    if (STRONG_DIG.has(mo.dignity) && benOn(mo).length && nine.some(x => isBen(x) && houseFrom(mo.rashi, x.rashi) === 2) && nine.some(x => isBen(x) && houseFrom(mo.rashi, x.rashi) === 12)) rp('moon-shubha-kartari', 'Strong Moon with benefics, hemmed in by benefics (shubha kartari).', 'बली चंद्र शुभ ग्रहों के साथ, शुभ कर्तरी में।', 2)
    if ([6, 8].includes(house(mo)) && c.isDay != null && c.paksha && ((c.paksha === 'shukla') !== c.isDay)) rp('moon-68-saved', `Moon in the ${house(mo)}th, but asked in the ${c.paksha === 'shukla' ? 'bright fortnight at night' : 'dark fortnight by day'}: the patient is protected.`, `चंद्र ${house(mo)}वें में, पर ${c.paksha === 'shukla' ? 'शुक्ल पक्ष में रात्रि' : 'कृष्ण पक्ष में दिन'} का प्रश्न: रोगी की रक्षा होती है।`)
  }
  const lum147 = [su, mo].filter((g): g is GrahaData => !!g && [1, 4, 7].includes(house(g)) && aspectOn(g.rashi).some(isBen))
  if (lum147.length) rp('lum-147', `${list(lum147.map(g => g.id), lang)} in the 1st, 4th or 7th under a benefic aspect.`, `${list(lum147.map(g => g.id), lang)} 1, 4 या 7 में शुभ दृष्टि सहित।`)

  // ── 4. Delayed or no recovery ──
  const d = group('delay', t('Delayed or no recovery', 'विलंब से या स्वस्थ न होना'))
  const dp = (id: string, en: string, h: string, w = 1) => { d.push({ id, tone: 'bad', text: L(en, h) }); con += w }
  const malK = nine.filter(g => isMal(g) && KENDRA.includes(house(g)))
  if (malK.length) dp('mal-kendra', `Malefics in kendras (${list(malK.map(g => g.id), lang)})${malK.some(g => g.isRetro && !['Ra', 'Ke'].includes(g.id)) ? ', one of them retrograde, which is worse' : ''}.`, `केंद्र में पाप ग्रह (${list(malK.map(g => g.id), lang)})${malK.some(g => g.isRetro && !['Ra', 'Ke'].includes(g.id)) ? ', उनमें एक वक्री, जो और बुरा' : ''}।`)
  const malApok = nine.filter(g => isMal(g) && [3, 6, 9, 12].includes(house(g)))
  if (malApok.length) d.push({ id: 'hereditary', tone: 'mixed', text: L(`Malefics in apoklima houses (${list(malApok.map(g => g.id), lang)}): the trouble may be hereditary.`, `आपोक्लिम भावों में पाप ग्रह (${list(malApok.map(g => g.id), lang)}): रोग वंशानुगत हो सकता है।`) })
  if (l6 && ((l8 && l6.id !== l8.id && (pac(l6, l8) || ith(l6, l8))) || (l12 && l6.id !== l12.id && (pac(l6, l12) || ith(l6, l12))))) dp('l6-l8-l12', '6th lord linked with the 8th or 12th lord: severe complications, recovery remote.', 'षष्ठेश का अष्टमेश या द्वादशेश से संबंध: गंभीर जटिलताएँ, स्वस्थ होना दूर।', 2)
  if (ll && l6 && ll.id !== l6.id && (pac(ll, l6) || closest(ll)?.id === l6.id)) dp('ll-l6', `Lagna lord and 6th lord linked ${pac(ll, l6) ? 'by position or aspect' : 'by the Lagna lord\'s closest Tajika contact'}: no recovery by this rule.`, `लग्नेश और षष्ठेश ${pac(ll, l6) ? 'स्थिति या दृष्टि से' : 'लग्नेश के निकटतम ताजिक संबंध से'} जुड़े: इस नियम से स्वस्थ होना कठिन।`, 2)
  const mal68 = [...new Set([...malOnH(6), ...malOnH(8)])]
  if (mal68.length) dp('mal-6-8', `Malefics occupy or aspect the 6th or 8th (${list(mal68.map(g => g.id), lang)}).`, `छठे या आठवें में या उन पर पाप ग्रह (${list(mal68.map(g => g.id), lang)})।`)
  if (ll && (house(ll) === 8 || (l8 && ll.id !== l8.id && (pac(ll, l8) || ith(ll, l8))))) dp('ll-8', 'Lagna lord tied to the 8th house or its lord: no recovery shown.', 'लग्नेश आठवें भाव या अष्टमेश से जुड़ा: स्वस्थ होना नहीं दिखता।', 2)
  const mal8912 = nine.filter(g => isMal(g) && [8, 9, 12].includes(house(g)))
  if (mal8912.length) dp('mal-8-9-12', `Malefics in 8, 9 or 12 (${list(mal8912.map(g => g.id), lang)}).`, `8, 9 या 12 में पाप ग्रह (${list(mal8912.map(g => g.id), lang)})।`)
  const mv1 = [mo, ve].filter((g): g is GrahaData => !!g && house(g) === 1)
  if (mv1.length) dp('mo-ve-1', `${list(mv1.map(g => g.id), lang)} in the Lagna.`, `${list(mv1.map(g => g.id), lang)} लग्न में।`)
  if (ll && ma && ll.id !== 'Ma' && ll.rashi === ma.rashi) dp('ll-mars', 'Lagna lord with Mars.', 'लग्नेश मंगल के साथ।')
  if (ll && house(ll) === 12) dp('ll-12', 'Lagna lord in the 12th.', 'लग्नेश बारहवें में।')
  if (ll && l8 && [6, 8, 12].includes(house(ll)) && KENDRA.includes(house(l8))) dp('ll-dusthana-l8-kendra', 'Lagna lord in 6, 8 or 12 with the 8th lord in a kendra.', 'लग्नेश 6, 8 या 12 में और अष्टमेश केंद्र में।')
  const weakOnes = [ll, mo].filter((g): g is GrahaData => !!g && (strength(g) < 0 || afflicted(g)))
  if (weakOnes.length) dp('weak-ll-moon', `${list([...new Set(weakOnes.map(g => g.id))], lang)} weak or afflicted: delay, by the general rule.`, `${list([...new Set(weakOnes.map(g => g.id))], lang)} निर्बल या पीड़ित: सामान्य नियम से विलंब।`)
  if (ma && [1, 12].includes(house(ma))) d.push({ id: 'mars-1-12', tone: 'mixed', text: L(`Mars in ${hN(house(ma))}: any recovery comes only after much suffering.`, `मंगल ${hN(house(ma))} में: स्वस्थ होना भी बहुत कष्ट के बाद।`) })
  if ((ll && house(ll) === 6) || (l6 && house(l6) === 1)) dp('ll-6', `${ll && house(ll) === 6 ? 'Lagna lord in the 6th' : '6th lord in the Lagna'}: the illness is drawn out, with much suffering.`, `${ll && house(ll) === 6 ? 'लग्नेश छठे में' : 'षष्ठेश लग्न में'}: रोग लंबा, बहुत कष्ट सहित।`)
  if (mo && [4, 8].includes(house(mo)) && nine.some(x => isMal(x) && houseFrom(mo.rashi, x.rashi) === 2) && nine.some(x => isMal(x) && houseFrom(mo.rashi, x.rashi) === 12))
    dp('moon-paap-kartari', `Moon in the ${house(mo)}th hemmed by malefics (paap kartari): the disease worsens${house(mo) === 8 ? ', and survival is at risk' : ''}.`, `चंद्र ${house(mo)}वें में पाप कर्तरी में: रोग बढ़ता है${house(mo) === 8 ? ', और जीवन संकट में' : ''}।`, 2)
  if (ra && house(ra) === 1) dp('rahu-1', 'Rahu in the Lagna: the disease does not yield.', 'राहु लग्न में: रोग नहीं जाता।', 2)
  if (ke && ([6, 8].includes(house(ke)) || [l6, l8].some(x => x && x.rashi === ke.rashi))) d.push({ id: 'ketu-diagnosis', tone: 'mixed', text: L('Ketu in the 6th or 8th, or with the 6th or 8th lord: the diagnosis is difficult.', 'केतु छठे या आठवें में, या षष्ठेश या अष्टमेश के साथ: निदान कठिन।') })
  const nodeTouch = [ra, ke].filter((x): x is GrahaData => !!x).some(x => house(x) === 1 || house(x) === 6 || [ll, mo, l6].some(y => y && y.rashi === x.rashi))
  if (nodeTouch) d.push({ id: 'nodes-alt', tone: 'neutral', text: L('Rahu or Ketu with the Lagna, its lord, the Moon, or the 6th or its lord: the patient may turn to other systems (ayurveda, homeopathy).', 'राहु या केतु लग्न, लग्नेश, चंद्र, या छठे या षष्ठेश के साथ: रोगी अन्य पद्धति (आयुर्वेद, होम्योपैथी) अपना सकता है।') })
  if (l6 && l8 && l6.id !== l8.id && lordOf(l6.rashi) === l8.id && lordOf(l8.rashi) === l6.id) d.push({ id: 'l6-l8-exchange', tone: 'mixed', text: L('6th and 8th lords exchange signs: held to give quick relief, but the author found a long illness without recovery. Needs testing.', 'षष्ठेश और अष्टमेश में राशि परिवर्तन: शीघ्र राहत माना जाता है, पर लेखक ने लंबा रोग बिना स्वस्थ हुए पाया। परीक्षण योग्य।') })
  if (ll && [gl(6)?.id, gl(8)?.id].includes(ll.id)) d.push({ id: 'll-trik', tone: 'neutral', text: L(`The Lagna lord is also the ${ll.id === gl(6)?.id ? '6th' : '8th'} lord: its 6th/8th rules are skipped here; judge that role through the other two trik lords.`, `लग्नेश ही ${ll.id === gl(6)?.id ? 'षष्ठेश' : 'अष्टमेश'} भी है: यहाँ उसके षष्ठ/अष्टम नियम छोड़े गए; वह भूमिका शेष दो त्रिक स्वामियों से परखें।`) })
  const weakLagna = (ll ? strength(ll) < 0 : false) || malOnH(1).length > benOnH(1).length
  const trikMS = [ma, sa].filter((x): x is GrahaData => !!x && [l6?.id, l8?.id].includes(x.id))
  if (weakLagna && trikMS.length) dp('weak-lagna-trik', `Weak Lagna with ${list(trikMS.map(g => g.id), lang)} as 6th or 8th lord: trouble.`, `निर्बल लग्न, ${list(trikMS.map(g => g.id), lang)} षष्ठेश या अष्टमेश: कष्ट।`)

  // ── 5. Retrograde planets ──
  const rt = group('retro', t('Retrograde planets', 'वक्री ग्रह'))
  const retro = (h: number) => inH(h).filter(g => g.isRetro && !['Ra', 'Ke'].includes(g.id))
  if (retro(1).length) rt.push({ id: 'retro-1', tone: 'mixed', text: L(`Retrograde ${list(retro(1).map(g => g.id), lang)} in the Lagna: the doctor will be changed.`, `वक्री ${list(retro(1).map(g => g.id), lang)} लग्न में: चिकित्सक बदलेगा।`) })
  if (retro(4).length) { rt.push({ id: 'retro-4', tone: 'bad', text: L(`Retrograde ${list(retro(4).map(g => g.id), lang)} in the 4th: the treatment will be changed; a strong relapse.`, `वक्री ${list(retro(4).map(g => g.id), lang)} चौथे में: उपचार बदलेगा; प्रबल पुनरावृत्ति।`) }); con++ }
  if (retro(7).length) { rt.push({ id: 'retro-7', tone: 'bad', text: L(`Retrograde ${list(retro(7).map(g => g.id), lang)} in the 7th: the disease is other than suspected${mobilityOf(asc) === 'dual' ? ' (with a dual Lagna, a sure sign)' : ''}; a strong relapse.`, `वक्री ${list(retro(7).map(g => g.id), lang)} सातवें में: रोग संदेह से भिन्न${mobilityOf(asc) === 'dual' ? ' (द्विस्वभाव लग्न के साथ, निश्चित संकेत)' : ''}; प्रबल पुनरावृत्ति।`) }); con++ }
  const l47r = [l4, l7].filter((x): x is GrahaData => !!x && x.isRetro)
  if (l47r.length) rt.push({ id: 'l4-l7-retro', tone: 'mixed', text: L(`${list([...new Set(l47r.map(g => g.id))], lang)} retrograde as 4th or 7th lord: a milder relapse; symptoms keep returning.`, `${list([...new Set(l47r.map(g => g.id))], lang)} चतुर्थेश या सप्तमेश होकर वक्री: हल्की पुनरावृत्ति; लक्षण लौटते रहते हैं।`) })
  const retroBenK = nine.filter(g => isBen(g) && g.isRetro && KENDRA.includes(house(g)))
  if (retroBenK.length) rt.push({ id: 'retro-ben-kendra', tone: 'mixed', text: L(`Retrograde benefic in a kendra (${list(retroBenK.map(g => g.id), lang)}): relief at first, then a relapse.`, `केंद्र में वक्री शुभ ग्रह (${list(retroBenK.map(g => g.id), lang)}): पहले राहत, फिर पुनरावृत्ति।`) })
  const retroCan = nine.filter(g => g.isRetro && g.rashi === 4 && !['Ra', 'Ke'].includes(g.id))
  if (retroCan.length) rt.push({ id: 'retro-cancer', tone: 'bad', text: L(`Retrograde ${list(retroCan.map(g => g.id), lang)} in Cancer: a relapse from faulty medicine${retroCan.some(isMal) ? ' (a malefic, so stronger)' : ''}.`, `वक्री ${list(retroCan.map(g => g.id), lang)} कर्क में: गलत औषधि से पुनरावृत्ति${retroCan.some(isMal) ? ' (पाप ग्रह, अतः प्रबल)' : ''}।`) })
  const moRetroIth = mo ? seven.filter(x => x.id !== 'Mo' && x.isRetro && ith(mo, x)) : []
  const moRetroOut = moRetroIth.filter(x => !KENDRA.includes(house(x)))
  if (moRetroOut.length) rt.push({ id: 'moon-retro-chronic', tone: 'bad', text: L(`Moon in ithsala with retrograde ${list(moRetroOut.map(g => g.id), lang)} outside the kendras: a chronic disease.`, `चंद्र का केंद्र से बाहर वक्री ${list(moRetroOut.map(g => g.id), lang)} से इत्थशाल: पुराना रोग।`) })
  const diagnosis: SicknessReading['diagnosis'] = retro(7).length || (mobilityOf(asc) === 'dual' && l7?.isRetro) ? 'other' : mal1.length && c.isDay !== false ? 'doubtful' : ke && [6, 8].includes(house(ke)) ? 'doubtful' : 'correct'
  if (!rt.length) rt.push({ id: 'none', tone: 'neutral', text: L('No retrograde pointer in the kendras or Cancer.', 'केंद्र या कर्क में कोई वक्री संकेत नहीं।') })

  // ── 6. Grave combinations ──
  const gr = group('grave', t('Grave combinations (judge with great care)', 'गंभीर योग (बहुत सावधानी से परखें)'))
  const gp = (id: string, en: string, h: string) => { gr.push({ id, tone: 'bad', text: L(en, h) }); grave++; con++ }
  if (l6 && l8 && l6.id !== l8.id && house(l6) === 1 && house(l8) === 1) gp('l6-l8-1', '6th and 8th lords together in the Lagna.', 'षष्ठेश और अष्टमेश साथ लग्न में।')
  else if (l6 && l8 && l6.id !== l8.id && KENDRA.includes(house(l6)) && KENDRA.includes(house(l8)) && (malOn(l6).length || malOn(l8).length)) gp('l6-l8-kendra', '6th and 8th lords in kendras under malefic aspect or conjunction.', 'षष्ठेश और अष्टमेश केंद्र में पाप दृष्टि या युति सहित।')
  if (((ll && house(ll) === 6) || (l6 && house(l6) === 1)) && ((ll && malOn(ll).length) || (l6 && malOn(l6).length))) gp('ll6-malefic', 'Lagna lord in the 6th (or 6th lord in the Lagna) with a further malefic touch.', 'लग्नेश छठे में (या षष्ठेश लग्न में) और ऊपर से पाप प्रभाव।')
  if (ll && l8 && ll.id !== l8.id && ith(ll, l8)) {
    if (KENDRA.includes(house(ll)) && KENDRA.includes(house(l8)) && (malOn(ll).length || malOn(l8).length)) gp('ll-l8-ith-kendra', 'Lagna lord and 8th lord in ithsala in kendras, afflicted by malefics.', 'लग्नेश और अष्टमेश का केंद्र में इत्थशाल, पाप पीड़ा सहित।')
    else gp('ll-l8-ith', 'Lagna lord in ithsala with the 8th lord.', 'लग्नेश का अष्टमेश से इत्थशाल।')
  }
  for (const x of [ll, mo]) {
    if (x && x.isCombust && (KENDRA.includes(house(x)) || house(x) === 8) && seven.some(y => y.id !== x.id && isMal(y) && ith(x, y))) gp(`combust-${x.id}`, `${N(x.id, lang)} combust in ${hN(house(x))}, in ithsala with a malefic.`, `${N(x.id, lang)} अस्त ${hN(house(x))} में, पाप ग्रह से इत्थशाल।`)
  }
  if (ll && l7 && ll.id !== l7.id && [4, 6, 7].includes(houseFrom(l7.rashi, ll.rashi))) gp('ll-from-l7', `Lagna lord in the ${houseFrom(l7.rashi, ll.rashi)}th from the 7th lord.`, `लग्नेश सप्तमेश से ${houseFrom(l7.rashi, ll.rashi)}वें में।`)
  if (ll && l8 && ll.id !== l8.id && strength(l8) > strength(ll)) {
    if (mo && [6, 8, 12].includes(house(mo))) gp('l8-gt-ll-moon', `Lagna lord weaker than the 8th lord, and the Moon in the ${house(mo)}th.`, `लग्नेश अष्टमेश से निर्बल, और चंद्र ${house(mo)}वें में।`)
    else gp('l8-gt-ll', 'Lagna lord weaker than the 8th lord.', 'लग्नेश अष्टमेश से निर्बल।')
  }
  for (const [x, nm] of [[ll, 'll'], [l8, 'l8']] as const) {
    if (x && KENDRA.includes(house(x))) {
      const bad = seven.filter(y => y.id !== x.id && (y.isRetro || y.isCombust) && ith(x, y))
      if (bad.length) gp(`${nm}-kendra-retro`, `${nm === 'll' ? 'Lagna lord' : '8th lord'} ${N(x.id, lang)} in a kendra in ithsala with a retrograde or combust planet (${list(bad.map(g => g.id), lang)}).`, `${nm === 'll' ? 'लग्नेश' : 'अष्टमेश'} ${N(x.id, lang)} केंद्र में, वक्री या अस्त ग्रह (${list(bad.map(g => g.id), lang)}) से इत्थशाल।`)
    }
  }
  const d12 = nth(asc, Math.floor(ascDeg / 2.5) + 1)
  if (d12 === 5) gp('lagna-sun-d12', `The Lagna falls in the Sun's dwadashamsha${mobilityOf(asc) === 'movable' ? '; with a movable Lagna, an early rally then a relapse' : ''}.`, `लग्न सूर्य के द्वादशांश में${mobilityOf(asc) === 'movable' ? '; चर लग्न के साथ पहले सुधार, फिर पुनरावृत्ति' : ''}।`)
  if (mo && su && house(mo) === 1 && house(su) === 7) gp('moon1-sun7', 'Moon in the Lagna and Sun in the 7th (a full-moon query at sunset).', 'चंद्र लग्न में और सूर्य सातवें में (पूर्णिमा को सूर्यास्त का प्रश्न)।')
  if (mo && sa && su && ma && house(mo) === 1 && house(sa) === 12 && house(su) === 8 && [7, 12].includes(house(ma))) gp('moon-sat-sun-mars', 'Moon in the Lagna, Saturn in the 12th, Sun in the 8th, Mars in the 7th (or 12th).', 'चंद्र लग्न में, शनि बारहवें में, सूर्य आठवें में, मंगल सातवें (या बारहवें) में।')
  if (mo && house(mo) === 8 && riseOf(mo.rashi) === 'prishto' && KENDRA.some(h => malOnH(h).length)) gp('moon8-prishto', 'Moon in the 8th in a prishtodaya sign, with malefics on the kendras.', 'चंद्र आठवें में पृष्ठोदय राशि में, केंद्रों पर पाप प्रभाव।')
  const moRetroK = moRetroIth.filter(x => KENDRA.includes(house(x)))
  if (moRetroK.length) gp('moon-retro-kendra', `Moon in ithsala with retrograde ${list(moRetroK.map(g => g.id), lang)} in a kendra.`, `चंद्र का केंद्र में वक्री ${list(moRetroK.map(g => g.id), lang)} से इत्थशाल।`)
  if (mo && l7 && house(mo) === 6 && ith(mo, l7)) gp('moon6-l7', 'Moon in the 6th in ithsala with the 7th lord.', 'चंद्र छठे में, सप्तमेश से इत्थशाल।')
  if (nine.length >= 7 && nine.every(g => [1, 4, 5, 8, 12].includes(house(g)))) gp('all-1-4-5-8-12', 'All planets in 1, 4, 5, 8 and 12: shortened life.', 'सभी ग्रह 1, 4, 5, 8 और 12 में: आयु क्षीण।')
  if (ma && ll && l8 && house(ma) === 8 && house(ll) === 8 && house(l8) === 8 && ll.id !== 'Ma') gp('mars-8-surgery', 'Mars in the 8th with the Lagna lord and 8th lord: sudden danger, as after surgery.', 'मंगल आठवें में लग्नेश और अष्टमेश के साथ: अचानक संकट, जैसे शल्य के बाद।')
  const graveStar = onset != null && cureDays(onset) === 'grave'
  if (graveStar && dayKnown && malDay && malTithi) gp('varaha-day-tithi', `Onset star ${NK(onset!, lang)} is a grave star, and the illness began on a malefic weekday and a rikta or chhidra tithi: Varaha Mihira's danger rule.`, `आरंभ नक्षत्र ${NK(onset!, lang)} गंभीर नक्षत्र है, और रोग पाप वार तथा रिक्ता या छिद्रा तिथि को आरंभ हुआ: वराहमिहिर का संकट नियम।`)
  if (graveStar && bNak != null && badTara(onset!) && mo && natalMoon && houseFrom(natalMoon, mo.rashi) === 8 && (!dayKnown || (malDay && malTithi)))
    gp('varaha-grave', `Onset star ${NK(onset!, lang)} is a grave star and the ${P(TARA_T[tara(onset!)], lang)} tara from birth, and the Moon is 8th from the birth sign.${dayKnown ? '' : ' Add the onset weekday and tithi to confirm.'}`, `आरंभ नक्षत्र ${NK(onset!, lang)} गंभीर नक्षत्र है और जन्म से ${P(TARA_T[tara(onset!)], lang)} तारा, और चंद्र जन्म राशि से 8वाँ।${dayKnown ? '' : ' पुष्टि के लिए आरंभ का वार और तिथि दें।'}`)
  const l6n = gl(6)
  if (natalMoon && l6n && MALEFIC.has(l6n.id) && house(l6n) === 1 && (l6n.rashi === natalMoon || aspects(l6n, natalMoon)))
    gp('l6-natal-moon', `Natural malefic ${N(l6n.id, lang)} as 6th lord in the Lagna bears on the natal Moon (${S(natalMoon, lang)}).`, `नैसर्गिक पाप ${N(l6n.id, lang)} षष्ठेश होकर लग्न में जन्म चंद्र (${S(natalMoon, lang)}) पर प्रभाव डालता है।`)
  if (!gr.length) gr.push({ id: 'none', tone: 'good', text: L('None of the chapter\'s grave combinations is present.', 'अध्याय का कोई गंभीर योग उपस्थित नहीं।') })
  else gr.push({ id: 'caution', tone: 'neutral', text: L('The chapter warns: never pronounce death hastily. Look for what saves the patient; benefic influence on these combinations leaves hope.', 'अध्याय की चेतावनी: मृत्यु की घोषणा जल्दी कभी न करें। रोगी को बचाने वाले योग खोजें; इन योगों पर शुभ प्रभाव आशा देता है।') })

  // ── 6b. Subtle principles ──
  const sb = group('subtle', t('Subtle principles', 'सूक्ष्म सिद्धांत'))
  const cl = closest(ll)
  if (cl && cl.id === gl(6)?.id && cl.id !== ll?.id) sb.push({ id: 'closest-l6', tone: 'bad', text: L(`The Lagna lord's closest Tajika contact is the 6th lord ${N(cl.id, lang)}: disease or dispute is the matter.`, `लग्नेश का निकटतम ताजिक संबंध षष्ठेश ${N(cl.id, lang)} से: विषय रोग या विवाद है।`) })
  if (cl && cl.id === gl(8)?.id && cl.id !== ll?.id) { sb.push({ id: 'closest-l8', tone: 'bad', text: L(`The Lagna lord's closest Tajika contact is the 8th lord ${N(cl.id, lang)}: a question of life and death.`, `लग्नेश का निकटतम ताजिक संबंध अष्टमेश ${N(cl.id, lang)} से: जीवन-मरण का प्रश्न।`) }); con++ }
  if (cl && ![gl(6)?.id, gl(8)?.id].includes(cl.id)) sb.push({ id: 'closest-other', tone: 'neutral', text: L(`The Lagna lord's closest Tajika contact is ${N(cl.id, lang)}, neither the 6th nor the 8th lord.`, `लग्नेश का निकटतम ताजिक संबंध ${N(cl.id, lang)} से, जो न षष्ठेश है न अष्टमेश।`) })
  if (mo) {
    const nl = G.get(nakshatraLord(nakOf(mo.lonSidereal)))
    if (nl) {
      const why = [nl.id === gl(6)?.id && L('the 6th lord', 'षष्ठेश'), nl.id === gl(8)?.id && L('the 8th lord', 'अष्टमेश'), house(nl) === 6 && L('in the 6th', 'छठे में'), house(nl) === 8 && L('in the 8th', 'आठवें में')].filter(Boolean)
      if (why.length) sb.push({ id: 'moon-nak-lord', tone: 'bad', text: L(`The Moon's nakshatra lord ${N(nl.id, lang)} is ${why.join(' and ')}: the query is about ${why.some(w => w && /8/.test(w)) ? 'a grave illness' : 'disease'}.`, `चंद्र का नक्षत्र स्वामी ${N(nl.id, lang)} ${why.join(' और ')}: प्रश्न ${why.some(w => w && /8|अष्ट|आठ/.test(w)) ? 'गंभीर रोग' : 'रोग'} का है।`) })
      else sb.push({ id: 'moon-nak-lord', tone: 'neutral', text: L(`The Moon's nakshatra lord ${N(nl.id, lang)} is not tied to the 6th or 8th.`, `चंद्र का नक्षत्र स्वामी ${N(nl.id, lang)} छठे या आठवें से नहीं जुड़ा।`) })
    }
  }
  if (ma && sa) sb.push({ id: 'bav', tone: 'neutral', text: L('Also see the bhinnashtakavarga of Mars and Saturn for the disease (in the chart\'s Ashtakavarga).', 'रोग के लिए मंगल और शनि का भिन्नाष्टकवर्ग भी देखें (कुंडली के अष्टकवर्ग में)।') })

  // ── 7. Timing ──
  const tm = group('timing', t('Onset and cure', 'रोग का आरंभ और मुक्ति'))
  if (mo && onset != null) {
    const days = cureDays(onset)
    const dt = typeof days === 'number' ? L(days === 30 ? 'about a month' : `about ${days} days`, days === 30 ? 'लगभग एक महीना' : `लगभग ${days} दिन`)
      : days === 'prolonged' ? L('a long illness, recovery uncertain', 'लंबा रोग, स्वस्थ होना अनिश्चित')
      : L('a grave star, if the onset day was Sunday, Tuesday or Saturday and the tithi a rikta (4, 9, 14) or chhidra (6, 8, 12)', 'गंभीर नक्षत्र, यदि आरंभ रवि, मंगल या शनिवार को और तिथि रिक्ता (4, 9, 14) या छिद्रा (6, 8, 12) हो')
    tm.push({ id: 'onset-nak', tone: typeof days === 'number' ? 'neutral' : 'bad', text: L(`Count Lagna nakshatra ${NK(lagNak, lang)} to Moon nakshatra ${NK(nakOf(mo.lonSidereal), lang)}, then as many again: the illness began with the Moon in ${NK(onset, lang)}. By Varaha Mihira: ${dt}.`, `लग्न नक्षत्र ${NK(lagNak, lang)} से चंद्र नक्षत्र ${NK(nakOf(mo.lonSidereal), lang)} तक गिनें, फिर उतना ही आगे: रोग चंद्र के ${NK(onset, lang)} में रहते आरंभ हुआ। वराहमिहिर के अनुसार: ${dt}।`) })
  }
  if (graveStar && dayKnown && !(malDay && malTithi)) tm.push({ id: 'varaha-not-met', tone: 'mixed', text: L(`The onset star is a grave one, but the onset ${!malDay ? 'weekday is not Sunday, Tuesday or Saturday' : 'tithi is not rikta or chhidra'}: Varaha Mihira's danger rule is not complete.`, `आरंभ नक्षत्र गंभीर है, पर आरंभ ${!malDay ? 'का वार रवि, मंगल या शनि नहीं' : 'की तिथि रिक्ता या छिद्रा नहीं'}: वराहमिहिर का संकट नियम पूरा नहीं।`) })
  if (onset != null && bNak != null && badTara(onset)) tm.push({ id: 'onset-tara', tone: 'bad', text: L(`The onset star is the ${P(TARA_T[tara(onset)], lang)} tara from the birth star.`, `आरंभ नक्षत्र जन्म नक्षत्र से ${P(TARA_T[tara(onset)], lang)} तारा है।`) })
  if (c.mandiLon != null && mo) {
    const lons3 = [norm(c.mandiLon * 9), norm(c.mandiLon * 12), norm(c.mandiLon + mo.lonSidereal)]
    const pts3 = lons3.map(nakOf)
    if (bNak != null && natalMoon) {
      const pick = lons3.map((x, i) => ({ n: pts3[i], hit: badTara(pts3[i]) || houseFrom(natalMoon, (Math.floor(x / 30) + 1) as Rashi) === 8 })).filter(o => o.hit).map(o => o.n)
      tm.push({ id: 'mandi-birth', tone: pick.length ? 'bad' : 'neutral', text: pick.length
        ? L(`Of the Mandi points, ${[...new Set(pick)].map(n => NK(n, lang)).join(', ')} is a vipat, pratyari or vadha star from birth or falls 8th from the natal Moon: the illness began when the Moon crossed it.`, `मांदी बिंदुओं में ${[...new Set(pick)].map(n => NK(n, lang)).join(', ')} जन्म से विपत्, प्रत्यरि या वध तारा है या जन्म चंद्र से 8वें में: रोग तब आरंभ हुआ जब चंद्र उस पर था।`)
        : L('No Mandi point is a vipat, pratyari or vadha star from birth or 8th from the natal Moon.', 'कोई मांदी बिंदु जन्म से विपत्, प्रत्यरि या वध तारा या जन्म चंद्र से 8वें में नहीं।') })
    }
    tm.push({ id: 'mandi-onset', tone: 'neutral', text: L(`Mandi points (×9, ×12, + Moon) fall in ${pts3.map(n => NK(n, lang)).join(', ')}: the onset was when the Moon crossed one of these. Pick the one that is 3rd, 5th or 7th from the birth star, or in the 8th sign from the natal Moon.`, `मांदी बिंदु (×9, ×12, + चंद्र) ${pts3.map(n => NK(n, lang)).join(', ')} में: रोग तब आरंभ हुआ जब चंद्र इनमें से किसी पर था। जन्म नक्षत्र से 3, 5 या 7वाँ, या जन्म चंद्र से 8वीं राशि वाला चुनें।`) })
  }
  const six = [...inH(6), ...(l6 && !inH(6).includes(l6) ? [l6] : [])]
  const sixStrong = six.sort((a, b) => strength(b) - strength(a))[0]
  if (sixStrong) tm.push({ id: 'onset-daynight', tone: 'neutral', text: L(`Stronger of the 6th lord and planets in the 6th: ${N(sixStrong.id, lang)} in ${S(sixStrong.rashi, lang)}, a ${isNocturnal(sixStrong.rashi) ? 'night' : 'day'} sign: it began by ${isNocturnal(sixStrong.rashi) ? 'night' : 'day'}.`, `षष्ठेश और छठे के ग्रहों में बली: ${N(sixStrong.id, lang)} ${S(sixStrong.rashi, lang)} में, ${isNocturnal(sixStrong.rashi) ? 'रात्रि' : 'दिवा'} बली राशि: रोग ${isNocturnal(sixStrong.rashi) ? 'रात' : 'दिन'} में आरंभ हुआ।`) })
  const entered = nine.filter(g => signEntry(g) === 'entered' && ([l6?.id, l8?.id].includes(g.id) || (isMal(g) && (g.rashi === asc || aspects(g, asc) || (ll && (g.rashi === ll.rashi || aspects(g, ll.rashi)))))))
  for (const g of entered) tm.push({ id: `entered-${g.id}`, tone: 'bad', text: L(`${N(g.id, lang)} has just entered ${S(g.rashi, lang)} and bears on the illness: it began when ${N(g.id, lang)} entered this sign and lasts while it stays${SLOW.has(g.id) ? ' (a slow planet: long)' : ' (a fast planet: short)'}, unless a benefic transit relieves it.`, `${N(g.id, lang)} अभी ${S(g.rashi, lang)} में आया और रोग से जुड़ा: रोग इसके राशि प्रवेश से आरंभ हुआ और इसके रहने तक चलेगा${SLOW.has(g.id) ? ' (मंद ग्रह: लंबा)' : ' (शीघ्र ग्रह: छोटा)'}, जब तक कोई शुभ गोचर राहत न दे।`) })
  const x9 = Math.floor(norm(ascLon * 9) / 30) + 1 as Rashi, y12 = Math.floor(norm(ascLon * 12) / 30) + 1 as Rashi
  tm.push({ id: 'cure-transit', tone: 'neutral', text: L(`Cure, if the chart promises it: when the Moon transits the 4th lord${l4 ? ` (${N(l4.id, lang)} in ${S(l4.rashi, lang)})` : ''}, or the Lagna sphutas ${S(x9, lang)} (×9) or ${S(y12, lang)} (×12). The onset ties to the Moon's transit over the 6th lord${l6 ? ` (${S(l6.rashi, lang)})` : ''}.`, `रोग मुक्ति, यदि कुंडली में हो: जब चंद्र चतुर्थेश${l4 ? ` (${N(l4.id, lang)} ${S(l4.rashi, lang)} में)` : ''} पर, या लग्न स्फुट ${S(x9, lang)} (×9) या ${S(y12, lang)} (×12) में गोचर करे। आरंभ चंद्र के षष्ठेश${l6 ? ` (${S(l6.rashi, lang)})` : ''} पर गोचर से जुड़ता है।`) })
  const mobLL = ll ? mobilityOf(ll.rashi) : null, mob6 = l6 ? mobilityOf(l6.rashi) : null
  const duration: SicknessReading['duration'] = !mobLL || !mob6 ? 'mixed' : mobLL === mob6 ? ({ movable: 'short', fixed: 'long', dual: 'medium' } as const)[mobLL] : 'mixed'

  // ── 8. The planet behind the disease ──
  const ca = group('cause', t('Nature of the disease', 'रोग की प्रकृति'))
  const on6 = onSign(signH(6))
  const culprits = on6.length ? on6 : l6 && malOn(l6).length ? [l6] : l6 ? [l6] : []
  for (const g of culprits) ca.push({ id: `planet-${g.id}`, tone: 'neutral', text: L(`${N(g.id, lang)} ${house(g) === 6 ? 'in' : g.id === l6?.id && !aspects(g, signH(6)) ? 'as lord of' : 'aspecting'} the 6th${PLANET_DOSHA[g.id] ? ` (${P(PLANET_DOSHA[g.id]!, lang)})` : ''}: ${P(PLANET_DISEASE[g.id], lang)}.`, `${N(g.id, lang)} ${house(g) === 6 ? 'छठे में' : g.id === l6?.id && !aspects(g, signH(6)) ? 'षष्ठेश होकर' : 'छठे पर दृष्टि से'}${PLANET_DOSHA[g.id] ? ` (${P(PLANET_DOSHA[g.id]!, lang)})` : ''}: ${P(PLANET_DISEASE[g.id], lang)}।`) })
  const moLook = mo && su ? lookOf(mo.rashi, su.rashi) : null
  if (moLook && culprits.some(g => g.id === 'Mo')) {
    const lk = moLook
    ca.push({ id: 'moon-look', tone: 'neutral', text: L(`Moon in a ${lk === 'up' ? 'upward' : lk === 'side' ? 'sideways' : 'downward'}-looking sign: ${lk === 'up' ? 'vomiting, nausea' : lk === 'side' ? 'urinary trouble or retention' : 'diarrhoea, diabetes, excess thirst'}.`, `चंद्र ${lk === 'up' ? 'ऊर्ध्वमुख' : lk === 'side' ? 'तिर्यक्मुख' : 'अधोमुख'} राशि में: ${lk === 'up' ? 'उल्टी, जी मिचलाना' : lk === 'side' ? 'मूत्र कष्ट या रुकावट' : 'दस्त, मधुमेह, अधिक प्यास'}।`) })
  }
  if (l8) {
    const on8 = onSign(signH(8))
    const ds = on8.length ? on8 : [l8]
    ca.push({ id: 'danger-from', tone: 'neutral', text: L(`Planets on the 8th${on8.length ? '' : ' (none; its lord)'} show the source of danger: ${list(ds.map(g => g.id), lang)}.`, `आठवें पर ग्रह${on8.length ? '' : ' (कोई नहीं; उसका स्वामी)'} संकट का स्रोत दिखाते हैं: ${list(ds.map(g => g.id), lang)}।`) })
  }
  {
    const k22 = (Math.floor(ascLon / 10) + 21) % 36, k64 = (Math.floor(ascLon / (10 / 3)) + 63) % 108, k85 = (Math.floor(ascLon / 2.5) + 84) % 144
    const s22 = d3Sign(k22), s64 = ((k64 % 12) + 1) as Rashi, s85 = d12Sign(k85)
    const inSeg = (size: number, k: number) => nine.filter(g => Math.floor(norm(g.lonSidereal) / size) === k)
    const pl = (xs: GrahaData[]) => (xs.length ? L(`, with ${list(xs.map(g => g.id), lang)}`, `, साथ में ${list(xs.map(g => g.id), lang)}`) : '')
    const part = (sg: Rashi, xs: GrahaData[]) => `${S(sg, lang)} (${N(lordOf(sg), lang)}${pl(xs)})`
    ca.push({ id: 'death-points', tone: 'neutral', text: L(`Cause of danger also from the 22nd dreshkana ${part(s22, inSeg(10, k22))}, the 64th navamsha ${part(s64, inSeg(10 / 3, k64))} and the 85th dwadashamsha ${part(s85, inSeg(2.5, k85))}: ${N(lordOf(s22), lang)} as the 22nd dreshkana lord gives ${P(PLANET_DISEASE[lordOf(s22)], lang)}.`, `संकट का कारण 22वें द्रेष्काण ${part(s22, inSeg(10, k22))}, 64वें नवांश ${part(s64, inSeg(10 / 3, k64))} और 85वें द्वादशांश ${part(s85, inSeg(2.5, k85))} से भी: 22वें द्रेष्काण का स्वामी ${N(lordOf(s22), lang)} देता है ${P(PLANET_DISEASE[lordOf(s22)], lang)}।`) })
  }
  if (me && ll && me.id !== ll.id) ca.push({ id: 'abhichara', tone: 'neutral', text: strength(me) > strength(ll) ? L('Mercury stronger than the Lagna lord: the classics point to ill-will or abhichara.', 'बुध लग्नेश से बली: शास्त्र दुर्भावना या अभिचार की ओर संकेत करते हैं।') : L('Lagna lord stronger than Mercury: an imbalance of the three doshas.', 'लग्नेश बुध से बली: त्रिदोष का असंतुलन।') })
  if (l6 && l8 && l6.id !== l8.id) ca.push({ id: 'l6-vs-l8', tone: 'neutral', text: strength(l6) > strength(l8) ? L('6th lord stronger than the 8th: the trouble comes through enmity.', 'षष्ठेश अष्टमेश से बली: कष्ट शत्रुता से।') : L('8th lord stronger than the 6th: a disturbance of the doshas.', 'अष्टमेश षष्ठेश से बली: दोषों का विकार।') })
  const mmj = [mo, me, ju].filter((x): x is GrahaData => !!x && afflicted(x))
  if (mmj.length === 3) ca.push({ id: 'mind', tone: 'bad', text: L('Moon, Mercury and Jupiter (mind, intellect, wisdom) all afflicted: watch for mental disorder.', 'चंद्र, बुध और गुरु (मन, बुद्धि, ज्ञान) तीनों पीड़ित: मानसिक विकार पर ध्यान दें।') })
  if (ju && ve && afflicted(ju) && afflicted(ve)) ca.push({ id: 'diabetes', tone: 'bad', text: L('Jupiter and Venus both afflicted: diabetes is indicated.', 'गुरु और शुक्र दोनों पीड़ित: मधुमेह का संकेत।') })

  // ── 9. Specific combinations ──
  const sp = group('specific', t('Specific disease combinations', 'विशिष्ट रोग योग'))
  const spx = (id: string, en: string, h: string) => sp.push({ id, tone: 'bad', text: L(en, h) })
  const together = (...xs: Array<GrahaData | undefined>) => xs.every(Boolean) && xs.every(x => x!.rashi === xs[0]!.rashi)
  const benFree = (...xs: GrahaData[]) => xs.every(x => !benOn(x).length)
  if (inH(6).some(isMal)) spx('s-mal-6', 'Malefic in the 6th: stomach trouble.', 'छठे में पाप ग्रह: पेट के रोग।')
  if (ma && house(ma) === 1) spx('s-ma-1', 'Mars in the Lagna: digestive disorder.', 'मंगल लग्न में: पाचन विकार।')
  if (ma && sa && together(ma, sa) && [6, 12].includes(house(ma)) && benFree(ma, sa)) spx('s-ma-sa-6-12', 'Mars and Saturn in the 6th or 12th without benefic help: swelling in the neck or an ulcer.', 'मंगल और शनि छठे या बारहवें में, शुभ सहायता बिना: गर्दन में सूजन या फोड़ा।')
  if (ma && ll?.id === 'Ma' && house(ma) === 5 && malOn(ma).length) spx('s-ma-ll-5', 'Mars as Lagna lord in the 5th under malefics: head injury.', 'मंगल लग्नेश होकर पाँचवें में पाप प्रभाव में: सिर में चोट।')
  if (ma && ma.rashi === 8 && benFree(ma)) spx('s-ma-sc', 'Mars in Scorpio without benefic influence: high fever.', 'मंगल वृश्चिक में बिना शुभ प्रभाव: तेज़ ज्वर।')
  if (ma && [7, 8].includes(house(ma))) spx('s-ma-7-8', 'Mars in the 7th or 8th: fistula.', 'मंगल सातवें या आठवें में: भगंदर।')
  if (c.mandiLon != null && Math.floor(norm(c.mandiLon) / 30) + 1 === asc && [ra, ke].some(x => x && house(x) === 1)) spx('s-mandi-node', 'Mandi in the Lagna on the Rahu–Ketu axis: danger from poison.', 'मांदी लग्न में राहु–केतु अक्ष पर: विष से भय।')
  if (ma && house(ma) === 1 && [ju, ve].some(x => x && house(x) === 7)) spx('s-head', 'Mars in the Lagna, Jupiter or Venus in the 7th: diseases of the head.', 'मंगल लग्न में, गुरु या शुक्र सातवें में: सिर के रोग।')
  if (l6 && su && l6.id !== 'Su' && house(l6) === 1 && house(su) === 1) spx('s-l6-su-1', '6th lord and Sun in the Lagna: a wound or injury to the head.', 'षष्ठेश और सूर्य लग्न में: सिर पर घाव या चोट।')
  if (ll && [6, 8, 12].includes(house(ll))) {
    if (ma && ll.id !== 'Ma' && ma.rashi === ll.rashi) spx('s-ll-ma-dusthana', 'Lagna lord with Mars in 6, 8 or 12: injury from an accident or weapon.', 'लग्नेश मंगल के साथ 6, 8 या 12 में: दुर्घटना या शस्त्र से चोट।')
    else if (nine.some(x => x.id !== ll.id && isMal(x) && x.rashi === ll.rashi)) spx('s-ll-mal-dusthana', 'Lagna lord with malefics in 6, 8 or 12: suffering from wounds.', 'लग्नेश पाप ग्रहों के साथ 6, 8 या 12 में: घावों से कष्ट।')
  }
  if (sa && ke && house(sa) === 7 && house(ke) === 7) spx('s-sa-ke-7', 'Saturn and Ketu in the 7th: piles or boils in the rectum.', 'शनि और केतु सातवें में: बवासीर या गुदा में फोड़े।')
  if (l6 && [1, 8].includes(house(l6))) {
    const PART: Partial<Record<GrahaId, T>> = { Mo: t('face or mouth', 'चेहरा या मुँह'), Ma: t('neck', 'गर्दन'), Ju: t('abdominal cavity', 'उदर गुहा'), Me: t('heart and valves', 'हृदय और वाल्व'), Ve: t('eyes', 'आँखें'), Sa: t('feet', 'पैर'), Ra: t('lips', 'होंठ'), Ke: t('lips', 'होंठ') }
    for (const g of nine) if (g.id !== l6.id && g.rashi === l6.rashi && PART[g.id]) spx(`s-l6-${g.id}`, `${N(g.id, lang)} with the 6th lord in ${hN(house(l6))}: diseases of the ${P(PART[g.id]!, lang)}.`, `${N(g.id, lang)} षष्ठेश के साथ ${hN(house(l6))} में: ${P(PART[g.id]!, lang)} के रोग।`)
  }
  if (c.weddingChart && sa && house(sa) === 4) spx('s-sa-4-wedding', 'Saturn in the 4th in a chart for the wedding: lack of breast milk later.', 'विवाह की कुंडली में शनि चौथे में: आगे स्तनों में दूध की कमी।')
  if (sa && house(sa) === 10) spx('s-sa-10', 'Saturn in the 10th: troubles from unseen influences (spirits), by the classics.', 'शनि दसवें में: शास्त्रानुसार अदृश्य प्रभावों (प्रेत बाधा) से कष्ट।')
  if (mo && sa && house(sa) === 7 && nine.some(x => isMal(x) && houseFrom(mo.rashi, x.rashi) === 2) && nine.some(x => isMal(x) && houseFrom(mo.rashi, x.rashi) === 12)) spx('s-dropsy', 'Moon hemmed by malefics and Saturn in the 7th: dropsy.', 'चंद्र पाप कर्तरी में और शनि सातवें में: जलोदर।')
  if (sa && ra && house(sa) === 7 && (ra.rashi === sa.rashi || [5, 7, 9].includes(houseFrom(ra.rashi, sa.rashi)))) spx('s-sa7-ra', 'Saturn in the 7th under Rahu: retention of urine.', 'शनि सातवें में राहु के प्रभाव में: मूत्र रुकावट।')
  if (together(sa, ve, su)) spx('s-sa-ve-su', 'Saturn, Venus and Sun together: heart ailments.', 'शनि, शुक्र और सूर्य साथ: हृदय रोग।')
  if (sa && house(sa) === 8 && malOn(sa).length) spx('s-sa-8', 'Afflicted Saturn in the 8th: jaundice.', 'पीड़ित शनि आठवें में: पीलिया।')
  if (together(sa, ma, su) && sa && house(sa) === 8) spx('s-epilepsy', 'Saturn, Mars and Sun together in the 8th: epilepsy.', 'शनि, मंगल और सूर्य साथ आठवें में: मिर्गी।')
  if (sa && ma && house(ma) === 10 && aspects(sa, ma.rashi)) spx('s-gout-10', 'Saturn aspects Mars in the 10th: gout.', 'दसवें में मंगल पर शनि की दृष्टि: गठिया।')
  if (sa && su && [9, 12].includes(sa.rashi) && aspects(su, sa.rashi)) spx('s-stone', 'Saturn in Sagittarius or Pisces aspected by the Sun: stone in the bladder.', 'शनि धनु या मीन में, सूर्य की दृष्टि: मूत्राशय में पथरी।')
  if (mo && mo.rashi === 5 && aspectOn(5).some(isMal)) spx('s-mo-leo-mal', 'Moon in Leo aspected by malefics: teeth or stomach.', 'चंद्र सिंह में पाप दृष्टि सहित: दाँत या पेट।')
  if (mo && house(mo) === 6) spx('s-mo-6', 'Moon in the 6th: poor digestion, lethargy.', 'चंद्र छठे में: मंद पाचन, आलस्य।')
  if (mo && house(mo) === 8) spx('s-mo-8', 'Moon in the 8th: worms.', 'चंद्र आठवें में: कृमि।')
  if (mo && (mo.rashi === 8 || c.d9?.Mo === 8)) spx('s-mo-sc', 'Moon in Scorpio in the rashi or navamsha: stammering.', 'चंद्र राशि या नवांश में वृश्चिक में: हकलाना।')
  if (mo && mo.rashi === 5) spx('s-mo-leo', 'Moon in Leo: fainting or thirst.', 'चंद्र सिंह में: मूर्च्छा या प्यास।')
  if (mo && ma && ((mo.rashi === 4 && aspects(ma, 4)) || (ma.rashi === 4 && aspects(mo, 4)))) spx('s-colic', 'Moon in Cancer under Mars, or Mars in Cancer under the Moon: colic or spasms.', 'कर्क में चंद्र पर मंगल, या कर्क में मंगल पर चंद्र का प्रभाव: शूल या ऐंठन।')
  if ((su && ra && house(su) === 8 && house(ra) === 8) || (su && sa && [1, 8].includes(su.rashi) && aspects(sa, su.rashi))) spx('s-skin', 'Sun and Rahu in the 8th, or the Sun in a sign of Mars under Saturn: serious skin disease (leprosy in the classics).', 'सूर्य और राहु आठवें में, या मंगल की राशि में सूर्य पर शनि: गंभीर त्वचा रोग (शास्त्रों में कुष्ठ)।')
  if (su && ra && ma && su.rashi === 4 && ra.rashi === 4 && aspects(ma, 4)) spx('s-private', 'Sun and Rahu in Cancer aspected by Mars: diseases of the private parts.', 'सूर्य और राहु कर्क में मंगल की दृष्टि सहित: गुप्तांग के रोग।')
  if (su && sa && su.rashi === 12 && aspects(sa, 12)) spx('s-hernia', 'Sun in Pisces aspected by Saturn: hydrocele or hernia.', 'सूर्य मीन में शनि की दृष्टि सहित: अंडवृद्धि या हर्निया।')
  if (ve && ve.rashi === 8) spx('s-ve-sc', 'Venus in Scorpio: diseases of the genital organs.', 'शुक्र वृश्चिक में: जननांग के रोग।')
  if (su && sa && su.rashi === 4 && aspects(sa, 4)) spx('s-su-can-sa', 'Sun in Cancer aspected by Saturn: piles, rheumatic trouble.', 'सूर्य कर्क में शनि की दृष्टि सहित: बवासीर, आमवात।')
  if (su && me && su.rashi === 4 && me.rashi === 4) spx('s-cough', 'Sun with Mercury in Cancer: cough and catarrh.', 'सूर्य बुध के साथ कर्क में: खाँसी और जुकाम।')
  if (ma && su && house(ma) === 1 && house(su) === 8) spx('s-fever', 'Mars in the Lagna, Sun in the 8th: high fever.', 'मंगल लग्न में, सूर्य आठवें में: तेज़ ज्वर।')
  if (ju && house(ju) === 8) spx('s-ju-8', 'Jupiter in the 8th: rheumatism.', 'गुरु आठवें में: गठिया-वात।')
  if (ma && (ma.rashi === 4 || (mo && ma.rashi === mo.rashi))) spx('s-gout', 'Mars in Cancer, or Mars with the Moon: gout.', 'मंगल कर्क में, या मंगल चंद्र के साथ: गठिया।')
  if (!sp.length) sp.push({ id: 'none', tone: 'neutral', text: L('None of the listed combinations is present.', 'सूचीबद्ध कोई योग उपस्थित नहीं।') })

  // ── 10. Trisphuta ──
  if (c.mandiLon != null && mo) {
    const ts = group('trisphuta', t('Trisphuta (Lagna + Moon + Mandi)', 'त्रिस्फुट (लग्न + चंद्र + मांदी)'))
    const lon = norm(ascLon + mo.lonSidereal + c.mandiLon)
    const sign = (Math.floor(lon / 30) + 1) as Rashi, nk = nakOf(lon), nav = navamshaSign(lon)
    const inSign = lon % 30
    ts.push({ id: 'trisphuta', tone: 'neutral', text: L(`Trisphuta ${S(sign, lang)} ${inSign.toFixed(1)}°, nakshatra ${NK(nk, lang)}, navamsha ${S(nav, lang)}.`, `त्रिस्फुट ${S(sign, lang)} ${inSign.toFixed(1)}°, नक्षत्र ${NK(nk, lang)}, नवांश ${S(nav, lang)}।`) })
    if ([4, 8, 12].includes(sign)) {
      const grade = [6, 15, 24].includes(nk) ? 0 : [7, 16, 25].includes(nk) ? 1 : [8, 17, 26].includes(nk) ? 2 : -1
      const lastNav = inSign >= 30 - 10 / 3
      ts.push({ id: 'trisphuta-water', tone: 'bad', text: L(`In ${S(sign, lang)}: much trouble (Cancer < Scorpio < Pisces)${grade >= 0 ? `, ${['least', 'medium', 'most'][grade]} in this nakshatra` : ''}${lastNav ? `; in the last navamsha, grave within ${sign === 4 ? 'a year' : sign === 8 ? 'a month' : 'a day'}` : ''}.`, `${S(sign, lang)} में: बहुत कष्ट (कर्क < वृश्चिक < मीन)${grade >= 0 ? `, इस नक्षत्र में ${['न्यूनतम', 'मध्यम', 'अधिकतम'][grade]}` : ''}${lastNav ? `; अंतिम नवांश में, ${sign === 4 ? 'एक वर्ष' : sign === 8 ? 'एक माह' : 'एक दिन'} में गंभीर` : ''}।`) })
      con++
    }
    if ([9, 10, 11, 12].includes(sign) || (nk + 1) % 3 === 0) { ts.push({ id: 'trisphuta-destructive', tone: 'bad', text: L(`${[9, 10, 11, 12].includes(sign) ? 'A destructive sign' : ''}${[9, 10, 11, 12].includes(sign) && (nk + 1) % 3 === 0 ? ' and ' : ''}${(nk + 1) % 3 === 0 ? 'a destructive nakshatra (its number divides by three)' : ''}: dangerous for the patient.`, `${[9, 10, 11, 12].includes(sign) ? 'संहारक राशि' : ''}${[9, 10, 11, 12].includes(sign) && (nk + 1) % 3 === 0 ? ' और ' : ''}${(nk + 1) % 3 === 0 ? 'संहारक नक्षत्र (संख्या तीन से विभाज्य)' : ''}: रोगी के लिए संकट।`) }); con++ }
    if ([1, 5, 9].includes(nav)) { ts.push({ id: 'trisphuta-fire', tone: 'good', text: L('Trisphuta navamsha in Aries, Leo or Sagittarius: an early cure.', 'त्रिस्फुट नवांश मेष, सिंह या धनु में: शीघ्र रोग मुक्ति।') }); pro++ }
    if (bNak != null && birthLon != null) {
      const hits: string[] = []
      if (badTara(nk)) hits.push(L(`the ${P(TARA_T[tara(nk)], lang)} tara from birth`, `जन्म से ${P(TARA_T[tara(nk)], lang)} तारा`))
      if ((Math.floor(birthLon / 10) + 21) % 36 === Math.floor(lon / 10)) hits.push(L('the 22nd dreshkana from the birth pada', 'जन्म पद से 22वाँ द्रेष्काण'))
      if ((Math.floor(birthLon / (10 / 3)) + 63) % 108 === Math.floor(lon / (10 / 3))) hits.push(L('the 64th navamsha from the birth pada', 'जन्म पद से 64वाँ नवांश'))
      if ((Math.floor(birthLon / 2.5) + 84) % 144 === Math.floor(lon / 2.5)) hits.push(L('the 85th dwadashamsha from the birth pada', 'जन्म पद से 85वाँ द्वादशांश'))
      if (hits.length) { ts.push({ id: 'trisphuta-birth', tone: 'bad', text: L(`Trisphuta in ${hits.join(', ')}: extremely dangerous for the patient.`, `त्रिस्फुट ${hits.join(', ')} में: रोगी के लिए अत्यंत संकटपूर्ण।`) }); con++ }
      else ts.push({ id: 'trisphuta-birth', tone: 'good', text: L('Trisphuta is clear of the birth-star danger points (vipat, pratyari, vadha; 22nd dreshkana, 64th navamsha, 85th dwadashamsha).', 'त्रिस्फुट जन्म नक्षत्र के संकट बिंदुओं (विपत्, प्रत्यरि, वध; 22वाँ द्रेष्काण, 64वाँ नवांश, 85वाँ द्वादशांश) से मुक्त।') })
    }
    ts.push({ id: 'trisphuta-omen', tone: 'neutral', text: L(`Omen of ${NK(nk, lang)}: ${P(TRISPHUTA_RESULT[nk % 9], lang)}.`, `${NK(nk, lang)} का शकुन: ${P(TRISPHUTA_RESULT[nk % 9], lang)}।`) })
  }

  // ── 11. The five sutras as body elements ──
  const su5 = group('sutras', t('Sutras and the body', 'सूत्र और शरीर'))
  const positions = Object.fromEntries(nine.map(g => [g.id, g.rashi])) as Partial<Record<GrahaId, Rashi>>
  const arudha = given?.sign ?? calcArudha(asc, nine.map(g => ({ id: g.id, rashi: g.rashi })))
  for (const s of fiveSutras({ lagna: asc, arudha, positions, d9Lagna: navLagna, lagnaNakshatra: lagNak, ...(given ? { arudhaNavamsha: given.navamsha } : {}), ...(bNak != null ? { birthNakshatra: bNak } : {}) }, lang)) {
    const b = SUTRA_BODY[s.id]
    su5.push({ id: `sutra-${s.id}`, tone: SUTRA_TONE[s.sutra], text: L(`${P(SUTRA_NAME[s.id], lang)} (${N(b.lord, lang)}, ${P(b.element, lang)}, ${P(TIME_T[s.time], lang)}): ${P(SUTRA_VERDICT[s.sutra], lang)} for ${P(b.body, lang)}.`, `${P(SUTRA_NAME[s.id], lang)} (${N(b.lord, lang)}, ${P(b.element, lang)}, ${P(TIME_T[s.time], lang)}): ${P(b.body, lang)} के लिए ${P(SUTRA_VERDICT[s.sutra], lang)}।`) })
  }
  su5.push({ id: 'sutra-note', tone: 'neutral', text: L(`Read with ${given ? `the querist's Arudha (number ${c.arudhaNumber})` : 'the Arudha Lagna'}, ${S(arudha, lang)}.${bNak == null ? ' Add the birth star for the nakshatra sutra.' : ''}${given ? '' : ' Add the querist\'s number (1–108) for the navamsha sutra.'}`, `${given ? `प्रश्नकर्ता के आरूढ़ (संख्या ${c.arudhaNumber})` : 'आरूढ़ लग्न'} ${S(arudha, lang)} से पढ़ा।${bNak == null ? ' नक्षत्र सूत्र के लिए जन्म नक्षत्र दें।' : ''}${given ? '' : ' नवांश सूत्र के लिए प्रश्नकर्ता की संख्या (1–108) दें।'}`) })

  // ── Summary ──
  const mob = mobilityOf(asc)
  const lagnaState: SicknessReading['lagnaState'] = mob === 'movable' ? 'change' : mob === 'fixed' ? 'status-quo' : ascDeg < 15 ? 'dual-status-quo' : 'dual-change'
  const verdict: SicknessReading['recovery']['verdict'] = grave >= 3 && con > pro ? 'unlikely' : pro >= con + 3 ? 'likely' : con >= pro + 3 ? 'unlikely' : 'doubtful'
  return {
    groups, recovery: { verdict, for: pro, against: con }, grave, lagnaState, duration, diagnosis,
    seat: { dreshkana: dz, bySign, signMethod }, seatHouses, onsetNakshatra: onset, bodyChart,
  }
}

// ── Reference ─────────────────────────────────────────────────

export interface SicknessSection { id: string; title: string; rows?: Array<{ term: string; text: string }>; points?: string[] }
interface RawSection { id: string; title: T; rows?: Array<{ term: T; text: T }>; points?: T[] }

const SECTIONS: RawSection[] = [
  {
    id: 'kendras', title: t('The four kendras', 'चार केंद्र'),
    rows: [
      { term: t('Lagna', 'लग्न'), text: t('The doctor: ability, diagnosis, judgement.', 'चिकित्सक: योग्यता, निदान, निर्णय।') },
      { term: t('4th', 'चौथा'), text: t('The treatment and the medicine.', 'उपचार और औषधि।') },
      { term: t('7th', 'सातवाँ'), text: t('The disease: acute or chronic, complicated or not, curable or not. See the 6th and Virgo too.', 'रोग: तीव्र या पुराना, जटिल या नहीं, साध्य या नहीं। छठा भाव और कन्या भी देखें।') },
      { term: t('10th', 'दसवाँ'), text: t('The patient, above all their conduct and will to recover.', 'रोगी, विशेषकर उसका आचरण और ठीक होने की इच्छा।') },
    ],
  },
  {
    id: 'bodyHouses', title: t('Body parts by house', 'भाव अनुसार शरीर के अंग'),
    rows: HOUSE_BODY.map((b, i) => ({ term: t(`${i + 1}`, `${i + 1}`), text: b })),
    points: [
      t('Seat of disease: malefics on a house and on its lord; the part touched while asking; the Arudha; where an afflicted Lagna lord, an afflicted Moon or a 6th lord under malefics sits.', 'रोग का स्थान: भाव और उसके स्वामी पर पाप प्रभाव; प्रश्न करते समय छुआ गया अंग; आरूढ़; जहाँ पीड़ित लग्नेश, पीड़ित चंद्र या पाप प्रभाव वाला षष्ठेश बैठा हो।'),
    ],
  },
  {
    id: 'bySign', title: t('Seat by the rising sign', 'लग्न राशि से रोग का स्थान'),
    rows: [
      { term: t('Above the neck', 'गर्दन से ऊपर'), text: t('Movable sign; shirshodaya; upward-looking (12th from the Sun and its trines).', 'चर राशि; शीर्षोदय; ऊर्ध्वमुख (सूर्य से 12वीं और उसके त्रिकोण)।') },
      { term: t('Neck to waist', 'गर्दन से कमर'), text: t('Fixed sign; ubhayodaya (Pisces); sideways-looking (2nd from the Sun and its trines).', 'स्थिर राशि; उभयोदय (मीन); तिर्यक्मुख (सूर्य से 2री और उसके त्रिकोण)।') },
      { term: t('Below the waist', 'कमर से नीचे'), text: t('Dual sign; prishtodaya; downward-looking (the Sun\'s sign and its trines).', 'द्विस्वभाव राशि; पृष्ठोदय; अधोमुख (सूर्य की राशि और उसके त्रिकोण)।') },
    ],
    points: [
      t('Lagna and its navamsha of the same nature (movable, fixed or dual): use that nature. Otherwise use the look. A weak Sun (Libra, first navamsha): use the rising type. The author found this method inconsistent.', 'लग्न और उसका नवांश एक स्वभाव के (चर, स्थिर या द्विस्वभाव): वही स्वभाव लें। अन्यथा दृष्टि दिशा लें। निर्बल सूर्य (तुला, प्रथम नवांश): उदय प्रकार लें। लेखक ने यह विधि अस्थिर पाई।'),
      t('Pisces at 0–15° leans to fixed, 15–30° to movable.', 'मीन 0–15° पर स्थिर की ओर, 15–30° पर चर की ओर।'),
    ],
  },
  {
    id: 'dreshkana', title: t('Seat by the dreshkana', 'द्रेष्काण से रोग का स्थान'),
    rows: Array.from({ length: 12 }, (_, i) => {
      const h = i + 1, parts = BODY36[(h <= 7 ? h : 14 - h) - 1], side = h >= 2 && h <= 6 ? t('right ', 'दायाँ ') : h >= 8 ? t('left ', 'बायाँ ') : t('', '')
      return { term: t(`${h * 3 - 2}–${h * 3}`, `${h * 3 - 2}–${h * 3}`), text: t(`${side.en}${parts.map(x => x.en).join(', ')}`, `${side.hi}${parts.map(x => x.hi).join(', ')}`) }
    }),
    points: [
      t('Lagna in the 1st dreshkana: above the neck; 2nd: neck to waist; 3rd: below the waist.', 'लग्न प्रथम द्रेष्काण में: गर्दन से ऊपर; द्वितीय: गर्दन से कमर; तृतीय: कमर से नीचे।'),
      t('Degrees of the Lagna already risen are the left side, the rest the right. In the 7th it reverses.', 'लग्न के उदित अंश बायाँ पक्ष, शेष दायाँ। सातवें में उलटा।'),
      t('The 36-dreshkana chart (table above): number the dreshkanas from the rising one and read the part under the planets in or ruling the 6th and 8th. The author used it in natal charts as well.', '36 द्रेष्काण चक्र (ऊपर की तालिका): उदित द्रेष्काण से गिनें और छठे व आठवें में स्थित या उनके स्वामी ग्रहों के नीचे का अंग पढ़ें। लेखक ने इसे जन्म कुंडली में भी प्रयोग किया।'),
    ],
  },
  {
    id: 'lagnaNature', title: t('The Lagna\'s nature', 'लग्न का स्वभाव'),
    points: [
      t('Movable: the state will change soon. Fixed: status quo, and the disease is what it is suspected to be. Dual: lean by the degree.', 'चर: स्थिति शीघ्र बदलेगी। स्थिर: यथास्थिति, और रोग वही है जिसका संदेह है। द्विस्वभाव: अंश के अनुसार झुकाव।'),
      t('A dual Lagna with a retrograde planet in the 7th: the disease is other than suspected.', 'द्विस्वभाव लग्न और सातवें में वक्री ग्रह: रोग संदेह से भिन्न।'),
      t('For an early cure: benefics in 1, 4, 7, 10, 5, 9 and 8; the Moon in 3, 6, 10 or 11; benefics aspecting the Lagna. Here a planet in the 8th is allowed.', 'शीघ्र मुक्ति हेतु: शुभ ग्रह 1, 4, 7, 10, 5, 9 और 8 में; चंद्र 3, 6, 10 या 11 में; लग्न पर शुभ दृष्टि। यहाँ आठवें में ग्रह स्वीकार्य।'),
      t('Lagna lord and 6th lord in movable signs: quick cure; fixed: long; dual: in between.', 'लग्नेश और षष्ठेश चर राशि में: शीघ्र मुक्ति; स्थिर: लंबा; द्विस्वभाव: मध्यम।'),
    ],
  },
  {
    id: 'subtle', title: t('Subtle principles', 'सूक्ष्म सिद्धांत'),
    points: [
      t('The closest Tajika aspect of the Lagna lord to the 6th lord shows disease or dispute; to the 8th lord, a question of life and death.', 'लग्नेश की षष्ठेश से निकटतम ताजिक दृष्टि रोग या विवाद दिखाती है; अष्टमेश से, जीवन-मरण का प्रश्न।'),
      t('The same holds when the Moon\'s nakshatra lord is the 6th or 8th lord, or sits in the 6th or 8th.', 'यही तब भी जब चंद्र का नक्षत्र स्वामी षष्ठेश या अष्टमेश हो, या छठे या आठवें में बैठा हो।'),
      t('With Mars and Saturn, consult their bhinnashtakavarga for the disease.', 'मंगल और शनि के लिए रोग में उनका भिन्नाष्टकवर्ग देखें।'),
    ],
  },
  {
    id: 'cureDays', title: t('Days to cure by the onset nakshatra (Varaha Mihira)', 'आरंभ नक्षत्र से मुक्ति के दिन (वराहमिहिर)'),
    rows: [
      { term: t('One month', 'एक माह'), text: t('Mrigashira, Uttara Ashadha', 'मृगशिरा, उत्तराषाढ़ा') },
      { term: t('20 days', '20 दिन'), text: t('Magha', 'मघा') },
      { term: t('15 days', '15 दिन'), text: t('Hasta, Vishakha, Dhanishta', 'हस्त, विशाखा, धनिष्ठा') },
      { term: t('11 days', '11 दिन'), text: t('Bharani, Chitra, Shravana, Shatabhisha', 'भरणी, चित्रा, श्रवण, शतभिषा') },
      { term: t('9 days', '9 दिन'), text: t('Ashvini, Krittika, Moola', 'अश्विनी, कृत्तिका, मूल') },
      { term: t('7 days', '7 दिन'), text: t('Punarvasu, Pushya, Uttara Phalguni, Uttara Bhadrapada, Rohini', 'पुनर्वसु, पुष्य, उत्तराफाल्गुनी, उत्तराभाद्रपद, रोहिणी') },
      { term: t('Long, uncertain', 'लंबा, अनिश्चित'), text: t('Anuradha, Revati', 'अनुराधा, रेवती') },
      { term: t('Grave', 'गंभीर'), text: t('Ardra, Ashlesha, Purva Phalguni, Swati, Jyeshtha, Purva Ashadha, Purva Bhadrapada, with a Sunday, Tuesday or Saturday and a rikta or chhidra tithi. Worse if also the 3rd, 5th or 7th star from birth and the Moon 8th from the birth sign.', 'आर्द्रा, आश्लेषा, पूर्वाफाल्गुनी, स्वाती, ज्येष्ठा, पूर्वाषाढ़ा, पूर्वाभाद्रपद, साथ में रवि, मंगल या शनिवार और रिक्ता या छिद्रा तिथि। जन्म से 3रा, 5वाँ या 7वाँ तारा हो और चंद्र जन्म राशि से 8वाँ हो तो और बुरा।') },
    ],
  },
  {
    id: 'timing', title: t('Timing of onset and cure', 'आरंभ और मुक्ति का समय'),
    points: [
      t('Nakshatra count: Lagna star to Moon star, then as many again from the Moon star gives the onset star.', 'नक्षत्र गिनती: लग्न नक्षत्र से चंद्र नक्षत्र, फिर चंद्र नक्षत्र से उतना ही आगे, आरंभ नक्षत्र।'),
      t('Mandi ×9, Mandi ×12, Mandi + Moon: the onset was when the Moon crossed one of these; prefer the 3rd, 5th or 7th star from birth.', 'मांदी ×9, मांदी ×12, मांदी + चंद्र: आरंभ तब जब चंद्र इनमें से किसी पर था; जन्म से 3रा, 5वाँ या 7वाँ तारा वरीय।'),
      t('The stronger of the 6th lord and planets in the 6th, in a night or day sign, tells if it began by night or day.', 'षष्ठेश और छठे के ग्रहों में बली, रात्रि या दिवा राशि में, बताता है कि रोग रात या दिन में आरंभ हुआ।'),
      t('Tajika yogas time events most precisely (see Timing of Events).', 'ताजिक योग घटनाओं का सबसे सटीक समय देते हैं (घटनाओं का समय देखें)।'),
      t('A planet just entered a sign that is the 6th or 8th lord, or afflicts the Lagna or its lord: the illness began with that entry and lasts while it stays. Slow planets (Saturn, Rahu, Ketu) mean long illness.', 'अभी राशि में आया ग्रह जो षष्ठेश या अष्टमेश हो, या लग्न या लग्नेश को पीड़ित करे: रोग उसी प्रवेश से आरंभ और उसके रहने तक। मंद ग्रह (शनि, राहु, केतु) लंबा रोग।'),
      t('Moon over the 6th lord starts it; Moon over the 4th lord (or 4th) may end it. Moon in the sign of Lagna ×9 or Lagna ×12 ends it.', 'चंद्र षष्ठेश पर आरंभ; चंद्र चतुर्थेश (या चौथे) पर अंत संभव। चंद्र लग्न ×9 या लग्न ×12 की राशि में अंत।'),
    ],
  },
  {
    id: 'planets', title: t('Diseases by planet', 'ग्रह अनुसार रोग'),
    rows: (['Su', 'Mo', 'Ma', 'Me', 'Ju', 'Ve', 'Sa', 'Ra', 'Ke'] as GrahaId[]).map(g => ({ term: t(GRAHA_NAMES[g], GRAHA_HI[g]), text: PLANET_DOSHA[g] ? t(`${PLANET_DOSHA[g]!.en}. ${PLANET_DISEASE[g].en}.`, `${PLANET_DOSHA[g]!.hi}। ${PLANET_DISEASE[g].hi}।`) : t(`${PLANET_DISEASE[g].en}.`, `${PLANET_DISEASE[g].hi}।`) })),
    points: [
      t('Planets in or aspecting the 6th show the disease; with none, the afflicted 6th lord. Planets on the 8th (or its lord) show the cause of danger.', 'छठे में या उस पर दृष्टि वाले ग्रह रोग दिखाते हैं; कोई न हो तो पीड़ित षष्ठेश। आठवें (या उसके स्वामी) पर ग्रह संकट का कारण।'),
      t('Mandi: hiccups and unexplained symptoms.', 'मांदी: हिचकी और अस्पष्ट लक्षण।'),
      t('Moon, Mercury and Jupiter all afflicted: mental disorder. Jupiter and Venus both afflicted: diabetes.', 'चंद्र, बुध और गुरु तीनों पीड़ित: मानसिक विकार। गुरु और शुक्र दोनों पीड़ित: मधुमेह।'),
    ],
  },
  {
    id: 'doshas', title: t('The three doshas', 'त्रिदोष'),
    rows: [
      { term: t('Vata', 'वात'), text: t('Gas, joint pain, hiccups, rheumatic pain. Carries the other two. Eased by sweet, sour and salty food.', 'गैस, जोड़ों का दर्द, हिचकी, आमवात। अन्य दो को वहन करता है। मीठा, खट्टा और नमकीन भोजन शांत करता है।') },
      { term: t('Pitta', 'पित्त'), text: t('Acidity, burning, sour taste, headache, vomiting. Eased by hot and sweet food.', 'अम्लता, जलन, खट्टा स्वाद, सिरदर्द, उल्टी। गरम और मीठा भोजन शांत करता है।') },
      { term: t('Kapha', 'कफ'), text: t('Cold and cough, poor appetite, heaviness, laziness. Eased by hot and bitter food.', 'सर्दी-खाँसी, भूख की कमी, भारीपन, आलस्य। गरम और कड़वा भोजन शांत करता है।') },
    ],
    points: [
      t('Health in Ayurveda: balanced doshas, elements and dhatus, good digestive fire and excretion, and a cheerful sense, mind and soul.', 'आयुर्वेद में स्वास्थ्य: संतुलित दोष, तत्त्व और धातु, अच्छी जठराग्नि और उत्सर्जन, और प्रसन्न इंद्रिय, मन और आत्मा।'),
      t('Mercury stronger than the Lagna: abhichara; Lagna stronger: the doshas. 6th lord stronger: enmity; 8th lord stronger: the doshas.', 'बुध लग्न से बली: अभिचार; लग्न बली: दोष। षष्ठेश बली: शत्रुता; अष्टमेश बली: दोष।'),
    ],
  },
  {
    id: 'sutras', title: t('Sutras as body elements', 'सूत्र शरीर तत्त्व के रूप में'),
    rows: (['samanya', 'adhipati', 'navamsha', 'nakshatra', 'maha'] as SutraId[]).map(id => ({ term: SUTRA_NAME[id], text: t(`${GRAHA_NAMES[SUTRA_BODY[id].lord]}, ${SUTRA_BODY[id].element.en}: ${SUTRA_BODY[id].body.en}.`, `${GRAHA_HI[SUTRA_BODY[id].lord]}, ${SUTRA_BODY[id].element.hi}: ${SUTRA_BODY[id].body.hi}।`) })),
    points: [
      t('Jeeva: recovery even if bedridden. Roga: the illness grows. Mrityu: suffering like death. Ordinary sutra speaks of the past, ownership and nakshatra of the present, navamsha and maha of the future.', 'जीव: शय्या पर हो तो भी स्वस्थ। रोग: रोग बढ़ता है। मृत्यु: मृत्यु तुल्य कष्ट। सामान्य सूत्र भूत, अधिपति और नक्षत्र वर्तमान, नवांश और महा भविष्य बताते हैं।'),
      t('For "how will my old age be", read the maha sutra and Jupiter.', '"मेरा बुढ़ापा कैसा होगा" के लिए महासूत्र और गुरु देखें।'),
    ],
  },
  {
    id: 'trisphuta', title: t('Trisphuta', 'त्रिस्फुट'),
    points: [
      t('Lagna + Moon + Mandi. In Cancer, Scorpio or Pisces, trouble rising in that order; within them, Punarvasu, Vishakha, Purva Bhadrapada least, Pushya, Anuradha, Uttara Bhadrapada more, Ashlesha, Jyeshtha, Revati most.', 'लग्न + चंद्र + मांदी। कर्क, वृश्चिक या मीन में, इसी क्रम में बढ़ता कष्ट; उनमें पुनर्वसु, विशाखा, पूर्वाभाद्रपद न्यूनतम, पुष्य, अनुराधा, उत्तराभाद्रपद अधिक, आश्लेषा, ज्येष्ठा, रेवती अधिकतम।'),
      t('Last navamsha of Cancer: grave within a year; of Scorpio, a month; of Pisces, a day.', 'कर्क का अंतिम नवांश: एक वर्ष में गंभीर; वृश्चिक का, एक माह; मीन का, एक दिन।'),
      t('Dangerous too: signs 9–12, nakshatras whose number divides by three, sandhis, the 22nd dreshkana, 64th navamsha or 85th dwadashamsha from the birth pada, and the 3rd, 5th or 7th star from birth.', 'संकट भी: राशि 9–12, तीन से विभाज्य संख्या वाले नक्षत्र, संधि, जन्म पद से 22वाँ द्रेष्काण, 64वाँ नवांश या 85वाँ द्वादशांश, और जन्म से 3रा, 5वाँ या 7वाँ तारा।'),
      t('Trisphuta navamsha in Aries, Leo or Sagittarius: an early cure.', 'त्रिस्फुट नवांश मेष, सिंह या धनु में: शीघ्र मुक्ति।'),
    ],
  },
]

export function sicknessSections(lang: EngineLang = 'en'): SicknessSection[] {
  return SECTIONS.map(s => ({
    id: s.id,
    title: P(s.title, lang),
    ...(s.rows ? { rows: s.rows.map(r => ({ term: P(r.term, lang), text: P(r.text, lang) })) } : {}),
    ...(s.points ? { points: s.points.map(p => P(p, lang)) } : {}),
  }))
}
