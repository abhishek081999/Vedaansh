'use client'
// Account page state: profile form, preferences, branding, billing actions.
import { DEFAULT_AYANAMSHA } from '@/types/astrology'
import { useRouter } from '@/i18n/navigation'
import { useEffect, useMemo, useState } from 'react'
import { useSession, signOut } from 'next-auth/react'
import { useSearchParams } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { useChartStyle } from '@/components/providers/ChartStyleProvider'
import { useLang } from '@/i18n/useLang'
import { ApiError, apiFetch, apiFetchResponse } from '@/lib/query/api'
import { useAccountQuery, useCancelRenewal, useSaveAccount, useSubscriptionQuery, type UserPrefs } from '@/features/account/queries'
import { AccountTabId } from './accountShared'

export function useAccountPage() {

  const t = useTranslations('account')
  const { tag } = useLang()
  const { data: session, status, update } = useSession()
  const router = useRouter()
  const searchParams = useSearchParams()

  const { setChartStyle } = useChartStyle()
  const signedIn = status === 'authenticated'
  const accountQuery = useAccountQuery(signedIn)
  const subscriptionQuery = useSubscriptionQuery(signedIn)
  const saveAccount = useSaveAccount()
  const cancelRenewalMutation = useCancelRenewal()
  const user = accountQuery.data?.user ?? null
  const personalChart = accountQuery.data?.personalChart ?? null
  const hasPassword = accountQuery.data?.hasPassword ?? false
  const billingInfo = subscriptionQuery.data ?? null
  const billingLoading = subscriptionQuery.isFetching
  const loading = accountQuery.isPending && !accountQuery.isError
  const saving = saveAccount.isPending
  const cancelLoading = cancelRenewalMutation.isPending

  // Editable copies of the loaded values, filled once when the account first loads.
  const [prefs,         setPrefs]         = useState<UserPrefs | null>(null)
  const [name,          setName]          = useState('')
  const [brandName,     setBrandName]     = useState('')
  const [brandLogo,     setBrandLogo]     = useState('')
  const [formFilled,    setFormFilled]    = useState(false)
  if (user && !formFilled) {
    setFormFilled(true)
    setName(user.name ?? '')
    setBrandName(user.brandName ?? '')
    setBrandLogo(user.brandLogo ?? '')
    setPrefs(user.preferences ?? {
      defaultAyanamsha:   DEFAULT_AYANAMSHA,
      defaultChartStyle:  'south',
      defaultHouseSystem: 'whole_sign',
      defaultNodeMode:    'true',
      karakaScheme:       7,
      showDegrees:        false,
      showNakshatra:      false,
      showKaraka:         false,
    })
  }
  const [saved,         setSaved]         = useState(false)
  const [saveFailed,    setSaveFailed]    = useState<null | 'logo' | 'other'>(null)
  const [prefsDirty,    setPrefsDirty]    = useState(false)
  const [upgradeMsg,    setUpgradeMsg]    = useState<string | null>(null)
  const [exportLoading,  setExportLoading]  = useState(false)
  const [deletePhrase,   setDeletePhrase]   = useState('')
  const [deletePassword, setDeletePassword] = useState('')
  const [deleteLoading,  setDeleteLoading]  = useState(false)
  const [deleteError,    setDeleteError]    = useState<string | null>(null)
  const [activeTab, setActiveTab] = useState<AccountTabId>('profile')

  const accountTabs = useMemo(() => {
    const tabs: { id: AccountTabId; label: string; icon: string }[] = [
      { id: 'profile', label: t('tabs.profile'), icon: '' },
    ]
    if (user?.plan === 'platinum') {
      tabs.push({ id: 'branding', label: t('tabs.branding'), icon: '' })
    }
    tabs.push(
      { id: 'birth', label: t('tabs.birth'), icon: '' },
      { id: 'preferences', label: t('tabs.preferences'), icon: '' },
      { id: 'billing', label: t('tabs.billing'), icon: '' },
    )
    return tabs
  }, [user?.plan, t])

  useEffect(() => {
    const ids = accountTabs.map((tab) => tab.id)
    if (!ids.includes(activeTab)) setActiveTab('profile')
  }, [accountTabs, activeTab])

  // ── Refresh plan from DB after payment redirect ───────────
  useEffect(() => {
    if (status !== 'authenticated') return
    if (searchParams.get('upgraded') !== '1') return

    // Fetch current plan from DB (webhook/verify already wrote it)
    apiFetch('/api/auth/refresh-plan')
      .then(async data => {
        if (data.success && data.plan) {
          // Update the NextAuth JWT token with the new plan
          await update({ plan: data.plan })
          const planKey = data.plan === 'gold' || data.plan === 'platinum' ? data.plan : 'free'
          setUpgradeMsg(t('upgradeFlash', { plan: t(`plans.${planKey}`) }))
          // Remove the query param without full reload
          router.replace('/account', { scroll: false })
        }
      })
      .catch(() => {/* ignore — user can re-login to refresh */})
  }, [status, searchParams, update, router, t])

  useEffect(() => {
    if (status === 'unauthenticated') router.push('/login')
  }, [status, router])

  async function cancelRenewal() {
    if (!confirm(t('billing.cancelConfirm'))) return
    try {
      await cancelRenewalMutation.mutateAsync()
    } catch (e) {
      alert((e instanceof Error && e.message) || t('billing.cancelFailed'))
    }
  }

  async function downloadExport() {
    setExportLoading(true)
    try {
      const res = await apiFetchResponse('/api/user/export')
      const blob = await res.blob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `vedaansh-export-${Date.now()}.json`
      a.click()
      URL.revokeObjectURL(url)
    } catch (e) {
      alert(e instanceof Error ? e.message : t('billing.exportFailed'))
    } finally {
      setExportLoading(false)
    }
  }

  async function deleteAccount() {
    setDeleteError(null)
    if (deletePhrase !== 'DELETE') {
      setDeleteError(t('billing.deleteTypeError'))
      return
    }
    if (!confirm(t('billing.deleteConfirm'))) return
    setDeleteLoading(true)
    try {
      const res = await apiFetchResponse('/api/user/account', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          confirmPhrase: 'DELETE',
          password: deletePassword || undefined,
        }),
      })
      const data = await res.json()
      if (!data.success) {
        setDeleteError(data.error ?? t('billing.deleteFailed'))
        return
      }
      await signOut({ callbackUrl: '/' })
    } finally {
      setDeleteLoading(false)
    }
  }

  function updatePref<K extends keyof UserPrefs>(key: K, value: UserPrefs[K]) {
    setPrefs(p => p ? { ...p, [key]: value } : p)
    setPrefsDirty(true)
  }

  async function savePreferences() {
    if (!prefs) return
    setSaveFailed(null)
    try {
      await saveAccount.mutateAsync({ ...prefs, name, brandName, brandLogo })
    } catch (e) {
      setSaveFailed(e instanceof ApiError && e.body?.code === 'invalid_logo' ? 'logo' : 'other')
      return
    }
    setSaved(true)
    setPrefsDirty(false)
    setTimeout(() => setSaved(false), 2500)
  }

  const quickLinks = useMemo(() => {
    const items: Array<{ href?: string; icon: string; label: string; sub: string }> = [
      { href: '/my/charts', icon: '', label: t('quick.charts'), sub: t('quick.chartsSub') },
      { href: '/?new=true', icon: '✦', label: t('quick.newChart'), sub: t('quick.newChartSub') },
      { href: '/panchang', icon: '', label: t('quick.panchang'), sub: t('quick.panchangSub') },
      { href: '/muhurta', icon: '', label: t('quick.muhurta'), sub: t('quick.muhurtaSub') },
    ]
    if (user?.plan === 'free') {
      items.push({ href: '/pricing', icon: '', label: t('quick.upgrade'), sub: t('quick.upgradeSub') })
    }
    if (user?.role === 'admin') {
      items.push({ href: '/admin', icon: '', label: t('quick.admin'), sub: t('quick.adminSub') })
    }
    return items
  }, [user, t])

  const initials = (user?.name ?? '?').slice(0, 2).toUpperCase()

  return {
    t,
    tag,
    session,
    status,
    update,
    router,
    searchParams,
    setChartStyle,
    signedIn,
    accountQuery,
    subscriptionQuery,
    saveAccount,
    cancelRenewalMutation,
    user,
    personalChart,
    hasPassword,
    billingInfo,
    billingLoading,
    loading,
    saving,
    cancelLoading,
    prefs,
    setPrefs,
    name,
    setName,
    brandName,
    setBrandName,
    brandLogo,
    setBrandLogo,
    formFilled,
    setFormFilled,
    saved,
    setSaved,
    saveFailed,
    setSaveFailed,
    prefsDirty,
    setPrefsDirty,
    upgradeMsg,
    setUpgradeMsg,
    exportLoading,
    setExportLoading,
    deletePhrase,
    setDeletePhrase,
    deletePassword,
    setDeletePassword,
    deleteLoading,
    setDeleteLoading,
    deleteError,
    setDeleteError,
    activeTab,
    setActiveTab,
    accountTabs,
    cancelRenewal,
    downloadExport,
    deleteAccount,
    updatePref,
    savePreferences,
    quickLinks,
    initials,
  }
}

export type AccountPageState = ReturnType<typeof useAccountPage>
