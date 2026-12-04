'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/nakshatra/NakshatraMedicalTab.tsx
//  Medical astrology analysis for the Nakshatra workspace
// ─────────────────────────────────────────────────────────────

import { Link } from '@/i18n/navigation'
import React, { createContext, useContext, useMemo, useState } from 'react'
import { useTranslations } from 'next-intl'
import { useLang } from '@/i18n/useLang'
import { termHi } from '@/i18n/jyotish'
import { Activity, BookOpen, Layers, Thermometer, Lock } from 'lucide-react'
import type { ChartOutput, GrahaId, Rashi } from '@/types/astrology'
import { KalapurushaBodyMap, type BodyHighlight } from '@/features/nakshatra/KalapurushaBodyMap'
import { GRAHA_NAMES, NAKSHATRA_NAMES } from '@/types/astrology'
import { Button } from '@/components/ui/primitives/Button'
import type { MedicalDosha, MedicalIndicatorResult, NakshatraMedicalProfile } from '@/lib/engine/nakshatraMedical'
import type { NakshatraMedicalReading } from '@/lib/readings/nakshatra'
import { useReading } from '@/hooks/useReading'
import { ReadingPending } from '@/components/ui/patterns/ReadingPending'
import { cn } from '@/lib/ui/cn'
import css from './NakshatraMedicalTab.module.css'

type Section = 'profile' | 'dosha' | 'body' | 'reference'

const SIGN_ABBR: Record<string, string> = { Sag: 'Sagittarius', Cap: 'Capricorn' }
const DURATION_KEY: Record<string, 'vata' | 'pitta' | 'kapha'> = {
  '1, 9, 25 days': 'vata',
  '11, 20, 30 days': 'pitta',
  'Months to years': 'kapha',
}

function useNm() {
  const { hi } = useLang()
  return (en: string) => {
    if (!hi || !en) return en
    const one = (part: string) => termHi(SIGN_ABBR[part.trim()] ?? part.trim())
    return en.includes('/') ? en.split('/').map(one).join('/') : one(en)
  }
}

const SECTIONS: { id: Section; Icon: typeof Activity }[] = [
  { id: 'profile', Icon: Activity },
  { id: 'dosha', Icon: Thermometer },
  { id: 'body', Icon: Layers },
  { id: 'reference', Icon: BookOpen },
]

const FREE_SECTIONS = new Set<Section>(['profile'])

/** Sets --dc and its tints. Same colours as DOSHA_COL in lib/engine/nakshatraMedical (that module stays on the server). */
const DOSHA_CLASS: Record<MedicalDosha, string> = { Vata: css.vata, Pitta: css.pitta, Kapha: css.kapha }

/** The server-built reading (POST /api/readings/nakshatra), shared with the section components. */
const ReadingContext = createContext<NakshatraMedicalReading | null>(null)
function useMedicalReading(): NakshatraMedicalReading {
  const r = useContext(ReadingContext)
  if (!r) throw new Error('NakshatraMedicalTab reading missing')
  return r
}

type Priority = MedicalIndicatorResult['priority']

/** Body-map highlight colours; the matching CSS classes set --pc. */
const PRIORITY_COL: Record<Priority, string> = {
  PRIMARY: 'var(--gold)',
  SECONDARY: '#818cf8',
  TERTIARY: '#34d399',
}
const PRIORITY_CLASS: Record<Priority, string> = {
  PRIMARY: css.pPrimary,
  SECONDARY: css.pSecondary,
  TERTIARY: css.pTertiary,
}

type Accent = 'gold' | 'indigo' | 'green' | 'teal'
const ACCENT_CLASS: Record<Accent, string> = { gold: css.aGold, indigo: css.aIndigo, green: css.aGreen, teal: css.aTeal }

export function NakshatraMedicalTab({
  chart,
  birthNakIdx,
}: {
  chart: ChartOutput
  birthNakIdx: number
}) {
  const t = useTranslations('nakshatra.medical')
  const [section, setSection] = useState<Section>('profile')
  const [browseIdx, setBrowseIdx] = useState(birthNakIdx)

  // Built on the server for the plan in MongoDB (Free: the profile preview only).
  const res = useReading<NakshatraMedicalReading>('nakshatra', chart, { kind: 'medical' })
  const r = res.data
  if (!r) return <ReadingPending error={res.error} />

  const showFull = r.full
  const { indicators, moonProfile, afflictions } = r
  const browseProfile = r.profiles[browseIdx] ?? moonProfile

  const visibleSections = showFull ? SECTIONS : SECTIONS.filter(s => FREE_SECTIONS.has(s.id))
  const selectSection = (id: Section) => {
    if (!showFull && !FREE_SECTIONS.has(id)) return
    setSection(id)
  }

  return (
    <ReadingContext.Provider value={r}>
    <div className={cn(css.col, css.gap1)}>
      {!showFull && (
        <div className={css.free}>
          <div className={css.freeText}>
            <Lock size={14} aria-hidden className={css.lockIcon} />
            {t('freePreview')}
          </div>
          <Link href="/pricing" className={css.plainLink}>
            <Button variant="primary" size="sm">{t('viewPlans')}</Button>
          </Link>
        </div>
      )}

      <p className={css.intro}>
        {t('intro')}
      </p>

      <div className={cn('mobile-tab-scroll', css.tabs)}>
        {visibleSections.map(({ id, Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => selectSection(id)}
            className={cn(css.tab, section === id && css.tabOn)}
          >
            <Icon size={12} strokeWidth={section === id ? 2.5 : 2} />
            <span className={css.nowrap}>{t(`sections.${id}`)}</span>
          </button>
        ))}
        {!showFull && (
          <span className={css.more}>
            <Lock size={11} aria-hidden /> {t('moreOnGold')}
          </span>
        )}
      </div>

      {section === 'profile' && (
        <ProfileSection
          indicators={indicators}
          moonProfile={moonProfile}
          afflictions={afflictions}
          browseIdx={browseIdx}
          setBrowseIdx={setBrowseIdx}
          browseProfile={browseProfile}
          showFull={showFull}
        />
      )}
      {showFull && section === 'dosha' && <DoshaSection birthNakIdx={birthNakIdx} moonProfile={moonProfile} />}
      {showFull && section === 'body' && <BodyMapSection birthNakIdx={birthNakIdx} indicators={indicators} chart={chart} />}
      {showFull && section === 'reference' && <ReferenceSection />}
    </div>
    </ReadingContext.Provider>
  )
}

function ProfileSection({
  indicators,
  moonProfile,
  afflictions,
  browseIdx,
  setBrowseIdx,
  browseProfile,
  showFull,
}: {
  indicators: MedicalIndicatorResult[]
  moonProfile: NakshatraMedicalProfile
  afflictions: NakshatraMedicalReading['afflictions']
  browseIdx: number
  setBrowseIdx: (n: number) => void
  browseProfile: NakshatraMedicalProfile
  showFull: boolean
}) {
  const t = useTranslations('nakshatra.medical')
  const { profiles } = useMedicalReading()
  const nm = useNm()
  const indicatorLabel = (label: string) => (label === '6th Lord' ? t('sixthLord') : nm(label))
  const sixth = indicators[1]
  const lagna = indicators[2]

  return (
    <div className={cn(css.col, css.gap1)}>
      <div className={css.indGrid}>
        {indicators.map(ind => (
          <button
            key={ind.key}
            type="button"
            onClick={() => showFull && setBrowseIdx(ind.nakshatraIndex)}
            className={cn(css.ind, PRIORITY_CLASS[ind.priority], showFull && css.indLive)}
          >
            <div className={css.indKicker}>
              {t(`priority.${ind.priority}`)} · {indicatorLabel(ind.label)}
            </div>
            <div className={css.indName}>
              {nm(ind.nakshatraName)}
            </div>
            <div className={css.indMeta}>
              {nm(ind.planetName)} · <span className={cn(DOSHA_CLASS[ind.profile.dosha], css.dcBold)}>{nm(ind.profile.dosha)}</span>
            </div>
          </button>
        ))}
      </div>

      <MedicalCard
        title={t('constitutionTitle')}
        subtitle={t('constitutionSub', { name: nm(moonProfile.name), deity: nm(moonProfile.deity) })}
        accent="gold"
        profile={moonProfile}
        compact={!showFull}
      />

      {showFull ? (
        <>
          <MedicalCard
            title={t('blueprintTitle')}
            subtitle={t('blueprintSub', { lord: nm(sixth.planetName), nak: nm(sixth.nakshatraName) })}
            accent="indigo"
            profile={sixth.profile}
          />

          <MedicalCard
            title={t('vesselTitle')}
            subtitle={t('vesselSub', { nak: nm(lagna.nakshatraName) })}
            accent="green"
            profile={lagna.profile}
          />

          <div className={css.nature}>
            <div className={cn(DOSHA_CLASS[moonProfile.dosha], css.natureKicker)}>
              {t('diseaseNature', { dosha: nm(moonProfile.dosha) })}
            </div>
            <div className={css.natureText}>{moonProfile.diseaseNature}</div>
            {moonProfile.keyTrigger && (
              <div className={css.natureTrigger}>{t('keyTrigger', { trigger: moonProfile.keyTrigger })}</div>
            )}
          </div>

          {afflictions.length > 0 && (
            <div className={cn(css.col, css.gap45)}>
              <div className={css.label}>
                {t('afflictions')}
              </div>
              {afflictions.map(a => (
                <div key={a.grahaId} className={cn(css.box, css.affliction)}>
                  <div className={css.afflictionHead}>
                    {t('inNak', { planet: nm(a.grahaName), nak: nm(NAKSHATRA_NAMES[a.nakshatraIndex]) })}
                    {' · '}
                    <span className={cn(DOSHA_CLASS[a.profile.dosha], css.dc)}>{nm(a.profile.dosha)}</span>
                  </div>
                  <div className={css.afflictionWatch}>
                    {t('watch', { items: a.profile.primaryDiseases.slice(0, 4).join(', ') })}
                  </div>
                  <div className={css.afflictionNature}>{a.profile.diseaseNature}</div>
                </div>
              ))}
            </div>
          )}

          <div className={cn(css.col, css.gap55)}>
            <div className={css.browseHead}>
              <div className={css.label}>
                {t('browseAll')}
              </div>
              <select
                value={browseIdx}
                onChange={e => setBrowseIdx(Number(e.target.value))}
                className={css.select}
              >
                {profiles.map(p => (
                  <option key={p.index} value={p.index}>{p.index + 1}. {nm(p.name)}</option>
                ))}
              </select>
            </div>
            <MedicalCard
              title={nm(browseProfile.name)}
              subtitle={t('browseSub', { lord: nm(GRAHA_NAMES[browseProfile.lord]), signs: nm(browseProfile.signs), deity: nm(browseProfile.deity) })}
              accent="teal"
              profile={browseProfile}
            />
          </div>
        </>
      ) : (
        <div className={cn(css.box, css.goldLock)}>
          {t('goldLock')}
        </div>
      )}
    </div>
  )
}

function MedicalCard({
  title,
  subtitle,
  accent,
  profile,
  compact = false,
}: {
  title: string
  subtitle: string
  accent: Accent
  profile: NakshatraMedicalProfile
  compact?: boolean
}) {
  const t = useTranslations('nakshatra.medical')
  const nm = useNm()
  return (
    <div className={cn(css.card, ACCENT_CLASS[accent])}>
      <div className={compact ? css.cardHeadCompact : css.cardHead}>
        <div className={css.cardTitle}>{title}</div>
        <div className={css.cardSub}>{subtitle}</div>
        <div className={css.cardMeta}>
          {t('dosha')} · <span className={cn(DOSHA_CLASS[profile.dosha], css.dcBold)}>{nm(profile.dosha)}</span>
          {' · '}{t('lord')} · <span className={css.cGold}>{nm(GRAHA_NAMES[profile.lord as GrahaId])}</span>
        </div>
      </div>

      {!compact && (
        <>
          <TagRow label={t('primaryDiseases')} items={profile.primaryDiseases} />
          <TagRow label={t('alsoWatch')} items={profile.additionalDiseases} muted />

          <div className={css.infoGrid}>
            <InfoRow label={t('external')} value={profile.externalBodyParts.join(', ')} />
            <InfoRow label={t('internal')} value={profile.internalOrgans.join(', ')} />
            <InfoRow label={t('systems')} value={profile.glandsSystems.join(', ')} />
            <InfoRow label={t('nature')} value={profile.diseaseNature} />
            <InfoRow label={t('healing')} value={profile.karmicHealing} />
          </div>
        </>
      )}
    </div>
  )
}

/** Tags are tinted from the enclosing card's accent, or muted grey. */
function TagRow({ label, items, muted = false }: { label: string; items: string[]; muted?: boolean }) {
  if (!items.length) return null
  return (
    <div className={css.tagRow}>
      <div className={css.kicker}>{label}</div>
      <div className={css.chips}>
        {items.map(f => (
          <span key={f} className={cn(css.tag, muted && css.tagMuted)}>
            {f}
          </span>
        ))}
      </div>
    </div>
  )
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className={css.info}>
      <span className={css.infoLabel}>{label}</span>
      <span className={css.infoValue}>{value}</span>
    </div>
  )
}

function DoshaSection({ birthNakIdx, moonProfile }: { birthNakIdx: number; moonProfile: NakshatraMedicalProfile }) {
  const t = useTranslations('nakshatra.medical')
  const { doshas } = useMedicalReading()
  const nm = useNm()
  const moonDosha = doshas[moonProfile.dosha]
  const duration = (en: string) => {
    const key = DURATION_KEY[en]
    return key ? t(`duration.${key}`) : en
  }
  return (
    <div className={cn(css.col, css.gap75)}>
      <div className={css.yours}>
        <div className={css.yoursKicker}>
          {t('yourDosha')}
        </div>
        <div className={cn(DOSHA_CLASS[moonProfile.dosha], css.yoursName)}>
          {nm(moonProfile.dosha)}
        </div>
        <div className={css.yoursText}>
          {moonDosha.characteristics}
        </div>
        <div className={css.yoursMeta}>
          {t('durationClass', { duration: duration(moonDosha.durationClass), action: moonDosha.keyAction })}
        </div>
      </div>

      {(Object.keys(doshas) as MedicalDosha[]).map(d => {
        const info = doshas[d]
        const active = info.nakshatraIndices.includes(birthNakIdx)
        return (
          <div key={d} className={cn(DOSHA_CLASS[d], css.box, css.dosha, active && css.doshaOn)}>
            <div className={css.doshaHead}>
              <span className={css.dcBold}>{nm(d)}{active ? ' ★' : ''}</span>
              <span className={css.doshaMeta}>{duration(info.durationClass)}</span>
            </div>
            <div className={css.doshaText}>{info.characteristics}</div>
            <div className={css.doshaAction}>{info.keyAction}</div>
            <div className={css.nakChips}>
              {info.nakshatraIndices.map(i => (
                <span key={i} className={cn(css.nak, i === birthNakIdx && css.nakOn)}>
                  {nm(NAKSHATRA_NAMES[i])}
                </span>
              ))}
            </div>
          </div>
        )
      })}
    </div>
  )
}

function BodyMapSection({
  birthNakIdx,
  indicators,
  chart,
}: {
  birthNakIdx: number
  indicators: MedicalIndicatorResult[]
  chart: ChartOutput
}) {
  const t = useTranslations('nakshatra.medical')
  const { profiles } = useMedicalReading()
  const nm = useNm()
  const moon = profiles[birthNakIdx]
  const highlights = useMemo<BodyHighlight[]>(() => {
    const out: BodyHighlight[] = []
    const asc = chart.lagnas.ascRashi
    for (const ind of indicators) {
      const rashi = ind.key === 'ascendant'
        ? asc
        : ind.planetId ? chart.grahas.find(g => g.id === ind.planetId)?.rashi : undefined
      if (rashi) out.push({ rashi, color: PRIORITY_COL[ind.priority], label: ind.label === '6th Lord' ? t('sixthLord') : nm(ind.label) })
    }
    out.push({ rashi: (((asc + 4) % 12) + 1) as Rashi, color: 'var(--rose)', label: t('sixthHouseSign') })
    return out
  }, [chart, indicators, nm, t])
  return (
    <div className={cn(css.col, css.gap75)}>
      <div className={cn(css.box, css.panel)}>
        <div className={cn(css.goldKicker, css.goldKickerWide)}>
          {t('kalapurusha')}
        </div>
        <KalapurushaBodyMap highlights={highlights} />
      </div>
      <div className={cn(css.box, css.panel)}>
        <div className={css.goldKicker}>
          {t('moonBody', { name: nm(moon.name) })}
        </div>
        <BodyBlock title={t('externalParts')} items={moon.externalBodyParts} />
        <BodyBlock title={t('internalOrgans')} items={moon.internalOrgans} />
        <BodyBlock title={t('glands')} items={moon.glandsSystems} />
      </div>

      {indicators.map(ind => (
        <div key={ind.key} className={cn(css.box, css.bodyInd)}>
          <div className={cn(PRIORITY_CLASS[ind.priority], css.bodyIndHead)}>
            {(ind.label === '6th Lord' ? t('sixthLord') : nm(ind.label))} · {nm(ind.nakshatraName)}
          </div>
          <div className={css.bodyIndParts}>
            {ind.profile.externalBodyParts.slice(0, 6).join(', ')}
            {ind.profile.externalBodyParts.length > 6 ? '…' : ''}
          </div>
          <div className={css.bodyIndReveals}>{ind.reveals}</div>
        </div>
      ))}

      <div className={cn(css.label, css.labelTop)}>
        {t('all27')}
      </div>
      <div className={css.tableWrap}>
        <table className={css.table}>
          <thead>
            <tr>
              {(t.raw('bodyHeaders') as string[]).map(h => (
                <th key={h} className={css.th}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {profiles.map((p, i) => {
              const birth = p.index === birthNakIdx
              return (
              <tr key={p.index} className={cn(birth ? css.rowBirth : i % 2 !== 0 && css.rowAlt)}>
                <td className={cn(css.td, css.tdName, birth && css.tdNameOn)}>
                  {nm(p.name)}
                </td>
                <td className={cn(css.td, css.tdText)}>
                  {[...p.externalBodyParts, ...p.glandsSystems].slice(0, 8).join(', ')}
                </td>
              </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function BodyBlock({ title, items }: { title: string; items: string[] }) {
  return (
    <div className={css.blockRow}>
      <div className={css.kicker}>{title}</div>
      <div className={css.chips}>
        {items.map(item => (
          <span key={item} className={css.bodyChip}>
            {item}
          </span>
        ))}
      </div>
    </div>
  )
}

function ReferenceSection() {
  const t = useTranslations('nakshatra.medical')
  const { profiles, doshas } = useMedicalReading()
  const nm = useNm()
  const duration = (en: string) => {
    const key = DURATION_KEY[en]
    return key ? t(`duration.${key}`) : en
  }
  return (
    <div className={cn(css.col, css.gap125)}>
      <RefTable
        title={t('refDiseases')}
        headers={t.raw('refDiseasesHeaders') as string[]}
        rows={profiles.map(p => [
          nm(p.name),
          [...p.primaryDiseases, ...p.additionalDiseases].join('; '),
        ])}
      />

      <RefTable
        title={t('refDeity')}
        headers={t.raw('refDeityHeaders') as string[]}
        rows={profiles.map(p => [
          nm(p.name),
          nm(p.deity),
          p.karmicHealing,
          p.keyTrigger ?? '—',
        ])}
      />

      <RefTable
        title={t('refFull')}
        headers={t.raw('refFullHeaders') as string[]}
        rows={profiles.map(p => [
          String(p.index + 1),
          nm(p.name),
          nm(p.dosha),
          p.primaryDiseases.join(', '),
          p.diseaseNature,
        ])}
      />

      <RefTable
        title={t('refDosha')}
        headers={t.raw('refDoshaHeaders') as string[]}
        rows={(Object.keys(doshas) as MedicalDosha[]).map(d => {
          const info = doshas[d]
          return [
            nm(d),
            duration(info.durationClass),
            String(info.nakshatraIndices.length),
            info.characteristics,
            info.keyAction,
          ]
        })}
      />
    </div>
  )
}

function RefTable({ title, headers, rows }: { title: string; headers: string[]; rows: string[][] }) {
  return (
    <div className={cn(css.col, css.gap45)}>
      <div className={css.label}>{title}</div>
      <div className={css.tableWrap}>
        <table className={cn(css.table, css.tableRef)}>
          <thead>
            <tr>
              {headers.map(h => (
                <th key={h} className={cn(css.th, css.nowrap)}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, i) => (
              <tr key={i} className={cn(i % 2 !== 0 && css.rowAlt)}>
                {row.map((cell, j) => (
                  <td key={j} className={cn(css.td, css.tdRef, j === 0 && css.tdFirst)}>
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
