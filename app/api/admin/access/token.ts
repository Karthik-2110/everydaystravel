import { createHmac, timingSafeEqual } from 'node:crypto'

export const dashboardOrigin = 'https://everydaystravel.co.uk'
export const cookieName = '__Host-draw-report'
export const lifetime = { handoff: 60, session: 8 * 3600 }

export function sign(secret: string, kind: keyof typeof lifetime, now = Date.now()) {
  const expires = now + lifetime[kind] * 1000
  const mac = createHmac('sha256', secret)
    .update([dashboardOrigin, 'draw-report-v1', kind, expires].join('|'))
    .digest('base64url')
  return expires + '.' + mac
}
export function valid(secret: string, kind: keyof typeof lifetime, token: string, now = Date.now()) {
  const expires = Number(token.split('.')[0])
  const start = expires - lifetime[kind] * 1000
  if (!secret || !Number.isSafeInteger(expires) || expires <= now || start > now + 5000) return false
  const expected = Buffer.from(sign(secret, kind, start))
  const actual = Buffer.from(token)
  return expected.length === actual.length && timingSafeEqual(expected, actual)
}
