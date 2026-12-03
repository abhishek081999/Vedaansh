'use client'
// Region of the Prashna M2 workspace. Reads what it needs from usePrashnaM2().
import { GRAHA_HI, NAKSHATRA_HI } from '@/i18n/jyotish'
import { dignityText } from '@/lib/engine/divisionalLang'
import type { ChartStyle } from '@/types/astrology'
import { ChakraSelector, NakshatraDial } from './prashnaM2Shared'
import type { PrashnaM2State } from './usePrashnaM2'

/** Frozen prashna chart beside the reading. */
export function PrashnaM2ChartColumn({ s, chart }: { s: PrashnaM2State; chart: NonNullable<PrashnaM2State['chart']> }) {
  const { t, u, hi, rn, goldTag, location, style, setStyle, varga, setVarga, isMobile, chartSize, houseReference, questionText, arudhaLagnaRashi, resolvedAroodhaRashi, chartLagnaSource } = s
  return (
    <>
      <div style={{ flex: '0 0 auto', width: isMobile ? '100%' : Math.max(chartSize + 40, 460), display: 'flex', flexDirection: 'column', gap: '1rem' }}>

              {/* Chart */}
              <div className="card" style={{ padding: '1rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.75rem', flexWrap: 'wrap', gap: '0.5rem' }}>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: '1rem' }}>{t('page.kundali')}</div>
                    <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>{questionText || u('horaryChart')} · {location.name}</div>
                  </div>
                  <div style={{ display: 'flex', gap: 3, flexWrap: 'wrap' }}>
                    {(['D1', 'D9'] as const).map(v => (
                      <button key={v} onClick={() => setVarga(v)} className={`btn btn-sm ${varga === v ? 'btn-primary' : 'btn-ghost'}`}>{v}</button>
                    ))}
                    {(['north', 'south'] as ChartStyle[]).map(s => (
                      <button key={s} onClick={() => setStyle(s)} className={`btn btn-sm ${style === s ? 'btn-secondary' : 'btn-ghost'}`} style={{ fontSize: '0.65rem' }}>{s === 'north' ? u('styleNorth') : u('styleSouth')}</button>
                    ))}
                  </div>
                </div>
                <div style={{ display: 'flex', justifyContent: 'center' }}>
                  <ChakraSelector
                    ascRashi={varga === 'D1' ? chart.lagnas.ascRashi : chart.vargaLagnas['D9']}
                    grahas={varga === 'D1' ? chart.grahas : chart.vargas['D9']}
                    arudhas={chart.arudhas} lagnas={chart.lagnas} vargaName={varga}
                    defaultStyle={style} size={chartSize} moonNakIndex={chart.panchang.nakshatra.index}
                    tithiNumber={chart.panchang.tithi.number} varaNumber={chart.panchang.vara.number} userPlan="platinum"
                    showCharaDrishtiControls
                    initialLagnaSource={chartLagnaSource}
                    defaultShowArudha
                  />
                </div>
                {/* Panchang chips */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.4rem', marginTop: '0.75rem' }} className="prashna-panchang-grid">
                  {[
                    { label: t('page.tithi'), value: chart.panchang.tithi.name },
                    { label: t('page.nakshatra'), value: hi ? NAKSHATRA_HI[chart.panchang.nakshatra.index] ?? chart.panchang.nakshatra.name : chart.panchang.nakshatra.name },
                    { label: t('page.yoga'), value: chart.panchang.yoga.name },
                    { label: t('page.vara'), value: chart.panchang.vara.name },
                    { label: t('page.udayaLagna'), value: `${rn(chart.lagnas.ascRashi)} ${Math.floor(chart.lagnas.ascDegree % 30)}°` },
                    { label: t('page.arudhaLagna'), value: arudhaLagnaRashi ? rn(arudhaLagnaRashi) : '—' },
                    { label: t('page.aroodhaSparsha'), value: resolvedAroodhaRashi ? rn(resolvedAroodhaRashi) : '—' },
                    { label: t('page.paksha'), value: chart.panchang.tithi.paksha === 'shukla' ? `${t('page.shukla')}` : `${t('page.krishna')}` },
                  ].map(c => (
                    <div key={c.label} style={{ background: 'var(--surface-2)', borderRadius: 6, padding: '0.35rem 0.5rem', border: '1px solid var(--border-soft)' }}>
                      <div style={{ fontSize: '0.57rem', color: 'var(--text-muted)', textTransform: 'none' }}>{c.label}</div>
                      <div style={{ fontSize: '0.77rem', fontWeight: 600, color: 'var(--text-gold)' }}>{c.value}</div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Planetary Status */}
              <div className="card" style={{ padding: '1rem' }}>
                <div style={{ fontWeight: 600, fontSize: '0.9rem', marginBottom: '0.75rem' }}>{t('page.planets')}</div>
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.75rem' }}>
                    <thead>
                      <tr style={{ borderBottom: '1px solid var(--border)', opacity: 0.6 }}>
                        {(u.raw('th') as string[]).map(h => h.replace('{ref}', houseReference === 'arudha' ? 'AL' : u('lagna'))).map(h => (
                          <th key={h} style={{ padding: '0.4rem 0.35rem', textAlign: 'left', fontWeight: 600, fontSize: '0.62rem', textTransform: 'none', letterSpacing: 0 }}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {chart.grahas.filter(g => !['Ur', 'Ne', 'Pl'].includes(g.id)).map(g => {
                        const refRashi = houseReference === 'arudha' && arudhaLagnaRashi ? arudhaLagnaRashi : chart.lagnas.ascRashi
                        const h = ((g.rashi - refRashi + 12) % 12) + 1
                        const dignityColor = ['exalted', 'moolatrikona', 'own'].includes(g.dignity) ? 'var(--teal)' : ['debilitated', 'great_enemy', 'enemy'].includes(g.dignity) ? 'var(--rose)' : 'var(--text-secondary)'
                        return (
                          <tr key={g.id} style={{ borderBottom: '1px solid var(--border-soft)' }}>
                            <td style={{ padding: '0.4rem 0.35rem', fontWeight: 600, color: 'var(--gold)' }}>{hi ? GRAHA_HI[g.id] ?? g.name : g.name}</td>
                            <td style={{ padding: '0.4rem 0.35rem' }}>{rn(g.rashi)} {Math.floor(g.degree)}°</td>
                            <td style={{ padding: '0.4rem 0.35rem', color: 'var(--text-muted)' }}>{hi ? NAKSHATRA_HI[g.nakshatraIndex] ?? g.nakshatraName : g.nakshatraName.slice(0, 7)}</td>
                            <td style={{ padding: '0.4rem 0.35rem' }}>
                              <span style={{ fontSize: '0.62rem', padding: '1px 5px', borderRadius: 3, background: 'var(--surface-3)', color: dignityColor, fontWeight: 600 }}>{hi ? dignityText(g.dignity, 'hi') : g.dignity}</span>
                            </td>
                            <td style={{ padding: '0.4rem 0.35rem', textAlign: 'center', fontWeight: 600, color: 'var(--text-muted)' }}>H{h}</td>
                            <td style={{ padding: '0.4rem 0.35rem', fontSize: '0.62rem' }}>
                              {g.isRetro && <span style={{ color: 'var(--rose)', marginRight: 3 }}>℞</span>}
                              {g.isCombust && <span style={{ color: 'var(--amber)' }}>☀{t('page.combust')}</span>}
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Nakshatra Dial */}
              <div className="card" style={{ padding: '0.75rem' }}>
                <div style={{ fontWeight: 600, fontSize: '0.85rem', marginBottom: '0.5rem', textAlign: 'center' }}>{t('page.nakDial')}</div>
                <NakshatraDial moonNakIdx={chart.panchang.nakshatra.index} moonDeg={chart.grahas.find(g=>g.id==='Mo')?.totalDegree ?? 0} />
                <div style={{ textAlign: 'center', marginTop: '0.35rem', fontSize: '0.68rem', color: 'var(--text-muted)' }}>
                  {u.rich('moonIn', { ...goldTag, nak: hi ? NAKSHATRA_HI[chart.panchang.nakshatra.index] ?? chart.panchang.nakshatra.name : chart.panchang.nakshatra.name, pada: chart.panchang.nakshatra.pada })}
                </div>
              </div>
            </div>
    </>
  )
}
