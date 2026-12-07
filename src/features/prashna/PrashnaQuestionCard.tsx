'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/prashna/PrashnaQuestionCard.tsx
//  M1: pick the kind of question and read the chart for it — a checklist of
//  houses, lords and kārakas, the 12-question scheme, and lost-item clues.
// ─────────────────────────────────────────────────────────────

import { useMemo, useState } from 'react'
import { useTranslations } from 'next-intl'
import { useLang } from '@/i18n/useLang'
import type { ChartOutput, GrahaId, Rashi } from '@/types/astrology'
import {
  QUESTION_KINDS, buildQuestionChecklist, houseFromPoint, lostItemClues, twelveQuestionPoints,
  type ChecklistNote, type PlanetPlace, type QuestionChartInput, type QuestionKind,
} from '@/lib/engine/prashnaQuestions'

type Pane = 'checklist' | 'reading' | 'twelve' | 'lost'
import { readKarakatva, type KarakatvaKind } from '@/lib/engine/prashnaKarakatva'
import { karyaPrinciples, readPrinciples, type PrincipleTone } from '@/lib/engine/prashnaPrinciples'
import { readTajikaBook } from '@/lib/engine/prashnaTajikaBook'
import { cn } from '@/lib/ui/cn'
import css from './PrashnaQuestionCard.module.css'

const PTONE: Record<PrincipleTone, string> = { good: css.dGood, mixed: css.dMixed, bad: css.dBad, neutral: css.dNeutral }
const TONE: Record<ChecklistNote['tone'], string> = { good: css.tGood, mixed: css.tMixed, bad: css.tBad, info: css.tInfo }

function toInput(chart: ChartOutput): QuestionChartInput {
  const d9 = chart.vargas?.D9
  const d9Asc = chart.vargaLagnas?.D9
  return {
    ascRashi: chart.lagnas.ascRashi as Rashi,
    grahas: chart.grahas,
    ...(d9 && d9Asc ? { d9: { ascRashi: d9Asc, signs: Object.fromEntries(d9.map(g => [g.id, g.rashi])) as Partial<Record<GrahaId, Rashi>> } } : {}),
  }
}

export function PrashnaQuestionCard({ chart }: { chart: ChartOutput }) {
  const t = useTranslations('prashna.m1.question')
  const { lang } = useLang()
  const [kind, setKind] = useState<QuestionKind>('job')
  const [pane, setPane] = useState<Pane>('checklist')
  const input = useMemo(() => toInput(chart), [chart])
  const def = QUESTION_KINDS.find(q => q.id === kind)!
  const [matterHouse, setMatterHouse] = useState<number | null>(null)
  const house = matterHouse ?? def.karyeshaHouse

  const list = useMemo(() => buildQuestionChecklist(input, kind, lang), [input, kind, lang])
  const points = useMemo(() => twelveQuestionPoints(input, lang), [input, lang])
  const clues = useMemo(() => lostItemClues(input, lang), [input, lang])
  const readKind: KarakatvaKind = kind === 'entity' || kind === 'lost' || kind === 'investment' ? kind : 'other'
  const reading = useMemo(() => readKarakatva({
    ascRashi: input.ascRashi,
    grahas: input.grahas,
    ...(chart.arudhas?.AL ? { arudha: chart.arudhas.AL } : {}),
    ...(input.d9 ? { d9: { ascRashi: input.d9.ascRashi } } : {}),
  }, readKind, lang), [input, chart.arudhas, readKind, lang])
  const principles = useMemo(() => {
    const karya = karyaPrinciples(input, def.karyeshaHouse, lang)
    const general = readPrinciples({
      ascRashi: input.ascRashi,
      ascDegree: chart.lagnas.ascDegreeInRashi,
      varaLord: chart.panchang?.vara?.lord,
      grahas: input.grahas.filter(g => ['Su', 'Mo', 'Ma', 'Me', 'Ju', 'Ve', 'Sa', 'Ra', 'Ke'].includes(g.id)),
    }, lang)
    const SL = ['Ma', 'Ve', 'Me', 'Mo', 'Su', 'Me', 'Ve', 'Ma', 'Ju', 'Sa', 'Sa', 'Ju'] as const
    const lagnesh = SL[input.ascRashi - 1]
    const karyesh = SL[((input.ascRashi - 1 + def.karyeshaHouse - 1) % 12)]
    const tajika = readTajikaBook({ ascRashi: input.ascRashi, ascDegree: chart.lagnas.ascDegree, grahas: input.grahas }, lagnesh, karyesh, lang)
      .filter(r => !r.id.startsWith('node-'))
      .map(r => ({ id: `tajika-${r.id}`, tone: r.tone, text: `${r.title}: ${r.text}` }))
    return [...karya, ...tajika, ...general]
  }, [input, def.karyeshaHouse, chart, lang])
  const tally = { good: principles.filter(p => p.tone === 'good').length, bad: principles.filter(p => p.tone === 'bad').length }

  const placeText = (p: PlanetPlace) =>
    `${p.sign} ${p.degree}° · ${t('houseN', { n: p.house })} · ${p.dignity}${p.flags.length ? ` · ${p.flags.join(', ')}` : ''}${p.d9Sign ? ` · D9 ${p.d9Sign}` : ''}`

  const chip = (label: string, value: string, sub: string, key?: string) => (
    <div key={key} className={css.chip}>
      <div className={css.muted}>{label}</div>
      <div className={css.chipValue}>{value}</div>
      <div className={css.chipSub}>{sub}</div>
    </div>
  )

  return (
    <section className={cn('card', css.root)}>
      <div className={css.head}>
        <div className={css.minZero}>
          <div className="label-caps">{t('title')}</div>
          <p className={css.sub}>{t('sub')}</p>
        </div>
        <label className={css.pick}>
          {t('kind')}
          <select value={kind} onChange={e => { setKind(e.target.value as QuestionKind); setMatterHouse(null) }} className={css.select}>
            {QUESTION_KINDS.map(q => <option key={q.id} value={q.id}>{lang === 'hi' ? q.label.hi : q.label.en}</option>)}
          </select>
        </label>
      </div>

      <div role="tablist" aria-label={t('paneAria')} className={css.panes}>
        {(['checklist', 'reading', 'twelve', 'lost'] as const).map(v => (
          <button key={v} type="button" role="tab" aria-selected={pane === v} onClick={() => setPane(v)}
            className={cn(css.pane, pane === v && css.paneOn)}>
            {t(`pane.${v}`)}
          </button>
        ))}
      </div>

      {pane === 'checklist' && (
        <>
          <div className={css.chips}>
            {chip(t('lagnaLord', { sign: list.lagna.sign }), list.lagna.lord.name, placeText(list.lagna.lord))}
            {chip(t('moon'), list.moon.name, placeText(list.moon))}
            {chip(t('karyesha', { n: def.karyeshaHouse }), list.karyesha.name, placeText(list.karyesha))}
          </div>

          <div role="status" className={css.genuine}>
            <strong className={list.genuine.ok ? css.tGood : css.tMixed}>{list.genuine.ok ? t('genuineYes') : t('genuineNo')}</strong>
            <span className={css.secondary}>{list.genuine.ok ? list.genuine.reasons.join(' · ') : t('genuineHint')}</span>
          </div>

          <div className={css.scroll}>
            <table className={css.table}>
              <thead>
                <tr className={css.headRow}>
                  {(['colHouse', 'colRole', 'colSign', 'colLord', 'colIn', 'colAspect'] as const).map(k => <th key={k} className={cn(css.th, css.nowrap)}>{t(k)}</th>)}
                </tr>
              </thead>
              <tbody>
                {list.houses.map(h => (
                  <tr key={h.house} className={cn(css.row, css.rowTop)}>
                    <td className={cn(css.td, css.tdNum)}>{h.house}</td>
                    <td className={cn(css.td, css.tdPrimary, css.role)}>{h.role}</td>
                    <td className={cn(css.td, css.nowrap)}>{h.sign}</td>
                    <td className={cn(css.td, css.lordCell)}>
                      <strong className={css.lordName}>{h.lord.name}</strong> · {t('houseN', { n: h.lord.house })} · {h.lord.dignity}
                      {h.lord.flags.length > 0 && <span className={css.flags}> · {h.lord.flags.join(', ')}</span>}
                    </td>
                    <td className={cn(css.td, h.malefics && css.tdRose)}>{h.occupants.join(', ') || '—'}</td>
                    <td className={cn(css.td, css.tdMuted)}>{h.aspectedBy.join(', ') || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div>
            <div className={cn(css.muted, css.mutedGap)}>{t('karakas')}</div>
            <div className={css.chips}>
              {list.karakas.map(k => chip(k.role, k.name, placeText(k), k.id))}
            </div>
          </div>

          {list.notes.length > 0 && (
            <ul className={css.notes}>
              {list.notes.map(n => (
                <li key={n.text} className={cn(css.note, TONE[n.tone])}>{n.text}</li>
              ))}
            </ul>
          )}
          <div className={css.principles}>
            <div className={css.principlesHead}>
              <div className={css.muted}>{t('principlesTitle')}</div>
              <span className={css.tally}>{t('principlesTally', { good: tally.good, bad: tally.bad })}</span>
            </div>
            <ul className={css.notes}>
              {principles.map(p => (
                <li key={p.id} className={css.principle}>
                  <span aria-hidden className={cn(css.dot, PTONE[p.tone])} />
                  {p.text}
                </li>
              ))}
            </ul>
          </div>
          <p className={css.foot}>{t('checklistNote')}</p>
        </>
      )}

      {pane === 'reading' && (
        <>
          <p className={css.intro}>{t('readingIntro')}</p>
          <ul className={cn(css.notes, css.notesWide)}>
            {reading.map(c => (
              <li key={c.id} className={css.clue}>
                <div className={cn(css.clueTitle, TONE[c.tone])}>{c.title}</div>
                <div className={css.clueDetail}>{c.detail}</div>
              </li>
            ))}
          </ul>
          {reading.length === 0 && <p className={css.lostOnly}>{t('readingEmpty')}</p>}
          <p className={cn(css.foot, css.footLoose)}>{t('readingNote')}</p>
        </>
      )}

      {pane === 'twelve' && (
        <>
          <p className={css.intro}>{t('twelveIntro')}</p>
          <label className={cn(css.pick, css.pickStart)}>
            {t('matterHouse')}
            <select value={house} onChange={e => setMatterHouse(Number(e.target.value))} className={cn(css.select, css.selectSmall)}>
              {Array.from({ length: 12 }, (_, i) => i + 1).map(h => <option key={h} value={h}>{t('houseN', { n: h })}</option>)}
            </select>
          </label>
          <div className={css.scroll}>
            <table className={cn(css.table, css.tabular)}>
              <thead>
                <tr className={css.headRow}>
                  <th className={css.th}>#</th>
                  <th className={css.th}>{t('colPoint')}</th>
                  <th className={css.th}>{t('colRefSign')}</th>
                  <th className={cn(css.th, css.nowrap)}>{t('colFrom', { n: house })}</th>
                </tr>
              </thead>
              <tbody>
                {points.map(p => {
                  const m = houseFromPoint(p.sign, house, lang)
                  return (
                    <tr key={p.n} className={css.row}>
                      <td className={cn(css.td, css.tdNum)}>{p.n}</td>
                      <td className={cn(css.td, css.tdPrimary, css.nowrap)}>{p.name}</td>
                      <td className={cn(css.td, css.nowrap)}>{p.signName} · {p.lord}</td>
                      <td className={cn(css.td, css.nowrap)}>{m.signName} · {m.lordName}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
          <p className={cn(css.foot, css.footLoose)}>{t('twelveNote')}</p>
        </>
      )}

      {pane === 'lost' && (
        <>
          {kind !== 'lost' && <p className={css.lostOnly}>{t('lostOnly')}</p>}
          <ul className={cn(css.notes, css.notesWide)}>
            {clues.map(c => (
              <li key={c.id} className={css.clue}>
                <div className={cn(css.clueTitle, TONE[c.tone])}>{c.title}</div>
                <div className={css.clueDetail}>{c.detail}</div>
              </li>
            ))}
          </ul>
          <p className={cn(css.foot, css.footLoose)}>{t('lostNote')}</p>
        </>
      )}
    </section>
  )
}
