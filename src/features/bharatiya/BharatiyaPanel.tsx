'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/bharatiya/BharatiyaPanel.tsx
//  The personal reading first (brief, life areas, running dasha,
//  planets), then the full reference folded: parts as tabs, topics as
//  collapsible sections, every rule marked met / not met / reference.
//  Free gets counts and one part and one area in full (the server sends it so).
// ─────────────────────────────────────────────────────────────

import React, { useMemo, useRef, useState } from 'react'
import { useTranslations } from 'next-intl'
import { useSession } from 'next-auth/react'
import { PlanGate } from '@/components/ui/patterns/PlanGate'
import { ReadingPending } from '@/components/ui/patterns/ReadingPending'
import { useReading } from '@/hooks/useReading'
import type { BjRuleOut, BjTopicOut } from '@/lib/engine/bharatiyaJyotish/rules'
import type { BharatiyaReadingResult } from '@/lib/readings/bharatiya'
import type { ChartOutput } from '@/types/astrology'
import { BharatiyaChartSnapshot } from './BharatiyaChartSnapshot'
import { PersonalReading, type BjChartFocus } from './PersonalReading'
import css from './Bharatiya.module.css'

type Show = 'all' | 'met'
/** Part the server sends in full to Free (must match BHARATIYA_FREE_PART in src/lib/readings/bharatiya.ts). */
const FREE_PART = 'body'

function matches(q: string, ...texts: (string | null | undefined)[]) {
  return !q || texts.some((s) => s?.toLowerCase().includes(q))
}

function RuleRow({ rule }: { rule: BjRuleOut }) {
  const t = useTranslations('bharatiya.panel')
  const label = rule.applies === true ? t('met') : rule.applies === false ? t('notMet') : t('reference')
  return (
    <li className={`${css.rule} ${rule.applies ? css.ruleMet : ''}`}>
      <span className={`${css.status} ${rule.applies ? `${css.statusMet} ${css[rule.tone]}` : ''}`}>
        {rule.applies === true ? '● ' : rule.applies === false ? '○ ' : '◇ '}
        {label}
      </span>
      <span>{rule.text}</span>
    </li>
  )
}

function Teaser() {
  return (
    <div className={css.teaser} aria-hidden>
      {[92, 78, 85, 64].map((w) => (
        <span key={w} className={css.teaserLine} style={{ width: `${w}%` }} />
      ))}
    </div>
  )
}

function TopicSection({
  topic, show, q, open, full, female, userPlan,
}: {
  topic: BjTopicOut; show: Show; q: string; open: boolean; full: boolean; female: boolean; userPlan: 'free' | 'gold' | 'platinum'
}) {
  const t = useTranslations('bharatiya.panel')
  const locked = !full && topic.rules.every((r) => !r.text)
  const rules = topic.rules.filter((r) => (show === 'all' || r.applies === true) && matches(q, r.text))
  const badge = topic.checked > 0 ? t('metCount', { hits: topic.hits, checked: topic.checked }) : t('referenceOnly')

  return (
    <details className={css.topic} open={open}>
      <summary>
        <span className={css.topicTitle}>{topic.title}</span>
        <span className={`${css.badge} ${topic.hits > 0 ? css.badgeHit : ''}`}>{badge}</span>
      </summary>
      <div className={css.body}>
        {locked ? (
          <PlanGate userPlan={userPlan} required="gold" featureName={t('goldFeature')}>
            <Teaser />
            <p className={css.empty}>{t('teaserLine')}</p>
          </PlanGate>
        ) : (
          <>
            {topic.part === 'women' && !female && <p className={css.empty}>{t('forWomen')}</p>}
            {topic.intro && <p className={css.intro}>{topic.intro}</p>}
            {topic.derived.length > 0 && (
              <div>
                <p className={css.sub}>{t('worked')}</p>
                <ul className={css.worked}>{topic.derived.map((d, i) => <li key={i}>{d}</li>)}</ul>
              </div>
            )}
            {topic.notes.length > 0 && show === 'all' && (
              <div>
                <p className={css.sub}>{t('teaching')}</p>
                <ul className={css.notes}>{topic.notes.filter((n) => matches(q, n)).map((n, i) => <li key={i}>{n}</li>)}</ul>
              </div>
            )}
            {rules.length > 0 ? (
              <ul className={css.rules}>{rules.map((r) => <RuleRow key={r.id} rule={r} />)}</ul>
            ) : (
              <p className={css.empty}>{q ? t('noMatch') : show === 'met' ? t('nothingMet') : null}</p>
            )}
          </>
        )}
      </div>
    </details>
  )
}

export default function BharatiyaPanel({ chart }: { chart: ChartOutput }) {
  const t = useTranslations('bharatiya.panel')
  const tp = useTranslations('bharatiya.page')
  const { data: session } = useSession()
  const userPlan = session?.user?.plan ?? 'free'
  const { data, error, loading } = useReading<BharatiyaReadingResult>('bharatiya', chart)
  const [tab, setTab] = useState<string | null>(null)
  const [show, setShow] = useState<Show>('all')
  const [query, setQuery] = useState('')
  const [openAll, setOpenAll] = useState(false)
  const [focus, setFocus] = useState<BjChartFocus | null>(null)
  const chartRef = useRef<HTMLDivElement>(null)
  const pickFocus = (f: BjChartFocus | null) => {
    setFocus(f)
    if (f) chartRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }
  const q = query.trim().toLowerCase()
  const female = chart.meta.gender === 'female'

  // Free opens on the part it can read in full; paid plans on the first part.
  const active = tab ?? (data && !data.full ? FREE_PART : data?.parts[0]?.id) ?? FREE_PART
  const part = useMemo(() => data?.parts.find((p) => p.id === active) ?? null, [data, active])

  if (!data) {
    return (
      <div className={css.root}>
        <BharatiyaChartSnapshot chart={chart} userPlan={userPlan} />
        <ReadingPending error={error ?? (loading ? tp('loading') : null)} />
      </div>
    )
  }

  const topics = (part?.topics ?? []).filter((tp2) =>
    (show === 'all' || tp2.hits > 0) && (!q || matches(q, tp2.title, tp2.intro, ...tp2.notes, ...tp2.derived, ...tp2.rules.map((r) => r.text))),
  )

  return (
    <div className={css.root}>
      <BharatiyaChartSnapshot chart={chart} userPlan={userPlan} focus={focus} onClearFocus={() => setFocus(null)} chartRef={chartRef} />

      <header className={css.head}>
        <div>
          <h1 className={css.title}>{tp('title')}</h1>
          <p className={css.lead}>{tp('description')}</p>
        </div>
      </header>

      <PersonalReading personal={data.personal} full={data.full} userPlan={userPlan} focusId={focus?.id ?? null} onFocus={pickFocus} />

      <details className={css.reference}>
        <summary>
          <span className={css.referenceTitle}>{t('referenceTitle')}</span>
          <span className={css.stats}>{t('stats', data.totals)}</span>
        </summary>
        <div className={css.referenceBody}>
        <div className={css.controls}>
          <div className={css.segment} role="group">
            <button type="button" aria-pressed={show === 'all'} onClick={() => setShow('all')}>{t('showAll')}</button>
            <button type="button" aria-pressed={show === 'met'} onClick={() => setShow('met')}>{t('showMet')}</button>
          </div>
          <input
            className={css.search}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('search')}
            aria-label={t('searchLabel')}
          />
          <button type="button" className={css.linkButton} onClick={() => setOpenAll((v) => !v)}>
            {openAll ? t('collapseAll') : t('expandAll')}
          </button>
        </div>

      <div className={css.tabs} role="tablist">
        {data.parts.map((p) => {
          const hits = p.topics.reduce((n, x) => n + x.hits, 0)
          return (
            <button key={p.id} type="button" role="tab" aria-selected={active === p.id} className={css.tab} onClick={() => setTab(p.id)}>
              {p.title}
              <span className={css.tabCount}>{hits}</span>
            </button>
          )
        })}
      </div>

        <div className={css.list} role="tabpanel" key={`${active}-${openAll}`}>
          {topics.length === 0 && <p className={css.empty}>{q ? t('noMatch') : t('nothingMet')}</p>}
          {topics.map((topic) => (
            <TopicSection
              key={topic.id}
              topic={topic}
              show={show}
              q={q}
              open={openAll || Boolean(q)}
              full={data.full}
              female={female}
              userPlan={userPlan}
            />
          ))}
        </div>
        </div>
      </details>
    </div>
  )
}
