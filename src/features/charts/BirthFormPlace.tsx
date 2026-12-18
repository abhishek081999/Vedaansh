'use client'
// Field group of the birth form. Reads what it needs from useBirthForm().
import type { BirthFormState } from './useBirthForm'

/** Place search, coordinates and manual entry. */
export function BirthFormPlace({ s }: { s: BirthFormState }) {
  const { t, ids, place, lat, lng, latInput, lngInput, locationResults, searchOpen, setSearchOpen, searching, manualMode, setManualMode, isMobile, handleCoordTyping, commitCoordInput, dropdownRef, searchLocations, useMyLocation, handlePlaceChange, selectLocation } = s
  return (
    <>
      <div style={{ position: 'relative', width: '100%' }} ref={dropdownRef}>
        <label className="field-label" htmlFor={ids.place} style={{ marginBottom: '0.15rem', display: 'flex', alignItems: 'center' }}>
          {t('place')}
          {searching && (
            <span style={{ marginLeft: 8, fontSize: 'var(--text-3xs)', color: 'var(--text-muted)', fontStyle: 'normal' }}>
              {t('searching')}
            </span>
          )}
          <button
            type="button"
            onClick={useMyLocation}
            title={t('useLocationTitle')}
            style={{
              marginLeft: 'auto',
              background: 'none', border: 'none', cursor: 'pointer',
              color: 'var(--gold)', fontSize: 'var(--text-3xs)',
              fontFamily: 'var(--font-body)', letterSpacing: 0,
              padding: 0, textTransform: 'none', fontWeight: 600,
            }}
          >
            {t('useLocation')}
          </button>
        </label>
        {/* Mode Toggler */}
        <div style={{ display: 'flex', gap: '0.4rem', justifyContent: 'flex-end', marginBottom: '0.15rem' }}>
          <button
            type="button"
            onClick={() => setManualMode(!manualMode)}
            style={{
              background: 'none', border: 'none', cursor: 'pointer',
              color: manualMode ? 'var(--gold)' : 'var(--text-muted)',
              fontSize: 'var(--text-3xs)', fontWeight: 600, letterSpacing: 0,
              textTransform: 'none', padding: '0 2px'
            }}
          >
            {manualMode ? t('searchCity') : t('enterCoords')}
          </button>
        </div>

        {manualMode ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', padding: '1rem', background: 'var(--surface-2)', border: '1px solid var(--border-soft)', borderRadius: 'var(--r-md)', animation: 'fadeUp 0.3s cubic-bezier(0.22,1,0.36,1) both' }}>
             <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div>
                  <label htmlFor={ids.lat} style={{ fontSize: 'var(--text-3xs)', textTransform: 'none', letterSpacing: 0, color: 'var(--text-muted)', marginBottom: 4, display: 'block' }}>{t('lat')}</label>
                  <input
                    id={ids.lat}
                    type="text"
                    inputMode="decimal"
                    placeholder={t('latPh')}
                    className="input"
                    style={{ width: '100%' }}
                    value={latInput}
                    onChange={e => handleCoordTyping('lat', e.target.value)}
                    onBlur={() => commitCoordInput('lat')}
                  />
                </div>
                <div>
                  <label htmlFor={ids.lng} style={{ fontSize: 'var(--text-3xs)', textTransform: 'none', letterSpacing: 0, color: 'var(--text-muted)', marginBottom: 4, display: 'block' }}>{t('lng')}</label>
                  <input
                    id={ids.lng}
                    type="text"
                    inputMode="decimal"
                    placeholder={t('lngPh')}
                    className="input"
                    style={{ width: '100%' }}
                    value={lngInput}
                    onChange={e => handleCoordTyping('lng', e.target.value)}
                    onBlur={() => commitCoordInput('lng')}
                  />
                </div>
             </div>
          </div>
        ) : (
          <>
            <div style={{ position: 'relative' }}>
              <input
                id={ids.place}
                className="input"
                type="text"
                placeholder={t('placePh')}
                value={place}
                onChange={(e) => handlePlaceChange(e.target.value)}
                onFocus={() => {
                  if (locationResults.length > 0) setSearchOpen(true)
                  else if (place.length >= 2) searchLocations(place)
                }}
                autoComplete="off"
                style={{ width: '100%', boxSizing: 'border-box' }}
              />

              {/* Dropdown moved here to be relative to input */}
              {searchOpen && locationResults.length > 0 && (
                <div style={{
                  position: 'absolute',
                  zIndex: 1201,
                  width: '100%',
                  top: '100%',
                  left: 0,
                  right: 0,
                  marginTop: '6px',
                  background: 'var(--surface-2)',
                  border: '1px solid var(--border-bright)',
                  borderRadius: 12,
                  boxShadow: '0 12px 30px rgba(0,0,0,0.15), 0 4px 10px rgba(0,0,0,0.1)',
                  maxHeight: isMobile ? 250 : 300,
                  overflowY: 'auto',
                  boxSizing: 'border-box',
                  animation: 'fadeUp 0.2s ease-out'
                }}>
                  {locationResults.map((loc, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => selectLocation(loc)}
                      style={{
                        display: 'flex', flexDirection: 'column', gap: 2,
                        width: '100%', textAlign: 'left',
                        padding: '0.6rem 1rem',
                        background: 'transparent', border: 'none', cursor: 'pointer',
                        borderBottom: i < locationResults.length - 1
                          ? '1px solid var(--border-soft)' : 'none',
                        transition: 'background 0.1s',
                        boxSizing: 'border-box',
                      }}
                      onMouseEnter={(e) => (e.currentTarget.style.background = 'rgba(201,168,76,0.07)')}
                      onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
                    >
                      <span style={{ fontFamily: 'var(--font-body)', fontSize: 'var(--text-base)', color: 'var(--text-primary)' }}>
                        {loc.name}
                        {loc.admin1 && (
                          <span style={{ color: 'var(--text-secondary)', fontSize: 'var(--text-ui)' }}>, {loc.admin1}</span>
                        )}
                      </span>
                      <span style={{ fontSize: 'var(--text-xs)', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', display: 'flex', gap: '0.75rem' }}>
                        <span>{loc.country}</span>
                        <span>{loc.latitude.toFixed(2)}°, {loc.longitude.toFixed(2)}°</span>
                        <span style={{ color: loc.timezone === 'UTC' ? 'var(--rose)' : 'var(--text-gold)', fontWeight: loc.timezone === 'UTC' ? 400 : 700 }}>{loc.timezone}</span>
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Coords display overlay */}
            {lat !== null && lng !== null && (
              <div style={{
                marginTop: 4, fontSize: 'var(--text-xs)',
                color: 'var(--text-muted)',
                fontFamily: 'var(--font-mono)',
                display: 'flex', gap: '0.8rem', flexWrap: 'wrap',
                alignItems: 'center'
              }}>
                <span title={t('latitude')}>{lat.toFixed(4)}° N</span>
                <span title={t('longitude')}>{lng.toFixed(4)}° E</span>
              </div>
            )}
          </>
        )}

      </div>
    </>
  )
}
