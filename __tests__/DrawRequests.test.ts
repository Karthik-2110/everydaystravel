import { afterEach, expect, it, vi } from 'vitest'
import { POST } from '@/app/api/christmas-draw/requests/route'
import { verifyHuman } from '@/app/lib/turnstile'

const send = vi.hoisted(() => vi.fn())
vi.mock('resend', () => ({
  Resend: class {
    emails = { send }
  },
}))
vi.mock('@/app/lib/turnstile', () => ({ verifyHuman: vi.fn() }))

const submit = {
  op: 'submit',
  name: 'Test Person',
  source: 'Friend',
  phone: '07700 900123',
  email: 'test@example.invalid',
  turnstileToken: 'test',
}
const row = {
  id: 'db91f521-f28f-4cf6-a155-b8419a377dc4',
  email: submit.email,
  full_name: submit.name,
  source: submit.source,
  reference: 'Phone: ' + submit.phone,
}
const request = (data: object) =>
  POST(
    new Request('http://localhost/api/christmas-draw/requests', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  )
afterEach(() => {
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
  vi.resetAllMocks()
})

it('verifies requests, reuses quote branding, and only sends an approved ID to the stored address', async () => {
  vi.stubEnv('DRAW_RPC_TOKEN', 'test-key')
  vi.stubEnv('RESEND_API_KEY', 'mock')
  const db = vi.fn().mockImplementation(async () => Response.json(row))
  vi.stubGlobal('fetch', db)
  send.mockResolvedValue({ data: { id: 'mail' } })
  vi.mocked(verifyHuman).mockResolvedValueOnce({ status: 403, error: 'No token' }).mockResolvedValue(null)
  expect((await request(submit)).status).toBe(403)
  expect(db).not.toHaveBeenCalled()
  expect((await request(submit)).status).toBe(200)
  const [staff, receipt] = send.mock.calls.map(([mail]) => mail)
  expect(staff.to).toBe('web@everydaystravel.co.uk')
  expect(staff.html).toContain(submit.phone)
  expect(JSON.parse(db.mock.calls[0][1].body).payload.reference).toBe(row.reference)
  expect(receipt.to).toBe(row.email)
  expect(receipt.html).toContain('everydays-travel-logo.png')
  expect(receipt.html).not.toContain('/review#')
  const key = staff.html.match(/review#.+?\.([a-f0-9]{64})/)[1]
  const review = { id: row.id, key, op: 'approved', code: 'client01', email: 'other@example.invalid' }
  expect((await request({ ...review, key: '0'.repeat(64) })).status).toBe(403)
  db.mockResolvedValueOnce(Response.json({ error: 'ineligible' }))
  expect((await request(review)).status).toBe(409)
  expect(send).toHaveBeenCalledTimes(2)
  db.mockResolvedValueOnce(Response.json(row)).mockResolvedValueOnce(Response.json({ allowance: 50 }))
  expect((await request(review)).status).toBe(200)
  expect(send.mock.calls[2][0].html).toContain('50 lucky seats')
  expect(send.mock.calls[2][0].html).toContain('Choose my seats')
  expect(send.mock.calls[2][0].to).toBe(row.email)
  expect(send.mock.calls[2][0].html).toContain('CLIENT01')
  send.mockResolvedValueOnce({ error: { name: 'unavailable' } })
  expect((await request({ ...review, op: 'declined' })).status).toBe(503)
})
