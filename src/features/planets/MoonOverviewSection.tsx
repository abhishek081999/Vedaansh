'use client'
// Section of the Moon panel. Reads what it needs from useMoonKalasManas().
import { Lock } from 'lucide-react'
import { MoonPhase, SegmentRing } from '@/components/ui/viz'
import { PlanGate } from '@/components/ui/patterns/PlanGate'
import { PossessionStrip, PossessedList, Card, Label } from './moonKalasShared'
import type { MoonKalasManasState } from './useMoonKalasManas'
import type { MoonKalasView } from './moonKalasView'

/** Overview sub-tab (Free). */
export function MoonOverviewSection({ s, r, data }: { s: MoonKalasManasState; r: MoonKalasView; data: NonNullable<MoonKalasManasState['data']> }) {
  const { sub, t, showFull } = s
  const { baliColor, activeInsights, possessionTitle, pakshaWord, hasKalas } = r
  return (
    <>
      {sub === 'overview' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
          <Card>
            <Label>{t('pakshaBali')}</Label>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, alignItems: 'baseline', flexWrap: 'wrap' }}>
              <div style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-base)', fontWeight: 600, color: baliColor }}>
                {data.pakshaBali.label}
              </div>
              <span style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', fontWeight: 600 }}>
                {data.pakshaBali.strengthPct}%
              </span>
            </div>
            <div style={{
              marginTop: '0.45rem',
              height: 6,
              borderRadius: 99,
              background: 'var(--surface-3)',
              overflow: 'hidden',
            }}>
              <div style={{
                width: `${data.pakshaBali.strengthPct}%`,
                height: '100%',
                background: baliColor,
                borderRadius: 99,
              }} />
            </div>
            <p style={{ margin: '0.5rem 0 0', fontSize: 'var(--text-xs)', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
              {data.pakshaBali.detail}
            </p>
            <p style={{ margin: '0.4rem 0 0', fontSize: 'var(--text-3xs)', color: 'var(--text-muted)' }}>
              {t('housesFromSun', { n: data.housesFromSun, deg: data.elongationDeg.toFixed(1) })}
            </p>
          </Card>

          <Card>
            <Label>{t('kalasAtBirth')}</Label>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-lg)', fontWeight: 600, color: 'var(--text-gold)' }}>
              {possessionTitle}
            </div>
            <p style={{ margin: '0.4rem 0 0', fontSize: 'var(--text-xs)', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
              {data.possessionSummary}
            </p>
            <PossessionStrip
              count={data.possessedCount}
              leading={hasKalas ? data.activeChandraKala.number : 0}
              mode={data.possessionMode}
            />
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', gap: '1rem', marginTop: '0.75rem' }}>
              <div style={{ width: 200 }}>
                <SegmentRing
                  segments={Array.from({ length: 16 }, (_, i) => ({
                    label: String(i + 1),
                    value: i < data.possessedCount ? 1 : 0,
                    max: 1,
                    color: 'var(--gold)',
                    active: hasKalas && i + 1 === data.activeChandraKala.number,
                    title: i < data.possessedCount ? t('kalaPossessed', { n: i + 1 }) : t('kalaTitle', { n: i + 1 }),
                  }))}
                  thickness={16}
                  size={170}
                  centerValue={data.possessedCount}
                  centerLabel={t('of16')}
                  ariaLabel={hasKalas ? t('possessedAria', { n: data.possessedCount }) : t('noneAria')}
                />
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
                <MoonPhase tithi={Math.floor((((data.elongationDeg % 360) + 360) % 360) / 12) + 1} size={72} />
                <span style={{ fontSize: 'var(--text-2xs)', color: 'var(--text-secondary)', fontWeight: 600 }}>{data.tithiName}</span>
                <span style={{ fontSize: 'var(--text-3xs)', color: 'var(--text-muted)' }}>{t('pakshaDeg', { paksha: pakshaWord, deg: data.elongationDeg.toFixed(0) })}</span>
              </div>
            </div>
            {hasKalas ? (
              <div style={{
                marginTop: '0.75rem',
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
                gap: '0.65rem',
              }}>
                <PossessedList
                  title={t('chandraKalas')}
                  items={data.possessedChandraKalas}
                  leadingNumber={data.activeChandraKala.number}
                  total={16}
                />
                <PossessedList
                  title={t('tripuraKalas')}
                  items={data.possessedTripuraKalas}
                  leadingNumber={data.activeTripuraKala.number}
                  total={16}
                />
              </div>
            ) : (
              <p style={{ margin: '0.75rem 0 0', fontSize: 'var(--text-xs)', color: 'var(--text-muted)', lineHeight: 1.5 }}>
                {t('krishnaNone')}
              </p>
            )}
            {!showFull && (
              <div style={{ marginTop: '0.55rem', fontSize: 'var(--text-3xs)', color: 'var(--text-muted)', display: 'flex', gap: 4, alignItems: 'center' }}>
                <Lock size={12} aria-hidden /> {t('openKalasGold')}
              </div>
            )}
          </Card>

          <Card>
            <Label>{t('primaryManas')}</Label>
            <div style={{ fontWeight: 600, fontSize: 'var(--text-base)', color: 'var(--text-primary)' }}>
              {data.primaryManas.name}
            </div>
            <p style={{ margin: '0.35rem 0 0', fontSize: 'var(--text-xs)', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
              {data.primaryManas.meaning}
            </p>
            {data.manasScores[0]?.reasons.length > 0 && (
              <div style={{ marginTop: '0.5rem', fontSize: 'var(--text-2xs)', color: 'var(--text-muted)' }}>
                {t('why', { reasons: data.manasScores[0].reasons.join(' · ') })}
              </div>
            )}
          </Card>

          {activeInsights.length > 0 && (
            <Card>
              <Label>{t('activeNotes')}</Label>
              <ul style={{ margin: 0, paddingLeft: '1.1rem', fontSize: 'var(--text-xs)', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                {activeInsights.slice(0, showFull ? 4 : 2).map(i => (
                  <li key={i.id}><strong style={{ color: 'var(--text-primary)' }}>{i.title}</strong> — {i.detail}</li>
                ))}
              </ul>
            </Card>
          )}

          <Card>
            <Label>{t('mindSig')}</Label>
            <ul style={{ margin: 0, paddingLeft: '1.1rem', fontSize: 'var(--text-xs)', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
              {data.psychology.positive.slice(0, showFull ? 99 : 4).map(p => <li key={p}>{p}</li>)}
            </ul>
            <p style={{ margin: '0.55rem 0 0', fontSize: 'var(--text-2xs)', color: 'var(--text-muted)', fontStyle: 'normal' }}>
              {data.psychology.waterNote}
            </p>
          </Card>

          {!showFull && (
            <PlanGate userPlan="free" required="gold" featureName={t('gateFeature')}>
              <div style={{ minHeight: 120, padding: '1rem', background: 'var(--surface-2)', borderRadius: 'var(--r-md)' }}>
                <div style={{ fontWeight: 600, marginBottom: 6 }}>{t('lockedFree')}</div>
                <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>
                  {t('lockedList')}
                </div>
              </div>
            </PlanGate>
          )}
        </div>
      )}
    </>
  )
}
