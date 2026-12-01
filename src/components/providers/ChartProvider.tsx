'use client'
import { usePathname, useRouter } from '@/i18n/navigation'
import React, { createContext, useContext, useState, useCallback, useEffect, useRef, Dispatch, SetStateAction } from 'react'
import type { ChartOutput } from '@/types/astrology'

/** Routes that mount HomeClient (and therefore ChartFormDrawer). */
const FORM_HOST_PATHS = new Set(['/', '/home'])

/** The API sends Vimshottari to Pratyantar only; hydration rebuilds it to Sukshma and below. */
function hasFullVimshottari(nodes: ChartOutput['dashas']['vimshottari'] | undefined): boolean {
  return !!nodes?.[0]?.children?.[0]?.children?.[0]?.children?.length
}

function hasCompleteClientHydration(chart: ChartOutput): boolean {
  const d = chart.dashas
  const hasDashas = !!(d?.chara?.length && d?.chara_fe?.length && d?.mandook?.length && d?.sthir?.length && d?.kalachakra?.length && d?.yogini?.length)
    && hasFullVimshottari(d?.vimshottari)
  const hasLagnas = Number.isFinite(chart.lagnas?.induLagna) && Number.isFinite(chart.lagnas?.bhriguBindu)
  return hasDashas && hasLagnas
}

async function hydrateChartAsync(chart: ChartOutput): Promise<ChartOutput> {
  if (!chart.grahas?.length) return chart
  const [{ hydrateSpecialLagnas }, { hydrateCharaDashas }] = await Promise.all([
    import('@/lib/engine/astroDetailsDerived'),
    import('@/lib/engine/dasha/hydrateChara'),
  ])
  let next = chart
  if (chart.lagnas) {
    const lagnas = hydrateSpecialLagnas(chart.lagnas, chart.grahas)
    if (lagnas !== chart.lagnas) next = { ...next, lagnas }
  }
  return hydrateCharaDashas(next)
}

interface ChartContextType {
  chart: ChartOutput | null
  setChart: Dispatch<SetStateAction<ChartOutput | null>>
  isFormOpen: boolean
  setIsFormOpen: Dispatch<SetStateAction<boolean>>
  pendingDestination: string | null
  setPendingDestination: Dispatch<SetStateAction<string | null>>
  /**
   * When true, home BirthForm must not auto-submit from leftover URL birth params
   * (brand/logo → landing). Cleared once the URL is clean again.
   */
  skipUrlHydration: boolean
  setSkipUrlHydration: (skip: boolean) => void
  /** Clear chart/form and block URL re-hydration so the landing page can show. */
  clearToLanding: () => void
  /**
   * Open the birth form from any route. The form drawer is only mounted by HomeClient
   * (`/` and `/home`), so on other routes we hop to `/?new=true` and return to the
   * current page (via pendingDestination) once the chart is calculated.
   */
  openBirthForm: () => void
}

const ChartContext = createContext<ChartContextType | undefined>(undefined)

export function ChartProvider({ children }: { children: React.ReactNode }) {
  const [chart, setChartState] = useState<ChartOutput | null>(null)
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [pendingDestination, setPendingDestination] = useState<string | null>(null)
  const [skipUrlHydration, setSkipUrlHydration] = useState(false)
  const hydrateGen = useRef(0)
  const pathname = usePathname() ?? '/'
  const router = useRouter()

  const setChart: Dispatch<SetStateAction<ChartOutput | null>> = useCallback((action) => {
    setChartState(prev => {
      const next = typeof action === 'function' ? action(prev) : action
      if (!next?.grahas?.length) return next

      // Fresh API charts already include dashas + special lagnas — paint immediately.
      if (hasCompleteClientHydration(next)) return next

      const gen = ++hydrateGen.current
      void hydrateChartAsync(next).then((hydrated) => {
        if (gen !== hydrateGen.current) return
        setChartState(hydrated)
      })
      return next
    })
  }, [])

  const clearToLanding = useCallback(() => {
    setSkipUrlHydration(true)
    setPendingDestination(null)
    setIsFormOpen(false)
    setChartState(null)
    hydrateGen.current += 1 // cancel in-flight client hydration
  }, [])

  const openBirthForm = useCallback(() => {
    if (FORM_HOST_PATHS.has(pathname)) {
      setIsFormOpen(true)
      return
    }
    setPendingDestination(pathname)
    setIsFormOpen(true)
    router.push('/?new=true')
  }, [pathname, router])

  // Backfill legacy in-memory charts once (lazy engine import — not on every route's critical path)
  useEffect(() => {
    setChartState(prev => {
      if (!prev?.grahas?.length || hasCompleteClientHydration(prev)) return prev
      const gen = ++hydrateGen.current
      void hydrateChartAsync(prev).then((hydrated) => {
        if (gen !== hydrateGen.current) return
        setChartState(hydrated)
      })
      return prev
    })
  }, [])

  return (
    <ChartContext.Provider
      value={{
        chart,
        setChart,
        isFormOpen,
        setIsFormOpen,
        pendingDestination,
        setPendingDestination,
        skipUrlHydration,
        setSkipUrlHydration,
        clearToLanding,
        openBirthForm,
      }}
    >
      {children}
    </ChartContext.Provider>
  )
}

export function useChart() {
  const context = useContext(ChartContext)
  if (!context) throw new Error('useChart must be used within ChartProvider')
  return context
}
