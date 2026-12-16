import { project, publishableKey } from '@/app/christmas/draw/project'
import { clients } from '@/app/admin/clients'

export async function GET() {
  const reply = (body: unknown, status = 200) =>
    Response.json(body, {
      status,
      headers: { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow' },
    })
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
    if (response.ok) {
      const rows = clients.parse(await response.json())
      const visible = ['confirm', 'review', 'share', 'whatsapp', 'copy', 'facebook', 'instagram', 'sms', 'x']
      return reply(
        rows.map(({ actions, ...row }) => ({
          ...row,
          actions: Object.fromEntries(visible.filter((key) => actions[key]).map((key) => [key, 1])),
        })),
      )
    }
  } catch {}
  return reply(null, 503)
}
