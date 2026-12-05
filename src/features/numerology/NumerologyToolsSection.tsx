'use client'
// ─────────────────────────────────────────────────────────────
//  Advanced Anka tools — business, brand, plate, marriage timing, month
//  calendar, nakshatra bridge, inclusion, health, yantras,
//  Vastu×Kua, compare, local saves
// ─────────────────────────────────────────────────────────────

import React, { useEffect, useMemo, useState } from 'react'
import { useTranslations } from 'next-intl'
import { Link } from '@/i18n/navigation'
import type { ChartOutput } from '@/types/astrology'
import type { NumerologyReport } from '@/lib/engine/numerology/calc'
import { buildNumerologyCore } from '@/lib/engine/numerology/calc'
import {
  buildInclusionTable,
  buildMonthCalendar,
  getCheiroLabels,
  getHealthAlerts,
  getLagnaNumber,
  getMarriageTimingYears,
  getNakshatraLetterBridge,
  getNumberFriendshipMode,
  getVastuKuaHints,
  getYantraPacks,
  getYearGocharaHint,
  scoreBrandOrSignature,
  suggestPlateEndings,
  type FriendshipMode,
} from '@/lib/engine/numerology/advanced'
import { getNumberProfile } from '@/lib/engine/numerology/data'
import { Field } from '@/components/ui/primitives/Field'
import { Button } from '@/components/ui/primitives/Button'
import { HarmonyPill, NumberOrb, SectionCard, TagList, gridColumns, useNumerologyLang } from './shared'
import { BusinessNumerologyTool } from './BusinessNumerologyTool'
import { cn } from '@/lib/ui/cn'
import css from './NumerologyToolsSection.module.css'

const SAVE_KEY = 'vedaansh_numerology_saves'

type SaveRow = { id: string; label: string; birthDate: string; name: string; savedAt: string }

export function NumerologyToolsSection({
  report,
  chart,
  friendshipMode,
}: {
  report: NumerologyReport
  chart: ChartOutput | null
  friendshipMode: FriendshipMode
}) {
  const t = useTranslations('numerology.tools')
  const tv = useTranslations('numerology.verdict')
  const tp = useTranslations('numerology.panel')
  const lang = useNumerologyLang()
  const [sub, setSub] = useState<'labels' | 'business' | 'brand' | 'timing' | 'health' | 'compare' | 'saves'>('labels')
  const cheiro = useMemo(
    () => getCheiroLabels(report.moolank.value, report.bhagyank.value, lang),
    [report, lang],
  )
  const friendship = useMemo(
    () => getNumberFriendshipMode(report.moolank.value, friendshipMode),
    [report.moolank.value, friendshipMode],
  )
  const inclusion = useMemo(() => buildInclusionTable(report.grid.counts, lang), [report.grid.counts, lang])
  const health = useMemo(
    () => getHealthAlerts({
      moolank: report.moolank.value,
      missing: report.grid.missing.map(m => m.number),
      personalYear: report.cycles.personalYear,
      enemiesOfMoolank: friendship.enemies,
      lang,
    }),
    [report, friendship.enemies, lang],
  )
  const yantras = useMemo(
    () => getYantraPacks(report.remedies.focusNumbers.slice(0, 4), lang),
    [report.remedies.focusNumbers, lang],
  )
  const vastu = useMemo(
    () => getVastuKuaHints({
      moolank: report.moolank.value,
      kua: report.kua ? { value: report.kua.value, directions: report.kua.directions } : null,
      lang,
    }),
    [report, lang],
  )
  const gochara = useMemo(
    () => getYearGocharaHint(report.cycles.personalYear, lang),
    [report.cycles.personalYear, lang],
  )
  const lagna = chart ? getLagnaNumber(chart.lagnas.ascRashi, lang) : null
  const moon = chart?.grahas.find(g => g.id === 'Mo')
  const nakBridge = moon
    ? getNakshatraLetterBridge(moon.nakshatraIndex, moon.pada, lang)
    : null

  const [brand, setBrand] = useState('')
  const brandScore = useMemo(
    () => (brand.trim() ? scoreBrandOrSignature(brand.trim(), report.moolank.value, report.bhagyank.value, lang) : null),
    [brand, report, lang],
  )
  const plates = useMemo(
    () => suggestPlateEndings(report.moolank.value, report.bhagyank.value, 12, lang),
    [report, lang],
  )

  const fromYear = useMemo(() => new Date().getFullYear(), [])
  const [calYear, setCalYear] = useState(fromYear)
  const [calMonth, setCalMonth] = useState(() => new Date().getMonth() + 1)
  const monthDays = useMemo(
    () => buildMonthCalendar({
      year: calYear,
      month: calMonth,
      birth: report.date,
      moolank: report.moolank.value,
      bhagyank: report.bhagyank.value,
    }),
    [calYear, calMonth, report],
  )

  const [partnerDob, setPartnerDob] = useState('')
  const marriageYears = useMemo(() => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(partnerDob)) return null
    const [y, m, d] = partnerDob.split('-').map(Number)
    return getMarriageTimingYears({
      yourDob: report.date,
      partnerDob: { year: y!, month: m!, day: d! },
      fromYear,
      lang,
    })
  }, [partnerDob, report.date, fromYear, lang])

  const [compareDob, setCompareDob] = useState('')
  const [compareName, setCompareName] = useState('')
  const compareReport = useMemo(() => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(compareDob)) return null
    return buildNumerologyCore({ birthDate: compareDob, name: compareName.trim() || undefined, lang })
  }, [compareDob, compareName, lang])

  const [saves, setSaves] = useState<SaveRow[]>([])
  const [saveLabel, setSaveLabel] = useState('')
  useEffect(() => {
    try {
      const raw = localStorage.getItem(SAVE_KEY)
      if (raw) setSaves(JSON.parse(raw) as SaveRow[])
    } catch { /* ignore */ }
  }, [])
  const persist = (next: SaveRow[]) => {
    setSaves(next)
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(next)) } catch { /* ignore */ }
  }

  return (
    <div className={css.root}>
      <div className="tab-bar" role="tablist" aria-label={t('aria')}>
        {([
          { id: 'labels' as const, label: t('labels') },
          { id: 'business' as const, label: t('business') },
          { id: 'brand' as const, label: t('brand') },
          { id: 'timing' as const, label: t('timing') },
          { id: 'health' as const, label: t('health') },
          { id: 'compare' as const, label: t('compare') },
          { id: 'saves' as const, label: t('saves') },
        ]).map(item => (
          <button key={item.id} type="button" role="tab" aria-selected={sub === item.id} className={`tab-btn${sub === item.id ? ' active' : ''}`} onClick={() => setSub(item.id)}>
            {item.label}
          </button>
        ))}
      </div>

      {sub === 'labels' && (
        <>
          <SectionCard title={t('cheiroTitle')} subtitle={cheiro.note}>
            <div style={gridColumns(180)}>
              {[
                { n: cheiro.driver, t: cheiro.driverLabel },
                { n: cheiro.conductor, t: cheiro.conductorLabel },
                { n: cheiro.essence, t: cheiro.essenceLabel },
              ].map(x => (
                <div key={x.t} className={css.orbRow}>
                  <NumberOrb value={x.n} size={44} />
                  <span className={css.orbLabel}>{x.t}</span>
                </div>
              ))}
            </div>
            {lagna && (
              <p className={css.lagna}>
                <strong className={css.gold}>{t('lagna', { n: lagna.value })}</strong> — {lagna.note}
              </p>
            )}
            <div className={css.friends}>
              {t('friendsLine', {
                mode: friendshipMode === 'indian' ? tp('indian') : tp('bphs'),
                friends: friendship.friends.join(', ') || '—',
                enemies: friendship.enemies.join(', ') || '—',
              })}
            </div>
          </SectionCard>

          <SectionCard title={t('inclusionTitle')} subtitle={t('inclusionSub')}>
            <div className={css.inclusion}>
              {inclusion.map(c => (
                <div key={c.number} title={c.effect} className={cn(css.inc, c.intensity === 'absent' && css.incAbsent)}>
                  <div className={css.incNum}>{c.number}</div>
                  <div className={css.incCount}>{c.count}×</div>
                </div>
              ))}
            </div>
          </SectionCard>

          {nakBridge && (
            <SectionCard title={t('nakTitle')} subtitle={nakBridge.note}>
              <div className={css.nakLine}>
                {t('nakLine', { name: nakBridge.nakshatraName, pada: nakBridge.pada, lord: nakBridge.lordName })}
                {nakBridge.lordNumber != null ? t('nakNumber', { n: nakBridge.lordNumber }) : ''}
              </div>
              <div className={css.sounds}>{t('sounds', { sounds: nakBridge.sounds.join(' · ') })}</div>
              {nakBridge.preferredLetters.length > 0 && (
                <div className={css.letters}><TagList items={nakBridge.preferredLetters} color="var(--teal)" /></div>
              )}
            </SectionCard>
          )}

          <SectionCard title={t('gocharaTitle')} subtitle={gochara.tip}>
            <div className={css.gochara}>
              <div><strong className={css.teal}>{t('amplify')}</strong> {gochara.amplifyWhen}</div>
              <div><strong className={css.rose}>{t('caution')}</strong> {gochara.cautionWhen}</div>
            </div>
          </SectionCard>
        </>
      )}

      {sub === 'business' && <BusinessNumerologyTool moolank={report.moolank.value} bhagyank={report.bhagyank.value} />}

      {sub === 'brand' && (
        <>
          <SectionCard title={t('brandTitle')} subtitle={t('brandSub')}>
            <Field label={t('brandLabel')} value={brand} maxLength={80} placeholder={t('brandPh')} onChange={e => setBrand(e.target.value)} />
            {brandScore && (
              <ScoreBlock
                root={brandScore.root}
                compound={brandScore.compound}
                verdict={brandScore.verdict}
                mh={brandScore.moolankHarmony}
                bh={brandScore.bhagyankHarmony}
                tips={brandScore.tips}
              />
            )}
          </SectionCard>

          <SectionCard title={t('plateTitle')} subtitle={t('plateSub')}>
            <div style={gridColumns(120)}>
              {plates.map(p => (
                <div key={p.pattern} className={css.plate}>
                  <div className={css.plateNum}>{p.pattern}</div>
                  <div className={css.plateRoot}>→ {p.root}</div>
                </div>
              ))}
            </div>
          </SectionCard>
        </>
      )}

      {sub === 'timing' && (
        <>
          <SectionCard title={t('monthTitle')} subtitle={t('monthSub')}>
            <div className={css.calFields}>
              <Field label={t('year')} type="number" value={String(calYear)} onChange={e => setCalYear(Number(e.target.value) || calYear)} />
              <Field label={t('month')} type="number" min={1} max={12} value={String(calMonth)} onChange={e => setCalMonth(Math.min(12, Math.max(1, Number(e.target.value) || calMonth)))} />
            </div>
            <div className={css.calendar}>
              {monthDays.map(d => {
                const tone = d.label === 'best' ? css.dayBest : d.label === 'good' ? css.dayGood : d.label === 'caution' ? css.dayCaution : css.dayNeutral
                return (
                  <div key={d.date} title={t('dayTitle', { pd: d.personalDay, ud: d.universalDay, power: d.isPower ? t('power') : '', destiny: d.isDestiny ? t('destiny') : '' })} className={cn(css.day, tone, (d.isPower || d.label === 'best') && css.dayStrong)}>
                    {d.day}
                    <div className={css.pd}>{d.personalDay}</div>
                  </div>
                )
              })}
            </div>
          </SectionCard>

          <SectionCard title={t('marriageTitle')} subtitle={t('marriageSub')}>
            <Field label={t('partnerDob')} type="date" value={partnerDob} onChange={e => setPartnerDob(e.target.value)} />
            {marriageYears && (
              <div className={css.scroll}>
                <table className={css.table}>
                  <thead>
                    <tr className={css.headRow}>
                      {[t('colYear'), t('colYou'), t('colPartner'), t('colScore'), t('colVerdict')].map(h => (
                        <th key={h} className={css.th}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {marriageYears.slice(0, 8).map(y => (
                      <tr key={y.year} className={css.row}>
                        <td className={cn(css.td, css.tdBold)}>{y.year}</td>
                        <td className={cn(css.td, css.gold)}>{y.yourPY}</td>
                        <td className={cn(css.td, css.gold)}>{y.partnerPY}</td>
                        <td className={css.td}>{y.score}</td>
                        <td className={cn(css.td, css.capitalize)}>{tv(y.verdict)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </SectionCard>
        </>
      )}

      {sub === 'health' && (
        <>
          <SectionCard title={t('healthTitle')} subtitle={t('healthSub')}>
            {health.map(h => (
              <div key={`${h.number}-${h.reason}`} className={cn(css.alert, h.priority === 'watch' && css.alertWatch)}>
                <div className={css.alertTitle}>
                  #{h.number} · {getNumberProfile(h.number, lang).planet} — {h.zone}
                </div>
                <div className={css.alertText}>{h.reason}</div>
              </div>
            ))}
          </SectionCard>

          <SectionCard title={t('yantraTitle')} subtitle={t('yantraSub')}>
            <div style={gridColumns(220)}>
              {yantras.map(y => (
                <div key={y.number} className={css.yantra}>
                  <div className={css.yantraName}>{y.yantraName}</div>
                  <div className={css.yantraMeta}>{y.placement} · {y.day}</div>
                  <div className={css.beej}>{y.beej}</div>
                  <div className={css.yantraNote}>{y.note}</div>
                </div>
              ))}
            </div>
          </SectionCard>

          <SectionCard title={t('vastuTitle')} subtitle={t('vastuSub')}>
            <ul className={css.tips}>
              {vastu.tips.map(tip => <li key={tip}>{tip}</li>)}
            </ul>
            <Link href="/vastu" className={css.vastuLink}>{t('openVastu')}</Link>
          </SectionCard>
        </>
      )}

      {sub === 'compare' && (
        <SectionCard title={t('compareTitle')} subtitle={t('compareSub')}>
          <div className={css.compareFields}>
            <Field label={t('theirName')} value={compareName} onChange={e => setCompareName(e.target.value)} />
            <Field label={t('theirDob')} type="date" value={compareDob} onChange={e => setCompareDob(e.target.value)} />
          </div>
          {compareReport && (
            <div style={gridColumns(240)}>
              <CompareCard title={t('you')} m={report.moolank.value} b={report.bhagyank.value} n={report.name?.value ?? null} />
              <CompareCard title={compareName || t('them')} m={compareReport.moolank.value} b={compareReport.bhagyank.value} n={compareReport.name?.value ?? null} />
            </div>
          )}
        </SectionCard>
      )}

      {sub === 'saves' && (
        <SectionCard title={t('savesTitle')} subtitle={t('savesSub')}>
          <div className={css.saveRow}>
            <Field label={t('label')} value={saveLabel} placeholder={t('labelPh')} onChange={e => setSaveLabel(e.target.value)} />
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                const label = saveLabel.trim() || report.name?.words.map(w => w.word).join(' ') || t('reading')
                const dob = `${report.date.year}-${String(report.date.month).padStart(2, '0')}-${String(report.date.day).padStart(2, '0')}`
                persist([
                  { id: `${Date.now()}`, label, birthDate: dob, name: report.name?.words.map(w => w.word).join(' ') || '', savedAt: new Date().toISOString() },
                  ...saves,
                ].slice(0, 30))
                setSaveLabel('')
              }}
            >
              {t('saveCurrent')}
            </Button>
          </div>
          {saves.length === 0 ? (
            <p className={css.muted}>{t('none')}</p>
          ) : (
            <ul className={css.saves}>
              {saves.map(s => (
                <li key={s.id}>
                  <strong className={css.gold}>{s.label}</strong> · {s.birthDate}
                  {s.name ? ` · ${s.name}` : ''} · {new Date(s.savedAt).toLocaleDateString()}
                  {' '}
                  <button
                    type="button"
                    className={css.remove}
                    onClick={() => persist(saves.filter(x => x.id !== s.id))}
                  >
                    {t('remove')}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </SectionCard>
      )}
    </div>
  )
}

function ScoreBlock({ root, compound, verdict, mh, bh, tips }: {
  root: number; compound: number; verdict: 'excellent' | 'good' | 'acceptable' | 'unfavourable'
  mh: Parameters<typeof HarmonyPill>[0]['harmony']
  bh: Parameters<typeof HarmonyPill>[0]['harmony']
  tips: string[]
}) {
  const t = useTranslations('numerology.tools')
  const tv = useTranslations('numerology.verdict')
  return (
    <div className={css.score}>
      <div className={css.scoreHead}>
        <NumberOrb value={root} size={40} />
        <div>
          <div className={css.bold}>{t('scoreLine', { compound, root })} · <span className={css.capitalize}>{tv(verdict)}</span></div>
          <div className={css.harmony}>
            {t('withM')} <HarmonyPill harmony={mh} /> {t('withB')} <HarmonyPill harmony={bh} />
          </div>
        </div>
      </div>
      {tips.map(tip => <div key={tip} className={css.tip}>• {tip}</div>)}
    </div>
  )
}

function CompareCard({ title, m, b, n }: { title: string; m: number; b: number; n: number | null }) {
  const t = useTranslations('numerology.tools')
  return (
    <div className={css.compare}>
      <div className={css.compareTitle}>{title}</div>
      <div className={css.orbs}>
        <NumberOrb value={m} size={36} />
        <NumberOrb value={b} size={36} muted />
        {n != null && <NumberOrb value={n} size={36} />}
      </div>
      <div className={css.legend}>{t('legend', { name: n != null ? t('legendName') : '' })}</div>
    </div>
  )
}
