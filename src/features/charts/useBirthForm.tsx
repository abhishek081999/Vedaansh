'use client'
// Birth form state: fields, place search, timezone, URL prefill and submit.
import React, { useState, useRef, useCallback, useEffect, useId } from 'react'
import { useSearchParams } from 'next/navigation'
import { useTranslations } from 'next-intl'
import type { ChartSettings, Gender } from '@/types/astrology'
import { DEFAULT_SETTINGS } from '@/types/astrology'
import { parseCoordinate } from '@/lib/atlas/coords'
import { useSession } from 'next-auth/react'
import { track } from '@/lib/monitoring/analytics'
import { routeKey } from '@/lib/monitoring/journey'
import { useFetchCalculatedChart } from '@/features/charts/calculateQuery'
import { ApiError, apiFetch } from '@/lib/query/api'
import { reverseAtlas, searchAtlas } from '@/lib/query/atlas'
import { DELHI_DEFAULT, FALLBACK_TZ_LIST, nowIST, LocationResult, BirthFormProps, BirthFormSaveOutcome, EMPTY_TAGS, tagsEqual } from './birthFormShared'

/** The URL params that pick a chart; other params (tab, chartId) do not count. */
function birthUrlKey(params: URLSearchParams | { get(name: string): string | null }): string {
  return ['name', 'birthDate', 'birthTime', 'lat', 'lng', 'tz', 'gender'].map((k) => params.get(k) ?? '').join('|')
}

export function useBirthForm({ onResult, onLoading, autoSubmit = false, onSaveTagsChange, initialTags = EMPTY_TAGS, initialName = 'Untitled', savedChartId = null, initialData }: BirthFormProps) {

  const fetchChart = useFetchCalculatedChart()

  const t = useTranslations('chart.birthForm')
  const fieldId = useId()
  const ids = {
    name: `${fieldId}-name`,
    gender: `${fieldId}-gender`,
    date: `${fieldId}-date`,
    time: `${fieldId}-time`,
    place: `${fieldId}-place`,
    lat: `${fieldId}-lat`,
    lng: `${fieldId}-lng`,
    tz: `${fieldId}-tz`,
    ayanamsha: `${fieldId}-ayanamsha`,
    houseSystem: `${fieldId}-house`,
    karaka: `${fieldId}-karaka`,
    nodes: `${fieldId}-nodes`,
    saveLibrary: `${fieldId}-save`,
  }

  const { date: todayDate, time: nowTime } = nowIST()
  const searchParams = useSearchParams()

  const { data: session } = useSession()
  const [name, setName] = useState(initialData?.name || initialName)
  // Pre-check when editing an already-saved library chart
  const [saveToLibrary, setSaveToLibrary] = useState(!!savedChartId)
  const [saveTags, setSaveTags] = useState<string[]>(initialTags)
  // Content key — parent may pass a new array ref with the same tags every render
  const initialTagsKey = JSON.stringify(initialTags)

  useEffect(() => {
    const next = JSON.parse(initialTagsKey) as string[]
    setSaveTags((prev) => (tagsEqual(prev, next) ? prev : next))
  }, [initialTagsKey])

  useEffect(() => {
    if (savedChartId) setSaveToLibrary(true)
  }, [savedChartId])
  const [date, setDate] = useState(initialData?.birthDate || todayDate)
  const [time, setTime] = useState(initialData?.birthTime || nowTime)
  const [place, setPlace] = useState(initialData?.birthPlace || DELHI_DEFAULT.place)
  const [lat, setLat] = useState<number | null>(initialData?.latitude ?? DELHI_DEFAULT.lat)
  const [lng, setLng] = useState<number | null>(initialData?.longitude ?? DELHI_DEFAULT.lng)
  // String mirrors so typing "28." / "73.5" is not collapsed by number parse on every keystroke
  const [latInput, setLatInput] = useState(
    String(initialData?.latitude ?? DELHI_DEFAULT.lat),
  )
  const [lngInput, setLngInput] = useState(
    String(initialData?.longitude ?? DELHI_DEFAULT.lng),
  )
  const [tz, setTz] = useState(initialData?.timezone || DELHI_DEFAULT.tz)
  const [gender, setGender] = useState<Gender>(initialData?.gender || 'male')
  const [settings, setSettings] = useState<ChartSettings>(initialData?.settings || DEFAULT_SETTINGS)

  const [locationResults, setLocationResults] = useState<LocationResult[]>([])
  const [searchOpen, setSearchOpen] = useState(false)
  const [searching, setSearching] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [showAdvanced, setShowAdvanced] = useState(false)
  const [tzOpen, setTzOpen] = useState(false)
  const [manualMode, setManualMode] = useState(false)
  const [isMobile, setIsMobile] = useState(false)

  const applyLat = (n: number | null) => {
    setLat(n)
    setLatInput(n == null || !Number.isFinite(n) ? '' : String(n))
  }
  const applyLng = (n: number | null) => {
    setLng(n)
    setLngInput(n == null || !Number.isFinite(n) ? '' : String(n))
  }

  /** Keep free-form text while typing; only commit a number when the value looks complete. */
  const handleCoordTyping = (axis: 'lat' | 'lng', raw: string) => {
    // Digits, one optional leading minus, decimal / DMS separators
    if (raw !== '' && !/^-?[\d.:\s°'"]*$/.test(raw)) return
    if (axis === 'lat') setLatInput(raw)
    else setLngInput(raw)

    const trimmed = raw.trim()
    if (trimmed === '') {
      if (axis === 'lat') setLat(null)
      else setLng(null)
      return
    }
    // Incomplete: "-", "28.", "28:", "28°" — keep string, don't rewrite the field
    if (
      trimmed === '-' ||
      trimmed === '.' ||
      trimmed === '-.' ||
      /[-.:\s°'"]$/.test(trimmed)
    ) {
      return
    }
    const n = parseCoordinate(trimmed)
    if (!Number.isFinite(n)) return
    if (axis === 'lat') setLat(n)
    else setLng(n)
  }

  const commitCoordInput = (axis: 'lat' | 'lng') => {
    const raw = (axis === 'lat' ? latInput : lngInput).trim()
    if (!raw || raw === '-' || raw === '.' || raw === '-.') {
      if (axis === 'lat') applyLat(null)
      else applyLng(null)
      return
    }
    const n = parseCoordinate(raw)
    if (!Number.isFinite(n)) return
    if (axis === 'lat') setLat(n)
    else setLng(n)
  }
  
  // Timezone list for manual entry
  // Initialized with fallback list to avoid hydration mismatch between server/client
  const [tzList, setTzList] = useState(FALLBACK_TZ_LIST)

  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth <= 640)
    check()
    window.addEventListener('resize', check)
    return () => window.removeEventListener('resize', check)
  }, [])

  useEffect(() => {
    // Populate full IANA list on client mount
    if (typeof Intl !== 'undefined' && (Intl as any).supportedValuesOf) {
      try {
        const fullList = (Intl as any).supportedValuesOf('timeZone') as string[]
        // Ensure both modern and legacy names are available for common Indian zones
        if (!fullList.includes('Asia/Kolkata')) fullList.push('Asia/Kolkata')
        if (!fullList.includes('Asia/Calcutta')) fullList.push('Asia/Calcutta')

        const sorted = [...new Set(fullList)].sort((a, b) => {
          const aAsia = a.startsWith('Asia/')
          const bAsia = b.startsWith('Asia/')
          if (aAsia && !bAsia) return -1
          if (!aAsia && bAsia) return 1
          return a.localeCompare(b)
        })
        setTzList(sorted)
      } catch (e) {
        console.warn("Full timezone list not supported", e)
      }
    }
  }, [])

  const searchTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const searchCache = useRef<Map<string, LocationResult[]>>(new Map())
  const dropdownRef = useRef<HTMLDivElement>(null)
  /**
   * Birth params of the URL this form last hydrated from or submitted on.
   * A new value (Back/Forward or a link to another chart) hydrates again;
   * the same value (tab changes, the URL sync after submit) does not.
   */
  const handledUrl = useRef<string | null>(null)

  // ── Pre-fill and Auto-submit from URL ────────────────────────

  useEffect(() => {
    const urlKey = birthUrlKey(searchParams)
    if (handledUrl.current === urlKey) return
    // Blank "new chart" session — never hydrate/submit from leftover URL birth params
    if (searchParams.get('new') === 'true') return

    const pName = searchParams.get('name')
    const pDate = searchParams.get('birthDate')
    const pTime = searchParams.get('birthTime')
    const pPlace = searchParams.get('birthPlace')
    const pLat = searchParams.get('lat')
    const pLng = searchParams.get('lng')
    const pTz = searchParams.get('tz')
    const pGender = searchParams.get('gender') as Gender | null

    if (pName && pDate && pTime && pLat && pLng) {
      const n = pName
      const d = pDate
      const t = pTime
      const pl = pPlace || ''
      const lt = parseFloat(pLat)
      const lg = parseFloat(pLng)
      const tzone = pTz || '' // Start empty if not provided from URL
      const g = pGender || gender

      setName(n)
      setDate(d)
      setTime(t)
      setPlace(pl)
      applyLat(lt)
      applyLng(lg)
      if (pGender) setGender(pGender)

      // Prefill only when chart is already hydrated (Open Chart / prior calc).
      // Recalc only when parent asks via autoSubmit.
      if (!autoSubmit) {
        handledUrl.current = urlKey
        if (tzone) setTz(tzone)
        return
      }

      handledUrl.current = urlKey
      if (tzone) {
        setTz(tzone)
        setTimeout(() => submitChart(n, d, t, pl, lt, lg, tzone, g, settings), 150)
      } else {
        // If coords provided but no TZ, we MUST resolve it first to avoid UTC bug
        reverseAtlas(lt, lg)
          .then(results => {
            const resolvedTz = results[0]?.timezone || 'Asia/Kolkata' // Default to IST if all else fails
            setTz(resolvedTz)
            submitChart(n, d, t, pl, lt, lg, resolvedTz, g, settings)
          })
          .catch(() => {
            setTz('Asia/Kolkata')
            submitChart(n, d, t, pl, lt, lg, 'Asia/Kolkata', g, settings)
          })
      }
    } else if (autoSubmit && initialData) {
      handledUrl.current = urlKey
      const resolvedTz = initialData.timezone || 'Asia/Kolkata'
      const g = initialData.gender || 'male'
      setTz(resolvedTz)
      setGender(g)
      setTimeout(() => submitChart(
        initialData.name,
        initialData.birthDate,
        initialData.birthTime,
        initialData.birthPlace,
        initialData.latitude,
        initialData.longitude,
        resolvedTz,
        g,
        initialData.settings || DEFAULT_SETTINGS
      ), 150)
    } else if (autoSubmit) {
      handledUrl.current = urlKey
      setTz(DELHI_DEFAULT.tz)
      setGender('male')
      setTimeout(() => submitChart(
        DELHI_DEFAULT.name,
        todayDate,
        nowTime,
        DELHI_DEFAULT.place,
        DELHI_DEFAULT.lat,
        DELHI_DEFAULT.lng,
        DELHI_DEFAULT.tz,
        'male',
        DEFAULT_SETTINGS,
      ), 150)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs once per URL (handledUrl guard); submitChart is re-created each render
  }, [searchParams, autoSubmit, initialData])

  // ── Location search ───────────────────────────────────────

  const searchLocations = useCallback(async (q: string) => {
    const query = q.trim().toLowerCase()
    if (query.length < 2) { setLocationResults([]); return }
    
    // Check cache first
    if (searchCache.current.has(query)) {
      setLocationResults(searchCache.current.get(query) || [])
      setSearchOpen(true)
      return
    }

    setSearching(true)
    try {
      let results: LocationResult[] = await searchAtlas(query)
      
      // Client-side fix: If any result still says UTC but is in SAARC region, fix it
      results = results.map((loc: LocationResult) => {
        if (loc.timezone === 'UTC') {
          const isNepal = loc.country === 'Nepal' || (loc.latitude > 26.0 && loc.latitude < 30.5 && loc.longitude > 80.0 && loc.longitude < 88.5)
          const isIndia = !isNepal && (loc.latitude > 6.7 && loc.latitude < 37.5 && loc.longitude > 68.1 && loc.longitude < 97.4)
          if (isNepal) return { ...loc, timezone: 'Asia/Kathmandu' }
          if (isIndia) return { ...loc, timezone: 'Asia/Kolkata' }
        }
        return loc
      })
      
      // Only cache if results are GOOD (no UTC for India/Nepal)
      const hasBadUTC = results.some((r: LocationResult) => 
        r.timezone === 'UTC' && r.latitude > 6.7 && r.latitude < 37.5 && r.longitude > 68.1 && r.longitude < 97.4
      )
      
      if (!hasBadUTC && results.length > 0) {
        searchCache.current.set(query, results)
      }
      
      setLocationResults(results)
      setSearchOpen(true)
    } catch (e) {
      if (e instanceof ApiError) setError(e.message || t('errors.search'))
      setLocationResults([])
    } finally {
      setSearching(false)
    }
  }, [t])

  const useMyLocation = () => {
    if (!navigator.geolocation) {
      setError(t('errors.location'))
      return
    }
    setError(null)
    setSearching(true)
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude: lt, longitude: lg } = pos.coords
        applyLat(lt)
        applyLng(lg)
        const fallbackPlace = t('currentLocation', { lat: lt.toFixed(2), lng: lg.toFixed(2) })
        // Reverse geocode via atlas search (approximate)
        try {
          const results = await reverseAtlas(lt, lg)
          if (results[0]) {
            const loc = results[0]
            setPlace(`${loc.name}, ${loc.country}`)
            setTz(loc.timezone)
          } else {
            setPlace(fallbackPlace)
          }
        } catch {
          setPlace(fallbackPlace)
        } finally {
          setSearching(false)
        }
      },
      () => {
        setSearching(false)
        setError(t('errors.location'))
      }
    )
  }

  const resolveTimezoneFromCoords = async () => {
    const latVal = manualMode ? parseCoordinate(latInput.trim()) : lat
    const lngVal = manualMode ? parseCoordinate(lngInput.trim()) : lng
    if (latVal === null || lngVal === null || !Number.isFinite(latVal) || !Number.isFinite(lngVal)) return
    if (manualMode) {
      setLat(latVal)
      setLng(lngVal)
    }
    setSearching(true)
    try {
      const results = await reverseAtlas(latVal, lngVal)
      if (results[0]?.timezone) {
        let resolvedTz = results[0].timezone
        // Client-side fix for UTC fallback in SAARC
        if (resolvedTz === 'UTC') {
          const loc = results[0]
          const isNepal = loc.country === 'Nepal' || (latVal > 26.0 && latVal < 30.5 && lngVal > 80.0 && lngVal < 88.5)
          const isIndia = !isNepal && (latVal > 6.7 && latVal < 37.5 && lngVal > 68.1 && lngVal < 97.4)
          if (isNepal) resolvedTz = 'Asia/Kathmandu'
          else if (isIndia) resolvedTz = 'Asia/Kolkata'
        }
        setTz(resolvedTz)
      }
    } catch {
      // ignore
    } finally {
      setSearching(false)
    }
  }

  // Auto-calculate is disabled — chart only recalculates on explicit button click.
  // (The initial autoSubmit on mount still works via the URL/defaults effect above.)

  const handlePlaceChange = (val: string) => {
    setPlace(val)
    applyLat(null)
    applyLng(null)
    if (searchTimer.current) clearTimeout(searchTimer.current)
    
    // If it's in cache, show it immediately
    const query = val.trim().toLowerCase()
    if (query.length >= 2 && searchCache.current.has(query)) {
        setLocationResults(searchCache.current.get(query)!)
        setSearchOpen(true)
    }

    searchTimer.current = setTimeout(() => searchLocations(val), 400)
  }

  const selectLocation = (loc: LocationResult) => {
    setPlace(`${loc.name}${loc.admin1 ? ', ' + loc.admin1 : ''}, ${loc.country}`)
    applyLat(loc.latitude)
    applyLng(loc.longitude)
    setTz(loc.timezone)
    setLocationResults([])
    setSearchOpen(false)
    setManualMode(false) // Exit manual mode if picking from list
  }

  // Close dropdown on outside click
  useEffect(() => {
    function handler(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setSearchOpen(false)
      }
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  // ── Core calculation ──────────────────────────────────────




  async function submitChart(
    nameVal: string, dateVal: string, timeVal: string,
    placeVal: string, latVal: number, lngVal: number,
    tzVal: string, genderVal: Gender, settingsVal: ChartSettings,
  ) {
    // Prevent the URL-param effect from re-POSTing the URL this submit started
    // from while the chart and router.replace catch up.
    handledUrl.current = birthUrlKey(searchParams)
    setError(null)
    setLoading(true)
    onLoading?.(true)

    try {
      const safeTime = /^\d{2}:\d{2}:\d{2}$/.test(timeVal) ? timeVal : `${timeVal}:00`
      let data
      try {
        data = await fetchChart({
          name: nameVal.trim() || 'Delhi',
          birthDate: dateVal,
          birthTime: safeTime,
          birthPlace: placeVal,
          latitude: latVal,
          longitude: lngVal,
          timezone: tzVal,
          gender: genderVal,
          settings: settingsVal,
        })
      } catch (e) {
        setError(e instanceof ApiError ? e.message : t('errors.calc'))
        return
      }
      track('chart_calculated', { source: 'birth_form', from: routeKey(window.location.pathname), signedIn: Boolean(session?.user), saveToLibrary: Boolean(saveToLibrary && session?.user) })

      // If "Save to Library" is checked and user is logged in, save or update
      if (saveToLibrary && session?.user) {
        const payload = {
          name: nameVal.trim() || 'Natal Chart',
          birthDate: dateVal,
          birthTime: safeTime,
          birthPlace: placeVal,
          latitude: latVal,
          longitude: lngVal,
          timezone: tzVal,
          gender: genderVal,
          settings: settingsVal,
          tags: saveTags,
        }
        let save: BirthFormSaveOutcome
        try {
          if (savedChartId) {
            await apiFetch(`/api/chart/${savedChartId}`, { method: 'PATCH', json: payload })
            save = { chartId: String(savedChartId) }
          } else {
            const json = await apiFetch<{ chartId?: string }>('/api/chart/save', { method: 'POST', json: payload })
            save = { chartId: json.chartId ? String(json.chartId) : undefined }
          }
        } catch (e) {
          console.error('Failed to auto-save chart:', e)
          save = { error: e }
        }
        onResult(data, save)
        return
      }

      onResult(data)
    } catch {
      setError(t('errors.network'))
    } finally {
      setLoading(false)
      onLoading?.(false)
    }
  }

  // ── Form submit ───────────────────────────────────────────

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) { setError(t('errors.name')); return }
    if (!date) { setError(t('errors.date')); return }
    const dParts = date.split('-')
    const isNeg = date.startsWith('-') && dParts.length > 3
    const yVal = isNeg ? '-' + dParts[1] : dParts[0]
    if (!yVal || isNaN(parseInt(yVal))) {
      setError(t('errors.year'))
      return
    }
    let latVal = lat
    let lngVal = lng
    if (manualMode) {
      const parsedLat = parseCoordinate(latInput.trim())
      const parsedLng = parseCoordinate(lngInput.trim())
      if (!latInput.trim() || !lngInput.trim() || !Number.isFinite(parsedLat) || !Number.isFinite(parsedLng)) {
        setError(t('errors.coords'))
        return
      }
      if (parsedLat < -90 || parsedLat > 90 || parsedLng < -180 || parsedLng > 180) {
        setError(t('errors.range'))
        return
      }
      latVal = parsedLat
      lngVal = parsedLng
      setLat(parsedLat)
      setLng(parsedLng)
    }

    if (latVal === null || lngVal === null) {
      setError(t('errors.place'))
      return
    }

    // If in manual mode, use the coordinates as the place name
    const finalPlace = manualMode
      ? `Manual (${latVal.toFixed(4)}, ${lngVal.toFixed(4)})`
      : place

    await submitChart(name, date, time, finalPlace, latVal, lngVal, tz, gender, settings)
  }

  // ── Date Part Handlers ────────────────────────────────────

  const handleDatePartChange = (part: 'y' | 'm' | 'd', val: string | number) => {
    const dParts = date.split('-')
    const isNeg = date.startsWith('-') && dParts.length > 3
    let y = isNeg ? '-' + dParts[1] : dParts[0]
    let m = dParts[isNeg ? 2 : 1] || '01'
    let d = dParts[isNeg ? 3 : 2] || '01'
    
    if (part === 'y') {
      y = val.toString()
    } else if (part === 'm') {
      m = String(val).padStart(2, '0')
    } else if (part === 'd') {
      d = String(val).padStart(2, '0')
    }

    // Validate day count for the month (e.g. Feb 31 -> Feb 28/29)
    // Only validate if we have a valid year and month
    const yInt = parseInt(y)
    const mInt = parseInt(m)
    let dInt = parseInt(d)
    
    if (!isNaN(yInt) && !isNaN(mInt)) {
      const maxDays = new Date(yInt, mInt, 0).getDate()
      if (dInt > maxDays) dInt = maxDays
      d = String(dInt).padStart(2, '0')
    }

    setDate(`${y}-${m}-${d}`)
  }

  const handleTimePartChange = (part: 'h' | 'm' | 's' | 'p', val: string | number) => {
    const parts = time.split(':')
    let h24 = parseInt(parts[0]) || 0
    let m = parseInt(parts[1]) || 0
    let s = parseInt(parts[2]) || 0
    
    // Current 12h state
    let h12 = h24 % 12 || 12
    let ampm = h24 >= 12 ? 'PM' : 'AM'

    if (part === 'h') h12 = val as number
    else if (part === 'm') m = val as number
    else if (part === 's') s = val as number
    else if (part === 'p') ampm = val as string

    // Back to 24h
    let newH24 = h12 % 12
    if (ampm === 'PM') newH24 += 12
    
    const tStr = `${String(newH24).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
    setTime(tStr)
  }

  // ── Refresh to now ────────────────────────────────────────

  const setToNow = () => {
    const { date: d, time: t } = nowIST()
    setDate(d)
    setTime(t)
  }



  // Handle time input change (supports HH:MM, HH:MM:SS, and step values)
  const handleTimeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let value = e.target.value
    // If the input doesn't have seconds, append :00
    if (value && value.split(':').length === 2) {
      value = `${value}:00`
    }
    setTime(value)
  }

  // ── Incremental Time Adjusters ───────────────────────────



  // ── Render ────────────────────────────────────────────────

  const dParts = date.split('-')
  const isNeg = date.startsWith('-') && dParts.length > 3
  const yVal = isNeg ? '-' + dParts[1] : dParts[0]
  const mVal = parseInt(dParts[isNeg ? 2 : 1]) || 1
  const dVal = parseInt(dParts[isNeg ? 3 : 2]) || 1

  return {
    onResult,
    onLoading,
    autoSubmit,
    onSaveTagsChange,
    initialTags,
    initialName,
    savedChartId,
    initialData,
    fetchChart,
    t,
    fieldId,
    ids,
    todayDate,
    nowTime,
    searchParams,
    session,
    name,
    setName,
    saveToLibrary,
    setSaveToLibrary,
    saveTags,
    setSaveTags,
    initialTagsKey,
    date,
    setDate,
    time,
    setTime,
    place,
    setPlace,
    lat,
    setLat,
    lng,
    setLng,
    latInput,
    setLatInput,
    lngInput,
    setLngInput,
    tz,
    setTz,
    gender,
    setGender,
    settings,
    setSettings,
    locationResults,
    setLocationResults,
    searchOpen,
    setSearchOpen,
    searching,
    setSearching,
    loading,
    setLoading,
    error,
    setError,
    showAdvanced,
    setShowAdvanced,
    tzOpen,
    setTzOpen,
    manualMode,
    setManualMode,
    isMobile,
    setIsMobile,
    applyLat,
    applyLng,
    handleCoordTyping,
    commitCoordInput,
    tzList,
    setTzList,
    searchTimer,
    searchCache,
    dropdownRef,
    searchLocations,
    useMyLocation,
    resolveTimezoneFromCoords,
    handlePlaceChange,
    selectLocation,
    submitChart,
    handleSubmit,
    handleDatePartChange,
    handleTimePartChange,
    setToNow,
    handleTimeChange,
    dParts,
    isNeg,
    yVal,
    mVal,
    dVal,
  }
}

export type BirthFormState = ReturnType<typeof useBirthForm>
