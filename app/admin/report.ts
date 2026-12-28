import { z } from 'zod'
import { project, publishableKey } from '../christmas/draw/project'

const count = z.number().int().nonnegative()
const seatNumbers = z.array(z.number().int().positive())
const coachSchema = z.object({
  coach: z.number().int().positive(),
  booked: count.max(50),
  held: count.max(50),
  other_seats: seatNumbers.optional(),
  held_seats: seatNumbers.optional(),
})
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
  coaches: z.array(coachSchema).min(1),
})
export type Report = z.infer<typeof reportSchema>

export function coachBreakdown(c: Report['coaches'][number], clientSeats: number[]) {
  const other = c.booked - clientSeats.length
  const free = 50 - c.booked - c.held
  const numbers = Array.from({ length: 50 }, (_, i) => (c.coach - 1) * 50 + i + 1)
  const remaining = numbers.filter((n) => !clientSeats.includes(n))
  if (other < 0 || free < 0 || remaining.length + clientSeats.length !== 50) return null

  // Older reports only give counts. A gap has a known status only if all gaps share it.
  const mixed = [other, c.held, free].filter(Boolean).length > 1
  if (!c.other_seats && !c.held_seats && mixed) {
    return { other, free, groups: [{ label: 'Remaining seats', seats: remaining }] }
  }

  const reserved = c.other_seats ?? (other ? remaining : [])
  const held = c.held_seats ?? (c.held ? remaining : [])
  const available = remaining.filter((n) => !reserved.includes(n) && !held.includes(n))
  // Client details and availability can be read on either side of a confirmation.
  if (reserved.length !== other || held.length !== c.held || available.length !== free) return null
  const groups = [
    { label: 'Other reservations', seats: reserved },
    { label: 'Temporarily held', seats: held },
    { label: 'Free seats', seats: available },
  ].filter((g) => g.seats.length)
  return { other, free, groups }
}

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
