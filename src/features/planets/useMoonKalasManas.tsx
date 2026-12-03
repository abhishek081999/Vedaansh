'use client'
// Moon panel state: sub-tab and the server-built Moon reading.
import { useState } from 'react'
import type { PlanetReading } from '@/lib/readings/planets'
import { useReading } from '@/hooks/useReading'
import { useTranslations } from 'next-intl'
import { useLang } from '@/i18n/useLang'
import { SubTab, KalaView, MoonKalasManasPanelProps } from './moonKalasShared'

export function useMoonKalasManas({ chart }: MoonKalasManasPanelProps) {

  const [sub, setSub] = useState<SubTab>('overview')
  const [kalaView, setKalaView] = useState<KalaView>('both')
  const t = useTranslations('planetsA.moon')
  const { hi } = useLang()
  // Built on the server for the plan in MongoDB (Free: overview fields only).
  const res = useReading<PlanetReading<'moon'>>('planet', chart, { planet: 'moon' })
  const showFull = res.data?.full ?? false
  const data = res.data?.data ?? null

  return {
    chart,
    sub,
    setSub,
    kalaView,
    setKalaView,
    t,
    hi,
    res,
    showFull,
    data,
  }
}

export type MoonKalasManasState = ReturnType<typeof useMoonKalasManas>
