import { z } from 'zod'
import { clicks, capacity, coachCount } from '../../../christmas/draw/activity'
import { project, publishableKey } from '../../../christmas/draw/project'

const click = z.object({
  activity: z.string().uuid(),
  action: z.enum(clicks),
  item: z.number().int().min(1).max(capacity).optional(),
}).strict().refine(({ action, item }) => {
  if (action === 'coach') return item !== undefined && item <= coachCount
  return ['select', 'remove', 'limit'].includes(action) === (item !== undefined)
})

export async function POST(request: Request) {
  const secret = process.env.DRAW_RPC_TOKEN
  if (!secret) return new Response(null, { status: 503 })
  if (!request.headers.get('content-type')?.startsWith('application/json')) return new Response(null, { status: 415 })
  const input = click.safeParse(await request.json().catch(() => null))
  if (!input.success) return new Response(null, { status: 400 })
  const { activity, action, item } = input.data
  const response = await fetch(`https://${project}/rest/v1/rpc/draw_click`, {
    method: 'POST', headers: { apikey: publishableKey, 'Content-Type': 'application/json' },
    body: JSON.stringify({ secret, activity, event_name: action, item: item ?? null }),
    cache: 'no-store', signal: AbortSignal.timeout(4000),
  }).catch(() => null)
  return new Response(null, { status: response?.ok ? 204 : 503 })
}
