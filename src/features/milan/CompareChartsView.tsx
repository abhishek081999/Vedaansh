'use client'
// Region of the compare page. Reads what it needs from useComparePage().
import { cn } from '@/lib/ui/cn'
import { VargaSwitcher, DashaTree, AshtakavargaGrid, NatalPanchangPanel, signOf, signDiff, rn, GRAHA_ORDER, GRAHA_SYM, ChartTool } from './compareShared'
import type { ComparePageState } from './useComparePage'
import css from './CompareChartsView.module.css'

/** Charts view tools: compatibility, charts, overlay, planets, ashtakavarga, dasha, panchang. */
export function CompareChartsView({ s, chartA, chartB }: { s: ComparePageState; chartA: NonNullable<ComparePageState['chartA']>; chartB: NonNullable<ComparePageState['chartB']>; ashtakootScore: NonNullable<ComparePageState['ashtakootScore']>; verdict: NonNullable<ComparePageState['verdict']> }) {
  const { t, hi, userPlan, view, chartTool, setChartTool, items } = s
  if (view !== 'charts') return null
  return (
    <div className={css.root}>
      <div className={cn('no-print', css.tools)}>
        {([
          ['charts', t('chartTools.sideBySide')],
          ['overlay', t('chartTools.overlay')],
          ['planets', t('chartTools.positions')],
          ['dasha', t('chartTools.dasha')],
          ['panchang', t('chartTools.panchang')],
          ['ashtakavarga', t('chartTools.ashtakavarga')],
          ['compat', t('chartTools.auraAffinity')],
        ] as [ChartTool, string][]).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setChartTool(id)}
            className={cn(css.toolBtn, chartTool === id && css.on)}
          >
            {label}
          </button>
        ))}
      </div>

      {chartTool === 'compat' && (
        <div className={cn('card', 'fade-up', css.compatCard)}>
          <h3 className={cn('label-caps', css.compatTitle)}>{t('charts.auraTitle')}</h3>
          <div className={css.compatGrid}>
            {items.map((item, i) => (
              <div
                key={i}
                className={cn(
                  css.compatItem,
                  item.level === 'good' && css.lvGood,
                  item.level === 'bad' && css.lvBad,
                )}
              >
                <div className={css.compatBadge}>
                  {item.level === 'good' ? t('charts.levelGood') : item.level === 'bad' ? t('charts.levelCare') : t('charts.levelMix')}
                </div>
                <div className={css.compatBody}>
                  <div className={css.compatLabel}>{item.label}</div>
                  <div className={css.compatReason}>{item.reason}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {chartTool === 'charts' && (
        <div className={cn('fade-up', css.chartsGrid)}>
          <div>
             <h3 className={css.nameA}>{chartA.meta.name}</h3>
             <VargaSwitcher vargas={chartA.vargas} vargaLagnas={chartA.vargaLagnas ?? {}} ascRashi={chartA.lagnas.ascRashi} lagnas={chartA.lagnas} arudhas={chartA.arudhas} userPlan={userPlan} direction="column" />
          </div>
          <div>
             <h3 className={css.nameB}>{chartB.meta.name}</h3>
             <VargaSwitcher vargas={chartB.vargas} vargaLagnas={chartB.vargaLagnas ?? {}} ascRashi={chartB.lagnas.ascRashi} lagnas={chartB.lagnas} arudhas={chartB.arudhas} userPlan={userPlan} direction="column" />
          </div>
        </div>
      )}

      {chartTool === 'overlay' && (
         <div className={cn('fade-up', 'card', css.overlayCard)}>
            <div className={css.overlayHead}>
               <h3 className={css.overlayTitle}>{t('charts.overlayTitle')}</h3>
               <p className={css.overlayHint}>{t('charts.overlayHint')}</p>
            </div>
            <VargaSwitcher
              vargas={chartA.vargas}
              vargaLagnas={chartA.vargaLagnas ?? {}}
              ascRashi={chartA.lagnas.ascRashi}
              lagnas={chartA.lagnas}
              arudhas={chartA.arudhas}
              userPlan={userPlan}
              comparisonGrahas={chartB.grahas}
            />
         </div>
      )}

      {chartTool === 'planets' && (
        <div className={cn('card', 'fade-up', css.planetsCard)}>
          <table className={css.table}>
             <thead>
                <tr className={css.headRow}>
                   <th className={css.th}>{t('charts.planetCol')}</th>
                   <th className={css.thA}>{chartA.meta.name.toUpperCase()}</th>
                   <th className={css.thB}>{chartB.meta.name.toUpperCase()}</th>
                   <th className={css.th}>{t('charts.relationCol')}</th>
                </tr>
             </thead>
             <tbody>
                {GRAHA_ORDER.map(id => {
                  const gA = chartA.grahas.find(g => g.id === id)
                  const gB = chartB.grahas.find(g => g.id === id)
                  if (!gA || !gB) return null;
                  const sA = signOf(gA.totalDegree)
                  const sB = signOf(gB.totalDegree)
                  const diff = signDiff(sA, sB)
                  return (
                    <tr key={id} className={css.bodyRow}>
                       <td className={css.tdBold}>{GRAHA_SYM[id]} {id}</td>
                       <td className={css.td}>{rn(sA, hi)} {gA.totalDegree.toFixed(1)}°</td>
                       <td className={css.td}>{rn(sB, hi)} {gB.totalDegree.toFixed(1)}°</td>
                       <td className={css.td}>
                          <span className={css.axis}>{diff}/{(14-diff)%12 || 12} {t('charts.axis')}</span>
                       </td>
                    </tr>
                  )
                })}
             </tbody>
          </table>
        </div>
      )}

      {chartTool === 'ashtakavarga' && chartA.ashtakavarga && chartB.ashtakavarga && (
        <div className={css.ashtakGrid}>
          {[chartA, chartB].map((chart, i) => (
            <div key={i} className={cn('card', css.ashtakCard)}>
              <div className={cn(css.personTitle, i === 0 ? css.a : css.b)}>
                {chart.meta.name} — {t('charts.sav')} {chart.ashtakavarga!.savTotal}
              </div>
              <AshtakavargaGrid
                userPlan={userPlan}
                ashtakavarga={chart.ashtakavarga!}
                ascRashi={chart.lagnas.ascRashi ?? 1}
                grahas={chart.grahas}
                transitGrahas={chart.grahas}
                ayanamsha={chart.meta.settings.ayanamsha}
                janmaNakshatraIndex={chart.grahas.find((g) => g.id === 'Mo')?.nakshatraIndex}
              />
            </div>
          ))}
        </div>
      )}

      {chartTool === 'dasha' && (
         <div className={cn('print-break', css.pairGrid)}>
            {[chartA, chartB].map((chart, i) => (
              <div key={`dasha-${i}`} className={css.pairCol}>
                 <div className={cn(css.personTitlePlain, i === 0 ? css.a : css.b)}>{chart.meta.name} — {t('chartTools.dasha')}</div>
                 <div className={cn('card', css.pairCard)}><DashaTree nodes={chart.dashas.vimshottari} birthDate={new Date(chart.meta.birthDate)} maxDepth={userPlan === 'free' ? 4 : 6} /></div>
              </div>
            ))}
         </div>
      )}

      {chartTool === 'panchang' && (
         <div className={css.pairGrid}>
            {[chartA, chartB].map((chart, i) => (
              <div key={`panchang-${i}`} className={css.pairCol}>
                 <div className={cn(css.personTitlePlain, i === 0 ? css.a : css.b)}>{chart.meta.name} — {t('chartTools.panchang')}</div>
                 <div className={cn('card', css.pairCard)}><NatalPanchangPanel p={chart.panchang} moonRashi={chart.grahas.find(g => g.id === 'Mo')?.rashi} chart={chart} title={t('charts.natalPanchang')} /></div>
              </div>
            ))}
         </div>
      )}
    </div>
  )
}
