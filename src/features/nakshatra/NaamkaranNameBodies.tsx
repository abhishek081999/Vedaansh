'use client'
// Naamkaran panel: the classical syllable block, rashi-naam body and the two-name (role) body.

import { useMemo } from 'react'
import { naamkaranMotionLabel, type AlphabetCandidate, type NaamkaranResult, type NamedRole, type RashiNaamMethod, type TwoNameMethod } from '@/lib/engine/naamkaran'
import { RASHI_HI } from '@/i18n/jyotish'
import { useNk, stemTag, Pill, Card, SoundChip, stemsFor } from './naamkaranShared'
import { cn } from '@/lib/ui/cn'
import css from './NaamkaranNameBodies.module.css'

export function ClassicalBlock({
  data,
  activePada,
  onPickPada,
}: {
  data: NaamkaranResult
  activePada: number | null
  onPickPada: (c: AlphabetCandidate) => void
}) {
  const { t, sd, lang, gender, parity } = useNk()
  const rx = data.classical
  if (!rx) {
    return (
      <Card title={t('classical.unavailableTitle')} accent="var(--rose)">
        {t('classical.unavailable')}
      </Card>
    )
  }
  const sameStar = [rx.letter, ...rx.alternates].sort((a, b) => a.pada - b.pada)
  const pada = activePada ?? rx.letter.pada

  return (
    <div className={css.classical}>
      <div className={css.eyebrow}>
        {t('classical.eyebrow')}
      </div>
      <div className={css.heroRow}>
        <div>
          <div className={css.heroSound}>
            {sd(rx.sound, rx.letter.nakshatraIndex, rx.letter.pada)}
          </div>
          <div className={css.heroWhere}>
            {t('classical.where', { nak: rx.letter.nakshatraName, pada: rx.letter.pada, rashi: rx.moonRashiName })}
          </div>
        </div>
        <div>
          <div className={css.heroSyl}>
            {t('syllables', { n: rx.syllableCount })}
          </div>
          <div className={css.heroMotion}>
            {naamkaranMotionLabel(rx.rashiMotion, lang)}
            {rx.genderAdjusted ? ` → ${t('adjustedFor', { gender: gender(rx.gender) })}` : ''}
          </div>
        </div>
      </div>

      <div className={css.summary}>
        {rx.summary}
      </div>

      <div className={css.chips}>
        <Pill gold>{t('prescribed', { sound: sd(rx.sound, rx.letter.nakshatraIndex, rx.letter.pada) })}</Pill>
        <Pill>{t('syl', { n: rx.syllableCount })}</Pill>
        {rx.genderParity !== 'any' && (
          <Pill color="var(--teal)">{parity(rx.genderParity)} ({gender(rx.gender)})</Pill>
        )}
        {rx.genderAdjusted && (
          <Pill>{t('rashiWas', { n: rx.syllableFromRashi })}</Pill>
        )}
      </div>

      <div>
        <div className={cn('label-caps', css.capsLabel)}>
          {t('classical.sameStar')}
        </div>
        <div className={css.chips}>
          {sameStar.map((c) => (
            <SoundChip
              key={`janma-${c.pada}`}
              sound={sd(c.sound, c.nakshatraIndex, c.pada)}
              active={pada === c.pada}
              marked={c.pada === rx.letter.pada}
              meta={c.pada === rx.letter.pada ? t('padaPrescribed', { p: c.pada }) : t('padaShort', { p: c.pada })}
              onClick={() => onPickPada(c)}
            />
          ))}
        </div>
      </div>
    </div>
  )
}

export function RashiNaamBody({
  method,
  ishta,
  activeSound,
  onPick,
}: {
  method: RashiNaamMethod
  ishta: NaamkaranResult['ishta']
  activeSound: string
  onPick: (sound: string) => void
}) {
  const { t, sd, hi, lang, nm } = useNk()
  const suggestions = useMemo(
    () => stemsFor(
      { sound: method.selectedSound, syllableCount: method.syllableCount, suggestions: method.suggestions },
      ishta,
      activeSound,
      stemTag(t, 'rashi'),
    ),
    [method, ishta, activeSound, t],
  )
  const active = method.letters.find((l) => l.sound === activeSound) ?? method.letters[0]

  return (
    <div className={css.stack}>
      <Card title={t('tabs.rashi')}>{method.methodNote}</Card>
      <div className={css.rashiGrid}>
        <Card title={t('moonSign')} accent="var(--gold)">
          <div className={css.strong}>
            {hi ? RASHI_HI[method.rashi] : method.rashiSanskrit}
          </div>
          <div className={css.sub}>{method.rashiName}</div>
        </Card>
        <Card title={t('syllablesTitle')} accent="var(--teal)">
          <div className={css.strong}>{t('syllables', { n: method.syllableCount })}</div>
          <div className={css.sub}>
            {naamkaranMotionLabel(method.rashiMotion, lang)}
            {method.genderAdjusted ? ` · ${t('rashiWasLower', { n: method.syllableFromRashi })}` : ''}
          </div>
        </Card>
        <Card title={t('defaultStart')} accent="var(--gold)">
          <div className={css.startLetter}>
            {active?.letterDe}{hi ? '' : ` ${active?.sound ?? ''}`}
          </div>
        </Card>
      </div>
      <div>
        <div className={cn('label-caps', css.capsLabel)}>
          {t('moonSignLetters')}
        </div>
        <div className={css.chips}>
          {method.letters.map((l) => (
            <SoundChip
              key={l.sound}
              sound={hi ? l.letterDe : `${l.letterDe} ${l.sound}`}
              active={activeSound === l.sound}
              marked={l.sound === method.selectedSound}
              meta={l.sound === method.selectedSound ? t('default') : t('option')}
              onClick={() => onPick(l.sound)}
            />
          ))}
        </div>
      </div>
      <Card title={t('stems')} accent="var(--teal)">
        {suggestions.length === 0 ? (
          <span className={css.hint}>
            {t('searchStotra', { sound: active ? sd(active.sound) : '—', n: method.syllableCount })}
          </span>
        ) : (
          <div className={css.chips}>
            {suggestions.map((s) => (
              <Pill key={`${s.name}-${s.syllables}`} gold>
                {nm(s.name)} · {t('sylShort', { n: s.syllables })}
              </Pill>
            ))}
          </div>
        )}
      </Card>
      <div className={css.footNote}>{method.summary}</div>
    </div>
  )
}

export function RoleCard({
  role,
  activeSound,
  onPick,
  suggestions,
}: {
  role: NamedRole
  activeSound: string
  onPick: (sound: string) => void
  suggestions: NaamkaranResult['suggestions']
}) {
  const { t, sd, hi, nm } = useNk()
  const options = [
    { sound: role.sound, letterDe: role.letterDe, note: t('prescribedLower') },
    ...role.alternates,
  ]
  return (
    <Card title={role.title} accent={role.role === 'janma' ? 'var(--gold)' : 'var(--teal)'}>
      <div className={css.basis}>{role.basis}</div>
      <div className={cn(css.chips, css.spaced)}>
        <Pill gold>{role.rashiName}</Pill>
        <Pill>{t('syl', { n: role.syllableCount })}</Pill>
        {role.nakshatraName && role.pada != null && (
          <Pill>{role.nakshatraName} {t('padaShort', { p: role.pada })}</Pill>
        )}
      </div>
      <div className={cn(css.chips, css.spaced)}>
        {options.map((o) => (
          <SoundChip
            key={`${role.role}-${o.sound}-${o.note}`}
            sound={o.letterDe ? (hi ? o.letterDe : `${o.letterDe} ${o.sound}`) : sd(o.sound)}
            active={activeSound === o.sound}
            marked={o.sound === role.sound}
            meta={o.note}
            onClick={() => onPick(o.sound)}
          />
        ))}
      </div>
      {suggestions.length === 0 ? (
        <div className={css.hint}>
          {t('searchFor', { sound: sd(activeSound), n: role.syllableCount })}
        </div>
      ) : (
        <div className={css.chips}>
          {suggestions.map((s) => (
            <Pill key={`${role.role}-${s.name}-${s.syllables}`}>{nm(s.name)}</Pill>
          ))}
        </div>
      )}
    </Card>
  )
}

export function TwoNameBody({
  method,
  ishta,
  janmaSound,
  vyavaharaSound,
  onJanma,
  onVyavahara,
}: {
  method: TwoNameMethod
  ishta: NaamkaranResult['ishta']
  janmaSound: string | null
  vyavaharaSound: string | null
  onJanma: (sound: string) => void
  onVyavahara: (sound: string) => void
}) {
  const { t } = useNk()
  const janmaActive = janmaSound ?? method.janma?.sound ?? ''
  const vyActive = vyavaharaSound ?? method.vyavahara?.sound ?? ''
  const janmaSuggestions = useMemo(
    () => method.janma
      ? stemsFor(method.janma, ishta, janmaActive, stemTag(t, 'janma'))
      : [],
    [method.janma, ishta, janmaActive, t],
  )
  const vySuggestions = useMemo(
    () => method.vyavahara
      ? stemsFor(method.vyavahara, ishta, vyActive, stemTag(t, 'vyavahara'))
      : [],
    [method.vyavahara, ishta, vyActive, t],
  )

  return (
    <div className={css.stack}>
      <Card title={t('tabs.twoname')}>{method.methodNote}</Card>
      <div className={css.roleGrid}>
        {method.janma && (
          <RoleCard
            role={method.janma}
            activeSound={janmaActive}
            onPick={onJanma}
            suggestions={janmaSuggestions}
          />
        )}
        {method.vyavahara && (
          <RoleCard
            role={method.vyavahara}
            activeSound={vyActive}
            onPick={onVyavahara}
            suggestions={vySuggestions}
          />
        )}
      </div>
    </div>
  )
}
