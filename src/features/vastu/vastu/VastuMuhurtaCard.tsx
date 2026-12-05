'use client'
// ─────────────────────────────────────────────────────────────
//  Vastu muhurta — the three building events and a deep link to
//  the Property (REAL_ESTATE) search on /muhurta for the next 90 days.
// ─────────────────────────────────────────────────────────────
import { useTranslations } from 'next-intl'
import { Link } from '@/i18n/navigation'
import { cn } from '@/lib/ui/cn'
import css from './VastuMuhurtaCard.module.css'

const EVENTS = [
  { id: 'bhoomi', icon: '' },
  { id: 'construction', icon: '' },
  { id: 'pravesh', icon: '' },
] as const

const ymd = (d: Date) => d.toISOString().slice(0, 10)

export function VastuMuhurtaCard() {
  const t = useTranslations('vastu.muhurta')
  const from = new Date()
  const to = new Date(from.getTime() + 90 * 86_400_000)
  const href = `/muhurta?purpose=REAL_ESTATE&from=${ymd(from)}&to=${ymd(to)}`

  return (
    <section className={cn('card', css.card)} aria-labelledby="vastu-muhurta-title">
      <h3 id="vastu-muhurta-title" className={css.title}>{t('title')}</h3>
      <p className={css.subtitle}>{t('subtitle')}</p>

      <div className={css.events}>
        {EVENTS.map(e => (
          <div key={e.id} className={css.event}>
            <div className={css.eventTitle}>{e.icon && <span aria-hidden className={css.icon}>{e.icon}</span>}{t(`events.${e.id}.title`)}</div>
            <p className={css.eventBody}>{t(`events.${e.id}.body`)}</p>
          </div>
        ))}
      </div>

      <p className={css.rules}>{t('rules')}</p>
      <Link href={href} className={cn('btn btn-primary', css.cta)}>
        {t('cta')}
      </Link>
    </section>
  )
}
