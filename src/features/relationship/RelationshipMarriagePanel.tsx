'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/relationship/RelationshipMarriagePanel.tsx
//  Individual chart — quality of married life
// ─────────────────────────────────────────────────────────────

import React, { useEffect, useId, useMemo, useState, useTransition } from 'react'
import { useTranslations } from 'next-intl'
import { termHi } from '@/i18n/jyotish'
import { useLang } from '@/i18n/useLang'
import type { ChartOutput, Rashi, UserPlan } from '@/types/astrology'
import { RASHI_SHORT } from '@/types/astrology'
import { ChakraSelector } from '@/features/chakra/ChakraSelector'
import { VARGA_UI_LIST } from '@/lib/engine/vargas'
import { PlanGate } from '@/components/ui/patterns/PlanGate'
import { planMeetsUiGate } from '@/lib/ui/planGate'
import type { RelationshipReading } from '@/lib/readings/relationship'
import { useReading } from '@/hooks/useReading'
import { ClassicalMarriageSections, CaseBriefCard, DivorceEnergySections, IntimateLifeSections, JayaSections, KarmicDebtSections, MarriageClassSections, MarriageGocharSections, MarriageHousesSections, MarriageKarmaSections, MarriageMarsSections, MarriageVivahSections, NoteCards, PartnerNatureSections, ScoreMeter, SectionLabel, SeventhLordSections, VargaBondSections, VenusJupiterSections, VenusMarriageSections, YogaChecklist } from '@/features/relationship/marriedLifeUi'
import { JaiminiMarriageSection } from '@/features/jaimini/JaiminiMarriageSection'
import { AxisMedallions, DIMENSION_ICONS } from '@/features/relationship/bondArt'
import { VedaanshLoader } from '@/components/ui/primitives/VedaanshLoader'
import {
  MarriageHero,
  MarriageLockedCard,
  MarriageOverviewDetails,
  MarriageTabs,
  TabHint,
  type MarriageView,
} from '@/features/relationship/relationshipMarriageUi'
import s from '@/features/relationship/relationshipMarriage.module.css'

/** A reading block. Several sections are stacked inside one tab. */
type Section = 'overview' | 'axis' | 'bonds' | 'classical' | 'jaimini' | 'jaya' | 'class' | 'bond' | 'method' | 'partner' | 'split' | 'houses' | 'lord' | 'planets' | 'mars' | 'intimate' | 'timing' | 'remedies' | 'varga'

type View = MarriageView

interface Props {
  chart: ChartOutput
  userPlan?: UserPlan
  /** Inside Kundali Milan: the reading only, without a second set of charts. */
  embedded?: boolean
}

function planRank(plan: UserPlan): number {
  return plan === 'platinum' ? 2 : plan === 'gold' ? 1 : 0
}

function tierRank(tier: 'free' | 'gold' | 'platinum'): number {
  return tier === 'platinum' ? 2 : tier === 'gold' ? 1 : 0
}

function MarriageCharts({ chart, userPlan, showDivisionals }: { chart: ChartOutput; userPlan: UserPlan; showDivisionals: boolean }) {
  const t = useTranslations('relationshipMarriage.charts')
  const { hi } = useLang()
  const divisionals = VARGA_UI_LIST.filter(v => v.name !== 'D1')
  const [vargaName, setVargaName] = useState('D9')
  const moonNakIndex = chart.grahas.find(g => g.id === 'Mo')?.nakshatraIndex ?? 0
  const d1Asc = chart.lagnas.ascRashi as Rashi
  const selected = divisionals.find(v => v.name === vargaName) ?? divisionals.find(v => v.name === 'D9') ?? divisionals[0]
  const selectedGrahas = selected ? chart.vargas?.[selected.name] ?? [] : []
  const selectedAsc = (selected ? chart.vargaLagnas?.[selected.name] : undefined) ?? d1Asc
  const card: React.CSSProperties = {
    border: '1px solid var(--border)',
    borderRadius: 'var(--r-md)',
    background: 'var(--surface-1)',
    padding: '0.65rem',
    minWidth: 0,
    overflow: 'hidden',
  }
  const labelRow: React.CSSProperties = {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '0.5rem',
    marginBottom: '0.45rem',
  }
  const core = divisionals.filter(v => v.tier === 'free')
  const extended = divisionals.filter(v => v.tier !== 'free')
  const option = (v: (typeof divisionals)[number]) => {
    const unlocked = planRank(userPlan) >= tierRank(v.tier)
    const ready = v.name in (chart.vargas ?? {})
    const suffix = !unlocked ? t('platinumSuffix') : !ready ? t('recalculateSuffix') : ''
    return (
      <option key={v.name} value={v.name} disabled={!unlocked || !ready}>
        {v.name} · {v.full}{suffix}
      </option>
    )
  }
  const lagnaSign = (rashi: Rashi) => {
    const en = RASHI_SHORT[rashi]
    const sign = hi ? termHi(en) : en
    return t('lagna', { sign })
  }
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 340px), 1fr))', gap: '0.75rem' }}>
      <article style={card}>
        <div style={labelRow}>
          <span className="label-caps" style={{ fontSize: 'var(--text-3xs)' }}>{t('d1Label')}</span>
          <span style={{ fontSize: 'var(--text-2xs)', fontWeight: 600, color: 'var(--text-gold)' }}>{lagnaSign(d1Asc)}</span>
        </div>
        <ChakraSelector
          ascRashi={d1Asc}
          grahas={chart.vargas?.D1 ?? chart.grahas}
          vargaName="D1"
          moonNakIndex={moonNakIndex}
          arudhas={chart.arudhas}
          tithiNumber={chart.panchang.tithi.number}
          varaNumber={chart.panchang.vara.number}
          lagnas={chart.lagnas}
          defaultStyle="north"
          size={280}
          showCharaDrishtiControls
          highlightHouses={[7]}
        />
      </article>
      {showDivisionals ? (
      <article style={card}>
        <div style={labelRow}>
          <select
            aria-label={t('divisionalAria')}
            value={selected?.name ?? 'D9'}
            onChange={e => setVargaName(e.target.value)}
            style={{
              flex: 1,
              minWidth: 0,
              padding: '0.28rem 0.4rem',
              background: 'var(--surface-2)',
              color: 'var(--text-primary)',
              border: '1px solid var(--border)',
              borderRadius: '4px',
              fontSize: 'var(--text-xs)',
              fontFamily: 'inherit',
            }}
          >
            <optgroup label={t('coreGroup')}>{core.map(option)}</optgroup>
            <optgroup label={t('extendedGroup')}>{extended.map(option)}</optgroup>
          </select>
          <span style={{ fontSize: 'var(--text-2xs)', fontWeight: 600, color: 'var(--text-gold)', flexShrink: 0 }}>
            {selectedGrahas.length ? lagnaSign(selectedAsc) : t('notOnChart')}
          </span>
        </div>
        {selected && selectedGrahas.length ? (
          <ChakraSelector
            ascRashi={selectedAsc}
            grahas={selectedGrahas}
            vargaName={selected.name}
            lagnas={chart.lagnas}
            moonNakIndex={moonNakIndex}
            defaultStyle="north"
            size={280}
            showCharaDrishtiControls
            highlightHouses={[7]}
          />
        ) : (
          <p style={{ margin: 0, fontSize: 'var(--text-sm)', color: 'var(--text-muted)' }}>{t('recalculateHint')}</p>
        )}
      </article>
      ) : null}
    </div>
  )
}

function MarriageReadingLoader() {
  const t = useTranslations('relationshipMarriage.page')
  return (
    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: 280, padding: '3rem 1rem' }}>
      <VedaanshLoader size={44} message={t('loader')} />
    </div>
  )
}

function RelationshipMarriageReading({ chart, userPlan = 'free', embedded = false }: Props) {
  const tTabs = useTranslations('relationshipMarriage.tabs')
  const tSections = useTranslations('relationshipMarriage.sections')
  const tPage = useTranslations('relationshipMarriage.page')
  const { lang } = useLang()
  const views = useMemo(
    (): { id: View; label: string; hint: string; sections: Section[] }[] => [
      { id: 'overview', label: tTabs('overview'), hint: tTabs('overviewHint'), sections: ['overview'] },
      { id: 'seventh', label: tTabs('seventh'), hint: tTabs('seventhHint'), sections: ['axis', 'jaya', 'lord'] },
      { id: 'planets', label: tTabs('planets'), hint: tTabs('planetsHint'), sections: ['bond', 'bonds', 'mars', 'planets'] },
      { id: 'partner', label: tTabs('partner'), hint: tTabs('partnerHint'), sections: ['partner', 'intimate'] },
      { id: 'bond', label: tTabs('bond'), hint: tTabs('bondHint'), sections: ['class', 'method', 'split'] },
      { id: 'varga', label: tTabs('varga'), hint: tTabs('vargaHint'), sections: ['varga'] },
      { id: 'classical', label: tTabs('classical'), hint: tTabs('classicalHint'), sections: ['jaimini', 'classical'] },
      { id: 'timing', label: tTabs('timing'), hint: tTabs('timingHint'), sections: ['houses', 'timing', 'remedies'] },
    ],
    [tTabs],
  )
  // Built on the server: Free gets the hero + score teaser, Gold+ every section (plan read from MongoDB).
  const { data: reading, error, loading } = useReading<RelationshipReading>('relationship', chart)
  const full = reading ? reading.full : planMeetsUiGate(userPlan, 'gold')
  const r = reading?.full ? reading : null
  const hero = reading?.married ?? null
  const data = r?.married ?? null
  const axis = r?.axis ?? null
  const intimate = r?.intimate ?? null
  const jaya = r?.jaya ?? null
  const marriageClass = r?.marriageClass ?? null
  const marriageHouses = r?.marriageHouses ?? null
  const seventhLord = r?.seventhLord ?? null
  const karmicDebt = r?.karmicDebt ?? null
  const venusJupiter = r?.venusJupiter ?? null
  const marriageVivah = r?.marriageVivah ?? null
  const marriageMars = r?.marriageMars ?? null
  const marriageGochar = r?.marriageGochar ?? null
  const partnerNature = r?.partnerNature ?? null
  const divorceEnergy = r?.divorceEnergy ?? null
  const classical = r?.classical ?? null
  const marriageKarma = r?.marriageKarma ?? null
  const venusMarriage = r?.venusMarriage ?? null
  const caseBrief = r?.caseBrief ?? null
  const vargaBond = r?.vargaBond ?? null
  const yogaNotes = useMemo(() => {
    if (!full) return []
    const fromClassical = classical
      ? [...classical.spouse, ...classical.timing, ...classical.happiness, ...classical.remarriage]
      : []
    const fromJaya = jaya
      ? [...jaya.lord, ...jaya.occupants, ...jaya.dynamics, ...jaya.multiplicity, ...jaya.timing, ...jaya.strain]
      : []
    return [...fromClassical, ...fromJaya]
  }, [full, classical, jaya])
  const [view, setView] = useState<View>('overview')
  const [clientSafe, setClientSafe] = useState(true)
  const [yogaFilter, setYogaFilter] = useState('')
  const panelId = useId()
  const activeView = views.find(v => v.id === view) ?? views[0]
  const has = (section: Section) => activeView.sections.includes(section)

  if (loading && !reading) return <MarriageReadingLoader />
  if (error && !reading) {
    return (
      <div role="alert" style={{ padding: '1.25rem', color: 'var(--text-muted)', fontSize: 'var(--text-ui)' }}>{error}</div>
    )
  }
  if (!hero) {
    return (
      <div style={{ padding: '1.25rem', color: 'var(--text-muted)', fontSize: 'var(--text-ui)' }}>{tPage('noAscendant')}</div>
    )
  }

  return (
    <div className={s.root}>
      <MarriageHero data={hero} chart={chart} embedded={embedded} />

      {embedded ? null : <MarriageCharts chart={chart} userPlan={userPlan} showDivisionals={full} />}

      {!data && (
        <>
          <div className={s.grid}>
            {hero.dimensions.map(d => (
              <ScoreMeter key={d.id} icon={DIMENSION_ICONS[d.id]} label={d.label} planet={d.planet} score={d.score} summary={d.summary} />
            ))}
          </div>
          <PlanGate userPlan="free" required="gold" featureName={tPage('featureName')}>
            <MarriageLockedCard />
          </PlanGate>
        </>
      )}

      {data && <>
      {caseBrief ? <CaseBriefCard brief={caseBrief} clientSafe={clientSafe} /> : null}
      <MarriageTabs
        views={views}
        view={view}
        onView={setView}
        clientSafe={clientSafe}
        onClientSafe={setClientSafe}
        panelId={panelId}
      />

      <div
        key={view}
        className={s.content}
        role="tabpanel"
        id={`${panelId}-panel`}
        aria-labelledby={`${panelId}-tab-${view}`}
      >
      <TabHint>{activeView.hint}</TabHint>

      {has('overview') && (
        <>
          <div className={s.grid}>
            {data.dimensions.map(d => (
              <ScoreMeter key={d.id} icon={DIMENSION_ICONS[d.id]} label={d.label} planet={d.planet} score={d.score} summary={d.summary} />
            ))}
          </div>
          <MarriageOverviewDetails data={data} gender={chart.meta.gender} />
        </>
      )}

      {has('axis') && axis && (
        <>
          <SectionLabel>{tSections('axis')}</SectionLabel>
          <AxisMedallions chart={chart} />
          <p style={{ margin: 0, fontSize: 'var(--text-sm)', color: 'var(--text-secondary)', lineHeight: 1.55 }}>{axis.principle}</p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 260px), 1fr))', gap: '0.65rem' }}>
            <article style={{ padding: '0.85rem', borderLeft: '3px solid var(--text-gold)', background: 'var(--surface-2)', borderRadius: 'var(--r-sm)' }}>
              <SectionLabel>{axis.aries.title}</SectionLabel>
              <p style={{ margin: 0, fontSize: 'var(--text-xs)', color: 'var(--text-secondary)', lineHeight: 1.5 }}>{axis.aries.detail}</p>
            </article>
            <article style={{ padding: '0.85rem', borderLeft: '3px solid var(--teal)', background: 'var(--surface-2)', borderRadius: 'var(--r-sm)' }}>
              <SectionLabel>{axis.libra.title}</SectionLabel>
              <p style={{ margin: 0, fontSize: 'var(--text-xs)', color: 'var(--text-secondary)', lineHeight: 1.5 }}>{axis.libra.detail}</p>
            </article>
          </div>
          <article style={{ padding: '0.9rem 1rem', borderRadius: 'var(--r-md)', border: '1px solid var(--border)', background: 'var(--surface-1)' }}>
            <SectionLabel>
              {tSections('axisLagnaSeventh', {
                lagna: axis.pair.lagnaName,
                seventh: axis.pair.seventhName,
              })}
            </SectionLabel>
            <p style={{ margin: 0, fontSize: 'var(--text-sm)', color: 'var(--text-secondary)', lineHeight: 1.5 }}>{axis.pair.self}</p>
            <p style={{ margin: '0.55rem 0 0', fontSize: 'var(--text-sm)', color: 'var(--text-secondary)', lineHeight: 1.5 }}>{axis.pair.teaches}</p>
            {axis.pair.friction ? (
              <p style={{ margin: '0.55rem 0 0', fontSize: 'var(--text-sm)', color: 'var(--text-primary)', lineHeight: 1.5 }}>{axis.pair.friction}</p>
            ) : null}
            <p style={{ margin: '0.65rem 0 0', fontSize: 'var(--text-xs)', color: 'var(--text-muted)', lineHeight: 1.5 }}>{axis.perception}</p>
          </article>
          <article style={{ padding: '0.85rem 1rem', borderRadius: 'var(--r-md)', background: 'var(--surface-2)' }}>
            <SectionLabel>{tSections('axisMatch')}</SectionLabel>
            <p style={{ margin: 0, fontSize: 'var(--text-sm)', color: 'var(--text-secondary)', lineHeight: 1.5 }}>{axis.matchHint}</p>
          </article>
          <NoteCards notes={axis.notes} clientSafe={clientSafe} />
        </>
      )}

      {has('jaya') && jaya && (
        <>
          <SectionLabel>{tSections('jaya')}</SectionLabel>
          <JayaSections reading={jaya} clientSafe={clientSafe} />
        </>
      )}

      {has('jaimini') && (
        <>
          <SectionLabel>{tSections('jaimini')}</SectionLabel>
          <JaiminiMarriageSection chart={chart} lang={lang} />
        </>
      )}

      {has('class') && marriageClass && (
        <>
          <SectionLabel>{tSections('class')}</SectionLabel>
          <MarriageClassSections reading={marriageClass} clientSafe={clientSafe} />
          {karmicDebt ? (
            <>
              <SectionLabel>{tSections('karmicDebt')}</SectionLabel>
              <KarmicDebtSections reading={karmicDebt} clientSafe={clientSafe} />
            </>
          ) : null}
          {marriageKarma ? (
            <>
              <SectionLabel>{tSections('marriageKarma')}</SectionLabel>
              <MarriageKarmaSections reading={marriageKarma} clientSafe={clientSafe} />
            </>
          ) : null}
        </>
      )}

      {has('bond') && venusJupiter && (
        <>
          <SectionLabel>{tSections('venusJupiter')}</SectionLabel>
          <VenusJupiterSections reading={venusJupiter} clientSafe={clientSafe} />
          {venusMarriage ? (
            <>
              <SectionLabel>{tSections('venusBridge')}</SectionLabel>
              <VenusMarriageSections reading={venusMarriage} clientSafe={clientSafe} />
            </>
          ) : null}
        </>
      )}

      {has('method') && marriageVivah && (
        <>
          <SectionLabel>{tSections('vivah')}</SectionLabel>
          <MarriageVivahSections reading={marriageVivah} clientSafe={clientSafe} />
        </>
      )}

      {has('partner') && partnerNature && (
        <>
          <SectionLabel>{tSections('partner')}</SectionLabel>
          <PartnerNatureSections reading={partnerNature} clientSafe={clientSafe} />
        </>
      )}

      {has('split') && divorceEnergy && (
        <>
          <SectionLabel>{tSections('split')}</SectionLabel>
          <DivorceEnergySections reading={divorceEnergy} clientSafe={clientSafe} />
        </>
      )}

      {has('varga') && vargaBond && (
        <>
          <SectionLabel>{tSections('varga')}</SectionLabel>
          <VargaBondSections reading={vargaBond} clientSafe={clientSafe} />
        </>
      )}

      {has('houses') && marriageHouses && (
        <>
          <SectionLabel>{tSections('houses')}</SectionLabel>
          <MarriageHousesSections reading={marriageHouses} clientSafe={clientSafe} />
        </>
      )}

      {has('lord') && seventhLord && (
        <>
          <SectionLabel>{tSections('lord')}</SectionLabel>
          <SeventhLordSections reading={seventhLord} clientSafe={clientSafe} />
        </>
      )}

      {has('bonds') && (
        <>
          <SectionLabel>{tSections('combinations')}</SectionLabel>
          <NoteCards notes={data.combinations} clientSafe={clientSafe} />
          <SectionLabel>{tSections('roles')}</SectionLabel>
          <NoteCards notes={data.roles} clientSafe={clientSafe} />
        </>
      )}

      {has('classical') && classical && (
        <>
          <SectionLabel>{tSections('classical')}</SectionLabel>
          <ClassicalMarriageSections reading={classical} clientSafe={clientSafe} />
          {yogaNotes.length ? (
            <>
              <SectionLabel>{tSections('yogaChecklist')}</SectionLabel>
              <YogaChecklist notes={yogaNotes} filter={yogaFilter} onFilterChange={setYogaFilter} clientSafe={clientSafe} />
            </>
          ) : null}
        </>
      )}

      {has('mars') && marriageMars && (
        <>
          <SectionLabel>{tSections('mars')}</SectionLabel>
          <MarriageMarsSections reading={marriageMars} clientSafe={clientSafe} />
        </>
      )}

      {has('planets') && (
        <>
          <SectionLabel>{tSections('jupiter')}</SectionLabel>
          <NoteCards notes={data.jupiter} clientSafe={clientSafe} />
          <SectionLabel>{tSections('marsNodes')}</SectionLabel>
          <NoteCards notes={data.marsAndNodes} clientSafe={clientSafe} />
          <SectionLabel>{tSections('saturn')}</SectionLabel>
          <NoteCards notes={data.saturn} clientSafe={clientSafe} />
        </>
      )}

      {has('intimate') && intimate && (
        <>
          <SectionLabel>{tSections('intimate')}</SectionLabel>
          <IntimateLifeSections reading={intimate} clientSafe={clientSafe} />
        </>
      )}

      {has('timing') && (marriageGochar || intimate?.timings.length || intimate?.divisions.length) ? (
        <>
          {marriageGochar ? (
            <>
              <SectionLabel>{tSections('gochar')}</SectionLabel>
              <MarriageGocharSections reading={marriageGochar} clientSafe={clientSafe} />
            </>
          ) : null}
          {intimate?.divisions.length ? (
            <>
              <SectionLabel>{tSections('d3d7')}</SectionLabel>
              <NoteCards notes={intimate.divisions} clientSafe={clientSafe} />
            </>
          ) : null}
          {intimate?.timings.some(n => n.id.startsWith('past-')) ? (
            <>
              <SectionLabel>{tSections('past5')}</SectionLabel>
              <NoteCards notes={intimate.timings.filter(n => n.id.startsWith('past-'))} clientSafe={clientSafe} />
            </>
          ) : null}
          {intimate?.timings.some(n => !n.id.startsWith('past-')) ? (
            <>
              <SectionLabel>{tSections('ahead')}</SectionLabel>
              <NoteCards notes={intimate.timings.filter(n => !n.id.startsWith('past-'))} clientSafe={clientSafe} />
            </>
          ) : null}
        </>
      ) : null}

      {has('remedies') && (
        <>
          <SectionLabel>{tSections('remedies')}</SectionLabel>
          <NoteCards notes={data.remedies} clientSafe={clientSafe} />
        </>
      )}
      </div>
      </>}
    </div>
  )
}

export function RelationshipMarriagePanel({ chart, userPlan = 'free', embedded = false }: Props) {
  const [shown, setShown] = useState(false)
  const [, startTransition] = useTransition()

  useEffect(() => {
    setShown(false)
    const frame = requestAnimationFrame(() => {
      startTransition(() => setShown(true))
    })
    return () => cancelAnimationFrame(frame)
  }, [chart, startTransition])

  if (!shown) return <MarriageReadingLoader />
  return <RelationshipMarriageReading chart={chart} userPlan={userPlan} embedded={embedded} />
}
