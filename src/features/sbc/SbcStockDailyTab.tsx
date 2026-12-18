'use client'
// Tab of the SBC stock panel. Reads what it needs from useSbcStock().
import { SIGNAL_LEVEL_HI } from '@/features/sbc/sbc/stockHi'
import { WEEKDAY_PLAN } from './sbcStockData'
import type { SbcStockState } from './useSbcStock'

/** Daily tab: weekday plan and Jupiter sign. */
export function SbcStockDailyTab({ s }: { s: SbcStockState }) {
  const { pulse, tithi, u, hi, WEEKDAY_PLAN, gname, activeTab, signal, dow, todayPlan, moonNak } = s
  return (
    <>
      {activeTab === 'daily' && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 320px), 1fr))', gap: '1.5rem' }}>

            {/* Step-by-step morning ritual */}
            <div>
              <div style={{ fontWeight: 600, fontSize: 'var(--text-ui)', color: 'var(--text-primary)', marginBottom: '0.875rem' }}>{u('ritual')}</div>
              {[
                { time: '8:00 AM', step: u('st1'), detail: u('st1d', { day: todayPlan.day, planet: todayPlan.planet, tendency: todayPlan.tendency }) },
                { time: '8:15 AM', step: u('st2'), detail: moonNak ? u('st2d', { nak: moonNak.nak, lord: gname(moonNak.lord), effect: moonNak.effect }) : u('st2none') },
                { time: '8:30 AM', step: u('st3'), detail: tithi ? `${tithi.name} · ${tithi.paksha === 'shukla' ? u('shuklaBull') : u('krishnaBear')}` : u('tithiLoading') },
                { time: '8:45 AM', step: u('st4'), detail: pulse ? u('st4d', { score: `${pulse.score > 0 ? '+' : ''}${pulse.score}`, trend: hi ? ({ expansion: 'विस्तार', contraction: 'संकुचन' } as Record<string, string>)[pulse.trend] ?? pulse.trend : pulse.trend }) : u('st4none') },
                { time: '9:00 AM', step: u('st5'), detail: `${hi ? SIGNAL_LEVEL_HI[signal.level] ?? signal.level : signal.level} — ${signal.score >= 3 ? (signal.score >= 6 ? u('full') : u('partial')) : signal.score < 0 ? u('reduce') : u('small')}` },
              ].map((step, i) => (
                <div key={i} style={{ display: 'flex', gap: '0.75rem', marginBottom: '0.75rem', alignItems: 'flex-start' }}>
                  <div style={{ width: 70, flexShrink: 0 }}>
                    <div style={{ fontSize: 'var(--text-3xs)', fontWeight: 600, color: 'var(--text-gold)', whiteSpace: 'nowrap' }}>{u('step', { n: i + 1 })}</div>
                    <div style={{ fontSize: 'var(--text-3xs)', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>{step.time}</div>
                  </div>
                  <div style={{ flex: 1, padding: '0.55rem 0.75rem', background: 'var(--surface-2)', borderRadius: 10 }}>
                    <div style={{ fontWeight: 600, fontSize: 'var(--text-xs)', color: 'var(--text-primary)', marginBottom: '0.2rem' }}>{step.step}</div>
                    <div style={{ fontSize: 'var(--text-2xs)', color: 'var(--text-secondary)', lineHeight: 1.4 }}>{step.detail}</div>
                  </div>
                </div>
              ))}
            </div>

            {/* Weekday trading table */}
            <div>
              <div style={{ fontWeight: 600, fontSize: 'var(--text-ui)', color: 'var(--text-primary)', marginBottom: '0.875rem' }}>{u('calendar')}</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                {WEEKDAY_PLAN.map((day, i) => {
                  const isToday = i === dow
                  return (
                    <div key={day.day} style={{
                      display: 'flex', alignItems: 'center', gap: '0.6rem',
                      padding: '0.55rem 0.75rem', borderRadius: 10,
                      background: isToday ? `${day.color}12` : 'var(--surface-2)',
                      border: `${isToday ? '2px' : '1px'} solid ${isToday ? day.color + '50' : 'var(--border-soft)'}`,
                    }}>
                      {day.icon && <span style={{ fontSize: 'var(--text-ui)', flexShrink: 0 }}>{day.icon}</span>}
                      <div style={{ width: 70, flexShrink: 0 }}>
                        <div style={{ fontSize: 'var(--text-xs)', fontWeight: isToday ? 800 : 600, color: isToday ? day.color : 'var(--text-primary)' }}>{day.day}</div>
                        <div style={{ fontSize: 'var(--text-3xs)', color: day.color }}>{day.planet}</div>
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontSize: 'var(--text-3xs)', color: 'var(--text-secondary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{day.tendency}</div>
                        <div style={{ fontSize: 'var(--text-3xs)', color: 'var(--text-muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{day.stocks}</div>
                      </div>
                      {isToday && <span style={{ fontSize: 'var(--text-3xs)', background: day.color, color: '#000', borderRadius: 4, padding: '1px 6px', fontWeight: 600, flexShrink: 0 }}>{u('today')}</span>}
                    </div>
                  )
                })}
              </div>
            </div>
          </div>
        )}
    </>
  )
}
