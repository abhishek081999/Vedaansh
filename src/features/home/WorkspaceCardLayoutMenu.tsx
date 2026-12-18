'use client'
// "Customise cards" bar above the Workspace card grid: show or hide each
// card and move it up or down. The choice is saved in this browser.
import { useId, useState } from 'react'
import { useTranslations } from 'next-intl'
import { ArrowDown, ArrowUp, SlidersHorizontal } from 'lucide-react'
import { cn } from '@/lib/ui/cn'
import type { WorkspaceCardId, useWorkspaceCardLayout } from './workspaceCardLayout'
import css from './WorkspaceCardLayoutMenu.module.css'

export function WorkspaceCardLayoutMenu({
  cards,
  layout,
}: {
  /** Cards that can show right now, in the saved order. */
  cards: WorkspaceCardId[]
  layout: ReturnType<typeof useWorkspaceCardLayout>
}) {
  const t = useTranslations('chart.cardLayout')
  const [open, setOpen] = useState(false)
  const panelId = useId()
  const hiddenCount = cards.filter(id => layout.layout.hidden.includes(id)).length

  return (
    <div className={css.wrap}>
      <div className={css.bar}>
        {hiddenCount > 0 && !open ? <span className={css.count}>{t('hiddenCount', { n: hiddenCount })}</span> : null}
        <button
          type="button"
          className={cn('btn btn-ghost btn-sm', css.toggle)}
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => setOpen(o => !o)}
        >
          <SlidersHorizontal size={14} aria-hidden />
          {open ? t('done') : t('customise')}
        </button>
      </div>
      {open && (
        <div
          id={panelId}
          className={cn('panel', css.panel)}
          onKeyDown={(e) => { if (e.key === 'Escape') setOpen(false) }}
        >
          <div className={css.head}>
            <p className={css.hint}>{t('hint')}</p>
            <button type="button" className={cn('btn btn-ghost btn-sm', css.reset)} onClick={layout.reset} disabled={layout.isDefault}>
              {t('reset')}
            </button>
          </div>
          <ol className={css.list}>
            {cards.map((id, i) => {
              const shown = !layout.layout.hidden.includes(id)
              const name = t(`cards.${id}`)
              return (
                <li key={id} className={cn(css.item, !shown && css.off)}>
                  <label className={css.check}>
                    <input type="checkbox" checked={shown} onChange={() => layout.toggle(id)} />
                    <span>{name}</span>
                  </label>
                  <span className={css.moves}>
                    <button
                      type="button"
                      className={css.move}
                      onClick={() => layout.move(id, -1, cards)}
                      disabled={i === 0}
                      aria-label={t('moveUp', { card: name })}
                    >
                      <ArrowUp size={13} aria-hidden />
                    </button>
                    <button
                      type="button"
                      className={css.move}
                      onClick={() => layout.move(id, 1, cards)}
                      disabled={i === cards.length - 1}
                      aria-label={t('moveDown', { card: name })}
                    >
                      <ArrowDown size={13} aria-hidden />
                    </button>
                  </span>
                </li>
              )
            })}
          </ol>
        </div>
      )}
    </div>
  )
}
