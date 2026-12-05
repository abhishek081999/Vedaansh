'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/finance/financeUi.tsx
//  Small pieces the finance panels share: band colours and badges,
//  planet / sign names, dates and the "Show data" factor table.
//  Engine types only (the finance engine is server-only).
// ─────────────────────────────────────────────────────────────

import React from 'react'
import { useTranslations } from 'next-intl'
import { useLang } from '@/i18n/useLang'
import { grahaName, rashiName } from '@/i18n/jyotish'
import { GRAHA_NAMES, RASHI_NAMES, type GrahaId, type Rashi } from '@/types/astrology'
import type { Band, Factor } from '@/lib/engine/finance/types'
import type { SourceRef } from '@/lib/engine/finance/sources'
import { cn } from '@/lib/ui/cn'
import css from './FinanceDesk.module.css'

export const BAND_COLOR: Record<Band, string> = {
  strong: 'var(--gold)',
  supportive: 'var(--teal)',
  mixed: 'var(--text-muted)',
  weak: 'var(--rose)',
}

/** Bands on a 1–4 scale for the radar and meters; never shown as a number. */
export const BAND_LEVEL: Record<Band, number> = { weak: 1, mixed: 2, supportive: 3, strong: 4 }

const BAND_CLASS: Record<Band, string> = {
  strong: css.bandStrong,
  supportive: css.bandSupportive,
  mixed: css.bandMixed,
  weak: css.bandWeak,
}

export function BandBadge({ band }: { band: Band }) {
  const t = useTranslations('finance.band')
  return <span className={cn(css.badge, BAND_CLASS[band])}>{t(band)}</span>
}

export function bandClass(band: Band): string {
  return BAND_CLASS[band]
}

/** Localised planet and sign names, and a date formatter, for the current language. */
export function useNames() {
  const { lang, tag } = useLang()
  const g = (id: GrahaId | string) => grahaName(id as GrahaId, lang, GRAHA_NAMES[id as GrahaId] ?? id)
  const r = (n: Rashi | number) => rashiName(n as Rashi, lang, RASHI_NAMES[n as Rashi] ?? String(n))
  const list = (ids: readonly (GrahaId | string)[], none = '—') => (ids.length ? ids.map(g).join(', ') : none)
  const date = (iso: string) => new Date(iso).toLocaleDateString(tag, { year: 'numeric', month: 'short' })
  const day = (iso: string) => new Date(iso).toLocaleDateString(tag, { year: 'numeric', month: 'short', day: 'numeric' })
  const month = (ym: string) => new Date(`${ym}-15T12:00:00Z`).toLocaleDateString(tag, { year: '2-digit', month: 'short' })
  return { g, r, list, date, day, month }
}

export function useSourceLabel() {
  const t = useTranslations('finance.source')
  return (ref: SourceRef) => (ref.where ? `${t(ref.source)} — ${ref.where}` : t(ref.source))
}

function signed(w: number): string {
  if (w === 0) return '0'
  return `${w > 0 ? '+' : '−'}${Math.abs(w)}`
}

/** Collapsible raw table of factors: rule, weight, source (and method, when given). */
export function FactorTable<F extends Pick<Factor, 'id' | 'text' | 'weight' | 'refs'>>({ factors, from }: { factors: readonly F[]; from?: (f: F) => string }) {
  const t = useTranslations('finance.data')
  const source = useSourceLabel()
  return (
    <details className={css.data}>
      <summary>{t('show')}</summary>
      {factors.length === 0 ? (
        <p className={css.muted}>{t('empty')}</p>
      ) : (
        <div className={css.tableWrap}>
          <table className={css.table}>
            <thead>
              <tr>
                <th scope="col">{t('rule')}</th>
                {from ? <th scope="col">{t('from')}</th> : null}
                <th scope="col" className={css.num}>{t('weight')}</th>
                <th scope="col">{t('source')}</th>
              </tr>
            </thead>
            <tbody>
              {factors.map((f, i) => (
                <tr key={`${f.id}-${i}`}>
                  <td>{f.text}</td>
                  {from ? <td>{from(f)}</td> : null}
                  <td className={cn(css.num, f.weight > 0 ? css.plus : f.weight < 0 ? css.minus : undefined)}>{signed(f.weight)}</td>
                  <td className={css.muted}>{f.refs.map(source).join('; ')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </details>
  )
}

/** Panel shell: heading, caption, optional action to light its houses on the chart. */
export function Panel({
  id,
  title,
  caption,
  aside,
  children,
}: {
  id: string
  title: string
  caption?: string
  aside?: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <section id={id} className={css.panel} aria-labelledby={`${id}-h`}>
      <header className={css.panelHead}>
        <div>
          <h2 id={`${id}-h`} className={css.panelTitle}>{title}</h2>
          {caption ? <p className={css.caption}>{caption}</p> : null}
        </div>
        {aside}
      </header>
      {children}
    </section>
  )
}
