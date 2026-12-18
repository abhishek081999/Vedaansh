'use client'
// ─────────────────────────────────────────────────────────────
//  Floor-plan overlay. The user loads a plan image, sets where
//  North points and where the centre (Brahmasthan) is, and the
//  Vastu zones are drawn on top, coloured by their chart score.
//  Tapping the plan shows that spot's zone and lets the user mark
//  a room there (feeds the My Home room mapper).
//  The image stays in this browser: it is scaled down and kept in
//  localStorage when it fits, never uploaded.
// ─────────────────────────────────────────────────────────────
import { useEffect, useId, useRef, useState } from 'react'
import { useTranslations } from 'next-intl'
import {
  planBearing, planHomeZone, planScreenAngle, roomsForZone, zoneForBearing, ROOM_IDS,
  type HomeZone, type RoomId,
} from '@/lib/engine/astroVastu'
import { cn } from '@/lib/ui/cn'
import css from './FloorPlanOverlay.module.css'

export interface PlanZone { id: string; angle: number; score: number; quality: string }

interface Plan { src: string; w: number; h: number }
interface Saved { plan: Plan; north: number; cx: number; cy: number }

const STORAGE_KEY = 'vedaansh.vastu.plan'
const MAX_SIDE = 1400
const scoreColor = (s: number) => (s > 70 ? 'var(--good)' : s < 40 ? 'var(--bad)' : 'var(--caution)')
const scoreClass = (s: number) => (s > 70 ? css.sTeal : s < 40 ? css.sRose : css.sGold)

/** Read an image file and scale it down to a JPEG data URL. */
function loadScaled(file: File): Promise<Plan> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      const k = Math.min(1, MAX_SIDE / Math.max(img.naturalWidth, img.naturalHeight))
      const w = Math.round(img.naturalWidth * k), h = Math.round(img.naturalHeight * k)
      const c = document.createElement('canvas')
      c.width = w
      c.height = h
      const ctx = c.getContext('2d')
      if (!ctx) { URL.revokeObjectURL(url); reject(new Error('no canvas')); return }
      ctx.fillStyle = '#fff'
      ctx.fillRect(0, 0, w, h)
      ctx.drawImage(img, 0, 0, w, h)
      URL.revokeObjectURL(url)
      resolve({ src: c.toDataURL('image/jpeg', 0.82), w, h })
    }
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('bad image')) }
    img.src = url
  })
}

interface Props {
  zones: PlanZone[]
  sectorAngle: number
  dirName: (code: string) => string
  /** Adds a room at a home zone in the room mapper. */
  onMarkRoom: (room: RoomId, zone: HomeZone) => void
  /** Rooms already placed per zone, to show "already marked". */
  roomsAt: (zone: HomeZone) => RoomId[]
}

export function FloorPlanOverlay({ zones, sectorAngle, dirName, onMarkRoom, roomsAt }: Props) {
  const t = useTranslations('vastu')
  const fileId = useId()
  const svgRef = useRef<SVGSVGElement>(null)
  const [plan, setPlan] = useState<Plan | null>(null)
  const [north, setNorth] = useState(0)
  const [centre, setCentre] = useState<{ x: number; y: number } | null>(null)
  const [mode, setMode] = useState<'inspect' | 'centre'>('inspect')
  const [pick, setPick] = useState<{ x: number; y: number } | null>(null)
  const [room, setRoom] = useState<RoomId>('kitchen')
  const [status, setStatus] = useState<'idle' | 'loading' | 'error' | 'unsaved'>('idle')

  // Restore once
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY)
      if (!raw) return
      const v = JSON.parse(raw) as Saved
      if (v?.plan?.src?.startsWith('data:image/') && v.plan.w > 0 && v.plan.h > 0) {
        setPlan(v.plan)
        setNorth(Number(v.north) || 0)
        setCentre({ x: Number(v.cx) || v.plan.w / 2, y: Number(v.cy) || v.plan.h / 2 })
      }
    } catch { /* nothing saved */ }
  }, [])

  // Save when anything changes
  useEffect(() => {
    if (!plan || !centre) return
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ plan, north, cx: centre.x, cy: centre.y } satisfies Saved))
      setStatus(s => (s === 'unsaved' ? 'idle' : s))
    } catch {
      setStatus('unsaved') // image too large for browser storage; it still works this session
    }
  }, [plan, north, centre])

  const onFile = async (file: File | undefined) => {
    if (!file || !file.type.startsWith('image/')) return
    setStatus('loading')
    try {
      const p = await loadScaled(file)
      setPlan(p)
      setCentre({ x: p.w / 2, y: p.h / 2 })
      setNorth(0)
      setPick(null)
      setMode('inspect')
      setStatus('idle')
    } catch {
      setStatus('error')
    }
  }

  const remove = () => {
    setPlan(null)
    setCentre(null)
    setPick(null)
    try { window.localStorage.removeItem(STORAGE_KEY) } catch { /* ignore */ }
  }

  const toPlan = (e: React.PointerEvent<SVGSVGElement>) => {
    const svg = svgRef.current
    if (!svg || !plan) return null
    const r = svg.getBoundingClientRect()
    return { x: ((e.clientX - r.left) * plan.w) / r.width, y: ((e.clientY - r.top) * plan.h) / r.height }
  }

  const onPointer = (e: React.PointerEvent<SVGSVGElement>) => {
    const p = toPlan(e)
    if (!p) return
    if (mode === 'centre') { setCentre(p); setMode('inspect'); setPick(null) } else setPick(p)
  }

  const c = centre ?? (plan ? { x: plan.w / 2, y: plan.h / 2 } : { x: 0, y: 0 })
  const minSide = plan ? Math.min(plan.w, plan.h) : 1
  const centreR = minSide * 0.1
  const R = plan ? Math.hypot(plan.w, plan.h) : 1
  const pt = (angle: number, r: number) => {
    const a = (angle * Math.PI) / 180
    return { x: c.x + r * Math.sin(a), y: c.y - r * Math.cos(a) }
  }

  // Picked spot
  const picked = pick && plan ? (() => {
    const dx = pick.x - c.x, dy = pick.y - c.y
    const home = planHomeZone(dx, dy, north, centreR)
    const fine = home === 'Center' ? null : zoneForBearing(planBearing(dx, dy, north), zones)
    return { home, fine, fit: roomsForZone(home), marked: roomsAt(home) }
  })() : null

  const chip = (on: boolean) => cn(css.chip, on && css.chipOn)
  const roomName = (r: RoomId) => t(`home.rooms.${r}`)

  return (
    <section className={cn('card', css.card)} aria-labelledby="vastu-plan-title">
      <h3 id="vastu-plan-title" className={css.title}>{t('plan.title')}</h3>
      <p className={css.subtitle}>{t('plan.subtitle')}</p>

      {!plan ? (
        <div className={css.drop}>
          <label htmlFor={fileId} className={cn('btn btn-primary', css.upload)}>
            {status === 'loading' ? t('plan.loading') : t('plan.upload')}
          </label>
          <input id={fileId} type="file" accept="image/*" onChange={e => void onFile(e.target.files?.[0])} className={css.file} />
          <p className={css.privacy}>{t('plan.privacy')}</p>
          {status === 'error' && <p role="alert" className={css.error}>{t('plan.error')}</p>}
        </div>
      ) : (
        <>
          {/* Controls */}
          <div className={css.controls}>
            <div>
              <div className={css.label}>{t('plan.northIs')}</div>
              <div role="radiogroup" aria-label={t('plan.northIs')} className={css.radios}>
                {([0, 90, 180, 270] as const).map(a => (
                  <button key={a} type="button" role="radio" aria-checked={north === a} onClick={() => setNorth(a)} className={chip(north === a)}>
                    {t(`plan.north.${a}`)}
                  </button>
                ))}
              </div>
            </div>
            <label className={css.fine}>
              {t('plan.fine', { deg: north })}
              <input type="range" min={0} max={359} value={north} onChange={e => setNorth(Number(e.target.value))}
                className={css.range} />
            </label>
            <div className={css.actions}>
              <button type="button" aria-pressed={mode === 'centre'} onClick={() => setMode(m => (m === 'centre' ? 'inspect' : 'centre'))} className={chip(mode === 'centre')}>
                {mode === 'centre' ? t('plan.centreActive') : t('plan.setCentre')}
              </button>
              <label htmlFor={fileId} className={cn(chip(false), css.chipLabel)}>{t('plan.replace')}</label>
              <input id={fileId} type="file" accept="image/*" onChange={e => void onFile(e.target.files?.[0])} className={css.file} />
              <button type="button" onClick={remove} className={chip(false)}>{t('plan.remove')}</button>
            </div>
          </div>
          <p role="status" className={cn(css.status, mode === 'centre' && css.statusOn)}>
            {mode === 'centre' ? t('plan.centreHint') : t('plan.tapHint')}
            {status === 'unsaved' && <span className={css.rose}> {t('plan.unsaved')}</span>}
          </p>

          <div className={css.layout}>
            {/* Plan + overlay */}
            <div className={css.frame}>
              {/* eslint-disable-next-line @next/next/no-img-element -- local data URL, never served */}
              <img src={plan.src} alt={t('plan.alt')} className={css.img} />
              <svg
                ref={svgRef}
                viewBox={`0 0 ${plan.w} ${plan.h}`}
                onPointerDown={onPointer}
                role="img"
                aria-label={t('plan.overlayLabel')}
                className={cn(css.overlay, mode === 'centre' && css.overlayCentre)}
              >
                {zones.map(z => {
                  const a0 = planScreenAngle(z.angle - sectorAngle / 2, north)
                  const p0 = pt(a0, R), p1 = pt(a0 + sectorAngle, R)
                  const fineOn = picked?.fine?.id === z.id
                  return (
                    <path key={z.id} d={`M${c.x} ${c.y} L${p0.x} ${p0.y} A${R} ${R} 0 0 1 ${p1.x} ${p1.y} Z`}
                      fill={scoreColor(z.score)} fillOpacity={fineOn ? 0.42 : 0.18} stroke="#5b4a1f" strokeOpacity={0.45} strokeWidth={minSide * 0.002} />
                  )
                })}
                {zones.map(z => {
                  const p = pt(planScreenAngle(z.angle, north), minSide * 0.36)
                  return (
                    <text key={'l' + z.id} x={p.x} y={p.y} textAnchor="middle" dominantBaseline="middle"
                      fontSize={minSide * (sectorAngle < 30 ? 0.03 : 0.045)} fontWeight="600"
                      fill={z.id === 'N' ? '#b42345' : '#3d3215'} stroke="#fff" strokeWidth={minSide * 0.006} paintOrder="stroke">
                      {z.id}
                    </text>
                  )
                })}
                <circle cx={c.x} cy={c.y} r={centreR} fill="#c9a84c" fillOpacity={0.22} stroke="#8a6d1d" strokeWidth={minSide * 0.003} />
                <circle cx={c.x} cy={c.y} r={minSide * 0.008} fill="#8a6d1d" />
                {pick && (
                  <g>
                    <circle cx={pick.x} cy={pick.y} r={minSide * 0.022} fill="#fff" stroke="#b42345" strokeWidth={minSide * 0.006} />
                    <circle cx={pick.x} cy={pick.y} r={minSide * 0.007} fill="#b42345" />
                  </g>
                )}
                {/* North arrow, top-right */}
                <g transform={`translate(${plan.w - minSide * 0.09} ${minSide * 0.09}) rotate(${north})`}>
                  <circle r={minSide * 0.06} fill="#fff" fillOpacity={0.9} stroke="#8a6d1d" strokeWidth={minSide * 0.003} />
                  <path d={`M0 ${-minSide * 0.045} L${minSide * 0.02} ${minSide * 0.015} L0 ${minSide * 0.003} L${-minSide * 0.02} ${minSide * 0.015} Z`} fill="#b42345" />
                  <text y={minSide * 0.045} textAnchor="middle" fontSize={minSide * 0.03} fontWeight="600" fill="#3d3215" transform={`rotate(${-north} 0 ${minSide * 0.035})`}>N</text>
                </g>
              </svg>
            </div>

            {/* Picked spot */}
            <div aria-live="polite" className={css.side}>
              {!picked ? (
                <p className={css.nothing}>{t('plan.nothingPicked')}</p>
              ) : (
                <div className={css.spot}>
                  <div className={css.kicker}>{t('plan.thisSpot')}</div>
                  <div className={css.spotHead}>
                    <span className={css.spotName}>
                      {picked.fine ? dirName(picked.fine.id) : dirName('Center')}
                    </span>
                    {picked.fine && <span className={cn(css.bold, scoreClass(picked.fine.score))}>{picked.fine.score}%</span>}
                  </div>
                  <div className={css.quality}>
                    {picked.fine ? picked.fine.quality : t('plan.centreNote')}
                  </div>

                  {picked.fit.best.length > 0 && (
                    <p className={css.fit}>
                      <strong className={css.teal}>{t('plan.goodFor')}</strong> {picked.fit.best.map(roomName).join(', ')}
                    </p>
                  )}
                  {picked.fit.avoid.length > 0 && (
                    <p className={cn(css.fit, css.fitNext)}>
                      <strong className={css.rose}>{t('plan.avoid')}</strong> {picked.fit.avoid.map(roomName).join(', ')}
                    </p>
                  )}
                  {picked.marked.length > 0 && (
                    <p className={css.marked}>
                      {t('plan.marked', { rooms: picked.marked.map(roomName).join(', '), zone: dirName(picked.home) })}
                    </p>
                  )}

                  <div className={css.mark}>
                    <select value={room} onChange={e => setRoom(e.target.value as RoomId)} aria-label={t('plan.roomLabel')}
                      className={css.select}>
                      {ROOM_IDS.map(r => <option key={r} value={r}>{roomName(r)}</option>)}
                    </select>
                    <button type="button" disabled={picked.marked.includes(room)} onClick={() => onMarkRoom(room, picked.home)}
                      className={cn(chip(false), css.chipMark)}>
                      {picked.marked.includes(room) ? t('plan.alreadyMarked') : t('plan.markHere', { zone: dirName(picked.home) })}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </section>
  )
}
