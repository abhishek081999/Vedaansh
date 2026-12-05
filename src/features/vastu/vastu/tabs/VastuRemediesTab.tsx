'use client'
// Astro Vastu → remedies tab. Extracted from AstroVastuPanel.tsx.
import { useMemo } from 'react'
import type { ChartOutput } from '@/types/astrology'
import { ELEM_COLOR, ELEM_ICON } from '@/features/vastu/vastu/tables'
import { analyzeVastuZones } from '@/lib/engine/astroVastu'
import { VastuRemedyTracker } from '@/features/vastu/vastu/VastuRemedyTracker'
import type { VastuPracticeZone } from '@/lib/engine/remedyPractices'
import { useVastuText } from '@/features/vastu/vastu/useVastuText'
import { ScoreBar, SectionTitle, type VastuZoneRow } from '@/features/vastu/vastu/VastuPanelUi'
import { cn } from '@/lib/ui/cn'
import css from './VastuRemediesTab.module.css'

type VastuZoneScores = ReturnType<typeof analyzeVastuZones>

export function VastuRemediesTab({ chart, analysis, zoneScores8 }: { chart: ChartOutput; analysis: VastuZoneRow[]; zoneScores8: VastuZoneScores }) {
  const { t, tables, gname, el, dirName, dirList } = useVastuText()
  const weakestZones = useMemo(
    () => [...zoneScores8].sort((a, b) => a.score - b.score).map(z => z.id as VastuPracticeZone),
    [zoneScores8],
  )
  return (
    <div className={cn('fade-up', css.root)}>

      <VastuRemedyTracker
        chart={chart}
        zoneOrder={weakestZones}
        zoneScore={z => zoneScores8.find(s => s.id === z)?.score}
        dirName={dirName}
      />

      {/* Priority Remedies */}
      <div className={cn('card', css.card, css.priorityCard)}>
        <SectionTitle icon="" title={t('remedy.title')} subtitle={t('remedy.subtitle')} color="var(--rose)" />
        <div className={css.priorityList}>
          {[...analysis].filter(a => a.score < 50).sort((a, b) => a.score - b.score).slice(0, 7).map((z, idx) => {
            const ng = tables.navagraha.find(n => n.dir === z.id)
            return (
              <div key={z.id} className={cn(css.priority, idx === 0 ? css.tierTop : idx < 3 && css.tierHigh)}>
                <div className={css.rank}>{idx+1}</div>
                <div className={css.grow}>
                  <div className={css.priorityHead}>
                    <div className={css.priorityName}>{z.name} ({z.id})</div>
                    <span className={css.tierBadge}>
                      {idx === 0 ? t('priority.top') : idx < 3 ? t('priority.high') : t('priority.medium')}
                    </span>
                  </div>
                  <div className={css.scoreLine}>{t('remedy.scoreLine', { score: z.score, quality: z.quality, icon: ELEM_ICON[z.element], element: el(z.element) })}</div>
                  <ScoreBar score={z.score} height={6} />
                  <div className={css.perform}>
                    {t('remedy.perform', { graha: gname(z.ruling), icon: ELEM_ICON[z.element], zone: dirName(z.id) })}{ng ? t('remedy.recite', { mantra: ng.mantra.substring(0, 40) }) : ''}{t('remedy.remove')}
                  </div>
                </div>
              </div>
            )
          })}
          {analysis.every(a => a.score >= 50) && (
            <div className={css.none}>
              <div className={css.noneTitle}>{t('remedy.noneTitle')}</div>
              <div className={css.noneBody}>{t('remedy.noneBody')}</div>
            </div>
          )}
        </div>
      </div>

      {/* Yantra Placement */}
      <div className={cn('card', css.card)}>
        <SectionTitle icon="" title={t('yantra.title')} subtitle={t('yantra.subtitle')} />
        <div className={css.yantraGrid}>
          {tables.yantras.map(y => (
            <div key={y.yantra} className={css.yantra}>
              <div className={css.yantraName}>{y.yantra}</div>
              <div className={css.tags}>
                <span className={css.tag}>{y.zone}</span>
                <span className={css.tag}>{y.mat}</span>
                <span className={cn(css.tag, css.tagGold)}>{y.timing}</span>
              </div>
              <div className={css.yantraPurpose}>{y.purpose}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Metal Remedies */}
      <div className={cn('card', css.card)}>
        <SectionTitle icon="" title={t('metal.title')} subtitle={t('metal.subtitle')} />
        <div className={css.metalGrid}>
          {tables.metals.map(m => {
            const z = analysis.find(a => a.id === m.dir)
            return (
              <div key={m.dir} className={css.metal} style={{ border: `1px solid ${m.color}33`, borderLeft: `4px solid ${m.color}` }}>
                <div className={css.metalHead}>
                  <div className={css.metalName} style={{ color: m.color }}>{dirName(m.dir)} — {m.metal}</div>
                  {z && <span className={cn(css.metalScore, z.score > 65 ? css.cTeal : z.score < 40 ? css.cRose : css.cGold)}>{z.score}%</span>}
                </div>
                <div className={css.metalBhuta}>{ELEM_ICON[m.element] || ''} {m.bhuta}</div>
                <div className={css.metalItems}>
                  <strong>{t('metal.place')}</strong> {m.items}
                </div>
                <div className={css.metalAvoid}>{t('metal.avoid', { text: m.avoid })}</div>
              </div>
            )
          })}
        </div>
      </div>

      {/* Heatmap + Elemental Balance */}
      <div className={css.pair}>
        <div className={cn('card', css.card)}>
          <SectionTitle icon="" title={t('heat.title')} subtitle={t('heat.subtitle')} />
          <div className={css.heatList}>
            {[...analysis].sort((a, b) => b.score - a.score).map(z => {
              const sc = z.score > 70 ? css.cTeal : z.score < 40 ? css.cRose : css.cGold
              return (
                <div key={z.id} className={css.heatRow}>
                  <div className={cn(css.heatZone, sc)}>{z.id}</div>
                  <div className={css.grow}><ScoreBar score={z.score} height={8} /></div>
                  <div className={cn(css.heatScore, sc)}>{z.score}%</div>
                </div>
              )
            })}
          </div>
          <p className={css.heatNote}>
            {t('heat.over')} <strong className={css.cTeal}>{t('heat.power')}</strong>. {t('heat.under')} <strong className={css.cRose}>{t('heat.fix')}</strong>.
          </p>
        </div>

        <div className={cn('card', css.card)}>
          <SectionTitle icon="" title={t('eq.title')} subtitle={t('eq.subtitle')} />
          <div className={css.eqList}>
            {(['Jal', 'Agni', 'Vayu', 'Prithvi', 'Akasha'] as const).map(e => {
              const count = analysis.filter(z => z.element === e || (e==='Jal'&&z.element==='Water') || (e==='Agni'&&z.element==='Fire') || (e==='Vayu'&&z.element==='Air') || (e==='Prithvi'&&z.element==='Earth') || (e==='Akasha'&&z.element==='Space')).reduce((acc, z) => acc + (z.occupants.length + z.score/20), 0)
              const pct = Math.min(100, (count / 15) * 100)
              const col = ELEM_COLOR[e] || 'var(--gold)'
              return (
                <div key={e}>
                  <div className={css.eqHead}>
                    <span>{ELEM_ICON[e]} {t(`eq.${e}`)}</span>
                    <span className={css.strong} style={{ color: col }}>{Math.round(pct)}%</span>
                  </div>
                  <div className={css.track}>
                    <div className={css.fill} style={{ width: `${pct}%`, background: col }} />
                  </div>
                </div>
              )
            })}
          </div>

          <div className="divider" />

          <div className={css.objects}>
            <div className={css.objectsLabel}>{t('eq.objects')}</div>
            <div className={css.objectList}>
              {tables.objects.map(item => (
                <div key={item.obj} className={css.object}>
                  {item.icon && <span>{item.icon}</span>}
                  <span className={css.strong}>{item.obj}</span>
                  <span className={css.objectZone}>{dirList(item.zone)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
