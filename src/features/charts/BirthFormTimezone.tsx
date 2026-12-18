'use client'
// Field group of the birth form. Reads what it needs from useBirthForm().
import type { BirthFormState } from './useBirthForm'

/** Timezone override panel. */
export function BirthFormTimezone({ s }: { s: BirthFormState }) {
  const { t, ids, tz, setTz, tzOpen, setTzOpen, manualMode, tzList, resolveTimezoneFromCoords } = s
  return (
    <>
      <div>
        <button
          type="button"
          onClick={() => setTzOpen((open) => !open)}
          aria-expanded={tzOpen}
          aria-controls={`${ids.tz}-panel`}
          style={{
            background: 'none', border: 'none', cursor: 'pointer',
            color: 'var(--text-muted)',
            fontSize: 'var(--text-sm)', fontWeight: 500,
            display: 'flex', alignItems: 'center', gap: '0.4rem', padding: 0,
            letterSpacing: 0,
            width: '100%',
          }}
        >
          <span style={{
            display: 'inline-block',
            transform: tzOpen ? 'rotate(90deg)' : 'rotate(0)',
            transition: 'transform 0.2s cubic-bezier(0.34,1.56,0.64,1)',
            fontSize: 'var(--text-3xs)',
          }}>▶</span>
          {t('timezone')}
          <span style={{
            marginLeft: 'auto',
            minWidth: 0,
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
            color: 'var(--text-gold)',
            fontWeight: 600,
            fontSize: 'var(--text-xs)',
            letterSpacing: 0,
          }}>
            {tz || t('notSet')}
          </span>
        </button>

        {tzOpen && (
          <div
            id={`${ids.tz}-panel`}
            style={{
              marginTop: '0.75rem',
              padding: '1rem',
              background: 'var(--surface-2)',
              borderRadius: 'var(--r-md)',
              border: '1px solid var(--border-soft)',
              animation: 'fadeUp 0.3s cubic-bezier(0.22,1,0.36,1) both',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.35rem' }}>
              <label className="field-label" htmlFor={ids.tz} style={{ marginBottom: 0 }}>
                {t('tzIana')}
              </label>
              {manualMode && (
                <button
                  type="button"
                  onClick={resolveTimezoneFromCoords}
                  style={{
                    background: 'none', border: 'none', cursor: 'pointer',
                    color: 'var(--gold)', fontSize: 'var(--text-3xs)', fontWeight: 600,
                    textTransform: 'none', padding: 0, letterSpacing: 0,
                  }}
                >
                  {t('resolveTz')}
                </button>
              )}
            </div>
            <input
              id={ids.tz}
              type="text"
              placeholder={t('tzPh')}
              className="input"
              style={{ width: '100%', boxSizing: 'border-box' }}
              value={tz}
              onChange={(e) => setTz(e.target.value)}
              onFocus={(e) => e.target.select()}
              onMouseUp={(e) => e.preventDefault()}
              list="tz-datalist"
              autoComplete="off"
              autoFocus
            />
            <datalist id="tz-datalist">
              <option value="Asia/Kolkata" />
              <option value="Asia/Kathmandu" />
              <option value="Asia/Calcutta" />
              <option value="Asia/Dubai" />
              <option value="Asia/Singapore" />
              <option value="UTC" />
              <option value="America/New_York" />
              <option value="Europe/London" />
              {tzList
                .filter((t) => !['Asia/Kolkata', 'Asia/Kathmandu', 'Asia/Calcutta', 'Asia/Dubai', 'Asia/Singapore', 'UTC', 'America/New_York', 'Europe/London'].includes(t))
                .map((t) => <option key={t} value={t} />)}
            </datalist>
          </div>
        )}
      </div>
    </>
  )
}
