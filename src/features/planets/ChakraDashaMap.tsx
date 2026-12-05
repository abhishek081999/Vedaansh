'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/planets/ChakraDashaMap.tsx
//  Lifetime chakra map: one band per Vimshottari Mahadasha, striped in
//  the colours of the chakras its lord activates, with a "now" marker
//  and a list below. Gold opens each Mahadasha into its Antardashas;
//  Free gets the Mahadasha rows only (antars arrive empty).
// ─────────────────────────────────────────────────────────────

import { Lock } from 'lucide-react'
import type { useTranslations } from 'next-intl'
import type { ChakraDashaMaha, ChakraDashaPeriod, ChakraId } from '@/lib/engine/sevenChakras'
import { cn } from '@/lib/ui/cn'
import { CHAKRA_HUE } from './chakraVisuals'
import css from './SevenChakrasPanel.module.css'

type T = ReturnType<typeof useTranslations>

const W = 720
const BAND_Y = 18
const BAND_H = 30
const SPAN_YEARS = 100
const YEAR_MS = 365.25 * 86_400_000

interface Props {
  map: readonly ChakraDashaMaha[]
  /** Birth instant (ms); ages count from here, not from the first dasha's start. */
  birth: number
  /** ISO date the reading is for; marks "now". */
  at: string
  full: boolean
  nameOf: (id: ChakraId) => string
  onSelect: (id: ChakraId) => void
  t: T
  locale: string
}

export function ChakraDashaMap({ map, birth, at, full, nameOf, onSelect, t, locale }: Props) {
  if (map.length === 0) return null
  const endAll = birth + SPAN_YEARS * YEAR_MS
  const x = (ms: number) => ((Math.min(Math.max(ms, birth), endAll) - birth) / (endAll - birth)) * W
  const now = new Date(at).getTime()
  // The first Mahadasha began before birth; show it from the birth year.
  const year = (iso: string) => new Date(Math.max(new Date(iso).getTime(), birth)).getFullYear()
  const monthYear = (iso: string) =>
    new Intl.DateTimeFormat(locale, { month: 'short', year: 'numeric' }).format(new Date(iso))
  const shown = map.filter(m => new Date(m.start).getTime() < endAll)

  return (
    <section className={css.card}>
      <h4 className={css.cardTitle}>{t('dashaMapTitle')}</h4>
      <p className={css.muted}>{t('dashaMapHint')}</p>

      <div className={css.dashaScroll}>
        <svg viewBox={`0 0 ${W} 72`} className={css.dashaBand} role="img" aria-label={t('dashaMapTitle')}>
          {shown.map(m => {
            const x0 = x(new Date(m.start).getTime())
            const x1 = x(new Date(m.end).getTime())
            const w = Math.max(0, x1 - x0)
            const stripes = m.chakras.length || 1
            const h = BAND_H / stripes
            return (
              <g key={m.start}>
                {m.chakras.length === 0 ? (
                  <rect x={x0} y={BAND_Y} width={w} height={BAND_H} fill="var(--surface-3)" />
                ) : m.chakras.map((c, i) => (
                  <rect key={c} x={x0} y={BAND_Y + i * h} width={w} height={h} fill={CHAKRA_HUE[c]} opacity={0.85} />
                ))}
                <line x1={x0} x2={x0} y1={BAND_Y} y2={BAND_Y + BAND_H} stroke="var(--surface-1, #000)" strokeWidth={1.5} />
                {w >= 22 && (
                  <text x={x0 + w / 2} y={BAND_Y - 5} textAnchor="middle" fontSize={10} fill="var(--text-secondary)">
                    {w >= 64 ? m.lordName : m.lord}
                  </text>
                )}
                {m.current && (
                  <rect x={x0 + 1} y={BAND_Y - 1} width={Math.max(0, w - 2)} height={BAND_H + 2} fill="none" stroke="var(--text-primary)" strokeWidth={1.5} rx={2} />
                )}
              </g>
            )
          })}
          {now > birth && now < endAll && (
            <g>
              <line x1={x(now)} x2={x(now)} y1={BAND_Y - 2} y2={BAND_Y + BAND_H + 6} stroke="var(--gold)" strokeWidth={2} />
              <text x={x(now)} y={BAND_Y + BAND_H + 17} textAnchor="middle" fontSize={10} fontWeight={700} fill="var(--gold)">
                {t('nowLabel')}
              </text>
            </g>
          )}
          {Array.from({ length: SPAN_YEARS / 10 + 1 }, (_, i) => i * 10).map(age => (
            <text
              key={age}
              x={Math.min(W - 8, Math.max(8, (age / SPAN_YEARS) * W))}
              y={70}
              textAnchor="middle"
              fontSize={9}
              fill="var(--text-muted)"
            >
              {age}
            </text>
          ))}
        </svg>
      </div>

      <ol className={css.dashaList}>
        {shown.map(m => {
          const head = (
            <>
              <span className={css.dashaLord}>{m.lordName}</span>
              <span className={css.dashaYears}>{year(m.start)}–{year(m.end)}</span>
              <Chakras ids={m.chakras} nameOf={nameOf} onSelect={onSelect} t={t} />
            </>
          )
          return (
            <li key={m.start} className={cn(css.dashaRow, m.current && css.dashaCurrent)}>
              {full && m.antars.length > 0 ? (
                <details open={m.current}>
                  <summary className={css.dashaHead}>{head}</summary>
                  <ul className={css.antarList} aria-label={t('antarsLabel')}>
                    {m.antars.map(a => (
                      <AntarRow key={a.start} a={a} when={monthYear(a.start)} nameOf={nameOf} onSelect={onSelect} t={t} />
                    ))}
                  </ul>
                </details>
              ) : (
                <div className={css.dashaHead}>{head}</div>
              )}
            </li>
          )
        })}
      </ol>
      {!full && <p className={css.lockLine}><Lock size={12} aria-hidden /> {t('lockedAntars')}</p>}
    </section>
  )
}

function AntarRow({
  a, when, nameOf, onSelect, t,
}: {
  a: ChakraDashaPeriod
  when: string
  nameOf: (id: ChakraId) => string
  onSelect: (id: ChakraId) => void
  t: T
}) {
  return (
    <li className={cn(css.antarRow, a.current && css.dashaCurrent)}>
      <span className={css.antarLord}>{a.lordName}</span>
      <span className={css.dashaYears}>{when}</span>
      <Chakras ids={a.chakras} nameOf={nameOf} onSelect={onSelect} t={t} />
    </li>
  )
}

function Chakras({
  ids, nameOf, onSelect, t,
}: {
  ids: readonly ChakraId[]
  nameOf: (id: ChakraId) => string
  onSelect: (id: ChakraId) => void
  t: T
}) {
  if (ids.length === 0) return <span className={css.dashaNone}>{t('dashaNone')}</span>
  return (
    <span className={css.dashaChakras}>
      {ids.map(id => (
        <button
          key={id}
          type="button"
          className={css.dashaChip}
          style={{ ['--c' as string]: CHAKRA_HUE[id] }}
          onClick={e => { e.preventDefault(); onSelect(id) }}
        >
          <i aria-hidden />{nameOf(id)}
        </button>
      ))}
    </span>
  )
}
