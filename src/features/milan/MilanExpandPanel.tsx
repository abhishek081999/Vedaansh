'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/milan/MilanExpandPanel.tsx
//  Manglik pair, Porutham, timing, D9/Jaimini, remedies, PDF, history
// ─────────────────────────────────────────────────────────────

import { Link } from '@/i18n/navigation'
import { useLang } from '@/i18n/useLang'
import { useTranslations } from 'next-intl'
import React, { useMemo, useState, useEffect } from 'react'
import type { ChartOutput, UserPlan } from '@/types/astrology'
import type { AshtakootResult, GanaSchool } from '@/lib/engine/ashtakoot'
import { calculatePorutham } from '@/lib/engine/porutham'
import { analyzeMilanDeep } from '@/lib/engine/milanDeepAnalysis'
import {
  analyzeManglikPair,
  analyzeMarriageTiming,
  analyzeDualJaiminiMarriage,
  buildMilanRemedies,
  catalogVaidhavyaCues,
  resolveMilanRoles,
  type MilanRole,
} from '@/lib/engine/milanSuite'
import type { MilanReading } from '@/lib/readings/milan'
import { birthFromChart, useReading } from '@/hooks/useReading'
import { openMilanPrintPage } from '@/features/milan/MilanPrintPreview'
import {
  loadMilanHistory,
  saveMilanHistoryEntry,
  deleteMilanHistoryEntry,
  type SavedMilanEntry,
} from '@/lib/milan/milanHistory'
import { planMeetsUiGate } from '@/lib/ui/planGate'
import { PlanGate } from '@/components/ui/patterns/PlanGate'
import { JMA_HI } from '@/lib/engine/locale/jaiminiMarriageAnalysis.hi'
import { cn } from '@/lib/ui/cn'
import css from './MilanExpandPanel.module.css'

const TONE: Record<string, string> = {
  supportive: css.tSupportive,
  caution: css.tCaution,
  mixed: css.tMixed,
}

interface Props {
  chartA: ChartOutput
  chartB: ChartOutput
  ashtakoot: AshtakootResult
  roleA: MilanRole
  roleB: MilanRole
  ganaSchool: GanaSchool
  onRoleChange: (a: MilanRole, b: MilanRole) => void
  onGanaSchoolChange: (s: GanaSchool) => void
  userPlan?: UserPlan
}

export function MilanExpandPanel({
  chartA, chartB, ashtakoot, roleA, roleB, ganaSchool, onRoleChange, onGanaSchoolChange,
  userPlan = 'free',
  part,
}: Props & { part?: 'manglik' | 'match' }) {
  const { lang } = useLang()
  const qualityBandLabel = (band: string) =>
    lang === 'hi' ? (JMA_HI.qualityBand[band as keyof typeof JMA_HI.qualityBand] ?? band) : band
  const t = useTranslations('relationshipMarriage.compareMil.expand')
  const tUi = useTranslations('relationshipMarriage.ui')
  const full = planMeetsUiGate(userPlan, 'gold')
  const roles = useMemo(
    () => resolveMilanRoles(chartA, chartB, { personA: roleA, personB: roleB }),
    [chartA, chartB, roleA, roleB],
  )

  const boyNak = useMemo(() => {
    const mo = roles.boyChart.grahas.find(g => g.id === 'Mo')
    return mo ? (mo.nakshatraIndex >= 0 ? mo.nakshatraIndex : Math.floor(mo.totalDegree / (360 / 27))) + 1 : 1
  }, [roles.boyChart])
  const girlNak = useMemo(() => {
    const mo = roles.girlChart.grahas.find(g => g.id === 'Mo')
    return mo ? (mo.nakshatraIndex >= 0 ? mo.nakshatraIndex : Math.floor(mo.totalDegree / (360 / 27))) + 1 : 1
  }, [roles.girlChart])
  const boySign = roles.boyChart.grahas.find(g => g.id === 'Mo')?.rashi ?? 1
  const girlSign = roles.girlChart.grahas.find(g => g.id === 'Mo')?.rashi ?? 1

  const porutham = useMemo(
    () => calculatePorutham(boyNak, boySign, girlNak, girlSign, lang),
    [boyNak, boySign, girlNak, girlSign, lang],
  )
  const manglik = useMemo(
    () => analyzeManglikPair(roles.boyChart, roles.girlChart, lang),
    [roles.boyChart, roles.girlChart, lang],
  )
  const timing = useMemo(
    () => analyzeMarriageTiming(roles.boyChart, roles.girlChart, new Date(), lang),
    [roles.boyChart, roles.girlChart, lang],
  )
  // Muhurta search window (Gold+) comes with the server-built Milan reading.
  const milanReading = useReading<MilanReading>('milan', chartA, { partner: birthFromChart(chartB), roleA, roleB })
  const gocharMuhurta = milanReading.data?.full ? milanReading.data.gocharMuhurta : null
  const jaimini = useMemo(
    () => analyzeDualJaiminiMarriage(roles.boyChart, roles.girlChart, lang),
    [roles.boyChart, roles.girlChart, lang],
  )
  const deep = useMemo(
    () => analyzeMilanDeep(roles.boyChart, roles.girlChart, lang),
    [roles.boyChart, roles.girlChart, lang],
  )
  const vaidBoy = useMemo(() => catalogVaidhavyaCues(roles.boyChart, lang), [roles.boyChart, lang])
  const vaidGirl = useMemo(() => catalogVaidhavyaCues(roles.girlChart, lang), [roles.girlChart, lang])

  const remedies = useMemo(
    () => buildMilanRemedies({
      nadiDosha: !!ashtakoot.nadi.dosha,
      bhakootDosha: ashtakoot.bhakoot.points === 0,
      manglikMismatch: manglik.verdict === 'mismatch',
      ganaHarsh: ashtakoot.gana.points <= 1,
      poruthamCriticalFails: porutham.items.filter(i => i.weight === 'critical' && !i.matched).map(i => i.name),
    }, lang),
    [ashtakoot, manglik, porutham, lang],
  )

  const [history, setHistory] = useState<SavedMilanEntry[]>([])
  useEffect(() => { setHistory(loadMilanHistory()) }, [])

  const openPrintPreview = () => {
    if (!full) return
    void openMilanPrintPage({ chartA, chartB, roleA, roleB, ganaSchool, lang })
      .catch((err: unknown) => window.alert(err instanceof Error ? err.message : String(err)))
  }

  const saveHistory = () => {
    const list = saveMilanHistoryEntry({
      boyName: roles.boyLabel,
      girlName: roles.girlLabel,
      total: ashtakoot.total,
      poruthamMatched: porutham.matchedCount,
      manglikLabel: manglik.label,
      eligibility: ashtakoot.eligibility.label,
      boyBirth: roles.boyChart.meta.birthDate,
      girlBirth: roles.girlChart.meta.birthDate,
    })
    setHistory(list)
  }

  if (part === 'manglik') {
    return (
      <div className={cn('card', css.card, css.toned, TONE[manglik.tone])}>
        <h3 className={cn('label-caps', css.title)}>{t('manglikTitle')}</h3>
        <div className={css.verdict}>{manglik.label}</div>
        <p className={css.body}>{manglik.detail}</p>
      </div>
    )
  }

  return (
    <div className={css.root}>
      {/* Controls */}
      <div className={cn('card', css.controls)}>
        <div>
          <div className={cn('label-caps', css.label)}>{t('person1Role')}</div>
          <select
            value={roleA}
            onChange={e => {
              const v = e.target.value as MilanRole
              onRoleChange(v, v === 'boy' ? 'girl' : 'boy')
            }}
            className={cn('input', css.select)}
          >
            <option value="boy">{t('groom')}</option>
            <option value="girl">{t('bride')}</option>
          </select>
        </div>
        <div>
          <div className={cn('label-caps', css.label)}>{t('ganaSchool')}</div>
          <select
            value={ganaSchool}
            onChange={e => onGanaSchoolChange(e.target.value as GanaSchool)}
            className={cn('input', css.select)}
          >
            <option value="classical">{t('ganaClassical')}</option>
            <option value="parampara">{t('ganaParampara')}</option>
          </select>
        </div>
        <div className={css.actions}>
          <button type="button" className={cn('btn btn-secondary', css.actionBtn)} onClick={saveHistory}>
            {t('saveDevice')}
          </button>
          {full ? (
            <button type="button" className={cn('btn', css.actionBtn)} onClick={openPrintPreview}>
              {t('printAll')}
            </button>
          ) : (
            <PlanGate userPlan={userPlan} required="gold" featureName={t('printFeature')}>
              <div className={css.gateSpace} />
            </PlanGate>
          )}
        </div>
      </div>
      <p className={css.hint}>{t('saveHint')}</p>

      <p className={cn(css.hint, css.hintLarge)}>
        {t('rolesHint', { boy: roles.boyLabel, girl: roles.girlLabel })}
      </p>

      {part === 'match' ? null : (
      <div className={cn('card', css.card, css.toned, TONE[manglik.tone])}>
        <h3 className={cn('label-caps', css.title)}>{t('manglikTitle')}</h3>
        <div className={css.verdict}>{manglik.label}</div>
        <p className={css.body}>{manglik.detail}</p>
      </div>
      )}

      {/* Porutham */}
      <div className={cn('card', css.card)}>
        <h3 className={cn('label-caps', css.title)}>
          {t('poruthamTitle', { matched: porutham.matchedCount, label: porutham.scoreLabel })}
        </h3>
        <p className={css.lead}>{porutham.summary}</p>
        <div className={css.poruthams}>
          {porutham.items.map(i => (
            <div key={i.name} className={cn(css.porutham, i.matched && css.poruthamOk)}>
              <div className={css.poruthamName}>{i.name} {i.matched ? '✓' : '✗'}</div>
              <div className={css.poruthamDetail}>{i.detail}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Timing */}
      <div className={cn('card', css.card)}>
        <h3 className={cn('label-caps', css.title)}>{t('timingTitle')}</h3>
        <p className={cn(css.body, css.bodyGap)}>{timing.summary}</p>
        {timing.antarPairs.length > 0 && (
          <>
            <div className={cn('label-caps', css.label, css.labelLoose)}>{t('antarPairs')}</div>
            <div className={cn(css.windows, css.windowsGap)}>
              {timing.antarPairs.slice(0, 5).map((w, i) => (
                <div key={`a-${i}`} className={cn(css.window, TONE[w.tone])}>
                  <strong>{w.start} → {w.end}</strong> · {w.boyLords} × {w.girlLords}
                  <div className={css.muted}>{w.note}</div>
                </div>
              ))}
            </div>
          </>
        )}
        <div className={cn('label-caps', css.label, css.labelLoose)}>{t('mahaWindows')}</div>
        <div className={css.windows}>
          {timing.windows.slice(0, 5).map((w, i) => (
            <div key={`m-${i}`} className={cn(css.window, TONE[w.tone])}>
              <strong>{w.start} → {w.end}</strong> · {w.boyLords} × {w.girlLords}
              <div className={css.muted}>{w.note}</div>
            </div>
          ))}
        </div>
        {full && gocharMuhurta?.from ? (
          <div className={css.linkWrap}>
            <Link
              href={`/muhurta?from=${encodeURIComponent(gocharMuhurta.from)}${gocharMuhurta.to ? `&to=${encodeURIComponent(gocharMuhurta.to)}` : ''}`}
              className={css.muhurta}
            >
              {gocharMuhurta.to
                ? tUi('muhurtaSearchRange', { from: gocharMuhurta.from, to: gocharMuhurta.to })
                : tUi('muhurtaSearch', { from: gocharMuhurta.from })}
            </Link>
          </div>
        ) : null}
      </div>

      {/* Jaimini D9 */}
      <div className={cn('card', css.card, css.toned, TONE[jaimini.tone])}>
        <h3 className={cn('label-caps', css.title)}>{t('jaiminiTitle')}</h3>
        <p className={css.body}>{jaimini.summary}</p>
        <div className={css.people}>
          {[
            { label: roles.boyLabel, a: jaimini.boy },
            { label: roles.girlLabel, a: jaimini.girl },
          ].map(({ label, a }) => (
            <div key={label} className={css.person}>
              <div className={css.bold}>{label}</div>
              {a ? (
                <>
                  <div className={css.gap4}>{t('band')}: <strong>{qualityBandLabel(a.qualityBand)}</strong></div>
                  <div className={cn(css.muted, css.gap4)}>{a.qualitySummary}</div>
                  <div className={cn(css.muted, css.gap4)}>
                    {t('darakaraka')} {a.darakaraka?.name ?? '—'} · {t('watchPoints')} {a.activeRedFlagCount}
                  </div>
                </>
              ) : (
                <div className={cn(css.muted, css.gap4)}>{t('jaiminiIncomplete')}</div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Vaidhavya catalog */}
      <div className={cn('card', css.card)}>
        <h3 className={cn('label-caps', css.title, css.titleLoose)}>{t('vaidhavyaTitle')}</h3>
        <p className={cn(css.note, css.noteLoose)}>
          {t('vaidhavyaLead')}
        </p>
        <div className={css.cols}>
          {[
            { title: `${roles.boyLabel} (${t('vidhurCol')})`, items: vaidBoy },
            { title: `${roles.girlLabel} (${t('vaidhavyaCol')})`, items: vaidGirl },
          ].map(col => (
            <div key={col.title}>
              <div className={css.colTitle}>{col.title}</div>
              {col.items.map(c => (
                <div key={c.id} className={cn(css.cue, c.present && css.cueOn)}>
                  {c.present ? '●' : '○'} <strong>{c.name}</strong> — {c.detail}
                </div>
              ))}
            </div>
          ))}
        </div>
        <p className={css.foot}>{deep.longevityYogas.summary}</p>
      </div>

      {/* Remedies */}
      <div className={cn('card', css.card)}>
        <h3 className={cn('label-caps', css.title, css.titleLoose)}>{t('remediesTitle')}</h3>
        <ul className={css.remedies}>
          {remedies.map(r => (
            <li key={r.id} className={css.remedy}>
              <strong className={r.priority === 'high' ? css.rose : css.gold}>{r.title}</strong>
              <span className={css.muted}> · {r.forDosha}</span>
              <div>{r.detail}</div>
            </li>
          ))}
        </ul>
      </div>

      {/* History */}
      {history.length > 0 && (
        <div className={cn('card', css.card)}>
          <h3 className={cn('label-caps', css.title, css.titleLoose)}>{t('historyTitle')}</h3>
          <p className={css.note}>
            {t('historyLead')}
          </p>
          <div className={css.windows}>
            {history.slice(0, 12).map(h => (
              <div key={h.id} className={css.entry}>
                <div>
                  <strong>{h.boyName} × {h.girlName}</strong>
                  <span className={css.muted}> · {h.total}/36 · {h.poruthamMatched ?? '—'}{t('poruthamSuffix')}</span>
                  <div className={css.date}>{new Date(h.savedAt).toLocaleString(lang === 'hi' ? 'hi-IN' : undefined)}</div>
                </div>
                <button
                  type="button"
                  onClick={() => setHistory(deleteMilanHistoryEntry(h.id))}
                  className={css.remove}
                >
                  {t('remove')}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
