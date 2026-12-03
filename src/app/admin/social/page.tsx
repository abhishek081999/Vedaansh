import type { Metadata } from 'next'
import { SocialStudio } from '@/features/social/SocialStudio'

export const metadata: Metadata = { title: 'Social Studio — Admin', robots: { index: false } }

export default function SocialStudioPage() {
  return <SocialStudio />
}
