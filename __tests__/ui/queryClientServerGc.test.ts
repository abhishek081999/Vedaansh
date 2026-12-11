// A finite gcTime on the server starts one timer per query per render. Under
// Node 24 each timer holds its request's async context (response, gzip stream,
// query data), so production kept 15 minutes of page renders alive and ran out
// of heap. The server client must keep TanStack's own server default: Infinity.
import { describe, expect, it } from 'vitest'
import { makeQueryClient } from '@/components/providers/QueryProvider'

describe('server QueryClient', () => {
  it('schedules no garbage-collection timer', () => {
    const client = makeQueryClient()
    expect(client.getDefaultOptions().queries?.gcTime).toBe(Infinity)
    client.setQueryData(['probe'], 1)
    const query = client.getQueryCache().find({ queryKey: ['probe'] })
    expect(query?.gcTime).toBe(Infinity)
    client.clear()
  })
})
