// Extra tables for quick prashna (timing yogas, omens, nashta months, hora acts). Pure.
import type { GrahaId, Rashi } from '@/types/astrology'
import type { EngineLang } from './lang'
type T = { en: string; hi: string }
const t = (en: string, hi: string): T => ({ en, hi })
export const P = (x: T, lang: EngineLang) => (lang === 'hi' ? x.hi : x.en)
export const VISHA_TITHI_START_GHATI: (number|null)[] = [null, 15, 5, 8, 7, 7, 11, 4, 8, 7, 10, 3, 10, 12, 7, 8]
export const VISHA_NAK_START_GHATI: number[] = [50, 24, 30, 4, 14, 11, 30, 20, 32, 30, 20, 18, 22, 20, 14, 14, 10, 14, 20, 24, 20, 10, 10, 18, 16, 24, 30]
export const VISHA_VAAR_START_GHATI: number[] = [20, 2, 12, 10, 7, 5, 24]
export const USHNA_RANGES: Array<{ naks: number[]; from: number; to: number }> = [
  { naks: [0, 3, 6, 9, 12], from: 7.5, to: 15 },
  { naks: [4, 7, 10, 13], from: 55, to: 60 },
  { naks: [2, 5, 8, 11, 14], from: 21, to: 30 },
  { naks: [15, 18, 21, 24], from: 1, to: 8 },
  { naks: [16, 19, 22, 25], from: 52, to: 60 },
  { naks: [17, 20, 23, 26], from: 20, to: 30 },
]
export const DAGDHA_TITHI_BY_VAAR: number[] = [12, 11, 5, 2, 6, 8, 9]
export const MRITYU_TITHI_GROUP_BY_VAAR: Array<'nanda'|'bhadra'|'jaya'|'rikta'|'purna'> = ["nanda", "bhadra", "nanda", "jaya", "rikta", "bhadra", "purna"]
export const TITHI_GROUP: Record<string, Set<number>> = {
  nanda: new Set([1, 6, 11]),
  bhadra: new Set([2, 7, 12]),
  jaya: new Set([3, 8, 13]),
  rikta: new Set([4, 9, 14]),
  purna: new Set([5, 10, 15]),
}
export const DAGDHA_NAK_BY_VAAR: number[] = [1, 13, 20, 22, 11, 17, 26]
export const MRITYU_NAK_BY_VAAR: number[] = [9, 15, 5, 18, 23, 3, 19]
export const AMRIT_NAK_BY_VAAR: number[] = [12, 4, 0, 16, 7, 26, 3]
export const SIDDHI_TITHI_BY_VAAR: Array<Set<number>|null> = [
  null,
  null,
  new Set([3, 8, 13]),
  new Set([2, 7, 12]),
  new Set([5, 10, 15]),
  new Set([1, 6, 11]),
  new Set([4, 9, 14]),
]
export const SARVARTHA_NAK_BY_VAAR: Array<Set<number>> = [
  new Set([7, 8, 11, 12, 18, 20, 25]),
  new Set([3, 4, 7, 16, 21]),
  new Set([2, 8, 25]),
  new Set([2, 3, 4, 12, 16]),
  new Set([0, 6, 7, 16, 26]),
  new Set([0, 6, 16, 21, 26]),
  new Set([3, 14, 21]),
]
export const HORA_SPECIAL_ACTS: Record<string, T> = {
  Su: t("Gains and acts of accumulation", "\u0932\u093e\u092d \u0914\u0930 \u0938\u0902\u091a\u092f \u0915\u0930\u094d\u092e"),
  Mo: t("Any type of work", "\u0915\u093f\u0938\u0940 \u092d\u0940 \u092a\u094d\u0930\u0915\u093e\u0930 \u0915\u093e \u0915\u093e\u092e"),
  Me: t("Any type of work", "\u0915\u093f\u0938\u0940 \u092d\u0940 \u092a\u094d\u0930\u0915\u093e\u0930 \u0915\u093e \u0915\u093e\u092e"),
  Ma: t("War, dispute, fight", "\u092f\u0941\u0926\u094d\u0927, \u0935\u093f\u0935\u093e\u0926, \u0932\u0921\u093c\u093e\u0908"),
  Ju: t("Marriage", "\u0935\u093f\u0935\u093e\u0939"),
  Ve: t("Travel", "\u092f\u093e\u0924\u094d\u0930\u093e"),
  Sa: t("To be avoided", "\u0924\u094d\u092f\u093e\u091c\u094d\u092f"),
}
export const PLANET_SEASON_KEY: Partial<Record<GrahaId, string>> = {
  Su: 'grishma',
  Mo: 'varsha',
  Ma: 'grishma',
  Me: 'sharad',
  Ju: 'hemant',
  Ve: 'vasanta',
  Sa: 'shishir',
}
export const SEASON_SUN_SIGNS: Record<string, Rashi[]> = {
  vasanta: [12, 1] as Rashi[],
  grishma: [2, 3] as Rashi[],
  varsha: [4, 5] as Rashi[],
  sharad: [6, 7] as Rashi[],
  hemant: [8, 9] as Rashi[],
  shishir: [10, 11] as Rashi[],
}
export const MONTH_BY_SUN: Record<number, T> = {
  1: t("Chaitra", "\u091a\u0948\u0924\u094d\u0930"),
  2: t("Vaishakha", "\u0935\u0948\u0936\u093e\u0916"),
  3: t("Jyeshtha", "\u091c\u094d\u092f\u0947\u0937\u094d\u0920"),
  4: t("Ashadha", "\u0906\u0937\u093e\u0922\u093c"),
  5: t("Shravana", "\u0936\u094d\u0930\u093e\u0935\u0923"),
  6: t("Bhadrapada", "\u092d\u093e\u0926\u094d\u0930\u092a\u0926"),
  7: t("Ashvina", "\u0906\u0936\u094d\u0935\u093f\u0928"),
  8: t("Kartika", "\u0915\u093e\u0930\u094d\u0924\u093f\u0915"),
  9: t("Margashirsha", "\u092e\u093e\u0930\u094d\u0917\u0936\u0940\u0930\u094d\u0937"),
  10: t("Pausha", "\u092a\u094c\u0937"),
  11: t("Magha", "\u092e\u093e\u0918"),
  12: t("Phalguna", "\u092b\u093e\u0932\u094d\u0917\u0941\u0928"),
}
export const OMEN_AUSPICIOUS: T[] = [
  t("Sight of monkey, horse, bear, elephant and their sounds", "\u0935\u093e\u0928\u0930, \u0905\u0936\u094d\u0935, \u092d\u093e\u0932\u0942, \u0939\u093e\u0925\u0940 \u0914\u0930 \u0909\u0928\u0915\u0940 \u0927\u094d\u0935\u0928\u093f"),
  t("Cooked rice, milk, porridge, wine; odd-numbered animals; famous person; brahmin; gems; honey; ghee; scents; gentle breeze", "\u092a\u0915\u093e \u091a\u093e\u0935\u0932, \u0926\u0942\u0927, \u0916\u0940\u0930, \u092e\u0926\u093f\u0930\u093e; \u0935\u093f\u0937\u092e \u0938\u0902\u0916\u094d\u092f\u093e \u092a\u0936\u0941; \u092a\u094d\u0930\u0938\u093f\u0926\u094d\u0927 \u091c\u0928; \u092c\u094d\u0930\u093e\u0939\u094d\u092e\u0923; \u0930\u0924\u094d\u0928; \u092e\u0927\u0941; \u0918\u0940; \u0938\u0941\u0917\u0902\u0927; \u092e\u0902\u0926 \u092a\u0935\u0928"),
  t("Sneezing before eating, dressing, sleep, study or sowing", "\u092d\u094b\u091c\u0928, \u0935\u0938\u094d\u0924\u094d\u0930, \u0928\u093f\u0926\u094d\u0930\u093e, \u0936\u093f\u0915\u094d\u0937\u093e \u092f\u093e \u092c\u0941\u0906\u0908 \u0938\u0947 \u092a\u0939\u0932\u0947 \u091b\u0940\u0902\u0915"),
  t("Sound of flute, conch, cows", "\u0935\u0947\u0923\u0941, \u0936\u0902\u0916, \u0917\u094c\u0913\u0902 \u0915\u0940 \u0927\u094d\u0935\u0928\u093f"),
  t("Querist calm without restless movement", "\u092a\u094d\u0930\u0936\u094d\u0928\u0915\u0930\u094d\u0924\u093e \u0936\u093e\u0902\u0924, \u092c\u093f\u0928\u093e \u091a\u0902\u091a\u0932\u0924\u093e"),
  t("Sweet pleasant sounds; calm; someone carrying pleasant articles", "\u092e\u0927\u0941\u0930 \u0927\u094d\u0935\u0928\u093f; \u0936\u093e\u0902\u0924\u093f; \u0930\u092e\u094d\u092f \u0935\u0938\u094d\u0924\u0941\u090f\u0901 \u0932\u0947 \u091c\u093e\u0924\u093e \u0915\u094b\u0908"),
  t("White or sober dress \u2014 prosperity", "\u0936\u094d\u0935\u0947\u0924 \u092f\u093e \u0938\u094c\u092e\u094d\u092f \u0935\u0938\u094d\u0924\u094d\u0930 \u2014 \u0938\u092e\u0943\u0926\u094d\u0927\u093f"),
  t("Cat on the left; cow with food in mouth", "\u092c\u093e\u0908\u0902 \u0913\u0930 \u092c\u093f\u0932\u094d\u0932\u0940; \u092e\u0941\u0901\u0939 \u092e\u0947\u0902 \u0905\u0928\u094d\u0928 \u0932\u093f\u092f\u0947 \u0917\u093e\u092f"),
  t("Touching mirror, betel, flowers, gold; bringing these to the astrologer", "\u0926\u0930\u094d\u092a\u0923, \u092a\u093e\u0928, \u092a\u0941\u0937\u094d\u092a, \u0938\u094d\u0935\u0930\u094d\u0923 \u0938\u094d\u092a\u0930\u094d\u0936; \u091c\u094d\u092f\u094b\u0924\u093f\u0937\u0940 \u0915\u0947 \u092a\u093e\u0938 \u0932\u093e\u0928\u093e"),
]
export const OMEN_INAUSPICIOUS: T[] = [
  t("Snake, owl, lizard, alligator, donkey, cat; shrill animal cries", "\u0938\u0930\u094d\u092a, \u0909\u0932\u094d\u0932\u0942, \u091b\u093f\u092a\u0915\u0932\u0940, \u092e\u0917\u0930, \u0917\u0930\u094d\u0926\u092d, \u092c\u093f\u0932\u094d\u0932\u0940; \u0924\u0940\u0916\u0940 \u092a\u0936\u0941 \u0927\u094d\u0935\u0928\u093f"),
  t("Dung, salt, ashes, charcoal, black gram, mustard, firewood, storm, lightning", "\u0935\u093f\u0937\u094d\u0920\u093e, \u0932\u0935\u0923, \u0930\u093e\u0916, \u0915\u094b\u092f\u0932\u093e, \u0909\u0921\u093c\u0926, \u0938\u0930\u0938\u094b\u0902, \u0908\u0902\u0927\u0928, \u0924\u0942\u092b\u093e\u0928, \u092c\u093f\u091c\u0932\u0940"),
  t("Sneezing at the start of work (generally inauspicious)", "\u0915\u093e\u092e \u0906\u0930\u0902\u092d \u092a\u0930 \u091b\u0940\u0902\u0915 (\u0938\u093e\u092e\u093e\u0928\u094d\u092f\u0924\u0903 \u0905\u0936\u0941\u092d)"),
  t("Sound of crows, donkeys, buffaloes", "\u0915\u093e\u0915, \u0917\u0930\u094d\u0926\u092d, \u092e\u0939\u093f\u0937 \u0927\u094d\u0935\u0928\u093f"),
  t("Querist uneasy, shaking foot or leg", "\u092a\u094d\u0930\u0936\u094d\u0928\u0915\u0930\u094d\u0924\u093e \u0905\u0936\u093e\u0902\u0924, \u092a\u0948\u0930 \u0939\u093f\u0932\u093e\u0924\u093e"),
  t("Object falls; loud talk, scolding; someone with footwear or red flowers", "\u0935\u0938\u094d\u0924\u0941 \u0917\u093f\u0930\u0947; \u0915\u0920\u094b\u0930 \u0935\u091a\u0928; \u091c\u0942\u0924\u093e \u092f\u093e \u0932\u093e\u0932 \u092a\u0941\u0937\u094d\u092a \u0932\u0947\u0915\u0930 \u0915\u094b\u0908"),
  t("Dirty/torn dress; red or black colours \u2014 sorrow", "\u0917\u0902\u0926\u0947/\u092b\u091f\u0947 \u0935\u0938\u094d\u0924\u094d\u0930; \u0932\u093e\u0932 \u092f\u093e \u0915\u0943\u0937\u094d\u0923 \u0930\u0902\u0917 \u2014 \u0936\u094b\u0915"),
  t("Cat jumps over sleeper; cat smells feet; dog with bone; lizard at query", "\u0938\u094b\u090f \u092a\u0930 \u092c\u093f\u0932\u094d\u0932\u0940 \u0915\u0942\u0926\u0947; \u092a\u0948\u0930 \u0938\u0942\u0901\u0918\u0947; \u0939\u0921\u094d\u0921\u0940 \u0932\u093f\u092f\u0947 \u0915\u0941\u0924\u094d\u0924\u093e; \u091b\u093f\u092a\u0915\u0932\u0940"),
  t("Touching ashes, knife, sword, rope; empty-handed approach", "\u0930\u093e\u0916, \u091b\u0941\u0930\u0940, \u0924\u0932\u0935\u093e\u0930, \u0930\u0938\u094d\u0938\u0940 \u0938\u094d\u092a\u0930\u094d\u0936; \u0916\u093e\u0932\u0940 \u0939\u093e\u0925 \u0906\u0928\u093e"),
]
export const OMEN_ILLNESS: { cure: T[]; noCure: T[] } = {
  cure: [t("Living being nearby", "\u0928\u093f\u0915\u091f \u091c\u0940\u0935"),t("Sneezing just before medicine (except cough/cold)", "\u0914\u0937\u0927\u093f \u0938\u0947 \u0920\u0940\u0915 \u092a\u0939\u0932\u0947 \u091b\u0940\u0902\u0915 (\u0915\u093e\u0938 \u091b\u094b\u0921\u093c\u0915\u0930)")],
  noCure: [t("Red flowers, curd, fire, new cloth (cremation articles)", "\u0932\u093e\u0932 \u092a\u0941\u0937\u094d\u092a, \u0926\u0939\u0940, \u0905\u0917\u094d\u0928\u093f, \u0928\u092f\u093e \u0935\u0938\u094d\u0924\u094d\u0930"),t("Vessels fall and break", "\u092a\u093e\u0924\u094d\u0930 \u0917\u093f\u0930\u0915\u0930 \u091f\u0942\u091f\u0947\u0902"),t("Query at sunset with sky suddenly red or dark", "\u0938\u0942\u0930\u094d\u092f\u093e\u0938\u094d\u0924 \u092a\u0930 \u0906\u0915\u093e\u0936 \u0905\u091a\u093e\u0928\u0915 \u0932\u093e\u0932/\u0905\u0901\u0927\u0947\u0930\u093e")],
}
export const OMEN_MARRIAGE: { good: T[]; bad: T[] } = {
  good: [t("A pair of articles or two persons arrive", "\u092f\u0941\u0917\u094d\u092e \u0935\u0938\u094d\u0924\u0941\u090f\u0901 \u092f\u093e \u0926\u094b \u091c\u0928 \u0906\u090f\u0901"),t("Touches head/chest or joins both hands", "\u0938\u093f\u0930/\u0935\u0915\u094d\u0937 \u0938\u094d\u092a\u0930\u094d\u0936 \u092f\u093e \u0926\u094b\u0928\u094b\u0902 \u0939\u093e\u0925 \u091c\u0941\u0921\u093c\u0947"),t("Mirror with handle, white flowers, silver, two birds", "\u0939\u0924\u094d\u0925\u0947 \u0935\u093e\u0932\u093e \u0926\u0930\u094d\u092a\u0923, \u0936\u094d\u0935\u0947\u0924 \u092a\u0941\u0937\u094d\u092a, \u0930\u091c\u0924, \u0926\u094b \u092a\u0915\u094d\u0937\u0940"),t("Man with two women or woman with two men \u2014 remarriage", "\u090f\u0915 \u092a\u0941\u0930\u0941\u0937 \u0926\u094b \u0938\u094d\u0924\u094d\u0930\u093f\u092f\u094b\u0902 \u0938\u0939\u093f\u0924 \u092f\u093e \u0909\u0932\u094d\u091f\u093e \u2014 \u092a\u0941\u0928\u0930\u094d\u0935\u093f\u0935\u093e\u0939")],
  bad: [t("Two arrive together then leave apart", "\u0926\u094b \u0938\u093e\u0925 \u0906\u090f\u0901 \u092b\u093f\u0930 \u0905\u0932\u0917 \u091c\u093e\u090f\u0901"),t("Touches knees or feet", "\u0918\u0941\u091f\u0928\u0947 \u092f\u093e \u092a\u0948\u0930 \u0938\u094d\u092a\u0930\u094d\u0936"),t("Red flowers \u2014 delay; blood, quarrel, corpse \u2014 trouble", "\u0932\u093e\u0932 \u092a\u0941\u0937\u094d\u092a \u2014 \u0935\u093f\u0932\u0902\u092c; \u0930\u0915\u094d\u0924, \u0915\u0932\u0939, \u0936\u0935 \u2014 \u0915\u0937\u094d\u091f"),t("Finger in crevice, mating animals, digging, sawing \u2014 character doubt", "\u0926\u0930\u093e\u0930 \u092e\u0947\u0902 \u0905\u0901\u0917\u0941\u0932\u0940, \u092e\u0948\u0925\u0941\u0928 \u092a\u0936\u0941, \u0916\u0941\u0926\u093e\u0908, \u0906\u0930\u093e \u2014 \u091a\u0930\u093f\u0924\u094d\u0930 \u0938\u0902\u0926\u0947\u0939")],
}
export const OMEN_CHILDREN: { good: T[]; bad: T[] } = {
  good: [t("Child, pregnant woman, baby in lap, toys, books, clothes, ornaments", "\u092c\u093e\u0932\u0915, \u0917\u0930\u094d\u092d\u0935\u0924\u0940, \u0917\u094b\u0926 \u0936\u093f\u0936\u0941, \u0916\u093f\u0932\u094c\u0928\u0947, \u092a\u0941\u0938\u094d\u0924\u0915, \u0935\u0938\u094d\u0924\u094d\u0930, \u0906\u092d\u0942\u0937\u0923"),t("Touch of nose, arm or fingers", "\u0928\u093e\u0938\u093f\u0915\u093e, \u092d\u0941\u091c \u092f\u093e \u0905\u0901\u0917\u0941\u0932\u0940 \u0938\u094d\u092a\u0930\u094d\u0936")],
  bad: [t("Barren talk, empty vessels, withered flowers", "\u092c\u0902\u0927\u094d\u092f\u093e \u092c\u093e\u0924, \u0930\u093f\u0915\u094d\u0924 \u092a\u093e\u0924\u094d\u0930, \u092e\u0941\u0930\u091d\u093e\u090f \u092a\u0941\u0937\u094d\u092a")],
}
export const EKARGALA_OFFSETS = [0, 1, 6, 9, 10, 13, 15, 17, 19] as const

/** Ghati (0–60) through a limb from elapsed fraction 0–1. */
export const fracToGhati = (frac: number) => Math.max(0, Math.min(59.999, frac * 60))
export function inVishaWindow(startGhati: number, ghati: number, width = 4) {
  const a = startGhati, b = startGhati + width
  return ghati >= a && ghati < b
}
export function ushnaHit(nak: number, ghati: number) {
  return USHNA_RANGES.some(r => r.naks.includes(nak) && ghati >= r.from && ghati < r.to)
}

/** 0-based ekargala nakshatra set from Sun longitude. */
export function ekargalaNaks(sunLon: number): Set<number> {
  const rem = ((360 - ((sunLon % 360) + 360) % 360) % 360)
  const base = Math.floor(rem / (360 / 27)) % 27
  return new Set(EKARGALA_OFFSETS.map(o => (base + o) % 27))
}

/** Vishti/bhadra halves: tithi 1–30, frac 0–1 through the tithi. */
export function isBhadra(tithi: number, frac: number): boolean {
  const first = new Set([8, 15, 22, 29])
  const second = new Set([4, 11, 18, 25])
  if (first.has(tithi) && frac < 0.5) return true
  if (second.has(tithi) && frac >= 0.5) return true
  return false
}

/** ~16 ghatis (6h20m) either side of solar ingress ≈ 0.264°. */
export function nearSankranti(sunDegInSign: number, lim = 0.264): boolean {
  return sunDegInSign < lim || sunDegInSign > 30 - lim
}

export function nashtaMonthSign(seasonKey: string, withinDrekDeg: number): Rashi | null {
  const signs = SEASON_SUN_SIGNS[seasonKey]
  if (!signs) return null
  const half = withinDrekDeg < 5 ? 0 : 1
  return signs[half]
}

/** Days elapsed in the month-sign from dreshkona progress (1° ≈ 3 days). */
export function nashtaDaysElapsed(withinDrekDeg: number): number {
  return withinDrekDeg * 3
}
