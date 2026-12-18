'use client'

import React, { useState, useMemo } from 'react'
import { motion } from 'framer-motion'
import { useTranslations } from 'next-intl'
import {
  Briefcase,
  Plane,
  Home,
  Heart,
  Stethoscope,
  Zap,
  BookOpen,
  Flame,
  AlertTriangle,
} from 'lucide-react'
import { Spinner } from '@/components/ui/primitives/Spinner'
import { BREAKPOINTS } from '@/lib/ui/breakpoints'
import { MuhurtaDiagnostics } from './MuhurtaDiagnostics'
import { ClockDial, type DialWindow } from '@/components/ui/viz'
import {
  MUHURTA_ACTIVITIES,
  type MuhurtaActivity,
  type MuhurtaScore,
} from '@/lib/engine/muhurtaAnalysis'
import { useLang } from '@/i18n/useLang'

interface TimelineDataPoint {
  time: string
  scores: Record<string, MuhurtaScore>
}

interface MuhurtaTimelineProps {
  data: TimelineDataPoint[]
  loading?: boolean
  error?: string | null
  activity?: MuhurtaActivity
  onActivityChange?: (id: MuhurtaActivity) => void
}

const ACTIVITY_ICONS: Record<MuhurtaActivity, typeof Briefcase> = {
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

function hourOf(ms: number): number {
  const d = new Date(ms)
  return d.getHours() + d.getMinutes() / 60
}

function fmtHour(h: number): string {
  const mins = Math.round((((h % 24) + 24) % 24) * 60) % 1440
  return `${Math.floor(mins / 60)}:${String(mins % 60).padStart(2, '0')}`
}

export function MuhurtaTimeline(props: MuhurtaTimelineProps) {
  const t = useTranslations('muhurta')
  const { tag } = useLang()
  const loading = props.loading || false
  const [internalActivity, setInternalActivity] = useState<MuhurtaActivity>('BUSINESS')
  const selectedActivity = props.activity ?? internalActivity
  const setSelectedActivity = (id: MuhurtaActivity) => {
    setInternalActivity(id)
    props.onActivityChange?.(id)
  }
  const [isMobile, setIsMobile] = useState(false)

  const emptyScore: MuhurtaScore = useMemo(() => ({
    score: 0,
    label: t('scoreLabels.Avoid') as MuhurtaScore['label'],
    factors: [t('timeline.emptyScoreFactor')],
  }), [t])

  React.useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < BREAKPOINTS.lg)
    check()
    window.addEventListener('resize', check)
    return () => window.removeEventListener('resize', check)
  }, [])

  const activeData = useMemo(() => {
    const data = props.data || []
    return data.map(point => {
      const info = point.scores?.[selectedActivity]
      return {
        time: point.time,
        info: info && typeof info.score === 'number' ? info : emptyScore,
        missing: !info,
      }
    })
  }, [props.data, selectedActivity, emptyScore])

  const bestWindow = useMemo(() => {
    if (!activeData.length || activeData.every(d => d.missing)) return null
    let max = activeData[0]
    for (const d of activeData) {
      if (!d.missing && d.info.score > max.info.score) max = d
    }
    return max.missing ? null : max
  }, [activeData])

  const dialWindows = useMemo<DialWindow[]>(() => {
    if (activeData.length < 2) return []
    const step = (new Date(activeData[1].time).getTime() - new Date(activeData[0].time).getTime()) / 3_600_000
    const out: DialWindow[] = []
    let run: { tier: 'high' | 'good'; start: number; end: number } | null = null
    const flush = () => {
      if (run) {
        out.push({
          key: `${run.tier}-${out.length}`,
          start: run.start,
          end: run.end,
          color: run.tier === 'high' ? 'var(--teal)' : 'var(--amber)',
          label: run.tier === 'high'
            ? t('timeline.dialHigh', { start: fmtHour(run.start), end: fmtHour(run.end) })
            : t('timeline.dialGood', { start: fmtHour(run.start), end: fmtHour(run.end) }),
        })
      }
      run = null
    }
    for (const d of activeData) {
      const tier = d.missing ? null : d.info.score > 75 ? 'high' : d.info.score > 50 ? 'good' : null
      const h = hourOf(new Date(d.time).getTime())
      if (tier && run && run.tier === tier) {
        run.end = h + step
      } else {
        flush()
        if (tier) run = { tier, start: h, end: h + step }
      }
    }
    flush()
    return out
  }, [activeData, t])

  const bestTimeStr = useMemo(() => {
    if (!bestWindow) return ''
    return new Date(bestWindow.time).toLocaleTimeString(tag, { hour: '2-digit', minute: '2-digit' })
  }, [bestWindow, tag])

  const errorMessage = useMemo(() => {
    if (!props.error) return null
    if (props.error.includes('Gold plan')) return t('errors.timelineGold')
    if (props.error === 'Failed to load timeline') return t('errors.timelineFailed')
    return props.error
  }, [props.error, t])

  return (
    <div style={{
      background: 'var(--surface-1)',
      border: '1px solid var(--border)',
      borderRadius: 'var(--r-lg)',
      padding: isMobile ? '0.85rem' : '1.5rem',
      boxShadow: 'var(--shadow-card)',
      position: 'relative',
    }}>
      {!isMobile && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem', marginBottom: '1.25rem' }}>
          <p style={{ margin: 0, fontSize: 'var(--text-ui)', color: 'var(--text-muted)' }}>
            {t('timeline.subtitle')}
          </p>
        </div>
      )}

      <div style={{
        display: 'flex', gap: '0.5rem', overflowX: 'auto', paddingBottom: '0.5rem',
        marginBottom: isMobile ? '1rem' : '1.5rem', msOverflowStyle: 'none', scrollbarWidth: 'none',
      }}>
        {MUHURTA_ACTIVITIES.map(actId => {
          const isActive = selectedActivity === actId
          const Icon = ACTIVITY_ICONS[actId]
          return (
            <button
              key={actId}
              type="button"
              onClick={() => setSelectedActivity(actId)}
              style={{
                display: 'flex', alignItems: 'center', gap: '0.5rem',
                padding: isMobile ? '0.5rem 0.8rem' : '0.6rem 1rem',
                borderRadius: 'var(--r-md)', border: '1px solid',
                borderColor: isActive ? 'var(--gold)' : 'var(--border)',
                background: isActive ? 'var(--gold-faint)' : 'var(--surface-2)',
                color: isActive ? 'var(--gold-light)' : 'var(--text-secondary)',
                cursor: 'pointer', whiteSpace: 'nowrap',
                fontFamily: 'var(--font-body)', fontSize: isMobile ? 'var(--text-xs)' : 'var(--text-ui)',
              }}
            >
              <Icon className="w-4 h-4" />
              {t(`activities.${actId}`)}
            </button>
          )
        })}
      </div>

      <div style={{
        position: 'relative', height: isMobile ? '120px' : '160px', marginBottom: '1.5rem',
        background: 'var(--surface-0)', borderRadius: 'var(--r-md)',
        padding: isMobile ? '1rem 0.75rem' : '1.25rem',
      }}>
        {loading ? (
          <div style={{
            height: '100%', display: 'flex', flexDirection: 'column',
            alignItems: 'center', justifyContent: 'center', gap: '0.75rem',
            color: 'var(--text-muted)', fontSize: 'var(--text-sm)',
          }}>
            <Spinner size={28} label={t('timeline.syncing')} />
            {t('timeline.syncingSpinner')}
          </div>
        ) : errorMessage ? (
          <div style={{
            height: '100%', display: 'flex', flexDirection: 'column',
            alignItems: 'center', justifyContent: 'center', gap: '0.5rem',
            color: 'var(--rose)', fontSize: 'var(--text-ui)', textAlign: 'center', padding: '0.5rem',
          }}>
            <AlertTriangle className="w-5 h-5" />
            {errorMessage}
          </div>
        ) : activeData.length === 0 ? (
          <div style={{
            height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center',
            color: 'var(--text-muted)', fontSize: 'var(--text-ui)',
          }}>
            {t('timeline.noData')}
          </div>
        ) : (
          <div style={{ height: '100%', display: 'flex', alignItems: 'flex-end', gap: isMobile ? '2px' : '4px' }}>
            {activeData.map((d, i) => (
              <motion.div
                key={i}
                initial={{ height: 0 }}
                animate={{ height: `${Math.max(2, d.info.score)}%` }}
                style={{
                  flex: 1,
                  minWidth: isMobile ? '2px' : '4px',
                  borderRadius: '2px 2px 0 0',
                  background: d.info.score > 75 ? 'var(--teal)' : d.info.score > 50 ? 'var(--amber)' : 'var(--border-bright)',
                  opacity: d.info.score < 35 ? 0.3 : 0.8,
                  position: 'relative',
                }}
              >
                {i % (isMobile ? 12 : 8) === 0 && (
                  <div style={{
                    position: 'absolute', bottom: '-20px', left: '50%', transform: 'translateX(-50%)',
                    fontSize: 'var(--text-3xs)', color: 'var(--text-muted)', whiteSpace: 'nowrap', opacity: 0.6,
                  }}>
                    {new Date(d.time).getHours()}:00
                  </div>
                )}
              </motion.div>
            ))}
          </div>
        )}
      </div>

      {!loading && !errorMessage && dialWindows.length > 0 && (
        <div style={{ maxWidth: 300, margin: '0 auto 1.25rem' }}>
          <ClockDial
            windows={dialWindows}
            now={hourOf(Date.now())}
            centerTop={bestTimeStr || undefined}
            centerBottom={bestTimeStr ? t('timeline.peakWindow') : undefined}
            size={220}
          />
        </div>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', borderTop: '1px solid var(--border-soft)', paddingTop: '1rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
            <div style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--teal)' }} />
            <span style={{ fontSize: 'var(--text-2xs)', color: 'var(--text-primary)' }}>{t('timeline.legendHigh')}</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
            <div style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--amber)' }} />
            <span style={{ fontSize: 'var(--text-2xs)', color: 'var(--text-secondary)' }}>{t('timeline.legendGood')}</span>
          </div>
        </div>
        {bestTimeStr && bestWindow && (
          <div style={{
            padding: '0.75rem 1rem', background: 'var(--gold-faint)',
            border: '1px solid var(--border-soft)', borderRadius: 'var(--r-md)',
            display: 'flex', flexDirection: 'column', gap: '0.5rem',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <AlertTriangle className="w-4 h-4 text-[var(--gold)]" />
              <p style={{ margin: 0, fontSize: 'var(--text-ui)', color: 'var(--text-gold)', fontWeight: 600 }}>
                {t('timeline.peakResonance', {
                  time: bestTimeStr,
                  score: Math.round(bestWindow.info.score),
                })}
              </p>
            </div>

            <MuhurtaDiagnostics diagnostics={bestWindow.info.diagnostics} />

            {bestWindow.info.factors.length > 0 && (
              <div style={{
                display: 'flex', flexWrap: 'wrap', gap: '0.4rem',
                borderTop: '1px solid rgba(201,168,76,0.1)', paddingTop: '0.8rem', marginTop: '0.4rem',
              }}>
                {bestWindow.info.factors.map((f, i) => (
                  <span
                    key={i}
                    style={{
                      fontSize: 'var(--text-3xs)', padding: '2px 6px',
                      background: 'rgba(201,168,76,0.1)', border: '1px solid rgba(201,168,76,0.2)',
                      borderRadius: '4px', color: 'var(--text-gold)',
                    }}
                  >
                    {f}
                  </span>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
