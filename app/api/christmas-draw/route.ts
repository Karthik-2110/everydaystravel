import { capacity } from '../../christmas/draw/activity'
import { after, NextResponse } from 'next/server'
import { sendReceipt } from './receipt'
import { z } from 'zod'
import { project, publishableKey } from '../../christmas/draw/project'

const schema = z.object({
  id: z.string().trim().min(1).max(64),
  seats: z.array(z.number().int().min(1).max(capacity)).max(capacity).optional(),
  refresh: z.boolean().default(false),
  finish: z.boolean().default(false),
})
const attempts = new Map<string, number[]>()

export async function POST(request: Request) {
  const fail = (status: number) => NextResponse.json({ error: true }, { status })
  const input = schema.safeParse(await request.json().catch(() => null))
  if (!input.success) return fail(400)
  const { id, seats, finish } = input.data
  seats?.sort((a,b) => a-b)
  if (process.env.NODE_ENV === 'development' && /^DEMO(2|20)$/i.test(id)) {
    const { previewDraw } = await import('./preview')
    return previewDraw(id.toUpperCase(), seats, finish)
  }
  const secret = process.env.DRAW_RPC_TOKEN
  if (!secret) return fail(503)
  const ip = request.headers.get('x-forwarded-for')?.split(',')[0] ?? 'local'
  const recent = (attempts.get(ip) ?? []).filter(t => Date.now()-t < 60000)
  if (recent.length >= 10) return fail(429)
  try {
    const response = await fetch(`https://${project}/rest/v1/rpc/draw_session`, {
      method: 'POST',
      headers: { apikey: publishableKey, 'Content-Type': 'application/json' },
      body: JSON.stringify({ secret, code: id.toUpperCase(), picks: seats ?? null, finish, refresh: input.data.refresh }),
      cache: 'no-store', signal: AbortSignal.timeout(8000),
    })
    if (!response.ok) return fail(503)
    const result = await response.json()
    if (result.error) {
      if (attempts.size > 5000) attempts.clear()
      attempts.set(ip, [...recent, Date.now()])
      return fail(result.error === 'closed' ? 410 : 403)
    }
    // A return visit can retry an undelivered receipt without blocking the seat response.
    if (result.mine?.length && result.mine.length === result.allowance && !result.problem) {
      after(() => sendReceipt(secret, id.toUpperCase()))
    }
    return NextResponse.json(result, { headers: { 'Cache-Control': 'private, no-store' } })
  } catch {
    return fail(503)
  }
}
