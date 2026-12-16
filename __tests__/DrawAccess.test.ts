import { afterEach, expect, it, vi } from 'vitest'
import { GET } from '@/app/api/admin/clients/route'

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

it('serves public dashboard fields without a session and strips private data', async () => {
  vi.stubEnv('DRAW_RPC_TOKEN', 'server-only')
  const row = { ref: 'ABC', name: 'Example', active: true, allocated: 1, seats: [12], held: 0, last: null }
  vi.stubGlobal(
    'fetch',
    vi.fn().mockResolvedValue(
      Response.json([
        {
          ...row,
          actions: { review: 4, select: 7 },
          email: 'hidden@example.org',
          phone: '123',
          invitation_id: 'private',
        },
      ]),
    ),
  )
  const result = await GET()
  expect(result.status).toBe(200)
  expect(await result.json()).toEqual([{ ...row, actions: { review: 1 } }])
})

it('does not expose upstream errors', async () => {
  vi.stubEnv('DRAW_RPC_TOKEN', 'server-only')
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('private', { status: 403 })))
  const result = await GET()
  expect(result.status).toBe(503)
  expect(await result.json()).toBeNull()
})
