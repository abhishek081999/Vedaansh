import { redis, CACHE_TTL, atlasCacheKey, atlasReverseCacheKey } from '@/lib/redis'
import { resolveTimezone } from '@/lib/geo/timezone'

/** Per-request cap on each upstream geocoder, so one hanging service cannot stall the fallback chain. */
const GEOCODER_TIMEOUT_MS = 5000

// ── Types ──────────────────────────────────────────────────────
interface LocationResult {
  name:      string
  country:   string
  admin1:    string    // State/Province
  latitude:  number
  longitude: number
  timezone:  string
  population:number
}

// ── Photon API Types ───────────────────────────────────────────
interface PhotonFeature {
  geometry: { coordinates: [number, number] }
  properties: {
    name?: string
    city?: string
    state?: string
    country?: string
    osm_value?: string
    extent?: [number, number, number, number]
  }
}

// Third-party geocoder fallbacks: only the fields we read.
interface OpenMeteoResult { name?: string; latitude: number; longitude: number; admin1?: string; country?: string }
interface NominatimResult { name?: string; lat: string; lon: string; type?: string; display_name?: string }

function atlasLookup(searchParams: URLSearchParams) {
  const q = searchParams.get('q')?.trim()
  const latParam = searchParams.get('lat')
  const lngParam = searchParams.get('lng')
  if (latParam && lngParam) {
    const lat = parseFloat(latParam)
    const lng = parseFloat(lngParam)
    if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
      return Response.json({ error: 'Invalid coordinates' }, { status: 400 })
    }
    return { kind: 'reverse' as const, key: atlasReverseCacheKey(lat, lng), lat, lng }
  }
  if (!q || q.length < 2) return Response.json({ results: [] })
  return { kind: 'search' as const, key: atlasCacheKey(q), q }
}

export async function cachedAtlasResult(params: URLSearchParams) {
  const lookup = atlasLookup(params)
  if (lookup instanceof Response) return lookup
  if (lookup.kind === 'reverse') {
    try {
      const cached = await redis.get<LocationResult>(lookup.key)
      return cached ? Response.json({ results: [cached], fromCache: true }) : null
    } catch (err) {
      console.error('[atlas/reverse] Error:', err)
      return Response.json({ results: [] })
    }
  }
  const results = await redis.get<LocationResult[]>(lookup.key)
  return results?.length ? Response.json({ results, fromCache: true }, {
    headers: { 'Cache-Control': 'public, s-maxage=86400, stale-while-revalidate=3600' },
  }) : null
}

export async function searchAtlas(params: URLSearchParams) {
  const lookup = atlasLookup(params)
  if (lookup instanceof Response) return lookup

  if (lookup.kind === 'reverse') {
    const { lat, lng } = lookup
    try {
      const tz = resolveTimezone(lat, lng)

      // The place name is optional: a geocoder outage must not lose the timezone.
      let place: { city?: string; locality?: string; countryName?: string; principalSubdivision?: string } = {}
      let placeResolved = false
      try {
        const res = await fetch(`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lng}&localityLanguage=en`, {
          next: { revalidate: 604800 },
          signal: AbortSignal.timeout(GEOCODER_TIMEOUT_MS),
        })
        if (!res.ok) throw new Error(`BigDataCloud API error ${res.status}`)
        place = await res.json()
        placeResolved = true
      } catch (err) {
        console.warn('[atlas/reverse] Place name lookup failed:', err instanceof Error ? err.message : err)
      }

      const result: LocationResult = {
        name:      place.city || place.locality || 'Current Location',
        country:   place.countryName || '',
        admin1:    place.principalSubdivision || '',
        latitude:  lat,
        longitude: lng,
        timezone:  tz,
        population: 0
      }

      if (!placeResolved) {
        return Response.json({ results: [result], fromCache: false })
      }

      // Cache in Redis (7 days)
      await redis.set(lookup.key, result, CACHE_TTL.ATLAS)

      return Response.json({ results: [result], fromCache: false })
    } catch (err) {
      console.error('[atlas/reverse] Error:', err)
      return Response.json({ results: [] })
    }
  }

  const { q } = lookup
  try {
    let features: PhotonFeature[] = []

    try {
      const photonUrl = `https://photon.komoot.io/api/?q=${encodeURIComponent(q)}&limit=10`
      const photonRes = await fetch(photonUrl, { signal: AbortSignal.timeout(GEOCODER_TIMEOUT_MS) })
      if (!photonRes.ok) {
        const text = await photonRes.text()
        throw new Error(`Photon API error ${photonRes.status}: ${text.slice(0, 100)}`)
      }
      const photonData = await photonRes.json()
      features = photonData.features || []
    } catch (primaryErr) {
      console.warn('[atlas/search] Primary geocoder failed, falling back...', primaryErr instanceof Error ? primaryErr.message : primaryErr)

      try {
        // Fallback 1: Open-Meteo
        const meteoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=10&format=json`
        const meteoRes = await fetch(meteoUrl, { signal: AbortSignal.timeout(GEOCODER_TIMEOUT_MS) })
        if (!meteoRes.ok) {
          const text = await meteoRes.text()
          throw new Error(`Open-Meteo API error ${meteoRes.status}: ${text.slice(0, 100)}`)
        }
        const meteoData = await meteoRes.json()
        features = ((meteoData.results ?? []) as OpenMeteoResult[]).map((item) => ({
          geometry: { coordinates: [item.longitude, item.latitude] },
          properties: {
            name: item.name,
            state: item.admin1,
            country: item.country,
          }
        }))
      } catch (secondaryErr) {
        console.warn('[atlas/search] Open-Meteo geocoder failed, falling back to Nominatim...', secondaryErr instanceof Error ? secondaryErr.message : secondaryErr)
        // Fallback 2: Nominatim
        const nomUrl = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(q)}&format=json&limit=10`
        const nomRes = await fetch(nomUrl, {
          headers: { 'User-Agent': 'VedaanshAstrology/1.0' },
          signal: AbortSignal.timeout(GEOCODER_TIMEOUT_MS),
        })

        if (!nomRes.ok) {
          const text = await nomRes.text()
          throw new Error(`Fallback API error ${nomRes.status}: ${text.slice(0, 100)}`)
        }
        const nomData = await nomRes.json()

        // Convert Nominatim format to Photon format
        features = (nomData as NominatimResult[]).map((item) => ({
          geometry: { coordinates: [parseFloat(item.lon), parseFloat(item.lat)] },
          properties: {
            name: item.name,
            city: item.type === 'city' ? item.name : undefined,
            country: item.display_name?.split(',').pop()?.trim()
          }
        }))
      }
    }

    // Map features to our standard interface + Parallel TZ Lookup
    const results: LocationResult[] = await Promise.all(
      features.map(async (feat) => {
        const [lng, lat] = feat.geometry.coordinates

        const name    = feat.properties.name || feat.properties.city || 'Unknown'
        const country = feat.properties.country || ''
        const admin1  = feat.properties.state || ''

        const timezone = resolveTimezone(lat, lng)

        return {
          name,
          country,
          admin1,
          latitude:  lat,
          longitude: lng,
          timezone,
          population: 0
        }
      })
    )

    // Only cache if we actually have results
    if (results.length > 0) {
      await redis.set(lookup.key, results, CACHE_TTL.ATLAS)
    }

    return Response.json(
      { results, fromCache: false },
      {
        headers: {
          'Cache-Control': 'public, max-age=86400, stale-while-revalidate=3600',
        },
      },
    )
  } catch (err) {
    console.error('[atlas/search] Error:', err instanceof Error ? err.message : err)
    return Response.json({ results: [] })
  }
}
