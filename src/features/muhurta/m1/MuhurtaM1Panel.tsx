'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/muhurta/m1/MuhurtaM1Panel.tsx
//  Muhurta M1 — pick a moment, place and the nature of the work;
//  the server checks it against Chapter 2 (basic components of
//  muhurta) and this panel shows the verdict, one card per
//  component, the day map and reference tables.
// ─────────────────────────────────────────────────────────────

import { useEffect, useRef, useState } from 'react'
import { formatInTimeZone } from 'date-fns-tz'
import { useSession } from 'next-auth/react'
import { useChart } from '@/components/providers/ChartProvider'
import { LocationPicker, getSavedLocation, type LocationValue } from '@/components/ui/LocationPicker'
import { PanelLoader } from '@/components/ui/primitives/PanelLoader'
import { ApiError } from '@/lib/query/api'
import { canSeeStudyTools } from '@/lib/security/roles'
import { M1_PURPOSES, WORK_NATURES, type M1Purpose, type WorkNature } from '@/lib/engine/muhurtaM1/tables'
import { MuhurtaForYou } from '@/features/muhurta/MuhurtaForYou'
import { useMuhurtaM1 } from './queries'
import { useM1Text } from './useM1Text'
import { M1Checklist, M1Verdict } from './M1Checklist'
import { M1DayMap } from './M1DayMap'
import { M1Essentials } from './M1Essentials'
import { cn } from '@/lib/ui/cn'
import css from './M1.module.css'

function nowIn(tz: string) {
  const d = new Date()
  return { date: formatInTimeZone(d, tz, 'yyyy-MM-dd'), time: formatInTimeZone(d, tz, 'HH:mm') }
}

export function MuhurtaM1Panel() {
  const x = useM1Text()
  const tc = x.t
  const { chart } = useChart()
  const { data: session } = useSession()
  // Muhurta Essentials, like Prashna Essentials, is a study tool for admins and power users.
  const canStudy = canSeeStudyTools(session?.user?.role)
  const [location, setLocation] = useState<LocationValue>(getSavedLocation)
  const [moment, setMoment] = useState(() => nowIn(getSavedLocation().tz))
  const [nature, setNature] = useState<WorkNature | null>(null)
  const [purposes, setPurposes] = useState<M1Purpose[]>([])
  const [showEssentials, setShowEssentials] = useState(false)
  const essentialsRef = useRef<HTMLDivElement>(null)
  // Opening Essentials brings it into view (it sits below the results).
  useEffect(() => {
    if (showEssentials) essentialsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [showEssentials])

  // 'auto' follows the loaded chart (Muhurat for you); 'general' ignores it.
  const [mode, setMode] = useState<'auto' | 'general'>('auto')
  const moon = mode === 'auto' ? chart?.grahas.find(g => g.id === 'Mo') : undefined
  const query = useMuhurtaM1({
    date: moment.date,
    time: moment.time,
    lat: location.lat,
    lng: location.lng,
    tz: location.tz,
    natalNak: moon ? moon.nakshatraIndex : null,
    nature,
    purposes,
  })

  const togglePurpose = (p: M1Purpose) =>
    setPurposes(list => (list.includes(p) ? list.filter(x => x !== p) : [...list, p]))

  const error = query.error
    ? query.error instanceof ApiError && query.error.status === 403 ? tc('errors.gold') : tc('errors.failed')
    : null

  return (
    <div className={css.panel}>
      <header>
        <h1 className={css.title}>{tc('title')}</h1>
        <p className={css.subtitle}>{tc('subtitle')}</p>
      </header>

      <MuhurtaForYou chart={chart} mode={mode} onModeChange={setMode} onChartChange={() => setMode('auto')} variant="m1" />

      <section className={css.controls} aria-label={tc('controls.aria')}>
        <div className={css.controlRow}>
          <label className={css.field}>
            <span className={css.label}>{tc('controls.date')}</span>
            <input type="date" className="input" value={moment.date} required
              onChange={e => e.target.value && setMoment(m => ({ ...m, date: e.target.value }))} />
          </label>
          <label className={css.field}>
            <span className={css.label}>{tc('controls.time')}</span>
            <input type="time" className="input" value={moment.time} required
              onChange={e => e.target.value && setMoment(m => ({ ...m, time: e.target.value }))} />
          </label>
          <button type="button" className={cn('btn', css.nowBtn)} onClick={() => setMoment(nowIn(location.tz))}>
            {tc('controls.now')}
          </button>
          <div className={css.location}>
            <LocationPicker value={location} onChange={setLocation} />
          </div>
        </div>

        <label className={css.field}>
          <span className={css.label}>{tc('controls.nature')}</span>
          <select className="input" value={nature ?? ''} onChange={e => setNature((e.target.value || null) as WorkNature | null)}>
            <option value="">{tc('controls.natureGeneral')}</option>
            {WORK_NATURES.map(n => <option key={n} value={n}>{x.nature(n)}</option>)}
          </select>
          {nature && <span className={css.hint}>{tc(`natures.${nature}.uses`)}</span>}
        </label>

        <fieldset className={css.purposes}>
          <legend className={css.label}>{tc('controls.purposes')}</legend>
          <div className={css.chips}>
            {M1_PURPOSES.map(p => (
              <button key={p} type="button" aria-pressed={purposes.includes(p)}
                className={cn(css.purpose, purposes.includes(p) && css.purposeOn)} onClick={() => togglePurpose(p)}>
                {tc(`purposes.${p}`)}
              </button>
            ))}
          </div>
          <span className={css.hint}>{tc('controls.purposesHint')}</span>
        </fieldset>

        {canStudy && (
          <div className={css.controlsFoot}>
            <button type="button" aria-expanded={showEssentials} onClick={() => setShowEssentials(v => !v)}
              className={cn('btn btn-sm btn-ghost', css.essBtn, showEssentials && css.essBtnOn)}>
              {tc('essentials.button')}
            </button>
          </div>
        )}
      </section>

      {error && <div className={css.error} role="alert">{error}</div>}
      {!query.data && query.isPending && <PanelLoader minHeight={240} />}

      {query.data && (
        <div className={cn(css.results, query.isFetching && css.refreshing)} aria-busy={query.isFetching}>
          <M1Verdict data={query.data} tz={location.tz} place={location.name} />
          <M1Checklist data={query.data} tz={location.tz} />
          <M1DayMap data={query.data} tz={location.tz} />
        </div>
      )}

      {canStudy && showEssentials && (
        <div ref={essentialsRef} className={css.anchor}>
          <M1Essentials data={query.data} natalNak={moon ? moon.nakshatraIndex : null} />
        </div>
      )}
    </div>
  )
}
