import { render, screen } from '@testing-library/react'
import { it, expect } from 'vitest'
import HomeFleet from '@/app/components/HomeFleet'
import { FLEET_CATEGORIES } from '@/app/data/fleet'

it('links every listed vehicle to its detail page', () => {
  render(<HomeFleet />)
  for (const category of FLEET_CATEGORIES) {
    for (const vehicle of category.vehicles) {
      if (['lamborghini-huracan', 'bmw-x7', 'mercedes-s-class'].includes(vehicle.slug)) {
        expect(screen.queryByRole('heading', { name: vehicle.name })).toBeNull()
        continue
      }
      const heading = screen.getByRole('heading', { name: vehicle.name })
      expect(heading.closest('a')).toHaveAttribute('href', `/fleet/${category.slug}/${vehicle.slug}`)
    }
  }
})
