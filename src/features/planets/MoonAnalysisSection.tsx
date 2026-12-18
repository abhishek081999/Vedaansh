'use client'
// Section of the Moon panel. Reads what it needs from useMoonKalasManas().
import { CheckCircle2 } from 'lucide-react'
import { Card, Label } from './moonKalasShared'
import type { MoonKalasManasState } from './useMoonKalasManas'
import type { MoonKalasView } from './moonKalasView'

/** Analysis sub-tab (Gold+). */
export function MoonAnalysisSection({ s, data }: { s: MoonKalasManasState; r: MoonKalasView; data: NonNullable<MoonKalasManasState['data']> }) {
  const { sub, t, showFull } = s
  return (
    <>
      {showFull && sub === 'analysis' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          <p style={{ margin: 0, fontSize: 'var(--text-xs)', color: 'var(--text-muted)', lineHeight: 1.45 }}>
            {t('analysisIntro')}
          </p>

          <Card>
            <Label>{t('neechaBhanga')}</Label>
            <p style={{
              margin: 0,
              fontSize: 'var(--text-xs)',
              color: data.neechaBhanga.cancelled ? 'var(--teal)' : data.neechaBhanga.isDebilitated ? 'var(--rose)' : 'var(--text-secondary)',
              lineHeight: 1.5,
              fontWeight: data.neechaBhanga.isDebilitated ? 600 : 400,
            }}>
              {data.neechaBhanga.detail}
            </p>
            {data.neechaBhanga.factors.length > 0 && (
              <ul style={{ margin: '0.45rem 0 0', paddingLeft: '1.1rem', fontSize: 'var(--text-2xs)', color: 'var(--text-muted)', lineHeight: 1.45 }}>
                {data.neechaBhanga.factors.map(f => <li key={f}>{f}</li>)}
              </ul>
            )}
          </Card>

          {data.analysisFramework.map(step => (
            <div
              key={step.id}
              style={{
                padding: '0.7rem 0.8rem',
                borderRadius: 'var(--r-md)',
                border: '1px solid var(--border-soft)',
                background: 'var(--surface-2)',
                display: 'flex',
                gap: '0.65rem',
                alignItems: 'flex-start',
              }}
            >
              <div style={{
                minWidth: 28,
                height: 28,
                borderRadius: '50%',
                background: step.ok ? 'rgba(78,205,196,0.15)' : 'rgba(224,123,142,0.12)',
                color: step.ok ? 'var(--teal)' : 'var(--rose)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 'var(--text-2xs)',
                fontWeight: 600,
                flexShrink: 0,
              }}>
                {step.ok ? <CheckCircle2 size={14} aria-hidden /> : step.step}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 600, fontSize: 'var(--text-sm)', color: 'var(--text-primary)' }}>
                  {step.step}. {step.label}
                </div>
                <div style={{ marginTop: 2, fontSize: 'var(--text-xs)', color: 'var(--text-gold)', fontWeight: 600 }}>
                  {step.status}
                </div>
                <div style={{ marginTop: 4, fontSize: 'var(--text-2xs)', color: 'var(--text-muted)', lineHeight: 1.4 }}>
                  {step.note}
                </div>
              </div>
            </div>
          ))}

          <Label>{t('insightsLabel')}</Label>
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
            gap: '0.55rem',
          }}>
            {data.chartInsights.map(insight => (
              <div
                key={insight.id}
                style={{
                  padding: '0.7rem 0.75rem',
                  borderRadius: 'var(--r-md)',
                  border: `1px solid ${insight.active ? 'color-mix(in srgb, var(--gold) 40%, var(--border))' : 'var(--border-soft)'}`,
                  background: insight.active ? 'var(--gold-faint)' : 'var(--surface-2)',
                  opacity: insight.active ? 1 : 0.55,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 6 }}>
                  <span style={{ fontWeight: 600, fontSize: 'var(--text-xs)' }}>{insight.title}</span>
                  <span style={{
                    fontSize: 'var(--text-3xs)',
                    fontWeight: 600,
                    textTransform: 'none',
                    color: insight.active ? 'var(--text-gold)' : 'var(--text-muted)',
                  }}>
                    {insight.active ? t('activeWord') : '—'}
                  </span>
                </div>
                <p style={{ margin: '0.4rem 0 0', fontSize: 'var(--text-2xs)', color: 'var(--text-secondary)', lineHeight: 1.45 }}>
                  {insight.detail}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </>
  )
}
