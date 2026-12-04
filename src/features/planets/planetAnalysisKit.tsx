'use client'
// src/features/planets/planetAnalysisKit.tsx
// Building blocks shared by the planet analysis panels (Jupiter, Mars, Mercury,
// Venus, Saturn, Rahu, Ketu). Each panel used to carry its own inline-styled copy;
// styles now live in planetAnalysisKit.module.css.
//
// The copies had drifted in three small ways. PlanetKitScope keeps each panel
// looking as it did:
//   ns          which message set holds the shared words (planetsA / planetsB)
//   badge       provenance label drawn as a small chip
//   quietNotes  classical notes use the quiet style in Hindi

import React, { createContext, useContext } from 'react'
import { useTranslations } from 'next-intl'
import clsx from 'clsx'
import type { InterpLayer } from '@/lib/engine/planetInterpretationMix'
import { ClassicalNotesList } from '@/components/ui/ClassicalNotesList'
import { useLang } from '@/i18n/useLang'
import styles from './planetAnalysisKit.module.css'

type KitSettings = {
  ns: 'planetsA.common' | 'planetsB.common'
  badge: boolean
  quietNotes: boolean
}

const KitContext = createContext<KitSettings>({
  ns: 'planetsB.common',
  badge: false,
  quietNotes: true,
})

export function PlanetKitScope({
  children,
  ...settings
}: KitSettings & { children: React.ReactNode }) {
  return <KitContext.Provider value={settings}>{children}</KitContext.Provider>
}

function useKit() {
  const settings = useContext(KitContext)
  const t = useTranslations(settings.ns)
  return { ...settings, t }
}

type Flag = { title: string; active: boolean; detail: string }

export function LayerStack({ layers, compact }: { layers: InterpLayer[]; compact?: boolean }) {
  const { t, badge, quietNotes } = useKit()
  const { hi } = useLang()
  return (
    <div className={clsx(styles.layerStack, compact && styles.compact)}>
      {layers.map(layer => (
        <div key={`${layer.id}-${layer.label}`} className={styles.layer}>
          <div className={styles.layerHead}>
            <span className={styles.layerTitle}>{layer.label}</span>
            <span className={clsx(styles.provenance, badge && styles.provenanceBadge)}>
              {layer.provenance}
            </span>
          </div>
          <ul className={styles.layerTexts}>
            {(compact ? layer.texts.slice(0, 2) : layer.texts).map(text => (
              <li key={text.slice(0, 48)}>{text}</li>
            ))}
          </ul>
          {layer.classicalNotes && layer.classicalNotes.length > 0 && (
            <div className={styles.layerNotes}>
              <ClassicalNotesList
                quiet={quietNotes ? hi : undefined}
                title={t('sources')}
                notes={compact ? layer.classicalNotes.slice(0, 2) : layer.classicalNotes}
              />
            </div>
          )}
        </div>
      ))}
    </div>
  )
}

export function FlagRow({ flag }: { flag: Flag }) {
  const { t } = useKit()
  return (
    <div className={styles.flagRow}>
      <div className={styles.flagHead}>
        <span className={styles.flagTitle}>{flag.title}</span>
        <span className={clsx(styles.flagState, flag.active && styles.flagStateActive)}>
          {flag.active ? t('active') : t('clear')}
        </span>
      </div>
      <p className={styles.flagDetail}>{flag.detail}</p>
    </div>
  )
}

export function FlagCard({ flag }: { flag: Flag }) {
  const { t } = useKit()
  return (
    <Card>
      <Label>{flag.title}</Label>
      <div className={styles.flagHead}>
        <span className={styles.flagVerdict}>{flag.active ? t('indicated') : t('notIndicated')}</span>
      </div>
      <p className={styles.flagCardDetail}>{flag.detail}</p>
    </Card>
  )
}

export function Pill({
  children,
  gold,
  warn,
}: {
  children: React.ReactNode
  gold?: boolean
  warn?: boolean
}) {
  return (
    <span className={clsx(styles.pill, gold ? styles.pillGold : warn && styles.pillWarn)}>
      {children}
    </span>
  )
}

export function Card({ children }: { children: React.ReactNode }) {
  return <div className={styles.card}>{children}</div>
}

export function Label({ children }: { children: React.ReactNode }) {
  return <div className={styles.label}>{children}</div>
}
