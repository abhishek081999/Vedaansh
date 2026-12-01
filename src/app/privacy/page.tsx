'use client'

import { LegalPageContent } from '@/components/legal/LegalPageContent'
import { ConsentSettingsButton } from '@/components/ui/ConsentBanner'

export default function PrivacyPage() {
  return (
    <>
      <LegalPageContent pageKey="privacy" />
      <div style={{ display: 'flex', justifyContent: 'center', padding: '0 1rem 2.5rem' }}>
        <ConsentSettingsButton />
      </div>
    </>
  )
}
