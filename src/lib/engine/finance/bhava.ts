// ─────────────────────────────────────────────────────────────
//  src/lib/engine/finance/bhava.ts
//  The houses money is read from: 2 (stored wealth), 4 (assets),
//  5 (speculation, purva punya), 6 (debt, loans), 8 (inheritance,
//  sudden money), 9 (fortune), 10 (earnings from work), 11 (gains),
//  12 (expense).
//
//  Parashari principles: the lord's house and dignity, occupants,
//  aspects, the house's karaka (BPHS karakas), Sarvashtakavarga and
//  Bhava bala. The weights that turn them into a band are ours.
//
//  For 6, 8 and 12 the band is the house's strength, not a verdict:
//  a strong 12th is a large spend as well as foreign income. The
//  snapshot reads each band with the house's meaning.
// ─────────────────────────────────────────────────────────────

import {
  DUSTHANAS,
  FGRAHAS,
  KENDRAS,
  STRONG_DIGNITY,
  TRIKONAS,
  UPACHAYAS,
  aspectersOf,
  isNaturalBenefic,
  lordOfHouse,
  occupantsOf,
  rashiOfHouse,
  type FGraha,
  type FinanceChart,
  type House,
} from '@/lib/engine/finance/input'
import { src, type SourceRef } from '@/lib/engine/finance/sources'
import { GRAHA_EN, bandOf, ord, sumWeights, type Band, type Factor } from '@/lib/engine/finance/types'
import type { Dignity, Rashi } from '@/types/astrology'

export const MONEY_HOUSES: House[] = [2, 4, 5, 6, 8, 9, 10, 11, 12]

export type MoneyHouseRole =
  | 'savings' | 'assets' | 'speculation' | 'debt' | 'inheritance' | 'fortune' | 'earnings' | 'gains' | 'expense'

export const HOUSE_ROLE: Record<number, MoneyHouseRole> = {
  2: 'savings', 4: 'assets', 5: 'speculation', 6: 'debt', 8: 'inheritance',
  9: 'fortune', 10: 'earnings', 11: 'gains', 12: 'expense',
}

const HOUSE_LABEL: Record<MoneyHouseRole, string> = {
  savings: 'stored wealth and family money',
  assets: 'property, vehicles and fixed assets',
  speculation: 'speculation and past merit',
  debt: 'debt, loans and competition',
  inheritance: 'inheritance, insurance and sudden money',
  fortune: 'fortune and grace',
  earnings: 'earnings from work',
  gains: 'gains and income',
  expense: 'expense, loss and foreign money',
}

/** BPHS karakas for each house. */
export const HOUSE_KARAKAS: Record<number, FGraha[]> = {
  2: ['Ju'], 4: ['Mo', 'Ve'], 5: ['Ju'], 6: ['Ma', 'Sa'], 8: ['Sa'],
  9: ['Ju', 'Su'], 10: ['Su', 'Me', 'Ju', 'Sa'], 11: ['Ju'], 12: ['Sa'],
}

const REF_PARASHARI: SourceRef = src('bphs', 'Effects of the house lords')
const REF_KARAKA: SourceRef = src('bphs', 'Karakas of the houses')
const REF_AV: SourceRef = src('bphs', 'Ashtakavarga')
const REF_UPACHAYA: SourceRef = src('phaladeepika', 'Upachaya houses')
const REF_11TH: SourceRef = src('phaladeepika', 'Planets in the 11th house')
const REF_WEIGHT: SourceRef = src('vedaansh')

const DIGNITY_PHRASE: Record<Dignity, string> = {
  exalted: 'exalted', moolatrikona: 'in its moolatrikona sign', own: 'in its own sign',
  great_friend: 'in a great friend’s sign', friend: 'in a friend’s sign', neutral: 'in a neutral sign',
  enemy: 'in an enemy’s sign', great_enemy: 'in a great enemy’s sign', debilitated: 'debilitated',
}

const DIGNITY_WEIGHT: Partial<Record<Dignity, number>> = {
  exalted: 2, moolatrikona: 1.75, own: 1.5, great_friend: 0.75, friend: 0.5,
  enemy: -0.5, great_enemy: -1, debilitated: -2,
}

export interface MoneyHouse {
  house: House
  role: MoneyHouseRole
  rashi: Rashi
  lord: FGraha
  lordHouse: House
  lordDignity: Dignity
  lordCombust: boolean
  lordRetro: boolean
  /** Shadbala rupas vs the BPHS minimum, when the chart has it. */
  lordShadbala?: { rupa: number; required: number }
  occupants: FGraha[]
  aspectedBy: FGraha[]
  karakas: FGraha[]
  /** Sarvashtakavarga bindus in the sign. */
  sav?: number
  bhavaBalaRupa?: number
  factors: Factor[]
  score: number
  band: Band
}

export function analyzeMoneyHouse(c: FinanceChart, house: House): MoneyHouse {
  const role = HOUSE_ROLE[house]
  const rashi = rashiOfHouse(c, house)
  const lord = lordOfHouse(c, house)
  const L = c.grahas[lord]
  const occupants = occupantsOf(c, house)
  const aspectedBy = aspectersOf(c, house)
  const karakas = HOUSE_KARAKAS[house] ?? []
  const sav = c.input.sav?.[rashi - 1]
  const lordShadbala = c.input.shadbala?.[lord]
  const bhavaBalaRupa = c.input.bhavaBala?.[house]
  const upachaya = UPACHAYAS.includes(house)
  const name = `${ord(house)} house (${HOUSE_LABEL[role]})`
  const f: Factor[] = []
  const add = (id: string, text: string, weight: number, planets: FGraha[], refs: SourceRef[]) =>
    f.push({ id, text, weight, planets, houses: [house], refs })

  // Lord's house
  const lordName = `The ${ord(house)} lord ${GRAHA_EN[lord]}`
  if (DUSTHANAS.includes(L.house) && L.house !== house) {
    if (STRONG_DIGNITY.includes(L.dignity)) {
      add('lord-dusthana-protected', `${lordName} is in the ${ord(L.house)} house but in its own or exaltation sign, which protects it.`, 0, [lord], [REF_PARASHARI])
    } else if (DUSTHANAS.includes(house)) {
      // A dusthana lord in a dusthana: the house is weaker, and so are its troubles.
      add('lord-viparita', `${lordName} is in the ${ord(L.house)} house: a dusthana lord in a dusthana, so the troubles of the ${ord(house)} shrink (Viparita).`, -2, [lord], [src('phaladeepika', 'Viparita yogas')])
    } else {
      add('lord-in-dusthana', `${lordName} is in the ${ord(L.house)} house, a dusthana.`, -2, [lord], [REF_PARASHARI])
    }
  } else if (KENDRAS.includes(L.house) || TRIKONAS.includes(L.house) || L.house === 11) {
    add('lord-in-kendra-trikona', `${lordName} is in the ${ord(L.house)} house, a ${L.house === 11 ? 'house of gain' : KENDRAS.includes(L.house) ? 'kendra' : 'trikona'}.`, 2, [lord], [REF_PARASHARI])
  } else if (L.house === house) {
    add('lord-in-own-house', `${lordName} is in its own house.`, 1.5, [lord], [REF_PARASHARI])
  }

  // Lord's dignity, combustion, strength
  const dw = DIGNITY_WEIGHT[L.dignity] ?? 0
  if (dw !== 0) add(`lord-${L.dignity}`, `${lordName} is ${DIGNITY_PHRASE[L.dignity]}.`, dw, [lord], [REF_PARASHARI])
  if (L.isCombust) add('lord-combust', `${lordName} is combust.`, -1, [lord], [REF_PARASHARI])
  if (lordShadbala) {
    if (lordShadbala.rupa >= lordShadbala.required) {
      add('lord-shadbala-strong', `${lordName} has ${lordShadbala.rupa.toFixed(2)} rupas of Shadbala against the ${lordShadbala.required} it needs.`, 1, [lord], [src('bphs', 'Shadbala')])
    } else {
      add('lord-shadbala-weak', `${lordName} has ${lordShadbala.rupa.toFixed(2)} rupas of Shadbala, below the ${lordShadbala.required} it needs.`, -0.5, [lord], [src('bphs', 'Shadbala')])
    }
  }

  // Occupants
  for (const id of occupants) {
    if (id === lord) continue
    if (house === 11) {
      add('occupant-in-11th', `${GRAHA_EN[id]} is in the 11th; every planet there brings gains.`, 1, [id], [REF_11TH])
    } else if (isNaturalBenefic(c, id)) {
      add('benefic-occupant', `${GRAHA_EN[id]}, a benefic, is in the ${name}.`, 1, [id], [REF_PARASHARI])
    } else if (upachaya) {
      add('malefic-in-upachaya', `${GRAHA_EN[id]}, a malefic, is in the ${ord(house)}, an upachaya, where malefics do well.`, 0.5, [id], [REF_UPACHAYA])
    } else {
      add('malefic-occupant', `${GRAHA_EN[id]}, a malefic, is in the ${name}.`, -1, [id], [REF_PARASHARI])
    }
  }

  // Aspects
  if (aspectedBy.includes('Ju') && !occupants.includes('Ju')) {
    add('jupiter-aspect', `Jupiter aspects the ${ord(house)} house.`, 1, ['Ju'], [REF_PARASHARI])
  }
  for (const id of ['Sa', 'Ma'] as FGraha[]) {
    if (aspectedBy.includes(id) && id !== lord && !upachaya) {
      add('malefic-aspect', `${GRAHA_EN[id]} aspects the ${ord(house)} house.`, -0.5, [id], [REF_PARASHARI])
    }
  }

  // Karakas
  for (const k of karakas) {
    const kg = c.grahas[k]
    if (STRONG_DIGNITY.includes(kg.dignity)) {
      add('karaka-strong', `${GRAHA_EN[k]}, karaka of the ${ord(house)}, is ${kg.dignity === 'exalted' ? 'exalted' : 'in its own sign'}.`, 0.5, [k], [REF_KARAKA])
    } else if (kg.dignity === 'debilitated') {
      add('karaka-debilitated', `${GRAHA_EN[k]}, karaka of the ${ord(house)}, is debilitated.`, -0.5, [k], [REF_KARAKA])
    }
  }

  // Sarvashtakavarga (28 is the average sign)
  if (typeof sav === 'number') {
    if (sav >= 30) add('sav-high', `The ${ord(house)} sign has ${sav} Sarvashtakavarga bindus, well above the average of 28.`, 1, [], [REF_AV, REF_WEIGHT])
    else if (sav >= 28) add('sav-above-average', `The ${ord(house)} sign has ${sav} Sarvashtakavarga bindus, at or above the average of 28.`, 0.5, [], [REF_AV, REF_WEIGHT])
    else if (sav < 25) add('sav-low', `The ${ord(house)} sign has only ${sav} Sarvashtakavarga bindus.`, -1, [], [REF_AV, REF_WEIGHT])
  }

  const score = sumWeights(f)
  return {
    house, role, rashi, lord,
    lordHouse: L.house,
    lordDignity: L.dignity,
    lordCombust: L.isCombust,
    lordRetro: L.isRetro,
    lordShadbala,
    occupants, aspectedBy, karakas, sav, bhavaBalaRupa,
    factors: f,
    score,
    band: bandOf(score, 4, 1.5, -1.5),
  }
}

export function analyzeMoneyHouses(c: FinanceChart): MoneyHouse[] {
  return MONEY_HOUSES.map(h => analyzeMoneyHouse(c, h))
}

/** Planets that touch a money house as lord, occupant or aspecter. For chart highlights. */
export function planetsOfHouse(h: MoneyHouse): FGraha[] {
  return FGRAHAS.filter(id => id === h.lord || h.occupants.includes(id) || h.aspectedBy.includes(id))
}
