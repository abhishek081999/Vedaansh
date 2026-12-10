'use client'

import React from 'react'
import dynamic from 'next/dynamic'
import { PanelLoader } from '@/components/ui/primitives/PanelLoader'
import { useParams, notFound } from 'next/navigation'
import type { TransitHubTab } from '@/features/dashboard/TransitHub'

const TransitHub = dynamic(
  () => import('@/features/dashboard/TransitHub').then(m => m.TransitHub),
  { ssr: false, loading: () => <PanelLoader /> },
)

const VALID: TransitHubTab[] = ['overview', 'scrubber', 'forecast', 'moon', 'roadmap', 'sade-sati', 'aspects', 'nadi', 'biwheel', 'calendar', 'eclipses']

export default function TransitTabPage() {
  const params = useParams()
  const raw = typeof params?.tab === 'string' ? params.tab : Array.isArray(params?.tab) ? params.tab[0] : ''
  if (!VALID.includes(raw as TransitHubTab)) notFound()

  return <TransitHub tab={raw as TransitHubTab} />
}
