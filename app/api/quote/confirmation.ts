const WEBSITE = 'https://everydaystravel.co.uk'
export const QUOTE_REPLY_TO = 'web@everydaystravel.co.uk'

const COPY = {
  oneWay: {
    subject: 'We’ve received your one-way quote request | Everydays Travel',
    preheader: 'We will check vehicle availability and get back to you soon.',
    heading: 'Thank you for sharing your travel plans',
    response: 'We will check which vehicles are available for your journey and get back to you soon with a quote.',
    closing: 'If a stop, time or anything else changes, just reply and we’ll help you update your plans.',
  },
  return: {
    subject: 'We’ve received your return quote request | Everydays Travel',
    preheader: 'We will check availability for both parts of your journey.',
    heading: 'Thanks for sharing your plans with us',
    response: 'We will check which vehicles are available for both parts of your journey and get back to you soon with a quote.',
    closing: 'If plans change along the way, just reply and tell us what would work better for you.',
  },
  returnPending: {
    subject: 'We’ve received your return quote request | Everydays Travel',
    preheader: 'We’ll review what you’ve shared and get back to you soon.',
    heading: 'Thanks for sending us your plans',
    response: 'We will check which vehicles are available based on the details you’ve shared and get back to you soon.',
    closing: 'When you have the remaining return details, just reply to this email and we’ll include them in your quote.',
  },
}

type QuoteDetails = {
  promoCode?: unknown
  fullName?: unknown
  journeyType?: unknown
  pickup?: unknown
  destination?: unknown
  passengers?: unknown
  travelDate?: unknown
  pickupTime?: unknown
  returnPickup?: unknown
  returnDropoff?: unknown
  returnDate?: unknown
  returnTime?: unknown
}

type JourneyRows = ReadonlyArray<readonly [label: string, value: string]>

const DATE_FORMAT = new Intl.DateTimeFormat('en-GB', { dateStyle: 'full', timeZone: 'UTC' })

// Both quote emails interpolate form values into HTML.
export function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function detail(value: unknown): string {
  if (typeof value === 'string') return value.trim()
  return typeof value === 'number' && Number.isFinite(value) ? String(value) : ''
}

function formatDate(value: unknown): string {
  const date = detail(value)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return date
  const parsed = new Date(`${date}T00:00:00Z`)
  return Number.isNaN(parsed.valueOf()) || parsed.toISOString().slice(0, 10) !== date
    ? date
    : DATE_FORMAT.format(parsed).replace(', ', ' ')
}

function welcomeLine(passengers: string): string {
  // The contact page can submit the “60+” passenger option.
  const count = /^\d+\+?$/.test(passengers) ? Number.parseInt(passengers, 10) : 0
  if (count === 1) return 'We’d love to make your journey as comfortable and easy as possible.'
  if (count === 2) return 'We’d love to make the journey as comfortable and easy as possible for you both.'
  if (count >= 3) return 'We’d love to make the journey as comfortable and easy as possible for you and your group.'
  return 'We’d be delighted to help with your journey.'
}

function journeyCard(title: string, rows: JourneyRows): string {
  return `
    <h2 style="font-size:17px;line-height:1.4;margin:20px 0 8px;padding-left:20px;">${title}</h2>
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f6f3ed;border-radius:12px;border-collapse:separate;margin:0 0 16px;">
      ${rows.map(([label, value], index) => {
        const divider = index < rows.length - 1 ? 'border-bottom:1.5px solid #ffffff;' : ''
        return `<tr><td style="padding:10px 20px;${divider}"><span style="color:#4e5360;">${label}</span><br><strong>${escapeHtml(value || 'To be confirmed')}</strong></td></tr>`
      }).join('')}
    </table>`
}

export function quoteConfirmation(quote: QuoteDetails) {
  const isReturn = quote.journeyType === 'return'
  const returnRows: JourneyRows = [
    ['Pick-up', detail(quote.returnPickup)],
    ['Drop-off', detail(quote.returnDropoff)],
    ['Date', formatDate(quote.returnDate)],
    ['Time', detail(quote.returnTime)],
  ]
  const copy = !isReturn ? COPY.oneWay : returnRows.every(([, value]) => value) ? COPY.return : COPY.returnPending
  const passengers = detail(quote.passengers)
  const outboundRows: [string, string][] = [
    ['Pick-up', detail(quote.pickup)],
    ['Drop-off', detail(quote.destination)],
    ['Departure', [formatDate(quote.travelDate), detail(quote.pickupTime)].filter(Boolean).join(' at ')],
    ['Passengers', passengers],
  ]
  if (detail(quote.promoCode)) outboundRows.push(['Promo code', detail(quote.promoCode)])
  return brandedEmail(quote.fullName, copy, welcomeLine(passengers) + ' ',
    journeyCard(isReturn ? 'Getting there' : 'Your journey', outboundRows) +
    (isReturn ? journeyCard('Coming back', returnRows) : ''))
}

export function drawEmail(name: string, heading: string, response: string, rows: JourneyRows, action?: { label: string; path: string }) {
  return brandedEmail(name, {
    subject: heading + ' | Everydays Travel', heading, preheader: response, response,
    closing: 'If you have any questions, reply to this email and we’ll be happy to help.',
  }, '', journeyCard('Christmas Coach Draw', rows), action)
}

function brandedEmail(fullName: unknown, copy: typeof COPY.oneWay, intro: string, cards: string, action?: { label: string; path: string }) {
  const [firstName] = detail(fullName).split(/\s+/)
  const greeting = firstName ? `Hi ${firstName},` : 'Hello,'
  const html = `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${copy.subject}</title></head>
<body style="margin:0;">
<div style="display:none;max-height:0;overflow:hidden;mso-hide:all;">${copy.preheader}</div>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#eeedf0;">
<tr><td align="center" style="padding:24px 10px;">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;border-radius:10px;background:#ffffff;color:#161d2d;font:16px/1.55 Arial,sans-serif;">
<tr><td style="padding:22px 28px;border-radius:10px 10px 0 0;background:#0C0F1C;color:#EBBA6F;font-size:22px;font-weight:bold;"><img src="${WEBSITE}/email/everydays-travel-logo.png" alt="Everydays Travel" height="52" style="display:block;height:52px;width:auto;border:0;color:#EBBA6F;"></td></tr>
<tr><td style="padding:26px 28px 24px;">
<h1 style="font-size:28px;line-height:1.2;margin:0 0 20px;">${copy.heading}</h1>
<p style="margin:0 0 12px;">${escapeHtml(greeting)}</p>
<p style="margin:0 0 20px;">${intro}${copy.response}</p>
${cards}
${action ? `<p><a href="${WEBSITE}${escapeHtml(action.path)}" style="color:#273958;font-weight:bold;">${escapeHtml(action.label)}</a></p>` : ''}
<p style="margin:18px 0 0;">${copy.closing}</p>
<p style="margin:24px 0 0;">In the meantime, feel free to <a href="${WEBSITE}/gallery" style="color:#273958;font-weight:bold;">take a look at our gallery</a>.</p>
<p style="margin:24px 0 0;">Warm wishes,<br><strong>The Everydays Travel Team</strong></p>
</td></tr>
<tr><td style="padding:15px 28px;border-top:1px solid #ebe8e1;font-size:14px;"><a href="mailto:${QUOTE_REPLY_TO}" style="color:#273958;">${QUOTE_REPLY_TO}</a></td></tr>
</table></td></tr></table>
</body></html>`
  return { subject: copy.subject, html }
}
