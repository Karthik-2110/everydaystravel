import { FLEET_CATEGORIES } from '@/app/data/fleet'
import { fireEvent, render } from '@testing-library/react'
import { expect, it } from 'vitest'
import VehicleImageGallery from '@/app/components/VehicleImageGallery'
import { imagekitLoader, uploadedGallery } from '@/app/lib/imagekit-gallery'

it('serves responsive ImageKit photos and recovers with the vehicle cover', () => {
  const photos = uploadedGallery('53-seater-coach')!
  const { container } = render(<VehicleImageGallery images={photos} vehicleName="Coach" fallbackPhoto="/images/everyday_logo.avif" />)
  const photo = container.querySelector('img')!
  expect(photo.srcset).toContain(photos[0] + '?tr=w-')
  expect(photo.srcset).toContain('f-webp')
  fireEvent.error(photo)
  expect(container.querySelector('img')!.src).toContain('everyday_logo')
  expect(uploadedGallery('mercedes-v-class')).toHaveLength(2)
  expect(uploadedGallery('bmw-x7')).toBeUndefined()
})

it('matches all six versioned Huracán uploads to local copies, with the front three-quarter view first', () => {
  const slug = 'lamborghini-huracan'
  const car = FLEET_CATEGORIES.flatMap(category => category.vehicles).find(vehicle => vehicle.slug === slug)!
  const photos = uploadedGallery(slug)!
  expect(photos).toHaveLength(6)
  expect(car.images).toHaveLength(6)
  expect(car.image).toBe(car.images![0])
  for (const [index, id] of [3, 2, 1, 4, 5, 6].entries()) {
    const url = new URL(imagekitLoader({ src: photos[index], width: 720 }))
    expect(url.pathname).toBe(`/jqzwviwr9v/${slug}/image${id}`)
    expect(url.searchParams.get('updatedAt')).toMatch(/^\d{13}$/)
    expect(url.searchParams.get('tr')).toBe('w-720,q-75,f-webp')
    expect(car.images![index]).toContain(`/huracan-${id}-`)
  }
  const { container } = render(<VehicleImageGallery images={photos} vehicleName={car.name} fallbackPhotos={car.images} />)
  const secondThumb = container.querySelectorAll('button img')[1]
  fireEvent.error(secondThumb)
  expect(container.querySelectorAll('button img')[1].getAttribute('src')).toContain('huracan-2-')
})
