'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/planets/SunHousesYutiPanel.tsx
//  Surya: houses 1–12 + yuti teachings — Free overview · Gold+ full
// ─────────────────────────────────────────────────────────────

import { Link } from '@/i18n/navigation'
import React, { useState } from 'react'
import {
  BookOpen,
  Flame,
  Home,
  Lock,
  Sparkles,
  Sun as SunIcon,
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
import css from './SunHousesYutiPanel.module.css'

type SubTab = 'overview' | 'houses' | 'yuti' | 'remedies'

const SUB_TABS: { id: SubTab; label: string; Icon: typeof SunIcon; free?: boolean }[] = [
  { id: 'overview', label: 'tabOverview', Icon: SunIcon, free: true },
  { id: 'houses', label: 'tabHouses', Icon: Home },
  { id: 'yuti', label: 'tabYuti', Icon: Sparkles },
  { id: 'remedies', label: 'tabRemedies', Icon: Flame },
]

interface SunHousesYutiPanelProps {
  chart: ChartOutput
  userPlan?: UserPlan
}

export function SunHousesYutiPanel({ chart }: SunHousesYutiPanelProps) {
  const [sub, setSub] = useState<SubTab>('overview')
  const [scope, setScope] = useState<ChartScope>('chart')
  const t = useTranslations('planetsA.sunHouses')
  const { hi } = useLang()
  // Built on the server for the plan in MongoDB (Free: overview fields only).
  const res = useReading<PlanetReading<'sun-houses'>>('planet', chart, { planet: 'sun-houses' })
  const showFull = res.data?.full ?? false
  const data = res.data?.data ?? null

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

  const ht = data.houseTeaching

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
        <Pill gold>{data.sun.rashiName} · {t('houseShort', { n: data.sun.house })}</Pill>
        <Pill>{data.sun.nakshatraName} {t('padaShort', { n: data.sun.pada })}</Pill>
        <Pill>{hi ? dignityHi(data.sun.dignity) : data.sun.dignity.replace('_', ' ')}</Pill>
        {data.activeYutis.map(y => (
          <Pill key={y.partner} warn>{y.name}</Pill>
        ))}
        {data.amavasya && data.amavasya.band !== 'outside' && (
          <Pill warn>{data.amavasya.label}</Pill>
        )}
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
        <div className={css.root}>
          <Card>
            <Label>{t('natalHouse', { n: ht.house })}</Label>
            <div className={css.houseTitle}>
              {ht.title}
            </div>
            <div className={css.kaal}>
              {t('kaalPurush', { sign: ht.kaalPurushSign })}
            </div>
            <div className={css.themes}>
              {ht.themes.map(th => <Pill key={th}>{th}</Pill>)}
            </div>
            <SectionList title={t('strengths')} items={ht.positives} />
            <SectionList title={t('watchOuts')} items={showFull ? ht.challenges : ht.challenges.slice(0, 2)} />
            {ht.notes.map(n => (
              <p key={n} className={css.note}>
                {n}
              </p>
            ))}
          </Card>

          {data.amavasya && (
            <Card>
              <Label>{t('sunMoon')}</Label>
              <div className={css.split}>
                <span className={css.amaLabel}>{data.amavasya.label}</span>
                <span className={css.meta}>
                  {t('paksha', { deg: data.amavasya.sepDeg.toFixed(1), paksha: t(data.amavasya.paksha === 'shukla' ? 'pakshaShukla' : data.amavasya.paksha === 'krishna' ? 'pakshaKrishna' : 'pakshaUnknown') })}
                </span>
              </div>
              <p className={css.detail}>
                {data.amavasya.detail}
              </p>
            </Card>
          )}

          <Card>
            <Label>{t('activeYutis', { n: data.activeYutis.length })}</Label>
            {data.activeYutis.length === 0 ? (
              <p className={css.none}>
                {t('noYutis')}
              </p>
            ) : (
              <div className={css.yutis}>
                {data.activeYutis.map(y => (
                  <div
                    key={y.partner}
                    className={css.yuti}
                  >
                    <div className={cn(css.split, css.splitTight)}>
                      <span className={css.yutiName}>
                        {y.name}{' '}
                        <span className={css.skt}>{y.teaching.sanskrit}</span>
                      </span>
                      <span className={css.sep}>
                        {y.sepDeg.toFixed(1)}°
                        {y.deeplyCombust ? t('deepCombust') : y.combust ? t('combust') : ''}
                      </span>
                    </div>
                    <p className={css.tagline}>
                      {y.teaching.tagline}
                    </p>
                    {y.houseNotes.length > 0 && (
                      <ul className={css.houseNotes}>
                        {y.houseNotes.map(n => <li key={n}>{n}</li>)}
                      </ul>
                    )}
                    {showFull && y.chartNotes.map(n => (
                      <div key={n} className={css.chartNote}>{n}</div>
                    ))}
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card>
            <Label>{t('pitruNotes')}</Label>
            {data.pitruNotes.map(n => (
              <p key={n} className={css.pitru}>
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

      {showFull && sub === 'houses' && (
        <div className={css.stack}>
          <ChartScopeToggle value={scope} onChange={setScope} chartCount={1} totalCount={data.allHouses.length} />
          <p className={css.intro}>
            {t('housesIntro')}
            {scope === 'chart' ? t('housesChart') : t('housesAll')}
            {t('housesMatch')}
          </p>
          <div className={css.grid}>
            {(scope === 'chart' ? data.allHouses.filter(h => h.house === data.sun.house) : data.allHouses).map(h => {
              const isNatal = h.house === data.sun.house
              return (
                <div
                  key={h.house}
                  className={cn(css.house, isNatal && css.houseNatal)}
                >
                  <div className={css.splitPlain}>
                    <span className={css.houseName}>
                      {t('houseShort', { n: h.house })} · {h.kaalPurushSign}
                      {isNatal && <span className={css.tag}>{t('natal')}</span>}
                    </span>
                  </div>
                  <div className={css.houseSub}>{h.title}</div>
                  <ul className={css.positives}>
                    {h.positives.slice(0, isNatal ? 99 : 3).map(p => <li key={p}>{p}</li>)}
                  </ul>
                  {h.challenges.length > 0 && (
                    <ul className={css.challenges}>
                      {h.challenges.slice(0, isNatal ? 99 : 2).map(c => <li key={c}>{c}</li>)}
                    </ul>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      )}

      {showFull && sub === 'yuti' && (
        <div className={css.stack}>
          <ChartScopeToggle
            value={scope}
            onChange={setScope}
            chartCount={data.activeYutis.length}
            totalCount={data.allYutis.length}
          />
          <p className={css.intro}>
            {scope === 'chart'
              ? t('yutiChart')
              : t('yutiAll')}
          </p>
          {scope === 'chart' && data.activeYutis.length === 0 && (
            <EmptyForChart>{t('noConjunct')}</EmptyForChart>
          )}
          {(scope === 'chart' ? data.allYutis.filter(yt => data.activeYutis.some(y => y.partner === yt.partner)) : data.allYutis).map(yt => {
            const active = data.activeYutis.find(y => y.partner === yt.partner)
            const houseBits = yt.byHouse[data.sun.house]
            return (
              <div
                key={yt.partner}
                className={cn(css.teaching, active && css.teachingOn)}
              >
                <div className={css.split}>
                  <div>
                    <div className={css.teachingName}>
                      {yt.name}
                      {active && <span className={css.tag}>{t('activeSep', { deg: active.sepDeg.toFixed(1) })}</span>}
                    </div>
                    <div className={css.meta}>{yt.sanskrit}</div>
                  </div>
                  <div className={css.teachingTag}>
                    {yt.tagline}
                  </div>
                </div>
                <div className={css.elements}>{yt.elements}</div>
                <SectionList title={t('core')} items={yt.core.slice(0, active ? 99 : 3)} />
                <SectionList title={t('positives')} items={yt.positives.slice(0, active ? 6 : 3)} />
                <SectionList title={t('challenged')} items={yt.negatives.slice(0, active ? 5 : 2)} />
                {yt.technical.length > 0 && (
                  <SectionList title={t('technical')} items={yt.technical} />
                )}
                {houseBits && houseBits.length > 0 && (
                  <SectionList title={t('inYourHouse', { n: data.sun.house })} items={houseBits} />
                )}
                {yt.careers.length > 0 && (
                  <div className={css.elements}>
                    {t('careers', { list: yt.careers.join(' · ') })}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}

      {showFull && sub === 'remedies' && (
        <div className={css.stack}>
          <Card>
            <Label>{t('practices')}</Label>
            <ul className={css.list}>
              {data.remedies.map(r => <li key={r}>{r}</li>)}
            </ul>
          </Card>
          <Card>
            <Label>{t('caveats')}</Label>
            <ul className={css.list}>
              {data.caveats.map(c => <li key={c}>{c}</li>)}
            </ul>
          </Card>
          <Card>
            <Label>{t('methodology')}</Label>
            <ul className={css.list}>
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

function SectionList({ title, items }: { title: string; items: string[] }) {
  if (!items.length) return null
  return (
    <div className={css.section}>
      <div className={css.sectionTitle}>
        {title}
      </div>
      <ul className={css.sectionList}>
        {items.map(i => <li key={i}>{i}</li>)}
      </ul>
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
  return (
    <div className={css.card}>
      {children}
    </div>
  )
}

function Label({ children }: { children: React.ReactNode }) {
  return (
    <div className={css.label}>
      {children}
    </div>
  )
}
