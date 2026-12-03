'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/clients/ClientsPage.tsx
//  Client CRM dashboard (Platinum). Data: src/features/clients/queries.ts
// ─────────────────────────────────────────────────────────────

import React, { useEffect, useMemo, useState } from 'react'
import { AlertTriangle } from 'lucide-react'
import { useSession } from 'next-auth/react'
import { useTranslations } from 'next-intl'
import { Link, useRouter } from '@/i18n/navigation'
import { useLang } from '@/i18n/useLang'
import { useAppLayout } from '@/components/providers/LayoutProvider'
import { useChart } from '@/components/providers/ChartProvider'
import { BirthForm } from '@/components/ui/BirthForm'
import { BREAKPOINTS } from '@/lib/ui/breakpoints'
import { ApiError } from '@/lib/query/api'
import { ClientCard } from '@/features/clients/ClientCard'
import { useAddClient, useClientsQuery, useDeleteClient, useUpdateClient } from '@/features/clients/queries'
import type { Client, ClientBirth } from '@/features/clients/types'
import type { ChartOutput } from '@/types/astrology'

/** Birth details of a chart from BirthForm. */
const birthOf = ({ meta }: ChartOutput): ClientBirth => ({
  name:       meta.name,
  birthDate:  meta.birthDate,
  birthTime:  meta.birthTime,
  birthPlace: meta.birthPlace,
  latitude:   meta.latitude,
  longitude:  meta.longitude,
  timezone:   meta.timezone,
})

export function ClientsPage() {
  const t = useTranslations('clients')
  const { tag } = useLang()
  const { status } = useSession()
  const router = useRouter()
  const { setActiveTab } = useAppLayout()
  const { setChart } = useChart()

  const [search, setSearch] = useState('')
  const [showAddModal, setShowAddModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [editingClient, setEditingClient] = useState<Client | null>(null)
  const [calculating, setCalculating] = useState(false)
  const [isMobile, setIsMobile] = useState(false)

  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < BREAKPOINTS.lg)
    check()
    window.addEventListener('resize', check)
    return () => window.removeEventListener('resize', check)
  }, [])

  const clientsQuery = useClientsQuery(status === 'authenticated')
  const clients = useMemo(() => clientsQuery.data ?? [], [clientsQuery.data])
  const loading = status === 'loading' || clientsQuery.isPending
  const error = clientsQuery.error instanceof ApiError && clientsQuery.error.status === 403
    ? 'PLATINUM_REQUIRED'
    : clientsQuery.error ? clientsQuery.error.message || t('errors.fetchFailed') : null
  const addClient = useAddClient()
  const updateClient = useUpdateClient()
  const deleteClient = useDeleteClient()
  const adding = calculating || addClient.isPending || updateClient.isPending

  async function handleQuickAdd(data: ChartOutput) {
    try {
      await addClient.mutateAsync(birthOf(data))
      setShowAddModal(false)
    } catch (e) {
      alert((e instanceof Error && e.message) || t('errors.addFailed'))
    }
  }

  async function handleSaveEdit(data: ChartOutput) {
    if (!editingClient) return
    try {
      await updateClient.mutateAsync({ id: editingClient._id, change: { kind: 'patch', patch: birthOf(data) } })
      setShowEditModal(false)
    } catch (e) {
      alert((e instanceof Error && e.message) || t('errors.updateFailed'))
    }
  }

  function handleDeleteClient(id: string) {
    if (!confirm(t('confirmDelete'))) return
    deleteClient.mutate(id, { onError: e => console.error('Delete failed', e) })
  }

  useEffect(() => {
    if (status === 'unauthenticated') router.push('/login?callbackUrl=/clients')
  }, [status, router])

  const filteredClients = useMemo(() => {
    const q = search.toLowerCase()
    return clients.filter(c => 
      c.name.toLowerCase().includes(q) ||
      c.tags.some(tagName => tagName.toLowerCase().includes(q)) ||
      c.notes.some(n => n.content.toLowerCase().includes(q)) ||
      (c.email && c.email.toLowerCase().includes(q))
    )
  }, [clients, search])


  const stats = useMemo(() => {
    return {
      total: clients.length,
      active: clients.filter(c => c.status === 'active').length,
      prospects: clients.filter(c => c.status === 'prospective').length
    }
  }, [clients])

  const transitioning = useMemo(() => {
    return clients.filter(c => !!c.dashaAlert).sort((a,b) => (a.dashaAlert?.date || '0') > (b.dashaAlert?.date || '0') ? 1 : -1)
  }, [clients])

  const sortedBySession = useMemo(() => {
    return [...clients].sort((a,b) => (b.lastSessionAt || '0') > (a.lastSessionAt || '0') ? 1 : -1).slice(0, 5)
  }, [clients])

  async function handleOpenClient(c: Client) {
    setActiveTab('dashboard')
    try {
      const res = await fetch('/api/chart/calculate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: c.name,
          birthDate: c.birthDate,
          birthTime: c.birthTime,
          birthPlace: c.birthPlace,
          latitude: c.latitude,
          longitude: c.longitude,
          timezone: c.timezone,
          gender: 'male',
          _t: Date.now(),
        }),
      })
      const json = await res.json()
      if (!json.success) return

      setChart(json.data)
      const params = new URLSearchParams({
        name:       c.name,
        birthDate:  c.birthDate,
        birthTime:  c.birthTime,
        birthPlace: c.birthPlace,
        lat:        c.latitude.toString(),
        lng:        c.longitude.toString(),
        tz:         c.timezone,
      })
      router.push(`/?${params.toString()}`)
    } catch (e) {
      console.error('Open client chart failed', e)
    }
  }

  if (error === 'PLATINUM_REQUIRED') {
    return (
      <main style={{ maxWidth: 800, margin: '8rem auto', textAlign: 'center', padding: '2rem' }}>
        <h1 style={{ fontSize: '3rem', marginBottom: '1rem' }}></h1>
        <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '2rem', marginBottom: '1rem' }}>
          {t('gate.title')}
        </h2>
        <p style={{ color: 'var(--text-secondary)', marginBottom: '2rem', fontSize: '1.2rem' }}>
          {t('gate.body')}
        </p>
        <Link href="/pricing" className="btn btn-primary btn-lg">{t('gate.cta')}</Link>
      </main>
    )
  }

  return (
    <main style={{ maxWidth: 1200, width: '100%', margin: '0 auto', padding: isMobile ? '1.5rem 1rem' : '2.5rem 1.5rem' }}>
      
      {/* Header */}
      <div style={{ 
        display: 'flex', justifyContent: 'space-between', alignItems: isMobile ? 'flex-start' : 'flex-end', 
        marginBottom: isMobile ? '1.5rem' : '2rem', flexWrap: 'wrap', gap: '1rem' 
      }}>
        <div style={{ flex: isMobile ? '1 1 100%' : 'none' }}>
          <h1 style={{ 
            fontFamily: 'var(--font-display)', fontSize: isMobile ? '1.8rem' : '2.5rem', fontWeight: 600,
            color: 'var(--text-primary)', letterSpacing: '-0.02em', marginBottom: '0.2rem', lineHeight: 1.1
          }}>
            {t('header.title')} <span style={{ color: 'var(--gold)' }}>{t('header.titleHighlight')}</span>
          </h1>
          <p style={{ color: 'var(--text-muted)', fontSize: isMobile ? '0.85rem' : '0.95rem' }}>
            {t('header.subtitle')}
          </p>

        </div>
        <div style={{ display: 'flex', gap: '0.75rem', width: isMobile ? '100%' : 'auto' }}>
          <button onClick={() => setShowAddModal(true)} className="btn btn-primary" style={{ flex: isMobile ? 1 : 'none' }}>{t('header.add')}</button>
          {!isMobile && <Link href="/" className="btn btn-secondary">{t('header.calculator')}</Link>}
        </div>
      </div>

      {/* Stats Summary */}
      <div style={{ 
        display: 'grid', gridTemplateColumns: isMobile ? 'repeat(auto-fit, minmax(140px, 1fr))' : 'repeat(auto-fit, minmax(200px, 1fr))', 
        gap: isMobile ? '0.75rem' : '1rem', marginBottom: isMobile ? '1.5rem' : '2.5rem' 
      }}>
        {[
          { label: t('stats.total'), value: stats.total, color: 'var(--gold)' },
          { label: t('stats.active'), value: stats.active, color: 'var(--teal)' },
          { label: t('stats.prospects'), value: stats.prospects, color: 'var(--accent)' }
        ].map((s, i) => (
          <div key={i} style={{ 
            background: 'var(--surface-2)', padding: isMobile ? '1rem' : '1.5rem', borderRadius: 'var(--r-xl)',
            border: '1px solid var(--border)', display: 'flex', flexDirection: 'column', gap: '0.15rem'
          }}>
            <span style={{ fontSize: isMobile ? '0.7rem' : '0.8rem', color: 'var(--text-muted)', fontWeight: 600 }}>{s.label}</span>
            <span style={{ fontSize: isMobile ? '1.5rem' : '2rem', fontWeight: 600, color: s.color }}>{s.value}</span>
          </div>
        ))}
      </div>

      <div className="clients-shell-grid">
        
        {/* Main List */}
        <section>
          <div style={{ marginBottom: '1.5rem', display: 'flex', gap: '0.75rem' }}>
            <input 
              className="input"
              placeholder={t('filterPh')}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ flex: 1 }}
            />
          </div>

          {loading ? (
             <div style={{ padding: '6rem', textAlign: 'center' }}>
                <div className="spin-loader" style={{ width: 40, height: 40, margin: '0 auto' }} />
             </div>
          ) : filteredClients.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '6rem 2rem', background: 'var(--surface-1)', borderRadius: 'var(--r-xl)', border: '1px dashed var(--border)' }}>
              <p style={{ color: 'var(--text-secondary)', fontSize: '1.1rem' }}>
                {search ? t('emptyFilter') : t('emptyLibrary')}
              </p>
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : 'repeat(auto-fill, minmax(320px, 1fr))', gap: '1.25rem' }}>
              {filteredClients.map(c => (
                <ClientCard 
                  key={c._id} 
                  client={c} 
                  onOpen={handleOpenClient}
                  onEdit={(c) => {
                    setEditingClient(c)
                    setShowEditModal(true)
                  }}
                  onDelete={handleDeleteClient}
                />
              ))}
            </div>
          )}
        </section>

        {/* Sidebar: Recent Activity + Dasha Alerts */}
        <aside style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          
          {transitioning.length > 0 && (
            <div style={{ 
              padding: '1.5rem', borderRadius: 'var(--r-xl)',
              background: 'rgba(239,68,68,0.05)', border: '1px solid rgba(239,68,68,0.15)',
              display: 'flex', flexDirection: 'column', gap: '1rem'
            }}>
              <h4 style={{ 
                fontFamily: 'var(--font-display)', fontSize: '0.9rem', fontWeight: 600, 
                color: 'var(--rose)', display: 'flex', alignItems: 'center', gap: '0.4rem'
              }}>
                {t('alerts.title', { count: transitioning.length })}
              </h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
                {transitioning.map(c => (
                  <div key={c._id} style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <div style={{ 
                      width: 28, height: 28, borderRadius: '50%', background: c.dashaAlert?.type === 'MD_CHANGE' ? '#ef4444' : '#f59e0b',
                      fontSize: '0.7rem', fontWeight: 600, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff'
                    }}>
                      {c.name[0]}
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: '0.82rem', fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{c.name}</div>
                      <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>{t(c.dashaAlert?.type === 'MD_CHANGE' ? 'alerts.major' : 'alerts.sub')} {t('alerts.shift', { lord: c.dashaAlert?.lord ?? '' })}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div style={{ 
            background: 'var(--surface-1)', border: '1px solid var(--border)', 
            borderRadius: 'var(--r-xl)', padding: '1.5rem' 
          }}>
            <h4 style={{ 
              fontFamily: 'var(--font-display)', fontSize: '1rem', fontWeight: 600, 
              color: 'var(--text-primary)', marginBottom: '1rem' 
            }}>
              {t('sessions.title')}
            </h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {sortedBySession.filter(c => c.lastSessionAt).length === 0 ? (
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{t('sessions.none')}</div>
              ) : (
                sortedBySession.filter(c => c.lastSessionAt).map(c => (
                  <div key={c._id} style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <div style={{ 
                      width: 32, height: 32, borderRadius: '50%', background: 'var(--gold)',
                      fontSize: '0.75rem', fontWeight: 600, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#000'
                    }}>
                      {c.name[0]}
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: '0.85rem', fontWeight: 500, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{c.name}</div>
                      <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{new Date(c.lastSessionAt!).toLocaleDateString(tag)}</div>
                    </div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--gold-soft)', fontWeight: 600 }}>{c.activeDasha}</div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div style={{ 
            background: 'linear-gradient(135deg, rgba(201,168,76,0.1), transparent)', 
            border: '1px solid rgba(201,168,76,0.2)', 
            borderRadius: 'var(--r-xl)', padding: '1.5rem' 
          }}>
            <h4 style={{ 
              fontFamily: 'var(--font-display)', fontSize: '0.9rem', fontWeight: 600, 
              color: 'var(--gold)', marginBottom: '0.5rem' 
            }}>
              {t('perk.title')}
            </h4>
            <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
              {t.rich('perk.body', { b: (chunks) => <strong>{chunks}</strong> })}
            </p>
          </div>
        </aside>

      </div>

      {/* Quick Add Modal */}
      {showAddModal && (
        <div className="clients-modal-shell">
          <div className="clients-modal-card">
            <button 
              onClick={() => setShowAddModal(false)}
              style={{ position: 'absolute', top: '1.25rem', right: '1.25rem', background: 'none', border: 'none', fontSize: '1.5rem', color: 'var(--text-muted)', cursor: 'pointer' }}
            >
              ×
            </button>
            <h2 style={{ fontFamily: 'var(--font-display)', marginBottom: '1.5rem' }}>{t('modal.addTitle')}</h2>
            <div style={{ maxHeight: '70vh', overflowY: 'auto', padding: '0.25rem' }}>
              <BirthForm onResult={handleQuickAdd} onLoading={setCalculating} />
            </div>
            {adding && (
              <div style={{ 
                position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.4)', 
                display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: 'inherit'
              }}>
                <div className="spin-loader" />
              </div>
            )}
          </div>
        </div>
      )}
      {showEditModal && editingClient && (
        <div className="clients-modal-shell">
          <div className="clients-modal-card">
            <button 
              onClick={() => setShowEditModal(false)}
              style={{ position: 'absolute', top: '1.25rem', right: '1.25rem', background: 'none', border: 'none', fontSize: '1.5rem', color: 'var(--text-muted)', cursor: 'pointer' }}
            >
              ×
            </button>
            <h2 style={{ fontFamily: 'var(--font-display)', marginBottom: '1.5rem' }}>{t('modal.editTitle')}</h2>
            <div style={{ maxHeight: '70vh', overflowY: 'auto', padding: '0.25rem' }}>
              <BirthForm 
                onResult={handleSaveEdit} 
                onLoading={setCalculating} 
                initialData={{
                  name:       editingClient.name,
                  birthDate:  editingClient.birthDate,
                  birthTime:  editingClient.birthTime.slice(0, 5),
                  birthPlace: editingClient.birthPlace,
                  latitude:   editingClient.latitude,
                  longitude:  editingClient.longitude,
                  timezone:   editingClient.timezone
                }}
              />
            </div>
            {adding && (
              <div style={{ 
                position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.4)', 
                display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: 'inherit'
              }}>
                <div className="spin-loader" />
              </div>
            )}
          </div>
        </div>
      )}
    </main>
  )
}
