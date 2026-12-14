import { afterEach, expect, it, vi } from 'vitest'
import { POST } from '@/app/api/christmas-draw/route'
import { receiptEmail } from '@/app/api/christmas-draw/receipt'

const { send, after } = vi.hoisted(() => ({ send: vi.fn(), after: vi.fn() }))
vi.mock('resend', () => ({ Resend: class { emails = { send } } }))
vi.mock('next/server', async original => ({ ...await original<typeof import('next/server')>(), after }))

afterEach(() => {
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
  vi.restoreAllMocks()
  vi.resetAllMocks()
})

const contact = { id: 'ecea08cd-6b9b-4620-b6fa-7b46d874ab1e', name: 'Alex', email: 'alex@example.com', seats: [7, 103] }
async function play(mine: number[]) {
  vi.stubEnv('DRAW_RPC_TOKEN', 'test')
  vi.stubEnv('RESEND_API_KEY', 'test')
  const fetcher = vi.fn().mockResolvedValueOnce(Response.json({ mine, allowance: 2 }))
  vi.stubGlobal('fetch', fetcher)
  const res = await POST(new Request('https://example.org/api/christmas-draw', {
    method: 'POST', body: JSON.stringify({ id: 'ET-PRIVATE', seats: [7,103], finish: true, email: 'wrong@example.com' }),
  }))
  expect(await res.json()).toEqual({ mine, allowance: 2 })
  return fetcher
}

it('groups all confirmed seats by coach and keeps the invitation private', () => {
  const mail = receiptEmail('Alex <b>', [103, 50, 7])
  expect(mail.text).toContain('Coach 1: 7, 50\n\nCoach 3: 103')
  expect(mail.html).toContain('Alex &lt;b&gt;')
  const doc = new DOMParser().parseFromString(mail.html, 'text/html')
  const links = Array.from(doc.links, link => link.getAttribute('href')!)
  expect(links[0]).toMatch(/^https:/)
  for (const link of links.slice(1, 3)) {
    expect(decodeURIComponent(link)).toContain('Hi, it’s Alex')
    expect(decodeURIComponent(link)).toContain('https://everydaystravel.co.uk')
    expect(decodeURIComponent(link)).not.toContain('103')
  }
  expect(receiptEmail(null, [1]).html).toContain('Your 1 lucky seat<')
})

it('sends only to the linked contact and records acceptance once', async () => {
  const fetcher = await play(contact.seats)
  fetcher.mockResolvedValueOnce(Response.json(contact)).mockResolvedValueOnce(Response.json({ recorded: true }))
  send.mockResolvedValue({ data: { id: 'accepted' } })
  await after.mock.calls[0][0]()
  expect(send).toHaveBeenCalledWith(expect.objectContaining({ to: contact.email }), { idempotencyKey: 'draw-receipt-' + contact.id })
  expect(send.mock.calls[0][0].html).not.toContain('ET-PRIVATE')
  expect(JSON.parse(fetcher.mock.calls[2][1].body).delivered).toBe(contact.id)
})

it('does not schedule mail on unsuccessful confirmation', async () => {
  await play([])
  expect(after).not.toHaveBeenCalled()
})

it('keeps delivery retryable when the provider fails', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
  const fetcher = await play(contact.seats)
  fetcher.mockResolvedValueOnce(Response.json(contact))
  send.mockResolvedValue({ error: { message: 'unavailable' } })
  await after.mock.calls[0][0]()
  expect(send).toHaveBeenCalledOnce()
  expect(fetcher).toHaveBeenCalledTimes(2)
})
