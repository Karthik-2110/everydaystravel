import { act, fireEvent, render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import SiteImage from '@/app/components/SiteImage'
import { COACH_PHOTO, MPV_PHOTO } from '@/app/lib/fleet-media'
import previews from '@/app/lib/image-previews.json'

const previewFor = (src: string) => (previews as Record<string, string>)[src]

it('keeps the responsive source, retries the direct file, then displays the same photo offline', () => {
  const { rerender } = render(<SiteImage src={COACH_PHOTO} alt="Coach" width={480} height={320} />)
  const photo = screen.getByAltText('Coach')
  expect(photo).toHaveAttribute('loading', 'lazy')
  expect(photo).toHaveAttribute('srcset')
  expect(photo.style.backgroundImage).toContain(previewFor(COACH_PHOTO))
  fireEvent.error(photo)
  expect(photo).toHaveAttribute('src', COACH_PHOTO)
  expect(photo).not.toHaveAttribute('srcset')
  fireEvent.error(photo)
  expect(photo).toHaveAttribute('src', previewFor(COACH_PHOTO))
  fireEvent.error(photo)
  expect(photo).toHaveAttribute('src', previewFor(COACH_PHOTO))
  act(() => window.dispatchEvent(new Event('online')))
  expect(photo).toHaveAttribute('srcset')
  fireEvent.error(photo)
  rerender(<SiteImage src={MPV_PHOTO} alt="MPV" width={480} height={320} />)
  expect(screen.getByAltText('MPV').getAttribute('srcset')).toContain(encodeURIComponent(MPV_PHOTO))
})
