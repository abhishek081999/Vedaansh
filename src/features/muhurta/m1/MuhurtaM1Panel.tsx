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
import { useChart } from '@/components/providers/ChartProvider'
import { LocationPicker, getSavedLocation, type LocationValue } from '@/components/ui/LocationPicker'
import { PanelLoader } from '@/components/ui/primitives/PanelLoader'
import { ApiError } from '@/lib/query/api'
import { M1_PURPOSES, WORK_NATURES, type M1Purpose, type WorkNature } from '@/lib/engine/muhurtaM1/tables'
import { M1_REGIONS, regionsAt, type M1Region } from '@/lib/engine/muhurtaM1/regions'
import { SAMSKARAS, SAMSKARA_SPECS, SHAKHAS, VARNAS, type SamskaraId, type Shakha, type Varna } from '@/lib/engine/muhurtaM1/samskaraTables'
import { MuhurtaForYou } from '@/features/muhurta/MuhurtaForYou'
import { MARRIAGE_EVENTS, EVENTS_NEED_WEDDING, type MarriageEventId } from '@/lib/engine/muhurtaM1/marriageTables'
import { YONIS, type Yoni } from '@/lib/engine/muhurtaM1/matching'
import { ACTIVITIES, ACTIVITY_GROUPS, ACTIVITY_GROUP_OF, DEATH_NEWS, type ActivityId, type DeathNews } from '@/lib/engine/muhurtaM1/activityTables'
import { useMuhurtaM1, type M1ActivityParams, type M1ChartParams, type M1MarriageParams, type M1SamskaraParams } from './queries'
import { bavDigits } from './chartParams'
import { M1Couple, coupleFromChart, type Couple, type CoupleVargas } from './M1Couple'
import { M1Matching } from './M1Matching'
import { M1Calendar } from './M1Calendar'
import { useM1Text } from './useM1Text'
import { M1Checklist, M1Verdict } from './M1Checklist'
import { M1DayMap } from './M1DayMap'
import { M1Essentials } from './M1Essentials'
import { cn } from '@/lib/ui/cn'
import css from './M1.module.css'

const SAMSKARA_GROUPS: { id: 'prenatal' | 'childhood' | 'education'; list: SamskaraId[] }[] = [
  { id: 'prenatal', list: SAMSKARAS.slice(0, 5) },
  { id: 'childhood', list: SAMSKARAS.slice(5, 14) },
  { id: 'education', list: SAMSKARAS.slice(14) },
]
const NO_SAMSKARA: Omit<M1SamskaraParams, 'id'> = {
  sex: null, varna: null, shakha: null, eldest: false, pregnant: false, menses: '', conception: '', conceptionLagna: null,
}

function nowIn(tz: string) {
  const d = new Date()
  return { date: formatInTimeZone(d, tz, 'yyyy-MM-dd'), time: formatInTimeZone(d, tz, 'HH:mm') }
}

export function MuhurtaM1Panel() {
  const x = useM1Text()
  const tc = x.t
  const { chart } = useChart()
  // Muhurta Essentials is open to every user for now, while its content is being added.
  // To limit it again like Prashna Essentials: canSeeStudyTools(useSession().data?.user?.role).
  const canStudy = true
  const [location, setLocation] = useState<LocationValue>(getSavedLocation)
  const [moment, setMoment] = useState(() => nowIn(getSavedLocation().tz))
  const [nature, setNature] = useState<WorkNature | null>(null)
  const [purposes, setPurposes] = useState<M1Purpose[]>([])
  // Regions follow the place until the user edits them for that place.
  const placeKey = `${location.lat},${location.lng}`
  const [regionEdit, setRegionEdit] = useState<{ place: string; list: M1Region[] } | null>(null)
  const regionsManual = regionEdit?.place === placeKey
  const regions = regionsManual ? regionEdit.list : regionsAt(location.lat, location.lng)
  const toggleRegion = (r: M1Region) => setRegionEdit({
    place: placeKey,
    list: regions.includes(r) ? regions.filter(x => x !== r) : [...regions, r],
  })
  const [showEssentials, setShowEssentials] = useState(false)
  const essentialsRef = useRef<HTMLDivElement>(null)
  const resultsRef = useRef<HTMLDivElement>(null)
  // Opening Essentials brings it into view (it sits below the results).
  useEffect(() => {
    if (showEssentials) essentialsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [showEssentials])

  // 'auto' follows the loaded chart (Muhurat for you); 'general' ignores it.
  const [mode, setMode] = useState<'auto' | 'general'>('auto')
  const moon = mode === 'auto' ? chart?.grahas.find(g => g.id === 'Mo') : undefined
  // Chapter 4–5 need the natal Moon's longitude, the chart's Ashtakavarga and the birth instant.
  const chartParams: M1ChartParams | null = moon && chart ? {
    natalMoon: moon.totalDegree,
    bav: bavDigits(chart),
    birthAt: Math.round((chart.meta.julianDay - 2440587.5) * 86_400_000),
  } : null
  // One select holds the samskaras (Ch 5), the marriage events (Ch 6) and the activities (Ch 7–9).
  const [eventId, setEventId] = useState<SamskaraId | MarriageEventId | ActivityId | null>(null)
  const activityId = eventId && (ACTIVITIES as readonly string[]).includes(eventId) ? eventId as ActivityId : null
  const [news, setNews] = useState<DeathNews>('year')
  const [animal, setAnimal] = useState<Yoni | null>(null)
  const samskaraId = eventId && (SAMSKARAS as readonly string[]).includes(eventId) ? eventId as SamskaraId : null
  const marriageEvent = eventId && (MARRIAGE_EVENTS as readonly string[]).includes(eventId) ? eventId as MarriageEventId : null
  // The couple follows the chart above until the user changes a side.
  const chartKey = chart ? `${chart.meta.name}|${chart.meta.julianDay}` : ''
  const [coupleEdit, setCoupleEdit] = useState<{ key: string; couple: Couple } | null>(null)
  const couple = coupleEdit?.key === chartKey ? coupleEdit.couple : coupleFromChart(chart)
  const [vargas, setVargas] = useState<CoupleVargas>({ bride: null, groom: null })
  const [wedding, setWedding] = useState('')
  const [eldestBoth, setEldestBoth] = useState(false)
  const marriage: M1MarriageParams | null = marriageEvent ? {
    event: marriageEvent,
    bride: couple.bride && { ...couple.bride, varga: vargas.bride },
    groom: couple.groom && { ...couple.groom, varga: vargas.groom },
    eldestBoth,
    wedding: EVENTS_NEED_WEDDING.includes(marriageEvent) ? wedding : '',
  } : null
  const activity: M1ActivityParams | null = activityId ? {
    id: activityId,
    news: activityId === 'puttalaDaha' ? news : null,
    masterMoon: activityId === 'servant' ? couple.bride?.moonLon ?? null : null,
    servantMoon: activityId === 'servant' ? couple.groom?.moonLon ?? null : null,
    animal: activityId === 'pets' ? animal : null,
  } : null
  const [sk, setSk] = useState(NO_SAMSKARA)
  const samskara: M1SamskaraParams | null = samskaraId ? { id: samskaraId, ...sk } : null
  const timing = samskaraId ? SAMSKARA_SPECS[samskaraId].timing?.kind : undefined
  const withVarna = samskaraId === 'upanayana' || samskaraId === 'vedarambha'
  const query = useMuhurtaM1({
    date: moment.date,
    time: moment.time,
    lat: location.lat,
    lng: location.lng,
    tz: location.tz,
    natalNak: moon ? moon.nakshatraIndex : null,
    nature,
    purposes,
    regions,
    chart: chartParams,
    samskara,
    marriage,
    activity,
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

        <div className={css.controlRow}>
          <label className={css.field}>
            <span className={css.label}>{tc('controls.samskara')}</span>
            <select className="input" value={eventId ?? ''}
              onChange={e => setEventId((e.target.value || null) as SamskaraId | MarriageEventId | ActivityId | null)}>
              <option value="">{tc('controls.samskaraNone')}</option>
              {SAMSKARA_GROUPS.map(g => (
                <optgroup key={g.id} label={tc(`controls.samskaraGroups.${g.id}`)}>
                  {g.list.map(id => <option key={id} value={id}>{tc(`names.samskara.${id}`)}</option>)}
                </optgroup>
              ))}
              <optgroup label={tc('controls.samskaraGroups.marriage')}>
                {MARRIAGE_EVENTS.map(id => <option key={id} value={id}>{tc(`names.marriageEvent.${id}`)}</option>)}
              </optgroup>
              {ACTIVITY_GROUPS.map(g => (
                <optgroup key={g} label={tc(`controls.activityGroups.${g}`)}>
                  {ACTIVITIES.filter(id => ACTIVITY_GROUP_OF(id) === g).map(id => <option key={id} value={id}>{tc(`names.activity.${id}`)}</option>)}
                </optgroup>
              ))}
            </select>
          </label>
          {activityId === 'pets' && (
            <label className={css.field}>
              <span className={css.label}>{tc('controls.animal')}</span>
              <select className="input" value={animal ?? ''} onChange={e => setAnimal((e.target.value || null) as Yoni | null)}>
                <option value="">{tc('controls.notSet')}</option>
                {YONIS.map(y => <option key={y} value={y}>{tc(`names.yoni.${y}`)}</option>)}
              </select>
            </label>
          )}
          {activityId === 'puttalaDaha' && (
            <label className={css.field}>
              <span className={css.label}>{tc('controls.news')}</span>
              <select className="input" value={news} onChange={e => setNews(e.target.value as DeathNews)}>
                {DEATH_NEWS.map(n => <option key={n} value={n}>{tc(`names.deathNews.${n}`)}</option>)}
              </select>
            </label>
          )}
          {marriageEvent && EVENTS_NEED_WEDDING.includes(marriageEvent) && (
            <label className={css.field}>
              <span className={css.label}>{tc('controls.wedding')}</span>
              <input type="date" className="input" value={wedding} onChange={e => setWedding(e.target.value)} />
            </label>
          )}
          {marriageEvent === 'marriage' && (
            <label className={css.checkLabel}>
              <input type="checkbox" checked={eldestBoth} onChange={e => setEldestBoth(e.target.checked)} />
              {tc('controls.eldestBoth')}
            </label>
          )}
          {timing === 'nights' && (
            <label className={css.field}>
              <span className={css.label}>{tc('controls.menses')}</span>
              <input type="date" className="input" value={sk.menses} onChange={e => setSk(v => ({ ...v, menses: e.target.value }))} />
            </label>
          )}
          {timing === 'pregnancyMonth' && (
            <>
              <label className={css.field}>
                <span className={css.label}>{tc('controls.conception')}</span>
                <input type="date" className="input" value={sk.conception} onChange={e => setSk(v => ({ ...v, conception: e.target.value }))} />
              </label>
              <label className={css.field}>
                <span className={css.label}>{tc('controls.conceptionLagna')}</span>
                <select className="input" value={sk.conceptionLagna ?? ''}
                  onChange={e => setSk(v => ({ ...v, conceptionLagna: e.target.value ? Number(e.target.value) : null }))}>
                  <option value="">{tc('controls.notSet')}</option>
                  {x.lists.sign.map((name, i) => <option key={name} value={i + 1}>{name}</option>)}
                </select>
              </label>
            </>
          )}
          {timing === 'monthsBySex' && (
            <label className={css.field}>
              <span className={css.label}>{tc('controls.sex')}</span>
              <select className="input" value={sk.sex ?? ''}
                onChange={e => setSk(v => ({ ...v, sex: (e.target.value || null) as M1SamskaraParams['sex'] }))}>
                <option value="">{tc('controls.sexAny')}</option>
                <option value="male">{tc('controls.sexMale')}</option>
                <option value="female">{tc('controls.sexFemale')}</option>
              </select>
            </label>
          )}
          {withVarna && (
            <>
              <label className={css.field}>
                <span className={css.label}>{tc('controls.varna')}</span>
                <select className="input" value={sk.varna ?? ''}
                  onChange={e => setSk(v => ({ ...v, varna: (e.target.value || null) as Varna | null }))}>
                  <option value="">{tc('controls.notSet')}</option>
                  {VARNAS.map(v => <option key={v} value={v}>{tc(`names.varna.${v}`)}</option>)}
                </select>
              </label>
              <label className={css.field}>
                <span className={css.label}>{tc('controls.shakha')}</span>
                <select className="input" value={sk.shakha ?? ''}
                  onChange={e => setSk(v => ({ ...v, shakha: (e.target.value || null) as Shakha | null }))}>
                  <option value="">{tc('controls.notSet')}</option>
                  {SHAKHAS.map(v => <option key={v} value={v}>{tc(`names.shakha.${v}`)}</option>)}
                </select>
              </label>
            </>
          )}
          {(samskaraId === 'chudakarana' || samskaraId === 'upanayana') && (
            <label className={css.checkLabel}>
              <input type="checkbox" checked={sk.eldest} onChange={e => setSk(v => ({ ...v, eldest: e.target.checked }))} />
              {tc('controls.eldest')}
            </label>
          )}
          {samskaraId === 'chudakarana' && (
            <label className={css.checkLabel}>
              <input type="checkbox" checked={sk.pregnant} onChange={e => setSk(v => ({ ...v, pregnant: e.target.checked }))} />
              {tc('controls.pregnant')}
            </label>
          )}
        </div>
        {(marriageEvent || activityId === 'servant') && (
          <M1Couple chart={mode === 'auto' ? chart : null} couple={couple} roles={marriageEvent ? 'couple' : 'service'}
            onCouple={c => setCoupleEdit({ key: chartKey, couple: c })} vargas={vargas} onVargas={setVargas} />
        )}
        {samskaraId && !['nights', 'pregnancyMonth'].includes(timing ?? '') && (
          <span className={css.hint}>{tc(chartParams ? 'controls.samskaraHint' : 'controls.samskaraNoChart')}</span>
        )}

        <fieldset className={css.purposes}>
          <legend className={css.label}>{tc('controls.regions')}</legend>
          <div className={css.chips}>
            {M1_REGIONS.map(r => (
              <button key={r} type="button" aria-pressed={regions.includes(r)}
                className={cn(css.purpose, regions.includes(r) && css.purposeOn)} onClick={() => toggleRegion(r)}>
                {tc(`names.region.${r}`)}
              </button>
            ))}
            {regionsManual && (
              <button type="button" className={cn('btn btn-sm btn-ghost', css.regionReset)} onClick={() => setRegionEdit(null)}>
                {tc('controls.regionsReset')}
              </button>
            )}
          </div>
          <span className={css.hint}>{tc('controls.regionsHint')}</span>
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
        <div ref={resultsRef} className={cn(css.results, css.anchor, query.isFetching && css.refreshing)} aria-busy={query.isFetching}>
          <M1Verdict data={query.data} tz={location.tz} place={location.name} />
          <M1Checklist data={query.data} tz={location.tz} natalMoonSign={chartParams ? Math.floor(chartParams.natalMoon / 30) + 1 : null} />
          {query.data.matching && <M1Matching data={query.data.matching} />}
          <M1DayMap data={query.data} tz={location.tz} />
        </div>
      )}

      <M1Calendar
        params={{ lat: location.lat, lng: location.lng, tz: location.tz, natalNak: moon ? moon.nakshatraIndex : null, nature, purposes, regions, chart: chartParams, samskara, marriage, activity }}
        initialMonth={moment.date.slice(0, 7)}
        selectedDate={moment.date}
        onPick={(date, time) => {
          setMoment({ date, time })
          resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
        }}
      />

      {canStudy && showEssentials && (
        <div ref={essentialsRef} className={css.anchor}>
          <M1Essentials data={query.data} natalNak={moon ? moon.nakshatraIndex : null} />
        </div>
      )}
    </div>
  )
}
