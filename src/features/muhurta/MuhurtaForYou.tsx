'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/muhurta/MuhurtaForYou.tsx
//  "Muhurat for you" header: says whose chart personalises the
//  page (Moon, running dasha, SAV), lets the user change it, and
//  asks for a chart or an explicit "general" choice when none is
//  loaded, so results are never silently generic or personal.
// ─────────────────────────────────────────────────────────────

import { useState } from 'react'
import dynamic from 'next/dynamic'
import { useTranslations } from 'next-intl'
import { UserRound, Globe2 } from 'lucide-react'
import { useChart } from '@/components/providers/ChartProvider'
import { useFetchCalculatedChart } from '@/features/charts/calculateQuery'
import { useLang } from '@/i18n/useLang'
import { grahaName, termHi } from '@/i18n/jyotish'
import { getDashaPathAt } from '@/lib/engine/dasha/current'
import { lagnaRashiName } from '@/lib/engine/muhurtaElection'
import { apiErrorMessage } from '@/lib/query/api'
import { GRAHA_NAMES, type ChartOutput, type DashaNode, type GrahaId } from '@/types/astrology'
import { cn } from '@/lib/ui/cn'
import css from './MuhurtaForYou.module.css'

const SavedChartSelector = dynamic(
  () => import('@/features/charts/SavedChartSelector').then(m => m.SavedChartSelector),
  { ssr: false },
)

/** What the day scorer needs from a chart; null when no chart is used. */
export interface PersonalInputs {
  moonNak: number
  moonSign: number
  vimshottari?: DashaNode[]
  sav?: number[]
}

export function personalChartInputs(chart: ChartOutput | null): PersonalInputs | null {
  const moon = chart?.grahas.find(g => g.id === 'Mo')
  if (!chart || !moon) return null
  return {
    moonNak: moon.nakshatraIndex,
    moonSign: moon.rashi,
    vimshottari: chart.dashas?.vimshottari?.length ? chart.dashas.vimshottari : undefined,
    sav: chart.ashtakavarga?.sav?.length === 12 ? chart.ashtakavarga.sav : undefined,
  }
}

interface Props {
  chart: ChartOutput | null
  mode: 'auto' | 'general'
  onModeChange: (mode: 'auto' | 'general') => void
  /** Called after a different chart is loaded, so stale day grades can be cleared. */
  onChartChange: () => void
  /** Which tool the bar sits in: M2 also uses the dasha and SAV, M1 (so far) only the birth star. */
  variant?: 'm1' | 'm2'
}

export function MuhurtaForYou({ chart, mode, onModeChange, onChartChange, variant = 'm2' }: Props) {
  const t = useTranslations('muhurta.forYou')
  const { lang } = useLang()
  const { setChart, openBirthForm } = useChart()
  const fetchChart = useFetchCalculatedChart()
  const [pickerOpen, setPickerOpen] = useState(false)
  const [loadingChart, setLoadingChart] = useState(false)
  const [loadError, setLoadError] = useState<string | null>(null)
  // Pin "now" once; the dasha line does not need to tick.
  const [now] = useState(() => Date.now())

  const pickSaved = async (saved: {
    name: string; birthDate: string; birthTime: string; birthPlace: string
    latitude: number; longitude: number; timezone: string
  }) => {
    setPickerOpen(false)
    setLoadingChart(true)
    setLoadError(null)
    try {
      const data = await fetchChart({
        name: saved.name,
        birthDate: saved.birthDate,
        birthTime: saved.birthTime,
        birthPlace: saved.birthPlace,
        latitude: saved.latitude,
        longitude: saved.longitude,
        timezone: saved.timezone,
      })
      setChart(data)
      onModeChange('auto')
      onChartChange()
    } catch (e) {
      setLoadError(apiErrorMessage(e, t('loadFailed')))
    } finally {
      setLoadingChart(false)
    }
  }

  const picker = pickerOpen && (
    <SavedChartSelector onSelect={pickSaved} onClose={() => setPickerOpen(false)} />
  )
  const status = (loadingChart || loadError) && (
    <div className={cn(css.status, loadError && css.statusError)} role="status">
      {loadError ?? t('loadingChart')}
    </div>
  )

  const personal = !!chart && mode === 'auto'

  if (personal) {
    const moon = chart.grahas.find(g => g.id === 'Mo')
    const path = chart.dashas?.vimshottari?.length ? getDashaPathAt(chart.dashas.vimshottari, now) : []
    const lordName = (id: string) => grahaName(id as GrahaId, lang, GRAHA_NAMES[id as GrahaId] ?? id)
    const details: string[] = []
    if (moon) {
      details.push(t('moonIn', {
        nakshatra: lang === 'hi' ? termHi(moon.nakshatraName) : moon.nakshatraName,
        rashi: lagnaRashiName(moon.rashi, lang),
      }))
    }
    if (variant === 'm2' && path[0]?.lord) {
      details.push(path[1]?.lord
        ? t('dashaPair', { maha: lordName(path[0].lord), antar: lordName(path[1].lord) })
        : t('dashaMaha', { maha: lordName(path[0].lord) }))
    }
    if (variant === 'm2' && chart.ashtakavarga?.sav?.length === 12) details.push(t('savUsed'))

    return (
      <section className={cn(css.bar, css.barPersonal)} aria-label={t('aria')}>
        <UserRound className={css.icon} aria-hidden />
        <div className={css.grow}>
          <div className={css.title}>{t('title', { name: chart.meta.name || t('yourChart') })}</div>
          <div className={css.details}>{details.join(' · ')}</div>
          <div className={css.hint}>{t(variant === 'm1' ? 'm1.personalHint' : 'personalHint')}</div>
          {status}
        </div>
        <div className={css.actions}>
          <button type="button" className={cn('btn', css.btn)} onClick={() => setPickerOpen(true)} disabled={loadingChart}>
            {t('change')}
          </button>
          <button type="button" className={cn('btn', css.btn, css.btnQuiet)} onClick={() => onModeChange('general')}>
            {t('useGeneral')}
          </button>
        </div>
        {picker}
      </section>
    )
  }

  if (chart && mode === 'general') {
    return (
      <section className={css.bar} aria-label={t('aria')}>
        <Globe2 className={css.icon} aria-hidden />
        <div className={css.grow}>
          <div className={css.title}>{t('generalTitle')}</div>
          <div className={css.hint}>{t('generalHint')}</div>
        </div>
        <div className={css.actions}>
          <button type="button" className={cn('btn btn-primary', css.btn)} onClick={() => onModeChange('auto')}>
            {t('useChart', { name: chart.meta.name || t('yourChart') })}
          </button>
        </div>
      </section>
    )
  }

  if (mode === 'general') {
    return (
      <section className={css.bar} aria-label={t('aria')}>
        <Globe2 className={css.icon} aria-hidden />
        <div className={css.grow}>
          <div className={css.title}>{t('generalTitle')}</div>
          <div className={css.hint}>{t('generalHint')}</div>
        </div>
        <div className={css.actions}>
          <button type="button" className={cn('btn', css.btn)} onClick={() => onModeChange('auto')}>
            {t('makePersonal')}
          </button>
        </div>
      </section>
    )
  }

  // No chart and no choice yet: ask, rather than quietly showing generic results.
  return (
    <section className={cn(css.bar, css.barPrompt)} aria-label={t('aria')}>
      <UserRound className={css.icon} aria-hidden />
      <div className={css.grow}>
        <div className={css.title}>{t('promptTitle')}</div>
        <div className={css.hint}>{t(variant === 'm1' ? 'm1.promptHint' : 'promptHint')}</div>
        {status}
      </div>
      <div className={css.actions}>
        <button type="button" className={cn('btn btn-primary', css.btn)} onClick={() => setPickerOpen(true)} disabled={loadingChart}>
          {t('pickSaved')}
        </button>
        <button type="button" className={cn('btn', css.btn)} onClick={openBirthForm}>
          {t('enterBirth')}
        </button>
        <button type="button" className={cn('btn', css.btn, css.btnQuiet)} onClick={() => onModeChange('general')}>
          {t('continueGeneral')}
        </button>
      </div>
      {picker}
    </section>
  )
}
