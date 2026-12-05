'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/numerology/NameDepthCards.tsx
//  Name depth (karmic lessons, hidden passion, balance), spelling
//  comparison and Devanagari / Katapayadi name cards
// ─────────────────────────────────────────────────────────────

import React, { useEffect, useMemo, useState } from 'react'
import { useTranslations } from 'next-intl'
import { getNameDepth, compareNameSpellings } from '@/lib/engine/numerology/nameDepth'
import { devanagariToLatin, getKatapayadi, hasDevanagari } from '@/lib/engine/numerology/devanagari'
import { getNameNumber, numberHarmony } from '@/lib/engine/numerology/calc'
import { CORE_NUMBERS, getCompoundMeaning, getNumberProfile, type CoreNumber } from '@/lib/engine/numerology/data'
import { Field } from '@/components/ui/primitives/Field'
import { Button } from '@/components/ui/primitives/Button'
import { HarmonyPill, KeyValue, NumberOrb, SectionCard, useNumerologyLang } from './shared'
import { cn } from '@/lib/ui/cn'
import css from './NameDepthCards.module.css'

export function NameDepthCard({ name }: { name: string }) {
  const t = useTranslations('numerology.depth')
  const lang = useNumerologyLang()
  const depth = useMemo(() => getNameDepth(name, lang), [name, lang])
  if (!depth) return null
  const maxCount = Math.max(1, ...CORE_NUMBERS.map(n => depth.intensity[n]))

  return (
    <SectionCard title={t('title')} subtitle={t('sub')}>
      <div className={css.intensity} aria-label={t('intensityAria')}>
        {CORE_NUMBERS.map(n => {
          const c = depth.intensity[n]
          return (
            <div key={n} className={css.barCol}>
              <span className={css.barCount}>{c}</span>
              <div
                className={cn(css.bar, c === 0 && css.empty)}
                style={{ height: 6 + (c / maxCount) * 44 }}
              />
              <strong className={cn(css.barNum, c === 0 && css.zero)}>{n}</strong>
            </div>
          )
        })}
      </div>

      <div className={css.cols240}>
        {depth.hiddenPassion && (
          <KeyValue
            label={t('passion', { nums: depth.hiddenPassion.numbers.join(' & '), count: depth.hiddenPassion.count })}
            value={depth.hiddenPassion.meaning}
          />
        )}
        {depth.balance && (
          <KeyValue
            label={t('balance', { value: depth.balance.value, initials: depth.balance.initials })}
            value={depth.balance.meaning}
          />
        )}
      </div>

      {depth.karmicLessons.length > 0 ? (
        <div className={css.lessons}>
          <div className={css.lessonsLabel}>
            {t('lessons')}
          </div>
          {depth.karmicLessons.map(k => (
            <div key={k.number} className={css.lessonRow}>
              <NumberOrb value={k.number} size={28} muted />
              <span className={css.lessonText}>
                <strong className={css.lessonPlanet}>{getNumberProfile(k.number, lang).planet}:</strong> {k.lesson}
              </span>
            </div>
          ))}
        </div>
      ) : (
        <p className={css.noLessons}>{t('noLessons')}</p>
      )}
    </SectionCard>
  )
}

const MAX_SPELLINGS = 6

export function SpellingCompareCard({ currentName, moolank, bhagyank }: {
  currentName: string
  moolank: CoreNumber
  bhagyank: CoreNumber
}) {
  const t = useTranslations('numerology.depth')
  const lang = useNumerologyLang()
  const [spellings, setSpellings] = useState<string[]>(() => [currentName, '', ''])
  useEffect(() => {
    setSpellings(prev => [currentName, ...prev.slice(1)])
  }, [currentName])

  const rows = useMemo(() => compareNameSpellings(spellings, moolank, bhagyank, lang), [spellings, moolank, bhagyank, lang])
  const setAt = (i: number, v: string) => setSpellings(prev => prev.map((s, j) => (j === i ? v : s)))

  return (
    <SectionCard title={t('spellTitle')} subtitle={t('spellSub', { m: moolank, b: bhagyank })}>
      <div className={css.cols200}>
        {spellings.map((s, i) => (
          <Field
            key={i}
            label={i === 0 ? t('current') : t('variant', { n: i })}
            value={s}
            maxLength={120}
            placeholder={i === 0 ? t('nameAbove') : t('alt')}
            onChange={e => setAt(i, e.target.value)}
          />
        ))}
      </div>
      {spellings.length < MAX_SPELLINGS && (
        <div>
          <Button variant="ghost" size="sm" onClick={() => setSpellings(prev => [...prev, ''])}>{t('add')}</Button>
        </div>
      )}

      {rows.length > 0 && (
        <div className={css.tableWrap}>
          <table className={css.table}>
            <thead>
              <tr className={css.theadRow}>
                <th className={css.th}>{t('spelling')}</th>
                <th className={css.th}>{t('total')}</th>
                <th className={css.th}>{t('compound')}</th>
                <th className={css.th}>{t('moolank')}</th>
                <th className={css.th}>{t('bhagyank')}</th>
                <th className={css.th}>{t('score')}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(r => (
                <tr key={r.spelling} className={cn(css.tr, r.best && css.best)}>
                  <td className={css.tdName}>
                    {r.spelling}{r.best && <span className={css.bestMark}>{t('best')}</span>}
                  </td>
                  <td className={css.tdMuted}>
                    {r.compound} → <strong className={css.root}>{r.root}</strong>
                  </td>
                  <td className={cn(css.td, r.compoundMeaning ? css[`q-${r.compoundMeaning.quality}`] : css.qMuted)}>
                    {r.compoundMeaning ? r.compoundMeaning.title : '—'}
                    {r.readAs !== r.compound && <span className={css.asRead}>{t('asRead', { n: r.readAs })}</span>}
                  </td>
                  <td className={css.td}><HarmonyPill harmony={r.moolankHarmony} /></td>
                  <td className={css.td}><HarmonyPill harmony={r.bhagyankHarmony} /></td>
                  <td className={cn(css.score, css[`verdict-${r.verdict}`])}>{r.score}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </SectionCard>
  )
}

export function DevanagariNameCard({ moolank, bhagyank }: { moolank: CoreNumber; bhagyank: CoreNumber }) {
  const t = useTranslations('numerology.depth')
  const lang = useNumerologyLang()
  const [text, setText] = useState('')
  const trimmed = text.trim()
  const isDev = hasDevanagari(trimmed)
  const latin = useMemo(() => (isDev ? devanagariToLatin(trimmed) : ''), [isDev, trimmed])
  const chaldean = useMemo(() => (latin ? getNameNumber(latin, 'chaldean', lang) : null), [latin, lang])
  const katapayadi = useMemo(() => (isDev ? getKatapayadi(trimmed) : null), [isDev, trimmed])

  return (
    <SectionCard title={t('devaTitle')} subtitle={t('devaSub')}>
      <Field label={t('devaLabel')} value={text} maxLength={80} placeholder={t('devaPh')} onChange={e => setText(e.target.value)} />
      {trimmed && !isDev && (
        <p className={css.devaHint}>{t('devaHint')}</p>
      )}

      {katapayadi && (
        <div className={css.kataCol}>
          <div className={css.aksharaRow}>
            {katapayadi.aksharas.map((a, i) => (
              <div key={`${a.akshara}-${i}`} className={css.akshara}>
                <span className={css.aksharaGlyph}>{a.akshara}</span>
                <span className={css.aksharaDigit}>{a.digit}</span>
              </div>
            ))}
          </div>
          <div className={css.cols170}>
            <KeyValue label={t('kataNumber')} value={katapayadi.number} />
            <KeyValue
              label={t('kataSum')}
              value={katapayadi.root ? `${katapayadi.digitSum} → ${katapayadi.root} (${getNumberProfile(katapayadi.root, lang).planet})` : `${katapayadi.digitSum}`}
            />
            {chaldean && (
              <KeyValue
                label={t('chaldeanOf', { latin })}
                value={<>
                  {chaldean.compound} → {chaldean.value}
                  {getCompoundMeaning(chaldean.compound, lang) && ` · ${getCompoundMeaning(chaldean.compound, lang)!.title}`}
                </>}
              />
            )}
          </div>
          {katapayadi.root !== 0 && (
            <div className={css.vsRow}>
              {t('vsM')} <HarmonyPillFor a={katapayadi.root} b={moolank} />
              {t('vsB')} <HarmonyPillFor a={katapayadi.root} b={bhagyank} />
            </div>
          )}
          <p className={css.kataNote}>
            {t('kataNote')}
          </p>
        </div>
      )}
    </SectionCard>
  )
}

function HarmonyPillFor({ a, b }: { a: CoreNumber; b: CoreNumber }) {
  return <HarmonyPill harmony={numberHarmony(a, b)} />
}
