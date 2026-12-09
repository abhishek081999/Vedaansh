'use client'
// Nakshatra teaching guide: chart profile, occupied nakshatra cards, pada map, disclosures.
import React, { useState, useEffect, useId } from 'react'
import { useTranslations } from 'next-intl'
import { ChevronDown } from 'lucide-react'
import {
  loadAbhijitDeepGuide,
  type AbhijitDeepGuide,
  type NakshatraDeepGuide,
  type NakshatraGuidePlanet,
  type NakshatraLifeProfile,
} from '@/lib/engine/nakshatraDeepGuide'
import { GRAHA_NAMES } from '@/types/astrology'
import { cn } from '@/lib/ui/cn'
import { useLang } from '@/i18n/useLang'
import { termHi } from '@/i18n/jyotish'
import { Link } from '@/i18n/navigation'
import { learnNakshatraPath } from '@/lib/seo/learnNakshatraPaths'
import styles from './NakshatraPanel.module.css'
import { padaSign, gunaLabel } from './nakshatraShared'

/** Button accordion — avoid controlled <details>, which crashes React 19 removeChild. */
export function GuideDisclosure({
  title,
  paragraphs,
  defaultOpen = false,
}: {
  title: string
  paragraphs: string[]
  defaultOpen?: boolean
}) {
  if (!paragraphs.length) return null
  return (
    <GuideDisclosureSlot title={title} defaultOpen={defaultOpen}>
      {paragraphs.map((p, i) => (
        <p key={`${title}-${i}`} className={styles.guideProse}>{p}</p>
      ))}
    </GuideDisclosureSlot>
  )
}

export function GuideDisclosureSlot({
  title,
  defaultOpen = false,
  children,
}: {
  title: string
  defaultOpen?: boolean
  children: React.ReactNode
}) {
  const [open, setOpen] = useState(defaultOpen)
  const panelId = useId()
  return (
    <div className={styles.guideDisclosure}>
      <button
        type="button"
        className={styles.guideDisclosureSummary}
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((v) => !v)}
      >
        <span>{title}</span>
        <ChevronDown
          size={14}
          aria-hidden
          className={cn(styles.guideDisclosureChevron, open && styles.guideDisclosureChevronOpen)}
        />
      </button>
      <div
        id={panelId}
        className={styles.guideDisclosureBody}
        role="region"
        hidden={!open}
      >
        {open ? children : null}
      </div>
    </div>
  )
}

function BulletGroup({ title, items }: { title: string; items: string[] }) {
  if (!items.length) return null
  return (
    <div className={styles.guideBulletGroup}>
      <h4 className={styles.guideSectionTitle}>{title}</h4>
      <ul className={styles.guideBulletList}>
        {items.map((item) => <li key={item}>{item}</li>)}
      </ul>
    </div>
  )
}

/** Grouped professions and health notes (weak areas, root cause, guidance). */
export function LifeProfileDisclosures({ profile }: { profile: NakshatraLifeProfile }) {
  const t = useTranslations('nakshatra.overview')
  return (
    <>
      <GuideDisclosureSlot title={t('professionsDetail')}>
        {profile.professionGroups.map((g) => (
          <BulletGroup key={g.title} title={g.title} items={g.items} />
        ))}
      </GuideDisclosureSlot>
      <GuideDisclosureSlot title={t('healthTitle')}>
        <BulletGroup title={t('healthIssues')} items={profile.health.issues} />
        <BulletGroup title={t('healthRootCause')} items={profile.health.rootCause} />
        <BulletGroup title={t('healthGuidance')} items={profile.health.guidance} />
      </GuideDisclosureSlot>
    </>
  )
}

/** Chart-facing profile for whatever nakshatra is occupied in this chart. */
export function ChartNakshatraProfile({
  guide,
  compact = false,
}: {
  guide: NakshatraDeepGuide
  compact?: boolean
}) {
  const t = useTranslations('nakshatra.overview')
  return (
    <div className={styles.guideDisclosureGroup}>
      {compact && (
      <div className={styles.guideMeta}>
        <span className={styles.guideChip}><strong>{t('guna')}: </strong>{gunaLabel(guide.guna, t)}</span>
        <span className={styles.guideChip}><strong>{t('tattva')}: </strong>{guide.tattva}</span>
        <span className={styles.guideChip}>
          <strong>{t('goodAges')}: </strong>
          {t('agesYears', { ages: guide.goodAges.join(', ') })}
        </span>
        <span className={styles.guideChip}>
          <strong>{t('badAges')}: </strong>
          {t('agesYears', { ages: guide.badAges.join(', ') })}
        </span>
      </div>
      )}
      <GuideDisclosure title={t('coreEnergy')} paragraphs={[guide.coreEnergy]} defaultOpen={!compact} />
      <GuideDisclosure title={t('coreCharacteristics')} paragraphs={guide.coreCharacteristics} defaultOpen={!compact} />
      <GuideDisclosure title={t('keySignifications')} paragraphs={guide.keySignifications} />
      <GuideDisclosure title={t('negativeTendencies')} paragraphs={guide.negativeTendencies} />
      {!compact ? (
        <GuideDisclosure title={t('spiritualTechniques')} paragraphs={guide.spiritualTechniques} />
      ) : null}
      <GuideDisclosure title={t('careers')} paragraphs={guide.careers} />
      {!compact ? <LifeProfileDisclosures profile={guide.lifeProfile} /> : null}
      <GuideDisclosure title={t('specialNotes')} paragraphs={guide.specialNotes} />
      <Link href={learnNakshatraPath(guide.index)} className={styles.guideFullLink}>
        {t('fullGuide', { name: guide.name })} →
      </Link>
    </div>
  )
}

export function OccupiedNakshatraCard({
  guide,
  planets,
}: {
  guide: NakshatraDeepGuide
  planets: Array<{ id: NakshatraGuidePlanet; pada: number }>
}) {
  const t = useTranslations('nakshatra.overview')
  const { hi } = useLang()
  const graha = (id: NakshatraGuidePlanet) => (hi ? termHi(GRAHA_NAMES[id]) : GRAHA_NAMES[id])

  return (
    <div className={styles.guidePlanetCard}>
      <div className={styles.guidePlanetName}>
        {guide.name}
        <span className={styles.guidePadaMeta}> · {guide.keyword}</span>
      </div>
      <ChartNakshatraProfile guide={guide} compact />
      {planets.map(({ id, pada }) => {
        const effect = guide.planetEffects[id]
        const padaLine = guide.planetPadaResults[id]?.[pada - 1]
        if (!effect && !padaLine) return null
        return (
          <div key={`${guide.index}-${id}`} className={styles.guideOccupiedPlanet}>
            <div className={styles.guideOccupiedPlanetName}>{graha(id)}</div>
            {effect ? <p className={styles.guideProse}>{effect}</p> : null}
            {padaLine ? (
              <p className={styles.guidePlanetPada}>
                <strong>{t('chartPadaResult', { n: pada })}: </strong>{padaLine}
              </p>
            ) : null}
          </div>
        )
      })}
    </div>
  )
}

export function TeachingGuidePanel({
  guide,
  birthPada,
}: {
  guide: NakshatraDeepGuide
  birthPada: number
}) {
  const t = useTranslations('nakshatra.overview')
  const { lang } = useLang()
  const birthPadaGuide = guide.padas.find((p) => p.pada === birthPada) ?? guide.padas[0]
  const showAbhijit = guide.index === 20 || guide.index === 21
  const [abhijit, setAbhijit] = useState<AbhijitDeepGuide | null>(null)

  useEffect(() => {
    if (!showAbhijit) {
      setAbhijit(null)
      return
    }
    let cancelled = false
    void loadAbhijitDeepGuide(lang).then((g) => {
      if (!cancelled) setAbhijit(g)
    })
    return () => { cancelled = true }
  }, [showAbhijit, lang])

  return (
    <section className={styles.profileBlock}>
      <div className={styles.sectionHead}>
        <h3 className={styles.sectionTitle}>{t('teachingTitle')}</h3>
        <div className={styles.sectionRule} />
      </div>
      <p className={styles.guideLead}>{t('teachingLead')}</p>
      <p className={styles.guideKeyword}>
        <strong>{t('keyword')}: </strong>{guide.keyword}
      </p>
      <div className={styles.guideMeta}>
        <span className={styles.guideChip}><strong>{t('span')}: </strong>{guide.degreeSpan}</span>
        <span className={styles.guideChip}><strong>{t('colour')}: </strong>{guide.colour}</span>
      </div>

      <ChartNakshatraProfile guide={guide} />

      <div className={styles.guideDisclosureGroup}>
        <GuideDisclosureSlot title={t('yourPada')} defaultOpen>
          <div className={cn(styles.guidePadaItem, styles.guidePadaItemActive)}>
            <div className={styles.guidePadaHead}>
              <span className={styles.guidePadaName}>
                {t('pada', { n: birthPadaGuide.pada })} · {birthPadaGuide.navamsa}
              </span>
              <span className={styles.guidePadaMeta}>{birthPadaGuide.span}</span>
            </div>
            <p className={styles.guideProse}>{birthPadaGuide.summary}</p>
          </div>
        </GuideDisclosureSlot>
        <GuideDisclosureSlot title={t('allPadas')}>
          <ul className={styles.guidePadaList}>
            {guide.padas.map((p) => (
              <li
                key={p.pada}
                className={cn(styles.guidePadaItem, p.pada === birthPada && styles.guidePadaItemActive)}
              >
                <div className={styles.guidePadaHead}>
                  <span className={styles.guidePadaName}>{t('pada', { n: p.pada })} · {p.navamsa}</span>
                  <span className={styles.guidePadaMeta}>{p.span}</span>
                </div>
                <p className={styles.guideProse}>{p.summary}</p>
              </li>
            ))}
          </ul>
        </GuideDisclosureSlot>
        <GuideDisclosure title={t('theory')} paragraphs={guide.theory} />
        <GuideDisclosure title={t('deityNotes')} paragraphs={guide.deityNotes} />
        <GuideDisclosure title={t('rulerNotes')} paragraphs={guide.rulerNotes} />
        <GuideDisclosure title={t('rashiNotes')} paragraphs={guide.rashiNotes} />
        <GuideDisclosure title={t('symbolNotes')} paragraphs={guide.symbolNotes} />
        <GuideDisclosure title={t('mythology')} paragraphs={guide.mythology} />
        <GuideDisclosure title={t('animalNotes')} paragraphs={guide.animalNotes} />
        <GuideDisclosure title={t('doshaNotes')} paragraphs={guide.doshaNotes} />
        {abhijit ? (
          <GuideDisclosureSlot title={t('abhijitTitle')}>
            <p className={styles.guideLead}>{t('abhijitLead')}</p>
            <p className={styles.guideKeyword}>
              <strong>{t('keyword')}: </strong>{abhijit.keyword}
            </p>
            <div className={styles.guideMeta}>
              <span className={styles.guideChip}><strong>{t('span')}: </strong>{abhijit.degreeSpan}</span>
              <span className={styles.guideChip}><strong>{t('guna')}: </strong>{gunaLabel(abhijit.guna, t)}</span>
              <span className={styles.guideChip}><strong>{t('tattva')}: </strong>{abhijit.tattva}</span>
              <span className={styles.guideChip}><strong>{t('bodyPart')}: </strong>{abhijit.bodyPart}</span>
            </div>
            <GuideDisclosure title={t('coreEnergy')} paragraphs={[abhijit.coreEnergy]} />
            <GuideDisclosure title={t('keySignifications')} paragraphs={abhijit.keySignifications} />
            <GuideDisclosure title={t('coreCharacteristics')} paragraphs={abhijit.coreCharacteristics} />
            <GuideDisclosure title={t('negativeTendencies')} paragraphs={abhijit.negativeTendencies} />
            <GuideDisclosure title={t('spiritualTechniques')} paragraphs={abhijit.spiritualTechniques} />
            <GuideDisclosure title={t('careers')} paragraphs={abhijit.careers} />
            <GuideDisclosure title={t('specialNotes')} paragraphs={abhijit.specialNotes} />
          </GuideDisclosureSlot>
        ) : null}
      </div>
    </section>
  )
}

export function ChartInterpPanel({
  guide,
  chartPlanets,
  showLagna,
}: {
  guide: NakshatraDeepGuide
  chartPlanets: Array<{ id: NakshatraGuidePlanet; pada: number }>
  showLagna: boolean
}) {
  const t = useTranslations('nakshatra.overview')
  const { hi } = useLang()
  const graha = (id: NakshatraGuidePlanet) => (hi ? termHi(GRAHA_NAMES[id]) : GRAHA_NAMES[id])
  const merged = chartPlanets
    .map(({ id, pada }) => ({
      id,
      pada,
      effect: guide.planetEffects[id],
      padaLine: guide.planetPadaResults[id]?.[pada - 1],
    }))
    .filter((e) => Boolean(e.effect || e.padaLine))

  return (
    <section className={styles.profileBlock}>
      <div className={styles.sectionHead}>
        <h3 className={styles.sectionTitle}>{t('chartInterpTitle')}</h3>
        <div className={styles.sectionRule} />
      </div>
      <p className={styles.guideLead}>{t('chartInterpLead')}</p>

      <div className={styles.guideDisclosureGroup}>
        <GuideDisclosureSlot title={t('planetEffects')}>
          {merged.length ? (
            <div className={styles.guidePlanetGrid}>
              {merged.map(({ id, pada, effect, padaLine }) => (
                <div key={id} className={styles.guidePlanetCard}>
                  <div className={styles.guidePlanetName}>{graha(id)}</div>
                  {effect ? <p className={styles.guideProse}>{effect}</p> : null}
                  {padaLine ? (
                    <p className={styles.guidePlanetPada}>
                      <strong>{t('chartPadaResult', { n: pada })}: </strong>{padaLine}
                    </p>
                  ) : null}
                </div>
              ))}
            </div>
          ) : (
            <p className={styles.guideEmpty}>{t('planetEffectsEmpty')}</p>
          )}
        </GuideDisclosureSlot>

        {showLagna ? (
          <GuideDisclosure title={t('lagnaNotes')} paragraphs={[guide.lagnaNotes]} />
        ) : null}
      </div>
    </section>
  )
}

export function PadaMap({ nakIdx, pada }: { nakIdx: number; pada: number }) {
  const t = useTranslations('nakshatra.overview')
  return (
    <div className={styles.padaMap} aria-label={t('padasAria')}>
      {[1, 2, 3, 4].map(p => (
        <div key={p} className={cn(styles.padaCell, p === pada && styles.padaCellActive)}>
          <div className={styles.padaLabel}>{t('pada', { n: p })}</div>
          <div className={styles.padaSign}>{padaSign(nakIdx, p)}</div>
          {p === pada && <div className={styles.padaDot} />}
        </div>
      ))}
    </div>
  )
}
