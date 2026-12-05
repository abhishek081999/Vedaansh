'use client'
// Astro Vastu → doshas tab. Extracted from AstroVastuPanel.tsx.
import { useMemo } from 'react'
import type { ChartOutput } from '@/types/astrology'
import { analyzeVastuZones, doshaIndication, homeDoshas, type EntranceDirection, type HomeRooms } from '@/lib/engine/astroVastu'
import { useVastuText } from '@/features/vastu/vastu/useVastuText'
import { ScoreBar, SectionTitle, type VastuZoneRow } from '@/features/vastu/vastu/VastuPanelUi'
import { cn } from '@/lib/ui/cn'
import css from './VastuDoshasTab.module.css'

type VastuZoneScores = ReturnType<typeof analyzeVastuZones>

const SEVERITY_CLASS: Record<string, string> = { critical: css.sevCritical, high: css.sevHigh, medium: css.sevMedium }

export function VastuDoshasTab({ chart, analysis, zoneScores8, rooms, facing }: { chart: ChartOutput; analysis: VastuZoneRow[]; zoneScores8: VastuZoneScores; rooms: HomeRooms; facing: EntranceDirection | null }) {
  const { t, hi, tables, dirName, dirList } = useVastuText()
  const { grahas } = chart
  /* Navagraha planet dignity map ──────────────────────────────── */
  const grahaMap = useMemo(() => {
    const m: Record<string, typeof grahas[number]> = {}
    grahas.forEach(g => { m[g.id] = g })
    return m
  }, [grahas])
  const foundInHome = useMemo(() => homeDoshas(rooms, facing), [rooms, facing])
  return (
    <div className={cn('fade-up', css.root)}>

      {/* Dosha Overview Cards */}
      <div>
        <SectionTitle icon="" title={t('dosha.title')} subtitle={t('dosha.subtitle')} />
        <div className={css.doshaList}>
          {tables.doshas.map(d => {
            const signal = foundInHome.has(d.id) ? 'home' : doshaIndication(d.chartZone, zoneScores8)
            const signalClass = signal === 'home' || signal === 'indicated' ? css.sigAlert : signal === 'clear' ? css.sigClear : css.sigMuted
            return (
              <details key={d.id} className={cn('vastu-dosha-card', css.dosha, SEVERITY_CLASS[d.severity] ?? css.sevLow)}>
                <summary className={css.summary}>
                  <div className={css.summaryMain}>
                    <span className={css.sevBadge}>
                      {t(`severity.${d.severity}`)}
                    </span>
                    <div>
                      <div className={css.doshaName}>{d.name}</div>
                      <div className={css.doshaZone}>{t('dosha.zone', { zone: d.zone })}</div>
                    </div>
                  </div>
                  <span className={cn(css.signal, signalClass)}>
                    {t(`dosha.signal.${signal}`)}
                  </span>
                  <span className={css.chevron}>▼</span>
                </summary>
                <div className={css.doshaBody}>
                  <p className={css.doshaDesc}>{d.desc}</p>
                  <div className={css.effects}>
                    <div className={css.effect}>
                      <div className={cn(css.effectLabel, css.cRose)}>{t('dosha.effect')}</div>
                      <div className={css.effectText}>{d.effect}</div>
                    </div>
                    <div className={css.remedy}>
                      <div className={cn(css.effectLabel, css.cTeal)}>{t('dosha.remedy')}</div>
                      <div className={css.effectText}>{d.remedy}</div>
                    </div>
                  </div>
                  <div className={css.scripture}>
                    {d.scripture}
                  </div>
                </div>
              </details>
            )
          })}
        </div>
      </div>

      {/* Navagraha Zone Map */}
      <div className={cn('card', css.card)}>
        <SectionTitle icon="" title={t('navagraha.title')} subtitle={t('navagraha.subtitle')} />
        <div className={css.ngGrid}>
          {tables.navagraha.map(ng => {
            const g = grahaMap[ng.planet]
            const digScore = g?.dignity === 'exalted' ? 100 : g?.dignity === 'own' ? 80 : g?.dignity === 'moolatrikona' ? 85 : g?.dignity === 'debilitated' ? 15 : 50
            const sc = digScore > 70 ? css.cTeal : digScore < 35 ? css.cRose : css.cGold
            return (
              <div key={ng.planet} className={css.ng} style={{ border: `1px solid ${ng.color}33`, borderLeft: `4px solid ${ng.color}` }}>
                <div className={css.ngHead}>
                  <div>
                    <div className={css.ngName} style={{ color: ng.color }}>{ng.name}</div>
                    <div className={css.small70}>{t('navagraha.direction', { name: ng.en, dir: dirName(ng.dir) })}</div>
                  </div>
                  <span className={cn('badge badge-accent', css.badge)}>{ng.planet}</span>
                </div>
                <div className={css.ngQual}>{ng.qual}</div>
                <div className={css.ngStrength}>
                  <div className={css.ngStrengthHead}>
                    <span className={css.muted}>{t('navagraha.strength')}</span>
                    <span className={cn(css.strong, sc)}>{g?.dignity ? t(`dignity.${g.dignity}`) : t('dignity.neutral')}</span>
                  </div>
                  <ScoreBar score={digScore} height={5} />
                </div>
                <div className={css.ngRemedy}>{ng.remedy}</div>
              </div>
            )
          })}
        </div>
      </div>

      {/* Panchabhutas Analysis */}
      <div className={cn('card', css.card)}>
        <SectionTitle icon="" title={t('bhuta.title')} subtitle={t('bhuta.subtitle')} />
        <div className={css.bhutaGrid}>
          {tables.bhutas.map(b => {
            // Zones are grouped by the element the zone table assigns, so the score and the list agree
            const zoneScores = analysis.filter(z => z.element === b.bhuta)
            const avgScore = zoneScores.length > 0 ? Math.round(zoneScores.reduce((a, z) => a + z.score, 0) / zoneScores.length) : 50
            const sc = avgScore > 70 ? css.cTeal : avgScore < 40 ? css.cRose : css.cGold
            return (
              <div key={b.bhuta} className={css.bhuta} style={{ border: `1px solid ${b.color}44`, borderTop: `3px solid ${b.color}` }}>
                <div className={css.bhutaHead}>
                  {b.icon && <span className={css.bhutaIcon}>{b.icon}</span>}
                  <div>
                    <div className={css.bhutaName} style={{ color: b.color }}>{b.name}</div>
                    {!hi && <div className={css.bhutaEn}>{b.bhuta}</div>}
                  </div>
                  <div className={cn(css.bhutaScore, sc)}>{avgScore}%</div>
                </div>
                <ScoreBar score={avgScore} height={6} />
                <div className={css.bhutaQual}>{b.qual}</div>
                <div className={css.bhutaZones} style={{ color: b.color }}>{zoneScores.map(z => dirName(z.id)).join(', ')}</div>
              </div>
            )
          })}
        </div>
      </div>

      {/* Prana Vayu Map */}
      <div className={cn('card', css.card)}>
        <SectionTitle icon="" title={t('pranaBlock.title')} subtitle={t('pranaBlock.subtitle')} />
        <div className={css.pranaList}>
          {tables.prana.map(pv => (
            <div key={pv.vayu} className={css.prana} style={{ border: `1px solid ${pv.color}33`, borderLeft: `4px solid ${pv.color}` }}>
              <div className={css.grow}>
                <div className={css.pranaHead}>
                  <div className={css.pranaName} style={{ color: pv.color }}>{pv.vayu}</div>
                  <div className={css.pranaDir}>{dirList(pv.dir)}</div>
                </div>
                <div className={css.pranaFunc}>{pv.func}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Marma Points */}
      <div className={cn('card', css.card, css.marmaCard)}>
        <SectionTitle icon="" title={t('marmaBlock.title')} subtitle={t('marmaBlock.subtitle')} color="var(--rose)" />
        <div className={css.marmaGrid}>
          {tables.marma.map(m => (
            <div key={m.id} className={css.marma}>
              <span className={css.marmaDot}></span>
              <div>
                <div className={css.marmaName}>{m.name}</div>
                <div className={css.marmaPos}>{m.pos}</div>
                <div className={css.marmaDesc}>{m.desc}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
