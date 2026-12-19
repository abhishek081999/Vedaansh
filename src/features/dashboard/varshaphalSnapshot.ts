// ─────────────────────────────────────────────────────────────
//  src/features/dashboard/varshaphalSnapshot.ts
//  Pure helpers for the Workspace "This year" (Varshaphal) card:
//  which solar-return year is running, and the Varsha Lagna, Muntha
//  and Tajika yoga summary read from that year's chart.
// ─────────────────────────────────────────────────────────────

import type { ChartOutput, GrahaId, Rashi } from '@/types/astrology'
import type { TajikaYoga } from '@/lib/engine/tajika'

const SIGN_LORD: Record<number, GrahaId> = {
  1: 'Ma', 2: 'Ve', 3: 'Me', 4: 'Mo', 5: 'Su', 6: 'Me',
  7: 'Ve', 8: 'Ma', 9: 'Ju', 10: 'Sa', 11: 'Sa', 12: 'Ju',
}

const houseFrom = (rashi: number, from: number) => ((rashi - from + 12) % 12) + 1

/**
 * The calendar year whose solar return most likely started the running
 * year: this year once the birthday has passed, else last year. The Sun
 * returns within about a day of the birthday, so the card checks the
 * real return moment and steps back a year when it is still ahead.
 */
export function guessReturnYear(birthDate: string, now: Date): number {
  const [, m, d] = birthDate.split('-').map(Number)
  const y = now.getUTCFullYear()
  const birthdayThisYear = Date.UTC(y, (m || 1) - 1, d || 1)
  return now.getTime() >= birthdayThisYear ? y : y - 1
}

/** The return moment of a solar-return chart (the API casts it in UTC). */
export function returnMoment(sr: ChartOutput): number {
  const time = /^\d{2}:\d{2}$/.test(sr.meta.birthTime) ? `${sr.meta.birthTime}:00` : sr.meta.birthTime
  return Date.parse(`${sr.meta.birthDate}T${time}Z`)
}

export type MunthaTone = 'good' | 'mixed' | 'weak'

/** Muntha from the Varsha Lagna: 1, 2, 3, 9, 10, 11 favour the year; 4, 6, 7, 8, 12 strain it; 5 is mixed. */
export function munthaTone(house: number): MunthaTone {
  if ([1, 2, 3, 9, 10, 11].includes(house)) return 'good'
  if (house === 5) return 'mixed'
  return 'weak'
}

export interface VarshaphalSnapshot {
  returnYear: number
  /** Completed years of age as this solar year began. */
  age: number
  /** Return moment (ms) that began this year. */
  startedAt: number
  varshaLagna: Rashi
  /** Varsha Lagna counted from the natal Lagna. */
  varshaLagnaFromNatal: number
  muntha: Rashi
  munthaHouse: number
  munthaTone: MunthaTone
  munthaLord: GrahaId
  /** House of the Muntha lord in the year's chart (null if missing). */
  munthaLordHouse: number | null
  /** Chart-wide Ikkabala / Induvara, if formed. */
  yearYoga: 'Ikkabala' | 'Induvara' | null
  supportive: number
  adverse: number
}

export function varshaphalSnapshot(sr: ChartOutput, natalAscRashi: Rashi): VarshaphalSnapshot | null {
  const meta = sr.varshaphal
  const lagna = sr.lagnas?.ascRashi
  if (!meta || !lagna) return null
  const muntha = meta.munthaRashi as Rashi
  const munthaHouse = houseFrom(muntha, lagna)
  const munthaLord = SIGN_LORD[muntha]
  const lordRashi = sr.grahas.find(g => g.id === munthaLord)?.rashi
  const yogas = (meta.tajikaYogas ?? []) as TajikaYoga[]
  const chartWide = yogas.find(y => y.name === 'Ikkabala' || y.name === 'Induvara')
  const pairs = yogas.filter(y => y !== chartWide)
  return {
    returnYear: meta.returnYear,
    age: meta.completedAge,
    startedAt: returnMoment(sr),
    varshaLagna: lagna,
    varshaLagnaFromNatal: houseFrom(lagna, natalAscRashi),
    muntha,
    munthaHouse,
    munthaTone: munthaTone(munthaHouse),
    munthaLord,
    munthaLordHouse: lordRashi ? houseFrom(lordRashi, lagna) : null,
    yearYoga: chartWide ? (chartWide.name as 'Ikkabala' | 'Induvara') : null,
    supportive: pairs.filter(y => y.type === 'auspicious').length,
    adverse: pairs.filter(y => y.type === 'inauspicious').length,
  }
}
