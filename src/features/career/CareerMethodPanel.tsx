'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/career/CareerMethodPanel.tsx
//  Professional method — karma field, the joined pair, the nakshatra, then D10
// ─────────────────────────────────────────────────────────────

import React, { useMemo, useState } from 'react'
import { useTranslations } from 'next-intl'
import { PlanGate } from '@/components/ui/patterns/PlanGate'
import type { CareerMethodAnalysis, MethodTone } from '@/lib/engine/careerMethod'
import type { CareerReading } from '@/lib/readings/career'
import { cn } from '@/lib/ui/cn'
import css from './CareerMethodPanel.module.css'

const TONE: Record<MethodTone, string> = {
  supportive: css.tSupportive,
  caution: css.tCaution,
  mixed: css.tMixed,
}

function Label({ children }: { children: React.ReactNode }) {
  return (
    <div className={cn('label-caps', css.label)}>
      {children}
    </div>
  )
}

function HouseGrid({
  houses,
  houseLabel,
}: {
  houses: { house: number; signName: string; role: string; reading: string; tone: MethodTone; occupants: string[] }[]
  houseLabel: (house: number, sign: string) => string
}) {
  return (
    <div className={css.g240}>
      {houses.map(h => (
        <article key={h.house} className={cn(css.toned, css.house, TONE[h.tone])}>
          <Label>{houseLabel(h.house, h.signName)}</Label>
          <div className={css.role}>{h.role}</div>
          <p className={css.text}>{h.reading}</p>
        </article>
      ))}
    </div>
  )
}

/** The analysis keys that hold `{ notes, closing }` groups. */
type NoteGroupId =
  | 'kshetra' | 'sector' | 'profile' | 'streams' | 'pillars' | 'calling'
  | 'gana' | 'disha' | 'pipeline' | 'counsel' | 'demand' | 'pattern' | 'study'

/** A reading block. Several sections are stacked inside one tab. */
type Section = NoteGroupId | 'system' | 'style' | 'questions' | 'houses' | 'steps' | 'combinations' | 'd10' | 'later'

type MethodView = 'field' | 'pair' | 'nakshatra' | 'mind' | 'lords' | 'houses' | 'later'

interface Props {
  /** Server-built career reading (POST /api/readings/career); null while it loads. */
  reading: CareerReading | null
}

type Notes = { id: string; title: string; answer: string; reading: string; tone: MethodTone }[]

function NoteGrid({ notes }: { notes: Notes }) {
  return (
    <div className={css.g240}>
      {notes.map(n => (
        <article key={n.id} className={cn(css.toned, TONE[n.tone])}>
          <Label>{n.title}</Label>
          <div className={css.answer}>{n.answer}</div>
          <p className={css.text}>{n.reading}</p>
        </article>
      ))}
    </div>
  )
}

function NoteGroup({ title, group }: { title: string; group: { notes: Notes; closing: string } }) {
  return (
    <>
      <Label>{title}</Label>
      <NoteGrid notes={group.notes} />
      <p className={css.closing}>{group.closing}</p>
    </>
  )
}

function MethodSection({
  id,
  data,
  groupTitle,
  sectionTitle,
  houseLabel,
  stepLabel,
  layerLabel,
  noCombinations,
}: {
  id: Section
  data: CareerMethodAnalysis
  groupTitle: (key: NoteGroupId | 'system') => string
  sectionTitle: (key: string) => string
  houseLabel: (house: number, sign: string) => string
  stepLabel: (step: number) => string
  layerLabel: (index: number, title: string) => string
  noCombinations: string
}) {
  switch (id) {
    case 'questions':
      return (
        <>
          <div className={css.g220}>
            {data.factors.map(f => (
              <article key={f.id} className={css.boxed}>
                <Label>{f.title}</Label>
                <p className={cn(css.text, css.textLarge)}>{f.reading}</p>
              </article>
            ))}
          </div>
          <Label>{sectionTitle('fiveQuestions')}</Label>
          <div className={css.g240}>
            {data.questions.map(q => (
              <article key={q.id} className={css.soft}>
                <Label>{q.title}</Label>
                <div className={css.answer}>{q.answer}</div>
                <p className={css.text}>{q.detail}</p>
              </article>
            ))}
          </div>
        </>
      )

    case 'houses':
      return (
        <>
          <Label>{sectionTitle('structureFrame')}</Label>
          <HouseGrid houses={data.structure} houseLabel={houseLabel} />
          <Label>{sectionTitle('supportBone')}</Label>
          <HouseGrid houses={data.support} houseLabel={houseLabel} />
        </>
      )

    case 'steps':
      return (
        <>
          <Label>{sectionTitle('sevenSteps')}</Label>
          <div className={css.list}>
            {data.steps.map(s => (
              <article key={s.step} className={cn(css.boxed, css.step)}>
                <Label>{stepLabel(s.step)}</Label>
                <div className={css.stepTitle}>{s.title}</div>
                <p className={cn(css.text, css.textLarge)}>{s.reading}</p>
              </article>
            ))}
          </div>
        </>
      )

    case 'combinations':
      return (
        <>
          {data.combinations.length > 0 ? (
            <>
              <Label>{sectionTitle('combinationsOnChart')}</Label>
              <div className={css.g260}>
                {data.combinations.map(c => (
                  <article key={c.id} className={cn(css.soft, css.softSm)}>
                    <div className={css.comboTitle}>{c.title}</div>
                    <p className={cn(css.text, css.comboText)}>{c.reading}</p>
                    <p className={css.fields}>{c.fields.join(' · ')}</p>
                  </article>
                ))}
              </div>
            </>
          ) : (
            <p className={css.none}>
              {noCombinations}
            </p>
          )}

          <article className={cn(css.medical, data.medical.active && css.medicalOn)}>
            <Label>{data.medical.headline}</Label>
            <p className={cn(css.text, css.textLarge)}>{data.medical.reading}</p>
            {data.medical.lines.length > 0 && (
              <p className={css.medicalLines}>{data.medical.lines.join(' ')}</p>
            )}
          </article>

          {data.modern.length > 0 && (
            <>
              <Label>{sectionTitle('energyNow')}</Label>
              <div className={css.g240}>
                {data.modern.map(m => (
                  <article key={m.title} className={css.outline}>
                    <div className={cn(css.comboTitle, css.modernTitle)}>{m.title}</div>
                    <p className={css.text}>{m.reading}</p>
                  </article>
                ))}
              </div>
            </>
          )}
        </>
      )

    case 'd10':
      return (
        <>
          <article className={cn(css.verdict, TONE[data.d10.tone])}>
            <Label>{sectionTitle('d10Verdict')}</Label>
            <div className={css.verdictText}>{data.d10.verdict}</div>
            <p className={cn(css.text, css.textLarge)}>{data.d10.reading}</p>
          </article>
          <p className={css.principle}>{data.principle}</p>
        </>
      )

    case 'later':
      return (
        <>
          <Label>{sectionTitle('jobFamilyVenture')}</Label>
          <NoteGrid notes={data.practice.notes} />

          <Label>{sectionTitle('fiveLayers')}</Label>
          <div className={cn(css.list, css.tight)}>
            {data.practice.layers.map((layer, i) => (
              <article key={layer.title} className={cn(css.boxed, css.layer)}>
                <Label>{layerLabel(i + 1, layer.title)}</Label>
                <p className={css.text}>{layer.reading}</p>
              </article>
            ))}
          </div>

          <Label>{sectionTitle('professionFormula')}</Label>
          <div className={cn(css.g220, css.tight)}>
            {data.practice.formula.map(row => (
              <article key={row.label} className={cn(css.soft, css.softSm, css.formula)}>
                <Label>{row.label}</Label>
                <p className={css.text}>{row.finding}</p>
              </article>
            ))}
          </div>

          <p className={css.closing}>{data.practice.lessons}</p>
        </>
      )

    case 'style':
      return (
        <>
          <Label>{sectionTitle('styleOfWorking')}</Label>
          <div className={css.g240}>
            {data.system.style.map(note => (
              <article key={note.id} className={cn(css.soft, css.softSm)}>
                <Label>{note.title}</Label>
                <div className={css.answer}>{note.answer}</div>
                <p className={css.text}>{note.reading}</p>
              </article>
            ))}
          </div>
        </>
      )

    case 'system':
      return <NoteGroup title={groupTitle('system')} group={data.system} />

    default:
      return <NoteGroup title={groupTitle(id)} group={data[id]} />
  }
}

export function CareerMethodPanel({ reading }: Props) {
  const t = useTranslations('careerProfession.methodPanel')
  const tTabs = useTranslations('careerProfession.methodPanel.tabs')
  const tGroups = useTranslations('careerProfession.methodPanel.groups')
  const tSections = useTranslations('careerProfession.methodPanel.sections')
  const data = reading?.full ? reading.method : null
  const teaser = reading && !reading.full ? reading.method : null
  const head = data ?? teaser
  const views = useMemo(
    (): { id: MethodView; label: string; hint: string; sections: Section[] }[] => [
      { id: 'field', label: tTabs('field'), hint: tTabs('fieldHint'), sections: ['kshetra', 'sector', 'profile'] },
      { id: 'pair', label: tTabs('pair'), hint: tTabs('pairHint'), sections: ['combinations', 'streams', 'pillars', 'calling'] },
      { id: 'nakshatra', label: tTabs('nakshatra'), hint: tTabs('nakshatraHint'), sections: ['gana', 'd10'] },
      { id: 'mind', label: tTabs('mind'), hint: tTabs('mindHint'), sections: ['disha', 'pipeline', 'counsel', 'demand'] },
      { id: 'lords', label: tTabs('lords'), hint: tTabs('lordsHint'), sections: ['system', 'pattern', 'style'] },
      { id: 'houses', label: tTabs('houses'), hint: tTabs('housesHint'), sections: ['questions', 'houses', 'steps'] },
      { id: 'later', label: tTabs('later'), hint: tTabs('laterHint'), sections: ['study', 'later'] },
    ],
    [tTabs],
  )
  const [view, setView] = useState<MethodView>('field')
  const activeView = views.find(v => v.id === view) ?? views[0]

  const groupTitle = (key: NoteGroupId | 'system') => tGroups(key)
  const sectionTitle = (key: string) => tSections(key as 'fiveQuestions')
  const houseLabel = (house: number, sign: string) => t('houseGrid', { house, sign })
  const stepLabel = (step: number) => t('stepN', { step })
  const layerLabel = (index: number, title: string) => t('layerN', { index, title })

  if (!reading) return null
  if (!head) {
    return (
      <p className={css.empty}>
        {t('noAscendant')}
      </p>
    )
  }

  return (
    <div className={css.root}>
      <header>
        <Label>{t('headerEyebrow')}</Label>
        <h2 className={css.title}>{head.headline}</h2>
        <p className={css.lead}>
          <strong className={css.strong}>{head.dominant.planet}.</strong> {head.dominant.principle}. {head.dominant.reading}
        </p>
      </header>

      {teaser && (
        <>
          <div className={css.g220}>
            {teaser.factors.map(f => (
              <article key={f.id} className={css.boxed}>
                <Label>{f.title}</Label>
                <p className={cn(css.text, css.textLarge)}>
                  {f.reading}
                </p>
              </article>
            ))}
          </div>

          <Label>{tSections('fiveQuestions')}</Label>
          <div className={css.g240}>
            {teaser.questions.map(q => (
              <article key={q.id} className={css.soft}>
                <Label>{q.title}</Label>
                <div className={cn(css.answer, css.answerFlush)}>{q.answer}</div>
              </article>
            ))}
          </div>

          <Label>{tSections('jobFamilyVenture')}</Label>
          <div className={css.g220}>
            {teaser.practice.map(n => (
              <article key={n.id} className={css.soft}>
                <Label>{n.title}</Label>
                <div className={cn(css.answer, css.answerFlush)}>{n.answer}</div>
              </article>
            ))}
          </div>
          <PlanGate userPlan="free" required="gold" featureName={t('lockedFeatureName')}>
            <div className={css.locked}>
              <div className={css.lockedTitle}>{t('lockedTitle')}</div>
              <div className={css.lockedText}>
                {t('lockedText')}
              </div>
            </div>
          </PlanGate>
        </>
      )}

      {data && (
        <>
          <div
            className={css.views}
            role="group"
            aria-label={t('tabsAria')}
          >
            {views.map(v => (
              <button
                key={v.id}
                type="button"
                title={v.hint}
                aria-pressed={view === v.id}
                onClick={() => setView(v.id)}
                className={cn(css.view, view === v.id && css.viewOn)}
              >
                {v.label}
              </button>
            ))}
          </div>
          <p className={css.hint}>{activeView.hint}</p>

          {activeView.sections.map(section => (
            <MethodSection
              key={section}
              id={section}
              data={data}
              groupTitle={groupTitle}
              sectionTitle={sectionTitle}
              houseLabel={houseLabel}
              stepLabel={stepLabel}
              layerLabel={layerLabel}
              noCombinations={t('noCombinations')}
            />
          ))}
        </>
      )}
    </div>
  )
}
