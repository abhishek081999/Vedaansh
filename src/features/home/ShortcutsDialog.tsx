'use client'
// The "?" list of Workspace keyboard shortcuts, built from WORKSPACE_SHORTCUTS.
import { useTranslations } from 'next-intl'
import { Modal } from '@/components/ui/primitives/Modal'
import { WORKSPACE_SHORTCUTS } from './useWorkspaceShortcuts'
import css from './ShortcutsDialog.module.css'

export function ShortcutsDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const t = useTranslations('chart.shortcuts')
  return (
    <Modal open={open} onOpenChange={onOpenChange} title={t('title')} description={t('description')} className={css.dialog}>
      <dl className={css.list}>
        {WORKSPACE_SHORTCUTS.map(s => (
          <div key={s.id} className={css.row}>
            <dt>{s.keys.map(k => <kbd key={k} className={css.kbd}>{k}</kbd>)}</dt>
            <dd>{t(`items.${s.id}`)}</dd>
          </div>
        ))}
      </dl>
      <p className={css.note}>{t('note')}</p>
    </Modal>
  )
}
