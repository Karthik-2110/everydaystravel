import { capacity } from '../../christmas/draw/activity'
import { Resend } from 'resend'
import { z } from 'zod'
import { receiptEmail } from './ticket'
import { project, publishableKey } from '../../christmas/draw/project'
import { QUOTE_REPLY_TO } from '../quote/confirmation'

const receipt = z.object({
  id: z.string().uuid(),
  name: z.string().nullable(),
  email: z.string().email(),
  seats: z.array(z.number().int().min(1).max(capacity)).min(1),
})

export async function sendReceipt(secret: string, code: string) {
  async function rpc(delivered?: string) {
    const res = await fetch(`https://${project}/rest/v1/rpc/draw_receipt`, {
      method: 'POST', headers: { apikey: publishableKey, 'Content-Type': 'application/json' },
      body: JSON.stringify({ secret, code, delivered }), cache: 'no-store', signal: AbortSignal.timeout(5000),
    })
    if (!res.ok) throw Error('Receipt lookup failed')
    return res.json()
  }
  try {
    const data = await rpc()
    if (!Object.keys(data).length) return
    const parsed = receipt.safeParse(data)
    if (!parsed.success) {
      console.error('Draw receipt needs a verified invitation email')
      return
    }
    const { email, name, seats, id } = parsed.data
    const key = process.env.RESEND_API_KEY
    if (!key) throw Error('Email unavailable')
    const result = await new Resend(key).emails.send({
      from: 'Everydays Travel <noreply@email.everydaystravel.co.uk>',
      replyTo: QUOTE_REPLY_TO, to: email, ...receiptEmail(name, seats, code),
    }, { idempotencyKey: 'draw-receipt-' + id })
    if (result.error || !result.data?.id) throw Error('Delivery failed')
    await rpc(id)
  } catch {
    console.error('Draw receipt delivery pending. Check Supabase and Resend.')
  }
}
