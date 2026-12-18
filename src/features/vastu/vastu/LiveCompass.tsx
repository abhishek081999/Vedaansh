'use client'
// ─────────────────────────────────────────────────────────────
//  Live compass — point the phone at a wall and see which Vastu
//  zone it faces and how strong that zone is in your chart.
//  Uses DeviceOrientation; falls back to a manual slider.
// ─────────────────────────────────────────────────────────────
import { useCallback, useEffect, useRef, useState } from 'react'
import { useTranslations } from 'next-intl'
import { headingFromOrientation, smoothHeading, zoneForBearing } from '@/lib/engine/astroVastu'
import { cn } from '@/lib/ui/cn'
import css from './LiveCompass.module.css'

export interface LiveZone {
  id: string
  angle: number
  score: number
  quality: string
}

type Status = 'idle' | 'starting' | 'active' | 'denied' | 'unsupported'

interface OrientationEventIOS extends DeviceOrientationEvent {
  webkitCompassHeading?: number
}
interface OrientationCtorIOS {
  requestPermission?: () => Promise<'granted' | 'denied'>
}

const scoreColor = (s: number) => (s > 70 ? 'var(--good)' : s < 40 ? 'var(--bad)' : 'var(--caution)')
const scoreClass = (s: number) => (s > 70 ? css.good : s < 40 ? css.weak : css.mid)

interface Props {
  zones: LiveZone[]
  sectorAngle: number
  dirName: (code: string) => string
}

export function LiveCompass({ zones, sectorAngle, dirName }: Props) {
  const t = useTranslations('vastu.live')
  const [status, setStatus] = useState<Status>('idle')
  const [heading, setHeading] = useState<number | null>(null)
  const [manual, setManual] = useState(0)
  const headingRef = useRef<number | null>(null)
  const frame = useRef<number | null>(null)
  const timeout = useRef<number | null>(null)

  const onOrientation = useCallback((e: Event) => {
    const ev = e as OrientationEventIOS
    const h = headingFromOrientation({
      alpha: ev.alpha,
      absolute: ev.absolute || e.type === 'deviceorientationabsolute',
      webkitCompassHeading: ev.webkitCompassHeading,
      screenAngle: typeof screen !== 'undefined' ? screen.orientation?.angle ?? 0 : 0,
    })
    if (h === null) return
    headingRef.current = smoothHeading(headingRef.current, h)
    if (frame.current === null) {
      frame.current = requestAnimationFrame(() => {
        frame.current = null
        setHeading(headingRef.current)
        setStatus('active')
      })
    }
  }, [])

  const stop = useCallback(() => {
    window.removeEventListener('deviceorientationabsolute', onOrientation)
    window.removeEventListener('deviceorientation', onOrientation)
    if (frame.current !== null) cancelAnimationFrame(frame.current)
    if (timeout.current !== null) clearTimeout(timeout.current)
    frame.current = null
    timeout.current = null
  }, [onOrientation])

  useEffect(() => stop, [stop])

  const start = async () => {
    if (typeof window === 'undefined' || typeof DeviceOrientationEvent === 'undefined') {
      setStatus('unsupported')
      return
    }
    setStatus('starting')
    const ctor = DeviceOrientationEvent as unknown as OrientationCtorIOS
    if (typeof ctor.requestPermission === 'function') {
      try {
        if ((await ctor.requestPermission()) !== 'granted') { setStatus('denied'); return }
      } catch {
        setStatus('denied')
        return
      }
    }
    window.addEventListener('deviceorientationabsolute', onOrientation)
    window.addEventListener('deviceorientation', onOrientation)
    // No absolute reading within 3 s → this device has no usable compass
    timeout.current = window.setTimeout(() => {
      if (headingRef.current === null) { stop(); setStatus('unsupported') }
    }, 3000)
  }

  const live = status === 'active' && heading !== null
  const h = live ? heading : manual
  const zone = zones.length ? zoneForBearing(h, zones) : null

  return (
    <section className={cn('card', css.card)} aria-labelledby="vastu-live-compass">
      <h3 id="vastu-live-compass" className={css.title}>{t('title')}</h3>
      <p className={css.subtitle}>{t('subtitle')}</p>

      <div className={css.layout}>
        {/* Dial: the zone the phone faces is always at the top */}
        <div className={css.dial}>
          <svg viewBox="0 0 200 200" role="img" aria-label={zone ? t('facingAria', { zone: dirName(zone.id) }) : t('title')} className={css.svg}>
            <g className={cn(css.rotor, live && css.rotorLive)} style={{ transform: `rotate(${-h}deg)` }}>
              {zones.map(z => {
                const a0 = (z.angle - sectorAngle / 2 - 90) * Math.PI / 180
                const a1 = (z.angle + sectorAngle / 2 - 90) * Math.PI / 180
                const on = zone?.id === z.id
                return (
                  <path key={z.id}
                    d={`M100 100 L${100 + 90 * Math.cos(a0)} ${100 + 90 * Math.sin(a0)} A90 90 0 0 1 ${100 + 90 * Math.cos(a1)} ${100 + 90 * Math.sin(a1)}Z`}
                    fill={scoreColor(z.score)} fillOpacity={on ? 0.55 : 0.16} stroke="var(--border)" strokeWidth={0.5} />
                )
              })}
              {zones.map(z => {
                const a = (z.angle - 90) * Math.PI / 180
                const x = 100 + 72 * Math.cos(a), y = 100 + 72 * Math.sin(a)
                return (
                  <text key={'l' + z.id} x={x} y={y} textAnchor="middle" dominantBaseline="middle"
                    fontSize={sectorAngle < 30 ? 7 : 10} fontWeight={z.id === 'N' ? 800 : 600}
                    fill={z.id === 'N' ? 'var(--rose)' : 'var(--text-secondary)'}
                    transform={`rotate(${z.angle} ${x} ${y})`}>
                    {z.id}
                  </text>
                )
              })}
            </g>
            {/* Fixed pointer: the direction the phone's top edge points */}
            <path d="M100 4 L108 20 L92 20 Z" fill="var(--gold)" />
            <circle cx="100" cy="100" r="26" fill="var(--surface-1)" stroke="var(--gold)" strokeWidth="1.2" />
            <text x="100" y="98" textAnchor="middle" fontSize="13" fontWeight="600" fill="var(--text-gold)">{Math.round(h)}°</text>
            <text x="100" y="112" textAnchor="middle" fontSize="7" fill="var(--text-muted)">{zone?.id ?? ''}</text>
          </svg>
        </div>

        <div className={css.info}>
          {zone && (
            <div aria-live="polite" className={css.facing}>
              <div className={css.kicker}>{t('facing')}</div>
              <div className={css.zoneRow}>
                <span className={css.zoneName}>{dirName(zone.id)}</span>
                <span className={cn(css.score, scoreClass(zone.score))}>{zone.score}%</span>
              </div>
              <div className={css.quality}>{zone.quality}</div>
              <div className={css.tip}>
                {zone.score > 70 ? t('tip.strong') : zone.score < 40 ? t('tip.weak') : t('tip.mid')}
              </div>
            </div>
          )}

          {live ? (
            <div className={css.liveRow}>
              <span className={css.liveOn}>● {t('liveOn')}</span>
              <button type="button" onClick={() => { stop(); headingRef.current = null; setHeading(null); setStatus('idle') }}
                className={css.stop}>
                {t('stop')}
              </button>
            </div>
          ) : (
            <>
              <button type="button" onClick={start} disabled={status === 'starting'} className={cn('btn btn-primary', css.start)}>
                {status === 'starting' ? t('starting') : t('start')}
              </button>
              {(status === 'denied' || status === 'unsupported') && (
                <p role="status" className={css.error}>{t(status)}</p>
              )}
              <label className={css.manual}>
                {t('manual')}
                <input type="range" min={0} max={359} value={manual} onChange={e => setManual(Number(e.target.value))}
                  className={css.range} />
              </label>
            </>
          )}
          <p className={css.note}>{t('note')}</p>
        </div>
      </div>
    </section>
  )
}
