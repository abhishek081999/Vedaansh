'use client'
// Part of the Ashtakavarga insights panel. Reads what it needs from useAshtakavargaInsights().
import { Home } from 'lucide-react'
import { negativeHouseNotes } from '@/lib/engine/ashtakavargaInsights'
import { Heatmap } from '@/components/ui/viz'
import { bandColor, bandTint, SectionHead, HouseHeatStrip, BAV_ORDER } from './ashtakavargaInsightsShared'
import type { AshtakavargaInsightsState } from './useAshtakavargaInsights'
import type { AshtakavargaInsightsView } from './ashtakavargaInsightsView'

/** Houses sub-tab. */
export function AshtakavargaHousesTab({ s, insights }: { s: AshtakavargaInsightsState; r: AshtakavargaInsightsView; insights: NonNullable<AshtakavargaInsightsState['insights']> }) {
  const { ashtakavarga, ascRashi, t, lang, hi, subTab, focusHouse } = s
  return (
    <>
      {subTab === 'houses' ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          <div className="card" style={{ padding: '1rem' }}>
            <SectionHead
              title={t('insights.heatmapTitle')}
              subtitle={t('insights.heatmapSub')}
              icon={<Home size={16} />}
            />
            <HouseHeatStrip ratings={insights.houseRatings} />
          </div>
          <div className="card" style={{ padding: '1rem' }}>
            <SectionHead
              title={t('insights.planetHouseTitle')}
              subtitle={t('insights.planetHouseSub')}
              icon={<Home size={16} />}
            />
            <Heatmap
              rows={BAV_ORDER.filter((id) => ashtakavarga.bav[id]).map((id) => id)}
              cols={Array.from({ length: 12 }, (_, i) => (hi ? String(i + 1) : `H${i + 1}`))}
              values={BAV_ORDER.filter((id) => ashtakavarga.bav[id]).map((id) =>
                Array.from({ length: 12 }, (_, h) => ashtakavarga.bav[id].bindus[(ascRashi - 1 + h) % 12] ?? null),
              )}
              min={0}
              max={8}
              mid={4}
              highlightCols={[focusHouse - 1]}
              cellTitle={(r, c, v) => t('insights.cellTitle', {
                planet: BAV_ORDER.filter((id) => ashtakavarga.bav[id])[r],
                house: c + 1,
                value: v ?? '—',
              })}
              ariaLabel={t('insights.heatmapAria')}
            />
          </div>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
              gap: '0.55rem',
            }}
          >
            {insights.houseRatings.map((h) => (
              <div
                key={h.house}
                style={{
                  padding: '0.75rem 0.8rem',
                  borderRadius: 'var(--r-md)',
                  border: '1px solid var(--border-soft)',
                  background: bandTint(h.band),
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                  <span style={{ fontSize: 'var(--text-xs)', fontWeight: 600 }}>{t('insights.house', { n: h.house })}</span>
                  <span
                    style={{
                      fontSize: 'var(--text-base)',
                      fontWeight: 600,
                      color: bandColor(h.band),
                      fontVariantNumeric: 'tabular-nums',
                    }}
                  >
                    {h.bindus}
                  </span>
                </div>
                <div
                  style={{
                    display: 'inline-block',
                    fontSize: 'var(--text-3xs)',
                    fontWeight: 600,
                    letterSpacing: 0,
                    textTransform: 'none',
                    color: bandColor(h.band),
                    marginBottom: 6,
                  }}
                >
                  {h.band}
                </div>
                <div style={{ fontSize: 'var(--text-2xs)', color: 'var(--text-secondary)', lineHeight: 1.4 }}>{h.label}</div>
                {[6, 8, 12].includes(h.house) ? (
                  <div style={{ marginTop: 8, fontSize: 'var(--text-3xs)', color: 'var(--text-muted)', lineHeight: 1.4 }}>
                    {negativeHouseNotes(h.house, h.bindus, lang)[0]}
                  </div>
                ) : null}
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </>
  )
}
