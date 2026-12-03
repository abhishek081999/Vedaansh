'use client'
// Compare page state: the two charts, roles, guna score, views and saving.
import { useFetchCalculatedChart } from '@/features/charts/calculateQuery'
import { apiFetch, ApiError } from '@/lib/query/api'
import { useQuery } from '@tanstack/react-query'
import { useState, useMemo, useRef, useCallback } from 'react'
import { useSession } from 'next-auth/react'
import { useSearchParams } from 'next/navigation'
import { useTranslations } from 'next-intl'
import type { ChartOutput } from '@/types/astrology'
import { useLang } from '@/i18n/useLang'
import type { GanaSchool } from '@/lib/engine/ashtakoot'
import { pairAshtakoot } from '@/lib/milan/pairAshtakoot'
import { awarenessItems, getCompatibility, getVerdict, kootaLabels } from '@/lib/engine/compareCompat'
import type { MilanRole } from '@/lib/engine/milanSuite'
import { planMeetsUiGate } from '@/lib/ui/planGate'
import { hydrateMoonDashas } from '@/lib/engine/dasha/hydrateMoonDashas'
import { View, ChartTool, personPayload } from './compareShared'

export function useComparePage() {

  const fetchChart = useFetchCalculatedChart()
  const t = useTranslations('compare')
  const { lang, hi } = useLang()
  const { data: session, status } = useSession()
  const searchParams = useSearchParams()
  const milanId = searchParams.get('milanId')
  const userPlan = (session?.user?.plan ?? 'free')
  const fullMilan = planMeetsUiGate(userPlan, 'gold')
  const [step, setStep] = useState<'a' | 'b' | 'done'>('a')
  const [chartA, setChartA] = useState<ChartOutput | null>(null)
  const [chartB, setChartB] = useState<ChartOutput | null>(null)
  const [view, setView] = useState<View>('verdict')
  const [chartTool, setChartTool] = useState<ChartTool>('charts')
  const [person, setPerson] = useState<'a' | 'b'>('a')
  const [roleA, setRoleA] = useState<MilanRole>('boy')
  const [roleB, setRoleB] = useState<MilanRole>('girl')
  const [ganaSchool, setGanaSchool] = useState<GanaSchool>('classical')
  const [selectorFor, setSelectorFor] = useState<'a' | 'b' | null>(null)
  const [loadingChart, setLoadingChart] = useState(false)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [savingMilan, setSavingMilan] = useState(false)
  const [saveMessage, setSaveMessage] = useState<string | null>(null)
  const selectorForRef = useRef<'a' | 'b' | null>(null)

  const handleViewChange = useCallback((id: View) => {
    setView(id)
  }, [])

  // Open a saved match from My Charts (?milanId=): load it, calculate both charts, then fill the page once.
  const savedQuery = useQuery({
    queryKey: ['milan', 'saved', milanId] as const,
    queryFn: async () => {
      const json = await apiFetch<{
        milan: {
          personA: Record<string, unknown>
          personB: Record<string, unknown>
          roleA: MilanRole
          roleB: MilanRole
          ganaSchool: GanaSchool
        }
      }>(`/api/milan/${milanId}`)
      const calc = (person: Record<string, unknown>) => fetchChart(person as Parameters<typeof fetchChart>[0])
      const [a, b] = (await Promise.all([calc(json.milan.personA), calc(json.milan.personB)])).map(hydrateMoonDashas)
      return { a, b, milan: json.milan }
    },
    enabled: Boolean(milanId),
    staleTime: Infinity,
    retry: false,
  })
  const openingSaved = Boolean(milanId) && savedQuery.isFetching
  const [appliedSaved, setAppliedSaved] = useState<unknown>(null)
  if (savedQuery.data && savedQuery.data !== appliedSaved) {
    setAppliedSaved(savedQuery.data)
    setChartA(savedQuery.data.a)
    setChartB(savedQuery.data.b)
    setRoleA(savedQuery.data.milan.roleA)
    setRoleB(savedQuery.data.milan.roleB)
    setGanaSchool(savedQuery.data.milan.ganaSchool)
    setStep('done')
    setSaveMessage(t('save.openedFromCharts'))
    setLoadError(null)
  }
  if (savedQuery.error && savedQuery.error !== appliedSaved) {
    const e = savedQuery.error
    setAppliedSaved(e)
    setLoadError(
      e instanceof ApiError
        ? (typeof e.body?.error === 'string' ? e.body.error : t('errors.openSaved'))
        : e.message || t('errors.openSaved'),
    )
  }

  const openSelector = useCallback((who: 'a' | 'b') => {
    selectorForRef.current = who
    setLoadError(null)
    setSelectorFor(who)
  }, [])

  const closeSelector = useCallback(() => {
    selectorForRef.current = null
    setSelectorFor(null)
  }, [])

  const handleSelectSaved = useCallback(async (c: {
    name: string
    birthDate: string
    birthTime: string
    birthPlace: string
    latitude: number
    longitude: number
    timezone: string
  }) => {
    const who = selectorForRef.current
    setLoadingChart(true)
    setLoadError(null)
    closeSelector()
    try {
      const data = await fetchChart({
          name: c.name,
          birthDate: c.birthDate,
          birthTime: c.birthTime,
          birthPlace: c.birthPlace,
          latitude: c.latitude,
          longitude: c.longitude,
          timezone: c.timezone,
        })
      if (who === 'a') {
        setChartA(hydrateMoonDashas(data))
        setStep('b')
      } else if (who === 'b') {
        setChartB(hydrateMoonDashas(data))
        setStep('done')
      }
    } catch (e) {
      console.error('Failed to load chart', e)
      setLoadError(t('errors.network'))
    } finally {
      setLoadingChart(false)
    }
  }, [closeSelector, t, fetchChart])

  const items = useMemo(
    () => (chartA && chartB ? getCompatibility(chartA, chartB, lang) : []),
    [chartA, chartB, lang],
  )
  
  const ashtakootScore = useMemo(
    () => (chartA && chartB ? pairAshtakoot(chartA, chartB, roleA, ganaSchool, lang) : null),
    [chartA, chartB, roleA, ganaSchool, lang],
  )

  const labels = useMemo(() => kootaLabels(lang), [lang])

  const verdict = useMemo(() => (ashtakootScore ? getVerdict(ashtakootScore, lang) : null), [ashtakootScore, lang])
  const awareness = useMemo(() => (ashtakootScore ? awarenessItems(ashtakootScore, lang) : []), [ashtakootScore, lang])

  const saveMilan = useCallback(async () => {
    if (!chartA || !chartB || !ashtakootScore) return
    if (status !== 'authenticated') {
      setSaveMessage(t('save.signInRequired'))
      return
    }
    setSavingMilan(true)
    setSaveMessage(null)
    try {
      await apiFetch('/api/milan/save', {
        method: 'POST',
        json: {
          name: `${chartA.meta.name} & ${chartB.meta.name}`.slice(0, 120),
          roleA,
          roleB,
          ganaSchool,
          gunaTotal: ashtakootScore.total,
          personA: personPayload(chartA),
          personB: personPayload(chartB),
        },
      })
      setSaveMessage(t('save.saved'))
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) {
        setSaveMessage(t('save.signInRequired'))
      } else if (e instanceof ApiError && typeof e.body?.error === 'string') {
        setSaveMessage(e.body.error)
      } else {
        setSaveMessage(t('save.failed'))
      }
    } finally {
      setSavingMilan(false)
    }
  }, [chartA, chartB, ashtakootScore, status, roleA, roleB, ganaSchool, t])

  const openMilanPrintPage = useCallback(async () => {
    if (!fullMilan || !chartA || !chartB || !ashtakootScore) return
    const { openMilanPrintPage: openPage } = await import('@/features/milan/MilanPrintPreview')
    // The report is built on the server for the plan in MongoDB.
    await openPage({ chartA, chartB, roleA, roleB, ganaSchool, lang })
      .catch((err: unknown) => window.alert(err instanceof Error ? err.message : String(err)))
  }, [fullMilan, chartA, chartB, ashtakootScore, roleA, roleB, ganaSchool, lang])

  return {
    fetchChart,
    t,
    lang,
    hi,
    session,
    status,
    searchParams,
    milanId,
    userPlan,
    fullMilan,
    step,
    setStep,
    chartA,
    setChartA,
    chartB,
    setChartB,
    view,
    setView,
    chartTool,
    setChartTool,
    person,
    setPerson,
    roleA,
    setRoleA,
    roleB,
    setRoleB,
    ganaSchool,
    setGanaSchool,
    selectorFor,
    setSelectorFor,
    loadingChart,
    setLoadingChart,
    loadError,
    setLoadError,
    openingSaved,
    savingMilan,
    setSavingMilan,
    saveMessage,
    setSaveMessage,
    selectorForRef,
    handleViewChange,
    openSelector,
    closeSelector,
    handleSelectSaved,
    items,
    ashtakootScore,
    labels,
    verdict,
    awareness,
    saveMilan,
    openMilanPrintPage,
  }
}

export type ComparePageState = ReturnType<typeof useComparePage>
