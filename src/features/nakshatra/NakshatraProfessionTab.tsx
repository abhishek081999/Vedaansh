'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/nakshatra/NakshatraProfessionTab.tsx
//  Profession / career analysis for the Nakshatra workspace
// ─────────────────────────────────────────────────────────────

import { Link } from '@/i18n/navigation'
import React, { createContext, useContext, useState } from 'react'
import { useTranslations } from 'next-intl'
import { useLang } from '@/i18n/useLang'
import { termHi } from '@/i18n/jyotish'
import { Briefcase, Layers, Network, Compass, Lock } from 'lucide-react'
import type { ChartOutput, GrahaId, Rashi } from '@/types/astrology'
import { GRAHA_NAMES, NAKSHATRA_NAMES, RASHI_NAMES } from '@/types/astrology'
import { GANA_COL } from '@/features/planets/PlanetDetailCard'
import { Button } from '@/components/ui/primitives/Button'
import type {
  CareerGana,
  CareerIndicatorResult,
  NakshatraProfessionProfile,
  PadaCareerStyle,
} from '@/lib/engine/nakshatraProfession'
import type { NakshatraProfessionReading } from '@/lib/readings/nakshatra'
import { useReading } from '@/hooks/useReading'
import { ReadingPending } from '@/components/ui/patterns/ReadingPending'
import { cn } from '@/lib/ui/cn'
import styles from './NakshatraProfessionTab.module.css'

type Section = 'profile' | 'formula' | 'groups' | 'reference'

const SIGN_ABBR: Record<string, string> = { Sag: 'Sagittarius', Cap: 'Capricorn' }

function useNm() {
  const { hi } = useLang()
  return (en: string) => {
    if (!hi || !en) return en
    const one = (part: string) => termHi(SIGN_ABBR[part.trim()] ?? part.trim())
    return en.includes('/') ? en.split('/').map(one).join('/') : one(en)
  }
}

const SECTIONS: { id: Section; Icon: typeof Briefcase }[] = [
  { id: 'profile', Icon: Briefcase },
  { id: 'formula', Icon: Compass },
  { id: 'groups', Icon: Network },
  { id: 'reference', Icon: Layers },
]

const FREE_SECTIONS = new Set<Section>(['profile'])

/** The server-built reading (POST /api/readings/nakshatra), shared with the section components. */
const ReadingContext = createContext<NakshatraProfessionReading | null>(null)
function useProfessionReading(): NakshatraProfessionReading {
  const r = useContext(ReadingContext)
  if (!r) throw new Error('NakshatraProfessionTab reading missing')
  return r
}

const PRIORITY_COL: Record<string, string> = {
  PRIMARY: 'var(--gold)',
  SECONDARY: '#818cf8',
  TERTIARY: '#34d399',
}

export function NakshatraProfessionTab({
  chart,
  birthNakIdx,
  birthNakPada,
}: {
  chart: ChartOutput
  birthNakIdx: number
  birthNakPada: number
}) {
  const t = useTranslations('nakshatra.profession')
  const [section, setSection] = useState<Section>('profile')
  const [browseIdx, setBrowseIdx] = useState(birthNakIdx)

  // Built on the server for the plan in MongoDB (Free: the profile preview only).
  const res = useReading<NakshatraProfessionReading>('nakshatra', chart, { kind: 'profession' })
  const r = res.data
  if (!r) return <ReadingPending error={res.error} />

  const showFull = r.full
  const indicators = r.indicators
  const formula = r.formula
  const moonProfile = r.moonProfile
  const moonGroup = r.moonGroup
  const matchingCombos = r.matchingCombos
  const browseProfile = r.profiles[browseIdx] ?? moonProfile
  const moonPadaRashi = r.moonPadaRashi
  const moonPadaStyle = r.padaStyles[moonPadaRashi - 1]
  const primary = indicators[0]

  const visibleSections = showFull ? SECTIONS : SECTIONS.filter(s => FREE_SECTIONS.has(s.id))
  const selectSection = (id: Section) => {
    if (!showFull && !FREE_SECTIONS.has(id)) return
    setSection(id)
  }

  return (
    <ReadingContext.Provider value={r}>
    <div className={cn(styles.stack, styles.gap1)}>
      {!showFull && (
        <div className={styles.preview}>
          <div className={styles.previewText}>
            <Lock size={14} aria-hidden className={styles.lockIcon} />
            {t('freePreview')}
          </div>
          <Link href="/pricing" className={styles.plainLink}>
            <Button variant="primary" size="sm">{t('viewPlans')}</Button>
          </Link>
        </div>
      )}

      <p className={styles.intro}>
        {t('intro')}
      </p>

      <div
        className={cn('mobile-tab-scroll', styles.tabs)}
      >
        {visibleSections.map(({ id, Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => selectSection(id)}
            className={cn(styles.tab, section === id && styles.tabOn)}
          >
            <Icon size={12} strokeWidth={section === id ? 2.5 : 2} />
            <span className={styles.nowrap}>{t(`sections.${id}`)}</span>
          </button>
        ))}
        {!showFull && (
          <span className={styles.moreTabs}>
            <Lock size={11} aria-hidden /> {t('moreOnGold')}
          </span>
        )}
      </div>

      {section === 'profile' && (
        <ProfileSection
          indicators={indicators}
          moonProfile={moonProfile}
          birthNakPada={birthNakPada}
          moonPadaStyle={moonPadaStyle}
          moonPadaRashi={moonPadaRashi}
          moonGroup={moonGroup}
          primary={primary}
          matchingCombos={matchingCombos}
          browseIdx={browseIdx}
          setBrowseIdx={setBrowseIdx}
          browseProfile={browseProfile}
          showFull={showFull}
        />
      )}

      {showFull && section === 'formula' && <FormulaSection formula={formula} indicators={indicators} />}
      {showFull && section === 'groups' && <GroupsSection birthNakIdx={birthNakIdx} />}
      {showFull && section === 'reference' && <ReferenceSection />}
    </div>
    </ReadingContext.Provider>
  )
}

function ProfileSection({
  indicators,
  moonProfile,
  birthNakPada,
  moonPadaStyle,
  moonPadaRashi,
  moonGroup,
  primary,
  matchingCombos,
  browseIdx,
  setBrowseIdx,
  browseProfile,
  showFull,
}: {
  indicators: CareerIndicatorResult[]
  moonProfile: NakshatraProfessionProfile
  birthNakPada: number
  moonPadaStyle: PadaCareerStyle
  moonPadaRashi: Rashi
  moonGroup: NakshatraProfessionReading['moonGroup']
  primary: CareerIndicatorResult
  matchingCombos: NakshatraProfessionReading['matchingCombos']
  browseIdx: number
  setBrowseIdx: (n: number) => void
  browseProfile: NakshatraProfessionProfile
  showFull: boolean
}) {
  const t = useTranslations('nakshatra.profession')
  const { profiles } = useProfessionReading()
  const nm = useNm()
  const indicatorLabel = (label: string) => (label === '10th Lord' ? t('tenthLord') : nm(label))
  return (
    <div className={cn(styles.stack, styles.gap1)}>
      <div className={styles.indicatorGrid}>
        {indicators.map(ind => (
          <button
            key={ind.key}
            type="button"
            onClick={() => showFull && setBrowseIdx(ind.nakshatraIndex)}
            className={cn(styles.indicator, showFull && styles.indicatorLive)}
            style={{ border: `1px solid color-mix(in srgb, ${PRIORITY_COL[ind.priority]} 27%, transparent)` }}
          >
            <div className={styles.indicatorKicker} style={{ color: PRIORITY_COL[ind.priority] }}>
              {t(`priority.${ind.priority}`)} · {indicatorLabel(ind.label)}
            </div>
            <div className={styles.indicatorName}>
              {nm(ind.nakshatraName)}
            </div>
            <div className={styles.indicatorMeta}>
              {t('indicatorMeta', { planet: nm(ind.planetName), pada: ind.pada, rashi: nm(RASHI_NAMES[ind.padaRashi]) })}
            </div>
          </button>
        ))}
      </div>

      <ProfessionCard
        title={t('blueprintTitle')}
        subtitle={t('blueprintSub', { lord: nm(primary.planetName), nak: nm(primary.nakshatraName) })}
        accent="var(--gold)"
        profile={primary.profile}
        pada={primary.pada}
        padaRashi={primary.padaRashi}
        compact={!showFull}
      />

      {showFull ? (
        <>
          <ProfessionCard
            title={t('fulfillmentTitle')}
            subtitle={t('fulfillmentSub', { name: nm(moonProfile.name), pada: birthNakPada })}
            accent="#818cf8"
            profile={moonProfile}
            pada={birthNakPada}
            padaRashi={moonPadaRashi}
          />

          <div className={styles.padaBox}>
            <div className={styles.padaKicker}>
              {t('padaExecution', { rashi: nm(RASHI_NAMES[moonPadaRashi]) })}
            </div>
            <div className={styles.padaEnergy}>
              {moonPadaStyle.energy}
            </div>
            <div className={styles.padaText}>
              {moonPadaStyle.executionStyle}. {t('examples', { examples: moonPadaStyle.exampleProfessions })}
            </div>
          </div>

          {moonGroup && (
            <div className={cn(styles.box, styles.boxPad85)}>
              <div className={styles.groupKicker}>
                {t('functionalGroup', { label: t(`groups.${moonGroup.id}`) })}
              </div>
              <div className={styles.groupCore}>{moonGroup.coreFunction}</div>
              <div className={styles.groupEnv}>{moonGroup.bestEnvironments}</div>
            </div>
          )}

          <GanaPitfallCard gana={moonProfile.gana} />

          {matchingCombos.length > 0 && (
            <div className={cn(styles.stack, styles.gap45)}>
              <div className={styles.label}>
                {t('activeCombos')}
              </div>
              {matchingCombos.map(c => (
                <div key={`${c.planet}-${c.nakshatraIndex}`} className={cn(styles.box, styles.boxPad7)}>
                  <div className={styles.comboTitle}>
                    {t('inNak', { planet: nm(GRAHA_NAMES[c.planet]), nak: nm(NAKSHATRA_NAMES[c.nakshatraIndex]) })}
                  </div>
                  <div className={styles.comboExpr}>{c.expression}</div>
                  <div className={styles.comboNotes}>{c.notes}</div>
                </div>
              ))}
            </div>
          )}

          <div className={cn(styles.stack, styles.gap55)}>
            <div className={styles.browseHead}>
              <div className={styles.label}>
                {t('browseAll')}
              </div>
              <select
                value={browseIdx}
                onChange={e => setBrowseIdx(Number(e.target.value))}
                className={styles.browseSelect}
              >
                {profiles.map(p => (
                  <option key={p.index} value={p.index}>{p.index + 1}. {nm(p.name)}</option>
                ))}
              </select>
            </div>
            <ProfessionCard
              title={nm(browseProfile.name)}
              subtitle={t('browseSub', { lord: nm(GRAHA_NAMES[browseProfile.lord]), signs: nm(browseProfile.signs), gana: nm(browseProfile.gana) })}
              accent="var(--teal)"
              profile={browseProfile}
            />
          </div>
        </>
      ) : (
        <div className={styles.goldLock}>
          {t('goldLock')}
        </div>
      )}
    </div>
  )
}

function ProfessionCard({
  title,
  subtitle,
  accent,
  profile,
  pada,
  padaRashi,
  compact = false,
}: {
  title: string
  subtitle: string
  accent: string
  profile: NakshatraProfessionProfile
  pada?: number
  padaRashi?: Rashi
  compact?: boolean
}) {
  const t = useTranslations('nakshatra.profession')
  const { padaStyles } = useProfessionReading()
  const nm = useNm()
  const padaStyle = pada != null && padaRashi != null ? padaStyles[padaRashi - 1].executionStyle : ''
  const rows = [
    { key: 'coreMeaning', value: profile.coreMeaning },
    { key: 'workingStyle', value: profile.workingStyle },
    { key: 'hiddenPower', value: profile.hiddenPower },
    { key: 'bottomLine', value: profile.bottomLine },
    { key: 'pitfall', value: profile.pitfall },
  ] as const
  return (
    <div className={styles.card} style={{ border: `1px solid color-mix(in srgb, ${accent} 20%, transparent)`, borderLeft: `3px solid ${accent}` }}>
      <div className={styles.cardHead}>
        <div className={styles.cardTitle}>{title}</div>
        <div className={styles.cardSub}>{subtitle}</div>
        {pada != null && padaRashi != null && (
          <div className={styles.cardPada} style={{ color: accent }}>
            {t('padaLine', { pada, rashi: nm(RASHI_NAMES[padaRashi]), style: padaStyle })}
          </div>
        )}
      </div>
      <div className={cn(styles.fields, compact && styles.fieldsCompact)}>
        {(compact ? profile.careerFields.slice(0, 4) : profile.careerFields).map(f => (
          <span key={f} className={styles.field} style={{ background: `color-mix(in srgb, ${accent} 9%, transparent)`, border: `1px solid color-mix(in srgb, ${accent} 20%, transparent)` }}>
            {f}
          </span>
        ))}
        {compact && profile.careerFields.length > 4 && (
          <span className={styles.fieldMore}>{t('moreCount', { count: profile.careerFields.length - 4 })}</span>
        )}
      </div>
      {!compact && (
        <>
          <div className={styles.rows}>
            {rows.map(r => (
              <div key={r.key} className={styles.row}>
                <span className={styles.rowKey}>{t(`rows.${r.key}`)}</span>
                <span className={styles.rowVal}>{r.value}</span>
              </div>
            ))}
          </div>
          <div className={styles.cardFoot}>
            {t('gana')} · <span className={styles.bold} style={{ color: GANA_COL[profile.gana] }}>{nm(profile.gana)}</span>
            {' · '}{t('lord')} · <span className={styles.cGold}>{nm(GRAHA_NAMES[profile.lord])}</span>
          </div>
        </>
      )}
    </div>
  )
}

function GanaPitfallCard({ gana }: { gana: CareerGana }) {
  const t = useTranslations('nakshatra.profession')
  const info = useProfessionReading().ganaInfo[gana]
  return (
    <div className={styles.pitfall}>
      <div className={styles.pitfallKicker} style={{ color: GANA_COL[gana] }}>
        {t('ganaPitfall', { pitfall: info.pitfall })}
      </div>
      <div className={styles.pitfallDamage}>{info.pitfallDamage}</div>
      <div className={styles.pitfallFix}>{t('solution', { solution: info.solution })}</div>
    </div>
  )
}

function FormulaSection({
  formula,
  indicators,
}: {
  formula: NakshatraProfessionReading['formula']
  indicators: CareerIndicatorResult[]
}) {
  const t = useTranslations('nakshatra.profession')
  const { ashwiniPada } = useProfessionReading()
  const nm = useNm()
  const layerIds = ['l1', 'l2', 'l3', 'l4', 'l5'] as const
  const layerValues = [
    `${nm(formula.planetName)} = ${formula.planetSkill}`,
    `${nm(formula.nakshatraName)} = ${formula.nakshatraHow}`,
    formula.houseWhere,
    `${nm(formula.padaRashiName)} = ${formula.padaExecution}`,
    t('layers.l5.value'),
  ]

  return (
    <div className={cn(styles.stack, styles.gap75)}>
      <div className={styles.formula}>
        <div className={styles.formulaKicker}>{t('formulaResult')}</div>
        <div className={styles.formulaText}>{formula.summary}</div>
      </div>

      {layerIds.map((id, i) => (
        <div key={id} className={styles.box}>
          <div className={styles.layerHead}>
            <span className={styles.layerName}>{t(`layers.${id}.name`)} · {t(`layers.${id}.component`)}</span>
            <span className={styles.layerQ}>{t(`layers.${id}.question`)}</span>
          </div>
          <div className={styles.layerValue}>{layerValues[i]}</div>
        </div>
      ))}

      <div className={cn(styles.stack, styles.gap45)}>
        <div className={styles.label}>{t('threeIndicators')}</div>
        {indicators.map(ind => (
          <div key={ind.key} className={cn(styles.box, styles.boxPad7)}>
            <div className={styles.indKicker} style={{ color: PRIORITY_COL[ind.priority] }}>{t(`priority.${ind.priority}`)} · {ind.label === '10th Lord' ? t('tenthLord') : nm(ind.label)}</div>
            <div className={styles.indReveals}>{ind.reveals}</div>
            <div className={styles.indPower}>
              {t('inNakPower', { planet: nm(ind.planetName), nak: nm(ind.nakshatraName), power: ind.profile.hiddenPower })}
            </div>
          </div>
        ))}
      </div>

      {indicators[0].nakshatraIndex === 0 && (
        <div className={cn(styles.stack, styles.gap4)}>
          <div className={styles.label}>{t('ashwiniExample')}</div>
          {ashwiniPada.map(p => (
            <div key={p.pada} className={cn(styles.box, styles.boxSmall)}>
              <strong className={styles.ashTitle}>{t('ashwiniPada', { pada: p.pada, navamsa: nm(p.navamsa) })}</strong>
              <div className={styles.ashCombo}>{p.combo}</div>
              <div className={styles.ashExpr}>{p.expression} — {p.roles}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function GroupsSection({ birthNakIdx }: { birthNakIdx: number }) {
  const t = useTranslations('nakshatra.profession')
  const { groups, lordChain, ganaInfo } = useProfessionReading()
  const nm = useNm()
  return (
    <div className={cn(styles.stack, styles.gap1)}>
      <div className={cn(styles.stack, styles.gap5)}>
        <div className={styles.label}>{t('groupings')}</div>
        {groups.map(g => {
          const active = g.nakshatraIndices.includes(birthNakIdx)
          return (
            <div
              key={g.id}
              className={cn(styles.groupBox, active && styles.groupBoxActive)}
            >
              <div className={styles.groupHead}>
                <span className={cn(styles.groupName, active && styles.groupNameActive)}>
                  {t(`groups.${g.id}`)}{active ? ' ★' : ''}
                </span>
                <span className={styles.groupNaks}>
                  {g.nakshatraIndices.map(i => nm(NAKSHATRA_NAMES[i])).join(', ')}
                </span>
              </div>
              <div className={styles.groupFn}>{g.coreFunction}</div>
              <div className={styles.groupEnvSmall}>{g.bestEnvironments}</div>
            </div>
          )
        })}
      </div>

      <div className={cn(styles.stack, styles.gap5)}>
        <div className={styles.label}>{t('ganaClass')}</div>
        {(['Deva', 'Manushya', 'Rakshasa'] as CareerGana[]).map(g => {
          const info = ganaInfo[g]
          return (
            <div key={g} className={styles.box}>
              <div className={styles.ganaName} style={{ color: GANA_COL[g] }}>{nm(g)}</div>
              <div className={styles.ganaTheme}>{info.theme}</div>
              <div className={styles.ganaStrength}>{t('strength', { value: info.strength })}</div>
              <div className={styles.ganaPitfall}>{t('pitfallLine', { pitfall: info.pitfall, damage: info.pitfallDamage })}</div>
              <div className={styles.ganaFix}>{t('fix', { value: info.solution })}</div>
            </div>
          )
        })}
      </div>

      <div className={cn(styles.stack, styles.gap45)}>
        <div className={styles.label}>{t('lordChain')}</div>
        {lordChain.map(row => (
          <div key={row.lord} className={cn(styles.box, styles.boxSmall)}>
            <span className={styles.chainLord}>{nm(GRAHA_NAMES[row.lord])}</span>
            {' · '}
            <span className={styles.chainNaks}>{row.nakshatraIndices.map(i => nm(NAKSHATRA_NAMES[i])).join(', ')}</span>
            <div className={styles.chainMeaning}>{row.meaning}</div>
          </div>
        ))}
      </div>
    </div>
  )
}

function ReferenceSection() {
  const t = useTranslations('nakshatra.profession')
  const r = useProfessionReading()
  const nm = useNm()
  return (
    <div className={cn(styles.stack, styles.gap125)}>
      <RefTable
        title={t('refPlanet')}
        headers={t.raw('refPlanetHeaders') as string[]}
        rows={r.planetSkills.map(p => [nm(GRAHA_NAMES[p.planet]), p.skill, p.positive, p.ifWeak])}
      />

      <RefTable
        title={t('refCombos')}
        headers={t.raw('refCombosHeaders') as string[]}
        rows={r.combos.map(c => [
          nm(GRAHA_NAMES[c.planet]),
          c.skill,
          nm(NAKSHATRA_NAMES[c.nakshatraIndex]),
          c.expression,
          c.notes,
        ])}
      />

      <RefTable
        title={t('refDiagnosis')}
        headers={t.raw('refDiagnosisHeaders') as string[]}
        rows={r.diagnosis.map(r => [
          nm(NAKSHATRA_NAMES[r.nakshatraIndex]),
          r.behaviorStyle,
          r.careerDirection,
        ])}
      />

      <RefTable
        title={t('refPada')}
        headers={t.raw('refPadaHeaders') as string[]}
        rows={r.padaStyles.map(s => [nm(RASHI_NAMES[s.rashi]), s.energy, s.executionStyle, s.exampleProfessions])}
      />

      <RefTable
        title={t('refAries')}
        headers={t.raw('refAriesHeaders') as string[]}
        rows={r.ariesPada.map(r => [
          nm(NAKSHATRA_NAMES[r.nakshatraIndex]),
          r.base,
          r.ariesAdds,
          r.expression,
        ])}
      />

      <RefTable
        title={t('refAll')}
        headers={t.raw('refAllHeaders') as string[]}
        rows={r.profiles.map(p => {
          return [
            String(p.index + 1),
            nm(p.name),
            nm(GRAHA_NAMES[p.lord as GrahaId]),
            nm(p.gana),
            p.hiddenPower,
            p.careerFields.join(', '),
          ]
        })}
      />
    </div>
  )
}

function RefTable({ title, headers, rows }: { title: string; headers: string[]; rows: string[][] }) {
  return (
    <div className={cn(styles.stack, styles.gap45)}>
      <div className={styles.label}>{title}</div>
      <div className={styles.tableWrap}>
        <table className={styles.table}>
          <thead>
            <tr>
              {headers.map(h => (
                <th key={h} className={styles.th}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, i) => (
              <tr key={i} className={i % 2 === 0 ? styles.tr : styles.trAlt}>
                {row.map((cell, j) => (
                  <td key={j} className={cn(styles.td, j === 0 && styles.tdFirst)}>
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
