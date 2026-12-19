'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/dashboard/DashboardInsightCards.tsx
//  Natal-chart dashboard cards: doshas, remedies, divisional
//  charts, and relationship / career highlights
// ─────────────────────────────────────────────────────────────

import React, { useMemo, useState } from 'react'
import type { ChartOutput, Rashi, UserPlan } from '@/types/astrology'
import { ChakraSelector } from '@/features/chakra/ChakraSelector'
import { Link } from '@/i18n/navigation'
import { Lock } from 'lucide-react'
import { planMeetsUiGate } from '@/lib/ui/planGate'
import { vargaText } from '@/lib/engine/vargas'
import type { RelationshipReading } from '@/lib/readings/relationship'
import type { CareerReading } from '@/lib/readings/career'
import { useReading } from '@/hooks/useReading'
import { getDoshaSnapshot, getRemedySnapshot, type DoshaTone } from '@/lib/engine/dashboardInsights'
import { DashCard, DashEmpty, DashNote, DashRow, DashStatusRow, TONE_COLOR, type CardTone } from '@/features/dashboard/DashboardCardShell'
import { useTranslations } from 'next-intl'
import { useLang } from '@/i18n/useLang'
import { termHi } from '@/i18n/jyotish'
import { yogaNameHi } from '@/lib/engine/locale/yogas.hi'

const DOSHA_TONE: Record<DoshaTone, CardTone> = { clear: 'good', watch: 'watch', strong: 'alert' }
const DOSHA_WORD: Record<DoshaTone, 'clear' | 'watch' | 'notable'> = { clear: 'clear', watch: 'watch', strong: 'notable' }

// ── Doshas ───────────────────────────────────────────────────

export function DoshaSnapshotCard({
  chart,
  onOpenDosha,
}: {
  chart: ChartOutput
  onOpenDosha?: () => void
}) {
  const t = useTranslations('chart.insights')
  const { lang, hi } = useLang()
  const snap = useMemo(() => getDoshaSnapshot(chart, lang), [chart, lang])
  if (!snap) {
    return <DashCard title={t('doshaTitle')}><DashEmpty>{t('unavailable')}</DashEmpty></DashCard>
  }
  const shrapIds = new Set(['pitru', 'matru', 'sarpa', 'guru', 'brahmin', 'stri'])
  const coreFlags = snap.flags.filter(f => !shrapIds.has(f.id))
  const shrapFlags = snap.flags.filter(f => shrapIds.has(f.id))
  return (
    <DashCard title={t('doshaTitle')} meta={t('fromLagna')}>
      {coreFlags.map(f => (
        <DashStatusRow
          key={f.id}
          tone={DOSHA_TONE[f.tone]}
          label={f.label}
          status={t(DOSHA_WORD[f.tone])}
          detail={f.detail}
        />
      ))}
      {shrapFlags.length > 0 && (
        <div style={{ marginTop: '0.6rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 2 }}>
            <span style={{ fontSize: 'var(--text-xs)', fontWeight: 600, letterSpacing: 0, textTransform: 'none', color: 'var(--text-gold)' }}>
              {t('shrapDesk')}
            </span>
            {onOpenDosha ? (
              <button
                type="button"
                onClick={onOpenDosha}
                style={{ fontSize: 'var(--text-xs)', border: 'none', background: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: 0 }}
              >
                {t('openFull')}
              </button>
            ) : null}
          </div>
          {shrapFlags.map(f => (
            <DashStatusRow
              key={f.id}
              tone={DOSHA_TONE[f.tone]}
              label={f.label}
              status={t(DOSHA_WORD[f.tone])}
              detail={f.detail}
            />
          ))}
        </div>
      )}
      {snap.maleficYogas.length > 0 && (
        <DashRow label={t('maleficYogas')} tone="watch" value={snap.maleficYogas.map(y => (hi ? yogaNameHi(y.name) : y.name)).join(', ')} />
      )}
      <DashNote>{t('doshaNote')}</DashNote>
    </DashCard>
  )
}

// ── Remedies ─────────────────────────────────────────────────

export function RemediesCard({ chart }: { chart: ChartOutput }) {
  const t = useTranslations('chart.insights')
  const { hi, lang } = useLang()
  const snap = useMemo(() => getRemedySnapshot(chart, Date.now(), lang), [chart, lang])
  if (!snap.moonNakshatra && snap.focus.length === 0) {
    return <DashCard title={t('remediesTitle')}><DashEmpty>{t('unavailable')}</DashEmpty></DashCard>
  }
  const nak = snap.moonNakshatra
  return (
    <DashCard title={t('remediesFull')} meta={nak ? t('moonIn', { name: hi ? termHi(nak.name) : nak.name }) : undefined}>
      {nak && (
        <>
          <DashRow label={t('mantra')} value={nak.remedies.mantra} />
          <DashRow label={t('deity')} value={nak.remedies.deity} />
          <DashRow label={t('colorMetal')} value={`${nak.remedies.color} · ${nak.remedies.metal}`} />
          <DashRow label={t('charity')} value={nak.remedies.charity} />
          <DashRow label={t('fasting')} value={nak.remedies.fasting} />
        </>
      )}
      {snap.focus.map(f => (
        <div key={f.role} style={{ marginTop: '0.5rem' }}>
          <div style={{ fontSize: 'var(--text-xs)', fontWeight: 600, letterSpacing: 0, textTransform: 'none', color: 'var(--text-gold)' }}>
            {f.roleLabel ?? f.role} · {hi ? termHi(f.name) : f.name}
          </div>
          <DashRow label={t('day')} value={f.remedy.day} />
          <DashRow label={t('mantra')} value={f.remedy.mantra} />
          <DashRow label={t('stone')} value={f.remedy.gemstone} />
          <DashRow label={t('give')} value={f.remedy.charity} />
        </div>
      ))}
      <DashNote>
        {t('remediesNote')}
      </DashNote>
    </DashCard>
  )
}

// ── Divisional charts ────────────────────────────────────────

const VARGA_PILLS = ['D9', 'D10', 'D7', 'D12'] as const

export function DivisionalSnapshotCard({ chart }: { chart: ChartOutput }) {
  const t = useTranslations('chart.insights')
  const { lang } = useLang()
  const available = VARGA_PILLS.filter(v => chart.vargas?.[v]?.length)
  const [selected, setSelected] = useState<string>(available[0] ?? 'D9')
  const active = available.includes(selected as (typeof VARGA_PILLS)[number]) ? selected : available[0]

  if (!active) {
    return <DashCard title={t('divisionalTitle')}><DashEmpty>{t('unavailable')}</DashEmpty></DashCard>
  }

  const d1Asc = chart.lagnas.ascRashi as Rashi
  const asc = (chart.vargaLagnas?.[active] as Rashi | undefined) ?? d1Asc
  const meta = vargaText(active, lang)
  const moonNak = chart.grahas.find(g => g.id === 'Mo')?.nakshatraIndex ?? 0

  return (
    <DashCard title={t('divisionalTitle')} meta={meta ? `${active} · ${meta.full}` : active}>
      <div role="tablist" aria-label={t('divisionalTabs')} style={{ display: 'flex', gap: '0.3rem', marginBottom: '0.4rem', flexWrap: 'wrap' }}>
        {available.map(v => {
          const on = v === active
          return (
            <button
              key={v}
              type="button"
              role="tab"
              aria-selected={on}
              onClick={() => setSelected(v)}
              style={{
                height: 24,
                padding: '0 0.6rem',
                fontSize: 'var(--text-xs)',
                borderRadius: 999,
                border: `1px solid ${on ? 'var(--gold)' : 'var(--border-soft)'}`,
                background: on ? 'var(--gold-faint)' : 'transparent',
                color: on ? 'var(--text-gold)' : 'var(--text-muted)',
                fontWeight: on ? 700 : 500,
                cursor: 'pointer',
              }}
            >
              {v}
            </button>
          )
        })}
      </div>
      <div style={{ display: 'flex', justifyContent: 'center', maxWidth: '100%', overflow: 'hidden' }}>
        <ChakraSelector
          ascRashi={asc}
          grahas={chart.vargas?.[active] ?? []}
          vargaName={active}
          moonNakIndex={moonNak}
          defaultStyle="north"
          size={240}
          hideInternalSettingsToggle
        />
      </div>
      {meta && <DashNote>{meta.topic}</DashNote>}
    </DashCard>
  )
}

// ── Relationship & career highlights (Gold) ──────────────────

const TONE_OF: Record<'supportive' | 'caution' | 'mixed', CardTone> = { supportive: 'good', caution: 'alert', mixed: 'watch' }

function LockedPlaceholder() {
  const bar = (w: string) => <div style={{ height: 8, width: w, borderRadius: 4, background: 'var(--surface-3)', marginBottom: 8 }} />
  return (
    <div style={{ padding: '0.4rem 0' }}>
      {bar('70%')}{bar('95%')}{bar('55%')}{bar('85%')}{bar('60%')}
    </div>
  )
}

function LifeHighlightsBody({ chart, onOpenRelationship, onOpenCareer }: {
  chart: ChartOutput
  onOpenRelationship?: () => void
  onOpenCareer?: () => void
}) {
  const t = useTranslations('chart.insights')
  // Free gets the server's teaser of each reading (headline, scores, dominant planet); Gold the full one.
  const marriageReading = useReading<RelationshipReading>('relationship', chart)
  const marriage = marriageReading.data?.married ?? null
  // Free has no bond style: show the summary's first sentence instead, to keep the card short.
  const bondLine = marriageReading.data?.full ? marriageReading.data.married?.bondStyle : marriage?.summary.split(/(?<=[.।])\s/)[0]
  const careerReading = useReading<CareerReading>('career', chart)
  const career = careerReading.data?.method ?? null
  const d10 = careerReading.data?.full ? careerReading.data.method?.d10 ?? null : null
  const link = (label: string, fn?: () => void) =>
    fn ? (
      <button type="button" onClick={fn} style={{ fontSize: 'var(--text-xs)', border: 'none', background: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: 0 }}>
        {label}
      </button>
    ) : null

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
      <section>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
          <span style={{ fontSize: 'var(--text-xs)', fontWeight: 600, letterSpacing: 0, textTransform: 'none', color: 'var(--text-gold)' }}>{t('relationship')}</span>
          {link(t('open'), onOpenRelationship)}
        </div>
        {marriage ? (
          <>
            <div style={{ fontSize: 'var(--text-xs)', fontWeight: 650, color: 'var(--text-primary)', margin: '0.2rem 0' }}>{marriage.headline}</div>
            {bondLine && <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-secondary)', lineHeight: 1.45 }}>{bondLine}</div>}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.3rem 0.65rem', marginTop: '0.4rem' }}>
              {marriage.dimensions.map(d => (
                <div key={d.id} title={d.summary}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 'var(--text-xs)', color: 'var(--text-secondary)' }}>
                    <span>{d.label}</span>
                    <span style={{ fontFamily: 'var(--font-mono)', color: 'var(--text-gold)' }}>{d.score.toFixed(1)}</span>
                  </div>
                  <div style={{ height: 3, background: 'var(--surface-3)', borderRadius: 2, overflow: 'hidden' }}>
                    <div style={{ height: '100%', width: `${Math.max(0, Math.min(10, d.score)) * 10}%`, background: 'var(--gold)' }} />
                  </div>
                </div>
              ))}
            </div>
          </>
        ) : marriageReading.loading ? <LockedPlaceholder /> : <DashEmpty>{t('unavailableShort')}</DashEmpty>}
      </section>

      <section style={{ borderTop: '1px solid var(--border-soft)', paddingTop: '0.5rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
          <span style={{ fontSize: 'var(--text-xs)', fontWeight: 600, letterSpacing: 0, textTransform: 'none', color: 'var(--text-gold)' }}>{t('career')}</span>
          {link(t('open'), onOpenCareer)}
        </div>
        {career ? (
          <>
            <div style={{ fontSize: 'var(--text-xs)', fontWeight: 650, color: 'var(--text-primary)', margin: '0.2rem 0' }}>{career.headline}</div>
            <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-secondary)', lineHeight: 1.45 }}>
              <strong>{career.dominant.planet}.</strong> {career.dominant.principle}
            </div>
            {d10 && (
              <div style={{ marginTop: '0.35rem', fontSize: 'var(--text-xs)', color: TONE_COLOR[TONE_OF[d10.tone]] }}>
                {t('d10', { verdict: d10.verdict })}
              </div>
            )}
          </>
        ) : careerReading.loading ? <LockedPlaceholder /> : <DashEmpty>{t('unavailableShort')}</DashEmpty>}
      </section>
    </div>
  )
}

export function LifeHighlightsCard({ chart, userPlan = 'free', onOpenRelationship, onOpenCareer }: {
  chart: ChartOutput
  userPlan?: UserPlan
  onOpenRelationship?: () => void
  onOpenCareer?: () => void
}) {
  // Free sees the server-trimmed teaser of both readings (no Gold text reaches the page),
  // with a link to the full readings on Gold.
  const t = useTranslations('chart.insights')
  const unlocked = planMeetsUiGate(userPlan, 'gold')
  return (
    <DashCard title={t('lifeTitle')}>
      <LifeHighlightsBody chart={chart} onOpenRelationship={onOpenRelationship} onOpenCareer={onOpenCareer} />
      {!unlocked && (
        <Link href="/pricing" data-upgrade-source="life_highlights"
          style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', marginTop: '0.55rem', fontSize: 'var(--text-xs)', color: 'var(--text-gold)' }}>
          <Lock size={11} aria-hidden />{t('lifeGold')}
        </Link>
      )}
    </DashCard>
  )
}
