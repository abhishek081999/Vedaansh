'use client'
import { useFetchCalculatedChart } from '@/features/charts/calculateQuery'
import { useSaveChart } from '@/features/charts/queries'
import { Link } from '@/i18n/navigation'
import { prashnaLinkParams, readPrashnaParams } from '@/features/prashna/prashnaLink'
import { ApiError } from '@/lib/query/api'
/**
 * Prashna M1 — the horary chart itself: panchang, all vargas, planet details and
 * the dasha running at the moment of the question. Cast for "now" (Capture moment)
 * or for any date, time and place.
 */

import { useCallback, useEffect, useRef, useState } from 'react'
import { useTranslations } from 'next-intl'
import dynamic from 'next/dynamic'
import { PanelLoader } from '@/components/ui/primitives/PanelLoader'
import { useSession } from 'next-auth/react'
import { formatInTimeZone, fromZonedTime } from 'date-fns-tz'
import { LocationPicker, getSavedLocation, type LocationValue } from '@/components/ui/LocationPicker'
import { VargaSwitcher } from '@/features/chakra/VargaSwitcher'
import { GrahaTable } from '@/features/planets/GrahaTable'
import { DashaTree } from '@/features/dasha/DashaTree'
import { VedaanshLoader } from '@/components/ui/primitives/VedaanshLoader'
import { PrashnaAiPromptButton } from '@/features/prashna/PrashnaAiPromptButton'
import { GRAHA_NAMES, RASHI_NAMES, type ChartOutput, type GrahaId, type UserPlan, DEFAULT_AYANAMSHA } from '@/types/astrology'
import { useLang } from '@/i18n/useLang'
import { getHoraTable } from '@/lib/engine/nakshatra'
import { GRAHA_HI, NAKSHATRA_HI, RASHI_HI, termHi } from '@/i18n/jyotish'
import { cn } from '@/lib/ui/cn'
import { canSeeStudyTools } from '@/lib/security/roles'
import css from './PrashnaM1Panel.module.css'

// Each section loads its own rule tables only when it is opened.
const panelLoading = () => <PanelLoader />
const PrashnaEssentials = dynamic(() => import('@/features/prashna/PrashnaEssentials').then(m => m.PrashnaEssentials), { ssr: false, loading: panelLoading })
const PrashnaQuickEssentials = dynamic(() => import('@/features/prashna/PrashnaQuickEssentials').then(m => m.PrashnaQuickEssentials), { ssr: false, loading: panelLoading })
const PrashnaChakraEssentials = dynamic(() => import('@/features/prashna/PrashnaChakraEssentials').then(m => m.PrashnaChakraEssentials), { ssr: false, loading: panelLoading })
const PrashnaTajikaCard = dynamic(() => import('@/features/prashna/PrashnaTajikaCard').then(m => m.PrashnaTajikaCard), { ssr: false, loading: panelLoading })
const PrashnaQuestionCard = dynamic(() => import('@/features/prashna/PrashnaQuestionCard').then(m => m.PrashnaQuestionCard), { ssr: false, loading: panelLoading })

const DASHA_SYSTEMS = ['vimshottari', 'yogini', 'chara', 'chara_fe', 'mandook', 'sthir', 'ashtottari', 'kalachakra'] as const
type SideDasha = typeof DASHA_SYSTEMS[number]

const DAY_MS = 24 * 60 * 60 * 1000
/** ISO weekday % 7 (0 = Sunday) → day lord. */
const WEEKDAY_LORD: GrahaId[] = ['Su', 'Mo', 'Ma', 'Me', 'Ju', 'Ve', 'Sa']

const SAVED_KEY = 'prashna_m1_saved'

interface SavedPrashna {
  id: string
  question: string
  date: string
  time: string
  place: LocationValue
  savedAt: number
}

function readSaved(): SavedPrashna[] {
  try {
    const raw = localStorage.getItem(SAVED_KEY)
    const list = raw ? JSON.parse(raw) : []
    return Array.isArray(list) ? list : []
  } catch { return [] }
}

function writeSaved(list: SavedPrashna[]) {
  try { localStorage.setItem(SAVED_KEY, JSON.stringify(list)) } catch { /* storage blocked */ }
}

const savedId = (date: string, time: string, loc: LocationValue) => `${date}T${time}@${loc.lat.toFixed(4)},${loc.lng.toFixed(4)}`

function nowIn(tz: string) {
  const d = new Date()
  return { date: formatInTimeZone(d, tz, 'yyyy-MM-dd'), time: formatInTimeZone(d, tz, 'HH:mm:ss') }
}

export function PrashnaM1Panel() {
  const fetchChart = useFetchCalculatedChart()

  const t = useTranslations('prashna.m1')
  const tw = useTranslations('chart.workspace')
  const { data: session } = useSession()
  const { lang } = useLang()
  const hi = lang === 'hi'
  const userPlan = (session?.user?.plan ?? 'free')
  // Prashna Essentials and the Question guide are study tools for admins and power users.
  const canStudy = canSeeStudyTools(session?.user?.role)

  const [location, setLocation] = useState<LocationValue>(getSavedLocation)
  const [date, setDate] = useState('')
  const [time, setTime] = useState('')
  const [question, setQuestion] = useState('')
  const [chart, setChart] = useState<ChartOutput | null>(null)
  const [castAt, setCastAt] = useState<{ date: string; time: string; place: string; tz: string; instant: Date; loc: LocationValue; question: string } | null>(null)
  const [loading, setLoading] = useState(false)
  const [sideTab, setSideTab] = useState<'planets' | 'dasha'>('planets')
  const [dashaSystem, setDashaSystem] = useState<SideDasha>('vimshottari')
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState<SavedPrashna[]>([])
  const [showSaved, setShowSaved] = useState(false)
  const [showEssentials, setShowEssentials] = useState(false)
  const [showQuick, setShowQuick] = useState(false)
  const [showChakra, setShowChakra] = useState(false)
  const essentialsRef = useRef<HTMLDivElement>(null)
  const quickRef = useRef<HTMLDivElement>(null)
  const chakraRef = useRef<HTMLDivElement>(null)
  // Opening Essentials / Quick brings it into view (it sits below the chart once one is cast).
  useEffect(() => {
    if (showEssentials) essentialsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [showEssentials])
  useEffect(() => {
    if (showQuick) quickRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [showQuick])
  useEffect(() => {
    if (showChakra) chakraRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [showChakra])

  const openedFromUrl = useRef(false)

  const cast = useCallback(async (d: string, tm: string, loc: LocationValue = location, q: string = question) => {
    if (!d || !tm) { setError(t('needDateTime')); return }
    const birthTime = tm.length === 5 ? `${tm}:00` : tm
    setLoading(true)
    setError(null)
    try {
      const raw = await fetchChart({
          name: q.trim() || t('chartName'),
          birthDate: d,
          birthTime,
          birthPlace: loc.name,
          latitude: loc.lat, longitude: loc.lng, timezone: loc.tz,
          settings: { ayanamsha: DEFAULT_AYANAMSHA, houseSystem: 'whole_sign' },
        })
      // Jaimini / Kalachakra dasha trees are not in the API response; build them here.
      const { hydrateCharaDashas } = await import('@/lib/engine/dasha/hydrateChara')
      const data = hydrateCharaDashas(raw)
      setChart(data)
      const instant = fromZonedTime(`${d}T${birthTime}`, loc.tz)
      setCastAt({ date: d, time: birthTime, place: loc.name, tz: loc.tz, instant, loc, question: q })
    } catch {
      setError(t('network'))
    } finally {
      setLoading(false)
    }
  }, [location, question, t, fetchChart])

  // Fill date/time on the client (avoids hydration mismatch). If My Charts opened
  // `/prashna?birthDate=…`, prefer those params and cast once.
  useEffect(() => {
    setSaved(readSaved())
    const fromUrl = readPrashnaParams(window.location.search)
    if (fromUrl) {
      // Dev Strict Mode runs this twice: the second pass must not fall through to "now".
      if (openedFromUrl.current) return
      openedFromUrl.current = true
      const { date: d, time: tm, loc, question: questionText, chartId } = fromUrl
      setLocation(loc)
      setDate(d)
      setTime(tm)
      if (questionText) setQuestion(questionText)
      // Opened from My Charts: this moment is already saved there.
      if (chartId) setInCharts(list => [...list, savedId(d, tm.length === 5 ? `${tm}:00` : tm, loc)])
      void cast(d, tm, loc, questionText)
      return
    }
    const n = nowIn(location.tz)
    setDate(n.date)
    setTime(n.time)
  // eslint-disable-next-line react-hooks/exhaustive-deps -- once on mount; cast is stable enough for the URL open
  }, [])

  const captureMoment = () => {
    const n = nowIn(location.tz)
    setDate(n.date)
    setTime(n.time)
    cast(n.date, n.time)
  }

  const setToNow = () => {
    const n = nowIn(location.tz)
    setDate(n.date)
    setTime(n.time)
  }

  const currentId = castAt ? savedId(castAt.date, castAt.time, castAt.loc) : null

  // Share: a link that re-opens this prashna (same params the page reads on load).
  const [shareNote, setShareNote] = useState<'copied' | 'failed' | null>(null)
  const shareTimer = useRef<number | undefined>(undefined)
  const flashShare = (note: 'copied' | 'failed') => {
    setShareNote(note)
    window.clearTimeout(shareTimer.current)
    shareTimer.current = window.setTimeout(() => setShareNote(null), 3000)
  }
  const sharePrashna = async () => {
    if (!castAt) return
    const q = (question.trim() || castAt.question.trim())
    const params = prashnaLinkParams({ date: castAt.date, time: castAt.time, loc: castAt.loc, question: q })
    const url = `${window.location.origin}${window.location.pathname}?${params.toString()}`
    const title = q ? `${t('chartsPrefix')}: ${q}` : t('shareTitle')
    const text = t('shareText', { date: castAt.date, time: castAt.time.slice(0, 5), place: castAt.place })
    const copy = async () => {
      try {
        await navigator.clipboard.writeText(url)
        flashShare('copied')
      } catch {
        // No clipboard (plain http, blocked permission): show the link so it can be copied by hand.
        window.prompt(t('sharePrompt'), url)
        flashShare('failed')
      }
    }
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({ title, text, url })
        return
      } catch (e) {
        if (e instanceof DOMException && e.name === 'AbortError') return // closed the share sheet
      }
    }
    await copy()
  }

  // Signed-in users can also keep the prashna in My Charts (server-side, counts toward the plan's cap).
  const loggedIn = !!session?.user
  const saveChart = useSaveChart()
  const [inCharts, setInCharts] = useState<string[]>([])
  const [chartsError, setChartsError] = useState<string | null>(null)
  const isInCharts = !!currentId && inCharts.includes(currentId)
  const [errorFor, setErrorFor] = useState<string | null>(null)
  if (chartsError && errorFor !== currentId) { setChartsError(null); setErrorFor(currentId) }
  const saveToCharts = () => {
    if (!chart || !castAt || !currentId || isInCharts || saveChart.isPending) return
    const q = (question.trim() || castAt.question.trim())
    const name = `${t('chartsPrefix')}: ${q || `${castAt.date} ${castAt.time.slice(0, 5)}`}`.slice(0, 100)
    setChartsError(null)
    setErrorFor(currentId)
    saveChart.mutate({
      name,
      birthDate: castAt.date,
      birthTime: castAt.time,
      birthPlace: castAt.place.trim() || `${castAt.loc.lat.toFixed(4)}, ${castAt.loc.lng.toFixed(4)}`,
      latitude: castAt.loc.lat,
      longitude: castAt.loc.lng,
      timezone: castAt.tz,
      settings: chart.meta?.settings ? { ...chart.meta.settings } : { ayanamsha: DEFAULT_AYANAMSHA, houseSystem: 'whole_sign' },
      tags: ['prashna'],
    }, {
      onSuccess: () => setInCharts(list => [...list, currentId]),
      onError: (e) => setChartsError(e instanceof ApiError && e.body?.limitReached ? t('chartsLimit') : t('chartsFailed')),
    })
  }
  const isSaved = !!currentId && saved.some(x => x.id === currentId)

  const savePrashna = () => {
    if (!castAt || !currentId || isSaved) return
    const entry: SavedPrashna = { id: currentId, question: question.trim() || castAt.question.trim(), date: castAt.date, time: castAt.time, place: castAt.loc, savedAt: Date.now() }
    const next = [entry, ...readSaved().filter(x => x.id !== currentId)].slice(0, 100)
    writeSaved(next)
    setSaved(next)
  }

  const deleteSaved = (id: string) => {
    const next = readSaved().filter(x => x.id !== id)
    writeSaved(next)
    setSaved(next)
  }

  const openSaved = (e: SavedPrashna) => {
    setQuestion(e.question)
    setDate(e.date)
    setTime(e.time)
    setLocation(e.place)
    setShowSaved(false)
    cast(e.date, e.time, e.place, e.question)
  }

  const panchangChips = (c: ChartOutput, at: Date, tz: string) => {
    const p = c.panchang
    const term = (en: string) => (hi ? termHi(en) : en)
    const asc = c.lagnas.ascRashi
    return [
      { label: t('chip.vara'), value: term(p.vara.name) },
      { label: t('chip.tithi'), value: `${term(p.tithi.name)} · ${p.tithi.paksha === 'shukla' ? t('chip.shukla') : t('chip.krishna')}` },
      { label: t('chip.nakshatra'), value: hi ? NAKSHATRA_HI[p.nakshatra.index] ?? p.nakshatra.name : p.nakshatra.name },
      { label: t('chip.yoga'), value: term(p.yoga.name) },
      { label: t('chip.karana'), value: term(p.karana.name) },
      { label: t('chip.lagna'), value: `${hi ? RASHI_HI[asc] : RASHI_NAMES[asc]} ${Math.floor(c.lagnas.ascDegree % 30)}°` },
      { label: t('chip.hora'), value: horaAt(c, at, tz) },
    ]
  }

  /** Hora running at the prashna moment (the hora day runs sunrise to sunrise). */
  const horaInfo = (c: ChartOutput, at: Date, tz: string): { lord: GrahaId; start: Date; end: Date } | null => {
    const ms = at.getTime()
    let sunrise = new Date(c.panchang.sunrise)
    let sunset = new Date(c.panchang.sunset)
    if (!Number.isFinite(sunrise.getTime()) || !Number.isFinite(sunset.getTime())) return null
    if (ms < sunrise.getTime()) {
      // Before today's sunrise the hora still belongs to yesterday's night.
      sunrise = new Date(sunrise.getTime() - DAY_MS)
      sunset = new Date(sunset.getTime() - DAY_MS)
    }
    const dayLord = WEEKDAY_LORD[Number(formatInTimeZone(sunrise, tz, 'i')) % 7]
    const h = getHoraTable(sunrise, sunset, dayLord).find(x => x.start.getTime() <= ms && ms < x.end.getTime())
    return h ? { lord: h.lord, start: h.start, end: h.end } : null
  }

  /** Hora lord with its time window, for the panchang strip. */
  const horaAt = (c: ChartOutput, at: Date, tz: string) => {
    const h = horaInfo(c, at, tz)
    if (!h) return '—'
    const lord = hi ? GRAHA_HI[h.lord] ?? h.lord : GRAHA_NAMES[h.lord] ?? h.lord
    const fmt = (d: Date) => formatInTimeZone(d, tz, 'HH:mm')
    return `${lord} · ${fmt(h.start)}–${fmt(h.end)}`
  }

  return (
    <div className={css.root}>
      {/* ── Input ─────────────────────────────────────────────── */}
      <div className={cn('card', css.input)}>
        {/* Ask now */}
        <div className={css.row}>
          <input type="text" placeholder={`${t('questionPlaceholder')}`} aria-label={t('questionPlaceholder')}
            value={question} onChange={e => setQuestion(e.target.value)} className={cn('input', css.question)} />
          <button type="button" onClick={captureMoment} disabled={loading} className={cn('btn btn-primary', css.capture)}>
            {t('captureBtn')}
          </button>
        </div>

        {/* Or choose a moment */}
        <div className={css.divider}>
          <span className={css.rule} />
          <span className={css.or}>{t('orManual')}</span>
          <span className={css.rule} />
        </div>

        <div className={css.fields}>
          <div className={css.fDate}>
            <label htmlFor="m1-date" className={css.label}>{t('date')}</label>
            <input id="m1-date" type="date" value={date} onChange={e => setDate(e.target.value)} className={cn('input', css.control)} />
          </div>
          <div className={css.fTime}>
            <label htmlFor="m1-time" className={css.label}>{t('time')}</label>
            <input id="m1-time" type="time" step={1} value={time} onChange={e => setTime(e.target.value)} className={cn('input', css.control)} />
          </div>
          <div className={css.fPlace}>
            <span className={css.label}>{t('place')}</span>
            <LocationPicker value={location} onChange={setLocation} label="" inlineLocate />
          </div>
          <div className={css.actions}>
            <button type="button" onClick={setToNow} title={t('nowHint')} className={cn('btn btn-ghost', css.now)}>
              {t('nowBtn')}
            </button>
            <button type="button" onClick={() => cast(date, time)} disabled={loading} className={cn('btn btn-secondary', css.castBtn)}>
              {t('castBtn')}
            </button>
          </div>
        </div>

        {/* Footer: hint + tools */}
        <div className={css.footer}>
          <span className={css.hint}>{t('tzHint', { tz: location.tz })}</span>
          <button type="button" onClick={() => setShowSaved(v => !v)} aria-expanded={showSaved} className={cn('btn btn-sm btn-ghost', css.tool, showSaved && css.toolOn)}>
            {t('savedBtn', { n: saved.length })}
          </button>
          {canStudy && (
            <>
              <button type="button" onClick={() => setShowEssentials(v => !v)} aria-expanded={showEssentials} className={cn('btn btn-sm btn-ghost', css.tool, showEssentials && css.toolOn)}>
                {t('essentialsBtn')}
              </button>
              <button type="button" onClick={() => setShowQuick(v => !v)} aria-expanded={showQuick} className={cn('btn btn-sm btn-ghost', css.tool, showQuick && css.toolOn)}>
                {t('quickBtn')}
              </button>
              <button type="button" onClick={() => setShowChakra(v => !v)} aria-expanded={showChakra} className={cn('btn btn-sm btn-ghost', css.tool, showChakra && css.toolOn)}>
                {t('chakraBtn')}
              </button>
            </>
          )}
        </div>

        {showSaved && (
          <div className={css.saved}>
            {saved.length === 0 ? (
              <p className={css.savedEmpty}>{t('savedEmpty')}</p>
            ) : (
              <ul className={css.list}>
                {saved.map(e => (
                  <li key={e.id} className={css.item}>
                    <div className={css.itemMain}>
                      <div className={css.itemQ}>{e.question || t('noQuestion')}</div>
                      <div className={css.itemMeta}>{e.date} {e.time} · {e.place.name}</div>
                    </div>
                    <button type="button" onClick={() => openSaved(e)} disabled={loading} className="btn btn-sm btn-secondary">{t('openBtn')}</button>
                    <button type="button" onClick={() => deleteSaved(e.id)} aria-label={t('deleteAria')} className={cn('btn btn-sm btn-ghost', css.delete)}>{t('deleteBtn')}</button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        {error && (
          <div className={css.error}>
            {error}
          </div>
        )}
      </div>

      {/* Before a chart is cast, Essentials / Quick open here as plain reference. */}
      {canStudy && showEssentials && !(chart && castAt) && (
        <div ref={essentialsRef} className={css.anchor}><PrashnaEssentials /></div>
      )}
      {canStudy && showQuick && !(chart && castAt) && (
        <div ref={quickRef} className={css.anchor}><PrashnaQuickEssentials /></div>
      )}
      {canStudy && showChakra && !(chart && castAt) && (
        <div ref={chakraRef} className={css.anchor}><PrashnaChakraEssentials standalone /></div>
      )}

      {loading && (
        <div className={cn('card', css.loading)}>
          <VedaanshLoader size={48} message={t('casting')} />
        </div>
      )}

      {!chart && !loading && (
        <div className={css.empty}>
          <h2 className={css.emptyTitle}>{t('emptyTitle')}</h2>
          <p className={css.emptyBody}>{t('emptyBody')}</p>
        </div>
      )}

      {chart && castAt && !loading && (
        <>
          {/* ── Panchang strip ───────────────────────────────── */}
          <section className={cn('card', css.strip)}>
            <div className={css.stripHead}>
              <div className="label-caps">{t('panchang')}</div>
              <div className={css.stripTools}>
                <span className={css.castFor}>
                  {t('castFor')} <strong className={css.castAt}>{castAt.date} {castAt.time}</strong> · {castAt.place}
                </span>
                <PrashnaAiPromptButton
                  chart={chart}
                  at={castAt.instant}
                  question={question.trim() || castAt.question}
                  place={castAt.place}
                  lat={castAt.loc.lat}
                  lng={castAt.loc.lng}
                  tz={castAt.tz}
                  hora={horaInfo(chart, castAt.instant, castAt.tz)}
                />
                <button type="button" onClick={savePrashna} disabled={isSaved} className={`btn btn-sm ${isSaved ? 'btn-ghost' : 'btn-primary'}`}>
                  {isSaved ? t('savedDone') : t('saveBtn')}
                </button>
                <button type="button" onClick={sharePrashna} className="btn btn-sm btn-secondary" aria-live="polite">
                  {shareNote === 'copied' ? t('shareCopied') : shareNote === 'failed' ? t('shareFailed') : t('shareBtn')}
                </button>
                {loggedIn && (isInCharts ? (
                  <Link href="/my/charts?library=prashna" className="btn btn-sm btn-ghost">{t('chartsDone')}</Link>
                ) : (
                  <button type="button" onClick={saveToCharts} disabled={saveChart.isPending} className="btn btn-sm btn-secondary" title={t('chartsHint')}>
                    {saveChart.isPending ? t('chartsSaving') : t('chartsBtn')}
                  </button>
                ))}
                {chartsError && <span role="alert" className={css.error}>{chartsError}</span>}
              </div>
            </div>
            <div className={css.chips}>
              {panchangChips(chart, castAt.instant, castAt.tz).map(c => (
                <div key={c.label} className={css.chip}>
                  <div className={css.chipLabel}>{c.label}</div>
                  <div className={css.chipValue}>{c.value}</div>
                </div>
              ))}
            </div>
          </section>

          {/* ── Dashboard: chart left, planets + dasha right ─── */}
          <div className="chart-layout-grid">
            <div className={css.column}>
              <VargaSwitcher
                vargas={chart.vargas}
                vargaLagnas={chart.vargaLagnas}
                ascRashi={chart.lagnas.ascRashi}
                lagnas={chart.lagnas}
                arudhas={chart.arudhas}
                userPlan={userPlan}
                moonNakIndex={chart.panchang.nakshatra.index}
                tithiNumber={chart.panchang.tithi.number}
                varaNumber={chart.panchang.vara.number}
                chart={chart}
              />
            </div>

            <div className={cn('sticky-desktop', css.column)}>
              <div className="panel">
                <div className={cn('panel-header', css.head)}>
                  <div role="tablist" aria-label={t('sideAria')} className={css.tabs}>
                    {(['planets', 'dasha'] as const).map(v => (
                      <button key={v} type="button" role="tab" aria-selected={sideTab === v} onClick={() => setSideTab(v)} className={cn(css.tab, sideTab === v && css.tabOn)}>
                        {t(v)}
                      </button>
                    ))}
                  </div>
                  {sideTab === 'dasha' && (
                    <select value={dashaSystem} onChange={e => setDashaSystem(e.target.value as SideDasha)} aria-label={tw('dashaSystem')} className={css.system}>
                      {DASHA_SYSTEMS.map(d => <option key={d} value={d}>{tw(`dasha.${d}`)}</option>)}
                    </select>
                  )}
                </div>
                {sideTab === 'planets' ? (
                  <div className={css.scroll}>
                    <GrahaTable
                      grahas={chart.grahas}
                      vargas={chart.vargas}
                      vargaLagnas={chart.vargaLagnas}
                      lagnas={chart.lagnas}
                      upagrahas={chart.upagrahas}
                      arudhas={chart.arudhas}
                    />
                  </div>
                ) : (
                  <div className={css.dasha}>
                    {chart.dashas[dashaSystem]?.length ? (
                      <DashaTree
                        key={dashaSystem}
                        nodes={chart.dashas[dashaSystem]}
                        birthDate={castAt.instant}
                        maxDepth={dashaSystem === 'vimshottari' ? (userPlan === 'free' ? 4 : 6) : 3}
                        lazyExpand={dashaSystem === 'vimshottari'}
                        asOf={castAt.instant}
                        timezone={castAt.tz}
                      />
                    ) : (
                      <div className={css.none}>
                        {tw('computationRequired', { system: tw(`dasha.${dashaSystem}`) })}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>

          {canStudy && <PrashnaQuestionCard chart={chart} />}

          <PrashnaTajikaCard chart={chart} />

          {/* With a cast chart, Essentials / Quick read that chart, below it. */}
          {canStudy && showEssentials && (
            <div ref={essentialsRef} className={css.anchor}>
              <PrashnaEssentials chart={chart} at={castAt.instant} />
            </div>
          )}
          {canStudy && showQuick && (
            <div ref={quickRef} className={css.anchor}>
              <PrashnaQuickEssentials chart={chart} at={castAt.instant} />
            </div>
          )}
          {canStudy && showChakra && (
            <div ref={chakraRef} className={css.anchor}>
              <PrashnaChakraEssentials chart={chart} at={castAt.instant} standalone />
            </div>
          )}
        </>
      )}
    </div>
  )
}
