'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/divisional/DashamsaWorkspace.tsx
//  D10 workspace — Energy · Karma Verticals · Sectors & Signs
//  State: useDashamsaWorkspace. Tabs: Dashamsa*Tab.
// ─────────────────────────────────────────────────────────────
import { Compass, Crown, Hourglass, Navigation, Briefcase } from 'lucide-react'
import { PanelShell } from '@/components/ui/patterns'
import { DashamsaClassicalPanel } from '@/features/divisional/DashamsaClassicalPanel'
import { DashamsaSynthesisPanel } from '@/features/divisional/DashamsaSynthesisPanel'
import { DashamsaAdvancedPanel } from '@/features/divisional/DashamsaAdvancedPanel'
import type { Rashi } from '@/types/astrology'
import { RASHI_HI } from '@/i18n/jyotish'
import { vargaStyles as styles, VargaCharts, VargaHero, VargaTabNav, VargaWorkspace, compactDashaPath } from '@/features/divisional/varga/VargaShell'
import { DashamsaWorkspaceProps } from './dashamsaShared'
import { useDashamsaWorkspace } from './useDashamsaWorkspace'
import { makeDashamsaView } from './dashamsaView'
import { DashamsaEnergyTab } from './DashamsaEnergyTab'
import { DashamsaBondageTab } from './DashamsaBondageTab'
import { DashamsaKarmaTab } from './DashamsaKarmaTab'
import { DashamsaSectorsTab } from './DashamsaSectorsTab'
import { DashamsaSurvivalTab } from './DashamsaSurvivalTab'
import { DashamsaCircuitTab } from './DashamsaCircuitTab'
import { DashamsaKarmaYogaTab } from './DashamsaKarmaYogaTab'
import { DashamsaPendingTab } from './DashamsaPendingTab'

export function DashamsaWorkspace(props: DashamsaWorkspaceProps) {
  const s = useDashamsaWorkspace(props)
  const { chart, t, tabGroups, c, hi, tab, setTab, analysis, practical, classical, nakshatraReading, synthesis, advanced } = s


  if (!analysis || !practical) {
    return (
      <PanelShell
        title={t('title')}
        empty={{
          title: t('emptyTitle'),
          description: t('emptyDesc'),
        }}
      >
        {null}
      </PanelShell>
    )
  }
  const r = makeDashamsaView(s, { analysis, practical })
  const { dasha, dashaHighlights, d10Asc, d10Grahas, karma, sectors } = r

  return (
    <VargaWorkspace varga="D10">
      <VargaHero
        varga="D10"
        eyebrow={t('eyebrow')}
        title={analysis.d10LagnaName}
        sanskrit={hi ? undefined : analysis.d10LagnaSanskrit}
        summary={analysis.summary}
        journey={{ from: c.sign(chart.lagnas.ascRashi as Rashi), to: analysis.d10LagnaName }}
        badges={[
          { key: 'sector', label: t('badgeSector', { short: sectors.lagnaSector.short }), tone: 'teal' },
          { key: 'recognition', label: t('badgeRecognition', { score: karma.recognition.score }), tone: karma.recognition.tone === 'supportive' ? 'gold' : 'teal' },
          dasha && { key: 'dasha', Icon: Hourglass, label: t('badgeDasha', { path: compactDashaPath(dasha.pathLabel) }), tone: 'plain' },
          classical && { key: 'mahat', label: t('badgeMahat', { grade: classical.mahatphala.gradeLabel }), tone: 'gold' },
          { key: 'digpala', label: t('badgeDigpala', { name: analysis.lagnaDigpala.name }), tone: 'gold' },
          synthesis && {
            key: 'track',
            label: t('badgeTrack', {
              id: t(`trackName.${synthesis.track.id}`),
              a10: hi ? RASHI_HI[synthesis.a10.rashi] ?? synthesis.a10.rashiShort : synthesis.a10.rashiShort,
            }),
            tone: 'teal',
          },
          advanced && { key: 'adv', label: t('badgeAdv', { n: advanced.raja.filter((r) => r.formed).length }), tone: 'teal' },
          analysis.direction.foreignTheme && { key: 'overseas', label: t('badgeOverseas'), tone: 'teal' },
        ]}
        stats={[
          { key: 'lagna', Icon: Compass, label: t('statLagna'), value: analysis.d10LagnaName, hint: t('statLagnaHint') },
          { key: 'digpala', Icon: Navigation, label: t('statDigpala'), value: analysis.lagnaDigpala.name, hint: analysis.direction.compass },
          {
            key: 'tenth',
            Icon: Crown,
            label: t('statTenthDigpala'),
            value: analysis.keyLords[1]?.digpalaName ?? '—',
            hint: analysis.keyLords[1]
              ? t('statTenthHint', { name: analysis.keyLords[1].name, house: analysis.keyLords[1].d10House })
              : t('statTenthFallback'),
          },
          { key: 'sector', Icon: Briefcase, label: t('statSector'), value: sectors.lagnaSector.short, hint: sectors.lagnaSector.headline, accent: 'gold' },
        ]}
      />

      <VargaCharts
        chart={chart}
        d1Title={t('chartD1')}
        d1Accent={t('chartD1Accent')}
        focus={{
          tag: 'D10',
          title: t('chartD10'),
          accent: `${c.lagnaOf(d10Asc)}${dashaHighlights.length ? t('chartDasha', { houses: dashaHighlights.join(',') }) : ''}`,
          ascRashi: d10Asc,
          grahas: d10Grahas,
          vargaName: 'D10',
          highlightHouses: dashaHighlights.length ? dashaHighlights : [1, 10, 11],
        }}
      />

      <VargaTabNav groups={tabGroups} active={tab} onChange={setTab} ariaLabel={t('tabsAria')} />

      {tab === 'classical' && (
        classical
          ? <DashamsaClassicalPanel classical={classical} />
          : <p className={styles.heroSub}>{t('needClassical')}</p>
      )}

      {tab === 'synthesis' && (
        synthesis
          ? <DashamsaSynthesisPanel synthesis={synthesis} nakshatraLocked={nakshatraReading.data?.full === false} />
          : <p className={styles.heroSub}>{t('needSynthesis')}</p>
      )}

      {tab === 'advanced' && (
        advanced
          ? <DashamsaAdvancedPanel advanced={advanced} />
          : <p className={styles.heroSub}>{t('needAdvanced')}</p>
      )}

      <DashamsaEnergyTab s={s} r={r} analysis={analysis} practical={practical} />

      <DashamsaBondageTab s={s} r={r} analysis={analysis} practical={practical} />

      <DashamsaKarmaTab s={s} r={r} analysis={analysis} practical={practical} />

      <DashamsaSectorsTab s={s} r={r} analysis={analysis} practical={practical} />

      <DashamsaSurvivalTab s={s} r={r} analysis={analysis} practical={practical} />

      <DashamsaCircuitTab s={s} r={r} analysis={analysis} practical={practical} />

      <DashamsaKarmaYogaTab s={s} r={r} analysis={analysis} practical={practical} />

      <DashamsaPendingTab s={s} r={r} analysis={analysis} practical={practical} />
    </VargaWorkspace>
  )
}
