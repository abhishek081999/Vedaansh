// ─────────────────────────────────────────────────────────────
//  src/lib/engine/bharatiyaJyotish/rules/foundations.ts
//  Chapter 3, pages 348–385, as full topics: the nature of the planets,
//  strengths, aspects and dignities, the twelve houses and the rules for
//  reading them, and every table — each planet in each sign, in each
//  house, aspecting each house, by dignity, and every conjunction of two
//  to six planets. Each line is checked against the chart.
// ─────────────────────────────────────────────────────────────

import type { Rashi } from '@/types/astrology'
import { ASPECT_RESULT } from '../aspectResults'
import { BJ_GRAHAS, BJ_SEVEN, bi as b, signName, yutiKey, type Bi, type BjGraha, type Twelve } from '../common'
import { DIGNITY_LABEL, DIGNITY_RESULT, FRIEND_COUNT, OWN_COUNT, THREE_WEAK, type BjDignity } from '../dignityResults'
import { HOUSE_RESULT, HOUSE_SIGN_OVERRIDE } from '../houseResults'
import { HOUSE_GROUPS, HOUSE_STEPS, HOUSES, MALEFIC_DEGREE, RULE } from '../houses'
import {
  ASPECT_RULE, CABINET, DIG_BALA_HOUSE, DIGNITY_RULE, KARMA_DOCTRINE, NAISARGIKA_ORDER, PLANET_COMPARISONS,
  PLANET_PROFILE, SIX_STRENGTHS,
} from '../planets'
import { SIGN_RESULT } from '../signResults'
import { MARS_MERCURY_RULE, YUTI } from '../yuti'
import { N, NL, type BjRule, type BjTopic, type RCtx } from './ctx'

const SIGNS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] as Rashi[]
const HOUSE_NOS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]
const ORD_HI = ['प्रथम', 'द्वितीय', 'तृतीय', 'चतुर्थ', 'पंचम', 'षष्ठ', 'सप्तम', 'अष्टम', 'नवम', 'दशम', 'एकादश', 'द्वादश']
const ord = (n: number) => `${n}${['th', 'st', 'nd', 'rd'][(n % 100 - 20) % 10] || ['th', 'st', 'nd', 'rd'][n % 100] || 'th'}`
const S = (r: Rashi): Bi => b(signName(r, 'en'), signName(r, 'hi'))
const H = (n: number): Bi => b(`the ${ord(n)} house`, `${ORD_HI[n - 1]} भाव`)

/** Planet + place prefix on each line of a 9×12 table; empty cells are skipped. */
function table(prefix: string, table: Record<BjGraha, Twelve>, label: (g: BjGraha, i: number) => Bi, test: (x: RCtx, g: BjGraha, i: number) => boolean): BjRule[] {
  return BJ_GRAHAS.flatMap((g) => table[g].map((cell, i) => (cell ? {
    id: `${prefix}-${g}-${i + 1}`,
    text: b(`${label(g, i).en}: ${cell.en}`, `${label(g, i).hi}: ${cell.hi}`),
    tone: 'mixed' as const,
    test: (x: RCtx) => test(x, g, i),
  } : null)).filter((r): r is NonNullable<typeof r> => r !== null))
}

// ── Nature of the planets ────────────────────────────────────

export const PLANET_NATURE: BjTopic = {
  id: 'planet-nature',
  part: 'basics',
  title: b('Nature of the nine planets', 'सूर्यादि नवग्रहों के स्वरूप'),
  pages: '348–350',
  notes: [...KARMA_DOCTRINE, ...PLANET_COMPARISONS],
  rules: BJ_GRAHAS.map((g): BjRule => {
    const p = PLANET_PROFILE[g]
    const parts = [p.nature, p.karaka, p.strong, p.judged, CABINET[g]].filter((v): v is Bi => !!v)
    return { id: `pn-${g}`, text: b(`${N(g).en}: ${parts.map((v) => v.en).join(' ')}`, `${N(g).hi}: ${parts.map((v) => v.hi).join(' ')}`), tone: 'mixed' }
  }),
}

// ── Strengths, aspects, exaltation ───────────────────────────

export const STRENGTH_ASPECT: BjTopic = {
  id: 'strength-aspect',
  part: 'basics',
  title: b('Six strengths, aspects, exaltation and moolatrikona', 'ग्रहों के छह बल, दृष्टि, उच्च और मूलत्रिकोण'),
  pages: '350–353',
  notes: [...SIX_STRENGTHS, ASPECT_RULE, DIGNITY_RULE, MALEFIC_DEGREE],
  rules: [
    ...(Object.entries(DIG_BALA_HOUSE) as [BjGraha, number][]).map(([g, house]): BjRule => ({
      id: `dig-${g}`,
      text: b(`${N(g).en} in ${H(house).en}: directional strength (dig bala).`, `${N(g).hi} ${H(house).hi} में: दिग्बली।`),
      tone: 'good',
      test: (x) => x.h(g) === house,
    })),
    ...BJ_SEVEN.map((g): BjRule => ({
      id: `kala-${g}`,
      text: ['Mo', 'Sa', 'Ma'].includes(g)
        ? b(`${N(g).en} in a night birth: time strength (kala bala).`, `रात्रि के जन्म में ${N(g).hi}: कालबली।`)
        : b(`${N(g).en} in a day birth: time strength (kala bala).`, `दिन के जन्म में ${N(g).hi}: कालबली।`),
      tone: 'good',
      test: (x) => (['Mo', 'Sa', 'Ma'].includes(g) ? !x.isDay : x.isDay),
    })),
    ...(['Su', 'Mo'] as BjGraha[]).map((g): BjRule => ({
      id: `cheshta-${g}`,
      text: b(`${N(g).en} in a sign from Capricorn to Gemini: motional strength (cheshta bala).`, `${N(g).hi} मकर से मिथुन तक किसी राशि में: चेष्टाबली।`),
      tone: 'good',
      test: (x) => [10, 11, 12, 1, 2, 3].includes(x.s(g)),
    })),
    ...(['Ma', 'Me', 'Ju', 'Ve', 'Sa'] as BjGraha[]).map((g): BjRule => ({
      id: `cheshta-${g}`,
      text: b(`${N(g).en} with the Moon: motional strength (cheshta bala).`, `${N(g).hi} चंद्रमा के साथ: चेष्टाबली।`),
      tone: 'good',
      test: (x) => x.conj(g, 'Mo'),
    })),
    ...BJ_SEVEN.map((g): BjRule => ({
      id: `drig-${g}`,
      text: b(`${N(g).en} aspected by a benefic: aspect strength (drig bala).`, `${N(g).hi} शुभग्रह से दृष्ट: दृग्बली।`),
      tone: 'good',
      test: (x) => x.benefics.some((bn) => bn !== g && x.aspectsP(bn, g)),
    })),
    ...BJ_SEVEN.map((g): BjRule => ({
      id: `sthana-${g}`,
      text: b(`${N(g).en} exalted, in moolatrikona, its own or a friend's sign, or its own navamsha: positional strength (sthana bala).`, `${N(g).hi} उच्च, मूलत्रिकोण, स्वगृही, मित्रक्षेत्री या अपने नवांश में: स्थानबली।`),
      tone: 'good',
      test: (x) => x.strong(g) || x.ownD9(g),
    })),
  ],
  derive: (x) => [b(
    `Natural strength, weakest to strongest: ${NL(NAISARGIKA_ORDER).en}.`,
    `नैसर्गिक बल, निर्बल से बली: ${NL(NAISARGIKA_ORDER).hi}।`,
  ), ...(x.isDay ? [b('Day birth.', 'दिन का जन्म।')] : [b('Night birth.', 'रात्रि का जन्म।')])],
}

// ── The twelve houses ────────────────────────────────────────

const plainRules = (Object.entries(RULE) as [keyof typeof RULE, Bi][]).filter(([, v]) => !v.en.includes('{'))
const RULE_TEST: Partial<Record<keyof typeof RULE, (x: RCtx) => boolean>> = {
  all11: (x) => x.occ(11).length > 0,
  all8or12: (x) => x.occ(8).length > 0 || x.occ(12).length > 0,
  beneficInGood: (x) => [1, 4, 5, 7, 9, 10].some((h) => x.occ(h).some(x.isBen)),
  jupiter6: (x) => x.inH('Ju', 6),
  saturn8: (x) => x.inH('Sa', 8),
  mars10: (x) => x.inH('Ma', 10),
}

export const TWELVE_HOUSES: BjTopic = {
  id: 'twelve-houses',
  part: 'basics',
  title: b('The twelve houses: names, matters and rules for reading', 'द्वादश भावों का परिचय, विचारणीय बातें और फल प्रतिपादन के नियम'),
  pages: '353–357',
  notes: [
    ...(Object.values(HOUSE_GROUPS)).map((gr) => b(`${gr.label.en}: houses ${gr.houses.join(', ')}.`, `${gr.label.hi}: भाव ${gr.houses.join(', ')}।`)),
    ...HOUSE_STEPS,
  ],
  rules: [
    ...HOUSE_NOS.map((h): BjRule => {
      const hs = HOUSES[h]
      const kar = hs.karakas.length ? b(` Karaka: ${NL(hs.karakas).en}.`, ` कारक: ${NL(hs.karakas).hi}।`) : b('', '')
      const strong = hs.strongNote ?? (hs.strongSigns.length ? b(`Strong signs here: ${hs.strongSigns.map((r) => S(r).en).join(', ')}.`, `यहाँ बलवान राशियाँ: ${hs.strongSigns.map((r) => S(r).hi).join(', ')}।`) : null)
      return {
        id: `house-${h}`,
        text: b(
          `House ${h} (${hs.names.en}): ${hs.matters.en}${kar.en}${strong ? ` ${strong.en}` : ''}`,
          `भाव ${h} (${hs.names.hi}): ${hs.matters.hi}${kar.hi}${strong ? ` ${strong.hi}` : ''}`,
        ),
        tone: 'mixed',
        // Met when the sign on the house is one the book calls strong there.
        test: hs.strongSigns.length ? (x) => hs.strongSigns.includes(x.signOf(h)) : undefined,
      }
    }),
    ...plainRules.map(([k, v]): BjRule => ({ id: `hr-${k}`, text: v, tone: 'mixed', test: RULE_TEST[k] })),
  ],
}

// ── Planets in the twelve signs ──────────────────────────────

export const PLANET_IN_SIGN: BjTopic = {
  id: 'planet-in-sign',
  part: 'basics',
  title: b('The nine planets in the twelve signs', 'मेषादि द्वादश राशियों में नवग्रहों का फल'),
  pages: '357–361',
  rules: table('ps', SIGN_RESULT, (g, i) => b(`${N(g).en} in ${S((i + 1) as Rashi).en}`, `${N(g).hi} ${S((i + 1) as Rashi).hi} में`), (x, g, i) => x.s(g) === i + 1),
}

// ── Planets in the twelve houses ─────────────────────────────

export const PLANET_IN_HOUSE: BjTopic = {
  id: 'planet-in-house',
  part: 'basics',
  title: b('The nine planets in the twelve houses', 'द्वादश भावों में रहने वाले नवग्रहों का फल'),
  pages: '361–369',
  rules: [
    ...table('ph', HOUSE_RESULT, (g, i) => b(`${N(g).en} in ${H(i + 1).en}`, `${N(g).hi} ${H(i + 1).hi} में`), (x, g, i) => x.h(g) === i + 1),
    ...HOUSE_SIGN_OVERRIDE.map((o, k): BjRule => ({
      id: `ph-sign-${k + 1}`,
      text: b(`${N(o.graha).en} in ${H(o.house).en}, by sign: ${o.text.en}`, `${N(o.graha).hi} ${H(o.house).hi} में, राशि अनुसार: ${o.text.hi}`),
      tone: 'mixed',
      test: (x) => x.h(o.graha) === o.house && o.signs.includes(x.s(o.graha)),
    })),
  ],
}

// ── Dignity ──────────────────────────────────────────────────

const DIGNITY_ORDER: Exclude<BjDignity, 'neutral'>[] = ['exalted', 'moolatrikona', 'own', 'friend', 'enemy', 'debilitated']
const own = (x: RCtx) => BJ_SEVEN.filter((g) => x.dignity(g) === 'own').length
const friend = (x: RCtx) => BJ_SEVEN.filter((g) => x.dignity(g) === 'friend').length

export const DIGNITY: BjTopic = {
  id: 'dignity',
  part: 'basics',
  title: b('Planets exalted, in moolatrikona, own, friend\'s, enemy\'s and debilitated signs', 'उच्च, मूलत्रिकोण, स्वक्षेत्र, मित्रक्षेत्र, शत्रुक्षेत्र और नीच राशिगत ग्रहों का फल'),
  pages: '369–372',
  rules: [
    ...DIGNITY_ORDER.flatMap((d) => (Object.entries(DIGNITY_RESULT[d]) as [BjGraha, Bi][]).map(([g, text]): BjRule => ({
      id: `dg-${d}-${g}`,
      text: b(`${N(g).en} ${DIGNITY_LABEL[d].en}: ${text.en}`, `${N(g).hi} ${DIGNITY_LABEL[d].hi}: ${text.hi}`),
      tone: ['exalted', 'moolatrikona', 'own', 'friend'].includes(d) ? 'good' : 'bad',
      test: (x) => x.dignity(g) === d,
    }))),
    ...OWN_COUNT.map((text, i): BjRule => ({ id: `own-${i + 1}`, text, tone: 'good', test: (x) => (i === 4 ? own(x) >= 5 : own(x) === i + 1) })),
    ...FRIEND_COUNT.map((text, i): BjRule => ({ id: `friend-${i + 1}`, text, tone: 'good', test: (x) => friend(x) === i + 1 })),
    { id: 'three-debil', text: THREE_WEAK.debilitated, tone: 'bad', test: (x) => BJ_SEVEN.filter((g) => x.debil(g)).length >= 3 },
    { id: 'three-combust', text: THREE_WEAK.combust, tone: 'bad', test: (x) => BJ_SEVEN.filter((g) => x.combust(g)).length >= 3 },
    { id: 'three-enemy', text: THREE_WEAK.enemy, tone: 'mixed', test: (x) => BJ_SEVEN.filter((g) => x.dignity(g) === 'enemy').length >= 3 },
  ],
}

// ── Aspects on the twelve houses ─────────────────────────────

export const PLANET_ASPECT: BjTopic = {
  id: 'planet-aspect',
  part: 'basics',
  title: b('Results of the planets\' aspects on each house', 'नवग्रहों की दृष्टि का फल'),
  pages: '372–379',
  notes: [ASPECT_RULE],
  rules: table('pa', ASPECT_RESULT, (g, i) => b(`${N(g).en} aspecting ${H(i + 1).en}`, `${N(g).hi} की दृष्टि ${H(i + 1).hi} पर`), (x, g, i) => x.aspects(g, i + 1)),
}

// ── Conjunctions ─────────────────────────────────────────────

/** The exact set of the seven planets sharing one sign. */
const togetherSets = (x: RCtx): string[] =>
  HOUSE_NOS.map((h) => yutiKey(x.occ(h).filter((g) => (BJ_SEVEN as BjGraha[]).includes(g)))).filter((k) => k.includes('-'))

function yutiTopic(id: string, count: number[], title: Bi, pages: string, extra: BjRule[] = []): BjTopic {
  return {
    id,
    part: 'basics',
    title,
    pages,
    rules: [
      ...Object.entries(YUTI).filter(([k]) => count.includes(k.split('-').length)).map(([k, text]): BjRule => {
        const gs = k.split('-') as BjGraha[]
        return { id: `yt-${k}`, text: b(`${NL(gs).en} together: ${text.en}`, `${NL(gs).hi} एक साथ: ${text.hi}`), tone: 'mixed', test: (x) => togetherSets(x).includes(k) }
      }),
      ...extra,
    ],
  }
}

export const YUTI_TWO = yutiTopic('yuti-2', [2], b('Two planets together', 'दो ग्रहों की युति का फल'), '379–380', [
  { id: 'yt-ma-me-any', text: MARS_MERCURY_RULE, tone: 'good', test: (x) => x.conj('Ma', 'Me') && x.occ(x.h('Ma')).length >= 3 },
])
export const YUTI_THREE = yutiTopic('yuti-3', [3], b('Three planets together', 'तीन ग्रहों की युति का फल'), '380–381')
export const YUTI_FOUR_SIX = yutiTopic('yuti-4-6', [4, 5, 6], b('Four, five and six planets together', 'चार, पाँच और छह ग्रहों के योग का फल'), '381–385')

export const FOUNDATION_TOPICS: BjTopic[] = [
  PLANET_NATURE, STRENGTH_ASPECT, TWELVE_HOUSES, PLANET_IN_SIGN, PLANET_IN_HOUSE, DIGNITY, PLANET_ASPECT,
  YUTI_TWO, YUTI_THREE, YUTI_FOUR_SIX,
]
