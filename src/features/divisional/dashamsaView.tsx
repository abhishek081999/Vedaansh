'use client'
// D10 view values derived after the analysis guard.
import type { DashamsaWorkspaceState } from './useDashamsaWorkspace'

/** Values derived once the D10 analysis exists (dasha overlay, D10 lagna and grahas, practical sections). */
export function makeDashamsaView(s: DashamsaWorkspaceState, { analysis, practical }: { analysis: NonNullable<DashamsaWorkspaceState['analysis']>; practical: NonNullable<DashamsaWorkspaceState['practical']> }) {
  const { chart } = s


  const dasha = analysis.dashaOverlay
  const dashaHighlights = dasha?.highlightHouses ?? []
  const d10Asc = analysis.d10Lagna
  const d10Grahas = chart.vargas?.D10 ?? []
  const { karma, sectors, pending, bondage, karmaYoga, circuit, survival } = practical

  return { dasha, dashaHighlights, d10Asc, d10Grahas, karma, sectors, pending, bondage, karmaYoga, circuit, survival }
}

export type DashamsaView = ReturnType<typeof makeDashamsaView>
