'use client'
import React, { useMemo, useState } from 'react'
import { cn } from '@/lib/ui/cn'
import { format, addYears, isWithinInterval } from 'date-fns'
import { useTranslations } from 'next-intl'
import type { ChartOutput, GrahaId, Rashi } from '@/types/astrology'
import { RASHI_NAMES, GRAHA_NAMES } from '@/types/astrology'
import { SegmentRing, VizCard } from '@/components/ui/viz'
import { useLang } from '@/i18n/useLang'
import { GRAHA_HI, RASHI_HI } from '@/i18n/jyotish'
import css from './HouseProgressionPanel.module.css'

interface HouseSignification {
  house: number
  sanskrit: string
  karakas: string
  themes: string
  detailedThemes: string[]
}

const HOUSE_NUMS = Array.from({ length: 12 }, (_, i) => i + 1)

const SIGN_SYMBOLS: Record<number, string> = {
  1: '♈', 2: '♉', 3: '♊', 4: '♋', 5: '♌', 6: '♍',
  7: '♎', 8: '♏', 9: '♐', 10: '♑', 11: '♒', 12: '♓',
}

const GRAHA_SYMBOLS: Record<string, string> = {
  Su: '', Mo: '', Ma: '♂', Me: '☿', Ju: '♃', Ve: '♀', Sa: '♄', Ra: '☊', Ke: '☋',
}

export function HouseProgressionPanel({ chart }: { chart: ChartOutput }) {
  const [activeCycle, setActiveCycle] = useState(0) // 0 to 8 (9 cycles total)
  const t = useTranslations('houseGuide.bcp')
  const { hi, tag } = useLang()
  const HOUSE_INFO: HouseSignification[] = HOUSE_NUMS.map((n) => ({
    house: n,
    sanskrit: t(`houses.${n}.sanskrit`),
    karakas: t(`houses.${n}.karakas`),
    themes: t(`houses.${n}.themes`),
    detailedThemes: t.raw(`houses.${n}.detailed`) as string[],
  }))
  // 'dd MMM yyyy' in English (as before); Intl day-month-year in Hindi
  const fmtDate = (d: Date) => {
    if (!hi) return format(d, 'dd MMM yyyy')
    return new Intl.DateTimeFormat(tag, { day: '2-digit', month: 'short', year: 'numeric' }).format(d)
  }
  
  const birthDate = useMemo(() => {
    try {
      // chart.meta.birthDate is YYYY-MM-DD
      const [y, m, d] = chart.meta.birthDate.split('-').map(Number)
      const [hh, mm] = chart.meta.birthTime.split(':').map(Number)
      return new Date(y, m - 1, d, hh, mm)
    } catch (e) {
      return new Date()
    }
  }, [chart.meta.birthDate, chart.meta.birthTime])

  const progressions = useMemo(() => {
    const list = []
    const now = new Date()
    for (let ageAtStart = 0; ageAtStart < 108; ageAtStart++) {
      const startDate = addYears(birthDate, ageAtStart)
      const endDate = addYears(birthDate, ageAtStart + 1)
      const houseNum = (ageAtStart % 12) + 1
      const isCurrent = isWithinInterval(now, { start: startDate, end: endDate })
      
      list.push({
        age: ageAtStart + 1, // Traditional 1st year, 2nd year...
        ageRange: `${ageAtStart} – ${ageAtStart + 1}`,
        startDate,
        endDate,
        houseNum,
        isCurrent
      })
    }
    return list
  }, [birthDate])

  const currentProgression = progressions.find(p => p.isCurrent)
  
  const cycles = Array.from({ length: 9 }, (_, i) => progressions.slice(i * 12, (i + 1) * 12))
  
  // Get active house data from chart
  const getHouseData = (hNum: number) => {
    // We need to find the sign and lord for house hNum
    // In whole sign, House 1 is ascRashi, House 2 is ascRashi + 1...
    const houseSystem = chart.meta.settings.houseSystem
    const lagnas = chart.lagnas
    const ascRashi = lagnas.ascRashi
    
    // Simple calculation assuming standard bhava house number mapping
    // Usually BCP refers to houses from Lagna
    const signIndex = (ascRashi + hNum - 2) % 12 + 1 // 1-indexed
    const signName = hi ? RASHI_HI[signIndex as Rashi] : RASHI_NAMES[signIndex as Rashi]
    
    // Find lord
    const SIGN_LORDS: Record<number, string> = {
      1: 'Ma', 2: 'Ve', 3: 'Me', 4: 'Mo', 5: 'Su', 6: 'Me',
      7: 'Ve', 8: 'Ma', 9: 'Ju', 10: 'Sa', 11: 'Sa', 12: 'Ju',
    }
    const lordId = SIGN_LORDS[signIndex]
    
    // Find planets in this house (naive check based on rashi if whole sign, or cusps otherwise)
    // For simplicity in progression table, we'll use Rashi-based house if it's whole sign
    const planetsInHouse = chart.grahas.filter(g => {
      if (houseSystem === 'whole_sign') {
        return g.rashi === signIndex
      } else {
        // Find cusp range for house hNum
        const cusp = lagnas.cusps ? lagnas.cusps[hNum - 1] : (lagnas.ascDegree + (hNum - 1) * 30) % 360
        const nextCusp = lagnas.cusps ? lagnas.cusps[hNum % 12] : (lagnas.ascDegree + hNum * 30) % 360
        const lon = g.lonSidereal
        if (nextCusp > cusp) return lon >= cusp && lon < nextCusp
        return lon >= cusp || lon < nextCusp
      }
    })
    
    return { signName, signIndex, lordId, planetsInHouse }
  }

  const currentHouseInfo = currentProgression ? HOUSE_INFO[currentProgression.houseNum - 1] : null
  const currentHouseDetails = currentProgression ? getHouseData(currentProgression.houseNum) : null

  return (
    <div className={cn('fade-up', css.root)}>

      {/* Current Activation Banner */}
      {currentProgression && (
        <div className={css.banner}>
          <div className={css.watermark}>
            {currentProgression.houseNum}
          </div>

          <div className={css.bannerMain}>
            <div className={cn('label-caps', css.kicker)}>{t('currentLabel')}</div>
            <h2 className={css.title}>
              {t('houseActive', { n: currentProgression.houseNum })} <span className={css.titleNote}>{t('active')}</span>
            </h2>
            <div className={css.ageLine}>
              {t('ageLine', { range: currentProgression.ageRange, sanskrit: currentHouseInfo?.sanskrit ?? '' })}
            </div>
            <div className={css.themesBox}>
              <p className={css.themes}>
                {currentHouseInfo?.themes}
              </p>
              <div className={css.chips}>
                {currentHouseInfo?.detailedThemes.map(t => (
                  <span key={t} className={css.chip}>
                    {t}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div className={css.period}>
            <div className={css.periodTitle}>{t('activePeriod')}</div>
            <div className={css.periodRows}>
              <div className={css.periodRow}>
                <span className={css.periodKey}>{t('from')}</span>
                <span className={css.periodValue}>{fmtDate(currentProgression.startDate)}</span>
              </div>
              <div className={css.periodRow}>
                <span className={css.periodKey}>{t('to')}</span>
                <span className={css.periodValue}>{fmtDate(currentProgression.endDate)}</span>
              </div>
              <div className={css.rule} />
              <div className={css.periodRow}>
                <span className={css.periodKey}>{t('rashi')}</span>
                <span className={cn(css.periodValue, css.periodGold)}>
                  {SIGN_SYMBOLS[currentHouseDetails?.signIndex || 1]} {currentHouseDetails?.signName}
                </span>
              </div>
              <div className={css.periodRow}>
                <span className={css.periodKey}>{t('lord')}</span>
                <span className={css.periodValue}>
                  {GRAHA_SYMBOLS[currentHouseDetails?.lordId || 'Su']} {(hi ? GRAHA_HI : GRAHA_NAMES)[currentHouseDetails?.lordId as GrahaId] || currentHouseDetails?.lordId}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {currentProgression && (
        <VizCard
          title={t('cycleTitle')}
          caption={t('cycleCaption', { cycle: Math.floor((currentProgression.age - 1) / 12) + 1 })}
        >
          <SegmentRing
            segments={HOUSE_INFO.map((h, i) => {
              const houseNum = i + 1
              const progress =
                houseNum < currentProgression.houseNum
                  ? 1
                  : houseNum === currentProgression.houseNum
                    ? (Date.now() - currentProgression.startDate.getTime()) /
                      (currentProgression.endDate.getTime() - currentProgression.startDate.getTime())
                    : 0
              return {
                label: `H${houseNum}`,
                value: progress,
                max: 1,
                color: houseNum === currentProgression.houseNum ? 'var(--gold)' : 'var(--accent)',
                active: houseNum === currentProgression.houseNum,
                title: t('segTitle', { n: houseNum, sanskrit: h.sanskrit }),
              }
            })}
            centerValue={`H${currentProgression.houseNum}`}
            centerLabel={t('centerAge', { range: currentProgression.ageRange })}
            size={220}
            ariaLabel={t('ringAria', { n: currentProgression.houseNum })}
          />
        </VizCard>
      )}

      {/* Cycle Selector & Table */}
      <div className={css.section}>
        <div className={css.tableHead}>
          <h3 className={cn('label-caps', css.heading)}>{t('tableTitle')}</h3>
          <div className={css.cycles}>
            {Array.from({ length: 9 }).map((_, i) => (
              <button
                key={i}
                onClick={() => setActiveCycle(i)}
                className={cn(css.cycle, activeCycle === i && css.cycleOn)}
              >
                {t('cycleBtn', { n: i + 1, from: i * 12 + 1, to: (i + 1) * 12 })}
              </button>
            ))}
          </div>
        </div>

        <div className={cn('card', css.tableCard)}>
          <table className={css.table}>
            <thead>
              <tr className={css.headRow}>
                <th className={css.th}>{t('colYear')}</th>
                <th className={css.th}>{t('colFrom')}</th>
                <th className={css.th}>{t('colTo')}</th>
                <th className={cn(css.th, css.center)}>{t('colHouse')}</th>
                <th className={css.th}>{t('colThemes')}</th>
                <th className={cn(css.th, css.center)}>{t('colOccupants')}</th>
              </tr>
            </thead>
            <tbody>
              {cycles[activeCycle].map((p, idx) => {
                const info = HOUSE_INFO[p.houseNum - 1]
                const houseData = getHouseData(p.houseNum)
                return (
                  <tr key={p.age} className={cn(css.row, p.isCurrent && css.rowCurrent, idx === 11 && css.rowLast)}>
                    <td className={cn(css.td, css.year)}>
                      {t('year', { n: p.age })}
                      {p.isCurrent && <span className={css.currentTag}>{t('current')}</span>}
                    </td>
                    <td className={cn(css.td, css.date)}>{fmtDate(p.startDate)}</td>
                    <td className={cn(css.td, css.date)}>{fmtDate(p.endDate)}</td>
                    <td className={cn(css.td, css.center)}>
                      <div className={css.houseNum}>
                        {p.houseNum}
                      </div>
                    </td>
                    <td className={css.td}>
                      <div className={css.sanskrit}>{info.sanskrit}</div>
                      <div className={css.rowThemes}>{info.themes.split(',').slice(0, 4).join(',')}...</div>
                    </td>
                    <td className={cn(css.td, css.center)}>
                      <div className={css.occupants}>
                        {houseData.planetsInHouse.map(pl => (
                          <span key={pl.id} className={css.glyph} title={hi ? GRAHA_HI[pl.id] : pl.name}>{GRAHA_SYMBOLS[pl.id] || pl.id}</span>
                        ))}
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* House Themes Grid (Reference) */}
      <div className={css.section}>
        <h3 className={cn('label-caps', css.heading)}>{t('refTitle')}</h3>
        <div className={css.grid}>
          {HOUSE_INFO.map(info => (
            <div key={info.house} className={cn('card', css.refCard)}>
              <div className={css.refHead}>
                <div className={css.refTitle}>{t('refHouse', { n: info.house })}</div>
                <div className={css.refSanskrit}>{info.sanskrit}</div>
              </div>
              <div className={css.refThemes}>{info.themes}</div>
              <div className={css.refKarakas}>
                {info.karakas}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
