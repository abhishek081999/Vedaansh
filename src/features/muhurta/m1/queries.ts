'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/muhurta/m1/queries.ts
//  TanStack access to GET /api/muhurta/m1 (Gold): one moment and
//  place checked against the Chapter 2 and 3 rules on the server.
// ─────────────────────────────────────────────────────────────

import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { apiFetch, retryServerErrors } from '@/lib/query/api'
import type { M1Analysis } from '@/lib/engine/muhurtaM1/analyze'
import type { M1Purpose, WorkNature } from '@/lib/engine/muhurtaM1/tables'
import type { M1Region } from '@/lib/engine/muhurtaM1/regions'
import type { M1Day } from '@/lib/engine/muhurtaM1/days'
import type { M1TodayResult } from '@/lib/engine/muhurtaM1/days'
import type { SamskaraId, Shakha, Varna } from '@/lib/engine/muhurtaM1/samskaraTables'
import type { MarriageEventId } from '@/lib/engine/muhurtaM1/marriageTables'
import type { ActivityId, DeathNews } from '@/lib/engine/muhurtaM1/activityTables'
import type { Cardinal } from '@/lib/engine/muhurtaM1/houseTables'
import type { Dik } from '@/lib/engine/muhurtaM1/journeyTables'
import type { M1Matching, VargaId, Yoni } from '@/lib/engine/muhurtaM1/matching'
import type { CoupleSide } from './chartParams'

/** Chapter 6 inputs: the event, both people and the wedding day. */
export interface M1MarriageParams {
  event: MarriageEventId
  bride: (CoupleSide & { varga: VargaId | null }) | null
  groom: (CoupleSide & { varga: VargaId | null }) | null
  eldestBoth: boolean
  wedding: string
}

/** Chapters 7–11 inputs: the activity, death news, master/servant, direction and door. */
export interface M1ActivityParams {
  id: ActivityId
  news: DeathNews | null
  masterMoon: number | null
  servantMoon: number | null
  animal: Yoni | null
  direction: Dik | null
  door: Cardinal | null
  pindaLength: number | null
  pindaWidth: number | null
  houseVarna: 'brahmin' | 'kshatriya' | 'vaishya' | 'shudra' | 'outcaste' | null
  villageSector: string | null
}

function setActivity(q: URLSearchParams, a: M1ActivityParams | null) {
  if (!a) return
  q.set('activity', a.id)
  if (a.news) q.set('news', a.news)
  if (a.masterMoon != null) q.set('masterMoon', a.masterMoon.toFixed(4))
  if (a.servantMoon != null) q.set('servantMoon', a.servantMoon.toFixed(4))
  if (a.animal) q.set('animal', a.animal)
  if (a.direction) q.set('direction', a.direction)
  if (a.door) q.set('door', a.door)
  if (a.pindaLength != null) q.set('pindaLength', String(a.pindaLength))
  if (a.pindaWidth != null) q.set('pindaWidth', String(a.pindaWidth))
  if (a.houseVarna) q.set('houseVarna', a.houseVarna)
  if (a.villageSector) q.set('villageSector', a.villageSector)
}

function setMarriage(q: URLSearchParams, m: M1MarriageParams | null) {
  if (!m) return
  q.set('marriage', m.event)
  for (const [who, side] of [['bride', m.bride], ['groom', m.groom]] as const) {
    if (!side) continue
    q.set(`${who}Moon`, side.moonLon.toFixed(4))
    q.set(`${who}Lagna`, String(side.lagnaSign))
    if (side.bav) q.set(`${who}Bav`, side.bav)
    if (side.varga) q.set(`${who}Varga`, side.varga)
  }
  if (m.eldestBoth) q.set('eldestBoth', '1')
  if (m.wedding) q.set('wedding', m.wedding)
}

/** Chapter 5 inputs; only the ones the chosen samskara uses are sent. */
export interface M1SamskaraParams {
  id: SamskaraId
  sex: 'male' | 'female' | null
  varna: Varna | null
  shakha: Shakha | null
  eldest: boolean
  pregnant: boolean
  menses: string
  conception: string
  conceptionLagna: number | null
}

/** Chart inputs: natal Moon longitude, lagna, dasha lord, Ashtakavarga and birth instant. */
export interface M1ChartParams {
  natalMoon: number
  natalLagna: number | null
  dashaLord: string | null
  bav: string | null
  birthAt: number | null
}

function setExtras(q: URLSearchParams, chart: M1ChartParams | null, s: M1SamskaraParams | null) {
  if (chart) {
    q.set('natalMoon', chart.natalMoon.toFixed(4))
    if (chart.natalLagna != null) q.set('natalLagna', String(chart.natalLagna))
    if (chart.dashaLord) q.set('dashaLord', chart.dashaLord)
    if (chart.bav) q.set('bav', chart.bav)
    if (chart.birthAt != null) q.set('birthAt', String(chart.birthAt))
  }
  if (!s) return
  q.set('samskara', s.id)
  if (s.sex) q.set('sex', s.sex)
  if (s.varna) q.set('varna', s.varna)
  if (s.shakha) q.set('shakha', s.shakha)
  if (s.eldest) q.set('eldest', '1')
  if (s.pregnant) q.set('pregnant', '1')
  if (s.menses) q.set('menses', s.menses)
  if (s.conception) q.set('conception', s.conception)
  if (s.conceptionLagna) q.set('conceptionLagna', String(s.conceptionLagna))
}

export interface MuhurtaM1Params {
  date: string
  time: string
  lat: number
  lng: number
  tz: string
  natalNak: number | null
  nature: WorkNature | null
  purposes: M1Purpose[]
  regions: M1Region[]
  chart: M1ChartParams | null
  samskara: M1SamskaraParams | null
  marriage: M1MarriageParams | null
  activity: M1ActivityParams | null
}

export type MuhurtaM1Result = M1Analysis & { at: number; dayDate: string; regions: M1Region[]; regionsAuto: boolean; matching: M1Matching | null
  /** First later muhurta slot of the same Vedic day that is not to be avoided (only when this one is). */
  next: { at: number; verdict: 'good' | 'caution' } | null
}

export function useMuhurtaM1(params: MuhurtaM1Params, enabled = true) {
  return useQuery({
    enabled,
    queryKey: ['muhurta', 'm1', params] as const,
    queryFn: () => {
      const q = new URLSearchParams({
        date: params.date,
        time: params.time,
        lat: String(params.lat),
        lng: String(params.lng),
        tz: params.tz,
        purposes: params.purposes.join(','),
        regions: params.regions.join(','),
      })
      if (params.natalNak != null) q.set('natalNak', String(params.natalNak))
      if (params.nature) q.set('nature', params.nature)
      setExtras(q, params.chart, params.samskara)
      setMarriage(q, params.marriage)
      setActivity(q, params.activity)
      return apiFetch<MuhurtaM1Result>(`/api/muhurta/m1?${q}`)
    },
    placeholderData: keepPreviousData,
    retry: retryServerErrors,
  })
}

export type MuhurtaM1DaysParams = Omit<MuhurtaM1Params, 'date' | 'time'> & { month: string }
export type MuhurtaM1DaysResult = { month: string; days: M1Day[] }

/** GET /api/muhurta/m1/days: every Vedic day of a month, split at tithi / nakshatra changes and graded. */
export function useMuhurtaM1Days(params: MuhurtaM1DaysParams) {
  return useQuery({
    queryKey: ['muhurta', 'm1', 'days', params] as const,
    queryFn: () => {
      const q = new URLSearchParams({
        month: params.month,
        lat: String(params.lat),
        lng: String(params.lng),
        tz: params.tz,
        purposes: params.purposes.join(','),
        regions: params.regions.join(','),
      })
      if (params.natalNak != null) q.set('natalNak', String(params.natalNak))
      if (params.nature) q.set('nature', params.nature)
      setExtras(q, params.chart, params.samskara)
      setMarriage(q, params.marriage)
      setActivity(q, params.activity)
      return apiFetch<MuhurtaM1DaysResult>(`/api/muhurta/m1/days?${q}`)
    },
    placeholderData: keepPreviousData,
    staleTime: 10 * 60_000,
    retry: retryServerErrors,
  })
}

export type MuhurtaM1TodayParams = Pick<MuhurtaM1Params, 'lat' | 'lng' | 'tz' | 'natalNak' | 'regions' | 'chart'> & { date: string }

/** GET /api/muhurta/m1/today: one Vedic day's panchang, special yogas and every work graded. */
export function useMuhurtaM1Today(params: MuhurtaM1TodayParams, enabled = true) {
  return useQuery({
    enabled,
    queryKey: ['muhurta', 'm1', 'today', params] as const,
    queryFn: () => {
      const q = new URLSearchParams({
        date: params.date,
        lat: String(params.lat),
        lng: String(params.lng),
        tz: params.tz,
        regions: params.regions.join(','),
      })
      if (params.natalNak != null) q.set('natalNak', String(params.natalNak))
      setExtras(q, params.chart, null)
      return apiFetch<M1TodayResult>(`/api/muhurta/m1/today?${q}`)
    },
    placeholderData: keepPreviousData,
    staleTime: 10 * 60_000,
    retry: retryServerErrors,
  })
}
