'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/planets/UcchaNeechaTab.tsx
//  Uccha–Neecha lens: Lagna lord's exaltation house (motivation) and
//  debilitation house (insecurity), then every house or planet.
//  mode 'houses' (House panel) or 'planets' (Planets workspace).
//  All text comes from the engine in the active language.
// ─────────────────────────────────────────────────────────────
import React, { useMemo, useState } from 'react'
import type { ChartOutput, GrahaId } from '@/types/astrology'
import { RASHI_NAMES } from '@/types/astrology'
import { RASHI_HI } from '@/i18n/jyotish'
import { useLang } from '@/i18n/useLang'
import { fill } from '@/lib/engine/lang'
import { gn } from '@/lib/engine/shrap/helpers'
import {
  analyzeUcchaNeechaLens,
  ucchaNeechaLabels,
  ucchaNeechaTitle,
  type UNFocus,
  type UNHouseLens,
} from '@/lib/engine/ucchaNeechaLens'
import { cn } from '@/lib/ui/cn'
import css from './UcchaNeechaTab.module.css'

const SEVEN: GrahaId[] = ['Su', 'Mo', 'Ma', 'Me', 'Ju', 'Ve', 'Sa']

function focusBorder(f: UNFocus): string {
  if (f.kind === 'motivation') return f.strained ? css.borderAmber : css.borderTeal
  return f.strained ? css.borderRose : css.borderAmber
}

function facetBorder(condition: string): string {
  if (condition === 'strong') return css.borderTeal
  if (condition === 'weak') return css.borderRose
  return css.borderSoft
}

function dignityBorder(dignity: string | undefined): string {
  if (dignity === 'exalted') return css.borderTeal
  if (dignity === 'debilitated') return css.borderRose
  return css.borderSoft
}

function FocusCard({ f, lang }: { f: UNFocus; lang: 'en' | 'hi' }) {
  const L = ucchaNeechaLabels(lang)
  return (
    <div className={cn(css.card, focusBorder(f))}>
      <div className={css.heading}>{ucchaNeechaTitle(f.kind, f.house, lang)}</div>
      <div className={css.focusSub}>
        {fill(L.subtitle, { lord: gn(f.lord, lang), sign: lang === 'hi' ? RASHI_HI[f.sign] : RASHI_NAMES[f.sign] })}
      </div>
      <p className={css.body}>{f.summary}</p>
      <ul className={css.focusList}>
        {f.points.map((p) => <li key={p}>{p}</li>)}
      </ul>
      {f.facets.length ? (
        <div className={css.facets}>
          <div className={css.facetsLabel}>{L.karakas}</div>
          <div className={css.facetRow}>
            {f.facets.map((x) => (
              <span
                key={x.graha}
                className={cn(css.chip, facetBorder(x.condition))}
              >
                {gn(x.graha, lang)} · {x.facet}
              </span>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  )
}

function HouseRow({ h, open, onToggle, lang }: { h: UNHouseLens; open: boolean; onToggle: () => void; lang: 'en' | 'hi' }) {
  const L = ucchaNeechaLabels(lang)
  return (
    <div className={cn(css.card, css.houseCard)}>
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className={css.houseBtn}
      >
        <span className={css.houseBtnLabel}>{fill(L.house, { n: h.house })} · {gn(h.lord, lang)}</span>
        <span className={css.houseBtnChips}>
          <span className={cn(css.chip, css.borderTeal)}>{L.colDrive}: {h.motivationHouse}</span>
          <span className={cn(css.chip, css.borderAmber)}>{L.colFear}: {h.insecurityHouse}</span>
        </span>
      </button>
      {open ? (
        <div className={css.houseBody}>
          {h.house !== 1 ? (
            <>
              <p className={css.body}><strong>{L.motivation}:</strong> {h.motivationText}</p>
              <p className={css.body}><strong>{L.insecurity}:</strong> {h.insecurityText}</p>
            </>
          ) : null}
          <div>
            <strong className={css.bhavatTitle}>{L.bhavatBhavam}</strong>
            <ul className={css.bhavatList}>
              {h.bhavatBhavam.map((b) => <li key={b}>{b}</li>)}
            </ul>
          </div>
          {h.special ? <p className={cn(css.body, css.special)}>{h.special}</p> : null}
        </div>
      ) : null}
    </div>
  )
}

export function UcchaNeechaTab({ chart, mode = 'houses' }: { chart: ChartOutput; mode?: 'houses' | 'planets' }) {
  const { lang } = useLang()
  const L = ucchaNeechaLabels(lang)
  const un = useMemo(() => {
    try {
      return analyzeUcchaNeechaLens(chart, lang)
    } catch {
      return null
    }
  }, [chart, lang])
  const [open, setOpen] = useState<number | null>(null)
  if (!un) return null

  const planetRows = SEVEN.map((id) => {
    const owned = un.houses.filter((h) => h.lord === id)
    const g = chart.grahas.find((p) => p.id === id)
    const lensText = un.planets.find((p) => p.graha === id)?.text
    return { id, owned, dignity: g?.dignity, lensText }
  })

  return (
    <div className={css.root}>
      <div className={css.card}>
        <div className={css.heading}>{L.tabTitle}</div>
        <p className={css.body}>{L.tabIntro}</p>
        <details className={css.method}>
          <summary className={css.methodSummary}>{L.method}</summary>
          <p className={css.body}>{un.method}</p>
          <p className={css.body}><strong>{L.duty}:</strong> {un.dutyNote}</p>
        </details>
      </div>

      <div className={css.focusGrid}>
        <FocusCard f={un.motivation} lang={lang} />
        <FocusCard f={un.insecurity} lang={lang} />
      </div>

      {mode === 'houses' ? (
        <div className={css.stack}>
          <div className={css.sectionTitle}>{L.housesTitle}</div>
          {un.houses.map((h) => (
            <HouseRow key={h.house} h={h} lang={lang} open={open === h.house} onToggle={() => setOpen(open === h.house ? null : h.house)} />
          ))}
        </div>
      ) : (
        <div className={css.stack}>
          <div className={css.sectionTitle}>{L.planetsTitle}</div>
          <p className={cn(css.body, css.planetsIntro)}>{L.planetsIntro}</p>
          <div className={css.planetGrid}>
            {planetRows.map((r) => {
              const first = r.owned[0]
              const badge = r.dignity === 'exalted' ? L.exalted : r.dignity === 'debilitated' ? L.debilitated : null
              return (
                <div
                  key={r.id}
                  className={cn(css.card, dignityBorder(r.dignity))}
                >
                  <div className={css.planetHead}>
                    <span className={cn(css.heading, css.planetName)}>{gn(r.id, lang)}</span>
                    {badge ? <span className={css.chip}>{badge}</span> : null}
                  </div>
                  <div className={css.planetSub}>
                    {r.owned.length ? fill(L.rules, { list: r.owned.map((h) => h.house).join(', ') }) : L.noRule}
                  </div>
                  {first ? (
                    <div className={css.planetChips}>
                      <span className={cn(css.chip, css.borderTeal)}>{L.colDrive}: {first.motivationHouse}</span>
                      <span className={cn(css.chip, css.borderAmber)}>{L.colFear}: {first.insecurityHouse}</span>
                    </div>
                  ) : null}
                  {r.owned.filter((h) => h.house !== 1).map((h) => (
                    <p key={h.house} className={css.body}>{fill(L.house, { n: h.house })}: {h.motivationText}</p>
                  ))}
                  {r.lensText ? <p className={cn(css.body, css.lensText)}>{r.lensText}</p> : null}
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
