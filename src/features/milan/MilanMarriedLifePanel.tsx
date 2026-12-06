'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/milan/MilanMarriedLifePanel.tsx
//  Match reading: emotion, home and career, then the notes that fire between
//  the two charts. Each person's own reading stays on their own tabs.
// ─────────────────────────────────────────────────────────────

import React, { useState } from 'react'
import { useTranslations } from 'next-intl'
import type { ChartOutput } from '@/types/astrology'
import type { MarriedLifeNote } from '@/lib/engine/marriedLifeAnalysis'
import type { MilanRole } from '@/lib/engine/milanSuite'
import type { MilanReading } from '@/lib/readings/milan'
import { birthFromChart, useReading } from '@/hooks/useReading'
import {
  CaseBriefCard,
  LIFE_TONE,
  NoteCards,
  SectionLabel,
  SynastrySections,
} from '@/features/relationship/marriedLifeUi'
import { PlanGate } from '@/components/ui/patterns/PlanGate'
import { LagnaPairCard } from '@/features/milan/LagnaPairCard'
import { Legend, RadarChart } from '@/components/ui/viz'
import { cn } from '@/lib/ui/cn'
import s from './MilanMarriedLifePanel.module.css'

interface Props {
  chartA: ChartOutput
  chartB: ChartOutput
  roleA: MilanRole
  roleB: MilanRole
}

function PairBetween({
  clientSafe,
  groups,
  heading,
}: {
  clientSafe: boolean
  groups: { title: string; notes?: MarriedLifeNote[] }[]
  heading: string
}) {
  const shown = groups.filter(g => g.notes && g.notes.length > 0)
  if (!shown.length) return null
  return (
    <div className={cn('card', s.pad115)}>
      <SectionLabel>{heading}</SectionLabel>
      {shown.map(g => (
        <div key={g.title} className={s.groupTop}>
          <SectionLabel>{g.title}</SectionLabel>
          <NoteCards notes={g.notes!} clientSafe={clientSafe} />
        </div>
      ))}
    </div>
  )
}

export function MilanMarriedLifePanel({ chartA, chartB, roleA, roleB }: Props) {
  const tMilan = useTranslations('relationshipMarriage.milan')
  const tTabs = useTranslations('relationshipMarriage.tabs')
  const tOverview = useTranslations('relationshipMarriage.overview')
  // Built on the server: Free gets the summary teaser, Gold+ every pair section (plan read from MongoDB).
  const { data: reading, error, loading } = useReading<MilanReading>(
    'milan', chartA, { partner: birthFromChart(chartB), roleA, roleB },
  )
  const r = reading?.full ? reading : null
  const full = r !== null
  const [clientSafe, setClientSafe] = useState(true)
  const data = reading?.married ?? null
  const fullData = r?.married ?? null
  const nameA = chartA.meta?.name?.trim() || tMilan('chartFallbackA')
  const nameB = chartB.meta?.name?.trim() || tMilan('chartFallbackB')
  const jaya = r?.jaya ?? null
  const marriageClass = r?.marriageClass ?? null
  const marriageHouses = r?.marriageHouses ?? null
  const seventhLord = r?.seventhLord ?? null
  const venusJupiter = r?.venusJupiter ?? null
  const marriageVivah = r?.marriageVivah ?? null
  const marriageMars = r?.marriageMars ?? null
  const marriageGochar = r?.marriageGochar ?? null
  const partnerNature = r?.partnerNature ?? null
  const vargaBond = r?.vargaBond ?? null
  const divorceEnergy = r?.divorceEnergy ?? null
  const karmicDebt = r?.karmicDebt ?? null
  const marriageKarma = r?.marriageKarma ?? null
  const venusMarriage = r?.venusMarriage ?? null
  const classical = r?.classical ?? null
  const synastry = r?.synastry ?? null
  const caseBrief = r?.caseBrief ?? null

  if (loading && !reading) {
    return <div className={cn('card', s.status)}>{tMilan('title')}…</div>
  }
  if (error && !reading) {
    return <div role="alert" className={cn('card', s.status)}>{error}</div>
  }
  if (!data) {
    return (
      <div className={cn('card', s.status)}>
        {tMilan('emptyNoAscendant')}
      </div>
    )
  }

  return (
    <div className={s.root}>
      <div className={cn('card', s.pad125)}>
        <div className={s.head}>
          <h3 className={cn('label-caps', s.title)}>
            {tMilan('title')}
          </h3>
          {full ? (
            <label className={s.toggle}>
              <input type="checkbox" checked={clientSafe} onChange={e => setClientSafe(e.target.checked)} />
              {tTabs('gentleWording')}
            </label>
          ) : null}
        </div>
        <p className={s.summary}>{data.summary}</p>
      </div>

      <LagnaPairCard chartA={chartA} chartB={chartB} nameA={nameA} nameB={nameB} />

      {full && caseBrief ? <CaseBriefCard brief={caseBrief} clientSafe={clientSafe} /> : null}

      <div className={cn('card', s.pad115)} style={{ borderLeft: `4px solid ${LIFE_TONE[data.moon.tone]}` }}>
        <SectionLabel>{tMilan('moonEmotion')}</SectionLabel>
        <div className={s.pairSigns}>{data.moon.signA} × {data.moon.signB}</div>
        <p className={s.moonText}>{data.moon.detail}</p>
      </div>

      <div className={s.grid}>
        {[
          { title: tOverview('house4'), house: data.home },
          { title: tMilan('tenthCareerMil'), house: data.tenth },
        ].map(({ title, house }) => (
          <div key={title} className={cn('card', s.pad11)} style={{ borderLeft: `4px solid ${LIFE_TONE[house.tone]}` }}>
            <SectionLabel>{title}</SectionLabel>
            <p className={s.houseLead}>{house.reading}</p>
            <p className={s.houseSide}>{house.a.reading}</p>
            <p className={cn(s.houseSide, s.houseSideNext)}>{house.b.reading}</p>
          </div>
        ))}
      </div>

      <div className={cn('card', s.pad115)}>
        <SectionLabel>{tMilan('dimensions')}</SectionLabel>
        {data.dimensions.length >= 3 && (
          <div className={s.radar}>
            <RadarChart
              axes={data.dimensions.map((d) => d.label)}
              max={10}
              size={200}
              series={[
                { label: data.nameA, values: data.dimensions.map((d) => d.scoreA), color: 'var(--text-gold)' },
                { label: data.nameB, values: data.dimensions.map((d) => d.scoreB), color: 'var(--accent)' },
              ]}
              ariaLabel={tMilan('radarAria', { nameA: data.nameA, nameB: data.nameB })}
            />
            <Legend items={[{ label: data.nameA, color: 'var(--text-gold)' }, { label: data.nameB, color: 'var(--accent)' }]} />
          </div>
        )}
        <div className={s.dims}>
          {data.dimensions.map(d => (
            <div key={d.id}>
              <div className={s.dimHead}>
                <strong>{d.label}</strong>
                <span style={{ color: LIFE_TONE[d.tone] }}>{data.nameA} {d.scoreA} · {data.nameB} {d.scoreB}</span>
              </div>
              <div className={s.bars}>
                {[d.scoreA, d.scoreB].map((score, i) => (
                  <div key={i} className={s.track}>
                    <div className={cn(s.fill, i !== 0 && s.fillB)} style={{ width: `${score * 10}%` }} />
                  </div>
                ))}
              </div>
              {'note' in d && typeof d.note === 'string' ? <p className={s.dimNote}>{d.note}</p> : null}
            </div>
          ))}
        </div>
      </div>

      {!full && (
        <PlanGate userPlan="free" required="gold" featureName={tMilan('featureName')}>
          <div className={s.locked}>
            <div className={s.lockedTitle}>{tMilan('lockedTitle')}</div>
            <div className={s.lockedBody}>
              {tMilan('lockedBody')}
            </div>
          </div>
        </PlanGate>
      )}

      {fullData && <>
      <div className={cn('card', s.pad115)}>
        <SectionLabel>{tMilan('crossChartReadings')}</SectionLabel>
        <NoteCards notes={fullData.findings} clientSafe={clientSafe} />
      </div>

      {synastry && (
        <div className={cn('card', s.pad115)}>
          <SectionLabel>{tMilan('crossChartOverlay')}</SectionLabel>
          <SynastrySections reading={synastry} clientSafe={clientSafe} />
        </div>
      )}

      <PairBetween
        clientSafe={clientSafe}
        heading={tMilan('pairBetween')}
        groups={[
          { title: tMilan('pairSecondBond'), notes: classical?.pair },
          { title: tMilan('pairSeventhHouse'), notes: jaya?.pair },
          { title: tMilan('pairKindOfMarriage'), notes: marriageClass?.pair },
          { title: tMilan('pairEightHouses'), notes: marriageHouses?.pair },
          { title: tMilan('pairSeventhLord'), notes: seventhLord?.pair },
          { title: tMilan('pairVenusJupiter'), notes: venusJupiter?.pair },
          { title: tMilan('pairMars'), notes: marriageMars?.pair },
          { title: tMilan('pairMarriageMethod'), notes: marriageVivah?.pair },
          { title: tMilan('pairVenusBridge'), notes: venusMarriage?.pair },
          { title: tMilan('pairTransit'), notes: marriageGochar?.pair },
          { title: tMilan('pairPartner'), notes: partnerNature?.pair },
          { title: tMilan('pairVarga'), notes: vargaBond?.pair },
          { title: tMilan('pairSeparation'), notes: divorceEnergy?.pair },
          { title: tMilan('pairKarmic'), notes: karmicDebt?.pair },
          { title: tMilan('pairMarriageKarma'), notes: marriageKarma?.pair },
        ]}
      />
      </>}
    </div>
  )
}
