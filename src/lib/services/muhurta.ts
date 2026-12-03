import { z } from 'zod'
import { generateMuhurtaHTML } from '@/lib/pdf/muhurtaHtml'
import { DEFAULT_AYANAMSHA } from '@/types/astrology'
import { getSunriseSunset } from '@/lib/engine/sunrise'
import { formatInTimeZone } from 'date-fns-tz'
import { shiftDateStr } from '@/lib/engine/upagrahas'
import {
  varaFromDateStr,
  getTithi,
  getNakshatra,
  getYoga,
  getKarana,
  getRahuKalam,
  getGulikaKalam,
  getYamaganda,
  getAbhijitMuhurta,
  getHoraLord,
} from '@/lib/engine/nakshatra'
import { dateToJD, getPlanetPosition, SWISSEPH_IDS, getAyanamsha } from '@/lib/engine/ephemeris'
import {
  MUHURTA_ACTIVITIES,
  type MuhurtaActivity,
  type MuhurtaScore,
} from '@/lib/engine/muhurtaAnalysis'
import { scoreMuhurtaFull } from '@/lib/engine/muhurtaElection'
import { calcHouses } from '@/lib/engine/houses'
import { getChoghadiya, getMuhurtaPanchaka } from '@/lib/engine/muhurtaAdvanced'
import type { GrahaId } from '@/types/astrology'
import type { EngineLang } from '@/lib/engine/lang'

const activitySchema = z.string().refine(
  (a): a is MuhurtaActivity => (MUHURTA_ACTIVITIES as readonly string[]).includes(a),
  { message: 'Invalid activity' },
)

export const MuhurtaReportSchema = z.object({
  activity: activitySchema,
  locationName: z.string().min(1).max(200),
  peak: z
    .object({
      time: z.string(),
      score: z.object({
        score: z.number(),
        label: z.string(),
        factors: z.array(z.string()),
      }),
    })
    .optional(),
  dayResults: z
    .array(
      z.object({
        date: z.string(),
        score: z.number(),
        grade: z.string(),
        windows: z.array(z.string()),
        avoid: z.array(z.string()),
        reasons: z.array(z.string()),
      }),
    )
    .max(60)
    .optional(),
  personalNote: z.string().max(500).optional(),
  lang: z.enum(['en', 'hi']).optional(),
})

export function buildMuhurtaReport(input: z.output<typeof MuhurtaReportSchema>) {
  const lang: EngineLang = input.lang === 'hi' ? 'hi' : 'en'
  const html = generateMuhurtaHTML({
    activity: input.activity,
    locationName: input.locationName,
    generatedAt: new Date().toLocaleString(lang === 'hi' ? 'hi-IN' : 'en-IN', {
      timeZone: 'Asia/Kolkata',
    }),
    lang,
    peak: input.peak
      ? {
          time: input.peak.time,
          score: {
            score: input.peak.score.score,
            label: input.peak.score.label as 'Excellent' | 'Good' | 'Neutral' | 'Challenging' | 'Avoid',
            factors: input.peak.score.factors,
          },
        }
      : undefined,
    dayResults: input.dayResults,
    personalNote: input.personalNote,
  })

  return new Response(html, {
    status: 200,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Content-Disposition': 'inline; filename="muhurta-report.html"',
    },
  })
}

function parseEngineLang(raw: string | null): EngineLang {
  return raw === 'hi' ? 'hi' : 'en'
}

export function getMuhurtaTimeline(searchParams: URLSearchParams) {
  let lastStage = 'initialization'
  try {
    lastStage = 'location-parsing'
    const lat = parseFloat(searchParams.get('lat') || '28.6139')
    const lng = parseFloat(searchParams.get('lng') || '77.2090')
    const tz = searchParams.get('tz') || 'Asia/Kolkata'
    // Personal Tara / Chandra Bala only when the caller sends a natal Moon
    const natalNakRaw = Number(searchParams.get('natalNak'))
    const natalSignRaw = Number(searchParams.get('natalSign'))
    const natal = searchParams.has('natalNak') && searchParams.has('natalSign')
      && Number.isInteger(natalNakRaw) && natalNakRaw >= 0 && natalNakRaw <= 26
      && Number.isInteger(natalSignRaw) && natalSignRaw >= 1 && natalSignRaw <= 12
      ? { moonNak: natalNakRaw, moonSign: natalSignRaw }
      : null
    const ayanMode = (searchParams.get('ayan') || DEFAULT_AYANAMSHA) as Parameters<typeof getAyanamsha>[1]
    const mahaLord = (searchParams.get('maha') || '') as GrahaId | ''
    const antarLord = (searchParams.get('antar') || '') as GrahaId | ''
    const lang = parseEngineLang(searchParams.get('lang'))
    const savRaw = searchParams.get('sav') || ''
    const savBindusByRashi = savRaw
      ? savRaw.split(',').map(n => parseInt(n, 10)).filter(n => Number.isFinite(n))
      : undefined
    const savOk = savBindusByRashi && savBindusByRashi.length === 12 ? savBindusByRashi : undefined
    const dasha =
      mahaLord && ['Su', 'Mo', 'Ma', 'Me', 'Ju', 'Ve', 'Sa', 'Ra', 'Ke'].includes(mahaLord)
        ? {
            maha: mahaLord as GrahaId,
            antar:
              antarLord && ['Su', 'Mo', 'Ma', 'Me', 'Ju', 'Ve', 'Sa', 'Ra', 'Ke'].includes(antarLord)
                ? (antarLord as GrahaId)
                : undefined,
          }
        : undefined

    lastStage = 'planetary-engine'
    const startDate = new Date()

    try {
      lastStage = 'ayanamsha'
      const jdStart = dateToJD(startDate)
      getAyanamsha(jdStart, ayanMode)
    } catch (e) {
      console.error('[muhurta/timeline] Ayanamsha initialization failed:', e)
    }

    const intervals = 48
    const timelineData: { time: string; scores: Record<MuhurtaActivity, MuhurtaScore> }[] = []

    // Local civil dates at the requested place (not UTC)
    const dateToday = formatInTimeZone(startDate, tz, 'yyyy-MM-dd')
    const prevDate = shiftDateStr(dateToday, -1)
    const nextDate = shiftDateStr(dateToday, 1)
    const afterNextDate = shiftDateStr(dateToday, 2)

    lastStage = 'sunInfoPrev'
    const sunInfoPrev = getSunriseSunset(prevDate, lat, lng, tz)
    lastStage = 'sunInfoToday'
    const sunInfoToday = getSunriseSunset(dateToday, lat, lng, tz)
    lastStage = 'sunInfoNext'
    const sunInfoNext = getSunriseSunset(nextDate, lat, lng, tz)
    lastStage = 'sunInfoAfterNext'
    const sunInfoAfterNext = getSunriseSunset(afterNextDate, lat, lng, tz)

    // Vedic days run sunrise → next sunrise
    const vedicDays = [
      { dateStr: prevDate, sun: sunInfoPrev, nextSunrise: sunInfoToday.sunrise },
      { dateStr: dateToday, sun: sunInfoToday, nextSunrise: sunInfoNext.sunrise },
      { dateStr: nextDate, sun: sunInfoNext, nextSunrise: sunInfoAfterNext.sunrise },
    ]

    for (let i = 0; i < intervals; i++) {
      const currentTime = new Date(startDate.getTime() + i * 30 * 60 * 1000)
      const jd = dateToJD(currentTime)

      lastStage = `interval-${i}-positions`
      let sunPos, moonPos
      try {
        sunPos = getPlanetPosition(jd, SWISSEPH_IDS.Su, true, false, false, ayanMode)
        moonPos = getPlanetPosition(jd, SWISSEPH_IDS.Mo, true, false, false, ayanMode)
      } catch (epheError) {
        console.error(`[muhurta/timeline] Ephemeris error at interval ${i}:`, epheError)
        continue
      }

      lastStage = `interval-${i}-panchang`
      const tithi = getTithi(moonPos.longitude, sunPos.longitude)
      const nakshatra = getNakshatra(moonPos.longitude)
      const yoga = getYoga(sunPos.longitude, moonPos.longitude)
      const karana = getKarana(moonPos.longitude, sunPos.longitude)
      lastStage = `interval-${i}-kalam`
      const day = vedicDays.find(d => currentTime >= d.sun.sunrise && currentTime < d.nextSunrise)
        ?? (currentTime < sunInfoToday.sunrise ? vedicDays[0] : vedicDays[2])
      const sunInfo = day.sun
      const vara = varaFromDateStr(day.dateStr)

      const rahu = getRahuKalam(sunInfo.sunrise, sunInfo.sunset, vara.number)
      const gulika = getGulikaKalam(sunInfo.sunrise, sunInfo.sunset, vara.number)
      const yamaganda = getYamaganda(sunInfo.sunrise, sunInfo.sunset, vara.number)
      const abhijit = getAbhijitMuhurta(sunInfo.sunrise, sunInfo.sunset)

      const isRahuKalam = currentTime >= rahu.start && currentTime <= rahu.end
      const isGulikaKalam = currentTime >= gulika.start && currentTime <= gulika.end
      const isYamaganda = currentTime >= yamaganda.start && currentTime <= yamaganda.end
      const isAbhijit = abhijit
        ? currentTime >= abhijit.start && currentTime <= abhijit.end
        : false

      lastStage = `interval-${i}-advanced`
      const houseData = calcHouses(jd, lat, lng, ayanMode)
      const lagnaIndex = houseData.ascRashi

      const panchaka = getMuhurtaPanchaka(
        tithi.number,
        vara.number,
        nakshatra.index + 1,
        lagnaIndex,
        lang,
      )

      const choghadiyaRes = getChoghadiya(
        currentTime,
        sunInfo.sunrise,
        sunInfo.sunset,
        day.nextSunrise,
        vara.number,
      )

      let horaLord
      const isDaytime = currentTime >= sunInfo.sunrise && currentTime < sunInfo.sunset
      if (isDaytime) {
        const dayDuration = sunInfo.sunset.getTime() - sunInfo.sunrise.getTime()
        const horaDuration = dayDuration / 12
        const horaIndex = Math.floor(
          (currentTime.getTime() - sunInfo.sunrise.getTime()) / horaDuration,
        )
        horaLord = getHoraLord(vara.lord, horaIndex)
      } else {
        const nightStart = sunInfo.sunset.getTime()
        const nightEnd = day.nextSunrise.getTime()
        const horaDuration = (nightEnd - nightStart) / 12
        const diff = Math.max(0, currentTime.getTime() - nightStart)
        const horaIndex = 12 + Math.min(11, Math.floor(diff / horaDuration))
        horaLord = getHoraLord(vara.lord, horaIndex)
      }

      lastStage = `interval-${i}-scoring`
      const scores = {} as Record<MuhurtaActivity, MuhurtaScore>
      // getPlanetPosition(..., true) already returns sidereal longitudes
      const sunSid = sunPos.longitude
      const moonSid = moonPos.longitude

      for (const act of MUHURTA_ACTIVITIES) {
        try {
          scores[act] = scoreMuhurtaFull(
            act,
            {
              tithi,
              nakshatra,
              yoga,
              karana,
              vara,
              isRahuKalam,
              isGulikaKalam,
              isYamaganda,
              isAbhijit,
              horaLord,
              choghadiya: choghadiyaRes,
              panchaka,
            },
            natal,
            {
              lagnaRashi: lagnaIndex,
              moonLonSidereal: moonSid,
              sunLonSidereal: sunSid,
              dasha,
              savBindusByRashi: savOk,
            },
            lang,
          )
        } catch (scoringError) {
          console.error(`[muhurta/timeline] Scoring error for ${act}:`, scoringError)
          scores[act] = {
            score: 0,
            label: (lang === 'hi' ? 'टालें' : 'Avoid') as MuhurtaScore['label'],
            factors: [lang === 'hi' ? 'गणना में त्रुटि' : 'Error in calculation'],
          }
        }
      }

      timelineData.push({
        time: currentTime.toISOString(),
        scores,
      })
    }

    return Response.json({ success: true, data: timelineData })
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unknown error'
    console.error('[muhurta/timeline] CRITICAL error:', error, { stage: lastStage })
    return Response.json(
      { success: false, error: message, stage: lastStage },
      { status: 500 },
    )
  }
}
