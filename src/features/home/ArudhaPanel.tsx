'use client'
// Arudha padas panel for the chart workspace. Extracted from HomeClient.tsx.

import { useState } from 'react'
import type { ChartOutput, Rashi } from '@/types/astrology'
import { RASHI_NAMES, RASHI_SHORT } from '@/types/astrology'

const ARUDHA_TOPICS: Record<string, string> = {
  AL:  'Public image · worldly self',
  A2:  'Wealth · speech · sustenance',
  A3:  'Courage · siblings · skills',
  A4:  'Home · mother · property',
  A5:  'Intellect · children · karma',
  A6:  'Debts · enemies · service',
  A7:  'Spouse · partnerships',
  A8:  'Longevity · hidden matters',
  A9:  'Dharma · father · fortune',
  A10: 'Career · status · action',
  A11: 'Gains · elder siblings · wishes',
  A12: 'Loss · liberation',
}

export function ArudhaPanel({ arudhas, arudhasBphs }: { arudhas: ChartOutput['arudhas']; arudhasBphs?: ChartOutput['arudhasBphs'] }) {
  const [useBphsExceptions, setUseBphsExceptions] = useState(false)
  const display = useBphsExceptions && arudhasBphs ? arudhasBphs : arudhas
  const keys = ['AL','A2','A3','A4','A5','A6','A7','A8','A9','A10','A11','A12'] as const

  return (
    <div className="fade-up" style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap', paddingBottom: '0.35rem' }}>
        <span style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>
          {useBphsExceptions ? 'BPHS exception-corrected' : 'Raw pada (no exceptions)'}
        </span>
        <label style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', cursor: 'pointer', fontSize: 'var(--text-xs)', color: 'var(--text-secondary)' }}>
          <input
            type="checkbox"
            checked={useBphsExceptions}
            onChange={(e) => setUseBphsExceptions(e.target.checked)}
          />
          Apply BPHS exceptions
        </label>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: '0.35rem' }}>
        {keys.map((key) => {
          const rashi = display[key] as Rashi | undefined
          if (!rashi) return null
          const isAL = key === 'AL'
          return (
            <div key={key} style={{
              padding: '0.35rem 0.55rem',
              background: isAL ? 'rgba(201,168,76,0.08)' : 'var(--surface-2)',
              border: `1px solid ${isAL ? 'var(--border-bright)' : 'var(--border-soft)'}`,
              borderRadius: 'var(--r-sm)',
              display: 'flex', gap: '0.5rem', alignItems: 'center',
            }}>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: 'var(--text-xs)', color: isAL ? 'var(--gold)' : 'var(--text-muted)', minWidth: 24, fontWeight: 600 }}>
                {key}
              </span>
              <div>
                <div style={{ fontSize: 'var(--text-sm)', color: 'var(--text-primary)', fontWeight: isAL ? 600 : 400 }}>
                  {RASHI_NAMES[rashi]}
                  <span style={{ marginLeft: 4, fontSize: 'var(--text-xs)', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)' }}>{RASHI_SHORT[rashi]}</span>
                </div>
                <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', fontStyle: 'normal' }}>{ARUDHA_TOPICS[key]}</div>
              </div>
            </div>
          )
        })}
      </div>
      <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', paddingTop: '0.4rem', borderTop: '1px solid var(--border-soft)', fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>
        <span><span style={{ color: 'var(--gold)' }}>A12:</span> {display.A12 ? RASHI_NAMES[display.A12] : '—'} · Upapada</span>
        <span><span style={{ color: 'var(--gold)' }}>A7:</span> {display.A7 ? RASHI_NAMES[display.A7] : '—'} · Darapada</span>
      </div>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────
//  Chart Summary sidebar strip
// ─────────────────────────────────────────────────────────────
