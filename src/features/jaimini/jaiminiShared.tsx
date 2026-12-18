'use client'
// Jaimini panel building blocks, props and constants.
import React from 'react'
import { useTranslations } from 'next-intl'
import { ChartOutput, GrahaId, Rashi, RASHI_SHORT, GRAHA_NAMES, KarakaData } from '@/types/astrology'
import { GRAHA_HI, RASHI_HI } from '@/i18n/jyotish'
import { useLang } from '@/i18n/useLang'
import { calcCharaKarakas } from '@/lib/engine/karakas'
import { Gem, Mountain, Clock, Scale, Brain, User, Coins, Swords, Home, Palette, Shield, Heart, Hourglass, Sparkles, Building2, TrendingUp, HeartHandshake, Star, Compass, Users, Landmark, Orbit } from 'lucide-react'
import dynamic from 'next/dynamic'
import { PanelLoader } from '@/components/ui/primitives/PanelLoader'
import type { LucideIcon } from 'lucide-react'
import { cn } from '@/lib/ui/cn'
import styles from './JaiminiPanel.module.css'

export const JaiminiMarriageSection = dynamic(
  () => import('@/features/jaimini/JaiminiMarriageSection').then(m => m.JaiminiMarriageSection),
  { ssr: false, loading: () => <PanelLoader /> },
)

export interface JaiminiPanelProps {
  chart: ChartOutput
  userPlan?: 'free' | 'gold' | 'platinum'
}

export const ARUDHA_LABELS: Record<string, { label: string; desc: string; Icon: LucideIcon }> = {
  AL:  { label: 'Arudha Lagna',   desc: 'Worldly persona & status', Icon: User },
  A2:  { label: 'Dhana Pada',      desc: 'Wealth & family sustainability', Icon: Coins },
  A3:  { label: 'Bhratru Pada',    desc: 'Talents & courage', Icon: Swords },
  A4:  { label: 'Matru Pada',      desc: 'Comforts & inner self', Icon: Home },
  A5:  { label: 'Mantra Pada',     desc: 'Fame & creative power', Icon: Palette },
  A6:  { label: 'Shatru Pada',     desc: 'Service & competition', Icon: Shield },
  A7:  { label: 'Dara Pada',       desc: 'Partnerships & business', Icon: Heart },
  A8:  { label: 'Mrityu Pada',     desc: 'Crisis & longevity', Icon: Hourglass },
  A9:  { label: 'Bhagya Pada',     desc: 'Fortune & spiritual path', Icon: Sparkles },
  A10: { label: 'Rajya Pada',      desc: 'Professional impact', Icon: Building2 },
  A11: { label: 'Labha Pada',      desc: 'Gains & social network', Icon: TrendingUp },
  A12: { label: 'Upapada Lagna',   desc: 'Marriage & devotion', Icon: HeartHandshake },
}

export type JaiminiTabId =
  | 'essence'
  | 'karakamsha'
  | 'arudhas'
  | 'argala'
  | 'yogas'
  | 'family'
  | 'marriage'
  | 'lagnas'
  | 'houses'
  | 'dashas'
  | 'transits'
  | 'board'
  | 'intelligence'
  | 'info'

export const JAIMINI_TABS: { id: JaiminiTabId; label: string; short: string; Icon: LucideIcon }[] = [
  { id: 'essence', label: 'Soul Architecture', short: 'Soul', Icon: Gem },
  { id: 'dashas', label: 'Chara Dasha', short: 'Dasha', Icon: Clock },
  { id: 'karakamsha', label: 'Karakamsha', short: 'Swamsha', Icon: Star },
  { id: 'arudhas', label: 'Arudha Landscape', short: 'Arudhas', Icon: Mountain },
  { id: 'argala', label: 'Argala', short: 'Argala', Icon: Compass },
  { id: 'yogas', label: 'Yogas', short: 'Yogas', Icon: Sparkles },
  { id: 'family', label: 'Family', short: 'Family', Icon: Users },
  { id: 'marriage', label: 'Marriage & Relationship', short: 'Marriage', Icon: HeartHandshake },
  { id: 'lagnas', label: 'Special Lagnas', short: 'Lagnas', Icon: Landmark },
  { id: 'houses', label: 'Houses', short: 'Houses', Icon: Home },
  { id: 'transits', label: 'Transits', short: 'Transit', Icon: Orbit },
  { id: 'board', label: 'All Dashas', short: 'All', Icon: TrendingUp },
  { id: 'intelligence', label: 'Intelligence', short: 'Intel', Icon: Brain },
  { id: 'info', label: 'Info Reference', short: 'Info', Icon: Scale },
]

export const KARAKA_ROLES: { key: keyof KarakaData; short: string }[] = [
  { key: 'AK',  short: 'AK' },
  { key: 'AmK', short: 'AmK' },
  { key: 'BK',  short: 'BK' },
  { key: 'MK',  short: 'MK' },
  { key: 'PK',  short: 'PK' },
  { key: 'GK',  short: 'GK' },
  { key: 'DK',  short: 'DK' },
]

export function JaiminiFactStrip({ chart }: { chart: ChartOutput }) {
  const t = useTranslations('jaimini.fact')
  const { lang } = useLang()
  const { meta, arudhas, vargas, lagnas, grahas } = chart
  const karakas = calcCharaKarakas(
    grahas.map((g) => ({ id: g.id, lonSidereal: g.lonSidereal, degree: g.degree })),
    7,
  )
  const akId = karakas.AK
  const akNavamsha = vargas.D9?.find((g) => g.id === akId)
  const mark = (id: GrahaId) => `${id}${grahas.find((g) => g.id === id)?.isRetro ? 'R' : ''}`
  const rashiShort = (r: Rashi) => (lang === 'hi' ? RASHI_HI[r] : RASHI_SHORT[r])
  const items: { label: string; value: string }[] = [
    { label: t('name'), value: meta.name },
    { label: t('dob'), value: meta.birthDate },
    { label: 'AK', value: `${lang === 'hi' ? GRAHA_HI[akId] : GRAHA_NAMES[akId]}${grahas.find((g) => g.id === akId)?.isRetro ? 'R' : ''}` },
    { label: t('swansha'), value: akNavamsha ? rashiShort(akNavamsha.rashi) : '—' },
    { label: t('lagna'), value: rashiShort(lagnas.ascRashi) },
    ...KARAKA_ROLES.slice(1).map((role) => ({ label: role.short, value: mark(karakas[role.key]) })),
    { label: 'AL', value: rashiShort(arudhas.AL) },
    { label: 'UL', value: rashiShort(arudhas.A12) },
  ]

  return (
    <div
      className="fade-up kundali-snapshot-strip jaimini-snapshot-strip"
      style={{
        marginTop: 0,
        marginBottom: 0,
        padding: '0.35rem 0.5rem',
        borderRadius: 'var(--r-sm)',
        border: '1px solid var(--border-soft)',
        display: 'flex',
        alignItems: 'center',
        gap: '0.5rem',
        overflowX: 'auto',
      }}
    >
      {items.map((item, idx) => (
        <React.Fragment key={item.label}>
          <span style={{ whiteSpace: 'nowrap', fontSize: 'var(--text-2xs)', color: 'var(--text-secondary)' }}>
            <span style={{ fontSize: 'var(--text-3xs)', color: 'var(--text-muted)', textTransform: 'none', letterSpacing: 0, fontWeight: 600 }}>
              {item.label}
            </span>
            <span style={{ marginLeft: 4, fontWeight: 600, color: 'var(--text-primary)' }}>{item.value}</span>
          </span>
          {idx < items.length - 1 && <span style={{ color: 'var(--border-bright)' }}>|</span>}
        </React.Fragment>
      ))}
    </div>
  )
}

export function segClass(active: boolean) {
  return cn(styles.segBtn, active && styles.segBtnActive)
}

export function SectionCard({
  title,
  children,
  scrollY,
  className,
}: {
  title: string
  children: React.ReactNode
  scrollY?: boolean
  className?: string
}) {
  return (
    <div className={cn(styles.sectionCard, className)}>
      <div className={styles.sectionHeader}>{title}</div>
      <div className={scrollY ? styles.sectionBodyScroll : styles.sectionBody}>
        {children}
      </div>
    </div>
  )
}

export function ArudhaToggle({
  label, value, onChange, disabled,
}: { label: string; value: boolean; onChange: (v: boolean) => void; disabled?: boolean }) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={() => onChange(!value)}
      className={segClass(value)}
    >
      {label}
    </button>
  )
}
