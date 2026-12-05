'use client'

import { Link } from '@/i18n/navigation'
import dynamic from 'next/dynamic'
import { PanelLoader } from '@/components/ui/primitives/PanelLoader'
import { Compass } from 'lucide-react'
import { useSession } from 'next-auth/react'
import { useLocale, useTranslations } from 'next-intl'
import { useChart } from '@/components/providers/ChartProvider'
import { GRAHA_HI, RASHI_HI } from '@/i18n/jyotish'
import { GRAHA_NAMES, RASHI_NAMES, type GrahaId, type Rashi, type UserPlan } from '@/types/astrology'
import { cn } from '@/lib/ui/cn'
import css from './VastuPage.module.css'

const AstroVastuPanel = dynamic(
  () => import('@/features/vastu/AstroVastuPanel').then(m => m.AstroVastuPanel),
  { ssr: false, loading: () => <PanelLoader /> }
)

export default function VastuPage() {
  const t = useTranslations('vastu')
  const hi = useLocale() === 'hi'
  const gname = (id: string) => {
    const g = id as GrahaId
    return hi ? (GRAHA_HI[g] ?? GRAHA_NAMES[g] ?? id) : (GRAHA_NAMES[g] ?? id)
  }
  const rname = (n: number) => {
    const r = n as Rashi
    return hi ? (RASHI_HI[r] ?? String(n)) : (RASHI_NAMES[r] ?? String(n))
  }
  const { chart } = useChart()
  const { data: session } = useSession()
  const userPlan = (session?.user?.plan ?? 'free')

  if (!chart) {
    return (
      <div className={css.empty}>
        <div className={css.emptyInner}>
          {/* Decorative compass glyph */}
          <div className={css.glyph}>
            <Compass size={36} strokeWidth={1.5} color="var(--text-gold)" aria-hidden />
          </div>

          <div className={css.badge}>
            {t('page.badge')}
          </div>

          <h2 className={css.emptyTitle}>
            {t('page.emptyTitle')}
          </h2>

          <p className={css.emptyBody}>
            {t('page.emptyBody')}
          </p>

          <div className={css.cta}>
            <Link href="/?new=true" className={cn('btn btn-primary', css.enter)}>
              {t('page.enterBirth')}
            </Link>
            <p className={css.requires}>
              {t('page.requires')}
            </p>
          </div>

          {/* Feature highlights */}
          <div className={css.features}>
            {([
              { id: 'compass', icon: '' },
              { id: 'deities', icon: '' },
              { id: 'rooms', icon: '' },
              { id: 'remedy', icon: '' },
            ] as const).map(f => (
              <div key={f.id} className={css.feature}>
                {f.icon && <div className={css.featureIcon}>{f.icon}</div>}
                <div className={css.featureTitle}>{t(`page.features.${f.id}.title`)}</div>
                <div className={css.featureDesc}>{t(`page.features.${f.id}.desc`)}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    )
  }

  // derive key chart stats for the header strip
  const lagnaRashi   = chart.lagnas.ascRashi as number
  const lagnaName    = rname(lagnaRashi)
  const atmakaraka   = chart.karakas?.AK ?? ''
  const moonGraha    = chart.grahas.find((g: { id: string }) => g.id === 'Mo')
  const moonRashi    = moonGraha ? rname(moonGraha.rashi as number) : '—'

  return (
    <div className={cn('fade-up', css.root)}>

      {/* ── Lagna Kundali Card ─────────────────────────────────── */}
      <div className={css.chartCard}>
        {/* Header bar */}
        <div className={css.header}>
          <div className={css.who}>
            <div className={css.avatar}></div>
            <div>
              <h2 className={css.name}>
                {chart.meta.name || t('page.fallbackName')}
              </h2>
              <p className={css.birth}>
                {chart.meta.birthDate} · {chart.meta.birthTime} · {chart.meta.birthPlace}
              </p>
            </div>
          </div>

          {/* Key stat chips */}
          <div className={css.chips}>
            {[
              { label: t('page.lagna'), value: lagnaName },
              { label: t('page.moon'), value: moonRashi },
              { label: t('page.ak'), value: gname(atmakaraka) || atmakaraka },
            ].filter(s => s.value && s.value !== '—').map(s => (
              <div key={s.label} className={css.chip}>
                <span className={css.chipLabel}>{s.label}</span>
                <span className={css.chipValue}>{s.value}</span>
              </div>
            ))}

          </div>
        </div>

        {/* Mini planet strip — the full chart is the panel's Lagna Chart tab */}
        <div className={css.planets}>
          {chart.grahas
            .filter((g: { id: string }) => !['Ur','Ne','Pl'].includes(g.id))
            .map((g: { id: string; rashi: number; isRetro?: boolean }) => (
              <div key={g.id} className={css.planet}>
                <span className={css.planetId}>
                  {g.id}{g.isRetro ? 'ᴿ' : ''}
                </span>
                <span className={css.planetSign}>{rname(g.rashi)}</span>
              </div>
            ))}
        </div>
      </div>

      <AstroVastuPanel chart={chart} userPlan={userPlan} />

      {userPlan !== 'free' && (
        <footer className={css.footer}>
          <h3 className={css.footerTitle}>
            {t('page.footerTitle')}
          </h3>
          <p className={css.footerBody}>
            {t('page.footerBody')}
          </p>
        </footer>
      )}
    </div>
  )
}
