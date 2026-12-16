'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/muhurta/MuhurtaM2.tsx
//  Muhurta M2: finder — day range search + 24h timeline
//  Day scores: tithi / nakshatra / yoga / karana / vara, then (chart loaded)
//  Tara / Chandra Bala, the dasha running that day and SAV at the Moon's sign
//  Timeline scores: + hora / choghadiya / panchaka / kalam at each slot
// ─────────────────────────────────────────────────────────────

import { Link } from '@/i18n/navigation'
import { useTranslations } from 'next-intl'
import { useLang } from '@/i18n/useLang'
import { termHi } from '@/i18n/jyotish'
import { useState, useCallback, useEffect, useMemo } from 'react'
import dynamic from 'next/dynamic'
import { useQuery } from '@tanstack/react-query'
import { PanelLoader } from '@/components/ui/primitives/PanelLoader'
import {
  Briefcase, Plane, Home, Heart, Stethoscope, Zap, BookOpen, Flame, CalendarPlus, FileText,
} from 'lucide-react'
import { BREAKPOINTS } from '@/lib/ui/breakpoints'
import { apiFetch, apiFetchResponse, ApiError } from '@/lib/query/api'
import { useChart } from '@/components/providers/ChartProvider'
import { LocationPicker, getSavedLocation, type LocationValue } from '@/components/ui/LocationPicker'
import { MuhurtaNowStrip } from '@/features/muhurta/MuhurtaNowStrip'
import { MuhurtaForYou, personalChartInputs, type PersonalInputs } from '@/features/muhurta/MuhurtaForYou'
import { DinmanMuhurtaStrip } from '@/features/panchang/DinmanMuhurtaStrip'
import { SanskarasReference } from '@/features/panchang/SanskarasReference'
import { MuhurtaLimbPriorityCard } from '@/features/panchang/MuhurtaLimbPriorityCard'
import { calcTaraBala, calcChandraBala, checkPersonalMuhurtaBooking } from '@/lib/engine/muhurtaPersonal'
import {
  analyzeMuhurta,
  MUHURTA_ACTIVITIES,
  type MuhurtaActivity,
  type MuhurtaScore,
} from '@/lib/engine/muhurtaAnalysis'
import {
  assembleMuhurtaWindows,
  formatWindowLabel,
  parseTimeWindow,
} from '@/lib/engine/muhurtaWindows'
import { applyMuhurtaAdvanced } from '@/lib/engine/muhurtaElection'
import { MUHURTA_INTENTS } from '@/lib/engine/muhurtaIntents'
import { buildMuhurtaIcs, downloadIcs } from '@/lib/engine/muhurtaIcs'
import { getDashaPathAt } from '@/lib/engine/dasha/current'
import type { KaranaResult, NakshatraResult, TithiResult, VaraResult, YogaResult } from '@/lib/engine/nakshatra'
import type { GrahaId } from '@/types/astrology'
import { cn } from '@/lib/ui/cn'
import css from './MuhurtaM2.module.css'

const MuhurtaTimeline = dynamic(
  () => import('@/features/muhurta/MuhurtaTimeline').then(m => m.MuhurtaTimeline),
  { ssr: false, loading: () => <PanelLoader minHeight={160} /> },
)

// ── Types ─────────────────────────────────────────────────────
interface DayPanchang {
  date: string
  vara: { name: string; lord: string; number: number }
  tithi: { name: string; paksha: string; number: number }
  nakshatra: { name: string; lord: string; pada: number; index: number; degree?: number }
  yoga: { name: string; quality: string; number?: number; percent?: number }
  karana: { name: string; isBhadra: boolean; type?: 'fixed' | 'movable'; number?: number }
  sunrise: string
  sunset: string
  rahuKalam: { start: string; end: string }
  gulikaKalam: { start: string; end: string }
  yamaganda?: { start: string; end: string }
  abhijitMuhurta: { start: string; end: string } | null
  brahmaMuhurta?: { start: string; end: string }
  durMuhurat?: [{ start: string; end: string }, { start: string; end: string }]
  godhuliMuhurat?: { start: string; end: string }
  moonLongitudeSidereal: number
}

interface MuhurtaResult {
  date: string
  score: number
  grade: 'A' | 'B' | 'C' | 'D'
  windows: string[]
  avoid: string[]
  reasons: string[]
  panchang: DayPanchang
  personal?: {
    /** Score before any personal factor, so the card can show what the chart changed */
    generalScore: number
    delta: number
    factors: string[]
    dasha?: { maha: GrahaId; antar?: GrahaId }
    taraBala: { name: string; score: number; desc: string }
    chandraBala: { position: number; score: number; desc: string }
    navtaraBooking?: { verdict: string; advice: string; isHardTara: boolean }
  }
}

const PURPOSE_ICONS: Record<MuhurtaActivity, typeof Briefcase> = {
  BUSINESS: Briefcase,
  TRAVEL: Plane,
  REAL_ESTATE: Home,
  RELATIONSHIP: Heart,
  HEALTH: Stethoscope,
  SPIRITUAL: Flame,
  MARRIAGE: Heart,
  EDUCATION: BookOpen,
  GENERAL: Zap,
}

const PURPOSES = MUHURTA_ACTIVITIES.map(id => ({
  id,
  Icon: PURPOSE_ICONS[id],
}))

function fmtTimeFromDate(d: Date): string {
  const h = d.getHours()
  const m = String(d.getMinutes()).padStart(2, '0')
  return `${h % 12 || 12}:${m} ${h >= 12 ? 'PM' : 'AM'}`
}

function todayIST(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date())
}

function addDays(dateStr: string, n: number): string {
  const d = new Date(dateStr + 'T12:00:00Z')
  d.setUTCDate(d.getUTCDate() + n)
  return d.toISOString().slice(0, 10)
}

function fmtDateShort(dateStr: string, tag: string): string {
  return new Intl.DateTimeFormat(tag, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  }).format(new Date(dateStr + 'T12:00:00Z'))
}

function fmtDelta(n: number): string {
  const r = Math.round(n)
  return r > 0 ? `+${r}` : r < 0 ? `−${Math.abs(r)}` : '0'
}

const GRADE_CLASS: Record<string, string> = { A: css.gA, B: css.gB, C: css.gC, D: css.gD }

function gradeFromLabel(label: string): 'A' | 'B' | 'C' | 'D' {
  if (label === 'Excellent' || label === 'उत्तम' || label === 'उत्कृष्ट') return 'A'
  if (label === 'Good' || label === 'अच्छा') return 'B'
  if (label === 'Neutral' || label === 'मध्यम' || label === 'तटस्थ') return 'C'
  return 'D'
}

const AVOID_FACTOR_RE =
  /Rahu Kalam|Yamaganda|Gulika|Grahan|Tyajya|Gandanta|राहु\s*काल|यमगंड|गुलिक|ग्रहण|त्याज्य|गंडांत/i

function scorePanchang(
  p: DayPanchang,
  purpose: MuhurtaActivity,
  natal: PersonalInputs | null,
  lang: import('@/lib/engine/lang').EngineLang,
): MuhurtaResult {
  const moonLon = p.moonLongitudeSidereal ?? (p.nakshatra.index * (360 / 27) + (p.nakshatra.degree ?? 0))
  const nakshatra: NakshatraResult = {
    index: p.nakshatra.index,
    name: p.nakshatra.name,
    shortName: p.nakshatra.name.slice(0, 3),
    pada: p.nakshatra.pada,
    lord: p.nakshatra.lord as GrahaId,
    degreeInNak: p.nakshatra.degree ?? 0,
    exactDegree: moonLon,
  }
  const yoga: YogaResult = {
    number: p.yoga.number ?? 1,
    name: p.yoga.name,
    quality: (p.yoga.quality as YogaResult['quality']) || 'neutral',
    percent: p.yoga.percent ?? 0,
  }
  const karana: KaranaResult = {
    number: p.karana.number ?? 1,
    name: p.karana.name,
    type: p.karana.type ?? 'movable',
    isBhadra: p.karana.isBhadra,
  }
  const tithi = p.tithi as TithiResult
  const vara = p.vara as VaraResult

  // Day-level: structural factors only (kalams are avoid windows, not whole-day flags)
  const dayPanchang = {
    tithi,
    nakshatra,
    yoga,
    karana,
    vara,
    isRahuKalam: false,
    isGulikaKalam: false,
    isYamaganda: false,
    isAbhijit: !!p.abhijitMuhurta,
  }
  // General score first (same for everyone at this place), then the chart's own factors on top.
  const general = analyzeMuhurta(purpose, dayPanchang, null, lang)
  const transitSign = Math.floor(moonLon / 30) + 1
  let result = general
  let dasha: { maha: GrahaId; antar?: GrahaId } | undefined
  if (natal) {
    const withBalas = analyzeMuhurta(purpose, dayPanchang, { moonNak: natal.moonNak, moonSign: natal.moonSign }, lang)
    const path = natal.vimshottari ? getDashaPathAt(natal.vimshottari, Date.parse(`${p.date}T12:00:00Z`)) : []
    dasha = path[0]?.lord
      ? { maha: path[0].lord as GrahaId, antar: path[1]?.lord as GrahaId | undefined }
      : undefined
    result = applyMuhurtaAdvanced(
      purpose,
      withBalas,
      { dasha, savBindusByRashi: natal.sav, moonRashi: transitSign },
      lang,
    )
  }

  const rahu = parseTimeWindow(p.rahuKalam)!
  const gulika = parseTimeWindow(p.gulikaKalam)!
  const yamaganda = parseTimeWindow(p.yamaganda)
  const abhijit = parseTimeWindow(p.abhijitMuhurta)
  const sunrise = new Date(p.sunrise)
  const sunset = new Date(p.sunset)

  const assembled = assembleMuhurtaWindows(
    {
      sunrise,
      sunset,
      rahuKalam: rahu,
      gulikaKalam: gulika,
      yamaganda,
      abhijitMuhurta: abhijit,
    },
    lang,
  )

  const windows = assembled.favorable.map(w => formatWindowLabel(w, fmtTimeFromDate))
  const avoid = assembled.avoid.map(w => formatWindowLabel(w, fmtTimeFromDate))

  const generalFactors = new Set(general.factors)
  const personal = natal
    ? (() => {
        const tara = calcTaraBala(natal.moonNak, p.nakshatra.index, lang)
        const chandra = calcChandraBala(natal.moonSign, transitSign, lang)
        const booking = checkPersonalMuhurtaBooking(
          natal.moonNak,
          p.nakshatra.index,
          lang === 'hi' ? 'यह मुहूर्त' : 'this muhurta',
          lang,
        )
        return {
          generalScore: general.score,
          delta: result.score - general.score,
          factors: result.factors.filter(f => !generalFactors.has(f)),
          dasha,
          taraBala: { name: tara.name, score: tara.score, desc: tara.desc },
          chandraBala: { position: chandra.position, score: chandra.score, desc: chandra.desc },
          navtaraBooking: {
            verdict: booking.verdict,
            advice: booking.advice,
            isHardTara: booking.isHardTara,
          },
        }
      })()
    : undefined

  return {
    date: p.date,
    score: result.score,
    grade: gradeFromLabel(result.label),
    windows,
    avoid,
    reasons: general.factors,
    panchang: p,
    personal,
  }
}

function ResultCard({ result, dateTag }: { result: MuhurtaResult; dateTag: string }) {
  const t = useTranslations('muhurta')
  const { hi } = useLang()
  const [open, setOpen] = useState(false)
  const showTerm = (name: string) => (hi ? termHi(name) : name)
  const navtaraVerdictKey = result.personal?.navtaraBooking?.verdict
  const navtaraVerdictLabel =
    navtaraVerdictKey === 'favourable' || navtaraVerdictKey === 'caution' || navtaraVerdictKey === 'avoid'
      ? t(`result.navtaraVerdict.${navtaraVerdictKey}`)
      : (navtaraVerdictKey ?? '')
  return (
    <div className={cn(css.result, GRADE_CLASS[result.grade])}>
      <div
        onClick={() => setOpen(o => !o)}
        onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') setOpen(o => !o) }}
        role="button"
        tabIndex={0}
        className={css.resultHead}
      >
        <div className={css.grade}>
          {result.grade}
        </div>
        <div className={css.grow}>
          <div className={css.date}>
            {fmtDateShort(result.date, dateTag)}
          </div>
          <div className={css.limbs}>
            {showTerm(result.panchang.tithi.name)} · {showTerm(result.panchang.nakshatra.name)} · {showTerm(result.panchang.yoga.name)}
          </div>
        </div>
        {result.personal && result.personal.delta !== 0 && (
          <span
            className={cn(css.deltaChip, result.personal.delta > 0 ? css.deltaUp : css.deltaDown)}
            title={t('forYou.deltaTitle', { general: Math.round(result.personal.generalScore) })}
          >
            {t('forYou.deltaChip', { delta: fmtDelta(result.personal.delta) })}
          </span>
        )}
        <div className={css.scoreWrap}>
          <div className={css.track}>
            <div className={css.fill} style={{ width: `${result.score}%` }} />
          </div>
          <span className={css.score}>
            {Math.round(result.score)}
          </span>
        </div>
        <span className={css.chevron}>
          {open ? '▲' : '▼'}
        </span>
      </div>

      {open && (
        <div className={css.body}>
          {result.windows.length > 0 && (
            <div>
              <div className={cn(css.kicker, css.teal)}>{t('result.auspiciousWindows')}</div>
              {result.windows.map(w => (
                <div key={w} className={css.time}>{w}</div>
              ))}
            </div>
          )}
          <div>
            <div className={cn(css.kicker, css.rose)}>{t('result.avoid')}</div>
            {result.avoid.map(a => (
              <div key={a} className={css.time}>{a}</div>
            ))}
          </div>
          {result.personal && (
            <div className={css.forYou}>
              <div className={css.forYouHead}>
                <span className={css.forYouTitle}>{t('forYou.cardTitle')}</span>
                <span className={css.forYouScore}>
                  {t('forYou.cardScore', {
                    general: Math.round(result.personal.generalScore),
                    delta: fmtDelta(result.personal.delta),
                  })}
                </span>
              </div>
              <div className={css.balas}>
                <div className={css.bala}>
                  <div className={css.balaLabel}>{t('result.taraBala')}</div>
                  <div className={cn(css.balaValue, result.personal.taraBala.score > 50 && css.balaGood)}>
                    {result.personal.taraBala.name}
                  </div>
                  <div className={css.balaDesc}>{result.personal.taraBala.desc}</div>
                </div>
                <div className={css.bala}>
                  <div className={css.balaLabel}>{t('result.chandraBala')}</div>
                  <div className={cn(css.balaValue, result.personal.chandraBala.score > 50 && css.balaGood)}>
                    {t('result.chandraPos', { n: result.personal.chandraBala.position })}
                  </div>
                  <div className={css.balaDesc}>{result.personal.chandraBala.desc}</div>
                </div>
              </div>
              {result.personal.navtaraBooking && (
                <div className={cn(css.navtara, result.personal.navtaraBooking.isHardTara && css.navtaraHard)}>
                  <strong className={css.navtaraVerdict}>
                    {t('result.navtaraTitle', { verdict: navtaraVerdictLabel })}
                  </strong>
                  {' — '}
                  {result.personal.navtaraBooking.advice}
                </div>
              )}
              {result.personal.factors.length > 0 && (
                <div className={css.forYouFactors}>
                  {result.personal.factors.map(f => (
                    <div key={f} className={css.factor}>{f}</div>
                  ))}
                </div>
              )}
            </div>
          )}
          <div className={css.factors}>
            <div className={css.factorsTitle}>
              {result.personal ? t('forYou.generalFactorsTitle') : t('result.dayFactorsTitle')}
            </div>
            {result.reasons.map(r => (
              <div key={r} className={css.factor}>{r}</div>
            ))}
          </div>
          <Link href={`/panchang?date=${result.date}`} className={css.panchangLink}>
            {t('page.fullPanchangLink')}
          </Link>
        </div>
      )}
    </div>
  )
}

const EMPTY_TIMELINE: { time: string; scores: Record<string, MuhurtaScore> }[] = []

export function MuhurtaM2() {
  const t = useTranslations('muhurta')
  const tc = useTranslations('common.location')
  const { chart } = useChart()
  const { lang, tag } = useLang()
  const today = todayIST()
  const [purpose, setPurpose] = useState<MuhurtaActivity>('GENERAL')
  const [fromDate, setFromDate] = useState(today)
  const [toDate, setToDate] = useState(addDays(today, 30))
  const [results, setResults] = useState<MuhurtaResult[]>([])
  const [loading, setLoading] = useState(false)
  const [progress, setProgress] = useState(0)
  const [error, setError] = useState<string | null>(null)
  const [searched, setSearched] = useState(false)
  const [minGrade, setMinGrade] = useState<'A' | 'B' | 'C' | 'D'>('B')

  const [location, setLocation] = useState<LocationValue>(getSavedLocation)
  // 'general' = the user chose not to personalise (or turned it off); 'auto' = use the loaded chart.
  const [mode, setMode] = useState<'auto' | 'general'>('auto')
  const personalChart = mode === 'auto' ? chart : null

  const [isMobile, setIsMobile] = useState(false)

  // Deep-link presets, e.g. /muhurta?purpose=BUSINESS&from=2027-03-01&to=2027-03-31 (career desk links).
  useEffect(() => {
    const q = new URLSearchParams(window.location.search)
    const p = q.get('purpose')
    if (p && (MUHURTA_ACTIVITIES as readonly string[]).includes(p)) setPurpose(p as MuhurtaActivity)
    const iso = /^\d{4}-\d{2}-\d{2}$/
    const from = q.get('from')
    const to = q.get('to')
    if (from && iso.test(from) && from >= today) setFromDate(from)
    if (to && iso.test(to) && to > (from && iso.test(from) ? from : today)) setToDate(to)
    // Read once on mount; `today` is stable for the session.
    // eslint-disable-next-line react-hooks/exhaustive-deps -- read the deep link once on mount
  }, [])

  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < BREAKPOINTS.lg)
    check()
    window.addEventListener('resize', check)
    return () => window.removeEventListener('resize', check)
  }, [])

  // 24-hour timeline at the chosen place, personalised by the chart's Moon, running dasha and SAV.
  const [timelineNow] = useState(() => Date.now())
  const timelineParams = useMemo(() => {
    const moon = personalChart?.grahas.find(g => g.id === 'Mo')
    const params = new URLSearchParams({
      lat: String(location.lat),
      lng: String(location.lng),
      tz: location.tz,
      lang,
    })
    if (moon) {
      params.set('natalNak', String(moon.nakshatraIndex))
      params.set('natalSign', String(moon.rashi))
    }
    if (personalChart?.dashas?.vimshottari?.length) {
      const path = getDashaPathAt(personalChart.dashas.vimshottari, timelineNow)
      if (path[0]?.lord) params.set('maha', path[0].lord)
      if (path[1]?.lord) params.set('antar', path[1].lord)
    }
    if (personalChart?.ashtakavarga?.sav?.length === 12) {
      params.set('sav', personalChart.ashtakavarga.sav.join(','))
    }
    return params.toString()
  }, [personalChart, location.lat, location.lng, location.tz, lang, timelineNow])
  const timelineQuery = useQuery({
    queryKey: ['muhurta', 'timeline', timelineParams] as const,
    queryFn: async () => {
      const json = await apiFetch<{ data?: unknown }>(`/api/muhurta/timeline?${timelineParams}`)
      const data = Array.isArray(json.data) ? json.data : (Array.isArray(json) ? json : [])
      return data as { time: string; scores: Record<string, MuhurtaScore> }[]
    },
  })
  const timelineData = timelineQuery.data ?? EMPTY_TIMELINE
  const timelineLoading = timelineQuery.isFetching
  const timelineErr = timelineQuery.error
  const timelineError = !timelineErr
    ? null
    : timelineErr instanceof ApiError
      ? timelineErr.status === 403
        ? t('errors.timelineGold')
        : timelineErr.message === 'Failed to load timeline' || timelineErr.message.startsWith('Request failed (')
          ? t('errors.timelineFailed')
          : timelineErr.message
      : t('errors.timelineFailed')

  const avoidNowLabels = useMemo(() => {
    const now = Date.now()
    const labels: string[] = []
    for (const p of timelineData) {
      const score = p.scores?.[purpose]
      if (!score) continue
      const t = new Date(p.time).getTime()
      if (Math.abs(t - now) > 20 * 60 * 1000) continue
      for (const f of score.factors) {
        if (AVOID_FACTOR_RE.test(f) && !labels.includes(f)) {
          labels.push(f.replace(/\s*\(.*?\)\s*/g, '').trim())
        }
      }
    }
    return labels.slice(0, 4)
  }, [timelineData, purpose])

  const activityLabel = useCallback((id: MuhurtaActivity) => t(`activities.${id}`), [t])

  const exportCalendar = useCallback(() => {
    const events: { title: string; description?: string; start: Date; end: Date; location?: string }[] = []

    if (results.length > 0) {
      for (const r of results.slice(0, 10)) {
        const dayStart = new Date(r.date + 'T09:00:00')
        const dayEnd = new Date(r.date + 'T11:00:00')
        events.push({
          title: t('export.calendarTitle', { activity: activityLabel(purpose), grade: r.grade }),
          description: [
            r.reasons.slice(0, 5).join('; '),
            t('export.windowsLine', { list: r.windows.join(', ') }),
            r.avoid.length ? t('export.avoidLine', { list: r.avoid.join(', ') }) : '',
          ].filter(Boolean).join('\n'),
          start: dayStart,
          end: dayEnd,
          location: location.name,
        })
      }
    } else {
      const ranked = [...timelineData]
        .map(p => ({ time: p.time, score: p.scores?.[purpose] }))
        .filter((p): p is { time: string; score: MuhurtaScore } => !!p.score)
        .sort((a, b) => b.score.score - a.score.score)
        .slice(0, 5)
      for (const p of ranked) {
        const start = new Date(p.time)
        const end = new Date(start.getTime() + 30 * 60 * 1000)
        events.push({
          title: t('export.timelineTitle', {
            activity: activityLabel(purpose),
            label: p.score.label,
          }),
          description: p.score.factors.slice(0, 8).join('; '),
          start,
          end,
          location: location.name,
        })
      }
    }

    if (events.length === 0) {
      setError(t('errors.noExport'))
      return
    }
    const ics = buildMuhurtaIcs(events, t('export.icsName', { activity: activityLabel(purpose) }))
    downloadIcs(`vedaansh-muhurta-${purpose.toLowerCase()}.ics`, ics)
  }, [results, timelineData, purpose, location.name, t, activityLabel])

  const exportReport = useCallback(async () => {
    setError(null)
    try {
      const peakPoint = [...timelineData]
        .map(p => ({ time: p.time, score: p.scores?.[purpose] }))
        .filter((p): p is { time: string; score: MuhurtaScore } => !!p.score)
        .sort((a, b) => b.score.score - a.score.score)[0]

      const dashaPath = personalChart?.dashas?.vimshottari?.length
        ? getDashaPathAt(personalChart.dashas.vimshottari, Date.now())
        : []
      const forName = personalChart ? t('forYou.reportFor', { name: personalChart.meta.name }) + ' ' : ''
      const personalNote = dashaPath.length
        ? forName + t('report.dashaNote', { path: dashaPath.map(d => d.lord).join(' → ') })
        : personalChart
          ? forName + t('report.personalChart')
          : t('report.loadChart')

      const res = await apiFetchResponse('/api/muhurta/report', {
        method: 'POST',
        json: {
          activity: purpose,
          lang,
          locationName: location.name,
          peak: peakPoint
            ? {
                time: peakPoint.time,
                score: {
                  score: peakPoint.score.score,
                  label: peakPoint.score.label,
                  factors: peakPoint.score.factors,
                },
              }
            : undefined,
          dayResults: results.map(r => ({
            date: r.date,
            score: r.score,
            grade: r.grade,
            windows: r.windows,
            avoid: r.avoid,
            reasons: r.reasons,
          })),
          personalNote,
        },
      })
      const html = await res.text()
      const blob = new Blob([html], { type: 'text/html' })
      const url = URL.createObjectURL(blob)
      window.open(url, '_blank')
      setTimeout(() => URL.revokeObjectURL(url), 60_000)
    } catch (e) {
      // The report needs a (free) sign-in; M2 itself works signed out.
      setError(e instanceof ApiError && e.status === 401 ? t('errors.reportSignIn')
        : e instanceof ApiError && typeof e.body?.error === 'string' ? e.body.error : t('errors.reportFailed'))
    }
  }, [timelineData, purpose, location.name, results, personalChart, lang, t])


  const findMuhurta = useCallback(async () => {
    setLoading(true)
    setError(null)
    setResults([])
    setProgress(0)
    setSearched(true)

    // No chart (or general mode) → no personal factors (never assume an Ashwini Moon)
    const natal = personalChartInputs(personalChart)

    const dates: string[] = []
    let d = fromDate
    while (d <= toDate && dates.length < 60) {
      dates.push(d)
      d = addDays(d, 1)
    }

    if (dates.length === 0) {
      setError(t('errors.invalidRange'))
      setLoading(false)
      return
    }

    const scored: MuhurtaResult[] = []
    let fetchFailures = 0

    for (let i = 0; i < dates.length; i += 5) {
      const batch = dates.slice(i, i + 5)
      await Promise.all(batch.map(async (date) => {
        try {
          const json = await apiFetch<{ data: DayPanchang }>(
            `/api/panchang?date=${date}&lat=${location.lat}&lng=${location.lng}&tz=${encodeURIComponent(location.tz)}&lang=${lang}`,
          )
          const result = scorePanchang(json.data, purpose, natal, lang)
          scored.push(result)
        } catch {
          fetchFailures++
        }
      }))
      setProgress(Math.round(((i + batch.length) / dates.length) * 100))
    }

    if (scored.length === 0 && fetchFailures > 0) {
      setError(t('errors.panchangRange'))
      setLoading(false)
      setProgress(100)
      return
    }

    const minScoreMap: Record<'A' | 'B' | 'C' | 'D', number> = { A: 75, B: 55, C: 35, D: 0 }
    const minScore = minScoreMap[minGrade]
    const filtered = scored
      .filter(r => r.score >= minScore)
      .sort((a, b) => b.score - a.score)

    setResults(filtered)
    setLoading(false)
    setProgress(100)
  }, [fromDate, toDate, purpose, minGrade, location, personalChart, lang, t])

  return (
    <div className={css.page}>

      <main className="muhurta-main">
        <div className={css.titleRow}>
          <h1 className={cn(css.title, isMobile && css.titleMobile)}>
            {t('page.title')}
          </h1>
          <div className={css.actions}>
            <button
              type="button"
              onClick={exportCalendar}
              className={cn('btn', css.action)}
            >
              <CalendarPlus className="w-4 h-4" /> {t('page.addToCalendar')}
            </button>
            <button
              type="button"
              onClick={exportReport}
              className={cn('btn', css.action)}
            >
              <FileText className="w-4 h-4" /> {t('page.shareReport')}
            </button>
          </div>
        </div>

        <MuhurtaForYou
          chart={chart}
          mode={mode}
          onModeChange={mode => {
            setMode(mode)
            // Day grades were scored for the old mode; ask for a fresh search.
            setResults([])
            setSearched(false)
          }}
          onChartChange={() => {
            setResults([])
            setSearched(false)
          }}
        />

        <div className={css.intents}>
          <div className={css.intentsLabel}>{t('page.quickIntents')}</div>
          <div className={css.intentList}>
            {MUHURTA_INTENTS.map(intent => (
              <button
                key={intent.id}
                type="button"
                title={t(`intents.${intent.id}.blurb`)}
                onClick={() => setPurpose(intent.activity)}
                className={cn(css.intent, purpose === intent.activity && css.intentOn)}
              >
                {t(`intents.${intent.id}.label`)}
              </button>
            ))}
          </div>
        </div>

        <MuhurtaNowStrip
          activity={purpose}
          data={timelineData}
          loading={timelineLoading}
          avoidNow={avoidNowLabels}
        />

        <MuhurtaLimbPriorityCard activity={purpose} />

        {results[0]?.panchang?.sunrise && results[0]?.panchang?.sunset && (
          <DinmanMuhurtaStrip
            sunrise={results[0].panchang.sunrise}
            sunset={results[0].panchang.sunset}
          />
        )}

        <SanskarasReference />

        <section>
          <MuhurtaTimeline
            data={timelineData}
            loading={timelineLoading}
            error={timelineError}
            activity={purpose}
            onActivityChange={setPurpose}
          />
        </section>

        <div className={cn(css.finder, isMobile && css.finderMobile)}>
          <div>
            <h2 className={cn(css.findTitle, isMobile && css.findTitleMobile)}>
              {t('page.findTitle')}
            </h2>
            <p className={css.findSub}>
              {t('page.findSubtitle')}
            </p>
          </div>
          <div>
            <label className={css.fieldLabel}>{t('page.purpose')}</label>
            <div className="muhurta-purpose-list">
              {PURPOSES.map(({ id, Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setPurpose(id)}
                  className={cn(css.purpose, purpose === id && css.purposeOn)}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {t(`activities.${id}`)}
                </button>
              ))}
            </div>
          </div>
          <div className="muhurta-range-grid">
            <div className={css.field}>
              <label className={css.fieldLabel}>{t('page.from')}</label>
              <input type="date" className={cn('input', css.fieldInput)} value={fromDate} min={today}
                onChange={e => setFromDate(e.target.value)} />
            </div>
            <div className={css.field}>
              <label className={css.fieldLabel}>{t('page.toMax')}</label>
              <input type="date" className={cn('input', css.fieldInput)} value={toDate} min={fromDate}
                onChange={e => setToDate(e.target.value)} />
            </div>
            <div className={cn(css.field, css.fieldNarrow)}>
              <label className={css.fieldLabel}>{t('page.minGrade')}</label>
              <select className={cn('input', css.fieldInput)} value={minGrade} onChange={e => setMinGrade(e.target.value as 'A' | 'B' | 'C' | 'D')}>
                <option value="A">{t('gradeOptions.A')}</option>
                <option value="B">{t('gradeOptions.B')}</option>
                <option value="C">{t('gradeOptions.C')}</option>
                <option value="D">{t('gradeOptions.D')}</option>
              </select>
            </div>
          </div>
          <div className={cn(css.location, isMobile && css.locationMobile)}>
            <LocationPicker value={location} onChange={setLocation} label={tc('label')} autoGeolocate />
          </div>
          <button
            type="button"
            onClick={findMuhurta}
            disabled={loading}
            className={cn('btn btn-primary muhurta-find-btn', css.find)}
          >
            {loading
              ? <><span className={cn('spin-loader', css.spinner)} /> {t('page.searching')}</>
              : t('page.findMuhurta')}
          </button>
        </div>

        {loading && (
          <div>
            <div className={css.progress}>
              <div className={css.progressFill} style={{ width: `${progress}%` }} />
            </div>
          </div>
        )}

        {error && (
          <div className={css.error}>
            {error}
          </div>
        )}

        {!loading && searched && !error && results.length === 0 && (
          <div className={css.empty}>
            {t('emptyResults')}
          </div>
        )}

        {!loading && results.length > 0 && (
          <div className={css.results}>
            {results.map(r => <ResultCard key={r.date} result={r} dateTag={tag} />)}
          </div>
        )}
      </main>
    </div>
  )
}
