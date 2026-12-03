'use client'
// Astro Vastu → remedies tab. Extracted from AstroVastuPanel.tsx.
import { useMemo } from 'react'
import type { ChartOutput } from '@/types/astrology'
import { ELEM_COLOR, ELEM_ICON } from '@/features/vastu/vastu/tables'
import { analyzeVastuZones } from '@/lib/engine/astroVastu'
import { VastuRemedyTracker } from '@/features/vastu/vastu/VastuRemedyTracker'
import type { VastuPracticeZone } from '@/lib/engine/remedyPractices'
import { useVastuText } from '@/features/vastu/vastu/useVastuText'
import { ScoreBar, SectionTitle, type VastuZoneRow } from '@/features/vastu/vastu/VastuPanelUi'

type VastuZoneScores = ReturnType<typeof analyzeVastuZones>

export function VastuRemediesTab({ chart, analysis, zoneScores8 }: { chart: ChartOutput; analysis: VastuZoneRow[]; zoneScores8: VastuZoneScores }) {
  const { t, tables, gname, el, dirName, dirList } = useVastuText()
  const weakestZones = useMemo(
    () => [...zoneScores8].sort((a, b) => a.score - b.score).map(z => z.id as VastuPracticeZone),
    [zoneScores8],
  )
  return (
    <div className="fade-up" style={{ display: 'flex', flexDirection: 'column', gap: '1.75rem' }}>

      <VastuRemedyTracker
        chart={chart}
        zoneOrder={weakestZones}
        zoneScore={z => zoneScores8.find(s => s.id === z)?.score}
        dirName={dirName}
      />

      {/* Priority Remedies */}
      <div className="card" style={{ padding: '1.75rem', borderLeft: '5px solid var(--rose)' }}>
        <SectionTitle icon="" title={t('remedy.title')} subtitle={t('remedy.subtitle')} color="var(--rose)" />
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          {[...analysis].filter(a => a.score < 50).sort((a, b) => a.score - b.score).slice(0, 7).map((z, idx) => {
            const ng = tables.navagraha.find(n => n.dir === z.id)
            return (
              <div key={z.id} style={{ display: 'flex', gap: '1rem', alignItems: 'flex-start', padding: '1rem 1.1rem', background: 'rgba(224,123,142,0.05)', borderRadius: '12px', border: '1px solid rgba(224,123,142,0.18)' }}>
                <div style={{ width: 32, height: 32, borderRadius: '50%', background: idx === 0 ? 'var(--rose)' : idx < 3 ? '#f97316' : 'var(--surface-3)', color: idx < 3 ? 'white' : 'var(--text-muted)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 600, flexShrink: 0, fontSize: '0.85rem' }}>{idx+1}</div>
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.4rem', marginBottom: '0.4rem' }}>
                    <div style={{ fontWeight: 600, fontSize: '0.92rem' }}>{z.name} ({z.id})</div>
                    <span style={{ fontSize: '0.66rem', padding: '3px 8px', background: idx === 0 ? 'rgba(224,123,142,0.2)' : idx < 3 ? 'rgba(249,115,22,0.15)' : 'var(--surface-3)', color: idx === 0 ? 'var(--rose)' : idx < 3 ? '#f97316' : 'var(--text-muted)', borderRadius: '4px', fontWeight: 600, border: `1px solid ${idx === 0 ? 'rgba(224,123,142,0.4)' : idx < 3 ? 'rgba(249,115,22,0.35)' : 'var(--border)'}` }}>
                      {idx === 0 ? t('priority.top') : idx < 3 ? t('priority.high') : t('priority.medium')}
                    </span>
                  </div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: '0.5rem' }}>{t('remedy.scoreLine', { score: z.score, quality: z.quality, icon: ELEM_ICON[z.element], element: el(z.element) })}</div>
                  <ScoreBar score={z.score} height={6} />
                  <div style={{ fontSize: '0.79rem', color: 'var(--text-secondary)', marginTop: '0.55rem', lineHeight: 1.5 }}>
                    {t('remedy.perform', { graha: gname(z.ruling), icon: ELEM_ICON[z.element], zone: dirName(z.id) })}{ng ? t('remedy.recite', { mantra: ng.mantra.substring(0, 40) }) : ''}{t('remedy.remove')}
                  </div>
                </div>
              </div>
            )
          })}
          {analysis.every(a => a.score >= 50) && (
            <div style={{ textAlign: 'center', padding: '2.5rem', opacity: 0.65 }}>
              <div style={{ fontWeight: 600, marginBottom: '0.3rem' }}>{t('remedy.noneTitle')}</div>
              <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>{t('remedy.noneBody')}</div>
            </div>
          )}
        </div>
      </div>

      {/* Yantra Placement */}
      <div className="card" style={{ padding: '1.75rem' }}>
        <SectionTitle icon="" title={t('yantra.title')} subtitle={t('yantra.subtitle')} />
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '0.75rem' }}>
          {tables.yantras.map(y => (
            <div key={y.yantra} style={{ padding: '0.9rem 1rem', background: 'var(--surface-2)', borderRadius: '12px', border: '1px solid var(--border-soft)', borderTop: '3px solid var(--gold)' }}>
              <div style={{ fontWeight: 600, fontSize: '0.88rem', color: 'var(--text-gold)', marginBottom: '0.35rem' }}>{y.yantra}</div>
              <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap', marginBottom: '0.5rem' }}>
                <span style={{ fontSize: '0.68rem', color: 'var(--text-muted)', background: 'var(--surface-3)', padding: '2px 7px', borderRadius: '4px' }}>{y.zone}</span>
                <span style={{ fontSize: '0.68rem', color: 'var(--text-muted)', background: 'var(--surface-3)', padding: '2px 7px', borderRadius: '4px' }}>{y.mat}</span>
                <span style={{ fontSize: '0.68rem', color: 'var(--text-gold)', background: 'var(--gold-faint)', padding: '2px 7px', borderRadius: '4px', border: '1px solid var(--border-bright)' }}>{y.timing}</span>
              </div>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>{y.purpose}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Metal Remedies */}
      <div className="card" style={{ padding: '1.75rem' }}>
        <SectionTitle icon="" title={t('metal.title')} subtitle={t('metal.subtitle')} />
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))', gap: '0.7rem' }}>
          {tables.metals.map(m => {
            const z = analysis.find(a => a.id === m.dir)
            return (
              <div key={m.dir} style={{ padding: '0.9rem 1rem', background: 'var(--surface-2)', borderRadius: '12px', border: `1px solid ${m.color}33`, borderLeft: `4px solid ${m.color}` }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.5rem' }}>
                  <div style={{ fontWeight: 600, fontSize: '0.88rem', color: m.color }}>{dirName(m.dir)} — {m.metal}</div>
                  {z && <span style={{ fontSize: '0.72rem', color: z.score > 65 ? 'var(--teal)' : z.score < 40 ? 'var(--rose)' : 'var(--gold)', fontWeight: 600 }}>{z.score}%</span>}
                </div>
                <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginBottom: '0.45rem' }}>{ELEM_ICON[m.element] || ''} {m.bhuta}</div>
                <div style={{ fontSize: '0.76rem', color: 'var(--text-secondary)', marginBottom: '0.4rem', lineHeight: 1.45 }}>
                  <strong>{t('metal.place')}</strong> {m.items}
                </div>
                <div style={{ fontSize: '0.68rem', color: 'var(--rose)', fontStyle: 'normal' }}>{t('metal.avoid', { text: m.avoid })}</div>
              </div>
            )
          })}
        </div>
      </div>

      {/* Heatmap + Elemental Balance */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.5rem' }}>
        <div className="card" style={{ padding: '1.75rem' }}>
          <SectionTitle icon="" title={t('heat.title')} subtitle={t('heat.subtitle')} />
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
            {[...analysis].sort((a, b) => b.score - a.score).map(z => {
              const sc = z.score > 70 ? 'var(--teal)' : z.score < 40 ? 'var(--rose)' : 'var(--gold)'
              return (
                <div key={z.id} style={{ display: 'flex', alignItems: 'center', gap: '0.7rem' }}>
                  <div style={{ width: 36, fontSize: '0.7rem', fontWeight: 600, color: sc, flexShrink: 0 }}>{z.id}</div>
                  <div style={{ flex: 1 }}><ScoreBar score={z.score} height={8} /></div>
                  <div style={{ width: 38, fontSize: '0.7rem', textAlign: 'right', color: sc, fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>{z.score}%</div>
                </div>
              )
            })}
          </div>
          <p style={{ margin: '1rem 0 0', fontSize: '0.74rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>
            {t('heat.over')} <strong style={{ color: 'var(--teal)' }}>{t('heat.power')}</strong>. {t('heat.under')} <strong style={{ color: 'var(--rose)' }}>{t('heat.fix')}</strong>.
          </p>
        </div>

        <div className="card" style={{ padding: '1.75rem' }}>
          <SectionTitle icon="" title={t('eq.title')} subtitle={t('eq.subtitle')} />
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginBottom: '1.25rem' }}>
            {(['Jal', 'Agni', 'Vayu', 'Prithvi', 'Akasha'] as const).map(e => {
              const count = analysis.filter(z => z.element === e || (e==='Jal'&&z.element==='Water') || (e==='Agni'&&z.element==='Fire') || (e==='Vayu'&&z.element==='Air') || (e==='Prithvi'&&z.element==='Earth') || (e==='Akasha'&&z.element==='Space')).reduce((acc, z) => acc + (z.occupants.length + z.score/20), 0)
              const pct = Math.min(100, (count / 15) * 100)
              const col = ELEM_COLOR[e] || 'var(--gold)'
              return (
                <div key={e}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', marginBottom: '0.25rem' }}>
                    <span>{ELEM_ICON[e]} {t(`eq.${e}`)}</span>
                    <span style={{ color: col, fontWeight: 600 }}>{Math.round(pct)}%</span>
                  </div>
                  <div style={{ height: 6, background: 'var(--surface-3)', borderRadius: 3, overflow: 'hidden' }}>
                    <div style={{ height: '100%', width: `${pct}%`, background: col, opacity: 0.75, borderRadius: 3, transition: 'width 1s ease' }} />
                  </div>
                </div>
              )
            })}
          </div>

          <div className="divider" />

          <div style={{ marginTop: '1rem' }}>
            <div style={{ fontSize: '0.72rem', textTransform: 'none', color: 'var(--text-muted)', marginBottom: '0.75rem', letterSpacing: 0 }}>{t('eq.objects')}</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
              {tables.objects.map(item => (
                <div key={item.obj} style={{ padding: '0.42rem 0.75rem', background: 'var(--surface-2)', border: '1px solid var(--border)', borderRadius: '7px', fontSize: '0.76rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  {item.icon && <span>{item.icon}</span>}
                  <span style={{ fontWeight: 600 }}>{item.obj}</span>
                  <span style={{ color: 'var(--text-gold)', fontSize: '0.68rem' }}>{dirList(item.zone)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
