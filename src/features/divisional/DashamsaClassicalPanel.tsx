// ─────────────────────────────────────────────────────────────
//  src/features/divisional/DashamsaClassicalPanel.tsx
//  BPHS / Phaladeepika / Jaimini reading of the open D10 chart
// ─────────────────────────────────────────────────────────────
'use client'

import React, { useState } from 'react'
import type { DashamsaClassical, DashamsaPlanetPhala } from '@/lib/engine/dashamsaClassical'
import { ClassicalNotesList } from '@/components/ui/ClassicalNotesList'
import { useTranslations } from 'next-intl'
import { cn } from '@/lib/ui/cn'
import { vargaStyles as styles, toneClass, VargaSectionHead } from '@/features/divisional/varga/VargaShell'
import css from './DashamsaClassicalPanel.module.css'

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className={styles.section}>
      <VargaSectionHead title={title} />
      {children}
    </section>
  )
}


function PlanetPhalaCard({ p }: { p: DashamsaPlanetPhala }) {
  const t = useTranslations('divisional.d10.cl')
  const [open, setOpen] = useState(p.priority)
  return (
    <article className={cn(styles.insightCard, p.priority ? styles.insightHighlight : styles.insightInfo)}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={css.cardToggle}
      >
        <h4 className={styles.insightTitle}>
          {p.name} · D10 H{p.d10House} · {p.d10RashiName}
          {p.role && <span className={cn(styles.pill, styles.pillPk, css.pillGap)}>{p.role}</span>}
        </h4>
        <p className={styles.insightText}>{p.careerLens}</p>
      </button>
      {open && (
        <div className={css.mt65}>
          {p.houseTeaching && (
            <p className={css.teaching}>
              {t('teaching', { text: p.houseTeaching })}
            </p>
          )}
          <ClassicalNotesList title={t('planetInHouse')} notes={p.houseClassical} />
          <div className={css.spacer} />
          <ClassicalNotesList title={t('planetInRashi')} notes={p.signClassical} />
        </div>
      )}
    </article>
  )
}

export function DashamsaClassicalPanel({ classical }: { classical: DashamsaClassical }) {
  const t = useTranslations('divisional.d10.cl')
  const formed = classical.yogas.filter((y) => y.formed)
  const quiet = classical.yogas.filter((y) => !y.formed)
  const { mahatphala, livelihood, mahatEmphasis, phala } = classical
  const [showOtherPhala, setShowOtherPhala] = useState(false)

  return (
    <>
      <Section title={t('predictions')}>
        <p className={styles.leadText}>
          {classical.framing}
        </p>
        <ol className={css.predictions}>
          {classical.predictions.map((line) => (
            <li key={line} className={css.predictionItem}>{line}</li>
          ))}
        </ol>
      </Section>

      <Section title={t('mahatGrade')}>
        <article className={cn(styles.insightCard, styles.insightHighlight)}>
          <h4 className={styles.insightTitle}>
            {mahatphala.gradeLabel}
            <span className={cn(styles.pill, styles.pillPk, css.pillGap)}>{mahatphala.score}</span>
          </h4>
          <p className={styles.insightText}>{mahatphala.headline}</p>
          <div className={css.bar}>
            <div className={css.barFill} style={{ width: `${mahatphala.score}%` }} />
          </div>
          <p className={cn(styles.insightText, css.mutedText)}>{mahatphala.text}</p>
        </article>
        <div className={cn(styles.insightGrid, css.mt65)}>
          {mahatphala.factors.map((f) => (
            <article key={f.label} className={cn(styles.insightCard, f.points > 0 ? styles.insightStrength : f.points < 0 ? styles.insightCaution : styles.insightInfo)}>
              <h4 className={styles.insightTitle}>
                {f.label}
                <span className={cn(styles.pill, css.pillGap)}>{f.points > 0 ? `+${f.points}` : f.points}</span>
              </h4>
              <p className={styles.insightText}>{f.note}</p>
            </article>
          ))}
        </div>
      </Section>

      <Section title={t('livelihood')}>
        <article className={cn(styles.insightCard, mahatEmphasis.agrees ? styles.insightStrength : styles.insightHighlight, css.mb65)}>
          <h4 className={styles.insightTitle}>
            {mahatEmphasis.agrees ? t('d1d10Agree') : t('d1TypeD10Status')}
          </h4>
          <p className={styles.insightText}>{mahatEmphasis.agreement}</p>
        </article>
        <p className={cn(styles.heroSub, css.wide)}>
          {livelihood.method}
        </p>
        <div className={cn(styles.insightGrid, css.mb75)}>
          {classical.pointers.map((p) => (
            <article key={p.id} className={cn(styles.insightCard, styles.insightInfo)}>
              <h4 className={styles.insightTitle}>{p.label}</h4>
              <p className={styles.insightText}>{p.detail}</p>
              <p className={cn(css.source, css.sourceTight)}>{p.source}</p>
            </article>
          ))}
        </div>
        <p className={cn(styles.insightText, css.mb75)}>{livelihood.prediction}</p>
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>{t('thPlanet')}</th>
                <th>{t('thScore')}</th>
                <th>{t('thWhy')}</th>
                <th>{t('thFields')}</th>
              </tr>
            </thead>
            <tbody>
              {livelihood.candidates.slice(0, 6).map((c) => (
                <tr key={c.id}>
                  <td className={styles.planetCell}>
                    {c.name}
                    {c.id === livelihood.winner.id && (
                      <span className={cn(styles.pill, styles.pillPk, css.pillGapSm)}>{t('lead')}</span>
                    )}
                  </td>
                  <td>{c.score}</td>
                  <td>{c.why}</td>
                  <td>{c.fields.slice(0, 2).join(' · ') || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className={css.complexLeads}>
          {t('complexLeads', { name: mahatEmphasis.winner.name, score: mahatEmphasis.winner.score, why: mahatEmphasis.winner.why })}
        </p>
      </Section>

      <Section title={t('tenthLordSign')}>
        <div className={styles.insightGrid}>
          <article className={cn(styles.insightCard, styles.insightHighlight)}>
            <h4 className={styles.insightTitle}>{classical.tenthLord.headline}</h4>
            <p className={styles.insightText}>{classical.tenthLord.prediction}</p>
            <p className={css.source}>{classical.tenthLord.source}</p>
          </article>
          <article className={cn(styles.insightCard, styles.insightInfo)}>
            <h4 className={styles.insightTitle}>
              {classical.tenthSign.signName} · {classical.tenthSign.modalityLabel}
            </h4>
            <p className={styles.insightText}>{classical.tenthSign.prediction}</p>
            <p className={css.d1Note}>{classical.tenthSign.d1Note}</p>
          </article>
          {classical.tenthOccupants.map((o) => (
            <article key={o.id} className={cn(styles.insightCard, styles.insightStrength)}>
              <h4 className={styles.insightTitle}>{t('inD10Tenth', { name: o.name })}</h4>
              <p className={styles.insightText}>{o.prediction}</p>
            </article>
          ))}
          {classical.luminaries.map((l) => (
            <article key={l.from} className={cn(styles.insightCard, styles.insightInfo)}>
              <h4 className={styles.insightTitle}>{t('tenthFrom', { from: l.from })}</h4>
              <p className={styles.insightText}>{l.prediction}</p>
            </article>
          ))}
        </div>
      </Section>

      <Section title={t('yogasFormed')}>
        {formed.length === 0 ? (
          <p className={styles.heroSub}>{t('noYoga')}</p>
        ) : (
          <div className={styles.insightGrid}>
            {formed.map((y) => (
              <article key={y.id} className={cn(styles.insightCard, toneClass(y.tone))}>
                <h4 className={styles.insightTitle}>
                  {y.name}
                  <span className={cn(styles.pill, styles.pillVg, css.pillGap)}>{t('formed')}</span>
                </h4>
                <p className={styles.insightText}>{y.prediction}</p>
                <p className={css.source}>{y.source}</p>
              </article>
            ))}
          </div>
        )}
      </Section>

      <Section title={t('yogasQuiet')}>
        <ul className={css.quiet}>
          {quiet.map((y) => (
            <li key={y.id} className={css.quietItem}>
              <strong className={css.quietName}>{y.name}.</strong> {y.prediction}
            </li>
          ))}
        </ul>
      </Section>

      {classical.amatyakaraka && (
        <Section title={t('amatya')}>
          <article className={cn(styles.insightCard, styles.insightHighlight)}>
            <h4 className={styles.insightTitle}>{classical.amatyakaraka.headline}</h4>
            <p className={styles.insightText}>{classical.amatyakaraka.prediction}</p>
            <p className={css.source}>{classical.amatyakaraka.source}</p>
          </article>
        </Section>
      )}

      <Section title={t('phala')}>
        <p className={cn(styles.heroSub, css.wide)}>
          {phala.framing}
        </p>
        <article className={cn(styles.insightCard, styles.insightHighlight, css.mb65)}>
          <h4 className={styles.insightTitle}>
            {t('lagnaHead', { rashi: phala.lagna.rashiName })}
            <span className={cn(styles.pill, styles.pillPk, css.pillGap)}>{phala.lagna.keyword}</span>
          </h4>
          {phala.lagna.careers.length > 0 && (
            <p className={cn(styles.insightText, css.mb45)}>
              {t('careers', { list: phala.lagna.careers.join(' · ') })}
            </p>
          )}
          {phala.lagna.traits.length > 0 && (
            <p className={css.traits}>
              {phala.lagna.traits.join(' · ')}
            </p>
          )}
          <ClassicalNotesList title={t('lagnaClassical')} notes={phala.lagna.classical} />
        </article>

        <div className={cn(styles.insightGrid, css.mb75)}>
          {phala.keyHouses.map((h) => (
            <article key={h.house} className={cn(styles.insightCard, styles.insightInfo)}>
              <h4 className={styles.insightTitle}>
                D10 H{h.house} · {h.rashiName}
              </h4>
              <p className={styles.insightText}>{h.d10Theme}</p>
              {h.signInHouse && (
                <p className={css.signInHouse}>
                  {t('signInHouse', { text: h.signInHouse })}
                </p>
              )}
              {h.occupants.length > 0 && (
                <p className={css.occupants}>
                  {t('occupants', { list: h.occupants.join(', ') })}
                </p>
              )}
              <div className={css.mt45}>
                <ClassicalNotesList title={t('houseClassical')} notes={h.houseClassical} />
              </div>
            </article>
          ))}
        </div>

        <h4 className={cn(styles.insightTitle, css.mb55)}>{t('careerLords')}</h4>
        <div className={styles.insightGrid}>
          {phala.priorityPlanets.map((p) => (
            <PlanetPhalaCard key={p.id} p={p} />
          ))}
        </div>

        {phala.otherPlanets.length > 0 && (
          <div className={css.mt85}>
            <button
              type="button"
              className={styles.tabBtn}
              onClick={() => setShowOtherPhala((v) => !v)}
            >
              {showOtherPhala ? t('hideOther', { n: phala.otherPlanets.length }) : t('showOther', { n: phala.otherPlanets.length })}
            </button>
            {showOtherPhala && (
              <div className={cn(styles.insightGrid, css.mt65)}>
                {phala.otherPlanets.map((p) => (
                  <PlanetPhalaCard key={p.id} p={p} />
                ))}
              </div>
            )}
          </div>
        )}
      </Section>

      <Section title={t('whenShows')}>
        <div className={styles.insightGrid}>
          {classical.timing.map((row) => (
            <article key={row.id} className={cn(styles.insightCard, row.live ? styles.insightHighlight : styles.insightInfo)}>
              <h4 className={styles.insightTitle}>
                {row.title}
                {row.live && <span className={cn(styles.pill, styles.pillPk, css.pillGap)}>{t('live')}</span>}
              </h4>
              <p className={css.window}>{row.window}</p>
              <p className={styles.insightText}>{row.prediction}</p>
            </article>
          ))}
        </div>
      </Section>

      <Section title={t('howToRead')}>
        <ol className={css.readingOrder}>
          {classical.readingOrder.map((s) => (
            <li key={s} className={css.readingItem}>{s}</li>
          ))}
        </ol>
        <ul className={css.sources}>
          {classical.sources.map((s) => (
            <li key={s} className={css.sourceItem}>{s}</li>
          ))}
        </ul>
      </Section>
    </>
  )
}
