'use client'
// Field group of the birth form. Reads what it needs from useBirthForm().
import type { BirthFormState } from './useBirthForm'

/** Birth date and time pickers. */
export function BirthFormDateTime({ s }: { s: BirthFormState }) {
  const { t, ids, time, isMobile, handleDatePartChange, handleTimePartChange, setToNow, yVal, mVal, dVal } = s
  return (
    <>
      <div style={{ 
        display: 'grid', 
        gridTemplateColumns: isMobile ? '1.15fr 1fr' : '1.1fr 1fr', 
        gap: isMobile ? '0.65rem' : '1.25rem', 
        width: '100%' 
      }}>
        {/* Date Field */}
        <div style={{ width: '100%', minWidth: 0 }}>
          <label className="field-label" htmlFor={ids.date} style={{ marginBottom: '0.25rem' }}>{t('date')}</label>
          <div
            id={ids.date}
            role="group"
            aria-label={t('birthDate')}
            style={{
            display: 'flex',
            alignItems: 'center',
            background: 'var(--surface-2)',
            border: '1px solid var(--border-soft)',
            borderRadius: 'var(--r-md)',
            height: '42px',
            overflow: 'hidden'
          }}>
            <select
              value={dVal}
              onChange={(e) => handleDatePartChange('d', e.target.value)}
              style={{ 
                width: isMobile ? '38px' : '48px', background: 'transparent', border: 'none', 
                padding: isMobile ? '0 0 0 6px' : '0 4px', fontSize: 'var(--text-ui)', color: 'var(--text-primary)',
                cursor: 'pointer', appearance: 'none', textAlign: 'center'
              }}
            >
              {Array.from({ length: 31 }, (_, i) => i + 1).map(d => (
                <option key={d} value={d}>{String(d).padStart(2, '0')}</option>
              ))}
            </select>
            <div style={{ width: '1px', height: '16px', background: 'var(--border-soft)', opacity: 0.6 }} />
            <select
              value={mVal}
              onChange={(e) => handleDatePartChange('m', e.target.value)}
              style={{ 
                flex: 1, background: 'transparent', border: 'none', 
                padding: '0 4px', fontSize: 'var(--text-ui)', color: 'var(--text-primary)',
                cursor: 'pointer', appearance: 'none', textAlign: 'center'
              }}
            >
              {(t.raw('months') as string[]).map((m, i) => (
                <option key={m} value={i + 1}>{m}</option>
              ))}
            </select>
            <div style={{ width: '1px', height: '16px', background: 'var(--border-soft)', opacity: 0.6 }} />
            <input
              type="number"
              value={yVal}
              onChange={(e) => handleDatePartChange('y', e.target.value)}
              style={{ 
                width: isMobile ? '48px' : '65px', background: 'transparent', border: 'none', 
                padding: isMobile ? '0 6px 0 2px' : '0 8px', fontSize: 'var(--text-ui)', color: 'var(--text-primary)',
                textAlign: 'center', appearance: 'none'
              }}
            />
          </div>
        </div>

        {/* Time Field - Same Pill Design */}
        <div style={{ width: '100%', minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.25rem' }}>
            <label className="field-label" htmlFor={ids.time} style={{ marginBottom: 0 }}>{t('time')}</label>
            <button
              type="button"
              onClick={setToNow}
              style={{
                background: 'none', border: 'none', cursor: 'pointer',
                color: 'var(--gold)', fontSize: 'var(--text-3xs)',
                fontFamily: 'var(--font-body)', letterSpacing: 0,
                padding: 0, textTransform: 'none', fontWeight: 600,
              }}
            >
              {t('now')}
            </button>
          </div>
          <div
            id={ids.time}
            role="group"
            aria-label={t('birthTime')}
            style={{
            display: 'flex',
            alignItems: 'center',
            background: 'var(--surface-2)',
            border: '1px solid var(--border-soft)',
            borderRadius: 'var(--r-md)',
            height: '42px',
            overflow: 'hidden'
          }}>
            {/* Hours */}
            <select
              value={parseInt(time.split(':')[0]) % 12 || 12}
              onChange={(e) => handleTimePartChange('h', parseInt(e.target.value))}
              style={{ 
                width: isMobile ? '32px' : '42px', background: 'transparent', border: 'none', 
                padding: isMobile ? '0 0 0 4px' : '0 4px', fontSize: 'var(--text-ui)', color: 'var(--text-primary)',
                cursor: 'pointer', appearance: 'none', textAlign: 'center'
              }}
            >
              {Array.from({ length: 12 }, (_, i) => i + 1).map(h => (
                <option key={h} value={h}>{String(h).padStart(2, '0')}</option>
              ))}
            </select>
            <div style={{ width: '1px', height: '16px', background: 'var(--border-soft)', opacity: 0.6 }} />
            
            {/* Minutes */}
            <select
              value={parseInt(time.split(':')[1]) || 0}
              onChange={(e) => handleTimePartChange('m', parseInt(e.target.value))}
              style={{ 
                width: isMobile ? '32px' : '42px', background: 'transparent', border: 'none', 
                padding: '0', fontSize: 'var(--text-ui)', color: 'var(--text-primary)',
                cursor: 'pointer', appearance: 'none', textAlign: 'center'
              }}
            >
              {Array.from({ length: 60 }, (_, i) => i).map(m => (
                <option key={m} value={m}>{String(m).padStart(2, '0')}</option>
              ))}
            </select>
            <div style={{ width: '1px', height: '16px', background: 'var(--border-soft)', opacity: 0.6 }} />
            
            {/* Seconds */}
            <select
              value={parseInt(time.split(':')[2]) || 0}
              onChange={(e) => handleTimePartChange('s', parseInt(e.target.value))}
              style={{ 
                width: isMobile ? '32px' : '42px', background: 'transparent', border: 'none', 
                padding: '0', fontSize: 'var(--text-ui)', color: 'var(--text-primary)',
                cursor: 'pointer', appearance: 'none', textAlign: 'center'
              }}
            >
              {Array.from({ length: 60 }, (_, i) => i).map(s => (
                <option key={s} value={s}>{String(s).padStart(2, '0')}</option>
              ))}
            </select>
            <div style={{ width: '1px', height: '16px', background: 'var(--border-soft)', opacity: 0.6 }} />
            
            {/* AM/PM */}
            <select
              value={parseInt(time.split(':')[0]) >= 12 ? 'PM' : 'AM'}
              onChange={(e) => handleTimePartChange('p', e.target.value)}
              style={{ 
                flex: 1, background: 'transparent', border: 'none', 
                padding: '0 4px 0 2px', fontSize: 'var(--text-ui)', color: 'var(--text-gold)',
                cursor: 'pointer', appearance: 'none', textAlign: 'center', fontWeight: 600
              }}
            >
              <option value="AM">{t('am')}</option>
              <option value="PM">{t('pm')}</option>
            </select>
          </div>
        </div>
      </div>
    </>
  )
}
