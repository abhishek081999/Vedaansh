'use client'
// Field group of the birth form. Reads what it needs from useBirthForm().
import type { BirthFormState } from './useBirthForm'

/** Advanced settings: ayanamsha, house system, node type and others. */
export function BirthFormAdvanced({ s }: { s: BirthFormState }) {
  const { t, ids, settings, setSettings, showAdvanced, setShowAdvanced } = s
  return (
    <>
      <div>
        <button
          type="button"
          onClick={() => setShowAdvanced((o) => !o)}
          style={{
            background: 'none', border: 'none', cursor: 'pointer',
            color: 'var(--text-muted)',
            fontSize: 'var(--text-sm)', fontWeight: 500,
            display: 'flex', alignItems: 'center', gap: '0.4rem', padding: 0,
            letterSpacing: 0,
          }}
        >
          <span style={{
            display: 'inline-block',
            transform: showAdvanced ? 'rotate(90deg)' : 'rotate(0)',
            transition: 'transform 0.2s cubic-bezier(0.34,1.56,0.64,1)',
            fontSize: 'var(--text-3xs)',
          }}>▶</span>
          {t('advanced')}
        </button>

        {showAdvanced && (
          <div className="grid-responsive-2" style={{
            marginTop: '0.75rem', padding: '1rem',
            background: 'var(--surface-2)', borderRadius: 'var(--r-md)',
            border: '1px solid var(--border-soft)',
            animation: 'fadeUp 0.3s cubic-bezier(0.22,1,0.36,1) both',
          }}>
            <div>
              <label className="field-label" htmlFor={ids.ayanamsha}>{t('ayanamsha')}</label>
              <select id={ids.ayanamsha} className="input" value={settings.ayanamsha}
                onChange={(e) => setSettings((s) => ({ ...s, ayanamsha: e.target.value as any }))}
                style={{ width: '100%', boxSizing: 'border-box' }}>
                <option value="lahiri">{t('ay.lahiri')}</option>
                <option value="lahiri_vp285">{t('ay.lahiri_vp285')}</option>
                <option value="true_chitra">{t('ay.true_chitra')}</option>
                <option value="raman">{t('ay.raman')}</option>
                <option value="true_revati">{t('ay.true_revati')}</option>
                <option value="usha_shashi">{t('ay.usha_shashi')}</option>
                <option value="yukteshwar">{t('ay.yukteshwar')}</option>
                <option value="krishnamurti">{t('ay.krishnamurti')}</option>
              </select>
            </div>
            <div>
              <label className="field-label" htmlFor={ids.houseSystem}>{t('houseSystem')}</label>
              <select id={ids.houseSystem} className="input" value={settings.houseSystem}
                onChange={(e) => setSettings((s) => ({ ...s, houseSystem: e.target.value as any }))}
                style={{ width: '100%', boxSizing: 'border-box' }}>
                <option value="whole_sign">{t('hs.whole_sign')}</option>
                <option value="placidus">{t('hs.placidus')}</option>
                <option value="equal">{t('hs.equal')}</option>
                <option value="bhava_chalita">{t('hs.bhava_chalita')}</option>
              </select>
            </div>
            <div>
              <label className="field-label" htmlFor={ids.karaka}>{t('karaka')}</label>
              <select id={ids.karaka} className="input" value={settings.karakaScheme}
                onChange={(e) => setSettings((s) => ({ ...s, karakaScheme: Number(e.target.value) as 7 | 8 }))}
                style={{ width: '100%', boxSizing: 'border-box' }}>
                <option value={7}>{t('karaka7')}</option>
                <option value={8}>{t('karaka8')}</option>
              </select>
            </div>
            <div>
              <label className="field-label" htmlFor={ids.nodes}>{t('nodes')}</label>
              <select id={ids.nodes} className="input" value={settings.nodeMode}
                onChange={(e) => setSettings((s) => ({ ...s, nodeMode: e.target.value as any }))}
                style={{ width: '100%', boxSizing: 'border-box' }}>
                <option value="mean">{t('mean')}</option>
                <option value="true">{t('true')}</option>
              </select>
            </div>
          </div>
        )}
      </div>
    </>
  )
}
