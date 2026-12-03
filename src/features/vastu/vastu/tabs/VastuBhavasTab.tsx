'use client'
// Astro Vastu → bhavas tab. Extracted from AstroVastuPanel.tsx.
import { useMemo } from 'react'
import type { ChartOutput, GrahaId } from '@/types/astrology'
import { ELEM_COLOR, ELEM_ICON } from '@/features/vastu/vastu/tables'
import { houseBearing, zoneForBearing } from '@/lib/engine/astroVastu'
import { useVastuText } from '@/features/vastu/vastu/useVastuText'
import { SectionTitle, type VastuZoneRow } from '@/features/vastu/vastu/VastuPanelUi'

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
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>

      {/* ── Banner ── */}
      <div style={{ background: 'linear-gradient(135deg, rgba(201,168,76,0.12) 0%, rgba(139,92,246,0.08) 100%)', border: '1px solid rgba(201,168,76,0.3)', borderRadius: 'var(--r-lg)', padding: isSmall ? '0.85rem 1rem' : isMobile ? '1rem 1.25rem' : '1.25rem 1.75rem', display: 'flex', alignItems: 'flex-start', gap: '0.75rem' }}>
        <div style={{ fontSize: isSmall ? '1.5rem' : '2rem', flexShrink: 0, marginTop: '0.1rem' }}></div>
        <div>
          <h3 style={{ margin: '0 0 0.2rem', color: 'var(--text-gold)', fontSize: isSmall ? '0.9rem' : '1rem', fontWeight: 600, lineHeight: 1.35 }}>{t('bhavas.bannerTitle')}</h3>
          <p style={{ margin: 0, fontSize: isSmall ? '0.73rem' : '0.8rem', color: 'var(--text-muted)', lineHeight: 1.55 }}>
            {t('bhavas.bannerBody')}
          </p>
        </div>
      </div>

      {/* ── VISUAL: Bhava Chakra Wheel + Planet Compass ── */}
      <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', gap: '1.25rem' }}>

        {/* Bhava Chakra SVG Wheel */}
        <div className="card" style={{ padding: isSmall ? '1rem' : '1.5rem', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          <div style={{ fontWeight: 600, color: 'var(--text-gold)', fontSize: isSmall ? '0.82rem' : '0.88rem', marginBottom: '0.2rem', textAlign: 'center' }}>{t('bhavas.wheelTitle')}</div>
          <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)', marginBottom: '0.75rem', textAlign: 'center' }}>{t('bhavas.wheelSub')}</div>
          {/* SVG fills container width */}
          <svg width="100%" viewBox="0 0 280 280" style={{ maxWidth: 300, display: 'block' }}>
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
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.3rem', justifyContent: 'center', marginTop: '0.6rem' }}>
            {tables.bhavas.map(bh => (
              <span key={bh.h} style={{ fontSize: '0.6rem', background: `${bh.color}18`, color: bh.color, border: `1px solid ${bh.color}40`, borderRadius: '10px', padding: '1px 6px', whiteSpace: 'nowrap' }}>{t('bhavas.chip', { house: bh.h, dir: dirName(bh.dir) })}</span>
            ))}
          </div>
        </div>

        {/* Planet-Direction Compass Grid */}
        <div className="card" style={{ padding: isSmall ? '1rem' : '1.5rem' }}>
          <div style={{ fontWeight: 600, color: 'var(--text-gold)', fontSize: isSmall ? '0.82rem' : '0.88rem', marginBottom: '0.2rem' }}>{t('bhavas.compassTitle')}</div>
          <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)', marginBottom: '0.75rem' }}>{t('bhavas.compassSub')}</div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: isSmall ? '0.3rem' : '0.4rem' }}>
            {tables.compassCells.map(cell => (
              <div key={cell.dir} style={{ background: cell.dir === 'C' ? 'rgba(201,168,76,0.12)' : `${cell.color}12`, border: `1px solid ${cell.color}35`, borderRadius: '8px', padding: isSmall ? '0.4rem 0.2rem' : '0.55rem 0.35rem', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.12rem' }}>
                <span style={{ fontSize: isSmall ? '1rem' : '1.1rem' }}>{cell.sym}</span>
                <div style={{ fontSize: isSmall ? '0.62rem' : '0.65rem', fontWeight: 600, color: cell.color }}>{cell.dir === 'C' ? cell.dir : dirName(cell.dir)}</div>
                <div style={{ fontSize: isSmall ? '0.6rem' : '0.64rem', fontWeight: 600, color: 'var(--text-primary)' }}>{cell.label}</div>
                <div style={{ fontSize: isSmall ? '0.52rem' : '0.56rem', color: 'var(--text-muted)', lineHeight: 1.25 }}>{cell.theme}</div>
                {cell.h && <div style={{ fontSize: '0.52rem', background: `${cell.color}22`, color: cell.color, borderRadius: '3px', padding: '1px 4px', fontWeight: 600 }}>H{cell.h}</div>}
              </div>
            ))}
          </div>
          <div style={{ marginTop: '0.6rem', padding: '0.5rem 0.6rem', background: 'rgba(139,92,246,0.08)', borderRadius: 'var(--r-sm)', fontSize: isSmall ? '0.62rem' : '0.66rem', color: '#a78bfa', lineHeight: 1.5 }}>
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
        return (
          <div className="card" style={{ padding: isMobile ? '1.25rem' : '1.75rem' }}>
            <SectionTitle icon="♋" title={t('bhavas.lagnaTitle')} subtitle={t('bhavas.lagnaSub')} />
            {/* On mobile: symbol+name row on top, lord+tip side by side below */}
            {isMobile ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {/* Top: rashi identity bar */}
                <div style={{ background: `${pp?.color ?? '#DAA520'}12`, border: `2px solid ${pp?.color ?? '#DAA520'}40`, borderRadius: 'var(--r-md)', padding: '0.85rem 1rem', display: 'flex', alignItems: 'center', gap: '1rem' }}>
                  <span style={{ fontSize: '2.2rem', flexShrink: 0 }}>{rp.symbol}</span>
                  <div>
                    <div style={{ fontWeight: 600, color: pp?.color ?? 'var(--text-gold)', fontSize: '1rem' }}>{t('bhavas.lagnaName', { rashi: rname(lagnaRashi) })}</div>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{t('bhavas.signLine', { element: el(rp.element), quality: rp.quality })}</div>
                  </div>
                </div>
                {/* Bottom: lord + tip side by side */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                  <div style={{ background: 'var(--surface-2)', borderRadius: 'var(--r-md)', padding: '0.85rem' }}>
                    <div style={{ fontSize: '0.62rem', color: 'var(--text-muted)', marginBottom: '0.25rem', textTransform: 'none' }}>{t('bhavas.lagnaLord')}</div>
                    <div style={{ fontSize: '1rem', fontWeight: 600, color: pp?.color, marginBottom: '0.3rem' }}>{gname(lagnaLordId)}</div>
                    <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>{t('bhavas.zone')} <strong style={{ color: 'var(--text-primary)' }}>{pp?.vastuDir}</strong></div>
                    <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>{t('bhavas.element')} <strong style={{ color: 'var(--text-primary)' }}>{pp?.element}</strong></div>
                  </div>
                  <div style={{ background: 'rgba(201,168,76,0.07)', border: '1px solid rgba(201,168,76,0.2)', borderRadius: 'var(--r-md)', padding: '0.85rem' }}>
                    <div style={{ fontSize: '0.62rem', color: 'var(--text-gold)', marginBottom: '0.3rem', textTransform: 'none' }}>{t('bhavas.activation')}</div>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-gold)', lineHeight: 1.5 }}>{rp.advice}</div>
                  </div>
                </div>
              </div>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '1rem' }}>
                <div style={{ background: `${pp?.color ?? '#DAA520'}12`, border: `2px solid ${pp?.color ?? '#DAA520'}44`, borderRadius: 'var(--r-md)', padding: '1.1rem', textAlign: 'center' }}>
                  <div style={{ fontSize: '2.5rem', marginBottom: '0.4rem' }}>{rp.symbol}</div>
                  <div style={{ fontWeight: 600, color: pp?.color ?? 'var(--text-gold)', fontSize: '0.95rem' }}>{rname(lagnaRashi)}</div>
                  <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', margin: '0.2rem 0 0.6rem' }}>{t('bhavas.signOnly', { element: el(rp.element) })}</div>
                  <div style={{ fontSize: '0.73rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>{rp.quality}</div>
                </div>
                <div style={{ background: 'var(--surface-2)', borderRadius: 'var(--r-md)', padding: '1.1rem' }}>
                  <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)', marginBottom: '0.3rem', textTransform: 'none', letterSpacing: 0 }}>{t('bhavas.lagnaLord')}</div>
                  <div style={{ fontSize: '1.2rem', fontWeight: 600, color: pp?.color, marginBottom: '0.4rem' }}>{gname(lagnaLordId)}</div>
                  <div style={{ fontSize: '0.73rem', color: 'var(--text-muted)', marginBottom: '0.3rem' }}>{t('bhavas.vastuZone')} <strong style={{ color: 'var(--text-primary)' }}>{pp?.vastuDir}</strong></div>
                  <div style={{ fontSize: '0.73rem', color: 'var(--text-muted)', marginBottom: '0.6rem' }}>{t('bhavas.element')} <strong style={{ color: 'var(--text-primary)' }}>{pp?.element}</strong></div>
                  {pp && <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>{pp.core}</div>}
                </div>
                <div style={{ background: 'rgba(201,168,76,0.07)', border: '1px solid rgba(201,168,76,0.2)', borderRadius: 'var(--r-md)', padding: '1.1rem' }}>
                  <div style={{ fontSize: '0.68rem', color: 'var(--text-gold)', marginBottom: '0.4rem', textTransform: 'none', letterSpacing: 0 }}>{t('bhavas.vastuActivation')}</div>
                  <div style={{ fontSize: '0.77rem', color: 'var(--text-gold)', lineHeight: 1.6, marginBottom: '0.6rem' }}>{rp.advice}</div>
                  {pp && <div style={{ fontSize: '0.72rem', color: '#a78bfa', lineHeight: 1.5, background: 'rgba(139,92,246,0.08)', padding: '0.5rem', borderRadius: 'var(--r-sm)' }}>{pp.spatial}</div>}
                </div>
              </div>
            )}
          </div>
        )
      })()}

      {/* ── VISUAL: 12-Bhava Reference — cards on mobile, table on desktop ── */}
      <div className="card" style={{ padding: isMobile ? '1rem' : '1.75rem' }}>
        <SectionTitle icon="" title={t('bhavas.refTitle')} subtitle={t('bhavas.refSub')} />
        {isMobile ? (
          /* Mobile: compact card grid 2-column */
          <div style={{ display: 'grid', gridTemplateColumns: isSmall ? '1fr' : 'repeat(2, 1fr)', gap: '0.6rem' }}>
            {bhavaData.map(bh => {
              const qColor = bh.qualityEntry?.quality === 'excellent' ? 'var(--teal)' : bh.qualityEntry?.quality === 'strong' ? '#3b82f6' : bh.qualityEntry?.quality === 'good' ? 'var(--gold)' : bh.qualityEntry?.quality === 'weak' ? 'var(--rose)' : '#ef4444'
              return (
                <div key={bh.h} style={{ background: bh.occupants.length > 0 ? `${bh.color}08` : 'var(--surface-2)', borderRadius: 'var(--r-md)', padding: '0.75rem', borderLeft: `3px solid ${bh.color}` }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.35rem' }}>
                    <div style={{ width: 24, height: 24, borderRadius: '50%', background: `${bh.color}25`, border: `1.5px solid ${bh.color}60`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 600, fontSize: '0.7rem', color: bh.color, flexShrink: 0 }}>{bh.h}</div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontWeight: 600, fontSize: '0.78rem', color: bh.color, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{bh.icon} {bh.name}</div>
                      <div style={{ fontSize: '0.6rem', color: 'var(--text-muted)' }}>{t('bhavas.lordLine', { rashi: rname(bh.houseRashi) })} <strong style={{ color: tables.planets[bh.lordId]?.color ?? 'var(--text-secondary)' }}>{gname(bh.lordId)}</strong> (H{bh.lordHouse})</div>
                    </div>
                    <span style={{ background: `${bh.color}20`, color: bh.color, borderRadius: '4px', padding: '1px 6px', fontWeight: 600, fontSize: '0.65rem', flexShrink: 0 }}>{dirName(bh.dir)}</span>
                  </div>
                  {/* Planet occupants */}
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.25rem', marginBottom: '0.3rem', minHeight: '1.3rem' }}>
                    {bh.occupants.length > 0
                      ? bh.occupants.map((g: { id: string; dignity?: string; isRetro?: boolean }) => (
                          <span key={g.id} style={{ fontSize: '0.6rem', fontWeight: 600, background: `${tables.planets[g.id]?.color ?? '#888'}22`, color: tables.planets[g.id]?.color ?? 'var(--text-secondary)', border: `1px solid ${tables.planets[g.id]?.color ?? '#888'}44`, borderRadius: '4px', padding: '1px 5px' }}>
                            {g.id}{g.isRetro ? 'ᴿ' : ''}{g.dignity === 'exalted' ? '↑' : g.dignity === 'debilitated' ? '↓' : ''}
                          </span>
                        ))
                      : <span style={{ fontSize: '0.6rem', color: 'var(--text-muted)', fontStyle: 'normal' }}>{t('bhavas.empty')}</span>
                    }
                    {bh.qualityEntry && (
                      <span style={{ marginLeft: 'auto', fontSize: '0.58rem', color: qColor, fontWeight: 600, background: `${qColor}18`, borderRadius: '4px', padding: '1px 5px' }}>
                        {t(`lordQuality.${bh.qualityEntry.quality}`)}
                      </span>
                    )}
                  </div>
                  <div style={{ fontSize: '0.65rem', color: bh.color, lineHeight: 1.4 }}>{bh.dynamicTip}</div>
                </div>
              )
            })}
          </div>
        ) : (
          /* Desktop: full table with chart data */
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.78rem' }}>
              <thead>
                <tr style={{ background: 'rgba(201,168,76,0.08)' }}>
                  {(['h', 'sanskrit', 'rashi', 'lord', 'planets', 'quality', 'zone', 'insight'] as const).map(h => (
                    <th key={h} style={{ padding: '0.6rem 0.75rem', textAlign: 'left', color: 'var(--text-muted)', fontWeight: 600, fontSize: '0.64rem', textTransform: 'none', letterSpacing: 0, whiteSpace: 'nowrap', borderBottom: '1px solid var(--border)' }}>{t(`bhavas.cols.${h}`)}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {bhavaData.map((bh, i) => {
                  const qColor = bh.qualityEntry?.quality === 'excellent' ? 'var(--teal)' : bh.qualityEntry?.quality === 'strong' ? '#3b82f6' : bh.qualityEntry?.quality === 'good' ? 'var(--gold)' : bh.qualityEntry?.quality === 'weak' ? 'var(--rose)' : '#ef4444'
                  return (
                    <tr key={bh.h} style={{ borderBottom: '1px solid var(--surface-3)', background: bh.occupants.length > 0 ? `${bh.color}06` : i % 2 === 0 ? 'transparent' : 'rgba(255,255,255,0.01)' }}>
                      <td style={{ padding: '0.5rem 0.75rem' }}>
                        <div style={{ width: 26, height: 26, borderRadius: '50%', background: `${bh.color}25`, border: `1.5px solid ${bh.color}60`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 600, fontSize: '0.72rem', color: bh.color }}>{bh.h}</div>
                      </td>
                      <td style={{ padding: '0.5rem 0.75rem', whiteSpace: 'nowrap' }}>
                        <div style={{ fontWeight: 600, color: bh.color, fontSize: '0.75rem' }}>{bh.icon} {bh.name}</div>
                        <div style={{ fontSize: '0.62rem', color: 'var(--text-muted)' }}>{bh.eng}</div>
                      </td>
                      <td style={{ padding: '0.5rem 0.75rem', color: 'var(--text-secondary)', fontSize: '0.74rem', whiteSpace: 'nowrap' }}>
                        {bh.rashiProfile?.symbol} {rname(bh.houseRashi)}
                      </td>
                      <td style={{ padding: '0.5rem 0.75rem', whiteSpace: 'nowrap' }}>
                        <span style={{ fontWeight: 600, color: tables.planets[bh.lordId]?.color ?? 'var(--text-primary)', fontSize: '0.74rem' }}>
                          {gname(bh.lordId)}
                        </span>
                        <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)', marginLeft: '0.3rem' }}>H{bh.lordHouse}</span>
                        {bh.lordGraha?.isRetro && <span style={{ fontSize: '0.58rem', color: 'var(--rose)', marginLeft: '0.2rem' }}>ᴿ</span>}
                      </td>
                      <td style={{ padding: '0.5rem 0.75rem' }}>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.2rem' }}>
                          {bh.occupants.length > 0
                            ? bh.occupants.map((g: { id: string; dignity?: string; isRetro?: boolean }) => (
                                <span key={g.id} style={{ fontSize: '0.65rem', fontWeight: 600, background: `${tables.planets[g.id]?.color ?? '#888'}22`, color: tables.planets[g.id]?.color ?? 'var(--text-secondary)', border: `1px solid ${tables.planets[g.id]?.color ?? '#888'}44`, borderRadius: '4px', padding: '1px 6px', whiteSpace: 'nowrap' }}>
                                  {g.id}{g.isRetro ? 'ᴿ' : ''}{g.dignity === 'exalted' ? '↑' : g.dignity === 'debilitated' ? '↓' : ''}
                                </span>
                              ))
                            : <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)', fontStyle: 'normal' }}>—</span>
                          }
                        </div>
                      </td>
                      <td style={{ padding: '0.5rem 0.75rem' }}>
                        {bh.qualityEntry && (
                          <span style={{ fontSize: '0.65rem', color: qColor, background: `${qColor}18`, borderRadius: '4px', padding: '2px 7px', fontWeight: 600, whiteSpace: 'nowrap' }}>
                            {t(`lordQuality.${bh.qualityEntry.quality}`)}
                          </span>
                        )}
                      </td>
                      <td style={{ padding: '0.5rem 0.75rem' }}>
                        <span style={{ background: `${bh.color}20`, color: bh.color, borderRadius: '5px', padding: '2px 8px', fontWeight: 600, fontSize: '0.7rem', whiteSpace: 'nowrap' }}>{dirName(bh.dir)}</span>
                      </td>
                      <td style={{ padding: '0.5rem 0.75rem', color: 'var(--text-secondary)', fontSize: '0.7rem', maxWidth: '240px' }}>
                        <div style={{ fontWeight: 600, marginBottom: '0.3rem', color: 'var(--text-primary)' }}>{bh.room}</div>
                        <div style={{ lineHeight: 1.4, color: bh.color }}>{bh.dynamicTip}</div>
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
      <div className="card" style={{ padding: isMobile ? '1.25rem' : '1.75rem' }}>
        <SectionTitle icon="" title={t('bhavas.grahaTitle')} subtitle={t('bhavas.grahaSub')} />
        <div style={{ display: 'grid', gridTemplateColumns: isMobile ? (isSmall ? '1fr' : 'repeat(2, 1fr)') : 'repeat(3, 1fr)', gap: '0.75rem' }}>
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
              <div key={gId} style={{ background: 'var(--surface-2)', borderRadius: 'var(--r-md)', overflow: 'hidden', border: `1px solid ${pp.color}35` }}>
                {/* Card Header */}
                <div style={{ background: `${pp.color}18`, padding: isMobile ? '0.6rem 0.75rem' : '0.75rem 1rem', borderBottom: `2px solid ${pp.color}50`, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <div style={{ width: isMobile ? 30 : 36, height: isMobile ? 30 : 36, borderRadius: '50%', background: `${pp.color}28`, border: `2px solid ${pp.color}`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: isMobile ? '0.65rem' : '0.75rem', fontWeight: 600, color: pp.color, flexShrink: 0 }}>{gId}</div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 600, fontSize: isMobile ? '0.8rem' : '0.88rem', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                      {grahaName}
                      {g.isRetro && <span style={{ fontSize: '0.55rem', background: 'rgba(224,123,142,0.2)', color: 'var(--rose)', borderRadius: '3px', padding: '0 4px', fontWeight: 600 }}>ᴿ</span>}
                    </div>
                    <div style={{ fontSize: '0.6rem', color: 'var(--text-muted)' }}>{pp.element}</div>
                  </div>
                  <div style={{ textAlign: 'right', flexShrink: 0 }}>
                    <div style={{ background: `${pp.color}22`, color: pp.color, borderRadius: '5px', padding: '1px 6px', fontWeight: 600, fontSize: '0.64rem' }}>{pp.vastuDir}</div>
                  </div>
                </div>

                {/* Chart Position Strip */}
                <div style={{ display: 'flex', gap: '0.3rem', padding: '0.45rem 0.75rem', background: 'var(--surface-3)', borderBottom: '1px solid var(--border-soft)', flexWrap: 'wrap', alignItems: 'center' }}>
                  <span style={{ fontSize: '0.62rem', color: 'var(--text-muted)' }}>{t('bhavas.yourChart')}</span>
                  <span style={{ fontSize: '0.65rem', fontWeight: 600, color: pp.color, background: `${pp.color}18`, borderRadius: '4px', padding: '1px 6px' }}>
                    {rashiName}
                  </span>
                  <span style={{ fontSize: '0.62rem', color: 'var(--text-muted)' }}>{g.degree.toFixed(1)}°</span>
                  <span style={{ fontSize: '0.62rem', background: `${dignityColor}20`, color: dignityColor, borderRadius: '4px', padding: '1px 5px', fontWeight: 600 }}>{dignityLabel}</span>
                  <span style={{ fontSize: '0.62rem', color: 'var(--text-muted)', marginLeft: 'auto' }}>H{houseNum}</span>
                </div>

                {/* Strength bar */}
                <div style={{ padding: '0.3rem 0.75rem', background: 'var(--surface-3)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.55rem', color: 'var(--text-muted)', marginBottom: '0.2rem' }}>
                    <span>{t('bhavas.planetStrength')}</span>
                    <span style={{ color: dignityColor, fontWeight: 600 }}>{strengthScore}%</span>
                  </div>
                  <div style={{ height: 4, background: 'var(--surface-2)', borderRadius: 3, overflow: 'hidden' }}>
                    <div style={{ height: '100%', width: `${strengthScore}%`, background: `linear-gradient(90deg, ${dignityColor}, ${dignityColor}88)`, borderRadius: 3, transition: 'width 1s ease' }} />
                  </div>
                </div>

                {/* Card Body */}
                <div style={{ padding: isMobile ? '0.6rem 0.75rem' : '0.65rem 1rem' }}>
                  {!isSmall && <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)', marginBottom: '0.35rem' }}>{pp.health}</div>}
                  <div style={{ background: 'rgba(201,168,76,0.07)', borderRadius: 'var(--r-sm)', padding: '0.4rem 0.5rem', fontSize: '0.65rem', color: 'var(--text-gold)', lineHeight: 1.4, marginBottom: '0.35rem' }}>
                    {hi ? `${pp.spatial.split('।')[0]}।` : `${pp.spatial.split('.')[0]}.`}
                  </div>
                  <div style={{ background: `${pp.color}10`, borderRadius: 'var(--r-sm)', padding: '0.35rem 0.5rem', fontSize: '0.64rem', color: pp.color, lineHeight: 1.35 }}>
                    {pp.remedy.split(',')[0]}
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* ── VISUAL: House Lord Quality Chart + Life Area Cards ── */}
      <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', gap: '1.5rem' }}>

        {/* House Lord Quality Chart — real chart data */}
        <div className="card" style={{ padding: isMobile ? '1.25rem' : '1.75rem' }}>
          <SectionTitle icon="" title={t('bhavas.lordChartTitle')} subtitle={t('bhavas.lordChartSub')} />
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
            {bhavaData.map(bh => {
              const q = bh.qualityEntry
              const qPct = q?.quality === 'excellent' ? 100 : q?.quality === 'strong' ? 80 : q?.quality === 'good' ? 65 : q?.quality === 'weak' ? 35 : 15
              const qColor = q?.quality === 'excellent' ? 'var(--teal)' : q?.quality === 'strong' ? '#3b82f6' : q?.quality === 'good' ? 'var(--gold)' : q?.quality === 'weak' ? 'var(--rose)' : '#ef4444'
              const qDot = q?.quality === 'excellent' || q?.quality === 'strong' ? 'var(--teal)' : q?.quality === 'good' ? 'var(--gold)' : q?.quality === 'weak' ? 'var(--amber)' : 'var(--rose)'
              const lordPP = tables.planets[bh.lordId]
              return (
                <div key={bh.h} style={{ padding: '0.5rem 0.65rem', background: 'var(--surface-2)', borderRadius: '8px', borderLeft: `3px solid ${qColor}` }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.25rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                      <span aria-hidden style={{ width: 8, height: 8, borderRadius: '50%', background: qDot, flexShrink: 0 }} />
                      <span style={{ fontSize: '0.75rem', fontWeight: 600, color: bh.color }}>{bh.icon} H{bh.h} {bh.name}</span>
                    </div>
                    <div style={{ display: 'flex', gap: '0.3rem', alignItems: 'center' }}>
                      <span style={{ fontSize: '0.65rem', color: lordPP?.color ?? 'var(--text-secondary)', fontWeight: 600 }}>
                        {gname(bh.lordId)}
                      </span>
                      <span style={{ fontSize: '0.6rem', color: 'var(--text-muted)' }}>→ H{bh.lordHouse}</span>
                      <span style={{ fontSize: '0.6rem', background: `${qColor}22`, color: qColor, borderRadius: '4px', padding: '1px 5px', fontWeight: 600 }}>{q ? t(`lordQuality.${q.quality}`) : '—'}</span>
                    </div>
                  </div>
                  <div style={{ height: 5, background: 'var(--surface-3)', borderRadius: 4, overflow: 'hidden' }}>
                    <div style={{ height: '100%', width: `${qPct}%`, background: `linear-gradient(90deg, ${qColor}, ${qColor}77)`, borderRadius: 4, transition: 'width 1s ease' }} />
                  </div>
                </div>
              )
            })}
          </div>
          <div style={{ background: 'rgba(201,168,76,0.07)', borderRadius: 'var(--r-sm)', padding: '0.6rem 0.75rem', fontSize: '0.7rem', color: 'var(--text-gold)', lineHeight: 1.5, marginTop: '0.75rem' }}>
            {t('bhavas.lordNote')}
          </div>
        </div>

        {/* Life Area Visual Cards */}
        <div className="card" style={{ padding: isMobile ? '1.25rem' : '1.75rem' }}>
          <SectionTitle icon="" title={t('bhavas.lifeTitle')} subtitle={t('bhavas.lifeSub')} />
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
            {tables.lifeAreas.map(row => {
              const house = Number(row.h)
              const z = zoneForBearing(houseBearing(house), analysis)
              const lord = bhavaData[house - 1]?.lordId ?? row.planet
              const zc = z.score > 70 ? 'var(--teal)' : z.score < 40 ? 'var(--rose)' : 'var(--gold)'
              return (
              <div key={row.area} style={{ display: 'flex', alignItems: 'center', gap: isSmall ? '0.35rem' : '0.5rem', padding: isSmall ? '0.3rem 0.4rem' : '0.35rem 0.5rem', borderRadius: '6px', background: 'var(--surface-2)' }}>
                {row.icon && <span style={{ fontSize: isSmall ? '0.85rem' : '0.95rem', flexShrink: 0 }}>{row.icon}</span>}
                <div style={{ width: isSmall ? 68 : 80, flexShrink: 0 }}>
                  <div style={{ fontSize: isSmall ? '0.68rem' : '0.73rem', fontWeight: 600, color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{row.area}</div>
                  <div style={{ fontSize: '0.58rem', color: 'var(--text-muted)' }}>H{row.h}</div>
                </div>
                <div style={{ flex: 1, height: 5, background: 'var(--surface-3)', borderRadius: 3, minWidth: 0 }}>
                  <div title={`${z.score}%`} style={{ height: '100%', width: `${z.score}%`, background: zc, borderRadius: 3 }} />
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', flexShrink: 0 }}>
                  <span style={{ background: `${row.color}22`, color: row.color, borderRadius: '4px', padding: '1px 5px', fontSize: isSmall ? '0.6rem' : '0.65rem', fontWeight: 600 }}>{dirName(z.id)}</span>
                  {!isMobile && <span style={{ fontSize: '0.6rem', color: 'var(--text-muted)' }}>{row.room}</span>}
                </div>
                <div style={{ width: 20, height: 20, borderRadius: '50%', background: `${row.color}22`, border: `1.5px solid ${row.color}55`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.52rem', fontWeight: 600, color: row.color, flexShrink: 0 }} title={gname(lord)}>{lord}</div>
              </div>
              )
            })}
          </div>
        </div>
      </div>

      {/* Astro-Vastu Personalised Action Plan */}
      <div className="card" style={{ padding: isMobile ? '1.25rem' : '2rem' }}>
        <SectionTitle icon="" title={t('bhavas.planTitle')} subtitle={t('bhavas.planSub')} />
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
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
              <div key={act.priority} style={{ display: 'flex', gap: isSmall ? '0.6rem' : '1rem', alignItems: 'flex-start', background: 'var(--surface-2)', borderRadius: 'var(--r-md)', padding: isSmall ? '0.75rem' : '1rem', borderLeft: `3px solid ${act.color}` }}>
                <div style={{ width: isSmall ? 26 : 32, height: isSmall ? 26 : 32, borderRadius: '50%', background: `${act.color}22`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: isSmall ? '0.85rem' : '1rem', flexShrink: 0 }}>{act.icon}</div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 600, fontSize: isSmall ? '0.82rem' : '0.88rem', color: 'var(--text-primary)', marginBottom: '0.25rem', lineHeight: 1.4 }}>
                    <span style={{ background: `${act.color}22`, color: act.color, borderRadius: '4px', padding: '1px 5px', fontSize: '0.64rem', fontWeight: 600, marginRight: '0.4rem' }}>P{act.priority}</span>
                    {act.action}
                  </div>
                  <div style={{ fontSize: isSmall ? '0.72rem' : '0.76rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>{act.detail}</div>
                </div>
              </div>
            ))
          })()}
        </div>
      </div>

      {/* ── VISUAL: 12 Rashi Quick Reference — cards on mobile, table on desktop ── */}
      <div className="card" style={{ padding: isMobile ? '1rem' : '1.75rem' }}>
        <SectionTitle icon="♊" title={t('bhavas.rashiTitle')} subtitle={t('bhavas.rashiSub')} />
        {isMobile ? (
          /* Mobile: 2-col card grid */
          <div style={{ display: 'grid', gridTemplateColumns: isSmall ? '1fr' : 'repeat(2, 1fr)', gap: '0.6rem', marginBottom: '0.75rem' }}>
            {Object.entries(tables.rashis).map(([num, rp]) => {
              const isLagna = parseInt(num) === (chart.lagnas?.ascRashi ?? 1)
              return (
                <div key={num} style={{ background: isLagna ? `${rp.vastuColor}10` : 'var(--surface-2)', border: `1.5px solid ${rp.vastuColor}${isLagna ? '60' : '25'}`, borderRadius: 'var(--r-md)', padding: '0.7rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.35rem' }}>
                    <span style={{ fontSize: '1.4rem', lineHeight: 1 }}>{rp.symbol}</span>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontWeight: isLagna ? 700 : 600, fontSize: '0.78rem', color: rp.vastuColor, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {rname(parseInt(num))}
                        {isLagna && <span style={{ marginLeft: '0.3rem', fontSize: '0.52rem', background: 'var(--gold)', color: '#000', borderRadius: '3px', padding: '0 4px', fontWeight: 600, verticalAlign: 'middle' }}>{t('bhavas.you')}</span>}
                      </div>
                      <div style={{ fontSize: '0.6rem', color: 'var(--text-muted)' }}>
                        <span style={{ background: ELEM_COLOR[rp.element] ? `${ELEM_COLOR[rp.element]}22` : 'var(--surface-3)', color: ELEM_COLOR[rp.element] || 'var(--text-muted)', borderRadius: '3px', padding: '0 4px' }}>{ELEM_ICON[rp.element]} {el(rp.element)}</span>
                        {' · '}{gname(rp.lord)}
                      </div>
                    </div>
                  </div>
                  <div style={{ fontSize: '0.65rem', color: rp.vastuColor, lineHeight: 1.4 }}>{rp.advice}</div>
                </div>
              )
            })}
          </div>
        ) : (
          /* Desktop: 6-column table */
          <div style={{ overflowX: 'auto', marginBottom: '1rem' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.76rem' }}>
              <thead>
                <tr style={{ background: 'rgba(201,168,76,0.07)' }}>
                  {(['sign', 'rashi', 'element', 'lord', 'character', 'activation'] as const).map(h => (
                    <th key={h} style={{ padding: '0.5rem 0.65rem', textAlign: 'left', color: 'var(--text-muted)', fontWeight: 600, fontSize: '0.63rem', textTransform: 'none', letterSpacing: 0, whiteSpace: 'nowrap', borderBottom: '1px solid var(--border)' }}>{t(`bhavas.signCols.${h}`)}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {Object.entries(tables.rashis).map(([num, rp], i) => {
                  const isLagna = parseInt(num) === (chart.lagnas?.ascRashi ?? 1)
                  return (
                    <tr key={num} style={{ borderBottom: '1px solid var(--surface-3)', background: isLagna ? `${rp.vastuColor}0a` : i % 2 === 0 ? 'transparent' : 'rgba(255,255,255,0.01)' }}>
                      <td style={{ padding: '0.45rem 0.65rem' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                          <span style={{ fontSize: '1.1rem' }}>{rp.symbol}</span>
                          {isLagna && <span style={{ fontSize: '0.55rem', background: 'var(--gold)', color: '#000', borderRadius: '3px', padding: '1px 4px', fontWeight: 600 }}>{t('bhavas.you')}</span>}
                        </div>
                      </td>
                      <td style={{ padding: '0.45rem 0.65rem', fontWeight: isLagna ? 700 : 600, color: rp.vastuColor, whiteSpace: 'nowrap', fontSize: '0.74rem' }}>{rname(parseInt(num))}</td>
                      <td style={{ padding: '0.45rem 0.65rem' }}>
                        <span style={{ background: ELEM_COLOR[rp.element] ? `${ELEM_COLOR[rp.element]}22` : 'var(--surface-3)', color: ELEM_COLOR[rp.element] || 'var(--text-muted)', borderRadius: '4px', padding: '1px 6px', fontSize: '0.65rem', fontWeight: 600, whiteSpace: 'nowrap' }}>
                          {ELEM_ICON[rp.element] || ''} {el(rp.element)}
                        </span>
                      </td>
                      <td style={{ padding: '0.45rem 0.65rem', color: 'var(--text-secondary)', fontSize: '0.73rem' }}>{gname(rp.lord)}</td>
                      <td style={{ padding: '0.45rem 0.65rem', color: 'var(--text-muted)', fontSize: '0.71rem', maxWidth: 160 }}>{rp.quality}</td>
                      <td style={{ padding: '0.45rem 0.65rem', color: rp.vastuColor, fontSize: '0.7rem', maxWidth: 200 }}>{rp.advice}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
        {/* Compact Rashi chips — always visible */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem', marginTop: isMobile ? '0.5rem' : 0 }}>
          {Object.entries(tables.rashis).map(([num, rp]) => {
            const isLagna = parseInt(num) === (chart.lagnas?.ascRashi ?? 1)
            return (
              <div key={num} style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', background: isLagna ? `${rp.vastuColor}22` : 'var(--surface-2)', border: `1px solid ${rp.vastuColor}${isLagna ? '70' : '30'}`, borderRadius: '20px', padding: '2px 8px 2px 5px' }}>
                <span style={{ fontSize: '0.85rem' }}>{rp.symbol}</span>
                <span style={{ fontSize: '0.6rem', fontWeight: isLagna ? 700 : 500, color: isLagna ? rp.vastuColor : 'var(--text-muted)' }}>{rname(parseInt(num)).split(' ')[0]}</span>
                {isLagna && <span style={{ fontSize: '0.5rem', background: 'var(--gold)', color: '#000', borderRadius: '3px', padding: '0 3px', fontWeight: 600 }}>L</span>}
              </div>
            )
          })}
        </div>
      </div>

      {/* Astro Vastu Core Principle */}
      <div style={{ background: 'linear-gradient(135deg, rgba(139,92,246,0.1), rgba(201,168,76,0.08))', border: '1px solid rgba(139,92,246,0.2)', borderRadius: 'var(--r-lg)', padding: isMobile ? '1.25rem' : '1.75rem' }}>
        <h4 style={{ margin: '0 0 0.75rem', color: 'var(--text-gold)', fontSize: '0.95rem' }}>{t('bhavas.coreTitle')}</h4>
        <p style={{ margin: '0 0 0.75rem', fontSize: '0.84rem', color: 'var(--text-secondary)', lineHeight: 1.7 }}>
          {t('bhavas.coreBody')}
        </p>
        <p style={{ margin: 0, fontSize: '0.76rem', color: 'var(--text-muted)', fontStyle: 'normal' }}>
          {t('bhavas.coreByline')}
        </p>
      </div>
    </div>
  )
}
