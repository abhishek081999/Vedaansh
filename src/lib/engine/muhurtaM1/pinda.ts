// ─────────────────────────────────────────────────────────────
//  src/lib/engine/muhurtaM1/pinda.ts
//  Muhurta M1 — Chapter 10 land assessment: Pinda (area) → Aaya,
//  house nakshatra, Vyaya, Dravya, Rina, age, Vaar / Tithi / Yoga.
//  Pure. Illustration: Pinda 1350 → Gardabh (6), Revati, Vyaya 3,
//  Dravya 12, Rina 4, age 120.
// ─────────────────────────────────────────────────────────────

export const AAYA_NAMES = [
  'dhwaja', 'dhumra', 'simha', 'swana', 'vrishabha', 'gardhapa', 'gaja', 'dhwansha',
] as const
export type AayaId = (typeof AAYA_NAMES)[number]

/** Benefic Aayas: Dhwaja, Simha, Vrishabha, Gaja (1, 3, 5, 7). */
export const BENEFIC_AAYA: readonly AayaId[] = ['dhwaja', 'simha', 'vrishabha', 'gaja']

export interface PindaResult {
  pinda: number
  aaya: AayaId
  aayaNumber: number
  aayaBenefic: boolean
  houseNak: number // 0–26 (remainder 0 → 26 Revati)
  vyaya: number
  aayaOverVyaya: boolean
  dravya: number
  rina: number
  dravyaOverRina: boolean
  age: number
  vaar: number // 0 = Sunday
  tithi: number // 1–15 (0 → 15)
  yoga: number // 1–27 (0 → 27 Vaidhriti)
  majorityBenefic: boolean
  points: { good: number; bad: number }
}

/** Remainder in 1..mod (0 maps to mod). */
function rem1(n: number, mod: number): number {
  const r = ((Math.floor(n) % mod) + mod) % mod
  return r === 0 ? mod : r
}

/**
 * Assess a rectangular plot. Length and width in Dhanusha;
 * Pinda = length × width (or pass `pinda` directly via length*width).
 */
export function assessPinda(length: number, width: number): PindaResult {
  const pinda = Math.round(length * width)
  const aayaNumber = rem1(pinda * 9, 8)
  const aaya = AAYA_NAMES[aayaNumber - 1]
  const aayaBenefic = (BENEFIC_AAYA as readonly string[]).includes(aaya)

  const houseNakRaw = rem1(pinda * 8, 27)
  const houseNak = houseNakRaw === 27 ? 26 : houseNakRaw - 1 // 0-based

  const vyaya = rem1(houseNakRaw, 8)
  const aayaOverVyaya = aayaNumber > vyaya

  const dravya = rem1(pinda * 8, 12)
  const rina = rem1(pinda * 3, 7)
  const dravyaOverRina = dravya > rina

  const age = rem1(pinda * 8, 120)

  const vaar = rem1(pinda * 9, 7) - 1 // 0 = Sunday
  const tithi = rem1(pinda * 8, 15)
  const yoga = rem1(pinda * 4, 27)

  let good = 0
  let bad = 0
  if (aayaBenefic) good++; else bad++
  if (aayaOverVyaya) good++; else bad++
  if (dravyaOverRina) good++; else bad++
  if (age >= 60) good++; else if (age < 30) bad++
  // Vaar: Thu(4) etc. treated mild; book says if day/tithi/yoga benefic
  if ([1, 3, 4, 5].includes(vaar)) good++; else if (vaar === 2) bad++
  if (![4, 9, 14].includes(tithi)) good++; else bad++
  if (![17, 19, 27].includes(yoga)) good++; else bad++

  return {
    pinda,
    aaya,
    aayaNumber,
    aayaBenefic,
    houseNak,
    vyaya,
    aayaOverVyaya,
    dravya,
    rina,
    dravyaOverRina,
    age,
    vaar,
    tithi,
    yoga,
    majorityBenefic: good > bad,
    points: { good, bad },
  }
}

/** Owner–house nakshatra notes (Ch.10). */
export function houseOwnerNakNotes(houseNak: number, ownerNak: number): {
  same: boolean
  houseBeforeOwner: boolean
} {
  const same = houseNak === ownerNak
  // House before owner: house is earlier in the cycle counting from Ashwini… with wrap — book: house should not be before owner's
  const houseBeforeOwner = houseNak < ownerNak
  return { same, houseBeforeOwner }
}
