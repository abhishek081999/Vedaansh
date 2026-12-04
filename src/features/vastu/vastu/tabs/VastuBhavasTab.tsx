'use client'
// Astro Vastu → bhavas tab. Extracted from AstroVastuPanel.tsx.
import { useMemo } from 'react'
import type { ChartOutput, GrahaId } from '@/types/astrology'
import { ELEM_COLOR, ELEM_ICON } from '@/features/vastu/vastu/tables'
import { houseBearing, zoneForBearing } from '@/lib/engine/astroVastu'
import { useVastuText } from '@/features/vastu/vastu/useVastuText'
import { SectionTitle, type VastuZoneRow } from '@/features/vastu/vastu/VastuPanelUi'
import { cn } from '@/lib/ui/cn'
import styles from './VastuBhavasTab.module.css'

export function VastuBhavasTab({ chart, analysis, ascRashi, isMobile, isSmall }: { chart: ChartOutput; analysis: VastuZoneRow[]; ascRashi: number; isMobile: boolean; isSmall: boolean }) {
  const { t, hi, tables, gname, rname, el, dirName } = useVastuText()
  const { grahas } = chart
  /* Bhava data — house rashi, occupants, lord placement ───────── */
  const bhavaData = useMemo(() => {
    const asc = ((chart.lagnas?.ascRashi ?? 1) as number)
    return tables.bhavas.map((bh, i) => {
      const houseRashi = ((asc - 1 + i) % 12) + 1
      const rashiProfile = tables.rashis[houseRashi]
      const lordId = rashiProfile?.lord ?? ''
      const lordGraha = grahas.find(g => g.id === lordId)
      const lordRashi = lordGraha?.rashi ?? houseRashi
      const lordHouse = ((lordRashi - asc + 12) % 12) + 1
      const qualityEntry = tables.lordKey.find(lpk => lpk.houses.includes(lordHouse))
      const occupants = grahas.filter(g => g.rashi === houseRashi)

      const sentence = hi ? '।' : '.'
      let dynamicTip = (hi ? bh.activate.split('।')[0] : bh.activate.split('.')[0]) + sentence
      if (lordGraha) {
        const lordName = gname(lordId)
        const tip = {
          house: bh.h,
          lord: lordName,
          lordHouse,
          dir: dirName(bh.dir),
        }
        if (qualityEntry?.quality === 'excellent' || qualityEntry?.quality === 'strong' || qualityEntry?.quality === 'good') {
          dynamicTip = t('dynamic.strong', tip)
        } else if (qualityEntry?.quality === 'weak' || qualityEntry?.quality === 'afflicted' || qualityEntry?.quality === 'challenging') {
          dynamicTip = t('dynamic.weak', tip)
        } else {
          dynamicTip = t('dynamic.neutral', tip)
        }
      }

      if (occupants.length > 0) {
        const occNames = occupants.map(o => gname(o.id)).join(', ')
        dynamicTip += t('dynamic.occupants', { names: occNames })
      }

      return { ...bh, houseRashi, rashiProfile, lordId, lordGraha, lordHouse, qualityEntry, occupants, dynamicTip }
    })
  }, [grahas, chart.lagnas?.ascRashi, tables, t, hi, gname, dirName])
  const cls = (...names: (string | false | undefined)[]) => cn(...names.map((n) => (n ? styles[n] : false)))
  return (
    <div className={cn(styles.root, isMobile && styles.mobile, isSmall && styles.small)}>

      {/* ── Banner ── */}
      <div className={styles.banner}>
        <div className={styles.bannerIcon}></div>
        <div>
          <h3 className={styles.bannerTitle}>{t('bhavas.bannerTitle')}</h3>
          <p className={styles.bannerText}>
            {t('bhavas.bannerBody')}
          </p>
        </div>
      </div>

      {/* ── VISUAL: Bhava Chakra Wheel + Planet Compass ── */}
      <div className={styles.twoCol}>

        {/* Bhava Chakra SVG Wheel */}
        <div className={cn('card', styles.visualCard, styles.wheelCard)}>
          <div className={cls('cardTitle', 'centered')}>{t('bhavas.wheelTitle')}</div>
          <div className={cls('cardSub', 'centered')}>{t('bhavas.wheelSub')}</div>
          {/* SVG fills container width */}
          <svg width="100%" viewBox="0 0 280 280" className={styles.wheel}>
            {(() => {
              const cx = 140, cy = 140, outerR = 128, innerR = 52, midR = 78, planetR = 103, dirR = 118
              const toRad = (d: number) => (d * Math.PI) / 180
              return bhavaData.map((bh, i) => {
                const startDeg = i * 30 - 15
                const endDeg = startDeg + 30
                const midDeg = i * 30
                const ox1 = cx + outerR * Math.cos(toRad(startDeg))
                const oy1 = cy + outerR * Math.sin(toRad(startDeg))
                const ox2 = cx + outerR * Math.cos(toRad(endDeg))
                const oy2 = cy + outerR * Math.sin(toRad(endDeg))
                const ix1 = cx + innerR * Math.cos(toRad(endDeg))
                const iy1 = cy + innerR * Math.sin(toRad(endDeg))
                const ix2 = cx + innerR * Math.cos(toRad(startDeg))
                const iy2 = cy + innerR * Math.sin(toRad(startDeg))
                const segPath = `M ${ox1} ${oy1} A ${outerR} ${outerR} 0 0 1 ${ox2} ${oy2} L ${ix1} ${iy1} A ${innerR} ${innerR} 0 0 0 ${ix2} ${iy2} Z`
                const tx = cx + midR * Math.cos(toRad(midDeg))
                const ty = cy + midR * Math.sin(toRad(midDeg))
                const px = cx + planetR * Math.cos(toRad(midDeg))
                const py = cy + planetR * Math.sin(toRad(midDeg))
                const dx = cx + dirR * Math.cos(toRad(midDeg))
                const dy = cy + dirR * Math.sin(toRad(midDeg))
                const hasOccupants = bh.occupants.length > 0
                return (
                  <g key={bh.h}>
                    <path d={segPath} fill={hasOccupants ? `${bh.color}45` : `${bh.color}18`} stroke={bh.color} strokeWidth={hasOccupants ? '1.2' : '0.6'} />
                    <text x={tx} y={ty - 4} textAnchor="middle" dominantBaseline="middle" fontSize="12" fontWeight="600" fill={bh.color}>{bh.h}</text>
                    <text x={tx} y={ty + 7} textAnchor="middle" dominantBaseline="middle" fontSize="7" fill={bh.color} opacity="0.8">{bh.icon}</text>
                    {/* Planet abbreviations */}
                    {bh.occupants.slice(0, 3).map((g: { id: string; isRetro?: boolean }, gi: number) => (
                      <text key={g.id}
                        x={px + (gi - (bh.occupants.length - 1) / 2) * 11}
                        y={py}
                        textAnchor="middle" dominantBaseline="middle"
                        fontSize="6.5" fontWeight="600"
                        fill={tables.planets[g.id]?.color ?? bh.color}
                      >{g.id}{g.isRetro ? 'ᴿ' : ''}</text>
                    ))}
                    <text x={dx} y={dy} textAnchor="middle" dominantBaseline="middle" fontSize="5.5" fill={bh.color} opacity="0.75">{bh.dir}</text>
                  </g>
                )
              })
            })()}
            <circle cx={140} cy={140} r={48} fill="var(--surface-3)" stroke="rgba(201,168,76,0.35)" strokeWidth="1" />
            <text x={140} y={133} textAnchor="middle" fontSize="9.5" fill="var(--text-gold)" fontWeight="600">{t('bhavas.center1')}</text>
            <text x={140} y={146} textAnchor="middle" fontSize="9.5" fill="var(--text-gold)" fontWeight="600">{t('bhavas.center2')}</text>
            <text x={140} y={159} textAnchor="middle" fontSize="7" fill="var(--text-muted)">{t('bhavas.center3')}</text>
            <text x={140} y={7}   textAnchor="middle" fontSize="9" fontWeight="600" fill="rgba(201,168,76,0.7)">N</text>
            <text x={273} y={144} textAnchor="middle" fontSize="9" fontWeight="600" fill="rgba(201,168,76,0.7)">E</text>
            <text x={140} y={277} textAnchor="middle" fontSize="9" fontWeight="600" fill="rgba(201,168,76,0.7)">S</text>
            <text x={7}   y={144} textAnchor="middle" fontSize="9" fontWeight="600" fill="rgba(201,168,76,0.7)">W</text>
          </svg>
          {/* Mobile-friendly legend chips instead of long text */}
          <div className={styles.chipRow}>
            {tables.bhavas.map(bh => (
              <span key={bh.h} className={styles.houseChip} style={{ background: `${bh.color}18`, color: bh.color, borderColor: `${bh.color}40` }}>{t('bhavas.chip', { house: bh.h, dir: dirName(bh.dir) })}</span>
            ))}
          </div>
        </div>

        {/* Planet-Direction Compass Grid */}
        <div className={cn('card', styles.visualCard)}>
          <div className={styles.cardTitle}>{t('bhavas.compassTitle')}</div>
          <div className={styles.cardSub}>{t('bhavas.compassSub')}</div>
          <div className={styles.compassGrid}>
            {tables.compassCells.map(cell => (
              <div key={cell.dir} className={styles.compassCell} style={{ background: cell.dir === 'C' ? 'rgba(201,168,76,0.12)' : `${cell.color}12`, borderColor: `${cell.color}35` }}>
                <span className={styles.compassSym}>{cell.sym}</span>
                <div className={styles.compassDir} style={{ color: cell.color }}>{cell.dir === 'C' ? cell.dir : dirName(cell.dir)}</div>
                <div className={styles.compassLabel}>{cell.label}</div>
                <div className={styles.compassTheme}>{cell.theme}</div>
                {cell.h && <div className={styles.compassHouse} style={{ background: `${cell.color}22`, color: cell.color }}>H{cell.h}</div>}
              </div>
            ))}
          </div>
          <div className={styles.compassNote}>
            ★ <strong>{t('bhavas.nneKetu')}</strong> {t('bhavas.nneRest')} &nbsp;·&nbsp; <strong>{t('bhavas.eneSun')}</strong> {t('bhavas.eneRest')}
          </div>
        </div>
      </div>

      {/* ── Lagna Rashi Profile ── */}
      {(() => {
        const lagnaRashi = chart.lagnas?.ascRashi ?? 1
        const rp = tables.rashis[lagnaRashi] || tables.rashis[1]
        const lagnaLordId = rp.lord as GrahaId
        const pp = tables.planets[rp.lord]
        const lordColor = pp?.color ?? '#DAA520'
        return (
          <div className={cn('card', styles.sectionCard)}>
            <SectionTitle icon="♋" title={t('bhavas.lagnaTitle')} subtitle={t('bhavas.lagnaSub')} />
            {/* On mobile: symbol+name row on top, lord+tip side by side below */}
            {isMobile ? (
              <div className={styles.stack75}>
                {/* Top: rashi identity bar */}
                <div className={styles.lagnaBar} style={{ background: `${lordColor}12`, borderColor: `${lordColor}40` }}>
                  <span className={styles.lagnaBarSym}>{rp.symbol}</span>
                  <div>
                    <div className={styles.lagnaBarName} style={{ color: pp?.color ?? 'var(--text-gold)' }}>{t('bhavas.lagnaName', { rashi: rname(lagnaRashi) })}</div>
                    <div className={styles.lagnaBarMeta}>{t('bhavas.signLine', { element: el(rp.element), quality: rp.quality })}</div>
                  </div>
                </div>
                {/* Bottom: lord + tip side by side */}
                <div className={styles.pairGrid}>
                  <div className={styles.lordBox}>
                    <div className={styles.boxLabel}>{t('bhavas.lagnaLord')}</div>
                    <div className={styles.lordName} style={{ color: pp?.color }}>{gname(lagnaLordId)}</div>
                    <div className={styles.lordLine}>{t('bhavas.zone')} <strong className={styles.strongPrimary}>{pp?.vastuDir}</strong></div>
                    <div className={styles.lordLine}>{t('bhavas.element')} <strong className={styles.strongPrimary}>{pp?.element}</strong></div>
                  </div>
                  <div className={styles.adviceBox}>
                    <div className={styles.adviceLabel}>{t('bhavas.activation')}</div>
                    <div className={styles.adviceText}>{rp.advice}</div>
                  </div>
                </div>
              </div>
            ) : (
              <div className={styles.threeCol}>
                <div className={styles.signBox} style={{ background: `${lordColor}12`, borderColor: `${lordColor}44` }}>
                  <div className={styles.signSym}>{rp.symbol}</div>
                  <div className={styles.signName} style={{ color: pp?.color ?? 'var(--text-gold)' }}>{rname(lagnaRashi)}</div>
                  <div className={styles.signMeta}>{t('bhavas.signOnly', { element: el(rp.element) })}</div>
                  <div className={styles.signQuality}>{rp.quality}</div>
                </div>
                <div className={cls('lordBox', 'lordBoxLarge')}>
                  <div className={cls('boxLabel', 'boxLabelLarge')}>{t('bhavas.lagnaLord')}</div>
                  <div className={cls('lordName', 'lordNameLarge')} style={{ color: pp?.color }}>{gname(lagnaLordId)}</div>
                  <div className={cls('lordLine', 'lordLineLarge')}>{t('bhavas.vastuZone')} <strong className={styles.strongPrimary}>{pp?.vastuDir}</strong></div>
                  <div className={cls('lordLine', 'lordLineLarge', 'lordLineLast')}>{t('bhavas.element')} <strong className={styles.strongPrimary}>{pp?.element}</strong></div>
                  {pp && <div className={styles.lordCore}>{pp.core}</div>}
                </div>
                <div className={cls('adviceBox', 'adviceBoxLarge')}>
                  <div className={cls('adviceLabel', 'adviceLabelLarge')}>{t('bhavas.vastuActivation')}</div>
                  <div className={cls('adviceText', 'adviceTextLarge')}>{rp.advice}</div>
                  {pp && <div className={styles.spatialNote}>{pp.spatial}</div>}
                </div>
              </div>
            )}
          </div>
        )
      })()}

      {/* ── VISUAL: 12-Bhava Reference — cards on mobile, table on desktop ── */}
      <div className={cn('card', styles.sectionCard, styles.sectionCardTight)}>
        <SectionTitle icon="" title={t('bhavas.refTitle')} subtitle={t('bhavas.refSub')} />
        {isMobile ? (
          /* Mobile: compact card grid 2-column */
          <div className={styles.refGrid}>
            {bhavaData.map(bh => {
              const qColor = bh.qualityEntry?.quality === 'excellent' ? 'var(--teal)' : bh.qualityEntry?.quality === 'strong' ? '#3b82f6' : bh.qualityEntry?.quality === 'good' ? 'var(--gold)' : bh.qualityEntry?.quality === 'weak' ? 'var(--rose)' : '#ef4444'
              return (
                <div key={bh.h} className={styles.refCard} style={{ background: bh.occupants.length > 0 ? `${bh.color}08` : 'var(--surface-2)', borderLeftColor: bh.color }}>
                  <div className={styles.refHead}>
                    <div className={styles.houseBadge} style={{ background: `${bh.color}25`, borderColor: `${bh.color}60`, color: bh.color }}>{bh.h}</div>
                    <div className={styles.grow}>
                      <div className={styles.refName} style={{ color: bh.color }}>{bh.icon} {bh.name}</div>
                      <div className={styles.meta60}>{t('bhavas.lordLine', { rashi: rname(bh.houseRashi) })} <strong style={{ color: tables.planets[bh.lordId]?.color ?? 'var(--text-secondary)' }}>{gname(bh.lordId)}</strong> (H{bh.lordHouse})</div>
                    </div>
                    <span className={styles.dirTag} style={{ background: `${bh.color}20`, color: bh.color }}>{dirName(bh.dir)}</span>
                  </div>
                  {/* Planet occupants */}
                  <div className={styles.occRow}>
                    {bh.occupants.length > 0
                      ? bh.occupants.map((g: { id: string; dignity?: string; isRetro?: boolean }) => (
                          <span key={g.id} className={styles.occChip} style={{ background: `${tables.planets[g.id]?.color ?? '#888'}22`, color: tables.planets[g.id]?.color ?? 'var(--text-secondary)', borderColor: `${tables.planets[g.id]?.color ?? '#888'}44` }}>
                            {g.id}{g.isRetro ? 'ᴿ' : ''}{g.dignity === 'exalted' ? '↑' : g.dignity === 'debilitated' ? '↓' : ''}
                          </span>
                        ))
                      : <span className={styles.emptyNote}>{t('bhavas.empty')}</span>
                    }
                    {bh.qualityEntry && (
                      <span className={styles.qualityTag} style={{ color: qColor, background: `${qColor}18` }}>
                        {t(`lordQuality.${bh.qualityEntry.quality}`)}
                      </span>
                    )}
                  </div>
                  <div className={styles.refTip} style={{ color: bh.color }}>{bh.dynamicTip}</div>
                </div>
              )
            })}
          </div>
        ) : (
          /* Desktop: full table with chart data */
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr className={styles.theadRow}>
                  {(['h', 'sanskrit', 'rashi', 'lord', 'planets', 'quality', 'zone', 'insight'] as const).map(h => (
                    <th key={h} className={styles.th}>{t(`bhavas.cols.${h}`)}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {bhavaData.map((bh, i) => {
                  const qColor = bh.qualityEntry?.quality === 'excellent' ? 'var(--teal)' : bh.qualityEntry?.quality === 'strong' ? '#3b82f6' : bh.qualityEntry?.quality === 'good' ? 'var(--gold)' : bh.qualityEntry?.quality === 'weak' ? 'var(--rose)' : '#ef4444'
                  return (
                    <tr key={bh.h} className={styles.tr} style={{ background: bh.occupants.length > 0 ? `${bh.color}06` : i % 2 === 0 ? 'transparent' : 'rgba(255,255,255,0.01)' }}>
                      <td className={styles.td}>
                        <div className={cls('houseBadge', 'houseBadgeLarge')} style={{ background: `${bh.color}25`, borderColor: `${bh.color}60`, color: bh.color }}>{bh.h}</div>
                      </td>
                      <td className={cls('td', 'nowrap')}>
                        <div className={styles.tableName} style={{ color: bh.color }}>{bh.icon} {bh.name}</div>
                        <div className={styles.meta62}>{bh.eng}</div>
                      </td>
                      <td className={cls('td', 'tdRashi')}>
                        {bh.rashiProfile?.symbol} {rname(bh.houseRashi)}
                      </td>
                      <td className={cls('td', 'nowrap')}>
                        <span className={styles.tableLord} style={{ color: tables.planets[bh.lordId]?.color ?? 'var(--text-primary)' }}>
                          {gname(bh.lordId)}
                        </span>
                        <span className={styles.lordHouse}>H{bh.lordHouse}</span>
                        {bh.lordGraha?.isRetro && <span className={styles.retroMark}>ᴿ</span>}
                      </td>
                      <td className={styles.td}>
                        <div className={styles.occRowTable}>
                          {bh.occupants.length > 0
                            ? bh.occupants.map((g: { id: string; dignity?: string; isRetro?: boolean }) => (
                                <span key={g.id} className={cls('occChip', 'occChipTable')} style={{ background: `${tables.planets[g.id]?.color ?? '#888'}22`, color: tables.planets[g.id]?.color ?? 'var(--text-secondary)', borderColor: `${tables.planets[g.id]?.color ?? '#888'}44` }}>
                                  {g.id}{g.isRetro ? 'ᴿ' : ''}{g.dignity === 'exalted' ? '↑' : g.dignity === 'debilitated' ? '↓' : ''}
                                </span>
                              ))
                            : <span className={cls('emptyNote', 'emptyNoteTable')}>—</span>
                          }
                        </div>
                      </td>
                      <td className={styles.td}>
                        {bh.qualityEntry && (
                          <span className={styles.qualityPill} style={{ color: qColor, background: `${qColor}18` }}>
                            {t(`lordQuality.${bh.qualityEntry.quality}`)}
                          </span>
                        )}
                      </td>
                      <td className={styles.td}>
                        <span className={styles.zonePill} style={{ background: `${bh.color}20`, color: bh.color }}>{dirName(bh.dir)}</span>
                      </td>
                      <td className={cls('td', 'tdInsight')}>
                        <div className={styles.insightRoom}>{bh.room}</div>
                        <div className={styles.insightTip} style={{ color: bh.color }}>{bh.dynamicTip}</div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ── VISUAL: Planet Profiles Grid ── */}
      <div className={cn('card', styles.sectionCard)}>
        <SectionTitle icon="" title={t('bhavas.grahaTitle')} subtitle={t('bhavas.grahaSub')} />
        <div className={styles.planetGrid}>
          {Object.entries(tables.planets).map(([gId, pp]) => {
            const grahaName = gname(gId)
            const g = chart.grahas?.find((gr: { id: string }) => gr.id === gId) as
              { id: string; rashi: number; degree: number; dignity?: string; isRetro?: boolean; speed?: number } | undefined
            if (!g) return null
            const houseNum = ((g.rashi - ((chart.lagnas?.ascRashi ?? 1) as number) + 12) % 12) + 1
            const dignityKey = g.dignity === 'exalted' || g.dignity === 'own' || g.dignity === 'moolatrikona' || g.dignity === 'debilitated' ? g.dignity : 'neutral'
            const dignityLabel = t(`dignity.card.${dignityKey}`)
            const dignityColor = g.dignity === 'exalted' ? 'var(--teal)' : g.dignity === 'own' ? 'var(--gold)' : g.dignity === 'moolatrikona' ? 'var(--accent)' : g.dignity === 'debilitated' ? 'var(--rose)' : 'var(--text-muted)'
            const strengthScore = g.dignity === 'exalted' ? 95 : g.dignity === 'own' ? 80 : g.dignity === 'moolatrikona' ? 85 : g.dignity === 'debilitated' ? 15 : g.isRetro ? 45 : 55
            const rashiName = rname(g.rashi)
            return (
              <div key={gId} className={styles.planetCard} style={{ borderColor: `${pp.color}35` }}>
                {/* Card Header */}
                <div className={styles.planetHead} style={{ background: `${pp.color}18`, borderBottomColor: `${pp.color}50` }}>
                  <div className={styles.planetAvatar} style={{ background: `${pp.color}28`, borderColor: pp.color, color: pp.color }}>{gId}</div>
                  <div className={styles.grow}>
                    <div className={styles.planetName}>
                      {grahaName}
                      {g.isRetro && <span className={styles.retroBadge}>ᴿ</span>}
                    </div>
                    <div className={styles.meta60}>{pp.element}</div>
                  </div>
                  <div className={styles.alignEnd}>
                    <div className={styles.dirPill} style={{ background: `${pp.color}22`, color: pp.color }}>{pp.vastuDir}</div>
                  </div>
                </div>

                {/* Chart Position Strip */}
                <div className={styles.posStrip}>
                  <span className={styles.meta62}>{t('bhavas.yourChart')}</span>
                  <span className={styles.rashiPill} style={{ color: pp.color, background: `${pp.color}18` }}>
                    {rashiName}
                  </span>
                  <span className={styles.meta62}>{g.degree.toFixed(1)}°</span>
                  <span className={styles.dignityPill} style={{ background: `${dignityColor}20`, color: dignityColor }}>{dignityLabel}</span>
                  <span className={cls('meta62', 'pushRight')}>H{houseNum}</span>
                </div>

                {/* Strength bar */}
                <div className={styles.strengthWrap}>
                  <div className={styles.strengthHead}>
                    <span>{t('bhavas.planetStrength')}</span>
                    <span className={styles.strengthValue} style={{ color: dignityColor }}>{strengthScore}%</span>
                  </div>
                  <div className={styles.track4}>
                    <div className={styles.fill} style={{ width: `${strengthScore}%`, background: `linear-gradient(90deg, ${dignityColor}, ${dignityColor}88)` }} />
                  </div>
                </div>

                {/* Card Body */}
                <div className={styles.planetBody}>
                  {!isSmall && <div className={styles.health}>{pp.health}</div>}
                  <div className={styles.spatialTip}>
                    {hi ? `${pp.spatial.split('।')[0]}।` : `${pp.spatial.split('.')[0]}.`}
                  </div>
                  <div className={styles.remedyTip} style={{ background: `${pp.color}10`, color: pp.color }}>
                    {pp.remedy.split(',')[0]}
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* ── VISUAL: House Lord Quality Chart + Life Area Cards ── */}
      <div className={styles.twoColWide}>

        {/* House Lord Quality Chart — real chart data */}
        <div className={cn('card', styles.sectionCard)}>
          <SectionTitle icon="" title={t('bhavas.lordChartTitle')} subtitle={t('bhavas.lordChartSub')} />
          <div className={styles.stack55}>
            {bhavaData.map(bh => {
              const q = bh.qualityEntry
              const qPct = q?.quality === 'excellent' ? 100 : q?.quality === 'strong' ? 80 : q?.quality === 'good' ? 65 : q?.quality === 'weak' ? 35 : 15
              const qColor = q?.quality === 'excellent' ? 'var(--teal)' : q?.quality === 'strong' ? '#3b82f6' : q?.quality === 'good' ? 'var(--gold)' : q?.quality === 'weak' ? 'var(--rose)' : '#ef4444'
              const qDot = q?.quality === 'excellent' || q?.quality === 'strong' ? 'var(--teal)' : q?.quality === 'good' ? 'var(--gold)' : q?.quality === 'weak' ? 'var(--amber)' : 'var(--rose)'
              const lordPP = tables.planets[bh.lordId]
              return (
                <div key={bh.h} className={styles.lordRow} style={{ borderLeftColor: qColor }}>
                  <div className={styles.lordRowHead}>
                    <div className={styles.inlineGroup}>
                      <span aria-hidden className={styles.dot} style={{ background: qDot }} />
                      <span className={styles.lordRowTitle} style={{ color: bh.color }}>{bh.icon} H{bh.h} {bh.name}</span>
                    </div>
                    <div className={styles.lordRowMeta}>
                      <span className={styles.lordRowLord} style={{ color: lordPP?.color ?? 'var(--text-secondary)' }}>
                        {gname(bh.lordId)}
                      </span>
                      <span className={styles.meta60}>→ H{bh.lordHouse}</span>
                      <span className={styles.lordQPill} style={{ background: `${qColor}22`, color: qColor }}>{q ? t(`lordQuality.${q.quality}`) : '—'}</span>
                    </div>
                  </div>
                  <div className={styles.track5}>
                    <div className={cls('fill', 'fillRound4')} style={{ width: `${qPct}%`, background: `linear-gradient(90deg, ${qColor}, ${qColor}77)` }} />
                  </div>
                </div>
              )
            })}
          </div>
          <div className={styles.lordNote}>
            {t('bhavas.lordNote')}
          </div>
        </div>

        {/* Life Area Visual Cards */}
        <div className={cn('card', styles.sectionCard)}>
          <SectionTitle icon="" title={t('bhavas.lifeTitle')} subtitle={t('bhavas.lifeSub')} />
          <div className={styles.stack40}>
            {tables.lifeAreas.map(row => {
              const house = Number(row.h)
              const z = zoneForBearing(houseBearing(house), analysis)
              const lord = bhavaData[house - 1]?.lordId ?? row.planet
              const zc = z.score > 70 ? 'var(--teal)' : z.score < 40 ? 'var(--rose)' : 'var(--gold)'
              return (
              <div key={row.area} className={styles.lifeRow}>
                {row.icon && <span className={styles.lifeIcon}>{row.icon}</span>}
                <div className={styles.lifeLabel}>
                  <div className={styles.lifeArea}>{row.area}</div>
                  <div className={styles.meta58}>H{row.h}</div>
                </div>
                <div className={styles.lifeTrack}>
                  <div title={`${z.score}%`} className={styles.lifeFill} style={{ width: `${z.score}%`, background: zc }} />
                </div>
                <div className={styles.lifeTags}>
                  <span className={styles.lifeDir} style={{ background: `${row.color}22`, color: row.color }}>{dirName(z.id)}</span>
                  {!isMobile && <span className={styles.meta60}>{row.room}</span>}
                </div>
                <div className={styles.lifeLord} style={{ background: `${row.color}22`, borderColor: `${row.color}55`, color: row.color }} title={gname(lord)}>{lord}</div>
              </div>
              )
            })}
          </div>
        </div>
      </div>

      {/* Astro-Vastu Personalised Action Plan */}
      <div className={cn('card', styles.sectionCard, styles.sectionCardWide)}>
        <SectionTitle icon="" title={t('bhavas.planTitle')} subtitle={t('bhavas.planSub')} />
        <div className={styles.stack100}>
          {(() => {
            const lagnaRashi = chart.lagnas?.ascRashi ?? 1
            const rp = tables.rashis[lagnaRashi] || tables.rashis[1]
            const lagnaLordKey = rp.lord
            const pp = tables.planets[lagnaLordKey]
            const actions = [
              { priority: 1, zone: pp?.vastuDir || 'E', action: t('actions.p1', { lord: gname(lagnaLordKey), zone: pp?.vastuDir || 'E' }), detail: pp?.spatial || '', color: '#DAA520', icon: '' },
              { priority: 2, zone: 'NE', action: t('actions.p2'), detail: t('actions.p2detail'), color: 'var(--teal)', icon: '' },
              { priority: 3, zone: 'SW', action: t('actions.p3'), detail: t('actions.p3detail'), color: '#3b82f6', icon: '' },
              { priority: 4, zone: 'ENE', action: t('actions.p4'), detail: t('actions.p4detail'), color: '#f59e0b', icon: '' },
              { priority: 5, zone: 'SE', action: t('actions.p5'), detail: t('actions.p5detail'), color: '#ef4444', icon: '' },
            ].concat(
              (chart.grahas as Array<{ id: string; lonSidereal: number; isRetro?: boolean }> || [])
                .filter(g => g.isRetro)
                .slice(0, 2)
                .map((g, i) => {
                  const ppp = tables.planets[g.id] || { vastuDir: '?', spatial: '' }
                  return {
                    priority: 6 + i,
                    zone: ppp.vastuDir,
                    action: t('actions.retro', { graha: gname(g.id), zone: ppp.vastuDir }),
                    detail: t('actions.retroDetail', { graha: gname(g.id), spatial: ppp.spatial }),
                    color: '#a78bfa',
                    icon: ''
                  }
                })
            )
            return actions.map(act => (
              <div key={act.priority} className={styles.actionCard} style={{ borderLeftColor: act.color }}>
                <div className={styles.actionIcon} style={{ background: `${act.color}22` }}>{act.icon}</div>
                <div className={styles.grow}>
                  <div className={styles.actionTitle}>
                    <span className={styles.priorityTag} style={{ background: `${act.color}22`, color: act.color }}>P{act.priority}</span>
                    {act.action}
                  </div>
                  <div className={styles.actionDetail}>{act.detail}</div>
                </div>
              </div>
            ))
          })()}
        </div>
      </div>

      {/* ── VISUAL: 12 Rashi Quick Reference — cards on mobile, table on desktop ── */}
      <div className={cn('card', styles.sectionCard, styles.sectionCardTight)}>
        <SectionTitle icon="♊" title={t('bhavas.rashiTitle')} subtitle={t('bhavas.rashiSub')} />
        {isMobile ? (
          /* Mobile: 2-col card grid */
          <div className={cls('refGrid', 'refGridSpaced')}>
            {Object.entries(tables.rashis).map(([num, rp]) => {
              const isLagna = parseInt(num) === (chart.lagnas?.ascRashi ?? 1)
              return (
                <div key={num} className={styles.rashiCard} style={{ background: isLagna ? `${rp.vastuColor}10` : 'var(--surface-2)', borderColor: `${rp.vastuColor}${isLagna ? '60' : '25'}` }}>
                  <div className={styles.refHead}>
                    <span className={styles.rashiSym}>{rp.symbol}</span>
                    <div className={styles.grow}>
                      <div className={cls('rashiName', isLagna && 'bold')} style={{ color: rp.vastuColor }}>
                        {rname(parseInt(num))}
                        {isLagna && <span className={styles.youTag}>{t('bhavas.you')}</span>}
                      </div>
                      <div className={styles.meta60}>
                        <span className={styles.elemTag} style={{ background: ELEM_COLOR[rp.element] ? `${ELEM_COLOR[rp.element]}22` : 'var(--surface-3)', color: ELEM_COLOR[rp.element] || 'var(--text-muted)' }}>{ELEM_ICON[rp.element]} {el(rp.element)}</span>
                        {' · '}{gname(rp.lord)}
                      </div>
                    </div>
                  </div>
                  <div className={styles.rashiAdvice} style={{ color: rp.vastuColor }}>{rp.advice}</div>
                </div>
              )
            })}
          </div>
        ) : (
          /* Desktop: 6-column table */
          <div className={cls('tableWrap', 'tableWrapSpaced')}>
            <table className={cls('table', 'tableSmall')}>
              <thead>
                <tr className={styles.theadRowSoft}>
                  {(['sign', 'rashi', 'element', 'lord', 'character', 'activation'] as const).map(h => (
                    <th key={h} className={cls('th', 'thSmall')}>{t(`bhavas.signCols.${h}`)}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {Object.entries(tables.rashis).map(([num, rp], i) => {
                  const isLagna = parseInt(num) === (chart.lagnas?.ascRashi ?? 1)
                  return (
                    <tr key={num} className={styles.tr} style={{ background: isLagna ? `${rp.vastuColor}0a` : i % 2 === 0 ? 'transparent' : 'rgba(255,255,255,0.01)' }}>
                      <td className={styles.tdSmall}>
                        <div className={styles.inlineGroup}>
                          <span className={styles.rashiSymTable}>{rp.symbol}</span>
                          {isLagna && <span className={styles.youTagTable}>{t('bhavas.you')}</span>}
                        </div>
                      </td>
                      <td className={cls('tdSmall', 'tdRashiName', isLagna && 'bold')} style={{ color: rp.vastuColor }}>{rname(parseInt(num))}</td>
                      <td className={styles.tdSmall}>
                        <span className={styles.elemPill} style={{ background: ELEM_COLOR[rp.element] ? `${ELEM_COLOR[rp.element]}22` : 'var(--surface-3)', color: ELEM_COLOR[rp.element] || 'var(--text-muted)' }}>
                          {ELEM_ICON[rp.element] || ''} {el(rp.element)}
                        </span>
                      </td>
                      <td className={cls('tdSmall', 'tdLord')}>{gname(rp.lord)}</td>
                      <td className={cls('tdSmall', 'tdQuality')}>{rp.quality}</td>
                      <td className={cls('tdSmall', 'tdAdvice')} style={{ color: rp.vastuColor }}>{rp.advice}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
        {/* Compact Rashi chips — always visible */}
        <div className={styles.rashiChips}>
          {Object.entries(tables.rashis).map(([num, rp]) => {
            const isLagna = parseInt(num) === (chart.lagnas?.ascRashi ?? 1)
            return (
              <div key={num} className={styles.rashiChip} style={{ background: isLagna ? `${rp.vastuColor}22` : 'var(--surface-2)', borderColor: `${rp.vastuColor}${isLagna ? '70' : '30'}` }}>
                <span className={styles.chipSym}>{rp.symbol}</span>
                <span className={cls('chipName', isLagna && 'bold')} style={isLagna ? { color: rp.vastuColor } : undefined}>{rname(parseInt(num)).split(' ')[0]}</span>
                {isLagna && <span className={styles.chipL}>L</span>}
              </div>
            )
          })}
        </div>
      </div>

      {/* Astro Vastu Core Principle */}
      <div className={styles.core}>
        <h4 className={styles.coreTitle}>{t('bhavas.coreTitle')}</h4>
        <p className={styles.coreText}>
          {t('bhavas.coreBody')}
        </p>
        <p className={styles.coreByline}>
          {t('bhavas.coreByline')}
        </p>
      </div>
    </div>
  )
}
