// ─────────────────────────────────────────────────────────────
//  src/lib/engine/muhurtaM1/houseTables.ts
//  Muhurta M1 — Chapter 10 helpers: Rahu Mukha, earth sleeping,
//  Vastu / Kumbha chakra, digdwara nakshatras, door-facing tithi
//  and month overlays. Nakshatra 0 = Ashwini … 26 = Revati.
// ─────────────────────────────────────────────────────────────

/** Four cardinals for door / main-gate facing. */
export const CARDINALS = ['east', 'south', 'west', 'north'] as const
export type Cardinal = (typeof CARDINALS)[number]

/** Digging corner free of Rahu Mukha (Shesha Naga). */
export const CORNERS = ['se', 'ne', 'nw', 'sw'] as const
export type Corner = (typeof CORNERS)[number]

/** Downward-looking nakshatras (good for digging). */
export const DOWNWARD_NAKS = [18, 8, 15, 2, 10, 19, 24, 1, 9] as const
/** Upward-looking nakshatras (Stambha Ropana). */
export const UPWARD_NAKS = [5, 7, 21, 22, 23, 11, 20, 25, 3] as const
/** Construction-recommended beyond fixed and mridu. */
export const CONSTRUCTION_EXTRA = [23, 14, 22, 12, 7] as const

/**
 * When Sun is in Leo–Libra (5–7) dig SE; Scorpio–Cap (8–10) dig NE;
 * Aquarius–Aries (11–1) dig NW; Taurus–Cancer (2–4) dig SW.
 */
export function rahuMukhaDigCorner(sunSign: number): Corner {
  if (sunSign >= 5 && sunSign <= 7) return 'se'
  if (sunSign >= 8 && sunSign <= 10) return 'ne'
  if (sunSign === 11 || sunSign === 12 || sunSign === 1) return 'nw'
  return 'sw'
}

/** Days from solar ingress when earth sleeps: 5, 7, 9, 10, 21, 24. */
export const EARTH_SLEEP_SANKRANTI_DAYS = [5, 7, 9, 10, 21, 24] as const
/** Moon nak counted from Sun nak (1-based): earth sleeps on 5, 7, 9, 12, 19, 26. */
export const EARTH_SLEEP_SUN_MOON = [5, 7, 9, 12, 19, 26] as const

/** Count from star `a` to star `b`, 1-based, of 27. */
export const count27 = (a: number, b: number) => ((b - a + 27) % 27) + 1

export function earthSleepingBySunMoon(sunNak: number, moonNak: number): boolean {
  return (EARTH_SLEEP_SUN_MOON as readonly number[]).includes(count27(sunNak % 27, moonNak % 27))
}

/** Vastu Chakra: counts 8–18 from Sun's nakshatra are benefic. */
export const VASTU_GOOD = [8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18] as const
export function vastuChakraGood(sunNak: number, moonNak: number): boolean {
  return (VASTU_GOOD as readonly number[]).includes(count27(sunNak % 27, moonNak % 27))
}

/** Kumbha Chakra (Griha Pravesha): 6–13 and 22–27 from Sun. */
export const KUMBHA_GOOD = [6, 7, 8, 9, 10, 11, 12, 13, 22, 23, 24, 25, 26, 27] as const
export function kumbhaChakraGood(sunNak: number, moonNak: number): boolean {
  return (KUMBHA_GOOD as readonly number[]).includes(count27(sunNak % 27, moonNak % 27))
}

/** Door-making: 1–4, 7–10, 13–16, 19–22 from Sun are good. */
export const DOOR_SUN_COUNTS = [1, 2, 3, 4, 7, 8, 9, 10, 13, 14, 15, 16, 19, 20, 21, 22] as const
export function doorSunCountGood(sunNak: number, moonNak: number): boolean {
  return (DOOR_SUN_COUNTS as readonly number[]).includes(count27(sunNak % 27, moonNak % 27))
}

/**
 * Digdwara: naks that fall in the door's direction.
 * East Kritika–Ashlesha (2–8); South Magha–Vishakha (9–15);
 * West Anuradha–Shravana (16–21); North Dhanishtha–Bharani (22–26,0,1).
 */
export function digdwaraNaks(door: Cardinal): readonly number[] {
  switch (door) {
    case 'east': return [2, 3, 4, 5, 6, 7, 8]
    case 'south': return [9, 10, 11, 12, 13, 14, 15]
    case 'west': return [16, 17, 18, 19, 20, 21]
    case 'north': return [22, 23, 24, 25, 26, 0, 1]
  }
}

/** For construction start: avoid 7 naks starting Kritika (east/west door) or Magha (N/S). */
export function constructionDoorAvoidNaks(door: Cardinal): readonly number[] {
  if (door === 'east' || door === 'west') {
    // 7 from Kritika and 7 from Anuradha (purastha / pristhastha)
    return [2, 3, 4, 5, 6, 7, 8, 16, 17, 18, 19, 20, 21]
  }
  // 7 from Magha and 7 from Dhanishtha
  return [9, 10, 11, 12, 13, 14, 15, 22, 23, 24, 25, 26, 0, 1]
}

/**
 * Door-facing tithi ranges (paksha-aware raw tithi 1–30):
 * East: Krishna 9–Shukla 14 → 24–30 and 1–14
 * South: Amavasya–Krishna 8 → 30 and 16–23
 * West: Shukla 9–Krishna 14 → 9–14 and 16–29
 * North: Purnima–Shukla 8 → 15 and 1–8
 */
export function doorTithiGood(door: Cardinal, tithi: number): boolean {
  const t = tithi === 30 ? 30 : tithi
  switch (door) {
    case 'east': return (t >= 24 && t <= 30) || (t >= 1 && t <= 14)
    case 'south': return t === 30 || (t >= 16 && t <= 23)
    case 'west': return (t >= 9 && t <= 14) || (t >= 16 && t <= 29)
    case 'north': return t === 15 || (t >= 1 && t <= 8)
  }
}

/** Preferred lunar months (0 = Chaitra) for construction by door axis. */
export function constructionDoorMonths(door: Cardinal): readonly number[] {
  // Phalguna(11), Shravana(3), Pausa(9) for E/W; Vaishakha(1), Margashirsha(8) for N/S
  return door === 'east' || door === 'west' ? [11, 3, 9] : [1, 8]
}

/** Griha Pravesha months: Magha(10), Phalguna(11), Vaishakha(1), Jyeshtha(2). */
export const PRAVESHA_MONTHS = [10, 11, 1, 2] as const
/** Old-house entry months: + Margashirsha(8), Kartika(7), Shravana(3). */
export const OLD_PRAVESHA_MONTHS = [1, 2, 10, 11, 8, 7, 3] as const

/**
 * Sun houses from Griha-Pravesha lagna by door:
 * East 8–12; South 5–9; West 2–6; North 11,12,1,2,3.
 */
export function praveshaSunHouses(door: Cardinal): readonly number[] {
  switch (door) {
    case 'east': return [8, 9, 10, 11, 12]
    case 'south': return [5, 6, 7, 8, 9]
    case 'west': return [2, 3, 4, 5, 6]
    case 'north': return [11, 12, 1, 2, 3]
  }
}

/** Tithi class by door: Poornima/Nanda/Bhadra/Jaya paksha numbers. */
export function praveshaDoorTithiClass(door: Cardinal): readonly number[] {
  switch (door) {
    case 'east': return [5, 10, 15] // Poornima class
    case 'south': return [1, 6, 11] // Nanda
    case 'west': return [2, 7, 12] // Bhadra
    case 'north': return [3, 8, 13] // Jaya
  }
}

/** Cardinal + inter-cardinal room placement (Essentials). */
export const ROOM_LAYOUT: Readonly<Record<string, string>> = {
  ne: 'temple',
  east: 'bath',
  se: 'kitchen',
  south: 'bedroom',
  sw: 'bedroomMaster',
  west: 'dining',
  nw: 'grain',
  north: 'store',
  'east-se': 'milk',
  'se-south': 'ghee',
  'south-sw': 'toilet',
  'sw-west': 'study',
  'west-nw': 'weeping',
  'nw-north': 'bedroomExtra',
  'north-ne': 'medicine',
  'ne-east': 'storeExtra',
}

/** Well / hand-pump: good in East, NE, North, West. */
export const WELL_GOOD_DIRS = ['east', 'ne', 'north', 'west'] as const

/**
 * Village / locality nine parts: natal Moon signs that should avoid each sector.
 * `center` = central portion; others are 8 directions.
 */
export const VILLAGE_AVOID: Readonly<Record<string, readonly number[]>> = {
  center: [2, 5, 10, 3], // Taurus, Leo, Capricorn, Gemini
  east: [8], // Scorpio
  se: [12], // Pisces
  south: [6], // Virgo
  sw: [4], // Cancer
  west: [9], // Sagittarius
  nw: [7], // Libra
  north: [1], // Aries
  ne: [11], // Aquarius
}

/**
 * Auspicious main-gate direction from natal Moon sign (watery → E, earthy → S,
 * airy → W, fiery → N). Alternate classical list also encoded as `alt`.
 */
export function doorByNatalMoon(moonSign: number): { primary: Cardinal; alt: Cardinal } {
  if ([4, 8, 12].includes(moonSign)) return { primary: 'east', alt: 'east' } // 5/8/12 alt: east for 5? book alt: East for 5/8/12
  if ([2, 6, 10].includes(moonSign)) return { primary: 'south', alt: 'south' }
  if ([3, 7, 11].includes(moonSign)) return { primary: 'west', alt: 'west' }
  return { primary: 'north', alt: 'north' }
}

/** Alternate: East for 5/8/12; South 4/6/10; West 3/7/9; North 1/2/11. */
export function doorByNatalMoonAlt(moonSign: number): Cardinal {
  if ([5, 8, 12].includes(moonSign)) return 'east'
  if ([4, 6, 10].includes(moonSign)) return 'south'
  if ([3, 7, 9].includes(moonSign)) return 'west'
  return 'north'
}

/** Solar-month day ≈ degrees into the Sun's sign (Sun ~1°/day). */
export function solarMonthDay(sunLon: number): number {
  return Math.floor(((sunLon % 360) + 360) % 360 % 30) + 1
}

export function earthSleepingBySankranti(sunLon: number): boolean {
  return (EARTH_SLEEP_SANKRANTI_DAYS as readonly number[]).includes(solarMonthDay(sunLon))
}

export function earthSleeping(sunLon: number, sunNak: number, moonNak: number): boolean {
  return earthSleepingBySankranti(sunLon) || earthSleepingBySunMoon(sunNak, moonNak)
}

/** Construction weekday–nakshatra result yogas (Ch.10). */
export type ConstructionPlanetYoga =
  | 'jupiterPower' | 'venusWealth' | 'marsFire' | 'mercuryHappiness' | 'saturnSpirits'

export function constructionPlanetYoga(
  vaar: number,
  planetNak: Partial<Record<string, number>>,
): ConstructionPlanetYoga | null {
  const ju = planetNak.Ju, ve = planetNak.Ve, ma = planetNak.Ma, me = planetNak.Me, sa = planetNak.Sa
  if (vaar === 4 && ju != null && [11, 20, 25, 3, 7, 4, 21, 8, 19].includes(ju)) return 'jupiterPower'
  if (vaar === 5 && ve != null && [0, 13, 15, 5, 22, 23].includes(ve)) return 'venusWealth'
  if (vaar === 2 && ma != null && [12, 7, 26, 9, 19, 18].includes(ma)) return 'marsFire'
  if (vaar === 3 && me != null && [0, 3, 11, 13, 12].includes(me)) return 'mercuryHappiness'
  if (vaar === 6 && sa != null && [24, 25, 17, 16, 14, 1].includes(sa)) return 'saturnSpirits'
  return null
}

/** Longevity / wealth yogas in construction lagna (planet → house). */
export type HouseYogaKind = 'longevity' | 'wealth'

export const HOUSE_LONGEVITY_YOGAS: readonly Readonly<Record<string, number>>[] = [
  { Ju: 1, Su: 6, Me: 7, Ve: 4, Sa: 3 },
  { Ve: 1, Su: 3, Ma: 6, Ju: 5 },
  { Ve: 1, Me: 10, Su: 11, Ju: 1 }, // Ju in kendra — check separately if Ju in 1/4/7/10
  { Ju: 4, Mo: 10, Ma: 11, Sa: 11 },
]

export const HOUSE_WEALTH_YOGAS: readonly { planet: string; house: number; dignity: 'exalted' }[] = [
  { planet: 'Ve', house: 1, dignity: 'exalted' },
  { planet: 'Ju', house: 4, dignity: 'exalted' },
  { planet: 'Sa', house: 11, dignity: 'exalted' },
]

/** Vama Swami lords by varna. */
export const VAMA_SWAMI: Readonly<Record<string, readonly string[]>> = {
  brahmin: ['Ve', 'Ju'],
  kshatriya: ['Su', 'Ma'],
  vaishya: ['Mo'],
  shudra: ['Me'],
  outcaste: ['Sa'],
}
