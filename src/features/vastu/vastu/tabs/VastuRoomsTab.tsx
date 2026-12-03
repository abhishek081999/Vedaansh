'use client'
// Astro Vastu → rooms tab. Extracted from AstroVastuPanel.tsx.
import type { ChartOutput } from '@/types/astrology'
import { digBalaBand, digBalaShash, type EntranceDirection, type HomeRooms } from '@/lib/engine/astroVastu'
import { useVastuText } from '@/features/vastu/vastu/useVastuText'
import { SectionTitle } from '@/features/vastu/vastu/VastuPanelUi'

export function VastuRoomsTab({ chart, ascRashi, rooms, facing }: { chart: ChartOutput; ascRashi: number; rooms: HomeRooms; facing: EntranceDirection | null }) {
  const { t, tables, gname, rname, dirName, dirList } = useVastuText()
  return (
    <div className="fade-up" style={{ display: 'flex', flexDirection: 'column', gap: '1.75rem' }}>

      {/* Personalized Facing + Dig Bala */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.5rem' }}>
        <div className="card" style={{ padding: '1.75rem', border: '1px solid var(--accent)', background: 'linear-gradient(135deg, var(--surface-2), var(--surface-3))' }}>
          <SectionTitle icon="" title={t('rooms.facingTitle')} subtitle={t('rooms.facingSubtitle')} color="var(--accent)" />
          {(() => {
            const lagnaRashi = chart.lagnas.ascRashi
            const facing = lagnaRashi % 4 === 1 ? 'East' : lagnaRashi % 4 === 2 ? 'South' : lagnaRashi % 4 === 3 ? 'West' : 'North'
            const faceInfo = tables.facing[facing]
            return (
              <>
                <div style={{ padding: '1.1rem', background: 'var(--surface-1)', borderRadius: '12px', border: '1px solid var(--accent-glow)', marginBottom: '1rem' }}>
                  <div style={{ fontSize: '0.6rem', textTransform: 'none', color: 'var(--text-muted)', marginBottom: '0.35rem' }}>{t('rooms.optimal')}</div>
                  <div style={{ fontSize: '2rem', fontWeight: 600, color: 'var(--accent)' }}>{faceInfo.label}</div>
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-gold)', fontStyle: 'normal', marginTop: '0.25rem' }}>{faceInfo.mantra}</div>
                </div>
                <p style={{ margin: '0 0 0.75rem', fontSize: '0.83rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                  {t('rooms.based', { rashi: rname(lagnaRashi), why: faceInfo.why })}
                </p>
                <p style={{ margin: 0, fontSize: '0.76rem', color: 'var(--text-muted)', lineHeight: 1.5, fontStyle: 'normal' }}>
                  {t('rooms.quote')}
                </p>
              </>
            )
          })()}
        </div>

        <div className="card" style={{ padding: '1.75rem' }}>
          <SectionTitle icon="" title={t('digBala.title')} subtitle={t('digBala.subtitle')} />
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
            {tables.digbala.map(d => {
              const dig = digBalaShash(chart.shadbala, d.planet)
              const band = digBalaBand(dig)
              const strong = band === 'strong'
              const debil  = band === 'weak'
              return (
                <div key={d.planet} style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.7rem 0.85rem', background: 'var(--surface-2)', borderRadius: '10px', border: `1px solid ${strong ? 'rgba(78,205,196,0.25)' : debil ? 'rgba(224,123,142,0.2)' : 'var(--border-soft)'}` }}>
                  <span className="badge badge-accent" style={{ flexShrink: 0, minWidth: 28, textAlign: 'center' }}>{d.planet}</span>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: '0.84rem', fontWeight: 600 }}>{gname(d.planet)}</div>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{t('digBala.optimal', { desc: d.desc, dir: d.dir })}</div>
                  </div>
                  <span style={{ fontSize: '0.7rem', fontWeight: 600, color: strong ? 'var(--teal)' : debil ? 'var(--rose)' : 'var(--text-muted)', flexShrink: 0, textAlign: 'right' }}>
                    {strong ? t('dig.strong') : debil ? t('dig.weak') : t('dig.neutral')}
                    {dig !== undefined && (
                      <span style={{ display: 'block', fontWeight: 500, color: 'var(--text-muted)', fontVariantNumeric: 'tabular-nums' }}>
                        {t('dig.value', { value: dig.toFixed(1) })}
                      </span>
                    )}
                  </span>
                </div>
              )
            })}
          </div>
        </div>
      </div>

      {/* Sleeping Direction */}
      <div className="card" style={{ padding: '1.75rem', border: '1px solid var(--gold-dim)' }}>
        <SectionTitle icon="" title={t('sleep.title')} subtitle={t('sleep.subtitle')} />
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.75rem' }}>
          {tables.sleep.map(s => (
            <div key={s.head} style={{ padding: '1rem', background: 'var(--surface-2)', borderRadius: '12px', border: `1px solid ${s.col}44`, borderTop: `3px solid ${s.col}` }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                <div style={{ fontWeight: 600, color: s.col, fontSize: '0.9rem' }}>{t('sleep.head', { head: s.head })}</div>
                {s.icon && <div style={{ fontSize: '0.9rem' }}>{s.icon}</div>}
              </div>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', lineHeight: 1.55 }}>{s.desc}</div>
            </div>
          ))}
        </div>
        <div style={{ marginTop: '1rem', padding: '0.75rem 1rem', background: 'var(--gold-faint)', borderRadius: '8px', border: '1px solid var(--border-bright)', fontSize: '0.78rem', color: 'var(--text-muted)', fontStyle: 'normal' }}>
          {t('sleep.quote')}
        </div>
      </div>

      {/* Room Guide + Ashta Dikpalas */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.5rem' }}>
        <div className="card" style={{ padding: '1.75rem' }}>
          <SectionTitle icon="" title={t('rooms.guideTitle')} subtitle={t('rooms.guideSubtitle')} />
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
            {tables.rooms.map(r => {
              return (
                <div key={r.room} style={{ padding: '0.8rem 0.9rem', background: 'var(--surface-2)', borderRadius: '10px', border: '1px solid var(--border-soft)', display: 'flex', gap: '0.75rem', alignItems: 'flex-start' }}>
                  {r.icon && <span style={{ fontSize: '1.3rem', flexShrink: 0 }}>{r.icon}</span>}
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.5rem' }}>
                      <div style={{ fontWeight: 600, fontSize: '0.85rem' }}>{r.room}</div>
                      <div style={{ display: 'flex', gap: '0.35rem', flexShrink: 0 }}>
                        <span style={{ fontSize: '0.68rem', color: 'var(--text-gold)', fontWeight: 600 }}>{r.best.split(',').map(c => dirName(c.trim())).join(', ')}</span>
                      </div>
                    </div>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: '0.15rem', lineHeight: 1.4 }}>{r.desc}</div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          {/* Ashta Dikpalas */}
          <div className="card" style={{ padding: '1.75rem' }}>
            <SectionTitle icon="" title={t('dikpala.title')} subtitle={t('dikpala.subtitle')} />
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.55rem' }}>
              {tables.dikpalas.map(d => (
                <div key={d.dir} style={{ padding: '0.7rem 0.8rem', background: 'var(--surface-2)', borderRadius: '8px', border: `1px solid ${d.color}33`, borderLeft: `3px solid ${d.color}` }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div style={{ fontWeight: 600, fontSize: '0.82rem', color: d.color }}>{dirName(d.dir)}: {d.deity}</div>
                    <span style={{ fontSize: '0.62rem', color: 'var(--text-muted)' }}>{t('dikpala.puja', { day: d.puja })}</span>
                  </div>
                  <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)', marginTop: '0.15rem' }}>{d.power}</div>
                  <div style={{ fontSize: '0.65rem', color: 'var(--text-secondary)', marginTop: '0.15rem' }}>{t('dikpala.weapon', { weapon: d.weapon, mount: d.mount })}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Color Therapy */}
          <div className="card" style={{ padding: '1.75rem' }}>
            <SectionTitle icon="" title={t('color.title')} subtitle={t('color.subtitle')} />
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '0.75rem', marginBottom: '1rem' }}>
              {tables.colors.map(c => (
                <div key={c.zone} style={{ textAlign: 'center' }}>
                  <div style={{ width: '100%', aspectRatio: '1', background: c.color, borderRadius: '50%', border: '3px solid var(--surface-3)', boxShadow: `0 4px 12px ${c.color}55`, marginBottom: '0.35rem' }} />
                  <div style={{ fontSize: '0.72rem', fontWeight: 600 }}>{dirName(c.zone)}</div>
                  <div style={{ fontSize: '0.6rem', color: 'var(--text-muted)' }}>{c.name}</div>
                </div>
              ))}
            </div>
            <p style={{ margin: 0, fontSize: '0.78rem', color: 'var(--text-muted)', fontStyle: 'normal', lineHeight: 1.5 }}>{t('color.note')}</p>
          </div>
        </div>
      </div>

      {/* Vastu Plants */}
      <div className="card" style={{ padding: '1.75rem' }}>
        <SectionTitle icon="" title={t('plants.title')} subtitle={t('plants.subtitle')} />
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: '0.7rem' }}>
          {tables.plants.map(p => (
            <div key={p.plant} style={{ padding: '0.85rem 1rem', background: 'var(--surface-2)', borderRadius: '10px', border: '1px solid var(--border-soft)', borderLeft: '4px solid var(--teal)' }}>
              <div style={{ fontWeight: 600, fontSize: '0.85rem', marginBottom: '0.35rem' }}>{p.plant}</div>
              <div style={{ fontSize: '0.7rem', color: 'var(--text-gold)', marginBottom: '0.3rem', fontWeight: 600 }}>{t('plants.place', { zone: dirList(p.zone) })}</div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)', lineHeight: 1.45, marginBottom: '0.35rem' }}>{p.benefit}</div>
              <div style={{ fontSize: '0.68rem', color: 'var(--rose)' }}>{t('plants.avoid', { text: p.avoid })}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
