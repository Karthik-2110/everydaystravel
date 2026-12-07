import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import FleetPage from '../app/fleet/page'
import { COACH_PHOTO } from '../app/lib/fleet-media'

vi.mock('../app/components/Navbar', () => ({ default: () => null }))
vi.mock('../app/components/Footer', () => ({ default: () => null }))
vi.mock('../app/components/Hero', () => ({
  default: ({ imageSrc }: { imageSrc: string }) => <div data-hero-image={imageSrc} />,
}))
vi.mock('../app/components/ServicesGrid', () => ({ default: () => null }))

describe('/fleet', () => {
  it('prerenders its hero using the fleet media URL', () => {
    const html = renderToStaticMarkup(<FleetPage />)
    expect(html).toContain(`data-hero-image="${COACH_PHOTO}"`)
  })
})
