'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/nakshatra/NakshatraTaramandalTab.tsx
//  Taramandal workspace — constellation groups (≠ Navtara)
//  Free: full mandal catalog + chart planet map
// ─────────────────────────────────────────────────────────────

import React, { useMemo, useState } from 'react'
import { useTranslations } from 'next-intl'
import { Compass, Crown, Layers, Sparkles, Star } from 'lucide-react'
import type { ChartOutput } from '@/types/astrology'
import { useLang } from '@/i18n/useLang'
import { termHi } from '@/i18n/jyotish'
import { GRAHA_NAMES, NAKSHATRA_NAMES } from '@/types/astrology'
import {
  analyzeTaramandalChart,
  type TaramandalChartView,
  type TaramandalId,
} from '@/lib/engine/nakshatraTaramandal'
import { cn } from '@/lib/ui/cn'
import css from './NakshatraTaramandalTab.module.css'

type Section = 'chart' | 'mandals' | 'reference'

const SIGN_ABBR: Record<string, string> = { Sag: 'Sagittarius', Cap: 'Capricorn' }

function useNm() {
  const { hi } = useLang()
  return (en: string) => {
    if (!hi || !en) return en
    const one = (part: string) => termHi(SIGN_ABBR[part.trim()] ?? part.trim())
    return en.includes('/') ? en.split('/').map(one).join('/') : one(en)
  }
}

const SECTIONS: { id: Section; Icon: typeof Star }[] = [
  { id: 'chart', Icon: Compass },
  { id: 'mandals', Icon: Layers },
  { id: 'reference', Icon: Sparkles },
]

const MANDAL_ACCENT: Record<TaramandalId, string> = {
  garuda: '#f59e0b',
  naga: '#34d399',
  deva: '#818cf8',
  rakshasa: '#f87171',
  pitru: '#c084fc',
  marut: '#67e8f9',
  agni: '#fb923c',
  soma: '#93c5fd',
  vaishya: '#fbbf24',
  pashu: '#a3e635',
  mrityu_karma: '#94a3b8',
  gyan: '#e879f9',
}

export function NakshatraTaramandalTab({ chart }: { chart: ChartOutput }) {
  const t = useTranslations('nakshatra.taramandal')
  const { lang } = useLang()
  const [section, setSection] = useState<Section>('chart')
  const [openId, setOpenId] = useState<TaramandalId | null>(null)

  const analysis = useMemo(() => analyzeTaramandalChart(chart, lang), [chart, lang])

  const activeViews = useMemo(
    () => analysis.mandals.filter(v => v.mandal.complete && (v.planetHits.length > 0 || v.moonInMandal || v.lagnaInMandal)),
    [analysis.mandals],
  )

  return (
    <div className={css.root}>
      <p className={css.intro}>
        {t('intro')}
      </p>

      <div
        className={cn('mobile-tab-scroll', css.tabs)}
        role="tablist"
        aria-label={t('sectionsAria')}
      >
        {SECTIONS.map(s => {
          const active = section === s.id
          return (
            <button
              key={s.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setSection(s.id)}
              className={cn(css.tab, active && css.tabOn)}
            >
              <s.Icon size={13} aria-hidden />
              {t(`sections.${s.id}`)}
            </button>
          )
        })}
      </div>

      {section === 'chart' && (
        <ChartSection
          analysis={analysis}
          activeViews={activeViews}
          openId={openId}
          setOpenId={setOpenId}
        />
      )}
      {section === 'mandals' && (
        <MandalsSection
          views={analysis.mandals}
          openId={openId}
          setOpenId={setOpenId}
        />
      )}
      {section === 'reference' && <ReferenceSection uncovered={analysis.uncoveredNakshatras} />}
    </div>
  )
}

function ChartSection({
  analysis,
  activeViews,
  openId,
  setOpenId,
}: {
  analysis: ReturnType<typeof analyzeTaramandalChart>
  activeViews: TaramandalChartView[]
  openId: TaramandalId | null
  setOpenId: (id: TaramandalId | null) => void
}) {
  const t = useTranslations('nakshatra.taramandal')
  const nm = useNm()
  return (
    <div className={css.stack}>
      <div className={css.janma}>
        <div className={css.eyebrow}>
          {t('janmaEyebrow')}
        </div>
        <div className={css.janmaName}>
          {nm(analysis.birthNakshatraName)}
        </div>
        {analysis.birthMemberships.length > 0 ? (
          <div className={css.memberships}>
            {analysis.birthMemberships.map(m => (
              <span
                key={m.mandalId}
                className={css.membership} style={{ border: `1px solid ${MANDAL_ACCENT[m.mandalId]}66` }}
              >
                {m.isKing && <Crown size={11} aria-hidden className={css.crown} style={{ color: MANDAL_ACCENT[m.mandalId] }} />}
                {t(`mandals.${m.mandalId}`)}
                {m.role === 'partial' ? ` · ${t('partial')}` : ''}
              </span>
            ))}
          </div>
        ) : (
          <p className={css.unmapped}>
            {t('unmapped')}
          </p>
        )}
        <p className={css.insight}>
          {analysis.insight}
        </p>
      </div>

      {activeViews.length === 0 ? (
        <EmptyHint text={t('emptyChart')} />
      ) : (
        activeViews.map(view => (
          <MandalCard
            key={view.mandal.id}
            view={view}
            expanded={openId === view.mandal.id}
            onToggle={() => setOpenId(openId === view.mandal.id ? null : view.mandal.id)}
            highlightChart
          />
        ))
      )}
    </div>
  )
}

function MandalsSection({
  views,
  openId,
  setOpenId,
}: {
  views: TaramandalChartView[]
  openId: TaramandalId | null
  setOpenId: (id: TaramandalId | null) => void
}) {
  const t = useTranslations('nakshatra.taramandal')
  const complete = views.filter(v => v.mandal.complete)
  const pending = views.filter(v => !v.mandal.complete)

  return (
    <div className={cn(css.stack, css.stackTight)}>
      <p className={css.muted}>
        {t('taughtLead', { count: complete.length })}
      </p>
      {complete.map(view => (
        <MandalCard
          key={view.mandal.id}
          view={view}
          expanded={openId === view.mandal.id}
          onToggle={() => setOpenId(openId === view.mandal.id ? null : view.mandal.id)}
        />
      ))}
      {pending.length > 0 && (
        <>
          <div className={cn('label-caps', css.label, css.forthcoming)}>
            {t('forthcoming')}
          </div>
          {pending.map(view => (
            <MandalCard
              key={view.mandal.id}
              view={view}
              expanded={openId === view.mandal.id}
              onToggle={() => setOpenId(openId === view.mandal.id ? null : view.mandal.id)}
            />
          ))}
        </>
      )}
    </div>
  )
}

function MandalCard({
  view,
  expanded,
  onToggle,
  highlightChart = false,
}: {
  view: TaramandalChartView
  expanded: boolean
  onToggle: () => void
  highlightChart?: boolean
}) {
  const t = useTranslations('nakshatra.taramandal')
  const nm = useNm()
  const { mandal, planetHits, moonInMandal, lagnaInMandal } = view
  const accent = MANDAL_ACCENT[mandal.id]
  const kingName = mandal.kingIndex != null ? nm(NAKSHATRA_NAMES[mandal.kingIndex]) : '—'
  const aka = mandal.id === 'rakshasa' || mandal.id === 'marut' ? t(`aka.${mandal.id}`) : mandal.aka

  return (
    <div className={css.card} style={expanded ? { borderColor: accent } : undefined}>
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={expanded}
        className={css.cardBtn}
      >
        <div className={css.cardHead}>
          <div className={css.cardMain}>
            <div className={css.cardTitleRow}>
              <span className={css.dot} style={{ background: accent }} />
              <span className={css.cardTitle}>
                {t(`mandals.${mandal.id}`)}
              </span>
              {!mandal.complete && (
                <span className={css.pending}>
                  {t('pending')}
                </span>
              )}
            </div>
            <div className={css.king}>
              {aka ? `${aka} · ` : ''}{t('kingLine', { name: kingName })}
            </div>
          </div>
          <div className={css.cardSide}>
            {(moonInMandal || lagnaInMandal) && (
              <div className={css.pills}>
                {moonInMandal && <MiniPill>{nm('Moon')}</MiniPill>}
                {lagnaInMandal && <MiniPill>{nm('Lagna')}</MiniPill>}
              </div>
            )}
            {planetHits.length > 0 && (
              <span className={css.count} style={{ color: accent }}>
                {planetHits.length === 1 ? t('planetOne', { count: planetHits.length }) : t('planetMany', { count: planetHits.length })}
              </span>
            )}
          </div>
        </div>
        <p className={css.theme}>
          {mandal.theme}
        </p>
      </button>

      {expanded && (
        <div className={css.body}>
          {mandal.pendingNote && (
            <p className={css.pendingNote}>
              {mandal.pendingNote}
            </p>
          )}

          <div>
            <div className={cn('label-caps', css.label, css.labelLoose)}>{t('members')}</div>
            <div className={css.chips}>
              {mandal.members.map(mem => {
                const isKing = mandal.kingIndex === mem.nakshatraIndex
                return (
                  <span
                    key={`${mem.nakshatraIndex}-${mem.role}`}
                    className={cn(css.chip, css.chipMember, isKing && css.chipKing)} style={isKing ? { background: `${accent}22`, borderColor: accent } : undefined}
                  >
                    {isKing && '★ '}
                    {nm(NAKSHATRA_NAMES[mem.nakshatraIndex])}
                    {mem.role === 'partial' ? ` (${t('partial')})` : ''}
                  </span>
                )
              })}
            </div>
          </div>

          {mandal.kingWhy && (
            <div>
              <div className={cn('label-caps', css.label)}>{t('whyKing')}</div>
              <p className={css.para}>{mandal.kingWhy}</p>
            </div>
          )}

          {mandal.functions.length > 0 && (
            <BulletBlock title={t('functions')} items={mandal.functions} />
          )}
          {mandal.works.length > 0 && (
            <BulletBlock title={t('works')} items={mandal.works} />
          )}

          {(highlightChart || planetHits.length > 0) && (
            <div>
              <div className={cn('label-caps', css.label, css.labelLoose)}>
                {t('planetsIn')}
              </div>
              {planetHits.length === 0 ? (
                <p className={css.muted}>{t('noneInChart')}</p>
              ) : (
                <div className={css.hits}>
                  {planetHits.map(hit => (
                    <div
                      key={hit.grahaId}
                      className={css.hit}
                    >
                      <div className={css.hitHead}>
                        <span className={css.hitName}>
                          {nm(GRAHA_NAMES[hit.grahaId] ?? hit.grahaName)}
                        </span>
                        <span className={css.hitMeta}>
                          {nm(hit.nakshatraName)} {t('padaMark', { pada: hit.pada })}
                          {hit.isKing ? ` · ${t('kingStar')}` : ''}
                          {hit.role === 'partial' ? ` · ${t('partial')}` : ''}
                        </span>
                      </div>
                      {hit.notes && (
                        <>
                          <p className={css.hitSummary}>
                            {hit.notes.summary}
                          </p>
                          <ul className={css.hitDetails}>
                            {hit.notes.details.map(d => <li key={d}>{d}</li>)}
                          </ul>
                        </>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

function BulletBlock({ title, items }: { title: string; items: string[] }) {
  return (
    <div>
      <div className={cn('label-caps', css.label)}>{title}</div>
      <ul className={css.list}>
        {items.map(item => <li key={item}>{item}</li>)}
      </ul>
    </div>
  )
}

function MiniPill({ children }: { children: React.ReactNode }) {
  return (
    <span className={css.miniPill}>
      {children}
    </span>
  )
}

function EmptyHint({ text }: { text: string }) {
  return (
    <div className={css.empty}>
      {text}
    </div>
  )
}

function ReferenceSection({
  uncovered,
}: {
  uncovered: Array<{ index: number; name: string }>
}) {
  const t = useTranslations('nakshatra.taramandal')
  const nm = useNm()
  return (
    <div className={css.stack}>
      <div className={css.box}>
        <div className={css.boxTitle}>
          {t('notNavtara')}
        </div>
        <p className={css.notNavtara}>
          {t('notNavtaraBody')}
        </p>
      </div>

      <div className={css.box}>
        <div className={cn('label-caps', css.label, css.labelLoose)}>
          {t('coverageGaps')}
        </div>
        <p className={css.coverage}>
          {t('coverageBody')}
        </p>
        <div className={css.chips}>
          {uncovered.map(n => (
            <span
              key={n.index}
              className={css.chip}
            >
              {nm(n.name)}
            </span>
          ))}
        </div>
      </div>
    </div>
  )
}
