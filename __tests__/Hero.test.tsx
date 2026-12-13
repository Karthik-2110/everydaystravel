import { act, fireEvent, render, screen } from '@testing-library/react'
import { vi, describe, it, expect } from 'vitest'
import Hero from '@/app/components/Hero'

vi.mock('next/image', () => ({
  default: ({ src, alt, ...props }: React.ImgHTMLAttributes<HTMLImageElement> & { src: string }) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={alt} {...props} />
  ),
}))

vi.mock('motion/react', () => ({
  motion: {
    div: ({ children, initial, animate, transition, ...props }: any) => (
      <div {...props}>{children}</div>
    ),
    span: ({ children, initial, animate, transition, variants, custom, ...props }: any) => (
      <span {...props}>{children}</span>
    ),
    p: ({ children, initial, animate, transition, ...props }: any) => (
      <p {...props}>{children}</p>
    ),
    a: ({ children, initial, animate, transition, whileHover, ...props }: any) => (
      <a {...props}>{children}</a>
    ),
  },
  AnimatePresence: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}))

describe('Hero', () => {
  it('renders the badge pill with correct text', () => {
    render(<Hero />)
    expect(screen.getByText(/LUXURY COACH & MINIBUS HIRE/i)).toBeInTheDocument()
  })

  it('renders the two white headline lines', () => {
    render(<Hero />)
    expect(screen.getByText('Luxury Coach &')).toBeInTheDocument()
    expect(screen.getByText('Minibus Hire')).toBeInTheDocument()
  })

  it('renders the gold accent line', () => {
    render(<Hero />)
    expect(screen.getByText('Across the UK')).toBeInTheDocument()
  })

  it('renders the subtext paragraph', () => {
    render(<Hero />)
    expect(
      screen.getByText(/Reliable, professional transport for airport transfers/i)
    ).toBeInTheDocument()
  })

  it('renders a section with full viewport height', () => {
    render(<Hero />)
    const section = screen.getByRole('region', { name: /hero/i })
    expect(section).toBeInTheDocument()
  })

  it('shows the call and WhatsApp CTAs when showContact is set, and no Instagram', () => {
    render(<Hero showContact />)
    expect(screen.getByRole('link', { name: /whatsapp/i })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /call 020 8941 8354/i })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /instagram/i })).not.toBeInTheDocument()
  })
})

it('loads the hero photo before video and requests only the current clip while visible', () => {
  let changeVisibility: (visible: boolean) => void = () => {}
  vi.stubGlobal('IntersectionObserver', class {
    constructor(callback: (entries: { isIntersecting: boolean }[]) => void) {
      changeVisibility = visible => callback([{ isIntersecting: visible }])
    }
    observe() {}
    disconnect() {}
  })

  try {
    const { container, unmount } = render(<Hero videoSrc={['/first.mp4', '/second.mp4', '/third.mp4']} />)
    const image = screen.getByRole('img', { name: 'Everydays Travel fleet of luxury coaches' })
    const videos = () => [...container.querySelectorAll('video')].map(video => video.getAttribute('src'))

    act(() => changeVisibility(true))
    expect(image).toHaveAttribute('fetchpriority', 'high')
    expect(videos()).toEqual([])

    fireEvent.load(image)
    expect(videos()).toEqual(['/first.mp4'])
    const first = container.querySelector('video')!
    Object.defineProperty(first, 'duration', { value: 10 })
    fireEvent.playing(first)
    first.currentTime = 8
    fireEvent.timeUpdate(first)
    expect(videos()).toEqual(['/first.mp4', '/second.mp4'])
    const second = container.querySelectorAll('video')[1]
    fireEvent.ended(first)
    expect(first).toHaveClass('opacity-100')
    fireEvent.playing(second)
    expect(videos()).toEqual(['/second.mp4'])
    fireEvent.error(container.querySelector('video')!)
    expect(videos()).toEqual(['/third.mp4'])

    act(() => changeVisibility(false))
    expect(videos()).toEqual([])
    unmount()
  } finally {
    vi.unstubAllGlobals()
  }
})

it('keeps the responsive still on a slow connection or with data saving enabled', () => {
  const connection = Object.assign(new EventTarget(), { effectiveType: '3g', saveData: false })
  Object.defineProperty(navigator, 'connection', { configurable: true, value: connection })
  vi.stubGlobal('IntersectionObserver', class {
    constructor(private callback: (entries: { isIntersecting: boolean }[]) => void) {}
    observe() { this.callback([{ isIntersecting: true }]) }
    disconnect() {}
  })
  try {
    const { container } = render(<Hero videoSrc="/coach.mp4" />)
    const poster = screen.getByRole('img', { name: 'Everydays Travel fleet of luxury coaches' })
    expect(poster.parentElement?.querySelector('source')?.srcset).toContain('480w')
    fireEvent.load(poster)
    expect(container.querySelector('video')).toBeNull()
    const change = (effectiveType: string, saveData: boolean) => act(() => {
      Object.assign(connection, { effectiveType, saveData })
      connection.dispatchEvent(new Event('change'))
    })
    change('4g', true)
    expect(container.querySelector('video')).toBeNull()
    change('4g', false)
    expect(container.querySelector('video')).toHaveAttribute('src', '/coach.mp4')
    change('2g', false)
    expect(container.querySelector('video')).toBeNull()
  } finally {
    Reflect.deleteProperty(navigator, 'connection')
    vi.unstubAllGlobals()
  }
})

it('replaces a failed responsive hero crop with its source photo', () => {
  render(<Hero />)
  const name = 'Everydays Travel fleet of luxury coaches'
  const poster = screen.getByRole('img', { name })
  expect(poster.closest('picture')).toBeTruthy()
  fireEvent.error(poster)
  const backup = screen.getByRole('img', { name })
  expect(backup.closest('picture')).toBeNull()
  expect(backup.getAttribute('src')).toContain('img_9253')
})
