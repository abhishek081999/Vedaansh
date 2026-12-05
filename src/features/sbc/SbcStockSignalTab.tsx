'use client'
// Tab of the SBC stock panel. Reads what it needs from useSbcStock().
import { cn } from '@/lib/ui/cn'
import { SignalDots } from './sbcStockSignal'
import type { SbcStockState } from './useSbcStock'
import css from './SbcStockSignalTab.module.css'

const ACTION_LVL: Record<string, string> = {
  'STRONG BUY': css.lvlStrongBuy,
  BUY: css.lvlBuy,
  NEUTRAL: css.lvlNeutral,
  SELL: css.lvlSell,
  'STRONG SELL': css.lvlStrongSell,
}

/** Signal tab: today's market signal and its reasons. */
export function SbcStockSignalTab({ s }: { s: SbcStockState }) {
  const { tithi, u, lines, activeTab, signal, todayPlan, moonNak } = s
  return (
    <>
      {activeTab === 'signal' && (
          <div className={css.root}>

            {/* Main signal card */}
            <div
              className={css.signalCard}
              style={{ background: `${signal.color}0a`, border: `2px solid ${signal.color}35` }}
            >
              <div className={css.signalHead}>
                <div className={css.signalEmoji}>
                  {signal.level.includes('BUY') ? '' : signal.level === 'NEUTRAL' ? '' : ''}
                </div>
                <div className={css.signalLevel} style={{ color: signal.color }}>
                  {signal.level}
                </div>
                <SignalDots level={signal.level} color={signal.color} />
                <div className={css.scoreLine}>
                  Score: <strong className={css.scoreVal} style={{ color: signal.color }}>{signal.score > 0 ? '+' : ''}{signal.score}</strong> / 10
                </div>
              </div>

              {/* Score bar */}
              <div className={css.scoreTrack}>
                <div className={css.scoreMid} />
                <div
                  className={css.scoreFill}
                  style={{
                    left:  signal.score >= 0 ? '50%' : `${50 + (signal.score / 10) * 50}%`,
                    width: `${Math.abs(signal.score) / 10 * 50}%`,
                    background: `linear-gradient(90deg, ${signal.color}, ${signal.color}88)`,
                    borderRadius: signal.score >= 0 ? '0 10px 10px 0' : '10px 0 0 10px',
                  }}
                />
              </div>
              <div className={css.scoreScale}>
                <span>{u('bearScale')}</span><span>{u('neutralScale')}</span><span>{u('bullScale')}</span>
              </div>

              {/* Action guide */}
              <div className={css.actionBox}>
                <div className={css.actionHead}>
                  {u('recommended')}
                </div>
                {signal.level === 'STRONG BUY' && (
                  <div className={cn(css.actionBody, ACTION_LVL['STRONG BUY'])}>
                    {lines('sb').map((l, i) => <span key={i}>{l.replace('{focus}', todayPlan.tendency).replace('{stocks}', todayPlan.stocks)}<br/></span>)}
                  </div>
                )}
                {signal.level === 'BUY' && (
                  <div className={cn(css.actionBody, ACTION_LVL.BUY)}>
                    {lines('b').map((l, i) => <span key={i}>{l.replace('{focus}', todayPlan.tendency).replace('{stocks}', todayPlan.stocks)}<br/></span>)}
                  </div>
                )}
                {signal.level === 'NEUTRAL' && (
                  <div className={cn(css.actionBody, ACTION_LVL.NEUTRAL)}>
                    {lines('n').map((l, i) => <span key={i}>{l}<br/></span>)}
                  </div>
                )}
                {signal.level === 'SELL' && (
                  <div className={cn(css.actionBody, ACTION_LVL.SELL)}>
                    {lines('s').map((l, i) => <span key={i}>{l}<br/></span>)}
                  </div>
                )}
                {signal.level === 'STRONG SELL' && (
                  <div className={cn(css.actionBody, ACTION_LVL['STRONG SELL'])}>
                    {lines('ss').map((l, i) => <span key={i}>{l}<br/></span>)}
                  </div>
                )}
              </div>
            </div>

            {/* Signal breakdown */}
            <div className={css.breakdown}>
              <div className={css.breakdownTitle}>{u('breakdown')}</div>
              {signal.reasons.map((r, i) => (
                <div key={i} className={cn(css.reason, r.bull ? css.bull : css.bear)}>
                  <span className={css.reasonArrow}>{r.bull ? '↑' : '↓'}</span>
                  <span className={cn(css.reasonText, r.bull ? css.bull : css.bear)}>{r.text}</span>
                </div>
              ))}

              {/* Today snapshot */}
              <div className={css.snapshot}>
                <div className={css.snapshotTitle}>{u('snapshot')}</div>
                <div className={css.chipRow}>
                  <div
                    className={cn(css.chip, css.planet)}
                    style={{ background: `${todayPlan.color}15`, border: `1px solid ${todayPlan.color}35`, color: todayPlan.color }}
                  >
                    {todayPlan.icon} {u('planetDay', { day: todayPlan.day, planet: todayPlan.planet })}
                  </div>
                  {tithi && (
                    <div className={cn(css.chip, css.tithi)}>
                      {tithi.paksha === 'shukla' ? '☽' : ''} {tithi.name}
                    </div>
                  )}
                  {moonNak && (
                    <div
                      className={cn(css.chip, css.nak)}
                      style={{ background: `${moonNak.color}12`, border: `1px solid ${moonNak.color}30`, color: moonNak.color }}
                    >
                      {moonNak.nak}
                    </div>
                  )}
                </div>
                {moonNak && (
                  <div className={css.nakAction} style={{ color: moonNak.color }}>
                    → {moonNak.action} · <span className={css.nakStocks}>{moonNak.stocks}</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
    </>
  )
}
