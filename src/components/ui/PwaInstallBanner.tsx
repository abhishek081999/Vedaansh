'use client'

import { Link } from '@/i18n/navigation'
import Image from 'next/image'
import { useEffect, useState } from 'react'
import { Download, HelpCircle, X } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { Button } from '@/components/ui/primitives/Button'
import { Modal } from '@/components/ui/primitives/Modal'
import { PwaInstallGuide } from '@/components/ui/PwaInstallGuide'
import { usePwaInstall } from '@/hooks/usePwaInstall'

/** Fixed phone tab bars (shared shell + home workspace bars, which can stack two high). */
const BOTTOM_NAV_SELECTOR = '.mobile-bottom-nav, .mobile-dash-nav'

/**
 * Height taken by whatever fixed tab bar(s) sit at the bottom of the screen, so the
 * banner can float just above them. Bars mount, unmount and stack per page, so measure
 * rather than hard-code their height.
 */
function useBottomNavOffset(active: boolean): number {
  const [offset, setOffset] = useState(0)

  useEffect(() => {
    if (!active) return
    const measure = () => {
      let top = window.innerHeight
      document.querySelectorAll<HTMLElement>(BOTTOM_NAV_SELECTOR).forEach((el) => {
        const rect = el.getBoundingClientRect()
        if (rect.height > 0) top = Math.min(top, rect.top)
      })
      setOffset(Math.max(0, Math.round(window.innerHeight - top)))
    }
    measure()
    // Bars are portalled straight into <body>: watch for them mounting/unmounting
    // and for the drawer flag that hides them.
    const observer = new MutationObserver(measure)
    observer.observe(document.body, {
      childList: true,
      attributes: true,
      attributeFilter: ['data-drawer-open'],
    })
    window.addEventListener('resize', measure)
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', measure)
    }
  }, [active])

  return offset
}

export function PwaInstallBanner() {
  const { canInstall, visible, guideOpen, install, dismiss, openGuide, closeGuide } = usePwaInstall()
  const t = useTranslations('common.pwa')
  const navOffset = useBottomNavOffset(visible)

  if (!visible) return null

  return (
    <>
      <div
        className="pwa-install-banner"
        role="region"
        aria-label={t('region')}
        style={navOffset > 0 ? { bottom: `calc(${navOffset}px + var(--space-2))` } : undefined}
      >
        <div className="pwa-install-banner-inner">
          <Image
            src="/icons/icon-192x192.png"
            alt=""
            width={40}
            height={40}
            className="pwa-install-banner-icon"
            aria-hidden
          />
          <div className="pwa-install-banner-copy">
            <strong>{t('title')}</strong>
            <span>
              {canInstall ? t('quick') : t('steps')}
            </span>
          </div>
          <div className="pwa-install-banner-actions">
            <Button variant="primary" size="sm" onClick={() => void install()}>
              {canInstall ? (
                <>
                  <Download size={14} strokeWidth={2} aria-hidden />
                  {t('install')}
                </>
              ) : (
                <>
                  <HelpCircle size={14} strokeWidth={2} aria-hidden />
                  {t('howTo')}
                </>
              )}
            </Button>
            {canInstall ? (
              <button
                type="button"
                className="pwa-install-banner-link"
                onClick={openGuide}
              >
                {t('other')}
              </button>
            ) : null}
            <button
              type="button"
              className="pwa-install-banner-dismiss"
              onClick={dismiss}
              aria-label={t('dismiss')}
            >
              <X size={16} strokeWidth={2} />
            </button>
          </div>
        </div>
      </div>

      <Modal
        open={guideOpen}
        onOpenChange={(open) => (open ? openGuide() : closeGuide())}
        title={t('title')}
        description={t('modalDesc')}
      >
        <PwaInstallGuide compact />
        <p className="pwa-install-guide-footer">
          <Link href="/install" className="pwa-install-guide-footer-link" onClick={closeGuide}>
            {t('openPage')}
          </Link>
        </p>
      </Modal>
    </>
  )
}
