import { z } from 'zod'
import { project, publishableKey } from '../christmas/draw/project'

const count = z.number().int().nonnegative()
export const reportSchema = z.object({
  clients: count,
  active_clients: count,
  allocated: count,
  visited: count,
  holding: count,
  confirmed: count,
  confirmed_seats: count,
  inactive: count,
  started: count,
  unvisited: count,
  email: count,
  pending: count,
  receipts_accepted: count,
  clicked_review: count,
  opened_share: count,
  chose_share_channel: count,
  coaches: z.array(z.object({ coach: count, booked: count, held: count })).min(1),
})
export type Report = z.infer<typeof reportSchema>

export async function loadReport(signal: AbortSignal) {
  const response = await fetch(`https://${project}/rest/v1/rpc/draw_dashboard`, {
    headers: { apikey: publishableKey },
    cache: 'no-store',
    signal,
  })
  if (!response.ok) throw Error('Report unavailable')
  return reportSchema.parse(await response.json())
}

export function summarise(r: Report) {
  const booked = r.coaches.reduce((n, c) => n + c.booked, 0)
  const held = r.coaches.reduce((n, c) => n + c.held, 0)
  const capacity = r.coaches.length * 50
  return {
    booked,
    held,
    capacity,
    free: capacity - booked - held,
    remaining: r.clients - r.confirmed,
    other: booked - r.confirmed_seats,
    rate: r.clients ? Math.round((1000 * r.confirmed) / r.clients) / 10 : 0,
  }
}
