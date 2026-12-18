'use client'
// src/features/charts/BirthForm.tsx — birth details form (home, compare, clients),
// with location autocomplete. Defaults: Untitled · Delhi · current date/time · Asia/Kolkata.
// State and submit: useBirthForm. Field groups: BirthFormNameRow, BirthFormDateTime,
// BirthFormPlace, BirthFormTimezone, BirthFormAdvanced.
import { ChartTagsInput } from '@/features/charts/ChartTagsInput'
import { BirthFormProps } from './birthFormShared'
import { useBirthForm } from './useBirthForm'
import { BirthFormNameRow } from './BirthFormNameRow'
import { BirthFormDateTime } from './BirthFormDateTime'
import { BirthFormPlace } from './BirthFormPlace'
import { BirthFormTimezone } from './BirthFormTimezone'
import { BirthFormAdvanced } from './BirthFormAdvanced'
import { useRef } from 'react'
import { track } from '@/lib/monitoring/analytics'
import { routeKey } from '@/lib/monitoring/journey'

export function BirthForm(props: BirthFormProps) {
  const s = useBirthForm(props)
  const { onSaveTagsChange, t, ids, session, saveToLibrary, setSaveToLibrary, saveTags, setSaveTags, loading, error, handleSubmit } = s
  // First edit of any field, once per form: the step between landing and chart_calculated.
  const started = useRef(false)
  const onFirstInput = () => {
    if (started.current) return
    started.current = true
    track('birth_form_started', { from: routeKey(window.location.pathname), signedIn: Boolean(session?.user) })
  }


  return (
    <form onSubmit={handleSubmit} onInputCapture={onFirstInput} style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', width: '100%', overflow: 'visible' }}>
      



      {/* Name & Gender Row */}
      <BirthFormNameRow s={s} />

      {/* Date + Time section */}
      <BirthFormDateTime s={s} />



      {/* Location Field with autocomplete */}
      <BirthFormPlace s={s} />

      {/* Timezone is filled from the place. The value stays on the row; the picker opens on expand. */}
      <BirthFormTimezone s={s} />

      {/* Advanced settings */}
      <BirthFormAdvanced s={s} />

      {/* Save to library checkbox */}
      {session && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', userSelect: 'none' }}>
            <input
              id={ids.saveLibrary}
              type="checkbox"
              checked={saveToLibrary}
              onChange={(e) => setSaveToLibrary(e.target.checked)}
              style={{ cursor: 'pointer' }}
            />
            <label htmlFor={ids.saveLibrary} style={{ fontSize: 'var(--text-ui)', color: 'var(--text-secondary)', fontWeight: 500, cursor: 'pointer' }}>
              {t('save')}
            </label>
          </div>
          {saveToLibrary && (
            <ChartTagsInput
              tags={saveTags}
              onChange={(next) => {
                setSaveTags(next)
                onSaveTagsChange?.(next)
              }}
              compact
            />
          )}
        </div>
      )}

      {/* Error */}
      {error && (
        <div role="alert" style={{
          padding: '0.7rem 1rem',
          background: 'rgba(212,120,138,0.1)',
          border: '1px solid rgba(212,120,138,0.3)',
          borderRadius: 8,
          color: 'var(--rose)',
          fontFamily: 'var(--font-body)',
          fontSize: 'var(--text-ui)',
        }}>
          {error}
        </div>
      )}

      {/* Submit button */}
      <button
        type="submit"
        disabled={loading}
        className="btn btn-primary"
        style={{
          width: '100%',
          justifyContent: 'center',
          padding: '0.85rem',
          fontSize: 'var(--text-base)',
          fontFamily: 'var(--font-body)',
          letterSpacing: 0,
          opacity: loading ? 0.75 : 1,
          transition: 'opacity 0.2s',
          display: 'flex',
          alignItems: 'center',
          gap: '0.6rem',
        }}
      >
        {loading ? (
          <>
            <span style={{
              width: 14, height: 14,
              border: '2px solid rgba(255,255,255,0.3)',
              borderTopColor: '#fff',
              borderRadius: '50%',
              animation: 'spin-slow 0.7s linear infinite',
              display: 'inline-block',
              flexShrink: 0,
            }} />
            {t('calculating')}
          </>
        ) : (
          <>{t('calculate')}</>
        )}
      </button>
    </form>
  )
}
