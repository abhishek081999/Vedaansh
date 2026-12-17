// ─────────────────────────────────────────────────────────────
//  src/lib/engine/raman300/rules.ts
//  One test per combination, numbered as in the book (1–300).
//  A rule returns the planets that form it, false when absent,
//  or null when the chart lacks the data (gender, Mandi).
// ─────────────────────────────────────────────────────────────

import { NATURAL_FRIENDS } from '@/lib/engine/dignity'
import {
  DRY_PLANETS, DRY_SIGNS, DUAL, DUSTHANA, FIXED, KENDRA, MOVABLE, SEVEN, SIGN_LORD, TRIKONA,
  UPACHAYA, WATERY_PLANETS, WATERY_SIGNS, BENEFIC_SIGN_LORDS, count, debilitationSign, exaltationSign,
  type Ctx, type RGraha,
} from './context'

export type RuleResult = RGraha[] | false | null
export type Rule = (c: Ctx) => RuleResult

const uniq = (ids: RGraha[]) => Array.from(new Set(ids))
const hit = (...ids: RGraha[]): RGraha[] => uniq(ids)
const when = (ok: boolean, ...ids: RGraha[]): RuleResult => (ok ? hit(...ids) : false)
const kendraFrom = (c: Ctx, a: RGraha, b: RGraha) => KENDRA.includes(count(c.pos[a].sign, c.pos[b].sign))
const trikonaFrom = (c: Ctx, a: RGraha, b: RGraha) => TRIKONA.includes(count(c.pos[a].sign, c.pos[b].sign))
const nthFrom = (c: Ctx, a: RGraha, b: RGraha) => count(c.pos[a].sign, c.pos[b].sign)
const isK = (house: number) => KENDRA.includes(house)
const isT = (house: number) => TRIKONA.includes(house)
const isKT = (house: number) => isK(house) || isT(house)
const isDu = (house: number) => DUSTHANA.includes(house)
/** Mars to Saturn in the nth sign from a reference sign (the Sun and Moon are not counted). */
const othersFrom = (c: Ctx, ref: number, n: number) =>
  SEVEN.filter(id => id !== 'Su' && id !== 'Mo' && count(ref, c.pos[id].sign) === n)
/** Arudha of a house: as far from its lord as the lord is from the house; 1st or 7th from the house → 10th from there. */
const arudha = (c: Ctx, house: number): number => {
  const hs = c.sign(house)
  const lordSign = c.pos[SIGN_LORD[hs]].sign
  const n = count(hs, lordSign)
  let a = ((lordSign - 1 + n - 1) % 12) + 1
  const fromHouse = count(hs, a)
  if (fromHouse === 1 || fromHouse === 7) a = ((a - 1 + 9) % 12) + 1
  return a
}
const allIn = (c: Ctx, set: number[], ids: readonly RGraha[] = SEVEN) => ids.every(id => set.includes(c.h(id)))
const everyOccupied = (c: Ctx, set: number[]) => set.every(house => c.inSeven(house).length > 0)
const confinedAndFilled = (c: Ctx, set: number[]) => allIn(c, set) && everyOccupied(c, set)
const run = (start: number, len: number) => Array.from({ length: len }, (_, i) => ((start - 1 + i) % 12) + 1)
const signCountOfSeven = (c: Ctx) => new Set(SEVEN.map(id => c.pos[id].sign)).size
const beneficsIn = (c: Ctx, house: number) => c.in(house).filter(c.benefic)
const maleficsIn = (c: Ctx, house: number) => c.in(house).filter(c.malefic)
const aspectedByMalefic = (c: Ctx, id: RGraha) => c.malefics().some(m => c.aspectsP(m, id))
const aspectedByBenefic = (c: Ctx, id: RGraha) => c.benefics().some(b => c.aspectsP(b, id))
const withMalefic = (c: Ctx, id: RGraha) => c.malefics().some(m => c.conj(m, id))
const withBenefic = (c: Ctx, id: RGraha) => c.benefics().some(b => c.conj(b, id))
const houseAspectedBy = (c: Ctx, house: number, pred: (id: RGraha) => boolean) =>
  (Object.keys(c.pos) as RGraha[]).some(id => pred(id) && c.aspects(id, c.sign(house)))
/** Hemmed: malefics in the signs on both sides of a planet. */
const hemmedByMalefics = (c: Ctx, id: RGraha) => {
  const s = c.pos[id].sign
  const side = (n: number) => c.malefics().some(m => m !== id && count(s, c.pos[m].sign) === n)
  return side(2) && side(12)
}
const kendraSignLord = (c: Ctx, id: RGraha) => SIGN_LORD[c.pos[id].sign]
const mandiHouse = (c: Ctx) => (c.mandi === undefined ? undefined : c.hSign(c.mandi))
const fullMoon = (c: Ctx) => Math.abs(c.elong - 180) <= 12
const L = (c: Ctx, n: number) => c.lord(n)

// The Nabhasa sets, in the book's order 71–102.
const NABHASA_RUNS: Array<[number, number, number]> = [
  [71, 1, 4], [72, 4, 4], [73, 7, 4], [74, 10, 4], // Yupa, Ishu, Sakti, Danda
  [75, 1, 7], [76, 4, 7], [77, 7, 7], [78, 10, 7], // Nav, Kuta, Chhatra, Chapa
]
function akritiOrAshraya(c: Ctx): Set<number> {
  const found = new Set<number>()
  for (const [no, start, len] of NABHASA_RUNS) if (confinedAndFilled(c, run(start, len))) found.add(no)
  if ([2, 3, 5, 6, 8, 9, 11, 12].some(s => confinedAndFilled(c, run(s, 7)))) found.add(79)
  if (confinedAndFilled(c, [1, 3, 5, 7, 9, 11])) found.add(80)
  if ([[1, 4], [4, 7], [7, 10], [10, 1]].some(set => confinedAndFilled(c, set))) found.add(81)
  if (confinedAndFilled(c, [1, 7])) found.add(82)
  if (confinedAndFilled(c, [4, 10])) found.add(83)
  if (confinedAndFilled(c, [1, 5, 9])) found.add(86)
  if ([[2, 6, 10], [3, 7, 11], [4, 8, 12]].some(set => confinedAndFilled(c, set))) found.add(87)
  if (confinedAndFilled(c, KENDRA)) found.add(88)
  if (confinedAndFilled(c, [2, 5, 8, 11]) || confinedAndFilled(c, [3, 6, 9, 12])) found.add(89)
  if (confinedAndFilled(c, [2, 4, 6, 8, 10, 12])) found.add(90)
  const signs = SEVEN.map(id => c.pos[id].sign)
  if (signs.every(s => MOVABLE.includes(s))) found.add(98)
  if (signs.every(s => FIXED.includes(s))) found.add(99)
  if (signs.every(s => DUAL.includes(s))) found.add(100)
  return found
}
const NATURAL_BENEFICS: RGraha[] = ['Ju', 'Ve', 'Me']
const NATURAL_MALEFICS: RGraha[] = ['Su', 'Ma', 'Sa']

const malika = (start: number): Rule => c => {
  const set = run(start, 7)
  return when(confinedAndFilled(c, set), ...SEVEN)
}
/** Sankhya yogas count only when no shape (akriti) yoga forms; Rajju, Musala and Nala do not block them. */
const ASHRAYA = [98, 99, 100]
const sankhya = (n: number): Rule => c => {
  if ([...akritiOrAshraya(c)].some(no => !ASHRAYA.includes(no))) return false
  return when(signCountOfSeven(c) === n, ...SEVEN)
}
const nabhasaSet = (no: number): Rule => c => when(akritiOrAshraya(c).has(no), ...SEVEN)
const mahapurusha = (id: RGraha): Rule => c => when(isK(c.h(id)) && (c.ownOrEx(id) || c.mt(id)), id)

export const RULES: Record<number, Rule> = {
  // ── Moon and Sun ──
  1: c => when(kendraFrom(c, 'Mo', 'Ju'), 'Ju', 'Mo'),
  2: c => { const p = othersFrom(c, c.pos.Mo.sign, 2); return when(p.length > 0, 'Mo', ...p) },
  3: c => { const p = othersFrom(c, c.pos.Mo.sign, 12); return when(p.length > 0, 'Mo', ...p) },
  4: c => {
    const a = othersFrom(c, c.pos.Mo.sign, 2), b = othersFrom(c, c.pos.Mo.sign, 12)
    return when(a.length > 0 && b.length > 0, 'Mo', ...a, ...b)
  },
  5: c => when(othersFrom(c, c.pos.Mo.sign, 2).length === 0 && othersFrom(c, c.pos.Mo.sign, 12).length === 0, 'Mo'),
  6: c => when(c.conj('Ma', 'Mo'), 'Ma', 'Mo'),
  7: c => {
    const p = NATURAL_BENEFICS.filter(id => [6, 7, 8].includes(nthFrom(c, 'Mo', id)) && c.benefic(id))
    return when(p.length >= 2, 'Mo', ...p)
  },
  8: c => when(KENDRA.every(k => c.inSeven(k).length > 0), ...SEVEN.filter(id => isK(c.h(id)))),
  9: c => {
    const fromLagna = NATURAL_BENEFICS.every(id => UPACHAYA.includes(c.h(id)))
    const fromMoon = NATURAL_BENEFICS.every(id => UPACHAYA.includes(nthFrom(c, 'Mo', id)))
    return when(fromLagna || fromMoon, ...NATURAL_BENEFICS)
  },
  10: c => when((['Ju', 'Ve', 'Me', 'Mo'] as RGraha[]).every(id => isK(c.h(id))), 'Ju', 'Ve', 'Me', 'Mo'),
  11: c => {
    const l1 = L(c, 1)
    const third = (['Ra', 'Sa', 'Ke'] as RGraha[]).filter(id => c.conj(l1, id))
    if (third.length) return hit(l1, ...third)
    const m = mandiHouse(c)
    if (m === undefined) return null
    const maleficInLagna = c.malefics().filter(id => c.h(id) === 1)
    if (maleficInLagna.length && [5, 9].includes(m)) return hit(...maleficInLagna)
    const kt = [1, 4, 7, 10, 5, 9].map(n => L(c, n))
    const lordsWithMandi = uniq(kt.filter(id => c.hSign(c.pos[id].sign) === m))
    return when(lordsWithMandi.length > 0, ...lordsWithMandi)
  },
  12: c => when([6, 8, 12].includes(nthFrom(c, 'Ju', 'Mo')), 'Ju', 'Mo'),
  13: c => {
    const fromLagna = c.in(10).filter(c.benefic)
    const fromMoon = (Object.keys(c.pos) as RGraha[]).filter(id => id !== 'Mo' && nthFrom(c, 'Mo', id) === 10 && c.benefic(id))
    return when(fromLagna.length + fromMoon.length > 0, ...fromLagna, ...fromMoon)
  },
  14: c => {
    const inK = NATURAL_BENEFICS.filter(id => isK(c.h(id)) && c.benefic(id))
    const clean = [6, 8].every(hh => c.in(hh).every(c.benefic))
    return when(inK.length > 0 && clean, ...inK)
  },
  15: c => when(kendraFrom(c, L(c, 4), L(c, 9)) && c.strong(L(c, 1)), L(c, 4), L(c, 9), L(c, 1)),
  16: c => { const p = othersFrom(c, c.pos.Su.sign, 2); return when(p.length > 0, 'Su', ...p) },
  17: c => { const p = othersFrom(c, c.pos.Su.sign, 12); return when(p.length > 0, 'Su', ...p) },
  18: c => {
    const a = othersFrom(c, c.pos.Su.sign, 2), b = othersFrom(c, c.pos.Su.sign, 12)
    return when(a.length > 0 && b.length > 0, 'Su', ...a, ...b)
  },
  19: mahapurusha('Ju'),
  20: mahapurusha('Ve'),
  21: mahapurusha('Sa'),
  22: mahapurusha('Ma'),
  23: mahapurusha('Me'),
  // Mercury within 10° of the Sun is combust and does not form it (book's remark).
  24: c => {
    const d = Math.abs(c.pos.Me.lon - c.pos.Su.lon) % 360
    return when(c.conj('Me', 'Su') && Math.min(d, 360 - d) > 10, 'Me', 'Su')
  },
  25: c => {
    if (c.gender !== 'male' && c.gender !== 'female') return null
    const signs = [c.asc, c.pos.Su.sign, c.pos.Mo.sign]
    const ok = c.gender === 'male'
      ? c.isDay && signs.every(s => s % 2 === 1)
      : !c.isDay && signs.every(s => s % 2 === 0)
    return when(ok, 'Su', 'Mo')
  },
  26: c => {
    const ml = c.dispositor('Mo'), l1 = L(c, 1)
    const placed = isK(c.h(ml)) || c.greatFriendSign(ml)
    const powerfulInLagna = c.in(1).filter(c.strong)
    return when((ml === l1 || c.conj(ml, l1)) && placed && c.aspects(ml, c.asc) && powerfulInLagna.length > 0, ml, l1, ...powerfulInLagna)
  },
  27: c => {
    const l9 = L(c, 9)
    return when(c.strong(L(c, 1)) && (c.ownOrEx(l9) || c.mt(l9)) && isKT(c.h(l9)), L(c, 1), l9)
  },
  28: c => {
    const x = c.navLord(L(c, 10))
    return when(c.h(x) === 10 && c.exalted(x) && (x === L(c, 1) || c.conj(x, L(c, 1))), x, L(c, 1))
  },
  29: c => {
    const l9 = L(c, 9)
    for (const l of [L(c, 2), L(c, 5), L(c, 11)]) {
      const x = c.navLord(l)
      if (c.exalted(x) && (x === l9 || c.conj(x, l9))) return hit(x, l9, l)
    }
    return false
  },
  30: c => when(c.exalted(L(c, 1)) && c.exchange(L(c, 4), L(c, 10)), L(c, 1), L(c, 4), L(c, 10)),
  31: c => {
    const l7 = L(c, 7), l9 = L(c, 9), l10 = L(c, 10)
    return when(c.exalted(l7) && c.h(l7) === 10 && (l10 === l9 || c.conj(l10, l9)), l7, l9, l10)
  },
  32: malika(1), 33: malika(2), 34: malika(3), 35: malika(4), 36: malika(5), 37: malika(6),
  38: malika(7), 39: malika(8), 40: malika(9), 41: malika(10), 42: malika(11), 43: malika(12),
  44: c => when(kendraFrom(c, L(c, 5), L(c, 6)) && c.strong(L(c, 1)), L(c, 5), L(c, 6), L(c, 1)),
  45: c => {
    const l1 = L(c, 1)
    const ok = kendraFrom(c, 'Ve', l1) && kendraFrom(c, 'Ve', 'Ju') && kendraFrom(c, l1, 'Ju') && c.strong(L(c, 9))
    return when(ok, 'Ve', 'Ju', l1, L(c, 9))
  },
  46: c => {
    if (!c.strong(L(c, 1))) return false
    for (const p of SEVEN) {
      if (!c.exalted(p)) continue
      const x = c.navLord(p)
      if (isKT(c.h(x)) && (c.exalted(x) || c.friendlySign(x))) return hit(p, x, L(c, 1))
    }
    return false
  },
  47: c => {
    const l1 = L(c, 1)
    // Own or exaltation sign anywhere (the book's chart 34 has Mars in its own sign in the 2nd),
    // or a kendra/trikona in a friendly sign; a bare kendra/trikona in a hostile sign does not count.
    const good = (x: RGraha) => c.ownOrEx(x) || c.mt(x) || (isKT(c.h(x)) && (c.friendlySign(x) || c.greatFriendSign(x)))
    const d = c.dispositor(l1)
    const a = c.dispositor(d)
    if (good(a)) return hit(l1, d, a)
    const b = c.navLord(d)
    return when(good(b), l1, d, b)
  },
  48: c => {
    const l7 = L(c, 7), l11 = L(c, 11)
    // When the 7th lord is the Moon itself, the Moon in the 11th is enough (book's chart 35).
    return when(c.h(l7) === 11 && (l7 === 'Mo' || c.conj(l7, 'Mo')) && c.aspectsP(l11, l7), l7, 'Mo', l11)
  },
  49: c => {
    if (![2, 5].includes(c.h('Ju'))) return false
    const both = c.assoc('Ju', 'Me') && c.assoc('Ju', 'Ve')
    const sign = ['Me', 'Ve'].includes(SIGN_LORD[c.pos.Ju.sign])
    return when(both || sign, 'Ju', 'Me', 'Ve')
  },
  50: c => when(isK(c.h('Ve')) && isK(c.h('Ju')) && MOVABLE.includes(c.asc) && c.exalted('Sa') && isK(c.h('Sa')), 'Ve', 'Ju', 'Sa'),
  51: c => {
    const l2 = L(c, 2), l7 = L(c, 7), l1 = L(c, 1)
    const b = NATURAL_BENEFICS.filter(id => [8, 12].includes(nthFrom(c, l2, id)))
    if (b.length >= 2) return hit(l2, ...b)
    if (nthFrom(c, l7, 'Ju') === 4 && nthFrom(c, l7, 'Mo') === 9 && nthFrom(c, l7, 'Me') === 8) return hit(l7, 'Ju', 'Mo', 'Me')
    return when(nthFrom(c, l1, 'Su') === 4 && nthFrom(c, l1, 'Ve') === 10 && nthFrom(c, l1, 'Ma') === 11, l1, 'Su', 'Ve', 'Ma')
  },
  52: c => when(c.h('Ju') === 1 && c.h('Mo') === 7 && nthFrom(c, 'Mo', 'Su') === 8, 'Ju', 'Mo', 'Su'),
  53: c => {
    const ok = maleficsIn(c, 1).length > 0 && maleficsIn(c, 9).length > 0 &&
      maleficsIn(c, 5).length > 0 && beneficsIn(c, 5).length > 0 &&
      maleficsIn(c, 4).length > 0 && maleficsIn(c, 8).length > 0
    return when(ok, ...[1, 4, 5, 8, 9].flatMap(hh => c.in(hh)))
  },
  54: c => {
    const goodNav = (id: RGraha) => ['exalted', 'own', 'moolatrikona', 'friend', 'great_friend'].includes(c.navDignity(id))
    const goodSign = (id: RGraha) => c.ownOrEx(id) || c.mt(id) || c.friendlySign(id)
    const filled = (houses: number[], ok: (id: RGraha) => boolean) => {
      const used: RGraha[] = []
      for (const hh of houses) {
        const b = beneficsIn(c, hh).filter(ok)
        if (!b.length) return null
        used.push(...b)
      }
      return used
    }
    const a = filled([5, 6, 7], goodNav) ?? filled([1, 3, 11], goodSign)
    return a ? hit(...a) : false
  },
  55: c => when(FIXED.includes(c.asc) && c.exchange(L(c, 1), L(c, 11)) && c.h(L(c, 2)) === 10 && c.h(L(c, 10)) === 2,
    L(c, 1), L(c, 11), L(c, 2), L(c, 10)),
  56: c => {
    const l9 = L(c, 9)
    const b = c.benefics().filter(id => id !== 'Ju' && nthFrom(c, 'Ju', id) === 9)
    return when(nthFrom(c, l9, 'Ju') === 9 && b.length > 0 && c.h('Sa') === 10, 'Ju', l9, 'Sa', ...b)
  },
  57: c => {
    const a = c.navLord(L(c, 6)), b = c.navLord(L(c, 9))
    const withSun = (x: RGraha) => x === 'Su' || c.conj(x, 'Su')
    return when(withSun(a) && withSun(b) && FIXED.includes(c.asc) && c.aspects(L(c, 6), c.asc), a, b, 'Su', L(c, 6))
  },
  58: c => when(c.debilitated(L(c, 6)) && c.deepEx(L(c, 10)), L(c, 6), L(c, 10)),
  59: c => {
    const l11 = L(c, 11)
    return when(c.deepEx(l11) && (l11 === 'Ve' || c.conj(l11, 'Ve')) && kendraFrom(c, L(c, 1), l11), l11, 'Ve', L(c, 1))
  },
  60: c => {
    const l10 = L(c, 10)
    const ok = [3, 7, 11].includes(c.h(l10)) && (L(c, 1) === 'Ju' || c.assoc(L(c, 1), 'Ju')) &&
      c.exalted('Su') && c.strong('Su') && c.h('Mo') === 9
    return when(ok, l10, L(c, 1), 'Ju', 'Su', 'Mo')
  },
  61: c => when(c.h(L(c, 5)) === 9 && c.h(L(c, 9)) === 10 && c.h(L(c, 10)) === 5, L(c, 5), L(c, 9), L(c, 10)),
  62: c => {
    const l9 = L(c, 9), x = c.navLord(l9), l10 = L(c, 10)
    return when(c.h(l9) === 2 && c.h(x) === 2 && c.h(l10) === 2, l9, x, l10)
  },
  63: c => when(kendraFrom(c, L(c, 9), 'Ju') && kendraFrom(c, L(c, 11), 'Ve') &&
    (kendraFrom(c, L(c, 1), 'Me') || kendraFrom(c, L(c, 10), 'Me')), 'Ju', 'Ve', 'Me'),
  64: c => when(c.exchange(L(c, 5), L(c, 11)) && c.h('Mo') === 5, L(c, 5), L(c, 11), 'Mo'),
  65: c => when(c.h('Su') === 10 && c.h(L(c, 10)) === 3 && c.conj(L(c, 10), 'Sa'), 'Su', L(c, 10), 'Sa'),
  66: c => { const x = c.navLord('Mo'); return when(c.exalted(x) && c.isDay && c.waxing, 'Mo', x) },
  67: c => when(c.mt('Ju') && c.strong('Ju') && (L(c, 2) === 'Ju' || c.conj('Ju', L(c, 2))) && c.exalted(L(c, 1)), 'Ju', L(c, 2), L(c, 1)),
  68: c => when(fullMoon(c) && c.h('Mo') === 9 && c.conj('Mo', 'Ju') && c.conj('Mo', 'Ve') && c.pos.Me.nav === c.navAsc, 'Mo', 'Ju', 'Ve', 'Me'),
  69: c => when(trikonaFrom(c, 'Su', 'Mo') && trikonaFrom(c, 'Su', 'Ma') && trikonaFrom(c, 'Mo', 'Ma'), 'Su', 'Mo', 'Ma'),
  70: c => {
    const ok = SEVEN.every(id => c.h(id) === 5 || (id !== 'Su' && nthFrom(c, 'Su', id) === 5) || (id !== 'Mo' && nthFrom(c, 'Mo', id) === 5))
    return when(ok, ...SEVEN)
  },

  // ── Nabhasa (71–102) ──
  71: nabhasaSet(71), 72: nabhasaSet(72), 73: nabhasaSet(73), 74: nabhasaSet(74),
  75: nabhasaSet(75), 76: nabhasaSet(76), 77: nabhasaSet(77), 78: nabhasaSet(78),
  79: nabhasaSet(79), 80: nabhasaSet(80), 81: nabhasaSet(81), 82: nabhasaSet(82), 83: nabhasaSet(83),
  84: c => when(NATURAL_BENEFICS.every(id => [1, 7].includes(c.h(id))) && NATURAL_MALEFICS.every(id => [4, 10].includes(c.h(id))) &&
    everyOccupied(c, KENDRA), ...NATURAL_BENEFICS, ...NATURAL_MALEFICS),
  85: c => when(NATURAL_BENEFICS.every(id => [4, 10].includes(c.h(id))) && NATURAL_MALEFICS.every(id => [1, 7].includes(c.h(id))) &&
    everyOccupied(c, KENDRA), ...NATURAL_BENEFICS, ...NATURAL_MALEFICS),
  86: nabhasaSet(86), 87: nabhasaSet(87), 88: nabhasaSet(88), 89: nabhasaSet(89), 90: nabhasaSet(90),
  91: sankhya(7), 92: sankhya(6), 93: sankhya(5), 94: sankhya(4), 95: sankhya(3), 96: sankhya(2), 97: sankhya(1),
  98: nabhasaSet(98), 99: nabhasaSet(99), 100: nabhasaSet(100),
  101: c => {
    const kOcc = KENDRA.flatMap(k => c.inSeven(k))
    return when(kOcc.length > 0 && NATURAL_BENEFICS.every(id => isK(c.h(id))) && kOcc.every(id => NATURAL_BENEFICS.includes(id) || (id === 'Mo' && c.waxing)), ...NATURAL_BENEFICS)
  },
  102: c => {
    const kOcc = KENDRA.flatMap(k => c.inSeven(k))
    return when(kOcc.length > 0 && NATURAL_MALEFICS.every(id => isK(c.h(id))) && kOcc.every(id => NATURAL_MALEFICS.includes(id) || (id === 'Mo' && !c.waxing)), ...NATURAL_MALEFICS)
  },

  // ── Bad lords, reversal, body ──
  103: c => when(isDu(c.h(L(c, 10))), L(c, 10)),
  104: c => when(isDu(c.h(L(c, 11))), L(c, 11)),
  105: c => when(isDu(c.h(L(c, 6))), L(c, 6)),
  106: c => when(isDu(c.h(L(c, 8))), L(c, 8)),
  107: c => when(isDu(c.h(L(c, 12))), L(c, 12)),
  108: c => { const p = uniq([L(c, 1), 'Ju', 'Ve'] as RGraha[]).filter(id => isK(c.h(id))); return when(p.length > 0, ...p) },
  109: c => when(MOVABLE.includes(c.pos[L(c, 1)].sign) && aspectedByBenefic(c, L(c, 1)), L(c, 1)),
  // A benefic aspect on the Lagna lord cancels it (book's remark).
  110: c => { const l1 = L(c, 1); return when((withMalefic(c, l1) || c.h(l1) === 8) && !aspectedByBenefic(c, l1), l1) },
  111: c => {
    const l1 = L(c, 1)
    const bad = [L(c, 6), L(c, 8), L(c, 12)].filter(x => x !== l1 && c.h(x) === 1)
    if (c.h(l1) === 1 && bad.length) return hit(l1, ...bad)
    return when(c.weak(l1) && isKT(c.h(l1)), l1)
  },
  // Read as a dry sign that is also owned by a dry planet; "either" covers nine signs of twelve.
  112: c => { const l1 = L(c, 1); const s = c.pos[l1].sign; return when(DRY_SIGNS.includes(s) && DRY_PLANETS.includes(SIGN_LORD[s]), l1) },
  113: c => { const m = maleficsIn(c, 1); return when(DRY_PLANETS.includes(SIGN_LORD[c.navAsc]) && m.length > 0, ...m) },
  114: c => { const l1 = L(c, 1), x = c.navLord(l1); return when(WATERY_SIGNS.includes(c.pos[l1].sign) && WATERY_SIGNS.includes(c.pos[x].sign), l1, x) },
  115: c => when(c.h('Ju') === 1 || (c.aspects('Ju', c.asc) && WATERY_SIGNS.includes(c.pos.Ju.sign)), 'Ju'),
  116: c => {
    const b = beneficsIn(c, 1)
    if (WATERY_SIGNS.includes(c.asc) && b.length) return hit(...b)
    return when(WATERY_PLANETS.includes(L(c, 1)), L(c, 1))
  },
  117: c => { const l1 = L(c, 1), d = c.dispositor(l1); return when(MOVABLE.includes(c.pos[l1].sign) || MOVABLE.includes(c.pos[d].sign), l1, d) },

  // ── Wealth (118–153) ──
  118: c => when((c.sign(5) === 2 || c.sign(5) === 7) && c.h('Ve') === 5 && c.h('Sa') === 11, 'Ve', 'Sa'),
  119: c => when((c.sign(5) === 3 || c.sign(5) === 6) && c.h('Me') === 5 && c.h('Mo') === 11 && c.h('Ma') === 11, 'Me', 'Mo', 'Ma'),
  120: c => when((c.sign(5) === 10 || c.sign(5) === 11) && c.h('Sa') === 5 && c.h('Me') === 11 && c.h('Ma') === 11, 'Sa', 'Me', 'Ma'),
  121: c => when(c.sign(5) === 5 && c.h('Su') === 5 && c.h('Ju') === 11 && c.h('Mo') === 11, 'Su', 'Ju', 'Mo'),
  122: c => when((c.sign(5) === 9 || c.sign(5) === 12) && c.h('Ju') === 5 && c.h('Ma') === 11 && c.h('Mo') === 11, 'Ju', 'Ma', 'Mo'),
  123: c => when(c.asc === 5 && c.h('Su') === 1 && c.assoc('Ma', 'Su') && c.assoc('Ju', 'Su'), 'Su', 'Ma', 'Ju'),
  124: c => when(c.asc === 4 && c.h('Mo') === 1 && c.aspectsP('Ju', 'Mo') && c.aspectsP('Ma', 'Mo'), 'Mo', 'Ju', 'Ma'),
  125: c => when((c.asc === 1 || c.asc === 8) && c.h('Ma') === 1 && (['Mo', 'Ve', 'Sa'] as RGraha[]).every(x => c.assoc(x, 'Ma')), 'Ma', 'Mo', 'Ve', 'Sa'),
  126: c => when((c.asc === 3 || c.asc === 6) && c.h('Me') === 1 && c.assoc('Sa', 'Me') && c.assoc('Ve', 'Me'), 'Me', 'Sa', 'Ve'),
  127: c => when((c.asc === 9 || c.asc === 12) && c.h('Ju') === 1 && c.assoc('Me', 'Ju') && c.assoc('Ma', 'Ju'), 'Ju', 'Me', 'Ma'),
  128: c => when((c.asc === 2 || c.asc === 7) && c.h('Ve') === 1 && c.assoc('Sa', 'Ve') && c.assoc('Me', 'Ve'), 'Ve', 'Sa', 'Me'),
  129: c => when(c.h(L(c, 1)) === 2 && c.h(L(c, 2)) === 11 && c.h(L(c, 11)) === 1, L(c, 1), L(c, 2), L(c, 11)),
  130: c => {
    const l1 = L(c, 1)
    const best = c.strongest()
    const ok = (best ? best === l1 : c.strong(l1)) && isK(c.h(l1)) && (l1 === 'Ju' || c.conj(l1, 'Ju')) && c.ownVargas(L(c, 2)) >= 13
    return when(ok, l1, 'Ju', L(c, 2))
  },
  131: c => {
    const x = c.navLord(L(c, 1)), y = c.dispositor(x)
    const fromL2 = KENDRA.includes(nthFrom(c, L(c, 2), y)) || TRIKONA.includes(nthFrom(c, L(c, 2), y))
    return when(c.strong(y) && (fromL2 || c.ownOrEx(y)), x, y)
  },
  132: c => {
    const l1 = L(c, 1), l2 = L(c, 2)
    if (l1 !== l2 && (kendraFrom(c, l1, l2) || trikonaFrom(c, l1, l2))) return hit(l1, l2)
    const exWith = SEVEN.filter(id => id !== l2 && c.exalted(id) && c.conj(id, l2))
    return when(c.benefic(l2) && (c.deepEx(l2) || exWith.length > 0), l2, ...exWith)
  },
  133: c => {
    const l2 = L(c, 2), l1 = L(c, 1), l11 = L(c, 11)
    const kala = (() => {
      const sb = c.shadbala
      if (!sb) return c.strong(l2)
      const vals = SEVEN.map(id => sb[id]?.kalaBala).filter((v): v is number => v !== undefined)
      const mine = sb[l2]?.kalaBala
      if (mine === undefined || !vals.length) return c.strong(l2)
      return mine >= vals.reduce((a, b) => a + b, 0) / vals.length
    })()
    const together = (l1 === l2 || c.conj(l2, l1)) && (l11 === l2 || c.conj(l2, l11))
    return when(kala && together && isKT(c.h(l2)) && aspectedByBenefic(c, l2), l2, l1, l11)
  },
  134: c => {
    const l1 = L(c, 1), l2 = L(c, 2)
    if (!(l1 === l2 || c.conj(l1, l2))) return false
    const ben = c.benefics().filter(id => id !== l1 && id !== l2 && c.conj(id, l1) && NATURAL_BENEFICS.concat('Mo').includes(id))
    if (!ben.length) return false
    const owner = c.dispositor(l1)
    return when(c.h(owner) === 1 && c.strong(owner), l1, l2, owner, ...ben)
  },
  135: c => {
    const l2 = L(c, 2), l10 = L(c, 10), x = c.navLord(L(c, 1))
    return when((l2 === l10 || c.conj(l2, l10)) && isK(c.h(l2)) && c.aspectsP(x, l2), l2, l10, x)
  },
  136: c => {
    const l1 = L(c, 1), l2 = L(c, 2)
    return when(c.h(l1) === 3 && c.h(l2) === 3 && aspectedByBenefic(c, l1), l1, l2)
  },
  137: c => {
    const l3 = L(c, 3), l1 = L(c, 1)
    return when(c.h(l3) === 2 && (l3 === 'Ju' || c.conj(l3, 'Ju')) && (l1 === l3 || c.assoc(l1, l3)) && c.ownVargas(l1) >= 13, l3, 'Ju', l1)
  },
  138: c => { const l2 = L(c, 2), l4 = L(c, 4); return when(l2 === l4 || c.conj(l2, l4) || c.aspectsP(l4, l2), l2, l4) },
  139: c => {
    const l2 = L(c, 2), l5 = L(c, 5)
    return when(c.strong(l2) && (l2 === l5 || c.conj(l2, l5) || l2 === 'Ju' || c.conj(l2, 'Ju')) && c.ownVargas(L(c, 1)) >= 13, l2, l5, L(c, 1))
  },
  140: c => {
    const l2 = L(c, 2), l6 = L(c, 6), l1 = L(c, 1)
    return when(c.strong(l2) && (l2 === l6 || c.conj(l2, l6) || l2 === 'Ma' || c.conj(l2, 'Ma')) && c.strong(l1) && c.ownVargas(l1) >= 13, l2, l6, l1)
  },
  141: c => {
    const l2 = L(c, 2), l7 = L(c, 7)
    const withL7 = l2 === l7 || c.assoc(l2, l7)
    const withVe = l2 === 'Ve' || c.assoc(l2, 'Ve')
    return when(c.strong(l2) && withL7 && withVe && c.strong(L(c, 1)), l2, l7, 'Ve', L(c, 1))
  },
  142: c => {
    const p = c.inSeven(2)
    const l2 = L(c, 2), l11 = L(c, 11)
    return when(p.length >= 3 && (c.strong(l2) || c.ownOrEx(l2)) && (c.strong(l11) || c.ownOrEx(l11)), ...p, l2)
  },
  143: c => when(c.exchange(L(c, 1), L(c, 2)), L(c, 1), L(c, 2)),
  144: c => {
    const l12 = L(c, 12), l1 = L(c, 1), l7 = L(c, 7)
    return when(c.exchange(l12, l1) && (c.assoc(l7, l1) || c.assoc(l7, l12)), l12, l1, l7)
  },
  145: c => {
    const l6 = L(c, 6), l1 = L(c, 1)
    return when(c.exchange(l6, l1) && (c.aspectsP(L(c, 2), 'Mo') || c.aspectsP(L(c, 7), 'Mo')), l6, l1, 'Mo')
  },
  146: c => when(c.h('Ke') === 1 && c.h('Mo') === 1, 'Ke', 'Mo'),
  147: c => {
    const l1 = L(c, 1)
    const by = [L(c, 2), L(c, 7)].filter(x => x !== l1 && c.assoc(x, l1))
    return when(c.h(l1) === 8 && by.length > 0, l1, ...by)
  },
  148: c => {
    const l1 = L(c, 1)
    const by = [L(c, 2), L(c, 7)].filter(x => x !== l1 && c.assoc(x, l1))
    return when(isDu(c.h(l1)) && withMalefic(c, l1) && by.length > 0, l1, ...by)
  },
  149: c => {
    const l1 = L(c, 1)
    const bad = [L(c, 6), L(c, 8), L(c, 12)].filter(x => x !== l1 && c.conj(x, l1))
    return when(bad.length > 0 && aspectedByMalefic(c, l1), l1, ...bad)
  },
  150: c => {
    const l5 = L(c, 5)
    const bad = [L(c, 6), L(c, 8), L(c, 12)].filter(x => x !== l5 && c.conj(x, l5))
    return when(bad.length > 0 && !aspectedByBenefic(c, l5) && !withBenefic(c, l5), l5, ...bad)
  },
  151: c => {
    const l5 = L(c, 5)
    const by = [2, 6, 7, 8, 12].map(n => L(c, n)).filter(x => x !== l5 && c.aspectsP(x, l5))
    return when([6, 10].includes(c.h(l5)) && by.length > 0, l5, ...by)
  },
  152: c => {
    const own9or10 = (id: RGraha) => [9, 10].some(n => L(c, n) === id)
    const m = (['Su', 'Ma', 'Sa', 'Ra', 'Ke'] as RGraha[]).filter(id => c.h(id) === 1 && !own9or10(id))
    const marakas = [L(c, 2), L(c, 7)]
    const hitM = m.filter(id => marakas.some(k => k !== id && c.assoc(k, id)))
    return when(hitM.length > 0, ...hitM, ...marakas)
  },
  153: c => {
    const l1 = L(c, 1), ln = SIGN_LORD[c.navAsc]
    const touched = (x: RGraha) => [L(c, 2), L(c, 7)].some(k => k !== x && c.assoc(k, x))
    return when(isDu(c.h(l1)) && isDu(c.h(ln)) && touched(l1) && touched(ln), l1, ln)
  },

  // ── Speech, intellect of speech, eyes (154–176) ──
  154: c => {
    const l2 = L(c, 2)
    if (isKT(c.h(l2)) && withBenefic(c, l2)) return hit(l2)
    return when(c.exalted(l2) && (l2 === 'Ju' || c.conj(l2, 'Ju')), l2, 'Ju')
  },
  155: c => {
    const l2 = L(c, 2)
    const jv = (['Ju', 'Ve'] as RGraha[]).filter(id => c.ownVargas(id) >= 5)
    return when(isK(c.h(l2)) && c.paramochha(l2) && c.ownVargas(l2) >= 6 && jv.length > 0, l2, ...jv)
  },
  156: c => { const x = c.navLord('Su'); return when(c.ownVargas(x) >= 13 && c.h(x) === 2, 'Su', x) },
  157: c => {
    const l2 = L(c, 2)
    const inK = c.malefics().filter(id => isK(c.h(id)))
    const inT = c.malefics().filter(id => isT(c.h(id)))
    return when(['Sa', 'Ma'].includes(c.dispositor(l2)) && inK.length > 0 && inT.length > 0, l2, ...inK, ...inT)
  },
  158: c => {
    const l2 = L(c, 2)
    if (c.h(l2) === 10 && withMalefic(c, l2)) return hit(l2)
    const m = mandiHouse(c)
    if (m === undefined) return null
    return when(c.h('Su') === 2 && m === 2, 'Su')
  },
  159: c => when(nthFrom(c, 'Su', 'Me') === 2 && nthFrom(c, 'Me', 'Mo') === 11 && [5, 9].includes(nthFrom(c, 'Mo', 'Ju')), 'Me', 'Su', 'Mo', 'Ju'),
  160: c => when([5, 9].includes(nthFrom(c, 'Ve', 'Ju')) && nthFrom(c, 'Ju', 'Mo') === 5 && kendraFrom(c, 'Mo', 'Su'), 'Ju', 'Ve', 'Mo', 'Su'),
  161: c => {
    const set = [1, 2, 4, 5, 7, 9, 10]
    const jupOk = c.ownOrEx('Ju') || c.mt('Ju') || c.friendlySign('Ju')
    return when((['Ju', 'Ve', 'Me'] as RGraha[]).every(id => set.includes(c.h(id))) && jupOk, 'Ju', 'Ve', 'Me')
  },
  162: c => when(c.h('Ju') === 1 && isK(c.h('Mo')) && nthFrom(c, 'Mo', 'Ra') === 2 && nthFrom(c, 'Ra', 'Su') === 3 && nthFrom(c, 'Ra', 'Ma') === 3,
    'Ju', 'Mo', 'Ra', 'Su', 'Ma'),
  163: c => { const l2 = L(c, 2); return when(c.h(l2) === 8 && (l2 === 'Ju' || c.conj(l2, 'Ju')), l2, 'Ju') },
  164: c => {
    const l10 = L(c, 10), l6 = L(c, 6), l2 = L(c, 2)
    if (c.h(l10) === 1 && c.h(l6) === 1 && c.h(l2) === 1) return hit(l10, l6, l2)
    const neechamsa = (id: RGraha) => debilitationSign(id) === c.pos[id].nav
    return when(neechamsa(l10) && neechamsa(l6), l10, l6)
  },
  165: c => {
    if (c.h('Me') === 2 && c.h('Mo') === 2) return hit('Me', 'Mo')
    return when(c.h(L(c, 1)) === 2 && c.h(L(c, 2)) === 2 && c.h('Su') === 2, L(c, 1), L(c, 2), 'Su')
  },
  166: c => {
    const l2 = L(c, 2)
    if (isK(c.h(l2)) && aspectedByBenefic(c, l2)) return hit(l2)
    const b = beneficsIn(c, 2)
    return when(b.length > 0, ...b)
  },
  167: c => {
    const l2 = L(c, 2), kl = kendraSignLord(c, l2)
    return when(isK(c.h(l2)) && (c.ownOrEx(l2) || c.friendlySign(l2)) && c.ownVargas(kl) >= 4, l2, kl)
  },
  168: c => {
    const l2 = L(c, 2), m = maleficsIn(c, 2)
    return when(m.length > 0 && (withMalefic(c, l2) || c.debilitated(l2)), l2, ...m)
  },
  169: c => {
    const l2 = L(c, 2)
    if (!c.malefic(l2)) return false
    const badNav = ['enemy', 'great_enemy', 'debilitated'].includes(c.navDignity(l2))
    const navMalefics = (Object.keys(c.pos) as RGraha[]).filter(id => id !== l2 && c.malefic(id) && c.pos[id].nav === c.pos[l2].nav)
    if (badNav && navMalefics.length) return hit(l2, ...navMalefics)
    const m = mandiHouse(c)
    if (m === undefined) return null
    return when(c.h(l2) === m, l2)
  },
  170: c => {
    const l2 = L(c, 2)
    const by = (['Ju', 'Ve'] as RGraha[]).filter(x => c.aspectsP(x, l2))
    return when(c.strong(l2) && c.ownVargas(l2) >= 13 && by.length > 0, l2, ...by)
  },
  171: c => {
    const l2 = L(c, 2)
    return when(c.ownVargas(l2) >= 13 && (l2 === 'Ju' || c.assoc('Ju', l2)) && (l2 === 'Me' || c.assoc('Me', l2)), l2, 'Ju', 'Me')
  },
  172: c => {
    const l2 = L(c, 2)
    const low = c.debilitated(l2) || ['enemy', 'great_enemy'].includes(c.navDignity(l2))
    const by = SEVEN.filter(id => id !== l2 && c.debilitated(id) && c.aspectsP(id, l2))
    return when(low && by.length > 0, l2, ...by)
  },
  173: c => {
    if (L(c, 2) === 'Sa') return hit('Sa')
    if (c.conj('Sa', L(c, 2))) return hit('Sa', L(c, 2))
    return when(c.debilitated('Sa') && c.aspects('Sa', c.sign(2)), 'Sa')
  },
  174: c => { const m = mandiHouse(c); if (m === undefined) return null; return when(c.h('Ra') === 2 && m === 2, 'Ra') },
  175: c => {
    const l2 = L(c, 2)
    const clean = beneficsIn(c, 2).length === 0 && !houseAspectedBy(c, 2, c.benefic)
    return when(c.malefic(l2) && c.cruelNav(l2) && clean, l2)
  },
  176: c => {
    const l2 = L(c, 2), m = maleficsIn(c, 2)
    return when(m.length > 0 && houseAspectedBy(c, 2, c.malefic) && c.cruelNav(l2) && aspectedByMalefic(c, l2), l2, ...m)
  },

  // ── Brothers and courage (177–186) ──
  177: c => {
    const l3 = L(c, 3)
    if (c.strong(l3) && (withBenefic(c, l3) || aspectedByBenefic(c, l3))) return hit(l3)
    if (c.strong('Ma') && (withBenefic(c, 'Ma') || aspectedByBenefic(c, 'Ma'))) return hit('Ma')
    // The 3rd house must also be "otherwise strong": its lord not weak.
    const b = beneficsIn(c, 3)
    return when((b.length > 0 || houseAspectedBy(c, 3, c.benefic)) && !c.weak(l3) && c.strong(l3), l3, ...b)
  },
  178: c => { const l3 = L(c, 3); return when(c.h('Ma') === 8 && c.h(l3) === 8 && aspectedByMalefic(c, 'Ma') && aspectedByMalefic(c, l3), 'Ma', l3) },
  179: c => { const l3 = L(c, 3); return when(c.h('Me') === 3 && (l3 === 'Mo' || c.conj(l3, 'Mo')) && c.conj('Ma', 'Sa'), 'Me', l3, 'Mo', 'Ma', 'Sa') },
  180: c => {
    const l3 = L(c, 3)
    return when(isK(c.h(l3)) && c.exalted('Ma') && c.conj('Ma', 'Ju') && trikonaFrom(c, l3, 'Ma'), l3, 'Ma', 'Ju')
  },
  181: c => when(c.conj(L(c, 12), 'Ma') && c.h('Mo') === 3 && c.conj('Mo', 'Ju') && !c.assoc('Ve', 'Mo') && !c.assoc('Ve', 'Ju'), L(c, 12), 'Ma', 'Mo', 'Ju'),
  182: c => {
    const l3 = L(c, 3)
    return when(c.beneficNav(l3) && (withBenefic(c, l3) || aspectedByBenefic(c, l3)) && BENEFIC_SIGN_LORDS.includes(SIGN_LORD[c.pos.Ma.sign]), l3, 'Ma')
  },
  183: c => {
    const a = c.navLord(L(c, 3)), b = c.navLord(a)
    // "Joins his own vargas": in own sign (rasi or navamsa) and own in at least three of the sixteen.
    return when((c.ownSign(b) || SIGN_LORD[c.pos[b].nav] === b) && c.ownVargas(b) >= 3, L(c, 3), a, b)
  },
  184: c => {
    const l3 = L(c, 3)
    const movable = MOVABLE.includes(c.pos[l3].sign) || MOVABLE.includes(c.pos[l3].nav)
    return when(c.exalted(l3) && withMalefic(c, l3) && movable, l3)
  },
  185: c => {
    const l3 = L(c, 3), d = c.dispositor(l3)
    return when(FIXED.includes(c.pos[l3].sign) && FIXED.includes(c.pos[l3].nav) && c.cruelD60(l3) && c.debilitated(d), l3, d)
  },
  186: c => {
    const l3 = L(c, 3)
    return when(BENEFIC_SIGN_LORDS.includes(SIGN_LORD[c.sign(3)]) && houseAspectedBy(c, 3, c.benefic) && c.beneficNav(l3), l3)
  },

  // ── House, relatives, mother (187–210) ──
  187: c => { const l4 = L(c, 4); return when(withBenefic(c, l4) && isKT(c.h(l4)), l4) },
  188: c => {
    const l4 = L(c, 4), l10 = L(c, 10)
    const set = uniq([l4, l10, 'Sa', 'Ma'] as RGraha[])
    return when(set.every(x => c.pos[x].sign === c.pos[l4].sign), ...set)
  },
  189: c => {
    const l1 = L(c, 1), l7 = L(c, 7)
    return when([1, 4].includes(c.h(l1)) && c.h(l7) === c.h(l1) && aspectedByBenefic(c, l1), l1, l7)
  },
  190: c => { const l9 = L(c, 9), l4 = L(c, 4); return when(isK(c.h(l9)) && (c.ownOrEx(l4) || c.mt(l4)), l9, l4) },
  191: c => { const l4 = L(c, 4); return when(c.h(l4) === 12 && aspectedByMalefic(c, l4), l4) },
  192: c => { const x = c.navLord(L(c, 4)); return when(c.h(x) === 12, L(c, 4), x) },
  193: c => {
    const l4 = L(c, 4)
    return when(c.benefic(l4) && c.benefics().some(b => b !== l4 && c.aspectsP(b, l4)) && c.h('Me') === 1, l4, 'Me')
  },
  194: c => {
    const l4 = L(c, 4)
    if (l4 === 'Ju' || c.assoc('Ju', l4)) return hit('Ju', l4)
    return when(c.h('Ju') === 4 || c.aspects('Ju', c.sign(4)), 'Ju')
  },
  // The remarks read the three circumstances together: malefic company and a bad amsa or sign.
  195: c => { const l4 = L(c, 4); return when(withMalefic(c, l4) && (c.cruelD60(l4) || c.enemySign(l4) || c.debilitated(l4)), l4) },
  196: c => { const b = beneficsIn(c, 4); return when(b.length > 0 && c.exalted(L(c, 4)) && c.strong('Mo'), ...b, L(c, 4), 'Mo') },
  197: c => { const x = c.navLord(L(c, 4)); return when(c.strong(x) && isK(c.h(x)) && kendraFrom(c, 'Mo', x), L(c, 4), x) },
  // Evil planets: Mars, Saturn, Rahu, Ketu (aspects: Mars and Saturn). Jupiter joining or aspecting
  // the Moon holds it off (book's remark), so it is not counted then.
  198: c => {
    const evil: RGraha[] = ['Ma', 'Sa', 'Ra', 'Ke']
    const s = c.pos.Mo.sign
    const side = (n: number) => evil.some(m => count(s, c.pos[m].sign) === n)
    const by = evil.filter(m => c.conj(m, 'Mo') || ((m === 'Ma' || m === 'Sa') && c.aspectsP(m, 'Mo')))
    const hemmed = side(2) && side(12)
    if (c.conj('Ju', 'Mo') || c.aspectsP('Ju', 'Mo')) return false
    return when(hemmed || by.length > 0, 'Mo', ...by)
  },
  199: c => { const a = c.navLord(L(c, 4)), b = c.navLord(a); return when(isDu(c.h(b)), L(c, 4), a, b) },
  200: c => {
    const kv = (['Mo', 'Ve'] as RGraha[]).filter(id => isK(c.h(id)) && (withMalefic(c, id) || aspectedByMalefic(c, id)))
    const m = maleficsIn(c, 4)
    return when(kv.length > 0 && m.length > 0, ...kv, ...m)
  },
  201: c => {
    const l7 = L(c, 7)
    const together = (l7 === 'Ve' || c.conj(l7, 'Ve')) && c.h('Ve') === 4
    const afflicted = withMalefic(c, 'Ve') || aspectedByMalefic(c, 'Ve') || (c.cruelD60(l7) && c.cruelD60('Ve'))
    return when(together && afflicted, l7, 'Ve')
  },
  202: c => {
    const l4 = L(c, 4), m = maleficsIn(c, 4)
    return when(m.length > 0 && (withMalefic(c, l4) || aspectedByMalefic(c, l4) || hemmedByMalefics(c, l4)), l4, ...m)
  },
  203: c => {
    const l10 = L(c, 10)
    const ok = (['Sa', 'Ma', 'Ra'] as RGraha[]).every(id => c.h(id) === 4) && c.malefic(l10) && c.h(l10) === 4 && aspectedByMalefic(c, l10)
    return when(ok, 'Sa', 'Ma', 'Ra', l10)
  },
  204: c => {
    const l4 = L(c, 4)
    const m = mandiHouse(c)
    const base = (l4 === 'Sa' || c.conj(l4, 'Sa')) && c.conj(l4, 'Ra') && aspectedByMalefic(c, l4)
    if (!base) return false
    if (m === undefined) return null
    return when(c.h(l4) === m, l4, 'Sa', 'Ra')
  },
  205: c => {
    // The remarks put the weight on the 4th lord: not with Rahu or Saturn unless Jupiter aspects.
    const l4 = L(c, 4)
    const tainted = (c.conj(l4, 'Ra') || (l4 !== 'Sa' && c.conj(l4, 'Sa'))) && !c.aspectsP('Ju', l4) && !c.conj('Ju', l4)
    if (tainted) return false
    const b = beneficsIn(c, 4)
    if (b.length) return hit(...b)
    const good = c.in(4).filter(id => c.ownOrEx(id) || c.mt(id) || c.friendlySign(id))
    return when(good.length > 0, ...good)
  },
  206: c => {
    const l1 = L(c, 1)
    return when(c.h(l1) === 4 && (withBenefic(c, l1) || aspectedByBenefic(c, l1) || c.ownVargas(l1) >= 3), l1)
  },
  207: c => when(L(c, 1) === 'Me' && L(c, 4) === 'Me' && (withMalefic(c, 'Me') || aspectedByMalefic(c, 'Me')), 'Me'),
  208: c => {
    const l1 = L(c, 1), l4 = L(c, 4)
    if (l1 === l4) return hit(l1)
    // Friends both ways: natural friends of each other, or each a temporal friend and not a natural enemy.
    const nat = (a: RGraha, b: RGraha) => !!NATURAL_FRIENDS[a]?.includes(b)
    const mutual = (nat(l1, l4) && nat(l4, l1)) || (c.friends(l1, l4) && c.friends(l4, l1) && (nat(l1, l4) || nat(l4, l1)))
    return when(mutual, l1, l4)
  },
  209: c => when([4, 11, 9].includes(c.h(L(c, 1))), L(c, 1)),
  210: c => {
    const l4 = L(c, 4)
    if (!c.exalted(l4)) return false
    const owner = SIGN_LORD[exaltationSign(l4) ?? 1]
    return when(isKT(c.h(owner)), l4, owner)
  },

  // ── Children and intellect (211–235) ──
  211: c => { const set = uniq(['Ju', L(c, 1), L(c, 7), L(c, 5)] as RGraha[]); return when(set.every(c.weak), ...set) },
  212: c => {
    if (c.h('Ra') !== 5) return false
    return when(c.aspectsP('Ma', 'Ra') || SIGN_LORD[c.sign(5)] === 'Ma', 'Ra', 'Ma')
  },
  213: c => {
    const l5 = L(c, 5)
    return when(c.conj(l5, 'Ra') && c.h('Sa') === 5 && c.assoc('Mo', 'Sa'), l5, 'Ra', 'Sa', 'Mo')
  },
  214: c => when(c.conj('Ju', 'Ma') && c.h('Ra') === 1 && isDu(c.h(L(c, 5))), 'Ju', 'Ma', 'Ra', L(c, 5)),
  215: c => when(SIGN_LORD[c.sign(5)] === 'Ma' && c.h('Ra') === 5 && c.assoc('Me', 'Ra'), 'Ra', 'Me'),
  216: c => {
    if (c.h('Su') !== 5) return false
    return when(c.pos.Su.sign === 7 || [10, 11].includes(c.pos.Su.nav) || hemmedByMalefics(c, 'Su'), 'Su')
  },
  217: c => {
    const l8 = L(c, 8), l5 = L(c, 5), l4 = L(c, 4)
    return when(c.h(l8) === 5 && c.h(l5) === 8 && c.h('Mo') === 6 && c.h(l4) === 6, l8, l5, 'Mo', l4)
  },
  218: c => {
    const l3 = L(c, 3)
    return when(c.h(L(c, 1)) === 8 && c.h(L(c, 5)) === 8 && c.h(l3) === 5 && c.h('Ma') === 5 && c.h('Ra') === 5, L(c, 1), L(c, 5), l3, 'Ma', 'Ra')
  },
  219: c => when(c.h('Su') === 5 && c.h('Sa') === 5 && c.h('Mo') === 7 && !c.waxing && c.h('Ra') === 1 && c.h('Ju') === 12, 'Su', 'Sa', 'Mo', 'Ra', 'Ju'),
  220: c => when(c.h('Ra') === 5 && SIGN_LORD[c.pos.Ra.nav] !== 'Sa', 'Ra'),
  221: c => {
    const l7 = L(c, 7)
    for (const p of SEVEN) {
      if (p === l7 || !c.conj(p, l7)) continue
      const x = c.navLord(p)
      if ([1, 2, 5].includes(c.h(x))) return hit(l7, p, x)
    }
    return false
  },
  222: c => {
    const l1 = L(c, 1)
    return when(c.h('Ma') === 5 && c.h('Sa') === 5 && [3, 6].includes(c.pos[l1].sign) && (l1 === 'Me' || c.assoc('Me', l1)), 'Ma', 'Sa', l1, 'Me')
  },
  223: c => {
    const m = (['Ma', 'Sa'] as RGraha[]).filter(id => c.h(id) === 5)
    return when(c.h(L(c, 7)) === 11 && withBenefic(c, L(c, 5)) && m.length > 0, L(c, 7), L(c, 5), ...m)
  },
  224: c => when(isDu(c.h(L(c, 5))), L(c, 5)),
  225: c => when(isKT(c.h(L(c, 5))), L(c, 5)),
  226: c => {
    const good = (isKT(c.h('Su')) || c.h('Su') === 11) && !c.debilitated('Su')
    return when(L(c, 5) === 'Ju' && good, 'Ju', 'Su')
  },
  227: c => when(c.h('Ju') === 5 && (L(c, 5) === 'Ve' || c.conj(L(c, 5), 'Ve')), 'Ju', L(c, 5), 'Ve'),
  228: c => when(c.h('Ju') === 9 && nthFrom(c, 'Ju', 'Ve') === 9 && (L(c, 1) === 'Ve' || c.conj('Ve', L(c, 1))), 'Ju', 'Ve', L(c, 1)),
  229: c => when(c.h('Ra') === 5 && withMalefic(c, L(c, 5)) && c.debilitated('Ju'), 'Ra', L(c, 5), 'Ju'),
  230: c => {
    // A malefic in the 5th from the Lagna; from Jupiter, a malefic there or the aspect of Mars or
    // Saturn (the book's chart 103 counts Saturn's aspect on the 5th from Jupiter).
    const sign5Ju = ((c.pos.Ju.sign - 1 + 4) % 12) + 1
    const fromJu = [...c.malefics().filter(id => nthFrom(c, 'Ju', id) === 5), ...(['Ma', 'Sa'] as RGraha[]).filter(m => c.aspects(m, sign5Ju))]
    const fromLagna = maleficsIn(c, 5)
    return when(fromJu.length > 0 && fromLagna.length > 0, 'Ju', ...fromJu, ...fromLagna)
  },
  231: c => {
    const l5 = L(c, 5)
    return when(c.benefic(l5) && (c.benefics().some(b => b !== l5 && c.aspectsP(b, l5)) || BENEFIC_SIGN_LORDS.includes(c.dispositor(l5))), l5)
  },
  // Conjunction with a natural benefic counts as well as aspect (book's remark).
  232: c => { const l5 = L(c, 5), x = c.navLord(l5); return when(c.benefic(l5) && (aspectedByBenefic(c, x) || withBenefic(c, x)), l5, x) },
  233: c => {
    const l1 = L(c, 1)
    return when((withMalefic(c, l1) || aspectedByMalefic(c, l1)) && c.h('Sa') === 5 && c.aspectsP('Sa', l1), l1, 'Sa')
  },
  234: c => {
    const ownNav = SIGN_LORD[c.pos.Ju.nav] === 'Ju'
    const mridu = (() => {
      const deg = c.pos.Ju.deg, odd = c.pos.Ju.sign % 2 === 1
      return odd ? deg >= 9 && deg < 9.5 : deg >= 20.5 && deg < 21
    })()
    if (ownNav && mridu) return hit('Ju')
    return when(c.ownVargas('Ju') >= 4 && aspectedByBenefic(c, 'Ju'), 'Ju')
  },
  235: c => {
    if (c.h('Ju') === 5 && c.h('Ve') === 5) return hit('Ju', 'Ve')
    if (c.h('Me') === 5) return hit('Me')
    const b = beneficsIn(c, 5)
    return when(BENEFIC_SIGN_LORDS.includes(SIGN_LORD[c.sign(5)]) && b.length > 0, ...b)
  },

  // ── Marriage, fortune, fame (236–244) ──
  236: c => when([L(c, 10), L(c, 2), L(c, 7)].every(x => c.h(x) === 10), L(c, 10), L(c, 2), L(c, 7)),
  237: c => {
    const l5 = L(c, 5), l7 = L(c, 7), l6 = L(c, 6)
    const joined = (x: RGraha) => x === l6 || c.conj(x, l6)
    return when(c.strong(l5) && c.strong(l7) && joined(l5) && joined(l7) && aspectedByBenefic(c, l6), l5, l7, l6)
  },
  238: c => { const l1 = L(c, 1), l7 = L(c, 7); return when(l1 !== l7 && c.assoc(l1, l7), l1, l7) },
  239: c => {
    const l7 = L(c, 7)
    for (const x of uniq([l7, 'Ve'] as RGraha[])) {
      const by = (['Ju', 'Me'] as RGraha[]).filter(b => b !== x && c.assoc(b, x))
      if (by.length) return hit(x, ...by)
    }
    return false
  },
  240: c => when(c.h(L(c, 7)) === 4 && (L(c, 7) === 'Ve' || c.conj(L(c, 7), 'Ve')), L(c, 7), 'Ve'),
  241: c => {
    const b = c.benefics().filter(id => [1, 3, 5].includes(c.h(id)) && c.strong(id) && c.aspects(id, c.sign(9)))
    return when(b.length > 0, ...b)
  },
  242: c => when(isDu(c.h('Su')) && c.h(L(c, 8)) === 9 && c.h(L(c, 12)) === 1 && c.h(L(c, 6)) === 5, 'Su', L(c, 8), L(c, 12), L(c, 6)),
  243: c => { const l9 = L(c, 9), b = beneficsIn(c, 9); return when(c.exalted(l9) && aspectedByBenefic(c, l9) && b.length > 0, l9, ...b) },
  244: c => {
    if (c.h('Su') !== 10 || c.h('Sa') !== 10) return false
    const bad = (id: RGraha) => c.cruelNav(id) || c.cruelD60(id) || aspectedByMalefic(c, id)
    return when(bad('Su') && bad('Sa'), 'Su', 'Sa')
  },

  // ── Raja yogas (245–263) ──
  245: c => { const p = SEVEN.filter(id => isK(c.h(id)) && (c.ownOrEx(id) || c.mt(id))); return when(p.length >= 3, ...p) },
  246: c => {
    const p = (['Ma', 'Me', 'Ju', 'Ve', 'Sa'] as RGraha[]).filter(id =>
      isKT(c.h(id)) && ((c.debilitated(id) && !c.pos[id].isCombust) || c.pos[id].isRetro))
    return when(p.length > 0, ...p)
  },
  247: c => { const p = SEVEN.filter(c.digbala); return when(p.length >= 2, ...p) },
  248: c => {
    const ex = SEVEN.filter(id => c.exalted(id) && debilitationSign(id) !== c.pos[id].nav && !c.cruelD60(id))
    return when(c.asc === 11 && c.h('Ve') === 1 && ex.length >= 4, 'Ve', ...ex)
  },
  249: c => when(c.h('Mo') === 1 && c.h('Ju') === 4 && c.h('Ve') === 10 && (c.ownOrEx('Sa') || c.mt('Sa')), 'Mo', 'Ju', 'Ve', 'Sa'),
  250: c => {
    for (const p of SEVEN) {
      if (!c.debilitated(p)) continue
      const s = c.pos[p].sign
      const cands = uniq([SIGN_LORD[s], ...SEVEN.filter(id => exaltationSign(id) === s)])
      const ok = cands.filter(x => isK(c.h(x)) || kendraFrom(c, 'Mo', x))
      if (ok.length) return hit(p, ...ok)
    }
    return false
  },
  251: c => when(isK(c.h('Mo')) && c.h('Mo') !== 1 && c.aspectsP('Ju', 'Mo') && c.strong('Mo'), 'Mo', 'Ju'),
  252: c => { const p = SEVEN.filter(id => c.debilitated(id) && exaltationSign(id) === c.pos[id].nav); return when(p.length > 0, ...p) },
  253: c => when(c.h('Ju') === 1 && isK(c.h('Me')) && (L(c, 9) === 'Ju' || c.aspectsP(L(c, 9), 'Ju')) && (L(c, 11) === 'Me' || c.aspectsP(L(c, 11), 'Me')),
    'Ju', 'Me', L(c, 9), L(c, 11)),
  254: c => when((c.exalted('Sa') || c.mt('Sa')) && isKT(c.h('Sa')) && (L(c, 10) === 'Sa' || c.aspectsP(L(c, 10), 'Sa')), 'Sa', L(c, 10)),
  255: c => when(c.conj('Mo', 'Ma') && [2, 3].includes(c.h('Mo')) && c.h('Ra') === 5, 'Mo', 'Ma', 'Ra'),
  256: c => {
    const l10 = L(c, 10)
    const nav = c.navDignity(l10)
    return when(c.h(l10) === 9 && ['exalted', 'friend', 'great_friend'].includes(nav) && c.ownVargas(l10) >= 3, l10)
  },
  257: c => when(c.h('Ju') === 5 && kendraFrom(c, 'Mo', 'Ju') && FIXED.includes(c.asc) && c.h(L(c, 1)) === 10, 'Ju', 'Mo', L(c, 1)),
  258: c => { const x = c.navLord('Mo'); return when(isKT(c.h(x)) || KENDRA.includes(nthFrom(c, 'Me', x)) || TRIKONA.includes(nthFrom(c, 'Me', x)), 'Mo', x) },
  259: c => when(c.asc === 2 && c.h('Mo') === 1 && c.h('Sa') === 10 && c.h('Su') === 4 && c.h('Ju') === 7, 'Mo', 'Sa', 'Su', 'Ju'),
  260: c => {
    if (!MOVABLE.includes(c.asc) || !MOVABLE.includes(c.pos[L(c, 1)].sign)) return false
    for (const p of SEVEN) {
      if (!c.debilitated(p)) continue
      const x = c.navLord(p)
      if (isKT(c.h(x))) return hit(p, x, L(c, 1))
    }
    return false
  },
  261: c => {
    const l1 = L(c, 1)
    const deb = SEVEN.filter(id => id !== l1 && c.debilitated(id) && c.conj(id, l1))
    const tenth = c.h('Ra') === 10 && c.h('Sa') === 10 && (L(c, 9) === 'Sa' || c.aspectsP(L(c, 9), 'Sa'))
    return when(deb.length > 0 && tenth, l1, ...deb, 'Ra', 'Sa', L(c, 9))
  },
  262: c => {
    const lords = uniq([L(c, 11), L(c, 9), L(c, 2)]).filter(x => kendraFrom(c, 'Mo', x))
    const juLord = [2, 5, 11].some(n => L(c, n) === 'Ju')
    return when(lords.length > 0 && juLord, ...lords, 'Ju')
  },
  263: c => {
    const p = (['Ju', 'Me', 'Ve', 'Mo'] as RGraha[]).filter(id =>
      c.h(id) === 9 && !c.pos[id].isCombust && SEVEN.some(f => f !== id && c.friends(id, f) && c.assoc(f, id)))
    return when(p.length > 0, ...p)
  },

  // ── Disease, danger, death (264–300) ──
  264: c => {
    const purishaka = (id: RGraha) => {
      const odd = c.pos[id].sign % 2 === 1
      const part = Math.floor(c.pos[id].deg * 2) + 1
      return (odd ? part : 61 - part) === 12
    }
    if (c.h('Ma') === 3 && purishaka('Ma')) return hit('Ma')
    const m = mandiHouse(c)
    if (m === undefined) return null
    return when(m === 3 && c.h('Ra') === 3, 'Ra')
  },
  265: c => { const l6 = L(c, 6); return when(c.malefic(l6) && [1, 8, 10].includes(c.h(l6)), l6) },
  266: c => when(c.h('Me') === 1 && [L(c, 6), L(c, 8)].every(x => c.h(x) === 1), 'Me', L(c, 6), L(c, 8)),
  267: c => when(c.h(L(c, 7)) === 6 && (L(c, 7) === 'Ve' || c.conj(L(c, 7), 'Ve')), L(c, 7), 'Ve'),
  268: c => {
    const l1 = L(c, 1)
    const withBoth = (x: RGraha) => x === l1 || c.conj(x, l1)
    return when([4, 12].includes(c.h(l1)) && withBoth('Ma') && withBoth('Me'), l1, 'Ma', 'Me')
  },
  269: c => when(c.h('Ju') === 6 && c.conj('Ju', 'Sa') && c.conj('Ju', 'Mo'), 'Ju', 'Sa', 'Mo'),
  270: c => {
    if (!(c.h('Ra') === 6 && c.h(L(c, 1)) === 8)) return false
    const m = mandiHouse(c)
    if (m === undefined) return null
    return when(isK(m), 'Ra', L(c, 1))
  },
  271: c => {
    const l1 = L(c, 1), l6 = L(c, 6)
    const with3 = (x: RGraha) => (['Sa', 'Ra', 'Ke'] as RGraha[]).some(n => n === x || c.conj(n, x))
    return when((l1 === l6 || c.conj(l1, l6)) && isKT(c.h(l1)) && with3(l1), l1, l6)
  },
  272: c => when((c.h('Sa') === 9 && c.h('Ju') === 3) || (c.h('Sa') === 3 && c.h('Ju') === 9), 'Sa', 'Ju'),
  273: c => {
    const l6 = L(c, 6)
    const s = (['Su', 'Sa'] as RGraha[]).filter(id => c.conj(id, 'Ra') && c.cruelD60(id))
    return when((l6 === 'Ve' || c.conj(l6, 'Ve')) && s.length > 0, l6, 'Ve', ...s, 'Ra')
  },
  274: c => {
    if (!(isDu(c.h('Mo')) && c.aspectsP(L(c, 1), 'Mo'))) return false
    const w = (['Sa', 'Ra'] as RGraha[]).filter(id => c.conj(id, 'Mo'))
    if (w.length) return hit('Mo', L(c, 1), ...w)
    const m = mandiHouse(c)
    if (m === undefined) return null
    return when(c.h('Mo') === m, 'Mo', L(c, 1))
  },
  275: c => {
    if (!(L(c, 6) === 'Ma' || L(c, 8) === 'Ma')) return false
    const l3 = L(c, 3)
    const ok = (l3 === 'Ma' || c.conj('Ma', l3)) && (c.cruelNav('Ma') || c.cruelD60('Ma'))
    if (!ok) return false
    const w = (['Ra', 'Sa'] as RGraha[]).filter(id => c.conj(id, 'Ma'))
    if (w.length) return hit('Ma', l3, ...w)
    const m = mandiHouse(c)
    if (m === undefined) return null
    return when(c.h('Ma') === m, 'Ma', l3)
  },
  276: c => {
    const m = maleficsIn(c, 8).filter(id => ([1, 8].includes(c.pos[id].sign) || [1, 8].includes(c.pos[id].nav)) && c.cruelD60(id))
    return when(m.length >= 2, ...m)
  },
  277: c => {
    const l8 = L(c, 8)
    const three: RGraha[] = ['Su', 'Ra', 'Sa']
    return when(three.every(id => (id === l8 || c.aspectsP(l8, id)) && c.cruelD60(id)), ...three, l8)
  },
  278: c => {
    const m12 = maleficsIn(c, 12)
    return when(c.h('Mo') === 6 && c.h('Sa') === 8 && m12.length > 0 && c.cruelNav(L(c, 1)), 'Mo', 'Sa', ...m12, L(c, 1))
  },
  279: c => {
    if (c.h('Su') !== 6) return false
    const w = c.malefics().filter(id => id !== 'Su' && c.conj(id, 'Su'))
    const asp = c.malefics().filter(id => id !== 'Su' && !w.includes(id) && c.aspectsP(id, 'Su'))
    return when(w.length > 0 && asp.length > 0, 'Su', ...w, ...asp)
  },
  280: c => when(c.conj('Ve', 'Su') && [7, 9, 5].includes(c.h('Ve')), 'Ve', 'Su'),
  281: c => when(c.h('Mo') === 5 && !c.waxing && [12, 7, 1].every(hh => maleficsIn(c, hh).length > 0), 'Mo'),
  282: c => when((['Ve', 'Sa', 'Ma', 'Mo'] as RGraha[]).every(id => c.h(id) === 7), 'Ve', 'Sa', 'Ma', 'Mo'),
  283: c => { const m = maleficsIn(c, 4); return when(c.h('Mo') === 10 && c.h('Ve') === 7 && m.length > 0, 'Mo', 'Ve', ...m) },
  284: c => {
    if (![4, 8].includes(c.pos.Mo.nav)) return false
    const m = (Object.keys(c.pos) as RGraha[]).filter(id => id !== 'Mo' && c.malefic(id) && c.pos[id].nav === c.pos.Mo.nav)
    return when(m.length > 0, 'Mo', ...m)
  },
  285: c => when(nthFrom(c, 'Su', 'Mo') === 10 && nthFrom(c, 'Su', 'Ma') === 7 && nthFrom(c, 'Su', 'Sa') === 2, 'Mo', 'Ma', 'Sa', 'Su'),
  286: c => {
    const ms = (c.h('Ma') === 2 && c.h('Sa') === 12) || (c.h('Ma') === 12 && c.h('Sa') === 2)
    return when(ms && c.h('Mo') === 1 && c.h('Su') === 7, 'Ma', 'Sa', 'Mo', 'Su')
  },
  287: c => {
    const t = c.malefics().filter(id => [5, 9].includes(c.h(id)))
    return when(c.h('Ra') === 1 && c.h('Mo') === 1 && t.length > 0, 'Ra', 'Mo', ...t)
  },
  288: c => {
    const t = c.malefics().filter(id => [5, 9].includes(c.h(id)))
    return when(c.h('Su') === 1 && c.h('Ra') === 1 && t.length > 0, 'Su', 'Ra', ...t)
  },
  289: c => when(c.h('Ma') === 2 && c.h('Mo') === 6 && c.h('Sa') === 12 && c.h('Su') === 8, 'Ma', 'Mo', 'Sa', 'Su'),
  290: c => when(c.h('Ju') === 1 && c.h('Sa') === 7, 'Ju', 'Sa'),
  291: c => when(c.h('Ju') === 1 && c.h('Ma') === 7, 'Ju', 'Ma'),
  292: c => when(c.h('Sa') === 1 && [9, 5, 7].includes(c.h('Ma')), 'Sa', 'Ma'),
  293: c => when(c.h('Sa') === 12 && c.conj('Sa', 'Mo') && !c.waxing, 'Sa', 'Mo'),
  294: c => {
    if (!(c.conj('Mo', 'Me') && isK(c.h('Mo')))) return false
    const other = (Object.keys(c.pos) as RGraha[]).filter(id => id !== 'Mo' && id !== 'Me' && (c.assoc(id, 'Mo') || c.assoc(id, 'Me')))
    return when(other.length > 0, 'Mo', 'Me', ...other)
  },
  295: c => {
    const signOk = ['Su', 'Ma', 'Sa'].includes(SIGN_LORD[c.asc]) || c.asc === 9 || c.asc === 2
    const by = c.malefics().filter(id => c.aspects(id, c.asc))
    return when(signOk && by.length > 0, ...by)
  },
  296: c => when(c.conj('Mo', 'Sa'), 'Mo', 'Sa'),
  297: c => {
    const a = SIGN_LORD[arudha(c, 1)], b = SIGN_LORD[arudha(c, 12)]
    return when(a === b || c.conj(a, b), a, b)
  },
  298: c => {
    if (!(c.asc === 5 && c.exalted('Sa'))) return false
    return when(c.pos.Sa.nav === 1 || aspectedByBenefic(c, 'Sa'), 'Sa')
  },
  299: c => when(c.pos.Su.sign === 7 && c.pos.Su.deg >= 9 && c.pos.Su.deg < 10, 'Su'),
  300: c => {
    const k = c.malefics().filter(id => isK(c.h(id)) && !aspectedByBenefic(c, id))
    return when(k.length > 0 && c.h('Ju') === 8, 'Ju', ...k)
  },
}

