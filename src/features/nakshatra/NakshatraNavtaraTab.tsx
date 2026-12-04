'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/nakshatra/NakshatraNavtaraTab.tsx
//  Navtara chakra + prediction: dasha window, natal planet tara,
//  live gochara, muhurta booking gate, relationship tara.
// ─────────────────────────────────────────────────────────────

import React, { useMemo, useState } from 'react'
import { useTranslations } from 'next-intl'
import type { ChartOutput, GrahaId } from '@/types/astrology'
import { useLang } from '@/i18n/useLang'
import { termHi } from '@/i18n/jyotish'
import { GRAHA_NAMES, NAKSHATRA_NAMES, DEFAULT_AYANAMSHA } from '@/types/astrology'
import {
  getNavtaraChakra,
  TARA_NAMES,
  TARA_QUALITIES,
  type TaraName,
} from '@/lib/engine/nakshatraAdvanced'
import {
  buildGocharaNavtaraReport,
  checkMuhurtaNavtara,
  getNavtaraPrediction,
  getRelationshipNavtara,
  localizeTaraProfile,
  TARA_DECISION_PROFILES,
  type GocharaNavtaraReport,
  type MuhurtaBookingVerdict,
  type TaraTone,
} from '@/lib/engine/navtaraPrediction'
import { useTransitPlanetsQuery } from '@/lib/query/transit'
import { cn } from '@/lib/ui/cn'
import css from './NakshatraNavtaraTab.module.css'

/** Each class sets --tt / --tb / --tbg for the current window. */
const TONE_CLASS: Record<TaraTone, string> = {
  supportive: css.tSupportive,
  challenging: css.tChallenging,
  neutral: css.tNeutral,
  transformative: css.tTransformative,
}

const VERDICT_CLASS: Record<MuhurtaBookingVerdict, string> = {
  avoid: css.vAvoid,
  caution: css.vCaution,
  favourable: css.vGo,
}

type Quality = 'auspicious' | 'inauspicious' | 'neutral'
/** Same colours as QC in PlanetDetailCard; each class sets --qt / --qb / --qbg. */
const QUALITY_CLASS: Record<Quality, string> = {
  auspicious: css.qAuspicious,
  inauspicious: css.qInauspicious,
  neutral: css.qNeutral,
}
const qualityOf = (p: { isHard: boolean; tone: TaraTone }): Quality =>
  p.isHard ? 'inauspicious' : p.tone === 'neutral' ? 'neutral' : 'auspicious'

const SIGN_ABBR: Record<string, string> = { Sag: 'Sagittarius', Cap: 'Capricorn' }

function useNm() {
  const { hi } = useLang()
  return (en: string) => {
    if (!hi || !en) return en
    const one = (part: string) => termHi(SIGN_ABBR[part.trim()] ?? part.trim())
    return en.includes('/') ? en.split('/').map(one).join('/') : one(en)
  }
}

function taraKey(tara: string) {
  return tara === 'Ati-Mitra' ? 'AtiMitra' : tara
}

export function NakshatraNavtaraTab({
  chart,
  birthNakIdx,
}: {
  chart: ChartOutput
  birthNakIdx: number
}) {
  const t = useTranslations('nakshatra.navtara')
  const { lang } = useLang()
  const nm = useNm()
  const short = (tara: string) => t(`shortLabels.${taraKey(tara)}`)
  const navtara = useMemo(() => getNavtaraChakra(birthNakIdx, lang), [birthNakIdx, lang])
  const prediction = useMemo(() => getNavtaraPrediction(chart, new Date(), lang), [chart, lang])

  const [transitDate, setTransitDate] = useState(() => new Date().toISOString().slice(0, 10))

  const [muhurtaDayNak, setMuhurtaDayNak] = useState(birthNakIdx)
  const [partnerNak, setPartnerNak] = useState((birthNakIdx + 8) % 27)

  const activeDashaKey = prediction.current.path.map(p => p.lord).join('/')
  const ayanamsha = chart.meta?.settings?.ayanamsha ?? DEFAULT_AYANAMSHA

  const transitQuery = useTransitPlanetsQuery({ date: transitDate, ayanamsha: String(ayanamsha) })
  const gochara = useMemo<GocharaNavtaraReport | null>(() => {
    if (!transitQuery.data) return null
    const activeDashaLords = activeDashaKey ? (activeDashaKey.split('/') as GrahaId[]) : []
    const grahas = transitQuery.data.map(g => ({
      id: g.id as GrahaId,
      name: g.name,
      nakshatraIndex: g.nakshatraIndex,
      nakshatraName: g.nakshatraName,
      isRetro: g.isRetro,
    }))
    return buildGocharaNavtaraReport(birthNakIdx, grahas, activeDashaLords, transitDate, lang)
  }, [transitQuery.data, birthNakIdx, activeDashaKey, transitDate, lang])
  const gocharaLoading = transitQuery.isPending
  const gocharaError = transitQuery.error
    ? (transitQuery.error instanceof Error ? transitQuery.error.message : 'LOAD_FAILED')
    : null

  const activityLabel = lang === 'hi' ? 'बुकिंग / समझौता' : 'booking / agreement'
  const muhurtaCheck = useMemo(
    () => checkMuhurtaNavtara(birthNakIdx, muhurtaDayNak, activityLabel, lang),
    [birthNakIdx, muhurtaDayNak, activityLabel, lang],
  )

  const relationship = useMemo(
    () => getRelationshipNavtara(birthNakIdx, partnerNak, 'You', 'Other', lang),
    [birthNakIdx, partnerNak, lang],
  )

  const groups = useMemo(() => {
    const g: Record<string, typeof navtara> = {}
    navtara.forEach(n => {
      if (!g[n.tara]) g[n.tara] = []
      g[n.tara].push(n)
    })
    return g
  }, [navtara])

  const maha = prediction.current.maha
  const antar = prediction.current.antar

  return (
    <div className={css.root}>
      {/* Method note */}
      <div className={css.note}>
        <strong className={css.cGold}>{t('howTitle')}</strong>
        {' — '}
        {t.rich('howBody', { em: c => <em>{c}</em> })}
      </div>

      {/* Current prediction window */}
      <section className={cn(css.window, TONE_CLASS[prediction.current.experienceTone])}>
        <div className={css.windowHead}>
          <div>
            <div className={cn('label-caps', css.eyebrow)}>
              {t('currentWindow')}
            </div>
            <div className={css.windowTitle}>
              {maha ? `${nm(maha.tara)} · ${nm(maha.lordName)} ${t('md')}` : t('dashaUnavailable')}
              {antar ? ` / ${nm(antar.tara)} · ${nm(antar.lordName)} ${t('ad')}` : ''}
            </div>
          </div>
          <span className={css.tonePill}>
            {t(`tones.${prediction.current.experienceTone}`)}
          </span>
        </div>

        {(maha || antar) && (
          <div className={css.periods}>
            {maha && (
              <PeriodChip
                label={t('periods.mahadasha')}
                lord={nm(maha.lordName)}
                tara={nm(maha.tara)}
                hindi={maha.profile.hindi}
                hard={maha.profile.isHard}
              />
            )}
            {antar && (
              <PeriodChip
                label={t('periods.antardasha')}
                lord={nm(antar.lordName)}
                tara={nm(antar.tara)}
                hindi={antar.profile.hindi}
                hard={antar.profile.isHard}
              />
            )}
            {prediction.current.path[2] && (
              <PeriodChip
                label={t('periods.pratyantar')}
                lord={nm(prediction.current.path[2].lordName)}
                tara={nm(prediction.current.path[2].tara)}
                hindi={prediction.current.path[2].profile.hindi}
                hard={prediction.current.path[2].profile.isHard}
              />
            )}
          </div>
        )}

        <p className={css.synthesis}>
          {prediction.current.synthesis}
        </p>
        <div className={css.decision}>
          <strong className={css.cGold}>{t('decisionWindow')}</strong>{' '}
          {prediction.current.decisionAdvice}
        </div>
      </section>

      {/* Live gochara */}
      <section className={css.section}>
        <div className={css.sectionHead}>
          <div className={cn('label-caps', css.label)}>
            {t('liveGochara')}
          </div>
          <input
            type="date"
            value={transitDate}
            onChange={e => setTransitDate(e.target.value)}
            className={css.date}
          />
        </div>
        <p className={css.lead}>
          {t('gocharaLead')}
        </p>
        {gocharaLoading && (
          <div className={css.status}>{t('loadingTransits')}</div>
        )}
        {gocharaError && (
          <div className={css.error}>
            {gocharaError === 'FETCH_FAILED' ? t('transitFetchFailed') : gocharaError === 'LOAD_FAILED' ? t('transitLoadFailed') : gocharaError}
          </div>
        )}
        {gochara && !gocharaLoading && (
          <>
            <p className={css.summary}>
              {gochara.summary}
            </p>
            {gochara.moonTara && (
              <div className={cn(css.moon, gochara.moonTara.profile.isHard && css.moonHard)}>
                <strong className={css.cGold}>{t('moon')}</strong>{' '}
                {nm(gochara.moonTara.nakshatraName)} → {nm(gochara.moonTara.tara)} · {short(gochara.moonTara.tara)}
              </div>
            )}
            <div className={css.tableWrap}>
              <table className={css.table}>
                <thead>
                  <tr>
                    {(['planet', 'nak', 'tara', 'event'] as const).map(h => (
                      <th key={h} className={css.th}>
                        {t(`gocharaHeaders.${h}`)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {gochara.planets.map(p => (
                    <tr key={p.grahaId}>
                      <td className={cn(css.td, css.bold)}>
                        {nm(p.grahaName)}{p.isRetro ? ' ℞' : ''}
                      </td>
                      <td className={cn(css.td, css.cSecondary)}>
                        {nm(p.nakshatraName)}
                      </td>
                      <td className={cn(css.td, QUALITY_CLASS[qualityOf(p.profile)], css.qText, css.bold)}>
                        {nm(p.tara)}
                      </td>
                      <td className={cn(css.td, p.eventLikelihood === 'active' ? css.cTeal : css.cMuted)}>
                        {p.eventLikelihood === 'active' ? t('eventActive') : t('eventEnergy')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>

      {/* Muhurta booking gate */}
      <section className={css.section}>
        <div className={cn('label-caps', css.label)}>
          {t('muhurtaGate')}
        </div>
        <p className={css.lead}>
          {t('muhurtaLead')}
        </p>
        <select
          value={muhurtaDayNak}
          onChange={e => setMuhurtaDayNak(Number(e.target.value))}
          className={css.select}
        >
          {NAKSHATRA_NAMES.map((n, i) => (
            <option key={i} value={i}>{nm(n)}</option>
          ))}
        </select>
        <div className={cn(css.verdict, VERDICT_CLASS[muhurtaCheck.verdict])}>
          <div className={css.verdictHead}>
            <span className={css.verdictScore}>
              {t('scoreLine', { tara: nm(muhurtaCheck.tara), score: muhurtaCheck.score })}
            </span>
            <span className={css.verdictTag}>
              {t(`verdicts.${muhurtaCheck.verdict}`)}
            </span>
          </div>
          <p className={css.advice}>
            {muhurtaCheck.advice}
          </p>
        </div>
      </section>

      {/* Relationship tara */}
      <section className={css.section}>
        <div className={cn('label-caps', css.label)}>
          {t('relationship')}
        </div>
        <p className={css.lead}>
          {t('relationshipLead')}
        </p>
        <select
          value={partnerNak}
          onChange={e => setPartnerNak(Number(e.target.value))}
          className={css.select}
        >
          {NAKSHATRA_NAMES.map((n, i) => (
            <option key={i} value={i}>{t('otherOption', { name: nm(n) })}</option>
          ))}
        </select>
        <div className={css.relGrid}>
          {[relationship.aToB, relationship.bToA].map(side => (
            <div key={side.fromLabel} className={cn(css.side, QUALITY_CLASS[qualityOf(side.profile)])}>
              <div className={css.tiny}>
                {(side.fromLabel === 'You' ? t('you') : side.fromLabel === 'Other' ? t('other') : side.fromLabel)} → {nm(side.toNakName)}
              </div>
              <div className={css.sideTara}>
                {nm(side.tara)}
              </div>
              <div className={css.sideShort}>
                {short(side.tara)}
              </div>
            </div>
          ))}
        </div>
        <p className={css.relSummary}>
          {relationship.summary}
        </p>
        <p className={css.lead}>
          {relationship.advice}
        </p>
      </section>

      {/* Natal planet result capacity */}
      <section className={css.section}>
        <div className={cn('label-caps', css.label)}>
          {t('natalPlanets')}
        </div>
        <p className={css.lead}>
          {t('natalLead', { name: nm(prediction.birthNakshatraName) })}
        </p>
        <div className={css.tableWrap}>
          <table className={cn(css.table, css.tableNatal)}>
            <thead>
              <tr>
                {(['planet', 'nakshatra', 'tara', 'capacity'] as const).map(h => (
                  <th key={h} className={cn(css.th, css.thNatal)}>
                    {t(`natalHeaders.${h}`)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {prediction.natalPlanets.map(p => (
                <tr key={p.grahaId}>
                  <td className={cn(css.td, css.tdNatal, css.bold, css.cPrimary)}>
                    {nm(p.grahaName)}
                  </td>
                  <td className={cn(css.td, css.tdNatal, css.cSecondary)}>
                    {nm(p.nakshatraName)}
                  </td>
                  <td className={cn(css.td, css.tdNatal)}>
                    <span className={cn(QUALITY_CLASS[qualityOf(p.profile)], css.qText, css.bold)}>
                      {p.taraNumber}. {nm(p.tara)}
                    </span>
                  </td>
                  <td className={cn(css.td, css.tdNatal, css.cMuted)}>
                    {t(`capacity.${p.resultCapacity}`)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {(prediction.reducedResultLords.length > 0 || prediction.supportiveLords.length > 0) && (
          <div className={css.lords}>
            {prediction.reducedResultLords.length > 0 && (
              <span className={css.cRose}>
                {t('reduced')} {prediction.reducedResultLords.map(id => nm(GRAHA_NAMES[id])).join(', ')}
              </span>
            )}
            {prediction.supportiveLords.length > 0 && (
              <span className={css.cTeal}>
                {t('supportive')} {prediction.supportiveLords.map(id => nm(GRAHA_NAMES[id])).join(', ')}
              </span>
            )}
          </div>
        )}
      </section>

      {/* Dasha lord → tara map */}
      <section className={css.section}>
        <div className={cn('label-caps', css.label)}>
          {t('dashaMap')}
        </div>
        <p className={css.lead}>
          {t('dashaMapLead')}
        </p>
        <div className={css.dashaGrid}>
          {prediction.dashaSequence.map(d => (
            <div
              key={d.lord}
              className={cn(css.dasha, QUALITY_CLASS[qualityOf(d.profile)], maha?.lord === d.lord && css.dashaOn)}
            >
              <div className={css.tiny}>
                {d.taraNumber}. {nm(d.tara)}
              </div>
              <div className={css.dashaLord}>
                {nm(d.lordName)}
              </div>
              {d.profile.isHard && (
                <div className={css.hard}>{t('hard')}</div>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Nine tara groups with decision profiles */}
      <section className={css.section}>
        <div className={cn('label-caps', css.label)}>
          {t('nineGroups', { name: nm(prediction.birthNakshatraName) })}
        </div>
        {(TARA_NAMES as TaraName[]).map((tara, idx) => {
          const group = groups[tara] || []
          const profile = localizeTaraProfile(TARA_DECISION_PROFILES[tara], lang)
          return (
            <div key={tara} className={cn(css.group, QUALITY_CLASS[TARA_QUALITIES[tara].quality])}>
              <div className={css.groupNum}>
                {idx + 1}
              </div>
              <div className={css.groupBody}>
                <div className={css.groupHead}>
                  <span className={css.groupName}>
                    {nm(tara)} {t('taraWord')}{' '}
                    <span className={css.groupHindi}>({profile.hindi})</span>
                  </span>
                  <span className={css.groupTag}>
                    {short(tara)}
                  </span>
                </div>
                <div className={css.naks}>
                  {group.map(n => (
                    <span key={n.nakshatraIndex} className={cn(css.nak, n.nakshatraIndex === birthNakIdx && css.nakOn)}>
                      {n.nakshatraIndex === birthNakIdx && '★ '}
                      {nm(n.nakshatraName)}
                    </span>
                  ))}
                </div>
                <div className={css.experience}>
                  {profile.experience}
                </div>
                <div className={css.decide}>
                  <strong className={css.cSecondary}>{t('decide')}</strong> {profile.decisionWindow}
                  {profile.trap ? ` · ${t('trap')} ${profile.trap}` : ''}
                </div>
              </div>
            </div>
          )
        })}
      </section>
    </div>
  )
}

function PeriodChip({
  label,
  lord,
  tara,
  hindi,
  hard,
}: {
  label: string
  lord: string
  tara: string
  hindi: string
  hard: boolean
}) {
  return (
    <div className={cn(css.chip, hard && css.chipHard)}>
      <div className={css.tiny}>
        {label}
      </div>
      <div className={css.chipLord}>{lord}</div>
      <div className={css.chipTara}>
        {tara} ({hindi})
      </div>
    </div>
  )
}
