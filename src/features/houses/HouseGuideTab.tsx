'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/houses/HouseGuideTab.tsx
//  Chart-specific Bhava guide — this chart’s signs & occupants
// ─────────────────────────────────────────────────────────────
import React, { useMemo, useState } from 'react'
import { useTranslations } from 'next-intl'
import type { ChartOutput, GrahaId, Rashi } from '@/types/astrology'
import { GRAHA_NAMES, RASHI_NAMES, RASHI_SANSKRIT } from '@/types/astrology'
import { useLang } from '@/i18n/useLang'
import { Link } from '@/i18n/navigation'
import { houseAnchor, learnPlanetPath } from '@/lib/seo/learnPlanetPaths'
import { GRAHA_HI, RASHI_HI } from '@/i18n/jyotish'
import {
  getHouseGuideNotes,
  getHouseTheme,
  getKendradhipatiNoteForLagna,
  getPlanetInHouse,
  getSignInHouse,
  isClassicalGraha,
  RASHI_LORDS,
  wholeSignHouseFromLagna,
  type HouseNumber,
} from '@/lib/engine/houseInterpretations'
import { calculateManglik } from '@/lib/engine/doshas'
import { getManglikTeaching } from '@/lib/engine/manglikTeaching'
import {
  getHouseClassical,
  getPlanetInHouseClassical,
  getRashiClassical,
  getSpecialAspectOverview,
} from '@/lib/engine/classicalInterpretations'
import {
  getChartHouseClassical,
  getChartMultiVakriNotes,
  getLagnaLordClassical,
  getPlanetDignityNotes,
} from '@/lib/engine/classicalChartAnalysis'
import { ClassicalNotesList } from '@/components/ui/ClassicalNotesList'
import {
  getNaturalHouseKarakaRows,
  getNaturalHouseKarakasNote,
} from '@/lib/engine/naturalHouseKarakas'
import { getPlanetaryMaturity } from '@/lib/engine/planetaryMaturity'
import { LagnaSpiritualGuide } from './LagnaSpiritualGuide'
import { LagnaHouseCallout } from './LagnaCharacterGuide'
import { cn } from '@/lib/ui/cn'
import css from './HouseGuideTab.module.css'

const SIGN_LORDS: Record<number, GrahaId> = {
  1: 'Ma', 2: 'Ve', 3: 'Me', 4: 'Mo', 5: 'Su', 6: 'Me',
  7: 'Ve', 8: 'Ma', 9: 'Ju', 10: 'Sa', 11: 'Sa', 12: 'Ju',
}

const HOUSES = Array.from({ length: 12 }, (_, i) => (i + 1) as HouseNumber)

interface HouseGuideTabProps {
  chart: ChartOutput
}

export function HouseGuideTab({ chart }: HouseGuideTabProps) {
  const [openHouse, setOpenHouse] = useState<HouseNumber | null>(1)
  const t = useTranslations('houseGuide.guide')
  const tl = useTranslations('houseGuide.lagna')
  const { hi, lang } = useLang()
  const gname = (id: GrahaId) => (hi ? GRAHA_HI[id] : GRAHA_NAMES[id])
  const rname = (r: Rashi) => (hi ? RASHI_HI[r] : RASHI_NAMES[r])
  const notes = useMemo(() => getHouseGuideNotes(lang), [lang])
  const ascRashi = chart.lagnas.ascRashi
  const lagnaLordId = SIGN_LORDS[ascRashi]
  const lagnaLordRow = RASHI_LORDS.find((r) => r.number === ascRashi)

  const houses = useMemo(() => {
    return HOUSES.map((houseNum) => {
      const rashi = ((((ascRashi - 1 + houseNum - 1) % 12) + 1) as Rashi)
      const lordId = SIGN_LORDS[rashi]
      const occupants = chart.grahas.filter(
        (g) => isClassicalGraha(g.id) && wholeSignHouseFromLagna(ascRashi, g.rashi) === houseNum,
      )
      return {
        houseNum,
        rashi,
        lordId,
        occupants,
        theme: getHouseTheme(houseNum, lang)!,
        signNote: getSignInHouse(houseNum, rashi, lang),
      }
    })
  }, [ascRashi, chart.grahas, lang])

  const lagnaLordPlacement = useMemo(() => {
    const lord = chart.grahas.find((g) => g.id === lagnaLordId)
    if (!lord) return null
    const house = wholeSignHouseFromLagna(ascRashi, lord.rashi)
    return { house, rashi: lord.rashi, lord }
  }, [chart.grahas, lagnaLordId, ascRashi])

  const lagnaLordInFirst = lagnaLordPlacement?.house === 1
  const lagnaLordClassical = useMemo(() => getLagnaLordClassical(chart), [chart])
  const multiVakriNotes = useMemo(() => getChartMultiVakriNotes(chart), [chart])
  const kendradhipatiNote = useMemo(() => getKendradhipatiNoteForLagna(ascRashi, lang), [ascRashi, lang])
  const manglikAnalysis = useMemo(
    () => calculateManglik(chart.grahas, [], ascRashi),
    [chart.grahas, ascRashi],
  )
  const manglikTeaching = useMemo(
    () => getManglikTeaching(manglikAnalysis, chart.grahas, ascRashi, lang),
    [manglikAnalysis, chart.grahas, ascRashi, lang],
  )
  const marsRashi = useMemo(() => chart.grahas.find((g) => g.id === 'Ma')?.rashi ?? null, [chart.grahas])

  const manglikBadgeClass =
    manglikTeaching.status === 'present'
      ? manglikAnalysis.intensity === 'High'
        ? css.bRose
        : css.bAmber
      : manglikTeaching.status === 'cancelled'
        ? css.bAmber
        : css.bTeal

  return (
    <div className={css.root}>
      <div className={cn('card', css.intro)}>
        <div className={cn(css.label, css.labelGap)}>
          {t('introLabel')}
        </div>
        <p className={cn(css.text, css.textFlush)}>
          {t('intro')}
        </p>
      </div>

      {/* Natural house karakas (static teaching) */}
      <div className={cn('card', css.karakaCard)}>
        <div className={cn(css.label, css.labelGap)}>
          {t('karakaLabel')}
        </div>
        <p className={css.karakaNote}>
          {getNaturalHouseKarakasNote(lang)} {t('karakaExtra')}
        </p>
        <div className={css.table}>
          <div className={css.tableHead}>
            <span>{t('colHouse')}</span>
            <span>{t('colThemes')}</span>
            <span>{t('colKarakas')}</span>
          </div>
          {getNaturalHouseKarakaRows(lang).map((row) => (
            <div
              key={row.house}
              className={css.tableRow}
            >
              <span className={css.houseCell}>
                {t('houseShort', { n: row.house })}
              </span>
              <span className={css.themesCell}>{row.themes}</span>
              <span className={css.karakasCell}>
                {row.karakas.map((id, i) => {
                  const mat = getPlanetaryMaturity(id)
                  const label = mat ? t('maturity', { name: gname(id), age: mat.maturityAge }) : gname(id)
                  return (
                    <React.Fragment key={id}>
                      {i > 0 ? ', ' : ''}
                      {label}
                    </React.Fragment>
                  )
                })}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Chart snapshot */}
      <div className={css.snapshot}>
        <SnapshotChip
          label={t('chipLagna')}
          value={`${rname(ascRashi)} (${ascRashi})`}
          hint={hi ? RASHI_NAMES[ascRashi] : RASHI_SANSKRIT[ascRashi]}
        />
        <SnapshotChip
          label={t('chipLagnaLord')}
          value={`${gname(lagnaLordId)} (${lagnaLordId})`}
          hint={hi ? GRAHA_NAMES[lagnaLordId] : lagnaLordRow ? `${lagnaLordRow.lordHindi}` : undefined}
        />
        {lagnaLordPlacement ? (
          <SnapshotChip
            label={t('chipLordPlaced')}
            value={t('chipHouse', { n: lagnaLordPlacement.house })}
            hint={rname(lagnaLordPlacement.rashi)}
          />
        ) : null}
      </div>

      <LagnaSpiritualGuide ascRashi={ascRashi} />

      <div className={css.callout}>
        <div className={css.label}>{t('strengthLabel')}</div>
        <ul className={cn(css.list, css.listSmall)}>
          {notes.lagnaStrengthChecks.map((c) => (
            <li key={c}>{c}</li>
          ))}
        </ul>
        <p className={cn(css.note, css.noteGap)}>
          {notes.analysisLagnas}
        </p>
      </div>

      {kendradhipatiNote ? (
        <div className={css.callout}>
          <div className={css.label}>{t('kendraLabel')}</div>
          <p className={css.text}>
            {kendradhipatiNote}
          </p>
        </div>
      ) : null}

      <div className={css.callout}>
        <div className={css.manglikHead}>
          <div className={css.label}>{t('manglikLabel')}</div>
          <span className={cn(css.badge, manglikBadgeClass)}>
            {manglikTeaching.headline}
            {manglikTeaching.status === 'present' && manglikAnalysis.intensity !== 'None'
              ? ` · ${hi ? tl(`intensity.${manglikAnalysis.intensity}`) : manglikAnalysis.intensity}`
              : ''}
          </span>
        </div>
        <p className={cn(css.text, css.textFlush)}>
          {manglikAnalysis.house > 0 && marsRashi != null
            ? t('marsIn', { n: manglikAnalysis.house, sign: rname(marsRashi) })
            : t('marsUnavailable')}
        </p>
        <p className={cn(css.text, css.textGap)}>
          {manglikTeaching.statusDetail}
        </p>
        {manglikTeaching.houseNote ? (
          <p className={cn(css.text, css.textGapSm)}>
            {manglikTeaching.houseNote}
          </p>
        ) : null}
        {manglikTeaching.cancellationNotes.length > 0 ? (
          <div className={css.cancels}>
            {manglikTeaching.cancellationNotes.map((c) => (
              <span
                key={c}
                className={css.cancel}
              >
                {c}
              </span>
            ))}
          </div>
        ) : null}
        {manglikTeaching.perspectives ? (
          <div className={css.scope}>
            <div className={css.scopeTitle}>
              {t('scope', { label: manglikTeaching.perspectives.scopeLabel })}
            </div>
            <p className={css.small}>
              {manglikTeaching.perspectives.scopeDetail}
            </p>
            {manglikTeaching.perspectives.marsVenusConjunctInKuja ? (
              <p className={cn(css.small, css.amber)}>
                {t('marsVenus')}
              </p>
            ) : null}
          </div>
        ) : null}
        <p className={cn(css.small, css.smallGap)}>
          {manglikTeaching.controlNote}
        </p>
        <p className={cn(css.small, css.smallGapSm)}>
          {manglikTeaching.overview}
        </p>
      </div>

      {lagnaLordInFirst ? (
        <div className={css.callout}>
          <div className={css.label}>{t('lordInFirstLabel')}</div>
          <p className={css.text}>
            {notes.lagnaLordInFirst}
          </p>
        </div>
      ) : null}

      {lagnaLordClassical.length > 0 ? (
        <ClassicalNotesList
          title={t('classicalLagnaLord')}
          notes={lagnaLordClassical}
        />
      ) : null}

      {multiVakriNotes.length > 0 ? (
        <ClassicalNotesList title={t('vakriPattern')} notes={multiVakriNotes} />
      ) : null}

      <p className={css.note}>
        {notes.conjunction}
      </p>

      {/* Per-house — chart specific */}
      <section className={css.houses}>
        <h3 className={css.housesTitle}>
          {t('housesTitle')}
        </h3>

        {houses.map((h) => {
          const open = openHouse === h.houseNum
          const occupantIds = h.occupants.map((p) => (hi ? GRAHA_HI[p.id] : p.id)).join(' · ')
          const classicalPack = open ? getChartHouseClassical(chart, h.houseNum) : null
          return (
            <div
              key={h.houseNum}
              className={cn('card', css.house)}
            >
              <button
                type="button"
                onClick={() => setOpenHouse(open ? null : h.houseNum)}
                className={cn(css.toggle, open && css.toggleOpen)}
              >
                <div className={css.minZero}>
                  <div className={css.houseHead}>
                    {t('houseHead', { n: h.houseNum, theme: h.theme.english })}
                  </div>
                  <div className={css.houseMeta}>
                    <span>
                      {t('signLord', { sign: rname(h.rashi), lord: gname(h.lordId) || h.lordId })}
                    </span>
                    <span className={h.occupants.length ? css.occupied : undefined}>
                      {h.occupants.length
                        ? t('occupants', { list: occupantIds })
                        : t('empty')}
                    </span>
                  </div>
                </div>
                <span className={css.sign}>
                  {open ? '−' : '+'}
                </span>
              </button>

              {open && (
                <div className={css.body}>
                  <p className={css.lead}>
                    {h.theme.intro}
                  </p>

                  <div>
                    <div className={css.label}>{t('themesLabel')}</div>
                    <ul className={css.list}>
                      {h.theme.coreThemes.map((c) => (
                        <li key={c}>{c}</li>
                      ))}
                    </ul>
                  </div>

                  {h.houseNum === 3 ? (
                    <div className={css.callout}>
                      <div className={css.label}>{t('thirdLabel')}</div>
                      <p className={css.text}>
                        {notes.thirdHouseDasha}
                      </p>
                    </div>
                  ) : null}

                  {h.houseNum === 12 ? (
                    <div className={css.callout}>
                      <div className={css.label}>{t('twelfthLabel')}</div>
                      <p className={css.text}>
                        {notes.twelfthHouse}
                      </p>
                    </div>
                  ) : null}

                  <LagnaHouseCallout ascRashi={ascRashi} house={h.houseNum} />

                  <ClassicalNotesList
                    title={t('classicalBhava')}
                    notes={getHouseClassical(h.houseNum)}
                  />

                  <div className={css.callout}>
                    <div className={css.label}>
                      {t('signInHouse', { n: h.houseNum, sign: rname(h.rashi), sanskrit: hi ? RASHI_NAMES[h.rashi] : RASHI_SANSKRIT[h.rashi] })}
                    </div>
                    <p className={css.text}>
                      {t('ruledBy', { lord: gname(h.lordId) || h.lordId })}
                      {` ${h.signNote ?? t('signFallback')}`}
                    </p>
                  </div>

                  <ClassicalNotesList
                    title={t('classicalRashi', { sign: rname(h.rashi) })}
                    notes={getRashiClassical(h.rashi)}
                  />

                  {classicalPack?.lordship ? (
                    <ClassicalNotesList
                      title={
                        classicalPack.lordship.isLagnaLord
                          ? t('classicalLagnaLordIn', { lord: gname(classicalPack.lordship.lordId), n: classicalPack.lordship.placedIn })
                          : t('classicalLordOf', { h: h.houseNum, lord: gname(classicalPack.lordship.lordId), n: classicalPack.lordship.placedIn })
                      }
                      notes={classicalPack.lordship.notes}
                    />
                  ) : null}

                  {classicalPack && classicalPack.aspectNotes.length > 0 ? (
                    <>
                      <ClassicalNotesList
                        title={t('classicalDrishti')}
                        notes={classicalPack.aspectNotes}
                      />
                      {(['Ma', 'Ju', 'Sa'] as const)
                        .filter((gid) => classicalPack.aspectHits.some((a) => a.fromGraha === gid))
                        .map((gid) => (
                          <ClassicalNotesList
                            key={`asp-ov-${h.houseNum}-${gid}`}
                            title={t('classicalSpecial', { graha: gname(gid) })}
                            notes={getSpecialAspectOverview(gid)}
                          />
                        ))}
                    </>
                  ) : null}

                  {h.houseNum === 7 ? (
                    <>
                      <div className={css.callout}>
                        <div className={css.label}>{t('pillarsLabel')}</div>
                        <ul className={css.list}>
                          {notes.marriagePillars.map((p) => (
                            <li key={p}>{p}</li>
                          ))}
                        </ul>
                      </div>
                      <div className={css.callout}>
                        <div className={css.label}>{t('earlyLabel')}</div>
                        <ul className={cn(css.list, css.listSmall)}>
                          {notes.earlyMarriage.map((p) => (
                            <li key={p}>{p}</li>
                          ))}
                        </ul>
                      </div>
                      <div className={css.callout}>
                        <div className={css.label}>{t('delayedLabel')}</div>
                        <ul className={cn(css.list, css.listSmall)}>
                          {notes.delayedMarriage.map((p) => (
                            <li key={p}>{p}</li>
                          ))}
                        </ul>
                      </div>
                    </>
                  ) : null}

                  <div>
                    <div className={css.label}>
                      {t('planetsIn', { n: h.houseNum, count: h.occupants.length })}
                    </div>
                    {h.occupants.length === 0 ? (
                      <p className={css.noPlanets}>
                        {t('noPlanets', { lord: gname(h.lordId) || h.lordId })}
                      </p>
                    ) : (
                      <div className={css.planets}>
                        {h.occupants.map((p) => {
                          const full = getPlanetInHouse(p.id, h.houseNum, 'full', lang)
                          const classical = getPlanetInHouseClassical(p.id, h.houseNum)
                          const dignityNotes = getPlanetDignityNotes(
                            p.dignity,
                            p.isCombust,
                            p.isRetro,
                            p.id,
                            'full',
                          )
                          const statusNotes = dignityNotes.filter(
                            (n) => n.ref?.startsWith('Vakri') || n.ref?.startsWith('Asta') || n.ref === 'Multi-Vakri',
                          )
                          const pureDignity = dignityNotes.filter((n) => n.ref === 'Dignity')
                          return (
                            <div
                              key={p.id}
                              className={css.planet}
                            >
                              <div className={css.planetHead}>
                                {t('planetHead', { name: gname(p.id) || p.id, id: p.id, n: h.houseNum })}
                                <span className={css.planetMeta}>
                                  {rname(p.rashi)} {p.degree.toFixed(1)}°
                                  {p.isRetro ? ' ℞' : ''}
                                  {p.isCombust ? ' ☉' : ''}
                                  {p.dignity ? ` · ${hi && tl.has(`dignity.${p.dignity}`) ? tl(`dignity.${p.dignity}`) : p.dignity.replace(/_/g, ' ')}` : ''}
                                </span>
                              </div>
                              <div className={css.planetText}>
                                {full || t('placementFallback')}
                              </div>
                              {isClassicalGraha(p.id) ? (
                                <Link href={`${learnPlanetPath(p.id)}#${houseAnchor(h.houseNum)}`} className={css.learnLink}>
                                  {t('planetGuide', { name: gname(p.id) || p.id })} →
                                </Link>
                              ) : null}
                              <ClassicalNotesList title={t('phalita')} notes={classical} />
                              {pureDignity.length > 0 ? (
                                <ClassicalNotesList title={t('dignity')} notes={pureDignity} />
                              ) : null}
                              {statusNotes.length > 0 ? (
                                <ClassicalNotesList title={t('vakriAsta')} notes={statusNotes} />
                              ) : null}
                            </div>
                          )
                        })}
                        {h.occupants.length > 1 ? (
                          <p className={css.yuti}>
                            {t('yuti', { n: h.houseNum })}
                          </p>
                        ) : null}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )
        })}
      </section>
    </div>
  )
}

function SnapshotChip({
  label,
  value,
  hint,
}: {
  label: string
  value: string
  hint?: string
}) {
  return (
    <div className={css.chip}>
      <div className={css.chipLabel}>
        {label}
      </div>
      <div className={css.chipValue}>{value}</div>
      {hint ? <div className={css.chipHint}>{hint}</div> : null}
    </div>
  )
}
