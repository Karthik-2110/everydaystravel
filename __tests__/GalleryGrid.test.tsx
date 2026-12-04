import { fireEvent, render, screen, cleanup, within } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { fleetMediaUrl } from '@/app/lib/fleet-media'
import GalleryGrid, { type GalleryItem } from '@/app/components/GalleryGrid'

const items: GalleryItem[] = [
  { kind: 'image', src: fleetMediaUrl('car.jpg'), label: 'S-Class', href: '/fleet/chauffeur-cars/mercedes-s-class' },
  { kind: 'video', src: fleetMediaUrl('coach.mp4'), poster: fleetMediaUrl('coach.jpg'), label: 'Coach', href: '/fleet/executive-coaches/53-seater-coach' },
]

beforeEach(() => {
  Object.defineProperty(HTMLDialogElement.prototype, 'showModal', { configurable: true, value: function (this: HTMLDialogElement) { this.setAttribute('open', '') } })
  Object.defineProperty(HTMLDialogElement.prototype, 'close', { configurable: true, value: function (this: HTMLDialogElement) { this.removeAttribute('open') } })
})
afterEach(() => { cleanup(); vi.restoreAllMocks() })

it('opens the photo viewer, navigates videos and wraps with the related detail link', () => {
  const { container } = render(<GalleryGrid items={items} />)
  fireEvent.click(screen.getByRole('button', { name: 'View S-Class image 1' }))
  expect(screen.getByRole('dialog', { name: 'Gallery viewer' })).toBeVisible()
  expect(document.body.style.overflow).toBe('hidden')
  expect(screen.getByRole('link', { name: 'Know more' })).toHaveAttribute('href', items[0].href)
  fireEvent.click(screen.getByRole('button', { name: 'Next gallery item' }))
  expect(container.querySelector('video')).toHaveAttribute('src', items[1].src)
  expect(container.querySelector('video')).toHaveAttribute('controls')
  expect(screen.getByRole('link', { name: 'Know more' })).toHaveAttribute('href', items[1].href)
  fireEvent.click(screen.getByRole('button', { name: 'Next gallery item' }))
  expect(container.querySelector('video')).toBeNull()
  fireEvent.keyDown(screen.getByRole('dialog'), { key: 'ArrowLeft' })
  expect(container.querySelector('video')).toHaveAttribute('src', items[1].src)
  fireEvent.click(screen.getByRole('button', { name: 'Close gallery' }))
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  expect(document.body.style.overflow).toBe('')
})

it('supports Escape and restores the opener focus', () => {
  render(<GalleryGrid items={items} />)
  const opener = screen.getByRole('button', { name: 'View S-Class image 1' })
  opener.focus()
  fireEvent.click(opener)
  fireEvent(screen.getByRole('dialog'), new Event('cancel'))
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  expect(opener).toHaveFocus()
})

it('filters photos and videos together and keeps viewer navigation within the selected category', () => {
  const cars = 'chauffeur-cars'
  const coaches = 'executive-coaches'
  const galleryItems: GalleryItem[] = [
    { ...items[0], categories: [cars] },
    { ...items[1], categories: [coaches] },
    { ...items[0], src: fleetMediaUrl('fleet.jpg'), label: 'Fleet', categories: [cars, coaches] },
    { ...items[0], src: fleetMediaUrl('journey.jpg'), label: 'Journey' },
  ]
  render(<GalleryGrid items={galleryItems} categories={[{ slug: cars, label: 'Chauffeur Cars' }, { slug: coaches, label: 'Executive Coaches' }]} />)

  const all = screen.getByRole('button', { name: 'All' })
  expect(all).toHaveAttribute('aria-pressed', 'true')
  const coachFilter = screen.getByRole('button', { name: 'Executive Coaches' })
  fireEvent.click(coachFilter)
  expect(coachFilter).toHaveAttribute('aria-pressed', 'true')
  expect(screen.queryByRole('button', { name: /View S-Class/ })).not.toBeInTheDocument()
  expect(screen.queryByRole('button', { name: /View Journey/ })).not.toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', { name: 'View Coach video 1' }))

  const viewer = within(screen.getByRole('dialog'))
  expect(viewer.getByText('1 / 2')).toBeVisible()
  fireEvent.click(viewer.getByRole('button', { name: 'Next gallery item' }))
  expect(viewer.getByRole('img', { name: 'Fleet' })).toBeVisible()
  fireEvent.click(viewer.getByRole('button', { name: 'Next gallery item' }))
  expect(viewer.getByText('1 / 2')).toBeVisible()
  fireEvent.click(viewer.getByRole('button', { name: 'Close gallery' }))
  fireEvent.click(all)
  expect(screen.getByRole('button', { name: /View Journey/ })).toBeVisible()
})

it('loads the preview eagerly, falls back to the original photo and reports if both fail', () => {
  const src = fleetMediaUrl('car.jpg')
  render(<GalleryGrid items={[{ ...items[0], src }, items[1]]} />)
  fireEvent.click(screen.getByRole('button', { name: 'View S-Class image 1' }))

  const viewer = within(screen.getByRole('dialog'))
  const image = viewer.getByRole('img', { name: 'S-Class' })
  expect(image).toHaveAttribute('loading', 'eager')
  expect(image.getAttribute('src')).toContain(encodeURIComponent(src))
  fireEvent.error(image)
  expect(image).toHaveAttribute('src', src)
  fireEvent.error(image)
  expect(viewer.getByRole('status')).toHaveTextContent('This photo is currently unavailable.')
  fireEvent.click(viewer.getByRole('button', { name: 'Next gallery item' }))
  expect(viewer.queryByRole('status')).not.toBeInTheDocument()
  fireEvent.click(viewer.getByRole('button', { name: 'Previous gallery item' }))
  expect(viewer.getByRole('img', { name: 'S-Class' }).getAttribute('src')).toContain(encodeURIComponent(src))
})

it('renders thumbnails in batches while keeping all media accessible in the viewer', () => {
  const photos: GalleryItem[] = Array.from({ length: 25 }, (_, index) => ({
    kind: 'image',
    src: fleetMediaUrl(`fleet/${index + 1}.jpg`),
    label: 'Coach',
    href: '/fleet',
  }))

  render(<GalleryGrid items={photos} />)
  const tiles = () => screen.getAllByRole('button', { name: /View Coach image/ })
  expect(tiles()).toHaveLength(12)
  expect(within(tiles()[0]).getByRole('img')).toHaveAttribute('loading', 'lazy')

  fireEvent.click(tiles()[11])
  const viewer = within(screen.getByRole('dialog'))
  fireEvent.click(viewer.getByRole('button', { name: 'Next gallery item' }))
  expect(viewer.getByText('13 / 25')).toBeVisible()
  fireEvent.click(viewer.getByRole('button', { name: 'Close gallery' }))

  fireEvent.click(screen.getByRole('button', { name: 'Load more media' }))
  expect(tiles()).toHaveLength(24)
  fireEvent.click(screen.getByRole('button', { name: 'Load more media' }))
  expect(tiles()).toHaveLength(25)
  expect(screen.queryByRole('button', { name: 'Load more media' })).not.toBeInTheDocument()
})
