'use client'
// Part of the Ashtakavarga insights panel. Reads what it needs from useAshtakavargaInsights().
import { Briefcase, AlertTriangle, CheckCircle2 } from 'lucide-react'
import { StatTile, Badge } from './ashtakavargaInsightsShared'
import type { AshtakavargaInsightsState } from './useAshtakavargaInsights'
import type { AshtakavargaInsightsView } from './ashtakavargaInsightsView'

/** Headline card: totals, dominant khanda and peaks. */
export function AshtakavargaInsightsHeader({ s, r, insights }: { s: AshtakavargaInsightsState; r: AshtakavargaInsightsView; insights: NonNullable<AshtakavargaInsightsState['insights']> }) {
  const { t } = s
  const { dominantKhanda, peakStage, peakDir, activeYogaCount } = r
  return (
    <>
      <div
        className="card"
        style={{
          padding: '1rem 1.05rem',
          background:
            'linear-gradient(135deg, color-mix(in srgb, var(--gold) 10%, var(--surface-1)), var(--surface-1) 55%)',
          border: '1px solid var(--border-soft)',
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            gap: '0.75rem',
            flexWrap: 'wrap',
            alignItems: 'flex-start',
            marginBottom: '0.85rem',
          }}
        >
          <div>
            <div
              style={{
                fontSize: 'var(--text-3xs)',
                fontWeight: 600,
                letterSpacing: 0,
                textTransform: 'none',
                color: 'var(--text-gold)',
                marginBottom: '0.25rem',
              }}
            >
              {t('insights.kicker')}
            </div>
            <div style={{ fontSize: 'var(--text-base)', fontWeight: 600, color: 'var(--text-primary)' }}>
              SAV {insights.savTotal}
              <span style={{ fontSize: 'var(--text-xs)', fontWeight: 600, color: 'var(--text-muted)', marginLeft: 8 }}>
                {t('insights.houseOrdered')}
              </span>
            </div>
          </div>
          <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
            {insights.khandas.bandhuBusiness ? (
              <Badge tone="good" icon={<Briefcase size={12} />} text={t('insights.business')} />
            ) : null}
            {insights.khandas.ghatakCaution ? (
              <Badge tone="warn" icon={<AlertTriangle size={12} />} text={t('insights.ghatak')} />
            ) : null}
            {insights.yogas.strongLagna ? (
              <Badge tone="good" icon={<CheckCircle2 size={12} />} text={t('insights.strongLagna')} />
            ) : null}
          </div>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))',
            gap: '0.55rem',
          }}
        >
          <StatTile
            label={t('insights.dominantKhanda')}
            value={dominantKhanda?.name.replace(' Khanda', '') ?? '—'}
            detail={t('insights.score', { n: dominantKhanda?.total ?? '—' })}
            accent="var(--text-gold)"
            active
          />
          <StatTile
            label={t('insights.peakStage')}
            value={peakStage?.name.split(' ')[0] ?? '—'}
            detail={t('insights.bindus', { n: peakStage?.total ?? '—' })}
            accent="var(--teal)"
          />
          <StatTile
            label={t('insights.bestDirection')}
            value={peakDir?.name.split(' ')[0] ?? '—'}
            detail={t('insights.bindus', { n: peakDir?.total ?? '—' })}
            accent="var(--blue, #60a5fa)"
          />
          <StatTile
            label={t('insights.activeYogas')}
            value={activeYogaCount}
            detail={
              insights.promotion
                ? t('insights.promo', { name: insights.promotion.targetNakshatraName })
                : t('insights.timingBelow')
            }
          />
        </div>
      </div>
    </>
  )
}
