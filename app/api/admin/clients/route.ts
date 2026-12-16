import { NextRequest } from 'next/server'
import { assertLocalRequest } from '@/app/lib/crm/security'
import { cookieName, dashboardOrigin, valid } from '../access/token'
import { project, publishableKey } from '@/app/christmas/draw/project'
import { clients } from '@/app/admin/clients'

export async function GET(request: NextRequest) {
  const reply = (body: unknown, status = 200) =>
    Response.json(body, { status, headers: { 'Cache-Control': 'private, no-store' } })
  const secret = process.env.DRAW_RPC_TOKEN
  if (!secret) return reply(null, 503)
  const access = request.cookies.get(cookieName)?.value || ''
  const authorized = request.nextUrl.origin === dashboardOrigin && valid(secret, 'session', access)
  if (!authorized) {
    try {
      if (process.env.NODE_ENV === 'development' && process.env.CRM_STORAGE !== 'firestore')
        assertLocalRequest(request)
      else if (request.cookies.has('crm-session')) {
        const { authorize } = await import('@/app/lib/crm/auth')
        await authorize(request, true)
      } else return reply(null, 403)
    } catch {
      return reply(null, 403)
    }
  }
  try {
    const response = await fetch('https://' + project + '/rest/v1/rpc/draw_client_report', {
      method: 'POST',
      headers: { apikey: publishableKey, 'Content-Type': 'application/json' },
      body: JSON.stringify({ secret }),
      cache: 'no-store',
      signal: AbortSignal.timeout(10000),
    })
    if (response.ok) return reply(clients.parse(await response.json()))
  } catch {}
  return reply(null, 503)
}
