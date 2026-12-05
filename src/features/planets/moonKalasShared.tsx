'use client'
// Moon panel building blocks (kalas section, possession strip, pills) and constants.
import React from 'react'
import { BookOpen, Brain, Flame, ListChecks, Moon as MoonIcon, Sparkles } from 'lucide-react'
import type { ChartOutput, UserPlan } from '@/types/astrology'
import type { MoonKalaDef } from '@/lib/engine/moonKalasManas'
import { useTranslations } from 'next-intl'
import { cn } from '@/lib/ui/cn'
import css from './moonKalasShared.module.css'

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
    <div className={css.strip}>
      <div className={css.stripHead}>
        <span>{mode === 'accumulated' ? t('stripAcc') : t('stripNone')}</span>
        <span>{count}/16</span>
      </div>
      <div className={css.stripGrid}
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
              className={cn(css.cell, lead ? css.cellLead : on && css.cellOn)}
            />
          )
        })}
      </div>
      <div className={css.legend}>
        <span><i className={cn(css.swatch, css.swatchOn)} />{t('yours')}</span>
        <span><i className={cn(css.swatch, css.swatchLead)} />{t('leadingEdge')}</span>
        <span><i className={cn(css.swatch, css.swatchOff)} />{t('notYet')}</span>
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
    <div className={css.listBox}>
      <div className={css.listTitle}>
        {title} · {items.length}/{total}
      </div>
      <div className={css.listItems}>
        {items.map(k => {
          const lead = k.number === leadingNumber
          return (
            <div key={k.number} className={cn(css.listItem, lead && css.listItemLead)}>
              <div className={css.listHead}>
                <span className={css.listNum}>
                  {k.number}.
                </span>
                <span className={css.listName}>
                  {k.name}
                </span>
                {lead && (
                  <span className={css.leadTag}>
                    {t('lead')}
                  </span>
                )}
              </div>
              <p className={css.listMeaning}>
                {k.meaning}
              </p>
            </div>
          )
        })}
      </div>
    </div>
  )
}

/** Status class for a kala: leading beats possessed beats neither. */
function statusClass(isLeading: boolean, possessed: boolean) {
  return cn(css.status, isLeading ? css.statusLead : possessed && css.statusYours)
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
    <div className={css.section}>
      <Card>
        <Label>{possessionMode === 'accumulated' ? t('possessedAtBirth') : t('noneAtBirth')}</Label>
        <div className={css.possessionTitle}>
          {possessionTitle}
        </div>
        <p className={css.summary}>
          {possessionSummary}
        </p>
        <PossessionStrip
          count={possessedCount}
          leading={hasKalas ? activeChandra.number : 0}
          mode={possessionMode}
        />
        <p className={css.pakshaNote}>
          {paksha === 'shukla' ? t('shuklaAcc') : t('krishnaNone')}
          {hasKalas && t('leadingPair', { cn: activeChandra.number, cname: activeChandra.name, tn: activeTripura.number, tname: activeTripura.name })}
        </p>
      </Card>

      <div
        role="tablist"
        aria-label={t('kalaDisplay')}
        className={css.views}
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
              className={cn(css.viewBtn, on && css.viewBtnOn)}
            >
              {opt.label}
            </button>
          )
        })}
      </div>

      {kalaView === 'both' && (
        <>
          <p className={css.bothIntro}>
            {t('bothIntro')}
            {chandraNote} {tripuraNote}
          </p>
          <div className={css.table}>
            <div className={css.tableHead}>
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
                  className={cn(css.tableRow, i === 0 && css.firstRow, isLeading ? css.rowLead : possessed && css.rowYours)}
                >
                  <div className={cn(css.rowNum, statusClass(isLeading, possessed))}>
                    {ck.number}
                    <div className={css.rowDeg}>
                      {ck.fromDeg}°
                    </div>
                  </div>
                  <div>
                    <div className={css.kalaName}>{ck.name}</div>
                    <div className={css.kalaMeaning}>
                      {ck.meaning}
                    </div>
                  </div>
                  <div>
                    <div className={css.kalaName}>{tk.name}</div>
                    <div className={css.kalaMeaning}>
                      {tk.meaning}
                    </div>
                  </div>
                  <div className={cn(css.rowStatus, statusClass(isLeading, possessed))}>
                    {isLeading ? t('lead') : possessed ? t('yoursCaps') : '—'}
                  </div>
                </div>
              )
            })}
          </div>
        </>
      )}

      {kalaView !== 'both' && (
        <div className={css.kalaGrid}>
          {(kalaView === 'chandra' ? chandraKalas : tripuraKalas).map(k => {
            const possessed = hasKalas && k.number <= possessedCount
            const leading = kalaView === 'chandra' ? activeChandra : activeTripura
            const isLeading = hasKalas && k.number === leading.number
            return (
              <div
                key={`${kalaView}-${k.number}`}
                className={cn(css.kalaCard, isLeading ? css.kalaCardLead : possessed && css.kalaCardYours)}
              >
                <div className={css.kalaCardHead}>
                  <span className={cn(css.kalaCardName, statusClass(isLeading, possessed))}>
                    {k.number}. {k.name}
                    {isLeading && <span className={css.kalaTag}>{t('lead')}</span>}
                    {!isLeading && possessed && <span className={css.kalaTag}>{t('yoursCaps')}</span>}
                  </span>
                  <span className={css.kalaDeg}>{k.fromDeg}°</span>
                </div>
                <div className={css.kalaCardMeaning}>
                  {k.meaning}
                </div>
              </div>
            )
          })}
        </div>
      )}

      <Card>
        <Label>{t('worship')}</Label>
        <p className={css.worship}>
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
    <span className={cn(css.pill, teal && css.pillTeal, warn && css.pillWarn, gold && css.pillGold)}>
      {children}
    </span>
  )
}

export function Card({ children }: { children: React.ReactNode }) {
  return (
    <div className={css.card}>
      {children}
    </div>
  )
}

export function Label({ children }: { children: React.ReactNode }) {
  return (
    <div className={css.label}>
      {children}
    </div>
  )
}
