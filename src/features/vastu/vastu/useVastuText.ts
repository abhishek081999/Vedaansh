'use client'
// Localized names shared by the Astro Vastu panel and its tabs.
import { useCallback, useMemo } from 'react'
import { useLocale, useTranslations } from 'next-intl'
import type { GrahaId, Rashi } from '@/types/astrology'
import { RASHI_NAMES, GRAHA_NAMES } from '@/types/astrology'
import { GRAHA_HI, RASHI_HI } from '@/i18n/jyotish'
import { vastuTables } from '@/features/vastu/vastu/localize'

const DIR_CODES = new Set(['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW', 'Center'])

export function useVastuText() {
  const t = useTranslations('vastu')
  const hi = useLocale() === 'hi'
  const tables = useMemo(() => vastuTables(hi ? 'hi' : 'en'), [hi])
  const gname = useCallback((id: string) => {
    const g = id as GrahaId
    return hi ? (GRAHA_HI[g] ?? GRAHA_NAMES[g] ?? id) : (GRAHA_NAMES[g] ?? id)
  }, [hi])
  const rname = useCallback((n: number) => {
    const r = n as Rashi
    return hi ? (RASHI_HI[r] ?? String(n)) : (RASHI_NAMES[r] ?? String(n))
  }, [hi])
  const el = useCallback((id: string) => t(`elements.${id}`), [t])
  /** Localized direction for a code (`N`, `NNE`, `Center`); anything else is returned as-is. */
  const dirName = useCallback((code: string) => (DIR_CODES.has(code) ? t(`dirs.${code}`) : code), [t])
  /** Localize a comma-separated list of direction codes (`'NE, NNE'`). */
  const dirList = useCallback((list: string) => list.split(/,\s*/).map(c => dirName(c.trim())).join(', '), [dirName])
  return { t, hi, tables, gname, rname, el, dirName, dirList }
}

export type VastuTables = ReturnType<typeof vastuTables>
