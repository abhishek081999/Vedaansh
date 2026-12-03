'use client'
// Moon panel building blocks (kalas section, possession strip, pills) and constants.
import React from 'react'
import { BookOpen, Brain, Flame, ListChecks, Moon as MoonIcon, Sparkles } from 'lucide-react'
import type { ChartOutput, UserPlan } from '@/types/astrology'
import type { MoonKalaDef } from '@/lib/engine/moonKalasManas'
import { useTranslations } from 'next-intl'

export type SubTab = 'overview' | 'foundations' | 'kalas' | 'manas' | 'analysis' | 'pastlife'

export type KalaView = 'both' | 'chandra' | 'tripura'

export const SUB_TABS: { id: SubTab; label: string; short: string; Icon: typeof MoonIcon; free?: boolean }[] = [
  { id: 'overview', label: 'Overview', short: 'Overview', Icon: MoonIcon, free: true },
  { id: 'foundations', label: 'Foundations', short: 'Basics', Icon: BookOpen },
  { id: 'kalas', label: '16 Kalas', short: 'Kalas', Icon: Sparkles },
  { id: 'manas', label: 'Seven Manas', short: 'Manas', Icon: Brain },
  { id: 'analysis', label: 'Chart Analysis', short: 'Analysis', Icon: ListChecks },
  { id: 'pastlife', label: 'Past Life & Grahan', short: 'Past Life', Icon: Flame },
]

export interface MoonKalasManasPanelProps {
  chart: ChartOutput
  userPlan?: UserPlan
}

export function PossessionStrip({
  count,
  leading,
  mode,
}: {
  count: number
  leading: number
  mode: 'accumulated' | 'none'
}) {
  const t = useTranslations('planetsA.moon')
  return (
    <div style={{ marginTop: '0.7rem' }}>
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        fontSize: '0.58rem',
        color: 'var(--text-muted)',
        marginBottom: 4,
        fontWeight: 600,
        letterSpacing: 0,
        textTransform: 'none',
      }}>
        <span>{mode === 'accumulated' ? t('stripAcc') : t('stripNone')}</span>
        <span>{count}/16</span>
      </div>
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(16, minmax(0, 1fr))',
        gap: 3,
      }}
        aria-label={count > 0 ? t('possessedAria', { n: count }) : t('noneAria')}
      >
        {Array.from({ length: 16 }, (_, i) => {
          const n = i + 1
          const on = n <= count
          const lead = count > 0 && n === leading
          return (
            <div
              key={n}
              title={t('kalaTitle', { n })}
              style={{
                height: 10,
                borderRadius: 2,
                background: lead
                  ? 'var(--gold)'
                  : on
                    ? 'var(--teal)'
                    : 'var(--surface-3)',
                border: `1px solid ${lead ? 'var(--gold)' : on ? 'transparent' : 'var(--border-soft)'}`,
              }}
            />
          )
        })}
      </div>
      <div style={{
        display: 'flex',
        gap: '0.85rem',
        marginTop: 6,
        fontSize: '0.58rem',
        color: 'var(--text-muted)',
        flexWrap: 'wrap',
      }}>
        <span><i style={{ display: 'inline-block', width: 8, height: 8, background: 'var(--teal)', borderRadius: 1, marginRight: 4 }} />{t('yours')}</span>
        <span><i style={{ display: 'inline-block', width: 8, height: 8, background: 'var(--gold)', borderRadius: 1, marginRight: 4 }} />{t('leadingEdge')}</span>
        <span><i style={{ display: 'inline-block', width: 8, height: 8, background: 'var(--surface-3)', border: '1px solid var(--border-soft)', borderRadius: 1, marginRight: 4 }} />{t('notYet')}</span>
      </div>
    </div>
  )
}

export function PossessedList({
  title,
  items,
  leadingNumber,
  total,
}: {
  title: string
  items: MoonKalaDef[]
  leadingNumber: number
  total: number
}) {
  const t = useTranslations('planetsA.moon')
  return (
    <div style={{
      padding: '0.65rem 0.7rem',
      borderRadius: 'var(--r-md)',
      background: 'var(--surface-3)',
      border: '1px solid var(--border-soft)',
    }}>
      <div style={{
        fontSize: '0.55rem',
        fontWeight: 600,
        letterSpacing: 0,
        textTransform: 'none',
        color: 'var(--text-muted)',
        marginBottom: '0.45rem',
      }}>
        {title} · {items.length}/{total}
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        {items.map(k => {
          const lead = k.number === leadingNumber
          return (
            <div
              key={k.number}
              style={{
                padding: '0.45rem 0.5rem',
                borderRadius: 'var(--r-sm)',
                background: lead ? 'var(--gold-faint)' : 'var(--surface-2)',
                border: lead
                  ? '1px solid color-mix(in srgb, var(--gold) 40%, transparent)'
                  : '1px solid var(--border-soft)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
                <span style={{
                  minWidth: 22,
                  fontSize: '0.65rem',
                  fontWeight: 600,
                  color: lead ? 'var(--text-gold)' : 'var(--teal)',
                }}>
                  {k.number}.
                </span>
                <span style={{
                  flex: 1,
                  fontSize: '0.78rem',
                  fontWeight: 600,
                  color: lead ? 'var(--text-gold)' : 'var(--text-primary)',
                }}>
                  {k.name}
                </span>
                {lead && (
                  <span style={{ fontSize: '0.52rem', fontWeight: 600, color: 'var(--text-gold)', letterSpacing: 0 }}>
                    {t('lead')}
                  </span>
                )}
              </div>
              <p style={{
                margin: '0.3rem 0 0',
                paddingLeft: 30,
                fontSize: '0.68rem',
                color: 'var(--text-secondary)',
                lineHeight: 1.45,
              }}>
                {k.meaning}
              </p>
            </div>
          )
        })}
      </div>
    </div>
  )
}

export function KalasSection({
  kalaView,
  setKalaView,
  chandraKalas,
  tripuraKalas,
  activeChandra,
  activeTripura,
  possessedCount,
  possessionMode,
  possessionSummary,
  possessionTitle,
  paksha,
  chandraNote,
  tripuraNote,
  worshipNote,
}: {
  kalaView: KalaView
  setKalaView: (s: KalaView) => void
  chandraKalas: MoonKalaDef[]
  tripuraKalas: MoonKalaDef[]
  activeChandra: MoonKalaDef
  activeTripura: MoonKalaDef
  possessedCount: number
  possessionMode: 'accumulated' | 'none'
  possessionSummary: string
  possessionTitle: string
  paksha: 'shukla' | 'krishna'
  chandraNote: string
  tripuraNote: string
  worshipNote: string
}) {
  const t = useTranslations('planetsA.moon')
  const hasKalas = possessedCount > 0
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
      <Card>
        <Label>{possessionMode === 'accumulated' ? t('possessedAtBirth') : t('noneAtBirth')}</Label>
        <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.1rem', fontWeight: 600, color: 'var(--text-gold)' }}>
          {possessionTitle}
        </div>
        <p style={{ margin: '0.4rem 0 0', fontSize: '0.74rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
          {possessionSummary}
        </p>
        <PossessionStrip
          count={possessedCount}
          leading={hasKalas ? activeChandra.number : 0}
          mode={possessionMode}
        />
        <p style={{ margin: '0.55rem 0 0', fontSize: '0.68rem', color: 'var(--text-muted)', lineHeight: 1.45 }}>
          {paksha === 'shukla' ? t('shuklaAcc') : t('krishnaNone')}
          {hasKalas && t('leadingPair', { cn: activeChandra.number, cname: activeChandra.name, tn: activeTripura.number, tname: activeTripura.name })}
        </p>
      </Card>

      <div
        role="tablist"
        aria-label={t('kalaDisplay')}
        style={{
          display: 'inline-flex',
          alignSelf: 'flex-start',
          gap: 3,
          background: 'var(--surface-3)',
          borderRadius: 'var(--r-md)',
          padding: 3,
          border: '1px solid var(--border-soft)',
          flexWrap: 'wrap',
        }}
      >
        {([
          { id: 'both' as const, label: t('both') },
          { id: 'chandra' as const, label: t('chandraOnly') },
          { id: 'tripura' as const, label: t('tripuraOnly') },
        ]).map(opt => {
          const on = kalaView === opt.id
          return (
            <button
              key={opt.id}
              type="button"
              role="tab"
              aria-selected={on}
              onClick={() => setKalaView(opt.id)}
              style={{
                padding: '0.4rem 0.7rem',
                border: 'none',
                borderRadius: 'calc(var(--r-md) - 2px)',
                cursor: 'pointer',
                background: on ? 'var(--surface-1)' : 'transparent',
                color: on ? 'var(--text-gold)' : 'var(--text-muted)',
                fontWeight: on ? 700 : 500,
                fontSize: '0.7rem',
              }}
            >
              {opt.label}
            </button>
          )
        })}
      </div>

      {kalaView === 'both' && (
        <>
          <p style={{ margin: 0, fontSize: '0.74rem', color: 'var(--text-muted)', lineHeight: 1.45 }}>
            {t('bothIntro')}
            {chandraNote} {tripuraNote}
          </p>
          <div style={{
            border: '1px solid var(--border-soft)',
            borderRadius: 'var(--r-md)',
            overflow: 'hidden',
            background: 'var(--surface-2)',
          }}>
            <div style={{
              display: 'grid',
              gridTemplateColumns: '48px 1fr 1fr 72px',
              gap: 0,
              padding: '0.5rem 0.7rem',
              background: 'var(--surface-3)',
              borderBottom: '1px solid var(--border-soft)',
              fontSize: '0.55rem',
              fontWeight: 600,
              letterSpacing: 0,
              textTransform: 'none',
              color: 'var(--text-muted)',
            }}>
              <span>#</span>
              <span>{t('colChandra')}</span>
              <span>{t('colTripura')}</span>
              <span>{t('colStatus')}</span>
            </div>
            {chandraKalas.map((ck, i) => {
              const tk = tripuraKalas[i]
              const possessed = hasKalas && ck.number <= possessedCount
              const isLeading = hasKalas && ck.number === activeChandra.number
              return (
                <div
                  key={ck.number}
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '48px 1fr 1fr 72px',
                    gap: 0,
                    padding: '0.55rem 0.7rem',
                    borderTop: i === 0 ? 'none' : '1px solid var(--border-soft)',
                    background: isLeading
                      ? 'var(--gold-faint)'
                      : possessed
                        ? 'rgba(78,205,196,0.06)'
                        : 'transparent',
                    opacity: possessed || isLeading ? 1 : 0.42,
                    alignItems: 'start',
                  }}
                >
                  <div style={{
                    fontWeight: 600,
                    fontSize: '0.8rem',
                    color: isLeading ? 'var(--text-gold)' : possessed ? 'var(--teal)' : 'var(--text-muted)',
                  }}>
                    {ck.number}
                    <div style={{ fontSize: '0.52rem', fontWeight: 600, color: 'var(--text-muted)', marginTop: 2 }}>
                      {ck.fromDeg}°
                    </div>
                  </div>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: '0.78rem', color: 'var(--text-primary)' }}>{ck.name}</div>
                    <div style={{ fontSize: '0.64rem', color: 'var(--text-secondary)', lineHeight: 1.4, marginTop: 2 }}>
                      {ck.meaning}
                    </div>
                  </div>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: '0.78rem', color: 'var(--text-primary)' }}>{tk.name}</div>
                    <div style={{ fontSize: '0.64rem', color: 'var(--text-secondary)', lineHeight: 1.4, marginTop: 2 }}>
                      {tk.meaning}
                    </div>
                  </div>
                  <div style={{
                    fontSize: '0.58rem',
                    fontWeight: 600,
                    letterSpacing: 0,
                    color: isLeading ? 'var(--text-gold)' : possessed ? 'var(--teal)' : 'var(--text-muted)',
                    paddingTop: 2,
                  }}>
                    {isLeading ? t('lead') : possessed ? t('yoursCaps') : '—'}
                  </div>
                </div>
              )
            })}
          </div>
        </>
      )}

      {kalaView !== 'both' && (
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))',
          gap: '0.55rem',
        }}>
          {(kalaView === 'chandra' ? chandraKalas : tripuraKalas).map(k => {
            const possessed = hasKalas && k.number <= possessedCount
            const leading = kalaView === 'chandra' ? activeChandra : activeTripura
            const isLeading = hasKalas && k.number === leading.number
            return (
              <div
                key={`${kalaView}-${k.number}`}
                style={{
                  padding: '0.65rem 0.7rem',
                  borderRadius: 'var(--r-md)',
                  border: `1px solid ${isLeading ? 'var(--gold)' : possessed ? 'color-mix(in srgb, var(--teal) 35%, var(--border))' : 'var(--border-soft)'}`,
                  background: isLeading
                    ? 'var(--gold-faint)'
                    : possessed
                      ? 'rgba(78,205,196,0.08)'
                      : 'var(--surface-1)',
                  opacity: possessed || isLeading ? 1 : 0.45,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 6 }}>
                  <span style={{
                    fontWeight: 600,
                    fontSize: '0.78rem',
                    color: isLeading ? 'var(--text-gold)' : possessed ? 'var(--teal)' : 'var(--text-muted)',
                  }}>
                    {k.number}. {k.name}
                    {isLeading && <span style={{ fontSize: '0.55rem', marginLeft: 6 }}>{t('lead')}</span>}
                    {!isLeading && possessed && <span style={{ fontSize: '0.55rem', marginLeft: 6 }}>{t('yoursCaps')}</span>}
                  </span>
                  <span style={{ fontSize: '0.58rem', color: 'var(--text-muted)' }}>{k.fromDeg}°</span>
                </div>
                <div style={{ fontSize: '0.68rem', color: 'var(--text-secondary)', marginTop: 4, lineHeight: 1.4 }}>
                  {k.meaning}
                </div>
              </div>
            )
          })}
        </div>
      )}

      <Card>
        <Label>{t('worship')}</Label>
        <p style={{ margin: 0, fontSize: '0.76rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
          {worshipNote}
        </p>
      </Card>
    </div>
  )
}

export function Pill({
  children,
  gold,
  teal,
  warn,
}: {
  children: React.ReactNode
  gold?: boolean
  teal?: boolean
  warn?: boolean
}) {
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        padding: '0.22rem 0.5rem',
        borderRadius: 'var(--r-md)',
        border: '1px solid var(--border)',
        background: gold
          ? 'var(--gold-faint)'
          : warn
            ? 'rgba(224,123,142,0.1)'
            : teal
              ? 'rgba(78,205,196,0.1)'
              : 'var(--surface-2)',
        color: gold
          ? 'var(--text-gold)'
          : warn
            ? 'var(--rose)'
            : teal
              ? 'var(--teal)'
              : 'var(--text-secondary)',
        fontSize: '0.65rem',
        fontWeight: 600,
      }}
    >
      {children}
    </span>
  )
}

export function Card({ children }: { children: React.ReactNode }) {
  return (
    <div style={{
      padding: '0.85rem',
      borderRadius: 'var(--r-md)',
      border: '1px solid var(--border-soft)',
      background: 'var(--surface-2)',
    }}>
      {children}
    </div>
  )
}

export function Label({ children }: { children: React.ReactNode }) {
  return (
    <div style={{
      fontSize: '0.55rem',
      fontWeight: 600,
      letterSpacing: 0,
      textTransform: 'none',
      color: 'var(--text-muted)',
      marginBottom: '0.35rem',
    }}>
      {children}
    </div>
  )
}
