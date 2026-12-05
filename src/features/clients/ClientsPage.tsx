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
import { BirthForm } from '@/features/charts/BirthForm'
import { BREAKPOINTS } from '@/lib/ui/breakpoints'
import { ApiError } from '@/lib/query/api'
import { useFetchCalculatedChart } from '@/features/charts/calculateQuery'
import { ClientCard } from '@/features/clients/ClientCard'
import { useAddClient, useClientsQuery, useDeleteClient, useUpdateClient } from '@/features/clients/queries'
import type { Client, ClientBirth } from '@/features/clients/types'
import type { ChartOutput } from '@/types/astrology'
import { cn } from '@/lib/ui/cn'
import css from './ClientsPage.module.css'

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
  const fetchChart = useFetchCalculatedChart()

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
      const data = await fetchChart({
          name: c.name,
          birthDate: c.birthDate,
          birthTime: c.birthTime,
          birthPlace: c.birthPlace,
          latitude: c.latitude,
          longitude: c.longitude,
          timezone: c.timezone,
          gender: 'male',
        })

      setChart(data)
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
      <main className={css.gate}>
        <h1 className={css.gateIcon}></h1>
        <h2 className={css.gateTitle}>
          {t('gate.title')}
        </h2>
        <p className={css.gateBody}>
          {t('gate.body')}
        </p>
        <Link href="/pricing" className="btn btn-primary btn-lg">{t('gate.cta')}</Link>
      </main>
    )
  }

  const modalBusy = adding && (
    <div className={css.busy}>
      <div className="spin-loader" />
    </div>
  )

  return (
    <main className={cn(css.page, isMobile && css.mobile)}>
      
      {/* Header */}
      <div className={css.header}>
        <div className={css.intro}>
          <h1 className={css.title}>
            {t('header.title')} <span className={css.highlight}>{t('header.titleHighlight')}</span>
          </h1>
          <p className={css.subtitle}>
            {t('header.subtitle')}
          </p>

        </div>
        <div className={css.headActions}>
          <button onClick={() => setShowAddModal(true)} className={cn('btn btn-primary', css.add)}>{t('header.add')}</button>
          {!isMobile && <Link href="/" className="btn btn-secondary">{t('header.calculator')}</Link>}
        </div>
      </div>

      {/* Stats Summary */}
      <div className={css.stats}>
        {[
          { label: t('stats.total'), value: stats.total, tone: css.total },
          { label: t('stats.active'), value: stats.active, tone: css.active },
          { label: t('stats.prospects'), value: stats.prospects, tone: css.prospects }
        ].map((s, i) => (
          <div key={i} className={css.stat}>
            <span className={css.statLabel}>{s.label}</span>
            <span className={cn(css.statValue, s.tone)}>{s.value}</span>
          </div>
        ))}
      </div>

      <div className="clients-shell-grid">
        
        {/* Main List */}
        <section>
          <div className={css.filter}>
            <input 
              className={cn('input', css.search)}
              placeholder={t('filterPh')}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          {loading ? (
             <div className={css.loading}>
                <div className={cn('spin-loader', css.spinner)} />
             </div>
          ) : filteredClients.length === 0 ? (
            <div className={css.empty}>
              <p className={css.emptyText}>
                {search ? t('emptyFilter') : t('emptyLibrary')}
              </p>
            </div>
          ) : (
            <div className={css.grid}>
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
        <aside className={css.aside}>
          
          {transitioning.length > 0 && (
            <div className={css.alerts}>
              <h4 className={css.alertsTitle}>
                {t('alerts.title', { count: transitioning.length })}
              </h4>
              <div className={css.alertList}>
                {transitioning.map(c => (
                  <div key={c._id} className={css.person}>
                    <div className={cn(css.dot, css.dotAlert, c.dashaAlert?.type === 'MD_CHANGE' ? css.dotMd : css.dotAd)}>
                      {c.name[0]}
                    </div>
                    <div className={css.personMain}>
                      <div className={css.personName}>{c.name}</div>
                      <div className={css.personMeta}>{t(c.dashaAlert?.type === 'MD_CHANGE' ? 'alerts.major' : 'alerts.sub')} {t('alerts.shift', { lord: c.dashaAlert?.lord ?? '' })}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className={css.box}>
            <h4 className={css.boxTitle}>
              {t('sessions.title')}
            </h4>
            <div className={css.sessionList}>
              {sortedBySession.filter(c => c.lastSessionAt).length === 0 ? (
                <div className={css.none}>{t('sessions.none')}</div>
              ) : (
                sortedBySession.filter(c => c.lastSessionAt).map(c => (
                  <div key={c._id} className={css.person}>
                    <div className={cn(css.dot, css.dotSession)}>
                      {c.name[0]}
                    </div>
                    <div className={css.personMain}>
                      <div className={cn(css.personName, css.personNameSession)}>{c.name}</div>
                      <div className={cn(css.personMeta, css.personMetaSession)}>{new Date(c.lastSessionAt!).toLocaleDateString(tag)}</div>
                    </div>
                    <div className={css.personDasha}>{c.activeDasha}</div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className={css.perk}>
            <h4 className={css.perkTitle}>
              {t('perk.title')}
            </h4>
            <p className={css.perkBody}>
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
              className={css.close}
            >
              ×
            </button>
            <h2 className={css.modalTitle}>{t('modal.addTitle')}</h2>
            <div className={css.modalBody}>
              <BirthForm onResult={handleQuickAdd} onLoading={setCalculating} />
            </div>
            {modalBusy}
          </div>
        </div>
      )}
      {showEditModal && editingClient && (
        <div className="clients-modal-shell">
          <div className="clients-modal-card">
            <button 
              onClick={() => setShowEditModal(false)}
              className={css.close}
            >
              ×
            </button>
            <h2 className={css.modalTitle}>{t('modal.editTitle')}</h2>
            <div className={css.modalBody}>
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
            {modalBusy}
          </div>
        </div>
      )}
    </main>
  )
}
