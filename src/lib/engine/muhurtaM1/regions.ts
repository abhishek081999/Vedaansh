// ─────────────────────────────────────────────────────────────
//  src/lib/engine/muhurtaM1/regions.ts
//  Regions named by Chapters 3 and 6 for rules that hold only there.
//  The boxes are deliberately rough (the book names rivers and old
//  regions, not borders); the UI fills the picker from them and the
//  user can change it.
// ─────────────────────────────────────────────────────────────

export const M1_REGIONS = [
  'madhyaDesha', 'punjabRivers', 'pushkar', 'maharashtra', 'gangaGodavari',
  'magadha', 'konkan', 'gauda', 'mumbai',
  // Chapter 6 (marriage)
  'northBengal', 'vindhyas', 'yamuna', 'hills',
] as const
export type M1Region = (typeof M1_REGIONS)[number]

/** [south, north, west, east] in degrees. */
type Box = readonly [number, number, number, number]

const BOXES: Readonly<Record<M1Region, readonly Box[]>> = {
  // Himalaya to the Vindhyas, the Saraswati (Rajasthan) to Prayag.
  madhyaDesha: [[22.8, 33.0, 69.5, 81.9]],
  // Banks of the Vyas, Ravi and Satluj.
  punjabRivers: [[29.6, 32.8, 73.8, 77.1]],
  // Pushkar / Ajmer area.
  pushkar: [[26.1, 26.9, 74.2, 75.1]],
  maharashtra: [[15.6, 22.1, 72.6, 80.9]],
  // South of the Ganga, north of the Godavari.
  gangaGodavari: [[17.5, 25.4, 73.0, 87.6]],
  // Southern Bihar.
  magadha: [[23.8, 25.5, 83.5, 87.6]],
  // Kanara, Ratnagiri, Kolaba, Thane: the western coastal strip.
  konkan: [[14.6, 20.3, 72.6, 74.1]],
  // Central Bengal and Orissa.
  gauda: [[19.0, 24.6, 84.0, 89.0]],
  mumbai: [[18.85, 19.35, 72.7, 73.15]],
  // Ch 6: Yuti counts only here (Malda to Darjeeling and Cooch Behar).
  northBengal: [[24.8, 27.3, 87.7, 89.9]],
  // Ch 6: Vedha is worst near the Vindhya range (Malwa to Mirzapur).
  vindhyas: [[21.8, 25.3, 74.5, 83.0]],
  // Ch 6: Jamitra counts on the Yamuna's banks: Doon valley, Delhi to Agra, Agra to Prayag.
  yamuna: [[29.8, 31.1, 77.2, 78.0], [26.8, 29.8, 76.8, 78.3], [25.2, 27.2, 78.0, 81.95]],
  // Ch 6: hill regions that also marry with the Sun in Libra (Himalayan states, Sikkim, the north-east hills).
  hills: [[29.3, 35.5, 74.0, 81.0], [26.6, 28.3, 88.0, 89.0], [23.0, 28.5, 91.5, 97.5]],
}

/** Regions a place falls in (it can be in several, e.g. Pushkar is in Madhya-desha). */
export function regionsAt(lat: number, lng: number): M1Region[] {
  return M1_REGIONS.filter(r => BOXES[r].some(([s, n, w, e]) => lat >= s && lat <= n && lng >= w && lng <= e))
}
