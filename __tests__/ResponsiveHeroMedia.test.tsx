import { act, fireEvent, render } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import ResponsiveHeroMedia from '@/app/components/ResponsiveHeroMedia'

const props = {
  photos: ['/first.webp', '/second.webp'],
  poster: 'https://ik.imagekit.io/example/hero',
  video: '/media/home-hero.mp4',
}

let visibility: (visible: boolean) => void
beforeEach(() => {
  vi.useFakeTimers()
  vi.spyOn(document, 'readyState', 'get').mockReturnValue('interactive')
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(() => new Promise<void>(() => {}))
  vi.stubGlobal('IntersectionObserver', class {
    constructor(callback: (entries: { isIntersecting: boolean }[]) => void) {
      visibility = visible => callback([{ isIntersecting: visible }])
    }
    observe() { visibility(true) }
    disconnect() {}
  })
  vi.stubGlobal('Image', class {
    src = ''
    decode() { return Promise.resolve() }
  })
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

it('plays once before loading photos, without waiting for window.load', async () => {
  const { container } = render(<ResponsiveHeroMedia {...props} />)
  const video = container.querySelector('video')!
  expect(video).toHaveAttribute('src', props.video)
  expect(video.loop).toBe(false)
  expect(video.muted).toBe(true)
  fireEvent.playing(video)
  await act(() => vi.advanceTimersByTimeAsync(11000))
  expect(container.querySelector('img')).toBeNull()
  fireEvent.ended(video)
  const first = container.querySelector('img')!
  expect(first).toHaveAttribute('src', props.photos[0])
  fireEvent.load(first)
  expect(container.querySelector('video')).toBeNull()
  await act(() => vi.advanceTimersByTimeAsync(4500))
  expect(container.querySelector('img')).toHaveAttribute('src', props.photos[1])
  act(() => visibility(false))
  act(() => visibility(true))
  expect(container.querySelector('video')).toBeNull()
})

it.each(['error', 'blocked', 'timeout', 'buffering'])('switches to photos on %s', async reason => {
  if (reason === 'blocked') vi.mocked(HTMLMediaElement.prototype.play).mockRejectedValue(new Error('Autoplay blocked'))
  const { container } = render(<ResponsiveHeroMedia {...props} />)
  const video = container.querySelector('video')!
  expect(video).toBeInTheDocument()
  if (reason === 'error') fireEvent.error(video)
  if (reason === 'buffering') {
    fireEvent.playing(video)
    fireEvent.waiting(video)
  }
  await act(() => vi.advanceTimersByTimeAsync(['error', 'blocked'].includes(reason) ? 0 : 4000))
  expect(container.querySelector('video')).toBeNull()
  expect(container.querySelector('img')).toHaveAttribute('src', props.photos[0])
  await act(() => vi.advanceTimersByTimeAsync(4500))
  expect(container.querySelector('img')).toHaveAttribute('src', props.photos[1])
})

it('skips video and holds the first photo for reduced motion', async () => {
  const match = window.matchMedia
  vi.spyOn(window, 'matchMedia').mockImplementation(query => ({
    ...match(query), matches: query.includes('reduced-motion'),
  }))
  const { container } = render(<ResponsiveHeroMedia {...props} />)
  await act(() => vi.advanceTimersByTimeAsync(9000))
  expect(container.querySelector('video')).toBeNull()
  expect(container.querySelector('img')).toHaveAttribute('src', props.photos[0])
})

it('keeps playing when the speed estimate drops, but respects data saving', () => {
  const connection = Object.assign(new EventTarget(), { effectiveType: '4g', saveData: false })
  Object.defineProperty(navigator, 'connection', { configurable: true, value: connection })
  try {
    const { container } = render(<ResponsiveHeroMedia {...props} />)
    const video = container.querySelector('video')!
    fireEvent.playing(video)
    connection.effectiveType = '3g'
    act(() => { connection.dispatchEvent(new Event('change')) })
    expect(container.querySelector('video')).toBe(video)
    connection.saveData = true
    act(() => { connection.dispatchEvent(new Event('change')) })
    expect(container.querySelector('video')).toBeNull()
    expect(container.querySelector('img')).toBeInTheDocument()
  } finally {
    Reflect.deleteProperty(navigator, 'connection')
  }
})
