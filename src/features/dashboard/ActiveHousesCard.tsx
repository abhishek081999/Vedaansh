'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/dashboard/ActiveHousesCard.tsx  — Compact flat list
// ─────────────────────────────────────────────────────────────

import React from 'react'
import { ChartOutput } from '@/types/astrology'
import { getActiveHouses, getHouseTopics, getProgressionHouse } from '@/lib/engine/activeHouses'
import { getLagnaHouseReading } from '@/lib/engine/lagnaCharacter'
import { useTranslations } from 'next-intl'
import { useLang } from '@/i18n/useLang'
import { GRAHA_HI } from '@/i18n/jyotish'
import type { GrahaId } from '@/types/astrology'
import { useAppLayout } from '@/components/providers/LayoutProvider'

interface ActiveHousesCardProps {
  chart: ChartOutput
  transitMoonLon?: number
}

const RASHI_LORD: Record<number, string> = {
  1: 'Ma', 2: 'Ve', 3: 'Me', 4: 'Mo', 5: 'Su', 6: 'Me',
  7: 'Ve', 8: 'Ma', 9: 'Ju', 10: 'Sa', 11: 'Sa', 12: 'Ju'
}

export function ActiveHousesCard({ chart, transitMoonLon }: ActiveHousesCardProps) {
  const { lagnas, grahas, dashas } = chart
  const ascRashi = lagnas.ascRashi
  const t = useTranslations('chart.activeHouses')
  const { lang, hi } = useLang()
  const { openWorkspace } = useAppLayout()
  const topics = getHouseTopics(lang)
  const activeHouses = getActiveHouses(chart, transitMoonLon)

  const findCurrentLords = (nodes: any[]): string[] => {
    let lords: string[] = []
    const current = nodes.find(n => n.isCurrent)
    if (current) {
      lords.push(current.lord)
      if (current.children) lords = [...lords, ...findCurrentLords(current.children)]
    }
    return lords
  }

  const activeLords = findCurrentLords(dashas.vimshottari || [])

  const getHouseOfPlanet = (gid: string) => {
    const g = grahas.find(p => p.id === gid)
    return g ? (((g.rashi - ascRashi + 12) % 12) + 1) : null
  }

  let transitMoonHouse: number | null = null
  if (transitMoonLon !== undefined) {
    const tMoonRashi = Math.floor(transitMoonLon / 30) + 1
    transitMoonHouse = (((tMoonRashi - ascRashi + 12) % 12) + 1)
  }

  const progressionHouse = getProgressionHouse(chart.meta.birthDate)
  const lagnaTheme = (h: number) => {
    const reading = getLagnaHouseReading(ascRashi, h as 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12, lang)
    return reading ? `${reading.signName}: ${reading.theme}` : null
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem', fontSize: 'var(--text-xs)' }}>

      {/* ── Compact header ── */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingBottom: '0.25rem', borderBottom: '1px solid var(--border-soft)' }}>
        <span style={{ fontSize: 'var(--text-xs)', fontWeight: 600, letterSpacing: 0, color: 'var(--text-muted)', textTransform: 'none' }}>{t('title')}</span>
        <div style={{ display: 'flex', gap: '0.6rem', fontSize: 'var(--text-2xs)', color: 'var(--text-muted)', alignItems: 'center' }}>
          <span style={{ display: 'flex', alignItems: 'center', gap: '0.2rem' }}>
            <span style={{ width: 5, height: 5, borderRadius: '50%', background: 'var(--gold)', display: 'inline-block' }} /> {t('dasha')}
          </span>
          <span style={{ display: 'flex', alignItems: 'center', gap: '0.2rem' }}>
            <span style={{ width: 5, height: 5, borderRadius: '50%', background: 'var(--teal)', display: 'inline-block' }} /> {t('transit')}
          </span>
          <span style={{ display: 'flex', alignItems: 'center', gap: '0.2rem' }}>
            <span style={{ width: 8, height: 2, background: 'var(--gold)', opacity: 0.6, display: 'inline-block' }} /> {t('prog')}
          </span>
        </div>
      </div>

      {/* ── House rows ── */}
      {activeHouses.length > 0 ? (
        <div style={{ borderRadius: 6, border: '1px solid var(--border-soft)', overflow: 'hidden', background: 'var(--surface-1)' }}>
          {activeHouses.map((h, idx) => {
            const isTransit = h === transitMoonHouse
            const isProgression = h === progressionHouse
            const isDasha = activeLords.slice(0, 1).some(l => getHouseOfPlanet(l) === h)

            const indicators: React.ReactNode[] = []
            if (isTransit) indicators.push(<span key="tr" style={{ color: 'var(--teal)', fontSize: 'var(--text-2xs)' }}>{t('transitMoon')}</span>)
            if (isProgression) indicators.push(<span key="pr" style={{ color: 'var(--text-gold)', fontSize: 'var(--text-2xs)' }}>{t('yearlyProg')}</span>)
            activeLords.slice(0, 2).forEach((l, li) => {
              const isOcc = getHouseOfPlanet(l) === h
              const rashiOfHouse = ((ascRashi + h - 2) % 12) + 1
              const isRul = RASHI_LORD[rashiOfHouse] === l
              if (isOcc || isRul) {
                indicators.push(
                  <span key={`${l}-${li}`} style={{ color: 'var(--gold)', fontSize: 'var(--text-2xs)' }}>
                    {t('lord', { level: li === 0 ? t('md') : t('ad'), lord: hi ? GRAHA_HI[l as GrahaId] ?? l : l, relation: isOcc ? t('in') : t('rules') })}
                  </span>
                )
              }
            })

            const accentColor = isTransit ? 'var(--teal)' : isDasha ? 'var(--gold)' : isProgression ? 'var(--gold)' : 'var(--border-soft)'

            return (
              <button
                key={h}
                type="button"
                onClick={() => openWorkspace('house', { type: 'house', house: h })}
                aria-label={t('openHouse', { n: h, topic: topics[h] })}
                style={{
                  display: 'flex', alignItems: 'flex-start', gap: '0.45rem',
                  width: '100%',
                  padding: '0.35rem 0.55rem',
                  border: 'none',
                  borderBottom: idx === activeHouses.length - 1 ? 'none' : '1px solid var(--border-soft)',
                  borderLeft: `3px solid ${accentColor}`,
                  background: 'transparent',
                  textAlign: 'left',
                  cursor: 'pointer',
                  font: 'inherit',
                  color: 'inherit',
                }}
              >
                {/* House number badge */}
                <span style={{
                  flexShrink: 0, minWidth: '1.6rem', height: '1.6rem',
                  borderRadius: 6, background: 'var(--surface-2)',
                  border: '1px solid var(--border-soft)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontFamily: 'var(--font-mono)', fontWeight: 600,
                  fontSize: 'var(--text-xs)', color: 'var(--text-gold)',
                  boxShadow: '0 1px 2px rgba(0,0,0,0.1)'
                }}>
                  {h}
                </span>
                {/* Topic + indicators */}
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 'var(--text-xs)', fontWeight: 600, color: 'var(--text-primary)', lineHeight: 1.2 }}>
                    {topics[h]}
                  </div>
                  {lagnaTheme(h) && (
                    <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', lineHeight: 1.3, marginTop: '0.1rem' }}>
                      {lagnaTheme(h)}
                    </div>
                  )}
                  {indicators.length > 0 && (
                    <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap', marginTop: '0.1rem' }}>
                      {indicators}
                    </div>
                  )}
                </div>
              </button>
            )
          })}
        </div>
      ) : (
        <div style={{ textAlign: 'center', padding: '0.75rem', color: 'var(--text-muted)', fontSize: 'var(--text-xs)' }}>
          {t('empty')}
        </div>
      )}
    </div>
  )
}
