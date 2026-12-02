/**
 * src/app/api/transits/planets/route.ts
 * GET /api/transits/planets?date=YYYY-MM-DD&ayanamsha=lahiri[&at=ISO_INSTANT][&node=mean|true]
 *
 * Returns geocentric sidereal positions of all 9 navagrahas for a given date
 * (06:00 UTC) or for the exact instant in `at`.
 * Used by the SBC page and dashboard transit card (date mode) and by
 * Today's Reading (exact-instant mode).
 * Node.js runtime required — uses sweph native addon.
 */

import { NextRequest, NextResponse } from 'next/server'
import {
  dateToJD,
  getPlanetPosition,
  SWISSEPH_IDS,
  NODE_IDS,
  getAyanamsha,
  toSidereal,
  ketuLongitude,
  signOf,
  degreeInSign,
} from '@/lib/engine/ephemeris'
import { getNakshatra } from '@/lib/engine/nakshatra'
import { getDignity, d1Rashis } from '@/lib/engine/dignity'
import { GRAHA_NAMES, RASHI_NAMES, RASHI_SANSKRIT, DEFAULT_AYANAMSHA } from '@/types/astrology'
import type { GrahaId, AyanamshaMode, Rashi } from '@/types/astrology'
import { guardRoute, routeSecurityPresets } from '@/lib/security/presets'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'


const GRAHAS_TO_CALC: Array<Exclude<GrahaId, 'Ke' | 'Ur' | 'Ne' | 'Pl'>> = [
  'Su', 'Mo', 'Ma', 'Me', 'Ju', 'Ve', 'Sa', 'Ra',
]

// Widen so we can push Ketu into the same array
type TransitGraha = { id: GrahaId; name: string; lonSidereal: number; rashi: number; rashiName: string; rashiSanskrit: string; nakshatraIndex: number; nakshatraName: string; pada: number; degree: number; isRetro: boolean; speed: number; dignity: string }

export async function GET(req: NextRequest) {
  try {
    const blocked = await guardRoute(req, routeSecurityPresets.publicEphemeris())
    if (blocked) return blocked

    const sp = new URL(req.url).searchParams
    const dateStr  = sp.get('date') ?? new Date().toISOString().split('T')[0]
    const ayanMode = (sp.get('ayanamsha') ?? DEFAULT_AYANAMSHA) as AyanamshaMode
    // Match the chart's node setting when the caller passes it; SBC keeps the 'mean' default.
    const nodeMode: 'mean' | 'true' = sp.get('node') === 'true' ? 'true' : 'mean'

    // Default: 06:00 UTC on the requested date (≈ 11:30 AM IST) — geocentric longitudes
    // are essentially location-independent (error < 0.01° for Moon).
    // `at` (ISO instant) overrides it for "right now" readings, where the Moon's exact
    // nakshatra matters (it moves ~13°/day).
    const atRaw = sp.get('at')
    const atDate = atRaw ? new Date(atRaw) : null
    const when = atDate && Number.isFinite(atDate.getTime()) ? atDate : new Date(`${dateStr}T06:00:00Z`)
    const jd      = dateToJD(when)
    const ayan    = getAyanamsha(jd, ayanMode)

    const grahas: TransitGraha[] = GRAHAS_TO_CALC.map(id => {
      const swId  = id === 'Ra' ? NODE_IDS[nodeMode] : SWISSEPH_IDS[id]
      const pos   = getPlanetPosition(jd, swId, false)
      const lonSid = toSidereal(pos.longitude, ayan)
      const nak    = getNakshatra(lonSid)
      const rashi  = signOf(lonSid)
      const deg    = degreeInSign(lonSid)

      return {
        id:               id as GrahaId,
        name:             GRAHA_NAMES[id],
        lonSidereal:      lonSid,
        rashi,
        rashiName:        RASHI_NAMES[rashi as keyof typeof RASHI_NAMES],
        rashiSanskrit:    RASHI_SANSKRIT[rashi as keyof typeof RASHI_SANSKRIT],
        nakshatraIndex:   nak.index,
        nakshatraName:    nak.name,
        pada:             nak.pada,
        degree:           deg,
        isRetro:          pos.isRetro,
        speed:            +pos.speed.toFixed(5),
        dignity:          getDignity(id, rashi as import('@/types/astrology').Rashi, deg),
      }
    })

    // Ketu — exact opposition to Rahu
    const rahu       = grahas.find(g => g.id === 'Ra')!
    const ketuLonSid = ketuLongitude(rahu.lonSidereal)
    const ketuNak    = getNakshatra(ketuLonSid)
    const ketuRashi  = signOf(ketuLonSid)
    const ketuDeg    = degreeInSign(ketuLonSid)

    grahas.push({
      id:               'Ke' as GrahaId,
      name:             'Ketu',
      lonSidereal:      ketuLonSid,
      rashi:            ketuRashi,
      rashiName:        RASHI_NAMES[ketuRashi as keyof typeof RASHI_NAMES],
      rashiSanskrit:    RASHI_SANSKRIT[ketuRashi as keyof typeof RASHI_SANSKRIT],
      nakshatraIndex:   ketuNak.index,
      nakshatraName:    ketuNak.name,
      pada:             ketuNak.pada,
      degree:           ketuDeg,
      isRetro:          true,
      speed:            -rahu.speed,
      dignity:          getDignity('Ke', ketuRashi as import('@/types/astrology').Rashi, ketuDeg),
    })

    // Compound friendship with each sign lord needs every planet's position.
    const d1 = d1Rashis(grahas as Array<{ id: GrahaId; rashi: Rashi }>)
    for (const g of grahas) g.dignity = getDignity(g.id, g.rashi as Rashi, g.degree, d1)

    return NextResponse.json({ success: true, date: dateStr, ayanamsha: ayanMode, julianDay: jd, grahas })
  } catch (err) {
    console.error('[transits/planets]', err)
    return NextResponse.json({ success: false, error: 'Failed to load planet positions' }, { status: 500 })
  }
}
