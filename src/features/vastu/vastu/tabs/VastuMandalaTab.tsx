'use client'
// Astro Vastu → mandala tab. Extracted from AstroVastuPanel.tsx.
import { interactiveTransition } from '@/lib/ui/transitions'
import { useState } from 'react'
import type { ChartOutput } from '@/types/astrology'
import { useVastuText } from '@/features/vastu/vastu/useVastuText'

export function VastuMandalaTab({ chart, isMobile }: { chart: ChartOutput; isMobile: boolean }) {
  const { t, tables, gname } = useVastuText()
  const { grahas } = chart
  const [selectedDeity, setSelectedDeity] = useState<string | null>(null)
  return (
    <div className="fade-up" style={{ display: 'flex', flexDirection: isMobile ? 'column' : 'row', gap: '2rem', alignItems: 'flex-start' }}>
      <div style={{ flex: '0 0 auto', width: '100%', maxWidth: isMobile ? '100%' : '520px', margin: '0 auto' }}>
        <div style={{ marginBottom: '0.75rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
          <div>
            <h3 style={{ margin: 0, color: 'var(--text-gold)', fontSize: '1.05rem' }}>{t('mandala.title')}</h3>
            <p style={{ margin: '0.2rem 0 0', fontSize: '0.75rem', color: 'var(--text-muted)' }}>{t('mandala.subtitle')}</p>
          </div>
          <div style={{ display: 'flex', gap: '0.6rem', fontSize: '0.68rem' }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}><span style={{ width: 8, height: 8, background: 'var(--teal)', borderRadius: 2, display: 'inline-block' }} /> {t('mandala.blessed')}</span>
            <span style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}><span style={{ width: 8, height: 8, background: 'var(--rose)', borderRadius: 2, display: 'inline-block' }} /> {t('mandala.afflicted')}</span>
          </div>
        </div>
        <svg viewBox="0 0 90 90" style={{ width: '100%', height: '100%', filter: 'drop-shadow(0 6px 25px rgba(0,0,0,0.35))' }}>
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
              <g key={d.id} style={{ cursor: 'pointer' }} onClick={() => setSelectedDeity(d.id)}>
                <rect x={d.x*10} y={d.y*10} width={d.w*10} height={d.h*10} fill={fill} fillOpacity={active?0.42:d.center?0.28:fill==='transparent'?0:0.2} stroke={active||d.center?'var(--gold)':'var(--border-soft)'} strokeWidth={active||d.center?0.9:0.2} style={{ transition: interactiveTransition('0.2s') }}/>
                {d.w >= 1 && d.h >= 1 && <text x={d.x*10+d.w*5} y={d.y*10+d.h*5} fontSize={d.center?4.5:2.1} textAnchor="middle" dominantBaseline="middle" fill={active?'var(--text-gold)':d.center?'var(--text-gold)':'var(--text-muted)'} fontWeight={d.center?800:active||malHit||benHit?700:400} style={{ pointerEvents: 'none', transition: interactiveTransition('0.2s') }}>{d.name.substring(0,10)}</text>}
                {hits.length > 0 && <circle cx={d.x*10+d.w*10-2} cy={d.y*10+2} r="1.3" fill={malHit?'var(--rose)':'var(--teal)'}/>}
              </g>
            )
          })}
        </svg>

        {/* 32 Dwara legend */}
        <div style={{ marginTop: '1rem', display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
          {[{q:'best',c:'var(--teal)'},{q:'good',c:'var(--gold)'},{q:'average',c:'var(--text-muted)'},{q:'bad',c:'var(--rose)'}].map(x => (
            <span key={x.q} style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.67rem', color: 'var(--text-muted)' }}>
              <span style={{ width: 8, height: 8, borderRadius: '50%', background: x.c, display: 'inline-block' }} />{t(`dwaraLegend.${x.q}`)}
            </span>
          ))}
        </div>
      </div>

      {/* Deity detail */}
      <div className="card" style={{ flex: 1, padding: '1.75rem', background: 'var(--surface-2)', minHeight: isMobile ? 'auto' : '400px', width: '100%' }}>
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
          const dwaraColor = dwaraQ==='best' ? 'var(--teal)' : dwaraQ==='good' ? 'var(--gold)' : dwaraQ==='bad' ? 'var(--rose)' : 'var(--text-muted)'
          return (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '0.5rem' }}>
                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
                  <span style={{ padding: '3px 10px', background: 'var(--gold-faint)', color: 'var(--text-gold)', borderRadius: '4px', fontSize: '0.6rem', fontWeight: 600, textTransform: 'none', letterSpacing: 0, border: '1px solid var(--border-bright)' }}>{t('mandala.devata')}</span>
                  {dwaraQ && <span style={{ padding: '3px 10px', borderRadius: '4px', fontSize: '0.6rem', fontWeight: 600, border: `1px solid ${dwaraColor}`, color: dwaraColor }}>{t('mandala.dwara', { label: t(`dwara.${dwaraQ}`) })}</span>}
                </div>
                <button onClick={() => setSelectedDeity(null)} style={{ background: 'var(--surface-3)', border: '1px solid var(--border)', borderRadius: '6px', color: 'var(--text-muted)', cursor: 'pointer', padding: '0.3rem 0.65rem', fontSize: '0.8rem', fontFamily: 'inherit' }}>✕</button>
              </div>

              <div>
                <h2 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: '1.75rem', lineHeight: 1.1, fontWeight: 400 }}>{displayName}</h2>
                {info && <div style={{ fontSize: '0.72rem', color: 'var(--text-gold)', marginTop: '0.3rem' }}>{info.quality}</div>}
                <p style={{ marginTop: '0.65rem', fontSize: '0.86rem', color: 'var(--text-secondary)', lineHeight: 1.65 }}>
                  {info?.desc || t('mandala.fallbackDesc')}
                </p>
              </div>

              {info?.mantra && (
                <div style={{ padding: '0.85rem', background: 'var(--gold-faint)', borderRadius: '10px', border: '1px solid var(--border-bright)' }}>
                  <div style={{ fontSize: '0.62rem', textTransform: 'none', color: 'var(--text-muted)', marginBottom: '0.35rem' }}>{t('mandala.bija')}</div>
                  <div style={{ fontFamily: 'var(--font-display)', color: 'var(--text-gold)', fontSize: '0.9rem' }}>{info.mantra}</div>
                </div>
              )}

              <div className="divider" />

              <div>
                <div style={{ fontSize: '0.62rem', textTransform: 'none', color: 'var(--text-muted)', marginBottom: '0.5rem' }}>{t('mandala.hitTitle')}</div>
                <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
                  {maleficHits.map(h => <span key={h.id} style={{ padding: '0.32rem 0.7rem', background: 'rgba(224,123,142,0.1)', color: 'var(--rose)', border: '1px solid var(--rose)', borderRadius: '6px', fontSize: '0.78rem', fontWeight: 600 }}>{t('mandala.afflictedHit', { name: gname(h.id) })}</span>)}
                  {beneficHits.map(h => <span key={h.id} style={{ padding: '0.32rem 0.7rem', background: 'rgba(78,205,196,0.1)', color: 'var(--teal)', border: '1px solid var(--teal)', borderRadius: '6px', fontSize: '0.78rem', fontWeight: 600 }}>{t('mandala.blessedHit', { name: gname(h.id) })}</span>)}
                  {hits.length === 0 && <span style={{ padding: '0.32rem 0.7rem', background: 'rgba(78,205,196,0.08)', color: 'var(--teal)', border: '1px solid var(--teal)', borderRadius: '6px', fontSize: '0.78rem' }}>{t('mandala.noAffliction')}</span>}
                </div>
              </div>
            </div>
          )
        })() : (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', textAlign: 'center', opacity: 0.5, minHeight: '320px' }}>
            <h3 style={{ fontFamily: 'var(--font-display)', fontWeight: 300, margin: '0 0 0.4rem' }}>{t('mandala.selectTitle')}</h3>
            <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)', maxWidth: '220px', lineHeight: 1.5 }}>{t('mandala.selectBody')}</p>
          </div>
        )}
      </div>
    </div>
  )
}
