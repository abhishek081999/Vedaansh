'use client'

import { ApiError, apiErrorMessage, apiFetch } from '@/lib/query/api'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useLang } from '@/i18n/useLang'
import { useTranslations } from 'next-intl'
import React, { useState } from 'react'
import { Trash2, Plus, MessageSquare } from 'lucide-react'
import { Spinner } from '@/components/ui/primitives/Spinner'

interface Note {
  _id: string
  content: string
  createdAt: string
}

const EMPTY_NOTES: Note[] = []

/** `hideTitle`: the parent card already shows a heading (Workspace notes card). */
export function ChartNotes({ chartId, hideTitle = false }: { chartId: string; hideTitle?: boolean }) {
  const t = useTranslations('library.notes')
  const { tag } = useLang()
  const queryClient = useQueryClient()
  const notesKey = ['chart-notes', chartId] as const
  const notesQuery = useQuery({
    queryKey: notesKey,
    queryFn: async () => (await apiFetch<{ notes: Note[] }>(`/api/chart/notes?chartId=${chartId}`)).notes,
    staleTime: 0,
  })
  const notes = notesQuery.data ?? EMPTY_NOTES
  const loading = notesQuery.isPending && !notesQuery.isError
  const setNotes = (next: Note[]) => queryClient.setQueryData(notesKey, next)
  const [newNote, setNewNote] = useState('')
  const [saving, setSaving] = useState(false)
  const [actionError, setError] = useState<string | null>(null)
  const [loadErrorDismissed, setLoadErrorDismissed] = useState(false)
  const loadError = notesQuery.isError && !loadErrorDismissed ? apiErrorMessage(notesQuery.error, t('loadFailed')) : null
  const error = actionError ?? loadError

  async function handleAdd() {
    if (!newNote.trim() || saving) return
    setSaving(true)
    setError(null)
    try {
      const json = await apiFetch<{ notes: typeof notes }>('/api/chart/notes', {
        method: 'POST',
        json: { chartId, content: newNote.trim() },
      })
      setNotes(json.notes)
      setNewNote('')
    } catch (e: unknown) {
      setError(e instanceof ApiError ? e.message : t('saveFailed'))
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(noteId: string) {
    setError(null)
    try {
      const json = await apiFetch<{ notes: typeof notes }>(
        `/api/chart/notes?chartId=${chartId}&noteId=${noteId}`,
        { method: 'DELETE' },
      )
      setNotes(json.notes)
    } catch (e: unknown) {
      setError(e instanceof ApiError ? e.message : t('deleteFailed'))
    }
  }

  return (
    <div className="space-y-3 font-display">
      {error && (
        <div className="text-[0.8rem] text-rose bg-rose/10 border border-rose/20 px-3 py-2 rounded-sm flex items-center justify-between">
          <span>{error}</span>
          <button onClick={() => { setError(null); setLoadErrorDismissed(true) }} className="opacity-50 hover:opacity-100">✕</button>
        </div>
      )}
      
      {!hideTitle && (
        <div className="flex items-center gap-2 text-gold text-[0.65rem] font-semibold opacity-80 mb-1">
          <MessageSquare className="w-3 h-3" />
          <span>{t('title')}</span>
        </div>
      )}

      {loading ? (
        <div className="flex items-center gap-2 text-[0.8rem] text-muted py-4 justify-center bg-surface-1/30 rounded border border-dashed border-border/40">
          <Spinner size={16} label={t('syncingLabel')} />
          <span>{t('syncing')}</span>
        </div>
      ) : notes.length === 0 ? (
        <div className="text-[0.8rem] text-muted opacity-60 py-8 text-center bg-surface-1/20 rounded border border-dashed border-border/40">
          {t('empty')}
        </div>
      ) : (
        <div className="flex flex-col gap-2 max-h-[220px] overflow-y-auto custom-scrollbar pr-1">
          {notes.map(note => (
            <div 
              key={note._id} 
              className="p-3 bg-surface-2 border border-border/60 rounded-sm text-[0.85rem] flex gap-3 group transition hover:border-gold/30 hover:bg-surface-3"
            >
              <div className="flex-1 whitespace-pre-wrap text-secondary leading-relaxed">{note.content}</div>
              <div className="flex flex-col items-end gap-2 shrink-0">
                <span className="text-[0.65rem] text-muted opacity-70 ">{new Date(note.createdAt).toLocaleString(tag, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}</span>
                <button
                  onClick={() => handleDelete(note._id)}
                  className="text-rose opacity-0 group-hover:opacity-60 hover:opacity-100 transition p-1 "
                  title={t('deleteTitle')}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="flex gap-2 mt-2 pt-3 border-t border-border/30">
        <textarea
          value={newNote}
          onChange={e => setNewNote(e.target.value)}
          placeholder={t('placeholder')}
          className="input flex-1 resize-none text-[0.85rem] min-h-[44px] py-2 px-3 bg-surface-1 border-border/40 focus:border-gold/50"
          onKeyDown={e => {
            if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) handleAdd()
          }}
        />
        <button
          onClick={handleAdd}
          disabled={saving || !newNote.trim()}
          className="btn btn-primary h-auto py-1.5 px-3 disabled:opacity-30 self-end transition active:scale-95"
          title={t('addTitle')}
        >
          {saving ? <Spinner size={16} label={t('savingLabel')} /> : <Plus className="w-4 h-4" />}
        </button>
      </div>
      <div className="text-[0.6rem] text-muted text-right opacity-40">
        {t.rich('hint', { kbd: (chunks) => <kbd className="font-sans">{chunks}</kbd> })}
      </div>
    </div>
  )
}
