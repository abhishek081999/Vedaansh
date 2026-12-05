// ─────────────────────────────────────────────────────────────
//  src/lib/engine/finance/sky.ts
//  Monthly samples of the slow planets for the money-window scanner.
//  Server-side: uses the ephemeris. The scanner (windows.ts) is pure
//  and takes these samples, so tests can feed it a sky by hand.
//
//  Jupiter covers a 3°45' kakshya in about six weeks, Saturn in about
//  four months, so one sample a month (the 15th, noon UTC) keeps the
//  kakshya right to within a month.
// ─────────────────────────────────────────────────────────────

import { DEFAULT_AYANAMSHA, type AyanamshaMode } from '@/types/astrology'
import { PLANET_IDS, NODE_IDS, dateToJD, getPlanetPosition, ketuLongitude } from '@/lib/engine/ephemeris'

export type SkyPlanet = 'Ju' | 'Sa' | 'Ra' | 'Ke'

export interface SkyPos {
  /** Sidereal longitude. */
  lon: number
  isRetro: boolean
}

export interface SkySample {
  /** ISO date of the sample (the 15th of the month). */
  date: string
  /** 'YYYY-MM'. */
  month: string
  pos: Record<SkyPlanet, SkyPos>
}

export function sampleMonthlySky(start: Date, months: number, ayanamsha: AyanamshaMode = DEFAULT_AYANAMSHA, nodeMode: 'true' | 'mean' = 'true'): SkySample[] {
  const out: SkySample[] = []
  const rahuId = nodeMode === 'mean' ? NODE_IDS.mean : NODE_IDS.true
  for (let i = 0; i < months; i++) {
    const d = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + i, 15, 12))
    const jd = dateToJD(d)
    const ju = getPlanetPosition(jd, PLANET_IDS.Ju, true, false, false, ayanamsha)
    const sa = getPlanetPosition(jd, PLANET_IDS.Sa, true, false, false, ayanamsha)
    const ra = getPlanetPosition(jd, rahuId, true, false, false, ayanamsha)
    out.push({
      date: d.toISOString().slice(0, 10),
      month: d.toISOString().slice(0, 7),
      pos: {
        Ju: { lon: ju.longitude, isRetro: ju.isRetro },
        Sa: { lon: sa.longitude, isRetro: sa.isRetro },
        Ra: { lon: ra.longitude, isRetro: true },
        Ke: { lon: ketuLongitude(ra.longitude), isRetro: true },
      },
    })
  }
  return out
}
