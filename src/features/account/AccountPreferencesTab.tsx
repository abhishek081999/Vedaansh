'use client'
// Region of the account page. Reads what it needs from useAccountPage().
import type { ChartStyle } from '@/types/astrology'
import { ayanamshaOptions, chartStyleOptions, houseOptions, nodeOptions, PrefSelect, PrefToggle } from './accountShared'
import type { AccountPageState } from './useAccountPage'

/** Preferences tab: chart style, ayanamsha, language and other defaults. */
export function AccountPreferencesTab({ s }: { s: AccountPageState }) {
  const { t, setChartStyle, prefs, saved, prefsDirty, activeTab, updatePref } = s
  return (
    <>
      {activeTab === 'preferences' && prefs && (
              <div role="tabpanel" id="account-panel-preferences" aria-labelledby="account-tab-preferences">
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
                  <p style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', margin: 0, fontFamily: 'var(--font-display)' }}>
                    {t('prefs.intro')}
                  </p>
                  {saved && !prefsDirty && (
                    <span style={{ fontSize: 'var(--text-xs)', color: 'var(--teal)', fontFamily: 'var(--font-display)', fontWeight: 600 }}>
                      {t('prefs.saved')}
                    </span>
                  )}
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem', maxWidth: 520 }}>
                  <PrefSelect
                    label={t('prefs.ayanamsha')}
                    value={prefs.defaultAyanamsha}
                    options={ayanamshaOptions(t)}
                    onChange={(v) => updatePref('defaultAyanamsha', v)}
                  />
                  <PrefSelect
                    label={t('prefs.chartStyle')}
                    value={prefs.defaultChartStyle}
                    options={chartStyleOptions(t)}
                    onChange={(v) => { updatePref('defaultChartStyle', v); setChartStyle(v as ChartStyle) }}
                  />
                  <PrefSelect
                    label={t('prefs.houseSystem')}
                    value={prefs.defaultHouseSystem}
                    options={houseOptions(t)}
                    onChange={(v) => updatePref('defaultHouseSystem', v)}
                  />
                  <PrefSelect
                    label={t('prefs.nodes')}
                    value={prefs.defaultNodeMode}
                    options={nodeOptions(t)}
                    onChange={(v) => updatePref('defaultNodeMode', v)}
                  />
                  <PrefSelect
                    label={t('prefs.karakaScheme')}
                    value={prefs.karakaScheme}
                    options={[{ value: 7, label: t('prefs.karaka7') }, { value: 8, label: t('prefs.karaka8') }]}
                    onChange={(v) => updatePref('karakaScheme', parseInt(v) as 7 | 8)}
                  />

                  <div
                    style={{
                      borderTop: '1px solid var(--border-soft)',
                      paddingTop: '0.9rem',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '0.75rem',
                    }}
                  >
                    <PrefToggle
                      label={t('prefs.showDegrees')}
                      desc={t('prefs.showDegreesDesc')}
                      value={prefs.showDegrees}
                      onChange={(v) => updatePref('showDegrees', v)}
                    />
                    <PrefToggle
                      label={t('prefs.showNakshatra')}
                      desc={t('prefs.showNakshatraDesc')}
                      value={prefs.showNakshatra}
                      onChange={(v) => updatePref('showNakshatra', v)}
                    />
                    <PrefToggle
                      label={t('prefs.showKaraka')}
                      desc={t('prefs.showKarakaDesc')}
                      value={prefs.showKaraka}
                      onChange={(v) => updatePref('showKaraka', v)}
                    />
                  </div>
                </div>

                {!prefsDirty && !saved && (
                  <p style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', fontFamily: 'var(--font-display)', fontStyle: 'normal', marginTop: '1.15rem', marginBottom: 0 }}>
                    {t('prefs.none')}
                  </p>
                )}
              </div>
            )}
    </>
  )
}
