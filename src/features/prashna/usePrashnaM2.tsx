'use client'
// Prashna M2 state: method, question, frozen chart and readings.
import { useFetchCalculatedChart } from '@/features/charts/calculateQuery'
import { DEFAULT_AYANAMSHA } from '@/types/astrology'
import { useTranslations } from 'next-intl'
import { useLang } from '@/i18n/useLang'
import { GRAHA_HI, RASHI_HI } from '@/i18n/jyotish'
import { useState, useEffect, useCallback, useMemo, useRef } from 'react'
import { useSession } from 'next-auth/react'
import { getSavedLocation, type LocationValue } from '@/components/ui/LocationPicker'
import type { ChartOutput, Rashi } from '@/types/astrology'
import { useChartStyle } from '@/components/providers/ChartStyleProvider'
import { planMeetsUiGate } from '@/lib/ui/planGate'
import { getKPSubLord } from '@/lib/engine/nakshatraAdvanced'
import { runKrishneeyamPrashna, RASHI_NAMES, SIGN_LORDS, type PrashnaCategory, type KrishneeyamResult } from '@/lib/engine/krishneeyam'
import { runSatpanchasika, satpanchasikaQuestions, type ContestRole, type SatpanchasikaQuestion, type SatpanchasikaReading } from '@/lib/engine/satpanchasikaEngine'
import { runVedicPrashna, type VedicPrashnaReading, type VedicTopic } from '@/lib/engine/vedicPrashna'
import { analyseLagnaStability, type StabilityResult } from '@/lib/engine/prashnaStability'
import { KPMode, HouseReference, AroodhaMode, PAID_PRASHNA_MODES, SAT_HISTORY_VERDICT, formatCaptureDateTime, HistoryEntry } from './prashnaM2Shared'

export function usePrashnaM2() {

  const fetchChart = useFetchCalculatedChart()

  const t = useTranslations('prashna')
  const { lang } = useLang()
  const u = useTranslations('prashna.ui')
  const hi = lang === 'hi'
  /** Sign name in the page language. */
  const rn = (r: number) => (hi ? RASHI_HI[r as Rashi] : RASHI_NAMES[r]) ?? String(r)
  /** Planet given as an id or an English name, shown in the page language. */
  const planetHi = useCallback((v: string) => {
    if (!hi) return v
    const byName: Record<string, string> = { Sun: 'Su', Moon: 'Mo', Mars: 'Ma', Mercury: 'Me', Jupiter: 'Ju', Venus: 'Ve', Saturn: 'Sa', Rahu: 'Ra', Ketu: 'Ke' }
    const id = (byName[v] ?? v) as keyof typeof GRAHA_HI
    return GRAHA_HI[id] ?? v
  }, [hi])
  const boldTag = { b: (chunks: React.ReactNode) => <strong>{chunks}</strong> }
  const goldTag = { b: (chunks: React.ReactNode) => <strong style={{ color: 'var(--gold)' }}>{chunks}</strong> }
  const { data: session } = useSession()
  const userPlan = (session?.user?.plan ?? 'free')
  const canUsePaidModes = planMeetsUiGate(userPlan, 'gold')

  const [now, setNow] = useState(new Date())
  const [frozen, setFrozen] = useState(false)
  const [frozenAt, setFrozenAt] = useState<Date | null>(null)
  const [elapsed, setElapsed] = useState(0)
  const [location, setLocation] = useState<LocationValue>(getSavedLocation)
  const [chart, setChart] = useState<ChartOutput | null>(null)
  const [loading, setLoading] = useState(false)
  const { chartStyle: style, setChartStyle: setStyle } = useChartStyle()
  const [varga, setVarga] = useState<'D1' | 'D9'>('D1')
  const [mounted, setMounted] = useState(false)
  const [isMobile, setIsMobile] = useState(false)
  const [chartSize, setChartSize] = useState(420)
  const [expandedSections, setExpandedSections] = useState<Set<string>>(new Set(['core', 'timing', 'category']))
  const [mode, setMode] = useState<KPMode>('satpanchasika')
  const modeLocked = !canUsePaidModes && PAID_PRASHNA_MODES.has(mode)
  const [kpNumber, setKpNumber] = useState<number | ''>('')
  const [category, setCategory] = useState<PrashnaCategory>('yes_no')
  const [satQuestion, setSatQuestion] = useState<SatpanchasikaQuestion>('work')
  const [satHouse, setSatHouse] = useState(1)
  const [vedicTopic, setVedicTopic] = useState<VedicTopic>('general')
  const [useCustomTime, setUseCustomTime] = useState(false)
  const [customTime, setCustomTime] = useState('')
  const [contestRole, setContestRole] = useState<ContestRole>('defender')
  const [isRainySeason, setIsRainySeason] = useState(false)
  const [houseReference, setHouseReference] = useState<HouseReference>('udaya')
  const [aroodhaMode, setAroodhaMode] = useState<AroodhaMode>('auto_lagna')
  const [aroodha, setAroodha] = useState<number | ''>('')
  const [questionText, setQuestionText] = useState('')
  const [bodyTouch, setBodyTouch] = useState('')
  const [showHistory, setShowHistory] = useState(false)
  const [history, setHistory] = useState<HistoryEntry[]>([])
  const [error, setError] = useState<string | null>(null)
  const savedHistoryIdRef = useRef<string | null>(null)

  // Load history on mount
  useEffect(() => {
    if (typeof window === 'undefined') return
    try {
      const saved = localStorage.getItem('prashna_history')
      if (saved) setHistory(JSON.parse(saved))
    } catch { /* ignore */ }
  }, [])

  const saveToHistory = useCallback((entry: HistoryEntry) => {
    if (savedHistoryIdRef.current === entry.id) return
    savedHistoryIdRef.current = entry.id
    setHistory(prev => {
      if (prev.some(h => h.id === entry.id)) return prev
      const next = [entry, ...prev].slice(0, 50) // keep last 50
      try { localStorage.setItem('prashna_history', JSON.stringify(next)) } catch { /* ignore */ }
      return next
    })
  }, [])

  const toggleSection = (id: string) => setExpandedSections(prev => {
    const next = new Set(prev)
    next.has(id) ? next.delete(id) : next.add(id)
    return next
  })

  useEffect(() => {
    const check = () => {
      const mobile = window.innerWidth < 1024
      setIsMobile(mobile)
      setChartSize(mobile ? Math.min(window.innerWidth - 48, 380) : 420)
    }
    check()
    window.addEventListener('resize', check)
    return () => window.removeEventListener('resize', check)
  }, [])

  useEffect(() => {
    setMounted(true)
    const t = setInterval(() => {
      const n = new Date()
      setNow(n)
      if (frozenAt) setElapsed(Math.floor((n.getTime() - frozenAt.getTime()) / 1000))
    }, 1000)
    return () => clearInterval(t)
  }, [frozenAt])

  const calculateChart = useCallback(async (targetDate: Date, wallClock?: { birthDate: string; birthTime: string }) => {
    setLoading(true)
    setError(null)
    const { birthDate, birthTime } = wallClock ?? formatCaptureDateTime(targetDate, location.tz)
    try {
      const data = await fetchChart({
          name: t('page.chartName'),
          birthDate,
          birthTime,
          birthPlace: location.name,
          latitude: location.lat, longitude: location.lng, timezone: location.tz,
          prashnaNumber: kpNumber === '' ? undefined : kpNumber,
          settings: { ayanamsha: DEFAULT_AYANAMSHA, houseSystem: 'whole_sign' },
        })
      setChart(data)
    } catch (err) {
      console.error('Prashna error:', err)
      setError(err instanceof Error ? err.message : t('page.network'))
      setFrozen(false)
      setFrozenAt(null)
      setElapsed(0)
      savedHistoryIdRef.current = null
    } finally { setLoading(false) }
  }, [location, kpNumber, t, fetchChart])

  const handleAction = () => {
    if (frozen) {
      setFrozen(false)
      setChart(null)
      setFrozenAt(null)
      setElapsed(0)
      setError(null)
      savedHistoryIdRef.current = null
    } else {
      if (modeLocked) return
      const captured = new Date()
      const past = useCustomTime && customTime
        ? { birthDate: customTime.slice(0, 10), birthTime: `${customTime.slice(11, 16)}:00` }
        : undefined
      if (useCustomTime && !past) {
        setError(t('page.needTime'))
        return
      }
      setFrozen(true)
      setFrozenAt(captured)
      setElapsed(0)
      calculateChart(captured, past)
    }
  }

  const selectMode = (m: KPMode) => {
    if (frozen) return
    setMode(m)
  }

  const arudhaLagnaRashi = chart?.arudhas?.AL

  const resolvedAroodhaRashi = useMemo((): Rashi | null => {
    if (!chart) return null
    if (aroodhaMode === 'manual') return aroodha === '' ? null : Number(aroodha) as Rashi
    if (aroodhaMode === 'auto_al' && arudhaLagnaRashi) return arudhaLagnaRashi
    return chart.lagnas.ascRashi
  }, [chart, aroodhaMode, aroodha, arudhaLagnaRashi])

  const krishneeyamResult = useMemo((): KrishneeyamResult | null => {
    if (!chart || mode !== 'krishneeyam') return null
    const sun = chart.grahas.find(g => g.id === 'Su')
    const moon = chart.grahas.find(g => g.id === 'Mo')
    if (!sun || !moon) return null
    const houseRefRashi = houseReference === 'arudha' && arudhaLagnaRashi
      ? arudhaLagnaRashi
      : chart.lagnas.ascRashi
    return runKrishneeyamPrashna({
      lagnaRashi: chart.lagnas.ascRashi, lagnaDegreeFull: chart.lagnas.ascDegree,
      lagnaSignDegree: chart.lagnas.ascDegree % 30,
      sunRashi: sun.rashi, sunDegreeFull: sun.totalDegree,
      moonRashi: moon.rashi, moonDegreeFull: moon.totalDegree,
      moonDignity: moon.dignity, moonIsRetro: moon.isRetro, moonIsCombust: moon.isCombust,
      grahas: chart.grahas, tithiNumber: chart.panchang.tithi.number,
      tithiPaksha: chart.panchang.tithi.paksha as 'shukla' | 'krishna',
      varaDayNumber: chart.panchang.vara.number, nakshatraIndex: chart.panchang.nakshatra.index,
      aroodhaRashi: resolvedAroodhaRashi,
      category, bodyTouchPart: bodyTouch || undefined,
      houseReferenceRashi: houseRefRashi,
      houseReferenceType: houseReference,
    }, lang)
  }, [chart, mode, resolvedAroodhaRashi, category, bodyTouch, houseReference, arudhaLagnaRashi, lang])

  const satResult = useMemo((): { reading: SatpanchasikaReading | null; error: string | null } => {
    if (!chart || mode !== 'satpanchasika') return { reading: null, error: null }
    try {
      return {
        reading: runSatpanchasika(chart, {
          question: satQuestion,
          contestRole,
          house: satHouse,
          season: isRainySeason ? 'rainy' : undefined,
        }, lang),
        error: null,
      }
    } catch (err) {
      console.error('Satpanchasika error:', err)
      return { reading: null, error: t('page.unreadable') }
    }
  }, [chart, mode, satQuestion, contestRole, satHouse, isRainySeason, lang, t])
  const satpanchasikaReading = satResult.reading
  const satQuestionList = useMemo(() => satpanchasikaQuestions(lang), [lang])

  const vedicResult = useMemo((): { reading: VedicPrashnaReading | null; error: string | null } => {
    if (!chart || mode !== 'vedic' || modeLocked) return { reading: null, error: null }
    try {
      return { reading: runVedicPrashna(chart, vedicTopic, lang), error: null }
    } catch (err) {
      console.error('Vedic prashna error:', err)
      return { reading: null, error: t('page.unreadable') }
    }
  }, [chart, mode, modeLocked, vedicTopic, lang, t])
  const vedicReading = vedicResult.reading

  const stability = useMemo((): StabilityResult | null => {
    if (!chart) return null
    try {
      if (mode === 'satpanchasika') {
        return analyseLagnaStability(chart, c => t(`verdict.${runSatpanchasika(c, { question: satQuestion, contestRole, house: satHouse, season: isRainySeason ? 'rainy' : undefined }).verdict}`))
      }
      if (mode === 'vedic' && !modeLocked) {
        return analyseLagnaStability(chart, c => t(`verdict.${runVedicPrashna(c, vedicTopic).verdict}`))
      }
    } catch { /* the reading itself reports the error */ }
    return null
  }, [chart, mode, modeLocked, satQuestion, contestRole, satHouse, isRainySeason, vedicTopic, t])

  const setHistoryOutcome = (id: string, outcome: 'hit' | 'miss') => setHistory(prev => {
    const next = prev.map(h => h.id === id ? { ...h, outcome: h.outcome === outcome ? undefined : outcome } : h)
    try { localStorage.setItem('prashna_history', JSON.stringify(next)) } catch { /* ignore */ }
    return next
  })
  const marked = history.filter(h => h.outcome)
  const hits = marked.filter(h => h.outcome === 'hit').length

  const chartLagnaSource = houseReference === 'arudha' ? 'arudha' : 'natal'

  const rulingPlanets = useMemo(() => {
    if (!chart) return []
    const moon = chart.grahas.find(g => g.id === 'Mo')
    if (!moon) return []
    const ascLord = SIGN_LORDS[chart.lagnas.ascRashi]
    const moonStar = getKPSubLord(moon.totalDegree).nakshatraLord
    const ascStar = getKPSubLord(chart.lagnas.ascDegree).nakshatraLord
    return [
      { label: t('page.dayLord'), value: planetHi(String(chart.panchang.vara.lord)) },
      { label: t('page.moonSignLord'), value: planetHi(String(SIGN_LORDS[moon.rashi])) },
      { label: t('page.moonStarLord'), value: planetHi(String(moonStar)) },
      { label: t('page.lagnaLord'), value: planetHi(String(ascLord)) },
      { label: t('page.lagnaStarLord'), value: planetHi(String(ascStar)) },
    ]
  }, [chart, t, planetHi])

  // Save to history when result is ready
  useEffect(() => {
    if (!krishneeyamResult || !frozen || !frozenAt) return
    const entry: HistoryEntry = {
      id: frozenAt.toISOString(),
      question: questionText,
      category,
      verdict: krishneeyamResult.verdict,
      confidence: krishneeyamResult.confidence,
      headline: krishneeyamResult.headline,
      location: location.name,
      ts: frozenAt.getTime(),
    }
    saveToHistory(entry)
  // eslint-disable-next-line react-hooks/exhaustive-deps -- save once per new result; question and place are read as they were when it arrived
  }, [krishneeyamResult])

  useEffect(() => {
    if (!satpanchasikaReading || !frozen || !frozenAt) return
    const entry: HistoryEntry = {
      id: frozenAt.toISOString(),
      question: questionText ? `[${satpanchasikaReading.questionLabel}] ${questionText}` : satpanchasikaReading.questionLabel,
      category: 'general',
      verdict: SAT_HISTORY_VERDICT[satpanchasikaReading.verdict],
      confidence: satpanchasikaReading.clarity,
      headline: satpanchasikaReading.headline,
      location: location.name,
      ts: frozenAt.getTime(),
      system: 'Satpanchasika',
    }
    saveToHistory(entry)
  // eslint-disable-next-line react-hooks/exhaustive-deps -- save once per new result; question and place are read as they were when it arrived
  }, [satpanchasikaReading])

  useEffect(() => {
    if (!vedicReading || !frozen || !frozenAt) return
    saveToHistory({
      id: frozenAt.toISOString(),
      question: questionText ? `[${vedicReading.topicLabel}] ${questionText}` : vedicReading.topicLabel,
      category: 'general',
      verdict: SAT_HISTORY_VERDICT[vedicReading.verdict],
      confidence: vedicReading.clarity,
      headline: vedicReading.headline,
      location: location.name,
      ts: frozenAt.getTime(),
      system: 'Vedic',
    })
  // eslint-disable-next-line react-hooks/exhaustive-deps -- save once per new result; question and place are read as they were when it arrived
  }, [vedicReading])

  const formatElapsed = (sec: number) => {
    if (sec < 60) return `${sec}s`
    if (sec < 3600) return `${Math.floor(sec/60)}m ${sec%60}s`
    return `${Math.floor(sec/3600)}h ${Math.floor((sec%3600)/60)}m`
  }

  const vc = krishneeyamResult?.verdict
  const verdictColor = vc === 'YES' ? 'var(--teal)' : vc === 'NO' ? 'var(--rose)' : vc === 'DELAYED' ? 'var(--amber)' : 'var(--gold)'

  const Collapsible = ({ id, title, icon, accent = 'var(--gold)', children }: { id: string; title: string; icon: string; accent?: string; children: React.ReactNode }) => {
    const open = expandedSections.has(id)
    return (
      <div style={{ background: 'var(--surface-1)', borderRadius: 10, border: '1px solid var(--border-soft)', overflow: 'hidden' }}>
        <button onClick={() => toggleSection(id)} style={{ width: '100%', display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.6rem 0.9rem', background: 'var(--surface-2)', border: 'none', cursor: 'pointer', borderBottom: open ? '1px solid var(--border-soft)' : 'none' }}>
          {icon && <span style={{ fontSize: 'var(--text-base)' }}>{icon}</span>}
          <span style={{ fontSize: 'var(--text-xs)', fontWeight: 600, textTransform: 'none', letterSpacing: 0, color: accent, flex: 1, textAlign: 'left' }}>{title}</span>
          <span style={{ color: 'var(--text-muted)', fontSize: 'var(--text-sm)' }}>{open ? '▲' : '▼'}</span>
        </button>
        {open && <div style={{ padding: '0.75rem' }}>{children}</div>}
      </div>
    )
  }

  return {
    fetchChart,
    t,
    lang,
    u,
    hi,
    rn,
    planetHi,
    boldTag,
    goldTag,
    session,
    userPlan,
    canUsePaidModes,
    now,
    setNow,
    frozen,
    setFrozen,
    frozenAt,
    setFrozenAt,
    elapsed,
    setElapsed,
    location,
    setLocation,
    chart,
    setChart,
    loading,
    setLoading,
    style,
    setStyle,
    varga,
    setVarga,
    mounted,
    setMounted,
    isMobile,
    setIsMobile,
    chartSize,
    setChartSize,
    expandedSections,
    setExpandedSections,
    mode,
    setMode,
    modeLocked,
    kpNumber,
    setKpNumber,
    category,
    setCategory,
    satQuestion,
    setSatQuestion,
    satHouse,
    setSatHouse,
    vedicTopic,
    setVedicTopic,
    useCustomTime,
    setUseCustomTime,
    customTime,
    setCustomTime,
    contestRole,
    setContestRole,
    isRainySeason,
    setIsRainySeason,
    houseReference,
    setHouseReference,
    aroodhaMode,
    setAroodhaMode,
    aroodha,
    setAroodha,
    questionText,
    setQuestionText,
    bodyTouch,
    setBodyTouch,
    showHistory,
    setShowHistory,
    history,
    setHistory,
    error,
    setError,
    savedHistoryIdRef,
    saveToHistory,
    toggleSection,
    calculateChart,
    handleAction,
    selectMode,
    arudhaLagnaRashi,
    resolvedAroodhaRashi,
    krishneeyamResult,
    satResult,
    satpanchasikaReading,
    satQuestionList,
    vedicResult,
    vedicReading,
    stability,
    setHistoryOutcome,
    marked,
    hits,
    chartLagnaSource,
    rulingPlanets,
    formatElapsed,
    vc,
    verdictColor,
    Collapsible,
  }
}

export type PrashnaM2State = ReturnType<typeof usePrashnaM2>
