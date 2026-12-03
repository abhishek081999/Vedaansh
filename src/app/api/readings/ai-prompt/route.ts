// ─────────────────────────────────────────────────────────────
//  src/app/api/readings/ai-prompt/route.ts
//  POST /api/readings/ai-prompt
//  Markdown prompt for a third-party AI chat (buildAiPrompt).
//  Free: short teaser with the Personality focus only. Gold+: full prompt
//  and every focus study. Built here so the topic reading engines it
//  quotes never ship to the browser.
// ─────────────────────────────────────────────────────────────

import { z } from 'zod'
import { buildAiPrompt } from '@/lib/engine/aiPrompt'
import { AI_TOPICS } from '@/lib/engine/aiPromptTopics'
import { handleReadingRequest } from '@/lib/readings/handler'
import { auth } from '@/auth'
import { guardRoute, routeSecurityPresets } from '@/lib/security/presets'

export const runtime = 'nodejs'

const OptionsSchema = z.object({
  topics: z.array(z.enum(AI_TOPICS)).max(AI_TOPICS.length).default([]),
  hideName: z.boolean().default(false),
  detail: z.enum(['full', 'short']).default('full'),
})

export async function POST(req: Request) {
  const session = await auth()
  const userId = session?.user?.id
  const blocked = await guardRoute(req, routeSecurityPresets.readings(Boolean(userId)), { userId })
  if (blocked) return blocked
  return handleReadingRequest(req, userId, 'ai-prompt', OptionsSchema, (chart, { plan, lang, now, options }) => ({
    prompt: buildAiPrompt(chart, {
      plan,
      lang,
      now: now.getTime(),
      hideName: options.hideName,
      topics: options.topics,
      detail: options.detail,
    }),
  }))
}
