'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/muhurta/m1/M1DayMap.tsx
//  The Vedic day as 15 + 15 nakshatra-ruled muhurtas and 12 + 12
//  horas, with the chapter's "can't wait" rule: pick the needed
//  nakshatra or weekday and the matching spans light up.
// ─────────────────────────────────────────────────────────────

import { useState } from 'react'
import type { M1Slot } from '@/lib/engine/muhurtaM1/analyze'
import { ABHIJIT, VAAR_LORDS } from '@/lib/engine/muhurtaM1/tables'
import type { MuhurtaM1Result } from './queries'
import { M1DayDial } from './M1Visuals'
import { useM1Text } from './useM1Text'
import { cn } from '@/lib/ui/cn'
import css from './M1.module.css'

const NAK_OPTIONS = [...Array.from({ length: 27 }, (_, i) => i), ABHIJIT]

export function M1DayMap({ data, tz }: { data: MuhurtaM1Result; tz: string }) {
  const x = useM1Text()
  const [needNak, setNeedNak] = useState<number | null>(null)
  const [needDay, setNeedDay] = useState<number | null>(null)
  const needLord = needDay == null ? null : VAAR_LORDS[needDay]

  const nakMatches = needNak == null ? [] : data.muhurtas.filter(s => s.lord === needNak)
  const horaMatches = needLord == null ? [] : data.horas.filter(s => s.lord === needLord)
  const spanText = (s: M1Slot) => `${x.time(s.start, tz)}–${x.time(s.end, tz)}`

  return (
    <section className={css.block} aria-labelledby="m1-daymap">
      <header className={css.dayMapHead}>
        <div>
          <h2 id="m1-daymap" className={css.blockTitle}>{x.t('dayMap.title')}</h2>
          <p className={css.hint}>{x.t('dayMap.subtitle')}</p>
        </div>
        <M1DayDial data={data} tz={tz} />
      </header>

      <div className={css.cantWait}>
        <div className={css.cantWaitHead}>{x.t('dayMap.cantWait')}</div>
        <p className={css.hint}>{x.t('dayMap.cantWaitHint')}</p>
        <div className={css.cantWaitRow}>
          <label className={css.field}>
            <span className={css.label}>{x.t('dayMap.needNakshatra')}</span>
            <select className="input" value={needNak ?? ''} onChange={e => setNeedNak(e.target.value === '' ? null : Number(e.target.value))}>
              <option value="">{x.t('dayMap.pick')}</option>
              {NAK_OPTIONS.map(i => <option key={i} value={i}>{x.nakshatra(i)}</option>)}
            </select>
            {needNak != null && (
              <span className={css.match}>
                {nakMatches.length ? x.t('dayMap.matches', { list: nakMatches.map(spanText).join(', ') }) : x.t('dayMap.noMatch')}
              </span>
            )}
          </label>
          <label className={css.field}>
            <span className={css.label}>{x.t('dayMap.needWeekday')}</span>
            <select className="input" value={needDay ?? ''} onChange={e => setNeedDay(e.target.value === '' ? null : Number(e.target.value))}>
              <option value="">{x.t('dayMap.pick')}</option>
              {x.lists.weekday.map((w, i) => <option key={w} value={i}>{w}</option>)}
            </select>
            {needDay != null && (
              <span className={css.match}>
                {horaMatches.length ? x.t('dayMap.matches', { list: horaMatches.map(spanText).join(', ') }) : x.t('dayMap.noMatch')}
              </span>
            )}
          </label>
        </div>
        <p className={css.hint}>{x.t('dayMap.journeyNote')}</p>
      </div>

      <SlotStrip
        title={x.t('dayMap.muhurtas')}
        slots={data.muhurtas}
        label={s => x.nakshatra(s.lord as number)}
        highlight={s => s.lord === needNak}
        tz={tz}
      />
      <SlotStrip
        title={x.t('dayMap.horas')}
        slots={data.horas}
        label={s => x.graha(String(s.lord))}
        highlight={s => s.lord === needLord}
        tz={tz}
      />
    </section>
  )
}

function SlotStrip({ title, slots, label, highlight, tz }: {
  title: string
  slots: M1Slot[]
  label: (s: M1Slot) => string
  highlight: (s: M1Slot) => boolean
  tz: string
}) {
  const x = useM1Text()
  return (
    <div className={css.strip}>
      <h3 className={css.stripTitle}>{title}</h3>
      {(['day', 'night'] as const).map(period => (
        <div key={period} className={css.stripRow}>
          <div className={css.stripPeriod}>{x.t(`dayMap.${period}`)}</div>
          <ol className={css.slots}>
            {slots.filter(s => s.period === period).map(s => (
              <li
                key={`${period}-${s.number}`}
                className={cn(css.slot, s.current && css.slotNow, highlight(s) && css.slotMatch)}
                aria-current={s.current ? 'time' : undefined}
              >
                <span className={css.slotNo}>{s.number}</span>
                <span className={css.slotName}>{label(s)}</span>
                <span className={css.slotTime}>{x.time(s.start, tz)}</span>
                {s.current && <span className={css.slotNowTag}>{x.t('dayMap.now')}</span>}
              </li>
            ))}
          </ol>
        </div>
      ))}
    </div>
  )
}
