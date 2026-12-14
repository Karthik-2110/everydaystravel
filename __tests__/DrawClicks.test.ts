import { afterEach, expect, it, vi } from 'vitest'
import { POST } from '@/app/api/christmas-draw/click/route'
import { track } from '@/app/christmas/draw/activity'

const activity = 'ecea08cd-6b9b-4620-b6fa-7b46d874ab1e'
function click(action: string, item?: number) {
  return POST(new Request('https://example.org/api/christmas-draw/click', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ activity, action, item }),
  }))
}
afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

it('keeps demo clicks local and sends only the opaque reference and selection', () => {
  const send = vi.fn().mockResolvedValue(null)
  vi.stubGlobal('fetch', send)
  track(undefined, 'review')
  expect(send).not.toHaveBeenCalled()
  track(activity, 'select', 700)
  expect(JSON.parse(send.mock.calls[0][1].body)).toEqual({ activity, action: 'select', item: 700 })
})

it('rejects out-of-range clicks and fabricated server outcomes', async () => {
  vi.stubEnv('DRAW_RPC_TOKEN', 'test')
  const send = vi.fn().mockResolvedValue({ ok: true })
  vi.stubGlobal('fetch', send)
  for (const response of await Promise.all([click('coach',15), click('select',701), click('enter'), click('confirmed'), click('review',1)])) {
    expect(response.status).toBe(400)
  }
  expect(send).not.toHaveBeenCalled()
  expect((await click('coach',14)).status).toBe(204)
  expect((await click('review')).status).toBe(204)
  expect(JSON.parse(send.mock.calls[1][1].body)).toEqual({ activity, event_name: 'review', item: null, secret: 'test' })
})
