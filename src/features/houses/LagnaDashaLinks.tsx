'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/houses/LagnaDashaLinks.tsx
//  Running Maha/Antar dasha lords tied to this Lagna's house readings
// ─────────────────────────────────────────────────────────────

import React from 'react'
import { useTranslations } from 'next-intl'
import { GRAHA_NAMES, type GrahaId, type Rashi } from '@/types/astrology'
import { useLang } from '@/i18n/useLang'
import { GRAHA_HI } from '@/i18n/jyotish'
import type { HouseNumber } from '@/lib/engine/houseInterpretations'
import { getLagnaHouseReading } from '@/lib/engine/lagnaCharacter'
import type { DashaLordLink } from '@/lib/engine/lagnaDashaLinks'

interface LagnaDashaLinksProps {
  ascRashi: Rashi
  links: DashaLordLink[]
  onJumpToHouse: (house: HouseNumber) => void
}

function fmt(d: Date | null, tag = 'en-IN'): string {
  if (!d) return ''
  const date = new Date(d)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleDateString(tag, { month: 'short', year: 'numeric' })
}

export function LagnaDashaLinks({ ascRashi, links, onJumpToHouse }: LagnaDashaLinksProps) {
  const t = useTranslations('houseGuide.dashaLinks')
  const { hi, lang, tag } = useLang()
  const lordName = (lord: string) => (hi ? GRAHA_HI : GRAHA_NAMES)[lord as GrahaId] ?? lord
  if (links.length === 0) return null

  return (
    <div className="card" style={{ padding: '1rem 1.15rem', border: '1px solid var(--border-soft)' }}>
      <div style={label}>{t('title')}</div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.7rem', marginTop: '0.55rem' }}>
        {links.map((link) => {
          const dateTag = hi ? tag : 'en-IN'
          const range = [fmt(link.start, dateTag), fmt(link.end, dateTag)].filter(Boolean).join(t('to'))
          const houses: { kind: 'sits' | 'rules'; house: HouseNumber }[] = []
          if (link.placedHouse) houses.push({ kind: 'sits', house: link.placedHouse })
          for (const h of link.ruledHouses) houses.push({ kind: 'rules', house: h })
          return (
            <div key={link.level}>
              <div style={{ fontSize: 'var(--text-sm)', fontWeight: 600, color: 'var(--text-primary)' }}>
                {t(link.level === 'Mahadasha' ? 'maha' : 'antar')}: {lordName(link.lord)}
                {range ? (
                  <span style={{ fontWeight: 400, color: 'var(--text-muted)', fontSize: 'var(--text-xs)' }}> · {range}</span>
                ) : null}
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4, marginTop: 4 }}>
                {houses.map(({ kind, house }) => {
                  const reading = getLagnaHouseReading(ascRashi, house, lang)
                  return (
                    <button
                      key={`${kind}-${house}`}
                      type="button"
                      onClick={() => onJumpToHouse(house)}
                      style={{
                        textAlign: 'left',
                        background: 'var(--surface-2)',
                        border: '1px solid var(--border-soft)',
                        borderRadius: 8,
                        padding: '0.45rem 0.65rem',
                        cursor: 'pointer',
                        color: 'inherit',
                        fontSize: 'var(--text-xs)',
                        lineHeight: 1.45,
                      }}
                    >
                      <span style={{ color: 'var(--text-gold)', fontWeight: 600 }}>
                        {t(kind, { n: house })}
                      </span>
                      {reading ? (
                        <span style={{ color: 'var(--text-secondary)' }}>
                          {' '}· {reading.signName}: {reading.theme}
                        </span>
                      ) : null}
                    </button>
                  )
                })}
                {houses.length === 0 ? (
                  <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>
                    {t('noPlacement')}
                  </div>
                ) : null}
              </div>
            </div>
          )
        })}
      </div>
      <p style={{ margin: '0.65rem 0 0', fontSize: 'var(--text-2xs)', color: 'var(--text-muted)', lineHeight: 1.5 }}>
        {t('note')}
      </p>
    </div>
  )
}

const label: React.CSSProperties = {
  fontSize: 'var(--text-3xs)',
  fontWeight: 600,
  color: 'var(--text-gold)',
  textTransform: 'none',
  letterSpacing: 0,
}
