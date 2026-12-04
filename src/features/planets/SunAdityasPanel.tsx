'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/planets/SunAdityasPanel.tsx
//  Surya: 12 Adityas, karakatva, afflictions, spiritual notes
//  Free: overview teaser · Gold+: full sections
// ─────────────────────────────────────────────────────────────

import { Link } from '@/i18n/navigation'
import React, { useState } from 'react'
import {
  BookOpen,
  Compass,
  Flame,
  Lock,
  Sparkles,
  Sun as SunIcon,
  Zap,
} from 'lucide-react'
import type { ChartOutput, UserPlan } from '@/types/astrology'
import type { PlanetReading } from '@/lib/readings/planets'
import { useReading } from '@/hooks/useReading'
import { ReadingPending } from '@/components/ui/patterns/ReadingPending'
import { PlanGate } from '@/components/ui/patterns/PlanGate'
import { ChartScopeToggle, EmptyForChart, type ChartScope } from '@/components/ui/patterns/ChartScopeToggle'
import { Button } from '@/components/ui/primitives/Button'
import { useTranslations } from 'next-intl'
import { useLang } from '@/i18n/useLang'
import { dignityHi } from '@/lib/engine/locale/planetsA.util'
import { cn } from '@/lib/ui/cn'
import css from './SunAdityasPanel.module.css'

type SubTab = 'overview' | 'reading' | 'adityas' | 'spiritual' | 'afflictions'

const SUB_TABS: { id: SubTab; label: string; Icon: typeof SunIcon; free?: boolean }[] = [
  { id: 'overview', label: 'tabOverview', Icon: SunIcon, free: true },
  { id: 'reading', label: 'tabReading', Icon: Compass },
  { id: 'adityas', label: 'tabAdityas', Icon: Sparkles },
  { id: 'spiritual', label: 'tabSpiritual', Icon: Zap },
  { id: 'afflictions', label: 'tabAfflictions', Icon: Flame },
]

interface SunAdityasPanelProps {
  chart: ChartOutput
  userPlan?: UserPlan
}

export function SunAdityasPanel({ chart }: SunAdityasPanelProps) {
  const [sub, setSub] = useState<SubTab>('overview')
  const [scope, setScope] = useState<ChartScope>('chart')
  const t = useTranslations('planetsA.sunAdityas')
  const { hi } = useLang()
  // Built on the server for the plan in MongoDB (Free: overview fields only).
  const res = useReading<PlanetReading<'sun'>>('planet', chart, { planet: 'sun' })
  const showFull = res.data?.full ?? false
  const data = res.data?.data?.adityas ?? null
  const reading = res.data?.data?.method ?? null

  if (!res.data) return <ReadingPending error={res.error} />

  if (!data) {
    return (
      <div className={css.empty}>
        {t('unavailable')}
      </div>
    )
  }

  const select = (id: SubTab) => {
    if (!showFull && id !== 'overview') return
    setSub(id)
  }

  const activeAfflictions = data.afflictions.filter(f => f.active)

  return (
    <div className={css.root}>
      {!showFull && (
        <div className={css.preview}>
          <div className={css.previewText}>
            <Lock size={14} aria-hidden className={css.lockIcon} />
            {t('freeNote')}
          </div>
          <Link href="/pricing" className={css.plainLink}>
            <Button variant="primary" size="sm">{t('viewPlans')}</Button>
          </Link>
        </div>
      )}

      <div className={css.pills}>
        <Pill gold>{data.sun.rashiName} · {hi ? `भाव ${data.sun.house}` : `H${data.sun.house}`}</Pill>
        <Pill>{data.sun.nakshatraName} {hi ? `पद ${data.sun.pada}` : `P${data.sun.pada}`}</Pill>
        <Pill>{hi ? dignityHi(data.sun.dignity) : data.sun.dignity.replace('_', ' ')}</Pill>
        <Pill gold>{t('adityaPill', { name: data.primaryAditya.name })}</Pill>
        {data.pitruDosh.active && <Pill warn>{t('pitruDosh')}</Pill>}
        {activeAfflictions.map(a => (
          <Pill key={a.id} warn>{a.title}</Pill>
        ))}
      </div>

      <div
        className={cn('mobile-tab-scroll', css.tabs)}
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
              className={cn(css.tab, active && css.tabOn, locked && css.tabLocked)}
            >
              <tab.Icon size={13} aria-hidden />
              {t(tab.label)}
              {locked && <Lock size={11} aria-hidden />}
            </button>
          )
        })}
      </div>

      {sub === 'overview' && (
        <div className={css.stack}>
          <Card>
            <Label>{t('primaryAditya')}</Label>
            <div className={css.adityaName}>
              {data.primaryAditya.name}{' '}
              {!hi && <span className={css.adityaSkt}>{data.primaryAditya.sanskrit}</span>}
            </div>
            <p className={css.meaning}>
              {data.primaryAditya.meaning}
            </p>
            {data.matchingAdityas[0]?.reasons.length ? (
              <div className={css.why}>
                {t('why', { reasons: data.matchingAdityas[0].reasons.join(' · ') })}
              </div>
            ) : null}
            {!showFull && (
              <div className={css.lockLine}>
                <Lock size={12} aria-hidden /> {t('fullCatalogue')}
              </div>
            )}
          </Card>

          <Card>
            <Label>{t('coreKarakatva')}</Label>
            <ul className={css.list}>
              {data.karakatva.slice(0, showFull ? 99 : 5).map(k => <li key={k}>{k}</li>)}
            </ul>
          </Card>

          <Card>
            <Label>{t('dignity')}</Label>
            {data.dignityNotes.map(n => (
              <p key={n} className={css.note}>
                {n}
              </p>
            ))}
            {data.houseNotes.map(n => (
              <p key={n} className={css.noteMuted}>
                {n}
              </p>
            ))}
          </Card>

          {!showFull && (
            <PlanGate userPlan="free" required="gold" featureName={t('gateFeature')}>
              <div className={css.gateBox}>
                <div className={css.gateTitle}>{t('lockedFree')}</div>
                <div className={css.gateText}>
                  {t('lockedList')}
                </div>
              </div>
            </PlanGate>
          )}
        </div>
      )}

      {showFull && sub === 'reading' && reading && (
        <div className={cn(css.stack, css.stackTight)}>
          <p className={css.intro}>
            {t('readingIntro')}
          </p>

          {reading.steps.map(s => (
            <Card key={s.step}>
              <Label>{t('step', { n: s.step, title: s.title })}</Label>
              <div className={css.question}>{s.question}</div>
              <ul className={css.list}>
                {s.points.map(p => <li key={p}>{p}</li>)}
              </ul>
            </Card>
          ))}

          <div className={css.grid}>
            <Card>
              <Label>{t('motion')}</Label>
              <div className={css.value}>{reading.motion.label}</div>
              <p className={css.detail}>
                {reading.motion.detail}
              </p>
              <div className={css.tiny}>
                {t('motionDeg', { ex: reading.motion.degreesToExaltation.toFixed(0), deb: reading.motion.degreesToDebilitation.toFixed(0) })}
              </div>
            </Card>
            {reading.sandhi.active && (
              <Card>
                <Label>{t('sandhi')}</Label>
                <p className={cn(css.detail, css.detailFlush, css.detailRose)}>
                  {reading.sandhi.detail}
                </p>
              </Card>
            )}
            <Card>
              <Label>{t('solarMonth')}</Label>
              <div className={css.value}>
                {reading.solarMonth.month}{reading.solarMonth.aditya ? ` · ${reading.solarMonth.aditya}` : ''}
              </div>
              <p className={css.detail}>
                {t('solarMonthNote', { window: reading.solarMonth.approxBirthWindow })}
              </p>
            </Card>
            <Card>
              <Label>{t('bodySide')}</Label>
              <p className={cn(css.detail, css.detailFlush)}>
                {reading.bodySide.detail}
              </p>
            </Card>
          </div>

          <Card>
            <Label>{t('appearance')}</Label>
            <div className={cn(css.reason, reading.appearance.applies && css.teal)}>
              {reading.appearance.reason}
            </div>
            {reading.appearance.applies && (
              <ul className={css.list}>
                {reading.appearance.traits.map(tr => <li key={tr}>{tr}</li>)}
              </ul>
            )}
          </Card>

          <Card>
            <Label>{t('activationAges')}</Label>
            <ul className={css.list}>
              {reading.activationAges.map(a => (
                <li key={`${a.age}-${a.source}`}>
                  <strong>{a.age}</strong> — {a.source}{a.mahadasha ? t('mdRunning', { lord: a.mahadasha }) : ''}
                </li>
              ))}
            </ul>
            <p className={css.agesNote}>
              {t('agesNote')}
            </p>
          </Card>

          <Card>
            <Label>{t('practices')}</Label>
            <ul className={css.list}>
              {reading.practices.map(p => <li key={p}>{p}</li>)}
            </ul>
          </Card>

          <Card>
            <Label>{t('principles')}</Label>
            <ul className={css.list}>
              {reading.principles.map(p => <li key={p}>{p}</li>)}
            </ul>
          </Card>
        </div>
      )}

      {showFull && sub === 'adityas' && (
        <div className={cn(css.stack, css.stackTight)}>
          <ChartScopeToggle
            value={scope}
            onChange={setScope}
            chartCount={data.matchingAdityas.length}
            totalCount={data.allAdityas.length}
          />
          <p className={css.intro}>
            {scope === 'chart'
              ? t('adityasChart')
              : t('adityasAll')}
          </p>
          <div className={css.grid}>
            {(scope === 'chart' ? data.matchingAdityas.map(m => m.aditya) : data.allAdityas).map(a => {
              const match = data.matchingAdityas.find(m => m.aditya.id === a.id)
              const isPrimary = a.id === data.primaryAditya.id
              return (
                <div
                  key={a.id}
                  className={cn(css.aditya, match && css.adityaMatch, isPrimary && css.adityaPrimary)}
                >
                  <div className={css.split}>
                    <span className={css.adityaTitle}>
                      {a.name} {!hi && <span className={css.skt}>{a.sanskrit}</span>}
                      {isPrimary && <span className={css.tag}>{t('primary')}</span>}
                      {!isPrimary && match && <span className={cn(css.tag, css.teal)}>{t('match')}</span>}
                    </span>
                    {match && (
                      <span className={css.score}>{t('score', { n: match.score })}</span>
                    )}
                  </div>
                  <p className={css.adityaMeaning}>
                    {a.meaning}
                  </p>
                  <ul className={css.significance}>
                    {a.significance.slice(0, 3).map(s => <li key={s}>{s}</li>)}
                  </ul>
                  {match && match.reasons.length > 0 && (
                    <div className={css.reasons}>
                      {t('chartReasons', { reasons: match.reasons.join(' · ') })}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
          <Card>
            <Label>{t('otherNames')}</Label>
            <div className={css.names}>
              {data.otherNames.join(' · ')}
            </div>
            <p className={css.dashaNote}>
              {data.dashaNote}
            </p>
          </Card>
        </div>
      )}

      {showFull && sub === 'spiritual' && (
        <div className={cn(css.stack, css.stackTight)}>
          <Card>
            <Label>{t('physical')}</Label>
            <div className={css.line}>
              {t('physicalLine', { colors: data.physical.colors.join(', '), metals: data.physical.metals.join(', '), varna: data.physical.varna })}
            </div>
            <div className={css.transit}>{data.physical.transitNote}</div>
          </Card>

          <Card>
            <Label>{t('health')}</Label>
            <ul className={css.list}>
              {data.health.map(h => <li key={h}>{h}</li>)}
            </ul>
          </Card>

          <Card>
            <Label>{t('prana')}</Label>
            <ul className={cn(css.list, css.listLoose)}>
              {data.spiritual.map(s => <li key={s}>{s}</li>)}
            </ul>
            <p className={css.ego}>
              {data.egoNote}
            </p>
          </Card>

          <Card>
            <Label>{t('rays')}</Label>
            {data.rays.map(r => (
              <div key={r.name} className={css.ray}>
                <div className={css.rayName}>{r.name}</div>
                <div className={css.rayDetail}>{r.detail}</div>
              </div>
            ))}
          </Card>

          <Card>
            <Label>{t('kharmas')}</Label>
            <p className={css.para}>
              {data.kharmasNote}
            </p>
          </Card>
        </div>
      )}

      {showFull && sub === 'afflictions' && (
        <div className={cn(css.stack, css.stackTight)}>
          <ChartScopeToggle
            value={scope}
            onChange={setScope}
            chartCount={activeAfflictions.length}
            totalCount={data.afflictions.length}
          />
          {scope === 'chart' && activeAfflictions.length === 0 && (
            <EmptyForChart>{t('noAfflictions')}</EmptyForChart>
          )}
          <Card>
            <Label>{t('pitruDosh')}</Label>
            <div className={css.splitWide}>
              <span className={css.doshTitle}>{data.pitruDosh.title}</span>
              <span className={cn(css.status, data.pitruDosh.active && css.statusOn)}>
                {data.pitruDosh.active ? t('indicated') : t('notIndicated')}
              </span>
            </div>
            <p className={css.doshDetail}>
              {data.pitruDosh.detail}
            </p>
          </Card>

          <div className={css.grid}>
            {(scope === 'chart' ? activeAfflictions : data.afflictions).map(f => (
              <div key={f.id} className={cn(css.affliction, f.active && css.afflictionOn)}>
                <div className={css.split}>
                  <span className={css.afflictionTitle}>{f.title}</span>
                  <span className={cn(css.status, f.active && css.statusOn)}>
                    {f.active ? t('active') : t('notIndicated')}
                  </span>
                </div>
                <p className={css.afflictionDetail}>
                  {f.detail}
                </p>
              </div>
            ))}
          </div>

          <Card>
            <Label>{t('methodology')}</Label>
            <ul className={cn(css.list, css.listLoose)}>
              {data.methodology.map(m => <li key={m}>{m}</li>)}
            </ul>
            <div className={css.sources}>
              <BookOpen size={12} aria-hidden />
              {t('sources')}
            </div>
          </Card>
        </div>
      )}
    </div>
  )
}

function Pill({
  children,
  gold,
  warn,
}: {
  children: React.ReactNode
  gold?: boolean
  warn?: boolean
}) {
  return (
    <span className={cn(css.pill, gold ? css.pillGold : warn && css.pillWarn)}>
      {children}
    </span>
  )
}

function Card({ children }: { children: React.ReactNode }) {
  return <div className={css.card}>{children}</div>
}

function Label({ children }: { children: React.ReactNode }) {
  return <div className={css.label}>{children}</div>
}
