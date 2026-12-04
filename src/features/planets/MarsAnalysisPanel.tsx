'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/planets/MarsAnalysisPanel.tsx
//  Mangala: karakatva, aspects, kalas, Mars–Ketu, remedies
//  Free overview · Gold+ full sections
// ─────────────────────────────────────────────────────────────

import { Link } from '@/i18n/navigation'
import React, { useState } from 'react'
import clsx from 'clsx'
import {
  Activity,
  BookOpen,
  Flame,
  Lock,
  ScrollText,
  Shield,
  Sparkles,
  Swords,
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

type SubTab = 'overview' | 'foundations' | 'classical' | 'aspects' | 'ketu' | 'remedies'
type ClassicalView = 'mixed' | 'natal' | 'houses' | 'signs'

const SUB_TABS: { id: SubTab; label: string; Icon: typeof Swords; free?: boolean }[] = [
  { id: 'overview', label: 'tab_overview', Icon: Swords, free: true },
  { id: 'foundations', label: 'tab_foundations', Icon: Sparkles },
  { id: 'classical', label: 'tab_classical', Icon: ScrollText },
  { id: 'aspects', label: 'tab_aspects', Icon: Shield },
  { id: 'ketu', label: 'tab_ketu', Icon: Flame },
  { id: 'remedies', label: 'tab_remedies', Icon: BookOpen },
]

interface MarsAnalysisPanelProps {
  chart: ChartOutput
  userPlan?: UserPlan
}

export function MarsAnalysisPanel(props: MarsAnalysisPanelProps) {
  return (
    <PlanetKitScope ns="planetsA.common" badge={true} quietNotes={false}>
      <MarsAnalysisBody {...props} />
    </PlanetKitScope>
  )
}

function MarsAnalysisBody({ chart }: MarsAnalysisPanelProps) {
  const [sub, setSub] = useState<SubTab>('overview')
  const [classicalView, setClassicalView] = useState<ClassicalView>('mixed')
  const t = useTranslations('planetsA.mars')
  const c = useTranslations('planetsA.common')
  const { hi } = useLang()
  // Built on the server for the plan in MongoDB (Free: overview fields only).
  const res = useReading<PlanetReading<'mars'>>('planet', chart, { planet: 'mars' })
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

  const m = data.mars

  return (
    <div className={styles.section}>
      <GrahaProfileHeader chart={chart} id="Ma" />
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
        {data.upachaya.inUpachaya && <Pill gold>{t('upachaya')}</Pill>}
        {m.isRetro && <Pill warn>{c('retro')}</Pill>}
        {m.isCombust && <Pill warn>{c('combust')}</Pill>}
        {data.marsKetu.active && (
          <Pill warn>
            {t('marsKetu')}
            {data.marsKetu.placementTone === 'constructive' ? t('constructive') : ''}
            {data.marsKetu.placementTone === 'intense' ? t('intense') : ''}
          </Pill>
        )}
        {data.functionalMaleficCaution.active && <Pill warn>{t('functionalCaution')}</Pill>}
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
              {t(tab.label)}
              {locked && <Lock size={11} aria-hidden />}
            </button>
          )
        })}
      </div>

      {sub === 'overview' && (
        <div className={styles.section}>
          <Card>
            <Label>{t('natalMars', { n: data.houseFocus.house })}</Label>
            <div className={styles.houseTitle}>
              {data.houseFocus.title}
            </div>
            <div className={styles.themeRow}>
              {data.houseFocus.themes.map(th => <Pill key={th}>{th}</Pill>)}
            </div>
            <ul className={clsx(styles.list, styles.houseNotes)}>
              {data.houseFocus.notes.map(n => <li key={n}>{n}</li>)}
            </ul>
          </Card>

          <Card>
            <Label>{t('upachayaActivity')}</Label>
            <p className={styles.body}>
              {data.upachaya.detail}
            </p>
            <p className={styles.afterNoteLarge}>
              {data.activityNote}
            </p>
            <p className={styles.afterNoteLarge}>
              {data.manglikPositive}
            </p>
          </Card>

          <Card>
            <Label>{c('quickFlags')}</Label>
            <FlagRow flag={data.retroFlag} />
            <FlagRow flag={data.combustFlag} />
            {data.bothLimited && (
              <p className={styles.warnNote}>
                {c('bothLimited')}
              </p>
            )}
            {data.houseCaution && <FlagRow flag={data.houseCaution} />}
            <FlagRow flag={data.functionalMaleficCaution} />
          </Card>

          <Card>
            <Label>{c('aspectsFrom', { n: m.house })}</Label>
            <p className={styles.lead}>
              {data.aspectOverview}
            </p>
            {data.aspects.map(a => (
              <div key={a.span} className={clsx(styles.row, styles.rowTight)}>
                <strong className={styles.gold}>{a.span}→{c('houseShort', { n: a.targetHouse })}</strong>
                {' — '}{a.teaching.meaning}
              </div>
            ))}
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
                {t('mixedIntro', { sign: m.rashiName, n: m.house })}
                {hi ? ` ${c('classicalEnNote')}` : ''}
              </p>
              <Card>
                <Label>{c('blended')}</Label>
                <p className={styles.blended}>
                  {data.classical.natalMixed.blendedSummary.slice(0, 520)}
                  {data.classical.natalMixed.blendedSummary.length > 520 ? '…' : ''}
                </p>
              </Card>
              <LayerStack layers={data.classical.natalMixed.layers} />
              <ClassicalNotesList
                title={c('specialAspects')}
                notes={data.classical.aspectOverviewClassical}
              />
              <ClassicalNotesList
                title={c('aspectLandings')}
                notes={data.classical.aspectTeachings}
              />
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
              <ClassicalNotesList
                title={c('specialAspects')}
                notes={data.classical.aspectOverviewClassical}
              />
              <ClassicalNotesList
                title={c('aspectLandings')}
                notes={data.classical.aspectTeachings}
              />
            </>
          )}

          {classicalView === 'houses' && (
            <>
              <p className={styles.intro}>
                {c('housesMixedIntro')}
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
                {c('signsMixedIntro')}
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
            <Label>{t('distinctions')}</Label>
            <ul className={styles.list}>
              {data.distinctions.map(d => <li key={d}>{d}</li>)}
            </ul>
            <p className={styles.mutedSpaced}>
              {data.signDualityNote}
            </p>
          </Card>

          {data.karakatva.map(g => (
            <Card key={g.category}>
              <Label>{g.category}</Label>
              <ul className={styles.list}>
                {g.items.map(i => <li key={i}>{i}</li>)}
              </ul>
            </Card>
          ))}

          <Card>
            <Label>{t('sports')}</Label>
            <div className={styles.iconHead}>
              <Activity size={14} aria-hidden className={styles.gold} />
              <span className={styles.iconHeadTitle}>{t('physicalSports')}</span>
            </div>
            <ul className={styles.list}>
              {data.sports.map(s => <li key={s}>{s}</li>)}
            </ul>
            <p className={styles.afterNote}>
              {data.strengthVsCardio}
            </p>
          </Card>

          <Card>
            <Label>{t('fourKalas')}</Label>
            <div className={styles.cardGrid}>
              {data.kalas.map(k => (
                <div
                  key={k.id}
                  className={styles.kalaItem}
                >
                  <div className={styles.aspectHitTitle}>
                    {k.name} {!hi && <span className={styles.weightNormalMuted}>{k.sanskrit}</span>}
                  </div>
                  <div className={styles.tileMeta}>{k.quality}</div>
                  <p className={styles.tileText}>
                    {k.detail}
                  </p>
                </div>
              ))}
            </div>
            <p className={styles.liveNote}>
              {data.tantricKalasNote}
            </p>
          </Card>

          <Card>
            <Label>{c('professions')}</Label>
            <ul className={styles.list}>
              {data.professions.map(p => <li key={p}>{p}</li>)}
            </ul>
          </Card>

          <Card>
            <Label>{c('spiritual')}</Label>
            <ul className={styles.list}>
              {data.spiritual.map(s => <li key={s}>{s}</li>)}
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

      {showFull && sub === 'aspects' && (
        <div className={styles.sectionTight}>
          <Card>
            <Label>{c('houseFocus')}</Label>
            <div className={styles.focusTitle}>
              {data.houseFocus.title}
            </div>
            <ul className={clsx(styles.list, styles.focusNotes)}>
              {data.houseFocus.notes.map(n => <li key={n}>{n}</li>)}
            </ul>
          </Card>

          <p className={styles.intro}>
            {data.aspectOverview}
          </p>

          {data.aspects.map(a => (
            <Card key={a.span}>
              <Label>{a.teaching.name}</Label>
              <div className={styles.strongLarge}>
                {c('landsOn', { n: a.targetHouse })}
              </div>
              <p className={styles.bodyAfter}>
                {a.teaching.detail}
              </p>
              <div className={styles.tealNote}>{a.note}</div>
            </Card>
          ))}

          <Card>
            <Label>{t('manglik')}</Label>
            <p className={styles.body}>
              {data.manglikOverview}
            </p>
            <p className={styles.afterNoteLarge}>
              {data.controlNote}
            </p>
            <p className={styles.detailAfter}>
              {data.manglikPositive}
            </p>
          </Card>

          <FlagCard flag={data.functionalMaleficCaution} />
        </div>
      )}

      {showFull && sub === 'ketu' && (
        <div className={styles.sectionTight}>
          <Card>
            <Label>{t('ketuStatus')}</Label>
            <div className={styles.spreadWrap}>
              <span className={clsx(styles.verdictLarge, data.marsKetu.active && styles.natalText)}>
                {data.marsKetu.active ? c('active') : c('notIndicated')}
              </span>
              {data.marsKetu.active && data.marsKetu.sepDeg != null && (
                <span className={styles.metaSmall}>
                  {data.marsKetu.sepDeg.toFixed(1)}°
                  {data.marsKetu.sameSign ? t('sameSign') : ''}
                  {' · '}{t(`tone_${data.marsKetu.placementTone}`)}
                </span>
              )}
            </div>
            <p className={styles.bodyAfterLarge}>
              {data.marsKetu.detail}
            </p>
          </Card>

          <Card>
            <Label>{t('wellPlaced')}</Label>
            <ul className={styles.list}>
              {data.marsKetu.positives.map(p => <li key={p}>{p}</li>)}
            </ul>
          </Card>

          <Card>
            <Label>{t('badlyPlaced')}</Label>
            <ul className={styles.list}>
              {data.marsKetu.negatives.map(n => <li key={n}>{n}</li>)}
            </ul>
          </Card>

          <Card>
            <Label>{t('fireContradiction')}</Label>
            <p className={styles.body}>
              {t('fireText')}
            </p>
          </Card>
        </div>
      )}

      {showFull && sub === 'remedies' && (
        <div className={styles.sectionTight}>
          <Card>
            <Label>{c('remedies')}</Label>
            <ul className={clsx(styles.list, styles.listLoose)}>
              {data.remedies.map(r => <li key={r}>{r}</li>)}
            </ul>
          </Card>

          <Card>
            <Label>{c('mythology')}</Label>
            <ul className={clsx(styles.list, styles.listLoose)}>
              {data.mythology.map(r => <li key={r}>{r}</li>)}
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
