'use client'
// ─────────────────────────────────────────────────────────────
//  My Home — the user marks where each room is; we grade it
//  against Vastu rules and the chart's zone strength.
// ─────────────────────────────────────────────────────────────
import { useTranslations } from 'next-intl'
import {
  HOME_ZONES, ROOM_IDS, ROOM_RULES,
  type HomeRooms, type HomeZone, type RoomFinding, type RoomId,
} from '@/lib/engine/astroVastu'
import { cn } from '@/lib/ui/cn'
import css from './HomeMapper.module.css'

const ROOM_ICON: Record<RoomId, string> = {
  pooja: '', kitchen: '', master: '', living: '', study: '', children: '',
  dining: '', toilet: '', storage: '', staircase: '', water: '',
}

const FIT_CLASS = { best: css.fitGood, good: css.fitGood, neutral: css.fitNeutral, avoid: css.fitAvoid } as const
const PRIORITY_CLASS = { high: css.pHigh, medium: css.pMid, low: css.pMid, none: css.pNone } as const

interface Props {
  rooms: HomeRooms
  findings: RoomFinding[]
  onToggle: (room: RoomId, zone: HomeZone) => void
  onClear: () => void
  dirName: (code: string) => string
}

export function HomeMapper({ rooms, findings, onToggle, onClear, dirName }: Props) {
  const t = useTranslations('vastu.home')
  const roomName = (id: RoomId) => t(`rooms.${id}`)
  const placed = findings.length
  const fitting = findings.filter(f => f.fit === 'best' || f.fit === 'good').length
  const issues = findings.filter(f => f.priority !== 'none')

  return (
    <div className={cn('card', css.card)}>
      <div className={css.head}>
        <div>
          <h3 className={css.title}>{t('title')}</h3>
          <p className={css.subtitle}>{t('subtitle')}</p>
        </div>
        {placed > 0 && (
          <div className={css.summaryRow}>
            <div className={cn(css.summary, fitting === placed && css.summaryAll)}>
              {t('summary', { fitting, placed })}
            </div>
            <button type="button" onClick={onClear} className={css.clear}>
              {t('clear')}
            </button>
          </div>
        )}
      </div>

      {/* Room × zone picker */}
      <div className={css.rooms}>
        {ROOM_IDS.map(room => (
          <div key={room} role="group" aria-label={roomName(room)} className={css.room}>
            <div className={css.roomName}>
              <span aria-hidden className={css.icon}>{ROOM_ICON[room]}</span>{roomName(room)}
            </div>
            <div className={css.zones}>
              {HOME_ZONES.map(zone => {
                const on = rooms[room]?.includes(zone) ?? false
                const isBest = ROOM_RULES[room].best.includes(zone)
                return (
                  <button
                    key={zone}
                    type="button"
                    aria-pressed={on}
                    title={isBest ? t('bestHint') : undefined}
                    onClick={() => onToggle(room, zone)}
                    className={cn(css.zone, isBest && css.zoneBest, on && css.zoneOn)}
                  >
                    {dirName(zone)}
                  </button>
                )
              })}
            </div>
          </div>
        ))}
      </div>
      <p className={css.legend}>{t('legend')}</p>

      {/* Findings */}
      {placed === 0 ? (
        <p className={css.empty}>{t('empty')}</p>
      ) : (
        <div className={css.findings}>
          <h4 className={css.findingsTitle}>{issues.length ? t('findingsTitle', { count: issues.length }) : t('allGood')}</h4>
          <div className={css.list}>
            {findings.map(f => {
              const args = {
                room: roomName(f.room),
                zone: dirName(f.zone),
                best: ROOM_RULES[f.room].best.map(dirName).join(', '),
                score: f.zoneScore ?? 0,
              }
              const body =
                f.priority === 'high'   ? t('advice.high', args) :
                f.priority === 'medium' ? t('advice.medium', args) :
                f.priority === 'low'    ? t('advice.low', args) :
                f.fit === 'neutral'     ? t('advice.neutral', args) : t('advice.fine', args)
              return (
                <div key={`${f.room}-${f.zone}`} className={cn(css.finding, PRIORITY_CLASS[f.priority])}>
                  <span aria-hidden className={css.findingIcon}>{ROOM_ICON[f.room]}</span>
                  <div className={css.findingMain}>
                    <div className={css.findingHead}>
                      <span>{t('placedIn', { room: args.room, zone: args.zone })}</span>
                      <span className={cn(css.fit, FIT_CLASS[f.fit])}>{t(`fit.${f.fit}`)}</span>
                    </div>
                    <div className={css.body}>{body}</div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
