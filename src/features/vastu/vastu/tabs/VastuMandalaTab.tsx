'use client'
// Astro Vastu → mandala tab. Extracted from AstroVastuPanel.tsx.
import { useState } from 'react'
import type { ChartOutput } from '@/types/astrology'
import { useVastuText } from '@/features/vastu/vastu/useVastuText'
import { cn } from '@/lib/ui/cn'
import css from './VastuMandalaTab.module.css'

const DWARA_CLASS: Record<string, string> = { best: css.dqBest, good: css.dqGood, bad: css.dqBad }
const LEGEND = [{ q: 'best', c: css.bgTeal }, { q: 'good', c: css.bgGold }, { q: 'average', c: css.bgMuted }, { q: 'bad', c: css.bgRose }]

export function VastuMandalaTab({ chart, isMobile }: { chart: ChartOutput; isMobile: boolean }) {
  const { t, tables, gname } = useVastuText()
  const { grahas } = chart
  const [selectedDeity, setSelectedDeity] = useState<string | null>(null)
  return (
    <div className={cn('fade-up', css.root, isMobile && css.mobile)}>
      <div className={css.board}>
        <div className={css.boardHead}>
          <div>
            <h3 className={css.title}>{t('mandala.title')}</h3>
            <p className={css.subtitle}>{t('mandala.subtitle')}</p>
          </div>
          <div className={css.key}>
            <span className={css.keyItem}><span className={cn(css.square, css.bgTeal)} /> {t('mandala.blessed')}</span>
            <span className={css.keyItem}><span className={cn(css.square, css.bgRose)} /> {t('mandala.afflicted')}</span>
          </div>
        </div>
        <svg viewBox="0 0 90 90" className={css.svg}>
          <defs><pattern id="vGrid" width="10" height="10" patternUnits="userSpaceOnUse"><path d="M 10 0 L 0 0 0 10" fill="none" stroke="var(--border-soft)" strokeWidth="0.12"/></pattern></defs>
          <rect width="90" height="90" fill="var(--surface-2)" stroke="var(--border)" strokeWidth="0.5" rx="1"/>
          <rect width="90" height="90" fill="url(#vGrid)"/>
          {tables.deities.map(d => {
            const hits = grahas.filter(p => {
              if (d.center) return false
              const angle = ((p.rashi-1)*30 + p.degree) % 360
              return d.ang[0] > d.ang[1] ? angle >= d.ang[0] || angle < d.ang[1] : angle >= d.ang[0] && angle < d.ang[1]
            })
            const malHit = hits.some(h => ['Sa','Ra','Ke','Ma'].includes(h.id))
            const benHit = hits.some(h => ['Ju','Ve','Mo','Me'].includes(h.id))
            const active = selectedDeity === d.id
            const fill = d.center ? 'rgba(201,168,76,0.28)' : malHit ? 'var(--rose)' : benHit ? 'var(--teal)' : 'transparent'
            return (
              <g key={d.id} className={css.deity} onClick={() => setSelectedDeity(d.id)}>
                <rect x={d.x*10} y={d.y*10} width={d.w*10} height={d.h*10} fill={fill} fillOpacity={active?0.42:d.center?0.28:fill==='transparent'?0:0.2} stroke={active||d.center?'var(--gold)':'var(--border-soft)'} strokeWidth={active||d.center?0.9:0.2} className={css.cell}/>
                {d.w >= 1 && d.h >= 1 && <text x={d.x*10+d.w*5} y={d.y*10+d.h*5} fontSize={d.center?4.5:2.1} textAnchor="middle" dominantBaseline="middle" fill={active?'var(--text-gold)':d.center?'var(--text-gold)':'var(--text-muted)'} fontWeight={d.center?800:active||malHit||benHit?700:400} className={css.label}>{d.name.substring(0,10)}</text>}
                {hits.length > 0 && <circle cx={d.x*10+d.w*10-2} cy={d.y*10+2} r="1.3" fill={malHit?'var(--rose)':'var(--teal)'}/>}
              </g>
            )
          })}
        </svg>

        {/* 32 Dwara legend */}
        <div className={css.legend}>
          {LEGEND.map(x => (
            <span key={x.q} className={css.legendItem}>
              <span className={cn(css.dot, x.c)} />{t(`dwaraLegend.${x.q}`)}
            </span>
          ))}
        </div>
      </div>

      {/* Deity detail */}
      <div className={cn('card', css.detail)}>
        {selectedDeity ? (() => {
          const deityData = tables.deities.find(dm => dm.id === selectedDeity)
          const info = tables.deityDesc[selectedDeity]
          const displayName = deityData?.name ?? selectedDeity
          const hits = deityData ? grahas.filter(p => {
            if (deityData.center) return false
            const angle = ((p.rashi-1)*30+p.degree)%360
            return deityData.ang[0] > deityData.ang[1] ? angle >= deityData.ang[0] || angle < deityData.ang[1] : angle >= deityData.ang[0] && angle < deityData.ang[1]
          }) : []
          const maleficHits = hits.filter(h => ['Sa','Ra','Ke','Ma'].includes(h.id))
          const beneficHits = hits.filter(h => ['Ju','Ve','Mo','Me'].includes(h.id))
          const dwaraQ = (deityData as typeof tables.deities[0] & { dwaraQ?: string })?.dwaraQ
          return (
            <div className={css.stack}>
              <div className={css.detailHead}>
                <div className={css.tags}>
                  <span className={css.devata}>{t('mandala.devata')}</span>
                  {dwaraQ && <span className={cn(css.dwara, DWARA_CLASS[dwaraQ] ?? css.dqAverage)}>{t('mandala.dwara', { label: t(`dwara.${dwaraQ}`) })}</span>}
                </div>
                <button onClick={() => setSelectedDeity(null)} className={css.close}>✕</button>
              </div>

              <div>
                <h2 className={css.name}>{displayName}</h2>
                {info && <div className={css.quality}>{info.quality}</div>}
                <p className={css.desc}>
                  {info?.desc || t('mandala.fallbackDesc')}
                </p>
              </div>

              {info?.mantra && (
                <div className={css.bija}>
                  <div className={css.kicker}>{t('mandala.bija')}</div>
                  <div className={css.mantra}>{info.mantra}</div>
                </div>
              )}

              <div className="divider" />

              <div>
                <div className={cn(css.kicker, css.kickerLoose)}>{t('mandala.hitTitle')}</div>
                <div className={css.hits}>
                  {maleficHits.map(h => <span key={h.id} className={cn(css.hit, css.hitBad)}>{t('mandala.afflictedHit', { name: gname(h.id) })}</span>)}
                  {beneficHits.map(h => <span key={h.id} className={cn(css.hit, css.hitGood)}>{t('mandala.blessedHit', { name: gname(h.id) })}</span>)}
                  {hits.length === 0 && <span className={css.hitNone}>{t('mandala.noAffliction')}</span>}
                </div>
              </div>
            </div>
          )
        })() : (
          <div className={css.empty}>
            <h3 className={css.emptyTitle}>{t('mandala.selectTitle')}</h3>
            <p className={css.emptyBody}>{t('mandala.selectBody')}</p>
          </div>
        )}
      </div>
    </div>
  )
}
