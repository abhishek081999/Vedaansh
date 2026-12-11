// ─────────────────────────────────────────────────────────────
//  src/lib/engine/yogas.ts
//  Graha Yoga detection — classical combinations
//  Reference: BPHS, Phaladeepika, Saravali, Jataka Parijata
//
//  Houses are Whole Sign (rashi from Lagna), matching the chart
//  UI and Parashari yoga definitions. Equal-degree bhava cusps
//  must NOT be used here — they disagree with what users see.
// ─────────────────────────────────────────────────────────────

import type { Gender, GrahaData, LagnaData } from '@/types/astrology'
import { assessAllNeechaBhanga } from '@/lib/engine/neechaBhanga'

// ── Types ─────────────────────────────────────────────────────

export type YogaCategory =
  | 'raja'        // Power, authority, status
  | 'dhana'       // Wealth, prosperity
  | 'mahapurusha' // Five great personality yogas
  | 'viparita'    // Reversal yogas
  | 'special'     // Gajakesari, Budhaditya, etc.
  | 'lunar'       // Moon-based yogas (Sunapha, Anapha, etc.)
  | 'nabhasa'     // Geometric/Shape yogas
  | 'malefic'     // Negative combinations
  | 'parivartana' // Exchange of lords

export interface YogaResult {
  name:        string
  sanskrit:    string
  category:    YogaCategory
  strength:    'strong' | 'moderate' | 'weak'
  planets:     string[]    // planet IDs involved
  houses:      number[]    // houses involved
  description: string
  effect:      string
}

// ── Helpers ───────────────────────────────────────────────────

/** Whole-sign house of a planet from Lagna (1–12). */
function wholeSignHouse(planetRashi: number, ascRashi: number): number {
  return ((planetRashi - ascRashi + 12) % 12) + 1
}

function getHouse(g: GrahaData, ascRashi: number): number {
  return wholeSignHouse(g.rashi, ascRashi)
}

/** Sign-count from A to B: 1 = same sign, 7 = opposition, etc. */
function signCount(fromRashi: number, toRashi: number): number {
  return ((toRashi - fromRashi + 12) % 12) + 1
}

function houseLord(house: number, ascRashi: number): string {
  const RASHI_LORD: Record<number, string> = {
    1: 'Ma', 2: 'Ve', 3: 'Me', 4: 'Mo', 5: 'Su', 6: 'Me',
    7: 'Ve', 8: 'Ma', 9: 'Ju', 10: 'Sa', 11: 'Sa', 12: 'Ju',
  }
  const rashi = ((ascRashi - 1 + house - 1) % 12) + 1
  return RASHI_LORD[rashi] ?? 'Su'
}

function isKendra(house: number): boolean {
  return [1, 4, 7, 10].includes(house)
}

function isTrikon(house: number): boolean {
  return [1, 5, 9].includes(house)
}

function isDusthana(house: number): boolean {
  return [6, 8, 12].includes(house)
}

function inSameHouse(a: GrahaData, b: GrahaData, ascRashi: number): boolean {
  return getHouse(a, ascRashi) === getHouse(b, ascRashi)
}

/**
 * Vedic drishti by whole-sign count (Parashara).
 * All grahas aspect the 7th; Mars 4/8; Jupiter 5/9; Saturn 3/10.
 */
function hasAspect(source: GrahaData, target: GrahaData): boolean {
  if (source.id === target.id) return false
  const diff = signCount(source.rashi, target.rashi)

  if (diff === 7) return true
  if (source.id === 'Ma' && (diff === 4 || diff === 8)) return true
  if (source.id === 'Ju' && (diff === 5 || diff === 9)) return true
  if (source.id === 'Sa' && (diff === 3 || diff === 10)) return true

  return false
}

function areAssociated(a: GrahaData, b: GrahaData, ascRashi: number): boolean {
  if (inSameHouse(a, b, ascRashi)) return true
  if (hasAspect(a, b) || hasAspect(b, a)) return true
  return false
}

/** True parivartana: each planet occupies a house the other lords. */
function isParivartana(
  a: GrahaData,
  b: GrahaData,
  ascRashi: number,
): boolean {
  const aHouse = getHouse(a, ascRashi)
  const bHouse = getHouse(b, ascRashi)
  return houseLord(aHouse, ascRashi) === b.id && houseLord(bHouse, ascRashi) === a.id
}

function jupiterSpoiled(ju: GrahaData): boolean {
  return ju.dignity === 'debilitated' || ju.isCombust || ju.dignity === 'enemy' || ju.dignity === 'great_enemy'
}

/** Shortest angular distance between two longitudes, 0–180. */
function angDist(a: number, b: number): number {
  const d = Math.abs(((a - b) % 360 + 360) % 360)
  return d > 180 ? 360 - d : d
}

const rashiOfLon = (lon: number) => Math.floor((((lon % 360) + 360) % 360) / 30) + 1

/** Whole-sign drishti of a graha onto a sign. */
function aspectsSign(g: GrahaData, rashi: number): boolean {
  const d = signCount(g.rashi, rashi)
  if (d === 7) return true
  if (g.id === 'Ma') return d === 4 || d === 8
  if (g.id === 'Ju') return d === 5 || d === 9
  if (g.id === 'Sa') return d === 3 || d === 10
  return false
}

const PLANET_LABEL: Record<string, string> = {
  Ma: 'Mars', Me: 'Mercury', Ju: 'Jupiter', Ve: 'Venus', Sa: 'Saturn',
}

// ── Pancha Mahapurusha Yogas ──────────────────────────────────
// Occurs when Ma/Me/Ju/Ve/Sa is in own sign or exaltation AND in kendra

function checkMahapurusha(grahas: GrahaData[], ascRashi: number): YogaResult[] {
  const yogas: YogaResult[] = []

  const configs: { id: string; name: string; sanskrit: string; effect: string }[] = [
    { id: 'Ma', name: 'Ruchaka',    sanskrit: 'रुचक',    effect: 'Warrior nature, physical strength, courage, leadership in military or police' },
    { id: 'Me', name: 'Bhadra',     sanskrit: 'भद्र',    effect: 'Sharp intellect, eloquence, expertise in trade, commerce and mathematics' },
    { id: 'Ju', name: 'Hamsa',      sanskrit: 'हंस',     effect: 'Wisdom, spirituality, teaching ability, pure character, respected by all' },
    { id: 'Ve', name: 'Malavya',    sanskrit: 'मालव्य', effect: 'Artistic talent, sensual pleasures, beauty, vehicles, luxurious life' },
    { id: 'Sa', name: 'Shasha',     sanskrit: 'शश',      effect: 'Power over masses, politics, working with land or natural resources' },
  ]

  for (const cfg of configs) {
    const g = grahas.find(gr => gr.id === cfg.id)
    if (!g) continue
    const house = getHouse(g, ascRashi)
    const inKendra = isKendra(house)
    const inOwnOrExalt = g.dignity === 'own' || g.dignity === 'moolatrikona' || g.dignity === 'exalted'

    if (inKendra && inOwnOrExalt) {
      yogas.push({
        name:        `${cfg.name} Yoga`,
        sanskrit:    `${cfg.sanskrit} योग`,
        category:    'mahapurusha',
        strength:    g.dignity === 'exalted' ? 'strong' : 'moderate',
        planets:     [cfg.id],
        houses:      [house],
        description: `${PLANET_LABEL[cfg.id] ?? cfg.id} in ${g.dignity} in house ${house} (kendra)`,
        effect:      cfg.effect,
      })
    }
  }
  return yogas
}

// ── Raja Yogas ────────────────────────────────────────────────
// Lords of kendra and trikona houses conjunct, aspect, or exchange

function checkRajaYogas(grahas: GrahaData[], lagnas: LagnaData): YogaResult[] {
  const yogas: YogaResult[] = []
  const ascRashi = lagnas.ascRashi ?? 1

  const kendraHouses = [1, 4, 7, 10]
  const trikonHouses = [1, 5, 9]

  for (const kh of kendraHouses) {
    for (const th of trikonHouses) {
      if (kh === 10 && th === 9) continue // reported as Dharma-Karmadhipati
      const kl = houseLord(kh, ascRashi)
      const tl = houseLord(th, ascRashi)
      if (kl === tl) continue

      const kg = grahas.find(g => g.id === kl)
      const tg = grahas.find(g => g.id === tl)
      if (!kg || !tg) continue

      const kHouse = getHouse(kg, ascRashi)
      const tHouse = getHouse(tg, ascRashi)

      let formed = false
      let desc = ''

      if (inSameHouse(kg, tg, ascRashi)) {
        formed = true
        desc = `${kl} (lord H${kh}) conjunct ${tl} (lord H${th}) in house ${kHouse}`
      } else if (isParivartana(kg, tg, ascRashi)) {
        formed = true
        desc = `${kl} (lord H${kh}) and ${tl} (lord H${th}) in Parivartana (H${kHouse} ⇄ H${tHouse})`
      } else if (areAssociated(kg, tg, ascRashi)) {
        formed = true
        desc = `${kl} (lord H${kh}) in house ${kHouse} associated by aspect with ${tl} (lord H${th}) in house ${tHouse}`
      }

      if (formed) {
        const strength = (isKendra(kHouse) || isTrikon(kHouse)) && (isKendra(tHouse) || isTrikon(tHouse))
          ? 'strong' : 'moderate'
        yogas.push({
          name:        'Raja Yoga',
          sanskrit:    'राज योग',
          category:    'raja',
          strength,
          planets:     [kl, tl],
          houses:      [kHouse, tHouse],
          description: desc,
          effect:      'Authority, power, rise in career and social status, leadership and recognition',
        })
      }
    }
  }

  return yogas
}

// ── Dhana Yogas ───────────────────────────────────────────────

function checkDhanaYogas(grahas: GrahaData[], lagnas: LagnaData): YogaResult[] {
  const yogas: YogaResult[] = []
  const ascRashi = lagnas.ascRashi ?? 1

  const wealthHouses = [2, 5, 9, 11]
  const wealthLords = wealthHouses.map(h => houseLord(h, ascRashi))

  for (let i = 0; i < wealthLords.length; i++) {
    for (let j = i + 1; j < wealthLords.length; j++) {
      const l1 = wealthLords[i], l2 = wealthLords[j]
      if (l1 === l2) continue
      const g1 = grahas.find(g => g.id === l1)
      const g2 = grahas.find(g => g.id === l2)
      if (!g1 || !g2) continue

      if (inSameHouse(g1, g2, ascRashi)) {
        const h = getHouse(g1, ascRashi)
        yogas.push({
          name:        'Dhana Yoga',
          sanskrit:    'धन योग',
          category:    'dhana',
          strength:    [2, 5, 9, 11].includes(h) ? 'strong' : 'moderate',
          planets:     [l1, l2],
          houses:      [h],
          description: `Lords of H${wealthHouses[i]} (${l1}) and H${wealthHouses[j]} (${l2}) conjunct in house ${h}`,
          effect:      'Wealth accumulation, financial prosperity, multiple income sources',
        })
      }
    }
  }

  return yogas.slice(0, 3)
}

// ── Special Yogas ─────────────────────────────────────────────

function checkSpecialYogas(grahas: GrahaData[], lagnas: LagnaData): YogaResult[] {
  const yogas: YogaResult[] = []
  const ascRashi = lagnas.ascRashi ?? 1

  const ju = grahas.find(g => g.id === 'Ju')
  const mo = grahas.find(g => g.id === 'Mo')
  const su = grahas.find(g => g.id === 'Su')
  const me = grahas.find(g => g.id === 'Me')
  const ve = grahas.find(g => g.id === 'Ve')
  const ma = grahas.find(g => g.id === 'Ma')

  // 1. Gajakesari — Jupiter in kendra from Moon (whole-sign)
  if (ju && mo) {
    const juH = getHouse(ju, ascRashi)
    const moH = getHouse(mo, ascRashi)
    const fromMoon = signCount(mo.rashi, ju.rashi)
    if ([1, 4, 7, 10].includes(fromMoon)) {
      const rel =
        fromMoon === 1 ? 'conjunct' :
        fromMoon === 4 ? 'in 4th from' :
        fromMoon === 7 ? 'opposite' :
        'in 10th from'
      yogas.push({
        name:        'Gajakesari Yoga',
        sanskrit:    'गजकेसरी योग',
        category:    'special',
        strength:    jupiterSpoiled(ju) ? 'weak'
          : (ju.dignity === 'exalted' || ju.dignity === 'own' || ju.dignity === 'moolatrikona') ? 'strong' : 'moderate',
        planets:     ['Ju', 'Mo'],
        houses:      [juH, moH],
        description: `Jupiter (H${juH}) ${rel} Moon (H${moH}) — kendra from Moon`,
        effect:      'Intelligence, fame, prosperity, long life, respected position in society',
      })
    } else if (isKendra(juH) && !jupiterSpoiled(ju)) {
      // From the Lagna: Jupiter in a kendra, joined or aspected by another benefic.
      const helpers = grahas.filter(g =>
        ['Mo', 'Me', 'Ve'].includes(g.id) && (g.rashi === ju.rashi || hasAspect(g, ju)))
      if (helpers.length > 0) {
        yogas.push({
          name:        'Gajakesari Yoga',
          sanskrit:    'गजकेसरी योग',
          category:    'special',
          strength:    'moderate',
          planets:     ['Ju', ...helpers.map(g => g.id)],
          houses:      [juH],
          description: `Jupiter (H${juH}) in kendra from Lagna, joined or aspected by ${helpers.map(g => g.id).join(', ')}`,
          effect:      'Intelligence, fame, prosperity, long life, respected position in society',
        })
      }
    }
  }

  // 2. Budhaditya Yoga — Sun + Mercury in same house
  if (su && me && inSameHouse(su, me, ascRashi)) {
    const h = getHouse(su, ascRashi)
    yogas.push({
      name:        'Budhaditya Yoga',
      sanskrit:    'बुधादित्य योग',
      category:    'special',
      // Mercury within 10° of the Sun makes the yoga weak.
      strength:    angDist(su.lonSidereal, me.lonSidereal) < 10 ? 'weak' : 'strong',
      planets:     ['Su', 'Me'],
      houses:      [h],
      description: `Sun and Mercury conjunct in house ${h}`,
      effect:      'Sharp intelligence, analytical mind, good communication, success through intellect',
    })
  }

  // 3. Saraswati Yoga — Jupiter, Venus, Mercury in kendras/trikonas
  if (ju && ve && me) {
    const juH = getHouse(ju, ascRashi)
    const veH = getHouse(ve, ascRashi)
    const meH = getHouse(me, ascRashi)
    if ((isKendra(juH) || isTrikon(juH)) &&
        (isKendra(veH) || isTrikon(veH)) &&
        (isKendra(meH) || isTrikon(meH))) {
      yogas.push({
        name:        'Sarasvati Yoga',
        sanskrit:    'सरस्वती योग',
        category:    'special',
        strength:    'strong',
        planets:     ['Ju', 'Ve', 'Me'],
        houses:      [juH, veH, meH],
        description: `Jupiter (H${juH}), Venus (H${veH}), Mercury (H${meH}) all in kendras/trikonas`,
        effect:      'Exceptional intelligence, artistic talent, eloquence, mastery of arts and sciences',
      })
    }
  }

  // 4. Chandra-Mangala Yoga — Moon + Mars conjunct
  if (mo && ma && inSameHouse(mo, ma, ascRashi)) {
    const h = getHouse(mo, ascRashi)
    yogas.push({
      name:        'Chandra-Mangala Yoga',
      sanskrit:    'चन्द्र-मङ्गल योग',
      category:    'dhana',
      strength:    'moderate',
      planets:     ['Mo', 'Ma'],
      houses:      [h],
      description: `Moon and Mars conjunct in house ${h}`,
      effect:      'Wealth through bold action, business acumen, strong willpower, practical intelligence',
    })
  }

  // 5. Amala Yoga — 10th from Lagna has only benefics
  const BENEFICS = ['Mo', 'Me', 'Ju', 'Ve']
  const h10Planets = grahas.filter(g =>
    !['Ra', 'Ke', 'Ur', 'Ne', 'Pl'].includes(g.id) && getHouse(g, ascRashi) === 10
  )
  if (h10Planets.length > 0 && h10Planets.every(g => BENEFICS.includes(g.id))) {
    yogas.push({
      name:        'Amala Yoga',
      sanskrit:    'अमला योग',
      category:    'special',
      strength:    'strong',
      planets:     h10Planets.map(g => g.id),
      houses:      [10],
      description: `Only helpful planets (${h10Planets.map(g => g.id).join(', ')}) in H10`,
      effect:      'Spotless reputation, pure character, lasting fame through righteous deeds',
    })
  }
  if (mo) {
    const tenthFromMoon = grahas.filter(g =>
      !['Ra', 'Ke', 'Ur', 'Ne', 'Pl'].includes(g.id) && signCount(mo.rashi, g.rashi) === 10)
    if (tenthFromMoon.length > 0 && tenthFromMoon.every(g => BENEFICS.includes(g.id))) {
      yogas.push({
        name:        'Amala Yoga',
        sanskrit:    'अमला योग',
        category:    'special',
        strength:    'moderate',
        planets:     tenthFromMoon.map(g => g.id),
        houses:      [getHouse(tenthFromMoon[0], ascRashi)],
        description: `Only helpful planets (${tenthFromMoon.map(g => g.id).join(', ')}) in 10th from Moon`,
        effect:      'Spotless reputation, pure character, lasting fame through righteous deeds',
      })
    }
  }

  // 6. Vesi / Vosi / Ubhayachari — planets in 2nd / 12th from Sun
  if (su) {
    const suH = getHouse(su, ascRashi)
    const in2ndFromSun = grahas.filter(g =>
      g.id !== 'Su' && g.id !== 'Mo' && g.id !== 'Ra' && g.id !== 'Ke' &&
      getHouse(g, ascRashi) === (suH % 12) + 1
    )
    const in12thFromSun = grahas.filter(g =>
      g.id !== 'Su' && g.id !== 'Mo' && g.id !== 'Ra' && g.id !== 'Ke' &&
      getHouse(g, ascRashi) === ((suH - 2 + 12) % 12) + 1
    )

    if (in2ndFromSun.length > 0 && in12thFromSun.length > 0) {
      yogas.push({
        name:        'Ubhayachari Yoga',
        sanskrit:    'उभयचारी योग',
        category:    'special',
        strength:    'strong',
        planets:     ['Su', ...in2ndFromSun.map(g => g.id), ...in12thFromSun.map(g => g.id)],
        houses:      [suH, (suH % 12) + 1, ((suH - 2 + 12) % 12) + 1],
        description: 'Planets in both 2nd and 12th from Sun.',
        effect:      'Well-proportioned body, eloquent speaker, wealthy, and stable mind.',
      })
    } else if (in2ndFromSun.length > 0) {
      yogas.push({
        name:        'Vesi Yoga',
        sanskrit:    'वेसी योग',
        category:    'special',
        strength:    in2ndFromSun.some(g => BENEFICS.includes(g.id)) ? 'strong' : 'moderate',
        planets:     ['Su', ...in2ndFromSun.map(g => g.id)],
        houses:      [suH, (suH % 12) + 1],
        description: `${in2ndFromSun.map(g => g.id).join(', ')} in 2nd house from Sun`,
        effect:      'Balanced personality, good memory, happiness, truthfulness.',
      })
    } else if (in12thFromSun.length > 0) {
      yogas.push({
        name:        'Vosi Yoga',
        sanskrit:    'वोसी योग',
        category:    'special',
        strength:    in12thFromSun.some(g => BENEFICS.includes(g.id)) ? 'strong' : 'moderate',
        planets:     ['Su', ...in12thFromSun.map(g => g.id)],
        houses:      [suH, ((suH - 2 + 12) % 12) + 1],
        description: `${in12thFromSun.map(g => g.id).join(', ')} in 12th house from Sun`,
        effect:      'Skillful, charitable, good orator, famous, and successful in undertakings.',
      })
    }
  }

  // 7. Adhi Yoga — Benefics in 6, 7, 8 from Moon
  if (mo) {
    const moH = getHouse(mo, ascRashi)
    const houses678 = [
      ((moH + 4) % 12) + 1,
      ((moH + 5) % 12) + 1,
      ((moH + 6) % 12) + 1,
    ]
    const beneficsIn678 = grahas.filter(g =>
      BENEFICS.includes(g.id) && g.id !== 'Mo' && houses678.includes(getHouse(g, ascRashi))
    )

    if (beneficsIn678.length >= 2) {
      yogas.push({
        name:        'Chandra Adhi Yoga',
        sanskrit:    'चन्द्र अधि योग',
        category:    'raja',
        strength:    beneficsIn678.length >= 3 ? 'strong' : 'moderate',
        planets:     ['Mo', ...beneficsIn678.map(g => g.id)],
        houses:      [moH, ...houses678],
        description: `Helpful planets (${beneficsIn678.map(g => g.id).join(', ')}) in 6th, 7th, or 8th from Moon`,
        effect:      'Leader of others, famous, stable wealth, victory over competitors.',
      })
    }
  }

  return yogas
}

// ── Viparita Raja Yogas ───────────────────────────────────────
// Lords of dusthana houses (6, 8, 12) in other dusthanas

function checkViparitaYogas(grahas: GrahaData[], lagnas: LagnaData): YogaResult[] {
  const yogas: YogaResult[] = []
  const ascRashi = lagnas.ascRashi ?? 1

  const dusthanaLords = [6, 8, 12].map(h => ({ house: h, lord: houseLord(h, ascRashi) }))

  const configs = [
    { h: 6,  name: 'Harsha Yoga',   sanskrit: 'हर्ष योग',   effect: 'Victory over enemies, good health, happiness despite obstacles' },
    { h: 8,  name: 'Sarala Yoga',   sanskrit: 'सरल योग',    effect: 'Longevity, fearlessness, scholarship, becomes renowned' },
    { h: 12, name: 'Vimala Yoga',   sanskrit: 'विमल योग',   effect: 'Independent nature, modest expenditure, liberation, pure character' },
  ]

  for (const cfg of configs) {
    const dl = dusthanaLords.find(d => d.house === cfg.h)
    if (!dl) continue
    const g = grahas.find(gr => gr.id === dl.lord)
    if (!g) continue
    const gHouse = getHouse(g, ascRashi)

    if (isDusthana(gHouse) && gHouse !== cfg.h) {
      yogas.push({
        name:        cfg.name,
        sanskrit:    cfg.sanskrit,
        category:    'viparita',
        strength:    'moderate',
        planets:     [dl.lord],
        houses:      [cfg.h, gHouse],
        description: `Lord of H${cfg.h} (${dl.lord}) placed in dusthana H${gHouse}`,
        effect:      cfg.effect,
      })
    }
  }

  return yogas
}

// ── Lunar Yogas ───────────────────────────────────────────────

function checkLunarYogas(grahas: GrahaData[], lagnas: LagnaData): YogaResult[] {
  const yogas: YogaResult[] = []
  const ascRashi = lagnas.ascRashi ?? 1
  const BENEFICS = ['Me', 'Ju', 'Ve']

  const mo = grahas.find(g => g.id === 'Mo')
  if (!mo) return []

  const moH = getHouse(mo, ascRashi)
  const in2ndFromMoon = grahas.filter(g =>
    g.id !== 'Mo' && g.id !== 'Su' && g.id !== 'Ra' && g.id !== 'Ke' &&
    getHouse(g, ascRashi) === (moH % 12) + 1
  )
  const in12thFromMoon = grahas.filter(g =>
    g.id !== 'Mo' && g.id !== 'Su' && g.id !== 'Ra' && g.id !== 'Ke' &&
    getHouse(g, ascRashi) === ((moH - 2 + 12) % 12) + 1
  )

  // Durudhara supersedes listing Sunapha + Anapha separately
  if (in2ndFromMoon.length > 0 && in12thFromMoon.length > 0) {
    yogas.push({
      name:        'Durudhara Yoga',
      sanskrit:    'दुरुधरा योग',
      category:    'lunar',
      strength:    'strong',
      planets:     ['Mo', ...in2ndFromMoon.map(g => g.id), ...in12thFromMoon.map(g => g.id)],
      houses:      [moH, (moH % 12) + 1, ((moH - 2 + 12) % 12) + 1],
      description: 'Planets in both 2nd and 12th from Moon',
      effect:      'Wealth, wisdom, fame, vehicles, and a happy life.',
    })
  } else if (in2ndFromMoon.length > 0) {
    yogas.push({
      name:        'Sunapha Yoga',
      sanskrit:    'सुनफ़ा योग',
      category:    'lunar',
      strength:    in2ndFromMoon.some(g => BENEFICS.includes(g.id)) ? 'strong' : 'moderate',
      planets:     ['Mo', ...in2ndFromMoon.map(g => g.id)],
      houses:      [moH, (moH % 12) + 1],
      description: `${in2ndFromMoon.map(g => g.id).join(', ')} in 2nd from Moon`,
      effect:      'Self-made wealth, intelligent, good reputation, kingly status',
    })
  } else if (in12thFromMoon.length > 0) {
    yogas.push({
      name:        'Anapha Yoga',
      sanskrit:    'अनफ़ा योग',
      category:    'lunar',
      strength:    in12thFromMoon.some(g => BENEFICS.includes(g.id)) ? 'strong' : 'moderate',
      planets:     ['Mo', ...in12thFromMoon.map(g => g.id)],
      houses:      [moH, ((moH - 2 + 12) % 12) + 1],
      description: `${in12thFromMoon.map(g => g.id).join(', ')} in 12th from Moon`,
      effect:      'Good health, renown, generous, happy, virtuous character',
    })
  } else {
    // Kemadruma — no planet with the Moon or in 2nd / 12th from it (Sun and nodes excluded).
    // Cancelled (Kemadruma Bhanga) when the Moon is in a kendra from the Lagna,
    // or any planet is in a kendra from the Moon.
    const SEVEN = ['Su', 'Ma', 'Me', 'Ju', 'Ve', 'Sa']
    const withMoon = grahas.some(g => SEVEN.includes(g.id) && g.id !== 'Su' && g.rashi === mo.rashi)
    const kendraFromMoon = grahas.some(g => SEVEN.includes(g.id) && [1, 4, 7, 10].includes(signCount(mo.rashi, g.rashi)))
    if (!withMoon && !isKendra(moH) && !kendraFromMoon) {
      yogas.push({
        name:        'Kemadruma Yoga',
        sanskrit:    'केमद्रुम योग',
        category:    'malefic',
        strength:    'moderate',
        planets:     ['Mo'],
        houses:      [moH],
        description: `No planet in 2nd or 12th from Moon (H${moH})`,
        effect:      'Loneliness, struggle, fluctuating fortune — mitigated if Moon is strong or aspected by Jupiter.',
      })
    }
  }

  // Shakata Yoga — Moon in 6, 8, 12 from Jupiter (mutually exclusive with Gajakesari)
  const ju = grahas.find(g => g.id === 'Ju')
  if (mo && ju) {
    const juH = getHouse(ju, ascRashi)
    const fromJu = signCount(ju.rashi, mo.rashi)
    if ([6, 8, 12].includes(fromJu)) {
      yogas.push({
        name:        'Shakata Yoga',
        sanskrit:    'शकट योग',
        category:    'malefic',
        strength:    isKendra(moH) ? 'weak' : 'strong',
        planets:     ['Mo', 'Ju'],
        houses:      [moH, juH],
        description: `Moon in house ${moH} is in ${fromJu}th from Jupiter in house ${juH}`,
        effect:      'Fluctuating fortune, loss of wealth and position but regaining it through effort.',
      })
    }
  }

  return yogas
}

// ── Parivartana Yogas ─────────────────────────────────────────

function checkParivartana(grahas: GrahaData[], lagnas: LagnaData): YogaResult[] {
  const yogas: YogaResult[] = []
  const ascRashi = lagnas.ascRashi ?? 1

  for (let i = 1; i <= 12; i++) {
    for (let j = i + 1; j <= 12; j++) {
      const lordI = houseLord(i, ascRashi)
      const lordJ = houseLord(j, ascRashi)
      if (lordI === lordJ) continue

      const gI = grahas.find(g => g.id === lordI)
      const gJ = grahas.find(g => g.id === lordJ)
      if (!gI || !gJ) continue

      const hI = getHouse(gI, ascRashi)
      const hJ = getHouse(gJ, ascRashi)

      if (hI === j && hJ === i) {
        let name = 'Maha Parivartana'
        let effect = 'Success, power, and mutual support between life areas.'

        if (isDusthana(i) || isDusthana(j)) {
          name = 'Dainya Parivartana'
          effect = 'Obstacles, fluctuations, and growth through struggle.'
        } else if (i === 3 || j === 3) {
          name = 'Khala Parivartana'
          effect = 'Fluctuating fortunes, sometimes high, sometimes low.'
        }

        yogas.push({
          name:        `${name} (H${i} ⇄ H${j})`,
          sanskrit:    'परिवर्तन योग',
          category:    'parivartana',
          strength:    'strong',
          planets:     [lordI, lordJ],
          houses:      [i, j],
          description: `Lord of H${i} (${lordI}) in house ${j} and Lord of H${j} (${lordJ}) in house ${i}`,
          effect,
        })
      }
    }
  }
  return yogas
}

// ── Nabhasa Yogas (Geometric Patterns) ────────────────────────
// BPHS ch. 35, Saravali, Phaladeepika. Only the seven grahas (Su–Sa)
// count; houses are whole-sign from the Lagna.
//
//   Ashraya (3) — all seven in movable / fixed / dual signs
//   Dala    (2) — benefics alone in three kendras (Mala), malefics (Sarpa)
//   Akriti (20) — all seven confined to a set of houses
//   Sankhya (7) — number of signs occupied; applies only when no
//                 other Nabhasa yoga forms (Saravali)
//
// For the Akriti shapes, every house of the shape must hold a planet and
// no planet may sit outside it, so partial shapes are not claimed.

const SEVEN_GRAHAS = ['Su', 'Mo', 'Ma', 'Me', 'Ju', 'Ve', 'Sa']
const NABHASA_BENEFICS = ['Mo', 'Me', 'Ju', 'Ve']
const NABHASA_MALEFICS = ['Su', 'Ma', 'Sa']

/** House run from `from`, `count` houses long, stepping `step` (1 = consecutive, 2 = alternate). */
function houseRun(from: number, count: number, step = 1): number[] {
  return Array.from({ length: count }, (_, i) => ((from - 1 + i * step) % 12) + 1)
}

interface AkritiDef { name: string; sk: string; sets: number[][]; eff: string }

const AKRITI: AkritiDef[] = [
  { name: 'Gada',         sk: 'गदा',      sets: [[1, 4], [4, 7], [7, 10], [10, 1]], eff: 'Hard-working, wealthy through steady effort, devoted to rites and learning' },
  { name: 'Shakata Nabhasa', sk: 'शकट नाभस', sets: [[1, 7]],                    eff: 'Earns by labour or vehicles; fortune comes and goes, with spells of hardship' },
  { name: 'Vihaga',       sk: 'विहग',     sets: [[4, 10]],                         eff: 'Fond of travel, works as a messenger or go-between, restless' },
  { name: 'Shringataka',  sk: 'शृंगाटक', sets: [[1, 5, 9]],                       eff: 'Happy, liked by those in power, a good marriage, comfortable later life' },
  { name: 'Hala',         sk: 'हल',       sets: [[2, 6, 10], [3, 7, 11], [4, 8, 12]], eff: 'Lives by farming or practical toil, eats well, works for others' },
  { name: 'Kamala',       sk: 'कमल',      sets: [[1, 4, 7, 10]],                   eff: 'Wealth, virtue, long life and wide fame; holds a high position' },
  { name: 'Vapi',         sk: 'वापी',     sets: [[2, 5, 8, 11], [3, 6, 9, 12]],    eff: 'Saves and stores wealth, enjoys comfort, steady but not famous' },
  { name: 'Yupa',         sk: 'यूप',      sets: [houseRun(1, 4)],                  eff: 'Generous, given to sacrifice and duty, self-controlled' },
  { name: 'Shara',        sk: 'शर',       sets: [houseRun(4, 4)],                  eff: 'Makes or handles tools and weapons, outdoor work, a hard edge' },
  { name: 'Shakti',       sk: 'शक्ति',    sets: [houseRun(7, 4)],                  eff: 'Struggle early, then firmness; capable in conflict, lazy in comfort' },
  { name: 'Danda',        sk: 'दण्ड',     sets: [houseRun(10, 4)],                 eff: 'Serves others, separated from kin, a hard road' },
  { name: 'Nauka',        sk: 'नौका',     sets: [houseRun(1, 7)],                  eff: 'Earns through water, travel or trade; wealth with some unsteadiness' },
  { name: 'Kuta',         sk: 'कूट',      sets: [houseRun(4, 7)],                  eff: 'Shrewd, sometimes deceptive, lives in remote or rugged places' },
  { name: 'Chhatra',      sk: 'छत्र',     sets: [houseRun(7, 7)],                  eff: 'Protects and supports many, kind, happy in later life' },
  { name: 'Chapa',        sk: 'चाप',      sets: [houseRun(10, 7)],                 eff: 'Brave, guards others, happy at the start and end of life' },
  { name: 'Ardha Chandra', sk: 'अर्धचंद्र', sets: [2, 3, 5, 6, 8, 9, 11, 12].map(h => houseRun(h, 7)), eff: 'Handsome, a leader of others, wealth and a good name' },
  { name: 'Chakra',       sk: 'चक्र',     sets: [houseRun(1, 6, 2)],               eff: 'Rises to a commanding position; respected by people in authority' },
  { name: 'Samudra',      sk: 'समुद्र',   sets: [houseRun(2, 6, 2)],               eff: 'Abundant wealth and comforts, generous, a wide circle' },
]

function checkNabhasaYogas(grahas: GrahaData[], lagnas: LagnaData): YogaResult[] {
  const yogas: YogaResult[] = []
  const ascRashi = lagnas.ascRashi ?? 1
  const mainGrahas = grahas.filter(g => SEVEN_GRAHAS.includes(g.id))
  if (mainGrahas.length < 7) return yogas
  const allIds = mainGrahas.map(g => g.id)
  const houseOf = (g: GrahaData) => getHouse(g, ascRashi)
  const occupied = new Set(mainGrahas.map(houseOf))
  const sortedHouses = (hs: Iterable<number>) => Array.from(new Set(hs)).sort((a, b) => a - b)

  // Ashraya
  const MODES: { name: string; sk: string; mod: number; word: string; eff: string }[] = [
    { name: 'Rajju',  sk: 'रज्जु', mod: 1, word: 'movable', eff: 'Loves travel and foreign places, ambitious, restless' },
    { name: 'Musala', sk: 'मुसल',  mod: 2, word: 'fixed',   eff: 'Steady, proud, wealthy and well known, firm in purpose' },
    { name: 'Nala',   sk: 'नल',    mod: 0, word: 'dual',    eff: 'Skilful and adaptable, gains through many sources' },
  ]
  for (const m of MODES) {
    if (mainGrahas.every(g => g.rashi % 3 === m.mod)) {
      yogas.push({
        name: `${m.name} Yoga`, sanskrit: `${m.sk} योग`, category: 'nabhasa', strength: 'moderate',
        planets: allIds, houses: sortedHouses(occupied),
        description: `All seven planets in ${m.word} signs.`, effect: m.eff,
      })
    }
  }

  // Dala
  const kendraOnly = (side: string[], other: string[]) => [1, 4, 7, 10].filter(h => {
    const here = mainGrahas.filter(g => houseOf(g) === h).map(g => g.id)
    return here.length > 0 && here.every(id => side.includes(id)) && !here.some(id => other.includes(id))
  })
  const malaK = kendraOnly(NABHASA_BENEFICS, NABHASA_MALEFICS)
  const sarpaK = kendraOnly(NABHASA_MALEFICS, NABHASA_BENEFICS)
  if (malaK.length >= 3) {
    yogas.push({
      name: 'Mala Yoga', sanskrit: 'माला योग', category: 'nabhasa', strength: malaK.length === 4 ? 'strong' : 'moderate',
      planets: mainGrahas.filter(g => malaK.includes(houseOf(g))).map(g => g.id), houses: malaK,
      description: `Benefics alone in kendras ${malaK.join(', ')}.`,
      effect: 'Comfort, vehicles, good food, honour and a happy family life',
    })
  }
  if (sarpaK.length >= 3) {
    yogas.push({
      name: 'Sarpa Yoga', sanskrit: 'सर्प योग', category: 'malefic', strength: sarpaK.length === 4 ? 'strong' : 'moderate',
      planets: mainGrahas.filter(g => sarpaK.includes(houseOf(g))).map(g => g.id), houses: sarpaK,
      description: `Malefics alone in kendras ${sarpaK.join(', ')}.`,
      effect: 'Hardship, harsh speech, dependence on others and periods of misery',
    })
  }

  // Akriti
  for (const a of AKRITI) {
    const set = a.sets.find(s => mainGrahas.every(g => s.includes(houseOf(g))) && s.every(h => occupied.has(h)))
    if (!set) continue
    yogas.push({
      name: `${a.name} Yoga`, sanskrit: `${a.sk} योग`, category: 'nabhasa', strength: 'moderate',
      planets: allIds, houses: sortedHouses(set),
      description: `All seven planets in houses ${sortedHouses(set).join(', ')}.`, effect: a.eff,
    })
  }

  // Vajra / Yava: benefics in 1 & 7 with malefics in 4 & 10, or the reverse.
  const confined = (ids: string[], hs: number[]) =>
    mainGrahas.filter(g => ids.includes(g.id)).every(g => hs.includes(houseOf(g)))
  const filled = (hs: number[]) => hs.every(h => occupied.has(h))
  if (filled([1, 4, 7, 10])) {
    if (confined(NABHASA_BENEFICS, [1, 7]) && confined(NABHASA_MALEFICS, [4, 10])) {
      yogas.push({
        name: 'Vajra Yoga', sanskrit: 'वज्र योग', category: 'nabhasa', strength: 'moderate',
        planets: allIds, houses: [1, 4, 7, 10],
        description: 'Benefics in houses 1, 7, malefics in houses 4, 10.',
        effect: 'Happy at the start and end of life, brave and good-looking; harder middle years',
      })
    }
    if (confined(NABHASA_MALEFICS, [1, 7]) && confined(NABHASA_BENEFICS, [4, 10])) {
      yogas.push({
        name: 'Yava Yoga', sanskrit: 'यव योग', category: 'nabhasa', strength: 'moderate',
        planets: allIds, houses: [1, 4, 7, 10],
        description: 'Malefics in houses 1, 7, benefics in houses 4, 10.',
        effect: 'Disciplined and charitable; happiest and wealthiest in middle life',
      })
    }
  }

  // Sankhya — only when no other Nabhasa yoga formed.
  const SANKHYA: Record<number, { name: string; sk: string; eff: string }> = {
    1: { name: 'Gola',   sk: 'गोल',   eff: 'Short life, poverty, low status (unlikely in reality)' },
    2: { name: 'Yuga',   sk: 'युग',   eff: 'Financial struggle, unconventional path' },
    3: { name: 'Shula',  sk: 'शूल',   eff: 'Brave but potentially aggressive, strong willpower' },
    4: { name: 'Kedara', sk: 'केदार', eff: 'Agricultural success, truthfulness, wealth from land' },
    5: { name: 'Pasha',  sk: 'पाश',   eff: 'Binding nature, many followers, potentially talkative' },
    6: { name: 'Dama',   sk: 'दाम',   eff: 'Charitable, wealthy, helpful to others' },
    7: { name: 'Veena',  sk: 'वीणा',  eff: 'Love for music and arts, wisdom, leadership qualities' },
  }
  const signsOccupied = new Set(mainGrahas.map(g => g.rashi))
  const nSigns = signsOccupied.size
  if (yogas.length === 0 && SANKHYA[nSigns]) {
    yogas.push({
      name:        `${SANKHYA[nSigns].name} Yoga`,
      sanskrit:    `${SANKHYA[nSigns].sk} योग`,
      category:    'nabhasa',
      strength:    'moderate',
      planets:     allIds,
      // Houses (from the Lagna) of the occupied signs, not the sign numbers.
      houses:      Array.from(signsOccupied, r => wholeSignHouse(r, ascRashi)).sort((a, b) => a - b),
      description: `All main planets occupy exactly ${nSigns} signs.`,
      effect:      SANKHYA[nSigns].eff,
    })
  }

  return yogas
}

// ── Wealth yogas (Lakshmi, Vasumati, Mahabhagya, Daridra) ─────
// Same conditions as the finance desk (engine/finance/yogas.ts), which
// is server-only; kept short here for the chart's yoga list.

const STRONG_DIGNITIES = ['exalted', 'moolatrikona', 'own']
const DIG_WORD: Record<string, string> = { exalted: 'exalted', moolatrikona: 'moolatrikona', own: 'own' }

function isAfflicted(g: GrahaData, ascRashi: number): boolean {
  return g.dignity === 'debilitated' || g.isCombust || isDusthana(getHouse(g, ascRashi))
}

function checkWealthYogas(
  grahas: GrahaData[],
  lagnas: LagnaData,
  gender?: Gender,
): YogaResult[] {
  const yogas: YogaResult[] = []
  const ascRashi = lagnas.ascRashi ?? 1
  const byId = (id: string) => grahas.find(g => g.id === id)

  // Lakshmi: 9th lord own/exalted in a kendra or trikona, Lagna lord unafflicted.
  const l9 = byId(houseLord(9, ascRashi)), l1 = byId(houseLord(1, ascRashi))
  if (l9 && l1) {
    const h9 = getHouse(l9, ascRashi)
    if ((isKendra(h9) || isTrikon(h9)) && STRONG_DIGNITIES.includes(l9.dignity) && !isAfflicted(l1, ascRashi)) {
      yogas.push({
        name: 'Lakshmi Yoga', sanskrit: 'लक्ष्मी योग', category: 'dhana',
        strength: l9.isCombust ? 'moderate' : 'strong',
        planets: Array.from(new Set([l9.id, l1.id])), houses: [1, 9, h9],
        description: `Lord of H9 (${l9.id}) ${DIG_WORD[l9.dignity]} in house ${h9}; Lagna lord (${l1.id}) not afflicted`,
        effect: 'Wealth, a good name and a comfortable life under the grace of Lakshmi',
      })
    }
  }

  // Vasumati: Jupiter, Venus and Mercury all in upachayas (3, 6, 10, 11) from the Lagna or the Moon.
  const UPA = [3, 6, 10, 11]
  const trio = ['Ju', 'Ve', 'Me'].map(byId)
  const moon = byId('Mo')
  if (moon && trio.every(Boolean)) {
    const t = trio as GrahaData[]
    const fromLagna = t.every(g => UPA.includes(getHouse(g, ascRashi)))
    const fromMoon = t.every(g => UPA.includes(signCount(moon.rashi, g.rashi)))
    if (fromLagna || fromMoon) {
      const from = fromLagna && fromMoon ? 'Lagna and Moon' : fromLagna ? 'Lagna' : 'Moon'
      yogas.push({
        name: 'Vasumati Yoga', sanskrit: 'वसुमती योग', category: 'dhana',
        strength: fromLagna && fromMoon ? 'strong' : 'moderate',
        planets: ['Ju', 'Ve', 'Me'], houses: fromLagna ? t.map(g => getHouse(g, ascRashi)) : [],
        description: `Jupiter, Venus and Mercury in upachayas from the ${from}`,
        effect: 'Wealth that keeps growing; the benefics sit in houses that improve with time',
      })
    }
  }

  // Mahabhagya: man born by day with Lagna, Sun, Moon in odd signs; woman by night in even signs.
  const sun = byId('Su')
  if (sun && moon && (gender === 'male' || gender === 'female')) {
    const day = ((sun.lonSidereal - lagnas.ascDegree) % 360 + 360) % 360 >= 180
    const signs = [ascRashi, sun.rashi, moon.rashi]
    const ok = gender === 'male'
      ? day && signs.every(r => r % 2 === 1)
      : !day && signs.every(r => r % 2 === 0)
    if (ok) {
      yogas.push({
        name: 'Mahabhagya Yoga', sanskrit: 'महाभाग्य योग', category: 'dhana', strength: 'strong',
        planets: ['Su', 'Mo'], houses: [1],
        description: gender === 'male'
          ? 'Day birth with Lagna, Sun and Moon in odd signs'
          : 'Night birth with Lagna, Sun and Moon in even signs',
        effect: 'Great fortune: wealth, standing and a long, generous life',
      })
    }
  }

  // Daridra: 11th lord in a dusthana, unless it is own/exalted there.
  const l11 = byId(houseLord(11, ascRashi))
  if (l11) {
    const h = getHouse(l11, ascRashi)
    if (isDusthana(h) && !STRONG_DIGNITIES.includes(l11.dignity)) {
      const ju = byId('Ju')
      const eleventhRashi = ((ascRashi - 1 + 10) % 12) + 1
      // Jupiter in the 11th, or aspecting it (7th, 5th, 9th by sign), softens the yoga.
      const juTo11 = ju ? signCount(ju.rashi, eleventhRashi) : 0
      const jupiterHelps = [1, 5, 7, 9].includes(juTo11)
      yogas.push({
        name: 'Daridra Yoga', sanskrit: 'दरिद्र योग', category: 'malefic',
        strength: jupiterHelps ? 'weak' : 'moderate',
        planets: [l11.id], houses: [11, h],
        description: `11th lord (${l11.id}) in house ${h}`,
        effect: 'Gains are hard to hold; income leaks into debt, loss or expense',
      })
    }
  }

  return yogas
}

// ── Kartari Yogas ─────────────────────────────────────────────

function checkKartari(grahas: GrahaData[], lagnas: LagnaData): YogaResult[] {
  const yogas: YogaResult[] = []
  const ascRashi = lagnas.ascRashi ?? 1
  const BENEFICS = ['Mo', 'Me', 'Ju', 'Ve']
  const MALEFICS = ['Su', 'Ma', 'Sa', 'Ra', 'Ke']

  const in2nd = grahas.filter(g => getHouse(g, ascRashi) === 2)
  const in12th = grahas.filter(g => getHouse(g, ascRashi) === 12)

  if (in2nd.length > 0 && in12th.length > 0) {
    const isShubha = in2nd.every(g => BENEFICS.includes(g.id)) && in12th.every(g => BENEFICS.includes(g.id))
    const isPapa = in2nd.every(g => MALEFICS.includes(g.id)) && in12th.every(g => MALEFICS.includes(g.id))

    if (isShubha) {
      yogas.push({
        name:        'Shubha Kartari Yoga',
        sanskrit:    'शुभ कर्तरी योग',
        category:    'special',
        strength:    'strong',
        planets:     [...in2nd.map(g => g.id), ...in12th.map(g => g.id)],
        houses:      [1, 2, 12],
        description: 'Lagna hemmed in by naturally helpful planet.',
        effect:      'Protection, health, support from environment, obstacles are easily overcome.',
      })
    } else if (isPapa) {
      yogas.push({
        name:        'Papa Kartari Yoga',
        sanskrit:    'पाप कर्तरी योग',
        category:    'malefic',
        strength:    'strong',
        planets:     [...in2nd.map(g => g.id), ...in12th.map(g => g.id)],
        houses:      [1, 2, 12],
        description: 'Lagna hemmed in by naturally difficult planet.',
        effect:      'Pressure, health issues, feeling restricted or trapped by circumstances.',
      })
    }
  }

  return yogas
}

// ── Neecha Bhanga Raja Yoga ───────────────────────────────────
// A debilitated planet whose debilitation is cancelled (see neechaBhanga.ts).

const GRAHA_LABEL: Record<string, string> = {
  Su: 'Sun', Mo: 'Moon', Ma: 'Mars', Me: 'Mercury', Ju: 'Jupiter', Ve: 'Venus', Sa: 'Saturn',
}

function checkNeechaBhanga(grahas: GrahaData[], ascRashi: number): YogaResult[] {
  return assessAllNeechaBhanga(grahas, ascRashi)
    .filter(r => r.cancelled)
    .map(r => {
      const g = grahas.find(x => x.id === r.planet)!
      const by = r.reasons.map(x => `${GRAHA_LABEL[x.by]} in H${x.house} from ${x.from === 'lagna' ? 'Lagna' : 'Moon'}`)
      return {
        name:        'Neecha Bhanga Raja Yoga',
        sanskrit:    'नीचभंग राज योग',
        category:    'raja' as const,
        strength:    r.reasons.length >= 2 ? 'strong' as const : 'moderate' as const,
        planets:     [r.planet, ...new Set(r.reasons.map(x => x.by))],
        houses:      [getHouse(g, ascRashi)],
        description: `${GRAHA_LABEL[r.planet]} debilitated in house ${getHouse(g, ascRashi)}; cancelled by ${by.join(', ')}`,
        effect:      'The debilitation is cancelled: early struggle in this planet\'s matters turns into strength and rise later.',
      }
    })
}

// ── Raja yogas from Parashara, Uttarakalamrita and Saravali ───

const RAJA_EFFECT = 'Authority, power, rise in career and social status, leadership and recognition'
const SEVEN_IDS = ['Su', 'Mo', 'Ma', 'Me', 'Ju', 'Ve', 'Sa']
const STRONG_DIG = ['exalted', 'moolatrikona', 'own']
const RASHI_EN = ['', 'Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo', 'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces']
const NAME_EN: Record<string, string> = { Su: 'Sun', Mo: 'Moon', Ma: 'Mars', Me: 'Mercury', Ju: 'Jupiter', Ve: 'Venus', Sa: 'Saturn' }

/** Houses (1–12) a graha rules from this Lagna. */
function housesRuled(id: string, ascRashi: number): number[] {
  const out: number[] = []
  for (let h = 1; h <= 12; h++) if (houseLord(h, ascRashi) === id) out.push(h)
  return out
}

/** Saravali ch. 35 royal charts: [Lagna sign or 0 for any, placements by sign]. */
const SARAVALI_PATTERNS: { lagna: number; at: [string, number][]; moonFirstHalf?: boolean }[] = [
  { lagna: 0,  at: [['Ve', 11], ['Ma', 1], ['Ju', 4]] },
  { lagna: 4,  at: [['Ju', 4], ['Su', 1], ['Mo', 2], ['Me', 2], ['Ve', 2]] },
  { lagna: 6,  at: [['Me', 6], ['Mo', 9], ['Ju', 9], ['Ma', 10]] },
  { lagna: 7,  at: [['Sa', 7], ['Ma', 10], ['Mo', 9]], moonFirstHalf: true },
  { lagna: 6,  at: [['Me', 6], ['Ju', 12], ['Mo', 12], ['Ma', 10], ['Sa', 10], ['Ve', 3]] },
  { lagna: 1,  at: [['Su', 5], ['Ju', 5], ['Sa', 11], ['Mo', 2], ['Ma', 8]] },
  { lagna: 1,  at: [['Su', 9], ['Ju', 9], ['Mo', 7], ['Sa', 7]] },
]

function checkClassicalRajaYogas(grahas: GrahaData[], lagnas: LagnaData): YogaResult[] {
  const yogas: YogaResult[] = []
  const ascRashi = lagnas.ascRashi ?? 1
  const by = (id: string) => grahas.find(g => g.id === id)
  const h = (g: GrahaData) => getHouse(g, ascRashi)
  const lordOf = (house: number) => by(houseLord(house, ascRashi))
  const seven = grahas.filter(g => SEVEN_IDS.includes(g.id))
  const aspectsLagna = (g: GrahaData) => g.rashi === ascRashi || aspectsSign(g, ascRashi)
  const raja = (planets: string[], houses: number[], description: string, strength: YogaResult['strength'] = 'moderate'): YogaResult => ({
    name: 'Raja Yoga', sanskrit: 'राज योग', category: 'raja', strength,
    planets: Array.from(new Set(planets)), houses: Array.from(new Set(houses)), description, effect: RAJA_EFFECT,
  })

  // Yogakaraka: one planet rules a kendra (4/7/10) and a trikona (5/9) and sits in a kendra or trikona.
  for (const g of seven) {
    const ruled = housesRuled(g.id, ascRashi)
    const k = ruled.find(x => [4, 7, 10].includes(x)), t = ruled.find(x => [5, 9].includes(x))
    if (k && t && (isKendra(h(g)) || isTrikon(h(g)))) {
      yogas.push({
        name: 'Yogakaraka Raja Yoga', sanskrit: 'योगकारक राज योग', category: 'raja', strength: 'strong',
        planets: [g.id], houses: [k, t, h(g)],
        description: `${g.id} rules H${k} and H${t}, placed in house ${h(g)}`,
        effect: 'A single planet carries both effort and fortune: strong rise in status during its periods',
      })
    }
  }

  // Rahu / Ketu as yogakaraka: in a kendra with a trikona lord, or in a trikona with a kendra lord.
  for (const node of ['Ra', 'Ke']) {
    const n = by(node)
    if (!n) continue
    const nh = h(n)
    const partners = isKendra(nh) ? [5, 9] : isTrikon(nh) ? [4, 7, 10] : []
    for (const ph of partners) {
      const l = lordOf(ph)
      if (l && l.rashi === n.rashi) {
        yogas.push(raja([node, l.id], [nh, ph], `${node} in house ${nh} with ${l.id} (lord H${ph})`))
        break
      }
    }
  }

  // Dharma-Karmadhipati (Uttarakalamrita): 9th and 10th lords linked.
  const l9 = lordOf(9), l10 = lordOf(10)
  if (l9 && l10) {
    let desc = ''
    if (l9.id === l10.id) desc = `${l9.id} rules both H9 and H10`
    else if (l9.rashi === l10.rashi) desc = `Lords of H9 (${l9.id}) and H10 (${l10.id}) conjunct in house ${h(l9)}`
    else if (isParivartana(l9, l10, ascRashi)) desc = `Lords of H9 (${l9.id}) and H10 (${l10.id}) exchange signs`
    else if (h(l9) === 10) desc = `Lord of H9 (${l9.id}) placed in house 10`
    else if (h(l10) === 9) desc = `Lord of H10 (${l10.id}) placed in house 9`
    else if (h(l9) === 9 && h(l10) === 10) desc = `Lords of H9 (${l9.id}) and H10 (${l10.id}) in their own houses`
    else if (aspectsSign(l9, l10.rashi) && aspectsSign(l10, l9.rashi)) desc = `Lords of H9 (${l9.id}) and H10 (${l10.id}) aspect each other`
    if (desc) {
      yogas.push({
        name: 'Dharma-Karmadhipati Yoga', sanskrit: 'धर्म-कर्माधिपति योग', category: 'raja',
        strength: l9.rashi === l10.rashi || l9.id === l10.id || isParivartana(l9, l10, ascRashi) ? 'strong' : 'moderate',
        planets: Array.from(new Set([l9.id, l10.id])), houses: [9, 10],
        description: desc,
        effect: 'Duty and work join: a righteous career, high office and lasting public standing',
      })
    }
  }

  // Kendra lord (4/7/10) placed in the 5th or 9th house.
  for (const k of [4, 7, 10]) {
    const l = lordOf(k)
    if (l && [5, 9].includes(h(l)) && !(k === 10 && h(l) === 9)) {
      yogas.push(raja([l.id], [k, h(l)], `Lord of H${k} (${l.id}) placed in house ${h(l)}`))
    }
  }

  // 5th lord in the Lagna while the 4th or 10th lord joins the 9th or Lagna lord.
  const l5 = lordOf(5), l1 = lordOf(1), l4 = lordOf(4)
  if (l5 && h(l5) === 1) {
    for (const [a, b] of [[4, 9], [4, 1], [10, 9], [10, 1]]) {
      const la = lordOf(a), lb = lordOf(b)
      if (la && lb && la.id !== lb.id && la.rashi === lb.rashi) {
        yogas.push(raja([l5.id, la.id, lb.id], [1, a, b], `Lord of H5 (${l5.id}) in Lagna; lord of H${a} (${la.id}) with lord of H${b} (${lb.id})`))
        break
      }
    }
  }

  // 10th lord in own sign or exaltation aspecting the Lagna; or a debilitated 6th/8th/12th lord aspecting it.
  if (l10 && STRONG_DIG.includes(l10.dignity) && aspectsLagna(l10)) {
    yogas.push(raja([l10.id], [10, h(l10)], `Lord of H10 (${l10.id}) ${l10.dignity} in house ${h(l10)}, aspecting the Lagna`))
  }
  for (const d of [6, 8, 12]) {
    const l = lordOf(d)
    if (l && l.dignity === 'debilitated' && aspectsLagna(l)) {
      yogas.push(raja([l.id], [d, h(l)], `Lord of H${d} (${l.id}) debilitated in house ${h(l)}, aspecting the Lagna`))
    }
  }

  // 4th and 10th lords exchange, and the 5th and 9th lords aspect both.
  if (l4 && l10 && l5 && l9 && isParivartana(l4, l10, ascRashi)) {
    const sees = (x: GrahaData, y: GrahaData) => x.id === y.id || x.rashi === y.rashi || aspectsSign(x, y.rashi)
    if ([l5, l9].every(t => sees(t, l4) && sees(t, l10))) {
      yogas.push(raja([l4.id, l10.id, l5.id, l9.id], [4, 10], `Lords of H4 (${l4.id}) and H10 (${l10.id}) exchange signs, aspected by lords of H5 and H9`, 'strong'))
    }
  }

  // Moon and Venus 3rd/11th from each other, or in mutual aspect.
  const mo = by('Mo'), ve = by('Ve'), ju = by('Ju'), su = by('Su')
  if (mo && ve) {
    const d = signCount(mo.rashi, ve.rashi)
    if (d === 3 || d === 11) yogas.push(raja(['Mo', 'Ve'], [h(mo), h(ve)], 'Moon and Venus 3rd/11th from each other'))
    else if (d === 7) yogas.push(raja(['Mo', 'Ve'], [h(mo), h(ve)], 'Moon and Venus in mutual aspect'))
  }

  // Several planets exalted.
  const exalted = seven.filter(g => g.dignity === 'exalted')
  if (exalted.length >= 3) {
    yogas.push(raja(exalted.map(g => g.id), exalted.map(h),
      `${exalted.length} planets exalted (${exalted.map(g => g.id).join(', ')})`, exalted.length >= 5 ? 'strong' : 'moderate'))
  }

  // Saravali: three or four of Sun, Mars, Jupiter, Saturn exalted, one of them in the Lagna.
  const big4 = exalted.filter(g => ['Su', 'Ma', 'Ju', 'Sa'].includes(g.id))
  if (big4.length >= 3 && big4.some(g => h(g) === 1)) {
    yogas.push(raja(big4.map(g => g.id), [1], `${big4.length} of Sun, Mars, Jupiter, Saturn exalted, one in the Lagna`, 'strong'))
  }

  // Benefics in the 1st, 2nd and 4th with a malefic in the 3rd.
  const holds = (house: number, ids: string[]) => grahas.some(g => ids.includes(g.id) && h(g) === house)
  if ([1, 2, 4].every(x => holds(x, ['Mo', 'Me', 'Ju', 'Ve'])) && holds(3, ['Su', 'Ma', 'Sa'])) {
    yogas.push(raja(grahas.filter(g => [1, 2, 3, 4].includes(h(g)) && SEVEN_IDS.includes(g.id)).map(g => g.id), [1, 2, 3, 4],
      'Benefics in houses 1, 2, 4 and a malefic in house 3'))
  }

  // Debilitated planets in the 3rd, 6th and 8th, with a strong Lagna lord aspecting the Lagna.
  if (l1 && STRONG_DIG.includes(l1.dignity) && aspectsLagna(l1) &&
      [3, 6, 8].every(x => seven.some(g => h(g) === x && g.dignity === 'debilitated'))) {
    yogas.push(raja([l1.id], [1, 3, 6, 8], `Debilitated planets in houses 3, 6, 8; Lagna lord (${l1.id}) strong and aspecting the Lagna`, 'strong'))
  }

  // One planet occupies or aspects the Lagna, Hora Lagna and Ghati Lagna.
  if (Number.isFinite(lagnas.horaLagna) && Number.isFinite(lagnas.ghatiLagna) && lagnas.horaLagna && lagnas.ghatiLagna) {
    const targets = [ascRashi, rashiOfLon(lagnas.horaLagna), rashiOfLon(lagnas.ghatiLagna)]
    for (const g of seven) {
      if (targets.every(r => g.rashi === r || aspectsSign(g, r))) {
        yogas.push(raja([g.id], [1], `${g.id} occupies or aspects the Lagna, Hora Lagna and Ghati Lagna`))
      }
    }
  }

  // Lagna or Moon vargottama and aspected by five or more planets (Moon excluded).
  const navSign = (lon: number) => (Math.floor((((lon % 360) + 360) % 360) / (30 / 9)) % 12) + 1
  const aspecters = (rashi: number) => seven.filter(g => g.id !== 'Mo' && aspectsSign(g, rashi))
  if (navSign(lagnas.ascDegree) === ascRashi) {
    const a = aspecters(ascRashi)
    if (a.length >= 5) yogas.push(raja(a.map(g => g.id), [1], `Lagna vargottama, aspected by ${a.length} planets`, 'strong'))
  }
  if (mo && navSign(mo.lonSidereal) === mo.rashi) {
    const a = aspecters(mo.rashi)
    if (a.length >= 5) yogas.push(raja(['Mo', ...a.map(g => g.id)], [h(mo)], `Moon vargottama, aspected by ${a.length} planets`, 'strong'))
  }

  // Moon in a kendra other than the Lagna, or a trikona, with strong Jupiter and Venus.
  if (mo && ju && ve && h(mo) !== 1 && (isKendra(h(mo)) || isTrikon(h(mo))) &&
      STRONG_DIG.includes(ju.dignity) && STRONG_DIG.includes(ve.dignity)) {
    yogas.push(raja(['Mo', 'Ju', 'Ve'], [h(mo)], `Moon in house ${h(mo)} with strong Jupiter and Venus`))
  }

  // Exalted Sun with the Moon in an Aries Lagna.
  if (su && mo && ascRashi === 1 && su.rashi === 1 && mo.rashi === 1) {
    yogas.push(raja(['Su', 'Mo'], [1], 'Exalted Sun with the Moon in Aries Lagna', 'strong'))
  }

  // Saravali's royal charts.
  for (const p of SARAVALI_PATTERNS) {
    if (p.lagna && p.lagna !== ascRashi) continue
    const ok = p.at.every(([id, r]) => by(id)?.rashi === r) &&
      (!p.moonFirstHalf || (mo !== undefined && mo.degree < 15))
    if (!ok) continue
    const parts = [
      ...(p.lagna ? [`Lagna in ${RASHI_EN[p.lagna]}`] : []),
      ...p.at.map(([id, r]) => `${NAME_EN[id]} in ${RASHI_EN[r]}`),
    ]
    yogas.push(raja(p.at.map(([id]) => id), p.at.map(([id]) => h(by(id)!)), `Saravali pattern: ${parts.join(', ')}`, 'strong'))
  }

  return yogas
}

// ── Garuda and Lagnadhi ───────────────────────────────────────

function checkGarudaLagnadhi(grahas: GrahaData[], lagnas: LagnaData): YogaResult[] {
  const yogas: YogaResult[] = []
  const ascRashi = lagnas.ascRashi ?? 1
  const by = (id: string) => grahas.find(g => g.id === id)
  const su = by('Su'), mo = by('Mo')

  // Garuda: day birth, waxing Moon, lord of the Moon's navamsha exalted.
  if (su && mo) {
    const day = (((su.lonSidereal - lagnas.ascDegree) % 360) + 360) % 360 >= 180
    const elong = (((mo.lonSidereal - su.lonSidereal) % 360) + 360) % 360
    const navRashi = (Math.floor((((mo.lonSidereal % 360) + 360) % 360) / (30 / 9)) % 12) + 1
    const lord = by(houseLord(wholeSignHouse(navRashi, ascRashi), ascRashi))
    if (day && elong > 0 && elong < 180 && lord?.dignity === 'exalted') {
      yogas.push({
        name: 'Garuda Yoga', sanskrit: 'गरुड़ योग', category: 'lunar', strength: 'moderate',
        planets: ['Mo', lord.id], houses: [getHouse(mo, ascRashi)],
        description: `Day birth, waxing Moon; lord of the Moon's navamsha (${lord.id}) exalted`,
        effect: 'Pious, refined speech, feared by enemies; classical texts warn of poison in the 34th year',
      })
    }
  }

  // Lagnadhi: benefics in the 6th, 7th, 8th from the Lagna, not combust, not with or aspected by malefics.
  const MAL = ['Su', 'Ma', 'Sa', 'Ra', 'Ke']
  const benefics = grahas.filter(g => ['Mo', 'Me', 'Ju', 'Ve'].includes(g.id) && [6, 7, 8].includes(getHouse(g, ascRashi)))
  const clean = benefics.every(b => !b.isCombust &&
    !grahas.some(m => MAL.includes(m.id) && (m.rashi === b.rashi || hasAspect(m, b))))
  if (benefics.length >= 2 && clean) {
    yogas.push({
      name: 'Lagnadhi Yoga', sanskrit: 'लग्नाधि योग', category: 'raja',
      strength: new Set(benefics.map(b => getHouse(b, ascRashi))).size === 3 ? 'strong' : 'moderate',
      planets: benefics.map(b => b.id), houses: [6, 7, 8],
      description: `Benefics (${benefics.map(b => b.id).join(', ')}) in 6th, 7th or 8th from Lagna, free of malefics`,
      effect: 'A great and learned person, generous, famous, holds high office and lives happily',
    })
  }

  return yogas
}

// ── Rajabhanga ────────────────────────────────────────────────
// Conditions that spoil the chart's Raja yogas. Only listed when a Raja yoga exists.

function checkRajaBhanga(grahas: GrahaData[], lagnas: LagnaData, found: YogaResult[]): YogaResult[] {
  if (!found.some(y => y.category === 'raja')) return []
  const ascRashi = lagnas.ascRashi ?? 1
  const by = (id: string) => grahas.find(g => g.id === id)
  const seven = grahas.filter(g => SEVEN_IDS.includes(g.id))
  const reasons: string[] = []
  const planets = new Set<string>()

  const su = by('Su'), ju = by('Ju'), mo = by('Mo')
  if (su?.dignity === 'debilitated') { reasons.push('Sun debilitated'); planets.add('Su') }
  if (ju?.dignity === 'debilitated' && !seven.some(g => g.dignity === 'exalted')) {
    reasons.push('Jupiter debilitated with no exalted planet'); planets.add('Ju')
  }
  if (mo && su) {
    const elong = (((mo.lonSidereal - su.lonSidereal) % 360) + 360) % 360
    if (elong > 180 && mo.degree >= 27) { reasons.push('Waning Moon in the last degrees of a sign'); planets.add('Mo') }
    const unaspected = (r: number) => !seven.some(g => aspectsSign(g, r))
    if (unaspected(mo.rashi) && unaspected(ascRashi)) { reasons.push('Moon and Lagna unaspected'); planets.add('Mo') }
  }
  if (!seven.some(g => isKendra(getHouse(g, ascRashi)))) reasons.push('No planet in a kendra')
  const debInLagna = seven.find(g => getHouse(g, ascRashi) === 1 && g.dignity === 'debilitated')
  const malIn10 = seven.find(g => ['Su', 'Ma', 'Sa'].includes(g.id) && getHouse(g, ascRashi) === 10)
  if (debInLagna && malIn10) {
    reasons.push('Debilitated planet in Lagna with a malefic in H10'); planets.add(debInLagna.id); planets.add(malIn10.id)
  }

  if (reasons.length === 0) return []
  return [{
    name: 'Raja Bhanga Yoga', sanskrit: 'राजभंग योग', category: 'malefic',
    strength: reasons.length >= 2 ? 'strong' : 'moderate',
    planets: Array.from(planets), houses: [1],
    description: reasons.join('; '),
    effect: 'The Raja yogas in the chart give less than promised; rise comes with setbacks',
  }]
}

// ── Main function ─────────────────────────────────────────────

export function detectYogas(
  grahas: GrahaData[],
  lagnas: LagnaData,
  options: { gender?: Gender } = {},
): YogaResult[] {
  const ascRashi = lagnas.ascRashi ?? 1
  const allYogas: YogaResult[] = [
    ...checkMahapurusha(grahas, ascRashi),
    ...checkRajaYogas(grahas, lagnas),
    ...checkDhanaYogas(grahas, lagnas),
    ...checkSpecialYogas(grahas, lagnas),
    ...checkViparitaYogas(grahas, lagnas),
    ...checkLunarYogas(grahas, lagnas),
    ...checkParivartana(grahas, lagnas),
    ...checkNabhasaYogas(grahas, lagnas),
    ...checkKartari(grahas, lagnas),
    ...checkNeechaBhanga(grahas, ascRashi),
    ...checkWealthYogas(grahas, lagnas, options.gender),
    ...checkClassicalRajaYogas(grahas, lagnas),
    ...checkGarudaLagnadhi(grahas, lagnas),
  ]
  allYogas.push(...checkRajaBhanga(grahas, lagnas, allYogas))

  const seen = new Set<string>()
  return allYogas.filter(y => {
    if (y.houses) y.houses = Array.from(new Set(y.houses))
    const key = `${y.name}-${[...y.planets].sort().join('-')}`
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
}
