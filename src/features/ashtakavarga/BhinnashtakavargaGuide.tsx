// ─────────────────────────────────────────────────────────────
//  src/features/ashtakavarga/BhinnashtakavargaGuide.tsx
//  Planet-wise BAV gochar/dasha guide from class transcript rules
// ─────────────────────────────────────────────────────────────
'use client'

import React, { useMemo, useState } from 'react'
import { useTranslations } from 'next-intl'
import {
  AlertTriangle,
  CheckCircle2,
  Info,
  Sparkles,
  Orbit,
  Users,
  Clock,
  BookOpen,
} from 'lucide-react'
import {
  analyzeBhinnashtakavargaGuide,
  type BavFinding,
  type BavStrengthBand,
  type PlanetBavGuide,
} from '@/lib/engine/bhinnashtakavargaGuide'
import styles from '@/features/ashtakavarga/AshtakavargaWorkspace.module.css'
import { buildKakshyaTransitWatch, kakshyaNote } from '@/lib/engine/ashtakavargaKakshya'
import type { AshtakavargaResult, GrahaData, GrahaId, Rashi } from '@/types/astrology'
import { GRAHA_NAMES, RASHI_SHORT } from '@/types/astrology'
import { useLang } from '@/i18n/useLang'
import { GRAHA_HI, RASHI_HI } from '@/i18n/jyotish'
import { cn } from '@/lib/ui/cn'
import css from './BhinnashtakavargaGuide.module.css'

function signName(rashi: number, hi: boolean): string {
  const r = rashi as Rashi
  return hi ? (RASHI_HI[r] ?? String(rashi)) : (RASHI_SHORT[r] ?? String(rashi))
}

type SubTab = 'overview' | 'planet' | 'timing' | 'transit'

const SUB_TABS: { id: SubTab; label: string; icon: React.ReactNode }[] = [
  { id: 'overview', label: 'Overview', icon: <Sparkles size={14} /> },
  { id: 'planet', label: 'Planet Guide', icon: <BookOpen size={14} /> },
  { id: 'timing', label: 'Special Timing', icon: <Clock size={14} /> },
  { id: 'transit', label: 'Gochar Watch', icon: <Orbit size={14} /> },
]

const PLANET_ORDER = ['Su', 'Mo', 'Ma', 'Me', 'Ju', 'Ve', 'Sa'] as const

function strengthColor(band: BavStrengthBand | null): string {
  switch (band) {
    case 'critical':
    case 'weak':
      return 'var(--rose)'
    case 'borderline':
      return 'var(--text-gold)'
    case 'good':
      return 'var(--blue, #60a5fa)'
    case 'strong':
      return 'var(--teal)'
    default:
      return 'var(--text-muted)'
  }
}

function severityIcon(sev: BavFinding['severity']) {
  switch (sev) {
    case 'positive':
      return <CheckCircle2 size={14} className={cn(css.icon, css.iconTeal)} />
    case 'caution':
    case 'critical':
      return <AlertTriangle size={14} className={cn(css.icon, css.iconRose)} />
    default:
      return <Info size={14} className={cn(css.icon, css.iconBlue)} />
  }
}

function FindingCard({ finding }: { finding: BavFinding }) {
  const tone =
    finding.severity === 'positive'
      ? css.findingGood
      : finding.severity === 'critical' || finding.severity === 'caution'
        ? css.findingBad
        : undefined
  return (
    <div className={cn(css.finding, tone)}>
      <div className={css.findingHead}>
        {severityIcon(finding.severity)}
        <div className={css.findingTitle}>
          {finding.title}
        </div>
      </div>
      <div className={css.findingDetail}>
        {finding.detail}
      </div>
    </div>
  )
}

function StrengthBadge({ band, label, bindus }: { band: BavStrengthBand | null; label: string; bindus: number | null }) {
  return (
    <div className={css.badge}>
      <span className={css.badgeNum} style={{ color: strengthColor(band) }}>
        {bindus ?? '—'}
      </span>
      <span className={css.cMuted}>{label}</span>
    </div>
  )
}

function SignList({ title, tone, signs, empty }: {
  title: string
  tone: string
  signs: { rashi: number; house: number; bindus: number }[]
  empty: string
}) {
  const t = useTranslations('ashtakavarga')
  const { hi } = useLang()
  return (
    <div className={cn('card', css.pad75)}>
      <div className={cn(css.listHead, tone)}>
        {title}
      </div>
      {signs.length === 0 ? (
        <div className={css.none}>{empty}</div>
      ) : (
        <div className={cn(css.stack, css.gap25)}>
          {signs.map((s) => (
            <div key={s.rashi} className={css.signRow}>
              <span>
                {t('insights.house', { n: s.house })} · {signName(s.rashi, hi)}
              </span>
              <b className={tone}>{s.bindus}</b>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function PlanetPanel({ guide }: { guide: PlanetBavGuide }) {
  const t = useTranslations('ashtakavarga')
  const { hi } = useLang()
  return (
    <div className={cn(css.stack, css.gap75)}>
      <div className={cn('card', css.pad85)}>
        <div className={css.planetHead}>
          <div>
            <div className={css.planetName}>{guide.name}</div>
            <div className={css.natal}>
              {guide.natalHouse != null && guide.natalRashi != null
                ? t('bav.natal', { house: guide.natalHouse, sign: signName(guide.natalRashi, hi) })
                : t('bav.natalMissing')}
            </div>
          </div>
          <StrengthBadge band={guide.strength} label={guide.strengthLabel} bindus={guide.selfBindus} />
        </div>
        <div className={css.tags}>
          {guide.significations.map((s) => (
            <span key={s} className={css.tag}>
              {s}
            </span>
          ))}
        </div>
      </div>

      {guide.natalFindings.length > 0 ? (
        <div className={cn(css.stack, css.gap4)}>
          <div className={css.subHead}>{t('bav.applied')}</div>
          {guide.natalFindings.map((f) => (
            <FindingCard key={f.id} finding={f} />
          ))}
        </div>
      ) : null}

      <div className={css.grid200}>
        <SignList title={t('bav.weakSigns')} tone={css.cRose} signs={guide.weakTransitSigns} empty={t('bav.noneWeak')} />
        <SignList title={t('bav.strongSigns')} tone={css.cTeal} signs={guide.strongTransitSigns} empty={t('bav.noneStrong')} />
      </div>

      {guide.transitNotes.length > 0 ? (
        <div className={cn('card', css.pad75)}>
          <div className={cn(css.listHead, css.listHeadTight, css.cGold)}>
            {t('bav.notes')}
          </div>
          <div className={cn(css.stack, css.gap3)}>
            {guide.transitNotes.map((n, i) => (
              <div key={i} className={css.noteLine}>
                {i + 1}. {n}
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  )
}

export function BhinnashtakavargaGuide({
  ashtakavarga,
  ascRashi,
  grahas,
  transitGrahas,
  dashaLord,
  janmaNakshatraIndex,
  ayanamsha: _ayanamsha,
}: {
  ashtakavarga: AshtakavargaResult
  ascRashi: number
  grahas?: GrahaData[]
  transitGrahas?: GrahaData[]
  dashaLord?: string
  janmaNakshatraIndex?: number
  ayanamsha?: string
}) {
  const t = useTranslations('ashtakavarga')
  const { lang, hi } = useLang()
  const [sub, setSub] = useState<SubTab>('overview')
  const [planet, setPlanet] = useState<GrahaId>('Su')

  const kakshyaRows = useMemo(() => {
    if (!transitGrahas?.length || !ashtakavarga.prastara) return []
    return buildKakshyaTransitWatch(ashtakavarga, transitGrahas)
  }, [ashtakavarga, transitGrahas])

  const guide = useMemo(() => {
    if (!grahas?.length) return null
    const moon = grahas.find((g) => g.id === 'Mo')
    return analyzeBhinnashtakavargaGuide({
      ashtakavarga,
      ascRashi,
      grahas,
      transitGrahas,
      dashaLord,
      janmaNakshatraIndex: janmaNakshatraIndex ?? moon?.nakshatraIndex,
      janmaPada: moon?.pada,
      lang,
    })
  }, [ashtakavarga, ascRashi, grahas, transitGrahas, dashaLord, janmaNakshatraIndex, lang])

  if (!guide) {
    return (
      <div className={cn('card', css.status)}>
        {t('bav.needGrahas')}
      </div>
    )
  }

  const selected = guide.planets.find((p) => p.planet === planet) ?? guide.planets[0]

  return (
    <div className={cn(css.stack, css.gap75)}>
      <div className={cn('card', css.pad75)}>
        <div className={css.usage}>
          {guide.usageNote}
        </div>
      </div>

      <div className={styles.subTabScroll}>
        <div className={styles.subTabRow}>
        {SUB_TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setSub(tab.id)}
            className={`${styles.subTabBtn} ${sub === tab.id ? styles.subTabBtnActive : ''}`}
          >
            {tab.icon}
            {t(`bav.sub.${tab.id}`)}
          </button>
        ))}
      </div>
      </div>

      {sub === 'overview' ? (
        <div className={cn(css.stack, css.gap65)}>
          <div className={css.pickGrid}>
            {guide.planets.map((p) => (
              <button
                key={p.planet}
                type="button"
                onClick={() => {
                  setPlanet(p.planet)
                  setSub('planet')
                }}
                className={css.pick}
              >
                <div className={css.pickHead}>
                  <span className={css.pickNum}>{p.name}</span>
                  <span className={css.pickNum} style={{ color: strengthColor(p.strength) }}>
                    {p.selfBindus ?? '—'}
                  </span>
                </div>
                <div className={css.pickMeta}>
                  {p.natalHouse != null ? `H${p.natalHouse}` : '—'} · {p.strength ?? 'n/a'}
                </div>
              </button>
            ))}
          </div>

          {guide.crossFindings.length > 0 ? (
            <div className={cn(css.stack, css.gap4)}>
              <div className={css.sectionHead}>{t('bav.findings')}</div>
              {guide.crossFindings.map((f) => (
                <FindingCard key={f.id} finding={f} />
              ))}
            </div>
          ) : null}
        </div>
      ) : null}

      {sub === 'planet' ? (
        <div className={cn(css.stack, css.gap65)}>
          <div className={styles.planetGrid}>
            {PLANET_ORDER.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setPlanet(p)}
                className={`${styles.planetBtn} ${planet === p ? styles.planetBtnActive : ''}`}
              >
                {p}
              </button>
            ))}
          </div>
          {selected ? <PlanetPanel guide={selected} /> : null}
        </div>
      ) : null}

      {sub === 'timing' ? (
        <div className={cn(css.stack, css.gap65)}>
          {guide.fatherTiming ? (
            <div className={cn('card', css.pad85)}>
              <div className={cn(css.sectionHead, css.sectionHeadSpaced)}>
                {t('bav.fatherTitle')}
              </div>
              <div className={css.grid120}>
                <div className={css.box}>
                  <div className={css.boxLabel}>{t('bav.tenth')}</div>
                  <div className={css.boxBlue}>{guide.fatherTiming.lagnaTenthBindus}</div>
                </div>
                <div className={css.box}>
                  <div className={css.boxLabel}>{t('bav.ninth')}</div>
                  <div className={css.boxBlue}>{guide.fatherTiming.sunNinthBindus}</div>
                </div>
                <div className={css.box}>
                  <div className={css.boxLabel}>{t('bav.sumStar')}</div>
                  <div className={css.boxGold}>
                    {guide.fatherTiming.adjusted} · {guide.fatherTiming.targetNakshatraName}
                  </div>
                </div>
              </div>
              <div className={css.timingNote}>
                {guide.fatherTiming.note}
              </div>
              <div className={css.trines}>
                {t('bav.trines')}{' '}
                {guide.fatherTiming.trineRashis.map((r) => signName(r, hi)).join(', ')}
              </div>
            </div>
          ) : null}

          {guide.maternalRelatives ? (
            <div className={cn('card', css.pad85)}>
              <div className={css.maternalHead}>
                <Users size={14} className={css.cGold} />
                <div className={css.sectionHead}>
                  {t('bav.maternal')}
                </div>
              </div>
              <div className={css.grid2}>
                <div className={cn(css.box, css.boxWide)}>
                  <div className={css.boxLabel}>{t('bav.mama')}</div>
                  <div className={css.boxBig}>{guide.maternalRelatives.mamaPoints}</div>
                </div>
                <div className={cn(css.box, css.boxWide)}>
                  <div className={css.boxLabel}>{t('bav.mausi')}</div>
                  <div className={css.boxBig}>{guide.maternalRelatives.mausiPoints}</div>
                </div>
              </div>
              <div className={css.noteLine}>
                {t('bav.fourth', { sign: signName(guide.maternalRelatives.rashi, hi) })}{' '}
                {guide.maternalRelatives.note}
              </div>
            </div>
          ) : null}

          <div className={cn('card', css.note72)}>
            <b className={css.cGold}>{t('bav.remember')}</b> {t('bav.rememberBody')}
          </div>
        </div>
      ) : null}

      {sub === 'transit' ? (
        <div className={cn(css.stack, css.gap55)}>
          <div className={css.hint}>
            {t('bav.transitHint')}
          </div>
          {guide.transitWatch.length === 0 ? (
            <div className={cn('card', css.statusSmall)}>
              {t('bav.transitMissing')}
            </div>
          ) : (
            <div className={css.grid180}>
              {guide.transitWatch.map((row) => (
                <div key={row.planet} className={css.watch}>
                  <div className={css.watchHead}>
                    <span className={css.pickNum}>
                      {hi ? (GRAHA_HI[row.planet] ?? row.planet) : (GRAHA_NAMES[row.planet] ?? row.planet)}
                    </span>
                    <span className={css.pickNum} style={{ color: strengthColor(row.strength) }}>
                      {row.natalBav}
                    </span>
                  </div>
                  <div className={css.watchMeta}>
                    {t('insights.house', { n: row.transitHouse })} · {signName(row.transitRashi, hi)} · {row.strength}
                  </div>
                  <div className={css.watchLine}>
                    {row.domains}
                  </div>
                  <div className={cn(css.watchLine, css.watchLineMuted)}>
                    {row.note}
                  </div>
                </div>
              ))}
            </div>
          )}
          {kakshyaRows.length > 0 ? (
            <div className={cn('card', css.pad85)}>
              <div className={cn(css.sectionHead, css.sectionHeadSpaced)}>{t('bav.kakshya')}</div>
              <div className={css.grid200Tight}>
                {kakshyaRows.map((row) => (
                  <div key={`k-${row.planet}`} className={css.kakshya}>
                    {kakshyaNote(row, lang)}
                  </div>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}
