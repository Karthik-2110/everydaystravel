import { z } from 'zod'
export const clients = z.array(
  z.object({
    ref: z.string(),
    name: z.string().nullable(),
    active: z.boolean(),
    allocated: z.number(),
    seats: z.array(z.number()),
    held: z.number(),
    last: z.string().nullable(),
    actions: z.record(z.string(), z.number()),
  }),
)
export type Client = z.infer<typeof clients>[number]
export const lastActiveTime = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
  timeZone: 'Europe/London',
})

export function stage(c: Client) {
  if (c.seats.length) return 'Confirmed'
  if (!c.active) return 'Inactive'
  if (c.held) return 'Choosing seats'
  return c.last ? 'Started' : 'Not started'
}

export function nextStep(c: Client) {
  switch (stage(c)) {
    case 'Confirmed':
      return 'No action'
    case 'Inactive':
      return 'Check invitation'
    case 'Choosing seats':
      return 'Wait for selection'
    case 'Started':
      return c.actions.confirm ? 'Check confirmation issue' : 'Remind to finish'
    case 'Not started':
      return 'Check invitation received'
  }
}

export function sharing(c: Client) {
  const channels = {
    whatsapp: 'WhatsApp',
    copy: 'Link copied',
    facebook: 'Facebook',
    instagram: 'Instagram',
    sms: 'SMS',
    x: 'X',
  }
  return (
    Object.entries(channels)
      .filter(([key]) => c.actions[key])
      .map(([, name]) => name)
      .join(', ') || (c.actions.share ? 'Menu opened' : '—')
  )
}
