'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/prashna/PrashnaQuickEssentials.tsx
//  Quick Prashna Essentials: miscellaneous techniques — live
//  analysis/prediction plus detailed reference tabs.
// ─────────────────────────────────────────────────────────────

import { useMemo, useState } from 'react'
import { useTranslations } from 'next-intl'
import type { ChartOutput, GrahaId, Rashi } from '@/types/astrology'
import { useLang } from '@/i18n/useLang'
import {
  readQuick, quickSections, SNAPSHOT_ROWS, CHANDRA_KRIYA, CHANDRA_VELA, CHANDRA_AVASTHA,
  HORA_LORD_RESULT, HORA_SPECIAL_ACTS, OMEN_AUSPICIOUS, OMEN_INAUSPICIOUS, OMEN_ILLNESS,
  OMEN_MARRIAGE, OMEN_CHILDREN, type QuickChart, type QuickTone,
} from '@/lib/engine/prashnaQuick'

const TONE: Record<QuickTone, string> = { good: 'var(--teal)', mixed: 'var(--gold)', bad: 'var(--rose)', neutral: 'var(--text-secondary)' }
const TIMING_TONE = { clear: 'var(--teal)', caution: 'var(--gold)', heavy: 'var(--rose)' } as const
const NODE_TONE = { harsh: 'var(--rose)', softened: 'var(--teal)', mild: 'var(--gold)', clear: 'var(--teal)' } as const

const card: React.CSSProperties = { padding: '0.75rem 0.85rem', borderRadius: 10, background: 'var(--surface-2)', border: '1px solid var(--border-soft)', display: 'flex', flexDirection: 'column', gap: '0.45rem', minWidth: 0 }
const h3: React.CSSProperties = { margin: 0, fontSize: 'var(--text-ui)', fontFamily: 'var(--font-display)', color: 'var(--text-gold)' }
const small: React.CSSProperties = { margin: 0, fontSize: 'var(--text-xs)', color: 'var(--text-secondary)', lineHeight: 1.55 }
const ul: React.CSSProperties = { margin: 0, paddingLeft: '1.1rem', display: 'flex', flexDirection: 'column', gap: '0.3rem', fontSize: 'var(--text-xs)', lineHeight: 1.5, color: 'var(--text-secondary)' }
const tile: React.CSSProperties = { padding: '0.45rem 0.6rem', borderRadius: 8, background: 'var(--surface-1)', border: '1px solid var(--border-soft)' }
const label: React.CSSProperties = { fontSize: 'var(--text-3xs)', color: 'var(--text-muted)' }
const value: React.CSSProperties = { fontSize: 'var(--text-ui)', fontWeight: 600, color: 'var(--text-primary)' }
const sub: React.CSSProperties = { fontSize: 'var(--text-2xs)', color: 'var(--text-muted)' }
const tabsRow: React.CSSProperties = { display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }
const tabBtn = (on: boolean): React.CSSProperties => ({
  fontSize: 'var(--text-xs)', padding: '0.35rem 0.65rem', borderRadius: 8, cursor: 'pointer',
  border: `1px solid ${on ? 'var(--gold)' : 'var(--border-soft)'}`,
  background: on ? 'var(--surface-1)' : 'transparent', color: on ? 'var(--text-gold)' : 'var(--text-secondary)',
})
const dot = (color: string) => <span aria-hidden style={{ display: 'inline-block', width: 7, height: 7, borderRadius: 999, background: color, marginRight: 6, verticalAlign: 'middle' }} />

type Tab = 'analysis' | 'snapshot' | 'hora' | 'omens' | 'nashta' | 'timing' | 'moon' | 'nodes'

export function PrashnaQuickEssentials({ chart, at }: { chart?: ChartOutput | null; at?: Date | null }) {
  const t = useTranslations('prashna.m1.quick')
  const { lang } = useLang()
  const sections = useMemo(() => quickSections(lang), [lang])
  const [tab, setTab] = useState<Tab>('analysis')
  const [direction, setDirection] = useState<'' | NonNullable<QuickChart['omen']>['direction']>('')
  const [limb, setLimb] = useState<'' | NonNullable<QuickChart['omen']>['limb']>('')

  const input = useMemo<QuickChart | null>(() => {
    if (!chart) return null
    const horaTable = chart.panchang?.horaTable
    let horaLord: GrahaId | undefined
    let horaFrac: number | undefined
    if (horaTable?.length && at) {
      const hit = horaTable.find(h => at >= new Date(h.start) && at < new Date(h.end))
      if (hit) {
        horaLord = hit.lord
        const start = new Date(hit.start).getTime(), end = new Date(hit.end).getTime()
        horaFrac = end > start ? (at.getTime() - start) / (end - start) : 0
      }
    }
    let dayFrac: number | undefined
    const sunrise = chart.panchang?.sunrise
    if (sunrise && at) {
      const start = new Date(sunrise).getTime()
      const dayMs = 24 * 60 * 60 * 1000
      const elapsed = ((at.getTime() - start) % dayMs + dayMs) % dayMs
      dayFrac = elapsed / dayMs
    }
    return {
      ascRashi: chart.lagnas.ascRashi as Rashi,
      ascDegree: chart.lagnas.ascDegree,
      grahas: chart.grahas,
      vara: chart.panchang?.vara?.number,
      tithi: chart.panchang?.tithi?.number,
      nakshatra: chart.panchang?.nakshatra?.index,
      yoga: chart.panchang?.yoga?.number,
      karana: chart.panchang?.karana?.name,
      ...(horaLord ? { horaLord, horaFrac } : {}),
      ...(dayFrac != null ? { dayFrac } : {}),
      ...((direction || limb) ? { omen: { ...(direction ? { direction } : {}), ...(limb ? { limb } : {}) } } : {}),
    }
  }, [chart, at, direction, limb])
  const r = useMemo(() => (input ? readQuick(input, lang) : null), [input, lang])

  const TABS: Tab[] = ['analysis', 'snapshot', 'hora', 'omens', 'nashta', 'timing', 'moon', 'nodes']

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
      <section style={{ ...card, borderColor: 'var(--gold)' }}>
        <h3 style={h3}>{t('title')}</h3>
        <p style={small}>{t('intro')}</p>
        <div role="tablist" aria-label={t('tabsAria')} style={tabsRow}>
          {TABS.map(id => (
            <button key={id} type="button" role="tab" aria-selected={tab === id} style={tabBtn(tab === id)} onClick={() => setTab(id)}>
              {t(`tabs.${id}`)}
            </button>
          ))}
        </div>
      </section>

      {tab === 'analysis' && (
        !r ? (
          <section style={card}><p style={small}>{t('castHint')}</p></section>
        ) : (
          <>
            <section aria-labelledby="quick-summary" style={{ ...card, borderColor: 'var(--gold)' }}>
              <h3 id="quick-summary" style={h3}>{t('analysisTitle')}</h3>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '0.4rem' }}>
                {r.snapshot && (
                  <div style={{ ...tile, borderColor: TONE[r.snapshot.tone] }}>
                    <div style={label}>{t('snapshotLabel')}</div>
                    <div style={{ ...value, color: TONE[r.snapshot.tone] }}>#{r.snapshot.n}</div>
                    <div style={sub}>{r.snapshot.text}</div>
                  </div>
                )}
                {r.hora && (
                  <div style={{ ...tile, borderColor: TONE[r.hora.tone] }}>
                    <div style={label}>{t('horaLabel')}</div>
                    <div style={{ ...value, color: TONE[r.hora.tone] }}>{r.hora.lord}</div>
                    <div style={sub}>{r.hora.text}</div>
                    {r.hora.specialAct && <div style={sub}>{t('horaAct')}: {r.hora.specialAct}</div>}
                    {r.hora.thirdText && <div style={sub}>{t('horaThird', { n: r.hora.third ?? 0 })}: {r.hora.thirdText}</div>}
                  </div>
                )}
                <div style={{ ...tile, borderColor: TIMING_TONE[r.timing.verdict] }}>
                  <div style={label}>{t('timingLabel')}</div>
                  <div style={{ ...value, color: TIMING_TONE[r.timing.verdict] }}>{t(`timing.${r.timing.verdict}`)}</div>
                  <div style={sub}>{t('timingScore', { n: r.timing.score })}</div>
                  {r.timing.favour.length > 0 && <div style={sub}>{t('timingFavour', { n: r.timing.favour.length })}</div>}
                </div>
                <div style={{ ...tile, borderColor: NODE_TONE[r.nodes.verdict] }}>
                  <div style={label}>{t('nodesLabel')}</div>
                  <div style={{ ...value, color: NODE_TONE[r.nodes.verdict] }}>{t(`nodes.${r.nodes.verdict}`)}</div>
                  <div style={sub}>{t('tally', { pro: r.nodes.for, con: r.nodes.against })}</div>
                </div>
                <div style={tile}>
                  <div style={label}>{t('moonLabel')}</div>
                  <div style={value}>{t('moonParts', { k: r.moon.kriya, v: r.moon.vela, a: r.moon.avastha })}</div>
                  <div style={sub}>{r.moon.kriyaText}</div>
                </div>
                <div style={tile}>
                  <div style={label}>{t('nashtaLabel')}</div>
                  <div style={value}>{t(`ayana.${r.nashta.ayana}`)}</div>
                  <div style={sub}>{r.nashta.season}{r.nashta.month ? ` · ${r.nashta.month}` : ''}</div>
                  {r.nashta.dayOfMonth != null && <div style={sub}>{t('nashtaDay', { n: r.nashta.dayOfMonth })}</div>}
                  {r.nashta.ishtkaal && <div style={sub}>{r.nashta.ishtkaal}</div>}
                </div>
              </div>
              <p style={{ ...small, color: r.grave ? 'var(--rose)' : 'var(--text-muted)', fontSize: 'var(--text-2xs)' }}>
                {r.grave ? t('graveNote', { n: r.grave }) : t('summaryNote')}
              </p>
            </section>

            <section style={card}>
              <h3 style={h3}>{t('omenInputTitle')}</h3>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', alignItems: 'center', fontSize: 'var(--text-xs)' }}>
                <label>{t('direction')}
                  <select value={direction} onChange={e => setDirection(e.target.value as typeof direction)} style={{ marginLeft: 6 }}>
                    <option value="">{t('none')}</option>
                    {(['E', 'S', 'W', 'N', 'SE', 'SW', 'NW', 'NE'] as const).map(d => <option key={d} value={d}>{t(`dir.${d}`)}</option>)}
                  </select>
                </label>
                <label>{t('limb')}
                  <select value={limb} onChange={e => setLimb(e.target.value as typeof limb)} style={{ marginLeft: 6 }}>
                    <option value="">{t('none')}</option>
                    {(['head', 'mouth', 'neck', 'chest', 'nose', 'eyes', 'arms', 'legs', 'internal', 'external', 'bigToe', 'toe', 'shanks', 'navel', 'heart', 'thumb', 'fingers', 'stomach'] as const).map(l => <option key={l} value={l}>{t(`limbOpt.${l}`)}</option>)}
                  </select>
                </label>
              </div>
            </section>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 320px), 1fr))', gap: '0.75rem', alignItems: 'start' }}>
              {r.groups.filter(g => g.items.length).map(g => (
                <section key={g.id} aria-labelledby={`quick-${g.id}`} style={card}>
                  <h3 id={`quick-${g.id}`} style={h3}>{g.title}</h3>
                  <ul style={{ ...ul, listStyle: 'none', paddingLeft: 0 }}>
                    {g.items.map(it => <li key={it.id}>{dot(TONE[it.tone ?? 'neutral'])}{it.text}</li>)}
                  </ul>
                </section>
              ))}
            </div>
          </>
        )
      )}

      {tab === 'snapshot' && (
        <section style={card}>
          <h3 style={h3}>{t('snapshotTable')}</h3>
          <p style={small}>{t('snapshotHint')}</p>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 'var(--text-xs)' }}>
              <thead>
                <tr>
                  <th style={{ textAlign: 'left', padding: '0.3rem' }}>#</th>
                  <th style={{ textAlign: 'left', padding: '0.3rem' }}>{t('colLagna')}</th>
                  <th style={{ textAlign: 'left', padding: '0.3rem' }}>{t('colSun')}</th>
                  <th style={{ textAlign: 'left', padding: '0.3rem' }}>{t('colMoon')}</th>
                  <th style={{ textAlign: 'left', padding: '0.3rem' }}>{t('colResult')}</th>
                </tr>
              </thead>
              <tbody>
                {SNAPSHOT_ROWS.map(row => (
                  <tr key={row.n} style={{ borderTop: '1px solid var(--border-soft)', background: r?.snapshot?.n === row.n ? 'var(--surface-1)' : undefined }}>
                    <td style={{ padding: '0.3rem' }}>{row.n}</td>
                    <td style={{ padding: '0.3rem' }}>{row.lagna}</td>
                    <td style={{ padding: '0.3rem' }}>{row.sun}</td>
                    <td style={{ padding: '0.3rem' }}>{row.moon}</td>
                    <td style={{ padding: '0.3rem', color: 'var(--text-secondary)' }}>{lang === 'hi' ? row.result.hi : row.result.en}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {tab === 'hora' && (
        <section style={card}>
          <h3 style={h3}>{t('horaTable')}</h3>
          <ul style={ul}>
            {(['Su', 'Mo', 'Ma', 'Me', 'Ju', 'Ve', 'Sa'] as GrahaId[]).map(id => (
              <li key={id}>
                <strong>{id}</strong> — {lang === 'hi' ? HORA_LORD_RESULT[id].hi : HORA_LORD_RESULT[id].en}
                <div style={sub}>{t('horaAct')}: {lang === 'hi' ? HORA_SPECIAL_ACTS[id].hi : HORA_SPECIAL_ACTS[id].en}</div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {tab === 'moon' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))', gap: '0.75rem' }}>
          {([
            ['kriya', CHANDRA_KRIYA] as const,
            ['vela', CHANDRA_VELA] as const,
            ['avastha', CHANDRA_AVASTHA] as const,
          ]).map(([key, list]) => (
            <section key={key} style={card}>
              <h3 style={h3}>{t(`moonTable.${key}`)}</h3>
              <ol style={{ ...ul, paddingLeft: '1.2rem' }}>
                {list.map((row, i) => (
                  <li key={i} style={{ color: (key === 'kriya' && r?.moon.kriya === i + 1) || (key === 'vela' && r?.moon.vela === i + 1) || (key === 'avastha' && r?.moon.avastha === i + 1) ? 'var(--text-gold)' : undefined }}>
                    {lang === 'hi' ? row.hi : row.en}
                  </li>
                ))}
              </ol>
            </section>
          ))}
        </div>
      )}

      {tab === 'omens' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))', gap: '0.75rem' }}>
          <section style={card}>
            <h3 style={h3}>{t('omenAus')}</h3>
            <ul style={ul}>{OMEN_AUSPICIOUS.map(o => <li key={o.en}>{lang === 'hi' ? o.hi : o.en}</li>)}</ul>
          </section>
          <section style={card}>
            <h3 style={h3}>{t('omenInaus')}</h3>
            <ul style={ul}>{OMEN_INAUSPICIOUS.map(o => <li key={o.en}>{lang === 'hi' ? o.hi : o.en}</li>)}</ul>
          </section>
          <section style={card}>
            <h3 style={h3}>{t('omenIllness')}</h3>
            <p style={small}>{t('omenCure')}</p>
            <ul style={ul}>{OMEN_ILLNESS.cure.map(o => <li key={o.en}>{lang === 'hi' ? o.hi : o.en}</li>)}</ul>
            <p style={small}>{t('omenNoCure')}</p>
            <ul style={ul}>{OMEN_ILLNESS.noCure.map(o => <li key={o.en}>{lang === 'hi' ? o.hi : o.en}</li>)}</ul>
          </section>
          <section style={card}>
            <h3 style={h3}>{t('omenMarriage')}</h3>
            <p style={small}>{t('omenGood')}</p>
            <ul style={ul}>{OMEN_MARRIAGE.good.map(o => <li key={o.en}>{lang === 'hi' ? o.hi : o.en}</li>)}</ul>
            <p style={small}>{t('omenBad')}</p>
            <ul style={ul}>{OMEN_MARRIAGE.bad.map(o => <li key={o.en}>{lang === 'hi' ? o.hi : o.en}</li>)}</ul>
          </section>
          <section style={card}>
            <h3 style={h3}>{t('omenChildren')}</h3>
            <p style={small}>{t('omenGood')}</p>
            <ul style={ul}>{OMEN_CHILDREN.good.map(o => <li key={o.en}>{lang === 'hi' ? o.hi : o.en}</li>)}</ul>
            <p style={small}>{t('omenBad')}</p>
            <ul style={ul}>{OMEN_CHILDREN.bad.map(o => <li key={o.en}>{lang === 'hi' ? o.hi : o.en}</li>)}</ul>
          </section>
        </div>
      )}

      {(tab === 'omens' || tab === 'nashta' || tab === 'timing' || tab === 'nodes' || tab === 'hora') && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 320px), 1fr))', gap: '0.75rem' }}>
          {sections.filter(s => s.id === tab || (tab === 'hora' && s.id === 'hora') || (tab === 'omens' && s.id === 'omens') || (tab === 'nashta' && s.id === 'nashta') || (tab === 'timing' && s.id === 'timing') || (tab === 'nodes' && s.id === 'nodes')).map(s => (
            <section key={s.id} style={card}>
              <h3 style={h3}>{s.title}</h3>
              {s.points && <ul style={ul}>{s.points.map(p => <li key={p}>{p}</li>)}</ul>}
            </section>
          ))}
        </div>
      )}

      {tab === 'analysis' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 320px), 1fr))', gap: '0.75rem' }}>
          {sections.filter(s => s.id === 'scope').map(s => (
            <section key={s.id} style={card}>
              <h3 style={h3}>{s.title}</h3>
              {s.points && <ul style={ul}>{s.points.map(p => <li key={p}>{p}</li>)}</ul>}
            </section>
          ))}
        </div>
      )}
    </div>
  )
}
