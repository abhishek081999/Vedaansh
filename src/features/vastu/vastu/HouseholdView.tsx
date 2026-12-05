'use client'
import { useFetchCalculatedChart } from '@/features/charts/calculateQuery'
// ─────────────────────────────────────────────────────────────
//  Household view (Platinum). Combine the current chart (the
//  owner) with up to five saved charts of family members into one
//  set of zone scores: owner 50 %, the others share the rest.
//  Shows each person's best bedroom zone, zone conflicts and a
//  per-person table. Members' charts are recalculated through the
//  normal chart API; scoring runs in the browser.
// ─────────────────────────────────────────────────────────────
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useTranslations } from 'next-intl'
import { Lock } from 'lucide-react'
import { Link } from '@/i18n/navigation'
import type { ChartOutput } from '@/types/astrology'
import {
  analyzeVastuZones, combineHousehold, HOUSEHOLD_MAX, VASTU_ZONES_8, type VastuZoneScore,
} from '@/lib/engine/astroVastu'
import { useRecentChartsQuery } from '@/features/charts/queries'
import { cn } from '@/lib/ui/cn'
import css from './HouseholdView.module.css'

interface SavedChart {
  _id: string
  name: string
  birthDate: string
  birthTime: string
  birthPlace: string
  latitude: number
  longitude: number
  timezone: string
  gender?: 'male' | 'female' | 'other'
}

const STORAGE_KEY = 'vedaansh.vastu.household'
const scoreClass = (s: number) => (s > 70 ? css.cTeal : s < 40 ? css.cRose : css.cGold)

interface Props {
  chart: ChartOutput
  ownerZones: readonly VastuZoneScore[]
  platinum: boolean
  dirName: (code: string) => string
}

export function HouseholdView({ chart, ownerZones, platinum, dirName }: Props) {
  const fetchChart = useFetchCalculatedChart()

  const t = useTranslations('vastu.household')
  const [selected, setSelected] = useState<string[]>([])
  const [zonesById, setZonesById] = useState<Record<string, VastuZoneScore[]>>({})
  const [busy, setBusy] = useState<string | null>(null)
  const [busyError, setError] = useState<string | null>(null)

  const isOwner = useCallback(
    (c: SavedChart) => c.name === chart.meta.name && c.birthDate === chart.meta.birthDate && c.birthTime.slice(0, 5) === chart.meta.birthTime.slice(0, 5),
    [chart.meta],
  )

  // Saved charts (not the owner) and, on first load, the remembered selection
  const savedQuery = useRecentChartsQuery<SavedChart>(platinum)
  const saved = useMemo(() => (savedQuery.data ? savedQuery.data.filter(c => !isOwner(c)) : null), [savedQuery.data, isOwner])
  const [restored, setRestored] = useState(false)
  if (saved && !restored) {
    setRestored(true)
    try {
      const ids = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? '[]') as string[]
      setSelected(ids.filter(id => saved.some(c => c._id === id)).slice(0, HOUSEHOLD_MAX - 1))
    } catch { /* nothing saved */ }
  }
  const error = busyError ?? (savedQuery.isError ? t('loadFail') : null)

  useEffect(() => {
    if (!saved) return
    try { window.localStorage.setItem(STORAGE_KEY, JSON.stringify(selected)) } catch { /* ignore */ }
  }, [selected, saved])

  // Calculate each selected member's chart once
  useEffect(() => {
    if (!saved) return
    const todo = selected.filter(id => !zonesById[id])
    if (!todo.length || busy) return
    const c = saved.find(s => s._id === todo[0])
    if (!c) return
    setBusy(c._id)
    void fetchChart({
      name: c.name, birthDate: c.birthDate, birthTime: c.birthTime, birthPlace: c.birthPlace,
      latitude: c.latitude, longitude: c.longitude, timezone: c.timezone, gender: c.gender ?? 'male',
    })
      .then(m => {
        setZonesById(p => ({ ...p, [c._id]: analyzeVastuZones(m.grahas, m.lagnas.ascRashi as number, VASTU_ZONES_8, m.shadbala) }))
      })
      .catch(() => {
        setError(t('calcFail', { name: c.name }))
        setSelected(s => s.filter(id => id !== c._id))
      })
      .finally(() => setBusy(null))
  }, [selected, saved, zonesById, busy, t, fetchChart])

  const toggle = (id: string) => {
    setError(null)
    setSelected(s => (s.includes(id) ? s.filter(x => x !== id) : s.length >= HOUSEHOLD_MAX - 1 ? s : [...s, id]))
  }

  const result = useMemo(() => {
    const members = [
      { key: 'owner', name: chart.meta.name || t('you'), zones: ownerZones },
      ...selected.filter(id => zonesById[id]).map(id => ({ key: id, name: saved?.find(s => s._id === id)?.name ?? '?', zones: zonesById[id] })),
    ]
    return members.length > 1 ? combineHousehold(members) : null
  }, [chart.meta.name, ownerZones, selected, zonesById, saved, t])

  const head = (
    <>
      <h3 id="vastu-household-title" className={css.title}>{t('title')}</h3>
      <p className={css.subtitle}>{t('subtitle')}</p>
    </>
  )

  if (!platinum) {
    return (
      <section className={cn('card', css.card)} aria-labelledby="vastu-household-title">
        {head}
        <p className={css.locked}>
          <Lock size={12} aria-hidden className={css.lockIcon} />
          {t('locked')}{' '}
          <Link href="/pricing" className={css.goldLink}>{t('lockedCta')}</Link>
        </p>
      </section>
    )
  }

  return (
    <section className={cn('card', css.card, css.full)} aria-labelledby="vastu-household-title">
      {head}
      {error && <p role="alert" className={css.error}>{error}</p>}

      {/* Member picker */}
      <div className={css.picker}>
        <div className={css.owner}>
          {t('owner', { name: chart.meta.name || t('you') })}
        </div>
        {!saved ? (
          <p className={css.note}>{error ? '' : t('loading')}</p>
        ) : saved.length === 0 ? (
          <p className={css.note}>{t('noSaved')}</p>
        ) : (
          <>
            <div className={css.pick}>{t('pick', { max: HOUSEHOLD_MAX - 1 })}</div>
            <div className={css.members}>
              {saved.map(c => {
                const on = selected.includes(c._id)
                const full = !on && selected.length >= HOUSEHOLD_MAX - 1
                return (
                  <button key={c._id} type="button" aria-pressed={on} disabled={full} onClick={() => toggle(c._id)}
                    className={cn(css.member, on && css.memberOn, full && css.memberFull)}>
                    {c.name}{busy === c._id ? ' …' : ''}
                  </button>
                )
              })}
            </div>
          </>
        )}
      </div>

      {!result ? (
        saved && saved.length > 0 && <p className={css.empty}>{t('empty')}</p>
      ) : (
        <div className={css.results}>
          {/* Combined */}
          <div>
            <h4 className={css.h4}>{t('combinedTitle')}</h4>
            <p className={css.weights}>{t('weights')}</p>
            <div className={css.combined}>
              {[...result.combined].sort((a, b) => b.score - a.score).map(z => (
                <div key={z.id} className={css.zone}>
                  <span className={css.zoneName}>{dirName(z.id)}</span>
                  <span className={cn(css.zoneScore, scoreClass(z.score))}>{z.score}%</span>
                </div>
              ))}
            </div>
          </div>

          {/* Best room per person */}
          <div>
            <h4 className={css.h4}>{t('roomsTitle')}</h4>
            <ul className={css.rooms}>
              {result.members.map(m => (
                <li key={m.key} className={css.room}>
                  <strong>{m.name}</strong>{m.isOwner ? ` (${t('ownerTag')})` : ''}: {t('bestRoom', { zone: dirName(m.bestRoomZone), score: m.bestRoomScore })}
                </li>
              ))}
            </ul>
            <p className={css.roomsNote}>{t('roomsNote')}</p>
          </div>

          {/* Conflicts */}
          <div>
            <h4 className={css.h4}>{t('conflictsTitle')}</h4>
            {result.conflicts.length === 0 ? (
              <p className={css.noConflicts}>{t('noConflicts')}</p>
            ) : (
              <ul className={css.conflicts}>
                {result.conflicts.map(c => (
                  <li key={c.zone} className={css.conflict}>
                    {t('conflict', { zone: dirName(c.zone), strong: c.strongFor.join(', '), weak: c.weakFor.join(', ') })}
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Per-person table */}
          <div>
            <h4 className={css.h4}>{t('tableTitle')}</h4>
            <div className={css.scroll}>
              <table className={css.table}>
                <thead>
                  <tr>
                    <th scope="col" className={cn(css.cell, css.cellLeft)}>{t('zone')}</th>
                    {result.members.map(m => <th key={m.key} scope="col" className={css.cell}>{m.name}</th>)}
                    <th scope="col" className={css.cell}>{t('home')}</th>
                  </tr>
                </thead>
                <tbody>
                  {VASTU_ZONES_8.map(z => (
                    <tr key={z.id}>
                      <th scope="row" className={cn(css.cell, css.cellLeft, css.bold)}>{dirName(z.id)}</th>
                      {result.members.map(m => <td key={m.key} className={cn(css.cell, scoreClass(m.scores[z.id]))}>{m.scores[z.id]}</td>)}
                      <td className={cn(css.cell, css.bold, scoreClass(result.combined.find(c => c.id === z.id)!.score))}>{result.combined.find(c => c.id === z.id)!.score}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
