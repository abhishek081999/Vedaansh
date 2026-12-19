'use client'
// src/features/dashboard/PersonalDayCard.tsx — Compact inline layout

import { Link } from '@/i18n/navigation'
import React, { useState } from 'react'
import { Lock } from 'lucide-react'
import { TARA_NAMES, TARA_QUALITIES } from '@/lib/engine/nakshatraAdvanced'
import { getTithiDayMeta, formatTithiWeatherLine } from '@/lib/engine/tithiMeta'
import { getTithiTeaching } from '@/lib/engine/tithiTeaching'
import { getKaranaMeta, formatKaranaWeatherLine } from '@/lib/engine/karanaMeta'
import { getYogaMeta, formatYogaWeatherLine } from '@/lib/engine/yogaMeta'
import {
  getNakshatraMuhurtaMeta,
  formatNakshatraWeatherLine,
  getAshwiniYogaNotes,
  getAbhijitWindow,
  getAshwiniActivityHint,
} from '@/lib/engine/nakshatraMuhurta'
import { DinmanMuhurtaStrip } from '@/features/panchang/DinmanMuhurtaStrip'
import { getVaarMeta, formatVaarWeatherLine, getCurrentHora } from '@/lib/engine/vaarMeta'
import { planMeetsUiGate } from '@/lib/ui/planGate'
import { Button } from '@/components/ui/primitives/Button'
import type { PanchangData, UserPlan } from '@/types/astrology'
import { useTranslations } from 'next-intl'
import { useLang } from '@/i18n/useLang'
import { NAKSHATRA_HI, termHi } from '@/i18n/jyotish'
import { TARA_HI } from '@/lib/engine/locale/todayReading.hi'
import { usePanchangQuery } from '@/lib/query/panchang'
import { cn } from '@/lib/ui/cn'
import css from './PersonalDayCard.module.css'

interface PersonalDayCardProps {
  birthMoonNakIdx: number
  birthMoonName:   string
  latitude:        number
  longitude:       number
  timezone:        string
  todayPanchang?:  PanchangData | null
  birthDate:       string
  /** Full interpretation lines / hora / dinman — Gold+ */
  userPlan?: UserPlan
}

export function PersonalDayCard({
  birthMoonNakIdx,
  birthMoonName,
  latitude,
  longitude,
  timezone,
  todayPanchang,
  birthDate,
  userPlan = 'free',
}: PersonalDayCardProps) {
  const t = useTranslations('chart.personalDay')
  const tt = useTranslations('panchang.tithiTeaching')
  const { lang, hi } = useLang()
  const showFull = planMeetsUiGate(userPlan, 'gold')
  // Today's panchang: the parent's when it has one, otherwise a cached query.
  const [todayString] = useState(() => new Date().toISOString().split('T')[0])
  const panchangQuery = usePanchangQuery(
    todayPanchang ? null : { date: todayString, lat: latitude, lng: longitude, tz: timezone },
  )
  const day = todayPanchang ?? panchangQuery.data ?? null
  const todayNak = day ? { index: day.nakshatra.index, name: day.nakshatra.name } : null
  const todayTithiNum = typeof day?.tithi?.number === 'number' ? day.tithi.number : null
  const todayKaranaName = typeof day?.karana?.name === 'string' ? day.karana.name : null
  const todayYogaName = typeof day?.yoga?.name === 'string' ? day.yoga.name : null
  const loading = !todayPanchang && panchangQuery.isPending

  if (loading) {
    return (
      <div className={css.loading}>
        {t('loading')}
      </div>
    )
  }

  if (!todayNak) return null

  const diff     = (todayNak.index - birthMoonNakIdx + 27) % 27
  const taraIdx  = diff % 9
  const taraName = TARA_NAMES[taraIdx]
  const q        = TARA_QUALITIES[taraName]

  const isAuspicious = q.quality === 'auspicious'
  const isDanger     = q.quality === 'inauspicious'
  const accentTone   = isAuspicious ? css.tTeal : isDanger ? css.tRose : css.tGold
  const qualityLabel = isAuspicious ? t('auspicious') : isDanger ? t('caution') : t('neutral')

  // BCP Calculation
  const birthDateObj = new Date(birthDate)
  const now = new Date()
  let age = now.getFullYear() - birthDateObj.getFullYear()
  const mDiff = now.getMonth() - birthDateObj.getMonth()
  if (mDiff < 0 || (mDiff === 0 && now.getDate() < birthDateObj.getDate())) {
    age--
  }
  const bcpYear = age + 1
  const bcpHouse = ((bcpYear - 1) % 12) + 1

  // Anka (Vedic numerology) personal day — lightweight digital-root strip
  const digitSum = (n: number) => {
    let t = 0
    for (const ch of String(Math.abs(Math.trunc(n)))) t += Number(ch)
    return t
  }
  const toCore = (n: number) => {
    let v = Math.abs(Math.trunc(n))
    while (v > 9) v = digitSum(v)
    return v
  }
  const birthParts = /^(\d{4})-(\d{2})-(\d{2})/.exec(birthDate)
  let ankaPersonalDay: number | null = null
  let ankaPower = false
  if (birthParts) {
    const by = Number(birthParts[1]), bm = Number(birthParts[2]), bd = Number(birthParts[3])
    const moolank = toCore(bd)
    const hadBday = now.getMonth() + 1 > bm || (now.getMonth() + 1 === bm && now.getDate() >= bd)
    const cycleYear = hadBday ? now.getFullYear() : now.getFullYear() - 1
    const py = toCore(digitSum(bd) + digitSum(bm) + digitSum(cycleYear))
    const pm = toCore(py + (now.getMonth() + 1))
    ankaPersonalDay = toCore(pm + now.getDate())
    ankaPower = toCore(now.getDate()) === moolank
  }

  const tithiMeta = todayTithiNum != null ? getTithiDayMeta(todayTithiNum, lang) : null
  const tithiTeaching = todayTithiNum != null ? getTithiTeaching(todayTithiNum, lang) : null
  const tithiTone = tithiMeta?.group.nature === 'shubh' ? css.tTeal : css.tRose
  const pakshaLabel = todayPanchang?.tithi?.paksha === 'krishna'
    ? t('krishna')
    : todayPanchang?.tithi?.paksha === 'shukla'
      ? t('shukla')
      : null

  const karanaMeta = todayKaranaName ? getKaranaMeta(todayKaranaName, lang) : null
  const karanaTone = karanaMeta?.isBhadra ? css.tRose : css.tGold
  const yogaMeta = todayYogaName ? getYogaMeta(todayYogaName, lang) : null
  const yogaTone = yogaMeta?.quality === 'auspicious' ? css.tTeal : yogaMeta?.quality === 'inauspicious' ? css.tRose : css.tGold
  const yogaQualityLabel = yogaMeta
    ? (yogaMeta.quality === 'auspicious' ? t('shubh') : yogaMeta.quality === 'inauspicious' ? t('ashubh') : t('neutral'))
    : null

  const nakMeta = getNakshatraMuhurtaMeta(todayNak.index, todayPanchang?.nakshatra?.pada ?? 1, lang)
  const abhijit = getAbhijitWindow(todayPanchang?.moonLongitudeSidereal, lang)
  const ashwiniNotes = todayPanchang?.vara != null
    ? getAshwiniYogaNotes(todayNak.index, todayPanchang.vara.number, todayTithiNum, lang)
    : []
  const nakTone = nakMeta.group.id === 'Ugra' || nakMeta.group.id === 'Tikshna'
    ? css.tRose
    : nakMeta.group.id === 'Dhruva' || nakMeta.group.id === 'Mridu' || nakMeta.group.id === 'Laghu'
      ? css.tTeal
      : css.tGold

  const vaarMeta = todayPanchang?.vara != null ? getVaarMeta(todayPanchang.vara.number, lang) : null
  const currentHora = todayPanchang?.horaTable?.length
    ? getCurrentHora(todayPanchang.horaTable, new Date(), lang)
    : null

  return (
    <div className={cn(css.root, accentTone)}>

      {!showFull && (
        <div className={css.gate}>
          <div className={css.gateText}>
            <Lock size={12} strokeWidth={2.25} aria-hidden className={css.lockIcon} />
            {t('goldNote')}
          </div>
          <Link href="/pricing" className={css.plainLink}>
            <Button variant="primary" size="sm">{t('viewPlans')}</Button>
          </Link>
        </div>
      )}

      {/* ── Status row ── */}
      <div className={css.status}>
        <span className={cn(css.badge, css.badgeTone)}>
          {qualityLabel}
        </span>
        <span className={cn(css.badge, css.badgeBcp)} title={t('bcpTitle', { year: bcpYear })}>
          {t('bcp', { house: bcpHouse })}
        </span>
        {ankaPersonalDay != null && (
          <Link
            href="/numerology"
            title={t('ankaTitle')}
            className={cn(css.badge, css.badgeAnka, ankaPower && css.badgeAnkaPower)}
          >
            {t('anka', { n: ankaPersonalDay })}{ankaPower ? t('power') : ''}
          </Link>
        )}
        <span className={css.meta}>
          {t('tarabala')}: <strong className={css.accent}>{hi ? termHi(taraName) : taraName} #{taraIdx + 1}</strong>
        </span>
        <span className={cn(css.meta, css.metaEnd)}>
          ☽ <strong className={css.primary}>{hi ? NAKSHATRA_HI[todayNak.index] ?? todayNak.name : todayNak.name}</strong>
        </span>
      </div>

      {/* ── Guidance ── */}
      <div className={css.guidance}>
        {hi ? TARA_HI[taraName]?.decisionWindow ?? q.recommendation : q.recommendation}
      </div>

      {/* ── Today’s vaar ── */}
      {vaarMeta && (
        <div className={cn(css.box, css.boxGap, css.tGold)}>
          <div className={css.boxHead}>
            <span className={css.kicker}>
              {t('vaar')}
            </span>
            <strong className={css.boxTitle}>
              {vaarMeta.name}
            </strong>
            <span className={cn(css.chip, css.chipLord)}>
              {vaarMeta.lordName}
            </span>
            <span className={css.sanskrit}>
              {vaarMeta.sanskrit}
            </span>
          </div>
          <div className={css.sub}>
            {vaarMeta.nature} · {t('bestFor', { text: vaarMeta.bestFor })}
          </div>
          {showFull && (
            <>
              <div className={css.weather}>
                {formatVaarWeatherLine(vaarMeta, lang)}
              </div>
              {currentHora && (
                <div className={css.hora}>
                  {t('nowHora')} <strong className={css.primary}>{currentHora.lordName}</strong>
                  {' — '}{currentHora.purposeHint}
                </div>
              )}
              <div className={cn(css.fine, css.finer)}>
                {vaarMeta.strengthenNaks.length > 0 && (
                  <>{t('vaarGains', { naks: vaarMeta.strengthenNaks.map(n => (hi ? termHi(n) : n)).join(', ') })}</>
                )}
                {vaarMeta.weakenNaks.length > 0 && (
                  <>{t('vaarCaution', { naks: vaarMeta.weakenNaks.map(n => (hi ? termHi(n) : n)).join(', ') })}</>
                )}
              </div>
            </>
          )}
        </div>
      )}

      {/* ── Today’s nakshatra muhurta ── */}
      <div className={cn(css.box, css.boxGap, nakTone)}>
        <div className={css.boxHead}>
          <span className={css.kicker}>
            {t('nakshatra')}
          </span>
          <strong className={css.boxTitle}>
            {nakMeta.name}
            {abhijit.active ? t('abhijit') : ''}
          </strong>
          <span className={cn(css.chip, css.chipTone)}>
            {hi ? nakMeta.group.label : nakMeta.group.id}
          </span>
          <span className={cn(css.chip, css.chipMuted)}>
            {hi ? nakMeta.mukha.label : nakMeta.mukha.id}
          </span>
        </div>
        <div className={css.sub}>
          {nakMeta.basicEnergy}
        </div>
        {showFull && (
          <>
            <div className={cn(css.sub, css.subStrong)}>
              {nakMeta.fallEffect}
            </div>
            <div className={css.weather}>
              {abhijit.active
                ? abhijit.note
                : formatNakshatraWeatherLine(nakMeta)}
            </div>
            <div className={css.fine}>
              {t('mukha', { meaning: nakMeta.mukha.meaning, goodFor: nakMeta.mukha.goodFor })}
            </div>
            {ashwiniNotes.length > 0 && (
              <div className={css.notes}>
                {ashwiniNotes.map((n) => (
                  <div
                    key={n.id}
                    className={cn(css.note, n.quality === 'inauspicious' ? css.tRose : n.quality === 'caution' ? css.tGold : css.tTeal)}
                  >
                    <strong>{n.label}:</strong> {n.detail}
                  </div>
                ))}
                <div className={css.hint}>
                  {t('ashwiniHint', getAshwiniActivityHint(lang))}
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* ── Today’s tithi group ── */}
      {tithiMeta && (
        <div className={cn(css.box, css.boxGap, tithiTone)}>
          <div className={css.boxHead}>
            <span className={css.kicker}>
              {t('tithi')}
            </span>
            <strong className={css.boxTitle}>
              {tithiMeta.name}
              {pakshaLabel ? ` · ${pakshaLabel}` : ''}
            </strong>
            <span className={cn(css.chip, css.chipTone)}>
              {hi ? tithiMeta.group.label : tithiMeta.group.id}
            </span>
            <span className={cn(css.chip, css.chipFill)}>
              {tithiMeta.group.nature === 'shubh' ? t('shubh') : t('ashubh')}
            </span>
          </div>
          <div className={css.sub}>
            {tithiMeta.group.elementLabel} · {tithiMeta.group.meaning}
            {showFull && (
              <>
                {' · '}{t('deity', { name: tithiMeta.deity })}
                {' · '}{t('bestFor', { text: tithiMeta.bestFor })}
              </>
            )}
          </div>
          {tithiTeaching && (
            <div className={css.teaching}>
              <div>
                <div className={css.tLabel}>
                  {tt('essence')}
                </div>
                <div className={cn(css.tText, css.tEssence)}>
                  {tithiTeaching.essence}
                </div>
              </div>
              <div>
                <div className={css.tLabel}>
                  {tt('today')}
                </div>
                <div className={css.tText}>
                  {tithiTeaching.dayFeeling}
                </div>
              </div>
              <div>
                <div className={css.tLabel}>
                  {tt('goodFor')}
                </div>
                <ul className={css.list}>
                  {tithiTeaching.goodFor.map((item) => (
                    <li key={item} className={cn(css.item, css.itemGood)}>{item}</li>
                  ))}
                </ul>
              </div>
              <div>
                <div className={css.tLabel}>
                  {tt('avoid')}
                </div>
                <ul className={css.list}>
                  {tithiTeaching.avoid.map((item) => (
                    <li key={item} className={css.item}>{item}</li>
                  ))}
                </ul>
              </div>
            </div>
          )}
          {showFull && (
            <>
              <div className={css.weather}>
                {formatTithiWeatherLine(tithiMeta, lang)}
              </div>
              <div className={css.fine}>
                {tithiMeta.temperament}
              </div>
            </>
          )}
        </div>
      )}

      {/* ── Today’s yoga ── */}
      {yogaMeta && (
        <div className={cn(css.box, yogaMeta.quality === 'inauspicious' && css.boxDanger, yogaTone)}>
          <div className={css.boxHead}>
            <span className={css.kicker}>
              {t('yoga')}
            </span>
            <strong className={css.boxTitle}>
              {yogaMeta.name}
            </strong>
            <span className={cn(css.chip, css.chipTone)}>
              {yogaQualityLabel}
            </span>
          </div>
          <div className={css.sub}>
            {yogaMeta.meaning}{showFull ? ` · ${t('bestFor', { text: yogaMeta.bestFor })}` : ''}
          </div>
          {showFull && (
            <>
              <div className={css.weather}>
                {formatYogaWeatherLine(yogaMeta, lang)}
              </div>
              <div className={css.fine}>
                {t('challenge', { text: yogaMeta.challenge })}
              </div>
            </>
          )}
        </div>
      )}

      {/* ── Today’s karana ── */}
      {karanaMeta && (
        <div className={cn(css.box, karanaMeta.isBhadra && css.boxDanger, karanaTone)}>
          <div className={css.boxHead}>
            <span className={css.kicker}>
              {t('karana')}
            </span>
            <strong className={css.boxTitle}>
              {karanaMeta.name}
            </strong>
            <span className={cn(css.chip, css.chipTone)}>
              {karanaMeta.typeLabel}
            </span>
            {karanaMeta.isBhadra && (
              <span className={cn(css.chip, css.chipFill, css.tRose)}>
                {t('bhadra')}
              </span>
            )}
          </div>
          <div className={css.sub}>
            {karanaMeta.meaning}
            {showFull ? t('karanaDeity', { name: karanaMeta.deity, career: karanaMeta.career }) : ''}
          </div>
          {showFull && (
            <>
              <div className={css.weather}>
                {formatKaranaWeatherLine(karanaMeta, lang)}
              </div>
              <div className={css.fine}>
                {t('challenge', { text: karanaMeta.challenge })}
              </div>
            </>
          )}
        </div>
      )}

      {/* ── Dinman / Ratriman backup windows ── */}
      {showFull && todayPanchang?.sunrise && todayPanchang?.sunset && (
        <DinmanMuhurtaStrip
          sunrise={todayPanchang.sunrise}
          sunset={todayPanchang.sunset}
          tz={todayPanchang.location?.tz ?? timezone}
        />
      )}

      {/* ── Birth moon note ── */}
      <div className={css.birthMoon}>
        {t('birthMoon', { name: hi ? termHi(birthMoonName) : birthMoonName })}
      </div>
    </div>
  )
}
