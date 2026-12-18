'use client'
// Field group of the birth form. Reads what it needs from useBirthForm().
import { interactiveTransition } from '@/lib/ui/transitions'
import type { BirthFormState } from './useBirthForm'

/** Name / label and gender. */
export function BirthFormNameRow({ s }: { s: BirthFormState }) {
  const { t, ids, name, setName, gender, setGender, isMobile } = s
  return (
    <>
      <div style={{ 
        display: 'flex', 
        gap: isMobile ? '0.5rem' : '0.75rem', 
        width: '100%',
        alignItems: 'flex-end'
      }}>
        {/* Name Field */}
        <div style={{ flex: 1 }}>
          <label className="field-label" htmlFor={ids.name} style={{ marginBottom: '0.15rem' }}>{t('name')}</label>
          <input
            id={ids.name}
            className="input"
            type="text"
            placeholder={t('namePh')}
            value={name}
            onChange={(e) => setName(e.target.value)}
            autoComplete="off"
            style={{ width: '100%', boxSizing: 'border-box' }}
          />
        </div>

        {/* Gender Selection (Compact) */}
        <div style={{ width: isMobile ? 100 : 120, flexShrink: 0 }}>
          <span id={ids.gender} className="field-label" style={{ marginBottom: '0.15rem', display: 'block' }}>{t('gender')}</span>
          <div
            role="group"
            aria-labelledby={ids.gender}
            style={{
            display: 'flex',
            gap: '2px',
            background: 'var(--surface-2)',
            padding: '2px',
            borderRadius: 'var(--r-md)',
            border: '1px solid var(--border-soft)',
            height: '38px',
            alignItems: 'stretch',
            boxSizing: 'border-box'
          }}>
            {(['male', 'female', 'other'] as const).map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => setGender(g)}
                title={t(`genders.${g}`)}
                aria-label={t(`genders.${g}`)}
                style={{
                  flex: 1,
                  borderRadius: 'var(--r-sm)',
                  border: 'none',
                  background: gender === g ? 'var(--text-gold)' : 'transparent',
                  color: gender === g ? 'var(--text-on-gold)' : 'var(--text-secondary)',
                  fontSize: 'var(--text-xs)',
                  fontWeight: 600,
                  textTransform: 'none',
                  cursor: 'pointer',
                  transition: interactiveTransition('0.2s cubic-bezier(0.4, 0, 0.2, 1)'),
                  padding: 0
                }}
              >
                {t(`genderShort.${g}`)}
              </button>
            ))}
          </div>
        </div>
      </div>
    </>
  )
}
