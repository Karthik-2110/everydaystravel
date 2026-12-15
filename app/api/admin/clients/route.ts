import { authorize } from '@/app/lib/crm/auth'
import { project, publishableKey } from '@/app/christmas/draw/project'
import { clients } from '@/app/admin/clients'

export async function GET(request: Request) {
  const reply = (body: unknown, status = 200) =>
    Response.json(body, { status, headers: { 'Cache-Control': 'private, no-store' } })
  try {
    await authorize(request, true)
  } catch {
    return reply(null, 403)
  }
  const secret = process.env.DRAW_RPC_TOKEN
  if (!secret) return reply(null, 503)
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
