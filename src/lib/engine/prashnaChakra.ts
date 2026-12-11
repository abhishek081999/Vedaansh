// ─────────────────────────────────────────────────────────────
//  src/lib/engine/prashnaChakra.ts
//  Chakras in prashna (ch. 15, pp. 355–368): six diagrams read for the
//  moment of the query, as a check on the prashna chart, never in place
//  of it (only the Sarvatobhadra may stand on its own).
//    1. Sarvatobhadra: the 9×9 grid as the chapter draws it; vedha by
//       motion (normal: front, nakshatra only; fast: forward diagonal;
//       retrograde or stationary: backward diagonal; Sun, Moon, Rahu,
//       Ketu: all three) on the five RANTS points (Rashi of the Moon,
//       Akshar first spoken, Nakshatra of Lagna and Moon, Tithi, Swara).
//    2. Surya Kalanal: 28 stars from the Sun's; Lagna and name star read
//       by zone (bottom, gains, horns, tridents).
//    3. Chandra Kalanal: 28 stars from the Moon's; tridents, outer ring,
//       inner circle.
//    4. Sanghat Rashi and 5. Sanghat Nakshatra: vedha lines on the Lagna
//       and Moon for disputes.
//    6. Kot: the fort counted from the Moon's star (existing Kota engine),
//       Lagna placed too, for questions of life and danger.
//  Pure; see docs/research/prashna-chakra-extract.md.
// ─────────────────────────────────────────────────────────────

import type { GrahaData, GrahaId, Rashi } from '@/types/astrology'
import { GRAHA_NAMES, NAKSHATRA_NAMES, RASHI_NAMES } from '@/types/astrology'
import { GRAHA_HI, NAKSHATRA_HI, RASHI_HI } from '@/i18n/jyotish'
import type { EngineLang } from './lang'
import { ABHIJIT_28, kotaCells, readKota, star27Of, star28Of, type KotaLayer, type KotaPath, type KotaReading } from './nakshatraKota'
import { AKSHAR_CHAKRA_DE } from './locale/naamkaran.hi'

type T = { en: string; hi: string }
const t = (en: string, hi: string): T => ({ en, hi })

export type ChakraTone = 'good' | 'mixed' | 'bad' | 'neutral'
export interface ChakraItem { id: string; text: string; tone?: ChakraTone }

export interface ChakraChart {
  ascRashi: Rashi
  /** Sidereal ascendant, 0–360. */
  ascDegree: number
  grahas: GrahaData[]
  /** Running tithi 1–30; from the Sun and Moon when left out. */
  tithi?: number
  /** First syllable of the querist's (or the person's) name, in Devanagari. */
  nameSyllable?: string
  /** First syllable of the first word the querist spoke, in Devanagari. */
  spokenSyllable?: string
}

// ── Stars, 28 with Abhijit ────────────────────────────────────

const NAK28_EN = [...NAKSHATRA_NAMES.slice(0, 21), 'Abhijit', ...NAKSHATRA_NAMES.slice(21, 27)]
const NAK28_SHORT = ['Ash', 'Bha', 'Kri', 'Roh', 'Mri', 'Ard', 'Pun', 'Pus', 'Asl', 'Mag', 'PPh', 'UPh', 'Has', 'Chi', 'Sva', 'Vis', 'Anu', 'Jye', 'Mul', 'PAs', 'UAs', 'Abh', 'Shr', 'Dha', 'Sha', 'PBh', 'UBh', 'Rev']
const nak28Hi = (k: number) => (k === ABHIJIT_28 ? 'अभिजित' : NAKSHATRA_HI[star27Of(k)!] ?? NAK28_EN[k])
export const nak28Name = (k: number, lang: EngineLang = 'en') => (lang === 'hi' ? nak28Hi(k) : NAK28_EN[k])
export const nak28Short = (k: number, lang: EngineLang = 'en') => (lang === 'hi' ? nak28Hi(k) : NAK28_SHORT[k])
/** Count (1–28) of star b from star a, Abhijit included. */
const count28 = (from: number, to: number) => ((to - from + 28) % 28) + 1

const NINE: GrahaId[] = ['Su', 'Mo', 'Ma', 'Me', 'Ju', 'Ve', 'Sa', 'Ra', 'Ke']
/** The chapter's lists for vedha: benefics Moon, Mercury, Venus, Jupiter; malefics Sun, Mars, Saturn, Rahu, Ketu. */
const MALEFIC = new Set<GrahaId>(['Su', 'Ma', 'Sa', 'Ra', 'Ke'])
const SIGN_LORD: GrahaId[] = ['Ma', 'Ve', 'Me', 'Mo', 'Su', 'Me', 'Ve', 'Ma', 'Ju', 'Sa', 'Sa', 'Ju']
const N = (g: GrahaId, lang: EngineLang) => (lang === 'hi' ? GRAHA_HI[g] ?? g : GRAHA_NAMES[g] ?? g)
const S = (r: Rashi, lang: EngineLang) => (lang === 'hi' ? RASHI_HI[r] : RASHI_NAMES[r])
const P = (x: T, lang: EngineLang) => (lang === 'hi' ? x.hi : x.en)
const norm = (x: number) => ((x % 360) + 360) % 360
const list = (ids: GrahaId[], lang: EngineLang) => ids.map(g => N(g, lang)).join(', ')

// ── Syllables ─────────────────────────────────────────────────

const MATRA = /[ािीुूृेैोौंः]/u
const VOWEL_INITIAL = 'अआइईउऊऋॠऌॡएऐओऔ'
/** Abhijit's four syllables, as the chapter gives them. */
const ABHIJIT_SYL = ['जु', 'जे', 'जो', 'खा']
const sylTable: string[][] = (() => {
  const rows = AKSHAR_CHAKRA_DE.map(r => [...r])
  return [...rows.slice(0, 21), ABHIJIT_SYL, ...rows.slice(21)]
})()

/** Anshswara chakra: the four pada syllables of each of the 28 stars (Abhijit included). */
export function anshswaraTable(lang: EngineLang = 'en'): Array<{ star28: number; name: string; syllables: string[] }> {
  return sylTable.map((syllables, k) => ({ star28: k, name: nak28Name(k, lang), syllables }))
}

/** The first syllable of a Devanagari word: a letter and its vowel sign (no conjuncts beyond the first). */
export function firstSyllable(s: string): string | null {
  const chars = [...s.trim()]
  if (!chars.length) return null
  let out = chars[0]
  if (chars[1] === '्' && chars[2]) out += chars[1] + chars[2]
  const after = chars[out.length === 1 ? 1 : 3]
  if (after && MATRA.test(after)) out += after
  return out
}
const loosen = (s: string) => s.replace(/ी/g, 'ि').replace(/ू/g, 'ु').replace(/[ंः]/g, '')

/** Star (28, Abhijit included) and pada of a name syllable, from the pada syllable table. */
export function syllableStar(s: string): { star28: number; pada: 1 | 2 | 3 | 4 } | null {
  const syl = firstSyllable(s)
  if (!syl) return null
  const tries = [syl, loosen(syl), [...syl][0]]
  for (const want of tries) {
    for (let k = 0; k < 28; k++) {
      const i = sylTable[k].findIndex(x => x === want || loosen(x) === want)
      if (i >= 0) return { star28: k, pada: (i + 1) as 1 | 2 | 3 | 4 }
    }
  }
  return null
}

// ── 1. Sarvatobhadra ──────────────────────────────────────────

export type SbcKind = 'nak' | 'rashi' | 'tithi' | 'vowel' | 'letter'
export type TithiGroup = 'nanda' | 'bhadra' | 'jaya' | 'rikta' | 'purna'
export interface SbcCell { r: number; c: number; kind: SbcKind; label: string; sub?: string; star28?: number; rashi?: Rashi; tithi?: TithiGroup; letter?: string }

const TITHI_GROUP: Record<TithiGroup, { name: T; tithis: number[]; varas: GrahaId[]; swara: string[] }> = {
  nanda: { name: t('Nanda', 'नंदा'), tithis: [1, 6, 11], varas: ['Su', 'Ma'], swara: ['अ', 'आ'] },
  bhadra: { name: t('Bhadra', 'भद्रा'), tithis: [2, 7, 12], varas: ['Mo', 'Me'], swara: ['इ', 'ई'] },
  jaya: { name: t('Jaya', 'जया'), tithis: [3, 8, 13], varas: ['Ju'], swara: ['उ', 'ऊ'] },
  rikta: { name: t('Rikta', 'रिक्ता'), tithis: [4, 9, 14], varas: ['Ve'], swara: ['ए', 'ऐ'] },
  purna: { name: t('Purna', 'पूर्णा'), tithis: [5, 10, 15], varas: ['Sa'], swara: ['ओ', 'औ'] },
}
export const tithiGroupOf = (tithi: number): TithiGroup => (['nanda', 'bhadra', 'jaya', 'rikta', 'purna'] as TithiGroup[])[(((tithi - 1) % 15) % 5 + 5) % 5]

/** Interior of the grid as the chapter draws it: rows 0–8, cols 0–8. */
const SBC_INNER: Record<string, { kind: SbcKind; v: string | number }> = {
  '0,0': { kind: 'vowel', v: 'अ' }, '0,8': { kind: 'vowel', v: 'आ' }, '8,0': { kind: 'vowel', v: 'ई' }, '8,8': { kind: 'vowel', v: 'इ' },
  '1,1': { kind: 'vowel', v: 'उ' }, '1,2': { kind: 'letter', v: 'अ' }, '1,3': { kind: 'letter', v: 'व' }, '1,4': { kind: 'letter', v: 'क' }, '1,5': { kind: 'letter', v: 'ह' }, '1,6': { kind: 'letter', v: 'ड' }, '1,7': { kind: 'vowel', v: 'ऊ' },
  '2,1': { kind: 'letter', v: 'ल' }, '2,2': { kind: 'vowel', v: 'ऌ' }, '2,3': { kind: 'rashi', v: 2 }, '2,4': { kind: 'rashi', v: 3 }, '2,5': { kind: 'rashi', v: 4 }, '2,6': { kind: 'vowel', v: 'ॡ' }, '2,7': { kind: 'letter', v: 'म' },
  '3,1': { kind: 'letter', v: 'च' }, '3,2': { kind: 'rashi', v: 1 }, '3,3': { kind: 'vowel', v: 'ओ' }, '3,4': { kind: 'tithi', v: 'nanda' }, '3,5': { kind: 'vowel', v: 'औ' }, '3,6': { kind: 'rashi', v: 5 }, '3,7': { kind: 'letter', v: 'ट' },
  '4,1': { kind: 'letter', v: 'द' }, '4,2': { kind: 'rashi', v: 12 }, '4,3': { kind: 'tithi', v: 'rikta' }, '4,4': { kind: 'tithi', v: 'purna' }, '4,5': { kind: 'tithi', v: 'bhadra' }, '4,6': { kind: 'rashi', v: 6 }, '4,7': { kind: 'letter', v: 'प' },
  '5,1': { kind: 'letter', v: 'स' }, '5,2': { kind: 'rashi', v: 11 }, '5,3': { kind: 'vowel', v: 'अः' }, '5,4': { kind: 'tithi', v: 'jaya' }, '5,5': { kind: 'vowel', v: 'अं' }, '5,6': { kind: 'rashi', v: 7 }, '5,7': { kind: 'letter', v: 'र' },
  '6,1': { kind: 'letter', v: 'ग' }, '6,2': { kind: 'vowel', v: 'ऐ' }, '6,3': { kind: 'rashi', v: 10 }, '6,4': { kind: 'rashi', v: 9 }, '6,5': { kind: 'rashi', v: 8 }, '6,6': { kind: 'vowel', v: 'ए' }, '6,7': { kind: 'letter', v: 'त' },
  '7,1': { kind: 'vowel', v: 'ऋ' }, '7,2': { kind: 'letter', v: 'ख' }, '7,3': { kind: 'letter', v: 'ज' }, '7,4': { kind: 'letter', v: 'भ' }, '7,5': { kind: 'letter', v: 'य' }, '7,6': { kind: 'letter', v: 'न' }, '7,7': { kind: 'vowel', v: 'ॠ' },
}

/** Grid cell of a star (28, Abhijit included): Krittika top-left, clockwise. */
export function sbcStarCell(k: number): [number, number] {
  if (k >= 2 && k <= 8) return [0, k - 1]
  if (k >= 9 && k <= 15) return [k - 8, 8]
  if (k >= 16 && k <= 22) return [8, 23 - k]
  const s = k < 2 ? k + 28 : k
  return [30 - s, 0]
}
const SIDE_VEC = (r: number, c: number): { inward: [number, number]; forward: [number, number] } =>
  r === 0 ? { inward: [1, 0], forward: [0, 1] } : c === 8 ? { inward: [0, -1], forward: [1, 0] } : r === 8 ? { inward: [-1, 0], forward: [0, -1] } : { inward: [0, 1], forward: [-1, 0] }

export function buildSbc(lang: EngineLang = 'en'): SbcCell[][] {
  const g: SbcCell[][] = Array.from({ length: 9 }, (_, r) => Array.from({ length: 9 }, (_, c) => ({ r, c, kind: 'letter' as SbcKind, label: '' })))
  for (let k = 0; k < 28; k++) { const [r, c] = sbcStarCell(k); g[r][c] = { r, c, kind: 'nak', label: nak28Short(k, lang), star28: k } }
  for (const [key, x] of Object.entries(SBC_INNER)) {
    const [r, c] = key.split(',').map(Number)
    if (x.kind === 'rashi') g[r][c] = { r, c, kind: 'rashi', label: S(x.v as Rashi, lang), rashi: x.v as Rashi }
    else if (x.kind === 'tithi') { const tg = TITHI_GROUP[x.v as TithiGroup]; g[r][c] = { r, c, kind: 'tithi', label: P(tg.name, lang), sub: `${tg.tithis.join(', ')} · ${tg.varas.map(v => N(v, lang)).join(', ')}`, tithi: x.v as TithiGroup } }
    else g[r][c] = { r, c, kind: x.kind, label: x.v as string, letter: x.v as string }
  }
  return g
}

export type MotionClass = 'vakri' | 'kutila' | 'sama' | 'sheeghra' | 'atisheeghra'
export type VedhaDir = 'front' | 'forward' | 'backward'
/** Mean daily motion; Mercury and Venus keep pace with the Sun on average. */
const MEAN: Partial<Record<GrahaId, number>> = { Ma: 0.524, Me: 0.9856, Ju: 0.0831, Ve: 0.9856, Sa: 0.0335 }

export function motionClass(g: GrahaData): MotionClass {
  if (g.id === 'Ra' || g.id === 'Ke') return 'vakri'
  const m = MEAN[g.id]
  if (!m) return 'sama'
  if (g.isRetro || g.speed < 0) return 'vakri'
  if (g.speed < 0.1 * m) return 'kutila'
  if (g.speed > 1.25 * m) return 'atisheeghra'
  if (g.speed > m) return 'sheeghra'
  return 'sama'
}
export function vedhaDirs(g: GrahaData): VedhaDir[] {
  if (g.id === 'Su' || g.id === 'Mo' || g.id === 'Ra' || g.id === 'Ke') return ['front', 'forward', 'backward']
  const m = motionClass(g)
  return m === 'vakri' || m === 'kutila' ? ['backward'] : m === 'sheeghra' || m === 'atisheeghra' ? ['forward'] : ['front']
}

export interface SbcPlanet { id: GrahaId; star28: number; cell: [number, number]; motion: MotionClass; dirs: VedhaDir[]; malefic: boolean; hits: Array<{ key: string; dir: VedhaDir }> }

/** Cells a planet on star k strikes in each direction (front: the star across only). */
export function sbcVedha(k: number, dirs: VedhaDir[]): Array<{ key: string; dir: VedhaDir }> {
  const [r0, c0] = sbcStarCell(k)
  const { inward, forward } = SIDE_VEC(r0, c0)
  const out: Array<{ key: string; dir: VedhaDir }> = []
  const walk = (dr: number, dc: number, dir: VedhaDir, lastOnly: boolean) => {
    let r = r0 + dr, c = c0 + dc
    const cells: string[] = []
    while (r >= 0 && r < 9 && c >= 0 && c < 9) { cells.push(`${r},${c}`); r += dr; c += dc }
    for (const key of lastOnly ? cells.slice(-1) : cells) out.push({ key, dir })
  }
  for (const d of dirs) {
    if (d === 'front') walk(inward[0], inward[1], 'front', true)
    if (d === 'forward') walk(inward[0] + forward[0], inward[1] + forward[1], 'forward', false)
    if (d === 'backward') walk(inward[0] - forward[0], inward[1] - forward[1], 'backward', false)
  }
  return out
}

/** Letters that are not on the chakra are read by their nearest form there. */
const LETTER_EQUIV: Record<string, string> = { 'ब': 'व', 'श': 'स', 'ष': 'ख', 'घ': 'ग', 'छ': 'च', 'झ': 'ज', 'ठ': 'ट', 'ढ': 'ड', 'थ': 'त', 'ध': 'द', 'फ': 'प', 'ङ': 'न', 'ञ': 'न', 'ण': 'न', 'क्ष': 'क', 'त्र': 'त', 'ज्ञ': 'ज', 'श्र': 'स' }
const VOWEL_SWARA: Record<string, TithiGroup> = { 'अ': 'nanda', 'आ': 'nanda', 'इ': 'bhadra', 'ई': 'bhadra', 'उ': 'jaya', 'ऊ': 'jaya', 'ए': 'rikta', 'ऐ': 'rikta', 'ओ': 'purna', 'औ': 'purna' }
const MATRA_SWARA: Record<string, TithiGroup> = { 'ा': 'nanda', 'ि': 'bhadra', 'ी': 'bhadra', 'ु': 'jaya', 'ू': 'jaya', 'े': 'rikta', 'ै': 'rikta', 'ो': 'purna', 'ौ': 'purna' }
const SWARA_NAME: Record<TithiGroup, string> = { nanda: 'अ', bhadra: 'इ', jaya: 'उ', rikta: 'ए', purna: 'ओ' }

export type RantsId = 'rashi' | 'akshar' | 'lagna-nak' | 'moon-nak' | 'tithi' | 'swara' | 'akshar-swara'
export interface SbcTarget { id: RantsId; label: string; keys: string[]; benefic: GrahaId[]; malefic: GrahaId[] }
export interface SbcReading {
  grid: SbcCell[][]
  planets: SbcPlanet[]
  targets: SbcTarget[]
  /** Weighted: the nakshatra points count double. */
  score: number
  verdict: 'favourable' | 'mixed' | 'unfavourable'
  items: ChakraItem[]
}

// ── 2–3. Kalanal ──────────────────────────────────────────────

export type SuryaZone = 'base' | 'gain' | 'horn' | 'trident'
export type ChandraZone = 'trident' | 'outer' | 'inner'
export const suryaZone = (n: number): SuryaZone => (n === 28 || n === 1 || n === 2 ? 'base' : n === 10 || n === 20 ? 'horn' : n >= 11 && n <= 19 ? 'trident' : 'gain')
const TRIDENT_C = new Set([28, 1, 2, 7, 8, 9, 14, 15, 16, 21, 22, 23])
const INNER_C = new Set([4, 5, 11, 12, 18, 19, 25, 26])
export const chandraZone = (n: number): ChandraZone => (TRIDENT_C.has(n) ? 'trident' : INNER_C.has(n) ? 'inner' : 'outer')
const INNER_MEANING: Record<number, T> = {
  4: t('gains, acquisition, growth', 'लाभ, प्राप्ति, उन्नति'), 5: t('gains, acquisition, growth', 'लाभ, प्राप्ति, उन्नति'),
  11: t('prosperity, success, happiness', 'समृद्धि, सफलता, सुख'), 12: t('prosperity, success, happiness', 'समृद्धि, सफलता, सुख'),
  18: t('victory and accomplishment', 'विजय और उपलब्धि'), 19: t('victory and accomplishment', 'विजय और उपलब्धि'),
  25: t('auspicious, favourable results', 'शुभ, अनुकूल फल'), 26: t('auspicious, favourable results', 'शुभ, अनुकूल फल'),
}
const SURYA_MEANING: Record<SuryaZone, T> = {
  base: t('obstacles, attack, detention or confinement', 'बाधा, आक्रमण, रोक या कैद'),
  gain: t('gains and the wish fulfilled', 'लाभ और इच्छा पूर्ति'),
  horn: t('illness, loss and fear', 'रोग, हानि और भय'),
  trident: t('trouble as bad as death (mrityu tulya kashta)', 'मृत्यु तुल्य कष्ट'),
}
const SURYA_TONE: Record<SuryaZone, ChakraTone> = { base: 'bad', gain: 'good', horn: 'bad', trident: 'bad' }
export interface KalanalPoint { id: 'lagna' | 'name'; star28: number; count: number; zone: SuryaZone | ChandraZone; text: string; tone: ChakraTone }
export interface KalanalReading { start28: number; points: KalanalPoint[]; items: ChakraItem[] }

// ── 4–5. Sanghat ──────────────────────────────────────────────

/** Sanghat Rashi: the diagram's four triangles of mutually striking signs. */
const SANGHAT_RASHI_SETS: Rashi[][] = [[1, 12, 8], [2, 11, 7], [3, 10, 6], [4, 9, 5]]
export const sanghatRashiPartners = (r: Rashi): Rashi[] => SANGHAT_RASHI_SETS.find(s => s.includes(r))!.filter(x => x !== r)
/** Sanghat Nakshatra (27, no Abhijit): stars on the same line of the triangle. */
export const SANGHAT_LEFT = [26, 25, 24, 23, 22, 21, 20, 19, 18]
export const SANGHAT_RIGHT = [0, 1, 2, 3, 4, 5, 6, 7, 8]
export const SANGHAT_BASE = [17, 16, 15, 14, 13, 12, 11, 10, 9]
export function sanghatNakPartners(n: number): number[] {
  const side = n <= 8 ? 'R' : n <= 17 ? 'B' : 'L'
  const out: number[] = []
  const add = (x: number, s: 'R' | 'B' | 'L') => { const v = ((x % 27) + 27) % 27; const sv = v <= 8 ? 'R' : v <= 17 ? 'B' : 'L'; if (sv === s && sv !== side && !out.includes(v)) out.push(v) }
  if (side !== 'B') add(26 - n, side === 'R' ? 'L' : 'R')
  if (side !== 'R') add(8 - n, side === 'L' ? 'B' : 'L')
  if (side !== 'L') add(17 - n, side === 'R' ? 'B' : 'R')
  return out
}
export interface SanghatPoint { id: 'lagna' | 'moon' | 'name'; on: number; occupants: GrahaId[]; vedhaBenefic: GrahaId[]; vedhaMalefic: GrahaId[] }
export interface SanghatReading { points: SanghatPoint[]; items: ChakraItem[] }

// ── 6. Kot ────────────────────────────────────────────────────

export type KotZone = 'outer' | 'wall' | 'middle'
export const kotZone = (l: KotaLayer): KotZone => (l === 'bahya' ? 'outer' : l === 'prakara' ? 'wall' : 'middle')
export interface KotPlanet { id: GrahaId | 'La'; star28: number; count: number; zone: KotZone; layer: KotaLayer; path: KotaPath; malefic: boolean }
export interface KotReading { janma28: number; kota: KotaReading; placed: KotPlanet[]; danger: 'grave' | 'watch' | 'safe'; items: ChakraItem[] }

export interface ChakraReading {
  lagna28: number
  moon28: number
  sun28: number
  name28: number | null
  tithi: number
  sbc: SbcReading
  surya: KalanalReading
  /** Rahu Kalanal, for travel: the Surya layout counted from Rahu's star. */
  rahu: KalanalReading
  chandra: KalanalReading
  sanghatRashi: SanghatReading
  sanghatNak: SanghatReading
  kot: KotReading
}

export function readChakras(c: ChakraChart, lang: EngineLang = 'en'): ChakraReading {
  const hi = lang === 'hi'
  const L = (en: string, h: string) => (hi ? h : en)
  const G = new Map(c.grahas.filter(g => NINE.includes(g.id)).map(g => [g.id, g]))
  const nine = NINE.map(id => G.get(id)).filter((g): g is GrahaData => !!g)
  const su = G.get('Su'), mo = G.get('Mo')
  const ascLon = norm(c.ascDegree)
  const lagna28 = star28Of(ascLon)
  const moon28 = mo ? star28Of(mo.lonSidereal) : lagna28
  const sun28 = su ? star28Of(su.lonSidereal) : lagna28
  const tithi = c.tithi ?? (su && mo ? Math.floor(norm(mo.lonSidereal - su.lonSidereal) / 12) + 1 : 1)
  const nameStar = c.nameSyllable ? syllableStar(c.nameSyllable) : null
  const name28 = nameStar?.star28 ?? null
  const ben = (ids: GrahaId[]) => ids.filter(g => !MALEFIC.has(g))
  const mal = (ids: GrahaId[]) => ids.filter(g => MALEFIC.has(g))

  // ── 1. Sarvatobhadra ──
  const grid = buildSbc(lang)
  const planets: SbcPlanet[] = nine.map(g => {
    const k = star28Of(g.lonSidereal)
    const dirs = vedhaDirs(g)
    return { id: g.id, star28: k, cell: sbcStarCell(k), motion: motionClass(g), dirs, malefic: MALEFIC.has(g.id), hits: sbcVedha(k, dirs) }
  })
  const keyOfStar = (k: number) => sbcStarCell(k).join(',')
  const findCell = (pred: (x: SbcCell) => boolean) => grid.flat().filter(pred).map(x => `${x.r},${x.c}`)
  const targets: SbcTarget[] = []
  const target = (id: RantsId, label: string, keys: string[]) => {
    // The Moon does not strike its own sign or star.
    const self = id === 'rashi' || id === 'moon-nak'
    const by = planets.filter(p => !(self && p.id === 'Mo') && (keys.includes(p.cell.join(',')) || p.hits.some(h => keys.includes(h.key)))).map(p => p.id)
    targets.push({ id, label, keys, benefic: ben(by), malefic: mal(by) })
  }
  if (mo) target('rashi', L(`Moon sign ${S(mo.rashi, lang)}`, `चंद्र राशि ${S(mo.rashi, lang)}`), findCell(x => x.rashi === mo.rashi))
  const spoken = c.spokenSyllable ? firstSyllable(c.spokenSyllable) : null
  let spokenGroup: TithiGroup | null = null
  if (spoken) {
    const chars = [...spoken]
    const base = chars[1] === '्' ? chars.slice(0, 3).join('') : chars[0]
    const letter = VOWEL_INITIAL.includes(chars[0]) ? null : (LETTER_EQUIV[base] ?? LETTER_EQUIV[chars[0]] ?? chars[0])
    const keys = letter ? findCell(x => x.kind === 'letter' && x.letter === letter) : findCell(x => x.kind === 'vowel' && x.letter === chars[0])
    if (keys.length) target('akshar', L(`First sound "${spoken}" (${letter ?? chars[0]})`, `पहला अक्षर "${spoken}" (${letter ?? chars[0]})`), keys)
    const m = chars.find(ch => MATRA_SWARA[ch])
    spokenGroup = VOWEL_INITIAL.includes(chars[0]) ? VOWEL_SWARA[chars[0]] ?? 'nanda' : m ? MATRA_SWARA[m] : 'nanda'
  }
  target('lagna-nak', L(`Lagna star ${nak28Name(lagna28, lang)}`, `लग्न नक्षत्र ${nak28Name(lagna28, lang)}`), [keyOfStar(lagna28)])
  if (mo) target('moon-nak', L(`Moon star ${nak28Name(moon28, lang)}`, `चंद्र नक्षत्र ${nak28Name(moon28, lang)}`), [keyOfStar(moon28)])
  const tg = tithiGroupOf(tithi)
  target('tithi', L(`Tithi ${tithi} (${TITHI_GROUP[tg].name.en})`, `तिथि ${tithi} (${TITHI_GROUP[tg].name.hi})`), findCell(x => x.tithi === tg))
  target('swara', L(`Swara of the tithi: ${SWARA_NAME[tg]}`, `तिथि का स्वर: ${SWARA_NAME[tg]}`), findCell(x => x.kind === 'vowel' && TITHI_GROUP[tg].swara.includes(x.letter ?? '')))
  if (spokenGroup && spokenGroup !== tg) target('akshar-swara', L(`Swara of the spoken sound: ${SWARA_NAME[spokenGroup]}`, `बोले अक्षर का स्वर: ${SWARA_NAME[spokenGroup]}`), findCell(x => x.kind === 'vowel' && TITHI_GROUP[spokenGroup!].swara.includes(x.letter ?? '')))
  const w = (id: RantsId) => (id === 'lagna-nak' || id === 'moon-nak' ? 2 : 1)
  const score = targets.reduce((s, x) => s + w(x.id) * (x.benefic.length - x.malefic.length), 0)
  const verdict: SbcReading['verdict'] = score >= 2 ? 'favourable' : score <= -2 ? 'unfavourable' : 'mixed'
  const sbcItems: ChakraItem[] = []
  for (const x of targets) {
    const tone: ChakraTone = x.malefic.length > x.benefic.length ? 'bad' : x.benefic.length > x.malefic.length ? 'good' : x.malefic.length ? 'mixed' : 'neutral'
    sbcItems.push({ id: `t-${x.id}`, tone, text: L(
      `${x.label}: ${x.benefic.length ? `benefic vedha from ${list(x.benefic, lang)}` : 'no benefic vedha'}; ${x.malefic.length ? `malefic vedha from ${list(x.malefic, lang)}` : 'no malefic vedha'}.`,
      `${x.label}: ${x.benefic.length ? `${list(x.benefic, lang)} से शुभ वेध` : 'शुभ वेध नहीं'}; ${x.malefic.length ? `${list(x.malefic, lang)} से पाप वेध` : 'पाप वेध नहीं'}।`) })
  }
  sbcItems.push({ id: 'verdict', tone: verdict === 'favourable' ? 'good' : verdict === 'unfavourable' ? 'bad' : 'mixed', text: L(
    `Net, with the Lagna and Moon stars counted double: ${score > 0 ? '+' : ''}${score}, ${verdict === 'favourable' ? 'the matter is favoured' : verdict === 'unfavourable' ? 'the matter is obstructed' : 'mixed; weigh it with the chart'}.`,
    `कुल (लग्न और चंद्र नक्षत्र दोगुने): ${score > 0 ? '+' : ''}${score}, ${verdict === 'favourable' ? 'कार्य अनुकूल' : verdict === 'unfavourable' ? 'कार्य में बाधा' : 'मिश्रित; कुंडली के साथ तौलें'}।`) })
  if (!spoken) sbcItems.push({ id: 'no-akshar', tone: 'neutral', text: L('Enter the first sound the querist spoke to add the akshar and its swara.', 'अक्षर और उसका स्वर जोड़ने के लिए प्रश्नकर्ता का पहला बोला अक्षर लिखें।') })

  // ── 2. Surya Kalanal ──
  const kalanal = (start: number, zoneOf: (n: number) => SuryaZone | ChandraZone, meaning: (n: number, z: SuryaZone | ChandraZone) => { tx: T; tone: ChakraTone }): KalanalPoint[] => {
    const pts: KalanalPoint[] = []
    const add = (id: 'lagna' | 'name', k: number) => {
      const n = count28(start, k), z = zoneOf(n), m = meaning(n, z)
      pts.push({ id, star28: k, count: n, zone: z, tone: m.tone, text: L(
        `${id === 'lagna' ? 'Lagna star' : 'Name star'} ${nak28Name(k, lang)} is ${n} from the start: ${m.tx.en}.`,
        `${id === 'lagna' ? 'लग्न नक्षत्र' : 'नाम नक्षत्र'} ${nak28Name(k, lang)} आरंभ से ${n}वाँ: ${m.tx.hi}।`) })
    }
    add('lagna', lagna28)
    if (name28 != null) add('name', name28)
    return pts
  }
  const suryaPts = kalanal(sun28, suryaZone, (_n, z) => ({ tx: SURYA_MEANING[z as SuryaZone], tone: SURYA_TONE[z as SuryaZone] }))
  const suryaItems: ChakraItem[] = suryaPts.map(p => ({ id: `s-${p.id}`, tone: p.tone, text: p.text }))
  suryaItems.unshift({ id: 'start', tone: 'neutral', text: L(`The Sun is in ${nak28Name(sun28, lang)}: it is placed at the foot of the central line and the stars run on from there.`, `सूर्य ${nak28Name(sun28, lang)} में: इसे बीच की रेखा के तल पर रखकर आगे के नक्षत्र लिखे जाते हैं।`) })
  {
    const lp = suryaPts[0]
    const h = ((Math.floor(ascLon / 30) - (su ? su.rashi - 1 : 0) + 12) % 12) + 1
    suryaItems.push({ id: 'house-from-sun', tone: [5, 6, 7, 8, 9].includes(h) ? 'bad' : 'neutral', text: L(
      `In short, the Lagna from the 10th to the 20th star from the Sun (roughly the 5th to 9th house from the Sun) is unfavourable. Here the Lagna is ${lp.count} stars and ${h} houses from the Sun.`,
      `संक्षेप में, सूर्य से 10वें से 20वें नक्षत्र में लग्न (लगभग सूर्य से 5वें से 9वें भाव में) प्रतिकूल है। यहाँ लग्न सूर्य से ${lp.count} नक्षत्र और ${h} भाव पर है।`) })
  }
  const surya: KalanalReading = { start28: sun28, points: suryaPts, items: suryaItems }

  // ── 2b. Rahu Kalanal (travel) ──
  const ra = G.get('Ra')
  const rahu28 = ra ? star28Of(ra.lonSidereal) : sun28
  const rahuPts = kalanal(rahu28, suryaZone, (_n, z) => ({ tx: SURYA_MEANING[z as SuryaZone], tone: SURYA_TONE[z as SuryaZone] }))
  const rahuItems: ChakraItem[] = [
    { id: 'start', tone: 'neutral', text: L(`Rahu is in ${nak28Name(rahu28, lang)}: it takes the foot of the central line, as the Sun does in Surya Kalanal. Read it for journeys.`, `राहु ${nak28Name(rahu28, lang)} में: सूर्य कालानल में सूर्य की तरह यह बीच की रेखा के तल पर। यात्रा के लिए देखें।`) },
    ...rahuPts.map(p => ({ id: `r-${p.id}`, tone: p.tone, text: p.text })),
    { id: 'note', tone: 'neutral', text: L('The chapter names this chakra for travel without drawing it; the Surya Kalanal layout is used here.', 'अध्याय यात्रा के लिए इस चक्र का नाम देता है पर चित्र नहीं; यहाँ सूर्य कालानल का ढाँचा लिया है।') },
  ]
  const rahuK: KalanalReading = { start28: rahu28, points: rahuPts, items: rahuItems }

  // ── 3. Chandra Kalanal ──
  const chandraPts = kalanal(moon28, chandraZone, (n, z) =>
    z === 'trident' ? { tx: t('a trident: extreme hardship, as grave as death', 'त्रिशूल: अत्यंत कष्ट, मृत्यु समान'), tone: 'bad' }
      : z === 'inner' ? { tx: INNER_MEANING[n], tone: 'good' }
        : { tx: t('outside the circle: middling results', 'वृत्त के बाहर: सामान्य फल'), tone: 'mixed' })
  const chandraItems: ChakraItem[] = chandraPts.map(p => ({ id: `c-${p.id}`, tone: p.tone, text: p.text }))
  chandraItems.unshift({ id: 'start', tone: 'neutral', text: L(`The Moon is in ${nak28Name(moon28, lang)}: it takes the middle spike of the top trident; the 8th, 15th and 22nd stars from it (${[8, 15, 22].map(n => nak28Name((moon28 + n - 1) % 28, lang)).join(', ')}) sit on the other middle spikes and are the worst.`, `चंद्र ${nak28Name(moon28, lang)} में: यह ऊपर के त्रिशूल के बीच के शूल पर; इससे 8वाँ, 15वाँ और 22वाँ नक्षत्र (${[8, 15, 22].map(n => nak28Name((moon28 + n - 1) % 28, lang)).join(', ')}) बाकी बीच के शूलों पर, सबसे अशुभ।`) })
  chandraItems.push({ id: 'use', tone: 'neutral', text: L('Both Kalanal chakras also judge what to invest in and when (Manasagari).', 'दोनों कालानल चक्र निवेश के विषय और समय के लिए भी देखे जाते हैं (मानसागरी)।') })
  const chandra: KalanalReading = { start28: moon28, points: chandraPts, items: chandraItems }

  // ── 4. Sanghat Rashi ──
  const sanghatPoint = (id: SanghatPoint['id'], on: number, inIt: (g: GrahaData) => boolean, partner: (g: GrahaData) => boolean): SanghatPoint => {
    const occ = nine.filter(inIt).map(g => g.id)
    // On the Lagna, occupants are read apart (the querist's own intent); elsewhere a planet sitting there strikes it too.
    const ved = nine.filter(g => (id !== 'lagna' ? inIt(g) : false) || (!inIt(g) && partner(g))).filter(g => !(id === 'moon' && g.id === 'Mo')).map(g => g.id)
    return { id, on, occupants: occ, vedhaBenefic: ben(ved), vedhaMalefic: mal(ved) }
  }
  const rashiPts: SanghatPoint[] = [sanghatPoint('lagna', c.ascRashi, g => g.rashi === c.ascRashi, g => sanghatRashiPartners(c.ascRashi).includes(g.rashi))]
  if (mo) rashiPts.push(sanghatPoint('moon', mo.rashi, g => g.rashi === mo.rashi && g.id !== 'Mo', g => sanghatRashiPartners(mo.rashi).includes(g.rashi)))
  const sanghatItems = (pts: SanghatPoint[], name: (n: number) => string): ChakraItem[] => {
    const it: ChakraItem[] = []
    for (const p of pts) {
      const who = p.id === 'lagna' ? L('Lagna', 'लग्न') : p.id === 'moon' ? L('Moon', 'चंद्र') : L('Name', 'नाम')
      const om = mal(p.occupants)
      if (p.id === 'lagna' && om.length) it.push({ id: `${p.id}-occ`, tone: 'bad', text: L(`Malefics ${list(om, lang)} on the Lagna (${name(p.on)}): the querist wants the fight or the case.`, `लग्न (${name(p.on)}) पर पाप ग्रह ${list(om, lang)}: प्रश्नकर्ता स्वयं विवाद या मुकदमा चाहता है।`) })
      if (p.vedhaMalefic.length) it.push({ id: `${p.id}-mal`, tone: 'bad', text: L(`${who} (${name(p.on)}) under malefic vedha from ${list(p.vedhaMalefic, lang)}: the dispute will flare up again.`, `${who} (${name(p.on)}) पर ${list(p.vedhaMalefic, lang)} का पाप वेध: विवाद फिर उठेगा।`) })
      if (p.vedhaBenefic.length) it.push({ id: `${p.id}-ben`, tone: 'good', text: L(`${who} (${name(p.on)}) under benefic vedha from ${list(p.vedhaBenefic, lang)}: it can be settled amicably.`, `${who} (${name(p.on)}) पर ${list(p.vedhaBenefic, lang)} का शुभ वेध: सौहार्द से सुलझ सकता है।`) })
      if (!om.length && !p.vedhaMalefic.length && !p.vedhaBenefic.length) it.push({ id: `${p.id}-none`, tone: 'neutral', text: L(`${who} (${name(p.on)}): no vedha.`, `${who} (${name(p.on)}): कोई वेध नहीं।`) })
    }
    return it
  }
  const sanghatRashi: SanghatReading = { points: rashiPts, items: sanghatItems(rashiPts, n => S(n as Rashi, lang)) }

  // ── 5. Sanghat Nakshatra (27 stars) ──
  const nak27 = (lon: number) => Math.floor(norm(lon) / (360 / 27)) % 27
  const nakName27 = (n: number) => (hi ? NAKSHATRA_HI[n] ?? NAKSHATRA_NAMES[n] : NAKSHATRA_NAMES[n])
  const nakPt = (id: SanghatPoint['id'], n: number, skip?: GrahaId) => sanghatPoint(id, n, g => nak27(g.lonSidereal) === n && g.id !== skip, g => sanghatNakPartners(n).includes(nak27(g.lonSidereal)))
  const nakPts: SanghatPoint[] = [nakPt('lagna', nak27(ascLon))]
  if (mo) nakPts.push(nakPt('moon', nak27(mo.lonSidereal), 'Mo'))
  if (name28 != null && star27Of(name28) != null) nakPts.push(nakPt('name', star27Of(name28)!))
  const nakItems = sanghatItems(nakPts, nakName27)
  {
    const fierce = (['Mo', 'Sa', 'Ma', 'Ra'] as GrahaId[]).map(id => G.get(id)).filter((g): g is GrahaData => !!g)
    const linked = (a: GrahaData, b: GrahaData) => nak27(a.lonSidereal) === nak27(b.lonSidereal) || sanghatNakPartners(nak27(a.lonSidereal)).includes(nak27(b.lonSidereal))
    const pairs: string[] = []
    for (let i = 0; i < fierce.length; i++) for (let j = i + 1; j < fierce.length; j++) if (linked(fierce[i], fierce[j])) pairs.push(`${N(fierce[i].id, lang)}–${N(fierce[j].id, lang)}`)
    if (pairs.length) nakItems.push({ id: 'violent', tone: 'bad', text: L(`Mutual vedha among the Moon, Saturn, Mars and Rahu (${pairs.join(', ')}): the dispute can turn ugly or violent.`, `चंद्र, शनि, मंगल और राहु में परस्पर वेध (${pairs.join(', ')}): विवाद उग्र या हिंसक हो सकता है।`) })
    const wet = (['Mo', 'Me', 'Ve'] as GrahaId[]).map(id => G.get(id)).filter((g): g is GrahaData => !!g)
    if (wet.length === 3 && wet.every(a => wet.every(b => a === b || linked(a, b)))) nakItems.push({ id: 'rain', tone: 'good', text: L('The Moon, Mercury and Venus share a star or strike each other: rain and lightning (weather prashna).', 'चंद्र, बुध और शुक्र एक नक्षत्र में या परस्पर वेध में: वर्षा और बिजली (मौसम प्रश्न)।') })
  }
  const sanghatNak: SanghatReading = { points: nakPts, items: nakItems }

  // ── 6. Kot ──
  const kota = readKota(moon28, mo ? mo.rashi : c.ascRashi, nine.map(g => ({ id: g.id, lonSidereal: g.lonSidereal, isRetro: g.isRetro })), undefined, mo?.lonSidereal)
  const cells = kotaCells(moon28)
  const lagnaCell = cells.find(x => x.star28 === lagna28)!
  const placed: KotPlanet[] = [
    ...kota.placements.map(p => ({ id: p.id as GrahaId | 'La', star28: p.star28, count: p.cell.count, zone: kotZone(p.cell.layer), layer: p.cell.layer, path: p.effectivePath, malefic: p.malefic })),
    { id: 'La', star28: lagna28, count: lagnaCell.count, zone: kotZone(lagnaCell.layer), layer: lagnaCell.layer, path: lagnaCell.path, malefic: false },
  ]
  const kotItems: ChakraItem[] = []
  const midMal = placed.filter(p => p.id !== 'La' && p.zone === 'middle' && p.malefic).map(p => p.id as GrahaId)
  const midBen = placed.filter(p => p.id !== 'La' && p.zone === 'middle' && !p.malefic).map(p => p.id as GrahaId)
  const wallIn = placed.filter(p => p.id !== 'La' && p.malefic && p.zone === 'wall' && p.path === 'entering').map(p => p.id as GrahaId)
  const benOut = placed.filter(p => p.id !== 'La' && !p.malefic && p.zone !== 'middle' && p.path === 'exiting').map(p => p.id as GrahaId)
  const lagnaMid = lagnaCell && kotZone(lagnaCell.layer) === 'middle'
  kotItems.push({ id: 'start', tone: 'neutral', text: L(`Counted from the Moon's star ${nak28Name(moon28, lang)}, starting in the north-east (Ishan); never from a fixed Krittika, or every query would share one fort.`, `चंद्र नक्षत्र ${nak28Name(moon28, lang)} से, ईशान कोण से आरंभ; सदा कृत्तिका से नहीं, अन्यथा हर प्रश्न का एक ही दुर्ग होगा।`) })
  if (midMal.length) kotItems.push({ id: 'mid-mal', tone: 'bad', text: L(`Malefics inside the fort (durgh): ${list(midMal, lang)}.`, `दुर्ग के भीतर पाप ग्रह: ${list(midMal, lang)}।`) })
  if (midBen.length) kotItems.push({ id: 'mid-ben', tone: midBen.length >= midMal.length ? 'good' : 'mixed', text: L(`Benefics inside the fort: ${list(midBen, lang)}${midBen.some(g => kota.placements.find(p => p.id === g)?.natureReason) ? ' (one acts as a malefic here)' : ''}.`, `दुर्ग के भीतर शुभ ग्रह: ${list(midBen, lang)}${midBen.some(g => kota.placements.find(p => p.id === g)?.natureReason) ? ' (एक यहाँ पाप की तरह)' : ''}।`) })
  const lord8 = SIGN_LORD[(c.ascRashi + 6) % 12]
  if (midBen.includes(lord8)) kotItems.push({ id: 'mid-8l', tone: 'bad', text: L(`${N(lord8, lang)} inside the fort rules the 8th from the Lagna (${S((((c.ascRashi + 6) % 12) + 1) as Rashi, lang)}): it is no defender.`, `दुर्ग के भीतर ${N(lord8, lang)} लग्न से अष्टम (${S((((c.ascRashi + 6) % 12) + 1) as Rashi, lang)}) का स्वामी: यह रक्षक नहीं।`) })
  const retroIn = midMal.filter(id => G.get(id)?.isRetro && id !== 'Ra' && id !== 'Ke')
  if (retroIn.length) kotItems.push({ id: 'mid-retro', tone: 'bad', text: L(`${list(retroIn, lang)} retrograde, moving the reverse way, yet still inside the durgh among the malefics.`, `${list(retroIn, lang)} वक्री, उल्टी दिशा में, फिर भी दुर्ग के भीतर पाप ग्रहों के बीच।`) })
  if (wallIn.length) kotItems.push({ id: 'wall-in', tone: 'bad', text: L(`${list(wallIn, lang)} on the wall, moving in: the breach is coming.`, `${list(wallIn, lang)} दीवार पर, भीतर की ओर: दुर्ग भंग निकट।`) })
  if (benOut.length) kotItems.push({ id: 'ben-out', tone: 'bad', text: L(`Benefics ${list(benOut, lang)} leaving the fort: it has no defenders.`, `शुभ ग्रह ${list(benOut, lang)} दुर्ग छोड़ते: रक्षक नहीं।`) })
  kotItems.push({ id: 'lagna', tone: lagnaMid && midMal.length ? 'bad' : 'neutral', text: L(`The Lagna star ${nak28Name(lagna28, lang)} is ${lagnaMid ? 'inside the fort' : lagnaCell.layer === 'prakara' ? 'on the wall' : 'outside'}${lagnaMid && midMal.length ? ', among the malefics' : ''}.`, `लग्न नक्षत्र ${nak28Name(lagna28, lang)} ${lagnaMid ? 'दुर्ग के भीतर' : lagnaCell.layer === 'prakara' ? 'दीवार पर' : 'बाहर'}${lagnaMid && midMal.length ? ', पाप ग्रहों के बीच' : ''}।`) })
  const defenders = midBen.filter(g => g !== lord8)
  const danger: KotReading['danger'] = midMal.length >= 2 && midMal.length > defenders.length && (lagnaMid || wallIn.length > 0 || benOut.length > 0) ? 'grave' : midMal.length > midBen.length || kota.durgaBhanga ? 'watch' : 'safe'
  kotItems.push({ id: 'verdict', tone: danger === 'grave' ? 'bad' : danger === 'watch' ? 'mixed' : 'good', text: danger === 'grave'
    ? L('The fort is broken from within: if the prashna chart already shows danger to life, this confirms it.', 'दुर्ग भीतर से टूटा: यदि प्रश्न कुंडली पहले से जीवन संकट दिखाती है, तो यह उसकी पुष्टि है।')
    : danger === 'watch' ? L('The fort is under pressure: obstacles and risk, to be weighed with the chart.', 'दुर्ग दबाव में: बाधा और जोखिम, कुंडली के साथ तौलें।')
      : L('The fort holds.', 'दुर्ग सुरक्षित।') })
  kotItems.push({ id: 'caution', tone: 'neutral', text: L('Use the Kot chakra only when the prashna chart itself raises a question of life and danger; for a healthy person it shows obstacles at most, never death.', 'कोट चक्र तभी देखें जब प्रश्न कुंडली स्वयं जीवन-संकट का प्रश्न उठाए; स्वस्थ व्यक्ति के लिए यह अधिकतम बाधा दिखाता है, मृत्यु कभी नहीं।') })
  const kot: KotReading = { janma28: moon28, kota, placed, danger, items: kotItems }

  return { lagna28, moon28, sun28, name28, tithi, sbc: { grid, planets, targets, score, verdict, items: sbcItems }, surya, rahu: rahuK, chandra, sanghatRashi, sanghatNak, kot }
}

// ── Reference ─────────────────────────────────────────────────

export interface ChakraSection { id: string; title: string; points: string[] }
const SECTIONS: Array<{ id: string; title: T; points: T[] }> = [
  { id: 'sbc', title: t('Sarvatobhadra', 'सर्वतोभद्र'), points: [
    t('A 9×9 grid of 81 cells: the 28 stars (Abhijit included) round the edge, the 12 signs, the five tithi groups with their weekdays, and the vowels and consonants.', '81 खानों का 9×9 चक्र: किनारे पर 28 नक्षत्र (अभिजित सहित), 12 राशियाँ, वारों सहित पाँच तिथि समूह, और स्वर-व्यंजन।'),
    t('Vedha falls on five points (RANTS): the Rashi of the Moon, the Akshar first spoken, the Nakshatra of the Lagna and of the Moon, the Tithi, and the Swara. The nakshatra weighs most.', 'वेध पाँच बिंदुओं पर: चंद्र की राशि, पहला बोला अक्षर, लग्न और चंद्र का नक्षत्र, तिथि, और स्वर। नक्षत्र सबसे भारी।'),
    t('Direction by motion: normal speed strikes straight across (only the star opposite); fast or accelerated strikes the forward diagonal; retrograde or stationary strikes the backward diagonal. The Sun, Moon, Rahu and Ketu strike all three ways. Diagonals hit every cell on their line.', 'गति से दिशा: सम गति सामने (केवल सामने का नक्षत्र); शीघ्र या अतिशीघ्र आगे का तिरछा; वक्री या कुटिल पीछे का तिरछा। सूर्य, चंद्र, राहु, केतु तीनों ओर। तिरछी रेखा पर हर खाना प्रभावित।'),
    t('Benefics: Moon, Mercury, Venus, Jupiter. Malefics: Sun, Mars, Saturn, Rahu, Ketu. Fast means faster than the planet\'s mean motion here; above 1¼ times it is accelerated, below a tenth of it stationary.', 'शुभ: चंद्र, बुध, शुक्र, गुरु। पाप: सूर्य, मंगल, शनि, राहु, केतु। यहाँ शीघ्र अर्थात् मध्यम गति से तेज़; सवा गुना से ऊपर अतिशीघ्र, दसवें भाग से कम कुटिल (स्थिर)।'),
    t('Swara: the tithi groups carry the vowels अ (Nanda), इ (Bhadra), उ (Jaya), ए (Rikta), ओ (Purna); the spoken sound\'s vowel gives its own swara. Letters not drawn on the chakra are read by their nearest form (ब as व, श as स, ष as ख, aspirates as plain).', 'स्वर: तिथि समूह के स्वर अ (नंदा), इ (भद्रा), उ (जया), ए (रिक्ता), ओ (पूर्णा); बोले अक्षर की मात्रा उसका स्वर देती है। चक्र पर न लिखे अक्षर निकटतम रूप से (ब को व, श को स, ष को ख, महाप्राण को अल्पप्राण)।'),
    t('Anshswara chakra: each star split into four padas, each with its syllable; laid over the Sarvatobhadra it places a name. Abhijit takes जु जे जो खा.', 'अंशस्वर चक्र: हर नक्षत्र के चार पद, हर पद का अक्षर; सर्वतोभद्र पर रखकर नाम का स्थान मिलता है। अभिजित के अक्षर जु जे जो खा।'),
    t('The only chakra that may be read on its own, without the chart; the others only confirm it.', 'एकमात्र चक्र जो कुंडली के बिना भी पढ़ा जा सकता है; बाकी केवल पुष्टि करते हैं।'),
  ] },
  { id: 'surya', title: t('Surya Kalanal', 'सूर्य कालानल'), points: [
    t('For illness, disputes and travel. The Sun\'s star sits at the foot of the central line; the rest follow, Abhijit included.', 'रोग, विवाद और यात्रा के लिए। सूर्य का नक्षत्र बीच की रेखा के तल पर; बाकी अभिजित सहित क्रम से।'),
    t('Read the Lagna star (and the name star): 28, 1, 2 at the foot: obstacles, attack, detention; 3–9 and 21–27 on the diagonals and cross-lines: gains; 10 and 20 on the horns: illness, loss, fear; 11–19 on the tridents: trouble as bad as death.', 'लग्न नक्षत्र (और नाम नक्षत्र) देखें: तल पर 28, 1, 2: बाधा, आक्रमण, कैद; तिरछी और आड़ी रेखाओं पर 3–9 और 21–27: लाभ; सींगों पर 10 और 20: रोग, हानि, भय; त्रिशूलों पर 11–19: मृत्यु तुल्य कष्ट।'),
    t('In other words: the Lagna in the 5th to 9th house from the Sun is not favourable for the query.', 'अर्थात्: सूर्य से 5वें से 9वें भाव में लग्न प्रश्न के लिए अनुकूल नहीं।'),
    t('Rahu Kalanal, a similar chakra, is seen for travel; here it is counted from Rahu\'s star on the same layout.', 'इसी प्रकार का राहु कालानल चक्र यात्रा के लिए; यहाँ उसी ढाँचे पर राहु के नक्षत्र से गिना है।'),
  ] },
  { id: 'chandra', title: t('Chandra Kalanal', 'चंद्र कालानल'), points: [
    t('Four tridents round a central circle; the Moon\'s star on the middle spike of the top trident, the rest clockwise, 28 in all.', 'मध्य वृत्त के चारों ओर चार त्रिशूल; चंद्र नक्षत्र ऊपर के त्रिशूल के बीच के शूल पर, बाकी दक्षिणावर्त, कुल 28।'),
    t('Lagna or name star on a trident: extreme hardship; on the eight outside the circle: middling; inside the circle: 4–5 gains, 11–12 prosperity, 18–19 victory, 25–26 auspicious results.', 'लग्न या नाम नक्षत्र त्रिशूल पर: अत्यंत कष्ट; वृत्त के बाहर के आठ पर: सामान्य; वृत्त के भीतर: 4–5 लाभ, 11–12 समृद्धि, 18–19 विजय, 25–26 शुभ फल।'),
  ] },
  { id: 'sanghat', title: t('Sanghat Rashi and Sanghat Nakshatra', 'संघट राशि और संघट नक्षत्र'), points: [
    t('Once read for wars and treaties; now for disputes and litigation. Planets are set in their signs (or stars, 27 without Abhijit) and vedha is read on the Lagna and the Moon.', 'पहले युद्ध और संधि के लिए; अब विवाद और मुकदमे के लिए। ग्रह अपनी राशि (या नक्षत्र, अभिजित बिना 27) में रखकर लग्न और चंद्र पर वेध देखें।'),
    t('Malefics on the Lagna: the querist wants the dispute. Malefic vedha on the Lagna: it will recur. Benefic vedha: an amicable settlement.', 'लग्न पर पाप ग्रह: प्रश्नकर्ता स्वयं विवाद चाहता है। लग्न पर पाप वेध: विवाद दोहराएगा। शुभ वेध: सौहार्दपूर्ण समाधान।'),
    t('Mutual vedha of the Moon, Saturn, Mars and Rahu: the quarrel turns ugly. The Moon, Mercury and Venus together or striking each other: rain and lightning.', 'चंद्र, शनि, मंगल, राहु का परस्पर वेध: झगड़ा उग्र। चंद्र, बुध, शुक्र साथ या परस्पर वेध में: वर्षा और बिजली।'),
    t('Sign triangles as drawn: Aries–Pisces–Scorpio, Taurus–Aquarius–Libra, Gemini–Capricorn–Virgo, Cancer–Sagittarius–Leo.', 'चित्र के अनुसार राशि त्रिकोण: मेष–मीन–वृश्चिक, वृष–कुंभ–तुला, मिथुन–मकर–कन्या, कर्क–धनु–सिंह।'),
  ] },
  { id: 'kot', title: t('Kot (the fort)', 'कोट (दुर्ग)'), points: [
    t('The body is a fort. Count from the Moon\'s star in the north-east: each side runs from the outer ring across the wall into the middle (durgh) and back out.', 'शरीर एक दुर्ग है। ईशान से चंद्र नक्षत्र से गिनें: हर भुजा बाहर से दीवार पार कर मध्य (दुर्ग) में जाती और फिर बाहर आती है।'),
    t('A benefic inside that rules the 8th from the Lagna gives no protection (Mercury in the chapter\'s case). A retrograde malefic moves the reverse way but still afflicts while it is inside.', 'भीतर बैठा शुभ ग्रह यदि लग्न से अष्टमेश हो तो रक्षा नहीं करता (अध्याय के उदाहरण में बुध)। वक्री पाप ग्रह उल्टा चलता है पर भीतर रहते पीड़ा देता है।'),
    t('Malefics breaking the wall or filling the middle: danger, in a grave case death or near it. Benefics inside defend; benefics leaving abandon. Place the Lagna star too. Retrograde planets move the other way.', 'दीवार तोड़ते या मध्य में भरे पाप ग्रह: संकट, गंभीर स्थिति में मृत्यु या उसके समान। भीतर शुभ ग्रह रक्षा करते; बाहर जाते शुभ ग्रह छोड़ देते। लग्न नक्षत्र भी रखें। वक्री ग्रह उल्टी दिशा में।'),
    t('The chapter\'s case: a girl missing at a river; Moon in Bharani; Mars, Saturn and the Lagna (Purva Bhadrapada) in the middle with the 8th lord Mercury, the Sun on the wall moving in, Jupiter and Venus leaving the fort. Drowning was confirmed. (The book\'s drawing also puts Ketu inside; by its listed longitude Ketu falls in Bharani, outside.)', 'अध्याय का उदाहरण: नदी पर खोई कन्या; चंद्र भरणी में; मंगल, शनि और लग्न (पूर्वाभाद्रपद) अष्टमेश बुध के साथ मध्य में, सूर्य दीवार पर भीतर आता, गुरु और शुक्र दुर्ग छोड़ते। डूबने की पुष्टि हुई। (पुस्तक का चित्र केतु को भी भीतर दिखाता है; दिए अंशों से केतु भरणी में, बाहर।)'),
  ] },
  { id: 'rule', title: t('How much weight', 'कितना महत्व'), points: [
    t('The prashna chart comes first; chakras confirm it, as divisional charts confirm the birth chart. A chakra read without the chart misleads.', 'प्रश्न कुंडली प्रथम; चक्र उसकी पुष्टि करते हैं, जैसे वर्ग कुंडलियाँ जन्म कुंडली की। कुंडली के बिना पढ़ा चक्र भ्रमित करता है।'),
  ] },
]
export function chakraSections(lang: EngineLang = 'en'): ChakraSection[] {
  return SECTIONS.map(s => ({ id: s.id, title: P(s.title, lang), points: s.points.map(p => P(p, lang)) }))
}
