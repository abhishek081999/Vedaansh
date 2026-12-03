'use client'

import type { CalendarEvent, DayData, TemplateParams } from '@/lib/social/templates/types'
import type { FrameId } from '@/lib/social/render/frame'
import { apiFetch } from '@/lib/query/api'

export type PostStatus = 'idea' | 'draft' | 'ready' | 'posted'
export const POST_STATUSES: PostStatus[] = ['idea', 'draft', 'ready', 'posted']

export interface SocialPostDto {
  _id: string
  templateId: string
  params: Partial<TemplateParams>
  scheduledFor: string
  format: FrameId
  status: PostStatus
  caption: string
  notes?: string
  eventRef?: string
}

export const socialApi = {
  dayData: (date: string, city: string) =>
    apiFetch<{ data: DayData }>(`/api/admin/social/data?${new URLSearchParams({ date, city })}`).then((r) => r.data),
  listPosts: (q: Record<string, string>) =>
    apiFetch<{ posts: SocialPostDto[] }>(`/api/admin/social/posts?${new URLSearchParams(q)}`).then((r) => r.posts),
  createPost: (body: Omit<SocialPostDto, '_id' | 'scheduledFor'> & { scheduledFor: string }) =>
    apiFetch<{ post: SocialPostDto }>('/api/admin/social/posts', { method: 'POST', json: body }).then((r) => r.post),
  updatePost: (id: string, body: Partial<Omit<SocialPostDto, '_id' | 'notes'>> & { notes?: string | null }) =>
    apiFetch<{ post: SocialPostDto }>(`/api/admin/social/posts/${id}`, { method: 'PATCH', json: body }).then((r) => r.post),
  deletePost: (id: string) => apiFetch(`/api/admin/social/posts/${id}`, { method: 'DELETE' }),
  events: (from: string, to: string) =>
    apiFetch<{ events: CalendarEvent[] }>(`/api/admin/social/events?${new URLSearchParams({ from, to })}`).then((r) => r.events),
}

/** IST calendar date of a stored scheduledFor instant. */
export function postDate(p: SocialPostDto): string {
  return new Date(new Date(p.scheduledFor).getTime() + 5.5 * 3600_000).toISOString().slice(0, 10)
}

export function addDaysIso(date: string, n: number): string {
  const d = new Date(`${date}T12:00:00Z`)
  d.setUTCDate(d.getUTCDate() + n)
  return d.toISOString().slice(0, 10)
}

export const STATUS_LABEL: Record<PostStatus, string> = { idea: 'Idea', draft: 'Draft', ready: 'Ready', posted: 'Posted' }
