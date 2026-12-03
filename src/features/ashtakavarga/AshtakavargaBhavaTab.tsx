'use client'
// Part of the Ashtakavarga insights panel. Reads what it needs from useAshtakavargaInsights().
import { Home, Layers, Scale, Sparkles } from 'lucide-react'
import { FOCUS_PRESETS, bandColor, bandTint, SectionHead, Callout } from './ashtakavargaInsightsShared'
import type { AshtakavargaInsightsState } from './useAshtakavargaInsights'
import type { AshtakavargaInsightsView } from './ashtakavargaInsightsView'

/** Bhava-bhavam sub-tab for the focused house. */
export function AshtakavargaBhavaTab({ s }: { s: AshtakavargaInsightsState; r: AshtakavargaInsightsView; insights: NonNullable<AshtakavargaInsightsState['insights']> }) {
  const { t, subTab, focusHouse, setFocusHouse, bb } = s
  return (
    <>
      {subTab === 'bhava' ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          <div className="card" style={{ padding: '1rem' }}>
            <SectionHead
              title={t('insights.bhavaTitle')}
              subtitle={t('insights.bhavaSub')}
              icon={<Scale size={16} />}
            />

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', marginBottom: '0.55rem' }}>
              {FOCUS_PRESETS.map((p) => {
                const on = focusHouse === p.house
                return (
                  <button
                    key={p.house}
                    type="button"
                    onClick={() => setFocusHouse(p.house)}
                    style={{
                      border: `1px solid ${on ? 'var(--gold)' : 'var(--border)'}`,
                      background: on ? 'var(--gold-faint)' : 'var(--surface-2)',
                      color: on ? 'var(--text-gold)' : 'var(--text-secondary)',
                      borderRadius: 999,
                      padding: '0.35rem 0.7rem',
                      cursor: 'pointer',
                      fontWeight: 600,
                      fontSize: '0.7rem',
                      minHeight: 36,
                    }}
                  >
                    {t('insights.house', { n: p.house })} · {t(`insights.focus.${p.house}`)}
                  </button>
                )
              })}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, minmax(0, 1fr))', gap: 4, marginBottom: '0.75rem' }}>
              {Array.from({ length: 12 }, (_, i) => i + 1).map((h) => {
                const on = focusHouse === h
                return (
                  <button
                    key={h}
                    type="button"
                    onClick={() => setFocusHouse(h)}
                    style={{
                      border: `1px solid ${on ? 'var(--gold)' : 'var(--border-soft)'}`,
                      background: on ? 'var(--gold-faint)' : 'var(--surface-1)',
                      color: on ? 'var(--text-gold)' : 'var(--text-muted)',
                      borderRadius: 'var(--r-sm)',
                      padding: '0.4rem 0.2rem',
                      cursor: 'pointer',
                      fontWeight: 600,
                      fontSize: '0.72rem',
                      minHeight: 40,
                    }}
                  >
                    {h}
                  </button>
                )
              })}
            </div>

            <Callout tone="warn">{bb?.caution ?? t('insights.fallbackCaution')}</Callout>
          </div>

          {bb ? (
            <>
              {/* Body hero */}
              <div
                className="card"
                style={{
                  padding: '1.05rem 1.1rem',
                  background: 'linear-gradient(135deg, var(--gold-faint), var(--surface-1) 60%)',
                  border: '1px solid var(--gold)',
                }}
              >
                <div
                  style={{
                    fontSize: '0.62rem',
                    fontWeight: 600,
                    letterSpacing: 0,
                    textTransform: 'none',
                    color: 'var(--text-gold)',
                    marginBottom: '0.35rem',
                  }}
                >
                  {t('insights.bodyLine', { topic: bb.topicShort, house: bb.body.originalHouse })}
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'flex-end' }}>
                  <div>
                    <div style={{ fontSize: '1.15rem', fontWeight: 600, color: 'var(--text-primary)' }}>{bb.topic}</div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginTop: 4, lineHeight: 1.45, maxWidth: 520 }}>
                      {bb.body.label}
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: '2.2rem', fontWeight: 600, color: bandColor(bb.body.band), lineHeight: 1, fontVariantNumeric: 'tabular-nums' }}>
                      {bb.body.bindus}
                    </div>
                    <div style={{ fontSize: '0.66rem', fontWeight: 600, color: bandColor(bb.body.band), textTransform: 'none', letterSpacing: 0 }}>
                      {bb.body.band}
                    </div>
                  </div>
                </div>
                <p style={{ margin: '0.75rem 0 0', fontSize: '0.78rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                  {bb.body.reading}
                </p>
              </div>

              {/* Guided summary */}
              <div className="card" style={{ padding: '1rem' }}>
                <SectionHead title={t('insights.guidedTitle')} subtitle={t('insights.guidedSub')} icon={<Sparkles size={16} />} />
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
                  {bb.summary.map((line, i) => (
                    <div
                      key={i}
                      style={{
                        fontSize: '0.78rem',
                        color: 'var(--text-secondary)',
                        lineHeight: 1.5,
                        padding: '0.55rem 0.7rem',
                        borderRadius: 'var(--r-sm)',
                        background: 'var(--surface-2)',
                        borderLeft: '3px solid var(--gold)',
                      }}
                    >
                      {line}
                    </div>
                  ))}
                </div>
              </div>

              {/* Key life houses */}
              <div className="card" style={{ padding: '1rem' }}>
                <SectionHead
                  title={t('insights.keyTitle')}
                  subtitle={t('insights.keySub')}
                  icon={<Layers size={16} />}
                />
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
                    gap: '0.5rem',
                  }}
                >
                  {bb.keyHouses.map((row) => (
                    <div
                      key={row.relativeHouse}
                      style={{
                        padding: '0.75rem',
                        borderRadius: 'var(--r-md)',
                        border: `1px solid ${row.role === 'body' ? 'var(--gold)' : 'var(--border-soft)'}`,
                        background: row.role === 'body' ? 'var(--gold-faint)' : bandTint(row.band),
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 6, marginBottom: 4 }}>
                        <span style={{ fontSize: '0.68rem', fontWeight: 600, color: 'var(--text-muted)', letterSpacing: 0, textTransform: 'none' }}>
                          {row.roleLabel}
                        </span>
                        <span style={{ fontSize: '0.95rem', fontWeight: 600, color: bandColor(row.band), fontVariantNumeric: 'tabular-nums' }}>
                          {row.bindus}
                        </span>
                      </div>
                      <div style={{ fontSize: '0.72rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: 4 }}>
                        {t('insights.rel', { n: row.relativeHouse })}
                        <span style={{ color: 'var(--text-muted)', fontWeight: 600 }}> · {t('insights.natal', { n: row.originalHouse })}</span>
                      </div>
                      <div style={{ fontSize: '0.68rem', color: 'var(--text-secondary)', lineHeight: 1.4 }}>{row.label}</div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Full life map */}
              <div className="card" style={{ padding: '1rem' }}>
                <SectionHead
                  title={t('insights.lifeOf', { topic: bb.topicShort })}
                  subtitle={t('insights.allSub')}
                  icon={<Home size={16} />}
                />
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                    gap: '0.5rem',
                  }}
                >
                  {bb.houses.map((row) => {
                    const isBody = row.relativeHouse === 1
                    return (
                      <div
                        key={row.relativeHouse}
                        style={{
                          padding: '0.75rem 0.8rem',
                          borderRadius: 'var(--r-md)',
                          border: `1px solid ${isBody ? 'var(--gold)' : 'var(--border-soft)'}`,
                          background: isBody ? 'var(--gold-faint)' : 'var(--surface-1)',
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, marginBottom: 4 }}>
                          <span style={{ fontSize: '0.7rem', fontWeight: 600 }}>
                            {t('insights.rel', { n: row.relativeHouse })}
                            <span style={{ color: 'var(--text-muted)', fontWeight: 600 }}> · {t('insights.natal', { n: row.originalHouse })}</span>
                          </span>
                          <span style={{ fontSize: '0.9rem', fontWeight: 600, color: bandColor(row.band), fontVariantNumeric: 'tabular-nums' }}>
                            {row.bindus}
                          </span>
                        </div>
                        <div
                          style={{
                            fontSize: '0.58rem',
                            fontWeight: 600,
                            letterSpacing: 0,
                            textTransform: 'none',
                            color: isBody ? 'var(--text-gold)' : 'var(--text-muted)',
                            marginBottom: 4,
                          }}
                        >
                          {row.roleLabel}
                        </div>
                        <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)', lineHeight: 1.4, marginBottom: 6 }}>
                          {row.label}
                        </div>
                        <div style={{ fontSize: '0.66rem', color: 'var(--text-muted)', lineHeight: 1.4 }}>{row.reading}</div>
                      </div>
                    )
                  })}
                </div>
              </div>
            </>
          ) : null}
        </div>
      ) : null}
    </>
  )
}
