'use client'
// Region of the Prashna M2 workspace. Reads what it needs from usePrashnaM2().
import { GRAHA_HI, NAKSHATRA_HI } from '@/i18n/jyotish'
import { dignityText } from '@/lib/engine/divisionalLang'
import { cn } from '@/lib/ui/cn'
import type { ChartStyle } from '@/types/astrology'
import { ChakraSelector, NakshatraDial } from './prashnaM2Shared'
import type { PrashnaM2State } from './usePrashnaM2'
import css from './PrashnaM2ChartColumn.module.css'

/** Frozen prashna chart beside the reading. */
export function PrashnaM2ChartColumn({ s, chart }: { s: PrashnaM2State; chart: NonNullable<PrashnaM2State['chart']> }) {
  const { t, u, hi, rn, goldTag, location, style, setStyle, varga, setVarga, isMobile, chartSize, houseReference, questionText, arudhaLagnaRashi, resolvedAroodhaRashi, chartLagnaSource } = s
  return (
    <>
      <div
        className={cn(css.root, isMobile && css.mobile)}
        style={!isMobile ? { width: Math.max(chartSize + 40, 460) } : undefined}
      >

              {/* Chart */}
              <div className={cn('card', css.card)}>
                <div className={css.head}>
                  <div>
                    <div className={css.title}>{t('page.kundali')}</div>
                    <div className={css.subtitle}>{questionText || u('horaryChart')} · {location.name}</div>
                  </div>
                  <div className={css.btns}>
                    {(['D1', 'D9'] as const).map(v => (
                      <button key={v} onClick={() => setVarga(v)} className={`btn btn-sm ${varga === v ? 'btn-primary' : 'btn-ghost'}`}>{v}</button>
                    ))}
                    {(['north', 'south'] as ChartStyle[]).map(s => (
                      <button key={s} onClick={() => setStyle(s)} className={cn('btn', 'btn-sm', style === s ? 'btn-secondary' : 'btn-ghost', css.styleBtn)}>{s === 'north' ? u('styleNorth') : u('styleSouth')}</button>
                    ))}
                  </div>
                </div>
                <div className={css.chartWrap}>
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
                <div className={cn(css.panchang, 'prashna-panchang-grid')}>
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
                    <div key={c.label} className={css.chip}>
                      <div className={css.chipLabel}>{c.label}</div>
                      <div className={css.chipValue}>{c.value}</div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Planetary Status */}
              <div className={cn('card', css.card)}>
                <div className={css.sectionTitle}>{t('page.planets')}</div>
                <div className={css.tableWrap}>
                  <table className={css.table}>
                    <thead>
                      <tr className={css.theadRow}>
                        {(u.raw('th') as string[]).map(h => h.replace('{ref}', houseReference === 'arudha' ? 'AL' : u('lagna'))).map(h => (
                          <th key={h} className={css.th}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {chart.grahas.filter(g => !['Ur', 'Ne', 'Pl'].includes(g.id)).map(g => {
                        const refRashi = houseReference === 'arudha' && arudhaLagnaRashi ? arudhaLagnaRashi : chart.lagnas.ascRashi
                        const h = ((g.rashi - refRashi + 12) % 12) + 1
                        const dignityColor = ['exalted', 'moolatrikona', 'own'].includes(g.dignity) ? 'var(--teal)' : ['debilitated', 'great_enemy', 'enemy'].includes(g.dignity) ? 'var(--rose)' : 'var(--text-secondary)'
                        return (
                          <tr key={g.id} className={css.row}>
                            <td className={css.tdName}>{hi ? GRAHA_HI[g.id] ?? g.name : g.name}</td>
                            <td className={css.td}>{rn(g.rashi)} {Math.floor(g.degree)}°</td>
                            <td className={css.tdMuted}>{hi ? NAKSHATRA_HI[g.nakshatraIndex] ?? g.nakshatraName : g.nakshatraName.slice(0, 7)}</td>
                            <td className={css.td}>
                              <span className={css.dignity} style={{ color: dignityColor }}>{hi ? dignityText(g.dignity, 'hi') : g.dignity}</span>
                            </td>
                            <td className={css.tdHouse}>H{h}</td>
                            <td className={css.tdNotes}>
                              {g.isRetro && <span className={css.retro}>℞</span>}
                              {g.isCombust && <span className={css.combust}>☀{t('page.combust')}</span>}
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Nakshatra Dial */}
              <div className={cn('card', css.cardTight)}>
                <div className={css.dialTitle}>{t('page.nakDial')}</div>
                <NakshatraDial moonNakIdx={chart.panchang.nakshatra.index} moonDeg={chart.grahas.find(g=>g.id==='Mo')?.totalDegree ?? 0} />
                <div className={css.dialFoot}>
                  {u.rich('moonIn', { ...goldTag, nak: hi ? NAKSHATRA_HI[chart.panchang.nakshatra.index] ?? chart.panchang.nakshatra.name : chart.panchang.nakshatra.name, pada: chart.panchang.nakshatra.pada })}
                </div>
              </div>
            </div>
    </>
  )
}
