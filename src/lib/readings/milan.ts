// ─────────────────────────────────────────────────────────────
//  src/lib/readings/milan.ts
//  Kundali Milan pair reading as sent by POST /api/readings/milan.
//  Pure: the route passes in both charts and their Ju–Sa windows.
//
//  Free gets what the locked Milan panels show: the married-life
//  summary, Moon / 4th / 10th cards and dimension scores, and the
//  match-making headline. Gold+ gets every pair section, the full
//  match-making steps and the muhurta search window.
// ─────────────────────────────────────────────────────────────

import { analyzeClassicalMarriage, compareClassicalMarriage } from '@/lib/engine/classicalMarriage'
import { analyzeDivorceEnergy, compareDivorceEnergy } from '@/lib/engine/divorceEnergy'
import { analyzeIntimateLife } from '@/lib/engine/intimateLife'
import { analyzeJayaBhava, compareJayaBhava } from '@/lib/engine/jayaBhava'
import { analyzeKarmicDebt, compareKarmicDebt } from '@/lib/engine/karmicDebt'
import type { EngineLang } from '@/lib/engine/lang'
import { analyzePairCaseBrief } from '@/lib/engine/marriageCaseBrief'
import { analyzeMarriageClass, compareMarriageClass } from '@/lib/engine/marriageClass'
import { analyzeMarriageGochar, compareMarriageGochar } from '@/lib/engine/marriageGochar'
import { analyzeMarriageHouses, compareMarriageHouses } from '@/lib/engine/marriageHouses'
import { analyzeMarriageKarma, compareMarriageKarma } from '@/lib/engine/marriageKarma'
import { analyzeMarriageMars, compareMarriageMars } from '@/lib/engine/marriageMars'
import { analyzeMarriageSynastry } from '@/lib/engine/marriageSynastry'
import { analyzeMarriageVivah, compareMarriageVivah } from '@/lib/engine/marriageVivah'
import { analyzeMarriedLife } from '@/lib/engine/marriedLifeAnalysis'
import { analyzeMatchMaking, type MatchMakingResult } from '@/lib/engine/matchMaking'
import { analyzeMilanMarriedLife, type MilanMarriedLifeResult } from '@/lib/engine/milanMarriedLife'
import { analyzeMarriageTiming, resolveMilanRoles, type MilanRole } from '@/lib/engine/milanSuite'
import { analyzePartnerNature, comparePartnerNature } from '@/lib/engine/partnerNature'
import { analyzeSeventhAxis, seventhAxisMatch } from '@/lib/engine/seventhAxis'
import { analyzeSeventhLord, compareSeventhLord } from '@/lib/engine/seventhLord'
import { analyzeVenusJupiterBond, compareVenusJupiterBond } from '@/lib/engine/venusJupiterBond'
import { analyzeVenusMarriage, compareVenusMarriage } from '@/lib/engine/venusMarriage'
import { analyzeVargaBond, compareVargaBond } from '@/lib/engine/vargaBond'
import type { GocharWindows } from '@/lib/readings/relationship'
import type { ChartOutput, UserPlan } from '@/types/astrology'

export interface MilanContext {
  plan: UserPlan
  lang: EngineLang
  now: Date
  roleA: MilanRole
  roleB: MilanRole
  windowsA: GocharWindows
  windowsB: GocharWindows
}

/** Married-life fields the free Milan panel shows (no per-dimension notes, findings or solo readings). */
export interface MilanMarriedTeaser {
  nameA: string
  nameB: string
  summary: string
  moon: MilanMarriedLifeResult['moon']
  home: { tone: MilanMarriedLifeResult['home']['tone']; reading: string; a: { reading: string }; b: { reading: string } }
  tenth: { tone: MilanMarriedLifeResult['tenth']['tone']; reading: string; a: { reading: string }; b: { reading: string } }
  dimensions: Omit<MilanMarriedLifeResult['dimensions'][number], 'note'>[]
}

export type MilanMatchTeaser = Pick<MatchMakingResult, 'headline' | 'summary' | 'lagna' | 'elementNote'>

export interface MilanReadingTeaser {
  full: false
  married: MilanMarriedTeaser | null
  match: MilanMatchTeaser | null
}

/** A for each chart plus the notes that fire between them; null when either side cannot be read. */
function pairOf<T, P>(a: T | null, b: T | null, compare: (a: T, b: T) => P): { a: T; b: T; pair: P } | null {
  return a && b ? { a, b, pair: compare(a, b) } : null
}

function fullSections(chartA: ChartOutput, chartB: ChartOutput, ctx: MilanContext) {
  const { lang } = ctx
  const roles = resolveMilanRoles(chartA, chartB, { personA: ctx.roleA, personB: ctx.roleB })
  const bride: 'a' | 'b' | undefined = ctx.roleA === 'girl' ? 'a' : ctx.roleB === 'girl' ? 'b' : undefined
  const nameA = chartA.meta?.name?.trim() || 'Chart A'
  const nameB = chartB.meta?.name?.trim() || 'Chart B'
  const both = <T,>(fn: (c: ChartOutput) => T | null) => [fn(chartA), fn(chartB)] as const

  const soloA = analyzeMarriedLife(chartA, lang)
  const soloB = analyzeMarriedLife(chartB, lang)
  const axisA = analyzeSeventhAxis(chartA, lang)
  const axisB = analyzeSeventhAxis(chartB, lang)
  const axisMatch = seventhAxisMatch(chartA, chartB, lang)

  const vivah = (() => {
    const [a, b] = both(c => analyzeMarriageVivah(c, lang))
    if (!a || !b) return null
    const pair = compareMarriageVivah(a, b, nameA, nameB, lang)
    const marked = a.harm.length + a.pattern.length + a.debt.length + b.harm.length + b.pattern.length + b.debt.length
    return !marked && !pair.length ? null : { a, b, pair }
  })()

  const gocharA = analyzeMarriageGochar(chartA, { injectWindows: ctx.windowsA }, lang)
  const gocharB = analyzeMarriageGochar(chartB, { injectWindows: ctx.windowsB }, lang)

  // Muhurta search window: the boy's Ju–Sa window, else the girl's, else the first dasha window.
  const boyGochar = roles.aIsBoy ? gocharA : gocharB
  const girlGochar = roles.aIsBoy ? gocharB : gocharA
  const timing = analyzeMarriageTiming(roles.boyChart, roles.girlChart, ctx.now, lang)
  const gocharMuhurta = boyGochar?.muhurtaFrom
    ? { from: boyGochar.muhurtaFrom, to: boyGochar.muhurtaTo }
    : girlGochar?.muhurtaFrom
      ? { from: girlGochar.muhurtaFrom, to: girlGochar.muhurtaTo }
      : timing.antarPairs[0]
        ? { from: timing.antarPairs[0].start, to: timing.antarPairs[0].end }
        : timing.windows[0]
          ? { from: timing.windows[0].start, to: timing.windows[0].end }
          : null

  const intimateA = analyzeIntimateLife(chartA, lang)
  const intimateB = analyzeIntimateLife(chartB, lang)

  return {
    married: analyzeMilanMarriedLife(chartA, chartB, { bride, lang }),
    match: analyzeMatchMaking(chartA, chartB, lang),
    gocharMuhurta,
    soloLife: soloA && soloB ? { a: soloA, b: soloB } : null,
    axis: axisA || axisB || axisMatch ? { a: axisA, b: axisB, match: axisMatch } : null,
    jaya: pairOf(...both(c => analyzeJayaBhava(c, lang)), (a, b) => compareJayaBhava(a, b, nameA, nameB, lang)),
    marriageClass: pairOf(...both(c => analyzeMarriageClass(c, lang)), (a, b) => compareMarriageClass(a, b, nameA, nameB, lang)),
    marriageHouses: pairOf(...both(c => analyzeMarriageHouses(c, lang)), (a, b) => compareMarriageHouses(a, b, nameA, nameB, lang)),
    seventhLord: pairOf(...both(c => analyzeSeventhLord(c, lang)), (a, b) => compareSeventhLord(a, b, nameA, nameB, lang)),
    venusJupiter: pairOf(...both(c => analyzeVenusJupiterBond(c, lang)), (a, b) => compareVenusJupiterBond(a, b, nameA, nameB, lang)),
    marriageVivah: vivah,
    marriageMars: pairOf(...both(c => analyzeMarriageMars(c, {}, lang)), (a, b) => compareMarriageMars(a, b, nameA, nameB, lang)),
    marriageGochar: pairOf(gocharA, gocharB, (a, b) => compareMarriageGochar(a, b, nameA, nameB, lang)),
    partnerNature: pairOf(...both(c => analyzePartnerNature(c, lang)), (a, b) => comparePartnerNature(a, b, nameA, nameB, lang)),
    divorceEnergy: pairOf(...both(c => analyzeDivorceEnergy(c, lang)), (a, b) => compareDivorceEnergy(a, b, nameA, nameB, lang)),
    karmicDebt: pairOf(...both(c => analyzeKarmicDebt(c, lang)), (a, b) => compareKarmicDebt(a, b, nameA, nameB, lang)),
    marriageKarma: pairOf(...both(c => analyzeMarriageKarma(c, lang)), (a, b) => compareMarriageKarma(a, b, nameA, nameB, lang)),
    venusMarriage: pairOf(...both(c => analyzeVenusMarriage(c, lang)), (a, b) => compareVenusMarriage(a, b, nameA, nameB, lang)),
    classical: pairOf(...both(c => analyzeClassicalMarriage(c, lang)), (a, b) => compareClassicalMarriage(a, b, nameA, nameB, lang)),
    synastry: analyzeMarriageSynastry(chartA, chartB, lang),
    vargaBond: pairOf(...both(c => analyzeVargaBond(c, lang)), (a, b) => compareVargaBond(a, b, nameA, nameB, lang)),
    caseBrief: analyzePairCaseBrief(chartA, chartB, { skipGocharScan: true, lang }),
    intimate: intimateA && intimateB ? { a: intimateA, b: intimateB } : null,
  }
}

export type MilanReadingFull = { full: true } & ReturnType<typeof fullSections>

export type MilanReading = MilanReadingFull | MilanReadingTeaser

export function buildMilanReading(chartA: ChartOutput, chartB: ChartOutput, ctx: MilanContext): MilanReading {
  if (ctx.plan !== 'free') return { full: true, ...fullSections(chartA, chartB, ctx) }

  const bride: 'a' | 'b' | undefined = ctx.roleA === 'girl' ? 'a' : ctx.roleB === 'girl' ? 'b' : undefined
  const m = analyzeMilanMarriedLife(chartA, chartB, { bride, lang: ctx.lang })
  const match = analyzeMatchMaking(chartA, chartB, ctx.lang)
  const house = (h: MilanMarriedLifeResult['home']) => ({ tone: h.tone, reading: h.reading, a: { reading: h.a.reading }, b: { reading: h.b.reading } })
  return {
    full: false,
    married: m && {
      nameA: m.nameA,
      nameB: m.nameB,
      summary: m.summary,
      moon: m.moon,
      home: house(m.home),
      tenth: house(m.tenth),
      dimensions: m.dimensions.map(({ note: _note, ...d }) => d),
    },
    match: match && { headline: match.headline, summary: match.summary, lagna: match.lagna, elementNote: match.elementNote },
  }
}
