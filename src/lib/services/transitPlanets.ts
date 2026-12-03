import { z } from 'zod'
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
import { GRAHA_NAMES, RASHI_NAMES, RASHI_SANSKRIT, AYANAMSHA_NAMES, DEFAULT_AYANAMSHA } from '@/types/astrology'
import type { GrahaId, AyanamshaMode, Rashi } from '@/types/astrology'

export const TransitPlanetsQuerySchema = z.object({
  date: z.iso.date().optional(),
  at: z.string().optional(),
  ayanamsha: z.enum(Object.keys(AYANAMSHA_NAMES) as [AyanamshaMode, ...AyanamshaMode[]]).default(DEFAULT_AYANAMSHA),
  node: z.enum(['mean', 'true']).default('mean'),
})

const GRAHAS_TO_CALC: Array<Exclude<GrahaId, 'Ke' | 'Ur' | 'Ne' | 'Pl'>> = [
  'Su', 'Mo', 'Ma', 'Me', 'Ju', 'Ve', 'Sa', 'Ra',
]

// Widen so we can push Ketu into the same array
type TransitGraha = { id: GrahaId; name: string; lonSidereal: number; rashi: number; rashiName: string; rashiSanskrit: string; nakshatraIndex: number; nakshatraName: string; pada: number; degree: number; isRetro: boolean; speed: number; dignity: string }

export function getTransitPlanets({ date, at: atRaw, ayanamsha: ayanMode, node: nodeMode }: z.output<typeof TransitPlanetsQuerySchema>) {
  const dateStr = date ?? new Date().toISOString().slice(0, 10)
  // Exact-instant readings override the SBC's 06:00 UTC date snapshot.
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
      dignity:          getDignity(id, rashi as Rashi, deg),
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
    dignity:          getDignity('Ke', ketuRashi as Rashi, ketuDeg),
  })

  // Compound friendship with each sign lord needs every planet's position.
  const d1 = d1Rashis(grahas as Array<{ id: GrahaId; rashi: Rashi }>)
  for (const g of grahas) g.dignity = getDignity(g.id, g.rashi as Rashi, g.degree, d1)

  return { date: dateStr, ayanamsha: ayanMode, julianDay: jd, grahas }
}
