'use client'
/**
 * Prashna Essentials → Arudha tab. Fix the Arudha Lagna by one of the
 * classical methods (number 1–108, first letter, Arudha Navamsa Chakra,
 * line ends, direction), then read it against the cast chart: sutra between
 * the Lagna lords, Chatra Lagna and signs of a sincere query. Also the
 * Ashtamangala figure and the chapter's reference notes.
 */

import { useMemo, useState } from 'react'
import { useTranslations } from 'next-intl'
import { GRAHA_NAMES, RASHI_NAMES, type ChartOutput, type GrahaId, type Rashi } from '@/types/astrology'
import { useLang } from '@/i18n/useLang'
import { GRAHA_HI, RASHI_HI } from '@/i18n/jyotish'
import type { EngineLang } from '@/lib/engine/lang'
import { getRashiProfile, directionLabel, type Direction } from '@/lib/engine/prashnaRashiEssentials'
import {
  ARUDHA_NAVAMSA_CHAKRA,
  ASHTAMANGALA,
  ELEMENTS,
  ELEMENT_DEVANAGARI,
  LETTER_ROWS,
  LINE_ENDS,
  PLANET_SIGNS,
  SOUTH_INDIAN_BLOCK,
  SUTRA_TONE,
  VEETHI_GROUPS,
  arudhaFromNumber108,
  arudhaReference,
  ashtaLabels,
  ashtaPlanetReadingText,
  ashtaYoniReadingText,
  chatraLagna,
  checkSincerity,
  dm,
  elementLabel,
  elementResultText,
  navamshaPos,
  readAshtamangala,
  readLetter,
  sutra,
  type LetterCell,
  type NavamshaPos,
  type Tone,
} from '@/lib/engine/prashnaArudhaEssentials'
import { Cheatsheet, MindMap, type EssentialsView, type MapNode, type SheetCard } from '@/features/prashna/PrashnaEssentialsMap'
import { cn } from '@/lib/ui/cn'
import css from './PrashnaArudhaEssentials.module.css'

type Method = 'number' | 'letter' | 'chakra' | 'lines' | 'direction'
const METHODS: Method[] = ['number', 'letter', 'chakra', 'lines', 'direction']
const SIGNS: Rashi[] = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]
/** Compass for the direction picker: north at the top, east to the right. */
const COMPASS: (Direction | null)[] = ['NW', 'N', 'NE', 'W', null, 'E', 'SW', 'S', 'SE']

const TONE_CLASS: Record<Tone, string> = { good: css.cTeal, mixed: css.cGold, bad: css.cRose }
/** South Indian block position (0-based row, column) as grid placement classes. */
const ROW_CLASS = [css.r0, css.r1, css.r2, css.r3]
const COL_CLASS = [css.c0, css.c1, css.c2, css.c3]

export function PrashnaArudhaEssentials({ chart, view, onView }: {
  chart?: ChartOutput | null
  view: 'details' | EssentialsView
  onView: (v: EssentialsView) => void
}) {
  const t = useTranslations('prashna.m1.essentials.arudha')
  const { lang } = useLang()
  const L: EngineLang = lang
  const hi = lang === 'hi'
  const signName = (r: Rashi) => (hi ? RASHI_HI[r] : RASHI_NAMES[r])
  const gName = (g: GrahaId) => (hi ? GRAHA_HI[g] ?? g : GRAHA_NAMES[g] ?? g)

  const [method, setMethod] = useState<Method>('number')
  const [arudha, setArudha] = useState<{ sign: Rashi; nav?: NavamshaPos } | null>(null)
  const [num, setNum] = useState('')
  const [letter, setLetter] = useState<LetterCell | null>(null)
  const [dir, setDir] = useState<Direction | null>(null)
  const [showSigns, setShowSigns] = useState(false)
  const [figure, setFigure] = useState('')

  const asc = chart?.lagnas.ascRashi as Rashi | undefined
  const sun = chart?.grahas.find(g => g.id === 'Su')

  const pickSign = (sign: Rashi) => setArudha({ sign })
  const pickNav = (sign: Rashi, n: number) => setArudha({ sign, nav: navamshaPos(sign, n) })

  const onNumber = (v: string) => {
    setNum(v)
    const r = arudhaFromNumber108(Number(v))
    if (r) setArudha({ sign: r.sign, nav: r })
  }
  const numValid = num === '' || !!arudhaFromNumber108(Number(num))

  const letterReading = letter ? readLetter(letter, L) : null
  const ashta = figure ? readAshtamangala(figure, L) : null
  const labels = ashtaLabels(L)

  const sincerity = useMemo(() => {
    if (!chart || asc == null) return null
    return checkSincerity({
      ascRashi: asc,
      grahas: chart.grahas.map(g => ({ id: g.id, rashi: g.rashi, isCombust: g.isCombust })),
      arudhaRashi: arudha?.sign ?? null,
    }, L)
  }, [chart, asc, arudha, L])

  const chip = (label: string, on: boolean, onClick: () => void, key: string | number, mark?: boolean, title?: string) => (
    <button key={key} type="button" onClick={onClick} aria-pressed={on} title={title}
      className={cn(css.chip, on && css.chipOn, mark && css.chipMark)}>
      {label}
    </button>
  )

  // ── Cheatsheet and mind map ───────────────────────────────
  const cards: SheetCard[] = useMemo(() => {
    const dirs = new Map<Direction, Rashi[]>()
    for (const r of SIGNS) {
      const d = getRashiProfile(r).arudhaDirection
      dirs.set(d, [...(dirs.get(d) ?? []), r])
    }
    return [
      {
        key: 'number', title: t('method.number'),
        rows: [[t('sheet.rule'), t('sheet.numberRule')], [t('sheet.example'), t('sheet.numberExample')]],
      },
      {
        key: 'letter', title: t('method.letter'),
        rows: (Object.keys(PLANET_SIGNS) as GrahaId[]).map(g => {
          const s = PLANET_SIGNS[g]!
          return [gName(g), s.odd === s.even ? signName(s.odd) : `${signName(s.odd)} · ${signName(s.even)}`] as [string, string]
        }),
        tags: [...ELEMENTS.map(e => `${elementLabel(e, L)}: ${elementResultText(e, L)}`), `${t('vowels')}: ${elementResultText('vowel', L)}`],
      },
      {
        key: 'direction', title: t('method.direction'),
        rows: [...dirs].map(([d, rs]) => [directionLabel(d, L), rs.map(signName).join(', ')] as [string, string]),
      },
      {
        key: 'chatra', title: t('chatra'),
        rows: [
          ...VEETHI_GROUPS.map(g => [t('sheet.veethi', { v: signName(g.veethi) }), `${t('sheet.sunIn')} ${g.sun.map(signName).join(', ')}`] as [string, string]),
          [t('sheet.steps'), t('sheet.chatraSteps')],
        ],
      },
      {
        key: 'sutra', title: t('sutra'),
        rows: (['friend', 'neutral', 'enemy'] as const).map(k => [t(`rel.${k}`), t(`sutraResult.${k}`)] as [string, string]),
      },
      {
        key: 'ashta', title: t('ashtaTitle'),
        rows: ASHTAMANGALA.map(r => [`${r.n} · ${gName(r.planet)}`, `${labels.yoni[r.yoni]} · ${labels.animal[r.animal]} · ${elementLabel(r.element, L)}`] as [string, string]),
      },
      {
        key: 'sincerity', title: t('sincerityTitle'),
        rows: checkSincerity({ ascRashi: 1, grahas: [] }, L).map((c, i) => [`${i + 1}. ${t(c.kind === 'sincere' ? 'sincereSign' : 'insincereSign')}`, c.rule] as [string, string]),
      },
      ...arudhaReference(L).filter(s => s.table).map(s => ({ key: `ref-${s.id}`, title: s.title, rows: s.table! })),
    ]
    // eslint-disable-next-line react-hooks/exhaustive-deps -- t, labels and name helpers follow L, which is listed
  }, [L])

  const mapNode: MapNode = useMemo(() => ({
    title: t('centre'),
    subtitle: arudha ? t('result', { sign: signName(arudha.sign) }) : undefined,
    branches: cards.map(c => ({ title: c.title, items: c.rows.map(([k, v]) => `${k}: ${v}`) })),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- t, labels and name helpers follow L, which is listed
  }), [cards, arudha, L])

  if (view === 'cheatsheet') {
    return (
      <div className={css.root}>
        <p className={css.muted}>{t('sheetIntro')}</p>
        <Cheatsheet cards={cards} onOpen={() => onView('mindmap')} openLabel={t('openMap')} />
      </div>
    )
  }
  if (view === 'mindmap') return <MindMap node={mapNode} />

  // ── Method panels ─────────────────────────────────────────
  const chakra = (
    <div className={css.chakra}>
      {SIGNS.map(r => {
        const [row, col] = SOUTH_INDIAN_BLOCK[r]
        return (
          <div key={r} className={cn(css.sign, ROW_CLASS[row], COL_CLASS[col])}>
            {showSigns && (
              <span className={css.signName}>{signName(r)}</span>
            )}
            <div className={cn(css.cells, arudha?.sign === r && css.cellsOn)}>
              {ARUDHA_NAVAMSA_CHAKRA[r].flat().map((n, i) => {
                const on = arudha?.sign === r && arudha.nav?.navamsha === n
                return (
                  <button key={i} type="button" onClick={() => pickNav(r, n)} aria-label={t('cellTitle', { sign: signName(r), n })} title={showSigns ? t('cellTitle', { sign: signName(r), n }) : undefined}
                    className={cn(css.cell, on && css.cellOn)}>
                    {n}
                  </button>
                )
              })}
            </div>
          </div>
        )
      })}
      <div className={css.chakraCentre}>
        {t('chakraCenter')}
      </div>
    </div>
  )

  const P = [80, 120, 160]
  const endPos = (side: string, i: number): [number, number, number, number] => {
    const p = P[i]
    if (side === 'top') return [p, 40, p, 22]
    if (side === 'bottom') return [p, 200, p, 220]
    if (side === 'left') return [40, p, 22, p]
    return [200, p, 220, p]
  }
  const lines = (
    <svg viewBox="0 0 240 240" className={css.lines} role="group" aria-label={t('method.lines')}>
      {P.map(p => <line key={`v${p}`} x1={p} y1={40} x2={p} y2={200} stroke="var(--text-muted)" strokeWidth={1.5} />)}
      {P.map(p => <line key={`h${p}`} x1={40} y1={p} x2={200} y2={p} stroke="var(--text-muted)" strokeWidth={1.5} />)}
      {LINE_ENDS.map(e => {
        const [x, y, lx, ly] = endPos(e.side, e.i)
        const on = arudha?.sign === e.sign
        return (
          <g key={e.sign} role="button" tabIndex={0} aria-label={signName(e.sign)} className={css.pointer}
            onClick={() => pickSign(e.sign)} onKeyDown={ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); pickSign(e.sign) } }}>
            <circle cx={x} cy={y} r={9} fill={on ? 'var(--gold)' : 'var(--surface-1)'} stroke={on ? 'var(--gold)' : 'var(--border)'} />
            {showSigns && <text x={lx} y={ly + 3.5} textAnchor="middle" fontSize={10} fill="var(--text-secondary)">{e.sign}</text>}
          </g>
        )
      })}
    </svg>
  )

  const letterTable = (
    <div className={css.scroll}>
      <table aria-label={t('letterAria')} className={css.letters}>
        <thead>
          <tr>
            <th />
            {ELEMENTS.map(e => (
              <th key={e} className={css.elementTh}>
                <div>{ELEMENT_DEVANAGARI[e]}</div>
                {!hi && <div className={css.elementName}>{elementLabel(e, L)}</div>}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {LETTER_ROWS.map((row, ri) => (
            <tr key={ri}>
              <th scope="row" className={css.planetTh}>
                {ri > 0 && LETTER_ROWS[ri - 1][0].planet === row[0].planet ? '' : gName(row[0].planet)}
              </th>
              {row.map(c => {
                const on = letter === c
                return (
                  <td key={c.roman + c.pos}>
                    <button type="button" onClick={() => { setLetter(c); pickSign(readLetter(c).arudha) }} aria-pressed={on}
                      className={cn(css.letter, on && css.letterOn)}>
                      <span className={css.deva}>{c.deva}</span>
                      <span className={css.roman}>{c.roman}</span>
                    </button>
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )

  const dirSigns = dir ? SIGNS.filter(r => getRashiProfile(r).arudhaDirection === dir) : []
  const direction = (
    <div className={css.direction}>
      <div role="group" aria-label={t('directionAria')} className={css.compass}>
        {COMPASS.map((d, i) => d
          ? chip(directionLabel(d, L).split(' (')[0], dir === d, () => {
            setDir(d)
            const rs = SIGNS.filter(r => getRashiProfile(r).arudhaDirection === d)
            if (rs.length === 1) pickSign(rs[0])
          }, d)
          : <span key={i} />)}
      </div>
      {dir && (
        <div className={css.column}>
          <span className={css.muted}>{t('directionSigns', { dir: directionLabel(dir, L) })}</span>
          <div className={css.chips}>{dirSigns.map(r => chip(signName(r), arudha?.sign === r, () => pickSign(r), r))}</div>
        </div>
      )}
    </div>
  )

  const sut = arudha && asc != null ? sutra(asc, arudha.sign) : null
  const chat = arudha && asc != null && sun ? chatraLagna({ sunRashi: sun.rashi, udayaRashi: asc, arudhaRashi: arudha.sign }) : null
  const held = sincerity?.filter(c => c.holds) ?? []

  return (
    <div className={css.root}>
      <p className={css.muted}>{t('intro')}</p>

      {/* ── Find the Arudha ─────────────────────────────── */}
      <div className={css.box}>
        <h3 className={css.h3}>{t('findTitle')}</h3>
        <div role="tablist" aria-label={t('methodsAria')} className={css.methods}>
          {METHODS.map(m => (
            <button key={m} type="button" role="tab" aria-selected={method === m} onClick={() => setMethod(m)}
              className={cn(css.method, method === m && css.methodOn)}>
              {t(`method.${m}`)}
            </button>
          ))}
        </div>

        <p className={css.muted}>{t(`hint.${method}`)}</p>

        {method === 'number' && (
          <label className={css.field}>
            {t('numberLabel')}
            <input type="number" inputMode="numeric" min={1} max={108} value={num} onChange={e => onNumber(e.target.value)} className={css.input} aria-invalid={!numValid} />
            {!numValid && <span className={css.error}>{t('numberInvalid')}</span>}
          </label>
        )}

        {method === 'letter' && (
          <>
            {letterTable}
            {letter && letterReading && (
              <ul className={cn(css.body, css.list)}>
                <li>{t('letterResult', { letter: `${letter.deva} (${letter.roman})`, planet: gName(letter.planet), element: elementLabel(letter.element, L) })}</li>
                <li className={letterReading.benefic ? css.cTeal : css.cRose}>{t(letterReading.benefic ? 'letterBenefic' : 'letterMalefic')}</li>
                <li><span className={cn(css.bold, TONE_CLASS[letterReading.element.tone])}>{t('byElement', { result: letterReading.element.text })}</span></li>
                {letterReading.vowel && <li><span className={cn(css.bold, TONE_CLASS[letterReading.vowel.tone])}>{t('byVowel', { result: letterReading.vowel.text })}</span></li>}
              </ul>
            )}
          </>
        )}

        {method === 'chakra' && chakra}
        {method === 'lines' && lines}
        {method === 'direction' && direction}

        {(method === 'chakra' || method === 'lines') && (
          <label className={css.toggle}>
            <input type="checkbox" checked={showSigns} onChange={e => setShowSigns(e.target.checked)} />
            {t('showSigns')}
          </label>
        )}

        <div className={css.column}>
          <span className={css.muted}>{t('pickHint')}</span>
          <div role="group" aria-label={t('pickAria')} className={css.chips}>
            {SIGNS.map(r => chip(signName(r), arudha?.sign === r, () => pickSign(r), r, r === asc))}
          </div>
        </div>

        {arudha && (
          <div className={css.result}>
            <strong className={css.resultText} aria-live="polite">
              {arudha.nav
                ? t('resultNav', { sign: signName(arudha.sign), n: arudha.nav.navamsha, from: dm(arudha.nav.from), to: dm(arudha.nav.to) })
                : t('result', { sign: signName(arudha.sign) })}
            </strong>
            <button type="button" onClick={() => { setArudha(null); setNum(''); setLetter(null); setDir(null) }}
              className={css.clear}>
              {t('clear')}
            </button>
          </div>
        )}
      </div>

      {/* ── With the cast chart ─────────────────────────── */}
      <div className={cn(css.box, chart && css.boxGold)}>
        <h3 className={css.h3}>{t('chartTitle')}</h3>
        {!chart || asc == null ? <p className={css.muted}>{t('castHint')}</p> : (
          <>
            <p className={css.body}>{t('udaya')}: <strong>{signName(asc)}</strong>{arudha && <> · {t('arudhaShort')}: <strong>{signName(arudha.sign)}</strong></>}</p>
            {!arudha ? <p className={css.muted}>{t('needArudha')}</p> : (
              <ul className={cn(css.body, css.list, css.listLoose)}>
                {sut && (
                  <li>
                    <strong>{t('sutra')}:</strong>{' '}
                    <span className={cn(css.bold, TONE_CLASS[SUTRA_TONE[sut.kind]])}>
                      {t('sutraLine', { u: gName(sut.udayaLord), a: gName(sut.arudhaLord), kind: t(`sutraKind.${sut.kind}`) })}
                    </span>
                    {sut.udayaLord !== sut.arudhaLord && (
                      <span className={css.block}>
                        {t('sutraBoth', { u: gName(sut.udayaLord), a: gName(sut.arudhaLord), r1: t(`rel.${sut.fromUdaya}`), r2: t(`rel.${sut.fromArudha}`) })}
                      </span>
                    )}
                  </li>
                )}
                {chat && sun && (
                  <li>
                    <strong>{t('chatra')}: {signName(chat.chatra)}</strong>
                    <span className={css.block}>
                      {t('chatraLine', { sun: signName(sun.rashi), veethi: signName(chat.veethi), count: chat.count, chatra: signName(chat.chatra) })}
                    </span>
                  </li>
                )}
                {arudha.sign === asc && <li className={css.cTeal}>{t('same')}</li>}
              </ul>
            )}
          </>
        )}
      </div>

      {/* ── Sincerity ───────────────────────────────────── */}
      {sincerity && (
        <div className={css.box}>
          <h3 className={css.h3}>{t('sincerityTitle')}</h3>
          <p className={css.body}>{t('sinceritySummary', { insincere: held.filter(c => c.kind === 'insincere').length, sincere: held.filter(c => c.kind === 'sincere').length })}</p>
          <ul className={css.signs}>
            {sincerity.map(c => {
              const tone = c.holds ? (c.kind === 'sincere' ? css.cTeal : css.cRose) : css.cMuted
              return (
                <li key={c.id} className={css.signRow}>
                  <span className={cn(css.signTag, tone)}>
                    {c.holds == null ? t('unknown') : c.holds ? t(c.kind === 'sincere' ? 'sincereSign' : 'insincereSign') : t('absent')}
                  </span>
                  <span className={c.holds ? css.cPrimary : css.cSecondary}>
                    {c.rule}
                    {c.planets.length > 0 && <span className={css.cMuted}> ({c.planets.map(gName).join(', ')})</span>}
                  </span>
                </li>
              )
            })}
          </ul>
          <p className={css.muted}>{t('sincerityNote')}</p>
        </div>
      )}

      {/* ── Ashtamangala ────────────────────────────────── */}
      <div className={css.box}>
        <h3 className={css.h3}>{t('ashtaTitle')}</h3>
        <p className={css.muted}>{t('ashtaHint')}</p>
        <label className={css.field}>
          {t('ashtaLabel')}
          <input type="text" inputMode="numeric" maxLength={3} value={figure} onChange={e => setFigure(e.target.value.replace(/\D/g, ''))} className={css.input} aria-invalid={figure.length === 3 && !ashta} />
          {figure.length > 0 && !ashta && <span className={css.error}>{t('ashtaInvalid')}</span>}
        </label>
        {ashta && (
          <div className={css.digits}>
            {ashta.map(d => (
              <div key={d.place} className={css.digit}>
                <div className={css.digitPlace}>{t(`place.${d.place}`)} · {d.row.n}</div>
                <div className={css.digitTitle}>{gName(d.row.planet)} · {d.yoniLabel}</div>
                <div className={css.digitMeta}>{d.animalLabel} · {elementLabel(d.row.element, L)}</div>
                <p className={cn(css.body, css.digitText, TONE_CLASS[d.planetReading.tone])}>{d.planetReading.text}</p>
                <p className={cn(css.body, css.digitText, TONE_CLASS[d.yoniReading.tone])}>{d.yoniReading.text}</p>
              </div>
            ))}
          </div>
        )}
        <p className={css.muted}>{t('ashtaStrength')}</p>
        <details>
          <summary className={css.summary}>{t('ashtaTable')}</summary>
          <div className={css.tableWrap}>
            <table className={css.table}>
              <thead>
                <tr>{(['n', 'planet', 'yoni', 'animal', 'element', 'reading'] as const).map(k => <th key={k} className={css.th}>{t(`col.${k}`)}</th>)}</tr>
              </thead>
              <tbody>
                {ASHTAMANGALA.map(r => (
                  <tr key={r.n} className={css.row}>
                    <td className={css.td}>{r.n}</td>
                    <td className={cn(css.td, css.bold)}>{gName(r.planet)}</td>
                    <td className={css.td}>{labels.yoni[r.yoni]}</td>
                    <td className={css.td}>{labels.animal[r.animal]}</td>
                    <td className={css.td}>{elementLabel(r.element, L)}</td>
                    <td className={cn(css.td, css.cSecondary)}>{ashtaPlanetReadingText(r.planet, L)} {ashtaYoniReadingText(r.yoni, L)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      </div>

      {/* ── Reference ───────────────────────────────────── */}
      <div className={css.box}>
        <h3 className={css.h3}>{t('referenceTitle')}</h3>
        {arudhaReference(L).map(s => (
          <details key={s.id}>
            <summary className={css.refSummary}>{s.title}</summary>
            <ul className={cn(css.body, css.list, css.refList)}>
              {s.points.map(p => <li key={p}>{p}</li>)}
            </ul>
            {s.table && (
              <dl className={css.dl}>
                {s.table.map(([a, b]) => (
                  <div key={a} className={css.contents}>
                    <dt className={css.cMuted}>{a}</dt>
                    <dd className={css.dd}>{b}</dd>
                  </div>
                ))}
              </dl>
            )}
          </details>
        ))}
      </div>
    </div>
  )
}
