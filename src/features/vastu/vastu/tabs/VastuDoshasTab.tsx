'use client'
// Astro Vastu → doshas tab. Extracted from AstroVastuPanel.tsx.
import { useMemo } from 'react'
import type { ChartOutput } from '@/types/astrology'
import { analyzeVastuZones, doshaIndication, homeDoshas, type EntranceDirection, type HomeRooms } from '@/lib/engine/astroVastu'
import { useVastuText } from '@/features/vastu/vastu/useVastuText'
import { ScoreBar, SectionTitle, type VastuZoneRow } from '@/features/vastu/vastu/VastuPanelUi'

type VastuZoneScores = ReturnType<typeof analyzeVastuZones>

export function VastuDoshasTab({ chart, analysis, zoneScores8, rooms, facing }: { chart: ChartOutput; analysis: VastuZoneRow[]; zoneScores8: VastuZoneScores; rooms: HomeRooms; facing: EntranceDirection | null }) {
  const { t, hi, tables, dirName, dirList } = useVastuText()
  const { grahas } = chart
  /* Navagraha planet dignity map ──────────────────────────────── */
  const grahaMap = useMemo(() => {
    const m: Record<string, typeof grahas[number]> = {}
    grahas.forEach(g => { m[g.id] = g })
    return m
  }, [grahas])
  const foundInHome = useMemo(() => homeDoshas(rooms, facing), [rooms, facing])
  return (
    <div className="fade-up" style={{ display: 'flex', flexDirection: 'column', gap: '1.75rem' }}>

      {/* Dosha Overview Cards */}
      <div>
        <SectionTitle icon="" title={t('dosha.title')} subtitle={t('dosha.subtitle')} />
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {tables.doshas.map(d => {
            const signal = foundInHome.has(d.id) ? 'home' : doshaIndication(d.chartZone, zoneScores8)
            const signalColor = signal === 'home' || signal === 'indicated' ? 'var(--rose)' : signal === 'clear' ? 'var(--teal)' : 'var(--text-muted)'
            const sevColor = d.severity === 'critical' ? 'var(--rose)' : d.severity === 'high' ? '#f97316' : d.severity === 'medium' ? 'var(--gold)' : 'var(--text-muted)'
            return (
              <details key={d.id} className="vastu-dosha-card" style={{ borderLeft: `5px solid ${sevColor}` }}>
                <summary style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer', padding: '1.1rem 1.25rem', gap: '1rem', flexWrap: 'wrap', userSelect: 'none', listStyle: 'none' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <span style={{ fontSize: '0.62rem', padding: '3px 8px', background: `${sevColor}22`, color: sevColor, borderRadius: '4px', fontWeight: 600, textTransform: 'none', letterSpacing: 0, border: `1px solid ${sevColor}44`, flexShrink: 0 }}>
                      {t(`severity.${d.severity}`)}
                    </span>
                    <div>
                      <div style={{ fontWeight: 600, fontSize: '0.95rem' }}>{d.name}</div>
                      <div style={{ fontSize: '0.73rem', color: 'var(--text-muted)', marginTop: '0.1rem' }}>{t('dosha.zone', { zone: d.zone })}</div>
                    </div>
                  </div>
                  <span style={{ marginLeft: 'auto', fontSize: '0.66rem', padding: '3px 8px', borderRadius: '999px', fontWeight: 600, color: signalColor, border: `1px solid ${signalColor}`, whiteSpace: 'nowrap' }}>
                    {t(`dosha.signal.${signal}`)}
                  </span>
                  <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>▼</span>
                </summary>
                <div style={{ padding: '0 1.25rem 1.25rem' }}>
                  <p style={{ margin: '0 0 0.9rem', fontSize: '0.86rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>{d.desc}</p>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.75rem', marginBottom: '0.9rem' }}>
                    <div style={{ padding: '0.8rem', background: 'rgba(224,123,142,0.06)', borderRadius: '8px', border: '1px solid rgba(224,123,142,0.18)' }}>
                      <div style={{ fontSize: '0.62rem', textTransform: 'none', color: 'var(--rose)', marginBottom: '0.35rem', fontWeight: 600 }}>{t('dosha.effect')}</div>
                      <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>{d.effect}</div>
                    </div>
                    <div style={{ padding: '0.8rem', background: 'rgba(78,205,196,0.06)', borderRadius: '8px', border: '1px solid rgba(78,205,196,0.18)' }}>
                      <div style={{ fontSize: '0.62rem', textTransform: 'none', color: 'var(--teal)', marginBottom: '0.35rem', fontWeight: 600 }}>{t('dosha.remedy')}</div>
                      <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>{d.remedy}</div>
                    </div>
                  </div>
                  <div style={{ padding: '0.65rem 0.9rem', background: 'var(--gold-faint)', borderRadius: '8px', border: '1px solid var(--border-bright)', fontSize: '0.75rem', color: 'var(--text-muted)', fontStyle: 'normal', lineHeight: 1.5 }}>
                    {d.scripture}
                  </div>
                </div>
              </details>
            )
          })}
        </div>
      </div>

      {/* Navagraha Zone Map */}
      <div className="card" style={{ padding: '1.75rem' }}>
        <SectionTitle icon="" title={t('navagraha.title')} subtitle={t('navagraha.subtitle')} />
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '0.75rem' }}>
          {tables.navagraha.map(ng => {
            const g = grahaMap[ng.planet]
            const digScore = g?.dignity === 'exalted' ? 100 : g?.dignity === 'own' ? 80 : g?.dignity === 'moolatrikona' ? 85 : g?.dignity === 'debilitated' ? 15 : 50
            const sc = digScore > 70 ? 'var(--teal)' : digScore < 35 ? 'var(--rose)' : 'var(--gold)'
            return (
              <div key={ng.planet} style={{ padding: '0.9rem 1rem', background: 'var(--surface-2)', borderRadius: '12px', border: `1px solid ${ng.color}33`, borderLeft: `4px solid ${ng.color}` }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.6rem' }}>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: '0.88rem', color: ng.color }}>{ng.name}</div>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{t('navagraha.direction', { name: ng.en, dir: dirName(ng.dir) })}</div>
                  </div>
                  <span className="badge badge-accent" style={{ flexShrink: 0 }}>{ng.planet}</span>
                </div>
                <div style={{ fontSize: '0.76rem', color: 'var(--text-secondary)', marginBottom: '0.6rem', lineHeight: 1.4 }}>{ng.qual}</div>
                <div style={{ marginBottom: '0.5rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.68rem', marginBottom: '0.25rem' }}>
                    <span style={{ color: 'var(--text-muted)' }}>{t('navagraha.strength')}</span>
                    <span style={{ color: sc, fontWeight: 600 }}>{g?.dignity ? t(`dignity.${g.dignity}`) : t('dignity.neutral')}</span>
                  </div>
                  <ScoreBar score={digScore} height={5} />
                </div>
                <div style={{ padding: '0.5rem', background: 'var(--gold-faint)', borderRadius: '6px', fontSize: '0.68rem', color: 'var(--text-muted)', fontStyle: 'normal' }}>{ng.remedy}</div>
              </div>
            )
          })}
        </div>
      </div>

      {/* Panchabhutas Analysis */}
      <div className="card" style={{ padding: '1.75rem' }}>
        <SectionTitle icon="" title={t('bhuta.title')} subtitle={t('bhuta.subtitle')} />
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '0.85rem' }}>
          {tables.bhutas.map(b => {
            // Zones are grouped by the element the zone table assigns, so the score and the list agree
            const zoneScores = analysis.filter(z => z.element === b.bhuta)
            const avgScore = zoneScores.length > 0 ? Math.round(zoneScores.reduce((a, z) => a + z.score, 0) / zoneScores.length) : 50
            const sc = avgScore > 70 ? 'var(--teal)' : avgScore < 40 ? 'var(--rose)' : 'var(--gold)'
            return (
              <div key={b.bhuta} style={{ padding: '1rem', background: 'var(--surface-2)', borderRadius: '12px', border: `1px solid ${b.color}44`, borderTop: `3px solid ${b.color}` }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.6rem' }}>
                  {b.icon && <span style={{ fontSize: '1.5rem' }}>{b.icon}</span>}
                  <div>
                    <div style={{ fontWeight: 600, color: b.color, fontSize: '0.9rem' }}>{b.name}</div>
                    {!hi && <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)' }}>{b.bhuta}</div>}
                  </div>
                  <div style={{ marginLeft: 'auto', fontSize: '0.78rem', fontWeight: 600, color: sc }}>{avgScore}%</div>
                </div>
                <ScoreBar score={avgScore} height={6} />
                <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: '0.6rem', lineHeight: 1.4 }}>{b.qual}</div>
                <div style={{ marginTop: '0.5rem', fontSize: '0.67rem', color: b.color }}>{zoneScores.map(z => dirName(z.id)).join(', ')}</div>
              </div>
            )
          })}
        </div>
      </div>

      {/* Prana Vayu Map */}
      <div className="card" style={{ padding: '1.75rem' }}>
        <SectionTitle icon="" title={t('pranaBlock.title')} subtitle={t('pranaBlock.subtitle')} />
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          {tables.prana.map(pv => (
            <div key={pv.vayu} style={{ display: 'flex', gap: '1rem', alignItems: 'flex-start', padding: '0.9rem 1rem', background: 'var(--surface-2)', borderRadius: '10px', border: `1px solid ${pv.color}33`, borderLeft: `4px solid ${pv.color}` }}>
              <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.3rem' }}>
                  <div style={{ fontWeight: 600, fontSize: '0.88rem', color: pv.color }}>{pv.vayu}</div>
                  <div style={{ fontSize: '0.68rem', color: 'var(--text-gold)' }}>{dirList(pv.dir)}</div>
                </div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>{pv.func}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Marma Points */}
      <div className="card" style={{ padding: '1.75rem', border: '1px solid var(--rose)' }}>
        <SectionTitle icon="" title={t('marmaBlock.title')} subtitle={t('marmaBlock.subtitle')} color="var(--rose)" />
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '0.55rem' }}>
          {tables.marma.map(m => (
            <div key={m.id} style={{ padding: '0.7rem 0.9rem', background: 'rgba(224,123,142,0.05)', borderRadius: '8px', border: '1px solid rgba(224,123,142,0.18)', display: 'flex', gap: '0.6rem', alignItems: 'flex-start' }}>
              <span style={{ color: 'var(--rose)', fontWeight: 600, flexShrink: 0, fontSize: '0.8rem' }}></span>
              <div>
                <div style={{ fontWeight: 600, fontSize: '0.82rem', marginBottom: '0.15rem' }}>{m.name}</div>
                <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>{m.pos}</div>
                <div style={{ fontSize: '0.68rem', color: 'var(--text-secondary)', marginTop: '0.15rem' }}>{m.desc}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
