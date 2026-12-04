'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/planets/RahuAnalysisPanel.tsx
//  Rāhu: karakatva, upachaya, Ashta Lakshmi, yuti yogas, lore
//  Free overview · Gold+ full sections
// ─────────────────────────────────────────────────────────────

import { Link } from '@/i18n/navigation'
import React, { useState } from 'react'
import clsx from 'clsx'
import {
  BookOpen,
  Eclipse,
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
import { Button } from '@/components/ui/primitives/Button'
import { GrahaProfileHeader } from '@/features/planets/GrahaProfileHeader'
import { PlanetKitScope, LayerStack, FlagRow, Pill, Card, Label } from '@/features/planets/planetAnalysisKit'
import { useTranslations } from 'next-intl'
import { useLang } from '@/i18n/useLang'
import { dignityHi } from '@/lib/engine/locale/planetsA.util'
import styles from './planetPanel.module.css'

type SubTab = 'overview' | 'foundations' | 'classical' | 'houses' | 'yogas' | 'lore'
type ClassicalView = 'mixed' | 'natal' | 'houses' | 'signs'

const SUB_TABS: { id: SubTab; label: string; Icon: typeof Eclipse; free?: boolean }[] = [
  { id: 'overview', label: 'Overview', Icon: Eclipse, free: true },
  { id: 'foundations', label: 'Karakatva', Icon: Sparkles },
  { id: 'classical', label: 'Classical', Icon: ScrollText },
  { id: 'houses', label: 'Houses', Icon: Home },
  { id: 'yogas', label: 'Yogas & Lakshmi', Icon: Waves },
  { id: 'lore', label: 'Tradition & Rules', Icon: BookOpen },
]

interface RahuAnalysisPanelProps {
  chart: ChartOutput
  userPlan?: UserPlan
}

export function RahuAnalysisPanel(props: RahuAnalysisPanelProps) {
  return (
    <PlanetKitScope ns="planetsB.common" badge={false} quietNotes={true}>
      <RahuAnalysisBody {...props} />
    </PlanetKitScope>
  )
}

function RahuAnalysisBody({ chart }: RahuAnalysisPanelProps) {
  const tp = useTranslations('planetsB.rahu')
  const tc = useTranslations('planetsB.common')
  const { hi } = useLang()
  const [sub, setSub] = useState<SubTab>('overview')
  const [classicalView, setClassicalView] = useState<ClassicalView>('mixed')
  // Built on the server for the plan in MongoDB (Free: overview fields only).
  const res = useReading<PlanetReading<'rahu'>>('planet', chart, { planet: 'rahu' })
  const showFull = res.data?.full ?? false
  const data = res.data?.data ?? null

  if (!res.data) return <ReadingPending error={res.error} />

  if (!data) {
    return (
      <div className={styles.empty}>
        {tp('unavailable')}
      </div>
    )
  }

  const select = (id: SubTab) => {
    if (!showFull && id !== 'overview') return
    setSub(id)
  }

  const r = data.rahu
  const activeYogas = data.yogas.filter(y => y.active)
  const activeLakshmis = data.ashtaLakshmiHits.filter(h => h.active)

  return (
    <div className={styles.section}>
      <GrahaProfileHeader chart={chart} id="Ra" />
      {!showFull && (
        <div className={styles.preview}>
          <div className={styles.previewText}>
            <Lock size={14} aria-hidden className={styles.previewLock} />
            {tp('freePreview')}
          </div>
          <Link href="/pricing" className={styles.plainLink}>
            <Button variant="primary" size="sm">{tc('viewPlans')}</Button>
          </Link>
        </div>
      )}

      <div className={styles.pillRow}>
        <Pill gold>{r.rashiName} · {tc('houseShort', { n: r.house })}</Pill>
        <Pill>{r.nakshatraName} {tc('padaShort', { n: r.pada })}</Pill>
        <Pill>{hi ? dignityHi(r.dignity) : r.dignity.replace('_', ' ')}</Pill>
        {data.upachaya.inUpachaya && <Pill gold>{tp('upachaya')}</Pill>}
        {data.shatruHantaFlag.active && <Pill gold>{tp('shatru')}</Pill>}
        {r.inRahuNakshatra && <Pill gold>{tp('ownNakshatra')}</Pill>}
        {(r.nearSunEclipse || r.nearMoonEclipse) && <Pill warn>{tp('eclipse')}</Pill>}
        {activeYogas.length > 0 && <Pill>{tc('yogasCount', { count: activeYogas.length })}</Pill>}
        {data.companions.length > 0 && (
          <Pill>{tc('yutiList', { names: data.companions.map(c => c.name).join(', ') })}</Pill>
        )}
      </div>

      <div
        className={clsx('mobile-tab-scroll', styles.tabBar)}
        role="tablist"
        aria-label={tp('sectionsAria')}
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
              {tp(`tabs.${t.id}`)}
              {locked && <Lock size={11} aria-hidden />}
            </button>
          )
        })}
      </div>

      {sub === 'overview' && (
        <div className={styles.section}>
          <Card>
            <Label>{tp('natalHouse', { n: data.houseFocus.house })}</Label>
            <div className={styles.houseTitle}>
              {data.houseFocus.title}
            </div>
            <div className={styles.themeRow}>
              {data.houseFocus.themes.map(t => <Pill key={t}>{t}</Pill>)}
              <Pill
                gold={
                  data.houseFocus.tone === 'upachaya'
                  || data.houseFocus.tone === 'shatru_hanta'
                  || data.houseFocus.tone === 'rajya'
                  || data.houseFocus.tone === 'supportive'
                  || data.houseFocus.tone === 'spiritual'
                }
                warn={
                  data.houseFocus.tone === 'dusthana'
                  || data.houseFocus.tone === 'watched'
                }
              >
                {tp(`tone.${data.houseFocus.tone}`)}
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
            <Label>{tp('lbl.key_flags')}</Label>
            <FlagRow flag={data.upachayaFlag} />
            <FlagRow flag={data.shatruHantaFlag} />
            <FlagRow flag={data.king10thFlag} />
            <FlagRow flag={data.rahuNakshatraFlag} />
            <FlagRow flag={data.eclipseFlag} />
            <FlagRow flag={data.absorbFlag} />
            <FlagRow flag={data.sleepMakarFlag} />
            <FlagRow flag={data.ashtaLakshmiYoga} />
          </Card>

          {activeYogas.length > 0 && (
            <Card>
              <Label>{tp('lbl.active_yogas')}</Label>
              {activeYogas.map(y => (
                <div key={y.id} className={styles.entry}>
                  <div className={styles.aspectHitTitle}>{y.name}</div>
                  <p className={styles.flagText}>
                    {y.detail}
                  </p>
                </div>
              ))}
            </Card>
          )}

          <Card>
            <Label>{tc('companions')}</Label>
            <p className={styles.detail}>
              {data.companionNote}
            </p>
          </Card>

          <Card>
            <Label>{tp('lbl.summary')}</Label>
            <div className={styles.attrGridNarrow}>
              {data.summaryAttrs.map(a => (
                <div key={a.label}>
                  <div className={styles.attrLabel}>
                    {a.label}
                  </div>
                  <div className={styles.attrValueLarge}>{a.value}</div>
                </div>
              ))}
            </div>
          </Card>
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
            <Label>{tp('lbl.philosophy')}</Label>
            <ul className={styles.list}>
              {data.philosophy.map(n => <li key={n}>{n}</li>)}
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
            <Label>{tp('lbl.zodiacal_quick_ref')}</Label>
            {data.zodiacal.map(z => (
              <div key={z.label} className={styles.pairRow}>
                <span className={styles.pairKey}>{z.label}</span>
                <span className={styles.attrValue}>{z.value}</span>
              </div>
            ))}
          </Card>
          <Card>
            <Label>{tp('lbl.rahu_nakshatras')}</Label>
            {data.nakshatraTeachings.map(n => (
              <div key={n.index} className={clsx(styles.entry, !n.isNatal && styles.entryDim)}>
                <div className={styles.tagRow}>
                  <strong className={clsx(styles.entryTitle, n.isNatal && styles.natalText)}>
                    {n.name}
                  </strong>
                  <Pill>{n.rashiName}</Pill>
                  <Pill>{n.deity}</Pill>
                  {n.isNatal && <Pill gold>{tc('natalPill')}</Pill>}
                </div>
                <ul className={clsx(styles.list, styles.listSmall, styles.listGapSmall)}>
                  {n.traits.map(t => <li key={t}>{t}</li>)}
                </ul>
              </div>
            ))}
          </Card>
          <Card>
            <Label>{tp('lbl.sleep_nidr')}</Label>
            <ul className={styles.list}>
              {data.sleepTeaching.map(t => <li key={t}>{t}</li>)}
            </ul>
          </Card>
          <Card>
            <Label>{tp('lbl.maturity_dasha')}</Label>
            <p className={clsx(styles.body, styles.bodyRelaxed)}>
              {data.naturalAgeNote}
            </p>
            <p className={styles.afterNoteLarge}>
              {data.dashaNote}
            </p>
          </Card>
        </div>
      )}

      {showFull && sub === 'classical' && (
        <div className={styles.sectionTight}>
          <div className={styles.wrapRow}>
            {(['mixed', 'natal', 'houses', 'signs'] as ClassicalView[]).map(v => (
              <button
                key={v}
                type="button"
                onClick={() => setClassicalView(v)}
                className={clsx(styles.viewPill, classicalView === v && styles.viewPillActive)}
              >
                {tc(`cv.${v}`)}
              </button>
            ))}
          </div>

          {classicalView === 'mixed' && data.classical.natalMixed && (
            <Card>
              <Label>{tp('lbl.mixed_natal_layers')}</Label>
              <LayerStack layers={data.classical.natalMixed.layers} />
            </Card>
          )}

          {classicalView === 'natal' && (
            <>
              {hi && <p className={styles.fine}>{tc('classicalNoteHi')}</p>}
              <Card>
                <Label>{tp('lbl.natal_house_classical')}</Label>
                <ClassicalNotesList quiet={hi} title={tc('classicalSources')} notes={data.classical.natalHouseClassical} />
                {data.classical.platformNatalHouseFull && (
                  <p className={styles.bodySpaced}>
                    {data.classical.platformNatalHouseFull}
                  </p>
                )}
              </Card>
              <Card>
                <Label>{tp('lbl.natal_sign_classical')}</Label>
                <ClassicalNotesList quiet={hi} title={tc('classicalSources')} notes={data.classical.natalSignClassical} />
                {data.classical.platformNatalSignFull && (
                  <p className={styles.bodySpaced}>
                    {data.classical.platformNatalSignFull}
                  </p>
                )}
              </Card>
              <Card>
                <Label>{tp('lbl.vakri_always_for_rahu')}</Label>
                <ClassicalNotesList quiet={hi} title={tc('classicalSources')} notes={data.classical.vakriAst} />
              </Card>
            </>
          )}

          {classicalView === 'houses' && data.classical.allHouses.map(h => (
            <Card key={h.house}>
              <Label>
                {tc('house', { n: h.house })}{h.isNatal ? ` · ${tc('natalPill')}` : ''}
              </Label>
              <ClassicalNotesList quiet={hi} title={tc('classicalSources')} notes={h.classical} />
              {h.isNatal && <LayerStack layers={h.mixedLayers} compact />}
            </Card>
          ))}

          {classicalView === 'signs' && data.classical.allSigns.map(s => (
            <Card key={s.rashi}>
              <Label>
                {s.rashiName}{s.isNatal ? ` · ${tc('natalPill')}` : ''}
              </Label>
              <ClassicalNotesList quiet={hi} title={tc('classicalSources')} notes={s.classical} />
              {s.isNatal && <LayerStack layers={s.mixedLayers} compact />}
            </Card>
          ))}
        </div>
      )}

      {showFull && sub === 'houses' && (
        <div className={styles.sectionTight}>
          <Card>
            <Label>{tp('lbl.upachaya')}</Label>
            <p className={styles.body}>
              {data.upachaya.detail}
            </p>
          </Card>
          {data.allHouseFocus.map(h => (
            <Card key={h.house}>
              <div className={clsx(styles.tagRow, styles.tagRowBelow)}>
                <strong className={clsx(styles.entryTitleLarge, h.house === data.houseFocus.house && styles.natalText)}>
                  {h.title}
                </strong>
                {h.house === data.houseFocus.house && <Pill gold>{tc('natalPill')}</Pill>}
                <Pill
                  gold={h.tone === 'upachaya' || h.tone === 'shatru_hanta' || h.tone === 'rajya'}
                  warn={h.tone === 'dusthana' || h.tone === 'watched'}
                >
                  {tp(`tone.${h.tone}`)}
                </Pill>
              </div>
              <div className={styles.themeRowBelow}>
                {h.themes.map(t => <Pill key={t}>{t}</Pill>)}
              </div>
              <ul className={clsx(styles.list, styles.listSmall)}>
                {h.notes.map(n => <li key={n}>{n}</li>)}
              </ul>
            </Card>
          ))}
        </div>
      )}

      {showFull && sub === 'yogas' && (
        <div className={styles.sectionTight}>
          <Card>
            <Label>{tp('lbl.ashta_lakshmi_yoga')}</Label>
            <FlagRow flag={data.ashtaLakshmiYoga} />
            <p className={styles.fineAfter}>
              {tp('lakshmiIntro')}
            </p>
          </Card>

          <Card>
            <Label>{tp('lbl.eight_lakshmis_pair_hits')}</Label>
            {data.ashtaLakshmiHits.map(hit => (
              <div key={hit.lakshmi.id} className={clsx(styles.entry, !hit.active && styles.entryFaded)}>
                <div className={styles.tagRow}>
                  <strong className={clsx(styles.entryTitle, hit.active && styles.natalText)}>
                    {hit.lakshmi.name}
                  </strong>
                  {hit.active ? <Pill gold>{tc('active')}</Pill> : <Pill>{tc('clear')}</Pill>}
                  {hit.sepDeg != null && <Pill>{hit.sepDeg.toFixed(1)}°</Pill>}
                </div>
                <p className={styles.entryText}>
                  {hit.lakshmi.signification}
                </p>
                <p className={styles.entryMeta}>
                  {hit.detail}
                </p>
              </div>
            ))}
            {activeLakshmis.length === 0 && (
              <p className={styles.emptySmall}>
                {tp('lakshmiNone')}
              </p>
            )}
          </Card>

          {data.yogas.map(y => (
            <Card key={y.id}>
              <div className={styles.spreadWrap}>
                <strong className={clsx(styles.entryTitleLarge, y.active && styles.natalText)}>
                  {y.name}
                </strong>
                <span className={clsx(styles.yogaState, y.active && styles.yogaStateActive)}>
                  {y.active ? tc('active') : tc('clear')}
                </span>
              </div>
              <p className={styles.detailSpaced}>
                {y.detail}
              </p>
              {y.active && (
                <>
                  <Label>{tp('lbl.effects')}</Label>
                  <ul className={clsx(styles.list, styles.listSmall, styles.listBelow)}>
                    {y.effects.map(e => <li key={e}>{e}</li>)}
                  </ul>
                  <Label>{tp('lbl.positives')}</Label>
                  <ul className={clsx(styles.list, styles.listSmall)}>
                    {y.positives.map(e => <li key={e}>{e}</li>)}
                  </ul>
                </>
              )}
            </Card>
          ))}
        </div>
      )}

      {showFull && sub === 'lore' && (
        <div className={styles.sectionTight}>
          <Card>
            <Label>{tc('goldenRules')}</Label>
            <ul className={clsx(styles.list, styles.listLoose)}>
              {data.goldenRules.map(r => <li key={r}>{r}</li>)}
            </ul>
          </Card>
          <Card>
            <Label>{tp('lbl.critical_dictums')}</Label>
            <ul className={clsx(styles.list, styles.listLoose)}>
              {data.dictums.map(d => <li key={d}>{d}</li>)}
            </ul>
          </Card>
          <Card>
            <Label>{tp('lbl.dasha_vs_transit')}</Label>
            <ul className={clsx(styles.list, styles.listLoose)}>
              {data.dashaVsTransit.map(t => <li key={t}>{t}</li>)}
            </ul>
          </Card>
          <Card>
            <Label>{tp('lbl.k_l_sarp_clarification')}</Label>
            <ul className={clsx(styles.list, styles.listLoose)}>
              {data.kaalSarpNote.map(t => <li key={t}>{t}</li>)}
            </ul>
          </Card>
          <Card>
            <Label>{tp('lbl.mythology_samudra_manthan')}</Label>
            <ul className={clsx(styles.list, styles.listLoose)}>
              {data.mythology.map(t => <li key={t}>{t}</li>)}
            </ul>
          </Card>
          <Card>
            <Label>{tp('lbl.principles_from_the_myth')}</Label>
            <ul className={clsx(styles.list, styles.listLoose)}>
              {data.mythPrinciples.map(t => <li key={t}>{t}</li>)}
            </ul>
          </Card>
          <Card>
            <Label>{tp('lbl.remedies_conduct')}</Label>
            <ul className={clsx(styles.list, styles.listLoose)}>
              {data.remedies.map(t => <li key={t}>{t}</li>)}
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
              {tp('footer')}
            </div>
          </Card>
        </div>
      )}
    </div>
  )
}
