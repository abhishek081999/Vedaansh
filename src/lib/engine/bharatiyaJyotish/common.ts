// ─────────────────────────────────────────────────────────────
//  src/lib/engine/bharatiyaJyotish/common.ts
//  Shared helpers for "Bharatiya Jyotish", chapter 3 (phalit:
//  reading results from the birth chart, book pages 347–385).
//  Every string is kept in English and Hindi side by side.
// ─────────────────────────────────────────────────────────────

import type { GrahaId, Rashi } from '@/types/astrology'
import { GRAHA_NAMES, RASHI_NAMES } from '@/types/astrology'
import { GRAHA_HI, RASHI_HI } from '@/i18n/jyotish'
import type { EngineLang } from '../lang'

/** One text in both languages. */
export interface Bi {
  en: string
  hi: string
}

export const bi = (en: string, hi: string): Bi => ({ en, hi })
export const pick = (x: Bi, lang: EngineLang): string => (lang === 'hi' ? x.hi : x.en)

/** The nine grahas the chapter covers. */
export type BjGraha = 'Su' | 'Mo' | 'Ma' | 'Me' | 'Ju' | 'Ve' | 'Sa' | 'Ra' | 'Ke'
export const BJ_GRAHAS: BjGraha[] = ['Su', 'Mo', 'Ma', 'Me', 'Ju', 'Ve', 'Sa', 'Ra', 'Ke']
/** The seven planets the conjunction lists and the counting rules use. */
export const BJ_SEVEN: BjGraha[] = ['Su', 'Mo', 'Ma', 'Me', 'Ju', 'Ve', 'Sa']

export const isBjGraha = (id: GrahaId): id is BjGraha => (BJ_GRAHAS as GrahaId[]).includes(id)

/** Per-sign or per-house table: index 0 is sign / house 1. `null` = the book gives no text. */
export type Twelve = [Bi | null, Bi | null, Bi | null, Bi | null, Bi | null, Bi | null, Bi | null, Bi | null, Bi | null, Bi | null, Bi | null, Bi | null]

export const SIGN_LORD: Record<Rashi, BjGraha> = {
  1: 'Ma', 2: 'Ve', 3: 'Me', 4: 'Mo', 5: 'Su', 6: 'Me', 7: 'Ve', 8: 'Ma', 9: 'Ju', 10: 'Sa', 11: 'Sa', 12: 'Ju',
}

export const BOOK_SOURCE = bi('Bharatiya Jyotish · ch. 3', 'भारतीय ज्योतिष · अध्याय 3')

export function grahaName(id: BjGraha, lang: EngineLang): string {
  return lang === 'hi' ? GRAHA_HI[id] : GRAHA_NAMES[id]
}

export function signName(r: Rashi, lang: EngineLang): string {
  return lang === 'hi' ? RASHI_HI[r] : RASHI_NAMES[r]
}

const ORD_HI = ['प्रथम', 'द्वितीय', 'तृतीय', 'चतुर्थ', 'पंचम', 'षष्ठ', 'सप्तम', 'अष्टम', 'नवम', 'दशम', 'एकादश', 'द्वादश']

export function ordinal(n: number, lang: EngineLang): string {
  if (lang === 'hi') return ORD_HI[n - 1] ?? String(n)
  const s = ['th', 'st', 'nd', 'rd']
  const v = n % 100
  return `${n}${s[(v - 20) % 10] || s[v] || s[0]}`
}

/** "10th house" / "दशम भाव" */
export function houseLabel(n: number, lang: EngineLang): string {
  return lang === 'hi' ? `${ORD_HI[n - 1]} भाव` : `${ordinal(n, 'en')} house`
}

/** Join names: "Sun, Mars and Saturn" / "सूर्य, मंगल और शनि" */
export function joinList(parts: string[], lang: EngineLang): string {
  if (parts.length <= 1) return parts.join('')
  const and = lang === 'hi' ? ' और ' : ' and '
  return `${parts.slice(0, -1).join(', ')}${and}${parts[parts.length - 1]}`
}

/** Canonical key for a set of the seven planets, in Su→Sa order: "Su-Ma-Sa". */
export function yutiKey(ids: BjGraha[]): string {
  return BJ_SEVEN.filter((g) => ids.includes(g)).join('-')
}
