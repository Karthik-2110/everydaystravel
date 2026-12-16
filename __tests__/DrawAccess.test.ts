import { expect, it } from 'vitest'
import { sign, valid } from '@/app/api/admin/access/token'
it('limits report tickets by scope, signature and lifetime', () => {
  const now = Date.now()
  const ticket = sign('test', 'handoff', now)
  expect(valid('test', 'handoff', ticket, now)).toBe(true)
  expect(valid('test', 'session', ticket, now)).toBe(false)
  expect(valid('test', 'handoff', ticket, now + 60000)).toBe(false)
  expect(valid('wrong', 'handoff', ticket, now)).toBe(false)
  expect(valid('test', 'session', sign('test', 'session', now), now + 3600000)).toBe(true)
})
