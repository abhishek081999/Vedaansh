'use client'
// D10 workspace props, icons and constants.
import React from 'react'
import { BookOpen, Briefcase, GitBranch, HandHeart, Layers, LifeBuoy, Microscope, ScrollText, Sparkles, Target, Waypoints, type LucideIcon } from 'lucide-react'
import type { ChartOutput, UserPlan } from '@/types/astrology'
import { vargaStyles as styles, tabIconMap, type VargaTabSpec, VargaSectionHead } from '@/features/divisional/varga/VargaShell'

export type TabId = 'energy' | 'classical' | 'synthesis' | 'advanced' | 'karma' | 'sectors' | 'pending' | 'bondage' | 'karmaYoga' | 'circuit' | 'survival'

export const TABS: VargaTabSpec<TabId>[] = [
  { id: 'energy', Icon: Sparkles, group: 'read' },
  { id: 'classical', Icon: ScrollText, group: 'depth' },
  { id: 'synthesis', Icon: Target, group: 'read' },
  { id: 'advanced', Icon: Microscope, group: 'depth' },
  { id: 'survival', Icon: LifeBuoy, group: 'themes' },
  { id: 'bondage', Icon: Waypoints, group: 'themes' },
  { id: 'circuit', Icon: GitBranch, group: 'themes' },
  { id: 'karmaYoga', Icon: BookOpen, group: 'themes' },
  { id: 'karma', Icon: Layers, group: 'chart' },
  { id: 'sectors', Icon: Briefcase, group: 'themes' },
  { id: 'pending', Icon: HandHeart, group: 'themes' },
]

export const TAB_ICON = tabIconMap(TABS)

export function dignityPill(dignity: string): string | null {
  if (dignity === 'exalted' || dignity === 'moolatrikona' || dignity === 'own') return styles.pillStrong
  if (dignity === 'debilitated' || dignity === 'enemy' || dignity === 'great_enemy') return styles.pillWeak
  return null
}

export function Section({ title, Icon, children }: { title: string; Icon?: LucideIcon; children: React.ReactNode }) {
  return (
    <section className={styles.section}>
      <VargaSectionHead Icon={Icon} title={title} />
      {children}
    </section>
  )
}

export interface DashamsaWorkspaceProps {
  chart: ChartOutput
  userPlan?: UserPlan
}
