'use client'
// Birth form props, constants and helpers.
import type { ChartOutput, ChartSettings, Gender } from '@/types/astrology'
import { type AtlasPlace } from '@/lib/query/atlas'

export const DELHI_DEFAULT = {
  name: 'Delhi',
  place: 'New Delhi, Delhi, IN',
  lat: 28.6139,
  lng: 77.2090,
  tz: 'Asia/Kolkata',
}

export const FALLBACK_TZ_LIST = [
  'Asia/Kolkata', 'Asia/Kathmandu', 'Asia/Dubai', 'Asia/Singapore', 
  'UTC', 'America/New_York', 'America/Los_Angeles', 'Europe/London', 
  'Europe/Paris', 'Australia/Sydney', 'Asia/Tokyo', 'Asia/Hong_Kong'
]

export function nowIST(): { date: string; time: string } {
  // Use current moment in IST
  const now = new Date()
  // Format in IST
  const istOpts: Intl.DateTimeFormatOptions = {
    timeZone: 'Asia/Kolkata',
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit',
    hour12: false,
  }
  const parts = new Intl.DateTimeFormat('en-CA', istOpts).formatToParts(now)
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? '00'
  const date = `${get('year')}-${get('month')}-${get('day')}`
  const time = `${get('hour').replace('24', '00')}:${get('minute')}:${get('second')}`
  return { date, time }
}

export type LocationResult = AtlasPlace

/** Outcome of the "Save to Library" step that runs after a calculation. */
export interface BirthFormSaveOutcome {
  /** Id of the chart that was created (POST) or updated (PATCH). */
  chartId?: string
  /** Set when the save request failed; the chart itself still calculated. */
  error?: unknown
}

export interface BirthFormProps {
  /** `save` is present only when Save to Library ran for a signed-in user. */
  onResult: (data: ChartOutput, save?: BirthFormSaveOutcome) => void
  onLoading?: (loading: boolean) => void
  autoSubmit?: boolean   // calculate immediately on mount with defaults
  onSaveTagsChange?: (tags: string[]) => void
  initialTags?: string[]
  initialName?: string
  savedChartId?: string | null
  initialData?: {
    name: string; birthDate: string; birthTime: string; birthPlace: string
    latitude: number; longitude: number; timezone: string; gender?: Gender; settings?: ChartSettings
  }
}

export const EMPTY_TAGS: string[] = []

export function tagsEqual(a: string[], b: string[]): boolean {
  return a.length === b.length && a.every((t, i) => t === b[i])
}
