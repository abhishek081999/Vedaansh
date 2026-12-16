// ─────────────────────────────────────────────────────────────
//  src/lib/engine/calculator.ts
//  High-level chart orchestrator — Phase 1 complete
//  Wires: ephemeris → ayanamsha → houses → nakshatra
//         → vargas → arudhas → karakas → dignity → dasha → panchang
// ─────────────────────────────────────────────────────────────

import { calculateVimsopaka } from './vimsopaka'
import { calculateShadbala } from './shadbala'
import { calculateJaiminiBala } from './jaimini/bala'
import { calculateJaiminiTrinity } from './jaimini/trinity'
import type { ShadbalaResult } from '@/types/astrology'
import { getSunriseSunset } from './sunrise'
import {
  SWISSEPH_IDS,
  dateToJD,
  degreeInSign,
  getAyanamsha,
  getPlanetPosition,
  isCombust,
  ketuLongitude,
  signOf,
  toSidereal,
  NODE_IDS,
  cleanupEphemeris,
} from '@/lib/engine/ephemeris'
import { calcHouses, planetHouse } from '@/lib/engine/houses'
import { calcSripatiBhava, planetInSripatiHouse } from '@/lib/engine/sripatiBhava'
import { buildArudhaBundle } from '@/lib/engine/arudhas'
import { calcCharaKarakas } from '@/lib/engine/karakas'
import { getDignity, getJagradadiAvastha, checkYuddha, getYuddhaForPlanet, d1Rashis } from '@/lib/engine/dignity'
import {
  VARGA_FUNCTIONS,
  PLATINUM_VARGAS,
  getVargaPosition,
  type VargaName,
} from '@/lib/engine/vargas'
import { calculateAshtakavarga } from './ashtakavarga'
import { detectYogas }           from './yogas'
import { calcYoginiDasha }       from './dasha/yogini'
import { calcCharaDasha, calcCharaDashaFemale } from './dasha/chara'
import { calcAshtottari }        from './dasha/ashtottari'
import { calcKalachakra }        from './dasha/kalachakra'
import { calcMandookDasha, calcSthirDasha, calcNavamshaDasha, calcBrahmaDasha } from './dasha/jaimini'
import { calcVimshottari } from '@/lib/engine/dasha/vimshottari'
import {
  getKarana, getNakshatra, getTithi,
  getYoga, varaFromDateStr, varaFromNumber,
  getRahuKalam, getGulikaKalam, getYamaganda, getAbhijitMuhurta,
  type GulikaMode,
} from '@/lib/engine/nakshatra'
import {
  DEFAULT_SETTINGS,
  GRAHA_NAMES,
  RASHI_NAMES,
  type ChartOutput,
  type ChartSettings,
  type GrahaData,
  type GrahaId,
  type Rashi,
  type UserPlan,
  type YuddhaResult,
  type UpagrahaData,
  type Gender,
  type HouseSystem,
} from '@/types/astrology'
import { checkGandanta } from './gandanta'
import { checkPushkara } from './pushkara'
import { checkMrityuBhaga } from './mrityuBhaga'
import { calculateYogiPoint } from './yogiPoint'
import { buildChartInterpretation } from './advancedInterpretation'
import { calculateBhavaBala } from './bhavaBala'
import {
  getKPStellar,
  calculateKPSignificators,
  calculateKPCusps,
  calculateRulingPlanets,
  getKPSeedDegree
} from './kpEngine'
import {
  calculateGulikaMaandiOffsets,
  resolveUpagrahaTimeContext,
  calculateNonLuminous,
  calculateBeejaSphuta,
  calculateKshetraSphuta,
  buildUpagrahaData,
} from './upagrahas'
import { calculateSpecialLagnas } from './specialLagnas'

// ── Input ─────────────────────────────────────────────────────

export interface CalculateChartInput {
  name: string
  birthDate: string   // local date
  birthTime: string   // local time
  utcDate: string     // UTC date for calculation
  utcTime: string     // UTC time for calculation
  birthPlace: string
  latitude: number
  longitude: number
  timezone: string
  gender: Gender
  settings?: ChartSettings
  prashnaNumber?: number // KP Horary 1-249
}

// ── Helpers ───────────────────────────────────────────────────

function parseBirthUtc(date: string, time: string): Date {
  const safeTime = /^\d{2}:\d{2}:\d{2}$/.test(time) ? time : `${time}:00`
  return new Date(`${date}T${safeTime}Z`)
}

function buildGrahas(
  jd: number,
  ayanamsha: number,
  sunPos: { longitude: number; latitude: number; speed: number; isRetro: boolean },
  sunPosEquat: { latitude: number },
  nodeMode: 'mean' | 'true' = 'true',
): GrahaData[] {
  const order: Array<Exclude<GrahaId, 'Ke'>> = [
    'Su', 'Mo', 'Ma', 'Me', 'Ju', 'Ve', 'Sa', 'Ra'
  ]

  const sunSidLon = toSidereal(sunPos.longitude, ayanamsha)

  // First pass: calculate all positions without gandanta/yuddha
  const tempGrahas = order.map((id) => {
    // Reuse sunPos if id is 'Su'
    const pos = id === 'Su'
      ? sunPos
      : getPlanetPosition(jd, id === 'Ra' ? NODE_IDS[nodeMode] : SWISSEPH_IDS[id], false)

    const lonSidereal = toSidereal(pos.longitude, ayanamsha)
    const nak = getNakshatra(lonSidereal)
    const rashi = signOf(lonSidereal) as Rashi
    const deg = degreeInSign(lonSidereal)
    const dignity = getDignity(id, rashi, deg)

    // Baladi avastha (Odd/Even signs)
    let baladi = ''
    const isOdd = rashi % 2 !== 0
    if (isOdd) {
      if (deg < 6) baladi = 'Bala'; else if (deg < 12) baladi = 'Kumara'; else if (deg < 18) baladi = 'Yuva'; else if (deg < 24) baladi = 'Vriddha'; else baladi = 'Mrita'
    } else {
      if (deg < 6) baladi = 'Mrita'; else if (deg < 12) baladi = 'Vriddha'; else if (deg < 18) baladi = 'Yuva'; else if (deg < 24) baladi = 'Kumara'; else baladi = 'Bala'
    }

    // Jagradadi avastha
    const jagradadi = getJagradadiAvastha(id, rashi, dignity)

    return {
      id,
      name: GRAHA_NAMES[id],
      lonTropical: pos.longitude,
      lonSidereal,
      latitude: pos.latitude,
      speed: pos.speed,
      isRetro: pos.isRetro,
      isCombust: id !== 'Su' ? isCombust(id, lonSidereal, sunSidLon) : false,
      rashi,
      rashiName: RASHI_NAMES[rashi],
      degree: deg,
      totalDegree: lonSidereal,
      nakshatraIndex: nak.index,
      nakshatraName: nak.name,
      pada: nak.pada,
      dignity,
      avastha: { baladi, jagradadi },
      charaKaraka: null,
      kp: getKPStellar(lonSidereal),
      declination: (id === 'Su' ? sunPosEquat.latitude : getPlanetPosition(jd, id === 'Ra' ? NODE_IDS[nodeMode] : SWISSEPH_IDS[id], false, true).latitude),
    }
  })

  // Get Mercury and Venus for Yuddha calculation
  const mercury = tempGrahas.find((g) => g.id === 'Me')!
  const venus = tempGrahas.find((g) => g.id === 'Ve')!
  const yuddhaResult = checkYuddha(mercury.lonSidereal, venus.lonSidereal)

  // Second pass: add gandanta, yuddha, pushkara, mrityuBhaga to all planets
  const grahas: GrahaData[] = tempGrahas.map((g): GrahaData => ({
    ...g,
    gandanta: checkGandanta(g.lonSidereal),
    yuddha: getYuddhaForPlanet(g.id, mercury.lonSidereal, venus.lonSidereal),
    pushkara: checkPushkara(g.lonSidereal),
    mrityuBhaga: checkMrityuBhaga(g.lonSidereal),
  }))

  // Ketu
  const rahu = grahas.find((g) => g.id === 'Ra')!
  const ketuLonSid = ketuLongitude(rahu.lonSidereal)
  const ketuNak = getNakshatra(ketuLonSid)
  const ketuRashi = signOf(ketuLonSid) as Rashi
  const ketuDeg = degreeInSign(ketuLonSid)
  const kDig = getDignity('Ke', ketuRashi, ketuDeg)

  let kBaladi = ''
  if (ketuRashi % 2 !== 0) {
    if (ketuDeg < 6) kBaladi = 'Bala'; else if (ketuDeg < 12) kBaladi = 'Kumara'; else if (ketuDeg < 18) kBaladi = 'Yuva'; else if (ketuDeg < 24) kBaladi = 'Vriddha'; else kBaladi = 'Mrita'
  } else {
    if (ketuDeg < 6) kBaladi = 'Mrita'; else if (ketuDeg < 12) kBaladi = 'Vriddha'; else if (ketuDeg < 18) kBaladi = 'Yuva'; else if (ketuDeg < 24) kBaladi = 'Kumara'; else kBaladi = 'Bala'
  }

  grahas.push({
    id: 'Ke', name: GRAHA_NAMES.Ke,
    lonTropical: ketuLongitude(rahu.lonTropical),
    lonSidereal: ketuLonSid,
    latitude: -rahu.latitude,
    speed: rahu.speed,
    isRetro: rahu.isRetro,
    isCombust: false,
    rashi: ketuRashi,
    rashiName: RASHI_NAMES[ketuRashi],
    degree: ketuDeg,
    totalDegree: ketuLonSid,
    nakshatraIndex: ketuNak.index,
    nakshatraName: ketuNak.name,
    pada: ketuNak.pada,
    dignity: kDig,
    avastha: { baladi: kBaladi, jagradadi: getJagradadiAvastha('Ke', ketuRashi, kDig) },
    charaKaraka: null,
    kp: getKPStellar(ketuLonSid),
    gandanta: checkGandanta(ketuLonSid),
    yuddha: { isWarring: false, planets: [], winner: null, loser: null, degreeDifference: yuddhaResult.degreeDifference, orb: yuddhaResult.orb },
    pushkara: checkPushkara(ketuLonSid),
    mrityuBhaga: checkMrityuBhaga(ketuLonSid),
    declination: -(rahu.declination || 0),
  })

  // Friend / enemy grades need every planet placed: compound (pañcadhā) relationship with the sign lord.
  const d1 = d1Rashis(grahas)
  for (const g of grahas) g.dignity = getDignity(g.id, g.rashi, g.degree, d1)

  return grahas
}

function vargaNamesForPlan(_plan: UserPlan): VargaName[] {
  // Always compute the full 41-suite so shared Redis cache can serve Platinum.
  // Free/Gold responses are stripped in the API layer.
  return PLATINUM_VARGAS
}

function dashaDepthForPlan(plan: UserPlan): number {
  return plan === 'free' ? 4 : 6
}

// Render free (~512MB) OOMs when 2–3 full charts (~2MB JSON + sweph buffers) overlap.
const MAX_CONCURRENT_CHART_CALC = process.env.CHART_CALC_CONCURRENCY
  ? Math.max(1, Number(process.env.CHART_CALC_CONCURRENCY) || 1)
  : 1
// One slot pool per process, kept on globalThis: route bundles that each load
// this module (calculate, readings, the readiness probe) must share it.
type ChartCalcSlots = { active: number; waiters: Array<() => void> }
const slotsHolder = globalThis as typeof globalThis & { __vedaanshChartCalcSlots?: ChartCalcSlots }
const chartCalcSlots: ChartCalcSlots = (slotsHolder.__vedaanshChartCalcSlots ??= { active: 0, waiters: [] })

async function acquireChartCalc(): Promise<void> {
  if (chartCalcSlots.active < MAX_CONCURRENT_CHART_CALC) {
    chartCalcSlots.active++
    return
  }
  await new Promise<void>((resolve) => chartCalcSlots.waiters.push(resolve))
  chartCalcSlots.active++
}

function releaseChartCalc(): void {
  chartCalcSlots.active--
  const next = chartCalcSlots.waiters.shift()
  if (next) next()
}

/** Number of chart calculations waiting for a free slot on this instance. */
export function getChartCalcQueueDepth(): number {
  return chartCalcSlots.waiters.length
}

// ── Main export ───────────────────────────────────────────────

export async function calculateChart(
  input: CalculateChartInput,
  plan: UserPlan = 'free',
  options: { dashaDepth?: number } = {}
): Promise<ChartOutput> {
  await acquireChartCalc()
  try {
    try {
    const settings = input.settings ?? DEFAULT_SETTINGS
    const birthUtc = parseBirthUtc(input.utcDate, input.utcTime)
    const jd = dateToJD(birthUtc)
    const ayanamshaVal = getAyanamsha(jd, settings.ayanamsha)

  // Grahas
  // Optimization: getPlanetPosition is expensive. We'll pass it into buildGrahas
  // to avoid redundant calls for 'Su' which is needed for combustion.
  const sunPos = getPlanetPosition(jd, SWISSEPH_IDS.Su, false)
  const sunPosEquat = getPlanetPosition(jd, SWISSEPH_IDS.Su, false, true)
  const grahas = buildGrahas(jd, ayanamshaVal, sunPos, sunPosEquat, settings.nodeMode)
  const moon = grahas.find((g) => g.id === 'Mo')!
  const sun = grahas.find((g) => g.id === 'Su')!

  // Houses
  const fixedAsc = input.prashnaNumber ? getKPSeedDegree(input.prashnaNumber) : undefined
  const houses = calcHouses(jd, input.latitude, input.longitude, settings.ayanamsha, settings.houseSystem, fixedAsc)
  


  // Karakas — stamp roles onto grahas
  const karakas = calcCharaKarakas(
    grahas.map((g) => ({ id: g.id, lonSidereal: g.lonSidereal, degree: g.degree })),
    7, // Forced 7-karaka scheme as per Jaimini standards
  )
  for (const g of grahas) {
    g.charaKaraka = karakas.roleOf[g.id] ?? null
  }

  // Arudhas — raw (default) + BPHS-corrected
  const ascRashi = houses.ascRashi
  const grahaSlim = grahas.map((g) => ({ id: g.id, rashi: g.rashi }))
  const { raw: arudhasRaw, bphs: arudhasBphs } = buildArudhaBundle(ascRashi, grahaSlim)

  // Real sunrise/sunset via swisseph rise_trans
  const birthDateStr = input.birthDate  // 'YYYY-MM-DD'
  const { sunrise, sunset } = getSunriseSunset(birthDateStr, input.latitude, input.longitude, input.timezone)
  // Kalams belong to the local birth date's daytime; the Vedic vara runs
  // sunrise → sunrise, so a pre-sunrise birth falls on the previous weekday.
  const civilVara = varaFromDateStr(birthDateStr)
  const vara = birthUtc.getTime() < sunrise.getTime() ? varaFromNumber(civilVara.number - 1) : civilVara
  const rahuKalam = getRahuKalam(sunrise, sunset, civilVara.number)
  const gulikaKalam = getGulikaKalam(sunrise, sunset, civilVara.number, (settings.gulikaMode ?? 'phaladipika') as GulikaMode)
  const yamaganda = getYamaganda(sunrise, sunset, civilVara.number)
  const abhijit = getAbhijitMuhurta(sunrise, sunset)

  // ── Special Lagnas (BPHS; Sun at applicable sunrise) ─────────────────────
  const special = calculateSpecialLagnas({
    birthUtc,
    birthDateStr,
    lat: input.latitude,
    lng: input.longitude,
    tz: input.timezone,
    ayanamshaMode: settings.ayanamsha,
    ascLon: houses.ascendantSidereal,
    ascRashi: houses.ascRashi,
    ascDegreeInRashi: houses.ascDegreeInRashi,
    moonLon: moon.totalDegree,
    moonRashi: moon.rashi,
    rahuLon: grahas.find((g) => g.id === 'Ra')!.totalDegree,
  })

  const lagnaData = {
    ascDegree:        houses.ascendantSidereal,
    ascRashi:         houses.ascRashi,
    ascDegreeInRashi: houses.ascDegreeInRashi,
    mcDegree:         houses.mcSidereal,
    horaLagna:        special.horaLagna,
    ghatiLagna:       special.ghatiLagna,
    bhavaLagna:       special.bhavaLagna,
    vighatiLagna:     special.vighatiLagna,
    pranapada:        special.pranapada,
    sriLagna:         special.sriLagna,
    varnadaLagna:     special.varnadaLagna,
    induLagna:        special.induLagna,
    bhriguBindu:      special.bhriguBindu,
    cusps:            houses.cuspsSidereal,
  }

  // Vargas
  const vargaNames = vargaNamesForPlan(plan)
  const vargas: Record<string, GrahaData[]> = { D1: grahas }
  const natalRashis = d1Rashis(grahas)

  // vargaLagnas: ascendant sign in each varga chart
  // Apply the same divisional function to the ascendant's sidereal longitude
  const vargaLagnas: Record<string, Rashi> = { D1: houses.ascRashi }

  for (const vname of vargaNames) {
    if (vname === 'D1') continue
    const fn = VARGA_FUNCTIONS[vname]
    if (!fn) continue

    const vargaBodies = grahas.map((g) => {
      const pos = getVargaPosition(g.lonSidereal, vname as VargaName)
      const vRashi = pos.rashi as Rashi
      const vNak = getNakshatra(pos.totalDegree)
      const vDignity = getDignity(g.id, vRashi, pos.degree, natalRashis)
      
      let vBaladi = ''
      const isOdd = vRashi % 2 !== 0
      const vDeg = pos.degree
      if (isOdd) {
        if (vDeg < 6) vBaladi = 'Bala'; else if (vDeg < 12) vBaladi = 'Kumara'; else if (vDeg < 18) vBaladi = 'Yuva'; else if (vDeg < 24) vBaladi = 'Vriddha'; else vBaladi = 'Mrita'
      } else {
        if (vDeg < 6) vBaladi = 'Mrita'; else if (vDeg < 12) vBaladi = 'Vriddha'; else if (vDeg < 18) vBaladi = 'Yuva'; else if (vDeg < 24) vBaladi = 'Kumara'; else vBaladi = 'Bala'
      }
      const vJagradadi = getJagradadiAvastha(g.id, vRashi, vDignity)

      // Return optimized object (don't spread the whole natal g if not needed)
      return { 
        id: g.id,
        name: g.name,
        lonTropical: g.lonTropical,
        lonSidereal: pos.totalDegree,
        latitude: g.latitude,
        speed: g.speed,
        rashi: vRashi, 
        rashiName: RASHI_NAMES[vRashi],
        degree: pos.degree,
        totalDegree: pos.totalDegree,
        nakshatraIndex: vNak.index,
        nakshatraName: vNak.name,
        pada: vNak.pada,
        dignity: vDignity,
        avastha: { baladi: vBaladi, jagradadi: vJagradadi },
        charaKaraka: g.charaKaraka,
        isRetro: g.isRetro,
        isCombust: g.isCombust,
        vargaCalculated: true
      }
    })

    const mercuryLon = vargaBodies.find(v => v.id === 'Me')?.totalDegree ?? 0
    const venusLon = vargaBodies.find(v => v.id === 'Ve')?.totalDegree ?? 0

    vargas[vname] = vargaBodies.map((v) => ({
      ...v,
      gandanta: checkGandanta(v.totalDegree),
      pushkara: checkPushkara(v.totalDegree),
      mrityuBhaga: checkMrityuBhaga(v.totalDegree),
      yuddha: getYuddhaForPlanet(v.id as any, mercuryLon, venusLon),
    }))
    
    // Ascendant's varga lagna
    const ascPos = getVargaPosition(houses.ascendantSidereal, vname as VargaName)
    vargaLagnas[vname] = ascPos.rashi as Rashi
  }

  // ── Chalit Chart (Bhava Chalit / Sripati) ───────────────────
  // Asc = 1st madhya, MC = Dasham Madhya; sandhis = junctions between madhyas.
  const sripati = calcSripatiBhava(houses.ascendantSidereal, houses.mcSidereal)

  const chalitBodies = grahas.map(g => {
    const house = planetInSripatiHouse(g.lonSidereal, sripati.sandhis)
    const syntheticRashi = (((houses.ascRashi - 1) + (house - 1)) % 12) + 1 as Rashi
    return {
      ...g,
      rashi: syntheticRashi,
      rashiName: RASHI_NAMES[syntheticRashi],
      vargaCalculated: true,
    }
  })
  vargas['Chalit'] = chalitBodies
  vargaLagnas['Chalit'] = houses.ascRashi

  // Vimsopaka Bala
  const vimsopaka = calculateVimsopaka(grahas, vargas)

  // Yogi Point (prosperity analysis)
  const yogiPoint = calculateYogiPoint(sun.lonSidereal, moon.lonSidereal)
  const shadbala = (calculateShadbala(
    grahas,
    lagnaData,
    birthUtc,
    sunrise,
    sunset,
    moon.totalDegree,
    sun.totalDegree,
    { jd, ayanamsha: ayanamshaVal },
  ) as ShadbalaResult)
  const interpretation = buildChartInterpretation({
    grahas,
    shadbala,
    yogiPoint,
    houses,
    houseSystem: settings.houseSystem,
    ascRashi: lagnaData.ascRashi,
  })

  // Dashas
  const dashaDepth = options.dashaDepth ?? dashaDepthForPlan(plan)
  const vimshottari = calcVimshottari(moon.lonSidereal, birthUtc, dashaDepth)

  // Panchang
  const tithi = getTithi(moon.lonSidereal, sun.lonSidereal)
  const isWaxing = tithi.paksha === 'shukla'
  
  // Update moon data with waxing status for Bhava Bala etc.
  const moonIdx = grahas.findIndex(g => g.id === 'Mo')
  if (moonIdx !== -1) {
    grahas[moonIdx].isWaxingMoon = isWaxing
  }

  const bhavaBala = calculateBhavaBala(shadbala, grahas, lagnaData)

  const yoga = getYoga(sun.lonSidereal, moon.lonSidereal)
  const karana = getKarana(moon.lonSidereal, sun.lonSidereal)
  const moonNak = getNakshatra(moon.lonSidereal)

  return {
    meta: {
      name: input.name, birthDate: input.birthDate, birthTime: input.birthTime,
      birthPlace: input.birthPlace, latitude: input.latitude, longitude: input.longitude,
      timezone: input.timezone, gender: input.gender, settings, calculatedAt: new Date(),
      ayanamshaValue: ayanamshaVal, julianDay: jd,
    },
    grahas,
    lagnas: {
      ascDegree:        lagnaData.ascDegree,
      ascRashi:         lagnaData.ascRashi,
      ascDegreeInRashi: lagnaData.ascDegreeInRashi,
      mcDegree:         lagnaData.mcDegree,
      horaLagna:        lagnaData.horaLagna,
      ghatiLagna:       lagnaData.ghatiLagna,
      bhavaLagna:       lagnaData.bhavaLagna,
      vighatiLagna:     lagnaData.vighatiLagna,
      pranapada:        lagnaData.pranapada,
      sriLagna:         lagnaData.sriLagna,
      varnadaLagna:     lagnaData.varnadaLagna,
      induLagna:        lagnaData.induLagna,
      bhriguBindu:      lagnaData.bhriguBindu,
      cusps:            lagnaData.cusps,
    },
    sripati: {
      lagnaMadhya:     sripati.lagnaMadhya,
      dashamMadhya:    sripati.dashamMadhya,
      saptamaMadhya:   sripati.saptamaMadhya,
      chaturthaMadhya: sripati.chaturthaMadhya,
      madhyas:         sripati.madhyas,
      sandhis:         sripati.sandhis,
    },
    arudhas: arudhasRaw,
    arudhasBphs,
    karakas: {
      scheme: karakas.scheme,
      AK: karakas.AK, AmK: karakas.AmK, BK: karakas.BK, MK: karakas.MK,
      PK: karakas.PK, GK: karakas.GK, DK: karakas.DK, PiK: karakas.PiK,
    },
    vargas,
    vargaLagnas,
    dashas: {
      vimshottari,
      // Non-Vimshottari systems: Maha → Antar → Pratyantar only (3 levels)
      yogini: calcYoginiDasha(moonNak.index, moonNak.degreeInNak, birthUtc, Math.min(dashaDepth, 3)),
      ashtottari: (plan === 'gold' || plan === 'platinum')
        ? calcAshtottari(moon.lonSidereal, birthUtc, Math.min(dashaDepth, 3))
        : [],
      kalachakra: calcKalachakra(moon.lonSidereal, birthUtc, Math.min(dashaDepth, 3)),
      chara: calcCharaDasha(grahas, lagnaData, birthUtc, Math.min(dashaDepth, 3)),
      chara_fe: calcCharaDashaFemale(grahas, lagnaData, birthUtc, Math.min(dashaDepth, 3)),
      mandook: calcMandookDasha(grahas, lagnaData, birthUtc, Math.min(dashaDepth, 3)),
      sthir: calcSthirDasha(grahas, lagnaData, birthUtc, Math.min(dashaDepth, 3)),
      navamsha: calcNavamshaDasha(grahas, lagnaData, birthUtc, Math.min(dashaDepth, 3)),
      brahma: calcBrahmaDasha(grahas, lagnaData, birthUtc, Math.min(dashaDepth, 3)),
      narayana: [], tithi_ashtottari: [], naisargika: [],
    },
    panchang: {
      date: input.birthDate,
      location: { lat: input.latitude, lng: input.longitude, tz: input.timezone },
      vara: { number: vara.number, name: vara.name, lord: vara.lord },
      tithi: { number: tithi.number, name: tithi.name, paksha: tithi.paksha, lord: tithi.lord, endTime: new Date(birthUtc.getTime() + 3600000) },
      nakshatra: { index: moonNak.index, name: moonNak.name, pada: moonNak.pada, lord: moonNak.lord, degree: moonNak.degreeInNak, moonNakshatra: moonNak.name },
      yoga: { number: yoga.number, name: yoga.name, endTime: new Date(birthUtc.getTime() + 3600000) },
      karana: { number: karana.number, name: karana.name, endTime: new Date(birthUtc.getTime() + 1800000) },
      sunrise, sunset, moonrise: null, moonset: null,
      rahuKalam, gulikaKalam, yamaganda, abhijitMuhurta: abhijit, horaTable: [],
    },
    upagrahas: (() => {
      // Day/night window + weekday for Gulika/Maandi (handles pre-sunrise night)
      const ctx = resolveUpagrahaTimeContext(
        birthUtc,
        birthDateStr,
        input.latitude,
        input.longitude,
        input.timezone,
        sunrise,
        sunset,
      )
      const gm = calculateGulikaMaandiOffsets(ctx.periodDurationMs, ctx.dayVara, ctx.isDay)
      const gDate = new Date(ctx.periodStart.getTime() + gm.gulikaMs)
      const mDate = new Date(ctx.periodStart.getTime() + gm.maandiMs)

      const hG = calcHouses(dateToJD(gDate), input.latitude, input.longitude, settings.ayanamsha, settings.houseSystem)
      const hM = calcHouses(dateToJD(mDate), input.latitude, input.longitude, settings.ayanamsha, settings.houseSystem)

      // Aprakasha grahas from sidereal Sun (BPHS: +133°20′ chain)
      const nl = calculateNonLuminous(sun.lonSidereal)

      const vLon = grahas.find(g => g.id === 'Ve')?.lonSidereal ?? 0
      const jLon = grahas.find(g => g.id === 'Ju')?.lonSidereal ?? 0
      const mLon = grahas.find(g => g.id === 'Ma')?.lonSidereal ?? 0

      const beeja = calculateBeejaSphuta(sun.lonSidereal, vLon, jLon)
      const kshetra = calculateKshetraSphuta(moon.lonSidereal, mLon, jLon)

      const res: Record<string, UpagrahaData> = {
        Gulika: buildUpagrahaData('Gulika', hG.ascendantSidereal),
        Maandi: buildUpagrahaData('Maandi', hM.ascendantSidereal),
        Dhooma: buildUpagrahaData('Dhooma', nl.Dhooma),
        Vyatipata: buildUpagrahaData('Vyatipata', nl.Vyatipata),
        Paridhi: buildUpagrahaData('Paridhi', nl.Paridhi),
        Indrachapa: buildUpagrahaData('Indrachapa', nl.Indrachapa),
        Upaketu: buildUpagrahaData('Upaketu', nl.Upaketu),
        'Beeja Sphuta': buildUpagrahaData('Beeja Sphuta', beeja),
        'Kshetra Sphuta': buildUpagrahaData('Kshetra Sphuta', kshetra),
      }
      return res
    })(),
    shadbala,
    vimsopaka,
    bhavaBala,
    ashtakavarga: calculateAshtakavarga(grahas, lagnaData),
    yogas: detectYogas(grahas, lagnaData, { gender: input.gender }),
    yogiPoint,
    kp: (() => {
      // KP is always read on Placidus cusps, whatever house system the chart uses.
      let kpHouses = houses
      let houseSystem: HouseSystem = settings.houseSystem
      if (settings.houseSystem !== 'placidus') {
        try {
          kpHouses = calcHouses(jd, input.latitude, input.longitude, settings.ayanamsha, 'placidus', fixedAsc)
          houseSystem = 'placidus'
        } catch {
          // Placidus is undefined near the poles; keep the chart's own cusps.
        }
      }
      return {
        significators: calculateKPSignificators(grahas, kpHouses),
        cusps:         calculateKPCusps(kpHouses),
        rulingPlanets: calculateRulingPlanets(jd, input.latitude, input.longitude, ayanamshaVal, vara.number),
        houseSystem,
      }
    })(),
    jaiminiBala: calculateJaiminiBala({ grahas, karakas, lagnas: lagnaData }),
    jaiminiTrinity: calculateJaiminiTrinity({ grahas, karakas, lagnas: lagnaData }),
    interpretation,
  }
    } finally {
      cleanupEphemeris()
    }
  } finally {
    releaseChartCalc()
  }
}