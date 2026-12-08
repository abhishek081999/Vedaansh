'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/houses/HousePanel.tsx
//  Bhava Analysis — Sripati Madhya / Sandhi / Dasham Madhya / Mandi
// ─────────────────────────────────────────────────────────────
import React, { useEffect, useMemo, useState } from 'react'
import type { ChartOutput, Rashi, UpagrahaData } from '@/types/astrology'
import { RASHI_NAMES, RASHI_SHORT, GRAHA_NAMES } from '@/types/astrology'
import { getNakshatra } from '@/lib/engine/nakshatra'
import { useTranslations } from 'next-intl'
import { useLang } from '@/i18n/useLang'
import { GRAHA_HI, RASHI_HI, termHi } from '@/i18n/jyotish'
import { useAppLayout } from '@/components/providers/LayoutProvider'
import { calcSripatiBhava, planetInSripatiHouse } from '@/lib/engine/sripatiBhava'
import {
  getHouseTheme,
  getPlanetInHouse,
  getSignInHouse,
  LAGNA_LORD_IN_FIRST,
  wholeSignHouseFromLagna,
} from '@/lib/engine/houseInterpretations'
import { HouseProgressionPanel } from './HouseProgressionPanel'
import { HouseVisualsOverview, SandhiMeter } from './HouseVisuals'
import { HouseGuideTab } from './HouseGuideTab'
import { LagnaGuideTab } from './LagnaGuideTab'
import { RashiGuideTab } from './RashiGuideTab'
import { KarakaLensTab } from './KarakaLensTab'
import { DegreeBeltsTab } from './DegreeBeltsTab'
import { BspTab } from '@/features/nadi/BspTab'
import { UcchaNeechaTab } from '@/features/planets/UcchaNeechaTab'
import { cn } from '@/lib/ui/cn'
import s from './HousePanel.module.css'

const SIGN_LORDS: Record<number, string> = {
  1: 'Ma', 2: 'Ve', 3: 'Me', 4: 'Mo', 5: 'Su', 6: 'Me',
  7: 'Ve', 8: 'Ma', 9: 'Ju', 10: 'Sa', 11: 'Sa', 12: 'Ju',
}

const SIGN_SYMBOLS: Record<number, string> = {
  1: '♈', 2: '♉', 3: '♊', 4: '♋', 5: '♌', 6: '♍',
  7: '♎', 8: '♏', 9: '♐', 10: '♑', 11: '♒', 12: '♓',
}

const GRAHA_SYMBOLS: Record<string, string> = {
  Su: '', Mo: '', Ma: '♂', Me: '☿', Ju: '♃', Ve: '♀', Sa: '♄', Ra: '☊', Ke: '☋',
}

const HOUSE_LABELS: Record<number, string> = {
  1: 'Lagna Madhya',
  4: 'Chaturtha Madhya',
  7: 'Saptama Madhya',
  10: 'Dasham Madhya',
}

/** Hindi short kendra labels for the cusp table (local; not in the glossary). */
const HOUSE_LABEL_SHORT_HI: Record<number, string> = { 1: 'लग्न', 4: 'चतुर्थ', 7: 'सप्तम', 10: 'दशम' }
const UPAGRAHA_HI: Record<string, string> = { Maandi: 'मांदी', Mandi: 'मांदी', Gulika: 'गुलिक' }

function LonFmt({ val }: { val: number }) {
  const { hi } = useLang()
  const normalized = ((val % 360) + 360) % 360
  const r = (Math.floor(normalized / 30) + 1) as Rashi
  const deg = Math.floor(normalized % 30)
  const mTotal = (normalized % 1) * 60
  const min = Math.floor(mTotal)
  const sec = Math.floor((mTotal % 1) * 60)
  return (
    <span className={s.mono}>
      {hi ? RASHI_HI[r] : RASHI_SHORT[r]} {deg}° {min}′ {sec}″
    </span>
  )
}

function SummaryChip({
  label,
  value,
  hint,
}: {
  label: string
  value: React.ReactNode
  hint?: string
}) {
  return (
    <div className={s.chip}>
      <span className={s.chipLabel}>
        {label}
      </span>
      <div className={s.chipRule} />
      <span className={s.chipValue}>
        {value}
        {hint ? (
          <span className={s.chipHint}>({hint})</span>
        ) : null}
      </span>
    </div>
  )
}

export function HousePanel({ chart }: { chart: ChartOutput }) {
  const t = useTranslations('chart.housePanel')
  const { hi, lang } = useLang()
  const { workspaceFocus, clearWorkspaceFocus } = useAppLayout()
  const gname = (id: string) => (hi ? GRAHA_HI[id as keyof typeof GRAHA_HI] : GRAHA_NAMES[id as keyof typeof GRAHA_NAMES]) || id
  const rname = (r: Rashi) => (hi ? RASHI_HI[r] : RASHI_NAMES[r])
  const [activeTab, setActiveTab] = useState<'analysis' | 'progression' | 'bsp' | 'guide' | 'karaka' | 'uccha' | 'belts' | 'lagna' | 'rashi'>('analysis')
  const [selectedHouse, setSelectedHouse] = useState<number | null>(null)
  const selectHouse = (n: number) => {
    setSelectedHouse(n)
    document.getElementById(`bhava-card-${n}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }

  useEffect(() => {
    if (workspaceFocus?.type !== 'house') return
    const n = workspaceFocus.house
    if (n < 1 || n > 12) {
      clearWorkspaceFocus()
      return
    }
    setActiveTab('analysis')
    // Wait a frame so cards are mounted before scrolling.
    const id = window.requestAnimationFrame(() => {
      selectHouse(n)
      clearWorkspaceFocus()
    })
    return () => window.cancelAnimationFrame(id)
  }, [workspaceFocus, clearWorkspaceFocus])
  const { lagnas, grahas, meta, upagrahas } = chart
  const houseSystem = meta.settings.houseSystem
  const ascRashi = lagnas.ascRashi
  const lagnaLordId = SIGN_LORDS[ascRashi]
  const lagnaLordInFirst = grahas.some((g) => {
    if (g.id !== lagnaLordId) return false
    // Whole-sign lagna lord in H1: planet rashi matches ascendant rashi
    return wholeSignHouseFromLagna(ascRashi, g.rashi) === 1
  })

  const sripati = useMemo(() => {
    if (chart.sripati?.madhyas?.length === 12 && chart.sripati.sandhis?.length === 12) {
      return chart.sripati
    }
    const mc = lagnas.mcDegree ?? (lagnas.ascDegree + 270) % 360
    return calcSripatiBhava(lagnas.ascDegree, mc)
  }, [chart.sripati, lagnas.ascDegree, lagnas.mcDegree])

  const mandi: UpagrahaData | undefined = upagrahas?.Maandi ?? upagrahas?.Mandi
  const gulika: UpagrahaData | undefined = upagrahas?.Gulika

  const mandiHouse = mandi ? planetInSripatiHouse(mandi.lonSidereal, sripati.sandhis) : null
  const gulikaHouse = gulika ? planetInSripatiHouse(gulika.lonSidereal, sripati.sandhis) : null

  const houseData = useMemo(() => {
    return Array.from({ length: 12 }, (_, i) => {
      const houseNum = i + 1
      const madhya = sripati.madhyas[i]
      const sandhiStart = sripati.sandhis[(i + 11) % 12]
      const sandhiEnd = sripati.sandhis[i]
      const rashi = (Math.floor((((madhya % 360) + 360) % 360) / 30) + 1) as Rashi
      const degree = (((madhya % 360) + 360) % 360) % 30
      const nak = getNakshatra(madhya)
      const lordId = SIGN_LORDS[rashi]

      const planetsInHouse = grahas.filter(
        (g) => planetInSripatiHouse(g.lonSidereal, sripati.sandhis) === houseNum,
      )

      const upagrahasInHouse: { id: string; lon: number }[] = []
      if (mandi && mandiHouse === houseNum) {
        upagrahasInHouse.push({ id: 'Maandi', lon: mandi.lonSidereal })
      }
      if (gulika && gulikaHouse === houseNum) {
        upagrahasInHouse.push({ id: 'Gulika', lon: gulika.lonSidereal })
      }

      return {
        houseNum,
        madhya,
        sandhiStart,
        sandhiEnd,
        rashi,
        degree,
        nak,
        lordId,
        planetsInHouse,
        upagrahasInHouse,
        specialLabel: HOUSE_LABELS[houseNum],
      }
    })
  }, [sripati, grahas, mandi, gulika, mandiHouse, gulikaHouse])

  const tabs = [
    { id: 'analysis' as const, label: t('tabAnalysis') },
    { id: 'progression' as const, label: t('tabProgression') },
    { id: 'bsp' as const, label: t('tabBsp') },
    { id: 'guide' as const, label: t('tabGuide') },
    { id: 'karaka' as const, label: t('tabKaraka') },
    { id: 'uccha' as const, label: t('tabUccha') },
    { id: 'belts' as const, label: t('tabBelts') },
    { id: 'lagna' as const, label: t('tabLagna') },
    { id: 'rashi' as const, label: t('tabRashi') },
  ]

  return (
    <div className={cn('fade-up', s.root)}>
      <div className={s.header}>
        <div>
          <div className={cn('label-caps', s.eyebrow)}>
            {t('eyebrow')}
          </div>
          <h2 className={s.title}>
            {t('title')}
          </h2>
          <p className={s.intro}>
            {t('intro')}
          </p>
        </div>

        <div className={s.chips}>
          <SummaryChip label={t('lagnaMadhya')} value={<LonFmt val={sripati.lagnaMadhya} />} />
          <SummaryChip label={t('dashamMadhya')} value={<LonFmt val={sripati.dashamMadhya} />} />
          {mandi ? (
            <SummaryChip
              label={t('mandi')}
              value={<LonFmt val={mandi.lonSidereal} />}
              hint={mandiHouse ? t('house', { n: mandiHouse }) : undefined}
            />
          ) : null}
          <SummaryChip
            label={t('system')}
            value={hi && houseSystem === 'whole_sign' ? t('wholeSign') : houseSystem.split('_').map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ')}
          />
        </div>
      </div>

      {/* Anchor row: 1 / 4 / 7 / 10 madhyas */}
      <div className={s.anchors}>
        {[
          { label: t('a1'), lon: sripati.lagnaMadhya },
          { label: t('a4'), lon: sripati.chaturthaMadhya },
          { label: t('a7'), lon: sripati.saptamaMadhya },
          { label: t('a10'), lon: sripati.dashamMadhya },
        ].map((a) => (
          <div key={a.label} className={s.anchor}>
            <div className={s.anchorLabel}>
              {a.label}
            </div>
            <div className={s.anchorLon}>
              <LonFmt val={a.lon} />
            </div>
            <div className={s.anchorDeg}>
              {a.lon.toFixed(3)}°
            </div>
          </div>
        ))}
      </div>

      {/* Internal Tabs */}
      <div className={s.tabs}>
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={cn(s.tab, activeTab === tab.id && s.tabOn)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'analysis' ? (
        <>
          <HouseVisualsOverview
            houses={houseData}
            grahas={grahas}
            ascDegree={lagnas.ascDegree}
            ascRashi={ascRashi}
            bhavaBala={chart.bhavaBala}
            selected={selectedHouse}
            onSelect={selectHouse}
          />

          {lagnaLordInFirst ? (
            <div className={cn('card', s.lordCard)}>
              <div className={s.lordTitle}>
                {t('lagnaLordFirst', { lord: gname(lagnaLordId) })}
              </div>
              <p className={s.lordText}>
                {hi ? t('lagnaLordFirstText') : LAGNA_LORD_IN_FIRST}
              </p>
            </div>
          ) : null}

          <div className={s.houses}>
            {houseData.map((h) => {
              const theme = getHouseTheme(h.houseNum, lang)
              const signNote = getSignInHouse(h.houseNum, h.rashi, lang)
              // Whole-sign house for planet summaries (matches lagna-based reading)
              const wsRashi = (((ascRashi - 1 + h.houseNum - 1) % 12) + 1) as Rashi
              const wsSignNote = getSignInHouse(h.houseNum, wsRashi, lang)
              return (
              <div
                key={h.houseNum}
                id={`bhava-card-${h.houseNum}`}
                className={cn('card', s.house, selectedHouse === h.houseNum && s.houseOn)}
                onClick={() => setSelectedHouse(h.houseNum)}
              >
                <div className={s.watermark}>
                  {h.houseNum}
                </div>

                <div className={s.houseHead}>
                  <div className={s.houseId}>
                    <div className={s.houseNum}>
                      {h.houseNum}
                    </div>
                    <div>
                      <div className={s.houseKicker}>
                        {theme?.sanskrit ?? h.specialLabel ?? t('bhavaMadhya')}
                      </div>
                      <div className={s.houseSign}>
                        {rname(h.rashi)}{' '}
                        <span className={s.houseSignSub}>{t('madhya')}</span>
                      </div>
                      {theme ? (
                        <div className={s.houseThemes}>
                          {theme.shortThemes}
                        </div>
                      ) : null}
                    </div>
                  </div>
                  <div className={s.right}>
                    <div className={s.signGlyph}>{SIGN_SYMBOLS[h.rashi]}</div>
                    <div className={s.signDeg}>
                      {h.degree.toFixed(2)}°
                    </div>
                  </div>
                </div>

                <SandhiMeter house={h} />

                {(wsSignNote || signNote) ? (
                  <div className={s.signNote}>
                    <div className={s.noteKicker}>
                      {t('signInHouse', { sign: rname(wsRashi as Rashi), n: h.houseNum })}
                    </div>
                    <div className={s.noteText}>
                      {wsSignNote || signNote}
                    </div>
                  </div>
                ) : null}

                <div className={s.facts}>
                  <div className={s.fact}>
                    <div className={s.factLabel}>
                      {t('sandhiStart')}
                    </div>
                    <div className={s.factLon}>
                      <LonFmt val={h.sandhiStart} />
                    </div>
                  </div>
                  <div className={s.fact}>
                    <div className={s.factLabel}>
                      {t('sandhiEnd')}
                    </div>
                    <div className={s.factLon}>
                      <LonFmt val={h.sandhiEnd} />
                    </div>
                  </div>
                  <div className={s.fact}>
                    <div className={s.factLabel}>
                      {t('nakshatra')}
                    </div>
                    <div className={s.factVal}>{hi ? termHi(h.nak.name) : h.nak.name}</div>
                    <div className={s.pada}>{t('pada', { n: h.nak.pada })}</div>
                  </div>
                  <div className={s.fact}>
                    <div className={s.factLabel}>
                      {t('houseLord')}
                    </div>
                    <div className={s.lord}>
                      <span className={s.glyph}>{GRAHA_SYMBOLS[h.lordId] || h.lordId}</span>
                      <span className={s.factVal}>
                        {gname(h.lordId)}
                      </span>
                    </div>
                  </div>
                </div>

                <div>
                  <div className={cn(s.factLabel, s.factLabelWide)}>
                    {t('occupants', { n: h.planetsInHouse.length + h.upagrahasInHouse.length })}
                  </div>
                  <div className={s.occupants}>
                    {h.planetsInHouse.length === 0 && h.upagrahasInHouse.length === 0 ? (
                      <div className={s.empty}>
                        {t('noPlanets')}
                      </div>
                    ) : (
                      <>
                        {h.planetsInHouse.map((p) => (
                          <div key={p.id} className={s.occupant}>
                            <span className={s.glyph}>{GRAHA_SYMBOLS[p.id] || p.id}</span>
                            <span className={s.bold}>{hi ? GRAHA_HI[p.id] : p.id}</span>
                            <div className={s.occRule} />
                            <span className={cn(s.occDeg, s.dim)}>
                              {p.degree.toFixed(1)}°
                            </span>
                          </div>
                        ))}
                        {h.upagrahasInHouse.map((u) => (
                          <div key={u.id} className={cn(s.occupant, s.occupantUpa)}>
                            <span className={s.bold}>{hi ? UPAGRAHA_HI[u.id] ?? u.id : u.id}</span>
                            <div className={s.occRule} />
                            <span className={s.occDeg}>
                              <LonFmt val={u.lon} />
                            </span>
                          </div>
                        ))}
                      </>
                    )}
                  </div>

                  {h.planetsInHouse.length > 0 ? (
                    <div className={s.interps}>
                      {h.planetsInHouse.map((p) => {
                        const wsHouse = wholeSignHouseFromLagna(ascRashi, p.rashi)
                        const note = getPlanetInHouse(p.id, wsHouse, 'summary', lang)
                        if (!note) return null
                        return (
                          <div key={`${p.id}-interp`} className={s.interp}>
                            <div className={cn(s.noteKicker, s.noteKickerTight)}>
                              {t('planetInHouse', { planet: gname(p.id), n: wsHouse })}
                            </div>
                            <div className={cn(s.noteText, s.noteTextSmall)}>
                              {note}
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  ) : null}
                </div>
              </div>
              )
            })}
          </div>

          <div className={s.tableBlock}>
            <h3 className={cn('label-caps', s.tableTitle)}>
              {t('tableTitle')}
            </h3>
            <div className={cn('card', s.tableCard)}>
              <table className={s.table}>
                <thead>
                  <tr className={s.headRow}>
                    <th className={s.th}>H#</th>
                    <th className={s.th}>{t('sandhiStart')}</th>
                    <th className={s.th}>{t('bhavaMadhya')}</th>
                    <th className={s.th}>{t('sandhiEnd')}</th>
                    <th className={s.th}>{t('nakshatra')}</th>
                    <th className={s.th}>{t('rashiLord')}</th>
                    <th className={s.th}>{t('occupantsCol')}</th>
                  </tr>
                </thead>
                <tbody>
                  {houseData.map((h, i) => (
                    <tr key={h.houseNum} className={cn(s.row, i === 11 && s.rowLast)}>
                      <td className={cn(s.td, s.tdHouse)}>
                        {h.houseNum}
                        {h.specialLabel ? (
                          <div className={s.tdKendra}>
                            {hi ? HOUSE_LABEL_SHORT_HI[h.houseNum] : h.specialLabel.replace(' Madhya', '')}
                          </div>
                        ) : null}
                      </td>
                      <td className={s.td}>
                        <LonFmt val={h.sandhiStart} />
                      </td>
                      <td className={s.td}>
                        <div className={s.madhya}>
                          <LonFmt val={h.madhya} />
                        </div>
                        <div className={s.madhyaDeg}>
                          {h.madhya.toFixed(3)}°
                        </div>
                      </td>
                      <td className={s.td}>
                        <LonFmt val={h.sandhiEnd} />
                      </td>
                      <td className={s.td}>
                        <div className={s.nakName}>{hi ? termHi(h.nak.name) : h.nak.name}</div>
                        <div className={s.nakPada}>{t('pada', { n: h.nak.pada })}</div>
                      </td>
                      <td className={s.td}>
                        <div className={s.signLord}>
                          <span className={s.gold}>{SIGN_SYMBOLS[h.rashi]}</span>
                          <span>
                            {rname(h.rashi)} ({hi ? gname(h.lordId) : h.lordId})
                          </span>
                        </div>
                      </td>
                      <td className={s.td}>
                        <div className={s.pills}>
                          {h.planetsInHouse.map((p) => (
                            <span key={p.id} className={s.pill}>
                              {hi ? GRAHA_HI[p.id] : p.id}
                            </span>
                          ))}
                          {h.upagrahasInHouse.map((u) => (
                            <span key={u.id} className={cn(s.pill, s.pillUpa)}>
                              {hi ? UPAGRAHA_HI[u.id] ?? u.id : u.id}
                            </span>
                          ))}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      ) : activeTab === 'progression' ? (
        <HouseProgressionPanel chart={chart} />
      ) : activeTab === 'bsp' ? (
        <BspTab chart={chart} initialView="houses" />
      ) : activeTab === 'guide' ? (
        <HouseGuideTab chart={chart} />
      ) : activeTab === 'karaka' ? (
        <KarakaLensTab chart={chart} />
      ) : activeTab === 'uccha' ? (
        <UcchaNeechaTab chart={chart} mode="houses" />
      ) : activeTab === 'belts' ? (
        <DegreeBeltsTab chart={chart} />
      ) : activeTab === 'lagna' ? (
        <LagnaGuideTab chart={chart} />
      ) : (
        <RashiGuideTab chart={chart} />
      )}
    </div>
  )
}
