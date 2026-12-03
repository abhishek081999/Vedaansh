'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/milan/MilanPrintPreview.tsx
//  Opens the Kundali Milan print preview in a new tab (same UX as chart PDF).
//  The report HTML is built on the server (POST /api/readings/milan-report,
//  Gold+), so the report generator never ships to the browser.
// ─────────────────────────────────────────────────────────────

import type { ChartOutput } from '@/types/astrology'
import type { GanaSchool } from '@/lib/engine/ashtakoot'
import type { EngineLang } from '@/lib/engine/lang'
import type { MilanRole } from '@/lib/engine/milanSuite'
import { birthFromChart, fetchReading } from '@/hooks/useReading'

export interface OpenMilanPrintArgs {
  chartA: ChartOutput
  chartB: ChartOutput
  roleA?: MilanRole
  roleB?: MilanRole
  ganaSchool?: GanaSchool
  lang?: EngineLang
}

/**
 * Fetch the report and show it in a new tab. The tab is opened before the
 * request so popup blockers still treat it as part of the click.
 * Resolves to false when the report could not be shown (the error is thrown).
 */
export async function openMilanPrintPage(args: OpenMilanPrintArgs): Promise<boolean> {
  const { chartA, chartB, roleA = 'boy', roleB = 'girl', ganaSchool = 'classical', lang = 'en' } = args
  const tab = window.open('', '_blank')
  let html: string
  try {
    ;({ html } = await fetchReading<{ html: string }>('milan-report', chartA, lang, {
      partner: birthFromChart(chartB),
      roleA,
      roleB,
      ganaSchool,
    }))
  } catch (err) {
    tab?.close()
    throw err
  }

  const url = URL.createObjectURL(new Blob([html], { type: 'text/html; charset=utf-8' }))
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
  if (tab) {
    tab.location.href = url
    return true
  }
  const a = document.createElement('a')
  a.href = url
  a.download = `milan-${chartA.meta.name}-${chartB.meta.name}`.replace(/[^a-z0-9-_]+/gi, '_') + '.html'
  a.click()
  return false
}
