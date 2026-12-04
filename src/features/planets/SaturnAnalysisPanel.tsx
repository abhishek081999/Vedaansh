'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/planets/SaturnAnalysisPanel.tsx
//  Shani: karakatva, Kantak, aspects, Visha/Shapit, Sade Sati
//  Free overview · Gold+ full sections
// ─────────────────────────────────────────────────────────────

import { Link } from '@/i18n/navigation'
import React, { useState } from 'react'
import clsx from 'clsx'
import {
  BookOpen,
  Hourglass,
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

type SubTab = 'overview' | 'foundations' | 'classical' | 'houses' | 'yogas' | 'cycles' | 'lore'
type ClassicalView = 'mixed' | 'natal' | 'houses' | 'signs'

const SUB_TABS: { id: SubTab; label: string; Icon: typeof Hourglass; free?: boolean }[] = [
  { id: 'overview', label: 'Overview', Icon: Hourglass, free: true },
  { id: 'foundations', label: 'Karakatva', Icon: Sparkles },
  { id: 'classical', label: 'Classical', Icon: ScrollText },
  { id: 'houses', label: 'Houses & Aspects', Icon: Home },
  { id: 'yogas', label: 'Yogas', Icon: Waves },
  { id: 'cycles', label: 'Sade Sati', Icon: Hourglass },
  { id: 'lore', label: 'Tradition & Remedies', Icon: BookOpen },
]

interface SaturnAnalysisPanelProps {
  chart: ChartOutput
  userPlan?: UserPlan
}

export function SaturnAnalysisPanel(props: SaturnAnalysisPanelProps) {
  return (
    <PlanetKitScope ns="planetsB.common" badge={false} quietNotes={true}>
      <SaturnAnalysisBody {...props} />
    </PlanetKitScope>
  )
}

function SaturnAnalysisBody({ chart }: SaturnAnalysisPanelProps) {
  const ts = useTranslations('planetsB.saturn')
  const tc = useTranslations('planetsB.common')
  const { hi } = useLang()
  const [sub, setSub] = useState<SubTab>('overview')
  const [classicalView, setClassicalView] = useState<ClassicalView>('mixed')
  // Built on the server for the plan in MongoDB (Free: overview fields only).
  const res = useReading<PlanetReading<'saturn'>>('planet', chart, { planet: 'saturn' })
  const showFull = res.data?.full ?? false
  const data = res.data?.data ?? null

  if (!res.data) return <ReadingPending error={res.error} />

  if (!data) {
    return <div className={styles.empty}>{ts('unavailable')}</div>
  }

  const select = (id: SubTab) => {
    if (!showFull && id !== 'overview') return
    setSub(id)
  }

  const s = data.saturn
  const activeYogas = data.yogas.filter(y => y.active)

  return (
    <div className={styles.root}>
      <GrahaProfileHeader chart={chart} id="Sa" />
      {!showFull && (
        <div className={styles.preview}>
          <div className={styles.previewText}>
            <Lock size={14} aria-hidden className={styles.previewLock} />
            {ts('freePreview')}
          </div>
          <Link href="/pricing" className={styles.plainLink}>
            <Button variant="primary" size="sm">{tc('viewPlans')}</Button>
          </Link>
        </div>
      )}

      <div className={styles.pillRow}>
        <Pill gold>{s.rashiName} · {tc('houseShort', { n: s.house })}</Pill>
        <Pill>{s.nakshatraName} {tc('padaShort', { n: s.pada })}</Pill>
        <Pill>{hi ? dignityHi(s.dignity) : s.dignity.replace('_', ' ')}</Pill>
        {s.ownSign && <Pill gold>{tc('ownSign')}</Pill>}
        {s.exalted && <Pill gold>{tc('exalted')}</Pill>}
        {s.debilitated && <Pill warn>{tc('debilitated')}</Pill>}
        {s.isRetro && <Pill warn>{tc('retrograde')}</Pill>}
        {s.isCombust && <Pill warn>{tc('combust')}</Pill>}
        {data.isKantak && <Pill warn>{ts('kantak')}</Pill>}
        {s.inSaturnNakshatra && <Pill gold>{ts('ownNakshatra')}</Pill>}
        {s.nearIndrajeetPoint && <Pill warn>{ts('indrajeet')}</Pill>}
        {activeYogas.length > 0 && <Pill>{tc('yogasCount', { count: activeYogas.length })}</Pill>}
        {data.companions.length > 0 && (
          <Pill>{tc('yutiList', { names: data.companions.map(c => c.name).join(', ') })}</Pill>
        )}
      </div>

      <div
        className={clsx('mobile-tab-scroll', styles.tabBar)}
        role="tablist"
        aria-label={ts('sectionsAria')}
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
              {ts(`tabs.${t.id}`)}
              {locked && <Lock size={11} aria-hidden />}
            </button>
          )
        })}
      </div>

      {sub === 'overview' && (
        <div className={styles.section}>
          <Card>
            <Label>{ts('natalHouse', { n: data.houseFocus.house })}</Label>
            <div className={styles.houseTitle}>
              {data.houseFocus.title}
            </div>
            <div className={styles.themeRow}>
              {data.houseFocus.themes.map(t => <Pill key={t}>{t}</Pill>)}
              <Pill
                gold={data.houseFocus.tone === 'supportive' || data.houseFocus.tone === 'moksha'}
                warn={data.houseFocus.tone === 'kantak' || data.houseFocus.tone === 'dusthana' || data.houseFocus.tone === 'watched'}
              >
                {ts(`tone.${data.houseFocus.tone}`)}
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
            <Label>{ts('aspects')}</Label>
            <p className={styles.lead}>
              {data.aspectOverview}
            </p>
            <ul className={styles.list}>
              {data.aspects.map(a => (
                <li key={a.span}>
                  {ts('aspectRow', { span: a.span, n: a.targetHouse, meaning: a.teaching.meaning })}
                </li>
              ))}
            </ul>
          </Card>

          <Card>
            <Label>{tc('company')}</Label>
            <p className={styles.body}>
              {data.companionNote}
            </p>
          </Card>

          <Card>
            <Label>{tc('quickFlags')}</Label>
            <FlagRow flag={data.kantakFlag} />
            <FlagRow flag={data.retroFlag} />
            <FlagRow flag={data.combustFlag} />
            <FlagRow flag={data.bothFlag} />
            <FlagRow flag={data.exaltFlag} />
            <FlagRow flag={data.debilFlag} />
            <FlagRow flag={data.indrajeetFlag} />
            <FlagRow flag={data.fatherFlag} />
            {data.yogas.map(y => (
              <FlagRow
                key={y.id}
                flag={{ title: y.name, active: y.active, detail: y.detail }}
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
                title={ts('houseClassics')}
                notes={data.classical.natalHouseClassical.slice(0, 2)}
              />
            )}
            {!showFull && (
              <div className={styles.lockedHint}>
                <Lock size={12} aria-hidden /> {tc('mixedLocked')}
              </div>
            )}
          </Card>

          <Card>
            <Label>{tc('naturalAge', { age: data.naturalAge })}</Label>
            <p className={styles.body}>
              {data.naturalAgeNote}
            </p>
          </Card>

          {!showFull && (
            <PlanGate userPlan="free" required="gold" featureName={ts('gateFeature')}>
              <div className={styles.gateBox}>
                <div className={styles.gateTitle}>{tc('lockedOnFree')}</div>
                <div className={styles.gateText}>
                  {ts('lockedList')}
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
                {ts('mixedIntro', { rashi: s.rashiName, n: s.house })}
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
              <ClassicalNotesList
                quiet={hi}
                title={ts('aspectOverview')}
                notes={data.classical.aspectOverviewClassical}
              />
              <ClassicalNotesList
                quiet={hi}
                title={ts('aspectHits')}
                notes={data.classical.aspectTeachings}
              />
              <Card>
                <Label>{tc('platformHouse', { n: s.house })}</Label>
                <p className={clsx(styles.body, styles.bodyRelaxed)}>
                  {data.classical.platformNatalHouseFull ?? '—'}
                </p>
              </Card>
              <ClassicalNotesList
                quiet={hi}
                title={ts('classicalHouse', { n: s.house })}
                notes={data.classical.natalHouseClassical}
              />
              <Card>
                <Label>{tc('platformSign', { rashi: s.rashiName })}</Label>
                <p className={clsx(styles.body, styles.bodyRelaxed)}>
                  {data.classical.platformNatalSignFull ?? '—'}
                </p>
              </Card>
              <ClassicalNotesList
                quiet={hi}
                title={ts('classicalSign', { rashi: s.rashiName })}
                notes={data.classical.natalSignClassical}
              />
              {data.classical.vakriAst.length > 0 && (
                <ClassicalNotesList quiet={hi} title={ts('vakriAst')} notes={data.classical.vakriAst} />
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
              {data.classical.allSigns.map(sg => (
                <div key={sg.rashi} className={clsx(styles.catalogItem, sg.isNatal && styles.catalogItemNatal)}>
                  <div className={clsx(styles.catalogTitle, sg.isNatal && styles.natalText)}>
                    {sg.rashiName}
                    {sg.isNatal && <span className={styles.natalTag}>{tc('natal')}</span>}
                  </div>
                  <LayerStack layers={sg.mixedLayers} compact={!sg.isNatal} />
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

          {data.karakatva.map(g => (
            <Card key={g.category}>
              <Label>{g.category}</Label>
              <ul className={styles.list}>
                {g.items.map(i => <li key={i}>{i}</li>)}
              </ul>
            </Card>
          ))}

          {data.physical.map(g => (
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
            <Label>{ts('zodiacal')}</Label>
            <div className={styles.attrGrid}>
              {data.zodiacal.map(a => (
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
            <Label>{ts('nakshatras')}</Label>
            {data.nakshatraTeachings.map(n => (
              <div key={n.index} className={clsx(styles.nakItem, n.isNatal && styles.nakItemNatal)}>
                <div className={clsx(styles.nakTitle, n.isNatal && styles.natalText)}>
                  {n.name} · {n.rashiName}
                  {n.isNatal && <span className={styles.natalTag}>{tc('natal')}</span>}
                </div>
                <ul className={clsx(styles.list, styles.traitList)}>
                  {n.traits.map(t => <li key={t}>{t}</li>)}
                </ul>
              </div>
            ))}
          </Card>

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
            <Label>{tc('dashaNote')}</Label>
            <p className={styles.body}>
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
            <Label>{ts('kantakSeats')}</Label>
            <p className={styles.body}>
              {ts('kantakNow', { n: s.house })}
              {data.isKantak ? ts('kantakActive') : ts('kantakOutside')}
              {' '}{ts('kantakPermanent')}
            </p>
          </Card>

          <FlagCard flag={data.kantakFlag} />
          <FlagCard flag={data.fatherFlag} />
          <FlagCard flag={data.indrajeetFlag} />

          <Card>
            <Label>{ts('aspectHits')}</Label>
            {data.aspects.map(a => (
              <div key={a.span} className={styles.aspectHit}>
                <div className={styles.aspectHitTitle}>
                  {a.teaching.name} → {tc('houseShort', { n: a.targetHouse })}
                </div>
                <p className={styles.aspectHitText}>
                  {a.teaching.detail}
                </p>
              </div>
            ))}
          </Card>

          {data.allHouseFocus.map(hf => {
            const natal = hf.house === s.house
            return (
              <div key={hf.house} className={clsx(styles.catalogItem, natal && styles.catalogItemNatal)}>
                <div className={clsx(styles.catalogTitle, styles.catalogTitleTight, natal && styles.natalText)}>
                  {hf.title}
                  {natal && <span className={styles.natalTag}>{tc('natal')}</span>}
                </div>
                <div className={styles.themeRowBelow}>
                  {hf.themes.map(t => <Pill key={t}>{t}</Pill>)}
                  <Pill
                    gold={hf.tone === 'supportive' || hf.tone === 'moksha'}
                    warn={hf.tone === 'kantak' || hf.tone === 'dusthana' || hf.tone === 'watched'}
                  >
                    {ts(`tone.${hf.tone}`)}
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
          </Card>

          {data.yogas.map(y => (
            <Card key={y.id}>
              <div className={styles.yogaHead}>
                <Label>{y.name}</Label>
                <span className={clsx(styles.yogaState, y.active && styles.yogaStateActive)}>
                  {y.active ? tc('active') : tc('clear')}
                </span>
              </div>
              <p className={styles.body}>
                {y.detail}
              </p>
              {y.sepDeg != null && (
                <p className={styles.yogaSeparation}>
                  {ts('separation', { deg: y.sepDeg.toFixed(1) })}{y.sameSign ? ` · ${tc('sameSign')}` : ''}
                </p>
              )}
              <div className={clsx(styles.effectLabel, styles.negative)}>{ts('effects')}</div>
              <ul className={styles.list}>
                {y.effects.map(e => <li key={e}>{e}</li>)}
              </ul>
              <div className={clsx(styles.effectLabel, styles.positive)}>{ts('constructiveLean')}</div>
              <ul className={styles.list}>
                {y.positives.map(e => <li key={e}>{e}</li>)}
              </ul>
            </Card>
          ))}

          <FlagCard flag={data.combustFlag} />
          <FlagCard flag={data.retroFlag} />
          <FlagCard flag={data.bothFlag} />
          <FlagCard flag={data.exaltFlag} />
          <FlagCard flag={data.debilFlag} />

          <Card>
            <Label>{ts('combustLabel')}</Label>
            <div className={clsx(styles.effectLabel, styles.effectLabelFirst, styles.negative)}>{tc('challenges')}</div>
            <ul className={styles.list}>
              {data.combustEffects.negatives.map(n => <li key={n}>{n}</li>)}
            </ul>
            <div className={clsx(styles.effectLabel, styles.positive)}>{ts('constructive')}</div>
            <ul className={styles.list}>
              {data.combustEffects.positives.map(n => <li key={n}>{n}</li>)}
            </ul>
          </Card>

          <Card>
            <Label>{ts('retroLabel')}</Label>
            <div className={clsx(styles.effectLabel, styles.effectLabelFirst, styles.negative)}>{tc('challenges')}</div>
            <ul className={styles.list}>
              {data.retroEffects.negatives.map(n => <li key={n}>{n}</li>)}
            </ul>
            <div className={clsx(styles.effectLabel, styles.positive)}>{tc('strengths')}</div>
            <ul className={styles.list}>
              {data.retroEffects.positives.map(n => <li key={n}>{n}</li>)}
            </ul>
          </Card>
        </div>
      )}

      {showFull && sub === 'cycles' && (
        <div className={styles.sectionTight}>
          <Card>
            <Label>{ts('sadeSati')}</Label>
            <ul className={styles.list}>
              {data.sadeSatiTeaching.map(t => <li key={t}>{t}</li>)}
            </ul>
            <p className={styles.liveNote}>
              {ts('sadeSatiLive')}
            </p>
          </Card>

          <Card>
            <Label>{ts('phases')}</Label>
            {data.sadeSatiPhases.map(p => (
              <div key={p.phase} className={styles.row}>
                <strong className={styles.gold}>{p.phase}</strong>
                {' — '}{p.position}: {p.effect}
              </div>
            ))}
          </Card>

          <Card>
            <Label>{ts('padas')}</Label>
            {data.sadeSatiPadas.map(p => (
              <div key={p.id} className={styles.row}>
                <strong className={p.tone === 'favorable' ? styles.gold : p.tone === 'severe' ? styles.toneSevere : styles.toneNeutral}>
                  {p.name}
                </strong>
                {' '}{ts('padaRow', { positions: p.positions.join(', '), result: p.result })}
              </div>
            ))}
          </Card>

          {data.sadeSatiPadaDemo && (
            <Card>
              <Label>{ts('padaDemo')}</Label>
              <p className={clsx(styles.body, styles.bodyRelaxed)}>
                {ts('padaDemoRow', { moon: data.sadeSatiPadaDemo.birthNakshatraName, saturn: data.sadeSatiPadaDemo.saturnNakshatraName, count: data.sadeSatiPadaDemo.countFromBirth, pos: data.sadeSatiPadaDemo.padPosition })}
                {' '}→ <strong className={styles.gold}>{data.sadeSatiPadaDemo.pada.name}</strong>
                {' '}({data.sadeSatiPadaDemo.pada.result})
              </p>
              <p className={styles.demoNote}>
                {ts('padaDemoNote')}
              </p>
            </Card>
          )}

          <Card>
            <Label>{ts('dhaiyya')}</Label>
            <ul className={styles.list}>
              {data.dhaiyyaTeaching.map(t => <li key={t}>{t}</li>)}
            </ul>
          </Card>

          <Card>
            <Label>{ts('ashtadha')}</Label>
            {data.ashtadhaGati.map(g => (
              <div key={g.name} className={clsx(styles.row, styles.rowTight)}>
                <strong className={styles.gold}>{g.name}</strong>
                {' — '}{g.description}. {g.effect}
              </div>
            ))}
          </Card>
        </div>
      )}

      {showFull && sub === 'lore' && (
        <div className={styles.sectionTight}>
          <Card>
            <Label>{ts('remedies')}</Label>
            <ul className={clsx(styles.list, styles.listLoose)}>
              {data.remedies.map(r => <li key={r}>{r}</li>)}
            </ul>
          </Card>

          <Card>
            <Label>{tc('goldenRules')}</Label>
            <ul className={clsx(styles.list, styles.listLoose)}>
              {data.goldenRules.map(r => <li key={r}>{r}</li>)}
            </ul>
          </Card>

          <Card>
            <Label>{ts('mythology')}</Label>
            <ul className={clsx(styles.list, styles.listLoose)}>
              {data.mythology.map(r => <li key={r}>{r}</li>)}
            </ul>
          </Card>

          <Card>
            <Label>{ts('dasharatha')}</Label>
            <ul className={clsx(styles.list, styles.listLoose)}>
              {data.dasharathaStory.map(r => <li key={r}>{r}</li>)}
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
              {data.methodology.map(mth => <li key={mth}>{mth}</li>)}
            </ul>
            <div className={styles.footer}>
              <BookOpen size={12} aria-hidden />
              {ts('footer')}
            </div>
          </Card>
        </div>
      )}
    </div>
  )
}
