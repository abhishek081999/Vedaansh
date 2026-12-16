'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/nakshatra/queries.ts
//  TanStack Query hooks for the Nakshatra lab's own endpoints
//  (/api/nakshatra/*). Transit planet rows come from
//  useTransitPlanetsQuery in @/lib/query/transit.
// ─────────────────────────────────────────────────────────────

import { useQuery } from '@tanstack/react-query'
import { apiFetch } from '@/lib/query/api'

export const nakshatraKeys = {
  all: ['nakshatra'] as const,
  moonCalendar: (year: number, month: number, tzOffset: number, ayanamsha: string) =>
    [...nakshatraKeys.all, 'moon-calendar', year, month, tzOffset, ayanamsha] as const,
  slowTransits: (ayanamsha: string, node: string) => [...nakshatraKeys.all, 'slow-transits', ayanamsha, node] as const,
  returns: (birthNak: number, sunRashi: number, ayanamsha: string) =>
    [...nakshatraKeys.all, 'returns', birthNak, sunRashi, ayanamsha] as const,
}

/** Moon's nakshatra for each day of a month (~sunrise in the viewer's time zone). */
export function useMoonCalendarQuery(year: number, month: number, ayanamsha: string) {
  const tzOffset = -new Date(year, month - 1, 15).getTimezoneOffset()
  return useQuery({
    queryKey: nakshatraKeys.moonCalendar(year, month, tzOffset, ayanamsha),
    queryFn: async () => {
      const qs = new URLSearchParams({ year: String(year), month: String(month), tzOffset: String(tzOffset), ayanamsha })
      const j = await apiFetch<{ data: { days: { nakshatraIndex: number }[] } }>(`/api/nakshatra/moon-calendar?${qs}`)
      return j.data.days.map(d => d.nakshatraIndex)
    },
  })
}

/** Slow-planet nakshatra transits (Gold; Free gets only the current stays, `preview: true`). */
export function useSlowTransitsQuery<T>(enabled: boolean, ayanamsha: string, node: string) {
  return useQuery({
    queryKey: nakshatraKeys.slowTransits(ayanamsha, node),
    queryFn: async () =>
      (await apiFetch<{ data: T }>(`/api/nakshatra/slow-transits?${new URLSearchParams({ ayanamsha, node })}`)).data,
    enabled,
  })
}

/** Vedic (star) birthdays and nakshatra returns for the year (Gold). */
export function useNakshatraReturnsQuery<T>(enabled: boolean, birthNak: number, sunRashi: number, ayanamsha: string) {
  return useQuery({
    queryKey: nakshatraKeys.returns(birthNak, sunRashi, ayanamsha),
    queryFn: async () => {
      const qs = new URLSearchParams({ birthNak: String(birthNak), sunRashi: String(sunRashi), ayanamsha })
      return (await apiFetch<{ data: T }>(`/api/nakshatra/returns?${qs}`)).data
    },
    enabled,
  })
}
