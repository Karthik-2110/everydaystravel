import { createHmac, timingSafeEqual } from 'node:crypto'
import { Resend } from 'resend'
import { z } from 'zod'
import { requestSources } from '@/app/christmas/draw/requestSources'
import { verifyHuman } from '@/app/lib/turnstile'
import { project, publishableKey } from '@/app/christmas/draw/project'
import { invitationEmail } from '../ticket'
import { capacity } from '@/app/christmas/draw/activity'
import { drawEmail, QUOTE_REPLY_TO } from '../../quote/confirmation'

const field = z
  .string()
  .trim()
  .max(120)
  .regex(/^[^\r\n]*$/)
const submission = z.object({
  op: z.literal('submit'),
  email: z.string().trim().email().max(254).toLowerCase(),
  name: field.min(2),
  organisation: field.optional(),
  source: z.enum(requestSources),
  phone: z.string().trim().max(30).regex(/^\+?[0-9 ()-]+$/).refine(value => /^\d{7,15}$/.test(value.replace(/\D/g, ''))),
  turnstileToken: z.string().max(2048),
})
const review = z.object({
  op: z.enum(['view', 'approved', 'declined']),
  id: z.string().uuid(),
  key: z.string().regex(/^[a-f0-9]{64}$/),
  code: z.string().trim().toUpperCase().max(64).optional(),
})
type RecordRow = {
  id: string
  email: string
  full_name: string
  organisation: string
  source: string
  reference: string
  status: string
  notified_at: string | null
  error?: string
}
function reply(body: object, status = 200) {
  return Response.json(body, { status, headers: { 'Cache-Control': 'private, no-store' } })
}
export async function POST(request: Request) {
  const input = z.union([submission, review]).safeParse(await request.json().catch(() => null))
  if (!input.success) return reply({ error: 'Please check your details.' }, 400)
  const secret = process.env.DRAW_RPC_TOKEN
  const apiKey = process.env.RESEND_API_KEY
  if (!secret || !apiKey) return reply({ error: 'Please contact web@everydaystravel.co.uk for help.' }, 503)
  const data = input.data
  const sign = (id: string) =>
    createHmac('sha256', secret)
      .update('draw-review:' + id)
      .digest('hex')
  async function rpc(op: string, payload: object): Promise<RecordRow> {
    const res = await fetch('https://' + project + '/rest/v1/rpc/draw_request', {
      method: 'POST',
      headers: { apikey: publishableKey, 'Content-Type': 'application/json' },
      body: JSON.stringify({ secret, op, payload }),
      cache: 'no-store',
      signal: AbortSignal.timeout(8000),
    })
    if (!res.ok) throw Error('Request storage unavailable')
    return res.json()
  }
  const resend = new Resend(apiKey)
  async function send(to: string, key: string, mail: ReturnType<typeof drawEmail>) {
    const result = await resend.emails.send(
      {
        from: 'Everydays Travel <noreply@email.everydaystravel.co.uk>',
        to,
        replyTo: QUOTE_REPLY_TO,
        ...mail,
      },
      { idempotencyKey: 'draw-' + key },
    )
    if (result.error || !result.data?.id) throw Error('Delivery unavailable')
  }
  try {
    if (data.op === 'submit') {
      const { turnstileToken, phone, ...details } = data
      const verification = await verifyHuman(turnstileToken, 'draw_request')
      if (verification) return reply({ error: verification.error }, verification.status)
      // Tag contact numbers in the existing RPC reference field to preserve older booking references.
      const r = await rpc('submit', { ...details, reference: 'Phone: ' + phone })
      if (r.error)
        return reply(
          { error: 'A recent request is already on file. Please check your inbox or contact our team.' },
          409,
        )
      const ref = r.id.slice(0, 8).toUpperCase()
      await send(
        QUOTE_REPLY_TO,
        r.id + '-staff',
        drawEmail(
          'team',
          'Christmas draw code request',
          'Check the email against the original booking and verify direct customer eligibility. Keep this review link private.',
          [
            ['Reference', ref],
            ['Name', r.full_name],
            ['Email', r.email],
            ['Organisation', r.organisation || 'None'],
            r.reference?.startsWith('Phone: ') ? ['Phone number', r.reference.slice(7)] : ['Booking reference', r.reference || 'Not supplied'],
            ['How they heard about us', r.source],
          ],
          { label: 'Review request', path: '/christmas/draw/review#' + r.id + '.' + sign(r.id) },
        ),
      )
      await send(
        r.email,
        r.id + '-receipt',
        drawEmail(
          r.full_name,
          'We’ve received your code request',
          'Thank you for requesting a Christmas Coach Draw invitation. We’ll check your 2026 bookings and email you our decision. Your request does not reserve a seat.',
          [
            ['Reference', ref],
            ['Status', 'Awaiting review'],
          ],
        ),
      )
      return reply({ ok: true })
    }
    if (!timingSafeEqual(Buffer.from(sign(data.id)), Buffer.from(data.key)))
      return reply({ error: 'Invalid review link.' }, 403)
    if (data.op === 'approved' && !data.code) return reply({ error: 'Enter the verified client ID.' }, 400)
    const r = await rpc(data.op, { id: data.id, code: data.code })
    if (r.error)
      return reply(
        {
          error:
            r.error === 'ineligible'
              ? 'No active eligible invitation matches that ID. Check the customer record and closing date.'
              : 'Request unavailable or already processed.',
        },
        409,
      )
    if (data.op === 'view') return reply(r)
    async function approvedTicket(code: string) {
      // A refresh reads the verified allocation without creating a visit or a hold.
      const response = await fetch('https://' + project + '/rest/v1/rpc/draw_session', {
        method: 'POST', headers: { apikey: publishableKey, 'Content-Type': 'application/json' },
        body: JSON.stringify({ secret, code, picks: null, finish: false, refresh: true }),
        cache: 'no-store', signal: AbortSignal.timeout(8000),
      })
      if (!response.ok) throw Error('Allocation unavailable')
      const { allowance } = z.object({ allowance: z.number().int().min(1).max(capacity) }).parse(await response.json())
      return invitationEmail(r.full_name, code, allowance)
    }
    const approved = data.op === 'approved'
    await send(
      r.email,
      r.id + '-decision',
      approved
        ? await approvedTicket(data.code!)
        : drawEmail(
            r.full_name,
            'An update on your Christmas Coach Draw request',
            'We’re sorry, we couldn’t verify your eligibility from the details provided. If you think we missed a booking, please reply with its reference.',
            [['Reference', r.id.slice(0, 8).toUpperCase()]],
          ),
    )
    await rpc('notify', { id: r.id })
    return reply({ ok: true })
  } catch {
    return reply(
      {
        error:
          'We could not confirm delivery. Please retry with the same details or contact web@everydaystravel.co.uk.',
      },
      503,
    )
  }
}
