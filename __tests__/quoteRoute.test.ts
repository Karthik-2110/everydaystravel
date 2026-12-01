import { describe, it, expect, vi, beforeEach } from 'vitest'

// One shared spy so each test can read back what was handed to Resend.
const send = vi.hoisted(() =>
  vi.fn<(payload: { subject: string; html: string }) => Promise<{ error: { name: string } | null }>>()
    .mockResolvedValue({ error: null }),
)

vi.mock('resend', () => ({
  Resend: class {
    emails = { send }
  },
}))

import { POST } from '@/app/api/quote/route'

const VALID = {
  journeyType: 'oneway',
  pickup:      'Heathrow Airport',
  destination: 'Central London',
  passengers:  '12',
  travelDate:  '2026-10-01',
  pickupTime:  '09:00',
  fullName:    'Ada Lovelace',
  email:       'ada@example.com',
  phone:       '07538 724000',
}

const post = (body: Record<string, unknown>) =>
  POST(new Request('http://localhost/api/quote', {
    method:  'POST',
    headers: { 'Content-Type': 'application/json' },
    body:    JSON.stringify(body),
  }))

beforeEach(() => send.mockClear())

describe('POST /api/quote', () => {
  it('includes custom event types safely in the quote email', async () => {
    const res = await post({ ...VALID, eventType: 'Family <reunion>' })
    expect(res.status).toBe(200)
    const { html } = send.mock.calls[0][0]
    expect(html).toContain('Event type')
    expect(html).toContain('Family &lt;reunion&gt;')
  })

  it('includes campaign attribution in the quote email as escaped text', async () => {
    const res = await post({ ...VALID, landingPage: '/christmas', referralSource: 'Facebook', utm_campaign: 'Festive <offer>', utm_content: 'party_video' })
    expect(res.status).toBe(200)
    const { html } = send.mock.calls[0][0]
    expect(html).toContain('/christmas')
    expect(html).toContain('Festive &lt;offer&gt;')
    expect(html).toContain('party_video')
    expect(html).toContain('Facebook')
  })

  it('puts the full name in the email, ahead of the journey detail', async () => {
    const res = await post(VALID)
    expect(res.status).toBe(200)

    const { html } = send.mock.calls[0][0]
    expect(html).toContain('Ada Lovelace')
    expect(html).toMatch(/>Name</)
    // The name identifies the enquiry, so it leads the table.
    expect(html.indexOf('Ada Lovelace')).toBeLessThan(html.indexOf('Heathrow Airport'))
  })

  it('rejects a name that is a keyboard run', async () => {
    const res = await post({ ...VALID, fullName: 'asdfasdf' })
    expect(res.status).toBe(400)
    expect(await res.json()).toMatchObject({ fields: { fullName: 'Please enter your full name' } })
    expect(send).not.toHaveBeenCalled()
  })

  it('rejects a filler phone number', async () => {
    const res = await post({ ...VALID, phone: '07000 000000' })
    expect(res.status).toBe(400)
    expect(await res.json()).toMatchObject({ fields: { phone: 'Please enter a real phone number' } })
    expect(send).not.toHaveBeenCalled()
  })

  it('rejects a disposable email address', async () => {
    const res = await post({ ...VALID, email: 'someone@mailinator.com' })
    expect(res.status).toBe(400)
    expect(send).not.toHaveBeenCalled()
  })

  it('accepts a request with no name at all, as the vehicle form sends', async () => {
    const { fullName, ...withoutName } = VALID
    void fullName
    const res = await post(withoutName)
    expect(res.status).toBe(200)
  })

  it('accepts an international phone number', async () => {
    const res = await post({ ...VALID, phone: '+91 96774 34707' })
    expect(res.status).toBe(200)
  })

  it('escapes markup so a typed angle bracket cannot reach the inbox as HTML', async () => {
    await post({ ...VALID, fullName: 'Ada <b>Lovelace</b>' })
    const { html } = send.mock.calls[0][0]
    expect(html).toContain('Ada &lt;b&gt;Lovelace&lt;/b&gt;')
    expect(html).not.toContain('<b>Lovelace</b>')
  })

  it('sends a branded one-way confirmation to the customer after notifying the team', async () => {
    const res = await post({ ...VALID, passengers: '1', pickup: 'Heathrow <Terminal 5>' })
    expect(res.status).toBe(200)
    expect(send).toHaveBeenCalledTimes(2)
    expect(send).toHaveBeenNthCalledWith(1, expect.objectContaining({
      to: ['web@everydaystravel.co.uk', 'sales@everydaystravel.co.uk'],
      replyTo: VALID.email,
    }))
    expect(send).toHaveBeenNthCalledWith(2, expect.objectContaining({
      to: VALID.email,
      replyTo: 'web@everydaystravel.co.uk',
      subject: 'We’ve received your one-way quote request | Everydays Travel',
    }))
    const { html } = send.mock.calls[1][0]
    expect(html).toContain('Hi Ada,')
    expect(html).toContain('make your journey as comfortable and easy as possible')
    expect(html).toContain('Heathrow &lt;Terminal 5&gt;')
    expect(html).toContain('Thursday 1 October 2026 at 09:00')
    expect(html).toContain('https://everydaystravel.co.uk/gallery')
    expect(html).toContain('everydays-travel-logo.png" alt="Everydays Travel" height="52"')
    expect(html).toContain('max-width:600px;border-radius:10px')
    expect(html.match(/border-bottom:1\.5px solid #ffffff/g)).toHaveLength(3)
    expect(html).not.toContain('Coming back')
  })

  it.each([
    ['16:45', 'available for both parts of your journey', '16:45'],
    ['', 'based on the details you’ve shared', 'To be confirmed'],
  ])('selects the return email when the return time is %j', async (returnTime, message, displayedTime) => {
    const res = await post({
      ...VALID,
      journeyType: 'return',
      passengers: '2',
      returnPickup: 'Hotel entrance',
      returnDropoff: 'Airport departures',
      returnDate: '2026-10-02',
      returnTime,
    })
    expect(res.status).toBe(200)
    const { subject, html } = send.mock.calls[1][0]
    expect(subject).toContain('return quote request')
    for (const value of [message, 'Getting there', 'Coming back', 'Hotel entrance', 'Airport departures', displayedTime, 'for you both']) {
      expect(html).toContain(value)
    }
  })

  it('uses a general greeting when no name is supplied and treats 60+ as a group', async () => {
    const res = await post({ ...VALID, fullName: undefined, passengers: '60+' })
    expect(res.status).toBe(200)
    const { html } = send.mock.calls[1][0]
    expect(html).toContain('Hello,')
    expect(html).toContain('for you and your group')
    expect(html).toContain('60+')
  })

  it('uses a general welcome when the passenger count is unavailable', async () => {
    const res = await post({ ...VALID, passengers: undefined })
    expect(res.status).toBe(200)
    expect(send.mock.calls[1][0].html).toContain('We’d be delighted to help with your journey.')
  })

  it.each([false, true])('keeps the request accepted if the confirmation fails (throws: %s)', async (throws) => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {})
    try {
      send.mockResolvedValueOnce({ error: null })
      if (throws) send.mockRejectedValueOnce(new Error('Network error'))
      else send.mockResolvedValueOnce({ error: { name: 'rate_limit_exceeded' } })
      const res = await post(VALID)
      expect(res.status).toBe(200)
      expect(await res.json()).toEqual({ success: true })
      expect(send).toHaveBeenCalledTimes(2)
      expect(log).toHaveBeenCalledWith('Quote confirmation email failed:', expect.any(String))
    } finally {
      log.mockRestore()
    }
  })
})

// Email formatting/field validation tests isolate the verification boundary.
// publicFormSecurity.test.ts exercises the real boundary on both endpoints.
vi.mock('@/app/lib/turnstile', () => ({ verifyHuman: async () => null }))
