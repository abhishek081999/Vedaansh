'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/numerology/NumerologyNameSection.tsx
//  Namank analysis — Chaldean letter breakdown, soul / personality
//  numbers, compound meaning, name depth, spelling comparison,
//  Devanagari / Katapayadi and name-correction targets
// ─────────────────────────────────────────────────────────────

import React, { useMemo } from 'react'
import { useTranslations } from 'next-intl'
import {
  getNameNumber,
  numberHarmony,
  suggestNameTotals,
  type NumerologyCoreReport,
} from '@/lib/engine/numerology/calc'
import { CHALDEAN_VALUES, compoundReadAs, getNumberProfile } from '@/lib/engine/numerology/data'
import { HarmonyPill, NumberOrb, QUALITY_COLOR, SectionCard, gridColumns, useNumerologyLang } from './shared'
import { BabyNameTool } from './BabyNameTool'
import { DevanagariNameCard, NameDepthCard, SpellingCompareCard } from './NameDepthCards'
import { cn } from '@/lib/ui/cn'
import css from './NumerologyNameSection.module.css'

const CHALDEAN_ROWS = [1, 2, 3, 4, 5, 6, 7, 8].map(v => ({
  value: v,
  letters: Object.entries(CHALDEAN_VALUES).filter(([, n]) => n === v).map(([l]) => l).join(' '),
}))

export function NumerologyNameSection({ report, rawName }: { report: NumerologyCoreReport; rawName: string }) {
  const t = useTranslations('numerology.name')
  const lang = useNumerologyLang()
  const { name, moolank, bhagyank, date } = report
  const parentDob = `${String(date.year).padStart(4, '0')}-${String(date.month).padStart(2, '0')}-${String(date.day).padStart(2, '0')}`
  const pythagorean = useMemo(() => (rawName ? getNameNumber(rawName, 'pythagorean', lang) : null), [rawName, lang])
  const targets = useMemo(
    () => (name ? suggestNameTotals(name.compound, moolank.value, bhagyank.value, 9, lang).slice(0, 8) : []),
    [name, moolank.value, bhagyank.value, lang],
  )

  if (!name) {
    return (
      <div className={css.root}>
        <SectionCard title={t('emptyTitle')} subtitle={t('emptySub')}>
          <ChaldeanTable />
        </SectionCard>
        <SpellingCompareCard currentName="" moolank={moolank.value} bhagyank={bhagyank.value} />
        <DevanagariNameCard moolank={moolank.value} bhagyank={bhagyank.value} />
        <BabyNameTool defaultParentDob={parentDob} />
      </div>
    )
  }

  const readAs = compoundReadAs(name.compound)
  const isAligned = report.nameHarmony
    && report.nameHarmony.moolank !== 'challenging'
    && report.nameHarmony.bhagyank !== 'challenging'

  return (
    <div className={css.root}>
      <SectionCard title={t('lettersTitle')} subtitle={t('lettersSub')}>
        <div className={css.words}>
          {name.words.map((w, wi) => {
            const offset = name.words.slice(0, wi).reduce((s, x) => s + x.word.length, 0)
            return (
              <div key={`${w.word}-${wi}`} className={css.word}>
                <div className={css.letters}>
                  {name.letters.slice(offset, offset + w.word.length).map((l, i) => (
                    <div key={i} className={cn(css.letter, l.isVowel && css.vowel)}>
                      <span className={css.letterChar}>{l.letter}</span>
                      <span className={css.letterValue}>{l.value}</span>
                    </div>
                  ))}
                </div>
                <span className={css.wordTotal}>= {w.total}</span>
              </div>
            )
          })}
        </div>
        <p className={css.hint}>{t('vowels')}</p>
      </SectionCard>

      <div style={gridColumns(220)}>
        <NumberCard label={t('namank')} value={name.value} detail={t('compoundDetail', { compound: name.compound, planet: getNumberProfile(name.value, lang).planet })} />
        {name.soul && <NumberCard label={t('soul')} value={name.soul.value} detail={t('soulDetail', { keyword: getNumberProfile(name.soul.value, lang).keyword })} />}
        {name.personality && <NumberCard label={t('personality')} value={name.personality.value} detail={t('personalityDetail', { keyword: getNumberProfile(name.personality.value, lang).keyword })} />}
        {pythagorean && <NumberCard label={t('pythagorean')} value={pythagorean.value} detail={t('pythDetail', { compound: pythagorean.compound })} muted />}
      </div>

      {name.compoundMeaning && (
        <SectionCard
          title={t('compoundTitle', { n: name.compound, title: name.compoundMeaning.title })}
          subtitle={readAs !== name.compound ? t('readAs', { compound: name.compound, readAs, root: name.value }) : undefined}
          accent={QUALITY_COLOR[name.compoundMeaning.quality]}
        >
          <p className={css.meaning}>{name.compoundMeaning.meaning}</p>
        </SectionCard>
      )}

      <NameDepthCard name={rawName} />

      <SectionCard
        title={t('correctTitle')}
        subtitle={t('correctSub')}
        accent={isAligned ? 'var(--teal)' : 'var(--gold)'}
      >
        <div className={css.harmony}>
          <span className={css.vs}>{t('vsMoolank', { n: moolank.value })}</span>
          <HarmonyPill harmony={numberHarmony(name.value, moolank.value)} />
          <span className={css.vs}>{t('vsBhagyank', { n: bhagyank.value })}</span>
          <HarmonyPill harmony={numberHarmony(name.value, bhagyank.value)} />
        </div>
        {targets.length > 0 ? (
          <>
            <p className={cn(css.note, css.lead)}>
              {t('nearest')}
            </p>
            <div style={gridColumns(150)}>
              {targets.map(row => (
                <div key={row.total} className={css.target}>
                  <div className={css.targetTotal}>
                    {row.total} <span className={css.targetRoot}>→ {row.root}</span>
                  </div>
                  <div className={cn(css.delta, row.delta === 0 && css.current)}>
                    {row.delta === 0 ? t('currentTotal') : t('delta', { delta: `${row.delta > 0 ? '+' : ''}${row.delta}` })}
                  </div>
                  {row.compound && <div className={cn(css.compound, css[row.compound.quality])}>{row.compound.title}</div>}
                </div>
              ))}
            </div>
          </>
        ) : (
          <p className={css.note}>{t('noTargets')}</p>
        )}
      </SectionCard>

      <SpellingCompareCard currentName={rawName} moolank={moolank.value} bhagyank={bhagyank.value} />

      <DevanagariNameCard moolank={moolank.value} bhagyank={bhagyank.value} />

      <SectionCard title={t('valuesTitle')}>
        <ChaldeanTable />
      </SectionCard>

      <BabyNameTool defaultParentDob={parentDob} />
    </div>
  )
}

function NumberCard({ label, value, detail, muted }: { label: string; value: number; detail: string; muted?: boolean }) {
  return (
    <div className={css.numCard}>
      <NumberOrb value={value} size={46} muted={muted} />
      <div className={css.numText}>
        <div className={css.numLabel}>{label}</div>
        <div className={css.numDetail}>{detail}</div>
      </div>
    </div>
  )
}

function ChaldeanTable() {
  return (
    <div className={css.chaldean}>
      {CHALDEAN_ROWS.map(r => (
        <div key={r.value} className={css.chRow}>
          <strong className={css.chValue}>{r.value}</strong>
          <span className={css.chLetters}>{r.letters}</span>
        </div>
      ))}
    </div>
  )
}
