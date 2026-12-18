'use client'
// Part of the Ashtakavarga insights panel. Reads what it needs from useAshtakavargaInsights().
import { Compass, Layers, Scale, TrendingUp, AlertTriangle, CheckCircle2, CircleDot } from 'lucide-react'
import { Meter, SectionHead, CompareRow, DirectionCompass, Badge } from './ashtakavargaInsightsShared'
import type { AshtakavargaInsightsState } from './useAshtakavargaInsights'
import type { AshtakavargaInsightsView } from './ashtakavargaInsightsView'

/** Overview sub-tab. */
export function AshtakavargaOverviewTab({ s, r, insights }: { s: AshtakavargaInsightsState; r: AshtakavargaInsightsView; insights: NonNullable<AshtakavargaInsightsState['insights']> }) {
  const { t, subTab } = s
  const { ieMax } = r
  return (
    <>
      {subTab === 'overview' ? (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '0.75rem' }}>
          <div className="card" style={{ padding: '1rem' }}>
            <SectionHead
              title={t('insights.ieTitle')}
              subtitle={t('insights.ieSub')}
              icon={<CircleDot size={16} />}
            />
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 5 }}>
                  <span style={{ fontSize: 'var(--text-xs)', color: 'var(--text-secondary)' }}>{t('insights.internal')}</span>
                  <b style={{ color: 'var(--teal)', fontVariantNumeric: 'tabular-nums' }}>
                    {insights.internalExternal.internal}
                  </b>
                </div>
                <Meter value={insights.internalExternal.internal} max={ieMax} color="var(--teal)" height={10} />
              </div>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 5 }}>
                  <span style={{ fontSize: 'var(--text-xs)', color: 'var(--text-secondary)' }}>{t('insights.external')}</span>
                  <b style={{ color: 'var(--blue, #60a5fa)', fontVariantNumeric: 'tabular-nums' }}>
                    {insights.internalExternal.external}
                  </b>
                </div>
                <Meter value={insights.internalExternal.external} max={ieMax} color="var(--blue, #60a5fa)" height={10} />
              </div>
            </div>
            <p style={{ margin: '0.85rem 0 0', fontSize: 'var(--text-xs)', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
              {insights.internalExternal.interpretation}
            </p>
          </div>

          <div className="card" style={{ padding: '1rem' }}>
            <SectionHead title={t('insights.directionTitle')} subtitle={t('insights.directionSub')} icon={<Compass size={16} />} />
            <DirectionCompass directions={insights.directions} peakId={insights.directionPeak} />
          </div>

          <div className="card" style={{ padding: '1rem' }}>
            <SectionHead title={t('insights.stagesTitle')} subtitle={t('insights.stagesSub')} icon={<TrendingUp size={16} />} />
            <CompareRow items={insights.lifeStages} peakId={insights.lifeStagePeak} accent="var(--teal)" />
          </div>

          <div className="card" style={{ padding: '1rem' }}>
            <SectionHead title={t('insights.ashramsTitle')} subtitle={t('insights.ashramsSub')} icon={<Layers size={16} />} />
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '0.5rem' }}>
              {insights.ashrams.map((a) => {
                const peak = a.id === insights.ashramPeak
                return (
                  <div
                    key={a.id}
                    style={{
                      padding: '0.7rem 0.75rem',
                      borderRadius: 'var(--r-md)',
                      border: `1px solid ${peak ? 'var(--gold)' : 'var(--border-soft)'}`,
                      background: peak ? 'var(--gold-faint)' : 'var(--surface-2)',
                    }}
                  >
                    <div style={{ fontSize: 'var(--text-2xs)', fontWeight: 600, color: peak ? 'var(--text-gold)' : 'var(--text-muted)' }}>
                      {a.name}
                    </div>
                    <div style={{ fontSize: 'var(--text-lg)', fontWeight: 600, color: 'var(--text-primary)', marginTop: 2 }}>
                      {a.total}
                    </div>
                    <div style={{ fontSize: 'var(--text-3xs)', color: 'var(--text-muted)', marginTop: 2 }}>
                      {t('insights.housesLine', { list: a.houses.join('+') })}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          {insights.houseReadings.length > 0 ? (
            <div className="card" style={{ padding: '1rem', gridColumn: '1 / -1' }}>
              <SectionHead
                title={t('insights.compareTitle')}
                subtitle={t('insights.compareSub', { avg: insights.averagePerHouse })}
                icon={<Scale size={16} />}
              />
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
                {insights.houseReadings.map((r) => {
                  const tone: 'good' | 'warn' | 'info' =
                    r.severity === 'critical' || r.severity === 'caution'
                      ? 'warn'
                      : r.severity === 'positive'
                        ? 'good'
                        : 'info'
                  return (
                    <div
                      key={r.id}
                      style={{
                        padding: '0.7rem 0.8rem',
                        borderRadius: 'var(--r-md)',
                        border: '1px solid var(--border-soft)',
                        background: 'var(--surface-2)',
                      }}
                    >
                      <div style={{ display: 'flex', gap: '0.45rem', alignItems: 'center', flexWrap: 'wrap', marginBottom: 4 }}>
                        <Badge
                          tone={tone}
                          icon={
                            r.severity === 'caution' || r.severity === 'critical' ? (
                              <AlertTriangle size={12} />
                            ) : r.severity === 'positive' ? (
                              <CheckCircle2 size={12} />
                            ) : (
                              <CircleDot size={12} />
                            )
                          }
                          text={r.title}
                        />
                        <span style={{ fontSize: 'var(--text-3xs)', color: 'var(--text-muted)' }}>
                          {t('insights.housesLine', { list: r.houses.join(', ') })}
                        </span>
                      </div>
                      <p style={{ margin: 0, fontSize: 'var(--text-xs)', color: 'var(--text-secondary)', lineHeight: 1.45 }}>
                        {r.detail}
                      </p>
                    </div>
                  )
                })}
              </div>
            </div>
          ) : null}
        </div>
      ) : null}
    </>
  )
}
