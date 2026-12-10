'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/muhurta/m1/M1Visuals.tsx
//  Graphics for Muhurta M1: verdict balance ring, moon phase,
//  and a 24h dial of the day's muhurtas / horas. Values come
//  from the engine result — presentational only.
// ─────────────────────────────────────────────────────────────

import { formatInTimeZone } from 'date-fns-tz'
import { CheckCircle2, AlertTriangle, XCircle, Info } from 'lucide-react'
import { ClockDial, MoonPhase, SegmentRing, type DialWindow } from '@/components/ui/viz'
import type { M1Status } from '@/lib/engine/muhurtaM1/analyze'
import type { MuhurtaM1Result } from './queries'
import { useM1Text } from './useM1Text'
import { cn } from '@/lib/ui/cn'
import css from './M1.module.css'

const TONE: Record<M1Status, string> = {
  good: 'var(--teal)',
  info: 'var(--text-muted)',
  caution: 'var(--amber)',
  avoid: 'var(--rose)',
}

function hourIn(ms: number, tz: string): number {
  const h = Number(formatInTimeZone(ms, tz, 'H'))
  const m = Number(formatInTimeZone(ms, tz, 'm'))
  return h + m / 60
}

/** Verdict hero: moon for the tithi + balance ring of check counts. */
export function M1VerdictVisual({
  data, verdict,
}: {
  data: MuhurtaM1Result
  verdict: M1Status
}) {
  const x = useM1Text()
  const good = data.checks.filter(c => c.status === 'good').length
  const caution = data.checks.filter(c => c.status === 'caution').length
  const avoid = data.checks.filter(c => c.status === 'avoid').length
  const info = data.checks.filter(c => c.status === 'info').length
  const total = Math.max(1, good + caution + avoid + info)
  const tithi = data.facts.tithi.number

  return (
    <div className={css.verdictVisual} aria-hidden>
      <div className={css.verdictMoon}>
        <MoonPhase tithi={tithi} size={72} label={x.tithi(tithi)} />
        <span className={css.verdictMoonLabel}>{x.tithi(tithi)}</span>
      </div>
      <div className={css.verdictRing}>
        <SegmentRing
          size={148}
          thickness={16}
          gapDeg={2}
          showLabels={false}
          ariaLabel={x.t('visuals.balanceAria')}
          centerValue={String(good)}
          centerLabel={x.t('visuals.inFavour')}
          segments={[
            { label: x.t('status.good'), value: good, max: total, color: TONE.good, active: verdict === 'good' },
            { label: x.t('status.caution'), value: caution, max: total, color: TONE.caution, active: verdict === 'caution' },
            { label: x.t('status.avoid'), value: avoid, max: total, color: TONE.avoid, active: verdict === 'avoid' },
            { label: x.t('status.info'), value: info, max: total, color: TONE.info, active: verdict === 'info' },
          ]}
        />
      </div>
      <ul className={css.verdictMeters}>
        {([
          { s: 'good' as const, n: good, Icon: CheckCircle2 },
          { s: 'caution' as const, n: caution, Icon: AlertTriangle },
          { s: 'avoid' as const, n: avoid, Icon: XCircle },
          { s: 'info' as const, n: info, Icon: Info },
        ]).map(({ s, n, Icon }) => (
          <li key={s} className={cn(css.verdictMeter, css[s])}>
            <Icon className={css.verdictMeterIcon} aria-hidden size={14} />
            <span className={css.verdictMeterLabel}>{x.t(`status.${s}`)}</span>
            <span className={css.verdictMeterTrack} aria-hidden>
              <span className={css.verdictMeterFill} style={{ width: `${(n / total) * 100}%` }} />
            </span>
            <span className={css.verdictMeterN}>{n}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

/** 24h dial: outer ring = muhurtas, inner = horas; day/night tint. */
export function M1DayDial({ data, tz }: { data: MuhurtaM1Result; tz: string }) {
  const x = useM1Text()
  const windows: DialWindow[] = [
    ...data.muhurtas.map(s => ({
      key: `m-${s.period}-${s.number}`,
      start: hourIn(s.start, tz),
      end: hourIn(s.end, tz),
      color: s.current ? 'var(--gold)' : s.period === 'day' ? 'rgba(212, 175, 55, 0.55)' : 'rgba(120, 140, 180, 0.45)',
      label: `${x.t('dayMap.muhurtas')} ${s.number}: ${x.nakshatra(s.lord as number)}`,
      ring: 0,
    })),
    ...data.horas.map(s => ({
      key: `h-${s.period}-${s.number}`,
      start: hourIn(s.start, tz),
      end: hourIn(s.end, tz),
      color: s.current ? 'var(--teal)' : 'rgba(78, 205, 196, 0.4)',
      label: `${x.t('dayMap.horas')} ${s.number}: ${x.graha(String(s.lord))}`,
      ring: 1,
    })),
  ]
  const sunrise = data.muhurtas.find(s => s.period === 'day' && s.number === 1)
  const sunset = data.muhurtas.find(s => s.period === 'day' && s.number === 15)
  const nowSlot = data.muhurtas.find(s => s.current) ?? data.horas.find(s => s.current)
  const now = nowSlot ? hourIn(nowSlot.start + (nowSlot.end - nowSlot.start) / 2, tz)
    : hourIn(data.at, tz)

  return (
    <div className={css.dayDial}>
      <ClockDial
        windows={windows}
        now={now}
        sunrise={sunrise ? hourIn(sunrise.start, tz) : undefined}
        sunset={sunset ? hourIn(sunset.end, tz) : undefined}
        size={220}
        centerTop={x.t('visuals.dayDial')}
        centerBottom={x.time(data.at, tz)}
      />
      <div className={css.dayDialLegend}>
        <span className={css.dayDialKey}><i className={css.dayDialSwatchGold} />{x.t('dayMap.muhurtas')}</span>
        <span className={css.dayDialKey}><i className={css.dayDialSwatchTeal} />{x.t('dayMap.horas')}</span>
      </div>
    </div>
  )
}
