'use client'
// Astro Vastu → rooms tab. Extracted from AstroVastuPanel.tsx.
import type { ChartOutput } from '@/types/astrology'
import { digBalaBand, digBalaShash, type EntranceDirection, type HomeRooms } from '@/lib/engine/astroVastu'
import { useVastuText } from '@/features/vastu/vastu/useVastuText'
import { SectionTitle } from '@/features/vastu/vastu/VastuPanelUi'
import { cn } from '@/lib/ui/cn'
import css from './VastuRoomsTab.module.css'

export function VastuRoomsTab({ chart, ascRashi, rooms, facing }: { chart: ChartOutput; ascRashi: number; rooms: HomeRooms; facing: EntranceDirection | null }) {
  const { t, tables, gname, rname, dirName, dirList } = useVastuText()
  return (
    <div className={cn('fade-up', css.root)}>

      {/* Personalized Facing + Dig Bala */}
      <div className={css.pair}>
        <div className={cn('card', css.card, css.facing)}>
          <SectionTitle icon="" title={t('rooms.facingTitle')} subtitle={t('rooms.facingSubtitle')} color="var(--accent)" />
          {(() => {
            const lagnaRashi = chart.lagnas.ascRashi
            const facing = lagnaRashi % 4 === 1 ? 'East' : lagnaRashi % 4 === 2 ? 'South' : lagnaRashi % 4 === 3 ? 'West' : 'North'
            const faceInfo = tables.facing[facing]
            return (
              <>
                <div className={css.optimalBox}>
                  <div className={css.optimalKicker}>{t('rooms.optimal')}</div>
                  <div className={css.optimalDir}>{faceInfo.label}</div>
                  <div className={css.mantra}>{faceInfo.mantra}</div>
                </div>
                <p className={css.based}>
                  {t('rooms.based', { rashi: rname(lagnaRashi), why: faceInfo.why })}
                </p>
                <p className={css.quote}>
                  {t('rooms.quote')}
                </p>
              </>
            )
          })()}
        </div>

        <div className={cn('card', css.card)}>
          <SectionTitle icon="" title={t('digBala.title')} subtitle={t('digBala.subtitle')} />
          <div className={css.digList}>
            {tables.digbala.map(d => {
              const dig = digBalaShash(chart.shadbala, d.planet)
              const band = digBalaBand(dig)
              const strong = band === 'strong'
              const debil  = band === 'weak'
              return (
                <div key={d.planet} className={cn(css.dig, strong && css.digStrong, debil && css.digWeak)}>
                  <span className={cn('badge badge-accent', css.digBadge)}>{d.planet}</span>
                  <div className={css.grow}>
                    <div className={css.digName}>{gname(d.planet)}</div>
                    <div className={css.small70}>{t('digBala.optimal', { desc: d.desc, dir: d.dir })}</div>
                  </div>
                  <span className={css.digBand}>
                    {strong ? t('dig.strong') : debil ? t('dig.weak') : t('dig.neutral')}
                    {dig !== undefined && (
                      <span className={css.digValue}>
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
      <div className={cn('card', css.card, css.sleepCard)}>
        <SectionTitle icon="" title={t('sleep.title')} subtitle={t('sleep.subtitle')} />
        <div className={css.sleepGrid}>
          {tables.sleep.map(s => (
            <div key={s.head} className={css.sleep} style={{ border: `1px solid ${s.col}44`, borderTop: `3px solid ${s.col}` }}>
              <div className={css.sleepHead}>
                <div className={css.sleepTitle} style={{ color: s.col }}>{t('sleep.head', { head: s.head })}</div>
                {s.icon && <div className={css.sleepIcon}>{s.icon}</div>}
              </div>
              <div className={css.sleepDesc}>{s.desc}</div>
            </div>
          ))}
        </div>
        <div className={css.sleepQuote}>
          {t('sleep.quote')}
        </div>
      </div>

      {/* Room Guide + Ashta Dikpalas */}
      <div className={css.pair}>
        <div className={cn('card', css.card)}>
          <SectionTitle icon="" title={t('rooms.guideTitle')} subtitle={t('rooms.guideSubtitle')} />
          <div className={css.roomList}>
            {tables.rooms.map(r => {
              return (
                <div key={r.room} className={css.room}>
                  {r.icon && <span className={css.roomIcon}>{r.icon}</span>}
                  <div className={css.roomMain}>
                    <div className={css.roomHead}>
                      <div className={css.roomName}>{r.room}</div>
                      <div className={css.roomDirs}>
                        <span className={css.roomBest}>{r.best.split(',').map(c => dirName(c.trim())).join(', ')}</span>
                      </div>
                    </div>
                    <div className={css.roomDesc}>{r.desc}</div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        <div className={css.col}>
          {/* Ashta Dikpalas */}
          <div className={cn('card', css.card)}>
            <SectionTitle icon="" title={t('dikpala.title')} subtitle={t('dikpala.subtitle')} />
            <div className={css.dikGrid}>
              {tables.dikpalas.map(d => (
                <div key={d.dir} className={css.dik} style={{ border: `1px solid ${d.color}33`, borderLeft: `3px solid ${d.color}` }}>
                  <div className={css.dikHead}>
                    <div className={css.dikTitle} style={{ color: d.color }}>{dirName(d.dir)}: {d.deity}</div>
                    <span className={css.dikPuja}>{t('dikpala.puja', { day: d.puja })}</span>
                  </div>
                  <div className={css.dikPower}>{d.power}</div>
                  <div className={css.dikWeapon}>{t('dikpala.weapon', { weapon: d.weapon, mount: d.mount })}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Color Therapy */}
          <div className={cn('card', css.card)}>
            <SectionTitle icon="" title={t('color.title')} subtitle={t('color.subtitle')} />
            <div className={css.swatches}>
              {tables.colors.map(c => (
                <div key={c.zone} className={css.centered}>
                  <div className={css.swatch} style={{ background: c.color, boxShadow: `0 4px 12px ${c.color}55` }} />
                  <div className={css.zone}>{dirName(c.zone)}</div>
                  <div className={css.zoneName}>{c.name}</div>
                </div>
              ))}
            </div>
            <p className={css.quote78}>{t('color.note')}</p>
          </div>
        </div>
      </div>

      {/* Vastu Plants */}
      <div className={cn('card', css.card)}>
        <SectionTitle icon="" title={t('plants.title')} subtitle={t('plants.subtitle')} />
        <div className={css.plantGrid}>
          {tables.plants.map(p => (
            <div key={p.plant} className={css.plant}>
              <div className={css.plantName}>{p.plant}</div>
              <div className={css.plantPlace}>{t('plants.place', { zone: dirList(p.zone) })}</div>
              <div className={css.plantBenefit}>{p.benefit}</div>
              <div className={css.plantAvoid}>{t('plants.avoid', { text: p.avoid })}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
