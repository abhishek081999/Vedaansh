'use client'
// SBC advanced panel: section title, ok badge and the direction compass.

import { useTranslations } from 'next-intl'
import { PLANET_COLOR } from '@/lib/engine/sarvatobhadra'
import type { GrahaId } from '@/types/astrology'
import { useLang } from '@/i18n/useLang'
import { tables } from './sbcAdvancedData'
import { analyzeDirection } from './sbcAdvancedAnalysis'

// ── Sub-components ─────────────────────────────────────────────

export function SectionTitle({ icon, title, sub }: { icon:string; title:string; sub:string }) {
  return (
    <div style={{ marginBottom: '1.25rem' }}>
      <div style={{ display:'flex', alignItems:'center', gap:'0.6rem' }}>
        {icon && <span style={{ fontSize:'var(--text-xl)' }}>{icon}</span>}
        <h3 style={{ margin:0, fontSize:'var(--text-base)', fontWeight: 600, color:'var(--text-primary)' }}>{title}</h3>
      </div>
      <p style={{ margin:'2px 0 0 1.85rem', fontSize:'var(--text-xs)', color:'var(--text-muted)' }}>{sub}</p>
    </div>
  )
}

export function OkBadge({ ok }: { ok: boolean }) {
  const t = useTranslations('sbc.advanced.ui')
  return (
    <span style={{
      fontSize:'var(--text-3xs)', fontWeight: 600, padding:'2px 8px', borderRadius:20,
      background: ok ? 'rgba(77,182,106,0.15)' : 'rgba(232,64,64,0.15)',
      color: ok ? '#4db66a' : '#e84040',
      border: `1px solid ${ok ? '#4db66a' : '#e84040'}40`,
      textTransform: 'none', letterSpacing: 0,
    }}>{ok ? t('clear') : t('afflictedBadge')}</span>
  )
}

// ── Compass SVG ───────────────────────────────────────────────

export function DirectionCompass({
  dirMap,
  natalDirMap,
  isMobile,
}: {
  dirMap: Record<string, { planets: string[] }>
  natalDirMap: Record<string, { planets: string[] }>
  isMobile: boolean
}) {
  const t = useTranslations('sbc.advanced.ui')
  const { lang } = useLang()
  const hi = lang === 'hi'
  const { DIRECTIONS, PLANET_NAME } = tables(hi)
  const size = isMobile ? 260 : 320
  const cx = size/2, cy = size/2, r = size*0.38

  const dirs: { key: string; angle: number; label: string }[] = [
    { key:'N',  angle:-90,  label:'N'  },
    { key:'NE', angle:-45,  label:'NE' },
    { key:'E',  angle:0,    label:'E'  },
    { key:'SE', angle:45,   label:'SE' },
    { key:'S',  angle:90,   label:'S'  },
    { key:'SW', angle:135,  label:'SW' },
    { key:'W',  angle:180,  label:'W'  },
    { key:'NW', angle:-135, label:'NW' },
  ]

  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ maxWidth:'100%' }}>
      {/* Outer ring */}
      <circle cx={cx} cy={cy} r={r+8} fill="none" stroke="rgba(201,168,76,0.15)" strokeWidth={1} />
      <circle cx={cx} cy={cy} r={r*0.35} fill="rgba(201,168,76,0.08)" stroke="rgba(201,168,76,0.3)" strokeWidth={1} />

      {/* Direction segments */}
      {dirs.map(d => {
        const rad   = (d.angle * Math.PI) / 180
        const x     = cx + r * Math.cos(rad)
        const y     = cy + r * Math.sin(rad)
        const info  = DIRECTIONS[d.key]
        const dp    = dirMap[d.key]?.planets ?? []
        const natalDp = natalDirMap[d.key]?.planets ?? []
        const { score, verdict, color } = analyzeDirection(d.key, dp, hi)

        const labelX = cx + (r+20) * Math.cos(rad)
        const labelY = cy + (r+20) * Math.sin(rad)

        return (
          <g key={d.key}>
            {/* Spoke line */}
            <line x1={cx} y1={cy} x2={x} y2={y} stroke="rgba(201,168,76,0.1)" strokeWidth={1} />
            {/* Node circle */}
            <circle cx={x} cy={y} r={isMobile ? 18 : 22} fill={`${color}18`} stroke={color} strokeWidth={1.5} />
            {/* Direction label */}
            <text x={x} y={y-5} textAnchor="middle" dominantBaseline="middle" fontSize={isMobile?8:9} fontWeight="600" fill={color}>{d.label}</text>
            {/* Deity */}
            <text x={x} y={y+6} textAnchor="middle" dominantBaseline="middle" fontSize={isMobile?6:7} fill={color} opacity={0.8}>{hi ? info.deity.split(' (')[0] : info.deity.split(' ')[0]}</text>
            {/* Planet dots */}
            {dp.slice(0,3).map((p, i) => (
              <circle
                key={p}
                cx={x + (i - (dp.length-1)/2) * (isMobile?7:9)}
                cy={y + (isMobile?14:17)}
                r={isMobile?4:5}
                fill={PLANET_COLOR[p as GrahaId] ?? '#888'}
                stroke="rgba(0,0,0,0.3)"
                strokeWidth={0.8}
              >
                <title>{PLANET_NAME[p]}</title>
              </circle>
            ))}
            {natalDp.slice(0,2).map((p, i) => (
              <circle
                key={`${p}-natal`}
                cx={x + (i - (natalDp.length-1)/2) * (isMobile?8:10)}
                cy={y + (isMobile?24:28)}
                r={isMobile?3.5:4}
                fill="transparent"
                stroke={PLANET_COLOR[p as GrahaId] ?? '#888'}
                strokeWidth={1.3}
              >
                <title>{hi ? `जन्म का ${PLANET_NAME[p]}` : `Natal ${PLANET_NAME[p]}`}</title>
              </circle>
            ))}
            {/* Outer direction name */}
            <text x={labelX} y={labelY} textAnchor="middle" dominantBaseline="middle" fontSize={isMobile?6.5:7.5} fill="var(--text-muted)" opacity={0.7}>{hi ? info.name : info.name.split('')[0]}</text>
          </g>
        )
      })}

      {/* Center text */}
      <text x={cx} y={cy-8} textAnchor="middle" fontSize={isMobile?7.5:9} fontWeight="600" fill="var(--text-gold)">{t('brahma')}</text>
      <text x={cx} y={cy+4} textAnchor="middle" fontSize={isMobile?6:7} fill="var(--text-muted)">{t('sthana')}</text>
      <text x={cx} y={cy+15} textAnchor="middle" fontSize={isMobile?6:6.5} fill="var(--text-muted)">{t('center')}</text>

      {/* Cardinal markers */}
      {[{l:'N',x:cx,y:8},{l:'E',x:size-8,y:cy},{l:'S',x:cx,y:size-6},{l:'W',x:6,y:cy}].map(m=>(
        <text key={m.l} x={m.x} y={m.y} textAnchor="middle" dominantBaseline="middle" fontSize={9} fontWeight="600" fill="rgba(201,168,76,0.5)">{m.l}</text>
      ))}
    </svg>
  )
}
