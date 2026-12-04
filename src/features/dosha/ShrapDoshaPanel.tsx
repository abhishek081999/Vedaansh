'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/dosha/ShrapDoshaPanel.tsx
//  Shrap / Dosha analysis desk — Gold full reading
// ─────────────────────────────────────────────────────────────

import React, { useMemo, useState } from 'react'
import { useTranslations } from 'next-intl'
import type { ChartOutput, UserPlan } from '@/types/astrology'
import { useLang } from '@/i18n/useLang'
import { PlanGate } from '@/components/ui/patterns/PlanGate'
import { planMeetsUiGate } from '@/lib/ui/planGate'
import {
  analyzeShrapDosha,
  type ShrapDoshaVerdict,
  type ShrapSeverity,
} from '@/lib/engine/shrapDosha'
import { cn } from '@/lib/ui/cn'
import s from './ShrapDoshaPanel.module.css'

type View = 'overview' | 'doshas' | 'children' | 'addiction' | 'lending' | 'remedies'

const VIEW_IDS: View[] = ['overview', 'doshas', 'children', 'addiction', 'lending', 'remedies']

/** Sets --sev for the pill, accent borders and summary cells. */
const SEV_CLASS: Record<ShrapSeverity, string> = {
  clear: s.sevClear,
  watch: s.sevWatch,
  strong: s.sevStrong,
}

interface Props {
  chart: ChartOutput
  userPlan?: UserPlan
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <div className={cn('label-caps', s.sectionLabel)}>
      {children}
    </div>
  )
}

function SeverityPill({ severity }: { severity: ShrapSeverity }) {
  const t = useTranslations('dosha.severity')
  return (
    <span className={cn(s.pill, SEV_CLASS[severity])}>
      {t(severity)}
    </span>
  )
}

function List({ items, className }: { items: string[]; className?: string }) {
  return (
    <ul className={cn(s.list, className)}>
      {items.map(item => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  )
}

/** Headline card with a severity border, pill and body. */
function AccentCard({ severity, headline, children }: { severity: ShrapSeverity; headline: string; children: React.ReactNode }) {
  return (
    <article className={cn(s.accent, SEV_CLASS[severity])}>
      <div className={s.cardHead}>
        <div className={s.heavy}>{headline}</div>
        <SeverityPill severity={severity} />
      </div>
      {children}
    </article>
  )
}

function DoshaCard({ d }: { d: ShrapDoshaVerdict }) {
  const t = useTranslations('dosha.labels')
  return (
    <article className={cn(s.accent, s.dosha, SEV_CLASS[d.severity])}>
      <div className={s.doshaHead}>
        <div className={s.doshaName}>{d.label}</div>
        <SeverityPill severity={d.severity} />
      </div>
      <p className={s.text}>{d.summary}</p>
      <div className={s.meta}>
        {t('metaLine', { planet: d.primaryPlanet, house: d.primaryHouse, remedy: d.keyRemedy })}
      </div>
      {d.indicators.length > 0 && (
        <div>
          <SectionLabel>{t('indicators')}</SectionLabel>
          <ul className={cn(s.list, s.listSmall)}>
            {d.indicators.map(i => (
              <li key={i.id}>{i.text}</li>
            ))}
          </ul>
        </div>
      )}
      {d.present && (
        <>
          <div>
            <SectionLabel>{t('typicalEffects')}</SectionLabel>
            <List items={d.effects} className={s.listSmall} />
          </div>
          <div>
            <SectionLabel>{t('remedies')}</SectionLabel>
            <List items={d.remedies} className={s.listSmall} />
          </div>
        </>
      )}
    </article>
  )
}

/** Planet-and-house findings under the addiction view. */
function NoteCards({ label, notes }: { label: string; notes: { id: string; label: string; detail: string; severity: ShrapSeverity }[] }) {
  if (notes.length === 0) return null
  return (
    <div>
      <SectionLabel>{label}</SectionLabel>
      <div className={cn(s.stack, s.stackTight)}>
        {notes.map(n => (
          <article key={n.id} className={cn(s.accent, s.accentSmall, SEV_CLASS[n.severity])}>
            <div className={s.comboLabel}>{n.label}</div>
            <p className={s.comboText}>{n.detail}</p>
          </article>
        ))}
      </div>
    </div>
  )
}

export function ShrapDoshaPanel({ chart, userPlan = 'free' }: Props) {
  const tPanel = useTranslations('dosha.panel')
  const tViews = useTranslations('dosha.views')
  const tLabels = useTranslations('dosha.labels')
  const tTable = useTranslations('dosha.table')
  const { lang } = useLang()
  const full = planMeetsUiGate(userPlan, 'gold')
  const data = useMemo(() => analyzeShrapDosha(chart, Date.now(), lang), [chart, lang])
  const [view, setView] = useState<View>('overview')

  if (!data) {
    return (
      <div className={s.status}>
        {tPanel('noAscendant')}
      </div>
    )
  }

  return (
    <div className={s.root}>
      <header>
        <div className={cn('label-caps', s.eyebrow)}>{tPanel('eyebrow')}</div>
        <h2 className={s.headline}>{data.headline}</h2>
        <p className={s.overview}>
          {data.overview}
        </p>
        <p className={s.teaching}>
          {data.teachingNote}
        </p>
      </header>

      <div className={s.summary}>
        {data.summaryRows.map(row => (
          <div key={row.id} className={cn(s.sumCell, SEV_CLASS[row.severity])}>
            <div className={s.sumLabel}>{row.label}</div>
            <SeverityPill severity={row.severity} />
          </div>
        ))}
      </div>

      {!full && (
        <PlanGate userPlan={userPlan} required="gold" featureName={tPanel('featureName')}>
          <div className={s.locked}>
            <div className={s.lockedTitle}>{tPanel('gateTitle')}</div>
            <div className={s.lockedBody}>
              {tPanel('gateBody')}
            </div>
          </div>
        </PlanGate>
      )}

      {full && (
        <>
          <nav aria-label={tPanel('navAria')} className={s.nav}>
            {VIEW_IDS.map(id => (
              <button
                key={id}
                type="button"
                onClick={() => setView(id)}
                className={cn(s.viewBtn, id === view && s.viewOn)}
              >
                {tViews(`${id}.label`)}
              </button>
            ))}
          </nav>
          <p className={s.hint}>{tViews(`${view}.hint`)}</p>

          {view === 'overview' && (
            <div className={cn(s.stack, s.stackWide)}>
              <div className={s.scrollX}>
                <table className={s.table}>
                  <thead>
                    <tr className={s.headRow}>
                      <th className={s.th}>{tTable('dosha')}</th>
                      <th className={s.th}>{tTable('planet')}</th>
                      <th className={s.th}>{tTable('house')}</th>
                      <th className={s.th}>{tTable('keyRemedy')}</th>
                      <th className={s.th}>{tTable('status')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.summaryRows.map(row => (
                      <tr key={row.id}>
                        <td className={s.td}>{row.label}</td>
                        <td className={s.td}>{row.primaryPlanet}</td>
                        <td className={s.td}>{row.primaryHouse}</td>
                        <td className={cn(s.td, s.cSecondary)}>{row.keyRemedy}</td>
                        <td className={s.td}>
                          <SeverityPill severity={row.severity} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {data.prioritizedRemedies.length > 0 && (
                <div>
                  <SectionLabel>{tLabels('priorityRemedies')}</SectionLabel>
                  <List items={data.prioritizedRemedies} className={s.listLarge} />
                </div>
              )}
            </div>
          )}

          {view === 'doshas' && (
            <div className={cn(s.stack, s.stackWide)}>
              {data.doshas.map(d => (
                <DoshaCard key={d.id} d={d} />
              ))}
            </div>
          )}

          {view === 'children' && data.childrenFocus && (
            <div className={s.stack}>
              <AccentCard severity={data.childrenFocus.severity} headline={data.childrenFocus.headline}>
                <p className={s.text}>{data.childrenFocus.dashaNote}</p>
              </AccentCard>
              {data.childrenFocus.notes.length > 0 && (
                <List items={data.childrenFocus.notes} />
              )}
              <div>
                <SectionLabel>{tLabels('remedies')}</SectionLabel>
                <List items={data.childrenFocus.remedies} />
              </div>
            </div>
          )}

          {view === 'addiction' && data.addiction && (
            <div className={s.stack}>
              <p className={s.disclaimer}>{data.addiction.disclaimer}</p>
              <AccentCard severity={data.addiction.severity} headline={data.addiction.headline}>
                <p className={cn(s.text, s.textSmall)}>{data.addiction.dashaNote}</p>
                <p className={s.aside}>{data.addiction.childVsAdult}</p>
              </AccentCard>
              <div className={s.houses}>
                {data.addiction.primaryHouses.map(h => (
                  <div key={h.house} className={s.houseBox}>
                    <SectionLabel>{tLabels('houseN', { n: h.house })}</SectionLabel>
                    <div className={s.houseFlag}>{h.hit ? tLabels('flagged') : tLabels('quiet')}</div>
                    <p className={s.houseRole}>{h.role}</p>
                    <p className={s.houseDetail}>{h.detail}</p>
                  </div>
                ))}
              </div>
              <NoteCards label={tLabels('combinations')} notes={data.addiction.combinations} />
              <NoteCards label={tLabels('planetSignatures')} notes={data.addiction.planetSignatures} />
              <div>
                <SectionLabel>{tLabels('remedies')}</SectionLabel>
                <List items={data.addiction.remedies} />
              </div>
            </div>
          )}

          {view === 'lending' && data.lending && (
            <div className={s.stack}>
              <AccentCard severity={data.lending.severity} headline={data.lending.headline}>
                <div className={s.occupants}>
                  {tLabels('sixthOccupants', {
                    list: data.lending.sixthOccupants.length
                      ? data.lending.sixthOccupants.join(', ')
                      : tLabels('none'),
                  })}
                </div>
              </AccentCard>
              <List items={data.lending.notes} className={s.listLoose} />
              <div>
                <SectionLabel>{tLabels('beforeLend')}</SectionLabel>
                <List items={data.lending.checkList} />
              </div>
            </div>
          )}

          {view === 'remedies' && (
            <div className={s.stack}>
              {data.jupiterRemedy && (
                <AccentCard severity={data.jupiterRemedy.severity} headline={data.jupiterRemedy.headline}>
                  <p className={s.duration}>
                    {tLabels.rich('duration', {
                      days: data.jupiterRemedy.recommendedDays,
                      standard: data.jupiterRemedy.standardDays,
                      b: (c) => <strong>{c}</strong>,
                    })}
                  </p>
                  <List items={data.jupiterRemedy.notes} className={cn(s.listSmall, s.listTop)} />
                  <div className={cn(s.scrollX, s.scrollTop)}>
                    <table className={cn(s.table, s.tableSmall)}>
                      <thead>
                        <tr className={s.headRow}>
                          <th className={cn(s.th, s.thSmall)}>{tTable('jupiterCondition')}</th>
                          <th className={cn(s.th, s.thSmall)}>{tTable('effectOnRemedies')}</th>
                          <th className={cn(s.th, s.thSmall)}>{tTable('now')}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {data.jupiterRemedy.conditionTable.map(row => (
                          <tr key={row.condition}>
                            <td className={cn(s.td, s.tdSmall)}>{row.condition}</td>
                            <td className={cn(s.td, s.tdSmall, s.cSecondary)}>{row.effect}</td>
                            <td className={cn(s.td, s.tdSmall, row.active ? s.cGold : s.cMuted)}>
                              {row.active ? tLabels('active') : '—'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </AccentCard>
              )}
              <div>
                <SectionLabel>{tLabels('prioritizedStack')}</SectionLabel>
                <List items={data.prioritizedRemedies} className={s.listLarge} />
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}
