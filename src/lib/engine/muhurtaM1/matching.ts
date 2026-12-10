// ─────────────────────────────────────────────────────────────
//  src/lib/engine/muhurtaM1/matching.ts
//  Muhurta M1 — Chapter 6: matching for marriage from the natal
//  Moons of bride and groom. The eight kootas (36 points, 18 to
//  pass) with the chapter's notes on Bhakoota, Gana and Nadi,
//  plus the name varga and Stri-doora. Built only from this
//  chapter; the older Kundali Milan engine is not used.
// ─────────────────────────────────────────────────────────────

import type { GrahaId } from '@/types/astrology'

export const KOOTAS = ['varna', 'vashya', 'tara', 'yoni', 'maitri', 'gana', 'bhakoota', 'nadi'] as const
export type KootaId = (typeof KOOTAS)[number]
export const KOOTA_MAX: Readonly<Record<KootaId, number>> = { varna: 1, vashya: 2, tara: 3, yoni: 4, maitri: 5, gana: 6, bhakoota: 7, nadi: 8 }
export const MATCH_PASS = 18

/** Name-initial vargas; each is hostile to the one 4 places on (the 5th counting itself). */
export const VARGAS = ['sarpa', 'mooshaka', 'mriga', 'mesha', 'garuda', 'vidaala', 'simha', 'shwana'] as const
export type VargaId = (typeof VARGAS)[number]

export interface MatchPerson {
  /** Natal Moon's sidereal longitude. */
  moonLon: number
  /** Varga of the first letter of the name, when known. */
  varga?: VargaId | null
}

const NAK = 360 / 27
const PADA = NAK / 4
const SIGN_LORD: readonly GrahaId[] = ['Ma', 'Ve', 'Me', 'Mo', 'Su', 'Me', 'Ve', 'Ma', 'Ju', 'Sa', 'Sa', 'Ju']
const norm = (l: number) => ((l % 360) + 360) % 360
const signOf = (l: number) => Math.floor(norm(l) / 30) + 1
const nakOf = (l: number) => Math.floor(norm(l) / NAK)
const padaOf = (l: number) => Math.floor((norm(l) % NAK) / PADA) + 1
const navamshaOf = (l: number) => (Math.floor(norm(l) / (30 / 9)) % 12) + 1
/** Position of sign b counted from sign a (a = 1). */
const posFrom = (a: number, b: number) => ((b - a + 12) % 12) + 1

// ── Varna ────────────────────────────────────────────────────
/** Rank by Moon sign: 4 = Vipra (4/8/12), 3 = Kshatriya (1/5/9), 2 = Vaishya (2/6/10), 1 = Shudra (3/7/11). */
export const VARNA_RANK = (sign: number) => [3, 2, 1, 4][(sign - 1) % 4]

// ── Vashya ───────────────────────────────────────────────────
export type VashyaGroup = 'human' | 'quadruped' | 'water' | 'leo' | 'scorpio'
export function vashyaGroup(lon: number): VashyaGroup {
  const sign = signOf(lon)
  const deg = norm(lon) % 30
  if ([3, 6, 7, 11].includes(sign) || (sign === 9 && deg < 15)) return 'human'
  if ([1, 2].includes(sign) || (sign === 9) || (sign === 10 && deg < 15)) return 'quadruped'
  if ([4, 12].includes(sign) || sign === 10) return 'water'
  return sign === 5 ? 'leo' : 'scorpio'
}
const VASHYA_ORDER: readonly VashyaGroup[] = ['human', 'quadruped', 'water', 'leo', 'scorpio']
/** Table 6.9: rows = bride's group, columns = groom's group. */
export const VASHYA_POINTS: readonly (readonly number[])[] = [
  [2, 0, 0, 0.5, 0],
  [1, 2, 1, 0.5, 1],
  [0.5, 1, 2, 1, 1],
  [0, 0, 0, 2, 0],
  [1, 1, 1, 0, 2],
]

// ── Yoni ─────────────────────────────────────────────────────
export const YONIS = ['horse', 'buffalo', 'lion', 'elephant', 'ram', 'monkey', 'nakula', 'serpent', 'deer', 'dog', 'cat', 'rat', 'tiger', 'cow'] as const
export type Yoni = (typeof YONIS)[number]
/** Yoni of each nakshatra (0 = Ashwini). */
export const NAK_YONI: readonly Yoni[] = [
  'horse', 'elephant', 'ram', 'serpent', 'serpent', 'dog', 'cat', 'ram', 'cat', 'rat', 'rat', 'cow', 'buffalo', 'tiger',
  'buffalo', 'tiger', 'deer', 'deer', 'dog', 'monkey', 'nakula', 'monkey', 'lion', 'horse', 'lion', 'cow', 'elephant',
]
/** Table 6.10 as printed: rows = groom's yoni, columns = bride's yoni (order of YONIS). */
export const YONI_POINTS: readonly (readonly number[])[] = [
  [4, 0, 1, 2, 3, 2, 2, 1, 3, 2, 3, 3, 1, 3],
  [0, 4, 1, 3, 3, 2, 2, 2, 2, 2, 2, 2, 1, 3],
  [1, 1, 4, 0, 1, 2, 2, 2, 1, 1, 2, 1, 2, 1],
  [2, 2, 0, 4, 2, 2, 2, 2, 2, 2, 3, 2, 1, 2],
  [3, 3, 1, 2, 4, 0, 3, 1, 3, 2, 3, 2, 1, 3],
  [2, 2, 2, 2, 0, 4, 2, 1, 2, 2, 2, 2, 1, 2],
  [2, 2, 2, 2, 3, 2, 4, 0, 2, 1, 2, 2, 2, 2],
  [1, 2, 2, 2, 1, 1, 0, 4, 1, 1, 1, 1, 2, 1],
  [3, 3, 1, 2, 3, 2, 2, 1, 4, 0, 2, 2, 1, 2],
  [2, 2, 1, 2, 2, 2, 1, 1, 0, 4, 1, 1, 1, 1],
  [3, 2, 2, 3, 3, 2, 2, 1, 2, 1, 4, 0, 2, 2],
  [3, 2, 1, 2, 2, 2, 2, 1, 2, 1, 0, 4, 2, 2],
  [1, 1, 2, 1, 1, 1, 2, 2, 1, 1, 2, 2, 4, 0],
  [3, 3, 1, 2, 3, 2, 2, 1, 2, 1, 2, 2, 0, 4],
]

// ── Graha maitri ─────────────────────────────────────────────
type Rel = 'friend' | 'neutral' | 'enemy'
/** Table 6.11: how each planet treats the others. */
export const RELATION: Readonly<Record<string, Readonly<Partial<Record<GrahaId, Rel>>>>> = {
  Su: { Mo: 'friend', Ma: 'friend', Ju: 'friend', Me: 'neutral', Ve: 'enemy', Sa: 'enemy' },
  Mo: { Su: 'friend', Me: 'friend', Ma: 'neutral', Ju: 'neutral', Ve: 'neutral', Sa: 'neutral' },
  Ma: { Su: 'friend', Mo: 'friend', Ju: 'friend', Ve: 'neutral', Sa: 'neutral', Me: 'enemy' },
  Me: { Su: 'friend', Ve: 'friend', Ma: 'neutral', Ju: 'neutral', Sa: 'neutral', Mo: 'enemy' },
  Ju: { Su: 'friend', Mo: 'friend', Ma: 'friend', Sa: 'neutral', Me: 'enemy', Ve: 'enemy' },
  Ve: { Me: 'friend', Sa: 'friend', Ma: 'neutral', Ju: 'neutral', Su: 'enemy', Mo: 'enemy' },
  Sa: { Me: 'friend', Ve: 'friend', Ju: 'neutral', Su: 'enemy', Mo: 'enemy', Ma: 'enemy' },
}
/** Points for the two sign lords (5 same or mutual friends … 0). */
export function maitriPoints(a: GrahaId, b: GrahaId): number {
  if (a === b) return 5
  const ab = RELATION[a][b] ?? 'neutral'
  const ba = RELATION[b][a] ?? 'neutral'
  const set = [ab, ba].sort().join('-')
  return ({ 'friend-friend': 5, 'friend-neutral': 4, 'neutral-neutral': 3, 'enemy-friend': 1, 'enemy-neutral': 0.5, 'enemy-enemy': 0 } as Record<string, number>)[set]
}
/** Lords are friends both ways, or the same planet. */
const lordsFriendly = (a: GrahaId, b: GrahaId) => a === b || (RELATION[a][b] === 'friend' && RELATION[b][a] === 'friend')

// ── Gana ─────────────────────────────────────────────────────
export type Gana = 'deva' | 'nara' | 'rakshasa'
export const NAK_GANA: readonly Gana[] = [
  'deva', 'nara', 'rakshasa', 'nara', 'deva', 'nara', 'deva', 'deva', 'rakshasa', 'rakshasa', 'nara', 'nara', 'deva', 'rakshasa',
  'deva', 'rakshasa', 'deva', 'rakshasa', 'rakshasa', 'nara', 'nara', 'deva', 'rakshasa', 'rakshasa', 'nara', 'nara', 'deva',
]
/** Table 6.13: rows = bride, columns = groom (deva, nara, rakshasa). */
export const GANA_POINTS: readonly (readonly number[])[] = [[6, 5, 1], [6, 6, 0], [0, 0, 6]]
const GANA_ORDER: readonly Gana[] = ['deva', 'nara', 'rakshasa']

// ── Nadi ─────────────────────────────────────────────────────
export type Nadi = 'aadi' | 'madhya' | 'antya'
export const NAK_NADI: readonly Nadi[] = [
  'aadi', 'madhya', 'antya', 'antya', 'madhya', 'aadi', 'aadi', 'madhya', 'antya', 'antya', 'madhya', 'aadi', 'aadi', 'madhya',
  'antya', 'antya', 'madhya', 'aadi', 'aadi', 'madhya', 'antya', 'antya', 'madhya', 'aadi', 'aadi', 'madhya', 'antya',
]

// ── Bhakoota notes ───────────────────────────────────────────
const sortedPair = (a: number, b: number) => (a < b ? `${a}-${b}` : `${b}-${a}`)
/** 2/12 pairs that are not malefic (the lords are friends). */
const DVIRDVADASHA_OK = ['2-3', '4-5', '6-7', '8-9', '10-11', '1-12']
/** 4/10 pairs that lose their good (the lords are enemies). */
const KENDRA_BAD = ['2-5', '4-7', '6-9', '8-11', '1-10', '3-12']
/** 6/8 pairs that lose their harm (the lords are the same or friends). */
const SHADASHTAKA_OK = ['1-8', '3-10', '5-12', '2-7', '4-9', '6-11']
/** 1/7 pairs that stay malefic. */
const SAPTAMA_BAD = ['4-10', '5-11']

export type BhakootaRelation = 'same' | '2/12' | '3/11' | '4/10' | '5/9' | '6/8' | '1/7'

export interface KootaRow { koota: KootaId; points: number; max: number; bride: string; groom: string }

export interface M1Matching {
  kootas: KootaRow[]
  total: number
  max: 36
  pass: boolean
  bhakoota: {
    relation: BhakootaRelation
    /** Malefic after the chapter's notes on each position. */
    dushta: boolean
    /** Why: e.g. 'bride2nd', 'lordsFriendly', 'enemyLords', 'brideFifth', 'samePada'. */
    note: string | null
    /** What takes the harm away, when dushta. */
    cancelledBy: string[]
  }
  nadi: { same: boolean; exception: 'sameRashi' | 'sameNakshatra' | 'differentPada' | null }
  gana: { cancelled: boolean }
  /** The groom's star is the one right after the bride's. */
  adjacentStar: boolean
  varga: { bride: VargaId; groom: VargaId; result: 'same' | 'hostile' | 'fine' } | null
  striDoora: { count: number; grade: 'bad' | 'medium' | 'good' }
  /** Navamsha lords of the two Moon signs are friends (to be weighed too). */
  navamshaLordsFriendly: boolean
}

export function matchCharts(bride: MatchPerson, groom: MatchPerson): M1Matching {
  const bSign = signOf(bride.moonLon), gSign = signOf(groom.moonLon)
  const bNak = nakOf(bride.moonLon), gNak = nakOf(groom.moonLon)
  const bLord = SIGN_LORD[bSign - 1], gLord = SIGN_LORD[gSign - 1]
  const bNavLord = SIGN_LORD[navamshaOf(bride.moonLon) - 1], gNavLord = SIGN_LORD[navamshaOf(groom.moonLon) - 1]
  const rows: KootaRow[] = []
  const row = (koota: KootaId, points: number, b: string | number, g: string | number) =>
    rows.push({ koota, points, max: KOOTA_MAX[koota], bride: String(b), groom: String(g) })

  // 1 Varna: the groom's varna not below the bride's.
  row('varna', VARNA_RANK(gSign) >= VARNA_RANK(bSign) ? 1 : 0, VARNA_RANK(bSign), VARNA_RANK(gSign))
  // 2 Vashya.
  const bv = vashyaGroup(bride.moonLon), gv = vashyaGroup(groom.moonLon)
  row('vashya', VASHYA_POINTS[VASHYA_ORDER.indexOf(bv)][VASHYA_ORDER.indexOf(gv)], bv, gv)
  // 3 Tara: both ways, count mod 9; 3, 5, 7 are bad. 1.5 each.
  const taraOk = (from: number, to: number) => ![3, 5, 7].includes((((to - from + 27) % 27) + 1) % 9)
  const bTara = taraOk(gNak, bNak), gTara = taraOk(bNak, gNak)
  row('tara', (bTara ? 1.5 : 0) + (gTara ? 1.5 : 0), bTara ? 'good' : 'bad', gTara ? 'good' : 'bad')
  // 4 Yoni.
  const by = NAK_YONI[bNak], gy = NAK_YONI[gNak]
  row('yoni', YONI_POINTS[YONIS.indexOf(gy)][YONIS.indexOf(by)], by, gy)
  // 5 Graha maitri.
  row('maitri', maitriPoints(bLord, gLord), bLord, gLord)
  // 6 Gana; no harm when the sign lords or navamsha lords are the same.
  const bg = NAK_GANA[bNak], gg = NAK_GANA[gNak]
  const ganaPts = GANA_POINTS[GANA_ORDER.indexOf(bg)][GANA_ORDER.indexOf(gg)]
  const ganaCancelled = ganaPts < 6 && (bLord === gLord || bNavLord === gNavLord)
  row('gana', ganaPts, bg, gg)

  // 7 Bhakoota.
  const bFromG = posFrom(gSign, bSign)
  const pair = sortedPair(bSign, gSign)
  const relation: BhakootaRelation = bFromG === 1 ? 'same'
    : [2, 12].includes(bFromG) ? '2/12' : [3, 11].includes(bFromG) ? '3/11' : [4, 10].includes(bFromG) ? '4/10'
      : [5, 9].includes(bFromG) ? '5/9' : [6, 8].includes(bFromG) ? '6/8' : '1/7'
  const zero = relation === '2/12' || relation === '5/9' || relation === '6/8'
  let dushta = zero
  let note: string | null = null
  const samePada = bNak === gNak && padaOf(bride.moonLon) === padaOf(groom.moonLon)
  switch (relation) {
    case 'same': dushta = samePada; note = samePada ? 'samePada' : null; break
    case '2/12':
      if (DVIRDVADASHA_OK.includes(pair)) { dushta = false; note = 'lordsFriendly' }
      else if (bFromG === 12) { dushta = false; note = 'bride12th' }
      else note = 'bride2nd'
      break
    case '4/10': if (KENDRA_BAD.includes(pair)) { dushta = true; note = 'enemyLords' } break
    case '5/9': note = bFromG === 5 ? 'brideFifth' : 'brideNinth'; break
    case '6/8': if (SHADASHTAKA_OK.includes(pair)) { dushta = false; note = 'lordsFriendly' } else note = 'shadashtaka'; break
    case '1/7': if (SAPTAMA_BAD.includes(pair)) { dushta = true; note = 'enemyLords' } break
    default: break
  }
  row('bhakoota', zero ? 0 : 7, bSign, gSign)

  // 8 Nadi, with its three exceptions.
  const sameNadi = NAK_NADI[bNak] === NAK_NADI[gNak]
  const exception = !sameNadi ? null
    : bSign === gSign && bNak !== gNak ? 'sameRashi'
      : bNak === gNak && bSign !== gSign ? 'sameNakshatra'
        : bNak === gNak && !samePada ? 'differentPada' : null
  row('nadi', !sameNadi || exception ? 8 : 0, NAK_NADI[bNak], NAK_NADI[gNak])
  const nadiOk = !sameNadi || exception != null

  const cancelledBy: string[] = []
  if (dushta) {
    if (lordsFriendly(bLord, gLord)) cancelledBy.push('lordsFriendly')
    if (nadiOk) cancelledBy.push('nadi')
    if (lordsFriendly(bNavLord, gNavLord)) cancelledBy.push('navamshaLords')
    if (bTara && gTara && nadiOk) cancelledBy.push('taraNadi')
    if (rows.find(r => r.koota === 'vashya')!.points > 0 && nadiOk) cancelledBy.push('vashyaNadi')
  }

  const total = rows.reduce((s, r) => s + r.points, 0)
  const striCount = ((gNak - bNak + 27) % 27) + 1
  const varga = bride.varga && groom.varga ? {
    bride: bride.varga,
    groom: groom.varga,
    result: (bride.varga === groom.varga ? 'same'
      : Math.abs(VARGAS.indexOf(bride.varga) - VARGAS.indexOf(groom.varga)) === 4 ? 'hostile' : 'fine') as 'same' | 'hostile' | 'fine',
  } : null

  return {
    kootas: rows,
    total,
    max: 36,
    pass: total >= MATCH_PASS,
    bhakoota: { relation, dushta, note, cancelledBy },
    nadi: { same: sameNadi, exception },
    gana: { cancelled: ganaCancelled },
    adjacentStar: gNak === (bNak + 1) % 27,
    varga,
    striDoora: { count: striCount, grade: striCount <= 9 ? 'bad' : striCount <= 18 ? 'medium' : 'good' },
    navamshaLordsFriendly: lordsFriendly(bNavLord, gNavLord),
  }
}
