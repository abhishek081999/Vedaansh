// ─────────────────────────────────────────────────────────────
//  src/lib/engine/finance/dravya.ts
//  Commodities of the twelve signs (Brihat Samhita, Dravya-nishchaya,
//  41.2–41.8) and the solar-month storage rules (Arghakanda, 42.2–42.12),
//  as data. Verse numbers follow N. Chidambaram Iyer's translation.
//
//  Each article sits in one of ten groups so the market calendar can
//  show a handful of rows; the group is ours, the sign assignment is
//  the text's.
// ─────────────────────────────────────────────────────────────

export type CommodityGroup =
  | 'grains'
  | 'pulses'
  | 'cloth'
  | 'gold'
  | 'metals'
  | 'gems'
  | 'liquids'
  | 'produce'
  | 'livestock'
  | 'other'

export const COMMODITY_GROUPS: readonly CommodityGroup[] = ['grains', 'pulses', 'cloth', 'gold', 'metals', 'gems', 'liquids', 'produce', 'livestock', 'other']

export interface Commodity {
  /** Stable id. */
  id: string
  /** English name, as in the translation (lightly modernised). */
  en: string
  group: CommodityGroup
}

const C = (id: string, en: string, group: CommodityGroup): Commodity => ({ id, en, group })

export interface SignDravya {
  sign: number
  /** Verse in Brihat Samhita chapter 41. */
  verse: string
  items: Commodity[]
}

export const SIGN_DRAVYA: Record<number, SignDravya> = {
  1: { sign: 1, verse: '41.2', items: [
    C('woollen-cloth', 'Cotton and woollen cloth', 'cloth'), C('goat-hair-cloth', 'Goat-hair cloth', 'cloth'),
    C('beans', 'Beans', 'pulses'), C('wheat', 'Wheat', 'grains'), C('resin', 'Resin', 'produce'),
    C('barley', 'Barley', 'grains'), C('dry-crops', 'Dry-land crops', 'grains'), C('gold', 'Gold', 'gold'),
  ] },
  2: { sign: 2, verse: '41.3', items: [
    C('clothes', 'Clothes', 'cloth'), C('flowers', 'Flowers', 'produce'), C('wheat', 'Wheat', 'grains'),
    C('rice', 'Rice', 'grains'), C('barley', 'Barley', 'grains'), C('buffalo', 'Buffaloes', 'livestock'), C('cows', 'Cows', 'livestock'),
  ] },
  3: { sign: 3, verse: '41.3', items: [
    C('autumn-crops', 'Autumn crops', 'grains'), C('creepers', 'Creepers', 'produce'), C('lily-root', 'Lily root', 'produce'), C('cotton', 'Cotton', 'cloth'),
  ] },
  4: { sign: 4, verse: '41.4', items: [
    C('kodrava', 'Kodo millet', 'grains'), C('plantains', 'Plantains', 'produce'), C('durva', 'Durva grass', 'produce'),
    C('fruits', 'Fruits', 'produce'), C('roots', 'Roots', 'produce'), C('leaves', 'Leaves', 'produce'), C('bark', 'Bark', 'produce'),
  ] },
  5: { sign: 5, verse: '41.4', items: [
    C('food-grains', 'Food grains', 'grains'), C('juices', 'Juices', 'liquids'), C('hides', 'Hides and skins', 'livestock'), C('jaggery', 'Jaggery', 'liquids'),
  ] },
  6: { sign: 6, verse: '41.5', items: [
    C('flax', 'Flax', 'cloth'), C('barley', 'Barley', 'grains'), C('horse-gram', 'Horse gram', 'pulses'),
    C('wheat', 'Wheat', 'grains'), C('kidney-beans', 'Kidney beans', 'pulses'), C('nishpava', 'Field beans', 'pulses'),
  ] },
  7: { sign: 7, verse: '41.5', items: [
    C('black-gram', 'Black gram', 'pulses'), C('barley', 'Barley', 'grains'), C('wheat', 'Wheat', 'grains'), C('mustard', 'Mustard seed', 'pulses'),
  ] },
  8: { sign: 8, verse: '41.6', items: [
    C('sugarcane', 'Sugarcane', 'liquids'), C('wet-grains', 'Paddy and wet crops', 'grains'), C('metals', 'Metals', 'metals'), C('woollen-cloth', 'Woollen cloth', 'cloth'),
  ] },
  9: { sign: 9, verse: '41.6', items: [
    C('horses', 'Horses', 'livestock'), C('salt', 'Salt', 'liquids'), C('clothes', 'Cloth', 'cloth'),
    C('weapons', 'Weapons', 'metals'), C('sesame', 'Sesame', 'pulses'), C('roots', 'Roots', 'produce'),
  ] },
  10: { sign: 10, verse: '41.7', items: [
    C('trees', 'Trees and shrubs', 'produce'), C('wet-grains', 'Paddy and wet crops', 'grains'), C('sugarcane', 'Sugarcane', 'liquids'),
    C('gold', 'Gold', 'gold'), C('lead', 'Lead', 'metals'),
  ] },
  11: { sign: 11, verse: '41.7', items: [
    C('water-fruits', 'Water-grown fruits and flowers', 'produce'), C('gems', 'Gems', 'gems'), C('assorted', 'Assorted wares', 'other'),
  ] },
  12: { sign: 12, verse: '41.8', items: [
    C('pearls', 'Pearls and shells', 'gems'), C('water-products', 'Water products', 'other'), C('diamonds', 'Diamonds', 'gems'),
    C('oils', 'Oils', 'liquids'), C('fish', 'Fish', 'livestock'),
  ] },
}

/** Signs whose articles fall in a group, with how many articles each gives it. */
export function groupSigns(group: CommodityGroup): { sign: number; count: number }[] {
  const out: { sign: number; count: number }[] = []
  for (let s = 1; s <= 12; s++) {
    const count = SIGN_DRAVYA[s].items.filter(i => i.group === group).length
    if (count) out.push({ sign: s, count })
  }
  return out
}

export interface StorageRule {
  /** Sun's sign. */
  sun: number
  verse: string
  items: Commodity[]
  /** Months to hold before selling; null when the verse gives none. */
  sellAfterMonths: number | null
}

/** Arghakanda 42.2–42.12: what to store in each solar month, and when to sell. */
export const STORAGE_RULES: Record<number, StorageRule> = {
  1: { sun: 1, verse: '42.2', sellAfterMonths: null, items: [C('autumn-produce', 'Autumn produce', 'grains')] },
  2: { sun: 2, verse: '42.2', sellAfterMonths: 4, items: [C('wild-roots', 'Wild roots', 'produce'), C('fruits', 'Fruits', 'produce')] },
  3: { sun: 3, verse: '42.3', sellAfterMonths: 6, items: [C('juices', 'Juicy articles', 'liquids'), C('food-grains', 'Grains', 'grains')] },
  4: { sun: 4, verse: '42.4', sellAfterMonths: 2, items: [
    C('honey', 'Honey', 'liquids'), C('perfumes', 'Perfumes', 'other'), C('oils', 'Oil', 'liquids'), C('ghee', 'Ghee', 'liquids'), C('sugar', 'Sugar', 'liquids'),
  ] },
  5: { sun: 5, verse: '42.6', sellAfterMonths: 5, items: [
    C('gold', 'Gold', 'gold'), C('gems', 'Gems', 'gems'), C('hides', 'Leather', 'livestock'), C('armour', 'Armour', 'metals'),
    C('weapons', 'Weapons', 'metals'), C('pearls', 'Pearls', 'gems'), C('silver', 'Silver', 'metals'),
  ] },
  6: { sun: 6, verse: '42.7', sellAfterMonths: 6, items: [C('chowries', 'Yak-tail whisks', 'other'), C('donkeys', 'Donkeys', 'livestock'), C('camels', 'Camels', 'livestock'), C('horses', 'Horses', 'livestock')] },
  7: { sun: 7, verse: '42.8', sellAfterMonths: 6, items: [
    C('yarn', 'Yarn goods', 'cloth'), C('crystal', 'Crystal ware', 'gems'), C('golden-flowers', 'Gold-coloured flowers', 'produce'), C('food-grains', 'Grains', 'grains'),
  ] },
  8: { sun: 8, verse: '42.9', sellAfterMonths: 24, items: [C('lasting-fruits', 'Long-keeping fruits', 'produce'), C('roots', 'Roots', 'produce'), C('gems', 'Precious stones', 'gems')] },
  9: { sun: 9, verse: '42.10', sellAfterMonths: 6, items: [C('conch', 'Conch shells', 'gems'), C('coral', 'Coral', 'gems'), C('crystal', 'Crystal ware', 'gems'), C('pearls', 'Pearls', 'gems')] },
  10: { sun: 10, verse: '42.11', sellAfterMonths: 1, items: [C('iron', 'Iron and other metals', 'metals'), C('vessels', 'Vessels', 'metals'), C('food-grains', 'Grains', 'grains')] },
  11: { sun: 11, verse: '42.11', sellAfterMonths: 1, items: [C('iron', 'Iron and other metals', 'metals'), C('vessels', 'Vessels', 'metals'), C('food-grains', 'Grains', 'grains')] },
  12: { sun: 12, verse: '42.12', sellAfterMonths: 6, items: [C('roots', 'Roots', 'produce'), C('fruits', 'Fruits', 'produce'), C('vessels', 'Vessels', 'metals'), C('gems', 'Precious stones', 'gems')] },
}
