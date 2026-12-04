'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/planets/MercuryAnalysisPanel.tsx
//  Budha: karakatva, houses, combust/vakri, mythology, remedies
//  Free overview · Gold+ full sections
// ─────────────────────────────────────────────────────────────

import { Link } from '@/i18n/navigation'
import React, { useState } from 'react'
import clsx from 'clsx'
import {
  BookOpen,
  Brain,
  Home,
  Lock,
  MessageSquare,
  ScrollText,
  Sparkles,
  Waves,
} from 'lucide-react'
import type { ChartOutput, UserPlan } from '@/types/astrology'
import type { PlanetReading } from '@/lib/readings/planets'
import { useReading } from '@/hooks/useReading'
import { ReadingPending } from '@/components/ui/patterns/ReadingPending'
import { ClassicalNotesList } from '@/components/ui/ClassicalNotesList'
import { PlanGate } from '@/components/ui/patterns/PlanGate'
import { Button } from '@/components/ui/primitives/Button'
import { GrahaProfileHeader } from '@/features/planets/GrahaProfileHeader'
import { PlanetKitScope, LayerStack, FlagRow, FlagCard, Pill, Card, Label } from '@/features/planets/planetAnalysisKit'
import { useTranslations } from 'next-intl'
import { useLang } from '@/i18n/useLang'
import { dignityHi } from '@/lib/engine/locale/planetsA.util'
import styles from './planetPanel.module.css'

type SubTab = 'overview' | 'foundations' | 'classical' | 'houses' | 'conditions' | 'remedies'
type ClassicalView = 'mixed' | 'natal' | 'houses' | 'signs'

const SUB_TABS: { id: SubTab; label: string; Icon: typeof Brain; free?: boolean }[] = [
  { id: 'overview', label: 'Overview', Icon: Brain, free: true },
  { id: 'foundations', label: 'Karakatva & Nature', Icon: Sparkles },
  { id: 'classical', label: 'Classical', Icon: ScrollText },
  { id: 'houses', label: 'House Focus', Icon: Home },
  { id: 'conditions', label: 'Combust & Vakri', Icon: Waves },
  { id: 'remedies', label: 'Remedies', Icon: BookOpen },
]

interface MercuryAnalysisPanelProps {
  chart: ChartOutput
  userPlan?: UserPlan
}

export function MercuryAnalysisPanel(props: MercuryAnalysisPanelProps) {
  return (
    <PlanetKitScope ns="planetsA.common" badge={true} quietNotes={false}>
      <MercuryAnalysisBody {...props} />
    </PlanetKitScope>
  )
}

function MercuryAnalysisBody({ chart }: MercuryAnalysisPanelProps) {
  const [sub, setSub] = useState<SubTab>('overview')
  const [classicalView, setClassicalView] = useState<ClassicalView>('mixed')
  const t = useTranslations('planetsA.mercury')
  const c = useTranslations('planetsA.common')
  const { hi } = useLang()
  // Built on the server for the plan in MongoDB (Free: overview fields only).
  const res = useReading<PlanetReading<'mercury'>>('planet', chart, { planet: 'mercury' })
  const showFull = res.data?.full ?? false
  const data = res.data?.data ?? null

  if (!res.data) return <ReadingPending error={res.error} />

  if (!data) {
    return (
      <div className={styles.empty}>
        {t('unavailable')}
      </div>
    )
  }

  const select = (id: SubTab) => {
    if (!showFull && id !== 'overview') return
    setSub(id)
  }

  const m = data.mercury

  return (
    <div className={styles.section}>
      <GrahaProfileHeader chart={chart} id="Me" />
      {!showFull && (
        <div className={styles.preview}>
          <div className={styles.previewText}>
            <Lock size={14} aria-hidden className={styles.previewLock} />
            {t('freeNote')}
          </div>
          <Link href="/pricing" className={styles.plainLink}>
            <Button variant="primary" size="sm">{c('viewPlans')}</Button>
          </Link>
        </div>
      )}

      <div className={styles.pillRow}>
        <Pill gold>{m.rashiName} · {c('houseShort', { n: m.house })}</Pill>
        <Pill>{m.nakshatraName} {c('padaShort', { n: m.pada })}</Pill>
        <Pill>{hi ? dignityHi(m.dignity) : m.dignity.replace('_', ' ')}</Pill>
        {m.ownSign && <Pill gold>{t('ownSign')}</Pill>}
        {m.exalted && <Pill gold>{t('exalted')}</Pill>}
        {m.debilitated && <Pill warn>{t('debilitated')}</Pill>}
        {m.isRetro && <Pill warn>{c('retro')}</Pill>}
        {m.isCombust && <Pill warn>{c('combust')}</Pill>}
        {data.bothFlag.active && <Pill warn>{t('bothPill')}</Pill>}
        {data.inProblematicHouse && <Pill warn>{t('watched')}</Pill>}
        {data.companions.length > 0 && (
          <Pill>{t('yutiPill', { list: data.companions.map(cp => cp.name).join(', ') })}</Pill>
        )}
      </div>

      <div
        className={clsx('mobile-tab-scroll', styles.tabBar)}
        role="tablist"
        aria-label={t('sectionsAria')}
      >
        {SUB_TABS.map(tab => {
          const locked = !showFull && !tab.free
          const active = sub === tab.id
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              disabled={locked}
              onClick={() => select(tab.id)}
              className={clsx(styles.tab, active && styles.tabActive, locked && styles.tabLocked)}
            >
              <tab.Icon size={13} aria-hidden />
              {t(`tab_${tab.id}`)}
              {locked && <Lock size={11} aria-hidden />}
            </button>
          )
        })}
      </div>

      {sub === 'overview' && (
        <div className={styles.section}>
          <Card>
            <Label>{t('natalMercury', { n: data.houseFocus.house })}</Label>
            <div className={styles.houseTitle}>
              {data.houseFocus.title}
            </div>
            <div className={styles.themeRow}>
              {data.houseFocus.themes.map(th => <Pill key={th}>{th}</Pill>)}
              <Pill warn={data.houseFocus.difficulty === 'problematic' || data.houseFocus.difficulty === 'most_problematic'}>
                {t(`diff_${data.houseFocus.difficulty}`)}
              </Pill>
            </div>
            <ul className={clsx(styles.list, styles.houseNotes)}>
              {data.houseFocus.notes.map(n => <li key={n}>{n}</li>)}
            </ul>
          </Card>

          <Card>
            <Label>{t('oneLine')}</Label>
            <p className={clsx(styles.body, styles.bodyRelaxed, styles.oneLiner)}>
              {data.oneLiner}
            </p>
          </Card>

          <Card>
            <Label>{t('company')}</Label>
            <p className={styles.body}>
              {data.companionNote}
            </p>
          </Card>

          <Card>
            <Label>{c('quickFlags')}</Label>
            <FlagRow flag={data.retroFlag} />
            <FlagRow flag={data.combustFlag} />
            <FlagRow flag={data.bothFlag} />
            <FlagRow flag={data.moonEnemyFlag} />
            {data.houseCaution && <FlagRow flag={data.houseCaution} />}
            <FlagRow flag={data.twelfthPastLife} />
          </Card>

          <Card>
            <Label>{c('mixedTeaserLabel')}</Label>
            <p className={styles.leadSmall}>
              {c('mixedTeaserLayers')}{hi ? ` · ${c('classicalEnNote')}` : ''}
            </p>
            {data.classical.natalMixed ? (
              <LayerStack
                layers={data.classical.natalMixed.layers.slice(0, showFull ? 99 : 4)}
                compact
              />
            ) : (
              <ClassicalNotesList
                title={t('housesClassics')}
                notes={data.classical.natalHouseClassical.slice(0, 2)}
              />
            )}
            {!showFull && (
              <div className={styles.lockedHint}>
                <Lock size={12} aria-hidden /> {c('mixedGold')}
              </div>
            )}
          </Card>

          <Card>
            <Label>{c('naturalAge', { n: data.naturalAge })}</Label>
            <p className={styles.body}>
              {data.naturalAgeNote}
            </p>
          </Card>

          {!showFull && (
            <PlanGate userPlan="free" required="gold" featureName={t('gateFeature')}>
              <div className={styles.gateBox}>
                <div className={styles.gateTitle}>{c('lockedFree')}</div>
                <div className={styles.gateText}>
                  {t('lockedList')}
                </div>
              </div>
            </PlanGate>
          )}
        </div>
      )}

      {showFull && sub === 'classical' && (
        <div className={styles.sectionTight}>
          <div
            className={styles.viewBar}
            role="tablist"
            aria-label={c('classicalAria')}
          >
            {([
              { id: 'mixed' as const, label: c('viewMixed') },
              { id: 'natal' as const, label: c('viewNatal') },
              { id: 'houses' as const, label: c('viewHouses') },
              { id: 'signs' as const, label: c('viewSigns') },
            ]).map(v => (
              <button
                key={v.id}
                type="button"
                role="tab"
                aria-selected={classicalView === v.id}
                onClick={() => setClassicalView(v.id)}
                className={clsx(styles.viewTab, classicalView === v.id && styles.tabActive)}
              >
                {v.label}
              </button>
            ))}
          </div>

          {classicalView === 'mixed' && data.classical.natalMixed && (
            <>
              <p className={styles.intro}>
                {t('mixedIntro', { sign: m.rashiName, n: m.house })}{hi ? ` ${c('classicalEnNote')}` : ''}
              </p>
              <Card>
                <Label>{c('blended')}</Label>
                <p className={styles.blended}>
                  {data.classical.natalMixed.blendedSummary.slice(0, 520)}
                  {data.classical.natalMixed.blendedSummary.length > 520 ? '…' : ''}
                </p>
              </Card>
              <LayerStack layers={data.classical.natalMixed.layers} />
            </>
          )}

          {classicalView === 'natal' && (
            <>
              <Card>
                <Label>{c('platformHouse', { n: m.house })}</Label>
                <p className={clsx(styles.body, styles.bodyRelaxed)}>
                  {data.classical.platformNatalHouseFull ?? '—'}
                </p>
              </Card>
              <ClassicalNotesList
                title={t('classicalHouse', { n: m.house })}
                notes={data.classical.natalHouseClassical}
              />
              <Card>
                <Label>{c('platformSign', { sign: m.rashiName })}</Label>
                <p className={clsx(styles.body, styles.bodyRelaxed)}>
                  {data.classical.platformNatalSignFull ?? '—'}
                </p>
              </Card>
              <ClassicalNotesList
                title={t('classicalSign', { sign: m.rashiName })}
                notes={data.classical.natalSignClassical}
              />
              {data.classical.vakriAst.length > 0 && (
                <ClassicalNotesList title={t('vakriAst')} notes={data.classical.vakriAst} />
              )}
            </>
          )}

          {classicalView === 'houses' && (
            <>
              <p className={styles.intro}>
                {t('housesShort')}
              </p>
              {data.classical.allHouses.map(h => (
                <div
                  key={h.house}
                  className={clsx(styles.catalogItem, h.isNatal && styles.catalogItemNatal)}
                >
                  <div className={clsx(styles.catalogTitle, h.isNatal && styles.natalText)}>
                    {c('house', { n: h.house })}
                    {h.isNatal && <span className={styles.natalTag}>{c('natal')}</span>}
                  </div>
                  <LayerStack layers={h.mixedLayers} compact={!h.isNatal} />
                </div>
              ))}
            </>
          )}

          {classicalView === 'signs' && (
            <>
              <p className={styles.intro}>
                {t('signsShort')}
              </p>
              {data.classical.allSigns.map(s => (
                <div
                  key={s.rashi}
                  className={clsx(styles.catalogItem, s.isNatal && styles.catalogItemNatal)}
                >
                  <div className={clsx(styles.catalogTitle, s.isNatal && styles.natalText)}>
                    {s.rashiName}
                    {s.isNatal && <span className={styles.natalTag}>{c('natal')}</span>}
                  </div>
                  <LayerStack layers={s.mixedLayers} compact={!s.isNatal} />
                </div>
              ))}
            </>
          )}
        </div>
      )}

      {showFull && sub === 'foundations' && (
        <div className={styles.sectionTight}>
          <Card>
            <Label>{t('nature')}</Label>
            <ul className={styles.list}>
              {data.nature.map(n => <li key={n}>{n}</li>)}
            </ul>
          </Card>

          <Card>
            <Label>{t('needsSupport')}</Label>
            <ul className={styles.list}>
              {data.needsSupport.map(n => <li key={n}>{n}</li>)}
            </ul>
          </Card>

          {data.karakatva.map(g => (
            <Card key={g.category}>
              <Label>{g.category}</Label>
              <ul className={styles.list}>
                {g.items.map(i => <li key={i}>{i}</li>)}
              </ul>
            </Card>
          ))}

          {data.medical.map(g => (
            <Card key={g.category}>
              <Label>{g.category}</Label>
              <ul className={styles.list}>
                {g.items.map(i => <li key={i}>{i}</li>)}
              </ul>
            </Card>
          ))}

          <Card>
            <Label>{t('vedicRoles')}</Label>
            {data.vedicRoles.map(v => (
              <div key={v.veda} className={clsx(styles.row, styles.rowTight)}>
                <strong className={styles.gold}>{v.veda}</strong>
                {' — '}{v.role}
              </div>
            ))}
          </Card>

          <Card>
            <Label>{t('relationships')}</Label>
            <p className={styles.body}>
              {t('enemy')} <strong className={styles.gold}>{data.relationships.enemy}</strong>
              {t('neutrals', { list: data.relationships.neutrals.join(', ') })}
            </p>
            <p className={styles.subNote}>
              {data.relationships.note}
            </p>
          </Card>

          <Card>
            <Label>{t('languages')}</Label>
            <p className={styles.body}>
              {data.languagesNote}
            </p>
          </Card>

          <Card>
            <Label>{c('professions')}</Label>
            <ul className={styles.list}>
              {data.professions.map(p => <li key={p}>{p}</li>)}
            </ul>
          </Card>

          <Card>
            <Label>{c('summaryAttrs')}</Label>
            <div className={styles.attrGrid}>
              {data.summaryAttrs.map(a => (
                <div key={a.label} className={styles.attr}>
                  <div className={styles.attrLabel}>
                    {a.label}
                  </div>
                  <div className={styles.attrValue}>{a.value}</div>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}

      {showFull && sub === 'houses' && (
        <div className={styles.sectionTight}>
          <Card>
            <Label>{t('natalHouseFocus')}</Label>
            <div className={styles.focusTitle}>
              {data.houseFocus.title}
            </div>
            <ul className={clsx(styles.list, styles.focusNotes)}>
              {data.houseFocus.notes.map(n => <li key={n}>{n}</li>)}
            </ul>
          </Card>

          <Card>
            <Label>{t('problematic')}</Label>
            <p className={styles.body}>
              {t('problematicText', { n: m.house })}
              {data.inProblematicHouse ? t('watchedYes') : t('watchedNo')}
            </p>
          </Card>

          {data.allHouseFocus.map(hf => (
            <div
              key={hf.house}
              className={clsx(styles.catalogItem, hf.house === m.house && styles.catalogItemNatal)}
            >
              <div className={clsx(styles.catalogTitle, styles.catalogTitleTight, hf.house === m.house && styles.natalText)}>
                {hf.title}
                {hf.house === m.house && <span className={styles.natalTag}>{c('natal')}</span>}
              </div>
              <div className={styles.themeRowBelow}>
                {hf.themes.map(th => <Pill key={th}>{th}</Pill>)}
                <Pill warn={hf.difficulty === 'problematic' || hf.difficulty === 'most_problematic'}>
                  {t(`diff_${hf.difficulty}`)}
                </Pill>
              </div>
              <ul className={styles.list}>
                {(hf.house === m.house ? hf.notes : hf.notes.slice(0, 2)).map(n => <li key={n}>{n}</li>)}
              </ul>
            </div>
          ))}

          <Card>
            <Label>{t('companions')}</Label>
            {data.companions.length === 0 ? (
              <p className={styles.noYuti}>{t('noYuti')}</p>
            ) : (
              <ul className={styles.list}>
                {data.companions.map(c => (
                  <li key={c.id}>
                    {c.name} · {c.sepDeg.toFixed(1)}°
                    {c.sameSign ? t('sameSign') : ''}
                  </li>
                ))}
              </ul>
            )}
            <p className={styles.afterNote}>
              {data.companionNote}
            </p>
          </Card>
        </div>
      )}

      {showFull && sub === 'conditions' && (
        <div className={styles.sectionTight}>
          <FlagCard flag={data.combustFlag} />
          <FlagCard flag={data.retroFlag} />
          <FlagCard flag={data.bothFlag} />

          <Card>
            <Label>{t('combustCard')}</Label>
            <div className={styles.iconHead}>
              <MessageSquare size={14} aria-hidden className={styles.gold} />
              <span className={styles.iconHeadTitle}>{t('astaBudha')}</span>
            </div>
            <div className={clsx(styles.effectLabel, styles.effectLabelFirst, styles.negative)}>{t('challenges')}</div>
            <ul className={styles.list}>
              {data.combustEffects.negatives.map(n => <li key={n}>{n}</li>)}
            </ul>
            <div className={clsx(styles.effectLabel, styles.positive)}>{t('hiddenStrengths')}</div>
            <ul className={styles.list}>
              {data.combustEffects.positives.map(n => <li key={n}>{n}</li>)}
            </ul>
          </Card>

          <Card>
            <Label>{t('retroCard')}</Label>
            <div className={clsx(styles.effectLabel, styles.effectLabelFirst, styles.negative)}>{t('challenges')}</div>
            <ul className={styles.list}>
              {data.retroEffects.negatives.map(n => <li key={n}>{n}</li>)}
            </ul>
            <div className={clsx(styles.effectLabel, styles.positive)}>{t('strengths')}</div>
            <ul className={styles.list}>
              {data.retroEffects.positives.map(n => <li key={n}>{n}</li>)}
            </ul>
          </Card>

          <Card>
            <Label>{t('bothCard')}</Label>
            <div className={clsx(styles.effectLabel, styles.effectLabelFirst, styles.negative)}>{t('intensified')}</div>
            <ul className={styles.list}>
              {data.bothEffects.negatives.map(n => <li key={n}>{n}</li>)}
            </ul>
            <div className={clsx(styles.effectLabel, styles.positive)}>{t('overlooked')}</div>
            <ul className={styles.list}>
              {data.bothEffects.positives.map(n => <li key={n}>{n}</li>)}
            </ul>
          </Card>

          <FlagCard flag={data.twelfthPastLife} />
          <FlagCard flag={data.moonEnemyFlag} />

          {(m.nearExaltPeak || m.nearDebilPeak) && (
            <Card>
              <Label>{t('degreePeak')}</Label>
              <p className={styles.body}>
                {m.nearExaltPeak
                  ? t('nearExalt')
                  : t('nearDebil')}
              </p>
            </Card>
          )}
        </div>
      )}

      {showFull && sub === 'remedies' && (
        <div className={styles.sectionTight}>
          <Card>
            <Label>{c('remedies')}</Label>
            <ul className={clsx(styles.list, styles.listLoose)}>
              {data.remedies.map(r => <li key={r}>{r}</li>)}
            </ul>
            <p className={styles.noteSpaced}>
              {data.rudrakshaNote}
            </p>
          </Card>

          <Card>
            <Label>{c('mythology')}</Label>
            <ul className={clsx(styles.list, styles.listLoose)}>
              {data.mythology.map(r => <li key={r}>{r}</li>)}
            </ul>
          </Card>

          <Card>
            <Label>{t('curses')}</Label>
            <ul className={clsx(styles.list, styles.listLoose)}>
              {data.curses.map(c => <li key={c}>{c}</li>)}
            </ul>
          </Card>

          <Card>
            <Label>{c('caveats')}</Label>
            <ul className={clsx(styles.list, styles.listLoose)}>
              {data.caveats.map(c => <li key={c}>{c}</li>)}
            </ul>
          </Card>

          <Card>
            <Label>{c('methodology')}</Label>
            <ul className={clsx(styles.list, styles.listLoose)}>
              {data.methodology.map(mth => <li key={mth}>{mth}</li>)}
            </ul>
            <div className={styles.footer}>
              <BookOpen size={12} aria-hidden />
              {t('sourceLine')}
            </div>
          </Card>
        </div>
      )}
    </div>
  )
}
