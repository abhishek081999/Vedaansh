'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/prashna/PrashnaTajikaCard.tsx
//  M1: the Tajika yogas between the lagna lord and a chosen matter's lord,
//  and every ithasala / ishrafa among the seven planets.
// ─────────────────────────────────────────────────────────────

import { useMemo, useState } from 'react'
import { useTranslations } from 'next-intl'
import { useLang } from '@/i18n/useLang'
import { GRAHA_HI } from '@/i18n/jyotish'
import { GRAHA_NAMES, type ChartOutput, type GrahaData, type GrahaId, type Rashi } from '@/types/astrology'
import { TAJIKA_SEVEN, exactWait, findAllTajikaYogas, findTajikaYogas, futureIthasala, tajikaLink, type TajikaLink } from '@/lib/engine/tajika'
import { VEDIC_TOPICS, matterSignificator, tajikaYogaFactor, type VedicPolarity, type VedicTopic } from '@/lib/engine/vedicPrashna'
import { VEDIC_TOPIC_HI } from '@/lib/engine/locale/vedicPrashna.hi'
import { PrashnaTajikaWheel, linkKey } from './PrashnaTajikaWheel'
import { PrashnaTajikaGridChart } from './PrashnaTajikaGridChart'
import { useChartStyleOptional } from '@/components/providers/ChartStyleProvider'
import { panchavargiyaFor, type BalaBand } from '@/lib/engine/tajikaBala'
import { TOPIC_SAHAMS, computeSahams, type SahamId } from '@/lib/engine/tajikaSahams'
import { RASHI_HI } from '@/i18n/jyotish'
import { RASHI_NAMES } from '@/types/astrology'
import { ithasalaWorking, prashnaClassCases, prashnaClassRules, readTajikaHit, sahamCheck, tajikaYogaGuide } from '@/lib/engine/prashnaTajikaGuide'
import { BOOK_TOPIC_SAHAMS, bookSahams, readBookSaham, readTajikaBook, type BookTone } from '@/lib/engine/prashnaTajikaBook'
import { cn } from '@/lib/ui/cn'
import styles from './PrashnaTajikaCard.module.css'

const BOOK_TONE: Record<BookTone, string> = { good: 'var(--teal)', mixed: 'var(--gold)', bad: 'var(--rose)', neutral: 'var(--text-secondary)' }

const LORDS: Record<number, GrahaId> = { 1: 'Ma', 2: 'Ve', 3: 'Me', 4: 'Mo', 5: 'Su', 6: 'Me', 7: 'Ve', 8: 'Ma', 9: 'Ju', 10: 'Sa', 11: 'Sa', 12: 'Ju' }
const BAND_TONE: Record<BalaBand, string> = { strong: 'var(--teal)', middling: 'var(--gold)', weak: 'var(--rose)' }
type Pane = 'yogas' | 'book' | 'bala' | 'sahams' | 'guide'
type ChartKind = 'north' | 'south' | 'circle'
const PARTS = ['kshetra', 'ucca', 'hadda', 'drekkana', 'navamsa'] as const
const PART_MAX = { kshetra: 30, ucca: 20, hadda: 15, drekkana: 10, navamsa: 5 }

const TONE: Record<VedicPolarity, string> = { favourable: 'var(--teal)', unfavourable: 'var(--rose)', mixed: 'var(--gold)', descriptive: 'var(--text-secondary)' }
const ORD_HI = ['', 'पहले', 'दूसरे', 'तीसरे', 'चौथे', 'पाँचवें', 'छठे', 'सातवें', 'आठवें', 'नौवें', 'दसवें', 'ग्यारहवें', 'बारहवें']
const ordEn = (n: number) => `${n}${n === 1 ? 'st' : n === 2 ? 'nd' : n === 3 ? 'rd' : 'th'}`

type Row = { link: TajikaLink; kind: 'ithasala' | 'ishrafa' | 'future' }

export function PrashnaTajikaCard({ chart }: { chart: ChartOutput }) {
  const t = useTranslations('prashna.m1.tajika')
  const tp = useTranslations('prashna.polarity')
  const { lang } = useLang()
  const hi = lang === 'hi'
  const [topic, setTopic] = useState<VedicTopic>('general')
  const [focus, setFocus] = useState<GrahaId[] | null>(null)
  const [pane, setPane] = useState<Pane>('yogas')
  const globalStyle = useChartStyleOptional()?.chartStyle
  const [picked, setPicked] = useState<ChartKind | null>(null)
  const chartKind: ChartKind = picked ?? (globalStyle === 'north' || globalStyle === 'south' || globalStyle === 'circle' ? globalStyle : 'north')
  const [hotSaham, setHotSaham] = useState<SahamId | null>(null)
  const name = (id: GrahaId) => (hi ? GRAHA_HI[id] ?? id : GRAHA_NAMES[id] ?? id)

  const asc = chart.lagnas.ascRashi as Rashi
  const grahas = useMemo(() => {
    const out: Record<string, GrahaData> = {}
    for (const g of chart.grahas) if (TAJIKA_SEVEN.includes(g.id)) out[g.id] = g
    return out
  }, [chart.grahas])
  const meta = VEDIC_TOPICS.find(x => x.id === topic)!
  const lagnaLord = LORDS[asc]
  const matter = matterSignificator(LORDS[((asc - 1 + meta.house - 1) % 12) + 1], meta.house)
  const matterLord = matter.lord

  const bala = useMemo(() => panchavargiyaFor(grahas, TAJIKA_SEVEN), [grahas])
  const sahams = useMemo(
    () => (TAJIKA_SEVEN.every(id => grahas[id]) ? computeSahams({ ascDegree: chart.lagnas.ascDegree, grahas }, hi ? 'hi' : 'en') : []),
    [grahas, chart.lagnas.ascDegree, hi],
  )
  const topicSahams = TOPIC_SAHAMS[topic] ?? []
  const signName = (r: Rashi) => (hi ? RASHI_HI[r] : RASHI_NAMES[r])
  const kindLabel = (k: 'ithasala' | 'ishrafa' | 'future') => (k === 'future' ? `${t('future')} ${t('ithasala')}` : t(k))
  const sahamMarks = sahams.filter(x => topicSahams.includes(x.id) || x.id === hotSaham).map(x => ({ id: x.id, label: `${x.name} ${t('saham')}`, lon: x.longitude, hot: x.id === hotSaham }))

  const factors = useMemo(() => {
    const house = (id: GrahaId) => ((grahas[id].rashi - asc + 12) % 12) + 1
    const band = (id: GrahaId) => bala[id]?.band ?? 'middling'
    const all: Record<string, GrahaData> = {}
    for (const g of chart.grahas) all[g.id] = g
    return findTajikaYogas({ grahas, house, band }, lagnaLord, matterLord)
      .map(y => ({
        ...tajikaYogaFactor(y, lang),
        planets: y.id === 'ikkabala' || y.id === 'induvara' ? null : y.planets,
        yoga: y.id,
        reading: readTajikaHit(y, { grahas: all, ascRashi: asc, band }, lang),
      }))
  }, [grahas, chart.grahas, asc, bala, lagnaLord, matterLord, lang])
  const allYogas = useMemo(() => {
    const house = (id: GrahaId) => ((grahas[id].rashi - asc + 12) % 12) + 1
    const band = (id: GrahaId) => bala[id]?.band ?? 'middling'
    const sigKey = [lagnaLord, matterLord].sort().join('-')
    return findAllTajikaYogas({ grahas, house, band })
      .filter(p => [...p.pair].sort().join('-') !== sigKey)
      .map(p => ({
        pair: p.pair,
        items: p.hits.map(y => ({ ...tajikaYogaFactor(y, lang), planets: y.planets, yoga: y.id })),
      }))
      .sort((x, y) => Math.max(...y.items.map(i => i.weight)) - Math.max(...x.items.map(i => i.weight)))
  }, [grahas, asc, bala, lagnaLord, matterLord, lang])
  const allYogaCount = allYogas.reduce((n, p) => n + p.items.length, 0)
  const guide = useMemo(() => tajikaYogaGuide(lang), [lang])
  const rules = useMemo(() => prashnaClassRules(lang), [lang])
  const cases = useMemo(() => prashnaClassCases(lang), [lang])

  const bookChart = useMemo(() => ({ ascRashi: asc, ascDegree: chart.lagnas.ascDegree, grahas: chart.grahas }), [asc, chart.lagnas.ascDegree, chart.grahas])
  const book = useMemo(() => readTajikaBook(bookChart, lagnaLord, matterLord, lang), [bookChart, lagnaLord, matterLord, lang])
  const bookSahamList = useMemo(() => bookSahams(bookChart, lang), [bookChart, lang])
  const bookTopic = useMemo(
    () => (BOOK_TOPIC_SAHAMS[topic] ?? []).map(id => bookSahamList.find(x => x.id === id)).filter(x => x !== undefined).map(x => readBookSaham(bookChart, x, lang)),
    [topic, bookSahamList, bookChart, lang],
  )

  const rows = useMemo(() => {
    const ids = TAJIKA_SEVEN.filter(id => grahas[id])
    const out: Row[] = []
    for (let i = 0; i < ids.length; i++) {
      for (let j = i + 1; j < ids.length; j++) {
        const a = grahas[ids[i]], b = grahas[ids[j]]
        const l = tajikaLink(a, b)
        if (l.type !== 'none') { out.push({ link: l, kind: l.type }); continue }
        const f = futureIthasala(a, b)
        if (f) out.push({ link: f, kind: 'future' })
      }
    }
    const rank = { ithasala: 0, future: 1, ishrafa: 2 }
    return out.sort((x, y) => rank[x.kind] - rank[y.kind] || x.link.gap - y.link.gap)
  }, [grahas])

  const chip = (label: string, value: string) => (
    <div className={styles.chip}>
      <div className={styles.chipLabel}>{label}</div>
      <div className={styles.chipValue}>{value}</div>
    </div>
  )
  const polarityLabel = (p: VedicPolarity) => tp(p === 'descriptive' ? 'note' : p)

  return (
    <section className={cn('card', styles.root)}>
      <div className={styles.head}>
        <div className={styles.minW0}>
          <div className="label-caps">{t('title')}</div>
          <p className={styles.sub}>{t('sub')}</p>
        </div>
        <label className={styles.matterLabel}>
          {t('matter')}
          <select value={topic} onChange={e => setTopic(e.target.value as VedicTopic)} className={styles.select}>
            {VEDIC_TOPICS.map(x => <option key={x.id} value={x.id}>{hi ? VEDIC_TOPIC_HI[x.id] ?? x.label : x.label}</option>)}
          </select>
        </label>
      </div>

      <div className={styles.chipGrid}>
        {chip(t('querist'), name(lagnaLord))}
        {chip(matter.moon ? t('matterMoon') : t('matterLord', { ord: hi ? ORD_HI[meta.house] : ordEn(meta.house) }), name(matterLord))}
      </div>

      <div className={styles.body}>
      {/* Sticky below the site header, so the chart stays in view beside a long yoga list. In one column it has no room to move. */}
      <figure className={styles.figure}>
        <div role="tablist" aria-label={t('chartAria')} className={cn(styles.segmented, styles.segmentedChart)}>
          {(['north', 'south', 'circle'] as const).map(v => (
            <button key={v} type="button" role="tab" aria-selected={chartKind === v} onClick={() => setPicked(v)}
              className={cn(styles.segBtn, styles.segBtnChart, chartKind === v && styles.segBtnOn)}>
              {t(`chartKind.${v}`)}
            </button>
          ))}
        </div>
        {chartKind === 'circle' ? (
          <PrashnaTajikaWheel grahas={grahas} ascDegree={chart.lagnas.ascDegree} ascRashi={asc} links={rows}
            sigs={[lagnaLord, matterLord]} focus={focus} hi={hi} label={t('wheelAria')} kindLabel={kindLabel} markers={sahamMarks} />
        ) : (
          <PrashnaTajikaGridChart variant={chartKind} grahas={grahas} ascRashi={asc} links={rows}
            sigs={[lagnaLord, matterLord]} focus={focus} hi={hi} label={t('wheelAria')} kindLabel={kindLabel} markers={sahamMarks} />
        )}
        <figcaption className={styles.legend}>
          {([['ithasala', undefined], ['future', '1.5 4'], ['ishrafa', '6 4']] as const).map(([k, dash]) => (
            <span key={k} className={styles.legendItem}>
              <svg width="22" height="6" aria-hidden><line x1="1" y1="3" x2="21" y2="3" stroke={k === 'ishrafa' ? 'var(--text-muted)' : 'var(--text-secondary)'} strokeWidth="2" strokeLinecap="round" strokeDasharray={dash} /></svg>
              {k === 'future' ? `${t('future')} ${t('ithasala')}` : t(k)}
            </span>
          ))}
          <span className={styles.legendItem}><i aria-hidden className={cn(styles.dot, styles.dotFriendly)} />{t('friendly')}</span>
          <span className={styles.legendItem}><i aria-hidden className={cn(styles.dot, styles.dotHostile)} />{t('hostile')}</span>
          <span className={styles.legendItem}><i aria-hidden className={cn(styles.dot, styles.dotSig)} />{t('sigLegend')}</span>
          {topicSahams.length > 0 && <span className={styles.legendItem}><i aria-hidden className={styles.diamond} />{t('saham')}</span>}
        </figcaption>
        <p className={styles.hint}>{chartKind === 'circle' ? t('wheelHint') : t('gridHint')}</p>
      </figure>
      <div className={styles.panes}>
      <div role="tablist" aria-label={t('paneAria')} className={cn(styles.segmented, styles.segmentedPane)}>
        {(['yogas', 'book', 'bala', 'sahams', 'guide'] as const).map(v => (
          <button key={v} type="button" role="tab" aria-selected={pane === v} onClick={() => setPane(v)}
            className={cn(styles.segBtn, styles.segBtnPane, pane === v && styles.segBtnOn)}>
            {t(`pane.${v}`)}
          </button>
        ))}
      </div>

      {pane === 'yogas' && lagnaLord === matterLord && (
        <p className={styles.msg}>{t('sameLord')}</p>
      )}
      {pane === 'yogas' && (factors.length === 0 ? (lagnaLord === matterLord ? null : (
        <p className={styles.msg}>{t('none')}</p>
      )) : (
        <ul className={cn(styles.plainList, styles.gap45)}>
          {factors.map(f => (
            <li key={f.id} tabIndex={0} onMouseEnter={() => setFocus(f.planets)} onMouseLeave={() => setFocus(null)} onFocus={() => setFocus(f.planets)} onBlur={() => setFocus(null)} className={cn(styles.hoverable, styles.box, styles.pad55)}>
              <div className={cn(styles.rowBetween, styles.wrap)}>
                <span className={styles.yogaTitle}>{f.title}</span>
                <span className={styles.polarity} style={{ color: TONE[f.polarity] }}>{polarityLabel(f.polarity)}</span>
              </div>
              <div className={styles.detail}>{f.detail}</div>
              {(() => {
                const g = guide.find(x => x.id === f.yoga)
                if (!g && f.reading.length === 0) return null
                return (
                  <details className={styles.howTo}>
                    <summary className={styles.howToSummary}>{t('howToRead')}</summary>
                    <div className={styles.howToBody}>
                      {g && <p className={styles.p0}>{g.means}</p>}
                      {f.reading.length > 0 && (
                        <div>
                          <div className={styles.miniLabel}>{t('inThisChart')}</div>
                          <ul className={styles.miniList}>{f.reading.map(x => <li key={x}>{x}</li>)}</ul>
                        </div>
                      )}
                      {g && g.check.length > 0 && (
                        <div>
                          <div className={styles.miniLabel}>{t('alsoCheck')}</div>
                          <ul className={styles.miniList}>{g.check.map(x => <li key={x}>{x}</li>)}</ul>
                        </div>
                      )}
                      {g?.classNote && <p className={styles.classNote}>{g.classNote}</p>}
                    </div>
                  </details>
                )
              })()}
            </li>
          ))}
        </ul>
      ))}

      {pane === 'yogas' && (
        <div className={styles.allYogas}>
          <div>
            <div className={styles.sectionTitle}>{t('allYogas', { n: allYogaCount })}</div>
            <p className={styles.sectionSub}>{t('allYogasSub')}</p>
          </div>
          {allYogas.length === 0 ? (
            <p className={cn(styles.msg, styles.msgSmall)}>{t('allYogasEmpty')}</p>
          ) : (
            <ul className={cn(styles.plainList, styles.gap4)}>
              {allYogas.map(p => (
                <li key={p.pair.join('-')} className={cn(styles.box, styles.pad45)}>
                  <div className={styles.pairName}>{name(p.pair[0])} · {name(p.pair[1])}</div>
                  <ul className={cn(styles.plainList, styles.gap3)}>
                    {p.items.map(f => (
                      <li key={f.id} tabIndex={0} onMouseEnter={() => setFocus(f.planets)} onMouseLeave={() => setFocus(null)} onFocus={() => setFocus(f.planets)} onBlur={() => setFocus(null)} className={styles.hoverable}>
                        <div className={styles.rowBetween}>
                          <span className={cn(styles.yogaTitle, styles.yogaTitleSmall)}>{f.title}</span>
                          <span className={cn(styles.polarity, styles.polaritySmall)} style={{ color: TONE[f.polarity] }}>{polarityLabel(f.polarity)}</span>
                        </div>
                        <div className={styles.detailMuted}>{f.detail}</div>
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {pane === 'guide' && (
        <div className={styles.stack5}>
          <p className={styles.lede}>{t('guideSub')}</p>
          <ul className={cn(styles.plainList, styles.gap35)}>
            {guide.map(g => {
              const here = factors.some(f => f.yoga === g.id) || allYogas.some(p => p.items.some(i => i.yoga === g.id))
              return (
                <li key={g.id}>
                  <details open={here} className={cn(styles.box, styles.guideItem, here && styles.guideItemHere)}>
                    <summary className={styles.guideSummary}>
                      {g.name}{here && <span className={styles.inChart}>{t('inChart')}</span>}
                    </summary>
                    <div className={styles.guideBody}>
                      <p className={styles.p0}>{g.means}</p>
                      {g.check.length > 0 && <ul className={styles.guideList}>{g.check.map(x => <li key={x}>{x}</li>)}</ul>}
                      {g.classNote && <p className={styles.classNote}>{g.classNote}</p>}
                    </div>
                  </details>
                </li>
              )
            })}
          </ul>
          {rules.map(r => (
            <section key={r.id} className={cn(styles.box, styles.pad5)}>
              <div className={styles.sectionTitle}>{r.title}</div>
              <ul className={styles.ruleList}>
                {r.points.map(x => <li key={x}>{x}</li>)}
              </ul>
            </section>
          ))}
          <div className={styles.sectionTitle}>{t('casesTitle')}</div>
          <ul className={cn(styles.plainList, styles.gap35)}>
            {cases.map(c => (
              <li key={c.id}>
                <details className={cn(styles.box, styles.guideItem)}>
                  <summary className={styles.guideSummary}>{c.title}</summary>
                  <div className={styles.guideBody}>
                    <p className={styles.p0}>{c.question}</p>
                    <div className={styles.miniLabel}>{t('caseChart')}</div>
                    <ul className={styles.guideList}>{c.chart.map(x => <li key={x}>{x}</li>)}</ul>
                    <div className={styles.miniLabel}>{t('caseReading')}</div>
                    <ul className={styles.guideList}>{c.reading.map(x => <li key={x}>{x}</li>)}</ul>
                    {c.outcome && (<><div className={styles.miniLabel}>{t('caseOutcome')}</div><p className={styles.p0}>{c.outcome}</p></>)}
                    <p className={styles.classNote}>{c.lesson}</p>
                  </div>
                </details>
              </li>
            ))}
          </ul>
        </div>
      )}

      {pane === 'book' && (
        <div className={styles.stack5}>
          <p className={styles.lede}>{t('bookSub')}</p>
          {[...book, ...bookTopic].length === 0 ? (
            <p className={styles.msg}>{t('none')}</p>
          ) : (
            <ul className={cn(styles.plainList, styles.gap45)}>
              {[...book, ...bookTopic].map(r => (
                <li key={r.id} className={cn(styles.box, styles.pad55)}>
                  <div className={styles.yogaTitle}>
                    <span aria-hidden className={styles.toneDot} style={{ background: BOOK_TONE[r.tone] }} />
                    {r.title}
                  </div>
                  <div className={styles.detail}>{r.text}</div>
                </li>
              ))}
            </ul>
          )}
          <details>
            <summary className={styles.moreSummary}>{t('bookSahams', { n: bookSahamList.length })}</summary>
            <div className={styles.tableScroll}>
              <table className={styles.table}>
                <tbody>
                  {bookSahamList.map(x => (
                    <tr key={x.id} className={styles.tr}>
                      <td className={cn(styles.td, styles.tdName, x.adverse && styles.bad)}>{x.name}</td>
                      <td className={cn(styles.td, styles.tdMuted)}>{x.for}</td>
                      <td className={cn(styles.td, styles.nowrap)}>{signName(x.rashi)} {x.degree.toFixed(1)}°</td>
                      <td className={cn(styles.td, styles.right, [6, 8, 12].includes(x.house) && styles.bad)}>{x.house}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        </div>
      )}

      {pane === 'bala' && (
        <div>
          <div className={styles.scrollX}>
            <table className={cn(styles.table, styles.tableBala)}>
              <thead>
                <tr className={styles.balaHead}>
                  <th className={cn(styles.th, styles.thLeft)}>{t('bala.planet')}</th>
                  {PARTS.map(k => <th key={k} title={t(`bala.${k}Full`)} className={styles.th}>{t(`bala.${k}`)}<div className={styles.thMax}>/{PART_MAX[k]}</div></th>)}
                  <th className={cn(styles.th, styles.thTotal)}>{t('bala.total')}<div className={styles.thMax}>/20</div></th>
                </tr>
              </thead>
              <tbody>
                {TAJIKA_SEVEN.filter(id => bala[id]).map(id => {
                  const b = bala[id]
                  const sig = id === lagnaLord || id === matterLord
                  return (
                    <tr key={id} tabIndex={0} onMouseEnter={() => setFocus([id])} onMouseLeave={() => setFocus(null)} onFocus={() => setFocus([id])} onBlur={() => setFocus(null)}
                      className={cn(styles.tr, styles.balaRow, sig && styles.trSig)}>
                      <td className={cn(styles.balaName, sig && styles.balaNameSig)}>{name(id)}</td>
                      {PARTS.map(k => {
                        const part = b[k] as { points: number; lord?: GrahaId; relation?: string }
                        return (
                          <td key={k} className={styles.balaTd}
                            title={part.lord ? `${name(part.lord)} · ${t(`rel.${part.relation}`)}` : undefined}>
                            {part.points.toFixed(part.points % 1 ? 2 : 0)}
                          </td>
                        )
                      })}
                      <td className={styles.balaTotal}>
                        <div className={styles.balaTotalRow}>
                          <div aria-hidden className={styles.track}>
                            <div className={styles.fill} style={{ width: `${Math.min(100, (b.total / 20) * 100)}%`, background: BAND_TONE[b.band] }} />
                          </div>
                          <strong style={{ color: BAND_TONE[b.band] }}>{b.total.toFixed(1)}</strong>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
          <p className={styles.note}>{t('bala.note')}</p>
        </div>
      )}

      {pane === 'sahams' && (
        <div className={styles.stack5}>
          {topicSahams.length > 0 && (
            <div className={styles.sahamGrid}>
              {topicSahams.map(id => sahams.find(x => x.id === id)).filter(x => x !== undefined).map(x => {
                const band = bala[x.lord]?.band ?? 'middling'
                const bad = [6, 8, 12].includes(x.house)
                return (
                  <div key={x.id} tabIndex={0} onMouseEnter={() => { setHotSaham(x.id); setFocus([x.lord]) }} onMouseLeave={() => { setHotSaham(null); setFocus(null) }}
                    onFocus={() => { setHotSaham(x.id); setFocus([x.lord]) }} onBlur={() => { setHotSaham(null); setFocus(null) }}
                    className={cn(styles.box, styles.pad5)}>
                    <div className={styles.miniLabel}>{t('sahamFor')}</div>
                    <div className={styles.sahamName}>{x.name}</div>
                    <div className={styles.sahamText}>
                      {signName(x.rashi)} {x.degree.toFixed(1)}° · <span className={cn(bad && styles.bad)}>{t('house', { n: x.house })}</span>
                      <br />{t('lordIs', { lord: name(x.lord) })} <strong style={{ color: BAND_TONE[band] }}>{t(`band.${band}`)}</strong> ({bala[x.lord]?.total.toFixed(1)}/20)
                    </div>
                    {sahamCheck(x.id, lang) && <div className={styles.sahamCheck}>{sahamCheck(x.id, lang)}</div>}
                  </div>
                )
              })}
            </div>
          )}
          <details>
            <summary className={styles.moreSummary}>{t('allSahams', { n: sahams.length })}</summary>
            <div className={cn(styles.tableScroll, styles.tableScrollTall)}>
              <table className={styles.table}>
                <tbody>
                  {sahams.map(x => (
                    <tr key={x.id} tabIndex={0} onMouseEnter={() => setHotSaham(x.id)} onMouseLeave={() => setHotSaham(null)} onFocus={() => setHotSaham(x.id)} onBlur={() => setHotSaham(null)}
                      className={cn(styles.tr, topicSahams.includes(x.id) && styles.trSig)}>
                      <td className={cn(styles.td, styles.tdName)}>{x.name}</td>
                      <td className={cn(styles.td, styles.nowrap)}>{signName(x.rashi)} {x.degree.toFixed(1)}°</td>
                      <td className={cn(styles.td, styles.right, [6, 8, 12].includes(x.house) && styles.bad)}>{x.house}</td>
                      <td className={cn(styles.td, styles.tdMuted, styles.nowrap)}>{x.formula.join(' − ').replace(/ − ([^−]+)$/, ' + $1')}{x.plus30 ? ' +30°' : ''}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
          <p className={cn(styles.note, styles.noteFlush)}>{t('sahamNote')}</p>
        </div>
      )}
      </div>
      </div>

      <div>
        <div className={styles.linksLabel}>{t('links', { n: rows.length })}</div>
        {rows.length === 0 ? (
          <p className={cn(styles.msg, styles.msgSmall)}>{t('linksEmpty')}</p>
        ) : (
          <div className={styles.linkGrid}>
            {rows.map(({ link: l, kind }) => (
              <div key={linkKey(l)} tabIndex={0} onMouseEnter={() => setFocus([l.fast, l.slow])} onMouseLeave={() => setFocus(null)} onFocus={() => setFocus([l.fast, l.slow])} onBlur={() => setFocus(null)} className={styles.linkCard}>
                <div className={styles.linkHead}>
                  <strong className={styles.linkPair}>{name(l.fast)} → {name(l.slow)}</strong>
                  <span className={cn(styles.linkKind, kind === 'ishrafa' ? styles.cRose : l.aspect === 'friendly' ? styles.cTeal : styles.cGold)}>
                    {kind === 'future' ? `${t('future')} ${t('ithasala')}` : t(kind)}
                  </span>
                </div>
                <div className={styles.cMuted}>
                  {l.aspect !== 'none' && `${l.conjunction ? t('conjunction') : t(l.aspect)} · `}{t('gap', { gap: l.gap, orb: l.orb })}
                  {kind !== 'ishrafa' && (l.perfected ? ` · ${t('perfected')}` : l.daysAtCurrentSpeed != null && (() => {
                    const w = exactWait(l.daysExact ?? l.daysAtCurrentSpeed)
                    return ` · ${t(w.unit, { n: w.n })}`
                  })())}
                </div>
                {kind !== 'future' && grahas[l.fast] && grahas[l.slow] && (
                  <details className={styles.working}>
                    <summary className={styles.workingSummary}>{t('working')}</summary>
                    <ol className={styles.workingList}>
                      {ithasalaWorking(grahas[l.fast], grahas[l.slow], lang).map(x => <li key={x}>{x}</li>)}
                    </ol>
                  </details>
                )}
              </div>
            ))}
          </div>
        )}
        <p className={styles.linksNote}>{t('note')}</p>
      </div>
    </section>
  )
}
