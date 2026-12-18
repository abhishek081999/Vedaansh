'use client'
// SBC dashboard building blocks and constants (pulse meter, score bar,
// muhurta card, verdict badge, score ring).
import { useTranslations } from 'next-intl'
import dynamic from 'next/dynamic'
import { PanelLoader } from '@/components/ui/primitives/PanelLoader'
import { TrendingUp, TrendingDown, MoveHorizontal } from 'lucide-react'
import { type SBCAnalysis, type MuhurtaEvent } from '@/lib/engine/sarvatobhadra'
import { type UseCaseVerdict } from '@/lib/engine/sbcUseCases'

export const SarvatobhadraChakra = dynamic(() => import('@/features/sbc/SarvatobhadraChakra').then(m => m.SarvatobhadraChakra), { ssr: false, loading: () => <PanelLoader minHeight={420} /> })

export const SBCStockPanel = dynamic(() => import('@/features/sbc/SBCStockPanel').then(m => m.SBCStockPanel), { ssr: false, loading: () => <PanelLoader /> })

export const SBCAdvancedPanel = dynamic(() => import('@/features/sbc/SBCAdvancedPanel').then(m => m.SBCAdvancedPanel), { ssr: false, loading: () => <PanelLoader /> })

export function todayIST(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date())
}

export function fmtDate(d: string, hi = false): string {
  const parts = new Intl.DateTimeFormat(hi ? 'hi-IN' : 'en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'Asia/Kolkata',
  }).formatToParts(new Date(d + 'T12:00:00'))

  const map = Object.fromEntries(parts.map((p) => [p.type, p.value]))
  return `${map.weekday}, ${map.day} ${map.month} ${map.year}`
}

export const PLANET_NAME: Record<string, string> = {
  Su:'Sun', Mo:'Moon', Ma:'Mars', Me:'Mercury', Ju:'Jupiter',
  Ve:'Venus', Sa:'Saturn', Ra:'Rahu', Ke:'Ketu',
}

export function PulseMeter({ pulse }: { pulse: SBCAnalysis['financialPulse'] }) {
  const t = useTranslations('sbc.ui')
  const color =
    pulse.score > 8  ? 'var(--teal)' :
    pulse.score < -8 ? 'var(--rose)' : 'var(--gold)'
  const pct      = Math.abs(pulse.score)
  const barWidth = `${(pct / 50) * 100}%`
  const barLeft  = pulse.score >= 0 ? '50%' : `${50 - (pct / 50) * 50}%`

  return (
    <div style={{ padding: '0.5rem 0' }}>
      <div style={{ position: 'relative', height: 12, background: 'var(--surface-3)', borderRadius: 6, overflow: 'hidden', marginBottom: '0.75rem', boxShadow: 'inset 0 1px 4px rgba(0,0,0,0.2)' }}>
        <div style={{ 
          position: 'absolute', top: 0, bottom: 0, left: barLeft, width: barWidth, 
          background: `linear-gradient(to right, ${color}cc, ${color})`, 
          transition: 'left 0.8s cubic-bezier(0.16, 1, 0.3, 1), width 0.8s cubic-bezier(0.16, 1, 0.3, 1)', 
          borderRadius: pulse.score >= 0 ? '0 6px 6px 0' : '6px 0 0 6px' 
        }} />
        <div style={{ position: 'absolute', left: '50%', top: 0, bottom: 0, width: 1, background: 'rgba(255,255,255,0.2)', zIndex: 5 }} />
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 'var(--text-3xs)', color: 'var(--text-muted)', marginBottom: '0.75rem', fontWeight: 600 }}>
        <span>{t('bearish')}</span>
        <span style={{ fontWeight: 600, color, fontSize: 'var(--text-base)', fontFamily: 'var(--font-mono)' }}>{pulse.score > 0 ? '+' : ''}{pulse.score}</span>
        <span>{t('bullish')}</span>
      </div>
      <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', padding: '0.3rem 0.8rem', borderRadius: 20, background: `${color}12`, border: `1px solid ${color}33`, marginBottom: '1rem', boxShadow: 'var(--shadow-card)' }}>
        {pulse.trend === 'expansion' ? <TrendingUp size={16} strokeWidth={1.5} color={color} aria-hidden /> : pulse.trend === 'contraction' ? <TrendingDown size={16} strokeWidth={1.5} color={color} aria-hidden /> : <MoveHorizontal size={16} strokeWidth={1.5} color={color} aria-hidden />}
        <span style={{ fontSize: 'var(--text-xs)', fontWeight: 600, color, textTransform: 'none', letterSpacing: 0 }}>{t.has(`trend.${pulse.trend}`) ? t(`trend.${pulse.trend}`) : pulse.trend}</span>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
        {pulse.bullish.map((f, i) => (
          <div key={i} style={{ fontSize: 'var(--text-2xs)', color: 'var(--teal)', display: 'flex', gap: '0.5rem', lineHeight: 1.4, padding: '4px 8px', background: 'rgba(78,205,196,0.04)', borderRadius: 6, border: '1px solid rgba(78,205,196,0.1)' }}>
            <span style={{ fontWeight: 600 }}>↑</span><span>{f}</span>
          </div>
        ))}
        {pulse.bearish.map((f, i) => (
          <div key={i} style={{ fontSize: 'var(--text-2xs)', color: 'var(--rose)', display: 'flex', gap: '0.5rem', lineHeight: 1.4, padding: '4px 8px', background: 'rgba(224,123,142,0.04)', borderRadius: 6, border: '1px solid rgba(224,123,142,0.1)' }}>
            <span style={{ fontWeight: 600 }}>↓</span><span>{f}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

export function ScoreBar({ score, max = 100 }: { score: number; max?: number }) {
  const pct   = Math.min(100, Math.abs(score) / max * 100)
  const color = score > 20 ? 'var(--teal)' : score < -20 ? 'var(--rose)' : 'var(--gold)'
  return (
    <div style={{ height: 6, borderRadius: 6, background: 'var(--surface-3)', overflow: 'hidden', border: '1px solid var(--border-soft)' }}>
      <div style={{ height: '100%', width: `${pct}%`, background: `linear-gradient(to right, ${color}99, ${color})`, borderRadius: 6, transition: 'width 1s cubic-bezier(0.16, 1, 0.3, 1)' }} />
    </div>
  )
}

export function MuhurtaCard({ event }: { event: MuhurtaEvent }) {
  const t = useTranslations('sbc.ui')
  const verdictColor = {
    excellent: 'var(--teal)', good: '#8ee07b', neutral: 'var(--gold)', avoid: 'var(--rose)',
  }[event.verdict ?? 'neutral']

  return (
    <div style={{ padding: '1rem', background: 'var(--surface-1)', borderRadius: 'var(--r-lg)', border: `1px solid ${verdictColor}33`, boxShadow: 'var(--shadow-card)', transition: 'transform 0.2s ease' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.6rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
          <div style={{ width: 28, height: 28, borderRadius: '50%', background: `${verdictColor}12`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 'var(--text-base)' }}>
            {event.icon}
          </div>
          <span style={{ fontSize: 'var(--text-ui)', fontWeight: 600, color: 'var(--text-primary)' }}>{event.label}</span>
        </div>
        <span style={{ fontSize: 'var(--text-3xs)', fontWeight: 600, color: verdictColor, textTransform: 'none', letterSpacing: 0, padding: '3px 9px', background: `${verdictColor}15`, borderRadius: 20, border: `1px solid ${verdictColor}33` }}>
          {t(`verdict.${event.verdict ?? 'neutral'}`)}
        </span>
      </div>
      {event.note && (
        <div style={{ fontSize: 'var(--text-2xs)', color: 'var(--text-muted)', lineHeight: 1.5, display: 'flex', gap: '0.4rem', marginTop: '0.4rem', fontStyle: 'normal' }}>
          <span style={{ color: verdictColor }}>•</span>
          <span>{event.note}</span>
        </div>
      )}
    </div>
  )
}

export type RightTab = 'pulse' | 'life' | 'muhurta' | 'remedies' | 'activations' | 'body'

export type MobileView = 'grid' | RightTab | 'advisor' | 'market'

export function isRightTabView(view: MobileView): view is RightTab {
  return view !== 'grid' && view !== 'advisor' && view !== 'market'
}

export const VERDICT_META: Record<UseCaseVerdict, { label: string; color: string; bg: string }> = {
  excellent: { label: 'Excellent', color: '#4db66a', bg: 'rgba(77,182,106,0.12)' },
  good:      { label: 'Good',      color: '#a3c65a', bg: 'rgba(163,198,90,0.12)' },
  neutral:   { label: 'Neutral',   color: '#c9a84c', bg: 'rgba(201,168,76,0.12)' },
  caution:   { label: 'Caution',   color: '#FF8C00', bg: 'rgba(255,140,0,0.12)'  },
  avoid:     { label: 'Avoid',     color: '#e84040', bg: 'rgba(232,64,64,0.12)'  },
}

export function VerdictBadge({ verdict }: { verdict: UseCaseVerdict }) {
  const t = useTranslations('sbc.ui')
  const m = VERDICT_META[verdict]
  return (
    <span style={{
      fontSize: 'var(--text-3xs)', fontWeight: 600, letterSpacing: 0,
      padding: '2px 8px', borderRadius: 20,
      color: m.color, background: m.bg,
      border: `1px solid ${m.color}40`,
      textTransform: 'none',
    }}>{t(`verdict.${verdict}`)}</span>
  )
}

export function ScoreRing({ score }: { score: number }) {
  const color =
    score >= 80 ? '#4db66a' :
    score >= 58 ? '#a3c65a' :
    score >= 38 ? '#c9a84c' :
    score >= 20 ? '#FF8C00' : '#e84040'
  const circ = 2 * Math.PI * 16
  const dash = (score / 100) * circ

  return (
    <svg width={40} height={40} style={{ flexShrink: 0 }}>
      <circle cx={20} cy={20} r={16} fill="none" stroke="var(--surface-3)" strokeWidth={3.5} />
      <circle
        cx={20} cy={20} r={16} fill="none"
        stroke={color} strokeWidth={3.5}
        strokeDasharray={`${dash} ${circ - dash}`}
        strokeLinecap="round"
        transform="rotate(-90 20 20)"
        style={{ transition: 'stroke-dasharray 0.6s ease' }}
      />
      <text x={20} y={24} textAnchor="middle" fontSize={9} fontWeight="600" fill={color}>{score}</text>
    </svg>
  )
}
