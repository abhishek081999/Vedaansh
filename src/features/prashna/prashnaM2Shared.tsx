'use client'
// Prashna M2 building blocks and constants.
import dynamic from 'next/dynamic'
import { PanelLoader } from '@/components/ui/primitives/PanelLoader'
import { Check, X } from 'lucide-react'
import { formatInTimeZone } from 'date-fns-tz'
import { RASHI_NAMES, type PrashnaCategory } from '@/lib/engine/krishneeyam'
import { type SatpanchasikaQuestion, type SatpanchasikaVerdict } from '@/lib/engine/satpanchasikaEngine'

export const panelLoading = () => <PanelLoader />

export const ChakraSelector = dynamic(
  () => import('@/features/chakra/ChakraSelector').then(m => m.ChakraSelector),
  { ssr: false, loading: panelLoading },
)

export type KPMode = 'vedic' | 'kp' | 'krishneeyam' | 'satpanchasika'

export type HouseReference = 'udaya' | 'arudha'

export type AroodhaMode = 'auto_lagna' | 'auto_al' | 'manual'

export const PAID_PRASHNA_MODES = new Set<KPMode>(['krishneeyam', 'vedic', 'kp'])

export const CATEGORY_ICONS: Record<PrashnaCategory, string> = {
  yes_no: '', when: '', what: '', who: '', lost_article: '',
  health: '', travel: '', pregnancy: '', marriage: '',
  house_query: '', spirit: '', intercourse: '', food: '',
  lawsuit: '', exam: '', general: '',
}

export const SAT_QUESTION_KEYWORDS: Array<[SatpanchasikaQuestion, RegExp]> = [
  ['marriage', /\b(marry|marriage|wedding|spouse|betroth|alliance)\b/i],
  ['child_pregnancy', /\b(boy|girl|son|daughter|child|baby|pregnan\w*|conceive|expecting)\b/i],
  ['lost_item', /\b(lost|missing item|misplaced|stolen|thief|theft|find my|where is my)\b/i],
  ['patient', /\b(ill|illness|sick|disease|recover|cure|patient|surgery|operation)\b/i],
  ['money', /\b(money|wealth|loan|debt|finance|income|profit|investment|gain)\b/i],
  ['position', /\b(job|promotion|salary|post|position|appointment)\b/i],
  ['settlement', /\b(reconcil\w*|settle\w*|peace|patch up|make up|compromise)\b/i],
  ['contest', /\b(win|victory|defeat|lawsuit|court|litigation|competition|election|bid|tender|negotiation)\b/i],
  ['opponent', /\b(enemy|rival|opponent|attack|competitor)\b/i],
  ['go_abroad', /\b(abroad|foreign|overseas|emigrat\w*|visa|migrate)\b/i],
  ['traveller_safe', /\b(safe|safety|is .* okay|is .* alright)\b/i],
  ['traveller_return', /\b(return|come back|back home|coming back|traveller|traveler)\b/i],
  ['rain', /\b(rain|monsoon|drought)\b/i],
]

export function suggestSatQuestion(question: string): SatpanchasikaQuestion | null {
  const q = question.trim()
  if (q.length < 3) return null
  for (const [type, re] of SAT_QUESTION_KEYWORDS) {
    if (re.test(q)) return type
  }
  return null
}

export const SAT_HOUSES = ['Self', 'Wealth', 'Siblings, courage', 'Home, mother', 'Children, intellect', 'Rivals, illness', 'Partner', 'Danger, longevity', 'Fortune, dharma', 'Work, status', 'Gains', 'Loss, foreign lands']

export const SAT_HISTORY_VERDICT: Record<SatpanchasikaVerdict, string> = {
  favourable: 'YES', with_difficulty: 'HARD', leans_unfavourable: 'LEANS NO', unfavourable: 'NO',
  no_change: 'STILL', indication_only: 'NOTES', insufficient: 'UNCLEAR',
}

export const RASHI_OPTIONS = Array.from({ length: 12 }, (_, i) => ({ value: i + 1, label: `${i + 1}. ${RASHI_NAMES[i + 1]}` }))

export function formatCaptureDateTime(date: Date, tz: string) {
  return {
    birthDate: formatInTimeZone(date, tz, 'yyyy-MM-dd'),
    birthTime: formatInTimeZone(date, tz, 'HH:mm:ss'),
  }
}

export const BODY_PARTS = [
  { value: '', label: '— Not specified —' },
  { value: 'chest', label: 'Chest ✓' }, { value: 'hair', label: 'Hair ✓' },
  { value: 'nail', label: 'Nails ✓' }, { value: 'teeth', label: 'Teeth ✓' },
  { value: 'armpit', label: 'Armpit ✓' }, { value: 'breast', label: 'Breast ✓' },
  { value: 'hand', label: 'Hand / Palm ✓' }, { value: 'navel', label: 'Navel ✓' },
  { value: 'thigh', label: 'Thigh ✓' }, { value: 'head', label: 'Head ✓' },
  { value: 'foot', label: 'Foot ✓' }, { value: 'back_neck', label: 'Back of neck ~' },
  { value: 'eyebrow', label: 'Eyebrow ~' }, { value: 'nose', label: 'Nose ~' },
  { value: 'finger', label: 'Finger ~' }, { value: 'ankle', label: 'Ankle ~' },
  { value: 'face', label: 'Face ✗' }, { value: 'knee', label: 'Knee ✗' },
  { value: 'belly', label: 'Belly ✗' }, { value: 'forehead', label: 'Forehead ✗' },
]

export const Chip = ({ label, value, color = 'var(--text-gold)', bg = 'var(--surface-2)' }: { label: string; value: string; color?: string; bg?: string }) => (
  <div style={{ background: bg, borderRadius: 6, padding: '0.35rem 0.65rem', border: '1px solid var(--border-soft)', minWidth: 0 }}>
    <div style={{ fontSize: 'var(--text-3xs)', color: 'var(--text-muted)', textTransform: 'none', letterSpacing: 0, marginBottom: 2 }}>{label}</div>
    <div style={{ fontSize: 'var(--text-sm)', fontWeight: 600, color, lineHeight: 1.2, wordBreak: 'break-word' }}>{value}</div>
  </div>
)

export const SectionCard = ({ title, icon, accent = 'var(--gold)', children }: { title: string; icon: string; accent?: string; children: React.ReactNode }) => (
  <div style={{ background: 'var(--surface-1)', borderRadius: 10, border: `1px solid var(--border-soft)`, overflow: 'hidden' }}>
    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.55rem 0.9rem', borderBottom: '1px solid var(--border-soft)', background: 'var(--surface-2)' }}>
      {icon && <span style={{ fontSize: 'var(--text-base)' }}>{icon}</span>}
      <span style={{ fontSize: 'var(--text-xs)', fontWeight: 600, textTransform: 'none', letterSpacing: 0, color: accent }}>{title}</span>
    </div>
    <div style={{ padding: '0.75rem' }}>{children}</div>
  </div>
)

export const BulletList = ({ items }: { items: string[] }) => (
  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
    {items.map((item, i) => (
      <div key={i} style={{ display: 'flex', gap: '0.4rem', fontSize: 'var(--text-xs)', lineHeight: 1.5 }}>
        <span style={{ color: 'var(--gold)', flexShrink: 0, marginTop: 2 }}>◆</span>
        <span style={{ color: 'var(--text-secondary)' }}>{item}</span>
      </div>
    ))}
  </div>
)

export const IndicatorRow = ({ label, value, ok }: { label: string; value: string; ok: boolean | null }) => (
  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.4rem 0', borderBottom: '1px solid var(--border-soft)', gap: '0.5rem' }}>
    <span style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', flexShrink: 0 }}>{label}</span>
    <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
      {ok !== null && <span style={{ display: 'inline-flex' }}>{ok ? <Check size={14} strokeWidth={1.5} color="var(--teal)" aria-hidden /> : <X size={14} strokeWidth={1.5} color="var(--rose)" aria-hidden />}</span>}
      <span style={{ fontSize: 'var(--text-xs)', fontWeight: 600, color: ok === true ? 'var(--teal)' : ok === false ? 'var(--rose)' : 'var(--gold)', textAlign: 'right' }}>{value}</span>
    </div>
  </div>
)

export const NAK_NAMES = ['Ash','Bha','Kri','Roh','Mri','Ard','Pun','Pus','Ash','Mag','PP','UP','Has','Chi','Swa','Vis','Anu','Jye','Mul','PAs','UAs','Sra','Dha','Sha','PBh','UBh','Rev']

export const NakshatraDial = ({ moonNakIdx, moonDeg }: { moonNakIdx: number; moonDeg: number }) => {
  const size = 160, cx = 80, cy = 80, r = 68, ir = 44
  const total = 27
  const sliceAngle = (2 * Math.PI) / total
  const moonAngle = -Math.PI / 2 + (moonNakIdx + (moonDeg % (360/27)) / (360/27)) / total * 2 * Math.PI
  return (
    <svg width={size} height={size} style={{ display: 'block', margin: '0 auto' }}>
      {Array.from({ length: total }, (_, i) => {
        const a0 = -Math.PI / 2 + i * sliceAngle
        const a1 = a0 + sliceAngle
        const active = i === moonNakIdx
        const x0 = cx + r * Math.cos(a0), y0 = cy + r * Math.sin(a0)
        const x1 = cx + r * Math.cos(a1), y1 = cy + r * Math.sin(a1)
        const xi0 = cx + ir * Math.cos(a0), yi0 = cy + ir * Math.sin(a0)
        const xi1 = cx + ir * Math.cos(a1), yi1 = cy + ir * Math.sin(a1)
        const d = `M${xi0},${yi0} L${x0},${y0} A${r},${r} 0 0,1 ${x1},${y1} L${xi1},${yi1} A${ir},${ir} 0 0,0 ${xi0},${yi0} Z`
        const mid = (a0 + a1) / 2
        const tx = cx + (r + ir) / 2 * Math.cos(mid), ty = cy + (r + ir) / 2 * Math.sin(mid)
        return (
          <g key={i}>
            <path d={d} fill={active ? 'var(--gold)' : i % 9 === 0 ? 'var(--surface-3)' : 'var(--surface-2)'} stroke="var(--border)" strokeWidth={0.5} />
            <text x={tx} y={ty} textAnchor="middle" dominantBaseline="middle" fontSize={active ? 5.5 : 4.5} fontWeight={active ? 700 : 400} fill={active ? 'var(--bg-page)' : 'var(--text-muted)'}>{NAK_NAMES[i]}</text>
          </g>
        )
      })}
      <circle cx={cx + (ir - 4) * Math.cos(moonAngle)} cy={cy + (ir - 4) * Math.sin(moonAngle)} r={5} fill="var(--gold)" />
      <text x={cx} y={cy - 6} textAnchor="middle" fontSize={8} fontWeight="600" fill="var(--text-gold)"></text>
      <text x={cx} y={cy + 7} textAnchor="middle" fontSize={6.5} fill="var(--text-muted)">{NAK_NAMES[moonNakIdx]}</text>
    </svg>
  )
}

export interface HistoryEntry {
  id: string
  question: string
  category: PrashnaCategory
  verdict: string
  confidence: number
  headline: string
  location: string
  ts: number
  /** Which system read it; absent on older entries. */
  system?: string
  /** What actually happened, marked later by the user. */
  outcome?: 'hit' | 'miss'
}
