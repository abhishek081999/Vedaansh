'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/clients/ClientCard.tsx
//  One client: running dasha, tags, session notes and remedies.
//  Edits go through useUpdateClient (src/features/clients/queries.ts).
// ─────────────────────────────────────────────────────────────

import React, { useEffect, useMemo, useState } from 'react'
import { AlertTriangle } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useLang } from '@/i18n/useLang'
import { BREAKPOINTS } from '@/lib/ui/breakpoints'
import { cn } from '@/lib/ui/cn'
import { ClientFinance } from '@/features/clients/ClientFinance'
import { useUpdateClient, type ClientChange } from '@/features/clients/queries'
import type { Client, RemedyStatus } from '@/features/clients/types'
import css from './ClientCard.module.css'

export function ClientCard({
  client, onOpen, onEdit, onDelete
}: {
  client: Client
  onOpen: (c: Client) => void
  onEdit: (c: Client) => void
  onDelete: (id: string) => void
}) {
  const t = useTranslations('clients')
  const { tag } = useLang()
  const [isMobile, setIsMobile] = useState(false)

  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < BREAKPOINTS.lg)
    check()
    window.addEventListener('resize', check)
    return () => window.removeEventListener('resize', check)
  }, [])

  const [showNotes, setShowNotes] = useState(false)
  const [activeTab, setActiveTab] = useState<'notes' | 'remedies' | 'finance'>('notes')
  const [newNote, setNewNote] = useState('')
  const [newRemedy, setNewRemedy] = useState<{ title: string; status: RemedyStatus }>({ title: '', status: 'suggested' })
  const update = useUpdateClient()
  const submitting = update.isPending
  const change = (c: ClientChange) => update.mutateAsync({ id: client._id, change: c })

  async function handleAddNote() {
    if (!newNote.trim()) return
    await change({ kind: 'note', content: newNote })
    setNewNote('')
  }

  async function handleAddRemedy() {
    if (!newRemedy.title.trim()) return
    await change({ kind: 'remedy', title: newRemedy.title, status: newRemedy.status })
    setNewRemedy({ title: '', status: 'suggested' })
  }

  function handleCycleRemedyStatus(remedyId: string, current: RemedyStatus) {
    const statuses: RemedyStatus[] = ['suggested', 'started', 'completed', 'abandoned']
    const next = statuses[(statuses.indexOf(current) + 1) % statuses.length]
    change({ kind: 'remedyStatus', remedyId, status: next }).catch(() => {})
  }

  function handleAddTag(tag: string) {
    if (!tag.trim() || client.tags.includes(tag)) return
    change({ kind: 'patch', patch: { tags: [...client.tags, tag.trim()] } }).catch(() => {})
  }

  function handleRemoveTag(tag: string) {
    change({ kind: 'patch', patch: { tags: client.tags.filter(t => t !== tag) } }).catch(() => {})
  }

  const dashaPct = useMemo(() => {
    if (!client.activeDashaStart || !client.activeDashaEnd) return 0
    const start = new Date(client.activeDashaStart).getTime()
    const end = new Date(client.activeDashaEnd).getTime()
    const now = new Date().getTime()
    const total = end - start
    const current = now - start
    return Math.max(0, Math.min(100, (current / total) * 100))
  }, [client.activeDashaStart, client.activeDashaEnd])

  const dashaParts = client.activeDasha?.split('-') || []

  const md = client.dashaAlert?.type === 'MD_CHANGE'

  return (
    <div className={cn(css.card, isMobile && css.mobile)}
    onMouseEnter={(e) => {
      e.currentTarget.style.borderColor = 'var(--gold-soft)'
      e.currentTarget.style.boxShadow = '0 8px 16px -4px rgba(0,0,0,0.4), 0 0 0 1px rgba(201,168,76,0.1)'
      e.currentTarget.style.transform = 'translateY(-2px)'
    }}
    onMouseLeave={(e) => {
      e.currentTarget.style.borderColor = 'var(--border)'
      e.currentTarget.style.boxShadow = 'none'
      e.currentTarget.style.transform = 'translateY(0)'
    }}
    >
      <div className={css.top}>
        <div className={css.main}>
          <h3 className={css.name}>
            {client.name}
          </h3>
          <div className={css.tags}>
            {client.tags.map(tagLabel => (
              <span key={tagLabel} className={cn('badge', css.tag)}>
                {tagLabel}
                <button 
                  onClick={() => handleRemoveTag(tagLabel)}
                  className={css.untag}
                >
                  ×
                </button>
              </span>
            ))}
            <button 
              className={cn('btn btn-ghost btn-xs', css.addTag)}
              onClick={() => {
                const untagged = prompt(t('card.tagPrompt'))
                if (untagged) handleAddTag(untagged)
              }}
            >
              {t('card.addTag')}
            </button>
          </div>
        </div>
        
        {/* Follow-up / Dasha Track */}
        <div className={css.track}>
          {client.followUpAt && (
             <div className={css.follow}>
                <div className={css.followLabel}>{t('card.followUp')}</div>
                <div className={css.followDate}>
                  {new Date(client.followUpAt).toLocaleDateString(tag, { month: 'short', day: 'numeric' })}
                </div>
             </div>
          )}
          <div className={css.dasha}>
            <div className={css.dashaLabel}>{t('card.dasha')}</div>
            <div className={css.dashaRow}>
              <span className={css.md}>{dashaParts[0]}</span>
              <span className={css.sep}>/</span>
              <span className={css.ad}>{dashaParts[1]}</span>
            </div>
            <div className={css.bar}>
              <div className={css.fill} style={{ width: `${dashaPct}%` }} />
            </div>
          </div>
        </div>
      </div>


      {/* Dasha Transition Alert */}
      {client.dashaAlert && (
        <div className={cn(css.alert, md ? css.alertMd : css.alertAd)}>
          <AlertTriangle size={16} strokeWidth={1.5} color={md ? 'var(--bad)' : 'var(--caution)'} aria-hidden />
          <div className={css.alertText}>
            {t(md ? 'card.mdShift' : 'card.adShift', {
              lord: client.dashaAlert.lord,
              days: Math.floor((new Date(client.dashaAlert.date).getTime() - Date.now()) / (24 * 60 * 60 * 1000)),
            })}
          </div>
        </div>
      )}

      <div className={css.divider} />

      <div className={css.info}>
        <div className={css.col}>
          <span className={css.muted}>{t('card.location')}</span>
          <span className={css.place}>
            {client.birthPlace}
          </span>
          <span className={cn(css.muted, css.birthLabel)}>{t('card.birthInfo')}</span>
          <span className={css.birth}>
            {new Date(client.birthDate).toLocaleDateString(tag, { day:'2-digit', month:'short', year:'numeric' })} {isMobile ? '' : <br/>} | {client.birthTime.slice(0, 5)}
          </span>
        </div>
        {!isMobile && (
          <div className={cn(css.col, css.colRight)}>
            <span className={css.muted}>{t('card.lastSession')}</span>
            <span className={css.lastVal}>{client.lastSessionAt ? new Date(client.lastSessionAt).toLocaleDateString(tag) : t('card.never')}</span>
          </div>
        )}
      </div>

      <div className={css.actions}>
        <button 
          onClick={() => onOpen(client)}
          className={cn('btn btn-primary btn-sm', css.view)}
        >
          {t('card.viewChart')}
        </button>
        <button 
          onClick={() => onEdit(client)}
          className={cn('btn btn-secondary btn-sm', css.icon)}
          title={t('card.editTitle')}
        >
          ✎
        </button>
        <button 
          onClick={() => setShowNotes(!showNotes)}
          className={cn('btn btn-secondary btn-sm', css.icon)}
          title={t('card.notesTitle')}
        >
          {client.notes.length} 
        </button>
        <button 
          onClick={() => onDelete(client._id)}
          className={cn('btn btn-ghost btn-sm', css.icon, css.delete)}
          title={t('card.deleteTitle')}
        >
          
        </button>
      </div>

      {showNotes && (
        <div className={css.drawer}>
          <div className={css.tabs}>
            <button 
              onClick={() => setActiveTab('notes')}
              className={cn(css.tab, activeTab === 'notes' && css.tabOn)}
            >
              {t('card.sessionLogs', { count: client.notes.length })}
            </button>
            <button 
              onClick={() => setActiveTab('remedies')}
              className={cn(css.tab, activeTab === 'remedies' && css.tabOn)}
            >
              {t('card.remedies', { count: client.remedies.length })}
            </button>
            <button 
              onClick={() => setActiveTab('finance')}
              className={cn(css.tab, activeTab === 'finance' && css.tabOn)}
            >
              {t('card.finance')}
            </button>
          </div>

          {activeTab === 'finance' ? (
            <ClientFinance
              client={client}
              busy={submitting}
              onAddRemedy={title => { change({ kind: 'remedy', title, status: 'suggested' }).then(() => setActiveTab('remedies')).catch(() => {}) }}
            />
          ) : activeTab === 'notes' ? (
            <div className={css.pane}>
              <div className={css.form}>
                <input 
                  className={cn('input', css.field)}
                  placeholder={t('card.notePh')} 
                  value={newNote}
                  onChange={(e) => setNewNote(e.target.value)}
                />
                <button 
                  onClick={handleAddNote}
                  disabled={submitting}
                  className="btn btn-primary btn-xs"
                >
                  {t('card.save')}
                </button>
              </div>
              <div className={css.list}>
                {client.notes.slice().reverse().map((n, idx) => (
                  <div key={idx} className={css.entry}>
                    <div className={css.muted}>{new Date(n.createdAt).toLocaleDateString(tag)}</div>
                    <div>{n.content}</div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className={css.pane}>
              <div className={css.form}>
                <input 
                  className={cn('input', css.field)}
                  placeholder={t('card.remedyPh')} 
                  value={newRemedy.title}
                  onChange={(e) => setNewRemedy({...newRemedy, title: e.target.value})}
                />
                <button 
                  onClick={handleAddRemedy}
                  disabled={submitting}
                  className="btn btn-primary btn-xs"
                >
                  {t('card.add')}
                </button>
              </div>
              <div className={css.list}>
                {client.remedies.slice().reverse().map((r, idx) => (
                  <div key={idx} className={cn(css.entry, css.remedy)}>
                    <div>
                      <div className={css.remedyTitle}>{r.title}</div>
                      <div className={css.muted}>{new Date(r.prescribedAt).toLocaleDateString(tag)}</div>
                    </div>
                    <button 
                      onClick={() => handleCycleRemedyStatus(r._id!, r.status)}
                      disabled={submitting}
                      className={cn('badge', css.status, r.status === 'completed' && css.statusDone)}
                    >
                      {t(`card.remedyStatus.${r.status}`)}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
