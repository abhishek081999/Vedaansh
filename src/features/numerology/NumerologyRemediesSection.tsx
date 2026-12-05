'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/numerology/NumerologyRemediesSection.tsx
//  Personalized remedy package — focus numbers, weekly plan,
//  mantras, gemstones, colours and prioritized actions
// ─────────────────────────────────────────────────────────────

import React from 'react'
import { useTranslations } from 'next-intl'
import type { NumerologyReport } from '@/lib/engine/numerology/calc'
import type { RemedyPriority } from '@/lib/engine/numerology/remedies'
import { getNumberProfile, type CoreNumber } from '@/lib/engine/numerology/data'
import { NumberOrb, SectionCard, TagList, gridColumns, useNumerologyLang } from './shared'
import { cn } from '@/lib/ui/cn'
import css from './NumerologyRemediesSection.module.css'

const PRIORITY_CLASS: Record<RemedyPriority, string> = {
  urgent: css.pUrgent,
  important: css.pImportant,
  supportive: css.pSupportive,
}

const CATEGORIES = ['mantra', 'gemstone', 'donation', 'fasting', 'color', 'lifestyle', 'worship', 'direction', 'name'] as const

export function NumerologyRemediesSection({ report }: { report: NumerologyReport }) {
  const t = useTranslations('numerology.remedies')
  const tp = useTranslations('numerology.priority')
  const tc = useTranslations('numerology.category')
  const lang = useNumerologyLang()
  const { remedies: r, moolank, bhagyank, cycles } = report

  const role = (n: CoreNumber) => (
    n === moolank.value ? t('moolank') : n === bhagyank.value ? t('bhagyank') : n === cycles.personalYear ? t('year') : t('support')
  )

  return (
    <div className={css.root}>
      <SectionCard title={t('focusTitle')} accent="var(--gold)" subtitle={r.summary}>
        <div className={css.focusRow}>
          {r.focusNumbers.map(n => (
            <div key={n} className={css.focusItem}>
              <NumberOrb value={n} size={42} />
              <div className={css.planetMeta}>
                {getNumberProfile(n, lang).planet}
                <div className={css.role}>{role(n)}</div>
              </div>
            </div>
          ))}
        </div>
      </SectionCard>

      <div style={gridColumns(280)}>
        <SectionCard title={t('wearTitle')}>
          <div className={css.wearBody}>
            <div><strong className={css.teal}>{t('favour')}</strong> {r.wearToday.colors.join(', ')}</div>
            <div><strong className={css.rose}>{t('avoid')}</strong> {r.wearToday.avoid.join(', ')}</div>
            <div><strong className={css.goldText}>{t('metal')}</strong> {r.wearToday.metal}</div>
          </div>
        </SectionCard>

        <SectionCard title={t('mantraTitle')}>
          {r.mantraQueue.map(m => (
            <div key={m.number} className={css.mantraItem}>
              <div className={css.mantraMeta}>
                #{m.number} · {m.deity} · {m.count}
              </div>
              <div className={css.mantraText}>{m.mantra}</div>
            </div>
          ))}
        </SectionCard>
      </div>

      <SectionCard title={t('gemTitle')} subtitle={t('gemSub')}>
        <div style={gridColumns(220)}>
          {r.gemstoneAdvice.map((g, i) => (
            <div key={i} className={css.tile}>
              <div className={css.tileTitle}>{g.primary}</div>
              <div className={css.tileSub}>{t('substitute', { gem: g.substitute })}</div>
              <div className={css.tileNote}>{g.caution}</div>
            </div>
          ))}
        </div>
      </SectionCard>

      <SectionCard title={t('weekTitle')} subtitle={t('weekSub')}>
        {r.weeklyPlan.length === 0 ? (
          <p className={css.none}>{t('noWeek')}</p>
        ) : (
          <div style={gridColumns(240)}>
            {r.weeklyPlan.map(w => (
              <div key={w.day} className={css.tile}>
                <div className={css.dayTitle}>{w.day}</div>
                <ul className={css.dayList}>
                  {w.actions.map(a => <li key={a}>{a}</li>)}
                </ul>
              </div>
            ))}
          </div>
        )}
      </SectionCard>

      <SectionCard title={t('actionsTitle')} subtitle={t('actionsSub')}>
        <div className={css.actions}>
          {r.items.map(item => (
            <div key={item.id} className={cn(css.action, PRIORITY_CLASS[item.priority])}>
              <div className={css.actionMeta}>
                <span className={cn(css.priority, PRIORITY_CLASS[item.priority])}>
                  {tp(item.priority)}
                </span>
                <span className={css.category}>
                  {(CATEGORIES as readonly string[]).includes(item.category) ? tc(item.category as typeof CATEGORIES[number]) : item.category}
                </span>
              </div>
              <div>
                <div className={css.actionTitle}>
                  {item.title}
                  {item.forNumber != null && (
                    <span className={css.forNumber}>#{item.forNumber}</span>
                  )}
                </div>
                <div className={css.actionDetail}>{item.detail}</div>
                <div className={css.actionSource}>{t('source', { source: item.source })}</div>
              </div>
            </div>
          ))}
        </div>
      </SectionCard>

      <SectionCard title={t('quickTitle')} subtitle={t('quickSub')}>
        <div style={gridColumns(280)}>
          {[moolank.value, bhagyank.value].filter((n, i, a) => a.indexOf(n) === i).map(n => {
            const p = getNumberProfile(n, lang)
            return (
              <div key={n} className={css.quickTile}>
                <div className={css.quickHead}>
                  <NumberOrb value={n} size={36} />
                  <div>
                    <div className={css.quickPlanet}>{p.planet}</div>
                    <div className={css.quickDeity}>{p.deity} · {p.fastingDay}</div>
                  </div>
                </div>
                <TagList items={p.luckyColors} color="var(--teal)" />
                <ul className={css.quickList}>
                  {p.remedies.map(x => <li key={x}>{x}</li>)}
                </ul>
              </div>
            )
          })}
        </div>
      </SectionCard>
    </div>
  )
}
