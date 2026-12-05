'use client'

import { Link } from '@/i18n/navigation'
import React from 'react'
import { useTranslations } from 'next-intl'
import {
  ABOUT_CREATOR_CONTACT,
  ABOUT_PILLAR_ICONS,
  ABOUT_VEDAANSH_CONTACT,
} from '@/lib/about/content'
import { textWithNameHighlight } from '@/features/about/highlightName'
import { cn } from '@/lib/ui/cn'
import css from './AboutContent.module.css'

export function AboutContent({ compact = false }: { compact?: boolean }) {
  const t = useTranslations('about')
  const visionParagraphs = t.raw('vision.paragraphs') as string[]
  const pillars = t.raw('vision.pillars') as { title: string; text: string }[]
  const creatorParagraphs = t.raw('creator.paragraphs') as string[]

  return (
    <div className={cn('fade-up', css.root, compact && css.compact)}>
      <header className={css.header}>
        <span className={cn('badge-accent', css.badge)}>
          {t('badge')}
        </span>
        <h1 className={css.title}>
          {t('title')}
        </h1>
        <p className={css.tagline}>
          {t('tagline')}
        </p>
      </header>

      <section className={cn('card', css.section)}>
        <div className={cn('label-caps', css.label)}>{t('vision.title')}</div>
        {visionParagraphs.map((p, i) => (
          <p key={i} className={css.para}>
            {p}
          </p>
        ))}
        <div className={css.pillars}>
          {pillars.map((pillar, i) => (
            <article key={pillar.title} className={cn('stat-chip', css.pillar)}>
              <span className={css.pillarIcon} aria-hidden>{ABOUT_PILLAR_ICONS[i] ?? ''}</span>
              <span className={cn('stat-value', css.pillarTitle)}>
                {pillar.title}
              </span>
              <span className={cn('stat-sub', css.pillarText)}>{pillar.text}</span>
            </article>
          ))}
        </div>
      </section>

      <section className={cn('card', css.section)}>
        <div className={cn('label-caps', css.label)}>{t('creator.sectionTitle')}</div>
        <h2 className={css.creatorName}>
          {t('creator.name')}
        </h2>
        <p className={css.creatorSubtitle}>
          {t('creator.subtitle')}
        </p>
        {creatorParagraphs.map((p, i) => (
          <p key={i} className={css.creatorPara}>
            {textWithNameHighlight(p)}
          </p>
        ))}
      </section>

      <section className={cn('card', css.thanks)}>
        <div className={cn('label-caps', css.labelThanks)}>{t('thanks.sectionTitle')}</div>
        <p className={css.thanksText}>
          {textWithNameHighlight(t('thanks.text'))}
        </p>
      </section>

      <section className={cn('card', css.section)}>
        <div className={cn('label-caps', css.labelConnect)}>{t('connect.sectionTitle')}</div>
        <div className={css.connectStack}>
          <div>
            <p className={css.role}>
              {ABOUT_CREATOR_CONTACT.name} · {t('connect.creatorRole')}
            </p>
            <h3 className={css.contactHeading}>{t('connect.email')}</h3>
            <a
              href={`mailto:${ABOUT_CREATOR_CONTACT.email}`}
              className={css.mail}
            >
              {ABOUT_CREATOR_CONTACT.email}
            </a>
            <h3 className={css.contactHeadingSpaced}>{t('connect.instagram')}</h3>
            <a
              href={ABOUT_CREATOR_CONTACT.instagram.url}
              target="_blank"
              rel="noopener noreferrer"
              className={cn('btn', 'btn-secondary', css.igBtn)}
            >
              @{ABOUT_CREATOR_CONTACT.instagram.handle}
            </a>
          </div>
          <div className={css.vedaanshBlock}>
            <p className={css.role}>
              {t('connect.vedaanshLabel')}
            </p>
            <h3 className={css.contactHeading}>{t('connect.email')}</h3>
            <a
              href={`mailto:${ABOUT_VEDAANSH_CONTACT.email}`}
              className={css.mail}
            >
              {ABOUT_VEDAANSH_CONTACT.email}
            </a>
            <h3 className={css.contactHeadingSpaced}>{t('connect.instagram')}</h3>
            <a
              href={ABOUT_VEDAANSH_CONTACT.instagram.url}
              target="_blank"
              rel="noopener noreferrer"
              className={cn('btn', 'btn-secondary', css.igBtn)}
            >
              @{ABOUT_VEDAANSH_CONTACT.instagram.handle}
            </a>
          </div>
        </div>
      </section>

      {!compact && (
        <div className={css.backWrap}>
          <Link href="/" className={cn('btn', 'btn-primary', css.backBtn)}>
            {t('backHome')}
          </Link>
        </div>
      )}

      <div className={css.spacer} />
    </div>
  )
}
