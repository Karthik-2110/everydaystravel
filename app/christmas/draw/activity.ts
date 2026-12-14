export const coachCount = 14
export const capacity = coachCount * 50
export const clicks = [
  'coach', 'previous', 'next', 'select', 'remove', 'limit', 'random', 'reset',
  'confirm', 'terms', 'review', 'share', 'whatsapp', 'copy', 'instagram', 'facebook', 'x', 'sms',
] as const

export function track(activity: string | undefined, action: typeof clicks[number], item?: number) {
  if (!activity) return
  void fetch('/api/christmas-draw/click', {
    method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ activity, action, item }),
  }).catch(() => { /* Analytics must never interrupt a reservation or navigation. */ })
}
