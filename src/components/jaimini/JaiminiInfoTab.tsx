'use client'
// Jaimini panel → Info tab: static explainer of the Jaimini method.
import { useTranslations } from 'next-intl'

export function JaiminiInfoTab({ isMobile }: { isMobile: boolean }) {
  const t = useTranslations('jaimini')
  return (
    <div className="scrollbar-hide" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', paddingBottom: '2rem' }}>
      
      {/* Header Title for the section */}
      <div style={{ textAlign: 'center', padding: '1rem', borderBottom: '1px solid var(--border-soft)', marginBottom: '0.5rem' }}>
        <h2 style={{ margin: 0, fontSize: '1rem', fontWeight: 600, color: 'var(--gold)', letterSpacing: 0, textTransform: 'none' }}>{t('info.title')}</h2>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', gap: '1.25rem' }}>
        
        {/* Planet's Dignity Strength */}
        <div className="card-glass" style={{ background: 'var(--surface-1)', border: '1px solid var(--border-soft)', borderRadius: '12px', overflow: 'hidden' }}>
          <div style={{ padding: '0.75rem', background: 'rgba(255,215,0,0.05)', borderBottom: '1px solid var(--border-soft)', fontSize: '0.7rem', fontWeight: 600, color: 'var(--gold)', textTransform: 'none' }}>
            {t('info.dignityTitle')}
          </div>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.75rem' }}>
            <tbody>
              {[
                { label: t('info.exalted'), val: 60 },
                { label: t('info.moolatrikona'), val: 45 },
                { label: t('info.own'), val: 30 },
                { label: t('info.friendly'), val: 22.5 },
                { label: t('info.neutral'), val: 15 },
                { label: t('info.enemy'), val: 7.5 },
                { label: t('info.debilitated'), val: 3.75 }
              ].map((item, idx) => (
                <tr key={idx} style={{ borderBottom: '1px solid rgba(255,255,255,0.02)' }}>
                  <td style={{ padding: '0.6rem 0.75rem', fontWeight: 600 }}>{item.label}</td>
                  <td style={{ padding: '0.6rem 0.75rem', textAlign: 'right', fontWeight: 600, color: 'var(--text-gold)' }}>{item.val}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Chara Karaka Strength */}
        <div className="card-glass" style={{ background: 'var(--surface-1)', border: '1px solid var(--border-soft)', borderRadius: '12px', overflow: 'hidden' }}>
          <div style={{ padding: '0.75rem', background: 'rgba(45,212,191,0.05)', borderBottom: '1px solid var(--border-soft)', fontSize: '0.7rem', fontWeight: 600, color: 'var(--teal)', textTransform: 'none' }}>
            {t('info.karakaTitle')}
          </div>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.75rem' }}>
            <tbody>
              {[
                { label: t('info.atma'), val: 60 },
                { label: t('info.amatya'), val: 45 },
                { label: t('info.bhratru'), val: 30 },
                { label: t('info.matru'), val: 22.5 },
                { label: t('info.putra'), val: 15 },
                { label: t('info.gnati'), val: 7.5 },
                { label: t('info.dara'), val: 3.75 }
              ].map((item, idx) => (
                <tr key={idx} style={{ borderBottom: '1px solid rgba(255,255,255,0.02)' }}>
                  <td style={{ padding: '0.6rem 0.75rem', fontWeight: 600 }}>{item.label}</td>
                  <td style={{ padding: '0.6rem 0.75rem', textAlign: 'right', fontWeight: 600, color: 'var(--teal)' }}>{item.val}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Sign & House Strength Combined */}
        <div className="card-glass" style={{ background: 'var(--surface-1)', border: '1px solid var(--border-soft)', borderRadius: '12px', overflow: 'hidden' }}>
          <div style={{ padding: '0.75rem', background: 'rgba(129,140,248,0.05)', borderBottom: '1px solid var(--border-soft)', fontSize: '0.7rem', fontWeight: 600, color: '#818cf8', textTransform: 'none' }}>
            {t('info.signTitle')}
          </div>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.75rem' }}>
            <tbody>
              {[
                { label: t('info.dual'), val: '60', desc: t('info.dualDesc') },
                { label: t('info.fixed'), val: '30', desc: t('info.fixedDesc') },
                { label: t('info.movable'), val: '15', desc: t('info.movableDesc') }
              ].map((item, idx) => (
                <tr key={idx} style={{ borderBottom: '1px solid rgba(255,255,255,0.02)' }}>
                  <td style={{ padding: '0.6rem 0.75rem' }}>
                    <div style={{ fontWeight: 600 }}>{item.label}</div>
                    <div style={{ fontSize: '0.6rem', opacity: 0.6, fontStyle: 'normal' }}>{item.desc}</div>
                  </td>
                  <td style={{ padding: '0.6rem 0.75rem', textAlign: 'right', fontWeight: 600, color: '#818cf8' }}>{item.val}</td>
                </tr>
              ))}
            </tbody>
          </table>
          
          <div style={{ padding: '0.6rem 0.75rem', fontSize: '0.65rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'none', borderTop: '1px solid var(--border-soft)', background: 'rgba(129,140,248,0.02)' }}>
            {t('info.houseTitle')}
          </div>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.75rem' }}>
            <tbody>
              {[
                { label: t('info.kendra'), val: 60 },
                { label: t('info.panapara'), val: 30 },
                { label: t('info.apoklima'), val: 15 }
              ].map((item, idx) => (
                <tr key={idx} style={{ borderBottom: '1px solid rgba(255,255,255,0.02)' }}>
                  <td style={{ padding: '0.6rem 0.75rem', fontWeight: 600 }}>{item.label}</td>
                  <td style={{ padding: '0.6rem 0.75rem', textAlign: 'right', fontWeight: 600, color: '#818cf8' }}>{item.val}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Occupancy & Aspect Strength Combined */}
        <div className="card-glass" style={{ background: 'var(--surface-1)', border: '1px solid var(--border-soft)', borderRadius: '12px', overflow: 'hidden' }}>
          <div style={{ padding: '0.75rem', background: 'rgba(239,68,68,0.05)', borderBottom: '1px solid var(--border-soft)', fontSize: '0.7rem', fontWeight: 600, color: 'var(--combust)', textTransform: 'none' }}>
            {t('info.countTitle')}
          </div>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.75rem' }}>
            <tbody>
              {[
                { label: t('info.onePlanet'), val: t('info.units60') },
                { label: t('info.twoPlanets'), val: t('info.units75') },
                { label: t('info.threePlanets'), val: t('info.units90') },
                { label: t('info.morePlanets'), val: t('info.evenHigher') }
              ].map((item, idx) => (
                <tr key={idx} style={{ borderBottom: '1px solid rgba(255,255,255,0.02)' }}>
                  <td style={{ padding: '0.6rem 0.75rem', fontWeight: 600 }}>{item.label}</td>
                  <td style={{ padding: '0.6rem 0.75rem', textAlign: 'right', fontWeight: 600, color: 'var(--combust)' }}>{item.val}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <div style={{ padding: '0.6rem 0.75rem', fontSize: '0.65rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'none', borderTop: '1px solid var(--border-soft)', background: 'rgba(239,68,68,0.02)' }}>
            {t('info.aspectTitle')}
          </div>
          <div style={{ padding: '0.75rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            {[
              { label: t('info.jupiterAspect'), val: t('info.plus60') },
              { label: t('info.mercuryAspect'), val: t('info.plus60') },
              { label: t('info.lordAspect'), val: t('info.plus60') }
            ].map((item, idx) => (
              <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.7rem' }}>
                <span style={{ fontWeight: 600 }}>{item.label}</span>
                <span style={{ fontWeight: 600, color: 'var(--combust)' }}>{item.val}</span>
              </div>
            ))}
            <div style={{ 
              marginTop: '0.4rem', padding: '0.5rem', borderRadius: '6px', background: 'rgba(239,68,68,0.1)', 
              border: '1px dashed var(--combust)', textAlign: 'center' 
            }}>
              <div style={{ fontSize: '0.6rem', fontWeight: 600, color: 'var(--combust)', textTransform: 'none' }}>{t('info.maxSynergy')}</div>
              <div style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-primary)' }}>{t('info.units180')}</div>
              <div style={{ fontSize: '0.55rem', fontWeight: 600, color: 'var(--combust)', marginTop: '2px' }}>{t('info.veryPowerful')}</div>
            </div>
          </div>
        </div>

      </div>

      {/* Bonus Strength Logic Section */}
      <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', gap: '1.25rem' }}>
        
        {/* Odd Sign Logic */}
        <div className="card-glass" style={{ padding: '1.25rem', background: 'var(--surface-1)', border: '1px solid var(--border-soft)', borderRadius: '14px', position: 'relative', overflow: 'hidden' }}>
          <div style={{ position: 'absolute', top: 0, right: 0, padding: '1rem', opacity: 0.05, fontSize: '3rem' }}></div>
          <h3 style={{ margin: '0 0 1rem 0', fontSize: '0.8rem', fontWeight: 600, color: 'var(--gold)', textTransform: 'none', letterSpacing: 0 }}>
            {t('info.oddTitle')}
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            <div style={{ fontSize: '0.75rem', lineHeight: 1.6, color: 'var(--text-primary)' }}>
              {t('info.oddBody')}
            </div>
            <div style={{ padding: '0.75rem', borderRadius: '8px', background: 'rgba(201,168,76,0.05)', borderLeft: '3px solid var(--gold)' }}>
              <div style={{ fontSize: '0.6rem', fontWeight: 600, color: 'var(--gold)', marginBottom: '0.2rem', textTransform: 'none' }}>{t('info.reason')}</div>
              <div style={{ fontSize: '0.7rem', fontStyle: 'normal', color: 'var(--text-secondary)' }}>
                {t('info.oddReason')}
              </div>
            </div>
          </div>
        </div>

        {/* Kartari Logic */}
        <div className="card-glass" style={{ padding: '1.25rem', background: 'var(--surface-1)', border: '1px solid var(--border-soft)', borderRadius: '14px', position: 'relative', overflow: 'hidden' }}>
          <div style={{ position: 'absolute', top: 0, right: 0, padding: '1rem', opacity: 0.05, fontSize: '3rem' }}>✂️</div>
          <h3 style={{ margin: '0 0 1rem 0', fontSize: '0.8rem', fontWeight: 600, color: 'var(--teal)', textTransform: 'none', letterSpacing: 0 }}>
            {t('info.kartariTitle')}
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div style={{ fontSize: '0.75rem', lineHeight: 1.6, color: 'var(--text-primary)' }}>
              {t('info.kartariBody')}
            </div>
            
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--teal-faint)', padding: '0.6rem 0.8rem', borderRadius: '8px', border: '1px solid var(--teal-soft)' }}>
              <span style={{ fontSize: '0.7rem', fontWeight: 600 }}>{t('info.oddKartari')}</span>
              <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--teal)' }}>{t('info.bonus60')}</span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
              <div style={{ padding: '0.5rem', background: 'rgba(255,255,255,0.02)', borderRadius: '6px', border: '1px solid var(--border-soft)' }}>
                <div style={{ fontSize: '0.55rem', fontWeight: 600, color: 'var(--teal)', marginBottom: '0.2rem' }}>{t('info.positive')}</div>
                <div style={{ fontSize: '0.65rem' }}>{t('info.positiveBody')}</div>
              </div>
              <div style={{ padding: '0.5rem', background: 'rgba(255,255,255,0.02)', borderRadius: '6px', border: '1px solid var(--border-soft)' }}>
                <div style={{ fontSize: '0.55rem', fontWeight: 600, color: 'var(--combust)', marginBottom: '0.2rem' }}>{t('info.negative')}</div>
                <div style={{ fontSize: '0.65rem' }}>{t('info.negativeBody')}</div>
              </div>
            </div>
            
            <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)', textAlign: 'center', fontStyle: 'normal' }}>
              {t('info.kartariFoot')}
            </div>
          </div>
        </div>

      </div>
    </div>
  )
}
