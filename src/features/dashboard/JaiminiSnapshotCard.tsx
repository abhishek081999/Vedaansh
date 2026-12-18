'use client'
// Workspace card: the Jaimini essentials at a glance (free), linking to /jaimini.
import { useTranslations } from 'next-intl'
import type { ChartOutput } from '@/types/astrology'
import { GRAHA_NAMES, RASHI_NAMES } from '@/types/astrology'
import { GRAHA_HI, RASHI_HI } from '@/i18n/jyotish'
import { useLang } from '@/i18n/useLang'
import { DashCard, DashEmpty } from './DashboardCardShell'
import { jaiminiSnapshot } from './jaiminiSnapshot'
import css from './JaiminiSnapshotCard.module.css'

export function JaiminiSnapshotCard({ chart, onOpen }: { chart: ChartOutput; onOpen: () => void }) {
  const t = useTranslations('chart.jaiminiSnapshot')
  const { hi } = useLang()
  const rows = jaiminiSnapshot(chart)
  const graha = (id: keyof typeof GRAHA_NAMES) => (hi ? GRAHA_HI[id] : GRAHA_NAMES[id])
  const sign = (r: keyof typeof RASHI_NAMES) => (hi ? RASHI_HI[r] : RASHI_NAMES[r])

  return (
    <DashCard title={t('title')} actionLabel={t('open')} onAction={onOpen}>
      {rows.length === 0 ? (
        <DashEmpty>{t('empty')}</DashEmpty>
      ) : (
        <dl className={css.list}>
          {rows.map(row => (
            <div key={row.id} className={css.row}>
              <dt className={css.label}>
                <span className={css.term}>{t(`rows.${row.id}.label`)}</span>
                <span className={css.meaning}>{t(`rows.${row.id}.meaning`)}</span>
              </dt>
              <dd className={css.value}>
                <span className={css.main}>
                  {row.graha ? <strong>{graha(row.graha)}</strong> : null}
                  {row.graha ? ' · ' : null}
                  {sign(row.rashi)}
                </span>
                <span className={css.house}>
                  {t('house', { n: row.house })}
                  {row.d9Planets && row.d9Planets.length > 0
                    ? ` · ${t('inD9', { planets: row.d9Planets.map(graha).join(', ') })}`
                    : null}
                </span>
              </dd>
            </div>
          ))}
        </dl>
      )}
    </DashCard>
  )
}
