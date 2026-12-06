// ─────────────────────────────────────────────────────────────
//  src/features/divisional/ChaturthamsaClassicalPanel.tsx
//  BPHS / Phaladeepika / Saravali reading of the open D4 chart
// ─────────────────────────────────────────────────────────────
'use client'

import React, { useState } from 'react'
import type {
  ChaturthamsaClassical,
  ChaturthamsaPlanetPhala,
} from '@/lib/engine/chaturthamsaClassical'
import { ClassicalNotesList } from '@/components/ui/ClassicalNotesList'
import { cn } from '@/lib/ui/cn'
import { useTranslations } from 'next-intl'
import { useDivisionalCommon } from '@/features/divisional/useDivisionalCommon'
import { vargaStyles as styles, toneClass, VargaSectionHead } from '@/features/divisional/varga/VargaShell'
import css from './ChaturthamsaClassicalPanel.module.css'

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className={styles.section}>
      <VargaSectionHead title={title} />
      {children}
    </section>
  )
}


function PlanetPhalaCard({ p }: { p: ChaturthamsaPlanetPhala }) {
  const [open, setOpen] = useState(p.priority)
  const t = useTranslations('divisional.d4.cl')
  const { hi } = useDivisionalCommon()
  return (
    <article className={cn(styles.insightCard, p.priority ? styles.insightHighlight : styles.insightInfo)}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={css.cardToggle}
      >
        <h4 className={styles.insightTitle}>
          {t('cardHead', { name: p.name, house: p.d4House, rashi: p.d4RashiName })}
          {p.role && (
            <span className={cn(styles.pill, styles.pillPk, css.pillGap)}>
              {p.role}
            </span>
          )}
        </h4>
        <p className={styles.insightText}>{p.homeLens}</p>
      </button>
      {open && (
        <div className={css.mt65}>
          {p.houseTeaching && (
            <p className={css.teaching}>
              {t('teaching', { text: p.houseTeaching })}
            </p>
          )}
          <ClassicalNotesList title={t('inHouse')} notes={p.houseClassical} quiet={hi} />
          <div className={css.spacer55} />
          <ClassicalNotesList title={t('inRashi')} notes={p.signClassical} quiet={hi} />
          {hi && <p className={cn(styles.emptyHint, css.mt45)}>{t('disclaimer')}</p>}
        </div>
      )}
    </article>
  )
}

export function ChaturthamsaClassicalPanel({ classical }: { classical: ChaturthamsaClassical }) {
  const t = useTranslations('divisional.d4.cl')
  const c = useDivisionalCommon()
  const formed = classical.yogas.filter((y) => y.formed)
  const quiet = classical.yogas.filter((y) => !y.formed)
  const { sukhaphala, fourthLord, fourthHouse, domains } = classical
  const [showOtherPhala, setShowOtherPhala] = useState(false)
  const priorityPhala = classical.phala.filter((p) => p.priority)
  const otherPhala = classical.phala.filter((p) => !p.priority)

  return (
    <>
      <Section title={t('predictions')}>
        <p className={styles.leadText}>
          {classical.framing}
        </p>
        <ol className={css.predictions}>
          {classical.predictions.map((line) => (
            <li key={line.slice(0, 48)} className={css.predictionItem}>{line}</li>
          ))}
        </ol>
        <p className={cn(styles.emptyHint, css.mt75)}>{classical.caution}</p>
      </Section>

      <Section title={t('grade')}>
        <article className={cn(styles.insightCard, styles.insightHighlight)}>
          <h4 className={styles.insightTitle}>
            {sukhaphala.headline}
            <span className={cn(styles.pill, styles.pillPk, css.pillGap)}>{sukhaphala.score}</span>
          </h4>
          <p className={styles.insightText}>{sukhaphala.gradeLabel}</p>
          <div className={css.bar}>
            <div className={css.barFill} style={{ width: `${sukhaphala.score}%` }} />
          </div>
          <p className={cn(styles.insightText, css.mutedText)}>{sukhaphala.text}</p>
        </article>
        <div className={cn(styles.insightGrid, css.mt65)}>
          {sukhaphala.factors.map((f) => (
            <article
              key={f.label}
              className={cn(
                styles.insightCard,
                f.points > 0 ? styles.insightStrength : f.points < 0 ? styles.insightCaution : styles.insightInfo,
              )}
            >
              <h4 className={styles.insightTitle}>
                {f.label}
                <span className={cn(styles.pill, css.pillGap)}>
                  {f.points > 0 ? `+${f.points}` : f.points}
                </span>
              </h4>
              <p className={styles.insightText}>{f.note}</p>
            </article>
          ))}
        </div>
      </Section>

      <Section title={t('fourthLord')}>
        <article className={cn(styles.insightCard, styles.insightHighlight, css.mb75)}>
          <h4 className={styles.insightTitle}>{fourthLord.headline}</h4>
          <p className={styles.insightText}>
            {fourthLord.name} · {fourthLord.rashiName} · {c.houseShort(fourthLord.house)} · {c.dignity(fourthLord.dignity)}
          </p>
          <p className={cn(styles.insightText, css.mt45)}>{fourthLord.prediction}</p>
        </article>
        <article className={cn(styles.insightCard, styles.insightInfo)}>
          <h4 className={styles.insightTitle}>
            {t('fourthHouse', { rashi: fourthHouse.rashiName })}
            {fourthHouse.occupants.length > 0 && (
              <span className={cn(styles.pill, css.pillGap)}>
                {fourthHouse.occupants.join(', ')}
              </span>
            )}
          </h4>
          <ClassicalNotesList title={t('bhava')} notes={fourthHouse.houseNotes} quiet={c.hi} />
          <div className={css.spacer45} />
          <ClassicalNotesList title={t('rashi4')} notes={fourthHouse.rashiNotes} quiet={c.hi} />
          {c.hi && <p className={cn(styles.emptyHint, css.mt45)}>{t('disclaimer')}</p>}
          {fourthHouse.occupantPhala.length > 0 && (
            <ul className={cn(styles.bulletList, css.mt65)}>
              {fourthHouse.occupantPhala.map((o) => (
                <li key={o.id}><strong>{o.name}:</strong> {o.text}</li>
              ))}
            </ul>
          )}
        </article>
        <article className={cn(styles.insightCard, classical.d1Agreement.agrees ? styles.insightStrength : styles.insightHighlight, css.mt75)}>
          <h4 className={styles.insightTitle}>{t('d1d4')}</h4>
          <p className={styles.insightText}>{classical.d1Agreement.text}</p>
        </article>
      </Section>

      <Section title={t('domains')}>
        <div className={styles.insightGrid}>
          {(
            [
              [t('dProperty'), domains.property],
              [t('dMother'), domains.motherComfort],
              [t('dConvey'), domains.conveyances],
              [t('dReloc'), domains.relocation],
              [t('dContent'), domains.contentment],
            ] as const
          ).map(([title, text]) => (
            <article key={title} className={cn(styles.insightCard, styles.insightInfo)}>
              <h4 className={styles.insightTitle}>{title}</h4>
              <p className={styles.insightText}>{text}</p>
            </article>
          ))}
        </div>
      </Section>

      <Section title={t('yogas')}>
        <div className={styles.insightGrid}>
          {formed.map((y) => (
            <article key={y.id} className={cn(styles.insightCard, toneClass(y.tone))}>
              <h4 className={styles.insightTitle}>
                {y.name}
                <span className={cn(styles.pill, styles.pillPk, css.pillGap)}>{t('formed')}</span>
              </h4>
              <p className={cn(styles.statHint, css.source)}>{y.source}</p>
              <p className={styles.insightText}>{y.detail}</p>
            </article>
          ))}
        </div>
        {quiet.length > 0 && (
          <details className={css.mt75}>
            <summary className={css.quietSummary}>
              {t('quietYogas', { n: quiet.length })}
            </summary>
            <ul className={cn(styles.noteList, css.quietList)}>
              {quiet.map((y) => (
                <li key={y.id} className={styles.noteItem}>
                  <strong>{y.name}.</strong> {y.detail}
                </li>
              ))}
            </ul>
          </details>
        )}
      </Section>

      <Section title={t('phala')}>
        <div className={styles.insightGrid}>
          {priorityPhala.map((p) => (
            <PlanetPhalaCard key={p.id} p={p} />
          ))}
        </div>
        {otherPhala.length > 0 && (
          <div className={css.mt75}>
            <button
              type="button"
              className={styles.tabBtn}
              onClick={() => setShowOtherPhala((v) => !v)}
            >
              {showOtherPhala ? t('hideOther', { n: otherPhala.length }) : t('showOther', { n: otherPhala.length })}
            </button>
            {showOtherPhala && (
              <div className={cn(styles.insightGrid, css.mt65)}>
                {otherPhala.map((p) => (
                  <PlanetPhalaCard key={p.id} p={p} />
                ))}
              </div>
            )}
          </div>
        )}
      </Section>

      <Section title={t('sources')}>
        <ul className={styles.bulletList}>
          {classical.sources.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ul>
      </Section>
    </>
  )
}
