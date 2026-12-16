import { NextResponse } from 'next/server'
import { assertLocalRequest } from '@/app/lib/crm/security'
import { cookieName, dashboardOrigin, lifetime, sign, valid } from './token'

export async function POST(request: Request) {
  const secret = process.env.DRAW_RPC_TOKEN
  const headers = { 'Cache-Control': 'private, no-store' }
  const deny = () =>
    new Response('Access expired. Open the live report again from the local dashboard.', {
      status: 403,
      headers,
    })
  if (!secret) return new Response('Draw reporting is not configured.', { status: 503, headers })
  if (process.env.NODE_ENV === 'development' && process.env.CRM_STORAGE !== 'firestore') {
    try {
      assertLocalRequest(request)
    } catch {
      return deny()
    }
    if (
      request.headers.get('sec-fetch-site') !== 'same-origin' ||
      request.headers.get('origin') !== new URL(request.url).origin
    )
      return deny()
    return Response.json({ ticket: sign(secret, 'handoff') }, { headers })
  }
  if (new URL(request.url).origin !== dashboardOrigin) return deny()
  const ticket = new URLSearchParams(await request.text()).get('ticket') || ''
  if (!valid(secret, 'handoff', ticket)) return deny()
  const response = NextResponse.redirect(dashboardOrigin + '/admin', { status: 303, headers })
  response.cookies.set(cookieName, sign(secret, 'session'), {
    httpOnly: true,
    secure: true,
    sameSite: 'lax',
    path: '/',
    maxAge: lifetime.session,
  })
  return response
}
