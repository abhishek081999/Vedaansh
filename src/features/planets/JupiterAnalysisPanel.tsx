'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/planets/JupiterAnalysisPanel.tsx
//  Brihaspati / Guru: karakatva, yogas, aspects, conditions
//  Free overview · Gold+ full sections
// ─────────────────────────────────────────────────────────────

import { Link } from '@/i18n/navigation'
import React, { useState } from 'react'
import clsx from 'clsx'
import {
  BookOpen,
  Home,
  Lock,
  Scale,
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

type SubTab = 'overview' | 'foundations' | 'classical' | 'houses' | 'yogas' | 'conditions' | 'remedies'
type ClassicalView = 'mixed' | 'natal' | 'houses' | 'signs'

const SUB_TABS: { id: SubTab; label: string; Icon: typeof Scale; free?: boolean }[] = [
  { id: 'overview', label: 'Overview', Icon: Scale, free: true },
  { id: 'foundations', label: 'Karakatva', Icon: Sparkles },
  { id: 'classical', label: 'Classical', Icon: ScrollText },
  { id: 'houses', label: 'Houses & Aspects', Icon: Home },
  { id: 'yogas', label: 'Yogas', Icon: Waves },
  { id: 'conditions', label: 'Combust & Vakri', Icon: Waves },
  { id: 'remedies', label: 'Remedies', Icon: BookOpen },
]

interface JupiterAnalysisPanelProps {
  chart: ChartOutput
  userPlan?: UserPlan
}

export function JupiterAnalysisPanel(props: JupiterAnalysisPanelProps) {
  return (
    <PlanetKitScope ns="planetsA.common" badge={true} quietNotes={false}>
      <JupiterAnalysisBody {...props} />
    </PlanetKitScope>
  )
}

function JupiterAnalysisBody({ chart }: JupiterAnalysisPanelProps) {
  const [sub, setSub] = useState<SubTab>('overview')
  const [classicalView, setClassicalView] = useState<ClassicalView>('mixed')
  const t = useTranslations('planetsA.jupiter')
  const c = useTranslations('planetsA.common')
  const { hi } = useLang()
  // Built on the server for the plan in MongoDB (Free: overview fields only).
  const res = useReading<PlanetReading<'jupiter'>>('planet', chart, { planet: 'jupiter' })
  const showFull = res.data?.full ?? false
  const data = res.data?.data ?? null

  if (!res.data) return <ReadingPending error={res.error} />

  if (!data) {
    return <div className={styles.empty}>{t('unavailable')}</div>
  }

  const select = (id: SubTab) => {
    if (!showFull && id !== 'overview') return
    setSub(id)
  }

  const j = data.jupiter
  const activeYogas = data.yogas.filter(y => y.active)

  return (
    <div className={styles.root}>
      <GrahaProfileHeader chart={chart} id="Ju" />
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
        <Pill gold>{j.rashiName} · {c('houseShort', { n: j.house })}</Pill>
        <Pill>{j.nakshatraName} {c('padaShort', { n: j.pada })}</Pill>
        <Pill>{hi ? dignityHi(j.dignity) : j.dignity.replace('_', ' ')}</Pill>
        {j.ownSign && <Pill gold>{t('ownSign')}</Pill>}
        {j.moolatrikona && <Pill gold>{t('mooltrikona')}</Pill>}
        {j.exalted && <Pill gold>{t('exalted')}</Pill>}
        {j.debilitated && <Pill warn>{t('debilitated')}</Pill>}
        {j.isRetro && <Pill warn>{c('retro')}</Pill>}
        {j.isCombust && <Pill warn>{c('combust')}</Pill>}
        {data.inAuspiciousHouse && <Pill gold>{t('auspiciousHouse')}</Pill>}
        {data.kendradhipati.active && <Pill warn>{t('kendradhipati')}</Pill>}
        {activeYogas.length > 0 && (
          <Pill warn>{t('yogaPill', { list: activeYogas.map(y => y.name.split('(')[0].trim()).join(', ') })}</Pill>
        )}
        {data.companions.length > 0 && (
          <Pill>{c('yutiList', { names: data.companions.map(co => co.name).join(', ') })}</Pill>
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
            <Label>{t('natalJupiter', { n: data.houseFocus.house })}</Label>
            <div className={styles.houseTitle}>
              {data.houseFocus.title}
            </div>
            <div className={styles.themeRow}>
              {data.houseFocus.themes.map(th => <Pill key={th}>{th}</Pill>)}
              <Pill gold={data.houseFocus.tone === 'auspicious'} warn={data.houseFocus.tone === 'dusthana' || data.houseFocus.tone === 'watched'}>
                {t(`tone_${data.houseFocus.tone}`)}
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
            <Label>{t('specialAspects')}</Label>
            <p className={styles.lead}>
              {data.aspectOverview}
            </p>
            <ul className={styles.list}>
              {data.aspects.map(a => (
                <li key={a.span}>
                  {t('aspectLine', { span: a.span, h: a.targetHouse, meaning: a.teaching.meaning })}
                </li>
              ))}
            </ul>
          </Card>

          <Card>
            <Label>{t('company')}</Label>
            <p className={styles.body}>
              {data.companionNote}
            </p>
          </Card>

          <Card>
            <Label>{c('quickFlags')}</Label>
            <FlagRow flag={data.houseDelayFlag} />
            <FlagRow flag={data.dusthanaReversal} />
            <FlagRow flag={data.kendradhipati} />
            <FlagRow flag={data.retroFlag} />
            <FlagRow flag={data.combustFlag} />
            <FlagRow flag={data.bothFlag} />
            <FlagRow flag={data.vakSiddhi} />
            {data.yogas.map(y => (
              <FlagRow
                key={y.id}
                flag={{ title: y.name, active: y.active, detail: y.detail }}
              />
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
                {t('mixedIntro', { sign: j.rashiName, n: j.house })}{hi ? ` ${c('classicalEnNote')}` : ''}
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
                <Label>{c('platformHouse', { n: j.house })}</Label>
                <p className={clsx(styles.body, styles.bodyRelaxed)}>
                  {data.classical.platformNatalHouseFull ?? '—'}
                </p>
              </Card>
              <ClassicalNotesList
                title={t('classicalHouse', { n: j.house })}
                notes={data.classical.natalHouseClassical}
              />
              <Card>
                <Label>{c('platformSign', { sign: j.rashiName })}</Label>
                <p className={clsx(styles.body, styles.bodyRelaxed)}>
                  {data.classical.platformNatalSignFull ?? '—'}
                </p>
              </Card>
              <ClassicalNotesList
                title={t('classicalSign', { sign: j.rashiName })}
                notes={data.classical.natalSignClassical}
              />
              {data.classical.vakriAst.length > 0 && (
                <ClassicalNotesList title={t('vakriAst')} notes={data.classical.vakriAst} />
              )}
              <ClassicalNotesList
                title={c('specialAspects')}
                notes={data.classical.aspectOverviewClassical}
              />
            </>
          )}

          {classicalView === 'houses' && (
            <>
              <p className={styles.intro}>
                {t('housesShort')}
              </p>
              {data.classical.allHouses.map(h => (
                <div key={h.house} className={clsx(styles.catalogItem, h.isNatal && styles.catalogItemNatal)}>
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
                <div key={s.rashi} className={clsx(styles.catalogItem, s.isNatal && styles.catalogItemNatal)}>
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
            <Label>{t('femaleNotes')}</Label>
            <ul className={styles.list}>
              {data.femaleChartNotes.map(n => <li key={n}>{n}</li>)}
            </ul>
            {j.d9RashiName && (
              <p className={styles.d9Note}>
                {t('d9Sign', { sign: j.d9RashiName, tone: t(`d9_${j.d9DignityTone}`) })}
              </p>
            )}
          </Card>

          <Card>
            <Label>{c('professions')}</Label>
            <ul className={styles.list}>
              {data.professions.map(p => <li key={p}>{p}</li>)}
            </ul>
          </Card>

          <Card>
            <Label>{t('saptarishi')}</Label>
            {data.saptarishi.map(s => (
              <div key={s.rishi} className={clsx(styles.row, styles.rowCompact)}>
                <strong className={styles.gold}>{s.rishi}</strong>
                {' — '}{s.gift}
              </div>
            ))}
          </Card>

          <Card>
            <Label>{t('steps')}</Label>
            <ol className={styles.list}>
              {data.selfRealizationSteps.map(s => (
                <li key={s.step}>
                  {hi ? s.sanskrit : `${s.sanskrit} — ${s.english}`}
                </li>
              ))}
            </ol>
          </Card>

          <Card>
            <Label>{t('diksha')}</Label>
            <ul className={styles.list}>
              {data.dikshaNotes.map(n => <li key={n}>{n}</li>)}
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
            <Label>{t('auspiciousSeats')}</Label>
            <p className={styles.body}>
              {t('currentIn', { n: j.house })}
              {data.inAuspiciousHouse ? t('sukhYes') : t('sukhNo')}
              {t('delayStill')}
            </p>
          </Card>

          <FlagCard flag={data.houseDelayFlag} />
          <FlagCard flag={data.dusthanaReversal} />
          <FlagCard flag={data.kendradhipati} />
          <FlagCard flag={data.vakSiddhi} />

          <Card>
            <Label>{t('aspectHits')}</Label>
            {data.aspects.map(a => (
              <div key={a.span} className={styles.aspectHit}>
                <div className={styles.aspectHitTitle}>
                  {t('aspectTo', { name: a.teaching.name, h: a.targetHouse })}
                </div>
                <p className={styles.aspectHitText}>
                  {a.teaching.detail}
                </p>
              </div>
            ))}
          </Card>

          {data.allHouseFocus.map(hf => {
            const natal = hf.house === j.house
            return (
              <div key={hf.house} className={clsx(styles.catalogItem, natal && styles.catalogItemNatal)}>
                <div className={clsx(styles.catalogTitle, styles.catalogTitleTight, natal && styles.natalText)}>
                  {hf.title}
                  {natal && <span className={styles.natalTag}>{c('natal')}</span>}
                </div>
                <div className={styles.themeRowBelow}>
                  {hf.themes.map(th => <Pill key={th}>{th}</Pill>)}
                  <Pill
                    gold={hf.tone === 'auspicious'}
                    warn={hf.tone === 'dusthana' || hf.tone === 'watched'}
                  >
                    {t(`tone_${hf.tone}`)}
                  </Pill>
                </div>
                <ul className={styles.list}>
                  {(natal ? hf.notes : hf.notes.slice(0, 2)).map(n => <li key={n}>{n}</li>)}
                </ul>
              </div>
            )
          })}
        </div>
      )}

      {showFull && sub === 'yogas' && (
        <div className={styles.sectionTight}>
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
          </Card>

          {data.yogas.map(y => (
            <Card key={y.id}>
              <div className={styles.yogaHead}>
                <Label>{y.name}</Label>
                <span className={clsx(styles.yogaState, y.active && styles.yogaStateActive)}>
                  {y.active ? c('active') : c('clear')}
                </span>
              </div>
              <p className={styles.body}>
                {y.detail}
              </p>
              {y.sepDeg != null && (
                <p className={styles.yogaSeparation}>
                  {t('separation', { deg: y.sepDeg.toFixed(1) })}{y.sameSign ? t('sameSign') : ''}
                </p>
              )}
              {y.cautionHouses && y.active && (
                <p className={styles.yogaSeparation}>
                  {t('hardest', { list: y.cautionHouses.join(', ') })}
                  {(y.cautionHouses as number[]).includes(j.house) ? t('natalInSet', { n: j.house }) : '.'}
                </p>
              )}
              <div className={clsx(styles.effectLabel, styles.negative)}>{t('effects')}</div>
              <ul className={styles.list}>
                {y.effects.map(e => <li key={e}>{e}</li>)}
              </ul>
              <div className={clsx(styles.effectLabel, styles.positive)}>{t('constructive')}</div>
              <ul className={styles.list}>
                {y.positives.map(e => <li key={e}>{e}</li>)}
              </ul>
            </Card>
          ))}
        </div>
      )}

      {showFull && sub === 'conditions' && (
        <div className={styles.sectionTight}>
          <FlagCard flag={data.combustFlag} />
          <FlagCard flag={data.retroFlag} />
          <FlagCard flag={data.bothFlag} />

          <Card>
            <Label>{t('combustCard')}</Label>
            <div className={clsx(styles.effectLabel, styles.effectLabelFirst, styles.negative)}>{t('challenges')}</div>
            <ul className={styles.list}>
              {data.combustEffects.negatives.map(n => <li key={n}>{n}</li>)}
            </ul>
            <div className={clsx(styles.effectLabel, styles.positive)}>{t('clarifications')}</div>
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
            <Label>{t('afflictionSigns')}</Label>
            <ul className={styles.list}>
              {data.afflictionSigns.map(n => <li key={n}>{n}</li>)}
            </ul>
          </Card>

          {(j.nearExaltPeak || j.nearDebilPeak) && (
            <Card>
              <Label>{t('degreePeak')}</Label>
              <p className={styles.body}>
                {j.nearExaltPeak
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
            <Label>{t('remediesCaution')}</Label>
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
