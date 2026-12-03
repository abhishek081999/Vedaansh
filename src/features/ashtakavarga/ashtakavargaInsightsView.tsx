'use client'
// Ashtakavarga insight values derived after the insights guard.
import type { AshtakavargaInsightsState } from './useAshtakavargaInsights'

/** Values derived once the insights exist (khandas, peaks, yoga count). */
export function makeAshtakavargaInsightsView(s: AshtakavargaInsightsState, { insights }: { insights: NonNullable<AshtakavargaInsightsState['insights']> }) {


  const khandaList = [
    insights.khandas.bandhu,
    insights.khandas.sevak,
    insights.khandas.poshak,
    insights.khandas.ghatak,
  ]
  const khandaMax = Math.max(...khandaList.map((k) => k.total), 1)
  const ieMax = Math.max(insights.internalExternal.internal, insights.internalExternal.external, 1)
  const dominantKhanda = khandaList.find((k) => k.id === insights.khandas.dominant)
  const peakStage = insights.lifeStages.find((s) => s.id === insights.lifeStagePeak)
  const peakDir = insights.directions.find((d) => d.id === insights.directionPeak)
  const activeYogaCount =
    Number(insights.yogas.growthAt37) + Number(insights.yogas.wealthAt40) + Number(insights.yogas.strongLagna)

  return { khandaList, khandaMax, ieMax, dominantKhanda, peakStage, peakDir, activeYogaCount }
}

export type AshtakavargaInsightsView = ReturnType<typeof makeAshtakavargaInsightsView>
