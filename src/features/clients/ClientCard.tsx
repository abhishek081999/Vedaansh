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
import { interactiveTransition } from '@/lib/ui/transitions'
import { useUpdateClient, type ClientChange } from '@/features/clients/queries'
import type { Client, RemedyStatus } from '@/features/clients/types'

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
  const [activeTab, setActiveTab] = useState<'notes' | 'remedies'>('notes')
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

  return (
    <div style={{
      background: 'var(--surface-1)',
      border: '1px solid var(--border)',
      borderRadius: 'var(--r-xl)',
      padding: '1.25rem',
      display: 'flex', flexDirection: 'column', gap: '0.75rem',
      transition: interactiveTransition('0.2s cubic-bezier(0.4, 0, 0.2, 1)'),
      position: 'relative',
      overflow: 'hidden'
    }}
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
      <div style={{ display: 'flex', flexDirection: isMobile ? 'column' : 'row', alignItems: isMobile ? 'flex-start' : 'flex-start', justifyContent: 'space-between', gap: isMobile ? '0.75rem' : '0' }}>
        <div style={{ flex: 1 }}>
          <h3 style={{ 
            fontFamily: 'var(--font-display)', fontSize: isMobile ? '1.1rem' : '1.15rem', fontWeight: 600,
            color: 'var(--text-primary)', marginBottom: '0.15rem'
          }}>
            {client.name}
          </h3>
          <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap', alignItems: 'center' }}>
            {client.tags.map(tagLabel => (
              <span key={tagLabel} className="badge" style={{ 
                fontSize: '0.62rem', padding: '0.1rem 0.45rem', 
                background: 'rgba(201,168,76,0.06)', color: 'var(--gold)',
                border: '1px solid rgba(201,168,76,0.12)',
                display: 'flex', alignItems: 'center', gap: '0.2rem'
              }}>
                {tagLabel}
                <button 
                  onClick={() => handleRemoveTag(tagLabel)}
                  style={{ background: 'none', border: 'none', color: 'inherit', cursor: 'pointer', padding: 0 }}
                >
                  ×
                </button>
              </span>
            ))}
            <button 
              className="btn btn-ghost btn-xs" 
              style={{ fontSize: '0.6rem', padding: '0 0.3rem' }}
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
        <div style={{ 
          textAlign: isMobile ? 'left' : 'right', 
          display: 'flex', 
          flexDirection: isMobile ? 'row' : 'column', 
          gap: isMobile ? '1.5rem' : '0.3rem', 
          width: isMobile ? '100%' : 90,
          alignItems: isMobile ? 'center' : 'flex-end'
        }}>
          {client.followUpAt && (
             <div style={{ marginBottom: isMobile ? '0' : '0.2rem' }}>
                <div style={{ fontSize: '0.55rem', color: 'var(--rose)', textTransform: 'none', fontWeight: 600 }}>{t('card.followUp')}</div>
                <div style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                  {new Date(client.followUpAt).toLocaleDateString(tag, { month: 'short', day: 'numeric' })}
                </div>
             </div>
          )}
          <div style={{ flex: isMobile ? 1 : 'none', display: 'flex', flexDirection: 'column', alignItems: isMobile ? 'flex-start' : 'flex-end', gap: '0.1rem' }}>
            <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)', textTransform: 'none', letterSpacing: 0, fontWeight: 600 }}>{t('card.dasha')}</div>
            <div style={{ display: 'flex', gap: '0.25rem', alignItems: 'center', justifyContent: isMobile ? 'flex-start' : 'flex-end', fontFamily: 'var(--font-mono)', fontSize: '0.92rem', color: 'var(--gold)' }}>
              <span style={{ fontWeight: 600 }}>{dashaParts[0]}</span>
              <span style={{ opacity: 0.4 }}>/</span>
              <span style={{ fontWeight: 400 }}>{dashaParts[1]}</span>
            </div>
            <div style={{ height: '3px', width: '100%', minWidth: 60, background: 'var(--border-soft)', borderRadius: '2px', overflow: 'hidden', marginTop: '0.2rem' }}>
              <div style={{ height: '100%', width: `${dashaPct}%`, background: 'var(--gold)', transition: 'width 1s ease' }} />
            </div>
          </div>
        </div>
      </div>


      {/* Dasha Transition Alert */}
      {client.dashaAlert && (
        <div style={{
          padding: '0.6rem 0.8rem',
          borderRadius: 'var(--r-lg)',
          background: client.dashaAlert.type === 'MD_CHANGE' ? 'rgba(239,68,68,0.1)' : 'rgba(245,158,11,0.08)',
          border: `1px solid ${client.dashaAlert.type === 'MD_CHANGE' ? 'rgba(239,68,68,0.3)' : 'rgba(245,158,11,0.25)'}`,
          display: 'flex', alignItems: 'center', gap: '0.5rem',
          marginTop: '0.2rem'
        }}>
          <AlertTriangle size={16} strokeWidth={1.5} color={client.dashaAlert.type === 'MD_CHANGE' ? '#ef4444' : '#f59e0b'} aria-hidden />
          <div style={{ fontSize: '0.72rem', color: client.dashaAlert.type === 'MD_CHANGE' ? '#ef4444' : '#f59e0b', fontWeight: 600 }}>
            {t(client.dashaAlert.type === 'MD_CHANGE' ? 'card.mdShift' : 'card.adShift', {
              lord: client.dashaAlert.lord,
              days: Math.floor((new Date(client.dashaAlert.date).getTime() - Date.now()) / (24 * 60 * 60 * 1000)),
            })}
          </div>
        </div>
      )}

      <div style={{ 
        height: '1px', background: 'linear-gradient(90deg, var(--border-soft), transparent)', 
        margin: '0.25rem 0'
      }} />

      <div style={{ 
        display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1.2fr 1fr', gap: isMobile ? '1rem' : '0.75rem',
        fontSize: '0.75rem', color: 'var(--text-secondary)'
      }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem' }}>
          <span style={{ color: 'var(--text-muted)', fontSize: '0.65rem' }}>{t('card.location')}</span>
          <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {client.birthPlace}
          </span>
          <span style={{ color: 'var(--text-muted)', fontSize: '0.65rem', marginTop: isMobile ? '0.25rem' : '0.4rem' }}>{t('card.birthInfo')}</span>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.7rem' }}>
            {new Date(client.birthDate).toLocaleDateString(tag, { day:'2-digit', month:'short', year:'numeric' })} {isMobile ? '' : <br/>} | {client.birthTime.slice(0, 5)}
          </span>
        </div>
        {!isMobile && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem', textAlign: 'right', justifyContent: 'flex-start' }}>
            <span style={{ color: 'var(--text-muted)', fontSize: '0.65rem' }}>{t('card.lastSession')}</span>
            <span style={{ fontWeight: 500 }}>{client.lastSessionAt ? new Date(client.lastSessionAt).toLocaleDateString(tag) : t('card.never')}</span>
          </div>
        )}
      </div>

      <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem' }}>
        <button 
          onClick={() => onOpen(client)}
          className="btn btn-primary btn-sm"
          style={{ flex: 1, borderRadius: 'var(--r-md)', fontSize: '0.75rem' }}
        >
          {t('card.viewChart')}
        </button>
        <button 
          onClick={() => onEdit(client)}
          className="btn btn-secondary btn-sm"
          style={{ borderRadius: 'var(--r-md)', padding: '0 0.75rem' }}
          title={t('card.editTitle')}
        >
          ✎
        </button>
        <button 
          onClick={() => setShowNotes(!showNotes)}
          className="btn btn-secondary btn-sm"
          style={{ borderRadius: 'var(--r-md)', padding: '0 0.75rem' }}
          title={t('card.notesTitle')}
        >
          {client.notes.length} 
        </button>
        <button 
          onClick={() => onDelete(client._id)}
          className="btn btn-ghost btn-sm"
          style={{ borderRadius: 'var(--r-md)', padding: '0 0.75rem', color: 'var(--rose)' }}
          title={t('card.deleteTitle')}
        >
          
        </button>
      </div>

      {showNotes && (
        <div style={{ 
          marginTop: '0.5rem', padding: '0.75rem', background: 'var(--surface-2)',
          borderRadius: 'var(--r-lg)', fontSize: '0.78rem'
        }}>
          <div style={{ display: 'flex', gap: '1rem', borderBottom: '1px solid var(--border-soft)', marginBottom: '0.75rem' }}>
            <button 
              onClick={() => setActiveTab('notes')}
              style={{ 
                padding: '0.3rem 0', borderBottom: activeTab === 'notes' ? '2px solid var(--gold)' : 'none',
                background: 'none', borderLeft: 'none', borderRight: 'none', borderTop: 'none',
                color: activeTab === 'notes' ? 'var(--text-primary)' : 'var(--text-muted)',
                fontSize: '0.72rem', fontWeight: 600, cursor: 'pointer'
              }}
            >
              {t('card.sessionLogs', { count: client.notes.length })}
            </button>
            <button 
              onClick={() => setActiveTab('remedies')}
              style={{ 
                padding: '0.3rem 0', borderBottom: activeTab === 'remedies' ? '2px solid var(--gold)' : 'none',
                background: 'none', borderLeft: 'none', borderRight: 'none', borderTop: 'none',
                color: activeTab === 'remedies' ? 'var(--text-primary)' : 'var(--text-muted)',
                fontSize: '0.72rem', fontWeight: 600, cursor: 'pointer'
              }}
            >
              {t('card.remedies', { count: client.remedies.length })}
            </button>
          </div>

          {activeTab === 'notes' ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              <div style={{ display: 'flex', gap: '0.4rem' }}>
                <input 
                  className="input" 
                  placeholder={t('card.notePh')} 
                  value={newNote}
                  onChange={(e) => setNewNote(e.target.value)}
                  style={{ fontSize: '0.75rem', height: '2rem' }}
                />
                <button 
                  onClick={handleAddNote}
                  disabled={submitting}
                  className="btn btn-primary btn-xs"
                >
                  {t('card.save')}
                </button>
              </div>
              <div style={{ maxHeight: 150, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                {client.notes.slice().reverse().map((n, idx) => (
                  <div key={idx} style={{ padding: '0.4rem', background: 'var(--surface-1)', borderRadius: 'var(--r-md)' }}>
                    <div style={{ color: 'var(--text-muted)', fontSize: '0.65rem' }}>{new Date(n.createdAt).toLocaleDateString(tag)}</div>
                    <div>{n.content}</div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              <div style={{ display: 'flex', gap: '0.4rem' }}>
                <input 
                  className="input" 
                  placeholder={t('card.remedyPh')} 
                  value={newRemedy.title}
                  onChange={(e) => setNewRemedy({...newRemedy, title: e.target.value})}
                  style={{ fontSize: '0.75rem', height: '2rem' }}
                />
                <button 
                  onClick={handleAddRemedy}
                  disabled={submitting}
                  className="btn btn-primary btn-xs"
                >
                  {t('card.add')}
                </button>
              </div>
              <div style={{ maxHeight: 150, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                {client.remedies.slice().reverse().map((r, idx) => (
                  <div key={idx} style={{ 
                    padding: '0.4rem', background: 'var(--surface-1)', borderRadius: 'var(--r-md)',
                    display: 'flex', justifyContent: 'space-between', alignItems: 'center'
                  }}>
                    <div>
                      <div style={{ fontWeight: 600 }}>{r.title}</div>
                      <div style={{ color: 'var(--text-muted)', fontSize: '0.65rem' }}>{new Date(r.prescribedAt).toLocaleDateString(tag)}</div>
                    </div>
                    <button 
                      onClick={() => handleCycleRemedyStatus(r._id!, r.status)}
                      disabled={submitting}
                      className="badge" 
                      style={{ 
                        fontSize: '0.6rem', opacity: 0.8, cursor: 'pointer', border: 'none',
                        background: r.status === 'completed' ? 'var(--teal-soft)' : 'var(--surface-3)'
                      }}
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
