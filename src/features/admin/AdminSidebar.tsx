'use client'
import { Link, usePathname } from '@/i18n/navigation'
import { ArrowLeft, ShieldCheck, LayoutDashboard, Users, CreditCard, Receipt, Lightbulb, CircleDot, TrendingUp, ScrollText, Clapperboard, BarChart3, AlertTriangle, ShieldAlert, Layers, Mail } from 'lucide-react'
import { interactiveTransition } from '@/lib/ui/transitions'
import React from 'react'

export type AdminShellUser = { name: string | null; email: string | null }

export function AdminSidebar({ user, onClose }: { user: AdminShellUser, onClose?: () => void }) {
  const pathname = usePathname()

  const links = [
    { href: '/admin', icon: LayoutDashboard, label: 'Dashboard' },
    { href: '/admin/growth', icon: BarChart3, label: 'Growth' },
    { href: '/admin/users', icon: Users, label: 'Users' },
    { href: '/admin/usage', icon: Layers, label: 'Usage' },
    { href: '/admin/billing', icon: CreditCard, label: 'Billing' },
    { href: '/admin/payments', icon: AlertTriangle, label: 'Payments' },
    { href: '/admin/email', icon: Mail, label: 'Email' },
    { href: '/admin/payment-requests', icon: Receipt, label: 'Payment Requests' },
    { href: '/admin/feature-requests', icon: Lightbulb, label: 'Feature Requests' },
    { href: '/admin/charts', icon: CircleDot, label: 'Charts' },
    { href: '/admin/revenue', icon: TrendingUp, label: 'Revenue' },
    { href: '/admin/security', icon: ShieldAlert, label: 'Security' },
    { href: '/admin/audit', icon: ScrollText, label: 'Audit Log' },
    { href: '/admin/social', icon: Clapperboard, label: 'Social Studio' },
  ]

  return (
    <aside style={{
        width: '100%',
        height: '100%',
        background: 'var(--surface-2)',
        borderRight: '1px solid var(--border)',
        display: 'flex',
        flexDirection: 'column',
        zIndex: 100
      }}>
        <div style={{ padding: '1.5rem', borderBottom: '1px solid var(--border-soft)' }}>
          <Link href="/admin" onClick={onClose} style={{ textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <ShieldCheck size={26} strokeWidth={1.5} color="var(--gold)" aria-hidden />
            <div>
              <div style={{ fontWeight: 600, fontSize: 'var(--text-lg)', color: 'var(--text-primary)' }}>Admin</div>
              <div style={{ fontSize: 'var(--text-3xs)', color: 'var(--gold)', textTransform: 'none', fontWeight: 600 }}>Command Center</div>
            </div>
          </Link>
        </div>

        <nav style={{ flex: 1, padding: '1rem', display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
          {links.map(link => {
            const isActive = pathname === link.href || (link.href !== '/admin' && pathname.startsWith(`${link.href}/`))
            return (
              <Link 
                key={link.href}
                href={link.href} 
                onClick={onClose}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.75rem',
                  padding: '0.5rem 0.75rem',
                  borderRadius: 'var(--r-md)',
                  textDecoration: 'none',
                  color: isActive ? 'var(--gold)' : 'var(--text-secondary)',
                  background: isActive ? 'var(--gold-faint)' : 'transparent',
                  fontSize: 'var(--text-ui)',
                  transition: interactiveTransition('0.15s'),
                  fontWeight: isActive ? 600 : 400,
                }}
              >
                <link.icon size={16} strokeWidth={1.5} aria-hidden />
                <span>{link.label}</span>
              </Link>
            )
          })}
          <div style={{ height: 1, background: 'var(--border-soft)', margin: '1rem 0' }} />
          <Link 
            href="/" 
            onClick={onClose}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.75rem',
              padding: '0.5rem 0.75rem',
              borderRadius: 'var(--r-md)',
              textDecoration: 'none',
              color: 'var(--text-secondary)',
              fontSize: 'var(--text-ui)'
            }}
          >
            <ArrowLeft size={16} strokeWidth={1.5} aria-hidden />
            <span>Back to App</span>
          </Link>
        </nav>

        <div style={{ padding: '1.5rem', borderTop: '1px solid var(--border-soft)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <div style={{ width: 32, height: 32, borderRadius: '50%', background: 'var(--gold)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 600 }}>
              {user.name?.[0]}
            </div>
            <div style={{ flex: 1, overflow: 'hidden' }}>
              <div style={{ fontSize: 'var(--text-ui)', fontWeight: 600, color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{user.name}</div>
              <div style={{ fontSize: 'var(--text-2xs)', color: 'var(--text-muted)' }}>Administrator</div>
            </div>
          </div>
        </div>
      </aside>
  )
}