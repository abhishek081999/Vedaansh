'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/houses/LagnaSpiritualGuide.tsx
//  Lagna as spiritual consciousness lens — chart-aware teaching
// ─────────────────────────────────────────────────────────────

import React, { useMemo, useState } from 'react'
import { BookOpen, ChevronDown, Sparkles } from 'lucide-react'
import type { Rashi } from '@/types/astrology'
import { RASHI_NAMES } from '@/types/astrology'
import { useTranslations } from 'next-intl'
import { useLang } from '@/i18n/useLang'
import { RASHI_HI } from '@/i18n/jyotish'
import {
  getChartLagnaSpirituality,
  getLagnaElementRows,
  getLagnaSpiritualRows,
  type LagnaElementId,
} from '@/lib/engine/lagnaSpirituality'
import { cn } from '@/lib/ui/cn'
import css from './LagnaSpiritualGuide.module.css'

interface LagnaSpiritualGuideProps {
  ascRashi: Rashi
}

/** Text colour of each element. */
const ELEMENT_TONE: Record<LagnaElementId, string> = {
  fire: css.fire,
  earth: css.earth,
  air: css.air,
  water: css.water,
}

/** Sets --tone for the element's tinted border and fill. */
const ELEMENT_VAR: Record<LagnaElementId, string> = {
  fire: css.vFire,
  earth: css.vEarth,
  air: css.vAir,
  water: css.vWater,
}

export function LagnaSpiritualGuide({ ascRashi }: LagnaSpiritualGuideProps) {
  const t = useTranslations('houseGuide.spiritual')
  const { hi, lang } = useLang()
  const data = useMemo(() => getChartLagnaSpirituality(ascRashi, lang), [ascRashi, lang])
  const elementRows = useMemo(() => getLagnaElementRows(lang), [lang])
  const lagnaRows = useMemo(() => getLagnaSpiritualRows(lang), [lang])
  const [elementsOpen, setElementsOpen] = useState(false)
  const [allLagnasOpen, setAllLagnasOpen] = useState(false)
  const [principlesOpen, setPrinciplesOpen] = useState(true)

  const { lagna, element, principles, note } = data
  const tone = ELEMENT_TONE[element.id]

  return (
    <div className={cn('card', css.card)}>
      <div>
        <div className={css.label}>
          <Sparkles size={12} aria-hidden className={css.gold} />
          {t('label')}
        </div>
        <p className={css.note}>
          {note}
        </p>
      </div>

      {/* This chart's lagna */}
      <div className={cn(css.lagna, ELEMENT_VAR[element.id])}>
        <div className={css.lagnaHead}>
          <div>
            <div className={css.lagnaName}>
              {lagna.name} ({lagna.sanskrit})
            </div>
            <div className={cn(css.lagnaElement, tone)}>
              {element.name} · {element.sanskrit}
            </div>
          </div>
          <span className={cn(css.badge, tone)}>
            {t('yourLagna')}
          </span>
        </div>

        <Field label={t('primary')} value={lagna.primaryConsciousness} />
        <Field label={t('subconscious')} value={lagna.subconsciousEnergy} />
        <Field label={t('fear')} value={lagna.invisibleFear} />
        <Field label={t('ego')} value={lagna.egoType} />
        <Field label={t('purpose')} value={lagna.purpose} />
        <Field label={t('pattern')} value={lagna.lifePattern} />
        <Field label={t('breaks')} value={lagna.whatBreaksPattern} />

        <div className={css.elementBox}>
          <div className={css.mini}>{t('birth')}</div>
          <p className={css.body}>{element.birthConsciousness}</p>
          <div className={cn(css.mini, css.miniGap)}>{t('path')}</div>
          <p className={css.body}>{element.spiritualPath}</p>
          <div className={cn(css.mini, css.miniGap)}>{t('method')}</div>
          <p className={css.body}>{element.understandingMethod}</p>
          <div className={cn(css.mini, css.miniGap)}>{t('liberation')}</div>
          <p className={css.body}>
            {element.liberationPath}
            <span className={css.muted}> · {element.liberationSanskrit}</span>
          </p>
          <div className={cn(css.mini, css.miniGap)}>{t('challenge')}</div>
          <p className={css.body}>{element.challenge}</p>
        </div>
      </div>

      {/* Four elements table */}
      <Collapsible
        open={elementsOpen}
        onToggle={() => setElementsOpen((o) => !o)}
        title={t('elementsTitle')}
      >
        <div className={css.scroll}>
          <div className={cn(css.table, css.tableElements)}>
            <div className={cn(css.head, css.colsElements)}>
              <span>{t('colElement')}</span>
              <span>{t('colSigns')}</span>
              <span>{t('colPath')}</span>
              <span>{t('colLiberation')}</span>
              <span>{t('colFear')}</span>
            </div>
            {elementRows.map((row) => (
                <div key={row.id} className={cn(css.row, css.colsElements, row.id === element.id && css.rowActive, ELEMENT_VAR[row.id])}>
                  <span className={cn(css.strong, ELEMENT_TONE[row.id])}>
                    {row.name}
                    <div className={css.sub}>
                      {row.sanskrit}
                    </div>
                  </span>
                  <span className={css.secondary}>
                    {row.signs.map((s) => (hi ? RASHI_HI[s] : RASHI_NAMES[s])).join(', ')}
                  </span>
                  <span className={css.secondary}>
                    {row.spiritualPath}
                    <div className={css.subLine}>{row.understandingMethod}</div>
                  </span>
                  <span className={cn(css.primary, css.strong)}>
                    {row.liberationPath}
                  </span>
                  <span className={css.secondary}>{row.fearPattern}</span>
                </div>
            ))}
          </div>
        </div>
      </Collapsible>

      {/* All 12 lagnas */}
      <Collapsible
        open={allLagnasOpen}
        onToggle={() => setAllLagnasOpen((o) => !o)}
        title={t('allTitle')}
      >
        <div className={css.scroll}>
          <div className={cn(css.table, css.tableLagnas)}>
            <div className={cn(css.head, css.colsLagnas)}>
              <span>{t('colLagna')}</span>
              <span>{t('colElement')}</span>
              <span>{t('colConsciousness')}</span>
              <span>{t('colPurpose')}</span>
              <span>{t('colBreaks')}</span>
            </div>
            {lagnaRows.map((row) => {
              const active = row.rashi === ascRashi
              const el = ELEMENT_TONE[row.elementId]
              return (
                <div key={row.rashi} className={cn(css.row, css.colsLagnas, active && css.rowActive, ELEMENT_VAR[row.elementId])}>
                  <span className={cn(css.strong, active ? el : css.primary)}>
                    {row.name}
                    <div className={css.sub}>
                      {row.sanskrit}
                    </div>
                  </span>
                  <span className={cn(css.strong, css.capitalize, el)}>
                    {t(`element.${row.elementId}`)}
                  </span>
                  <span className={css.secondary}>
                    {row.primaryConsciousness}
                    <div className={css.subLine}>{row.invisibleFear}</div>
                  </span>
                  <span className={css.secondary}>
                    {row.purpose}
                    <div className={css.subLine}>{row.lifePattern}</div>
                  </span>
                  <span className={cn(css.primary, css.strong)}>
                    {row.whatBreaksPattern}
                  </span>
                </div>
              )
            })}
          </div>
        </div>
      </Collapsible>

      {/* Principles */}
      <div className={css.section}>
        <button
          type="button"
          onClick={() => setPrinciplesOpen((o) => !o)}
          aria-expanded={principlesOpen}
          className={cn(css.toggle, css.toggleTall)}
        >
          <BookOpen size={16} className={css.bookIcon} aria-hidden />
          <span className={cn(css.toggleTitle, css.toggleTitleLarge)}>
            {t('principles')}
          </span>
          <ChevronDown size={16} aria-hidden className={cn(css.chevron, principlesOpen && css.chevronOpen)} />
        </button>
        {principlesOpen ? (
          <div className={css.principles}>
            {principles.map((p) => (
              <div key={p.id} className={css.principle}>
                <h4 className={css.principleTitle}>
                  {p.title}
                </h4>
                <p className={css.note}>
                  {p.body}
                </p>
              </div>
            ))}
          </div>
        ) : null}
      </div>
    </div>
  )
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div className={css.field}>
      <div className={css.mini}>{label}</div>
      <p className={css.body}>{value}</p>
    </div>
  )
}

function Collapsible({
  open,
  onToggle,
  title,
  children,
}: {
  open: boolean
  onToggle: () => void
  title: string
  children: React.ReactNode
}) {
  return (
    <div className={css.section}>
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className={css.toggle}
      >
        <span className={css.toggleTitle}>
          {title}
        </span>
        <ChevronDown size={16} aria-hidden className={cn(css.chevron, open && css.chevronOpen)} />
      </button>
      {open ? (
        <div className={css.panel}>
          {children}
        </div>
      ) : null}
    </div>
  )
}
