'use client'

// ─────────────────────────────────────────────────────────────
//  src/features/interpretation/InterpretationHub.tsx
//  Chart readings hub — tone map, strength charts, house map,
//  planet strip, and expandable insight cards.
// ─────────────────────────────────────────────────────────────

import { Link } from '@/i18n/navigation'
import React, { useEffect, useMemo, useRef, useState } from 'react'
import {
  BookOpen,
  ScrollText,
  ChevronDown,
  ChevronUp,
  Compass,
  Gauge as GaugeIcon,
  Home,
  Lock,
  Orbit,
  Sparkles,
  Timer,
} from 'lucide-react'
import type { ChartOutput, GrahaData, GrahaId, Rashi, UserPlan } from '@/types/astrology'
import { GRAHA_NAMES, RASHI_SHORT } from '@/types/astrology'
import type { HubItem, HubSection, HubSectionId, HubTone } from '@/lib/engine/interpretationHub'
import type { InterpretationReading } from '@/lib/readings/interpretation'
import { useReading } from '@/hooks/useReading'
import { wholeSignHouseFromLagna } from '@/lib/engine/houseInterpretations'
import { PanelShell } from '@/components/ui/patterns/PanelShell'
import { PlanGate } from '@/components/ui/patterns/PlanGate'
import { Button } from '@/components/ui/primitives/Button'
import { BarList, Gauge, Legend, Meter, RadarChart, SegmentRing, VizCard, toneFor } from '@/components/ui/viz'
import { lordColor } from '@/features/dasha/dashaPalette'
import styles from './InterpretationHub.module.css'
import { useTranslations } from 'next-intl'
import { useLang } from '@/i18n/useLang'
import { GRAHA_HI, RASHI_HI } from '@/i18n/jyotish'

/** Graha / rashi names in the page language. */
function useNames() {
  const { hi } = useLang()
  return {
    graha: (id: GrahaId) => (hi ? GRAHA_HI[id] : GRAHA_NAMES[id]) ?? id,
    rashiShort: (r: Rashi) => (hi ? RASHI_HI[r] : RASHI_SHORT[r]),
  }
}

interface InterpretationHubProps {
  chart: ChartOutput
  /** Plan for the upgrade prompt; what is shown comes from the server reading. */
  userPlan?: UserPlan
  /** Reading already built on the server (public chart page); skips the fetch. */
  preview?: InterpretationReading
}

/** Free preview: overview only, first N insight cards (the server sends only these in full). */
const FREE_OVERVIEW_LIMIT = 3
const FREE_SECTION_IDS: HubSectionId[] = ['overview']

const CLASSICAL: GrahaId[] = ['Su', 'Mo', 'Ma', 'Me', 'Ju', 'Ve', 'Sa', 'Ra', 'Ke']
const SHADBALA_AXES: GrahaId[] = ['Su', 'Mo', 'Ma', 'Me', 'Ju', 'Ve', 'Sa']

const GLYPH: Record<string, string> = {
  Su: '☉', Mo: '☽', Ma: '♂', Me: '☿', Ju: '♃', Ve: '♀', Sa: '♄', Ra: '☊', Ke: '☋',
}

const SECTION_META: Record<HubSectionId, { Icon: typeof Sparkles }> = {
  overview: { Icon: Sparkles },
  planets: { Icon: Orbit },
  houses: { Icon: Home },
  rashis: { Icon: Compass },
  strength: { Icon: GaugeIcon },
  transit: { Icon: BookOpen },
  dasha: { Icon: Timer },
  bharatiya: { Icon: ScrollText },
  yogas300: { Icon: Sparkles },
}

const TONE_COLOR: Record<HubTone, string> = {
  supportive: 'var(--teal)',
  caution: 'var(--rose)',
  mixed: 'var(--gold)',
  neutral: 'var(--text-muted)',
}

function toneStyles(tone: HubTone) {
  if (tone === 'supportive') {
    return { bg: 'rgba(78,205,196,0.10)', border: 'rgba(78,205,196,0.35)', text: 'var(--teal)', label: 'supportive' as const }
  }
  if (tone === 'caution') {
    return { bg: 'rgba(224,123,142,0.12)', border: 'rgba(224,123,142,0.35)', text: 'var(--rose)', label: 'caution' as const }
  }
  if (tone === 'mixed') {
    return { bg: 'rgba(201,168,76,0.10)', border: 'rgba(201,168,76,0.35)', text: 'var(--text-gold)', label: 'mixed' as const }
  }
  return { bg: 'var(--surface-1, transparent)', border: 'var(--border-soft)', text: 'var(--text-muted)', label: 'note' as const }
}

function countTones(items: HubItem[]) {
  const counts: Record<HubTone, number> = { supportive: 0, caution: 0, mixed: 0, neutral: 0 }
  for (const item of items) counts[item.tone] += 1
  return counts
}

function dignityTone(d: string | null | undefined): HubTone {
  if (d === 'exalted' || d === 'moolatrikona' || d === 'own' || d === 'great_friend' || d === 'friend') return 'supportive'
  if (d === 'debilitated' || d === 'enemy' || d === 'great_enemy') return 'caution'
  return 'mixed'
}

function HubCard({
  item,
  focused,
  onFocus,
}: {
  item: HubItem
  focused?: boolean
  onFocus?: () => void
}) {
  const t = useTranslations('chartTools.hub')
  const [open, setOpen] = useState(false)
  const color = toneStyles(item.tone)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (focused && ref.current) {
      ref.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
    }
  }, [focused])

  return (
    <div
      ref={ref}
      className={`${styles.card}${focused ? ` ${styles.cardFocused}` : ''}`}
      style={{
        ['--hub-accent' as string]: color.text,
        background: color.bg,
        borderColor: color.border,
      }}
      onClick={onFocus}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.5rem', alignItems: 'baseline' }}>
        <div style={{ fontSize: 'var(--text-sm)', fontWeight: 600, color: 'var(--text-primary)', lineHeight: 1.35 }}>
          {item.title}
        </div>
        {color.label ? (
          <div
            style={{
              fontSize: 'var(--text-3xs)',
              color: color.text,
              textTransform: 'none',
              letterSpacing: 0,
              whiteSpace: 'nowrap',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.3rem',
            }}
          >
            <span className={styles.toneDot} style={{ background: color.text }} aria-hidden />
            {t(`tone.${color.label}`)}
          </div>
        ) : null}
      </div>
      {item.subtitle ? (
        <div style={{ fontSize: 'var(--text-2xs)', color: 'var(--text-muted)', lineHeight: 1.4 }}>{item.subtitle}</div>
      ) : null}
      {item.summary ? (
        <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-secondary)', lineHeight: 1.5 }}>{item.summary}</div>
      ) : null}
      {item.tags?.length ? (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.3rem' }}>
          {item.tags.map((t, i) => (
            <span
              key={`${t}-${i}`}
              style={{
                fontSize: 'var(--text-3xs)',
                padding: '0.12rem 0.45rem',
                borderRadius: '999px',
                border: '1px solid var(--border-soft)',
                color: 'var(--text-gold)',
                background: 'rgba(201,168,76,0.06)',
              }}
            >
              {t}
            </span>
          ))}
        </div>
      ) : null}
      {item.points.length ? (
        <>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              setOpen((v) => !v)
            }}
            aria-expanded={open}
            style={{
              alignSelf: 'flex-start',
              background: 'none',
              border: 'none',
              padding: 0,
              cursor: 'pointer',
              fontSize: 'var(--text-2xs)',
              color: 'var(--text-gold)',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.25rem',
              fontWeight: 600,
            }}
          >
            {open ? <ChevronUp size={12} aria-hidden /> : <ChevronDown size={12} aria-hidden />}
            {open ? t('hideDetails') : t('showDetails', { n: item.points.length })}
          </button>
          {open ? (
            <ul className={styles.detailList}>
              {item.points.map((p, i) => (
                <li key={i} style={{ fontSize: 'var(--text-2xs)', color: 'var(--text-secondary)', lineHeight: 1.45 }}>
                  {p.label ? <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{p.label}: </span> : null}
                  {p.text}
                  {p.source ? (
                    <span style={{ color: 'var(--text-muted)', fontStyle: 'normal' }}> — {p.source}</span>
                  ) : null}
                </li>
              ))}
            </ul>
          ) : null}
        </>
      ) : null}
    </div>
  )
}

function ToneBalanceViz({ section }: { section: HubSection }) {
  const t = useTranslations('chartTools.hub')
  const { hi } = useLang()
  const counts = countTones(section.items)
  const total = section.items.length || 1
  const supportiveShare = Math.round((counts.supportive / total) * 100)
  return (
    <VizCard
      title={t('balanceTitle')}
      caption={t('balanceCaption', { n: section.items.length, section: hi ? section.label : section.label.toLowerCase() })}
      legend={[
        { label: t('tone.supportive'), color: TONE_COLOR.supportive },
        { label: t('tone.mixed'), color: TONE_COLOR.mixed },
        { label: t('tone.caution'), color: TONE_COLOR.caution },
      ]}
    >
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ flex: '0 1 150px', minWidth: 120 }}>
        <SegmentRing
          size={150}
          thickness={18}
          showLabels={false}
          centerValue={`${supportiveShare}%`}
          centerLabel={t('support')}
          ariaLabel={t('toneAria')}
          segments={[
            { label: t('tone.supportive'), value: counts.supportive, max: Math.max(1, counts.supportive), color: TONE_COLOR.supportive },
            { label: t('tone.mixed'), value: counts.mixed, max: Math.max(1, counts.mixed), color: TONE_COLOR.mixed },
            { label: t('tone.caution'), value: counts.caution, max: Math.max(1, counts.caution), color: TONE_COLOR.caution },
            { label: t('notes'), value: counts.neutral, max: Math.max(1, counts.neutral), color: TONE_COLOR.neutral },
          ].filter((s) => s.value > 0)}
        />
        </div>
        <div style={{ flex: '1 1 170px', minWidth: 0, display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
          {([
            [t('tone.supportive'), counts.supportive, TONE_COLOR.supportive],
            [t('tone.mixed'), counts.mixed, TONE_COLOR.mixed],
            [t('tone.caution'), counts.caution, TONE_COLOR.caution],
          ] as const).map(([label, value, color]) => (
            <div key={label} style={{ display: 'grid', gridTemplateColumns: '72px minmax(0, 1fr) auto', gap: '0.45rem', alignItems: 'center' }}>
              <span style={{ fontSize: 'var(--text-2xs)', color: 'var(--text-secondary)', fontWeight: 600 }}>{label}</span>
              <Meter value={value} max={total} color={color} height={7} />
              <span style={{ fontSize: 'var(--text-2xs)', fontFamily: 'var(--font-mono)', color: 'var(--text-primary)', textAlign: 'right' }}>{value}</span>
            </div>
          ))}
        </div>
      </div>
    </VizCard>
  )
}

function PlanetStripViz({
  chart,
  focusId,
  onSelect,
}: {
  chart: ChartOutput
  focusId: string | null
  onSelect: (id: string) => void
}) {
  const asc = chart.lagnas.ascRashi
  const t = useTranslations('chartTools.hub')
  const names = useNames()
  return (
    <VizCard title={t('planetMap')} caption={t('planetMapCaption')}>
      <div className={styles.planetStrip}>
        {CLASSICAL.map((id) => {
          const g = chart.grahas.find((p) => p.id === id)
          if (!g) return null
          const house = wholeSignHouseFromLagna(asc, g.rashi)
          const tone = dignityTone(g.dignity)
          const itemId = `planet-${id}`
          const active = focusId === itemId
          return (
            <button
              key={id}
              type="button"
              className={`${styles.planetChip}${active ? ` ${styles.planetChipActive}` : ''}`}
              onClick={() => onSelect(itemId)}
              title={`${names.graha(id)} · ${t('h', { n: house })} · ${t.has(`dignity.${g.dignity}`) ? t(`dignity.${g.dignity}`) : g.dignity}`}
            >
              <span style={{ color: lordColor(id), fontSize: 'var(--text-base)', lineHeight: 1 }}>{GLYPH[id]}</span>
              <span style={{ fontSize: 'var(--text-2xs)', fontWeight: 600, color: 'var(--text-primary)' }}>{names.graha(id)}</span>
              <span style={{ fontSize: 'var(--text-3xs)', color: 'var(--text-muted)' }}>{t('h', { n: house })}</span>
              <span className={styles.toneDot} style={{ background: TONE_COLOR[tone] }} aria-hidden />
            </button>
          )
        })}
      </div>
    </VizCard>
  )
}

function HouseMapViz({
  chart,
  focusId,
  onSelect,
}: {
  chart: ChartOutput
  focusId: string | null
  onSelect: (id: string) => void
}) {
  const asc = chart.lagnas.ascRashi
  const t = useTranslations('chartTools.hub')
  const names = useNames()
  const byHouse = useMemo(() => {
    const map: Record<number, { rashi: Rashi; grahas: GrahaData[] }> = {}
    for (let h = 1; h <= 12; h++) {
      const rashi = ((((asc - 1 + h - 1) % 12) + 1) as Rashi)
      map[h] = {
        rashi,
        grahas: chart.grahas.filter((g) => CLASSICAL.includes(g.id as GrahaId) && wholeSignHouseFromLagna(asc, g.rashi) === h),
      }
    }
    return map
  }, [asc, chart.grahas])

  const strongest = chart.bhavaBala?.strongestHouse
  const weakest = chart.bhavaBala?.weakestHouse

  return (
    <VizCard title={t('houseChart')} caption={t('houseChartCaption')}>
      <div className={styles.houseMap}>
        {Array.from({ length: 12 }, (_, i) => {
          const h = i + 1
          const cell = byHouse[h]
          const itemId = `house-${h}`
          const active = focusId === itemId
          const accent =
            strongest === h ? 'var(--teal)' : weakest === h ? 'var(--rose)' : 'var(--border-soft)'
          return (
            <button
              key={h}
              type="button"
              className={`${styles.houseCell}${active ? ` ${styles.houseCellActive}` : ''}`}
              style={{ borderColor: active ? 'var(--gold)' : accent }}
              onClick={() => onSelect(itemId)}
            >
              <span style={{ fontSize: 'var(--text-3xs)', fontWeight: 600, color: 'var(--text-gold)', letterSpacing: 0 }}>
                {t('h', { n: h })}
              </span>
              <span style={{ fontSize: 'var(--text-3xs)', color: 'var(--text-muted)' }}>{names.rashiShort(cell.rashi)}</span>
              <span style={{ display: 'flex', gap: 2, flexWrap: 'wrap', justifyContent: 'center', minHeight: 14 }}>
                {cell.grahas.map((g) => (
                  <span key={g.id} style={{ color: lordColor(g.id), fontSize: 'var(--text-xs)', lineHeight: 1 }} title={names.graha(g.id)}>
                    {GLYPH[g.id] ?? g.id}
                  </span>
                ))}
              </span>
            </button>
          )
        })}
      </div>
      <Legend
        items={[
          { label: t('strongestBhava'), color: 'var(--teal)' },
          { label: t('weakestBhava'), color: 'var(--rose)' },
        ]}
      />
    </VizCard>
  )
}

function StrengthCharts({ chart }: { chart: ChartOutput }) {
  const sb = chart.shadbala
  const bb = chart.bhavaBala
  const t = useTranslations('chartTools.hub')
  const names = useNames()

  const shadbalaRows = useMemo(() => {
    if (!sb?.planets) return []
    return SHADBALA_AXES
      .map((id) => {
        const p = sb.planets[id]
        if (!p) return null
        return {
          key: id,
          label: (
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              <span style={{ color: lordColor(id) }}>{GLYPH[id]}</span>
              {names.graha(id)}
            </span>
          ),
          value: p.ratio,
          threshold: 1,
          color: toneFor(Math.min(1.2, p.ratio) / 1.2, 0.75, 0.45),
          valueText: p.ratio.toFixed(2),
        }
      })
      .filter((r): r is NonNullable<typeof r> => !!r)
      .sort((a, b) => b.value - a.value)
  }, [sb, names])

  const radarAxes = SHADBALA_AXES.map((id) => names.graha(id))
  const radarValues = SHADBALA_AXES.map((id) => sb?.planets?.[id]?.ratio ?? 0)
  const radarThreshold = SHADBALA_AXES.map(() => 1)

  const avgRatio =
    shadbalaRows.length > 0
      ? shadbalaRows.reduce((s, r) => s + r.value, 0) / shadbalaRows.length
      : 0

  const houseRows = useMemo(() => {
    if (!bb) return []
    return Object.values(bb.houses)
      .sort((a, b) => b.totalRupa - a.totalRupa)
      .map((h) => ({
        key: String(h.house),
        label: t('h', { n: h.house }),
        value: h.totalRupa,
        color:
          h.house === bb.strongestHouse
            ? 'var(--teal)'
            : h.house === bb.weakestHouse
              ? 'var(--rose)'
              : 'var(--gold)',
        valueText: h.totalRupa.toFixed(1),
      }))
  }, [bb, t])

  if (!shadbalaRows.length && !houseRows.length) return null

  return (
    <div className={styles.vizRow}>
      {shadbalaRows.length ? (
        <VizCard title={t('radarTitle')} caption={t('radarCaption')}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', alignItems: 'center', justifyContent: 'center' }}>
            <div style={{ flex: '1 1 180px', minWidth: 0 }}>
            <RadarChart
              axes={radarAxes}
              series={[{ label: t('ratio'), values: radarValues, color: 'var(--gold)' }]}
              threshold={radarThreshold}
              max={Math.max(1.4, ...radarValues)}
              size={200}
              ariaLabel={t('radarAria')}
            />
            </div>
            <div style={{ flex: '0 1 150px', minWidth: 0 }}>
            <Gauge
              value={avgRatio}
              max={1.4}
              label={t('meanRatio')}
              valueText={avgRatio.toFixed(2)}
              size={150}
              zones={[
                { from: 0, to: 0.75, color: 'var(--rose)' },
                { from: 0.75, to: 1, color: 'var(--gold)' },
                { from: 1, to: 1.4, color: 'var(--teal)' },
              ]}
            />
            </div>
          </div>
        </VizCard>
      ) : null}
      {shadbalaRows.length ? (
        <VizCard title={t('ratiosTitle')} caption={t('ratiosCaption')}>
          <BarList rows={shadbalaRows} max={Math.max(1.4, ...shadbalaRows.map((r) => r.value))} />
        </VizCard>
      ) : null}
      {houseRows.length ? (
        <VizCard title={t('bhavaBala')} caption={t('bhavaBalaCaption')}>
          <BarList rows={houseRows} unit={t('rupaUnit')} />
        </VizCard>
      ) : null}
    </div>
  )
}

function SectionVisuals({
  section,
  chart,
  focusId,
  onSelect,
  showFull,
}: {
  section: HubSection
  chart: ChartOutput
  focusId: string | null
  onSelect: (id: string) => void
  showFull: boolean
}) {
  const t = useTranslations('chartTools.hub')
  const names = useNames()
  if (section.id === 'strength') return <StrengthCharts chart={chart} />

  if (section.id === 'planets') {
    return (
      <div className={styles.vizRow}>
        <PlanetStripViz chart={chart} focusId={focusId} onSelect={onSelect} />
        <ToneBalanceViz section={section} />
      </div>
    )
  }

  if (section.id === 'houses') {
    return (
      <div className={styles.vizRow}>
        <HouseMapViz chart={chart} focusId={focusId} onSelect={onSelect} />
        <ToneBalanceViz section={section} />
      </div>
    )
  }

  if (section.id === 'overview' || section.id === 'rashis' || section.id === 'transit' || section.id === 'dasha' || section.id === 'bharatiya' || section.id === 'yogas300') {
    return (
      <div className={styles.vizRow}>
        <ToneBalanceViz section={section} />
        {showFull && section.id === 'overview' && chart.shadbala?.planets ? (
          <VizCard title={t('glance')} caption={t('glanceCaption')}>
            <BarList
              rows={SHADBALA_AXES
                .map((id) => {
                  const p = chart.shadbala?.planets?.[id]
                  if (!p) return null
                  return {
                    key: id,
                    label: names.graha(id),
                    value: p.ratio,
                    threshold: 1,
                    color: toneFor(Math.min(1.2, p.ratio) / 1.2),
                    valueText: p.ratio.toFixed(2),
                  }
                })
                .filter((r): r is NonNullable<typeof r> => !!r)
                .sort((a, b) => b.value - a.value)
                .slice(0, 5)}
              max={1.4}
            />
          </VizCard>
        ) : null}
      </div>
    )
  }

  return null
}

export function InterpretationHub({ chart, preview }: InterpretationHubProps) {
  const t = useTranslations('chartTools.hub')
  const [active, setActive] = useState<HubSectionId>('overview')
  const [focusId, setFocusId] = useState<string | null>(null)

  // Built on the server for the plan in MongoDB: Free gets the overview preview only.
  const fetched = useReading<InterpretationReading>('interpretation', chart, {}, !preview)
  const reading = preview ?? fetched.data
  const showFull = reading?.full ?? false
  const sections = reading?.sections ?? []
  const section = sections.find((s) => s.id === active) ?? sections[0]

  useEffect(() => {
    setFocusId(null)
  }, [active])

  useEffect(() => {
    if (!showFull && !FREE_SECTION_IDS.includes(active)) {
      setActive('overview')
    }
  }, [showFull, active])

  const visibleItems = useMemo(() => {
    if (!section) return []
    if (showFull || section.id !== 'overview') return section.items
    return section.items.slice(0, FREE_OVERVIEW_LIMIT)
  }, [showFull, section])

  if (!section) {
    return (
      <PanelShell title={t('title')} padding="sm" className="fade-up">
        <div style={{ fontSize: 'var(--text-sm)', color: fetched.error ? 'var(--rose)' : 'var(--text-muted)', padding: '0.75rem 0' }}>
          {fetched.error ?? t('loading')}
        </div>
      </PanelShell>
    )
  }

  const lockedExtra = !showFull && section.id === 'overview'
    ? Math.max(0, section.items.length - FREE_OVERVIEW_LIMIT)
    : 0

  const selectSection = (id: HubSectionId) => {
    if (!showFull && !FREE_SECTION_IDS.includes(id)) return
    setActive(id)
  }

  const toolbar = (
    <div className={styles.tabs} role="tablist" aria-label={t('sectionsAria')}>
      {sections.map((s) => {
        const selected = s.id === section.id
        const locked = !showFull && !FREE_SECTION_IDS.includes(s.id)
        const meta = SECTION_META[s.id]
        const Icon = meta.Icon
        return (
          <button
            key={s.id}
            type="button"
            role="tab"
            aria-selected={selected}
            aria-disabled={locked}
            disabled={locked}
            title={locked ? t('goldUnlocks') : undefined}
            className={`${styles.tab}${selected ? ` ${styles.tabActive}` : ''}`}
            onClick={() => selectSection(s.id)}
            style={locked ? { opacity: 0.55, cursor: 'not-allowed' } : undefined}
          >
            {locked ? <Lock size={11} aria-hidden /> : <Icon size={12} aria-hidden />}
            {s.label}
            {s.items.length ? <span className={styles.tabCount}>{s.items.length}</span> : null}
          </button>
        )
      })}
    </div>
  )

  return (
    <PanelShell title={t('title')} toolbar={toolbar} padding="sm" className="fade-up">
      <div className={styles.root}>
        {!showFull && (
          <div
            style={{
              padding: '0.75rem 1rem',
              background: 'var(--surface-3)',
              borderRadius: 'var(--r-md)',
              border: '1px solid var(--gold-faint)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'flex-start',
              gap: '0.55rem',
            }}
          >
            <div style={{ fontSize: 'var(--text-sm)', color: 'var(--text-secondary)', lineHeight: 1.45 }}>
              <Lock size={14} aria-hidden style={{ verticalAlign: '-2px', marginRight: 6 }} />
              {t('freePreview', { n: FREE_OVERVIEW_LIMIT })}
            </div>
            <Link href="/pricing" style={{ textDecoration: 'none' }}>
              <Button variant="primary" size="sm">{t('viewPlans')}</Button>
            </Link>
          </div>
        )}

        <SectionVisuals
          key={section.id}
          section={section}
          chart={chart}
          focusId={focusId}
          onSelect={setFocusId}
          showFull={showFull}
        />

        <div role="tabpanel" aria-label={section.label} className={styles.panelBody} key={`panel-${section.id}`}>
          <p className={styles.intro}>
            {showFull
              ? section.intro
              : t('previewIntro')}
          </p>
          {visibleItems.length ? (
            <div className={styles.cardGrid}>
              {visibleItems.map((item, idx) => (
                <HubCard
                  key={`${section.id}-${idx}-${item.id}`}
                  item={item}
                  focused={focusId === item.id}
                  onFocus={() => setFocusId(item.id)}
                />
              ))}
            </div>
          ) : (
            <div style={{ fontSize: 'var(--text-sm)', color: 'var(--text-muted)', padding: '0.5rem 0' }}>
              {t('empty')}
            </div>
          )}

          {lockedExtra > 0 ? (
            <PlanGate userPlan="free" required="gold" featureName={t('featureName')}>
              <div className={styles.cardGrid} style={{ marginTop: '0.75rem', minHeight: 120 }}>
                {section.items.slice(FREE_OVERVIEW_LIMIT, FREE_OVERVIEW_LIMIT + 2).map((item, idx) => (
                  <HubCard key={`locked-${idx}-${item.id}`} item={item} />
                ))}
              </div>
            </PlanGate>
          ) : null}
        </div>
      </div>
    </PanelShell>
  )
}
