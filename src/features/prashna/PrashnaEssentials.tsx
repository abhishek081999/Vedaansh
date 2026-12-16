'use client'
/**
 * Prashna Essentials — reference tables used while reading a horary chart:
 * rashi (sign), planet and house essentials.
 * With a cast chart it marks the Lagna sign and adds readings for that moment.
 */

import { useMemo, useState } from 'react'
import { useTranslations } from 'next-intl'
import dynamic from 'next/dynamic'
import { PanelLoader } from '@/components/ui/primitives/PanelLoader'
import { GRAHA_NAMES, RASHI_NAMES, type ChartOutput, type GrahaId, type Rashi } from '@/types/astrology'
import { useLang } from '@/i18n/useLang'
import { GRAHA_HI, RASHI_HI } from '@/i18n/jyotish'
import { PrashnaGlanceCard } from '@/features/prashna/PrashnaGlanceCard'
import { PrashnaEssentialsMap, type EssentialsView } from '@/features/prashna/PrashnaEssentialsMap'
import {
  CONSTITUTION_COMBOS,
  CONSTITUTION_KINDS,
  CONSTITUTION_PLANETS,
  LOOK_KINDS,
  NAVAMSHA_SCHEMES,
  classificationsOf,
  combinedIndication,
  constitutionText,
  directionLabel,
  getRashiClassifications,
  getRashiProfile,
  lookText,
  lordNotes,
  readPrashnaRashi,
  signOf,
  sunLooks,
  type SignRef,
} from '@/lib/engine/prashnaRashiEssentials'
import { cn } from '@/lib/ui/cn'
import css from './PrashnaEssentials.module.css'

// Each section loads its own rule tables only when it is opened.
const panelLoading = () => <PanelLoader />
const PrashnaHouseEssentials = dynamic(() => import('@/features/prashna/PrashnaHouseEssentials').then(m => m.PrashnaHouseEssentials), { ssr: false, loading: panelLoading })
const PrashnaPlanetEssentials = dynamic(() => import('@/features/prashna/PrashnaPlanetEssentials').then(m => m.PrashnaPlanetEssentials), { ssr: false, loading: panelLoading })
const PrashnaArudhaEssentials = dynamic(() => import('@/features/prashna/PrashnaArudhaEssentials').then(m => m.PrashnaArudhaEssentials), { ssr: false, loading: panelLoading })
const PrashnaMethodEssentials = dynamic(() => import('@/features/prashna/PrashnaMethodEssentials').then(m => m.PrashnaMethodEssentials), { ssr: false, loading: panelLoading })
const PrashnaPrinciplesEssentials = dynamic(() => import('@/features/prashna/PrashnaPrinciplesEssentials').then(m => m.PrashnaPrinciplesEssentials), { ssr: false, loading: panelLoading })
const PrashnaTajikaEssentials = dynamic(() => import('@/features/prashna/PrashnaTajikaEssentials').then(m => m.PrashnaTajikaEssentials), { ssr: false, loading: panelLoading })
const PrashnaMookEssentials = dynamic(() => import('@/features/prashna/PrashnaMookEssentials').then(m => m.PrashnaMookEssentials), { ssr: false, loading: panelLoading })
const PrashnaSatpanchasikaEssentials = dynamic(() => import('@/features/prashna/PrashnaSatpanchasikaEssentials').then(m => m.PrashnaSatpanchasikaEssentials), { ssr: false, loading: panelLoading })
const PrashnaTheftEssentials = dynamic(() => import('@/features/prashna/PrashnaTheftEssentials').then(m => m.PrashnaTheftEssentials), { ssr: false, loading: panelLoading })
const PrashnaSicknessEssentials = dynamic(() => import('@/features/prashna/PrashnaSicknessEssentials').then(m => m.PrashnaSicknessEssentials), { ssr: false, loading: panelLoading })
const PrashnaTravellerEssentials = dynamic(() => import('@/features/prashna/PrashnaTravellerEssentials').then(m => m.PrashnaTravellerEssentials), { ssr: false, loading: panelLoading })
const PrashnaMarriageEssentials = dynamic(() => import('@/features/prashna/PrashnaMarriageEssentials').then(m => m.PrashnaMarriageEssentials), { ssr: false, loading: panelLoading })
const PrashnaChildrenEssentials = dynamic(() => import('@/features/prashna/PrashnaChildrenEssentials').then(m => m.PrashnaChildrenEssentials), { ssr: false, loading: panelLoading })
const PrashnaTimingEssentials = dynamic(() => import('@/features/prashna/PrashnaTimingEssentials').then(m => m.PrashnaTimingEssentials), { ssr: false, loading: panelLoading })
const PrashnaDreshkanaEssentials = dynamic(() => import('@/features/prashna/PrashnaDreshkanaEssentials').then(m => m.PrashnaDreshkanaEssentials), { ssr: false, loading: panelLoading })
const PrashnaChakraEssentials = dynamic(() => import('@/features/prashna/PrashnaChakraEssentials').then(m => m.PrashnaChakraEssentials), { ssr: false, loading: panelLoading })
const PrashnaProfessionEssentials = dynamic(() => import('@/features/prashna/PrashnaProfessionEssentials').then(m => m.PrashnaProfessionEssentials), { ssr: false, loading: panelLoading })
const PrashnaDisputeEssentials = dynamic(() => import('@/features/prashna/PrashnaDisputeEssentials').then(m => m.PrashnaDisputeEssentials), { ssr: false, loading: panelLoading })
const PrashnaKarmaEssentials = dynamic(() => import('@/features/prashna/PrashnaKarmaEssentials').then(m => m.PrashnaKarmaEssentials), { ssr: false, loading: panelLoading })
const PrashnaMiscEssentials = dynamic(() => import('@/features/prashna/PrashnaMiscEssentials').then(m => m.PrashnaMiscEssentials), { ssr: false, loading: panelLoading })

type Tab = 'rashi' | 'planets' | 'houses' | 'arudha' | 'principles' | 'tajika' | 'mook' | 'theft' | 'sickness' | 'traveller' | 'marriage' | 'children' | 'profession' | 'dispute' | 'karma' | 'misc' | 'timing' | 'dreshkana' | 'chakra' | 'satpanchasika' | 'method'
type View = 'details' | EssentialsView
const SIGNS: Rashi[] = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]


export function PrashnaEssentials({ chart, at }: { chart?: ChartOutput | null; at?: Date | null }) {
  const t = useTranslations('prashna.m1.essentials')
  const { lang } = useLang()
  const hi = lang === 'hi'
  const [tab, setTab] = useState<Tab>('rashi')
  const [view, setView] = useState<View>('details')
  const ascRashi = chart?.lagnas.ascRashi as Rashi | undefined
  const [picked, setPicked] = useState<Rashi | null>(null)
  const selected: Rashi = picked ?? ascRashi ?? 1

  const signName = (r: Rashi) => (hi ? RASHI_HI[r] : RASHI_NAMES[r])
  const grahaName = (g: GrahaId) => (hi ? GRAHA_HI[g] ?? g : GRAHA_NAMES[g] ?? g)

  const classifications = useMemo(() => getRashiClassifications(lang), [lang])
  const profile = getRashiProfile(selected, lang)
  const memberships = useMemo(() => classificationsOf(selected, lang), [selected, lang])
  const ctext = constitutionText(lang)

  const reading = useMemo(() => {
    if (!chart || !at || ascRashi == null) return null
    const sun = chart.grahas.find(g => g.id === 'Su')
    if (!sun) return null
    const rise = new Date(chart.panchang.sunrise).getTime()
    const set = new Date(chart.panchang.sunset).getTime()
    const ms = at.getTime()
    const isDay = Number.isFinite(rise) && Number.isFinite(set) && ms >= rise && ms < set
    return readPrashnaRashi({
      ascRashi,
      ascDegree: chart.lagnas.ascDegree,
      sunRashi: sun.rashi,
      isDay,
      lagnaGrahas: chart.grahas.filter(g => g.rashi === ascRashi && g.id in GRAHA_NAMES && !['Ur', 'Ne', 'Pl'].includes(g.id)).map(g => g.id),
    })
  }, [chart, at, ascRashi])

  const chip = (r: Rashi, half?: 1 | 2, key: string | number = r) => {
    const on = r === selected
    const lagna = r === ascRashi
    return (
      <button key={key} type="button" onClick={() => setPicked(r)} aria-pressed={on}
        title={lagna ? t('lagnaBadge') : undefined}
        className={cn(css.chip, on && css.chipOn, lagna && css.chipLagna)}>
        {signName(r)}{half ? ` (${t(half === 1 ? 'firstHalf' : 'secondHalf')})` : ''}
      </button>
    )
  }
  const chips = (refs: SignRef[]) => (
    <div className={css.chips}>
      {refs.map(ref => chip(signOf(ref), typeof ref === 'number' ? undefined : ref.half, `${signOf(ref)}-${typeof ref === 'number' ? 0 : ref.half}`))}
    </div>
  )

  return (
    <section className={cn('card', css.root)}>
      <div className={css.head}>
        <h2 className={css.title}>{t('title')}</h2>
        <div role="tablist" aria-label={t('tabsAria')} className={css.tabs}>
          {(['rashi', 'planets', 'houses', 'arudha', 'principles', 'tajika', 'mook', 'theft', 'sickness', 'traveller', 'marriage', 'children', 'profession', 'dispute', 'karma', 'misc', 'timing', 'dreshkana', 'chakra', 'satpanchasika', 'method'] as const).map(v => (
            <button key={v} type="button" role="tab" aria-selected={tab === v} onClick={() => setTab(v)}
              className={cn(css.tab, tab === v && css.tabOn)}>
              {t(`tab.${v}`)}
            </button>
          ))}
        </div>
      </div>

      {tab !== 'method' && tab !== 'principles' && tab !== 'tajika' && tab !== 'mook' && tab !== 'theft' && tab !== 'sickness' && tab !== 'traveller' && tab !== 'marriage' && tab !== 'children' && tab !== 'profession' && tab !== 'dispute' && tab !== 'karma' && tab !== 'misc' && tab !== 'timing' && tab !== 'dreshkana' && tab !== 'chakra' && tab !== 'satpanchasika' && <div role="radiogroup" aria-label={t('map.viewAria')} className={css.views}>
        {(['details', 'cheatsheet', 'mindmap'] as const).map(v => (
          <button key={v} type="button" role="radio" aria-checked={view === v} onClick={() => setView(v)}
            className={cn(css.view, view === v && css.viewOn)}>
            {t(`map.view.${v}`)}
          </button>
        ))}
      </div>}

      {chart && at && view === 'details' && <PrashnaGlanceCard chart={chart} at={at} />}

      {tab === 'arudha' && <PrashnaArudhaEssentials chart={chart} view={view} onView={setView} />}

      {tab === 'principles' && <PrashnaPrinciplesEssentials chart={chart} />}

      {tab === 'tajika' && <PrashnaTajikaEssentials />}

      {tab === 'mook' && <PrashnaMookEssentials chart={chart} />}

      {tab === 'theft' && <PrashnaTheftEssentials chart={chart} at={at} />}

      {tab === 'sickness' && <PrashnaSicknessEssentials chart={chart} at={at} />}
      {tab === 'traveller' && <PrashnaTravellerEssentials chart={chart} at={at} />}
      {tab === 'marriage' && <PrashnaMarriageEssentials chart={chart} at={at} />}
      {tab === 'children' && <PrashnaChildrenEssentials chart={chart} at={at} />}
      {tab === 'timing' && <PrashnaTimingEssentials chart={chart} at={at} />}
      {tab === 'dreshkana' && <PrashnaDreshkanaEssentials chart={chart} at={at} />}
      {tab === 'chakra' && <PrashnaChakraEssentials chart={chart} at={at} />}
      {tab === 'profession' && <PrashnaProfessionEssentials chart={chart} at={at} />}
      {tab === 'dispute' && <PrashnaDisputeEssentials chart={chart} at={at} />}
      {tab === 'karma' && <PrashnaKarmaEssentials chart={chart} at={at} />}
      {tab === 'misc' && <PrashnaMiscEssentials chart={chart} at={at} />}

      {tab === 'satpanchasika' && <PrashnaSatpanchasikaEssentials chart={chart} />}

      {tab === 'method' && <PrashnaMethodEssentials />}

      {view !== 'details' && tab !== 'arudha' && tab !== 'method' && tab !== 'principles' && tab !== 'tajika' && tab !== 'mook' && tab !== 'theft' && tab !== 'sickness' && tab !== 'traveller' && tab !== 'marriage' && tab !== 'children' && tab !== 'profession' && tab !== 'dispute' && tab !== 'karma' && tab !== 'misc' && tab !== 'timing' && tab !== 'dreshkana' && tab !== 'chakra' && tab !== 'satpanchasika' && <PrashnaEssentialsMap subject={tab} view={view} onView={setView} chart={chart} />}

      {view === 'details' && tab === 'planets' && <PrashnaPlanetEssentials chart={chart} at={at} />}

      {view === 'details' && tab === 'houses' && <PrashnaHouseEssentials chart={chart} />}

      {view === 'details' && tab === 'rashi' && (
        <>
          {/* ── Readings for the cast moment ─────────────────── */}
          {reading ? (
            <div className={cn(css.box, css.boxGold)}>
              <h3 className={cn(css.h4, css.h4Large)}>{t('atPrashna', { sign: signName(reading.ascRashi), deg: Math.floor(reading.degreeInSign) })}</h3>
              <ul className={css.readings}>
                <li>{t(reading.isDay ? 'askedDay' : 'askedNight')} {t(reading.lagnaTimeStrong ? 'lagnaStrong' : 'lagnaWeak', { sign: signName(reading.ascRashi) })}</li>
                {reading.dualTilt && <li>{t(reading.dualTilt === 'fixed' ? 'dualFixed' : 'dualMovable', { deg: Math.floor(reading.degreeInSign) })}</li>}
                <li>{t('lagnaLook', { sun: signName(reading.sunRashi), look: lookText(reading.lagnaLook, lang).label })}</li>
                <li>
                  {t('lagnaConstitution', { n: reading.navamsha, parity: t(reading.ascRashi % 2 ? 'odd' : 'even') })}{' '}
                  <strong>{ctext.kinds[reading.constitution.general]}</strong> ({ctext.schemes[0].title}) · <strong>{ctext.kinds[reading.constitution.krishnacharya]}</strong> ({ctext.schemes[1].title})
                </li>
                {reading.lagnaPlanets.length > 0 && (
                  <li>
                    {t('lagnaPlanets')}{' '}
                    {reading.lagnaPlanets.map((p, i) => (
                      <span key={p.id}>
                        {i > 0 && '; '}
                        <strong>{grahaName(p.id)}</strong>
                        {p.kind ? ` — ${ctext.kinds[p.kind]}: ${combinedIndication(p.kind, reading.constitution.general, lang)}` : ''}
                      </span>
                    ))}
                  </li>
                )}
              </ul>
            </div>
          ) : (
            <p className={css.muted}>{t('castHint')}</p>
          )}

          {/* ── Sign picker + profile ────────────────────────── */}
          <div className={css.chips} role="group" aria-label={t('pickAria')}>
            {SIGNS.map(r => chip(r))}
          </div>

          <div className={css.profiles}>
            <div className={css.box}>
              <div className={css.signHead}>
                <h3 className={css.signTitle}>
                  {selected}. {signName(selected)}{!hi && ` (${profile.sanskrit})`}
                </h3>
                {selected === ascRashi && <span className={css.lagnaBadge}>{t('lagnaBadge')}</span>}
              </div>
              <dl className={css.facts}>
                <dt className={css.dt}>{t('lord')}</dt><dd className={css.ddBold}>{grahaName(profile.lord)}</dd>
                <dt className={css.dt}>{t('symbol')}</dt><dd className={css.dd}>{profile.symbol}</dd>
                <dt className={css.dt}>{t('colour')}</dt><dd className={css.dd}>{profile.colour}</dd>
                <dt className={css.dt}>{t('arudhaDir')}</dt><dd className={css.dd}>{directionLabel(profile.arudhaDirection, lang)}</dd>
                <dt className={css.dt}>{t('body')}</dt><dd className={css.dd}>{profile.body.join(', ')}</dd>
              </dl>
              <div>
                <div className={css.placesLabel}>{t('places')}</div>
                <ul className={css.places}>
                  {profile.places.map(p => <li key={p}>{p}</li>)}
                </ul>
              </div>
            </div>

            <div className={css.box}>
              <h4 className={css.h4}>{t('traits', { sign: signName(selected) })}</h4>
              <dl className={css.traits}>
                {memberships.map(m => (
                  <div key={m.group.id} className={css.contents}>
                    <dt className={css.dt}>{m.classification.title}</dt>
                    <dd className={css.ddBold}>
                      {m.group.label}{m.half ? ` (${t(m.half === 1 ? 'firstHalf' : 'secondHalf')})` : ''}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>

          {/* ── Sign-by-sign table ───────────────────────────── */}
          <div className={css.box}>
            <h4 className={css.h4}>{t('signGlance')}</h4>
            <div className={css.scroll}>
              <table className={css.table}>
                <thead>
                  <tr className={css.headRow}>
                    {[t('sign'), t('lord'), t('colour'), t('arudhaDir')].map(h => <th key={h} className={css.th}>{h}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {SIGNS.map(r => {
                    const p = getRashiProfile(r, lang)
                    return (
                      <tr key={r} onClick={() => setPicked(r)} className={cn(css.row, css.rowPick, r === selected && css.rowOn)}>
                        <td className={cn(css.td, css.bold, r === ascRashi && css.rose)}>{r}. {signName(r)}</td>
                        <td className={css.td}>{grahaName(p.lord)}</td>
                        <td className={css.td}>{p.colour}</td>
                        <td className={css.td}>{directionLabel(p.arudhaDirection, lang)}</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
            {lordNotes(lang).map(n => <p key={n} className={css.muted}>{n}</p>)}
          </div>

          {/* ── Classifications ──────────────────────────────── */}
          <h3 className={cn('label-caps', css.classTitle)}>{t('classifications')}</h3>
          <div className={css.classes}>
            {classifications.map(c => (
              <div key={c.id} className={css.box}>
                <h4 className={css.h4}>{c.title}</h4>
                {c.intro && <p className={css.muted}>{c.intro}</p>}
                {c.groups.map(g => (
                  <div key={g.id} className={css.group}>
                    <div className={css.groupLabel}>
                      {g.label}{g.note && <span className={css.groupNote}> · {g.note}</span>}
                    </div>
                    {chips(g.signs)}
                  </div>
                ))}
                {c.notes?.map(n => <p key={n} className={css.muted}>{n}</p>)}
              </div>
            ))}

            {/* Looks depend on the Sun's sign. */}
            <div className={css.box}>
              <h4 className={css.h4}>{t('looksTitle')}</h4>
              <p className={css.muted}>{reading ? t('looksLive', { sun: signName(reading.sunRashi) }) : t('looksHint')}</p>
              {LOOK_KINDS.map(k => {
                const lt = lookText(k, lang)
                return (
                  <div key={k} className={css.group}>
                    <div className={css.groupLabel}>
                      {lt.label}<span className={css.groupNote}> · {lt.rule}</span>
                    </div>
                    {reading && chips(sunLooks(reading.sunRashi)[k])}
                  </div>
                )
              })}
            </div>
          </div>

          {/* ── Dhatu, mula, jeeva ───────────────────────────── */}
          <div className={css.box}>
            <h4 className={css.h4}>{t('constitutionTitle')}</h4>
            <p className={css.muted}>{ctext.intro}</p>
            <div className={css.schemes}>
              {NAVAMSHA_SCHEMES.map((s, i) => (
                <div key={s.id} className={css.scheme}>
                  <div className={css.groupLabel}>{ctext.schemes[i].title}</div>
                  <table className={css.smallTable}>
                    <thead>
                      <tr className={css.headRow}>
                        <th className={css.sth}>{t('lagnaSign')}</th>
                        <th className={css.sth}>{t('navamsha')}</th>
                        <th className={css.sth}>{t('indicates')}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(['odd', 'even'] as const).flatMap(par => CONSTITUTION_KINDS.map(k => {
                        const live = reading && (reading.ascRashi % 2 ? 'odd' : 'even') === par && s[par][k].includes(reading.navamsha)
                        return (
                          <tr key={`${par}-${k}`} className={cn(css.row, live && css.rowOn)}>
                            <td className={css.std}>{t(par)}</td>
                            <td className={css.std}>{s[par][k].join(', ')}</td>
                            <td className={cn(css.std, css.bold)}>{ctext.kinds[k]}</td>
                          </tr>
                        )
                      }))}
                    </tbody>
                  </table>
                  <p className={css.muted}>{ctext.schemes[i].note}</p>
                </div>
              ))}
              <div className={css.scheme}>
                <div className={css.groupLabel}>{ctext.combosTitle}</div>
                <table className={css.smallTable}>
                  <thead>
                    <tr className={css.headRow}>
                      <th className={css.sth}>{t('planet')}</th>
                      <th className={css.sth}>{t('sign')}</th>
                      <th className={css.sth}>{t('article')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {CONSTITUTION_COMBOS.map(c => (
                      <tr key={`${c.planet}-${c.sign}`} className={css.row}>
                        <td className={css.std}>{ctext.kinds[c.planet]}</td>
                        <td className={css.std}>{ctext.kinds[c.sign]}</td>
                        <td className={cn(css.std, css.bold)}>{combinedIndication(c.planet, c.sign, lang)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <div className={cn(css.groupLabel, css.groupLabelGap)}>{ctext.planetsTitle}</div>
                {CONSTITUTION_KINDS.map(k => (
                  <div key={k} className={css.conLine}>
                    <strong>{ctext.kinds[k]}:</strong> {CONSTITUTION_PLANETS[k].map(grahaName).join(', ')}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </>
      )}
    </section>
  )
}
