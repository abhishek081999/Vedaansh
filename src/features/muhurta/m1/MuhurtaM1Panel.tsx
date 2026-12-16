'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/muhurta/m1/MuhurtaM1Panel.tsx
//  Muhurta M1 — pick a topic and activity, find best windows on
//  the month calendar, then check that moment (verdict, limb
//  cards, day map). Essentials stays the study reference.
// ─────────────────────────────────────────────────────────────

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { formatInTimeZone } from 'date-fns-tz'
import { useSession } from 'next-auth/react'
import {
  Sparkles, Flower2, Heart, Flame, GraduationCap, Briefcase, Home, Compass, Crown, Layers,
} from 'lucide-react'
import { useChart } from '@/components/providers/ChartProvider'
import { Link } from '@/i18n/navigation'
import { DELHI_DEFAULT, LocationPicker, getSavedLocation, type LocationValue } from '@/components/ui/LocationPicker'
import { PanelLoader } from '@/components/ui/primitives/PanelLoader'
import { PlanGate } from '@/components/ui/patterns/PlanGate'
import { planMeetsUiGate } from '@/lib/ui/planGate'
import { ApiError } from '@/lib/query/api'
import { M1_PURPOSES, WORK_NATURES, type M1Purpose, type WorkNature } from '@/lib/engine/muhurtaM1/tables'
import { M1_REGIONS, regionsAt, type M1Region } from '@/lib/engine/muhurtaM1/regions'
import { SAMSKARAS, SAMSKARA_SPECS, SHAKHAS, VARNAS, type SamskaraId, type Shakha, type Varna } from '@/lib/engine/muhurtaM1/samskaraTables'
import { MuhurtaForYou } from '@/features/muhurta/MuhurtaForYou'
import { MARRIAGE_EVENTS, EVENTS_NEED_WEDDING, type MarriageEventId } from '@/lib/engine/muhurtaM1/marriageTables'
import { YONIS, type Yoni } from '@/lib/engine/muhurtaM1/matching'
import { ACTIVITIES, ACTIVITY_GROUPS, ACTIVITY_GROUP_OF, ACTIVITY_SPECS, DEATH_NEWS, type ActivityId, type DeathNews } from '@/lib/engine/muhurtaM1/activityTables'
import { CARDINALS, type Cardinal } from '@/lib/engine/muhurtaM1/houseTables'
import { DIKS, type Dik } from '@/lib/engine/muhurtaM1/journeyTables'
import { assessPinda } from '@/lib/engine/muhurtaM1/pinda'
import { useMuhurtaM1, type M1ActivityParams, type M1ChartParams, type M1MarriageParams, type M1SamskaraParams } from './queries'
import { bavDigits } from './chartParams'
import { M1Couple, coupleFromChart, type Couple, type CoupleVargas } from './M1Couple'
import { M1Matching } from './M1Matching'
import { M1Calendar } from './M1Calendar'
import { M1Today } from './M1Today'
import type { M1TodayWork } from '@/lib/engine/muhurtaM1/days'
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

type EventId = SamskaraId | MarriageEventId | ActivityId
type TopicId = 'general' | 'samskaras' | 'marriage' | (typeof ACTIVITY_GROUPS)[number]

const TOPICS: readonly TopicId[] = ['general', 'samskaras', 'marriage', ...ACTIVITY_GROUPS]

const TOPIC_ICON: Record<TopicId, typeof Sparkles> = {
  general: Sparkles,
  samskaras: Flower2,
  marriage: Heart,
  cremation: Flame,
  education: GraduationCap,
  occupation: Briefcase,
  house: Home,
  journey: Compass,
  royal: Crown,
  misc: Layers,
}

function topicOf(id: EventId | null): TopicId {
  if (!id) return 'general'
  if ((SAMSKARAS as readonly string[]).includes(id)) return 'samskaras'
  if ((MARRIAGE_EVENTS as readonly string[]).includes(id)) return 'marriage'
  if ((ACTIVITIES as readonly string[]).includes(id)) return ACTIVITY_GROUP_OF(id as ActivityId)
  return 'general'
}

const noSubscribe = () => () => {}

function nowIn(tz: string) {
  const d = new Date()
  return { date: formatInTimeZone(d, tz, 'yyyy-MM-dd'), time: formatInTimeZone(d, tz, 'HH:mm') }
}

export function MuhurtaM1Panel() {
  const x = useM1Text()
  const tc = x.t
  const { chart } = useChart()
  // Free (and signed out): Muhurta for today — the day card and the moment check on today's
  // date. Other dates and the month calendar are Gold (the APIs refuse them for Free).
  const userPlan = useSession().data?.user?.plan ?? 'free'
  const gold = planMeetsUiGate(userPlan, 'gold')
  // Muhurta Essentials is open to every user for now, while its content is being added.
  // To limit it again like Prashna Essentials: canSeeStudyTools(useSession().data?.user?.role).
  const canStudy = true
  // The saved place lives in localStorage: render the default first so server and browser HTML match.
  const hydrated = useSyncExternalStore(noSubscribe, () => true, () => false)
  const savedLocation = useMemo(() => (hydrated ? getSavedLocation() : DELHI_DEFAULT), [hydrated])
  const [locationEdit, setLocation] = useState<LocationValue | null>(null)
  const location = locationEdit ?? savedLocation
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
    natalLagna: chart.lagnas.ascRashi,
    dashaLord: (() => {
      const at = new Date(`${moment.date}T${moment.time}:00`)
      const maha = chart.dashas?.vimshottari ?? []
      const hit = maha.find(n => n.level === 1 && new Date(n.start) <= at && at < new Date(n.end))
        ?? maha.find(n => n.isCurrent && n.level === 1)
        ?? maha.find(n => n.isCurrent)
      return hit?.lord ?? null
    })(),
    bav: bavDigits(chart),
    birthAt: Math.round((chart.meta.julianDay - 2440587.5) * 86_400_000),
  } : null
  const [topic, setTopic] = useState<TopicId>('general')
  const [eventId, setEventId] = useState<EventId | null>(null)
  const activityId = eventId && (ACTIVITIES as readonly string[]).includes(eventId) ? eventId as ActivityId : null

  const setTopicTab = (next: TopicId) => {
    setTopic(next)
    if (next === 'general') setEventId(null)
    else if (eventId && topicOf(eventId) !== next) setEventId(null)
  }
  const pickEvent = (id: EventId) => setEventId(cur => (cur === id ? null : id))

  const topicEvents = useMemo(() => {
    if (topic === 'samskaras') return SAMSKARA_GROUPS
    if (topic === 'marriage') return [{ id: 'marriage' as const, list: [...MARRIAGE_EVENTS] }]
    if (topic !== 'general') {
      return [{ id: topic, list: ACTIVITIES.filter(id => ACTIVITY_GROUP_OF(id) === topic) }]
    }
    return [] as { id: string; list: readonly EventId[] }[]
  }, [topic])
  const [news, setNews] = useState<DeathNews>('year')
  const [animal, setAnimal] = useState<Yoni | null>(null)
  const [direction, setDirection] = useState<Dik | null>(null)
  const [door, setDoor] = useState<Cardinal | null>(null)
  const [pindaLen, setPindaLen] = useState('')
  const [pindaWid, setPindaWid] = useState('')
  const [houseVarna, setHouseVarna] = useState<M1ActivityParams['houseVarna']>(null)
  const [villageSector, setVillageSector] = useState<string | null>(null)
  const actSpec = activityId ? ACTIVITY_SPECS[activityId] : null
  const pinda = (() => {
    const L = Number(pindaLen), W = Number(pindaWid)
    return actSpec && ACTIVITY_GROUP_OF(activityId!) === 'house' && L > 0 && W > 0 ? assessPinda(L, W) : null
  })()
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
  const pindaL = Number(pindaLen), pindaW = Number(pindaWid)
  const activity: M1ActivityParams | null = activityId ? {
    id: activityId,
    news: activityId === 'puttalaDaha' ? news : null,
    masterMoon: activityId === 'servant' ? couple.bride?.moonLon ?? null : null,
    servantMoon: activityId === 'servant' ? couple.groom?.moonLon ?? null : null,
    animal: activityId === 'pets' ? animal : null,
    direction: actSpec?.needsDirection ? direction : null,
    door: actSpec?.needsDoor ? door : null,
    pindaLength: activityId && ACTIVITY_GROUP_OF(activityId) === 'house' && pindaL > 0 ? pindaL : null,
    pindaWidth: activityId && ACTIVITY_GROUP_OF(activityId) === 'house' && pindaW > 0 ? pindaW : null,
    houseVarna: actSpec?.constructionYogas ? houseVarna : null,
    villageSector: actSpec?.ownerHouse ? villageSector : null,
  } : null
  const [sk, setSk] = useState(NO_SAMSKARA)
  const samskara: M1SamskaraParams | null = samskaraId ? { id: samskaraId, ...sk } : null
  const timing = samskaraId ? SAMSKARA_SPECS[samskaraId].timing?.kind : undefined
  const withVarna = samskaraId === 'upanayana' || samskaraId === 'vedarambha'
  const today = hydrated ? nowIn(location.tz).date : null
  // Free gets today; a day either side too (as the server allows), so a work whose best
  // part runs past midnight still opens its verdict.
  const freeDayOk = today != null
    && Math.abs(Date.parse(`${moment.date}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) <= 86_400_000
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
  }, gold || freeDayOk)

  const [editRegions, setEditRegions] = useState(false)
  const pickMoment = (date: string, time: string) => {
    setMoment({ date, time })
    // Defer scroll until after the moment query paints.
    requestAnimationFrame(() => resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
  }

  // The day card follows the browser's today until the user steps to another day.
  const [dayPick, setDayPick] = useState<string | null>(null)
  const pickWork = (w: M1TodayWork) => {
    setTopic(topicOf(w.id as EventId))
    setEventId(w.id as EventId)
    pickMoment(w.date, w.time)
  }

  const togglePurpose = (p: M1Purpose) =>
    setPurposes(list => (list.includes(p) ? list.filter(x => x !== p) : [...list, p]))

  const error = query.error
    ? query.error instanceof ApiError && query.error.status === 403 ? tc('errors.gold') : tc('errors.failed')
    : null

  return (
    <div className={css.panel}>
      <header className={css.hero}>
        <div className={css.heroWash} aria-hidden />
        <h1 className={css.title}>{tc('title')}</h1>
        <p className={css.subtitle}>{tc('subtitle')}</p>
      </header>

      <M1Today
        params={{ lat: location.lat, lng: location.lng, tz: location.tz, natalNak: moon ? moon.nakshatraIndex : null, regions, chart: chartParams }}
        date={dayPick ?? today}
        today={today}
        place={location.name}
        onDate={setDayPick}
        onPickWork={pickWork}
        canBrowse={gold}
      />

      <ol className={css.howTo} aria-label={tc('flow.howTitle')}>
        {(tc.raw('flow.how') as string[]).map((line, i) => (
          <li key={line} className={css.howStep}><span className={css.stepNo}>{i + 1}</span>{line}</li>
        ))}
      </ol>

      <section className={css.controls} aria-labelledby="m1-step1">
        <h2 id="m1-step1" className={css.stepTitle}><span className={css.stepNo}>1</span>{tc('flow.step1')}</h2>
        <div className={css.topicBlock}>
          <div role="tablist" aria-label={tc('controls.topicsAria')} className={css.topicTabs}>
            {TOPICS.map(id => {
              const Icon = TOPIC_ICON[id]
              return (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={topic === id}
                  className={cn(css.topicTab, topic === id && css.topicTabOn)}
                  onClick={() => setTopicTab(id)}
                >
                  <Icon className={css.topicIcon} aria-hidden size={14} strokeWidth={2.25} />
                  {tc(`controls.topics.${id}`)}
                </button>
              )
            })}
          </div>
          {topic === 'general' ? (
            <p className={css.hint}>{tc('controls.topicGeneralHint')}</p>
          ) : (
            <div className={css.topicBody}>
              <p className={css.label}>{tc('controls.pickActivity')}</p>
              {topicEvents.map(g => (
                <div key={g.id} className={css.eventGroup}>
                  {topic === 'samskaras' && (
                    <div className={css.eventGroupLabel}>{tc(`controls.samskaraGroups.${g.id}`)}</div>
                  )}
                  <div className={css.chips}>
                    {g.list.map(id => {
                      const label = topic === 'samskaras'
                        ? tc(`names.samskara.${id}`)
                        : topic === 'marriage'
                          ? tc(`names.marriageEvent.${id}`)
                          : tc(`names.activity.${id}`)
                      return (
                        <button
                          key={id}
                          type="button"
                          aria-pressed={eventId === id}
                          className={cn(css.purpose, eventId === id && css.purposeOn)}
                          onClick={() => pickEvent(id)}
                        >
                          {label}
                        </button>
                      )
                    })}
                  </div>
                </div>
              ))}
              {!eventId && <p className={css.hint}>{tc('controls.pickActivityHint')}</p>}
            </div>
          )}
        </div>

        <div className={css.controlRow}>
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
          {actSpec?.needsDirection && (
            <label className={css.field}>
              <span className={css.label}>{tc('controls.direction')}</span>
              <select className="input" value={direction ?? ''} onChange={e => setDirection((e.target.value || null) as Dik | null)}>
                <option value="">{tc('controls.notSet')}</option>
                {DIKS.map(d => <option key={d} value={d}>{tc(`names.dik.${d}`)}</option>)}
              </select>
            </label>
          )}
          {actSpec?.needsDoor && (
            <label className={css.field}>
              <span className={css.label}>{tc('controls.door')}</span>
              <select className="input" value={door ?? ''} onChange={e => setDoor((e.target.value || null) as Cardinal | null)}>
                <option value="">{tc('controls.notSet')}</option>
                {CARDINALS.map(d => <option key={d} value={d}>{tc(`names.cardinal.${d}`)}</option>)}
              </select>
            </label>
          )}
          {activityId && ACTIVITY_GROUP_OF(activityId) === 'house' && (
            <>
              <label className={css.field}>
                <span className={css.label}>{tc('controls.pindaLength')}</span>
                <input type="number" min={0} step="any" className="input" value={pindaLen}
                  onChange={e => setPindaLen(e.target.value)} placeholder="45" />
              </label>
              <label className={css.field}>
                <span className={css.label}>{tc('controls.pindaWidth')}</span>
                <input type="number" min={0} step="any" className="input" value={pindaWid}
                  onChange={e => setPindaWid(e.target.value)} placeholder="30" />
              </label>
            </>
          )}
          {actSpec?.constructionYogas && (
            <label className={css.field}>
              <span className={css.label}>{tc('controls.houseVarna')}</span>
              <select className="input" value={houseVarna ?? ''}
                onChange={e => setHouseVarna((e.target.value || null) as M1ActivityParams['houseVarna'])}>
                <option value="">{tc('controls.notSet')}</option>
                {(['brahmin', 'kshatriya', 'vaishya', 'shudra', 'outcaste'] as const).map(v => (
                  <option key={v} value={v}>{tc(`names.houseVarna.${v}`)}</option>
                ))}
              </select>
            </label>
          )}
          {actSpec?.ownerHouse && (
            <label className={css.field}>
              <span className={css.label}>{tc('controls.villageSector')}</span>
              <select className="input" value={villageSector ?? ''}
                onChange={e => setVillageSector(e.target.value || null)}>
                <option value="">{tc('controls.notSet')}</option>
                {['center', 'east', 'se', 'south', 'sw', 'west', 'nw', 'north', 'ne'].map(s => (
                  <option key={s} value={s}>{tc(`names.villageSector.${s}`)}</option>
                ))}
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
        {pinda && (
          <p className={css.hint} role="status">
            {tc('controls.pindaResult', {
              pinda: pinda.pinda,
              aaya: tc(`names.aaya.${pinda.aaya}`),
              nak: x.nakshatra(pinda.houseNak),
              vyaya: pinda.vyaya,
              dravya: pinda.dravya,
              rina: pinda.rina,
              age: pinda.age,
              verdict: tc(pinda.majorityBenefic ? 'controls.pindaGood' : 'controls.pindaBad'),
            })}
          </p>
        )}
        {samskaraId && !['nights', 'pregnancyMonth'].includes(timing ?? '') && (
          <span className={css.hint}>{tc(chartParams ? 'controls.samskaraHint' : 'controls.samskaraNoChart')}</span>
        )}


        <details className={css.advanced} open={topic === 'general' || nature != null || purposes.length > 0}>
          <summary className={css.label}>{tc('flow.advanced')}</summary>
          <span className={css.hint}>{tc('flow.advancedHint')}</span>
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
        </details>
      </section>

      <section className={css.controls} aria-labelledby="m1-step2">
        <h2 id="m1-step2" className={css.stepTitle}><span className={css.stepNo}>2</span>{tc('flow.step2')}</h2>
        <MuhurtaForYou chart={chart} mode={mode} onModeChange={setMode} onChartChange={() => setMode('auto')} variant="m1" />
        <div className={css.location}>
          <LocationPicker value={location} onChange={setLocation} />
        </div>
        <div className={css.regionLine}>
          <span>{tc('flow.regions', { list: regions.length ? regions.map(r => tc(`names.region.${r}`)).join(', ') : tc('flow.regionsNone') })}</span>
          <button type="button" className="btn btn-sm btn-ghost" aria-expanded={editRegions} onClick={() => setEditRegions(v => !v)}>
            {tc(editRegions ? 'flow.regionsDone' : 'flow.regionsEdit')}
          </button>
        </div>
        {editRegions && (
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

        )}
      </section>

      <h2 className={css.stepTitle}><span className={css.stepNo}>3</span>{tc('flow.step3')}</h2>
      {error && <div className={css.error} role="alert">{error}</div>}

      {!gold && (
        <PlanGate userPlan={userPlan} required="gold" featureName={tc('locked.feature')}>
          <div className={css.lockedTeaser}>
            <p className={css.hint}>{tc('locked.lead')}</p>
            <ul className={css.lockedList}>
              {(tc.raw('locked.points') as string[]).map(line => <li key={line}>{line}</li>)}
            </ul>
          </div>
        </PlanGate>
      )}

      {gold && (
      <M1Calendar
        params={{ lat: location.lat, lng: location.lng, tz: location.tz, natalNak: moon ? moon.nakshatraIndex : null, nature, purposes, regions, chart: chartParams, samskara, marriage, activity }}
        initialMonth={moment.date.slice(0, 7)}
        selectedDate={moment.date}
        selectedTime={moment.time}
        hasWork={!!eventId}
        workLabel={eventId
          ? (samskaraId ? tc(`names.samskara.${samskaraId}`)
            : marriageEvent ? tc(`names.marriageEvent.${marriageEvent}`)
              : activityId ? tc(`names.activity.${activityId}`) : '')
          : null}
        onPick={pickMoment}
      />
      )}

      <section className={css.controls} aria-labelledby="m1-check">
        <h2 id="m1-check" className={css.blockTitle}>{tc('flow.checkTitle')}</h2>
        <span className={css.hint}>{tc('flow.checkHint')}</span>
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
        </div>

        {!gold && today && !freeDayOk && (
          <p className={css.hint} role="status">
            <Link href="/pricing" data-upgrade-source="muhurta_date">{tc('locked.otherDate')}</Link>
          </p>
        )}
      </section>

      {(gold || freeDayOk) && !query.data && query.isPending && <PanelLoader minHeight={240} />}

      {query.data && (gold || freeDayOk) && (
        <div ref={resultsRef} className={cn(css.results, css.anchor, query.isFetching && css.refreshing)} aria-busy={query.isFetching}>
          <M1Verdict data={query.data} tz={location.tz} place={location.name} onPick={pickMoment} />
          <M1Checklist data={query.data} tz={location.tz} natalMoonSign={chartParams ? Math.floor(chartParams.natalMoon / 30) + 1 : null} />
          {query.data.matching && <M1Matching data={query.data.matching} />}
          <M1DayMap data={query.data} tz={location.tz} />
        </div>
      )}

      {canStudy && (
        <div className={css.controlsFoot}>
          <button type="button" aria-expanded={showEssentials} onClick={() => setShowEssentials(v => !v)}
            className={cn('btn btn-sm btn-ghost', css.essBtn, showEssentials && css.essBtnOn)}>
            {tc('essentials.button')}
          </button>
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
