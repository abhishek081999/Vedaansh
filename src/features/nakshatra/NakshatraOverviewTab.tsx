'use client'
// Nakshatra overview tab: the chart's nakshatras with the teaching guide.
import { useState, useMemo, useEffect } from 'react'
import { useTranslations } from 'next-intl'
import { type NakshatraCharacteristics } from '@/lib/engine/nakshatraAdvanced'
import { loadNakshatraDeepGuides, type NakshatraDeepGuide, type NakshatraGuidePlanet } from '@/lib/engine/nakshatraDeepGuide'
import { cn } from '@/lib/ui/cn'
import { useLang } from '@/i18n/useLang'
import { termHi } from '@/i18n/jyotish'
import styles from './NakshatraPanel.module.css'
import { GUIDE_PLANET_ORDER, isGuidePlanet, chartPlanetsInNak, gunaLabel } from './nakshatraShared'
import type { Placement } from './nakshatraShared'
import { GuideDisclosure, ChartNakshatraProfile, OccupiedNakshatraCard, TeachingGuidePanel, ChartInterpPanel, PadaMap } from './NakshatraGuide'

export function OverviewTab({
  chars,
  placements,
}: {
  chars: NakshatraCharacteristics
  placements: Placement[]
}) {
  const t = useTranslations('nakshatra.overview')
  const { hi, lang } = useLang()
  const nm = (en: string) => (hi ? termHi(en) : en)
  const lagnaPlacement = placements.find((p) => p.grahaId === 'As')
  const lagnaNakIdx = lagnaPlacement?.nakshatraIndex
  const inBirthStar = useMemo(
    () => chartPlanetsInNak(placements, chars.index),
    [placements, chars.index],
  )
  const otherByNak = useMemo(() => {
    const byNak = new Map<number, Array<{ id: NakshatraGuidePlanet; pada: number }>>()
    for (const p of placements) {
      if (!isGuidePlanet(p.grahaId) || p.nakshatraIndex === chars.index) continue
      const list = byNak.get(p.nakshatraIndex) ?? []
      list.push({ id: p.grahaId, pada: p.pada })
      byNak.set(p.nakshatraIndex, list)
    }
    return [...byNak.entries()]
      .sort(([a], [b]) => a - b)
      .map(([nakIndex, planets]) => ({
        nakIndex,
        planets: planets.sort(
          (a, b) => GUIDE_PLANET_ORDER.indexOf(a.id) - GUIDE_PLANET_ORDER.indexOf(b.id),
        ),
      }))
  }, [placements, chars.index])

  const neededIndices = useMemo(() => {
    const set = new Set<number>([chars.index, ...otherByNak.map((r) => r.nakIndex)])
    if (lagnaNakIdx != null) set.add(lagnaNakIdx)
    return [...set]
  }, [chars.index, otherByNak, lagnaNakIdx])

  const [guides, setGuides] = useState<Map<number, NakshatraDeepGuide>>(new Map())
  const [guidesLoading, setGuidesLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    setGuidesLoading(true)
    void loadNakshatraDeepGuides(neededIndices, lang).then((map) => {
      if (cancelled) return
      setGuides(map)
      setGuidesLoading(false)
    })
    return () => {
      cancelled = true
    }
  }, [neededIndices, lang])

  const guide = guides.get(chars.index) ?? null
  const lagnaGuide =
    lagnaNakIdx != null && lagnaNakIdx !== chars.index
      ? (guides.get(lagnaNakIdx) ?? null)
      : null
  const otherOccupied = otherByNak
    .map((row) => {
      const g = guides.get(row.nakIndex)
      return g ? { ...row, guide: g } : null
    })
    .filter((row): row is { nakIndex: number; planets: Array<{ id: NakshatraGuidePlanet; pada: number }>; guide: NakshatraDeepGuide } => row != null)

  // Lord, Gana, Deity and Yoni already sit in the hero above every tab.
  const rows: { key: string; value: string; tone?: string }[] = [
    { key: 'nadi', value: nm(chars.nadi) },
    { key: 'varna', value: chars.varna },
    { key: 'nature', value: nm(chars.nature) },
    { key: 'bodyPart', value: guide?.bodyPart ?? chars.bodyPart },
    { key: 'symbol', value: guide?.symbol ?? chars.symbol },
  ]
  if (guide) {
    rows.push(
      { key: 'guna', value: gunaLabel(guide.guna, t) },
      { key: 'tattva', value: guide.tattva },
      { key: 'goodAges', value: t('agesYears', { ages: guide.goodAges.join(', ') }) },
      { key: 'badAges', value: t('agesYears', { ages: guide.badAges.join(', ') }) },
    )
  }
  return (
    <div className={styles.profileStack}>
      <section className={styles.profileSummary}>
        <div className={styles.sectionHead}>
          <h3 className={styles.sectionTitle}>{t('title')}</h3>
          <div className={styles.sectionRule} />
        </div>
        <div className={styles.profileSummaryGrid}>
          <div className={styles.traitGrid}>
            {rows.map(({ key, value, tone }) => (
              <div key={key} className={styles.traitCard}>
                <div className={styles.traitLabel}>{t(key)}</div>
                <div className={cn(styles.traitValue, tone)}>{value}</div>
              </div>
            ))}
          </div>
          <PadaMap nakIdx={chars.index} pada={chars.pada} />
        </div>
      </section>

      {guidesLoading ? (
        <p className={styles.guideLead}>{t('guidesLoading')}</p>
      ) : null}

      {guide ? <TeachingGuidePanel guide={guide} birthPada={chars.pada} /> : null}

      {guide ? (
        <ChartInterpPanel
          guide={guide}
          chartPlanets={inBirthStar}
          showLagna={lagnaNakIdx === chars.index}
        />
      ) : null}

      {lagnaGuide && lagnaPlacement ? (
        <section className={styles.profileBlock}>
          <div className={styles.sectionHead}>
            <h3 className={styles.sectionTitle}>{t('lagnaInterpTitle')}</h3>
            <div className={styles.sectionRule} />
          </div>
          <p className={styles.guideLead}>
            {t('lagnaInterpLead', { name: lagnaGuide.name })}
          </p>
          <ChartNakshatraProfile guide={lagnaGuide} compact />
          <GuideDisclosure title={t('lagnaNotes')} paragraphs={[lagnaGuide.lagnaNotes]} />
        </section>
      ) : null}

      {otherOccupied.length ? (
        <section className={styles.profileBlock}>
          <div className={styles.sectionHead}>
            <h3 className={styles.sectionTitle}>{t('otherPlacements')}</h3>
            <div className={styles.sectionRule} />
          </div>
          <p className={styles.guideLead}>{t('otherPlacementsLead')}</p>
          <div className={styles.guidePlanetGrid}>
            {otherOccupied.map(({ nakIndex, planets, guide: g }) => (
              <OccupiedNakshatraCard
                key={nakIndex}
                guide={g}
                planets={planets}
              />
            ))}
          </div>
        </section>
      ) : null}
    </div>
  )
}
