'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/planets/VenusAnalysisPanel.tsx
//  Shukra: karakatva, 16 kalas, dusthana, yogas, mythology
//  Free overview · Gold+ full sections
// ─────────────────────────────────────────────────────────────

import { Link } from '@/i18n/navigation'
import React, { useState } from 'react'
import clsx from 'clsx'
import {
  BookOpen,
  Flower2,
  Heart,
  Home,
  Lock,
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

type SubTab = 'overview' | 'foundations' | 'classical' | 'houses' | 'kalas' | 'conditions' | 'lore'
type ClassicalView = 'mixed' | 'natal' | 'houses' | 'signs'

const SUB_TABS: { id: SubTab; label: string; Icon: typeof Heart; free?: boolean }[] = [
  { id: 'overview', label: 'Overview', Icon: Heart, free: true },
  { id: 'foundations', label: 'Karakatva', Icon: Sparkles },
  { id: 'classical', label: 'Classical', Icon: ScrollText },
  { id: 'houses', label: 'Houses & Yuti', Icon: Home },
  { id: 'kalas', label: '16 Kalas', Icon: Flower2 },
  { id: 'conditions', label: 'Dignity & Yogas', Icon: Waves },
  { id: 'lore', label: 'Tradition & Remedies', Icon: BookOpen },
]

interface VenusAnalysisPanelProps {
  chart: ChartOutput
  userPlan?: UserPlan
}

export function VenusAnalysisPanel(props: VenusAnalysisPanelProps) {
  return (
    <PlanetKitScope ns="planetsB.common" badge={true} quietNotes={true}>
      <VenusAnalysisBody {...props} />
    </PlanetKitScope>
  )
}

function VenusAnalysisBody({ chart }: VenusAnalysisPanelProps) {
  const tv = useTranslations('planetsB.venus')
  const tc = useTranslations('planetsB.common')
  const { hi } = useLang()
  const [sub, setSub] = useState<SubTab>('overview')
  const [classicalView, setClassicalView] = useState<ClassicalView>('mixed')
  // Built on the server for the plan in MongoDB (Free: overview fields only).
  const res = useReading<PlanetReading<'venus'>>('planet', chart, { planet: 'venus' })
  const showFull = res.data?.full ?? false
  const data = res.data?.data ?? null

  if (!res.data) return <ReadingPending error={res.error} />

  if (!data) {
    return <div className={styles.empty}>{tv('unavailable')}</div>
  }

  const select = (id: SubTab) => {
    if (!showFull && id !== 'overview') return
    setSub(id)
  }

  const v = data.venus
  const activeYogas = data.yogas.filter(y => y.active)

  return (
    <div className={styles.root}>
      <GrahaProfileHeader chart={chart} id="Ve" />
      {!showFull && (
        <div className={styles.preview}>
          <div className={styles.previewText}>
            <Lock size={14} aria-hidden className={styles.previewLock} />
            {tv('freePreview')}
          </div>
          <Link href="/pricing" className={styles.plainLink}>
            <Button variant="primary" size="sm">{tc('viewPlans')}</Button>
          </Link>
        </div>
      )}

      <div className={styles.pillRow}>
        <Pill gold>{v.rashiName} · {tc('houseShort', { n: v.house })}</Pill>
        <Pill>{v.nakshatraName} {tc('padaShort', { n: v.pada })}</Pill>
        <Pill>{hi ? dignityHi(v.dignity) : v.dignity.replace('_', ' ')}</Pill>
        {v.ownSign && <Pill gold>{tc('ownSign')}</Pill>}
        {v.exalted && <Pill gold>{tc('exalted')}</Pill>}
        {v.debilitated && <Pill warn>{tc('debilitated')}</Pill>}
        {v.isRetro && <Pill warn>{tc('retrograde')}</Pill>}
        {v.isCombust && <Pill warn>{tc('combust')}</Pill>}
        {data.inDusthana && <Pill warn>{tc('dusthana')}</Pill>}
        {v.inVenusNakshatra && <Pill gold>{tv('ownNakshatra')}</Pill>}
        {activeYogas.length > 0 && (
          <Pill>{tc('yogasCount', { count: activeYogas.length })}</Pill>
        )}
        {data.companions.length > 0 && (
          <Pill>{tc('yutiList', { names: data.companions.map(c => c.name).join(', ') })}</Pill>
        )}
      </div>

      <div
        className={clsx('mobile-tab-scroll', styles.tabBar)}
        role="tablist"
        aria-label={tv('sectionsAria')}
      >
        {SUB_TABS.map(t => {
          const locked = !showFull && !t.free
          const active = sub === t.id
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={active}
              disabled={locked}
              onClick={() => select(t.id)}
              className={clsx(styles.tab, active && styles.tabActive, locked && styles.tabLocked)}
            >
              <t.Icon size={13} aria-hidden />
              {tv(`tabs.${t.id}`)}
              {locked && <Lock size={11} aria-hidden />}
            </button>
          )
        })}
      </div>

      {sub === 'overview' && (
        <div className={styles.section}>
          <Card>
            <Label>{tv('natalHouse', { n: data.houseFocus.house })}</Label>
            <div className={styles.houseTitle}>
              {data.houseFocus.title}
            </div>
            <div className={styles.themeRow}>
              {data.houseFocus.themes.map(t => <Pill key={t}>{t}</Pill>)}
              <Pill warn={data.houseFocus.difficulty === 'dusthana' || data.houseFocus.difficulty === 'watched'}>
                {tc(`difficulty.${data.houseFocus.difficulty}`)}
              </Pill>
            </div>
            <ul className={clsx(styles.list, styles.houseNotes)}>
              {data.houseFocus.notes.map(n => <li key={n}>{n}</li>)}
            </ul>
          </Card>

          <Card>
            <Label>{tc('oneLine')}</Label>
            <p className={clsx(styles.body, styles.bodyRelaxed, styles.oneLiner)}>
              {data.oneLiner}
            </p>
          </Card>

          <Card>
            <Label>{tc('company')}</Label>
            <p className={styles.body}>
              {data.companionNote}
            </p>
          </Card>

          <Card>
            <Label>{tc('quickFlags')}</Label>
            <FlagRow flag={data.retroFlag} />
            <FlagRow flag={data.combustFlag} />
            <FlagRow flag={data.bothFlag} />
            <FlagRow flag={data.exaltFlag} />
            <FlagRow flag={data.debilFlag} />
            {data.houseCaution && <FlagRow flag={data.houseCaution} />}
            {activeYogas.map(y => (
              <FlagRow
                key={y.id}
                flag={{ title: y.name, active: true, detail: y.detail }}
              />
            ))}
          </Card>

          <Card>
            <Label>{tc('mixedTeaser')}</Label>
            <p className={styles.leadSmall}>
              {tc('mixedTeaserSources')}
            </p>
            {data.classical.natalMixed ? (
              <LayerStack
                layers={data.classical.natalMixed.layers.slice(0, showFull ? 99 : 4)}
                compact
              />
            ) : (
              <ClassicalNotesList
                quiet={hi}
                title={tv('houseClassics')}
                notes={data.classical.natalHouseClassical.slice(0, 2)}
              />
            )}
            {!showFull && (
              <div className={styles.lockedHint}>
                <Lock size={12} aria-hidden /> {tc('mixedLocked')}
              </div>
            )}
          </Card>

          {!showFull && (
            <PlanGate userPlan="free" required="gold" featureName={tv('gateFeature')}>
              <div className={styles.gateBox}>
                <div className={styles.gateTitle}>{tc('lockedOnFree')}</div>
                <div className={styles.gateText}>
                  {tv('lockedList')}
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
            aria-label={tc('classicalViewAria')}
          >
            {([
              { id: 'mixed' as const, label: tc('cvMixed') },
              { id: 'natal' as const, label: tc('cvNatal') },
              { id: 'houses' as const, label: tc('cvHouses') },
              { id: 'signs' as const, label: tc('cvSigns') },
            ]).map(cv => (
              <button
                key={cv.id}
                type="button"
                role="tab"
                aria-selected={classicalView === cv.id}
                onClick={() => setClassicalView(cv.id)}
                className={clsx(styles.viewTab, classicalView === cv.id && styles.tabActive)}
              >
                {cv.label}
              </button>
            ))}
          </div>

          {classicalView === 'mixed' && data.classical.natalMixed && (
            <>
              <p className={styles.intro}>
                {tv('mixedIntro', { rashi: v.rashiName, n: v.house })}
              </p>
              <Card>
                <Label>{tc('blended')}</Label>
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
              {hi && <p className={styles.fine}>{tc('classicalNoteHi')}</p>}
              <Card>
                <Label>{tc('platformHouse', { n: v.house })}</Label>
                <p className={clsx(styles.body, styles.bodyRelaxed)}>
                  {data.classical.platformNatalHouseFull ?? '—'}
                </p>
              </Card>
              <ClassicalNotesList
                quiet={hi}
                title={tv('classicalHouse', { n: v.house })}
                notes={data.classical.natalHouseClassical}
              />
              <Card>
                <Label>{tc('platformSign', { rashi: v.rashiName })}</Label>
                <p className={clsx(styles.body, styles.bodyRelaxed)}>
                  {data.classical.platformNatalSignFull ?? '—'}
                </p>
              </Card>
              <ClassicalNotesList
                quiet={hi}
                title={tv('classicalSign', { rashi: v.rashiName })}
                notes={data.classical.natalSignClassical}
              />
              {data.classical.vakriAst.length > 0 && (
                <ClassicalNotesList quiet={hi} title={tv('vakriAst')} notes={data.classical.vakriAst} />
              )}
            </>
          )}

          {classicalView === 'houses' && (
            <>
              <p className={styles.intro}>
                {tc('housesIntro')}
              </p>
              {data.classical.allHouses.map(h => (
                <div key={h.house} className={clsx(styles.catalogItem, h.isNatal && styles.catalogItemNatal)}>
                  <div className={clsx(styles.catalogTitle, h.isNatal && styles.natalText)}>
                    {tc('house', { n: h.house })}
                    {h.isNatal && <span className={styles.natalTag}>{tc('natal')}</span>}
                  </div>
                  <LayerStack layers={h.mixedLayers} compact={!h.isNatal} />
                </div>
              ))}
            </>
          )}

          {classicalView === 'signs' && (
            <>
              <p className={styles.intro}>
                {tc('signsIntro')}
              </p>
              {data.classical.allSigns.map(s => (
                <div key={s.rashi} className={clsx(styles.catalogItem, s.isNatal && styles.catalogItemNatal)}>
                  <div className={clsx(styles.catalogTitle, s.isNatal && styles.natalText)}>
                    {s.rashiName}
                    {s.isNatal && <span className={styles.natalTag}>{tc('natal')}</span>}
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
            <Label>{tc('nature')}</Label>
            <ul className={styles.list}>
              {data.nature.map(n => <li key={n}>{n}</li>)}
            </ul>
          </Card>

          <Card>
            <Label>{tc('philosophy')}</Label>
            <ul className={styles.list}>
              {data.philosophy.map(p => <li key={p}>{p}</li>)}
            </ul>
          </Card>

          <Card>
            <Label>{tv('juVsVe')}</Label>
            <div className={styles.stackSmall}>
              {data.jupiterVsVenus.map(row => (
                <div key={row.aspect} className={styles.compareRow}>
                  <strong className={styles.gold}>{row.aspect}</strong>
                  {' — '}{tv('juVsVeRow', { jupiter: row.jupiter, venus: row.venus })}
                </div>
              ))}
            </div>
          </Card>

          {data.karakatva.map(g => (
            <Card key={g.category}>
              <Label>{g.category}</Label>
              <ul className={styles.list}>
                {g.items.map(i => <li key={i}>{i}</li>)}
              </ul>
            </Card>
          ))}

          {data.deeperSignifications.map(g => (
            <Card key={g.category}>
              <Label>{g.category}</Label>
              <ul className={styles.list}>
                {g.items.map(i => <li key={i}>{i}</li>)}
              </ul>
            </Card>
          ))}

          <Card>
            <Label>{tc('summaryAttrs')}</Label>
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

          <Card>
            <Label>{tc('naturalAge', { age: data.naturalAge })}</Label>
            <p className={styles.body}>
              {data.naturalAgeNote}
            </p>
            <p className={styles.subNote}>
              {data.dashaNote}
            </p>
          </Card>
        </div>
      )}

      {showFull && sub === 'houses' && (
        <div className={styles.sectionTight}>
          <Card>
            <Label>{tc('natalHouseFocus')}</Label>
            <div className={styles.focusTitle}>
              {data.houseFocus.title}
            </div>
            <ul className={clsx(styles.list, styles.focusNotes)}>
              {data.houseFocus.notes.map(n => <li key={n}>{n}</li>)}
            </ul>
          </Card>

          <Card>
            <Label>{tc('dusthanaSeats')}</Label>
            <p className={styles.body}>
              {tv('dusthanaNote', { n: v.house })}
              {data.inDusthana ? tc('dusthanaActive') : tc('dusthanaOutside')}
            </p>
          </Card>

          {data.allHouseFocus.map(hf => {
            const natal = hf.house === v.house
            return (
              <div key={hf.house} className={clsx(styles.catalogItem, natal && styles.catalogItemNatal)}>
                <div className={clsx(styles.catalogTitle, styles.catalogTitleTight, natal && styles.natalText)}>
                  {hf.title}
                  {natal && <span className={styles.natalTag}>{tc('natal')}</span>}
                </div>
                <div className={styles.themeRowBelow}>
                  {hf.themes.map(t => <Pill key={t}>{t}</Pill>)}
                  <Pill warn={hf.difficulty === 'dusthana' || hf.difficulty === 'watched'}>
                    {tc(`difficulty.${hf.difficulty}`)}
                  </Pill>
                </div>
                <ul className={styles.list}>
                  {(natal ? hf.notes : hf.notes.slice(0, 2)).map(n => <li key={n}>{n}</li>)}
                </ul>
              </div>
            )
          })}

          <Card>
            <Label>{tc('companions')}</Label>
            {data.companions.length === 0 ? (
              <p className={styles.noYuti}>{tc('noYuti')}</p>
            ) : (
              <ul className={styles.list}>
                {data.companions.map(c => (
                  <li key={c.id}>
                    {c.name} · {c.sepDeg.toFixed(1)}°
                    {c.sameSign ? ` · ${tc('sameSign')}` : ''}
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

      {showFull && sub === 'kalas' && (
        <div className={styles.sectionTight}>
          <Card>
            <Label>{tv('kalasTitle')}</Label>
            <p className={styles.kalasIntro}>
              {tv('kalasIntro')}
            </p>
            <div className={styles.kalaGrid}>
              {data.kalas.map(k => (
                <div key={k.number} className={styles.kalaItem}>
                  <div className={styles.kalaTitle}>
                    {k.number}. {k.name}
                  </div>
                  <div className={styles.kalaMeaning}>
                    {k.meaning}
                  </div>
                </div>
              ))}
            </div>
          </Card>

          <Card>
            <Label>{tv('stagesTitle')}</Label>
            {data.stages.map(s => (
              <div key={s.stage} className={styles.stage}>
                <div className={styles.aspectHitTitle}>
                  {s.stage}. {s.name} · {s.representedBy}
                </div>
                <div className={styles.stageAspect}>{s.aspect}</div>
                <ul className={clsx(styles.list, styles.listSmall, styles.listGapSmall)}>
                  {s.qualities.map(q => <li key={q}>{q}</li>)}
                </ul>
              </div>
            ))}
          </Card>

          <Card>
            <Label>{tv('nakshatrasTitle')}</Label>
            {data.nakshatraTeachings.map(n => (
              <div key={n.index} className={clsx(styles.nakCard, n.isNatal && styles.nakItemNatal)}>
                <div className={clsx(styles.nakTitle, n.isNatal && styles.natalText)}>
                  {n.name} · {n.rashiName}
                  {n.isNatal && <span className={styles.natalTag}>{tc('natal')}</span>}
                </div>
                <div className={styles.deity}>{n.deityTheme}</div>
                <ul className={clsx(styles.list, styles.listSmall, styles.listGapSmall)}>
                  {(n.isNatal ? n.traits : n.traits.slice(0, 2)).map(t => <li key={t}>{t}</li>)}
                </ul>
              </div>
            ))}
          </Card>
        </div>
      )}

      {showFull && sub === 'conditions' && (
        <div className={styles.sectionTight}>
          <FlagCard flag={data.exaltFlag} />
          <FlagCard flag={data.debilFlag} />
          <FlagCard flag={data.combustFlag} />
          <FlagCard flag={data.retroFlag} />
          <FlagCard flag={data.bothFlag} />

          <Card>
            <Label>{tv('exaltLabel')}</Label>
            <EffectsBlock effects={data.exaltEffects} />
          </Card>
          <Card>
            <Label>{tv('debilLabel')}</Label>
            <EffectsBlock effects={data.debilEffects} />
          </Card>
          <Card>
            <Label>{tc('combustLabel')}</Label>
            <EffectsBlock effects={data.combustEffects} />
          </Card>
          <Card>
            <Label>{tc('retroLabel')}</Label>
            <EffectsBlock effects={data.retroEffects} />
          </Card>

          {data.yogas.map(y => (
            <Card key={y.id}>
              <Label>{y.name}</Label>
              <div className={clsx(styles.spread, styles.spreadBelow)}>
                <span className={styles.verdict}>
                  {y.active ? tc('indicated') : tc('notIndicated')}
                </span>
                {y.sepDeg != null && (
                  <span className={styles.separation}>
                    {y.sepDeg.toFixed(1)}°{y.sameSign ? ` · ${tc('sameSign')}` : ''}
                  </span>
                )}
              </div>
              <p className={styles.detail}>
                {y.detail}
              </p>
              {y.active && y.effects.length > 0 && (
                <>
                  <div className={clsx(styles.effectLabel, styles.effectLabelNear, styles.negative)}>{tc('watch')}</div>
                  <ul className={clsx(styles.list, styles.listSmall)}>
                    {y.effects.map(e => <li key={e}>{e}</li>)}
                  </ul>
                </>
              )}
              {y.active && y.positives.length > 0 && (
                <>
                  <div className={clsx(styles.effectLabel, styles.effectLabelNear, styles.positive)}>{tc('gifts')}</div>
                  <ul className={clsx(styles.list, styles.listSmall)}>
                    {y.positives.map(e => <li key={e}>{e}</li>)}
                  </ul>
                </>
              )}
            </Card>
          ))}

          <Card>
            <Label>{tc('pastLife')}</Label>
            {data.pastLifeHints.map(h => (
              <div key={h.id} className={clsx(styles.hint, !h.active && styles.hintInactive)}>
                <div className={styles.spread}>
                  <span className={styles.hintTitle}>{h.condition}</span>
                  <span className={clsx(styles.yogaState, h.active && styles.yogaStateActive)}>
                    {h.active ? tc('active') : tc('clear')}
                  </span>
                </div>
                <p className={styles.hintText}>
                  {h.indication}
                </p>
              </div>
            ))}
          </Card>

          {(v.nearExaltPeak || v.nearDebilPeak) && (
            <Card>
              <Label>{tc('degreePeak')}</Label>
              <p className={styles.body}>
                {v.nearExaltPeak
                  ? tv('peakExalt')
                  : tv('peakDebil')}
              </p>
            </Card>
          )}
        </div>
      )}

      {showFull && sub === 'lore' && (
        <div className={styles.sectionTight}>
          <Card>
            <Label>{tc('remedies')}</Label>
            <ul className={clsx(styles.list, styles.listLoose)}>
              {data.remedies.map(r => <li key={r}>{r}</li>)}
            </ul>
          </Card>

          <Card>
            <Label>{tc('mythology')}</Label>
            <ul className={clsx(styles.list, styles.listLoose)}>
              {data.mythology.map(r => <li key={r}>{r}</li>)}
            </ul>
          </Card>

          <Card>
            <Label>{tv('yayati')}</Label>
            <ul className={clsx(styles.list, styles.listLoose)}>
              {data.yayatiArc.map(r => <li key={r}>{r}</li>)}
            </ul>
          </Card>

          <Card>
            <Label>{tc('upcoming')}</Label>
            <ul className={clsx(styles.list, styles.listLoose)}>
              {data.upcomingTopics.map(t => <li key={t}>{t}</li>)}
            </ul>
          </Card>

          <Card>
            <Label>{tc('caveats')}</Label>
            <ul className={clsx(styles.list, styles.listLoose)}>
              {data.caveats.map(c => <li key={c}>{c}</li>)}
            </ul>
          </Card>

          <Card>
            <Label>{tc('methodology')}</Label>
            <ul className={clsx(styles.list, styles.listLoose)}>
              {data.methodology.map(m => <li key={m}>{m}</li>)}
            </ul>
            <div className={styles.footer}>
              <BookOpen size={12} aria-hidden />
              {tv('footer')}
            </div>
          </Card>
        </div>
      )}
    </div>
  )
}

function EffectsBlock({ effects }: { effects: { negatives: string[]; positives: string[] } }) {
  const tc = useTranslations('planetsB.common')
  return (
    <>
      <div className={clsx(styles.effectLabel, styles.effectLabelFirst, styles.negative)}>{tc('challenges')}</div>
      <ul className={styles.list}>
        {effects.negatives.map(n => <li key={n}>{n}</li>)}
      </ul>
      <div className={clsx(styles.effectLabel, styles.positive)}>{tc('strengths')}</div>
      <ul className={styles.list}>
        {effects.positives.map(n => <li key={n}>{n}</li>)}
      </ul>
    </>
  )
}
