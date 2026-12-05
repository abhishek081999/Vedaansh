// ─────────────────────────────────────────────────────────────
//  src/lib/engine/finance/say.ts
//  Text for the finance desk in the reader's language. Every sentence
//  is a keyed template: the English sits at the call site, the Hindi in
//  src/lib/engine/locale/finance.hi.ts under the same key. Planet and
//  sign names, ordinals and lists come out in the same language.
//  Ids, enums and numbers stay English in every language.
// ─────────────────────────────────────────────────────────────

import { fill, type EngineLang } from '@/lib/engine/lang'
import { FINANCE_HI, FINANCE_WHERE_HI } from '@/lib/engine/locale/finance.hi'
import { grahaName, nakshatraName, rashiName } from '@/i18n/jyotish'
import { GRAHA_NAMES, NAKSHATRA_NAMES, RASHI_NAMES, type GrahaId, type Rashi } from '@/types/astrology'

type Vars = Record<string, string | number>

export interface Say {
  lang: EngineLang
  /** Template `key` in the reader's language; `en` is the English text. */
  t(key: string, en: string, vars?: Vars): string
  /** Planet name. */
  g(id: GrahaId): string
  /** Sign name. */
  r(rashi: number): string
  /** Nakshatra name from its 0-based index (Ashwini = 0). */
  k(index: number): string
  /** Ordinal for "the 2nd house": '2nd' / 'दूसरे'. */
  o(n: number): string
  /** "Sun, Moon and Mars" / "सूर्य, चंद्र और मंगल". */
  list(items: readonly string[]): string
}

const ORD_HI = ['', 'पहले', 'दूसरे', 'तीसरे', 'चौथे', 'पाँचवें', 'छठे', 'सातवें', 'आठवें', 'नौवें', 'दसवें', 'ग्यारहवें', 'बारहवें']

export const ordEn = (n: number) => `${n}${n === 1 ? 'st' : n === 2 ? 'nd' : n === 3 ? 'rd' : 'th'}`

function join(items: readonly string[], and: string): string {
  if (items.length <= 1) return items.join('')
  return `${items.slice(0, -1).join(', ')} ${and} ${items[items.length - 1]}`
}

export function sayer(lang: EngineLang = 'en'): Say {
  const hi = lang === 'hi'
  return {
    lang,
    t: (key, en, vars) => {
      const tpl = hi ? FINANCE_HI[key] ?? en : en
      return vars ? fill(tpl, vars) : tpl
    },
    g: id => grahaName(id, lang, GRAHA_NAMES[id] ?? id),
    r: n => rashiName(n as Rashi, lang, RASHI_NAMES[n as Rashi] ?? String(n)),
    k: i => nakshatraName(i, lang, NAKSHATRA_NAMES[i] ?? String(i + 1)),
    o: n => (hi ? ORD_HI[n] ?? `${n}वें` : ordEn(n)),
    list: items => join(items, hi ? 'और' : 'and'),
  }
}

export const SAY_EN = sayer('en')

/** Chapter / topic names inside source references, for Hindi. */
export function whereIn(lang: EngineLang, where: string | undefined): string | undefined {
  if (!where || lang !== 'hi') return where
  return FINANCE_WHERE_HI[where] ?? where
}
