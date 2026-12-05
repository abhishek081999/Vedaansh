'use client'
// ─────────────────────────────────────────────────────────────
//  src/app/chart/[slug]/PublicChartClient.tsx
//  Client-side interactive part of the public chart page.
//  Receives pre-calculated data from the server.
// ─────────────────────────────────────────────────────────────

import { Link } from '@/i18n/navigation'
import { useLang } from '@/i18n/useLang'
import { rashiName } from '@/i18n/jyotish'
import { useTranslations } from 'next-intl'
import { useState } from 'react'
import Image from 'next/image'
import dynamic from 'next/dynamic'
import { PanelLoader } from '@/components/ui/primitives/PanelLoader'
import { cn } from '@/lib/ui/cn'
import css from './PublicChartClient.module.css'

import { VargaSwitcher } from '@/features/chakra/VargaSwitcher'
import { GrahaTable }    from '@/features/planets/GrahaTable'
import { DashaTree }     from '@/features/dasha/DashaTree'
import { ShadbalaTable }    from '@/features/strength/ShadbalaTable'
import { VimsopakaBalaPanel } from '@/features/strength/VimsopakaBalaPanel'
import { InterpretationHub } from '@/features/interpretation/InterpretationHub'
import type { InterpretationReading } from '@/lib/readings/interpretation'
import { NatalPanchangPanel } from '@/features/panchang/NatalPanchangPanel'

// Reserve space with a spinner while a lazy panel's chunk loads (no blank flash).
const panelLoading = () => <PanelLoader />

const BhavaBalaTable = dynamic(() => import('@/features/strength/BhavaBalaTable').then(m => m.BhavaBalaTable), { ssr: false, loading: panelLoading })
const TattvaPredictionPanel = dynamic(
  () => import('@/features/dosha/TattvaPredictionPanel').then(m => m.TattvaPredictionPanel),
  { ssr: false, loading: panelLoading },
)

import type { ChartOutput, ChartSettings, Rashi } from '@/types/astrology'
import { RASHI_NAMES }      from '@/types/astrology'
import type { AppLocale } from '@/i18n/config'

// ── Types ─────────────────────────────────────────────────────

interface SavedChart {
  name:       string
  birthDate:  string
  birthTime:  string
  birthPlace: string
  latitude:   number
  longitude:  number
  timezone:   string
  settings:   ChartSettings
  slug:       string
  createdAt:  string
}

interface Branding {
  brandName: string | null
  brandLogo: string | null
}

type Tab = 'chart' | 'planets' | 'interpretation' | 'tattva' | 'arudhas' | 'dasha' | 'panchang' | 'shadbala' | 'bhava-bala' | 'vimsopaka'

const TABS: { id: Tab; labelKey: string; emoji: string }[] = [
  { id: 'chart',   labelKey: 'tabs.chart',    emoji: '◯' },
  { id: 'planets', labelKey: 'tabs.planets',  emoji: '✦' },
  { id: 'interpretation', labelKey: 'tabs.interpretation', emoji: '✧' },
  { id: 'tattva',  labelKey: 'tabs.tattva',   emoji: '◎' },
  { id: 'dasha',   labelKey: 'tabs.dasha',     emoji: '' },
  { id: 'shadbala',labelKey: 'tabs.shadbala',  emoji: '' },
  { id: 'bhava-bala', labelKey: 'tabs.bhavaBala', emoji: '⌗' },
  { id: 'vimsopaka',labelKey: 'tabs.vimsopaka',emoji: '⑳' },
  { id: 'panchang',labelKey: 'tabs.panchang', emoji: '' },
  { id: 'arudhas', labelKey: 'tabs.arudhas',  emoji: '☯' },
]

const ARUDHAS: { key: string; dataKey: string }[] = [
  { key: 'AL', dataKey: 'AL' },
  { key: 'A2', dataKey: 'A2' },
  { key: 'A3', dataKey: 'A3' },
  { key: 'A4', dataKey: 'A4' },
  { key: 'A5', dataKey: 'A5' },
  { key: 'A6', dataKey: 'A6' },
  { key: 'A7', dataKey: 'A7' },
  { key: 'A8', dataKey: 'A8' },
  { key: 'A9', dataKey: 'A9' },
  { key: 'A10', dataKey: 'A10' },
  { key: 'A11', dataKey: 'A11' },
  { key: 'UL', dataKey: 'A12' },
]

// ── Helpers ───────────────────────────────────────────────────

function fmtDate(str: string, weekdays: string[], months: string[]): string {
  const d = new Date(str + 'T12:00:00Z')
  return `${weekdays[d.getUTCDay()]}, ${d.getUTCDate()} ${months[d.getUTCMonth()]} ${d.getUTCFullYear()}`
}

function fmtTime(str: string, am: string, pm: string): string {
  const [h, m] = str.split(':').map(Number)
  const suffix = h >= 12 ? pm : am
  return `${h % 12 || 12}:${String(m).padStart(2,'0')} ${suffix}`
}

function signName(rashi: number, lang: AppLocale): string {
  const r = rashi as Rashi
  return rashiName(r, lang, RASHI_NAMES[r] ?? String(rashi))
}

// ── Arudha Panel ──────────────────────────────────────────────

function ArudhaPanel({
  arudhas,
  arudhasBphs,
  lang,
}: {
  arudhas: ChartOutput['arudhas']
  arudhasBphs?: ChartOutput['arudhasBphs']
  lang: AppLocale
}) {
  const t = useTranslations('chart.public')
  const [useBphsExceptions, setUseBphsExceptions] = useState(false)
  const display = useBphsExceptions && arudhasBphs ? arudhasBphs : arudhas
  return (
    <div className={css.arudhas}>
      <div className={css.arudhaBar}>
        <span className={css.arudhaMode}>
          {useBphsExceptions ? t('arudha.bphsOn') : t('arudha.bphsOff')}
        </span>
        <label className={css.arudhaToggle}>
          <input
            type="checkbox"
            checked={useBphsExceptions}
            onChange={(e) => setUseBphsExceptions(e.target.checked)}
          />
          {t('arudha.applyBphs')}
        </label>
      </div>
      <div className={css.arudhaGrid}>
      {ARUDHAS.map(({ key, dataKey }) => {
        const rashi = (display as unknown as Record<string, number>)[dataKey]
        if (!rashi) return null
        const label = t(`arudha.items.${key}.label`)
        const desc = t(`arudha.items.${key}.desc`)
        return (
          <div key={key} className={cn(css.arudha, key === 'AL' && css.arudhaLagna)}>
            <div>
              <div className={css.arudhaKey}>{key}</div>
              <div className={css.arudhaLabel}>{label}</div>
              <div className={css.arudhaDesc}>{desc}</div>
            </div>
            <div className={css.arudhaSign}>
              {signName(rashi, lang)}
            </div>
          </div>
        )
      })}
      </div>
    </div>
  )
}

// ── Main Page ─────────────────────────────────────────────────

export function PublicChartClient({ 
  chart, 
  saved, 
  branding,
  hubPreview,
}: { 
  chart: ChartOutput; 
  saved: SavedChart; 
  branding: Branding | null;
  /** Interpretation hub Free preview, built by the server page. */
  hubPreview: InterpretationReading
}) {
  const t = useTranslations('chart.public')
  const { lang } = useLang()
  const weekdays = t.raw('weekdays') as string[]
  const months = t.raw('months') as string[]
  const [tab,     setTab]     = useState<Tab>('chart')
  const [tabKey,  setTabKey]  = useState(0)

  function switchTab(next: Tab) { setTab(next); setTabKey(k => k + 1) }

  const ascRashi: Rashi = chart.lagnas.ascDegree
    ? ((Math.ceil(((chart.lagnas.ascDegree % 360) + 360) % 360 / 30) || 1) as Rashi)
    : 1

  return (
    <div className={css.page}>

      {/* ── Header ─────────────────────────────────────────── */}
      <header className={css.header}>
        <Link href="/" className={css.brand}>
          {branding?.brandLogo ? (
            <Image 
              src={branding.brandLogo} 
              alt={branding.brandName || t('brandAlt')} 
              className={css.brandLogo}
              height={28}
              width={100}
              unoptimized
            />
          ) : (
            <>
              <Image src="/veda-icon.png" alt="Vedaansh" width={24} height={24} className={css.icon} />
              <span className={css.wordmark}>
                Vedaansh
              </span>
            </>
          )}
          {branding?.brandName && !branding?.brandLogo && (
             <span className={css.brandName}>
               {branding.brandName}
             </span>
          )}
        </Link>
        <nav className={css.nav}>
          <Link href="/panchang" className={css.navLink}>
            {t('nav.panchang')}
          </Link>
          <Link href="/?new=true" className={cn('btn btn-primary btn-sm', css.newChart)}>
            {t('nav.newChart')}
          </Link>
        </nav>
      </header>

      <main className={css.main}>

        {/* Person header */}
        <div className={cn('fade-up', css.person)}>
          <div>
            <h1 className={css.name}>
              {saved.name}
            </h1>
            <div className={css.meta}>
              <span suppressHydrationWarning className={css.mono}>
                {fmtDate(saved.birthDate, weekdays, months)} · {fmtTime(saved.birthTime.slice(0, 5), t('am'), t('pm'))}
              </span>
              <span>{saved.birthPlace}</span>
              <span className={css.timezone}>{saved.timezone}</span>
            </div>
          </div>

          {/* Key chart facts */}
          <div className={css.facts}>
            {[
              { label: t('facts.ascendant'), value: signName(ascRashi, lang) },
              { label: t('facts.ayanamsha'), value: `${chart.meta.settings.ayanamsha} ${chart.meta.ayanamshaValue.toFixed(2)}°` },
            ].map(({ label, value }) => (
              <div key={label} className={css.fact}>
                <div className={css.factLabel}>{label}</div>
                <div className={css.factValue}>{value}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Public badge */}
        {branding?.brandName ? (
          <div className={css.badgeRow}>
            <span className={cn(css.badge, css.badgeGold, lang === 'hi' && css.badgeHi)}>
              {t('badge.verified')}
            </span>
            <span className={css.badgeNote}>
              {t.rich('badge.preparedBy', { name: branding.brandName, b: (chunks) => <strong>{chunks}</strong> })}
            </span>
          </div>
        ) : (
          <div className={css.badgeRow}>
            <span className={cn(css.badge, lang === 'hi' && css.badgeHi)}>
              {t('badge.public')}
            </span>
            <span className={css.badgeNote}>
              {t('badge.shared')}
            </span>
          </div>
        )}

        {/* Tab bar */}
        <div className="tab-bar">
          {TABS.map(({ id, labelKey, emoji }) => (
            <button
              key={id}
              className={`tab-btn${tab === id ? ' active' : ''}`}
              onClick={() => switchTab(id)}
            >
              <span className={css.tabEmoji}>{emoji}</span>
              {t(labelKey)}
            </button>
          ))}
        </div>

        {/* Tab panels */}
        <div key={tabKey} className="fade-up">
          {tab === 'chart' && (
            <VargaSwitcher
              vargas={chart.vargas}
              vargaLagnas={chart.vargaLagnas}
              ascRashi={ascRashi ?? 1}
              lagnas={chart.lagnas}
              arudhas={chart.arudhas}
              userPlan="free"
              moonNakIndex={chart.grahas.find(g => g.id === 'Mo')?.nakshatraIndex ?? 0}
            />
          )}

          {tab === 'planets' && (
            <div className="card">
              <GrahaTable 
                grahas={chart.grahas} 
                vargas={chart.vargas} 
                vargaLagnas={chart.vargaLagnas}
                lagnas={chart.lagnas}
                upagrahas={chart.upagrahas}
                arudhas={chart.arudhas}
              />
            </div>
          )}

          {tab === 'interpretation' && (
            <div className="card">
              <div className={cn('label-caps', css.panelTitle)}>
                {t('panels.interpretation')}
              </div>
              <InterpretationHub chart={chart} preview={hubPreview} />
            </div>
          )}

          {tab === 'tattva' && (
            <div className="card">
              <div className={cn('label-caps', css.panelTitle)}>
                {t('panels.tattva')}
              </div>
              <TattvaPredictionPanel chart={chart} userPlan="free" />
            </div>
          )}

          {tab === 'arudhas' && (
            <div className="card">
              <div className={cn('label-caps', css.panelTitleSm)}>{t('panels.arudhas')}</div>
              <ArudhaPanel arudhas={chart.arudhas} arudhasBphs={chart.arudhasBphs} lang={lang} />
            </div>
          )}

          {tab === 'dasha' && (
            <div className="card">
              <div className={cn('label-caps', css.panelTitleSm)}>{t('panels.dasha')}</div>
              <DashaTree
                nodes={chart.dashas.vimshottari ?? []}
                birthDate={new Date(chart.meta.birthDate)}
              />
            </div>
          )}

          {tab === 'panchang' && (
            <div className="card">
              <div className={cn('label-caps', css.panelTitleLg)}>{t('panels.panchang')}</div>
              <NatalPanchangPanel p={chart.panchang} moonRashi={chart.grahas.find(g => g.id === 'Mo')?.rashi} chart={chart} />
            </div>
          )}

          {tab === 'shadbala' && (
            <div className="card">
              <div className={cn('label-caps', css.panelTitleLg)}>{t('panels.shadbala')}</div>
              <ShadbalaTable
                shadbala={chart.shadbala}
                dashaNodes={chart.dashas?.vimshottari}
                grahas={chart.grahas}
                ascRashi={chart.lagnas.ascRashi}
              />
            </div>
          )}

          {tab === 'bhava-bala' && (
            <div className="card">
              <div className={cn('label-caps', css.panelTitleLg)}>{t('panels.bhavaBala')}</div>
              {chart.bhavaBala ? (
                <BhavaBalaTable bhavaBala={chart.bhavaBala} chart={chart} />
              ) : (
                <div className={css.unavailable}>
                  {t('panels.bhavaUnavailable')}
                </div>
              )}
            </div>
          )}

          {tab === 'vimsopaka' && (
            <div className={cn('card', css.tightCard)}>
              {chart.vimsopaka
                ? <VimsopakaBalaPanel vimsopaka={chart.vimsopaka} />
                : <div className={cn(css.unavailable, css.unavailablePad)}>{t('panels.vimsopakaUnavailable')}</div>
              }
            </div>
          )}
        </div>

        {/* Footer CTA */}
        <div className={css.cta}>
          <div className={css.ctaTitle}>
            {t('cta.title')}
          </div>
          <div className={css.ctaBody}>
            {t('cta.body')}
          </div>
          <Link href="/?new=true" className="btn btn-primary">
            {t('cta.button')}
          </Link>
        </div>
      </main>

      <footer className={css.footer}>
        {t.rich('footerLine', { gold: (chunks) => <span className={css.gold}>{chunks}</span> })}
        {' '}
        <Link href="/" className={css.footerLink}>Vedaansh</Link>
      </footer>
    </div>
  )
}
