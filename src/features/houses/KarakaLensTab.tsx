'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/houses/KarakaLensTab.tsx
//  House + Karaka lens — event-level significations judged on
//  this chart (house affliction × karaka affliction).
//  All text comes from the engine in the active language.
// ─────────────────────────────────────────────────────────────
import React, { useMemo, useState } from 'react'
import type { ChartOutput, GrahaId } from '@/types/astrology'
import { cn } from '@/lib/ui/cn'
import css from './KarakaLensTab.module.css'
import { useLang } from '@/i18n/useLang'
import { fill, type EngineLang } from '@/lib/engine/lang'
import { gn } from '@/lib/engine/shrap/helpers'
import {
  bklUiText,
  buildBhavaKarakaLens,
  type BklHouse,
  type BklHouseState,
  type BklItemReading,
  type BklPlanetState,
  type BklVerdict,
} from '@/lib/engine/bhavaKarakaLens'

type Filter = 'asked' | 'all' | 'flagged'

/** Verdict tone class (card border, badge fill, stat fill). */
const tone = (v: BklVerdict) => css[`v-${v}`]

const FLAGGED: BklVerdict[] = ['pinpointed', 'houseOnly', 'karakaOnly']

export function KarakaLensTab({ chart }: { chart: ChartOutput }) {
  const { lang } = useLang()
  const ui = bklUiText(lang)
  const lens = useMemo(() => buildBhavaKarakaLens(chart, lang), [chart, lang])
  const [filter, setFilter] = useState<Filter>('asked')
  const [house, setHouse] = useState<BklHouse | null>(null)
  const [open, setOpen] = useState<string | null>(null)

  if (!lens) return null

  const stateText = (s: BklHouseState | BklPlanetState) =>
    s === 'afflicted' ? ui.stateAfflicted : s === 'supported' ? ui.stateSupported : s === 'strong' ? ui.stateStrong : ui.stateMixed

  const visible = lens.items.filter((it) => {
    if (house && it.house !== house) return false
    if (filter === 'asked') return it.asked
    if (filter === 'flagged') return FLAGGED.includes(it.verdict)
    return true
  })

  const byHouse = new Map<BklHouse, BklItemReading[]>()
  for (const it of visible) {
    const list = byHouse.get(it.house) ?? []
    list.push(it)
    byHouse.set(it.house, list)
  }

  return (
    <div className={css.root}>
      {/* Header */}
      <div className={css.card}>
        <div className={css.heading}>{ui.title}</div>
        <p className={css.subtitle}>{ui.subtitle}</p>
        <div className={css.stats}>
          <Stat n={lens.counts.pinpointed} label={ui.countPinpointed} verdict="pinpointed" />
          <Stat n={lens.counts.supported} label={ui.countSupported} verdict="supported" />
        </div>
        <details className={css.method}>
          <summary className={css.methodSummary}>{ui.methodTitle}</summary>
          <ol className={css.methodList}>
            {lens.method.map((m) => <li key={m}>{m}</li>)}
          </ol>
        </details>
      </div>

      {/* Rules */}
      <div className={css.rules}>
        {lens.rules.map((r) => {
          const warn = r.id === 'moonMercuryJupiter' ? r.active : !r.active
          return (
            <div key={r.id} className={cn(css.card, css.rule, warn && css.ruleWarn)}>
              <div className={css.ruleTitle}>{r.title}</div>
              <p className={css.ruleText}>{r.text}</p>
              {r.avoidGems && r.avoidGems.length > 0 ? (
                <div className={css.avoid}>
                  <div className={css.avoidLabel}>
                    {r.avoidLabel}
                  </div>
                  <div className={css.gems}>
                    {r.avoidGems.map((g) => (
                      <span key={g.planet} className={css.chip}>{gn(g.planet, lang)} · {g.gem}</span>
                    ))}
                  </div>
                </div>
              ) : null}
            </div>
          )
        })}
      </div>

      {/* Filters */}
      <div className={css.filters}>
        <div className={css.pills}>
          {(['asked', 'flagged', 'all'] as Filter[]).map((f) => (
            <Pill key={f} active={filter === f} onClick={() => setFilter(f)}>
              {f === 'asked' ? ui.filterAsked : f === 'flagged' ? ui.filterFlagged : ui.filterAll}
            </Pill>
          ))}
        </div>
        <div className={css.houses}>
          {([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] as BklHouse[]).map((h) => {
            const s = lens.houses[h].state
            return (
              <button
                key={h}
                type="button"
                onClick={() => setHouse(house === h ? null : h)}
                aria-pressed={house === h}
                title={`${fill(ui.house, { n: h })} · ${stateText(s)}`}
                className={cn(
                  css.houseBtn,
                  house === h && css.houseOn,
                  s === 'afflicted' && css.houseAfflicted,
                  s === 'supported' && css.houseSupported,
                )}
              >
                {h}
              </button>
            )
          })}
        </div>
      </div>

      {/* Items */}
      {visible.length === 0 ? (
        <div className={cn(css.card, css.empty)}>{ui.empty}</div>
      ) : (
        [...byHouse.entries()].map(([h, list]) => {
          const hr = lens.houses[h]
          return (
            <section key={h} className={css.section}>
              <div className={css.sectionHead}>
                <span className={css.heading}>{fill(ui.house, { n: h })}</span>
                <span className={cn(css.houseState, hr.state === 'afflicted' && css.stateAfflicted)}>
                  {stateText(hr.state)}
                </span>
              </div>
              <div className={css.items}>
                {list.map((it) => (
                  <ItemCard
                    key={it.id}
                    item={it}
                    open={open === it.id}
                    onToggle={() => setOpen(open === it.id ? null : it.id)}
                    lens={lens}
                    ui={ui}
                    lang={lang}
                    stateText={stateText}
                  />
                ))}
              </div>
            </section>
          )
        })
      )}

      <p className={css.disclaimer}>{lens.disclaimer}</p>
    </div>
  )
}

function ItemCard({
  item, open, onToggle, lens, ui, lang, stateText,
}: {
  item: BklItemReading
  open: boolean
  onToggle: () => void
  lens: NonNullable<ReturnType<typeof buildBhavaKarakaLens>>
  ui: ReturnType<typeof bklUiText>
  lang: EngineLang
  stateText: (s: BklHouseState | BklPlanetState) => string
}) {
  const houses = [item.house, ...item.withHouses]
  return (
    <div className={cn(css.card, css.item, tone(item.verdict))}>
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className={css.toggle}
      >
        <div className={css.itemHead}>
          <span className={css.itemLabel}>{item.label}</span>
          {/* Strong verdicts are filled so they read at a glance. */}
          <span className={cn(css.verdict, tone(item.verdict))}>
            {item.verdictLabel}
          </span>
        </div>
        <div className={css.meta}>
          <span className={css.metaHouses}>{houses.map((h) => `H${h}`).join(' + ')} ·</span>
          {item.karakas.length === 0 ? (
            <span className={css.metaHouseOnly}>{ui.houseOnly}</span>
          ) : (
            item.karakas.map((k) => <KarakaChip key={k} id={k} state={lens.planets[k]?.state} lang={lang} />)
          )}
          {item.noFixedKaraka ? <span className={css.metaNoFixed}>({ui.noFixed})</span> : null}
        </div>
        <p className={css.summary}>{item.summary}</p>
      </button>

      {open ? (
        <div className={css.details}>
          {item.note ? <p className={css.note}>{item.note}</p> : null}
          {houses.map((h) => {
            const hr = lens.houses[h]
            return (
              <Why key={`h${h}`} title={`${fill(ui.whyHouse, { n: h })} — ${stateText(hr.state)}`} lines={hr.reasons.map((r) => r.text)} />
            )
          })}
          {item.karakas.map((k) => {
            const pr = lens.planets[k]
            if (!pr) return null
            return <Why key={k} title={`${fill(ui.whyKaraka, { p: pr.name })} — ${stateText(pr.state)}`} lines={pr.reasons.map((r) => r.text)} />
          })}
          {item.altKarakas.length ? (
            <div className={css.alt}>
              {ui.alt}: {item.altKarakas.map((k) => gn(k, lang)).join(', ')}
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}

function Why({ title, lines }: { title: string; lines: string[] }) {
  return (
    <div>
      <div className={css.whyTitle}>{title}</div>
      {lines.length ? (
        <ul className={css.whyList}>
          {lines.map((l, i) => <li key={`${l}-${i}`}>{l}</li>)}
        </ul>
      ) : (
        <div className={css.whyNone}>—</div>
      )}
    </div>
  )
}

function KarakaChip({ id, state, lang }: { id: GrahaId; state?: BklPlanetState; lang: EngineLang }) {
  return (
    <span className={cn(css.chip, css.karaka, state === 'afflicted' && css.karakaAfflicted, state === 'strong' && css.karakaStrong)}>
      {gn(id, lang)}
    </span>
  )
}

function Stat({ n, label, verdict }: { n: number; label: string; verdict: BklVerdict }) {
  return (
    <span className={cn(css.stat, tone(verdict))}>
      <strong className={css.statN}>{n}</strong>
      <span className={css.statLabel}>{label}</span>
    </span>
  )
}

function Pill({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(css.pill, active && css.pillOn)}
    >
      {children}
    </button>
  )
}
