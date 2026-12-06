// ─────────────────────────────────────────────────────────────
//  src/lib/readings/relationship.ts
//  Relationship & Marriage reading as sent by POST /api/readings/relationship.
//  Pure: the route passes in the Ju–Sa marriage transit windows.
//
//  Free gets the hero card and score teaser (first sentences only).
//  Gold+ gets every section of the marriage desk.
// ─────────────────────────────────────────────────────────────

import { analyzeClassicalMarriage } from '@/lib/engine/classicalMarriage'
import { analyzeDivorceEnergy } from '@/lib/engine/divorceEnergy'
import { analyzeIntimateLife } from '@/lib/engine/intimateLife'
import { analyzeJayaBhava } from '@/lib/engine/jayaBhava'
import { analyzeKarmicDebt } from '@/lib/engine/karmicDebt'
import type { EngineLang } from '@/lib/engine/lang'
import { analyzeMarriageCaseBrief } from '@/lib/engine/marriageCaseBrief'
import { analyzeMarriageClass } from '@/lib/engine/marriageClass'
import { analyzeMarriageGochar, type MarriageGocharOptions } from '@/lib/engine/marriageGochar'
import { analyzeMarriageHouses } from '@/lib/engine/marriageHouses'
import { analyzeMarriageKarma } from '@/lib/engine/marriageKarma'
import { analyzeMarriageMars } from '@/lib/engine/marriageMars'
import { analyzeMarriageVivah } from '@/lib/engine/marriageVivah'
import {
  analyzeMarriedLife,
  type HouseSnapshot,
  type MarriedLifeAnalysis,
  type SignificatorCard,
} from '@/lib/engine/marriedLifeAnalysis'
import { analyzePartnerNature } from '@/lib/engine/partnerNature'
import { analyzeSeventhAxis } from '@/lib/engine/seventhAxis'
import { analyzeSeventhLord } from '@/lib/engine/seventhLord'
import { analyzeVenusJupiterBond } from '@/lib/engine/venusJupiterBond'
import { analyzeVenusMarriage } from '@/lib/engine/venusMarriage'
import { analyzeVargaBond } from '@/lib/engine/vargaBond'
import { firstSentence } from '@/lib/readings/career'
import type { ChartOutput, UserPlan } from '@/types/astrology'

/** What the hero card and the free score grid show. The full analysis also fits this shape. */
export interface MarriageHeroData {
  headline: string
  summary: string
  dimensions: MarriedLifeAnalysis['dimensions']
  significators: Pick<SignificatorCard, 'id' | 'placement'>[]
  seventh: Pick<HouseSnapshot, 'signName' | 'occupants' | 'lordName' | 'lordHouse'>
}

export interface RelationshipReadingTeaser {
  full: false
  married: MarriageHeroData | null
}

export type GocharWindows = NonNullable<MarriageGocharOptions['injectWindows']>

function fullSections(chart: ChartOutput, lang: EngineLang, windows: GocharWindows) {
  return {
    married: analyzeMarriedLife(chart, lang),
    axis: analyzeSeventhAxis(chart, lang),
    intimate: analyzeIntimateLife(chart, lang),
    jaya: analyzeJayaBhava(chart, lang),
    marriageClass: analyzeMarriageClass(chart, lang),
    marriageHouses: analyzeMarriageHouses(chart, lang),
    seventhLord: analyzeSeventhLord(chart, lang),
    karmicDebt: analyzeKarmicDebt(chart, lang),
    venusJupiter: analyzeVenusJupiterBond(chart, lang),
    marriageVivah: analyzeMarriageVivah(chart, lang),
    marriageMars: analyzeMarriageMars(chart, undefined, lang),
    marriageGochar: analyzeMarriageGochar(chart, { injectWindows: windows }, lang),
    partnerNature: analyzePartnerNature(chart, lang),
    divorceEnergy: analyzeDivorceEnergy(chart, lang),
    classical: analyzeClassicalMarriage(chart, lang),
    marriageKarma: analyzeMarriageKarma(chart, lang),
    venusMarriage: analyzeVenusMarriage(chart, lang),
    vargaBond: analyzeVargaBond(chart, lang),
    caseBrief: analyzeMarriageCaseBrief(chart, { skipGocharScan: true, lang }),
  }
}

export type RelationshipReadingFull = { full: true } & ReturnType<typeof fullSections>

export type RelationshipReading = RelationshipReadingFull | RelationshipReadingTeaser

export function buildRelationshipReading(
  chart: ChartOutput,
  ctx: { plan: UserPlan; lang: EngineLang; windows: GocharWindows },
): RelationshipReading {
  if (ctx.plan !== 'free') return { full: true, ...fullSections(chart, ctx.lang, ctx.windows) }

  const m = analyzeMarriedLife(chart, ctx.lang)
  return {
    full: false,
    married: m && {
      headline: m.headline,
      summary: m.summary,
      dimensions: m.dimensions.map(d => ({ ...d, summary: firstSentence(d.summary) })),
      significators: m.significators.map(s => ({ id: s.id, placement: s.placement })),
      seventh: {
        signName: m.seventh.signName,
        occupants: m.seventh.occupants,
        lordName: m.seventh.lordName,
        lordHouse: m.seventh.lordHouse,
      },
    },
  }
}
