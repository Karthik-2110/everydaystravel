import { NextResponse } from 'next/server'

const entries = new Map<string, { seats: number[]; until: number; confirmed: boolean }>()
export function previewDraw(id: string, picks?: number[], finish = false) {
  const allowance = id === 'DEMO20' ? 20 : 2
  const now = Date.now()
  for (const [key, entry] of entries) {
    if (!entry.confirmed && entry.until <= now) entries.delete(key)
  }
  const taken = [...entries].flatMap(([key, entry]) => key === id ? [] : entry.seats)
  let entry = entries.get(id)
  let problem = null
  if (picks && !entry?.confirmed) {
    if (picks.length > allowance || new Set(picks).size !== picks.length || picks.some(n => taken.includes(n))) problem = 'conflict'
    else if (finish && (picks.length !== allowance || entry?.seats.join() !== picks.join())) problem = 'expired'
    else {
      entry = { seats: picks, until: entry?.until ?? now + 600000, confirmed: finish }
      if (picks.length) entries.set(id, entry)
      else entries.delete(id)
    }
  }
  return NextResponse.json({
    name: allowance === 20 ? 'Alex' : 'Sam', allowance, taken, problem,
    remaining: entry?.seats.length && !entry.confirmed ? Math.ceil((entry.until-now)/1000) : 0,
    mine: entry?.confirmed ? entry.seats : [], held: entry?.confirmed ? [] : entry?.seats ?? [],
  })
}
