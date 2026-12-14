import { capacity } from '../../christmas/draw/activity'
import { Resend } from 'resend'
import { z } from 'zod'
import { siteUrl } from '../../lib/seo'
import { project, publishableKey } from '../../christmas/draw/project'
import { invitation, reviewUrl } from '../../christmas/draw/sharing'
import { escapeHtml, QUOTE_REPLY_TO } from '../quote/confirmation'

const receipt = z.object({
  id: z.string().uuid(),
  name: z.string().nullable(),
  email: z.string().email(),
  seats: z.array(z.number().int().min(1).max(capacity)).min(1),
})

export function receiptEmail(name: string | null, seats: number[]) {
  const groups = new Map<number, number[]>()
  for (const seat of [...seats].sort((a,b) => a-b)) {
    const coach = Math.ceil(seat / 50)
    if (!groups.has(coach)) groups.set(coach, [])
    groups.get(coach)!.push(seat)
  }
  const heading = `Your ${seats.length} lucky ${seats.length === 1 ? 'seat' : 'seats'}`
  const greeting = name?.trim() ? `Congratulations, ${name.trim()}!` : 'Congratulations!'
  const intro = 'You’re in the Everydays Travel Christmas Coach Draw. Each confirmed seat gives you one chance to win a share of £2,000 in coach hire credit.'
  const closing = 'Entries close at 11:59 pm UK time on 31 December 2026. If you win, we’ll email you with details of your prize.'
  const message = encodeURIComponent(invitation(name).text)
  const whatsapp = 'https://wa.me/?text=' + message
  const mail = 'mailto:?subject=Plan%20your%20next%20group%20trip&body=' + message
  const terms = siteUrl + '/christmas/draw/terms'
  const art = (file: string) => `<img src="${siteUrl}/email/draw-${file}.png" alt="" width="76" style="display:block;margin:0 auto 10px">`
  const button = (url: string, label: string) => `<a href="${escapeHtml(url)}" style="display:inline-block;background:#ebba6f;color:#0c0f1c;padding:13px 19px;border-radius:32px;font:bold 15px Arial,sans-serif;text-decoration:none;margin:4px">${label}</a>`
  const rows = [...groups].map(([coach, numbers]) => `<tr>
    <th align="left" style="padding:12px;color:#ffda99;white-space:nowrap;vertical-align:top;border-top:1px solid #484039">Coach ${coach}</th>
    <td style="padding:12px;border-top:1px solid #484039;color:#fff">${numbers.join(', ')}</td></tr>`).join('')
  const card = 'background:#171b29;border:1px solid #997747;border-radius:20px;padding:22px 14px;margin:18px 0'
  return {
    subject: 'You’re in! Your Christmas Coach Draw seats are confirmed',
    text: [greeting, intro, heading, ...[...groups].map(([n, values]) => `Coach ${n}: ${values.join(', ')}`),
      closing, 'Leave a Google review: ' + reviewUrl, 'Share an invitation on WhatsApp: ' + whatsapp,
      'Invitation to share: ' + invitation(name).text, 'Draw terms: ' + terms].join('\n\n'),
    html: `<!doctype html><html lang="en"><body style="margin:0;background:#0c0f1c">
    <table role="presentation" width="100%" bgcolor="#0c0f1c"><tr><td align="center" style="padding:28px 14px">
    <div style="max-width:580px;color:#fff8e8;font:16px/1.5 Arial,sans-serif;text-align:center">
    <img src="${siteUrl}/email/everydays-travel-logo.png" width="140" alt="Everydays Travel">
    <p style="color:#efc47f;font-size:12px;letter-spacing:2px">✦ ENTRY CONFIRMED ✦</p>
    <h1 style="font:italic 34px Georgia,serif;margin:12px 0;color:#fff5d9">${escapeHtml(greeting)}</h1>
    <p>${intro}</p>
    <div style="${card}">${art('gift')}<h2 style="font:italic 28px Georgia,serif;margin:0 0 16px">${heading}</h2>
    <table width="100%" style="text-align:left;font:15px/1.6 Arial,sans-serif;border-collapse:collapse">${rows}</table></div>
    <p>${closing}</p>
    <div style="${card}">${art('review')}<h2 style="margin:6px 0">Share your experience</h2>
    <p>How was your journey with Everydays Travel? We’d love to hear about your coach, driver and service.</p>
    ${button(reviewUrl,'Leave a Google review')}</div>
    ${art('invite')}<h2 style="margin:6px 0">Invite friends and family</h2>
    <p>Know someone planning a group trip? Send them a personal invitation to get a quote.</p>
    ${button(whatsapp,'Share on WhatsApp')} ${button(mail,'Share by email')}
    <p style="font-size:13px;color:#cccdd6">Please keep your invitation ID private. For help, reply to this email.</p>
    <a style="color:#efc47f" href="${terms}">Draw terms and conditions</a></div></td></tr></table></body></html>`,
  }
}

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
      replyTo: QUOTE_REPLY_TO, to: email, ...receiptEmail(name, seats),
    }, { idempotencyKey: 'draw-receipt-' + id })
    if (result.error || !result.data?.id) throw Error('Delivery failed')
    await rpc(id)
  } catch {
    console.error('Draw receipt delivery pending. Check Supabase and Resend.')
  }
}
