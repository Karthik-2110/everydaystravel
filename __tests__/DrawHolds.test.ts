import { it, expect, vi } from 'vitest'
import { previewDraw } from '../app/api/christmas-draw/preview'

it('shares one ten-minute deadline, releases expired holds and refuses stale confirmation', async () => {
  vi.useFakeTimers()
  try {
    const play = (id: string, seats?: number[], finish = false) => previewDraw(id, seats, finish).json()
    expect((await play('DEMO2', [12])).remaining).toBe(600)
    vi.advanceTimersByTime(590000)
    expect((await play('DEMO2', [12, 13])).remaining).toBe(10)
    expect((await play('DEMO20', [13])).problem).toBe('conflict')
    vi.advanceTimersByTime(10000)
    expect((await play('DEMO2', [12, 13], true)).problem).toBe('expired')
    expect((await play('DEMO20', [13])).held).toEqual([13])
    expect((await play('DEMO2')).taken).toEqual([13])
  } finally {
    vi.useRealTimers()
  }
})
