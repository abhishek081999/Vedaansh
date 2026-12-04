'use client'

import React, { useMemo, useState } from 'react'
import { useTranslations } from 'next-intl'
import type { BhavaBalaHouse, BhavaBalaResult, Rashi } from '@/types/astrology'
import { RASHI_NAMES } from '@/types/astrology'
import { useLang } from '@/i18n/useLang'
import { RASHI_HI } from '@/i18n/jyotish'
import { cn } from '@/lib/ui/cn'
import styles from './BhavaBalaVisuals.module.css'
import { BarChart3, LayoutGrid, List, Sparkles, TrendingUp, Shield, Map, Eye } from 'lucide-react'

const COMPONENTS = [
  { key: 'adhipatiBala' as const, short: 'comp.adhipati' as const, full: 'comp.adhipatiFull' as const, icon: <Shield size={14} />, color: 'var(--teal)' },
  { key: 'digBala' as const, short: 'comp.dig' as const, full: 'comp.digFull' as const, icon: <Map size={14} />, color: 'var(--amber)' },
  { key: 'drishtiBala' as const, short: 'comp.drishti' as const, full: 'comp.drishtiFull' as const, icon: <Eye size={14} />, color: 'var(--rose)' },
]

const METRICS = [
  { key: 'adhipatiBala' as const, title: 'metric.adhipatiBala' as const, scale: 1, decimals: 1, color: 'var(--amber)' },
  { key: 'digBala' as const, title: 'metric.digBala' as const, scale: 1, decimals: 1, color: 'var(--text-gold)' },
  { key: 'drishtiBala' as const, title: 'metric.drishtiBala' as const, scale: 1, decimals: 1, color: 'var(--rose)' },
  { key: 'totalShash' as const, title: 'metric.totalShash' as const, scale: 1, decimals: 0, color: 'var(--teal)' },
  { key: 'totalRupa' as const, title: 'metric.totalRupa' as const, scale: 1, decimals: 2, color: 'var(--text-gold)' },
]

function statusKey(rupa: number): 'excellent' | 'strong' | 'average' | 'weak' {
  if (rupa >= 9) return 'excellent'
  if (rupa >= 7.5) return 'strong'
  if (rupa >= 6) return 'average'
  return 'weak'
}

function statusColor(rupa: number) {
  if (rupa >= 9) return 'var(--teal)'
  if (rupa >= 7.5) return 'var(--text-gold)'
  if (rupa >= 6) return 'var(--amber)'
  return 'var(--rose)'
}

function ClassicMetricCharts({ houses }: { houses: Record<number, BhavaBalaHouse> }) {
  const t = useTranslations('chartTools.bhavaBala')

  return (
    <div className={styles.metricGrid}>
      {METRICS.map((metric) => {
        const vals = Array.from({ length: 12 }).map((_, i) => (houses[i + 1]?.[metric.key] as number) ?? 0)
        const max = Math.max(...vals.map((v) => Math.abs(v)), 1)
        const drishti = metric.key === 'drishtiBala'
        const tilted = vals.some(val => val > 99)

        return (
          <div key={metric.key} className={cn('card', styles.metricCard)}>
            <div className={styles.metricTitle}>
              {t(metric.title)}
            </div>

            <div className={styles.barGrid}>
              {/* Baseline for Drishti Bala */}
              {drishti && <div className={styles.baseline} />}

              {vals.map((v, idx) => {
                const isNegative = v < 0
                // For Drishti, we split the 100px height into 50/50
                const h = Math.max(1, (Math.abs(v) / max) * (drishti ? 45 : 90))

                return (
                  <div key={`${metric.key}-${idx}`} className={styles.barCol}>
                    {/* Value label always at top of their respective bar area */}
                    <div
                      className={cn(styles.barVal, tilted && styles.barValTilted)}
                      style={{ top: drishti ? (isNegative ? '55px' : `${50 - h - 12}px`) : `${90 - h - 12}px` }}
                    >
                      {v.toFixed(metric.decimals)}
                    </div>

                    {/* Bar Container */}
                    <div className={cn(styles.barTrack, drishti && styles.barTrackDrishti)}>
                      {/* This inner div helps position the bar for Drishti */}
                      <div className={cn(styles.negBar, drishti && styles.negBarShown)} style={{ height: isNegative ? `${h}px` : 0 }} />
                      <div
                        className={cn(styles.posBar, drishti && styles.posBarDrishti)}
                        style={{
                          height: isNegative ? 0 : `${h}px`,
                          marginTop: drishti ? `-${h}px` : undefined,
                          background: drishti ? undefined : `linear-gradient(180deg, ${metric.color}, var(--accent))`,
                        }}
                      />
                    </div>

                    {/* House Number at fixed bottom */}
                    <div className={styles.houseNum}>
                      {idx + 1}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        )
      })}
    </div>
  )
}

function HouseRadar({ house }: { house: BhavaBalaHouse }) {
  const t = useTranslations('chartTools.bhavaBala')
  const size = 200
  const center = size / 2
  const radius = 70
  const points = COMPONENTS.map((c, i) => {
    const angle = (i * 2 * Math.PI) / 3 - Math.PI / 2
    // Normalized values for radar
    const val = house[c.key as keyof BhavaBalaHouse] as number
    let max = 60
    if (c.key === 'adhipatiBala') max = 500 // Adhipati can be large
    const pct = Math.min(1, Math.max(0, val / max))
    return `${center + Math.cos(angle) * radius * pct},${center + Math.sin(angle) * radius * pct}`
  }).join(' ')

  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      <circle cx={center} cy={center} r={radius} fill="none" stroke="var(--border-soft)" strokeWidth="1" strokeDasharray="4 2" />
      <circle cx={center} cy={center} r={radius * 0.5} fill="none" stroke="var(--border-soft)" strokeWidth="1" strokeDasharray="4 2" />
      {COMPONENTS.map((c, i) => {
        const angle = (i * 2 * Math.PI) / 3 - Math.PI / 2
        return (
          <line key={i} x1={center} y1={center} x2={center + Math.cos(angle) * radius} y2={center + Math.sin(angle) * radius} stroke="var(--border-soft)" strokeWidth="1" />
        )
      })}
      <polygon points={points} fill="rgba(201,168,76,0.15)" stroke="var(--text-gold)" strokeWidth="2" />
      {COMPONENTS.map((c, i) => {
        const angle = (i * 2 * Math.PI) / 3 - Math.PI / 2
        const tx = center + Math.cos(angle) * (radius + 20)
        const ty = center + Math.sin(angle) * (radius + 20)
        return (
          <text key={i} x={tx} y={ty} textAnchor="middle" dominantBaseline="middle" className={styles.radarLabel}>
            {t(c.short)}
          </text>
        )
      })}
    </svg>
  )
}

export function BhavaBalaVisuals({ bhavaBala, chart }: { bhavaBala: BhavaBalaResult, chart?: any }) {
  const t = useTranslations('chartTools.bhavaBala')
  const { hi } = useLang()
  const signName = (rashi: Rashi) => (hi ? RASHI_HI[rashi] : RASHI_NAMES[rashi])
  const [viewMode, setViewMode] = useState<'charts' | 'classic' | 'modern'>('charts')
  const [activeHouse, setActiveHouse] = useState<number>(1)
  const { houses } = bhavaBala

  const currentHouse = houses[activeHouse]

  const ranked = useMemo(() => {
    return Object.values(houses).sort((a, b) => b.totalRupa - a.totalRupa)
  }, [houses])

  const avgStrength = useMemo(() => {
    const total = Object.values(houses).reduce((acc, h) => acc + h.totalRupa, 0)
    return total / 12
  }, [houses])

  const savData = useMemo(() => {
    if (!chart?.ashtakavarga || !chart?.lagnas?.ascRashi) return null
    const ascRashi = chart.lagnas.ascRashi
    return Array.from({ length: 12 }).map((_, i) => {
      const rIndex = (ascRashi - 1 + i) % 12
      return chart.ashtakavarga.sav[rIndex]
    })
  }, [chart])

  const views = [
    { id: 'charts' as const, Icon: BarChart3, label: t('charts') },
    { id: 'classic' as const, Icon: LayoutGrid, label: t('worksheet') },
    { id: 'modern' as const, Icon: TrendingUp, label: t('analytics') },
  ]

  return (
    <div className={styles.root}>
      {/* Header Summary Card */}
      <div className={cn('card', styles.hero)}>
        <div className={styles.sparkle}>
            <Sparkles size={120} />
        </div>
        <div className={styles.heroRow}>
          <div>
            <div className={cn('label-caps', styles.heroLabel)}>{t('title')}</div>
            <div className={styles.stats}>
              <div>
                <div className={styles.statLabel}>{t('strongest')}</div>
                <div className={cn(styles.statVal, styles.cTeal)}>{t('houseN', { n: String(bhavaBala.strongestHouse) })}</div>
              </div>
              <div>
                <div className={styles.statLabel}>{t('weakest')}</div>
                <div className={cn(styles.statVal, styles.cRose)}>{t('houseN', { n: String(bhavaBala.weakestHouse) })}</div>
              </div>
              <div>
                <div className={styles.statLabel}>{t('avgStrength')}</div>
                <div className={styles.statVal}>{t('rupas', { n: avgStrength.toFixed(2) })}</div>
              </div>
            </div>
          </div>
          <div className={styles.switch}>
            {views.map(({ id, Icon, label }) => (
              <button
                key={id}
                className={cn('btn btn-sm', viewMode === id ? 'active' : 'btn-ghost', styles.switchBtn)}
                onClick={() => setViewMode(id)}
              >
                <Icon size={14} /> {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {viewMode === 'charts' && (
        <div className={cn('fade-in', styles.view)}>
          <div className="label-caps">{t('comparative')}</div>
          <ClassicMetricCharts houses={houses} />
          {savData && (
            <div className={cn('card', styles.savCard)}>
              <div className={styles.savTitle}>{t('sav')}</div>
              <div className={styles.savGrid}>
                {savData.map((v, idx) => {
                  const h = Math.max(4, (v / 40) * 80)
                  return (
                    <div key={idx} className={styles.savCol}>
                      <div className={styles.savVal}>{v}</div>
                      <div className={styles.savSlot}>
                        <div className={styles.savBar} style={{ height: h }} />
                      </div>
                      <div className={styles.savNum}>{idx + 1}</div>
                    </div>
                  )
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {viewMode === 'modern' && (
        <div className={cn('fade-in', styles.view)}>

          {/* House Selector Grid */}
          <div className={styles.houseGrid}>
            {Array.from({ length: 12 }).map((_, i) => {
              const h = houses[i + 1]
              if (!h) return null
              const active = activeHouse === i + 1
              return (
                <button
                  key={i}
                  onClick={() => setActiveHouse(i + 1)}
                  className={cn(styles.houseBtn, active && styles.houseBtnOn)}
                >
                  <div className={styles.houseShort}>{t('hShort', { n: String(h.house) })}</div>
                  <div className={cn(styles.houseOrd, active && styles.houseOrdOn)}>{t(`ord.${i + 1}`)}</div>
                  <div className={styles.houseRupa} style={{ color: statusColor(h.totalRupa) }}>{h.totalRupa.toFixed(1)}R</div>
                </button>
              )
            })}
          </div>

          {/* Active House Detail View */}
          <div className={cn('card', styles.detail)}>
            <div className={styles.detailHead}>
               <div>
                  <div className={styles.detailKicker}>{t('detailed')}</div>
                  <div className={styles.detailName}>{t('houseName', { name: t(`name.${activeHouse}`) })}</div>
                  <div className={styles.badges}>
                    <span className={cn('badge badge-outline', styles.badgeTeal)}>{signName(currentHouse.rashi)}</span>
                    <span className={cn('badge badge-outline', styles.badgeAmber)}>{t('strengthBadge', { status: t(`status.${statusKey(currentHouse.totalRupa)}`) })}</span>
                  </div>
               </div>
               <div className={styles.right}>
                  <div className={styles.totalLabel}>{t('totalRupas')}</div>
                  <div className={styles.totalVal} style={{ color: statusColor(currentHouse.totalRupa) }}>{currentHouse.totalRupa.toFixed(3)}</div>
                  <div className={styles.totalSh}>{t('shashtiamsas', { n: currentHouse.totalShash.toFixed(2) })}</div>
               </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-[240px_1fr] gap-8 items-center">
               <div className={styles.radarBox}>
                  <HouseRadar house={currentHouse} />
               </div>
               <div className={styles.compList}>
                  {COMPONENTS.map((c) => {
                    const val = currentHouse[c.key as keyof BhavaBalaHouse] as number
                    let max = 60
                    if (c.key === 'adhipatiBala') max = 500
                    const pct = Math.min(100, Math.max(0, (val / max) * 100))
                    return (
                      <div key={c.key}>
                        <div className={styles.compHead}>
                           <div className={styles.compName}>
                              <div className={styles.compIcon} style={{ color: c.color, background: `${c.color}15` }}>{c.icon}</div>
                              <span className={styles.compLabel}>{t(c.full)}</span>
                           </div>
                           <div className={styles.right}>
                              <div className={styles.compVal}>{val.toFixed(2)}</div>
                              <div className={styles.compRupa}>{t('rupaEach', { n: (val/60).toFixed(2) })}</div>
                           </div>
                        </div>
                        <div className={styles.compTrack}>
                           <div
                             className={styles.compFill}
                             style={{ width: `${pct}%`, background: `linear-gradient(90deg, ${c.color}, var(--accent))`, boxShadow: `0 0 10px ${c.color}33` }}
                           />
                        </div>
                      </div>
                    )
                  })}
               </div>
            </div>
          </div>
        </div>
      )}

      {viewMode === 'classic' && (
        <div className={cn('fade-in', styles.view, styles.viewWide)}>
           {/* Classical Table - JHora / Parashara Style */}
           <div className={cn('card', styles.tableCard)}>
             <div className={styles.tableHead}>
                <span className={styles.tableTitle}>{t('classicalTitle')}</span>
                <span className={styles.tableNote}>{t('valuesNote')}</span>
             </div>
             <div className={styles.scrollX}>
               <table className={styles.table}>
                 <thead>
                   <tr className={styles.theadRow}>
                     <th className={cn(styles.th, styles.thLeft, styles.sep)}>{t('colHouse')}</th>
                     <th className={cn(styles.th, styles.cGold, styles.sep)}>{t('colTotalSh')}</th>
                     <th className={cn(styles.th, styles.cTeal, styles.sep)}>{t('colTotalRupa')}</th>
                     <th className={cn(styles.th, styles.sep)}>{t('colLord')}</th>
                     <th className={cn(styles.th, styles.sep)}>{t('colDig')}</th>
                     <th className={styles.th}>{t('colDrig')}</th>
                   </tr>
                 </thead>
                 <tbody>
                   {Array.from({ length: 12 }).map((_, i) => {
                     const h = houses[i + 1]
                     if (!h) return null
                     const isOdd = i % 2 !== 0
                     return (
                       <tr key={h.house} className={cn(styles.tr, isOdd && styles.trOdd, activeHouse === h.house && styles.trActive)}>
                         <td className={cn(styles.td, styles.tdHouse, styles.sep)}>{t(`ord.${i + 1}`)}</td>
                         <td className={cn(styles.td, styles.tdNum, styles.bold, styles.sep)}>{h.totalShash.toFixed(2)}</td>
                         <td className={cn(styles.td, styles.tdNum, styles.bold, styles.sep)} style={{ color: statusColor(h.totalRupa) }}>{h.totalRupa.toFixed(3)}</td>
                         <td className={cn(styles.td, styles.tdNum, styles.sep)}>{h.adhipatiBala.toFixed(2)}</td>
                         <td className={cn(styles.td, styles.tdNum, styles.sep)}>{h.digBala.toFixed(2)}</td>
                         <td className={cn(styles.td, styles.tdNum)}>{h.drishtiBala.toFixed(2)}</td>
                       </tr>
                     )
                   })}
                 </tbody>
               </table>
             </div>
           </div>

           {/* Ranking Table */}
           <div className={cn('card', styles.rankCard)}>
              <div className={styles.rankHead}>
                 <div className={styles.rankIcon}>
                   <List size={16} />
                 </div>
                 <div className={styles.rankTitle}>{t('ranking')}</div>
              </div>
              <div className={styles.scrollX}>
                <table className={styles.table}>
                  <thead>
                    <tr className={styles.headRow}>
                      <th className={styles.th2}>{t('rank')}</th>
                      <th className={styles.th2}>{t('colHouse')}</th>
                      <th className={styles.th2}>{t('sign')}</th>
                      <th className={cn(styles.th2, styles.th2Right)}>{t('strengthR')}</th>
                      <th className={cn(styles.th2, styles.th2Right)}>{t('statusCol')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {ranked.map((h, i) => (
                      <tr key={h.house} className={styles.rowLine}>
                        <td className={cn(styles.td2, styles.td2Rank)}>#{i + 1}</td>
                        <td className={cn(styles.td2, styles.bold)}>{t(`name.${h.house}`)}</td>
                        <td className={cn(styles.td2, styles.td2Sign)}>{signName(h.rashi)}</td>
                        <td className={cn(styles.td2, styles.td2Total)} style={{ color: statusColor(h.totalRupa) }}>{h.totalRupa.toFixed(3)}</td>
                        <td className={cn(styles.td2, styles.right)}>
                          <span
                            className={cn('badge badge-sm', styles.statusBadge)}
                            style={{
                              background: `${statusColor(h.totalRupa)}15`,
                              color: statusColor(h.totalRupa),
                              border: `1px solid ${statusColor(h.totalRupa)}44`,
                            }}
                          >
                            {t(`status.${statusKey(h.totalRupa)}`)}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
           </div>
        </div>
      )}
    </div>
  )
}
