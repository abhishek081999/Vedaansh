'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/houses/DegreeBeltsTab.tsx
//  Degree belts (अंश क्षेत्र): each sign split into exaltation /
//  mooltrikona / own / debilitation belts, with this chart's
//  planets marked, the karakatvas each belt lifts or disturbs,
//  and the past–present–future read of Sun and the spouse karaka.
//  All text comes from the engine in the active language.
// ─────────────────────────────────────────────────────────────
import React, { useMemo } from 'react'
import type { ChartOutput, GrahaId } from '@/types/astrology'
import { useLang } from '@/i18n/useLang'
import { GRAHA_SHORT_HI } from '@/i18n/jyotish'
import { fill, type EngineLang } from '@/lib/engine/lang'
import { gn } from '@/lib/engine/shrap/helpers'
import {
  buildDegreeBelts,
  degreeBeltsUiText,
  type BeltEffect,
  type BeltKind,
  type BeltPlacement,
  type BeltTone,
  type DegreeBelt,
  type KarakaTrajectory,
  type SignBeltRow,
  type StageTone,
} from '@/lib/engine/degreeBelts'
import { NATAL_KARAKATVA, type KarakatvaHouse } from '@/lib/engine/natalKarakatva'
import { cn } from '@/lib/ui/cn'
import css from './DegreeBeltsTab.module.css'

type Ui = ReturnType<typeof degreeBeltsUiText>

const KIND_CLASS: Record<BeltKind, string> = {
  exaltation: css.exaltation,
  mooltrikona: css.mooltrikona,
  own: css.own,
  debilitation: css.debilitation,
}

const TONE_CLASS: Record<BeltTone, string> = {
  strong: css.toneGood, good: css.toneGood, mixed: css.toneMixed, weak: css.toneBad,
}

const EFFECT_CLASS: Record<BeltEffect, string> = {
  supported: css.toneGood, mixed: css.toneMixed, disturbed: css.toneBad,
}

const STAGE_CLASS: Record<StageTone, string> = {
  good: css.toneGood, mixed: css.toneMixed, hard: css.toneBad,
}

const KINDS: BeltKind[] = ['exaltation', 'mooltrikona', 'own', 'debilitation']
const HOUSES: KarakatvaHouse[] = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]

function short(id: GrahaId, lang: EngineLang): string {
  return lang === 'hi' ? GRAHA_SHORT_HI[id] ?? id : id
}

export function DegreeBeltsTab({ chart }: { chart: ChartOutput }) {
  const { lang } = useLang()
  const ui = degreeBeltsUiText(lang)
  const reading = useMemo(() => buildDegreeBelts(chart, lang), [chart, lang])
  if (!reading) return null

  return (
    <div className={css.root}>
      <div className={css.card}>
        <div className={css.heading}>{ui.title}</div>
        <p className={css.subtitle}>{ui.subtitle}</p>
        <details className={css.method}>
          <summary className={css.summary}>{ui.methodTitle}</summary>
          <ol className={css.methodList}>
            {reading.method.map((m) => <li key={m}>{m}</li>)}
          </ol>
        </details>
      </div>

      {/* Belt table */}
      <section className={css.card}>
        <div className={css.tableHead}>
          <span className={css.heading}>{ui.tableTitle}</span>
          <span className={css.legend}>
            {KINDS.map((k) => (
              <span key={k} className={cn(css.chip, css.chipKind, KIND_CLASS[k])}>
                {ui.legend[k]}
              </span>
            ))}
          </span>
        </div>
        <div className={css.rows}>
          {reading.table.map((row) => <BeltRow key={row.rashi} row={row} ui={ui} lang={lang} />)}
        </div>
      </section>

      {/* Placements */}
      <section className={css.stack}>
        <span className={css.heading}>{ui.placementsTitle}</span>
        <div className={css.placements}>
          {reading.placements.map((p) => <PlacementCard key={p.graha} p={p} ui={ui} />)}
        </div>
      </section>

      {/* Trajectories */}
      {reading.trajectories.length ? (
        <section className={css.stack}>
          <span className={css.heading}>{ui.trajectoryTitle}</span>
          <div className={css.trajectories}>
            {reading.trajectories.map((tr) => <TrajectoryCard key={tr.topic} tr={tr} ui={ui} />)}
          </div>
          <p className={css.practice}>{reading.practice}</p>
        </section>
      ) : null}

      {/* Natal karakatva reference */}
      <details className={css.card}>
        <summary className={css.summary}>{ui.karakatvaTableTitle}</summary>
        <div className={css.houses}>
          {HOUSES.map((h) => {
            const rows = NATAL_KARAKATVA.filter((k) => k.house === h)
            const planets = [...new Set(rows.map((r) => r.planet))]
            return (
              <div key={h}>
                <div className={css.houseTitle}>{fill(ui.house, { n: h })}</div>
                <ul className={css.houseList}>
                  {planets.map((pl) => (
                    <li key={pl}>
                      <strong className={css.primary}>{gn(pl, lang)}</strong>:{' '}
                      {rows.filter((r) => r.planet === pl).map((r) => (lang === 'hi' ? r.hi : r.en)).join(', ')}
                    </li>
                  ))}
                </ul>
              </div>
            )
          })}
        </div>
      </details>

      <p className={css.disclaimer}>{reading.disclaimer}</p>
    </div>
  )
}

/** Split belts into lanes so the Virgo overlap gets its own strip. */
function lanes(belts: DegreeBelt[]): DegreeBelt[][] {
  const out: DegreeBelt[][] = []
  for (const b of belts) {
    const lane = out.find((l) => l.every((x) => b.from > Math.min(29, x.to) || Math.min(29, b.to) < x.from))
    if (lane) lane.push(b)
    else out.push([b])
  }
  return out
}

function BeltRow({ row, ui, lang }: { row: SignBeltRow; ui: Ui; lang: EngineLang }) {
  const rowLanes = lanes(row.belts)
  // Markers within 3° of each other stack instead of covering one another.
  const markers = [...row.planets].sort((a, b) => a.degree - b.degree)
  const level: number[] = []
  markers.forEach((m, i) => {
    let l = 0
    while (markers.slice(0, i).some((o, j) => level[j] === l && m.degree - o.degree < 3)) l++
    level.push(l)
  })
  const markerH = markers.length ? (Math.max(...level) + 1) * 15 : 0
  return (
    <div className={css.beltRow}>
      <div className={css.sign}>
        <div className={css.signName}>{row.rashiName}</div>
        <div className={css.signHouse}>{fill(ui.house, { n: row.house })}</div>
      </div>
      <div className={css.track} style={{ paddingTop: markerH }}>
        {markers.map((p, i) => (
          <span
            key={p.graha}
            title={`${gn(p.graha, lang)} ${p.degree.toFixed(2)}°`}
            className={css.marker}
            style={{
              top: markerH - 15 - level[i] * 15,
              left: `${(Math.min(29.99, p.degree) / 30) * 100}%`,
              zIndex: 1 + i,
            }}
          >
            {short(p.graha, lang)}
          </span>
        ))}
        <div className={css.lanes}>
          {rowLanes.map((lane, li) => (
            <div key={li} className={cn(css.lane, li === 0 && css.laneFirst)}>
              {lane.map((b) => {
                const end = Math.min(29, b.to) + 1
                return (
                  <div
                    key={`${b.from}-${b.owner}-${b.kind}`}
                    title={`${b.from}–${b.to}° · ${gn(b.owner, lang)} ${ui.legend[b.kind]}`}
                    className={cn(css.belt, KIND_CLASS[b.kind])}
                    style={{
                      left: `${(b.from / 30) * 100}%`,
                      width: `${((end - b.from) / 30) * 100}%`,
                    }}
                  >
                    {end - b.from >= 4 ? `${short(b.owner, lang)} ${b.from}–${b.to}` : short(b.owner, lang)}
                  </div>
                )
              })}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

function PlacementCard({ p, ui }: { p: BeltPlacement; ui: Ui }) {
  return (
    <div className={cn(css.card, css.cardTight)}>
      <div className={css.placementHead}>
        <span className={css.placementName}>
          {p.name} · {p.degreeLabel} {p.rashiName}
          <span className={css.placementHouse}> · {fill(ui.house, { n: p.house })}</span>
        </span>
        <span className={cn(css.toneBadge, TONE_CLASS[p.tone])}>
          {ui.tone[p.tone]}
        </span>
      </div>
      <div className={css.chips}>
        {p.belts.map((b) => (
          <span key={b.label} className={cn(css.chip, css.chipKind, KIND_CLASS[b.kind])}>
            {b.label}
          </span>
        ))}
        <span className={cn(css.chip, css.chipTone, TONE_CLASS[p.tone])}>{p.standingLabel}</span>
      </div>
      <ul className={css.lines}>
        {p.lines.map((l) => <li key={l}>{l}</li>)}
      </ul>
      {p.effects.length ? (
        <div className={css.effects}>
          {p.effects.map((e) => (
            <div key={`${e.planet}-${e.effect}`} className={EFFECT_CLASS[e.effect]}>
              <div className={css.effectRow}>
                <span className={css.effectTag}>{ui.effect[e.effect]}</span>
                <span className={css.effectText}>{e.text}</span>
              </div>
              {e.karakatvas.length ? (
                <div className={css.karakatvas}>
                  {e.karakatvas.map((k) => (
                    <span key={k.id} className={cn(css.chip, css.chipToneBorder)}>{k.label}</span>
                  ))}
                </div>
              ) : null}
            </div>
          ))}
        </div>
      ) : null}
      {p.motionText ? (
        <p className={css.motion}>{p.motionText}</p>
      ) : null}
    </div>
  )
}

function TrajectoryCard({ tr, ui }: { tr: KarakaTrajectory; ui: Ui }) {
  return (
    <div className={css.card}>
      <div className={css.trajTitle}>
        {tr.topicLabel} <span className={css.trajName}>· {tr.name}</span>
      </div>
      <ol className={css.stages}>
        {tr.stages.map((s) => (
          <li key={s.stage} className={cn(css.stage, STAGE_CLASS[s.tone])}>
            <div className={css.stageHead}>
              <span className={css.stageLabel}>{s.stageLabel}</span>
              <span className={css.effectTag}>{ui.stageTone[s.tone]}</span>
            </div>
            <div className={css.stageText}>{s.text}</div>
          </li>
        ))}
      </ol>
    </div>
  )
}
